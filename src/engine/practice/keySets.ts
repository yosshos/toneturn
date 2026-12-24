// Key sets per level (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §4.1–§4.2, chunk B7a; owner 2026-12-12 Q4, Q9, Q13;
// docs/AUDIT-BY-EAR.md §4.9, §6.1 for transposition). Pure data plus lookups, no engine imports.
//
// Practice is open in all 12 keys from day one; a key set K(L) only says which keys the promotion to Level L needs
// (one pass in each, §4.3 / Q13) and which keys the promotion round may sample (§4.3 / Q9).
//
//   • Technique (scales, arpeggios, fingers, hands) and By ear · transposition: K_T(L) = the ABRSM Piano Practical
//     Grades 2025–2028 scale keys, the union up to grade L (all 12 from L5). Transposition: source and target both in
//     K_T(L), same mode (AUDIT-BY-EAR §6.1).
//   • Harmony (building, connecting) and Solo piano (left hand, melody with chords): K_H(L) = K_T(L − 1) ∪ {C, G, F}.
//   • Comping and Improvisation (vocabulary, lines): K_I(L) = K_T(L − 2) ∪ Trinity's improvisation keys at grade L, no
//     minor key before L4, all 12 at L7 (owner Q4).
//   • A technique form new at L6–L8 (ABRSM): at its first level only that grade's four keys, all 12 from the next level
//     (`FORM_NEW_AT`, `fourKeys`). Forms of the app that ABRSM has earlier keep the ordinary set.
//   • B3b (owner 2026-12-12, SPEC-SIGHT-READING-LADDER §3.4 / §9.2): Sight-reading K_R(L) = ABRSM's sight-reading keys,
//     cumulative (C♯ and F minor at G6, corrected); melody and harmony by ear K_E(L) = K_H(L) (the spec's default, Q10).
// Key-free sub-areas (Time, Touch, sing) and Repertoire have no key set.
//
// API: `keySet(sub, level, form, newAt?)` → pitch classes; `keyRefs(sub, level)` → the union with modes;
// `roundKeyCount(n)` (Q9); `keyId` / `keyLabel` for display data.

import { SUB_AREA, type PianoSubId } from '../subAreas';
import { keyShortName } from '../keyNames';

/** A key: its tonic pitch class (0 = C) and mode. */
export interface KeyRef {
  pc: number;
  minor: boolean;
}
/** A stage or step's form for its key set: a major-form step gates on the set's majors, a minor-form one on its minors. */
export type FormId = 'major' | 'minor';

const C = 0, Db = 1, D = 2, Eb = 3, E = 4, F = 5, Fs = 6, G = 7, Ab = 8, A = 9, Bb = 10, B = 11;
const ALL = [C, Db, D, Eb, E, F, Fs, G, Ab, A, Bb, B];

/** K_T(L), L0…L8 (index = level): ABRSM's new keys per grade, cumulated (SPEC §4.2 table). */
export const K_T: readonly { maj: readonly number[]; min: readonly number[] }[] = [
  { maj: [C], min: [D] },
  { maj: [C, G, F], min: [D, A] },
  { maj: [C, G, F, D, A], min: [D, A, E, G] },
  { maj: [C, G, F, D, A, Bb, Eb], min: [D, A, E, G, B, C] },
  { maj: [C, G, F, D, A, Bb, Eb, B, Fs, Ab], min: [D, A, E, G, B, C, Fs, F] },
  { maj: ALL, min: ALL },
  { maj: ALL, min: ALL },
  { maj: ALL, min: ALL },
  { maj: ALL, min: ALL },
];

/** The key ladder: the keys of a form in the order the levels bring them (K_T, first appearance: C, G, F, D, A, B♭ …). */
const ladderOf = (f: 'maj' | 'min'): number[] => [...new Set(K_T.flatMap((r) => r[f]))];
const KEY_LADDER = { maj: ladderOf('maj'), min: ladderOf('min') };
/** A key's place in the ladder, the majors before the minors: the order of equal choices (never the id's text). */
export const ladderRankOf = (pc: number, minor = false): number => (minor ? 12 + KEY_LADDER.min.indexOf(((pc % 12) + 12) % 12) : KEY_LADDER.maj.indexOf(((pc % 12) + 12) % 12));

