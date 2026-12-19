import type { Listing } from '../types/marketplace';
export function findListing(items: Listing[], id: string | undefined) {
  return items.find((item) => item.id === id);
}
export function relatedListings(items: Listing[], current: Listing) {
  return items
    .filter(
      (item) => item.category === current.category && item.id !== current.id,
    )
    .slice(0, 4);
}
export type DetailResult = {
  id: string | undefined;
  listing?: Listing;
  error?: boolean;
};
export async function loadListing(
  items: Listing[],
  id: string | undefined,
): Promise<DetailResult> {
  return { id, listing: findListing(items, id) };
}

const reports = new Set<string>();
export function reportListing(id: string) {
  reports.add(id);
  return new Set(reports);
}
export function reportedListings() {
  return new Set(reports);
}
