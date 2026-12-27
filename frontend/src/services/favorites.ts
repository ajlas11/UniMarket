import { catalog } from './catalog.ts';
import { toListing, type ApiListing } from './listings.ts';
import { session } from './session.ts';
const listeners = new Set<() => void>();
let ids: readonly string[] = [];
let userId: number | undefined;
// Counts local changes so an older response cannot undo them.
let version = 0;
let queue: Promise<unknown> = Promise.resolve();
function publish(next: readonly string[]) {
  ids = next;
  listeners.forEach((fn) => fn());
}
const set = (id: string, saved: boolean) =>
  publish(
    saved ? [id, ...ids.filter((v) => v !== id)] : ids.filter((v) => v !== id),
  );
/** Loads the saved listings of the signed-in user. */
export async function loadFavorites(_user: string, signal?: AbortSignal) {
  const user = userId;
  // Wait for pending changes so the response includes them.
  await queue;
  const started = version;
  const items = await session.request<ApiListing[]>('/favorites', { signal });
  const received = catalog.receive(items.map(toListing));
  if (user === userId && started === version)
    publish(received.map((item) => item.id));
  return received;
}
export const favorites = {
  snapshot: () => ids,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  /** Updates the page at once and restores the old state on failure. */
  toggle(id: string): Promise<boolean> {
    const user = userId;
    if (user === undefined) return Promise.resolve(false);
    const saved = !ids.includes(id);
    version++;
    set(id, saved);
    // Send changes in order so quick clicks end in the right state.
    const result = queue.then(async () => {
      if (user !== userId) return false;
      try {
        await session.request<void>('/favorites/' + encodeURIComponent(id), {
          method: saved ? 'PUT' : 'DELETE',
        });
        return true;
      } catch {
        if (user === userId) {
          version++;
          set(id, !saved);
        }
        return false;
      }
    });
    queue = result;
    return result;
  },
};
session.subscribe(() => {
  const next = session.snapshot()?.id;
  if (next === userId) return;
  userId = next;
  version++;
  publish([]);
  // Hearts stay empty if this fails. The favorites page offers a retry.
  if (next !== undefined) loadFavorites(String(next)).catch(() => {});
});
