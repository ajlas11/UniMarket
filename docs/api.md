# REST API

Local base URL is http://localhost:3000/api. Use JSON and coordinate contract changes with both workspaces.

## GET /health

No authentication, parameters or request body. Returns HTTP 200 with application/json.

```json
{ "status": "ok" }
```

Run `curl -i -H 'Origin: http://localhost:5173' http://localhost:3000/api/health` to check the response and allowed origin. The endpoint reports process availability only.

Unknown routes return 404. Malformed JSON returns 400. Unexpected errors return 500 with a generic Slovenian message. Errors use a JSON object with an error string. Authentication and marketplace endpoints are pending team agreement.

## Proposed marketplace and authentication endpoints

Status: **draft for review**. Nothing below is implemented yet. The shapes follow the proposed Prisma models (see docs/database.md) and the fields the frontend already uses in its mock services, so the frontend can switch from mocks to the API with minimal changes.

### Conventions

- Prices are euro amounts with up to two decimals in JSON (`12.5`). The backend stores them as `priceCents`.
- Dates are ISO 8601 strings in UTC.
- IDs of users and listings are UUID strings.
- Authentication uses an httpOnly session cookie set by `POST /auth/login`. The frontend sends requests with `credentials: 'include'`, and CORS must allow credentials for `FRONTEND_ORIGIN`.
- 🔒 marks endpoints that need a signed-in user. Without a session they return 401.
- Errors keep the existing format `{ "error": "<Slovenian message>" }`. Status codes: 400 invalid input, 401 not signed in, 403 not the owner, 404 not found, 409 conflict (for example an email that already exists).

### Listing object

```json
{
  "id": "6f1c…",
  "title": "Učbenik Programiranje 1",
  "description": "Malo rabljen, brez podčrtovanja.",
  "price": 15,
  "category": { "slug": "books", "name": "Knjige" },
  "condition": "used",
  "sold": false,
  "location": "FRI, Ljubljana",
  "images": [{ "url": "/uploads/6f1c/0.jpg", "alt": "Naslovnica" }],
  "seller": { "id": "a2b9…", "name": "Ana" },
  "createdAt": "2026-12-17T20:15:00.000Z"
}
```

`condition` is `new` or `used`. The first image is the cover. The seller's phone number is not part of this object.

### Categories

| Method | Path          | Description                                               |
| ------ | ------------- | --------------------------------------------------------- |
| GET    | `/categories` | All categories: `[{ "slug": "books", "name": "Knjige" }]` |

### Listings

| Method | Path                                | Description                                                                                                                       |
| ------ | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/listings`                         | Browse active listings (query parameters below)                                                                                   |
| GET    | `/listings/:id`                     | One listing, or 404                                                                                                               |
| GET    | `/listings/:id/related`             | Up to 4 other listings from the same category                                                                                     |
| GET    | `/listings/:id/contact` 🔒          | `{ "phone": "+386 …" }` of the seller; `phone` is `null` if not set                                                               |
| POST   | `/listings` 🔒                      | Create a listing. Body: `title`, `description`, `price`, `category` (slug), `condition`, `location`. Returns 201 with the listing |
| PATCH  | `/listings/:id` 🔒                  | Owner only. Any of the create fields, plus `sold` (boolean)                                                                       |
| DELETE | `/listings/:id` 🔒                  | Owner only. Also deletes its image files. Returns 204                                                                             |
| POST   | `/listings/:id/images` 🔒           | Owner only. `multipart/form-data` field `images`: JPEG or PNG, at most 5 MB each and 5 per listing. Returns the updated listing   |
| DELETE | `/listings/:id/images/:position` 🔒 | Owner only. Removes one image. Returns 204                                                                                        |

`GET /listings` query parameters, all optional:

| Parameter  | Meaning                                                     |
| ---------- | ----------------------------------------------------------- |
| `q`        | Text searched in title and description, case-insensitive    |
| `category` | Category slug                                               |
| `minPrice` | Lowest price in euros                                       |
| `maxPrice` | Highest price in euros                                      |
| `sort`     | `newest` (default), `oldest`, `asc` (price), `desc` (price) |
| `page`     | Page number from 1; 12 listings per page                    |
| `seller`   | User id, to show one user's listings on their profile       |

Response:

```json
{ "items": [/* listings */], "total": 37, "page": 1, "pages": 4 }
```

Invalid prices (negative, more than two decimals, `minPrice` above `maxPrice`) return 400.

### Authentication

| Method | Path             | Description                                                                                                                     |
| ------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/auth/register` | Body `{ email, password }`, password at least 8 characters. Sends a verification email. Returns 201, or 409 if the email exists |
| POST   | `/auth/verify`   | Body `{ token }` from the email. Signs the user in                                                                              |
| POST   | `/auth/login`    | Body `{ email, password }`. Sets the session cookie and returns the user. Wrong or unverified credentials return 401            |
| POST   | `/auth/logout`   | Clears the session cookie. Returns 204                                                                                          |
| GET    | `/auth/me`       | Current user, or 401                                                                                                            |
| POST   | `/auth/forgot`   | Body `{ email }`. Always returns 204, so it does not reveal which emails exist                                                  |
| POST   | `/auth/reset`    | Body `{ token, password }`. Sets a new password                                                                                 |

Google sign-in is planned for later and is not part of this proposal.

User object (only ever returned to that user):

```json
{
  "id": "a2b9…",
  "email": "ana@student.uni-lj.si",
  "name": "Ana",
  "phone": "+386 40 000 000"
}
```

### Profile and favorites

| Method | Path                       | Description                                            |
| ------ | -------------------------- | ------------------------------------------------------ |
| PATCH  | `/users/me` 🔒             | Body `{ name, phone }`. Returns the updated user       |
| GET    | `/favorites` 🔒            | The user's favorite listings, newest first             |
| PUT    | `/favorites/:listingId` 🔒 | Add a favorite. Returns 204, also if it already exists |
| DELETE | `/favorites/:listingId` 🔒 | Remove a favorite. Returns 204                         |

### Not included yet

Reporting listings (the frontend has a demo button for it), messaging between users, and admin endpoints. These need new models first.
