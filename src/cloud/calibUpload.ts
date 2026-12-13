// Calibration uploads (SPEC-PRACTICE-INTELLIGENCE §9, owner 2026-11-27): an account the server marks as a calibration
// account sends its take traces (storage/takeTraces.ts) to the server, the ones not sent yet, in batches. Every other
// account sends nothing: the server says no once a session and the client stops asking.

import { supabase } from './cloud';
import { loadTraces } from '../storage/takeTraces';
import type { TakeTrace } from '../engine/drills/tendency';
import { DETAIL_MAX_CHARS, type TakeDetail } from '../engine/takeDetail';
import { detailKey, dropDetails, pendingDetails, queueDetail } from '../storage/takeTraces';
import { backoffMs, FLUSH_EVERY_MS, freshSession, isAuthError, isRowError, refreshNow, reportUpload, UPLOAD_TIMEOUT_MS, withTimeout } from './uploadGuard';

const SENT_KEY = 'tt.calibSentAt';
const BATCH = 200;
/** The server's calibration flag, asked once a session (null = could not tell: asked again). */
let enabled: Promise<boolean | null> | null = null;
let running: Promise<number> | null = null;

const sentAt = (): string => {
  try {
    return localStorage.getItem(SENT_KEY) ?? '';
  } catch {
    return '';
  }
};
/** The upload watermark: traces at or before it are never sent (a late-recorded trace is re-stamped past it). */
export const calibSentAt = (): string => sentAt();
const markSent = (at: string) => {
  try {
    localStorage.setItem(SENT_KEY, at);
  } catch {
    /* private mode: the server ignores duplicates */
  }
};

/** The traces after `since` (by time), oldest first; never a not-comparable take (SPEC-INPUT-SOURCE R5: a microphone
 *  take where MIDI was expected says nothing about the player's timing), nor one held for its end-of-session label. Pure. */
