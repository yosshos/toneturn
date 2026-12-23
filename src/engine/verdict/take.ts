// A graded take's per-note results -> its errors (count.ts) and what is left of its timing (docs/SPEC-TAKE-VERDICT.md §1-§2).
// The graders (analyze.ts, rubato.ts), the piece judge (piece/judge.ts, with a piece's own time limits) and what a teacher
// accepts (piece/accept.ts) all count from here, so a take is counted again with the same function whenever something about
// it changes. An error is an error once: a note counted at the wrong moment leaves the time measures. Pure.

import type { NoteResult, TakeMetrics } from '../drills/types';
import { countErrors, type CountKey, type CountNote, type TakeErrors } from './count';

type Per = Pick<NoteResult, 'exp' | 'played' | 'dev' | 'ok'>;
export type TakeKey = NonNullable<TakeMetrics['extras']>[number];

const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const onsetKey = (r: Per): number => 2 * Math.round(r.exp.beat * 1e4) + (r.exp.hand === 'L' ? 1 : 0);

/** One note this many times the spread limit from the take's own time is at the wrong moment (the number the "one note far
 *  off" measure had). */
export const FAR_SDS = 2.5;

/**
 * Did the take run away from the click, steadily earlier (rushing) or later (dragging)? The onsets in written order (`t` ms,
 * `d` ms off): the last quarter's mean against the first quarter's moves by at least twice the spread limit (and 60 ms) along a
 * steady line (R² >= 0.5): a drift, not scatter. `at`: the line itself, the take's own time at `t`. Null otherwise.
 */
export function driftOf(pts0: readonly { t: number; d: number }[], sdLim: number, beatMs: number): { ms: number; dir: 'rush' | 'drag'; at: (t: number) => number } | null {
  const pts = [...pts0].sort((a, b) => a.t - b.t);
  if (pts.length < 6 || pts[pts.length - 1].t - pts[0].t < Math.max(1500, 3 * beatMs)) return null;
  const q = Math.max(2, Math.floor(pts.length / 4));
  const move = mean(pts.slice(-q).map((p) => p.d)) - mean(pts.slice(0, q).map((p) => p.d));
  if (Math.abs(move) < Math.max(60, 2 * sdLim)) return null;
  const mt = mean(pts.map((p) => p.t));
  const md = mean(pts.map((p) => p.d));
  const sxx = pts.reduce((a, p) => a + (p.t - mt) ** 2, 0);
  const sxy = pts.reduce((a, p) => a + (p.t - mt) * (p.d - md), 0);
  const syy = pts.reduce((a, p) => a + (p.d - md) ** 2, 0);
  const r2 = sxx > 0 && syy > 0 ? (sxy * sxy) / (sxx * syy) : 0;
  if (r2 < 0.5 || Math.sign(sxy) !== Math.sign(move)) return null;
  return { ms: move, dir: move < 0 ? 'rush' : 'drag', at: (t) => md + (sxy / sxx) * (t - mt) };
}

/** The right notes further than `far` ms from the take's own time (its middle offset, or its line when it ran away):
 *  index -> ms off (+ = late). Empty under three onsets (no time of its own to be off). */
export function lateNotes(per: readonly Per[], far: number, o: { sdLim: number; beatMs: number }): Map<number, number> {
  const out = new Map<number, number>();
  const by = new Map<number, { t: number; d: number[] }>();
  per.forEach((r) => {
    if (!r.ok || r.dev === null) return;
    const e = by.get(onsetKey(r)) ?? { t: r.exp.beat * o.beatMs, d: [] };
    e.d.push(r.dev);
    by.set(onsetKey(r), e);
  });
  if (by.size < 3) return out;
  const pts = [...by.values()].map((e) => ({ t: e.t, d: mean(e.d) }));
  const drift = driftOf(pts, o.sdLim, o.beatMs);
  const mid = median(pts.map((p) => p.d));
  per.forEach((r, i) => {
    if (!r.ok || r.dev === null) return;
    const off = r.dev - (drift ? drift.at(r.exp.beat * o.beatMs) : mid);
    if (Math.abs(off) > far) out.set(i, off);
  });
  return out;
}

export interface CountOpts {
  /** The time limit of one note (ms) and the spread limit behind it; absent: no clock, no note is late. */
  time?: { far: number; sdLim: number; beatMs: number } | null;
  /** The notes at the wrong moment, when the module reads them on a clock of its own (ms off; NaN: known, not measured). */
  late?: ReadonlyMap<number, number>;
  /** Free time: a free key is placed between the notes found around it, so a missed note looks for its key there. */
  order?: boolean;
}

/** The errors of a graded take: its written notes as found (`per`) and the keys nothing written took (`keys`). */
export function takeErrors(per: readonly Per[], keys: readonly TakeKey[], o: CountOpts = {}): TakeErrors {
  const late = o.late ?? (o.time ? lateNotes(per, o.time.far, o.time) : null);
  const span = o.order ? orderSpans(per) : null;
  const notes = per.map((r, i): CountNote => ({
    beat: r.exp.beat,
    pitch: r.exp.pitch,
    hand: r.exp.hand,
    ok: r.ok,
    played: r.played,
    ...(late?.has(i) ? { late: late.get(i)! } : {}),
    ...(span ? { win: span[i].win, reach: span[i].reach } : {}),
  }));
  return countErrors(notes, keys as readonly CountKey[]);
}

