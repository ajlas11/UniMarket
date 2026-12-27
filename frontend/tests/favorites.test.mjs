import test from 'node:test';
import assert from 'node:assert/strict';
import { favorites, loadFavorites } from '../src/services/favorites.ts';
import { session } from '../src/services/session.ts';
import { account, credentials, serve } from './support/server.mjs';
const listing = (id) => ({
  id,
  title: id,
  description: '',
  price: 1,
  category: { slug: 'books', name: '' },
  condition: 'used',
  sold: false,
  location: '',
  images: [],
  seller: { id: 9, name: 'Ana' },
  createdAt: '2026-12-27T15:25:33.510Z',
});
const login = (id) => [200, { token: 't' + id, user: account(id) }];
const settle = () => new Promise((resolve) => globalThis.setTimeout(resolve));
test('favorites load after sign-in and belong to one account', async () => {
  assert.equal(await favorites.toggle('a'), false);
  serve({
    'POST /auth/login': login(1),
    'GET /favorites': [200, [listing('b'), listing('a')]],
  });
  await session.submit('login', credentials(1));
  await settle();
  assert.deepEqual(favorites.snapshot(), ['b', 'a']);
  session.logout();
  assert.deepEqual(favorites.snapshot(), []);
});
test('quick clicks are sent in order and failures are undone', async () => {
  const calls = serve({
    'POST /auth/login': login(2),
    'GET /favorites': [200, []],
    'PUT /favorites/a': [204],
    'DELETE /favorites/a': [204],
    'PUT /favorites/b': [500, {}],
  });
  await session.submit('login', credentials(2));
  await settle();
  calls.length = 0;
  const clicks = ['a', 'a', 'a'].map((id) => favorites.toggle(id));
  assert.deepEqual(favorites.snapshot(), ['a']);
  await Promise.all(clicks);
  assert.deepEqual(
    calls.map(({ method }) => method),
    ['PUT', 'DELETE', 'PUT'],
  );
  assert.equal(calls[0].token, 'Bearer t2');
  assert.equal(await favorites.toggle('b'), false);
  assert.deepEqual(favorites.snapshot(), ['a']);
});
test('an older response does not undo a newer change', async () => {
  let answer;
  serve({
    'GET /favorites': () => new Promise((resolve) => (answer = resolve)),
    'PUT /favorites/c': [204],
  });
  const loading = loadFavorites('2');
  await settle();
  await favorites.toggle('c');
  answer([200, []]);
  await loading;
  assert.deepEqual(favorites.snapshot(), ['c', 'a']);
  session.logout();
});
