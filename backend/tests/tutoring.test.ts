import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { app } from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';

test('tutoring with database', async (t) => {
  try {
    await prisma.user.count();
  } catch {
    t.skip('Database is not available.');
    return;
  }
  const run = randomUUID().slice(0, 8);
  const names = ['gal', 'hana', 'iva'];
  const emails = names.map((name) => `${name}-${run}@example.com`);
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address !== 'string');
  const base = 'http://127.0.0.1:' + address.port + '/api';
  const send = async (
    method: string,
    path: string,
    token?: string,
    body?: unknown,
  ) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const accounts: { token: string; id: number }[] = [];
  for (const email of emails) {
    const { body } = await send('POST', '/auth/register', undefined, {
      email,
      password: 'varnoGeslo123',
      firstName: 'Ana',
      lastName: 'Skrivna',
    });
    accounts.push({ token: body.token, id: body.user.id });
  }
  const [tutor, student, stranger] = accounts;
  await send('PATCH', '/users/me', tutor.token, { phone: '040 111 222' });
  const profile = {
    bio: `Izkušnje ${run}`,
    faculty: 'FRI',
    studyYear: 3,
    languages: 'slovenščina',
    hourlyRate: 12.5,
    mode: 'both',
    subjects: [`Osnove  ${run}`, `OSNOVE ${run}`, `Analiza ${run}`],
  };
  const post = {
    subject: `Fizika ${run}`,
    description: 'Pomoč pred izpitom.',
    mode: 'online',
    budget: 10,
  };

  await t.test('changes require sign-in', async () => {
    for (const [method, path] of [
      ['GET', '/tutors/me'],
      ['PUT', '/tutors/me'],
      ['DELETE', '/tutors/me'],
      ['POST', '/help-requests'],
      ['PATCH', '/help-requests/' + randomUUID()],
      ['DELETE', '/help-requests/' + randomUUID()],
      ['GET', '/inquiries'],
      ['POST', '/inquiries'],
      ['PATCH', '/inquiries/' + randomUUID()],
      ['DELETE', '/inquiries/' + randomUUID()],
    ])
      assert.equal((await send(method, path)).status, 401, method + path);
  });

  await t.test('tutor profile is validated, saved and searchable', async () => {
    const own = () => send('GET', '/tutors/me', tutor.token);
    assert.deepEqual((await own()).body, { tutor: null });
    for (const changes of [
      { bio: '' },
      { faculty: 'x'.repeat(121) },
      { studyYear: 0 },
      { studyYear: 1.5 },
      { hourlyRate: -1 },
      { hourlyRate: 1001 },
      { hourlyRate: '5' },
      { mode: 'BOTH' },
      { subjects: [] },
      { subjects: Array(11).fill('a') },
      { subjects: [''] },
      { active: 'yes' },
    ])
      assert.equal(
        (
          await send('PUT', '/tutors/me', tutor.token, {
            ...profile,
            ...changes,
          })
        ).status,
        400,
        JSON.stringify(changes),
      );
    const saved = await send('PUT', '/tutors/me', tutor.token, profile);
    assert.equal(saved.status, 200);
    const expected = {
      ...profile,
      id: tutor.id,
      name: 'Ana',
      active: true,
      subjects: [`Osnove ${run}`, `Analiza ${run}`],
    };
    assert.deepEqual(saved.body.tutor, expected);
    assert.deepEqual((await send('GET', '/tutors/' + tutor.id)).body, expected);
    const total = async (query: string) =>
      (await send('GET', '/tutors?' + query)).body.total;
    assert.equal(await total('q=osnove%20' + run), 1);
    assert.equal(await total(`q=${run}&mode=online&maxRate=12.5`), 1);
    assert.equal(await total(`q=${run}&maxRate=12`), 0);
    assert.equal((await send('GET', '/tutors?mode=x')).status, 400);
    for (const id of ['0', 'x', '99999999999'])
      assert.equal((await send('GET', '/tutors/' + id)).status, 404);

    const hidden = { ...profile, active: false, subjects: ['Ena'] };
    await send('PUT', '/tutors/me', tutor.token, hidden);
    assert.equal(await total('q=' + run), 0);
    assert.equal((await send('GET', '/tutors/' + tutor.id)).status, 404);
    assert.deepEqual((await own()).body.tutor.subjects, ['Ena']);
    await send('PUT', '/tutors/me', tutor.token, profile);
  });

  let requestId = '';
  await t.test('help requests belong to their author', async () => {
    const created = await send('POST', '/help-requests', student.token, post);
    assert.equal(created.status, 201);
    requestId = created.body.id;
    assert.deepEqual(created.body, {
      ...post,
      id: requestId,
      open: true,
      author: { id: student.id, name: 'Ana' },
      createdAt: created.body.createdAt,
    });
    const path = '/help-requests/' + requestId;
    const change = (token: string, body: object) =>
      send('PATCH', path, token, body);
    assert.equal((await change(tutor.token, { open: false })).status, 403);
    assert.equal((await send('DELETE', path, tutor.token)).status, 403);
    for (const body of [{}, { subject: '' }, { budget: -1 }, { open: 1 }])
      assert.equal((await change(student.token, body)).status, 400);
    assert.equal(
      (await change(student.token, { budget: null })).body.budget,
      null,
    );
    const total = async (query: string) =>
      (await send('GET', `/help-requests?q=${run}&` + query)).body.total;
    assert.equal(await total('mode=online'), 1);
    assert.equal(await total('mode=inPerson'), 0);
    await change(student.token, { open: false });
    assert.equal(await total(''), 0);
    assert.equal(await total('author=' + student.id), 1);
    const offer = { helpRequestId: requestId, message: 'Pomagam.' };
    assert.equal(
      (await send('POST', '/inquiries', tutor.token, offer)).status,
      404,
    );
    await change(student.token, { open: true });
  });

  const list = async (token: string) =>
    (await send('GET', '/inquiries', token)).body;

  await t.test('contact is shared only after acceptance', async () => {
    const input = {
      tutorId: tutor.id,
      subject: 'Analiza',
      message: 'Imaš čas v torek?',
    };
    const ask = (body: object, token = student.token) =>
      send('POST', '/inquiries', token, body);
    for (const body of [
      { ...input, message: ' ' },
      { ...input, subject: undefined },
      { message: 'x' },
      { ...input, helpRequestId: requestId },
      { ...input, message: 'x'.repeat(1001) },
    ])
      assert.equal((await ask(body)).status, 400);
    assert.equal((await ask(input, tutor.token)).status, 400);
    assert.equal((await ask({ ...input, tutorId: stranger.id })).status, 404);
    const results = await Promise.all([ask(input), ask(input), ask(input)]);
    assert.deepEqual(
      results.map(({ status }) => status).sort(),
      [201, 409, 409],
    );
    const [received] = (await list(tutor.token)).received;
    assert.equal(received.status, 'pending');
    assert.deepEqual(received.person, {
      id: student.id,
      name: 'Ana',
      contact: null,
    });
    assert.equal((await list(student.token)).sent[0].person.contact, null);
    assert.deepEqual(await list(stranger.token), { received: [], sent: [] });

    const answer = (token: string, status: string) =>
      send('PATCH', '/inquiries/' + received.id, token, { status });
    assert.equal((await answer(student.token, 'accepted')).status, 404);
    assert.equal((await answer(stranger.token, 'accepted')).status, 404);
    assert.equal((await answer(tutor.token, 'maybe')).status, 400);
    const accepted = await answer(tutor.token, 'accepted');
    assert.deepEqual(accepted.body.person.contact, {
      email: emails[1],
      phone: null,
    });
    assert.deepEqual((await list(student.token)).sent[0].person.contact, {
      email: emails[0],
      phone: '040 111 222',
    });
    assert.equal((await answer(tutor.token, 'declined')).status, 409);
    assert.equal(
      (await send('DELETE', '/inquiries/' + received.id, student.token)).status,
      404,
    );
  });

  await t.test('offers can be declined or cancelled', async () => {
    const offer = { helpRequestId: requestId, message: 'Lahko pomagam.' };
    const first = await send('POST', '/inquiries', tutor.token, offer);
    assert.equal(first.status, 201);
    assert.equal(first.body.subject, post.subject);
    const path = '/inquiries/' + first.body.id;
    assert.equal((await send('DELETE', path, student.token)).status, 404);
    const declined = await send('PATCH', path, student.token, {
      status: 'declined',
    });
    assert.equal(declined.body.person.contact, null);
    const second = await send('POST', '/inquiries', tutor.token, offer);
    assert.equal(
      (await send('DELETE', '/inquiries/' + second.body.id, tutor.token))
        .status,
      204,
    );
    await send('POST', '/inquiries', tutor.token, offer);
    const removed = await send(
      'DELETE',
      '/help-requests/' + requestId,
      student.token,
    );
    assert.equal(removed.status, 204);
    const { sent } = await list(tutor.token);
    assert.deepEqual(
      sent.map((item: { status: string; helpRequestId: null }) => [
        item.status,
        item.helpRequestId,
      ]),
      [['declined', null]],
    );
  });

  await t.test('a deleted tutor profile leaves search', async () => {
    assert.equal((await send('DELETE', '/tutors/me', tutor.token)).status, 204);
    assert.equal((await send('GET', '/tutors/' + tutor.id)).status, 404);
    assert.equal((await list(tutor.token)).received.length, 1);
  });
});
