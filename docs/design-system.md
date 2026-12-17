# UniMarket frontend

Use English identifiers and Slovenian copy. Place shared controls in frontend/src/components, route views in pages and navigation in layouts/MainLayout.tsx. Register public pages as children of MainLayout in App.tsx. Replace the corresponding placeholder when implementing a page.

## Tailwind 4

The @theme block in frontend/src/index.css defines the following utilities. Prefix color names with bg-, text- or border-.

| Token   | Value   | Use                                    |
| ------- | ------- | -------------------------------------- |
| forest  | #183D36 | Primary actions, headings and hero     |
| pine    | #102E28 | Hover and text on apricot              |
| cream   | #F7F5EF | Page background and inverse text       |
| apricot | #E9A15B | Accent on dark surfaces or action fill |
| sage    | #DCE7D8 | Secondary panel and badge              |
| ink     | #202723 | Body text                              |
| muted   | #626B65 | Secondary text on light surfaces       |
| surface | #FFFFFF | Inputs and cards                       |
| line    | #E3E5DD | Dividers                               |
| error   | #B91C1C | Errors on white                        |
| success | #15803D | Success on white                       |

Use locally served Manrope Variable (font-heading, weight 800) for headings and branding. Inter Variable (font-sans) covers body and controls. Use text-base for body, text-sm for controls, text-xs for metadata and text-2xl to text-3xl for section headings. Pair feedback colors with explicit messages.

Container is 92% wide up to 1280px. MainLayout already provides one. Use gaps of 8–12px within actions, 12–24px between cards and 48–56px between sections. Use rounded-xl controls, rounded-2xl cards and rounded-3xl panels. Test at 360px. Keep focus rings visible and interactive targets at least 44px.

## Components

Import shared controls from ../components/ui in a page.

```tsx
<SectionHeading>Prijava</SectionHeading>
<label htmlFor="email">E-poštni naslov</label>
<Input id="email" name="email" type="email" required />
<Button type="submit" disabled={pending}>Prijava</Button>
<Button to="/">Domov</Button>
```

- Button defaults to primary and type button. Use variant="accent" or "outline" on dark panels. Pass to for navigation. Disable only native actions.
- IconButton requires a Slovenian aria-label. Use Lucide icons around 20–24px. Label every Input and associate help text with aria-describedby.
- SearchInput is a standalone GET form targeting /oglasi?q=…. Category links use kategorija. These parameters are provisional UI conventions.
- Badge labels short states. Card wraps article content. SectionHeading accepts an optional action. LoadingSpinner announces loading. EmptyState accepts explanatory children and a next action.
- Logo.tsx provides variant="horizontal", "stacked" or "icon" and tone="dark" or "light". Use light on forest. Keep public/favicon.svg in sync.
- ListingCard accepts a Listing from types/marketplace.ts. Use alignPrice in the marketplace grid. Favorite buttons use the shared demo session. The eight categories, prices and original SVG illustrations are examples, independent of the database.
- Home uses HeroArt. The existing Welcome connectivity view lives at /status. The shared API client remains in services/api.ts.

## Marketplace browsing

Use /oglasi with q for a keyword, kategorija for the exact category label, min and max for inclusive euro amounts, sort for newest, oldest, asc or desc, and page for the one-based page number. Omitted values default to unrestricted browsing, newest first and page 1. Try `/oglasi?q=slušalke&kategorija=Elektronika&min=25&max=55&sort=asc`.

The hook reads applied criteria from the URL. The form holds drafts until submission. The local browse function filters and sorts before returning 12 items per page. Run `npm test -w frontend` from the repository root to test the logic. These URL parameters are frontend conventions only.
