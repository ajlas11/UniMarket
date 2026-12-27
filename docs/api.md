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
    "phone": null,
    "createdAt": "2026-12-17T22:00:00.000Z"
  }
}
```

#### POST /auth/login

Body `{ "email": "...", "password": "..." }`. Returns 200 with the same shape as registration, 400 for missing or empty credentials and 401 for a wrong email or password.

#### GET /auth/me

Requires the Bearer token. Returns 200 with `{ "user": { ... } }` or 401 if the token is missing, invalid or expired, or the user no longer exists. Logout is handled on the client by discarding the token.

### Profile

#### PATCH /users/me

Requires the Bearer token. Accepts any of `firstName`, `lastName` (1–100 characters) and `phone` (6 to 20 characters: digits, spaces, `()-` and a leading `+`; `null` or an empty string removes it). Returns 200 with `{ "user": { ... } }` in the same shape as registration, 400 or 401. Other fields are ignored.

### Marketplace listings

Listings are stored in PostgreSQL. 🔒 marks routes that require the Bearer token and return 401 without it. Only the seller can change or delete a listing. Other signed-in users receive 403.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/categories` | 200 with all categories: `[{ "slug": "books", "name": "Učbeniki in študijsko gradivo" }]`. |
| GET | `/listings` | 200 with one page of listings. See the query parameters below. |
| GET | `/listings/:id` | 200 with the listing, including sold ones, or 404. |
| GET | `/listings/:id/related` | 200 with an array of up to 4 other active listings from the same category, or 404. |
| POST | `/listings` 🔒 | Requires `title`, `description`, `price`, `category` (slug), `condition` and `location`. Returns 201 with the listing or 400. |
| PATCH | `/listings/:id` 🔒 | Accepts any of the create fields and `sold` (boolean). Returns 200 with the listing, 400, 403 or 404. |
| DELETE | `/listings/:id` 🔒 | Also deletes the image files. Returns 204, 403 or 404. |
| POST | `/listings/:id/images` 🔒 | `multipart/form-data` with 1 to 5 files in `images`. Appends them and returns 200 with the listing, 400, 403 or 404. |
| DELETE | `/listings/:id/images/:position` 🔒 | Removes the image at a zero-based position in `images` and shifts later ones. Returns 204, 403 or 404. |
| GET | `/listings/:id/contact` 🔒 | 200 with `{ "phone": "+386 40 123 456" }`, where `phone` is `null` if not set, or 404. |

Text fields are trimmed and required. `title` and `location` allow 120 characters and `description` 5000. `price` is a number of euros from 0 to 1,000,000 with up to two decimals. Zero means a giveaway. `condition` is `new` or `used`.

```json
{
  "id": "0b6f6a5e-3f0e-4c0e-9d53-1f2f5a1c7e11",
  "title": "Učbenik Programiranje 1",
  "description": "Malo rabljen, brez podčrtovanja.",
  "price": 15,
  "category": { "slug": "books", "name": "Učbeniki in študijsko gradivo" },
  "condition": "used",
  "sold": false,
  "location": "FRI, Ljubljana",
  "images": [],
  "seller": { "id": 1, "name": "Ana" },
  "createdAt": "2026-12-17T20:15:00.000Z"
}
```

`seller.name` is the first name only. The last name, email and phone number are never included. The first of `images` is the cover, for example `{ "url": "/uploads/<listing id>/<name>.jpg", "alt": "" }`. URLs are relative to the server origin, not to `/api`.

Images must be JPEG or PNG, up to 5 MB each and 5 per listing. The server checks the content, limits the longer side to 1600 px and removes metadata such as GPS coordinates. If any file is invalid, none are stored.

`GET /listings` query parameters are optional and combine:

| Parameter | Meaning |
| --- | --- |
| `q` | Text searched in title and description, case-insensitive |
| `category` | Category slug |
| `minPrice`, `maxPrice` | Inclusive price bounds in euros |
| `sort` | `newest` (default), `oldest`, `asc` (price) or `desc` (price) |
| `page` | Page number from 1, with 12 listings per page |
| `seller` | Numeric user ID. Includes that seller's sold listings. Without it only active listings are returned |

```json
{ "items": [], "total": 0, "page": 1, "pages": 0 }
```

Invalid prices, sorting, page or seller values return 400. An unknown category or a page past the end returns no items.

### Favorites

