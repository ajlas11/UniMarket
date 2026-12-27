import { checkoutDetails, type Details, type Selection } from './checkout.ts';
import { catalog, canPurchase } from './catalog.ts';
import { session } from './session.ts';
import type { Listing } from '../types/marketplace';

export type Product = Pick<
  Listing,
  'id' | 'title' | 'seller' | 'location' | 'image' | 'price'
>;
type Order = {
  details: Details;
  id: string;
  createdAt: string;
  products: readonly Product[];
};
type Shopping = { cart: readonly Product[]; orders: readonly Order[] };
const empty: Shopping = { cart: [], orders: [] };
const accounts = new Map<string, Shopping>();
const listeners = new Set<() => void>();
const accountKey = () => session.snapshot()?.email ?? '';
const snapshot = () => accounts.get(accountKey()) ?? empty;
function publish(next: Shopping) {
  accounts.set(accountKey(), next);
  listeners.forEach((fn) => fn());
}
session.subscribe(() => {
  const current = snapshot();
  const guest = accounts.get('');
  if (accountKey() && guest?.cart.length) {
    accounts.delete('');
    const additions = guest.cart.filter(
      (product) => !current.cart.some((p) => p.id === product.id),
    );
    publish({ ...current, cart: [...current.cart, ...additions] });
  } else listeners.forEach((fn) => fn());
});

function product({
  id,
  title,
  seller,
  location,
  image,
  price,
}: Listing): Product {
  return { id, title, seller, location, image, price };
}
export function total(products: readonly Product[]) {
  return (
    products.reduce((sum, item) => sum + Math.round(item.price * 100), 0) / 100
  );
}
export const shopping = {
  snapshot,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  add(id: string) {
    const item = catalog.snapshot().find((i) => i.id === id);
    const current = snapshot();
    if (!item || !canPurchase(item) || current.cart.some((i) => i.id === id))
      return false;
    publish({ ...current, cart: [...current.cart, product(item)] });
    return true;
  },
  remove(id: string) {
    const current = snapshot();
    publish({ ...current, cart: current.cart.filter((i) => i.id !== id) });
  },
  confirm(reviewed: readonly Listing[], selection: Selection) {
    const details = checkoutDetails(total(reviewed), selection);
    if (!details) return;
    const order: Order = {
      details,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      products: reviewed.map(product),
    };
    if (!catalog.purchase(reviewed)) return;
    const current = snapshot();
    publish({
      orders: [order, ...current.orders],
      cart: current.cart.filter(
        (i) => !reviewed.some((item) => item.id === i.id),
      ),
    });
    return order.id;
  },
};
