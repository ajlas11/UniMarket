type User = { email: string; name: string; phone: string; favorites: string[] };
type Account = { user: User; digest: string; verified: boolean };
export type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';
const accounts = new Map<string, Account>();
const listeners = new Set<() => void>();
let current: User | undefined;
let pending: Account | undefined;
let recovery: Account | undefined;
function publish(user?: User) {
  current = user;
  listeners.forEach((fn) => fn());
}
let googleUser: User = {
  email: 'google-demo',
  name: 'Demo',
  phone: '',
  favorites: [],
};
function replaceUser(user: User) {
  const account = accounts.get(user.email);
  if (account) account.user = user;
  else googleUser = user;
  publish(user);
}
export const session = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  snapshot: () => current,
  logout() {
    pending = recovery = undefined;
    publish();
  },
  google() {
    publish(googleUser);
  },
  edit(name: string, phone: string) {
    if (
      !current ||
      !name.trim() ||
      (phone &&
        (!/^\+?[0-9 ()-]{6,20}$/.test(phone) ||
          phone.replace(/\D/g, '').length < 6))
    )
      return false;
    replaceUser({ ...current, name: name.trim(), phone });
    return true;
  },
  contact(owner?: string) {
    if (!current) return '';
    if (!owner) return '+386 00 000 000';
    return (owner === googleUser.email ? googleUser : accounts.get(owner)?.user)
      ?.phone;
  },
  toggle(id: string) {
    if (!current) return;
    const favorites = current.favorites;
    replaceUser({
      ...current,
      favorites: favorites.includes(id)
        ? favorites.filter((value) => value !== id)
        : [...favorites, id],
    });
  },
  async submit(mode: Mode, address: string, password: string, repeat: string) {
    const email = address.trim().toLowerCase();
    if (mode === 'verify') {
      if (!pending) return 'unknown';
      pending.verified = true;
      publish(pending.user);
      pending = undefined;
      return '';
    }
    if (mode !== 'reset' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return 'invalid';
    const account = accounts.get(email);
    if (mode === 'forgot') {
      recovery = account?.verified ? account : undefined;
      return recovery ? '' : 'unknown';
    }
    if (password.length < 8) return 'invalid';
    if (mode !== 'login' && password !== repeat) return 'mismatch';
    const digest = String(
      new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(password),
        ),
      ),
    );
    if (mode === 'register') {
      if (accounts.has(email)) return 'duplicate';
      pending = {
        user: { email, name: email.split('@')[0], phone: '', favorites: [] },
        digest,
        verified: false,
      };
      accounts.set(email, pending);
    } else if (mode === 'reset') {
      if (!recovery) return 'unknown';
      recovery.digest = digest;
      recovery = undefined;
    } else {
      if (!account?.verified || account.digest !== digest) return 'unknown';
      publish(account.user);
    }
    return '';
  },
};
