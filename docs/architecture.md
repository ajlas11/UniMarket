# Architecture and scope

The browser loads the React app from Vite. BrowserRouter maps / to Home in MainLayout (see [design system](design-system.md)) and /status to Welcome, which uses the shared API client to request health on mount. Express applies CORS and JSON parsing before dispatching routes. Error handlers come last. Keep app creation independent of the listening socket so tests can choose a port.

For future modules, route handlers should delegate HTTP work to controllers and business logic to services. Services will use Prisma for PostgreSQL access. The current health route has no database dependency.

## Planned first release

- Support registration, login, logout and profile management. Hash passwords with bcrypt. Authenticate protected requests and check authorization on the server.
- Let users view their own listings and create, edit and delete only their own listings. Include title, description, price, category and images.
- Show a seller's phone number only to authenticated buyers. Exclude it from unauthorized API responses.
- Allow users to save favorites. Support keyword search and category and price filters.
- Store JPG and PNG files on the server filesystem under backend/uploads, with paths in PostgreSQL. Validate format and enforce 5 MB per file and five images per listing on the server.
- Support responsive layouts from 360 px wide. Test search with at least 1,000 listings and require results within two seconds.
- Exclude internal messaging and payments from the initial release.

These are future acceptance criteria. The starter provides connectivity only.
