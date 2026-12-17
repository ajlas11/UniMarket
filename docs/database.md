# Development database

Compose binds PostgreSQL 16 to IPv4 loopback on port 5432. The pgdata volume survives container replacement. Copy backend/.env.example to backend/.env before starting. Keep the three POSTGRES_ values in sync with DATABASE_URL. Changing initialization variables leaves existing volume roles and passwords unchanged.

```sh
docker compose up -d --wait
docker compose exec db psql -U unimarket -d unimarket -c 'SELECT 1'
npm run db:validate
cd backend
echo 'SELECT 1;' | npx prisma db execute --stdin
```

Use your configured role and database if customized. Validation checks schema configuration. The last command checks the host connection through Prisma. Inspect startup problems with `docker compose logs db` from the root. Avoid `down -v` as it deletes local data.

## Implemented database schema

The database uses PostgreSQL 16 and Prisma ORM.

The models follow the proposed marketplace API contract.

| Entity | Purpose |
| --- | --- |
| User | Accounts, authentication and profiles |
| Category | Marketplace categories |
| Listing | Marketplace advertisements |
| ListingImage | Image paths and display positions |
| Favorite | Saved advertisements |

### Database design

- UUID primary keys for users and listings.
- Integer primary keys for categories and images.
- Prices stored as integer euro cents.
- Listing conditions: NEW and USED.
- Listing statuses: ACTIVE and SOLD.
- Unique user email addresses and category slugs.
- Optional bcrypt password hash and Google identifier.
- Email verification timestamp.
- Non-negative prices and image positions.
- Unique image positions within each listing.
- Composite primary key for favorites.
- Cascade deletion of listings when a user is deleted.
- Cascade deletion of image records and favorites.
- Restricted deletion of referenced categories.
- Indexes for listing filtering and retrieval.

### Backend integration

- Convert priceCents to EUR when returning API responses.
- Resolve category slugs to database category IDs.
- Map listing conditions and statuses to the API format.
- Use the authenticated user's ID when creating listings.
- Never expose password hashes in API responses.
- Store image files outside the database.
- Physical image file cleanup must be handled by the backend.
- Email verification and password reset token handling
  still need to be agreed with the authentication developer.

### Apply migrations

From the repository root:

    cd backend
    npx prisma migrate dev
    npx prisma generate
    cd ..

### Seed development data

    docker compose cp backend/prisma/seed.sql db:/tmp/unimarket-seed.sql
    docker compose exec db psql -U unimarket -d unimarket -v ON_ERROR_STOP=1 -f /tmp/unimarket-seed.sql

The seed script creates eight categories, two verified
demo users, four listings and one favorite.

Demo credentials (local development only):

- seller@example.com
- buyer@example.com
- Password: UniMarketDemo123!

### Database integrity tests

    docker compose cp backend/tests/database.sql db:/tmp/database-tests.sql
    docker compose exec db psql -U unimarket -d unimarket -v ON_ERROR_STOP=1 -f /tmp/database-tests.sql

Ten automated tests verify record creation, uniqueness,
foreign keys, check constraints, restricted deletion
and cascade deletion.

Test records are rolled back after execution.

The root npm override pins Effect 3.22.6 for @prisma/config because its pinned 3.20.0 release triggered npm audit findings. Recheck the override when upgrading Prisma.
