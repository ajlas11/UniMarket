import { ApiError, request, type RequestOptions } from './api.ts';
type ApiUser = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
};
export type User = ApiUser & {
  /** Matches the owner of listings loaded from the API. */
  owner: string;
  favorites: string[];
};
export type Mode = 'login' | 'register';
export type Status = 'loading' | 'ready' | 'error';
export type Credentials = {
  email: string;
  password: string;
  repeat: string;
  firstName: string;
  lastName: string;
};
export const storageKey = 'unimarket.token';
export const ownerKey = (id: number) => 'user-' + id;
const listeners = new Set<() => void>();
// Favorites are a demo feature and last until the page reloads.
const favorites = new Map<number, string[]>();
let current: User | undefined;
let token = readToken();
let status: Status = token ? 'loading' : 'ready';

function readToken() {
  try {
    return globalThis.localStorage?.getItem(storageKey) ?? undefined;
  } catch {
    /* Storage may be blocked by browser privacy settings. */
  }
}
function storeToken(value?: string) {
  token = value;
  try {
    if (value) globalThis.localStorage?.setItem(storageKey, value);
    else globalThis.localStorage?.removeItem(storageKey);
  } catch {
    /* Stay signed in until the page reloads. */
  }
}
function publish(next: Status, user?: ApiUser) {
  status = next;
  current = user && {
    ...user,
    owner: ownerKey(user.id),
    favorites: favorites.get(user.id) ?? [],
  };
  listeners.forEach((fn) => fn());
}
const isUnauthorized = (error: unknown) =>
  error instanceof ApiError && error.status === 401;

export const session = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  snapshot: () => current,
  status: () => status,
  /** Restores the account of a stored token after a page load. */
  async restore() {
    const stored = token;
    if (!stored) return;
    if (status !== 'loading') publish('loading');
    try {
      const { user } = await request<{ user: ApiUser }>('/auth/me', {
        token: stored,
      });
      if (token === stored) publish('ready', user);
    } catch (error) {
      if (token !== stored) return;
      if (isUnauthorized(error)) session.logout();
      else publish('error');
    }
  },
  logout() {
    storeToken();
    publish('ready');
  },
  /** Sends a request for the signed-in user and signs out expired sessions. */
  async request<T>(path: string, options: RequestOptions = {}) {
    const used = token;
    try {
      return await request<T>(path, { ...options, token: used });
    } catch (error) {
      if (isUnauthorized(error) && token === used) session.logout();
      throw error;
    }
  },
  /** Returns a translation key of the error, or an empty string. */
  async submit(mode: Mode, input: Credentials) {
    const { password, repeat } = input;
    const email = input.email.trim().toLowerCase();
    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password)
      return 'invalid';
    if (mode === 'register') {
      if (!firstName || !lastName) return 'requiredFields';
      if (password.length < 8 || password.length > 72) return 'invalid';
      if (password !== repeat) return 'mismatch';
    }
    try {
      const result = await request<{ token: string; user: ApiUser }>(
        '/auth/' + mode,
        {
          method: 'POST',
          body:
            mode === 'login'
              ? { email, password }
              : { email, password, firstName, lastName },
        },
      );
      storeToken(result.token);
      publish('ready', result.user);
      return '';
    } catch (error) {
      const code = error instanceof ApiError ? error.status : 0;
      return (
        { 400: 'invalid', 401: 'unknown', 409: 'duplicate' }[code] ?? 'failure'
      );
    }
  },
  async update(input: Pick<ApiUser, 'firstName' | 'lastName' | 'phone'>) {
    const { user } = await session.request<{ user: ApiUser }>('/users/me', {
      method: 'PATCH',
      body: input,
    });
    if (current?.id === user.id) publish('ready', user);
  },
  toggle(id: string) {
    if (!current) return;
    const saved = current.favorites;
    favorites.set(
      current.id,
      saved.includes(id) ? saved.filter((v) => v !== id) : [...saved, id],
    );
    publish(status, current);
  },
};
