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

## Proposed schema

Status: **draft for review**. The models are in `backend/prisma/schema.prisma`. No migration exists yet; one will be generated after approval with `npx prisma migrate dev --name init` from `backend/`.

The models follow the entities above and the fields the frontend already uses in `frontend/src/types/marketplace.ts` and `frontend/src/services/demo.ts`.

| Open question      | Proposal                                                                                                                                                       |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identifiers        | UUIDs for `User` and `Listing`, so URLs cannot be enumerated and they match the frontend's string ids. Auto-increment integers for `Category` and `ListingImage` |
| Currency/precision | Euro only. `priceCents` integer, so there are no rounding errors. The API can expose a decimal price                                                            |
| Condition/status   | Enums `NEW`/`USED` (frontend `newItem`/`used`) and `ACTIVE`/`SOLD` (frontend `sold`)                                                                           |
| Deleting a user    | Their listings, images and favorites are deleted too (cascade)                                                                                                 |
| Deleting a listing | Its image rows and favorites are deleted (cascade). The service must also delete the image files from `backend/uploads`                                       |
| Deleting a category | Blocked while listings use it (restrict)                                                                                                                      |
| Indexes            | Listing by seller, category, status with date (newest first) and price (filters). Favorite by listing                                                          |
| Images             | `path` relative to `backend/uploads`, `position` 0 is the cover, unique per listing                                                                            |
| Sign-in            | `passwordHash` (bcrypt) is optional so Google-only accounts work. `googleId` is unique. `emailVerifiedAt` marks verified email                                 |
| Phone visibility   | Stored on `User`; the API returns it only to signed-in users, as `session.contact` does in the frontend demo                                                  |

Not included yet: email verification and password reset tokens, messaging, and reports. These can be added in later migrations.
