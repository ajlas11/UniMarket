import test from 'node:test';
import assert from 'node:assert/strict';
import { validImages } from '../src/services/images.ts';
import { account, credentials, serve, signIn } from './support/server.mjs';
const stored = new Map([['unimarket.token', 'old']]);
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: (key) => stored.delete(key),
  },
});
// Import after preparing storage because the token is read on load.
const { session } = await import('../src/services/session.ts?stored');
test('a stored token restores the account and survives an outage', async () => {
  assert.equal(session.status(), 'loading');
  globalThis.fetch = async () => {
    throw new TypeError('offline');
  };
  await session.restore();
  assert.equal(session.status(), 'error');
  assert.equal(stored.get('unimarket.token'), 'old');
  const calls = serve({ 'GET /auth/me': [200, { user: account(1) }] });
  await session.restore();
  assert.equal(calls[0].token, 'Bearer old');
  assert.equal(session.status(), 'ready');
  assert.equal(session.snapshot().owner, 'user-1');
});
test('an expired token signs the user out, other errors do not', async () => {
  serve({ 'PATCH /x': [403, {}], 'PATCH /y': [401, {}] });
  await assert.rejects(session.request('/x', { method: 'PATCH' }));
  assert.ok(session.snapshot());
  await assert.rejects(session.request('/y', { method: 'PATCH' }));
  assert.equal(session.snapshot(), undefined);
  assert.equal(stored.has('unimarket.token'), false);
});
test('registration validates input, signs in and stores the token', async () => {
  const user = account(2);
  const calls = serve({ 'POST /auth/register': [201, { token: 'new', user }] });
  for (const [changes, message] of [
    [{ email: 'bad' }, 'invalid'],
    [{ password: 'short', repeat: 'short' }, 'invalid'],
    [{ repeat: 'other' }, 'mismatch'],
    [{ lastName: ' ' }, 'requiredFields'],
  ])
    assert.equal(
      await session.submit('register', credentials(2, changes)),
      message,
    );
  assert.equal(calls.length, 0);
  assert.equal(await session.submit('register', credentials(2)), '');
  assert.equal(calls[0].body.repeat, undefined);
  assert.equal(stored.get('unimarket.token'), 'new');
  session.logout();
  assert.equal(stored.size, 0);
});
test('server answers become readable messages', async () => {
  for (const [status, message] of [
    [400, 'invalid'],
    [401, 'unknown'],
    [409, 'duplicate'],
    [500, 'failure'],
  ]) {
    serve({ 'POST /auth/login': [status, {}] });
    assert.equal(await session.submit('login', credentials(1)), message);
    assert.equal(session.snapshot(), undefined);
  }
});
test('profile changes update the signed-in account', async () => {
  const user = { ...account(1), firstName: 'Eva', phone: '040 123 456' };
  const calls = serve({
    'POST /auth/login': [200, { token: 't', user: account(1) }],
    'PATCH /users/me': [200, { user }],
  });
  await session.submit('login', credentials(1));
  await session.update({
    firstName: 'Eva',
    lastName: '1',
    phone: '040 123 456',
  });
  assert.equal(calls[1].token, 'Bearer t');
  assert.equal(session.snapshot().phone, '040 123 456');
  session.logout();
});
test('favorites belong to one account', async () => {
  const { session: shared } = await import('../src/services/session.ts');
  await signIn(1);
  shared.toggle('camera');
  await signIn(2);
  assert.deepEqual(shared.snapshot().favorites, []);
  await signIn(1);
  assert.deepEqual(shared.snapshot().favorites, ['camera']);
  shared.toggle('camera');
  assert.deepEqual(shared.snapshot().favorites, []);
  shared.logout();
});
test('image limits', () => {
  const file = { type: 'image/png', size: 5242880 };
  assert.ok(validImages([file], 4));
  assert.ok(!validImages([file], 5));
  assert.ok(!validImages([{ ...file, size: file.size + 1 }], 0));
  assert.ok(!validImages([{ ...file, type: 'image/svg+xml' }], 0));
});
