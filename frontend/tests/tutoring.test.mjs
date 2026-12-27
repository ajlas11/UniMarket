import { URLSearchParams } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { session } from '../src/services/session.ts';
import {
  answerInquiry,
  loadHelpRequest,
  loadTutor,
  parseRate,
  parseSubjects,
  saveHelpRequest,
  sendInquiry,
  tutoringQuery,
} from '../src/services/tutoring.ts';
import { serve, signIn } from './support/server.mjs';
const { signal } = new globalThis.AbortController();
test('rates accept commas and reject invalid values', () => {
  assert.equal(parseRate(' 12,50 '), 12.5);
  assert.equal(parseRate('0'), 0);
  for (const text of ['', '-1', '1.234', '1001', 'abc'])
    assert.equal(parseRate(text), undefined);
});
test('subjects split by commas without repeats', () => {
  assert.deepEqual(parseSubjects(' Analiza,, ANALIZA , Osnove   PB,'), [
    'Analiza',
    'Osnove PB',
  ]);
  assert.deepEqual(parseSubjects(' , '), []);
});
test('page URLs translate to valid API queries', () => {
  const query = (text) => tutoringQuery(new URLSearchParams(text));
  assert.equal(
    query('q= Fizika &mode=online&maxRate=12,5&page=2'),
    'q=Fizika&mode=online&maxRate=12.5&page=2',
  );
  assert.equal(query('mode=both&maxRate=x&page=0&author=1'), '');
});
test('missing pages return null and other failures are reported', async () => {
  serve({ 'GET /tutors/2': [500, {}] });
  assert.equal(await loadTutor('1', signal), null);
  await assert.rejects(loadTutor('2', signal));
  assert.equal(await loadHelpRequest(undefined, signal), null);
});
test('changes use the right method and the signed-in account', async () => {
  await signIn(1);
  const calls = serve({
    'POST /help-requests': [201, {}],
    'PATCH /help-requests/a': [200, {}],
    'POST /inquiries': [201, {}],
    'PATCH /inquiries/b': [200, {}],
  });
  await saveHelpRequest(undefined, {});
  await saveHelpRequest('a', {});
  await sendInquiry({ tutorId: 2, subject: 'Analiza', message: 'Živjo' });
  await answerInquiry('b', 'accepted');
  assert.equal(calls.length, 4);
  assert.ok(calls.every(({ token }) => token === 'Bearer t1'));
  assert.deepEqual(calls[3].body, { status: 'accepted' });
  session.logout();
});
