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
