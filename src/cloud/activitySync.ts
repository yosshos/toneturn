// The practice-activity records across the player's devices (engine/activity.ts, storage/activity.ts; owner 2026-12-07).
// Push: the dirty records go up a few seconds after a change (at most every PUSH_MS while a session grows, not reset by
// every take) and at once when the page hides or closes. The server joins each by the larger value per field
// (toneturn_activity_put), so a repeated or late put never shrinks a record. Pull: the records changed since this
// device's last pull (a cursor per account and progress epoch), on start, on return to the foreground and when
// Progress opens — never gated by time away. Signed-in players only; offline-safe (a failed push stays dirty).

import { supabase } from './cloud';
import { activityStore, type ActivityStore } from '../storage/activity';
import { validRecord, type ActivityRecord } from '../engine/activity';
import { PROGRESS_CUTOFF, PROGRESS_EPOCH } from '../storage/progress';

/** A change goes up within this long (the first change of a quiet spell starts the timer; later ones ride along). */
export const PUSH_MS = 6_000;
const BATCH = 200;
const PAGE = 500;

type Backend = (fn: string, args: Record<string, unknown>) => Promise<unknown>;
let backend: Backend | null = null;
/** Tests answer the RPCs instead of the server. */
export function setActivityBackend(b: Backend | null) {
  backend = b;
}
async function rpc<T>(fn: string, args: Record<string, unknown>, b: Backend | null = backend): Promise<T | null> {
  if (b) return ((await b(fn, args)) ?? null) as T | null;
  const sb = supabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** The server's copy of a record (the put's and the get's shape). */
export interface ActivityRow {
  id: string;
  lesson_id: string;
  kind?: string;
  course: string | null;
  started_at: string;
  last_at: string;
  duration_ms: number;
  takes: number;
  clean: number;
  row_ids: string[];
  final: boolean;
  updated_at?: string;
}
export const toActivityRow = (r: ActivityRecord): ActivityRow => ({
  id: r.id,
  lesson_id: r.lessonId,
  course: r.course,
  started_at: r.startedAt,
  last_at: r.lastAt,
  duration_ms: Math.round(r.durationMs),
  takes: r.takes,
  clean: Math.min(r.clean, r.takes),
  row_ids: r.rows ?? [],
  final: !!r.final,
});
export const fromActivityRow = (x: ActivityRow): ActivityRecord => ({
  id: x.id,
  lessonId: x.lesson_id,
  course: (x.course ?? null) as ActivityRecord['course'],
  startedAt: new Date(x.started_at).toISOString(),
  lastAt: new Date(x.last_at).toISOString(),
  durationMs: x.duration_ms ?? 0,
  takes: x.takes ?? 0,
  clean: x.clean ?? 0,
  ...(x.row_ids?.length ? { rows: [...x.row_ids] } : {}),
  ...(x.final ? { final: true } : {}),
});

export const activityScope = (userId: string, epoch: string = PROGRESS_EPOCH) => `${epoch}|${userId}`;

/** Send the dirty records. Records the server holds afterwards leave the outbox; a malformed one too (never retried). */
export async function pushActivity(store: ActivityStore = activityStore, b: Backend | null = backend): Promise<{ ok: boolean; sent: number }> {
  const { records, marks } = store.dirty();
  const mine = records.filter((r) => r.lastAt >= PROGRESS_CUTOFF);
  // records from before the fresh start never go up
  const old = Object.fromEntries(records.filter((r) => r.lastAt < PROGRESS_CUTOFF).map((r) => [r.id, marks[r.id]]));
  if (Object.keys(old).length) store.settle(old);
  let ok = true;
  let sent = 0;
  for (let i = 0; i < mine.length; i += BATCH) {
    const part = mine.slice(i, i + BATCH);
    try {
      await rpc<{ id: string; updated_at: string }[]>('toneturn_activity_put', { p_rows: part.map(toActivityRow) }, b);
      // every record of a put the server answered is settled: held (accepted or already there) or malformed for good
      store.settle(Object.fromEntries(part.map((r) => [r.id, marks[r.id]])));
      sent += part.length;
    } catch {
      ok = false;
    }
  }
  return { ok, sent };
}

/** Bring in the records changed since this device's last pull (paged). Returns how many changed anything here. */
export async function pullActivity(userId: string, store: ActivityStore = activityStore, b: Backend | null = backend): Promise<number> {
  const scope = activityScope(userId);
  let cur = store.pulledAt(scope);
  let changed = 0;
  for (let guard = 0; guard < 100; guard++) {
    const rows = (await rpc<ActivityRow[]>('toneturn_activity_get', { p_since: cur?.at ?? null, p_after: cur?.id ?? null, p_limit: PAGE }, b)) ?? [];
    const recs = rows.map(fromActivityRow).filter((r) => validRecord(r) && r.lastAt >= PROGRESS_CUTOFF);
    changed += store.mergePulled(recs);
    const last = rows[rows.length - 1];
    if (last?.updated_at) {
      cur = { at: last.updated_at, id: last.id };
      store.setPulledAt(scope, cur.at, cur.id);
    }
    if (rows.length < PAGE) break;
  }
  return changed;
}

/**
 * The outbox and the pulls for a signed-in player (App installs it per account). `onPulled` runs after a pull that
 * changed anything (the screens re-read the records) and after every foreground pull (the app also syncs rows and
 * drill items then). Returns the uninstall.
 */
export function installActivitySync(userId: string, opts: { onPulled?: (changed: number, why: 'start' | 'foreground' | 'asked') => void; store?: ActivityStore; pushMs?: number } = {}): { stop: () => void; pullNow: (why?: 'foreground' | 'asked') => Promise<number>; pushNow: () => Promise<void> } {
  const store = opts.store ?? activityStore;
  const pushMs = opts.pushMs ?? PUSH_MS;
  let t: ReturnType<typeof setTimeout> | null = null;
  let pushing = false;
  let again = false;
  let stopped = false;
  const pushNow = async (): Promise<void> => {
    if (stopped) return;
    if (t !== null) clearTimeout(t);
    t = null;
    if (pushing) {
      again = true;
      return;
    }
    pushing = true;
    try {
      await pushActivity(store);
    } catch {
      /* stays dirty */
    } finally {
      pushing = false;
      if (again && !stopped) {
        again = false;
        void pushNow();
      }
    }
  };
  // a throttle, not a debounce: a session that grows every few seconds still goes up every pushMs
  const off = store.onDirty(() => {
    if (t === null && !stopped) t = setTimeout(() => void pushNow(), pushMs);
  });
  let pulling: Promise<number> | null = null;
  const pullNow = (why: 'start' | 'foreground' | 'asked' = 'asked'): Promise<number> => {
    if (stopped) return Promise.resolve(0);
    pulling ??= pullActivity(userId, store)
      .catch(() => 0)
      .then((n) => {
        pulling = null;
        if (n > 0 || why !== 'asked') opts.onPulled?.(n, why);
        return n;
      });
    return pulling;
  };
  const onVis = () => {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') void pushNow();
    else void pullNow('foreground');
  };
  const onHide = () => void pushNow();
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
  if (typeof window !== 'undefined') window.addEventListener('pagehide', onHide);
  // at start: what waited from the last run goes up, the other devices' sessions come in
  void pushNow().then(() => pullNow('start'));
  return {
    stop: () => {
      stopped = true;
      off();
      if (t !== null) clearTimeout(t);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      if (typeof window !== 'undefined') window.removeEventListener('pagehide', onHide);
    },
    pullNow,
    pushNow,
  };
}
