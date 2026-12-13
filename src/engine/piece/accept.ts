// SPEC-REPERTOIRE-READING §2.8 (P6), inside the one judge: what a teacher accepts that the written-out notes do not
// show. None of these are errors. Pure; runs on the take engine's metrics before judge.ts reads them.
//
//  - Ornaments (`Piece.ornaments`): the realisation in the score is one common form, not the only one. Editorial
//    realisations "do not need to be strictly observed" (ABRSM piano syllabus 2025–2026). A trill region accepts any
//    alternation of its two notes, starting on either, with a count within [½, 2] × the written count; a mordent, upper
//    mordent or turn accepts its notes in any alternating order of the written pitches, count within [½, 2] × written,
//    that contains the main note and ends on it.
//  - Edition variants (`variants` on the library record): a bar played as one of its listed alternative note sets.
//  - Hand span (Settings.handSpan, 12 / 14 / 16 semitones; default a 9th): a chord in one hand wider than the span may
//    be spread (≤ 150 ms from first to last note) or played with one inner note left out — candidates "may occasionally
//    adapt the music by 'spreading' chords or omitting notes at wide stretches" (the same syllabus).
//
// Recomputed after acceptance: the per-note results, the extra notes, accuracy, missing, wrong. Timing statistics stay
// as measured except a spread wide chord's notes, which share their onset's mean deviation (a roll is one onset).

import type { ExpNote, NoteResult, TakeMetrics } from '../drills/types';
import type { Piece } from './score';

/** Settings.handSpan values (semitones): octave, 9th, 10th. */
export type HandSpan = 12 | 14 | 16;
export const HAND_SPAN_DEFAULT: HandSpan = 14;
export const HAND_SPANS: readonly HandSpan[] = [12, 14, 16];
/** The setting's names (interval names, as teachers say them). */
export const HAND_SPAN_NAME: Record<HandSpan, { en: string; he: string }> = { 12: { en: 'Octave', he: 'אוקטבה' }, 14: { en: '9th', he: 'נונה' }, 16: { en: '10th', he: 'דצימה' } };
/** A wide chord may be spread up to this (ms, first to last note). */
export const SPREAD_MS = 150;
/** A sign alone: an ornament's other note is a step from the main note (a semitone or a tone; a turn has both). */
export const ORN_STEP: readonly number[] = [1, 2];
/** An ornament's played count may be this share of the written count, either way. */
export const ORN_COUNT: [number, number] = [0.5, 2];

/** An accepted alternative per written bar: `bar` is the printed bar number; each `alt` is the bar's MIDI pitches. */
export interface BarVariant {
  bar: number;
  alt: number[][];
}

export interface AcceptOpts {
  handSpan?: number | null;
  variants?: readonly BarVariant[] | null;
}

export interface Accepted {
  m: TakeMetrics;
  /** What was accepted (counts), for the record and the tests. */
  ornaments: number;
  variants: number;
  spans: number;
}

type Extra = NonNullable<TakeMetrics['extras']>[number];

/** The played pitches of a region in time order: matched written notes (their played note) and extras. */
function playedIn(per: readonly NoteResult[], idx: readonly number[], extras: readonly Extra[]): { pitch: number; on: number }[] {
  const out: { pitch: number; on: number }[] = [];
  for (const i of idx) {
    const p = per[i].played;
    if (p) out.push({ pitch: p.pitch, on: p.on });
  }
  for (const e of extras) out.push({ pitch: e.pitch, on: e.on });
  return out.sort((a, b) => a.on - b.on);
}

/** Alternating (no pitch twice in a row), only the allowed pitches, a count inside [½, 2] × written. */
export function ornamentOk(kind: 'prall' | 'mordent' | 'turn' | 'trill', main: number, written: readonly number[], played: readonly number[]): boolean {
  if (!played.length || !written.length) return false;
  const allowed = new Set(written);
  if (played.some((x) => !allowed.has(x))) return false;
  for (let k = 1; k < played.length; k++) if (played[k] === played[k - 1]) return false;
  const n = played.length;
  if (n < ORN_COUNT[0] * written.length - 1e-9 || n > ORN_COUNT[1] * written.length + 1e-9) return false;
  if (kind === 'trill') return allowed.size <= 2;
  // the short ornaments: the main note is there, and the figure comes back to it
  return played.includes(main) && played[n - 1] === main;
}

