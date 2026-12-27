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

The homepage, `/oglasi` and `/oglasi/:id` read listings from the API. Accounts, publishing, favorites, the cart and checkout still run in the demo. Use fictional information on localhost or HTTPS. The demo uses Web Crypto and in-memory state. Reloading or opening another tab discards demo changes. Only the language preference persists in localStorage.

- `services/demo.ts` supplies the account snapshot, subscription, sign-in, contact access, profile and favorite actions. Registration leads to a local verification button. Recovery lets the user reset a verified demo account directly. The Google button selects a shared demo identity. No mail or OAuth requests are sent. The temporary password digest only supports demo comparisons.
- `services/listings.ts` loads and maps API listings, and `hooks/useRemote.ts` tracks loading, failure and retry. Browsing sends filters, sorting and pages to the server.
- `services/catalog.ts` keeps the listings seen in the current tab so the demo favorites, cart and editor can share them. Listings published in the demo editor open from the profile but do not appear in browsing. Demo purchases mark a listing as sold only in the current tab. It supplies the shared listing snapshot, subscription and owner actions. Image previews stay in memory. A zero price means a giveaway. Sold listings remain accessible through profiles, favorites and detail links.
- `services/listingDetails.ts` finds demo listings and tracks local reports. No moderator receives them. Replace the reporting function when the team agrees on the API.
- Production needs server-managed sessions, Google identity verification, password hashing, expiring email tokens, owner checks, contact redaction, persistent profile and favorite data, listing storage, validated uploads and moderation. Replace demo email owner keys with server-issued IDs. Client guards provide navigation only.

Guests can use `/`, `/oglasi` and `/oglasi/:id`. Account routes are `/prijava`, `/registracija`, `/potrdi`, `/pozabljeno` and `/ponastavi`. Protected routes are `/objavi`, `/oglasi/:id/uredi`, `/profil` and `/priljubljeni`. Profile includes logout and active and sold listings. Delete confirmation is in the editor.
