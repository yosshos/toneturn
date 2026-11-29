// SPEC-DIAGNOSTIC-FEEDBACK §9.3 (Phase 1a, calibration accounts only): the end-of-session label review. A coach or
// hands-free run never asks mid-run (labelAllowed), so its shadow fires and near misses are collected and asked about
// once, when the run or the coach session ends: up to 3 rows ("Take N: you played X?" Yes / No / Not sure), fires
// first, then the smallest shortfall. The row rules are pure (the run screen holds the list; tests read them); the
// answer's write (answerRow / releaseRow) patches the recorded trace and lets it upload.

import { calibSentAt, releaseCalib, syncCalibSoon, traceKey } from '../cloud/calibUpload';
import { askWorthy, ASKS_PER_SESSION, type DiagResult } from '../engine/diagnose';
import { askOf, type Line } from '../engine/diagnose/lines';
import type { PlayedNote } from '../engine/drills/types';
import type { NoteEvent } from '../engine/lesson';
import { labelDiagTrace, patchTrace, withLabel } from '../storage/takeTraces';
import { stampLate } from './diagPolicy';

/** One take worth a label, as the review lists it. */
export interface ReviewRow {
  /** Unique in the session: the store and the trace's identity (item | time). */
  key: string;
  /** The take's number in the session (1-based). */
  take: number;
  /** "You played X?" (askOf the diagnosis line). */
  ask: Line;
  /** A gate pass (`wv`) — otherwise a near miss (`wvN`). */
  fire: boolean;
  /** How far a near miss fell short (gate.ts shortfall); 0 for a fire. */
  short: number;
  /** The record the answer patches: a take trace (uploaded on a calibration account) or a device-only DiagTrace. */
  store: 'trace' | 'diag';
  id: string;
  at: string;
  /** The take's played notes, kept for "hear it" (pitched takes only). */
  played?: readonly PlayedNote[];
}

/** The row for a take's diagnosis, or null when it is not worth a label (askWorthy: a fire, or a near miss within ASK_NEAR). */
export function reviewCandOf(r: DiagResult | null | undefined, o: { take: number; store: 'trace' | 'diag'; id: string; at: string; played?: readonly PlayedNote[] }): ReviewRow | null {
  if (!r || !askWorthy(r)) return null;
  const line = r.diag?.line ?? r.nearLine;
  if (!line) return null;
  const fire = !!r.wv;
  return { key: `${o.store}:${o.id}|${o.at}`, take: o.take, ask: askOf(line), fire, short: fire ? 0 : (r.nearShort ?? Infinity), store: o.store, id: o.id, at: o.at, ...(o.played?.length ? { played: o.played } : {}) };
}

/** Fires first (in take order), then near misses by the smallest shortfall (then take order). */
export const reviewOrder = (a: ReviewRow, b: ReviewRow): number => (a.fire !== b.fire ? (a.fire ? -1 : 1) : a.fire ? a.take - b.take : a.short - b.short || a.take - b.take);

/** Add a candidate, keeping only the best `room` (the rest are dropped: their held traces go up unlabelled). */
export function addCand(list: readonly ReviewRow[], c: ReviewRow, room = ASKS_PER_SESSION): { list: ReviewRow[]; dropped: ReviewRow[] } {
  const all = [...list.filter((x) => x.key !== c.key), c].sort(reviewOrder);
  const n = Math.max(0, room);
  return { list: all.slice(0, n), dropped: all.slice(n) };
}

/** The rows the review shows: what is left of the session's ASKS_PER_SESSION after the mid-run asks, in order. */
export function reviewRows(list: readonly ReviewRow[], asked: number, cap = ASKS_PER_SESSION): ReviewRow[] {
  return [...list].sort(reviewOrder).slice(0, Math.max(0, cap - asked));
}

/** The review shows on a calibration account only (the server's flag), and only with something to ask. */
export const reviewShown = (calibOn: boolean, rows: readonly ReviewRow[]): boolean => calibOn && rows.length > 0;

/** "Take 3: you played contrary motion?" in one line. */
export function rowText(r: Pick<ReviewRow, 'take' | 'ask'>, lang: 'he' | 'en'): string {
  if (lang === 'he') return `נגינה ${r.take}: ${r.ask.he}`;
  const q = r.ask.en;
  return `Take ${r.take}: ${q.charAt(0).toLowerCase()}${q.slice(1)}`;
}

/** A take's played notes as sound events from its first onset (Recordings.tsx myEvents: the same replay shape). */
export function takeEvents(played: readonly PlayedNote[]): { events: NoteEvent[]; length: number } {
  if (!played.length) return { events: [], length: 0 };
  const t0 = Math.min(...played.map((p) => p.on));
  const events = played.map((p) => ({ midi: p.pitch, start: (p.on - t0) / 1000, duration: Math.max(0.06, ((p.off ?? p.on + 250) - p.on) / 1000), velocity: Math.max(0.15, p.vel / 127) }));
  return { events, length: Math.max(...events.map((e) => e.start + e.duration)) + 0.3 };
}

/** A row left without a label (Not sure, dropped from the best 3, or the run closed): its held trace goes up as it is. */
export function releaseRow(row: Pick<ReviewRow, 'store' | 'id' | 'at'>): Promise<unknown> {
  if (row.store !== 'trace') return Promise.resolve(0);
  releaseCalib(row);
  return syncCalibSoon();
}

/**
 * An answer: Yes / No write `wv.label` / `wvN.label` into the recorded record by its key (a take trace, then it uploads
 * once; a DiagTrace stays on the device); Not sure leaves it unlabelled. `labels` keeps the answer by trace key, so a
 * trace recorded after its row was answered (a fingering question still open) is recorded with it. The trace is
 * re-stamped only when the upload watermark has passed it (stampLate) — held back, it goes up under its own time.
 */
export function answerRow(row: ReviewRow, a: 'right' | 'wrong' | 'unsure', labels: Map<string, 'right' | 'wrong'>): Promise<unknown> {
  if (a === 'unsure') return releaseRow(row);
  if (row.store === 'diag') return labelDiagTrace(row.at, row.id, a);
  labels.set(traceKey(row), a);
  return patchTrace(row.at, row.id, (t) => stampLate(withLabel(t, a), calibSentAt())).then(() => releaseRow(row));
}