/** K_H(L) = K_T(L − 1) ∪ {C, G, F major} (SPEC §4.2: L0 cadences in C, G, F, CALIBRATION §5.2). */
export const K_H: readonly { maj: readonly number[]; min: readonly number[] }[] = [
  { maj: [C, G, F], min: [] },
  { maj: [C, G, F], min: [D] },
  { maj: [C, G, F], min: [D, A] },
  { maj: [C, G, F, D, A], min: [D, A, E, G] },
  { maj: [C, G, F, D, A, Bb, Eb], min: [D, A, E, G, B, C] },
  { maj: [C, G, F, D, A, Bb, Eb, B, Fs, Ab], min: [D, A, E, G, B, C, Fs, F] },
  { maj: ALL, min: ALL },
  { maj: ALL, min: ALL },
  { maj: ALL, min: ALL },
];

/** K_I(L) = K_T(L − 2) ∪ Trinity improvisation keys at grade L, no minor before L4, all 12 at L7 (SPEC §4.2, Q4). */
export const K_I: readonly { maj: readonly number[]; min: readonly number[] }[] = [
  { maj: [C], min: [] },
  { maj: [C, F, G], min: [] },
  { maj: [C, F, G], min: [] },
  { maj: [C, F, G], min: [] },
  { maj: [C, G, F, D, A], min: [D, A, E, G, B] },
  { maj: [C, G, F, D, A, Bb, Eb], min: [D, A, E, G, B, C] },
  { maj: [C, G, F, D, A, Bb, Eb, B, Fs, Ab], min: [D, A, E, G, B, C, Fs, F] },
  { maj: ALL, min: ALL },
  { maj: ALL, min: ALL },
];

/** K_R(L): the reading keys (SPEC-SIGHT-READING-LADDER §3.4 table; F♯ major and G♯, E♭, B♭ minor are never required). */
export const K_R: readonly { maj: readonly number[]; min: readonly number[] }[] = [
  { maj: [C], min: [D] },
  { maj: [C, G, F], min: [D, A] },
  { maj: [C, G, F, D], min: [D, A, E, G] },
  { maj: [C, G, F, D, A, Bb, Eb], min: [D, A, E, G, B] },
  { maj: [C, G, F, D, A, Bb, Eb], min: [D, A, E, G, B] },
  { maj: [C, G, F, D, A, Bb, Eb, E, Ab], min: [D, A, E, G, B, Fs, C] },
  { maj: [C, G, F, D, A, Bb, Eb, E, Ab], min: [D, A, E, G, B, Fs, C, Db, F] },
  { maj: [C, G, F, D, A, Bb, Eb, E, Ab], min: [D, A, E, G, B, Fs, C, Db, F] },
  { maj: [C, G, F, D, A, Bb, Eb, E, Ab, B, Db], min: [D, A, E, G, B, Fs, C, Db, F] },
];

/** ABRSM's four keys of a grade for a form new at that grade (SPEC §4.2, first bullet under the technique table). */
export const FOUR_KEYS: Readonly<Record<6 | 7 | 8, { maj: readonly number[]; min: readonly number[] }>> = {
  6: { maj: [D, F, Ab, B], min: [D, F, Ab /* G♯ */, B] },
  7: { maj: [Db, E, G, Bb], min: [Db /* C♯ */, E, G, Bb] },
  8: { maj: [C, Eb, Fs, A], min: [C, Eb, Fs, A] },
};

