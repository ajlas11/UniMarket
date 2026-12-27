import test from 'node:test';
import assert from 'node:assert/strict';
import { session } from '../src/services/demo.ts';
test('verification, logout and single-use demo reset', async () => {
  const submit = (mode, p = 'abcdefgh') => session.submit(mode, 'a@b.si', p, p);
  assert.equal(await submit('register'), '');
  assert.equal(await submit('login'), 'unknown');
  await submit('verify');
  assert.equal(session.snapshot().name, 'a');
  session.logout();
  assert.equal(session.snapshot(), undefined);
  await submit('forgot');
  assert.equal(await submit('reset', '12345678'), '');
  assert.equal(await submit('reset'), 'unknown');
  assert.equal(await submit('login'), 'unknown');
  assert.equal(await submit('login', '12345678'), '');
});
import { catalog, validImages } from '../src/services/catalog.ts';
import { listings } from '../src/mocks/marketplace.ts';
catalog.receive(listings);
test('ownership and image limits', () => {
  session.google();
  const sample = catalog.snapshot()[0];
  assert.equal(catalog.remove(sample.id), false);
  const item = { ...sample, id: 'own', owner: session.snapshot().email };
  assert.ok(catalog.save(item));
  session.logout();
  assert.equal(catalog.remove(item.id), false);
  session.google();
  assert.ok(catalog.remove(item.id));
  const file = { type: 'image/png', size: 5242880 };
  assert.ok(validImages([file], 4));
  assert.ok(!validImages([file], 5));
  assert.ok(!validImages([{ ...file, size: file.size + 1 }], 0));
  assert.ok(!validImages([{ ...file, type: 'image/svg+xml' }], 0));
});
test('favorites and profile are scoped to a demo identity', async () => {
  session.google();
  session.toggle('camera');
  assert.ok(session.edit('Example', '12345678'));
  session.logout();
  assert.equal(session.contact('google-demo'), '');
  await session.submit('register', 'other@example.org', '12345678', '12345678');
  await session.submit('verify', '', '', '');
  assert.deepEqual(session.snapshot().favorites, []);
  assert.equal(session.contact('google-demo'), '12345678');
  session.google();
  assert.deepEqual(session.snapshot().favorites, ['camera']);
  session.toggle('camera');
  assert.deepEqual(session.snapshot().favorites, []);
});
test('invalid demo credentials and forged edits are rejected', async () => {
  session.logout();
  assert.equal(
    await session.submit('register', 'bad', 'abcdefgh', 'abcdefgh'),
    'invalid',
  );
  assert.equal(
    await session.submit('register', 'abc@example.org', 'abcdefgh', 'other'),
    'mismatch',
  );
  session.google();
  assert.equal(session.edit('Example', '------'), false);
  assert.equal(
    catalog.save({ ...catalog.snapshot()[0], owner: session.snapshot().email }),
    false,
  );
});
