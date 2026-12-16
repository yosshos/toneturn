// The one chord reader (SPEC-VOICING-ENGINE §5): naming played notes. It folds the three readers the app had —
// chordFinder.identifyChord (exact pc set), commonTone.identifyChord (7th chords first, tensions allowed) and
// reharmRules.readRuleChord (a closed set, the smallest quality first) — into one function with three modes. Every
// tolerant mode asks tensionsOf (unknown context) what a quality may carry. Pure.

import { QUALITY_INTS, type ChordCandidate, type ChordQuality } from '../chordRecognize';
import { mod12, vchord } from './chord';
import { holds } from './tensions';

/** The 7th-chord-first reader's qualities and intervals (commonTone's CtQ names). */
export const TOLERANT_ORDER = ['maj7', 'm7', '7', 'm7b5', '6', 'm6', 'dim7', '7sus4', 'maj7#5', 'M', 'm', 'aug'] as const;
export type TolerantQ = (typeof TOLERANT_ORDER)[number];
const TOLERANT_INTS: Record<TolerantQ, number[]> = {
  maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], m7b5: [0, 3, 6, 10], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9],
  dim7: [0, 3, 6, 9], '7sus4': [0, 5, 7, 10], 'maj7#5': [0, 4, 8, 11], M: [0, 4, 7], m: [0, 3, 7], aug: [0, 4, 8],
};

export interface RuleRead<Q extends string> {
  root: number;
  q: Q;
  /** The lowest note's pc. */
  bass: number;
}

/** Exact: the pc set equals a quality's (any inversion); the lowest note is the bass when it is not the root. */
export function readChord(pitches: readonly number[], mode: { exact: readonly ChordQuality[] }): ChordCandidate | null;
/** Tolerant: a played root (bass first), ≥ 3 tones with the 3rd; first every note a chord tone, then tensions allowed. */
export function readChord(pitches: readonly number[], mode: { tolerant: true }): { root: number; q: TolerantQ } | null;
/** Closed set: every core tone sounding, every other pc a tension the quality carries; the smallest quality first. */
export function readChord<Q extends string>(pitches: readonly number[], mode: { among: readonly Q[]; ints: Record<Q, readonly number[]>; extra?: readonly number[]; coreOnly?: readonly Q[] }): RuleRead<Q> | null;
export function readChord(pitches: readonly number[], mode: { exact: readonly ChordQuality[] } | { tolerant: true } | { among: readonly string[]; ints: Record<string, readonly number[]>; extra?: readonly number[]; coreOnly?: readonly string[] }): unknown {
  if ('exact' in mode) return readExact(pitches, mode.exact);
  if ('tolerant' in mode) return readTolerant(pitches);
  return readAmong(pitches, mode.among, mode.ints, mode.extra ?? [], mode.coreOnly ?? []);
}

/** Can (root, ints) carry pc p with no context (a chord tone or a tension of the one table)? */
export const carries = (root: number, ints: readonly number[], p: number): boolean => ints.some((x) => mod12(root + x) === mod12(p)) || holds(vchord(root, ints), p);

function readExact(midis: readonly number[], qualities: readonly ChordQuality[]): ChordCandidate | null {
  if (!midis.length) return null;
  const want = [...new Set(midis.map(mod12))].sort((a, b) => a - b).join(',');
  const low = mod12(Math.min(...midis));
  // the lowest note as root first (root position wins over a rootless reading of the same notes)
  const roots = [low, ...[...new Set(midis.map(mod12))].filter((p) => p !== low)];
  for (const r of roots)
    for (const q of qualities) {
      const set = [...new Set(QUALITY_INTS[q].map((i) => mod12(r + i)))].sort((a, b) => a - b).join(',');
      if (set === want) return { root: r, quality: q, ...(low !== r ? { bass: low } : {}) };
    }
  return null;
}

function readTolerant(pitches: readonly number[]): { root: number; q: TolerantQ } | null {
  const ps = [...new Set(pitches)].sort((a, b) => a - b);
  if (ps.length < 3) return null;
  const pcs = [...new Set(ps.map(mod12))];
  const roots = [mod12(ps[0]), ...pcs.filter((r) => r !== mod12(ps[0]))];
  // pass 1: every note a chord tone (F A C D over F = F6, not Fmaj7 with a 13); pass 2: tensions allowed
  for (const strict of [true, false])
    for (const r of roots)
      for (const q of TOLERANT_ORDER) {
        const ints = TOLERANT_INTS[q];
        const tones = ints.map((x) => mod12(r + x));
        const hit = tones.filter((x) => pcs.includes(x)).length;
        const needs = q === 'M' || q === 'm' || q === 'aug' ? 3 : Math.min(3, tones.length);
        // the 3rd (or the sus 4th) must be there: without it the quality is a guess
        const third = mod12(r + ints[1]);
        if (hit >= needs && pcs.includes(third) && pcs.every((p) => tones.includes(p) || (!strict && carries(r, ints, p)))) return { root: r, q };
      }
  return null;
}

function readAmong(pitches: readonly number[], Q: readonly string[], ints: Record<string, readonly number[]>, extra: readonly number[], coreOnly: readonly string[]): RuleRead<string> | null {
  const ps = [...new Set(pitches)].sort((a, b) => a - b);
  if (!ps.length) return null;
  const pcs = [...new Set([...ps.map(mod12), ...extra.map(mod12)])];
  const bass = mod12(ps[0]);
  const roots = [bass, ...pcs.filter((r) => r !== bass)];
  const sizes = [...new Set(Q.map((q) => ints[q].length))].sort((a, b) => a - b);
  for (const n of sizes)
    for (const r of roots)
      for (const q of Q) {
        if (ints[q].length !== n) continue;
        const core = ints[q].map((i) => mod12(r + i));
        if (!core.every((x) => pcs.includes(x))) continue;
        if (!pcs.every((p) => core.includes(p) || (!coreOnly.includes(q) && holds(vchord(r, ints[q]), p)))) continue;
        return { root: r, q, bass };
      }
  return null;
}