/** Notes accepted, extras dropped: accuracy, missing and wrong recomputed from the per-note results. */
function rebuilt(m: TakeMetrics, per: NoteResult[], drop: Set<Extra>): TakeMetrics {
  const extras = (m.extras ?? []).filter((e) => !drop.has(e));
  const ok = per.filter((r) => r.ok).length;
  const n = per.length;
  const out: TakeMetrics = { ...m, perNote: per, accuracy: n ? ok / n : m.accuracy, missing: n - ok, wrong: Math.max(0, m.wrong - drop.size) };
  if (extras.length) out.extras = extras;
  else delete out.extras;
  return out;
}

/**
 * The take with what a teacher accepts accepted (see the head of the file). `from`: the chunk's first bar (piece index),
 * so the take's beats are relative to that bar's start. The same metrics back when nothing applies.
 */
export function acceptWritten(p: Piece, from: number, m: TakeMetrics, o: AcceptOpts = {}): Accepted {
  const none: Accepted = { m, ornaments: 0, variants: 0, spans: 0 };
  if (!m.perNote?.length) return none;
  const t0 = p.bars[from]?.start ?? 0;
  const per = m.perNote.map((r) => ({ ...r }));
  const extras = m.extras ?? [];
  const drop = new Set<Extra>();
  const live = () => extras.filter((e) => !drop.has(e));
  let ornaments = 0;
  let variants = 0;
  let spans = 0;
  const flip = (i: number) => {
    per[i].ok = true;
  };

  // ornaments: the written-out notes of each sign in this chunk
  const end = per.reduce((a, r) => Math.max(a, r.exp.beat + (r.exp.dur ?? 0)), 0);
  for (const orn of p.ornaments ?? []) {
    const b0 = orn.beat - t0;
    const b1 = b0 + orn.dur;
    if (b1 <= 1e-6 || b0 >= end - 1e-6) continue;
    if (orn.only) {
      // owner 2026-12-13: a sign alone (a library score: the realisation not written out). The main note is required as
      // any written note; the ornament played around it — its neighbours a step away and the main note again, inside
      // the note's length — is accepted, never a wrong note; left out, it costs nothing.
      const at = per.findIndex((r) => r.exp.hand === orn.hand && r.exp.pitch === orn.pitch && Math.abs(r.exp.beat - b0) < 1e-6);
      if (at < 0 || !per[at].played) continue;
      const ex = live().filter((e) => e.beat >= b0 - 0.25 && e.beat < b1 - 1e-6 && (e.pitch === orn.pitch || ORN_STEP.includes(Math.abs(e.pitch - orn.pitch))));
      if (!ex.length) continue;
      ex.forEach((e) => drop.add(e));
      ornaments++;
      continue;
    }
    const idx = per.map((r, i) => (r.exp.hand === orn.hand && r.exp.beat >= b0 - 1e-6 && r.exp.beat < b1 - 1e-6 ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) continue;
    const written = idx.map((i) => per[i].exp.pitch);
    const pitches = new Set(written);
    // extras of the region's pitches, from a little before the sign (an ornament may start a hair early) to its end
    const ex = live().filter((e) => pitches.has(e.pitch) && e.beat >= b0 - 0.25 && e.beat < b1 - 1e-6);
    // nothing to accept: every written note right and no extra note there (extras would read as slips)
    if (idx.every((i) => per[i].ok) && !ex.length) continue;
    const pl = playedIn(per, idx, ex).map((x) => x.pitch);
    if (!ornamentOk(orn.kind, orn.pitch, written, pl)) continue;
    idx.forEach(flip);
    ex.forEach((e) => drop.add(e));
    ornaments++;
  }

  // edition variants: a bar played as one of its listed alternatives
  for (const v of o.variants ?? []) {
    p.bars.forEach((bar, k) => {
      if (String(bar.number) !== String(v.bar)) return;
      const b0 = bar.start - t0;
      const b1 = b0 + bar.beats;
      const idx = per.map((r, i) => (r.exp.beat >= b0 - 1e-6 && r.exp.beat < b1 - 1e-6 ? i : -1)).filter((i) => i >= 0);
      if (!idx.length || idx.every((i) => per[i].ok) || k < from) return;
      const ex = live().filter((e) => e.beat >= b0 - 0.25 && e.beat < b1 - 1e-6);
      const pl = playedIn(per, idx, ex).map((x) => x.pitch).sort((a, b) => a - b);
      const fits = v.alt.some((alt) => alt.length === pl.length && [...alt].sort((a, b) => a - b).every((x, j) => x === pl[j]));
      if (!fits) return;
      idx.forEach(flip);
      ex.forEach((e) => drop.add(e));
      variants++;
    });
  }

  // hand span: wide chords spread, or one inner note left out
  const span = o.handSpan ?? HAND_SPAN_DEFAULT;
  const groups = new Map<string, number[]>();
  per.forEach((r, i) => {
    if (r.exp.chordId === undefined) return;
    const k = `${r.exp.hand}:${r.exp.chordId}`;
    groups.set(k, [...(groups.get(k) ?? []), i]);
  });
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const ps = g.map((i) => per[i].exp.pitch);
    const lo = Math.min(...ps);
    const hi = Math.max(...ps);
    if (hi - lo <= span) continue;
    let used = false;
    // one inner note left out (never the top or the bottom)
    const missed = g.filter((i) => !per[i].ok);
    if (missed.length === 1 && !per[missed[0]].played) {
      const pm = per[missed[0]].exp.pitch;
      if (pm > lo && pm < hi) {
        flip(missed[0]);
        used = true;
      }
    }
    // spread: the notes share their onset's mean deviation when the roll is within SPREAD_MS
    const ons = g.map((i) => per[i].played?.on).filter((x): x is number => typeof x === 'number');
    const devs = g.map((i) => per[i].dev).filter((x): x is number => x !== null);
    if (ons.length >= 2 && devs.length >= 2) {
      const roll = Math.max(...ons) - Math.min(...ons);
      if (roll > 0 && roll <= SPREAD_MS) {
        const mu = devs.reduce((a, b) => a + b, 0) / devs.length;
        for (const i of g) if (per[i].dev !== null) per[i].dev = mu;
        used = true;
      }
    }
    if (used) spans++;
  }

  if (!ornaments && !variants && !spans) return none;
  return { m: rebuilt(m, per, drop), ornaments, variants, spans };
}