/** Free time: each note's places, from the found notes of its hand around it (its key lies between them; its own key up
 *  to two further on either side: played out of order). */
function orderSpans(per: readonly Per[]): { win: [number, number]; reach: [number, number] }[] {
  const found = new Map<string, number[]>();
  for (const r of per) if (r.played) found.set(r.exp.hand, [...(found.get(r.exp.hand) ?? []), r.exp.beat]);
  for (const [h, xs] of found) found.set(h, [...new Set(xs)].sort((a, b) => a - b));
  return per.map((r) => {
    const xs = found.get(r.exp.hand) ?? [];
    let k = 0;
    while (k < xs.length && xs[k] < r.exp.beat - 1e-6) k++;
    const next = k < xs.length && Math.abs(xs[k] - r.exp.beat) < 1e-6 ? k + 1 : k;
    const lo = (x: number) => (x >= 0 ? xs[x] : -Infinity);
    const hi = (x: number) => (x < xs.length ? xs[x] : Infinity);
    return { win: [lo(k - 1), hi(next)] as [number, number], reach: [lo(k - 3), hi(next + 2)] as [number, number] };
  });
}

/** The onsets' spread (sample SD, ms) and mean, a chord once per hand, without the notes in `skip` (the errors). Null SD
 *  under three onsets. */
export function onsetSpread(per: readonly Per[], skip: (i: number) => boolean = () => false): { sd: number | null; n: number } {
  const by = new Map<number, number[]>();
  per.forEach((r, i) => {
    if (r.dev === null || skip(i)) return;
    const k = onsetKey(r);
    const xs = by.get(k);
    if (xs) xs.push(r.dev);
    else by.set(k, [r.dev]);
  });
  const xs = [...by.values()].map(mean);
  if (xs.length < 3) return { sd: null, n: xs.length };
  const m = mean(xs);
  return { sd: Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)), n: xs.length };
}
/** The hands apart: the mean |right - left| (ms) at the onsets they share, without the notes in `skip`. Null: none shared. */
export function handsApart(per: readonly Per[], skip: (i: number) => boolean = () => false): number | null {
  const at = { R: new Map<number, number>(), L: new Map<number, number>() };
  per.forEach((r, i) => {
    if (!r.played || skip(i) || r.dev === null) return;
    const m = at[r.exp.hand === 'L' ? 'L' : 'R'];
    const k = Math.round(r.exp.beat * 1e4);
    m.set(k, Math.min(m.get(k) ?? Infinity, r.dev));
  });
  const ds: number[] = [];
  for (const [k, r] of at.R) if (at.L.has(k)) ds.push(Math.abs(r - at.L.get(k)!));
  return ds.length ? mean(ds) : null;
}

/** The errors of a take whose notes or free keys changed after it was graded (what a teacher accepts, a guitar's own checks):
 *  the same count, with the moments it was graded on. */
export function recount(m: Pick<TakeMetrics, 'perNote' | 'extras' | 'errors'>): TakeErrors {
  const ms = new Map((m.errors?.list ?? []).flatMap((e) => (e.i !== undefined && e.kind === 'time' && e.ms !== undefined ? [[e.i, e.ms] as const] : [])));
  const late = new Map(m.perNote.flatMap((r, i) => (r.ok && (r.err === 'time' || r.err === 'corrected') ? [[i, ms.get(i) ?? NaN] as const] : [])));
  return takeErrors(m.perNote, m.extras ?? [], { late });
}
/** The per-note results with each error's kind on its note. */
export function withErr<T extends NoteResult>(per: readonly T[], e: Pick<TakeErrors, 'list'>): T[] {
  const by = new Map(e.list.flatMap((x) => (x.i !== undefined ? [[x.i, x] as const] : [])));
  return per.map((r, i) => {
    const { err: _old, got: _got, ...rest } = r;
    const x = by.get(i);
    if (!x) return rest as T;
    return { ...rest, ...(x.kind === 'replaced' && x.got !== undefined ? { got: x.got } : {}), err: x.kind } as T;
  });
}
/** The share right of a part of a take (some of its written notes): 1 - its errors / its notes; `n`: how many it has. */
export function partShare(per: readonly NoteResult[], mine: (r: NoteResult) => boolean, added = 0): { share: number; n: number } {
  const xs = per.filter(mine);
  const bad = xs.filter((r) => !r.ok || r.err).length + added;
  return { share: xs.length ? Math.max(0, 1 - bad / xs.length) : 1, n: xs.length };
}

/** The written notes (indexes) that hold an error: what every other measure leaves out. */
export const errorNotes = (e: Pick<TakeErrors, 'list'>): Set<number> => new Set(e.list.flatMap((x) => (x.i !== undefined ? [x.i, ...(x.with ?? [])] : [])));

/** The share of a take's written notes without an error: what sizes the next step (SPEC-TAKE-VERDICT §3.1). Null: the take
 *  has no written notes to count. */
export const rightShareOf = (m: Partial<Pick<TakeMetrics, 'errors' | 'accuracy'>>): number | null => (m.errors ? (m.errors.of ? m.errors.share : null) : (m.accuracy ?? null));
