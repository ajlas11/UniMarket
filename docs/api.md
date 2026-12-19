# REST API

Local base URL is http://localhost:3000/api. Use JSON and coordinate contract changes with both workspaces.

## GET /health

No authentication, parameters or request body. Returns HTTP 200 with application/json.

```json
{ "status": "ok" }
```

Run `curl -i -H 'Origin: http://localhost:5173' http://localhost:3000/api/health` to check the response and allowed origin. The endpoint reports process availability only.

Unknown routes return 404. Malformed JSON returns 400. Unexpected errors return 500 with a generic Slovenian message. Errors use a JSON object with an error string. Marketplace endpoints are pending team agreement.

## Authentication

Passwords are hashed with bcrypt. Successful registration and login return a JWT that the client sends as `Authorization: Bearer <token>` on protected requests. The response never contains the password hash. Error messages are in Slovenian.

### POST /auth/register

Body with required fields. Email is stored in lowercase. The password must have 8 to 72 characters.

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

### POST /auth/login

Body `{ "email": "...", "password": "..." }`. Returns 200 with the same shape as registration, 400 for missing fields and 401 for a wrong email or password.

### GET /auth/me

Requires the Bearer token. Returns 200 with `{ "user": { ... } }` or 401 if the token is missing, invalid or expired. Logout is handled on the client by discarding the token.
