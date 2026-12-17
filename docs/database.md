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

## Proposed entities for review

| Entity       | Possible data and relationships                                                      |
| ------------ | ------------------------------------------------------------------------------------ |
| User         | Login identity, bcrypt hash, profile and restricted phone number. Owns many listings |
| Listing      | Seller and category references, title, description and price                         |
| Category     | Label shared by multiple listings                                                    |
| ListingImage | Listing reference, relative filesystem path and display order                        |
| Favorite     | User and listing references, with a unique pair to prevent duplicates                |

Agree on identifiers, currency and precision, deletion behavior, indexes and image cleanup before adding models or business migrations. Generate the client after approving and adding models. Never store image bytes in these tables.

The root npm override pins Effect 3.22.6 for @prisma/config because its pinned 3.20.0 release triggered npm audit findings. Recheck the override when upgrading Prisma.
