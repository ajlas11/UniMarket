import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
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
  const base = 'http://127.0.0.1:' + address.port + '/api';
  return async (
    method: string,
    path: string,
    options: { token?: string; body?: unknown } = {},
  ) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(options.body !== undefined && {
          'Content-Type': 'application/json',
        }),
        ...(options.token && { Authorization: 'Bearer ' + options.token }),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
}

test('listing access and query validation without database', async (t) => {
  const send = await startServer(t);
  const path = '/listings/' + randomUUID();
  assert.equal((await send('POST', '/listings', { body: {} })).status, 401);
  assert.equal((await send('PATCH', path, { body: {} })).status, 401);
  assert.equal((await send('DELETE', path)).status, 401);
  for (const query of [
    'minPrice=-1',
    'minPrice=1.234',
    'maxPrice=abc',
    'minPrice=20&maxPrice=10',
    'sort=random',
    'page=0',
    'seller=x',
    'q=a&q=b',
    'q=%00',
  ])
    assert.equal((await send('GET', '/listings?' + query)).status, 400, query);
  assert.equal((await send('GET', '/listings/1')).status, 404);
});

test('listings with database', async (t) => {
  try {
    await prisma.user.count();
  } catch {
    t.skip('Database is not available.');
    return;
  }
  const run = randomUUID().slice(0, 8);
  const emails = ['ana', 'bor'].map((name) => `${name}-${run}@example.com`);
  const slugs = [`test-a-${run}`, `test-b-${run}`];
  await prisma.category.createMany({
    data: slugs.map((slug) => ({ slug, name: slug })),
  });
  t.after(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.category.deleteMany({ where: { slug: { in: slugs } } });
    await prisma.$disconnect();
  });
  const send = await startServer(t);
  const accounts = [];
  for (const email of emails) {
    const { body } = await send('POST', '/auth/register', {
      body: {
        email,
        password: 'varnoGeslo123',
        firstName: 'Ana',
        lastName: 'Skrivna',
      },
    });
    accounts.push({ token: body.token as string, id: body.user.id as number });
  }
  const [owner, other] = accounts;
  await prisma.user.update({
    where: { id: owner.id },
    data: { phone: '+386 40 123 456' },
  });
  const valid = {
    title: `Učbenik ${run}`,
    description: 'Malo rabljen.',
    price: 19.99,
    category: slugs[0],
    condition: 'used',
    location: 'FRI, Ljubljana',
  };
  const add = async (changes: object = {}) => {
    const result = await send('POST', '/listings', {
      token: owner.token,
      body: { ...valid, ...changes },
    });
    assert.equal(result.status, 201);
    return result.body;
  };
  const search = async (query: string) => {
    const result = await send('GET', '/listings?' + query);
    assert.equal(result.status, 200);
    return result.body;
  };

  const created = await add({ title: `  Učbenik ${run}  ` });
  const path = '/listings/' + created.id;

  await t.test('create stores the listing and hides private data', async () => {
    const { status, body } = await send('GET', path);
    assert.equal(status, 200);
    assert.deepEqual(body, created);
    assert.deepEqual(body, {
      id: created.id,
      title: valid.title,
      description: valid.description,
      price: 19.99,
      category: { slug: slugs[0], name: slugs[0] },
      condition: 'used',
      sold: false,
      location: valid.location,
      images: [],
      seller: { id: owner.id, name: 'Ana' },
      createdAt: created.createdAt,
    });
  });

  await t.test('invalid input is rejected', async () => {
    for (const changes of [
      { title: ' ' },
      { title: 'x'.repeat(121) },
      { title: 'a\0b' },
      { description: undefined },
      { price: -1 },
      { price: 1.234 },
      { price: '5' },
      { price: 1e9 },
      { category: 'ne-obstaja' },
      { condition: 'broken' },
      { location: '' },
    ]) {
      const result = await send('POST', '/listings', {
        token: owner.token,
        body: { ...valid, ...changes },
      });
      assert.equal(result.status, 400, JSON.stringify(changes));
      assert.equal(typeof result.body.error, 'string');
    }
    for (const body of [{}, { sold: 'yes' }, { price: null }]) {
      const result = await send('PATCH', path, { token: owner.token, body });
      assert.equal(result.status, 400, JSON.stringify(body));
    }
  });

  await t.test('only the owner can change or delete a listing', async () => {
    const { token } = other;
    const patch = await send('PATCH', path, { token, body: { price: 1 } });
    assert.equal(patch.status, 403);
    assert.equal((await send('DELETE', path, { token })).status, 403);
    assert.deepEqual((await send('GET', path)).body, created);
    const missing = '/listings/' + randomUUID();
    assert.equal((await send('DELETE', missing, { token })).status, 404);
  });

  await t.test('update changes only the given fields', async () => {
    const result = await send('PATCH', path, {
      token: owner.token,
      body: { price: 0, condition: 'new', category: slugs[1], sellerId: 1 },
    });
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, {
      ...created,
      price: 0,
      condition: 'new',
      category: { slug: slugs[1], name: slugs[1] },
    });
  });

  await t.test('search, filters, sorting and pages', async () => {
    const percent = await add({ title: `100% bombaž ${run}`, price: 5 });
    for (let index = 0; index < 12; index++)
      await add({ title: `Zvezek ${run} ${index}`, price: 10 + index });
    const all = await search(`q=${run}`);
    assert.deepEqual([all.total, all.page, all.pages], [14, 1, 2]);
    assert.equal(all.items.length, 12);
    const second = await search(`q=${run}&page=2`);
    assert.equal(second.items.length, 2);
    const ids = [...all.items, ...second.items].map((item) => item.id);
    assert.equal(new Set(ids).size, 14);
    assert.equal(ids.at(-1), created.id);
    assert.equal((await search(`q=${run}&page=9`)).items.length, 0);

    const upper = encodeURIComponent(`UČBENIK ${run}`);
    assert.equal((await search(`q=${upper}`)).total, 1);
    const literal = await search('q=' + encodeURIComponent('0% bombaž ' + run));
    assert.deepEqual(literal.items, [percent]);
    const wildcard = encodeURIComponent(`Zvezek%${run}`);
    assert.equal((await search(`q=${wildcard}`)).total, 0);

    const range = await search(`q=${run}&minPrice=10&maxPrice=12&sort=desc`);
    assert.deepEqual(
      range.items.map((item: { price: number }) => item.price),
      [12, 11, 10],
    );
    assert.equal((await search(`q=${run}&sort=asc`)).items[0].price, 0);
    assert.equal(
      (await search(`q=${run}&sort=oldest`)).items[0].id,
      created.id,
    );
    assert.equal((await search(`category=${slugs[1]}`)).total, 1);
    assert.equal((await search(`seller=${other.id}`)).total, 0);
  });

  await t.test('sold listings leave browsing but keep their page', async () => {
    const sibling = (await search(`category=${slugs[0]}`)).items[0];
    const soldPath = '/listings/' + sibling.id;
    const sold = await send('PATCH', soldPath, {
      token: owner.token,
      body: { sold: true },
    });
    assert.equal(sold.body.sold, true);
    assert.equal((await search(`q=${run}`)).total, 13);
    assert.equal((await search(`seller=${owner.id}`)).total, 14);
    assert.equal((await send('GET', soldPath)).status, 200);
    const related = await send('GET', soldPath + '/related');
    assert.equal(related.body.length, 4);
    for (const item of related.body) {
      assert.notEqual(item.id, sibling.id);
      assert.equal(item.sold, false);
      assert.equal(item.category.slug, slugs[0]);
    }
  });

  await t.test('categories are public', async () => {
    const { status, body } = await send('GET', '/categories');
    assert.equal(status, 200);
    assert(
      body.some(
        (item: { slug: string; name: string }) => item.slug === slugs[0],
      ),
    );
  });

  await t.test('delete removes the listing', async () => {
    const { token } = owner;
    assert.equal((await send('DELETE', path, { token })).status, 204);
    assert.equal((await send('GET', path)).status, 404);
  });

  await t.test('a token of a deleted account cannot post', async () => {
    await prisma.user.delete({ where: { id: other.id } });
    const { token } = other;
    const result = await send('POST', '/listings', { token, body: valid });
    assert.equal(result.status, 401);
  });
});
