// THE Barry Harris engine (piano canon wave 6, owner 2026-12-07; canon-gap §6): one module for the four 6th-diminished
// scales and the moves every Harris family builds on, so no generator keeps its own copy. Every Harris drill family
// (generate.ts genHarris / genSixDim / genLocked, harmLadder's Harris scale rows, the scale engine's Harris scales, the
// guitar and bass Harris lines, the elevator, the Harris line rules, the in-time drills, the key moves) reads its scale,
// its chord / diminished split and its block voicing from here.
//
// Source: docs/BARRY-HARRIS-THEORY.md §5 (the four scales, spellings confirmed: the major and minor 6th-dim, the dominant
// 7th-dim per Parks 1 2 3 4 5 ♭6 ♭7 7, the 7♭5-dim by construction, "Barry's four key scales"). Even scale indices are the
// chord's tones, odd ones the diminished 7th's. Pure; imports nothing from the drill generators (no cycle).

export type HarrisScaleId = 'six-dim' | 'six-dim-m' | 'dom-dim' | 'dom5-dim';

export interface HarrisScale {
  id: HarrisScaleId;
  /** Semitones from the tonic, rising, one octave (8 notes). */
  ints: number[];
  /** The chord's tones (the even indices). */
  chord: number[];
  /** The diminished 7th's tones (the odd indices), offsets from the tonic. */
  dim: number[];
  /** The chord symbol after the root ('6', 'm6', '7', '7♭5'). */
  sym: string;
  /** The key signature: the parent major's offset from the tonic. */
  sig: number;
  minor?: boolean;
  name: { en: string; he: string };
}

export const HARRIS_SCALES: Record<HarrisScaleId, HarrisScale> = {
  'six-dim': { id: 'six-dim', ints: [0, 2, 4, 5, 7, 8, 9, 11], chord: [0, 4, 7, 9], dim: [2, 5, 8, 11], sym: '6', sig: 0, name: { en: '6th-diminished', he: 'שישית-מוקטן' } },
  'six-dim-m': { id: 'six-dim-m', ints: [0, 2, 3, 5, 7, 8, 9, 11], chord: [0, 3, 7, 9], dim: [2, 5, 8, 11], sym: 'm6', sig: 3, minor: true, name: { en: 'minor 6th-diminished', he: 'מינור שישית-מוקטן' } },
  'dom-dim': { id: 'dom-dim', ints: [0, 2, 4, 5, 7, 8, 10, 11], chord: [0, 4, 7, 10], dim: [2, 5, 8, 11], sym: '7', sig: 5, name: { en: 'dominant 7th-diminished', he: 'דומיננט שביעית-מוקטן' } },
  'dom5-dim': { id: 'dom5-dim', ints: [0, 2, 4, 5, 6, 8, 10, 11], chord: [0, 4, 6, 10], dim: [2, 5, 8, 11], sym: '7♭5', sig: 5, name: { en: '7♭5-diminished', he: 'שביעית♭5-מוקטן' } },
};
/** The four, in Harris's teaching order (major, minor, dominant, 7♭5). */
export const HARRIS_SCALE_IDS: HarrisScaleId[] = ['six-dim', 'six-dim-m', 'dom-dim', 'dom5-dim'];
export const harrisInts = (id: HarrisScaleId): number[] => HARRIS_SCALES[id].ints;
export const isHarrisScale = (id: string | undefined): id is HarrisScaleId => !!id && id in HARRIS_SCALES;

const mod = (n: number, m = 12): number => ((n % m) + m) % m;
/** The pitch of scale index k above `tonic` (8 notes an octave; negative k below). */
export function harrisPitch(tonic: number, id: HarrisScaleId, k: number): number {
  const ints = HARRIS_SCALES[id].ints;
  return tonic + 12 * Math.floor(k / ints.length) + ints[mod(k, ints.length)];
}

/** The scale up `octaves` octaves and back down, from `tonic` (the chord's tones fall on the even indices both ways). */
export function harrisUpDown(tonic: number, id: HarrisScaleId, octaves = 2): number[] {
  const N = 8 * octaves;
  const out: number[] = [];
  for (let k = 0; k <= N; k++) out.push(harrisPitch(tonic, id, k));
  for (let k = N - 1; k >= 0; k--) out.push(harrisPitch(tonic, id, k));
  return out;
}

/** The pitch classes sounding at scale index k in `key`: the chord on the even indices, the diminished 7th on the odd. */
export function harrisChordAt(key: number, id: HarrisScaleId, k: number): number[] {
  const sc = HARRIS_SCALES[id];
  return (mod(k, 2) === 0 ? sc.chord : sc.dim).map((x) => mod(x + key));
}

/**
 * The block chord under a melody note (Harris's moving inversions; Shearing's locked hands share it): the melody on top,
 * the next three chord tones below it in close position, then drop 2 / drop 3 (the 2nd / 3rd voice from the top an
 * octave down). Rising pitches.
 */
export function harrisBlockUnder(melody: number, pcs: number[], drop: 0 | 1 | 2 = 0): number[] {
  const v = [melody];
  for (let p = melody - 1; v.length < 4; p--) if (pcs.includes(mod(p))) v.push(p);
  if (drop === 1) v[1] -= 12;
  if (drop === 2) v[2] -= 12;
  return v.sort((a, b) => a - b);
}

// ── The two families of one dominant (docs/BARRY-HARRIS-THEORY.md §2–§4, owner 2026-11-14 / 11-29) ─────────────────────

/** The family of dominants (§2): the four dominants a minor 3rd apart that resolve to the same tonic — V, ♭VII, ♭II, III
 *  of the tonic (G7, B♭7, D♭7, E7 → C), as offsets from the tonic. */
export const DOM_FAMILY = [7, 10, 1, 4];

/**
 * The minor 6th from the fifth (§3): each dominant has a minor 6th on its 5th, and that m6 is the dominant's 9th chord
 * without the root (Dm6 = D F A B = G9 rootless). Pitch classes of the m6 built on the 5th of the dominant on `domRoot`.
 */
export function m6FromFifth(domRoot: number): number[] {
  return HARRIS_SCALES['six-dim-m'].chord.map((x) => mod(x + domRoot + 7));
}

/** The family of minor 6ths (§3): the m6 from the fifth of each dominant of the family, offsets of their roots from the
 *  tonic (Dm6, Fm6, A♭m6, Bm6 → C): itself a minor-3rd cycle. */
export const M6_FAMILY = DOM_FAMILY.map((d) => mod(d + 7));
