// Per-note result marks on the staff (after an answer or a drill take). Pure.
// COURSE-FEEDBACK-UI §4.1: two signals per note — the head carries pitch (right / wrong / missed), a tick beside it
// carries timing (early on the left, late on the right). "Off time" is split into early and late, with the offset.

import type { Question } from './lesson';
import type { NoteResult, TakeMetrics } from './drills/types';
import { tempoBand, thresholds } from './drills/analyze';

export type NoteMark = 'ok' | 'early' | 'late' | 'wrong' | 'missed' | 'extra' | undefined;

/** Worst first: a chord (or a bar) shows the worst mark of its notes. */
export const MARK_ORDER: Exclude<NoteMark, undefined>[] = ['missed', 'wrong', 'extra', 'late', 'early', 'ok'];
/** The worst of some marks (undefined when none). */
export const worstMark = (ms: NoteMark[]): NoteMark => MARK_ORDER.find((w) => ms.includes(w));

/** A drill note's mark: missed, wrong pitch, right but early / late beyond `timingMs`, or right. */
export function markOf(r: NoteResult | undefined, timingMs: number): NoteMark {
  if (!r) return undefined;
  if (!r.played) return 'missed';
  // Not ok but the right note (a drum hit matched beyond the timing window): a timing error, not a wrong note.
  if (!r.ok) return r.dev !== null && Math.abs(r.dev) > timingMs && r.played.pitch === r.exp.pitch ? (r.dev < 0 ? 'early' : 'late') : 'wrong';
  if (r.dev !== null && Math.abs(r.dev) > timingMs) return r.dev < 0 ? 'early' : 'late';
  return 'ok';
}

/** One drawn head's result (a chord's heads lowest first): its mark, the note played in its place (a ghost head), its offset. */
export interface HeadResult {
  mark: NoteMark;
  ghost: number | null;
  dev: number | null;
}

/**
 * A drawn item's heads, lowest first (`drawn`: the written pitches as drawn, `shift` above the sound), each with the
 * result of ITS OWN written note in `group` (the notes the item stands for). A unison's two heads take a note each.
 * Undefined when a drawn head has no note in the group (the caller then marks every head with the item's mark).
 */
export function headResults<N extends { pitch: number }>(drawn: readonly number[], group: readonly N[], shift: number, resOf: (n: N) => NoteResult | undefined, timingMs: number): HeadResult[] | undefined {
  const used = new Set<N>();
  const out: HeadResult[] = [];
  for (const p of [...drawn].sort((a, b) => a - b)) {
    const g = group.find((y) => y.pitch + shift === p && !used.has(y));
    if (!g) return undefined;
    used.add(g);
    const r = resOf(g);
    out.push({ mark: markOf(r, timingMs), ghost: r?.played && r.played.pitch !== g.pitch ? r.played.pitch + shift : null, dev: r?.dev ?? null });
  }
  return out;
}

/**
 * Owner 2026-12-13 (G♭ double thirds; Applicatio bar 4): every drawn head of an item gets a mark — its own when the item
 * has one per head (`heads`, as many as drawn), else the item's mark on each head (its ghost on the first). Never only
 * the lowest head, the others left plain black.
 */
export function marksPerHead(nHeads: number, item: { mark: NoteMark; dev: number | null; ghost?: number | null }, heads?: readonly HeadResult[]): HeadResult[] {
  if (heads && heads.length === nHeads) return heads.slice();
  return Array.from({ length: nHeads }, (_, k) => ({ mark: item.mark, dev: item.dev, ghost: k === 0 ? (item.ghost ?? null) : null }));
}

/**
 * The marks' timing window (ms) for a graded take — the same number the verdict used (owner 2026-12-06, L-153: "every
 * head green, yet Not yet"). A take that passed on time: twice its SD limit (B15: only the big misses are coloured). A
 * take that missed on time: the SD limit itself, so the notes that broke it are marked early / late where they are — the
 * staff shows the fault the line names. Older records without the limit: the tempo band's (as before).
 */
export function markWin(m: Pick<TakeMetrics, 'nps' | 'sdLim' | 'timingFail' | 'verdict'>): number {
  const lim = m.sdLim ?? thresholds(tempoBand(m.nps || 1)).sd;
  return m.timingFail && m.verdict !== 'clean' ? Math.max(20, lim) : Math.max(40, lim * 2);
}

/**
 * MEASUREMENT-AUDIT B15: the marks' window is twice the take's SD limit (the big misses), so a fast take full of 35 ms
 * errors looked all green live and then failed on its SD. A note inside the window but beyond the SD limit itself (half
 * the window) gets a second, faint tick on its side — never a colour change, never counted as a miss.
 */
export function softTick(dev: number | null | undefined, win: number | undefined): 'early' | 'late' | null {
  if (dev === null || dev === undefined || !win) return null;
  if (Math.abs(dev) <= win / 2 || Math.abs(dev) > win) return null;
  return dev < 0 ? 'early' : 'late';
}

/** Length (px) of the timing tick: 4 at the window's edge, growing to 12 at twice the window. */
export function tickLen(dev: number, win: number): number {
  const w = Math.max(1, win);
  const over = Math.max(0, Math.min(1, (Math.abs(dev) - w) / w));
  return 4 + 8 * over;
}

/** Counts of each mark over a take — the same numbers the review shows (no "all green but 83 %"). */
export function markCounts(m: Pick<TakeMetrics, 'perNote'>, timingMs: number): Record<Exclude<NoteMark, undefined>, number> {
  const out = { ok: 0, early: 0, late: 0, wrong: 0, missed: 0, extra: 0 };
  for (const r of m.perNote) {
    const k = markOf(r, timingMs);
    if (k) out[k]++;
  }
  return out;
}

/**
 * Where a played-only note goes on a drawn line: a fractional index into the line's items (`ats`, their start
 * positions in time order; `end` the line's end, drawn as one more position). 2.5 = halfway from item 2 to the next item
 * that starts later. Items starting together (two voices, a chord) share a position: the index is the group's first.
 * Null when `q` is outside [half a beat before the first start, end).
 */
export function extraIndex(ats: number[], q: number, end: number): number | null {
  if (!ats.length || q >= end - 1e-6) return null;
  if (q < ats[0] - 1e-6) return q >= ats[0] - 0.5 ? 0 : null;
  let i = 0;
  for (let k = 0; k < ats.length; k++) if (ats[k] <= q + 1e-6) i = k;
  while (i > 0 && Math.abs(ats[i - 1] - ats[i]) < 1e-6) i--;
  let j = i + 1;
  while (j < ats.length && ats[j] <= ats[i] + 1e-6) j++;
  const b = j < ats.length ? ats[j] : end;
  return b > ats[i] + 1e-6 ? i + Math.min(0.999, (q - ats[i]) / (b - ats[i])) : i;
}

/** Note-by-note marks for a sequence answer (degrees / names): which notes of the melody were right. */
export function seqMarks(q: Question, answer: unknown): NoteMark[] | undefined {
  if ((q.kind !== 'degree-seq' && q.kind !== 'name-seq') || answer === undefined || answer === null) return undefined;
  const sep = q.kind === 'degree-seq' ? '-' : '.';
  const want = String(q.answer).split(sep);
  const got = String(answer).split(sep);
  return want.map((w, i) => (got[i] === undefined || got[i] === '' ? 'missed' : got[i] === w ? 'ok' : 'wrong'));
}
