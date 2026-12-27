import type { Listing } from '../types/marketplace';
import { session } from './session.ts';
// Listings loaded from the API in this tab.
let items: Listing[] = [];
const purchased = new Set<string>();
const listeners = new Set<() => void>();
function update(next: Listing[]) {
  items = next;
  listeners.forEach((fn) => fn());
}
export function canPurchase(item: Listing) {
  const buyer = session.snapshot();
  return !item.sold && (!buyer || item.owner !== buyer.owner);
}
export const catalog = {
  snapshot: () => items,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  /** Stores listings from the API and returns their current versions. */
  receive(incoming: readonly Listing[]) {
    const next = new Map(items.map((item) => [item.id, item]));
    const received = incoming.map((listing) => {
      // Demo purchases are not sent to the server yet.
      const item = purchased.has(listing.id)
        ? { ...listing, sold: true }
        : listing;
      const known = next.get(item.id);
      // Keep unchanged objects because checkout compares listing versions.
      if (known && JSON.stringify(known) === JSON.stringify(item)) return known;
      next.set(item.id, item);
      return item;
    });
    if (received.some((item) => !items.includes(item)))
      update([...next.values()]);
    return received;
  },
  purchase(reviewed: readonly Listing[]) {
    const ids = new Set(reviewed.map((item) => item.id));
    // Require the same immutable listing versions the buyer reviewed.
    if (
      !session.snapshot() ||
      !ids.size ||
      ids.size !== reviewed.length ||
      reviewed.some((item) => !items.includes(item) || !canPurchase(item))
    )
      return false;
    ids.forEach((id) => purchased.add(id));
    update(
      items.map((item) => (ids.has(item.id) ? { ...item, sold: true } : item)),
    );
    return true;
  },
  /** Forgets a listing that no longer exists on the server. */
  remove(id: string) {
    if (items.some((item) => item.id === id))
      update(items.filter((item) => item.id !== id));
  },
};
export function validImages(
  files: Pick<File, 'type' | 'size'>[],
  count: number,
) {
  return (
    files.length + count <= 5 &&
    files.every(
      (f) =>
        ['image/jpeg', 'image/png'].includes(f.type) &&
        f.size > 0 &&
        f.size <= 5 * 1024 * 1024,
    )
  );
}
export async function readImage(file: File) {
  const image = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const photo = new Image();
  photo.src = image;
  await photo.decode();
  return { image, alt: 'image' };
}
