import type { Listing } from '../types/marketplace';
import { session } from './demo.ts';
// Listings seen in this tab: loaded from the API or published in the demo.
let items: Listing[] = [];
const remote = new Set<string>();
const purchased = new Set<string>();
const listeners = new Set<() => void>();
function update(next: Listing[]) {
  items = next;
  listeners.forEach((fn) => fn());
}
export function canPurchase(item: Listing) {
  const buyer = session.snapshot();
  return !item.sold && (!buyer || item.owner !== buyer.email);
}
export const catalog = {
  snapshot: () => items,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  isRemote: (id: string) => remote.has(id),
  /** Stores listings from the API and returns their current versions. */
  receive(incoming: readonly Listing[]) {
    const next = new Map(items.map((item) => [item.id, item]));
    const received = incoming.map((listing) => {
      // Demo purchases are not sent to the server yet.
      const item = purchased.has(listing.id)
        ? { ...listing, sold: true }
        : listing;
      const known = next.get(item.id);
      remote.add(item.id);
      // Keep unchanged objects because checkout compares listing versions.
      if (known && JSON.stringify(known) === JSON.stringify(item)) return known;
      next.set(item.id, item);
      return item;
    });
    if (received.some((item) => !items.includes(item)))
      update([...next.values()]);
    return received;
  },
  refreshSeller() {
    const user = session.snapshot();
    if (user)
      update(
        items.map((item) =>
          item.owner === user.email ? { ...item, seller: user.name } : item,
        ),
      );
  },
  save(item: Listing) {
    const user = session.snapshot();
    const existing = items.find((i) => i.id === item.id);
    if (
      !user ||
      item.owner !== user.email ||
      (existing &&
        (existing.owner !== user.email || (existing.sold && !item.sold)))
    )
      return false;
    update(
      existing
        ? items.map((i) => (i === existing ? item : i))
        : [item, ...items],
    );
    return true;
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
  remove(id: string) {
    const owner = session.snapshot()?.email;
    if (!owner || !items.some((i) => i.id === id && i.owner === owner))
      return false;
    update(items.filter((i) => i.id !== id));
    return true;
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
