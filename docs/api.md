# REST API

## Base URL and conventions

Local base URL is http://localhost:3000/api. Paths below are relative to this URL. Send JSON bodies with `Content-Type: application/json`. CORS allows the configured frontend origin. Coordinate contract changes with both workspaces.

## Currently implemented API

### Health and error handling

#### GET /health

No authentication, parameters or request body. Returns HTTP 200 with application/json.

```json
{ "status": "ok" }
```

Run `curl -i -H 'Origin: http://localhost:5173' http://localhost:3000/api/health` to check the response and allowed origin. The endpoint reports process availability only.

Unknown routes return 404. Malformed JSON returns 400. Unexpected errors return 500 with a generic Slovenian message. Errors use a JSON object with a single string field, for example `{ "error": "Vir ne obstaja." }`.

### JWT Bearer authentication

Passwords are hashed with bcrypt. Successful registration and login return a JWT that the client sends as `Authorization: Bearer <token>` on protected requests. The response never contains the password hash. Error messages are in Slovenian.

#### POST /auth/register

All four fields are required strings. The server trims and lowercases the email (valid format, up to 254 characters) and trims each name (1–100 characters). The password must have 8 to 72 characters.

```json
{
  "email": "ana.novak@student.uni-lj.si",
  "password": "varnoGeslo123",
  "firstName": "Ana",
  "lastName": "Novak"
}
```

Returns 201 with the token and user. Returns 400 for missing or invalid fields and 409 if the email is already registered.

```json
{
  "token": "<jwt>",
  "user": {
    "id": 1,
    "email": "ana.novak@student.uni-lj.si",
    "firstName": "Ana",
    "lastName": "Novak",
    "createdAt": "2026-12-17T22:00:00.000Z"
  }
}
```

#### POST /auth/login

Body `{ "email": "...", "password": "..." }`. Returns 200 with the same shape as registration, 400 for missing or empty credentials and 401 for a wrong email or password.

#### GET /auth/me

Requires the Bearer token. Returns 200 with `{ "user": { ... } }` or 401 if the token is missing, invalid or expired, or the user no longer exists. Logout is handled on the client by discarding the token.

### Basic listings

All three routes are public. Listings live in memory in one server process and disappear on restart. Each listing has a numeric `id`, strings `title`, `description` and `category`, a numeric `price` and an ISO timestamp `createdAt`.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/listings` | 200 with a plain array in reverse insertion order. Optional filters combine. `q` matches a case-insensitive substring of the title only, `category` matches exactly and `minPrice` and `maxPrice` are inclusive numeric bounds. |
| GET | `/listings/:id` | 200 with the listing matching the numeric ID, or 404. |
| POST | `/listings` | Provide nonempty strings for `title`, `description` and `category` and a finite number ≥ 0 for `price`. Strings are trimmed. Returns 201 with the new listing or 400 for invalid fields. |

The server does not enforce a two-decimal price limit or validate filter ranges. There is no pagination, selectable sorting, seller association, image handling or persistent listing storage.

## Proposed marketplace API

**Draft for review.** The rest of this document describes proposals and open decisions. Where paths overlap, the implemented section above describes current behavior. These draft shapes reflect the original API proposal and frontend mock services. The [database schema](database.md) keeps integer user IDs, separate names and UUID listing IDs. The current listings router still uses numeric in-memory IDs.

### Conventions

- Prices are euro amounts with up to two decimals in JSON (`12.5`). The proposal stores them as `priceCents`.
- Dates are ISO 8601 strings in UTC.
- IDs of users and listings are UUID strings.
- The cookie option uses an HttpOnly session cookie set by `POST /auth/login`. The frontend sends requests with `credentials: 'include'`, and CORS must allow credentials for `FRONTEND_ORIGIN`.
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

### Proposed listings

| Method | Path                                | Description                                                                                                                       |
| ------ | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/listings`                         | Browse active listings (query parameters below)                                                                                   |
| GET    | `/listings/:id`                     | One listing, or 404                                                                                                               |
| GET    | `/listings/:id/related`             | Up to 4 other listings from the same category                                                                                     |
| POST   | `/listings` 🔒                      | Create a listing. Body: `title`, `description`, `price`, `category` (slug), `condition`, `location`. Returns 201 with the listing |
| PATCH  | `/listings/:id` 🔒                  | Owner only. Any of the create fields, plus `sold` (boolean)                                                                       |
| DELETE | `/listings/:id` 🔒                  | Owner only. Also deletes its image files. Returns 204                                                                             |

### Filtering, sorting and pagination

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

Example response for an empty result (each item otherwise follows the listing object above).

```json
{ "items": [], "total": 0, "page": 1, "pages": 0 }
```

Invalid prices (negative, more than two decimals, `minPrice` above `maxPrice`) return 400.

### Proposed image management

| Method | Path | Description |
| --- | --- | --- |
| POST   | `/listings/:id/images` 🔒           | Owner only. `multipart/form-data` field `images`: JPEG or PNG, at most 5 MB each and 5 per listing. Returns the updated listing   |
| DELETE | `/listings/:id/images/:position` 🔒 | Owner only. Removes one image. Returns 204                                                                                        |

### Proposed seller contact

| Method | Path | Description |
| --- | --- | --- |
| GET    | `/listings/:id/contact` 🔒          | `{ "phone": "+386 …" }` of the seller; `phone` is `null` if not set                                                               |

## Proposed authentication extensions

The team can retain Bearer JWTs and client-side logout or adopt the session-cookie flow below. No decision has been made. The following table describes the cookie proposal, including changes to existing routes. Email verification and password recovery are also proposals.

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

## Proposed profile management and favorites

| Method | Path                       | Description                                            |
| ------ | -------------------------- | ------------------------------------------------------ |
| PATCH  | `/users/me` 🔒             | Body `{ name, phone }`. Returns the updated user       |
| GET    | `/favorites` 🔒            | The user's favorite listings, newest first             |
| PUT    | `/favorites/:listingId` 🔒 | Add a favorite. Returns 204, also if it already exists |
| DELETE | `/favorites/:listingId` 🔒 | Remove a favorite. Returns 204                         |

## Pending team decisions

- Choose between Bearer JWTs and HttpOnly sessions, including logout, CORS and the registration response.
- Agree on verification and recovery requirements, the public representation of integer user IDs and separate names, and phone visibility.
- Agree on the transition from public in-memory listings to persistent listings with ownership checks, category objects, price conversion and paginated responses.

## Out-of-scope functionality

Reporting listings (the frontend has a demo button for it), messaging between users, and admin endpoints. These need new models first.