/**
 * Technique steps that bring an ABRSM form new at L6–L8 at exactly that level (their content tier): dominant and
 * diminished 7ths across the keys and harmonic + melodic minor together at L6, a 3rd apart at L7, a 6th apart and
 * whole-tone at L8. A step whose form the app has at a lower level is not listed (melodic minor from L2, dim 7th from B
 * at L5): the ordinary set applies. Read only when the step's level equals the value.
 */
export const FORM_NEW_AT: Readonly<Record<string, 6 | 7 | 8>> = {
  'arpeggios-4': 6, // dominant 7th
  'arpeggios-11': 6, // diminished 7th from every note
  'arpeggios-16': 6, // dominant and diminished 7th, 4 octaves
  'scales-8': 7, // a 3rd, 6th and 10th apart
  'scales-13': 7, // minor a 3rd / 6th / 10th apart
  'scales-35': 7, // melodic minor a 3rd, 6th and 10th apart
  'scales-39': 7, // the Harris scales a 3rd, 6th and 10th apart
  'k-mmhm-21': 8, // whole-tone
};

type KeyKind = 'T' | 'H' | 'I' | 'R';
/** Which table a key-based sub-area reads (SPEC §4.2); null = key-free (no key set). */
export function keyTableOf(sub: PianoSubId): KeyKind | null {
  if (SUB_AREA[sub].keyKind !== 'key') return null;
  // the Solo piano sub-areas (bass, LH harmony, harmonize, chord melody) read the harmony table
  if (SUB_AREA[sub].area === 'solo') return 'H';
  switch (sub) {
    case 'build':
    case 'connect':
    case 'melodic':
    case 'harmonic':
      return 'H';
    case 'reading':
      return 'R';
    case 'comping':
    case 'vocabulary':
    case 'lines':
      return 'I';
    default:
      return 'T'; // scales, arpeggios, fingers, hands, transpose
  }
}

const TABLE: Record<KeyKind, typeof K_T> = { T: K_T, H: K_H, I: K_I, R: K_R };
/** Levels past 8 (beyond Level 8) read L8's set. */
const clampL = (level: number): number => Math.max(0, Math.min(8, Math.floor(level)));

/**
 * The key set of a sub-area at a level for one form, as tonic pitch classes in the table's order. `newAt`: the step's
 * form is new at that ABRSM grade (FORM_NEW_AT): at that level the grade's four keys, above it the ordinary set (all 12).
 * Empty for a key-free sub-area.
 */
export function keySet(sub: PianoSubId, level: number, form: FormId = 'major', newAt?: number): number[] {
  const k = keyTableOf(sub);
  if (!k) return [];
  const L = clampL(level);
  if (k === 'T' && newAt !== undefined && Math.floor(level) === newAt && (newAt === 6 || newAt === 7 || newAt === 8)) return [...FOUR_KEYS[newAt][form === 'minor' ? 'min' : 'maj']];
  const row = TABLE[k][L];
  return [...(form === 'minor' ? row.min : row.maj)];
}

/** The whole set (both forms) of a sub-area at a level, majors first. */
export const keyRefs = (sub: PianoSubId, level: number): KeyRef[] => [...keySet(sub, level, 'major').map((pc) => ({ pc, minor: false })), ...keySet(sub, level, 'minor').map((pc) => ({ pc, minor: true }))];

/** SPEC §4.3 / Q9: the round samples 2 keys when the largest set in play has ≤ 3 keys, else 3. */
export const roundKeyCount = (setSize: number): number => (setSize <= 3 ? 2 : 3);

/** A stable id for a key ('0' = C major, '9m' = A minor). */
export const keyId = (k: KeyRef): string => `${((k.pc % 12) + 12) % 12}${k.minor ? 'm' : ''}`;
export const sameKey = (a: KeyRef, b: KeyRef): boolean => keyId(a) === keyId(b);

/** The key's name as the grid shows it (Latin in every UI language; the caller wraps it in <bdi>): "A♭", "F♯m". */
export const keyLabel = (k: KeyRef): string => keyShortName(k.pc, k.minor);
