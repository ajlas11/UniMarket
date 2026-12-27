import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../src/services/catalog.ts';
import { photosOf, removedPositions } from '../src/services/images.ts';
import { session } from '../src/services/session.ts';
import {
  createListing,
  deleteListing,
  loadDetail,
  loadListings,
  loadSellerListings,
  markSold,
  updateListing,
  uploadImages,
} from '../src/services/listings.ts';
import { shopping } from '../src/services/shopping.ts';
import { serve as serveApi, signIn } from './support/server.mjs';
const { signal } = new globalThis.AbortController();
const sample = {
  id: 'a',
  title: 'Učbenik',
  description: 'Opis',
  price: 12.5,
  category: { slug: 'books', name: 'Knjige' },
  condition: 'new',
  sold: false,
  location: 'Ljubljana',
  images: [],
  seller: { id: 7, name: 'Ana' },
  createdAt: '2026-12-27T15:25:33.510Z',
};
function serve(t, routes) {
  const paths = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const path = String(url).replace('http://localhost:3000/api', '');
    paths.push(path);
    const body = routes[path];
    return new globalThis.Response(JSON.stringify(body ?? {}), {
      status: body ? 200 : 404,
    });
  });
  return paths;
}
const page = (items, number = 1, pages = 1) => ({
  items,
  total: items.length,
  page: number,
  pages,
});
test('API listings map to the frontend shape and keep their identity', async (t) => {
  const image = { url: '/uploads/a/0.jpg', alt: 'Naslovnica' };
  serve(t, {
    '/listings?': page([sample, { ...sample, id: 'b', images: [image] }]),
  });
  const first = await loadListings('', signal);
  const [plain, pictured] = first.items;
  assert.equal(plain.category, 'Učbeniki in študijsko gradivo');
  assert.equal(plain.condition, 'newItem');
  assert.equal(plain.seller, 'Ana');
  assert.equal(plain.image, '');
  assert.equal(pictured.image, 'http://localhost:3000/uploads/a/0.jpg');
  const second = await loadListings('', signal);
  assert.equal(second.items[0], plain);
  assert.equal(catalog.snapshot().length, 2);
});
test('a page past the end falls back to the last page', async (t) => {
  const paths = serve(t, {
    '/listings?page=9': page([], 9, 2),
    '/listings?page=2': page([sample], 2, 2),
  });
  const result = await loadListings('page=9', signal);
  assert.deepEqual(paths, ['/listings?page=9', '/listings?page=2']);
  assert.equal(result.current, 2);
  assert.equal((await loadListings(undefined, signal)).total, 0);
  assert.equal(paths.length, 2);
});
test('details handle missing listings, failures and optional suggestions', async (t) => {
  serve(t, { '/listings/a': sample });
  const found = await loadDetail('a', signal);
  assert.equal(found.listing.title, 'Učbenik');
  assert.deepEqual(found.related, []);
  assert.equal((await loadDetail('x', signal)).listing, undefined);
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('offline');
  });
  await assert.rejects(loadDetail('a', signal));
  await assert.rejects(loadListings('', signal));
});
test('demo purchases survive reloads', async (t) => {
  serve(t, { '/listings?': page([sample]) });
  await signIn(1);
  const [item] = (await loadListings('', signal)).items;
  assert.ok(shopping.confirm([item], { delivery: 'pickup', payment: 'cash' }));
  assert.equal((await loadListings('', signal)).items[0].sold, true);
});
test('owners create, edit, sell and delete listings through the API', async () => {
  await signIn(7);
  const own = { ...sample, id: 'own' };
  const input = {
    title: 'Učbenik',
    description: 'Opis',
    price: 12.5,
    category: 'Učbeniki in študijsko gradivo',
    condition: 'newItem',
    location: 'Ljubljana',
  };
  const calls = serveApi({
    'POST /listings': [201, own],
    'PATCH /listings/own': [200, { ...own, sold: true }],
    'DELETE /listings/own': [204],
  });
  const created = await createListing(input);
  assert.equal(created.owner, session.snapshot().owner);
  assert.equal(calls[0].token, 'Bearer t7');
  assert.deepEqual(calls[0].body, {
    ...input,
    category: 'books',
    condition: 'new',
  });
  await updateListing('own', input);
  assert.equal((await markSold('own')).sold, true);
  assert.deepEqual(calls[2].body, { sold: true });
  await deleteListing('own');
  assert.ok(!catalog.snapshot().some((item) => item.id === 'own'));
  session.logout();
});
test('images upload as files and removals run from the last position', async () => {
  await signIn(7);
  const images = ['0', '1', '2'].map((n) => ({
    url: `/uploads/a/${n}.jpg`,
    alt: '',
  }));
  const calls = serveApi({
    'POST /listings/a/images': [200, { ...sample, images }],
  });
  const file = new globalThis.File(['x'], 'x.jpg', { type: 'image/jpeg' });
  const saved = await uploadImages('a', [file, file]);
  assert.equal(calls[0].token, 'Bearer t7');
  assert.equal(calls[0].body.getAll('images').length, 2);
  const photos = photosOf(saved);
  assert.equal(photos.length, 3);
  assert.deepEqual(removedPositions(saved, photos), []);
  assert.deepEqual(
    removedPositions(saved, [photos[1], { image: 'data:', alt: '', file }]),
    [2, 0],
  );
  assert.deepEqual(photosOf({ image: '' }), []);
  session.logout();
});
test('a failed change keeps the listing', async () => {
  await signIn(1);
  catalog.receive([{ id: 'kept' }]);
  serveApi({ 'DELETE /listings/kept': [403, {}] });
  await assert.rejects(deleteListing('kept'));
  assert.ok(catalog.snapshot().some((item) => item.id === 'kept'));
});
test('a profile loads every page of its listings', async (t) => {
  serve(t, {
    '/listings?seller=7&page=1': page([sample], 1, 2),
    '/listings?seller=7&page=2': page([{ ...sample, id: 'c' }], 2, 2),
  });
  const items = await loadSellerListings('7', signal);
  assert.deepEqual(
    items.map((item) => item.id),
    ['a', 'c'],
  );
});
