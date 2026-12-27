import type { Listing } from '../types/marketplace';
export function findListing(items: Listing[], id: string | undefined) {
  return items.find((item) => item.id === id);
}
const reports = new Set<string>();
export function reportListing(id: string) {
  reports.add(id);
  return new Set(reports);
}
export function reportedListings() {
  return new Set(reports);
}
