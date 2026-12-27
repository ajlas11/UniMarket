import { categories } from '../mocks/marketplace.ts';
import type { Listing } from '../types/marketplace';
import { ApiError, baseUrl, getJson } from './api.ts';
import { catalog } from './catalog.ts';
import type { Criteria } from './marketplace';
import { ownerKey, session } from './session.ts';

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

export const maxPrice = 1_000_000;
const maxPage = 1_000_000;
const slug = (key: string) => key.replace('categories.', '');
const listingPath = (id: string) => '/listings/' + encodeURIComponent(id);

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
    owner: ownerKey(item.seller.id),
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

export async function loadListings(
  query: string | undefined,
  signal: AbortSignal,
): Promise<ListingPage> {
  if (query === undefined) return { items: [], total: 0, current: 1, pages: 1 };
  const params = new URLSearchParams(query);
  const request = () => getJson<ApiPage>('/listings?' + params, signal);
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

/** Returns undefined when the listing does not exist. */
export async function loadListing(
  id: string | undefined,
  signal: AbortSignal,
): Promise<Listing | undefined> {
  if (!id) return undefined;
  try {
    const item = await getJson<ApiListing>(listingPath(id), signal);
    return catalog.receive([toListing(item)])[0];
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error;
    catalog.remove(id);
    return undefined;
  }
}

export async function loadDetail(
  id: string | undefined,
  signal: AbortSignal,
): Promise<ListingDetail> {
  if (!id) return { related: [] };
  const [listing, related] = await Promise.all([
    loadListing(id, signal),
    // Suggestions are optional and must not hide the listing.
    getJson<ApiListing[]>(listingPath(id) + '/related', signal).catch(() => []),
  ]);
  return { listing, related: catalog.receive(related.map(toListing)) };
}

/** Loads all active and sold listings of one seller. */
export async function loadSellerListings(
  seller: string,
  signal: AbortSignal,
): Promise<Listing[]> {
  const load = (page: number) =>
    getJson<ApiPage>('/listings?seller=' + seller + '&page=' + page, signal);
  const first = await load(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pages - 1) }, (_, i) => load(i + 2)),
  );
  return catalog.receive(
    [first, ...rest].flatMap(({ items }) => items).map(toListing),
  );
}

export type ListingInput = Pick<
  Listing,
  'title' | 'description' | 'price' | 'category' | 'condition' | 'location'
>;
function toApiInput({ category, condition, ...input }: ListingInput) {
  const key = categories.find(({ label }) => label === category)?.key;
  return {
    ...input,
    category: key ? slug(key) : category,
    condition: condition === 'newItem' ? 'new' : 'used',
  };
}
async function send(
  method: 'POST' | 'PATCH',
  path: string,
  body: object,
): Promise<Listing> {
  const item = await session.request<ApiListing>(path, { method, body });
  return catalog.receive([toListing(item)])[0];
}
export const createListing = (input: ListingInput) =>
  send('POST', '/listings', toApiInput(input));
export const updateListing = (id: string, input: ListingInput) =>
  send('PATCH', listingPath(id), toApiInput(input));
export const markSold = (id: string) =>
  send('PATCH', listingPath(id), { sold: true });
export function uploadImages(id: string, files: readonly File[]) {
  const body = new FormData();
  for (const file of files) body.append('images', file);
  return send('POST', listingPath(id) + '/images', body);
}
export const deleteImage = (id: string, position: number) =>
  session.request<void>(listingPath(id) + '/images/' + position, {
    method: 'DELETE',
  });
export const loadContact = (id: string, signal: AbortSignal) =>
  session.request<{ phone: string | null }>(listingPath(id) + '/contact', {
    signal,
  });
export async function deleteListing(id: string) {
  await session.request<void>(listingPath(id), { method: 'DELETE' });
  catalog.remove(id);
}
