import { categories } from '../mocks/marketplace.ts';
import type { Listing } from '../types/marketplace';
import { ApiError, baseUrl, getJson } from './api.ts';
import { catalog } from './catalog.ts';
import { findListing, relatedListings } from './listingDetails.ts';
import type { Criteria } from './marketplace';

export type ApiListing = {
  id: string;
  title: string;
  description: string;
  price: number;
  category: { slug: string; name: string };
  condition: 'new' | 'used';
  sold: boolean;
  location: string;
  images: { url: string; alt: string }[];
  seller: { id: number; name: string };
  createdAt: string;
};
type ApiPage = {
  items: ApiListing[];
  total: number;
  page: number;
  pages: number;
};
export type ListingPage = {
  items: Listing[];
  total: number;
  current: number;
  pages: number;
};
export type ListingDetail = { listing?: Listing; related: Listing[] };

const maxPrice = 1_000_000;
const maxPage = 1_000_000;
const slug = (key: string) => key.replace('categories.', '');

export function toListing(item: ApiListing): Listing {
  const [cover, ...others] = item.images.map(({ url, alt }) => ({
    image: new URL(url, baseUrl).href,
    alt: alt || 'image',
  }));
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    price: item.price,
    category:
      categories.find(({ key }) => slug(key) === item.category.slug)?.label ??
      item.category.name,
    condition: item.condition === 'new' ? 'newItem' : 'used',
    sold: item.sold,
    location: item.location,
    image: cover?.image ?? '',
    alt: cover?.alt ?? 'noImage',
    additionalImages: others,
    seller: item.seller.name,
    // Demo accounts use emails, so server sellers never match one.
    owner: 'user-' + item.seller.id,
    createdAt: item.createdAt,
  };
}

/** Returns the API query, or undefined when no listing can match. */
export function listingQuery(criteria: Criteria): string | undefined {
  const { q, kategorija, min, max, sort, page } = criteria;
  if (Number(min) > maxPrice) return undefined;
  const key = categories.find(({ label }) => label === kategorija)?.key;
  const values = {
    q,
    category: key ? slug(key) : '',
    minPrice: min,
    maxPrice: max && String(Math.min(Number(max), maxPrice)),
    sort: sort === 'newest' ? '' : sort,
    page: /^[1-9]\d*$/.test(page)
      ? String(Math.min(Number(page), maxPage))
      : '',
  };
  return new URLSearchParams(
    Object.entries(values).filter(([, value]) => value),
  ).toString();
}

const withTimeout = (signal: AbortSignal) =>
  AbortSignal.any([signal, AbortSignal.timeout(10_000)]);

export async function loadListings(
  query: string | undefined,
  signal: AbortSignal,
): Promise<ListingPage> {
  if (query === undefined) return { items: [], total: 0, current: 1, pages: 1 };
  const params = new URLSearchParams(query);
  const request = () =>
    getJson<ApiPage>('/listings?' + params, withTimeout(signal));
  let result = await request();
  if (result.page > result.pages && result.pages > 0) {
    params.set('page', String(result.pages));
    result = await request();
  }
  return {
    items: catalog.receive(result.items.map(toListing)),
    total: result.total,
    current: result.pages ? result.page : 1,
    pages: result.pages,
  };
}

export async function loadDetail(
  id: string | undefined,
  signal: AbortSignal,
): Promise<ListingDetail> {
  const items = catalog.snapshot();
  const known = findListing(items, id);
  // Listings published in the demo editor exist only in this tab.
  if (known && !catalog.isRemote(known.id))
    return {
      listing: known,
      related: relatedListings(
        items.filter((item) => !item.sold),
        known,
      ),
    };
  if (!id) return { related: [] };
  const path = '/listings/' + encodeURIComponent(id);
  try {
    const [listing, related] = await Promise.all([
      getJson<ApiListing>(path, withTimeout(signal)),
      // Suggestions are optional and must not hide the listing.
      getJson<ApiListing[]>(path + '/related', withTimeout(signal)).catch(
        () => [],
      ),
    ]);
    const [current, ...others] = catalog.receive(
      [listing, ...related].map(toListing),
    );
    return { listing: current, related: others };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404)
      return { related: [] };
    throw error;
  }
}
