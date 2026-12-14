// Owner 2026-12-13 (ornaments: two marks). A library score's ornament sign stands alone (`Ornament.only`: the main note is
// the written note, the realisation not written out). accept.ts makes the ornament never a fault; this module says what
// the learner actually did with each sign in a take, so a played ornament is checked from the first take:
//
//   skip   the main note alone (the ornament left out: never a miss on the way to "learned")
//   clean  played, clean and the beat not moved
//   rough  played, but not clean (`why`: 'notes' — a wrong neighbour, a repeated note, not back on the main note;
//          'beat' — it started off the beat, or the note after it came late)
//
// Lenient on the realisation, as an examiner judges (ABRSM: editorial realisations "do not need to be strictly observed"):
// a trill may start on the upper note or on the main note, with any number of alternations; a mordent or upper mordent
// is main – neighbour – main or neighbour – main; a turn uses both neighbours and ends on the main note. The neighbour is
// a semitone or a tone away (accept.ts ORN_STEP), on the side the sign asks for. Pure.

import type { TakeMetrics } from '../drills/types';
import type { OrnKind, Ornament } from '../ornaments';
import { ORN_STEP } from './accept';
import type { Piece } from './score';

export type OrnMark = 'skip' | 'clean' | 'rough';
export interface OrnGrade {
  /** The sign's key (ornKey): stable across takes. */
  key: string;
  /** The bar (piece index) the sign sits in. */
  bar: number;
  kind: OrnKind;
  mark: OrnMark;
  why?: 'notes' | 'beat';
}

/** A sign's identity: hand, main pitch and onset (piece beats). */
export const ornKey = (o: Pick<Ornament, 'hand' | 'pitch' | 'beat'>): string => `${o.hand}${o.pitch}@${Math.round(o.beat * 1000)}`;

/** The bar (piece index) of a piece beat. */
const barAt = (p: Piece, beat: number): number => {
  const i = p.bars.findIndex((b) => beat >= b.start - 1e-6 && beat < b.start + b.beats - 1e-6);
  return i < 0 ? p.bars.length - 1 : i;
};

/** The signs alone in a piece (library scores), each with its bar, in order. */
export function signsOf(p: Pick<Piece, 'ornaments' | 'bars'>): (Ornament & { bar: number; key: string })[] {
  return (p.ornaments ?? [])
    .filter((o) => o.only)
    .map((o) => ({ ...o, bar: barAt(p as Piece, o.beat), key: ornKey(o) }))
    .sort((a, b) => a.beat - b.beat);
}

/** The bars (piece indexes) that hold a sign. */
export const ornamentBars = (p: Pick<Piece, 'ornaments' | 'bars'>): number[] => [...new Set(signsOf(p).map((o) => o.bar))].sort((a, b) => a - b);

/** Whether a played figure (pitches in onset order) is a reasonable realisation of the sign on `main`. */
export function figureOk(kind: OrnKind, main: number, fig: readonly number[]): boolean {
  if (fig.length < 2 || !fig.includes(main)) return false;
  for (let k = 1; k < fig.length; k++) if (fig[k] === fig[k - 1]) return false;
  const others = [...new Set(fig.filter((x) => x !== main))];
  const up = others.filter((x) => x > main && ORN_STEP.includes(x - main));
  const down = others.filter((x) => x < main && ORN_STEP.includes(main - x));
  if (up.length + down.length !== others.length || up.length > 1 || down.length > 1) return false;
  const last = fig[fig.length - 1];
  switch (kind) {
    case 'trill':
      // from the upper note or the main note, any number of alternations, ending on either
      return up.length === 1 && down.length === 0;
    case 'prall':
      return up.length === 1 && down.length === 0 && last === main;
    case 'mordent':
      return down.length === 1 && up.length === 0 && last === main;
    case 'turn':
      return up.length === 1 && down.length === 1 && last === main;
  }
}

/**
 * Each sign in the take's span, graded (see the head of the file). `from`: the take's first bar (its beats are relative to
 * that bar's start); `m`: the take engine's metrics BEFORE acceptance (the ornament's notes are still extras); `bpm`: the
 * take's tempo, or null for an untimed take (no beat check).
 */
