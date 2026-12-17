import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { app } from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';

async function startServer(t: test.TestContext) {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address !== 'string');
  return 'http://127.0.0.1:' + address.port + '/api/auth';
}

function postJson(url: string, body: unknown) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('auth validation without database', async (t) => {
  const base = await startServer(t);
  const missing = await postJson(base + '/register', { email: 'a@b.si' });
  assert.equal(missing.status, 400);
  assert.equal(typeof (await missing.json()).error, 'string');
  const badEmail = await postJson(base + '/register', {
    email: 'ni-email',
    password: 'geslo1234',
    firstName: 'Ana',
    lastName: 'Novak',
  });
  assert.equal(badEmail.status, 400);
  const shortPassword = await postJson(base + '/register', {
    email: 'ana@student.uni-lj.si',
    password: 'kratko',
    firstName: 'Ana',
    lastName: 'Novak',
  });
  assert.equal(shortPassword.status, 400);
  assert.equal((await postJson(base + '/login', {})).status, 400);
  assert.equal((await fetch(base + '/me')).status, 401);
  const badToken = await fetch(base + '/me', {
    headers: { Authorization: 'Bearer neveljaven' },
  });
  assert.equal(badToken.status, 401);
});

test('register, login and me with database', async (t) => {
  try {
    await prisma.user.count();
  } catch {
    t.skip('Database is not available.');
    return;
  }
  const email = `test-${Date.now()}@student.uni-lj.si`;
  t.after(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });
  const base = await startServer(t);
  const user = {
    email: email.toUpperCase(),
    password: 'varnoGeslo123',
    firstName: 'Ana',
    lastName: 'Novak',
  };
  const registered = await postJson(base + '/register', user);
  assert.equal(registered.status, 201);
  const registerBody = await registered.json();
  assert.equal(registerBody.user.email, email);
  assert.equal(typeof registerBody.token, 'string');
  assert.equal(registerBody.user.passwordHash, undefined);
  const stored = await prisma.user.findUnique({ where: { email } });
  assert(stored && stored.passwordHash !== user.password);

  assert.equal((await postJson(base + '/register', user)).status, 409);
  const wrong = await postJson(base + '/login', {
    email,
    password: 'napacnoGeslo',
  });
  assert.equal(wrong.status, 401);

  const loggedIn = await postJson(base + '/login', {
    email,
    password: user.password,
  });
  assert.equal(loggedIn.status, 200);
  const { token } = await loggedIn.json();
  const me = await fetch(base + '/me', {
    headers: { Authorization: 'Bearer ' + token },
  });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.email, email);
});
