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

| Entity | Purpose |
| --- | --- |
| User | User accounts and profile information |
| Category | Marketplace categories |
| Listing | Marketplace advertisements |
| ListingImage | Image paths and display order |
| Favorite | Saved advertisements |

### Database constraints

- Auto-incrementing integer primary keys.
- Unique user email addresses.
- Unique category names and slugs.
- Prices stored as DECIMAL(10,2) in EUR.
- Non-negative listing prices and image display positions.
- Composite primary key for favorites.
- Foreign key constraints between related entities.
- Cascade deletion of listing images and favorites
  when their listing is deleted.
- Restricted deletion of users and categories
  associated with existing listings.
- Indexes for listing filtering and retrieval.

### Apply migrations

From the repository root:

    cd backend
    npx prisma migrate dev
    npx prisma generate
    cd ..

### Seed development data

From the repository root:

    docker compose cp backend/prisma/seed.sql db:/tmp/unimarket-seed.sql
    docker compose exec db psql -U unimarket -d unimarket -v ON_ERROR_STOP=1 -f /tmp/unimarket-seed.sql

The seed script creates eight categories, two demo
users, four listings and one favorite.

Demo accounts are for local development only.

### Database integrity tests

    docker compose cp backend/tests/database.sql db:/tmp/database-tests.sql
    docker compose exec db psql -U unimarket -d unimarket -v ON_ERROR_STOP=1 -f /tmp/database-tests.sql

The tests verify valid record creation, uniqueness,
foreign keys, check constraints and cascade deletion.

Test records are rolled back after execution.

The root npm override pins Effect 3.22.6 for @prisma/config because its pinned 3.20.0 release triggered npm audit findings. Recheck the override when upgrading Prisma.