export function gradeOrnaments(p: Piece, from: number, m: Pick<TakeMetrics, 'perNote' | 'extras'>, bpm: number | null): OrnGrade[] {
  const per = m.perNote ?? [];
  if (!per.length) return [];
  const t0 = p.bars[from]?.start ?? 0;
  const end = per.reduce((a, r) => Math.max(a, r.exp.beat + (r.exp.dur ?? 0)), 0);
  const beatMs = bpm ? 60000 / bpm : 0;
  // the spec's clean timing window (SPEC-PIECE §2.3): max(60 ms, a 16th at the tempo), in beats
  const tol = bpm ? Math.max(60 / beatMs, 0.25) : Infinity;
  const extras = m.extras ?? [];
  const out: OrnGrade[] = [];
  for (const o of signsOf(p)) {
    const b0 = o.beat - t0;
    const b1 = b0 + o.dur;
    if (b0 < -1e-6 || b0 >= end - 1e-6) continue;
    const g = (mark: OrnMark, why?: OrnGrade['why']): OrnGrade => ({ key: o.key, bar: o.bar, kind: o.kind, mark, ...(why ? { why } : {}) });
    const at = per.findIndex((r) => r.exp.hand === o.hand && r.exp.pitch === o.pitch && Math.abs(r.exp.beat - b0) < 1e-6);
    const main = at >= 0 ? per[at] : null;
    // the notes around the main note inside its length (a hair before: an ornament may start just early)
    const near = extras.filter((e) => e.beat >= b0 - 0.25 && e.beat < b1 - 1e-6 && (e.pitch === o.pitch || ORN_STEP.includes(Math.abs(e.pitch - o.pitch))));
    if (!near.length) {
      out.push(g('skip'));
      continue;
    }
    if (!main?.played) {
      out.push(g('rough', 'notes'));
      continue;
    }
    const mainBeat = main.dev !== null && beatMs ? main.exp.beat + main.dev / beatMs : (near[0]?.beat ?? b0);
    const fig = [{ pitch: main.played.pitch, beat: mainBeat, on: main.played.on }, ...near.map((e) => ({ pitch: e.pitch, beat: e.beat, on: e.on }))].sort((a, b) => a.on - b.on);
    if (!figureOk(o.kind, o.pitch, fig.map((x) => x.pitch))) {
      out.push(g('rough', 'notes'));
      continue;
    }
    if (bpm) {
      // the beat not moved: the figure starts on the beat, and the next written note of the hand comes in time
      const startOk = Math.abs(fig[0].beat - b0) <= tol;
      const after = per.filter((r) => r.exp.hand === o.hand && r.exp.beat >= b1 - 1e-6).sort((a, b) => a.exp.beat - b.exp.beat)[0];
      const nextOk = !after?.played || after.dev === null || Math.abs(after.dev) / beatMs <= tol;
      if (!startOk || !nextOk) {
        out.push(g('rough', 'beat'));
        continue;
      }
    }
    out.push(g('clean'));
  }
  return out;
}

/** Every sign in the take clean (and at least one sign there). */
export const allOrnamentsClean = (gs: readonly OrnGrade[] | undefined): boolean => !!gs?.length && gs.every((x) => x.mark === 'clean');

/** The first rough sign, in one line (diagnostic: what the learner did; UI language), or null. */
export function ornLine(gs: readonly OrnGrade[] | undefined, barName: (bar: number) => string, lang: 'en' | 'he'): string | null {
  const r = gs?.find((x) => x.mark === 'rough');
  if (!r) return null;
  const he = lang === 'he';
  const name = he ? ORN_HE[r.kind] : ORN_EN[r.kind];
  if (r.why === 'beat') return he ? `${barName(r.bar)}: ה${name} הזיז את הפעמה.` : `${barName(r.bar)}: the ${name} moved the beat.`;
  return he ? `${barName(r.bar)}: ה${name} לא נקי.` : `${barName(r.bar)}: the ${name} was not clean.`;
}
const ORN_EN: Record<OrnKind, string> = { prall: 'upper mordent', mordent: 'mordent', turn: 'turn', trill: 'trill' };
const ORN_HE: Record<OrnKind, string> = { prall: 'מורדנט העליון', mordent: 'מורדנט', turn: 'גרופטו', trill: 'טריל' };
