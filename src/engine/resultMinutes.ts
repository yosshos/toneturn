// Practice time that follows the player across devices (2026-11-29, owner: "it shows I practised 16 seconds today; I only
// opened the app"). The practice clock's ledger and the daily snapshots live on the device that measured them, so a
// phone that only opened the app knew 16 seconds. The results sync, and each carries its measured duration
// (durationMs, fixed for technique sessions the same day), so the Progress screens take, per day and kind of practice,
// the larger of the two: never double counted, never less than either device knows. Pure.

import type { Snapshot } from './snapshot';
import { addDay, msByDay, weekStart, type PracticeLedger } from './practiceTime';
import { XP_ONLY_IDS } from './xpOnly';

type ResultLike = { sessionId: string; lessonId: string; completedAt: string; durationMs?: number };


/** A result's kind of practice, as the snapshot's minutes name it (snapshot.minuteArea). Null: no practice time. */
export function resultArea(r: Pick<ResultLike, 'sessionId' | 'lessonId'>): 'technique' | 'repertoire' | 'ear' | 'other' | null {
  const id = r.lessonId;
  // Results that carry XP only (Momentum's bonuses, the sharer's bonus): no practice time.
  if (XP_ONLY_IDS.has(id)) return null;
  if (id.startsWith('log:')) return 'other';
  if (r.sessionId.startsWith('tech-') || id === 'technique' || id === 'technique-assign' || id === 'checkpoint-tech' || id.startsWith('tech:') || id.startsWith('vocal')) return 'technique';
  if (id.startsWith('rep:') || id.startsWith('rep-')) return 'repertoire';
  return 'ear';
}

/** Minutes per day and kind from the results' measured durations (one decimal, like the snapshots). */
export function resultMinutesByDay(history: readonly ResultLike[], dayOf: (iso: string) => string): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const r of history) {
    const ms = r.durationMs ?? 0;
    if (!(ms > 0)) continue;
    const a = resultArea(r);
    if (!a) continue;
    const d = (out[dayOf(r.completedAt)] ??= {});
    d[a] = (d[a] ?? 0) + ms / 60000;
  }
  for (const d of Object.values(out)) for (const k of Object.keys(d)) d[k] = Math.round(d[k] * 10) / 10;
  return out;
}

/** Ms per day from the results (all kinds) — the diary's and the activity tiles' cross-device floor. */
export function resultMsByDay(history: readonly ResultLike[], dayOf: (iso: string) => string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of history) {
    const ms = r.durationMs ?? 0;
    if (ms > 0 && resultArea(r)) out[dayOf(r.completedAt)] = (out[dayOf(r.completedAt)] ?? 0) + ms;
  }
  return out;
}

/** Per day, the larger of two ms maps (the device's ledger and the synced results). */
export function maxByDay(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out = { ...a };
  for (const [d, v] of Object.entries(b)) out[d] = Math.max(out[d] ?? 0, v);
  return out;
}

/**
 * The snapshots with the results' minutes laid over: per day and kind the larger of the two, a day with result minutes
 * counts as practised, and a day this device has no snapshot for (practice on another device) gets one carried from the
 * day before (the items stood as they were) with those minutes.
 */
export function withResultMinutes(all: Record<string, Snapshot>, byDay: Record<string, Record<string, number>>): Record<string, Snapshot> {
  const days = Object.keys(byDay);
  if (!days.length) return all;
  const out: Record<string, Snapshot> = { ...all };
  const known = Object.keys(all).sort();
  for (const day of days.sort()) {
    const mins = byDay[day];
    const total = Object.values(mins).reduce((a, b) => a + b, 0);
    if (!(total > 0)) continue;
    const cur = out[day];
    if (cur) {
      const m = { ...cur.minutes };
      for (const [k, v] of Object.entries(mins)) m[k] = Math.max(m[k] ?? 0, v);
      out[day] = { ...cur, minutes: m, practised: true };
      continue;
    }
    // a day before any snapshot (a device that never practised): its minutes count, the items stand empty
    const prev = known.filter((d) => d < day).at(-1);
    if (!prev) {
      out[day] = { day, status: {}, tempo: {}, minutes: { ...mins }, channels: { ear: null, reading: null }, keys: {}, vocab: { played: 0, closed: 0 }, practised: true };
      continue;
    }
    const p = all[prev];
    out[day] = { day, status: p.status, tempo: p.tempo, minutes: { ...mins }, channels: p.channels, ...(p.channelsBy ? { channelsBy: p.channelsBy } : {}), keys: p.keys, vocab: p.vocab, practised: true, ...(p.ladder ? { ladder: p.ladder } : {}), ...(p.level ? { level: p.level } : {}) };
  }
  return out;
}

/** This week's practice time (Monday to `today`): per day the larger of the device's ledger and the synced results. */
export function weekMsWithResults(l: PracticeLedger, history: readonly ResultLike[], today: string, dayOf: (iso: string) => string = (iso) => localDayOf(iso)): number {
  const per = maxByDay(msByDay(l), resultMsByDay(history, dayOf));
  let ms = 0;
  for (let d = weekStart(today); d <= today; d = addDay(d, 1)) ms += per[d] ?? 0;
  return ms;
}
const localDayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
