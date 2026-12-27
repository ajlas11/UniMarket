import { session } from '../../src/services/session.ts';
/** Answers "METHOD /path" requests with a [status, body] pair. */
export function serve(routes) {
  const calls = [];
  globalThis.fetch = async (url, { method = 'GET', headers, body } = {}) => {
    const path = String(url).replace('http://localhost:3000/api', '');
    calls.push({
      method,
      path,
      token: headers?.Authorization,
      body: typeof body === 'string' ? JSON.parse(body) : body,
    });
    const route = routes[method + ' ' + path] ?? [404, {}];
    const [status, data] = typeof route === 'function' ? await route() : route;
    return new globalThis.Response(
      status === 204 ? null : JSON.stringify(data),
      { status },
    );
  };
  return calls;
}
export const account = (id) => ({
  id,
  email: `user${id}@example.test`,
  firstName: 'User',
  lastName: String(id),
  phone: null,
});
export const credentials = (id, changes) => ({
  email: `user${id}@example.test`,
  password: '12345678',
  repeat: '12345678',
  firstName: 'User',
  lastName: String(id),
  ...changes,
});
export async function signIn(id) {
  const previous = globalThis.fetch;
  serve({ 'POST /auth/login': [200, { token: 't' + id, user: account(id) }] });
  await session.submit('login', credentials(id));
  globalThis.fetch = previous;
}
