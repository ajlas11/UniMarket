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

## Frontend demo and integration boundaries

Accounts, listings and favorites use the API. The cart, checkout and reports still run in the demo with in-memory state, and reloading discards them. Use fictional information on localhost or HTTPS.

- `services/session.ts` registers, signs in and restores the account from the JWT. The token is kept in localStorage until logout or a 401 response. Move it to an HttpOnly cookie if the team adopts that flow, because scripts can read localStorage. It also updates the profile. Email verification, password recovery and Google sign-in have no API yet, so their demo screens were removed. `/pozabljeno` shows a placeholder.
- `services/listings.ts` loads, creates, updates, sells and deletes listings, and `hooks/useRemote.ts` tracks loading, failure and retry. Browsing sends filters, sorting and pages to the server. The editor saves the listing first and then its images, so a failed upload can be retried without publishing twice.
- `services/tutoring.ts` covers tutor profiles, help requests and inquiries. Pages are `/tutorji`, `/tutorji/:id`, `/iscem-pomoc` and `/iscem-pomoc/:id`. Editing and `/povprasevanja` require sign-in. The server shares contact details only after an inquiry is accepted.
- `services/favorites.ts` loads favorites after sign-in, updates hearts at once and restores them if a request fails.
- `services/catalog.ts` shares the listings loaded in the current tab with the favorites page and the demo cart. Demo purchases mark a listing as sold only in the current tab. A zero price means a giveaway. Sold listings remain accessible through profiles, favorites and detail links.
- `services/listingDetails.ts` finds loaded listings and tracks local reports. No moderator receives them. Replace the reporting function when the team agrees on the API.
- Production still needs a session decision, email verification and recovery, Google identity verification, file storage outside the server disk where hosting requires it, and moderation. Client guards provide navigation only.

Guests can use `/`, `/oglasi` and `/oglasi/:id`. Account routes are `/prijava` and `/registracija`. Protected routes are `/objavi`, `/oglasi/:id/uredi`, `/profil` and `/priljubljeni`. Profile includes logout and active and sold listings. Delete confirmation is in the editor.