export function unsent(list: TakeTrace[], since: string, held?: ReadonlySet<string>): TakeTrace[] {
  return list.filter((t) => t.at > since && !t.nc && !held?.has(traceKey(t))).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

// ───────────── SPEC-DIAGNOSTIC-FEEDBACK §9.3: traces held for the end-of-session label review ─────────────
// A hands-free take whose diagnosis is worth a label is kept on the device at once (never lost), but not sent until its
// review row is answered or dropped: then it goes up once, labelled, under its own `at` — the server keys a trace by
// (user, item, at) and ignores a repeat, so holding it back (rather than re-stamping it) is what keeps it to one row.

/** A trace's identity on the device and on the server: its item and its time. */
export const traceKey = (t: { id: string; at: string }): string => `${t.id}|${t.at}`;
const held = new Map<string, string>();
/** Hold a trace back from the upload (its `at` is remembered so the watermark stays before it). */
export function holdCalib(t: { id: string; at: string }): void {
  held.set(traceKey(t), t.at);
}
/** Let a held trace go (answered, not sure, dropped or the run closed); the next upload sends it. */
export function releaseCalib(t: { id: string; at: string }): void {
  held.delete(traceKey(t));
}
/** Tests: the held keys. */
export const heldCalib = (): string[] => [...held.keys()];

/**
 * The watermark after a batch whose last trace is `last`: never past a held trace (it stays 1 ms before the earliest
 * held one the batch passed — the traces between are sent again later and the server ignores the repeats) and never
 * back before `prev`. Pure.
 */
export function markAfter(prev: string, last: string, heldAts: Iterable<string>): string {
  let mark = last;
  for (const h of heldAts) {
    if (h > prev && h <= mark) mark = new Date(Date.parse(h) - 1).toISOString();
  }
  return mark > prev ? mark : prev;
}

// 2026-12-13: every step has a time limit (a request that never answers no longer wedges `running` for the page's
// life), a failed round is reported (errlog kind 'upload') and retried with back-off, and an expired session is
// refreshed before the round gives up. The traces stay on the device (after the watermark) until the server took them.
let calibFails = 0;
let calibRetry: ReturnType<typeof setTimeout> | null = null;
function retryCalib(): void {
  if (calibRetry !== null) return;
  calibFails++;
  calibRetry = setTimeout(() => {
    calibRetry = null;
    void syncCalibTraces();
  }, backoffMs(calibFails));
}
/** Send the traces not sent yet (a calibration account only). Resolves to how many the server took. */
export function syncCalibTraces(): Promise<number> {
  if (running) return running;
  running = (async () => {
    const sb = supabase();
    if (!sb) return 0;
    const s = await freshSession().catch(() => null);
    if (!s) return 0;
    if (!enabled) enabled = withTimeout(Promise.resolve(sb.rpc('toneturn_calib_enabled')), UPLOAD_TIMEOUT_MS, 'calib_enabled').then((r) => (r.error ? null : r.data === true), () => null);
    const on = await enabled;
    if (on === null) enabled = null; // offline: ask again next round
    if (!on) return 0;
    const todo = unsent(await loadTraces(), sentAt(), new Set(held.keys()));
    let took = 0;
    let refreshed = false;
    for (let i = 0; i < todo.length; i += BATCH) {
      const part = todo.slice(i, i + BATCH);
      const { data, error } = await withTimeout(Promise.resolve(sb.rpc('toneturn_calib_upload', { p_traces: part })), UPLOAD_TIMEOUT_MS, 'calib_upload').then(
        (r) => r,
        (e: unknown) => ({ data: null, error: e }),
      );
      if (error) {
        if (!refreshed && isAuthError(error) && (await refreshNow())) {
          refreshed = true;
          i -= BATCH;
          continue;
        }
        reportUpload('traces', 'rpc', error);
        retryCalib();
        return took;
      }
      took += typeof data === 'number' ? data : 0;
      markSent(markAfter(sentAt(), part[part.length - 1].at, held.values()));
    }
    calibFails = 0;
    return took;
  })()
    .catch((e: unknown) => {
      reportUpload('traces', 'round', e);
      retryCalib();
      return 0;
    })
    .finally(() => {
      running = null;
    });
  return running;
}

/** Send after any upload under way has finished (a released trace is not missed by a run that started before it). */
export function syncCalibSoon(): Promise<number> {
  return (running ?? Promise.resolve(0)).then(() => syncCalibTraces());
}

/** SPEC-FINGERING §16.2: is this a calibration account? The server's own flag (`toneturn_calib_enabled`), asked once a
 *  session; false when signed out or offline. Never an id or an email in the code. */
export function calibEnabled(): Promise<boolean> {
  return (async () => {
    const sb = supabase();
    if (!sb) return false;
    const { data: s } = await withTimeout(sb.auth.getSession(), UPLOAD_TIMEOUT_MS, 'getSession');
    if (!s.session) return false;
    if (!enabled) enabled = withTimeout(Promise.resolve(sb.rpc('toneturn_calib_enabled')), UPLOAD_TIMEOUT_MS, 'calib_enabled').then((r) => (r.error ? null : r.data === true), () => null);
    const on = await enabled;
    if (on === null) enabled = null;
    return on === true;
  })().catch(() => false);
}

/** Signed out / another account: ask the server again. */
export function resetCalibUpload(): void {
  enabled = null;
  detailAllowed = null;
  // a retry waiting for the previous account stops (the new account's flush starts at once)
  if (detailRetry !== null) clearTimeout(detailRetry);
  if (calibRetry !== null) clearTimeout(calibRetry);
  detailRetry = calibRetry = null;
  detailFails = calibFails = 0;
}

// ───────────────────────────── per-take detail (owner 2026-12-02) ─────────────────────────────
// The queue of storage/takeTraces.ts (piece, sung and drill rows of engine/takeDetail.ts) goes to the table
// toneturn_take_details (migration 20270107000000), the player's own rows only (RLS). Batched, a repeat is ignored by
// the server (key: user, kind, item, time); a row leaves the device's queue once the server has it, so an offline take
// waits for the next round. Never in the way of a take: queueing is fire and forget, sending runs after it.
//
// WHO SENDS: a calibration account (the server's toneturn_calib_enabled flag, the same gate as the traces), until the
// owner widens it — TAKE_DETAIL_ALL_USERS = true sends for every signed-in player (the table is built for that: each
// player writes and reads only their own rows). Everyone else's queue is dropped once the server says no.
// The flag widens who SENDS, never who READS: since 20270114000000 a restrictive owner-only policy is AND-ed with every
// policy on the table, so no later teacher / class / friend policy can open a player's details (a piece take's detail
// carries written and played pitches, own uploads included). tests/safetyFloor.test.ts holds the guard.

/** Widen the detail upload from the calibration accounts to every signed-in player (owner's call; the privacy page
 *  already lists "your practice results … how accurately and how fast" for signed-in players). */
export const TAKE_DETAIL_ALL_USERS = false;
/** Rows per request, and requests per round (the rest waits for the next round). */
export const DETAIL_BATCH = 100;
export const DETAIL_ROUNDS = 10;
const DETAIL_COLS = ['kind', 'item_id', 'at', 'verdict', 'tempo', 'acc', 'd'] as const;

/** A queued detail as the table's row (without user_id: the transport adds the signed-in player's). Pure. */
export function detailRow(t: TakeDetail): { kind: string; item_id: string; at: string; verdict: string | null; tempo: number | null; acc: number | null; d: Record<string, unknown> } {
  return { kind: t.k, item_id: t.id.slice(0, 200), at: t.at, verdict: t.verdict ? t.verdict.slice(0, 24) : null, tempo: t.tempo, acc: t.acc, d: t.d };
}
/** Tests: the table's columns. */
export const detailCols = (): readonly string[] => DETAIL_COLS;

export interface DetailBackend {
  /** May this player send (signed in, and the gate open)? null = cannot tell now (offline / signed out): keep the queue. */
  allowed(): Promise<boolean | null>;
  /** Insert the rows (repeats ignored). Throws on failure (the rows stay queued). */
  insert(rows: ReturnType<typeof detailRow>[]): Promise<void>;
  /** Refresh the session (after a 401, or when there was none): true when a session is live again. */
  refresh?(): Promise<boolean>;
}
let detailBackend: DetailBackend | null = null;
let detailAllowed: boolean | null = null;
/** Tests: a fake server (null = back to Supabase). */
export function setDetailBackend(b: DetailBackend | null): void {
  detailBackend = b;
}
function detailServer(): DetailBackend | null {
  if (detailBackend) return detailBackend;
  const sb = supabase();
  if (!sb) return null;
  return {
    async allowed() {
      // an expired session is refreshed here (a null getSession used to return 0 forever, silently)
      if (!(await freshSession())) return null;
      if (TAKE_DETAIL_ALL_USERS) return true;
      if (detailAllowed !== null) return detailAllowed;
      // a definite answer is kept for the session; an error (offline) asks again next round
      const r = await withTimeout(Promise.resolve(sb.rpc('toneturn_calib_enabled')), UPLOAD_TIMEOUT_MS, 'calib_enabled').then((x) => (x.error ? null : x.data === true), () => null);
      detailAllowed = r;
      return r;
    },
    async insert(rows) {
      const user = await freshSession();
      if (!user) throw new Error('signed out');
      const { error, status } = await withTimeout(
        Promise.resolve(sb.from('toneturn_take_details').upsert(rows.map((r) => ({ ...r, user_id: user.id })), { onConflict: 'user_id,kind,item_id,at', ignoreDuplicates: true })),
        UPLOAD_TIMEOUT_MS,
        'take_details',
      );
      if (error) throw Object.assign(new Error('insert refused'), { status, code: error.code });
    },
    async refresh() {
      return !!(await refreshNow());
    },
  };
}

let detailRunning: Promise<number> | null = null;
let detailFails = 0;
let detailRetry: ReturnType<typeof setTimeout> | null = null;
/** After a failed round: the next one after the back-off (15 s, 30 s, 1 min, 2 min, then every 5 min). */
function retryDetails(): void {
  if (detailRetry !== null) return;
  detailFails++;
  detailRetry = setTimeout(() => {
    detailRetry = null;
    void syncTakeDetails();
  }, backoffMs(detailFails));
}
/** Tests: is a retry waiting, and after how many failed rounds. */
export const detailRetryState = (): { waiting: boolean; fails: number } => ({ waiting: detailRetry !== null, fails: detailFails });

type Row = ReturnType<typeof detailRow>;
/**
 * Send one batch. A batch the server refuses for its rows (a check, a size: 400 / 22xxx / 23xxx) is split in halves
 * until the refused row is alone; that row leaves the queue (reported, it can never be stored) and every other row
 * goes up — one bad row never holds the queue back again. Resolves to the keys that left the queue; throws on any other
 * failure (offline, timeout, 5xx, auth after a refresh): those rows stay queued.
 */
async function sendPart(s: DetailBackend, part: TakeDetail[], auth: { refreshed: boolean }): Promise<string[]> {
  try {
    await withTimeout(s.insert(part.map(detailRow) as Row[]), UPLOAD_TIMEOUT_MS, 'take_details');
    return part.map(detailKey);
  } catch (e) {
    if (isAuthError(e) && !auth.refreshed && s.refresh) {
      auth.refreshed = true;
      if (await s.refresh().catch(() => false)) return sendPart(s, part, auth);
    }
    if (!isRowError(e)) throw e;
    if (part.length === 1) {
      reportUpload('take_details', 'row refused', e);
      return [detailKey(part[0])];
    }
    const mid = Math.ceil(part.length / 2);
    const a = await sendPart(s, part.slice(0, mid), auth);
    const b = await sendPart(s, part.slice(mid), auth);
    return [...a, ...b];
  }
}

/** Send the queued detail rows. Resolves to how many left the queue (sent; or dropped when this player sends none).
 *  Never wedged (every request has a time limit); a failed round is reported and retried with back-off; the rows stay
 *  on the device (IndexedDB) until the server has them. */
export function syncTakeDetails(): Promise<number> {
  if (detailRunning) return detailRunning;
  detailRunning = (async () => {
    const s = detailServer();
    if (!s) return 0;
    const todo = (await withTimeout(pendingDetails(), UPLOAD_TIMEOUT_MS, 'queue read')).slice();
    if (!todo.length) {
      detailFails = 0;
      return 0;
    }
    let ok = await withTimeout(s.allowed(), UPLOAD_TIMEOUT_MS, 'allowed').catch((e: unknown) => {
      reportUpload('take_details', 'allowed', e);
      return null;
    });
    if (ok === null && s.refresh && (await s.refresh().catch(() => false))) ok = await withTimeout(s.allowed(), UPLOAD_TIMEOUT_MS, 'allowed').catch(() => null);
    if (ok === null) {
      // signed out, offline or the session could not be refreshed: the queue stays, the next round is scheduled
      retryDetails();
      return 0;
    }
    if (!ok) {
      await dropDetails(new Set(todo.map(detailKey)));
      return todo.length;
    }
    let sent = 0;
    let failed = false;
    const auth = { refreshed: false };
    let i = 0;
    for (let round = 0; i < todo.length && round < DETAIL_ROUNDS; i += DETAIL_BATCH, round++) {
      const all = todo.slice(i, i + DETAIL_BATCH);
      // a row too large for the server's check never goes (it leaves the queue with its batch)
      const part = all.filter((t) => JSON.stringify(t.d).length <= DETAIL_MAX_CHARS * 2);
      let gone: string[];
      try {
        gone = part.length ? await sendPart(s, part, auth) : [];
      } catch (e) {
        reportUpload('take_details', 'insert', e);
        failed = true;
        break; // offline, refused or timed out: the rest waits for the retry
      }
      const left = new Set([...gone, ...all.filter((t) => !part.includes(t)).map(detailKey)]);
      await dropDetails(left);
      sent += gone.length;
    }
    if (failed) retryDetails();
    else {
      detailFails = 0;
      // more than one round's worth: the rest goes in the next round, soon
      if (i < todo.length && detailRetry === null) detailRetry = setTimeout(() => ((detailRetry = null), void syncTakeDetails()), DETAIL_SEND_MS);
    }
    return sent;
  })()
    .catch((e: unknown) => {
      reportUpload('take_details', 'round', e);
      retryDetails();
      return 0;
    })
    .finally(() => {
      detailRunning = null;
    });
  return detailRunning;
}

/** How long after a take the queue is sent (takes in a run go up together). */
export const DETAIL_SEND_MS = 8000;
let detailTimer: ReturnType<typeof setTimeout> | null = null;
/** Queue one take's detail and send soon (fire and forget; never throws, never waits). */
export function noteTakeDetail(t: TakeDetail | null): void {
  if (!t) return;
  try {
    // the send is scheduled whether or not the device write has finished (a slow IndexedDB never holds it back)
    const queued = queueDetail(t);
    if (detailTimer !== null) return;
    detailTimer = setTimeout(() => {
      detailTimer = null;
      void queued.then(() => syncTakeDetails());
    }, DETAIL_SEND_MS);
  } catch {
    /* never in the way of the take */
  }
}

/** Tests: forget the retry and the failure count. */
export function resetDetailUpload(): void {
  if (detailRetry !== null) clearTimeout(detailRetry);
  if (calibRetry !== null) clearTimeout(calibRetry);
  if (detailTimer !== null) clearTimeout(detailTimer);
  detailRetry = calibRetry = detailTimer = null;
  detailFails = calibFails = 0;
}

/**
 * The app's flushes of the take queues for a signed-in player (2026-12-13): now; when the connection comes back; when
 * the page is hidden (the player leaves the tab or the laptop sleeps) or shown again; and every FLUSH_EVERY_MS while
 * rows wait. Returns the stop.
 */
export function installTakeUpload(every = FLUSH_EVERY_MS): () => void {
  const flush = () => {
    void syncTakeDetails();
    void syncCalibTraces();
  };
  const tick = () => {
    void pendingDetails().then((q) => {
      if (q.length) void syncTakeDetails();
    });
    void syncCalibTraces();
  };
  flush();
  const onVis = () => flush();
  if (typeof window !== 'undefined') window.addEventListener('online', flush);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
  const iv = setInterval(tick, every);
  return () => {
    if (typeof window !== 'undefined') window.removeEventListener('online', flush);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
    clearInterval(iv);
  };
}
