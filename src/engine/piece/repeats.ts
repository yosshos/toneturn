// Repeats in a played-out piece (owner 2026-12-05, the Minuet: "a repeat in the middle, nothing told me to go back").
// The Piece is already in playing order (score.ts performanceOrder unrolls repeats and voltas), so the grader and the
// cursor follow it; what was missing is telling the player. This module finds the jumps in that order (back to a
// repeat's start, or forward past a 1st ending) and the pass of each bar, for the labels ("bars 13–16, then back to
// 1–5", "bars 1–4, 2nd time"), the score's cue a bar before the jump, and the drawn signs. Pure.
//
// Pieces stored before 0.165 carry no written index: there, the printed bar numbers tell (a number that does not follow
// the one before is a jump). Bars with non-numeric numbers and no written index have no jumps.

import type { Piece, PieceBar } from './score';

/** A jump in playing order: after bar `at` (piece bar index) comes bar `at + 1`, which is not the next written bar. */
export interface RepeatJump {
  at: number;
  /** Back to an earlier written bar (a repeat) or forward past bars (a 1st ending skipped on the 2nd time). */
  back: boolean;
  /** The printed number of the bar played next. */
  toNumber: string;
}

const num = (b: PieceBar | undefined): number | null => {
  if (!b) return null;
  const n = Number(b.number);
  return Number.isFinite(n) && String(b.number).trim() !== '' ? n : null;
};
/** Where bar k sits in written order (null when it cannot be known). */
const writtenAt = (bars: readonly PieceBar[], k: number): number | null => (bars[k]?.w !== undefined ? bars[k].w! : num(bars[k]));

const cache = new WeakMap<Piece, { jumps: RepeatJump[]; pass: number[] }>();
function info(p: Piece): { jumps: RepeatJump[]; pass: number[] } {
  const hit = cache.get(p);
  if (hit) return hit;
  const jumps: RepeatJump[] = [];
  const seen = new Map<string, number>();
  const pass: number[] = [];
  const allW = p.bars.every((b) => b.w !== undefined);
  p.bars.forEach((b, k) => {
    const key = allW ? `w${b.w}` : `n${b.number}`;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    pass.push(n);
    if (k === 0) return;
    const a = writtenAt(p.bars, k - 1);
    const c = writtenAt(p.bars, k);
    if (a === null || c === null || c === a + 1) return;
    jumps.push({ at: k - 1, back: c <= a, toNumber: b.number });
  });
  const out = { jumps, pass };
  cache.set(p, out);
  return out;
}

/**
 * Owner 2026-12-09 (the Minuet: "no new bars opened, I played nothing new"): the learning material is the WRITTEN bars.
 * Per bar index, the index of the first played copy of its written bar (itself on a first pass). A 1st / 2nd ending has
 * its own written index, so it stays its own bar. Bars that cannot be placed in written order (no written index and no
 * numeric printed number) are their own. Pure.
 */
export function firstCopies(p: Pick<Piece, 'bars'>): number[] {
  const allW = p.bars.length > 0 && p.bars.every((b) => b.w !== undefined);
  const first = new Map<string, number>();
  return p.bars.map((b, k) => {
    const key = allW ? `w${b.w}` : num(b) !== null ? `n${num(b)}` : `k${k}`;
    const at = first.get(key);
    if (at !== undefined) return at;
    first.set(key, k);
    return k;
  });
}

/** Every jump in the piece's playing order. */
export const repeatJumps = (p: Piece): RepeatJump[] => info(p).jumps;
/** How many times this written bar has been played up to and including bar k (1 = first time). */
export const passOf = (p: Piece, k: number): number => info(p).pass[k] ?? 1;
/** The jumps inside bars from..to (a jump after `to` is outside the passage). */
export const jumpsIn = (p: Piece, from: number, to: number): RepeatJump[] => info(p).jumps.filter((j) => j.at >= from && j.at < to);
export const hasJump = (p: Piece, from: number, to: number): boolean => jumpsIn(p, from, to).length > 0;
/** The passage from..to as runs of consecutive written bars, in playing order. */
export function segmentsOf(p: Piece, from: number, to: number): { from: number; to: number; back: boolean }[] {
  const out: { from: number; to: number; back: boolean }[] = [];
  let a = from;
  let back = false;
  for (const j of jumpsIn(p, from, to)) {
    out.push({ from: a, to: j.at, back });
    a = j.at + 1;
    back = j.back;
  }
  out.push({ from: a, to, back });
  return out;
}
/** The jump right after bar k (the cue sits on bar k; it lights up a bar early). */
export const jumpAfter = (p: Piece, k: number): RepeatJump | null => info(p).jumps.find((j) => j.at === k) ?? null;

