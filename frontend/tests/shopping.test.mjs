import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../src/services/catalog.ts';
import { listings } from '../src/mocks/marketplace.ts';
import { session } from '../src/services/session.ts';
import { shopping, total } from '../src/services/shopping.ts';
import { signIn } from './support/server.mjs';

catalog.receive(listings);
const pickup = { delivery: 'pickup', payment: 'cash' };
const find = (id) => catalog.snapshot().find((item) => item.id === id);
test('guest cart rejects duplicates, supports removal and requires sign-in to confirm', () => {
  const item = find('headphones');
  assert.equal(shopping.add('missing'), false);
  assert.equal(shopping.add(item.id), true);
  assert.equal(shopping.add(item.id), false);
  assert.equal(shopping.snapshot().cart.length, 1);
  assert.equal(shopping.confirm([item], pickup), undefined);
  assert.equal(find(item.id), item);
  shopping.remove(item.id);
  assert.deepEqual(shopping.snapshot().cart, []);
  assert.equal(total([{ price: 0.1 }, { price: 0.2 }]), 0.3);
});
test('guest items merge once, direct purchases preserve unrelated items and history is private', async () => {
  await signIn(1);
  shopping.add('books');
  session.logout();
  assert.equal(shopping.snapshot().cart.length, 0);
  shopping.add('books');
  shopping.add('bag');
  await signIn(1);
  assert.equal(shopping.snapshot().cart.length, 2);
  const item = find('bag');
  assert.equal(shopping.confirm([], pickup), undefined);
  assert.equal(shopping.confirm([item, item], pickup), undefined);
  const id = shopping.confirm([item], pickup);
  assert.ok(id);
  assert.deepEqual(
    shopping.snapshot().cart.map((i) => i.id),
    ['books'],
  );
  assert.equal(find('bag').sold, true);
  assert.equal(shopping.add('bag'), false);
  assert.equal(shopping.confirm([item], pickup), undefined);
  assert.equal(shopping.confirm([find('bag')], pickup), undefined);
  assert.equal(shopping.snapshot().orders.length, 1);
  assert.equal(shopping.snapshot().orders[0].id, id);
  shopping.remove('books');
  session.logout();
  assert.deepEqual(shopping.snapshot().orders, []);
});
test('owner, stale price, removed and sold listings block entire orders; free claims retain receipts', async () => {
  const free = { ...find('books'), owner: 'user-3', id: 'gift', price: 0 };
  const paid = { ...free, id: 'paid', price: 5 };
  catalog.receive([free, paid]);
  await signIn(3);
  assert.equal(shopping.add(free.id), false);
  assert.equal(shopping.confirm([free], pickup), undefined);
  await signIn(1);
  shopping.add(free.id);
  shopping.add(paid.id);
  const changed = { ...paid, price: 8 };
  catalog.receive([changed]);
  assert.equal(shopping.confirm([free, paid], pickup), undefined);
  assert.equal(shopping.snapshot().cart.length, 2);
  assert.equal(find(free.id), free);
  catalog.receive([{ ...changed, sold: true }]);
  assert.equal(shopping.confirm([free, find('paid')], pickup), undefined);
  catalog.remove('paid');
  assert.equal(shopping.confirm([free, changed], pickup), undefined);
  shopping.remove('paid');
  assert.ok(shopping.confirm([free], pickup));
  assert.equal(find('gift').sold, true);
  assert.equal(total(shopping.snapshot().orders[0].products), 0);
  await signIn(3);
  assert.equal(shopping.snapshot().orders.length, 0);
  catalog.remove('gift');
  await signIn(1);
  assert.equal(shopping.snapshot().orders[0].products[0].title, free.title);
  session.logout();
});
test('multi-item checkout marks all items sold and clears the cart', async () => {
  await signIn(1);
  const items = [find('books'), find('headphones')];
  items.forEach((item) => shopping.add(item.id));
  assert.ok(shopping.confirm(items, pickup));
  assert.equal(shopping.snapshot().cart.length, 0);
  assert.equal(shopping.snapshot().orders[0].products.length, 2);
  assert.ok(items.every((item) => find(item.id).sold));
  session.logout();
});

test('a second buyer with an existing cart cannot repurchase sold items', async () => {
  await signIn(2);
  const item = find('lamp');
  assert.equal(shopping.add(item.id), true);
  session.logout();
  await signIn(1);
  assert.ok(shopping.confirm([item], pickup));
  session.logout();
  await signIn(2);
  assert.equal(shopping.snapshot().cart[0].id, item.id);
  assert.equal(shopping.confirm([item], pickup), undefined);
  assert.equal(shopping.confirm([find(item.id)], pickup), undefined);
  assert.equal(shopping.snapshot().orders.length, 0);
  assert.equal(find(item.id).sold, true);
  session.logout();
});
