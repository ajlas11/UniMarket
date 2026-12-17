# REST API

Local base URL is http://localhost:3000/api. Use JSON and coordinate contract changes with both workspaces.

## GET /health

No authentication, parameters or request body. Returns HTTP 200 with application/json.

```json
{ "status": "ok" }
```

Run `curl -i -H 'Origin: http://localhost:5173' http://localhost:3000/api/health` to check the response and allowed origin. The endpoint reports process availability only.

Unknown routes return 404. Malformed JSON returns 400. Unexpected errors return 500 with a generic Slovenian message. Errors use a JSON object with an error string. Authentication and marketplace endpoints are pending team agreement.