/**
 * Owner 2026-12-07 (the Minuet at level 1: "no repeat sign, nothing prepared me"): the written signs on the played-out
 * score at EVERY level — per bar index, a repeat-start barline, a repeat-end barline (on the first time through) and the
 * volta numbers. Pieces stored before 0.165 (no written signs) get them from the jumps: the end sign on the bar before a
 * jump back, the start sign on the first time through of the bar it jumps to.
 */
export interface RepeatBarline {
  begin?: true;
  end?: true;
  ending?: number[];
}
export function repeatBarlines(p: Piece): RepeatBarline[] {
  const out: RepeatBarline[] = p.bars.map(() => ({}));
  const written = p.bars.some((b) => b.rep);
  p.bars.forEach((b, k) => {
    const first = passOf(p, k) === 1;
    if (written && b.rep?.start && first) out[k].begin = true;
    if (first && jumpAfter(p, k)?.back) out[k].end = true;
    if (b.rep?.ending) out[k].ending = b.rep.ending;
  });
  if (!written)
    for (const j of repeatJumps(p)) {
      if (!j.back) continue;
      const target = p.bars.findIndex((b, k) => k <= j.at && b.number === j.toNumber && passOf(p, k) === 1);
      if (target >= 0) out[target].begin = true;
    }
  return out;
}

/**
 * The cue before a jump (owner 2026-12-07: "prepare me that a repeat is coming"): while the cursor is in the bar before
 * the jump's bar or in it, the jump, the bar played next (lit on the score) and the words to show. Null elsewhere.
 */
export function repeatCueAt(p: Piece, activeBar: number | null): { jump: RepeatJump; target: number; words: { en: string; he: string } } | null {
  if (activeBar === null || activeBar < 0) return null;
  const jump = info(p).jumps.find((j) => activeBar === j.at || activeBar === j.at - 1);
  if (!jump) return null;
  const n = passOf(p, jump.at + 1);
  const words = jump.back
    ? { en: `↩ back to bar ${jump.toNumber}${n > 1 ? `, ${ordEn(n)} time` : ''}`, he: `↩ חזרה לתיבה ${jump.toNumber}${n > 1 ? (n === 2 ? ', פעם שנייה' : `, פעם ${n}`) : ''}` }
    : { en: `→ on to bar ${jump.toNumber}`, he: `→ הלאה לתיבה ${jump.toNumber}` };
  return { jump, target: jump.at + 1, words };
}

/** The jump marker's resting text: plain words at levels 0–2, the short sign ("↩ 1") above. Since 2026-12-07 the written
 *  barlines and volta numbers are drawn at every level (repeatBarlines), and the lit cue always speaks in words. */
export type RepeatStyle = 'words' | 'signs';
/** The policy (repeats memo 2026-12-05, amended 2026-12-07): unrolled at every level with the written signs; the marker
 *  in words for beginners, the short sign from level 3. */
export const repeatStyleFor = (level: number | undefined): RepeatStyle => (level !== undefined && level <= 2 ? 'words' : 'signs');

const ORD_EN = ['', '1st', '2nd', '3rd'];
/** 1st, 2nd, 3rd, 4th … */
export const ordEn = (n: number) => ORD_EN[n] ?? `${n}th`;
/**
 * A passage named in playing order (barLabel's repeat-aware form): "bars 13–16, then back to 1–5"; a passage inside a
 * later pass: "bars 1–4, 2nd time"; null when the passage has no jump and is a first pass (the plain label holds).
 */
export function repeatLabel(p: Piece, from: number, to: number, lang: 'en' | 'he'): string | null {
  const segs = segmentsOf(p, from, to);
  const he = lang === 'he';
  const nm = (k: number) => p.bars[k]?.number ?? String(k + 1);
  const span = (s: { from: number; to: number }) => (s.from === s.to ? nm(s.from) : `${nm(s.from)}–${nm(s.to)}`);
  if (segs.length > 1) {
    const head = segs[0];
    const first = head.from === head.to ? `${he ? 'תיבה' : 'bar'} ${span(head)}` : `${he ? 'תיבות' : 'bars'} ${span(head)}`;
    const rest = segs.slice(1).map((s) => (s.back ? (he ? `ואז חזרה ל־${span(s)}` : `then back to ${span(s)}`) : he ? `ואז ${span(s)}` : `then ${span(s)}`));
    return [first, ...rest].join(', ');
  }
  const n = passOf(p, from);
  if (n <= 1) return null;
  const plain = from === to ? `${he ? 'תיבה' : 'bar'} ${nm(from)}` : `${he ? 'תיבות' : 'bars'} ${nm(from)}–${nm(to)}`;
  return he ? `${plain}, ${n === 2 ? 'פעם שנייה' : `פעם ${n}`}` : `${plain}, ${ordEn(n)} time`;
}
