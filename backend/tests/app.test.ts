import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { app } from '../src/app.js';
import { frontendOrigin } from '../src/config/env.js';
test('health, CORS and JSON errors', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address !== 'string');
  const base = 'http://127.0.0.1:' + address.port;
  const health = await fetch(base + '/api/health', {
    headers: { Origin: frontendOrigin },
  });
  assert.equal(health.status, 200);
  assert.equal(
    health.headers.get('access-control-allow-origin'),
    frontendOrigin,
  );
  assert.deepEqual(await health.json(), { status: 'ok' });
  assert.equal((await fetch(base + '/missing')).status, 404);
  assert.equal(
    (
      await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{',
      })
    ).status,
    400,
  );
});
