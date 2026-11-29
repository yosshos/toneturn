// Calibration uploads (SPEC-PRACTICE-INTELLIGENCE §9, owner 2026-11-27): an account the server marks as a calibration
// account sends its take traces (storage/takeTraces.ts) to the server, the ones not sent yet, in batches. Every other
// account sends nothing: the server says no once a session and the client stops asking.

import { supabase } from './cloud';
import { loadTraces } from '../storage/takeTraces';
import type { TakeTrace } from '../engine/drills/tendency';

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
}
