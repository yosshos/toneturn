// Calibration uploads (SPEC-PRACTICE-INTELLIGENCE §9, owner 2026-11-27): an account the server marks as a calibration
// account sends its take traces (storage/takeTraces.ts) to the server, the ones not sent yet, in batches. Every other
// account sends nothing: the server says no once a session and the client stops asking.

import { supabase } from './cloud';
import { loadTraces } from '../storage/takeTraces';
import type { TakeTrace } from '../engine/drills/tendency';
import { DETAIL_MAX_CHARS, type TakeDetail } from '../engine/takeDetail';
import { detailKey, dropDetails, pendingDetails, queueDetail } from '../storage/takeTraces';

const SENT_KEY = 'tt.calibSentAt';
const BATCH = 200;
let enabled: Promise<boolean> | null = null;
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

/** Send the traces not sent yet (a calibration account only). Resolves to how many the server took. */
export function syncCalibTraces(): Promise<number> {
  if (running) return running;
  running = (async () => {
    const sb = supabase();
    if (!sb) return 0;
    const { data: s } = await sb.auth.getSession();
    if (!s.session) return 0;
    if (!enabled) enabled = Promise.resolve(sb.rpc('toneturn_calib_enabled')).then((r) => r.data === true, () => false);
    if (!(await enabled)) return 0;
    const todo = unsent(await loadTraces(), sentAt(), new Set(held.keys()));
    let took = 0;
    for (let i = 0; i < todo.length; i += BATCH) {
      const part = todo.slice(i, i + BATCH);
      const { data, error } = await sb.rpc('toneturn_calib_upload', { p_traces: part });
      if (error) break;
      took += typeof data === 'number' ? data : 0;
      markSent(markAfter(sentAt(), part[part.length - 1].at, held.values()));
    }
    return took;
  })()
    .catch(() => 0)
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
    const { data: s } = await sb.auth.getSession();
    if (!s.session) return false;
    if (!enabled) enabled = Promise.resolve(sb.rpc('toneturn_calib_enabled')).then((r) => r.data === true, () => false);
    return enabled;
  })().catch(() => false);
}

/** Signed out / another account: ask the server again. */
export function resetCalibUpload(): void {
  enabled = null;
  detailAllowed = null;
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
      const { data: s } = await sb.auth.getSession();
      if (!s.session) return null;
      if (TAKE_DETAIL_ALL_USERS) return true;
      if (detailAllowed !== null) return detailAllowed;
      // a definite answer is kept for the session; an error (offline) asks again next round
      const r = await Promise.resolve(sb.rpc('toneturn_calib_enabled')).then((x) => (x.error ? null : x.data === true), () => null);
      detailAllowed = r;
      return r;
    },
    async insert(rows) {
      const user = (await sb.auth.getSession()).data.session?.user;
      if (!user) throw new Error('signed out');
      const { error } = await sb.from('toneturn_take_details').upsert(rows.map((r) => ({ ...r, user_id: user.id })), { onConflict: 'user_id,kind,item_id,at', ignoreDuplicates: true });
      if (error) throw error;
    },
  };
}

let detailRunning: Promise<number> | null = null;
/** Send the queued detail rows. Resolves to how many left the queue (sent; or dropped when this player sends none). */
export function syncTakeDetails(): Promise<number> {
  if (detailRunning) return detailRunning;
  detailRunning = (async () => {
    const s = detailServer();
    if (!s) return 0;
    const ok = await s.allowed();
    if (ok === null) return 0;
    const todo = (await pendingDetails()).slice();
    if (!todo.length) return 0;
    if (!ok) {
      await dropDetails(new Set(todo.map(detailKey)));
      return todo.length;
    }
    let sent = 0;
    for (let i = 0, round = 0; i < todo.length && round < DETAIL_ROUNDS; i += DETAIL_BATCH, round++) {
      const part = todo.slice(i, i + DETAIL_BATCH).filter((t) => JSON.stringify(t.d).length <= DETAIL_MAX_CHARS * 2);
      try {
        if (part.length) await s.insert(part.map(detailRow));
      } catch {
        break; // offline or refused: the rest waits for the next round
      }
      await dropDetails(new Set(todo.slice(i, i + DETAIL_BATCH).map(detailKey)));
      sent += part.length;
    }
    return sent;
  })()
    .catch(() => 0)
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
    void queueDetail(t).then(() => {
      if (detailTimer !== null) return;
      detailTimer = setTimeout(() => {
        detailTimer = null;
        void syncTakeDetails();
      }, DETAIL_SEND_MS);
    });
  } catch {
    /* never in the way of the take */
  }
}
