import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { app } from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';

test('favorites with database', async (t) => {
  try {
    await prisma.user.count();
  } catch {
    t.skip('Database is not available.');
    return;
  }
  const run = randomUUID().slice(0, 8);
  const emails = ['eva', 'filip'].map((name) => `${name}-${run}@example.com`);
  const slug = `test-f-${run}`;
  const category = await prisma.category.create({ data: { slug, name: slug } });
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.category.deleteMany({ where: { slug } });
    await prisma.$disconnect();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address !== 'string');
  const base = 'http://127.0.0.1:' + address.port + '/api';
  const send = async (method: string, path: string, token?: string) => {
    const response = await fetch(base + path, {
      method,
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const accounts: { token: string; id: number }[] = [];
  for (const email of emails) {
    const response = await fetch(base + '/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password: 'varnoGeslo123',
        firstName: 'Ana',
        lastName: 'Novak',
      }),
    });
    const { token, user } = await response.json();
    accounts.push({ token, id: user.id });
  }
  const [seller, buyer] = accounts;
  const ids: string[] = [];
  for (const title of ['Prvi', 'Drugi']) {
    const { id } = await prisma.listing.create({
      data: {
        title,
        description: 'Opis',
        priceCents: 100,
        condition: 'USED',
        location: 'Ljubljana',
        sellerId: seller.id,
        categoryId: category.id,
      },
    });
    ids.push(id);
  }
  const saved = async (token = buyer.token) => {
    const { status, body } = await send('GET', '/favorites', token);
    assert.equal(status, 200);
    return body.map((item: { id: string }) => item.id);
  };

  for (const [method, path] of [
    ['GET', '/favorites'],
    ['PUT', '/favorites/' + ids[0]],
    ['DELETE', '/favorites/' + ids[0]],
  ])
    assert.equal((await send(method, path)).status, 401);

  assert.deepEqual(await saved(), []);
  for (const id of [ids[0], ids[1], ids[0]])
    assert.equal(
      (await send('PUT', '/favorites/' + id, buyer.token)).status,
      204,
    );
  assert.deepEqual(await saved(), [ids[1], ids[0]]);
  assert.deepEqual(await saved(seller.token), []);
  for (const id of [randomUUID(), 'x'])
    assert.equal(
      (await send('PUT', '/favorites/' + id, buyer.token)).status,
      404,
    );

  await prisma.listing.update({
    where: { id: ids[0] },
    data: { status: 'SOLD' },
  });
  assert.equal((await saved()).length, 2);

  await send('DELETE', '/favorites/' + ids[1], seller.token);
  assert.equal((await saved()).length, 2);
  for (let attempt = 0; attempt < 2; attempt++)
    assert.equal(
      (await send('DELETE', '/favorites/' + ids[1], buyer.token)).status,
      204,
    );
  assert.deepEqual(await saved(), [ids[0]]);

  await prisma.listing.delete({ where: { id: ids[0] } });
  assert.deepEqual(await saved(), []);
});
