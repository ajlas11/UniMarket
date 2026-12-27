import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

test('images, contact and profile with database', async (t) => {
  const uploads = await mkdtemp(join(tmpdir(), 'unimarket-'));
  process.env.UPLOADS_DIR = uploads;
  t.after(() => rm(uploads, { recursive: true, force: true }));
  // Import after choosing a temporary folder for uploads.
  const { app } = await import('../src/app.js');
  const { prisma } = await import('../src/utils/prisma.js');
  try {
    await prisma.user.count();
  } catch {
    t.skip('Database is not available.');
    return;
  }
  const run = randomUUID().slice(0, 8);
  const emails = ['cene', 'dana'].map((name) => `${name}-${run}@example.com`);
  const slug = `test-i-${run}`;
  await prisma.category.create({ data: { slug, name: slug } });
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
  const origin = 'http://127.0.0.1:' + address.port;
  const send = async (
    method: string,
    path: string,
    token?: string,
    body?: unknown,
  ) => {
    const form = body instanceof FormData;
    const response = await fetch(origin + '/api' + path, {
      method,
      headers: {
        ...(body !== undefined &&
          !form && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token }),
      },
      body: form ? body : body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const tokens: string[] = [];
  for (const email of emails) {
    const { body } = await send('POST', '/auth/register', undefined, {
      email,
      password: 'varnoGeslo123',
      firstName: 'Ana',
      lastName: 'Novak',
    });
    assert.equal(body.user.phone, null);
    tokens.push(body.token);
  }
  const [owner, other] = tokens;
  const { body: listing } = await send('POST', '/listings', owner, {
    title: 'Kolo',
    description: 'Opis',
    price: 10,
    category: slug,
    condition: 'used',
    location: 'Ljubljana',
  });
  const path = '/listings/' + listing.id;
  const folder = join(uploads, listing.id);
  const files = () => readdir(folder).catch(() => []);
  const photo = (width = 40, height = 20) =>
    sharp({ create: { width, height, channels: 3, background: '#285' } });
  const form = (...contents: Buffer[]) => {
    const data = new FormData();
    for (const content of contents)
      data.append(
        'images',
        new Blob([new Uint8Array(content)], { type: 'image/jpeg' }),
        '../../x.jpg',
      );
    return data;
  };
  const jpeg = await photo().jpeg().toBuffer();
  const png = await photo().png().toBuffer();

  await t.test('only the owner can manage images', async () => {
    const images = path + '/images';
    assert.equal(
      (await send('POST', images, undefined, form(jpeg))).status,
      401,
    );
    assert.equal((await send('POST', images, other, form(jpeg))).status, 403);
    assert.equal((await send('DELETE', images + '/0', other)).status, 403);
    assert.deepEqual(await files(), []);
  });

  await t.test('invalid uploads leave no files', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    const gif = await photo().gif().toBuffer();
    for (const body of [
      form(),
      form(Buffer.from('<script>alert(1)</script>')),
      form(svg),
      form(gif),
      form(jpeg, svg),
      form(Buffer.alloc(5 * 1024 * 1024 + 1)),
      form(...Array(6).fill(jpeg)),
    ]) {
      const result = await send('POST', path + '/images', owner, body);
      assert.equal(result.status, 400);
      assert.equal(typeof result.body.error, 'string');
    }
    assert.deepEqual(await files(), []);
  });

  await t.test('uploads are resized and lose their metadata', async () => {
    const large = await photo(2000, 1000)
      .jpeg()
      .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '46/1 3/1 0/1' } })
      .toBuffer();
    assert((await sharp(large).metadata()).exif);
    const result = await send(
      'POST',
      path + '/images',
      owner,
      form(large, png),
    );
    assert.equal(result.status, 200);
    const [first, second] = result.body.images;
    assert.match(
      first.url,
      new RegExp(`^/uploads/${listing.id}/[\\w-]+\\.jpg$`),
    );
    assert.match(second.url, /\.png$/);
    const response = await fetch(origin + first.url);
    assert.equal(response.headers.get('content-type'), 'image/jpeg');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    const saved = await sharp(await response.arrayBuffer()).metadata();
    assert.equal(saved.exif, undefined);
    assert.deepEqual([saved.width, saved.height], [1600, 800]);
  });

  await t.test('the limit holds for parallel uploads', async () => {
    const results = await Promise.all(
      [1, 2].map(() => send('POST', path + '/images', owner, form(jpeg, jpeg))),
    );
    assert.deepEqual(results.map(({ status }) => status).sort(), [200, 400]);
    assert.equal((await files()).length, 4);
  });

  await t.test('deleting an image keeps the order without gaps', async () => {
    const before = (await send('GET', path)).body.images;
    const remove = (position: string) =>
      send('DELETE', path + '/images/' + position, owner);
    assert.equal((await remove('0')).status, 204);
    assert.deepEqual((await send('GET', path)).body.images, before.slice(1));
    assert.equal((await fetch(origin + before[0].url)).status, 404);
    assert.equal((await remove('2')).status, 204);
    assert.deepEqual((await send('GET', path)).body.images, before.slice(1, 3));
    for (const position of ['2', '-1', 'x'])
      assert.equal((await remove(position)).status, 404);
    assert.equal((await files()).length, 2);
  });

  await t.test('phone is private and optional', async () => {
    const contact = (token?: string) => send('GET', path + '/contact', token);
    const update = (body: object, token?: string) =>
      send('PATCH', '/users/me', token, body);
    assert.equal((await contact()).status, 401);
    assert.deepEqual((await contact(other)).body, { phone: null });
    assert.equal((await update({ phone: '040123456' })).status, 401);
    for (const body of [
      {},
      { phone: 'abc' },
      { phone: '------' },
      { phone: 5 },
      { firstName: ' ' },
      { lastName: null },
    ])
      assert.equal((await update(body, owner)).status, 400);
    const saved = await update(
      { firstName: ' Eva ', phone: '+386 40 123 456', email: 'x@example.com' },
      owner,
    );
    assert.equal(saved.body.user.firstName, 'Eva');
    assert.equal(saved.body.user.email, emails[0]);
    assert.equal(saved.body.user.passwordHash, undefined);
    assert.deepEqual((await contact(other)).body, { phone: '+386 40 123 456' });
    const open = JSON.stringify((await send('GET', path)).body);
    assert(!open.includes('123 456') && open.includes('Eva'));
    assert.equal((await update({ phone: '' }, owner)).body.user.phone, null);
  });

  await t.test('deleting a listing deletes its files', async () => {
    assert.equal((await files()).length, 2);
    assert.equal((await send('DELETE', path, owner)).status, 204);
    assert.deepEqual(await files(), []);
  });
});