/**
 * P7 (carried from P6): the flexible (rubato) judge accepts the same things as the strict one. rubato.ts follows the
 * score in order and matches written notes to played ones; this turns that match into the per-note results the strict
 * judge reads (each extra note placed on the beat axis by the take's own tempo curve) and runs `acceptWritten` on them,
 * so an ornament realisation, an edition variant or a wide chord spread or thinned is accepted under either judge.
 * Returns the accepted accuracy (written notes right ÷ (written + extra notes left), as flexJudge counts it) and the
 * per-note ok flags; the input accuracy and flags back when nothing applies.
 */
export function acceptFlex(
  p: Piece,
  from: number,
  exp: readonly ExpNote[],
  played: readonly { pitch: number; on: number }[],
  fx: { match: readonly (number | null)[]; curve: readonly { beat: number; t: number }[]; acc: number },
  o: AcceptOpts = {},
): { acc: number; ok: boolean[]; accepted: number } {
  const ok0 = fx.match.map((x) => x !== null);
  if (!exp.length) return { acc: fx.acc, ok: ok0, accepted: 0 };
  const used = new Set(fx.match.filter((x): x is number => x !== null));
  const curve = fx.curve;
  // ms → beat on the take's own tempo curve (linear between matched onsets, extrapolated at the ends)
  const beatAt = (t: number): number => {
    if (!curve.length) return 0;
    if (curve.length === 1) return curve[0].beat;
    let k = 1;
    while (k < curve.length - 1 && curve[k].t < t) k++;
    const a = curve[k - 1];
    const b = curve[k];
    const span = b.t - a.t || 1;
    return a.beat + ((t - a.t) / span) * (b.beat - a.beat);
  };
  const lastT = curve.length ? curve[curve.length - 1].t + 1000 : 0;
  const per: NoteResult[] = exp.map((e, i) => {
    const j = fx.match[i];
    const pl = j === null || j === undefined ? null : played[j];
    return { exp: e, played: pl ? { pitch: pl.pitch, on: pl.on, off: null, vel: 64 } : null, dev: null, ok: !!pl };
  });
  const extras = played.map((x, j) => ({ x, j })).filter(({ x, j }) => !used.has(j) && x.on <= lastT).map(({ x }) => ({ pitch: x.pitch, on: x.on, beat: beatAt(x.on) }));
  const n = per.length;
  const right = per.filter((r) => r.ok).length;
  const m = { perNote: per, extras, accuracy: n ? right / n : 1, missing: n - right, wrong: extras.length } as unknown as TakeMetrics;
  const a = acceptWritten(p, from, m, o);
  const accepted = a.ornaments + a.variants + a.spans;
  if (!accepted) return { acc: fx.acc, ok: ok0, accepted: 0 };
  const okN = a.m.perNote!.filter((r) => r.ok).length;
  const left = a.m.extras?.length ?? 0;
  return { acc: Math.round((okN / (n + left)) * 1000) / 1000, ok: a.m.perNote!.map((r) => r.ok), accepted };
}
