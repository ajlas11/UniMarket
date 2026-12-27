import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../src/services/catalog.ts';
import { session } from '../src/services/demo.ts';
import { loadDetail, loadListings } from '../src/services/listings.ts';
import { shopping } from '../src/services/shopping.ts';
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
test('demo purchases survive reloads and demo listings need no request', async (t) => {
  serve(t, { '/listings?': page([sample]) });
  session.google();
  const [item] = (await loadListings('', signal)).items;
  assert.ok(shopping.confirm([item], { delivery: 'pickup', payment: 'cash' }));
  assert.equal((await loadListings('', signal)).items[0].sold, true);
  const own = { ...item, id: 'own', owner: session.snapshot().email };
  assert.ok(catalog.save(own));
  t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected request'));
  assert.equal((await loadDetail('own', signal)).listing, own);
  // Server sellers never expose the placeholder demo phone number.
  assert.equal(session.contact(item.owner), undefined);
});
