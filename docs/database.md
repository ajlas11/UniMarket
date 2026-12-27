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

The database supports marketplace records. The current listings router still uses an in-memory array and the frontend demo remains independent. Authentication uses Bearer JWTs and integer user IDs.

| Entity | Purpose |
| --- | --- |
| User | Accounts, authentication and profiles |
| Category | Marketplace categories |
| Listing | Marketplace advertisements |
| ListingImage | Image paths and display positions |
| Favorite | Saved advertisements |
| TutorProfile | One tutor profile per user |
| TutorSubject | Free-text subjects of a tutor |
| HelpRequest | Requests from students who need help |
| Inquiry | One message to a tutor or request author |

### Database design

- Integer user IDs and UUID listing IDs. Both seller and favorite user references are integers.
- Integer primary keys for categories and images.
- Prices stored as integer euro cents.
- Listing conditions: NEW and USED.
- Listing statuses: ACTIVE and SOLD.
- Unique user email addresses and category slugs.
- Required bcrypt password hash, firstName and lastName. Optional phone and unique Google identifier.
- Optional email verification timestamp. These columns do not implement verification or Google sign-in.
- Non-negative prices and image positions.
- Unique image positions within each listing.
- Composite primary key for favorites.
- Cascade deletion of listings when a user is deleted.
- Cascade deletion of image records and favorites.
- Restricted deletion of referenced categories.
- Indexes for listing filtering and retrieval.

### Future marketplace integration

- Convert priceCents to EUR when returning API responses.
- Resolve category slugs to database category IDs.
- Map listing conditions and statuses to the API format.
- Use the authenticated user's ID when creating listings.
- Never expose password hashes or private account metadata. Limit phone access to authorized contact requests.
- Image positions start at zero for the cover. The schema enforces unique non-negative positions per listing. The five-image limit still needs application enforcement.
- Indexes cover seller, category, status with creation date, price and the listing side of favorites.
- Store image files outside the database.
- Physical image file cleanup must be handled by the backend.
- Email verification and password reset token handling
  still need to be agreed with the authentication developer.

### Migration compatibility and rollout

The supported chain is `20261217230616_add_user`,
`20261220000000_add_marketplace_models` and `20261227180000_add_tutoring`. The last one
only adds three enums and four tables. The marketplace migration extends User inside a transaction
and leaves existing identity fields, hashes, timestamps and the ID sequence intact.
It adds nullable metadata, two enums and four tables. Keep the SQL checks for
non-negative prices and image positions when generating future migrations.

**External migration history is unconfirmed. Hold deployment and merge until each
shared and developer database is classified.** Inspect the target schema and
migration ledger read-only. For a database without a ledger, verify that it is empty.

```sql
SELECT migration_name, checksum, finished_at, rolled_back_at
FROM "_prisma_migrations" ORDER BY started_at;
```

- Empty database: apply all migrations.
- Authentication only: confirm the completed add_user checksum against the versioned SQL,
  verify the physical schema and sequence, back up the database and rehearse the upgrade
  on an isolated copy. Apply only the pending migration.
- Either `20261217224010_initial_schema` (5c47907) or
  `20261217225840_initial_schema` (9380150): stop. Both independently created User.
  The former used integer listings and decimal prices, the latter UUID users.
  Their SQL remains in Git history, outside the active migration chain.
  Inventory existing users, foreign keys, prices and listing IDs. Design and test a
  separate data-preserving transition on a restored copy before rollout.
- Any failed migration, checksum mismatch or schema drift also requires investigation.
  Never reset, edit an applied migration or mark an unverified migration as resolved.

For an approved target, confirm DATABASE_URL points to that target. From backend run:

```sh
npx prisma migrate deploy
npx prisma migrate status
npx prisma generate
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code
```

Test both fresh installation and an authentication-only upgrade in separate PostgreSQL 16
databases. For the upgrade, create a synthetic account first. Compare all original User
fields after deployment, verify login and JWT validation, then test new registration.
Run the integrity suite on both paths. Run the seed twice and check stable fixture counts.

### Seed development data

Use an isolated development database only. The seed commits data. Reserve the demo addresses for these fixtures.

```sh
docker compose cp backend/prisma/seed.sql db:/tmp/unimarket-seed.sql
docker compose exec db psql -U unimarket -d unimarket -v ON_ERROR_STOP=1 -f /tmp/unimarket-seed.sql
```

The seed script creates eight categories, two verified
demo users, four listings and one favorite.

### Database integrity tests

Run only on an isolated test database. Sequence increments can persist despite rollback.

```sh
docker compose cp backend/tests/database.sql db:/tmp/database-tests.sql
docker compose exec db psql -U unimarket -d unimarket -v ON_ERROR_STOP=1 -f /tmp/database-tests.sql
```

Eleven automated tests verify record creation, uniqueness,
foreign keys, check constraints, restricted deletion
and cascade deletion.

Test records are rolled back after execution.

The root npm override pins Effect 3.22.6 for @prisma/config because its pinned 3.20.0 release triggered npm audit findings. Recheck the override when upgrading Prisma.