All routes require the Bearer token and only affect the signed-in user.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/favorites` | 200 with an array of saved listings, newest first. Includes sold listings. |
| PUT | `/favorites/:listingId` | Saves a listing. Returns 204, also if it is already saved, or 404. |
| DELETE | `/favorites/:listingId` | Removes a saved listing. Returns 204, also if it is not saved. |

### Tutoring

Any signed-in user can publish one tutor profile and several help requests. Subjects are free text. `mode` is `online`, `inPerson` or `both`. Prices are euros per hour from 0 to 1000 with up to two decimals. 🔒 marks routes that require the Bearer token.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/tutors` | 200 with one page of visible tutors. Optional `q` (subject, faculty or description), `mode`, `maxRate` and `page`. |
| GET | `/tutors/:id` | 200 with a visible tutor by user ID, or 404. |
| GET | `/tutors/me` 🔒 | 200 with `{ "tutor": { ... } }`, or `null` without a profile. Includes a hidden profile. |
| PUT | `/tutors/me` 🔒 | Creates or replaces the profile. Returns 200 with `{ "tutor": { ... } }` or 400. |
| DELETE | `/tutors/me` 🔒 | Removes the profile. Returns 204. |
| GET | `/help-requests` | 200 with one page of open requests. Optional `q`, `mode`, `page` and `author`, which also includes that user's closed requests. |
| GET | `/help-requests/:id` | 200 with the request, or 404. |
| POST | `/help-requests` 🔒 | Requires `subject`, `description` and `mode`. `budget` is optional. Returns 201 or 400. |
| PATCH | `/help-requests/:id` 🔒 | Author only. Accepts any create field and `open` (boolean). Returns 200, 400, 403 or 404. |
| DELETE | `/help-requests/:id` 🔒 | Author only. Also removes unanswered offers. Returns 204, 403 or 404. |
| GET | `/inquiries` 🔒 | 200 with `{ "received": [], "sent": [] }`, up to 100 each, newest first. |
| POST | `/inquiries` 🔒 | Body `{ tutorId, subject, message }` or `{ helpRequestId, message }`. Returns 201, 400, 404, 409 if one already waits for a reply or 429 above 20 waiting inquiries. |
| PATCH | `/inquiries/:id` 🔒 | Recipient only. Body `{ "status": "accepted" }` or `declined`. The first answer is final. Returns 200, 400, 404 or 409. |
| DELETE | `/inquiries/:id` 🔒 | Sender only, while it waits for a reply. Returns 204 or 404. |

Lists use the same `{ items, total, page, pages }` shape as listings.

```json
{
  "id": 1,
  "name": "Ana",
  "bio": "Pomagam pri prvih korakih v programiranju.",
  "faculty": "FRI",
  "studyYear": 3,
  "languages": "slovenščina",
  "hourlyRate": 12.5,
  "mode": "both",
  "active": true,
  "subjects": ["Programiranje 1", "Analiza"]
}
```

`studyYear` (1–10) may be `null` and `languages` may be empty. A profile has 1 to 10 subjects of up to 80 characters.

An inquiry shows the other person as `person: { id, name, contact }`. `contact` is `null` until the recipient accepts. Then both people see each other's `{ email, phone }`. An inquiry is one message, not a conversation.

## Proposed marketplace API

**Draft for review.** The rest of this document describes proposals and open decisions. Where paths overlap, the implemented section above describes current behavior. These draft shapes reflect the original API proposal and frontend mock services. The [database schema](database.md) keeps integer user IDs, separate names and UUID listing IDs.

### Conventions

- Dates are ISO 8601 strings in UTC.
- The cookie option uses an HttpOnly session cookie set by `POST /auth/login`. The frontend sends requests with `credentials: 'include'`, and CORS must allow credentials for `FRONTEND_ORIGIN`.
- 🔒 marks endpoints that need a signed-in user. Without a session they return 401.
- Errors keep the existing format `{ "error": "<Slovenian message>" }`. Status codes: 400 invalid input, 401 not signed in, 403 not the owner, 404 not found, 409 conflict (for example an email that already exists).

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

## Pending team decisions

- Choose between Bearer JWTs and HttpOnly sessions, including logout, CORS and the registration response.
- Agree on verification and recovery requirements, the public representation of integer user IDs and separate names, and phone visibility.

## Out-of-scope functionality

Reporting listings (the frontend has a demo button for it), messaging between users, and admin endpoints. These need new models first.
