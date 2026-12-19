// Rule-based reharmonization (RBR): the rule table, the ONE chord reader and the rule checks (docs/SPEC-REHARM.md v2
// §4, owner-approved 2026-12-15). Pure. Re-exported by reharm.ts (the sub-area's module: SPEC §4.1 "one reader").
//
//   • `readRuleChord(pitches, Q, extra)`: the voicing engine's one reader (voicing/read.ts) in its closed-set mode: (R, q),
//     q in the rule's closed set Q, whose core tones are all sounding and every other sounding pitch class a tension q
//     carries (voicing/tensions.ts with an unknown context: SPEC-VOICING-ENGINE T1), never an avoid note. The smallest
//     quality wins (C–E–G reads C, not Cmaj7), then the lowest note as root.
//   • `RBR_RULES`: 43 rules, append only (step `k-rbr-N` = index + 1). Ids `rb-…` are the display key.
//   • `gradeRule(rule, ctx, played)`: the base check + the rule's slot predicate + its relation predicate, one verdict per
//     slot and one line (measured vs target + a "Try" where one exists, memory never-bare-not-yet).
//   • `solveRule(rule, ctx)`: one valid answer (voicings), or null: the material's solvability filter (SPEC §9) and the
//     "Try" hints. Any valid answer passes: the solver's answer is never stored as the answer (D6).
//
// Constants that are guesses (SPEC §9, calibration plan): the 80 ms cluster window lives with the take analyzer.

import { carries, readChord, readUst } from './voicing';
import { rootName, sharpKey } from './commonTone';
import { pcsAbove } from './chordPcs';

type T2 = { en: string; he: string };
const pc = (n: number): number => ((n % 12) + 12) % 12;
/** A Latin run (chord, note, numeral) as one LTR isolate in a Hebrew line (BidiText renders it as <bdi>). */
const iso = (s: string): string => `⁨${s}⁩`;

// ───────────────────────────── qualities ─────────────────────────────

export type RbQ = 'M' | 'm' | 'dim' | 'aug' | 'maj7' | 'm7' | '7' | 'm7b5' | 'dim7' | '6' | 'm6' | '7sus4' | 'mMaj7' | 'maj7#5' | 'it6' | 'fr6';
/** Core intervals and symbol. The tensions each quality carries are the voicing engine's (voicing/tensions.ts, unknown
 *  context): triads the 9th, 7th chords their chord-scale tensions, sus the 9 and 13, maj7♯5 the 9 and ♯11 (HARMONY-REHARM
 *  §2). G-R12's added qualities: dim, 6, m6, 7sus4, m(maj7), maj7♯5. */
export const RB_Q: Record<RbQ, { ints: number[]; sym: string }> = {
  M: { ints: [0, 4, 7], sym: '' },
  m: { ints: [0, 3, 7], sym: 'm' },
  dim: { ints: [0, 3, 6], sym: '°' },
  aug: { ints: [0, 4, 8], sym: '+' },
  maj7: { ints: [0, 4, 7, 11], sym: 'maj7' },
  m7: { ints: [0, 3, 7, 10], sym: 'm7' },
  '7': { ints: [0, 4, 7, 10], sym: '7' },
  m7b5: { ints: [0, 3, 6, 10], sym: 'm7♭5' },
  dim7: { ints: [0, 3, 6, 9], sym: '°7' },
  '6': { ints: [0, 4, 7, 9], sym: '6' },
  m6: { ints: [0, 3, 7, 9], sym: 'm6' },
  '7sus4': { ints: [0, 5, 7, 10], sym: '7sus4' },
  mMaj7: { ints: [0, 3, 7, 11], sym: 'm(maj7)' },
  'maj7#5': { ints: [0, 4, 8, 11], sym: 'maj7♯5' },
  // SPEC-HARMONIZE §3.5 rb-aug6: the Italian and French sixths, read from the ♭6 (the German sixth reads as a '7'). Never in
  // RB_ALL: only the rule that names them reads them.
  it6: { ints: [0, 4, 10], sym: 'It+6' },
  fr6: { ints: [0, 4, 6, 10], sym: 'Fr+6' },
};
export const RB_ALL: readonly RbQ[] = ['M', 'm', 'dim', 'aug', 'maj7', 'm7', '7', 'm7b5', 'dim7', '6', 'm6', '7sus4', 'mMaj7', 'maj7#5'];
const TRIADS: readonly RbQ[] = ['M', 'm'];
const SEVENTHS: readonly RbQ[] = ['maj7', 'm7', '7', 'm7b5'];
const TERTIAN: readonly RbQ[] = ['M', 'm', 'dim', 'maj7', 'm7', '7', 'm7b5', 'dim7', '6', 'm6'];

/** The augmented sixths carry only their own tones (no chord-scale: SPEC-HARMONIZE §3.5). */
const AUG6: readonly RbQ[] = ['it6', 'fr6'];
/** Can (R, q) carry the pitch class p: a core tone or a tension of the voicing engine's table (unknown context)? */
export const rbCarries = (root: number, q: RbQ, p: number): boolean => (AUG6.includes(q) ? RB_Q[q].ints.includes(pc(p - root)) : carries(root, RB_Q[q].ints, p));

/** One chord as read (or as a solver candidate). */
export interface RbChord {
  root: number;
  q: RbQ;
  /** The bass pitch class (the lowest note played). */
  bass: number;
}
const corePcs = (c: Pick<RbChord, 'root' | 'q'>): number[] => pcsAbove(c.root, RB_Q[c.q].ints);
const sameChord = (a: Pick<RbChord, 'root' | 'q'>, b: Pick<RbChord, 'root' | 'q'>): boolean => a.root === b.root && a.q === b.q;

/**
 * The one reader of the Reharm sub-area (SPEC §4.1). `extra` = pitch classes sounding that the learner did not play (the
 * app's melody below Level 4). The smallest quality first, then the lowest note as root, then the other roots.
 */
export function readRuleChord(pitches: readonly number[], Q: readonly RbQ[], extra: readonly number[] = []): RbChord | null {
  return readChord(pitches, { among: Q, ints: RB_INTS, extra, coreOnly: AUG6 });
}
const RB_INTS = Object.fromEntries(Object.entries(RB_Q).map(([q, v]) => [q, v.ints])) as Record<RbQ, number[]>;

// ───────────────────────────── keys, numerals, names ─────────────────────────────

const MAJ = [0, 2, 4, 5, 7, 9, 11];
const NAT_MIN = [0, 2, 3, 5, 7, 8, 10];
const HARM_MIN = [0, 2, 3, 5, 7, 8, 11];
/** The material's context: the key, the slots (one strong melody note each), who plays the melody, the rule's parameter. */
export interface RbSlot {
  /** The strong melody note (MIDI). */
  m: number;
  /** 0-based bar of the slot. */
  bar: number;
  /** The last slot of a phrase (cadence rules). */
  end?: boolean;
  /** The tune's usual chord here (the songbook's numeral): the "original" of the substitution rules. */
  orig?: { root: number; q: RbQ } | null;
  /** The slot's other strong notes (beats 1 and 3, notes of a beat or longer, SPEC §7.1): the chord must hold them too. */
  also?: number[];
  /** The slot's weak notes with the notes before and after them (rb-nct, SPEC-HARMONIZE §3.5): outside the chord they
   *  must be passing or auxiliary notes. Only the material of a rule that reads them carries them. */
  weak?: { m: number; prev: number | null; next: number | null }[];
}
export interface RbCtx {
  key: number;
  minor?: boolean;
  slots: RbSlot[];
  /** From Level 4 the learner plays the melody too, on top (SPEC §7.1). */
  top: boolean;
  /** The rule's named choice (colour interval, constant quality, planing shape, bass direction, the L8 rule at sight). */
  param?: string | number;
}
const flatsOf = (x: Pick<RbCtx, 'key' | 'minor'>): boolean => !sharpKey(x.minor ? x.key + 3 : x.key);
export const rbChordName = (c: Pick<RbChord, 'root' | 'q'>, x: Pick<RbCtx, 'key' | 'minor'>): string => (c.q === 'it6' || c.q === 'fr6' ? RB_Q[c.q].sym : rootName(c.root, flatsOf(x)) + RB_Q[c.q].sym);
export const rbSlashName = (c: RbChord, x: RbCtx): string => rbChordName(c, x) + (c.bass !== c.root ? `/${rootName(c.bass, flatsOf(x))}` : '');
const noteName = (p: number, x: Pick<RbCtx, 'key' | 'minor'>): string => rootName(p, flatsOf(x));

const MAJ_NUM: Record<number, [RbQ, string][]> = {
  0: [['M', 'I'], ['maj7', 'Imaj7'], ['6', 'I6']],
  2: [['m', 'ii'], ['m7', 'ii7']],
  4: [['m', 'iii'], ['m7', 'iii7']],
  5: [['M', 'IV'], ['maj7', 'IVmaj7'], ['6', 'IV6']],
  7: [['M', 'V'], ['7', 'V7']],
  9: [['m', 'vi'], ['m7', 'vi7']],
  11: [['dim', 'vii°'], ['m7b5', 'viiø7']],
};
const MIN_NUM: Record<number, [RbQ, string][]> = {
  0: [['m', 'i'], ['m7', 'i7'], ['m6', 'i6']],
  2: [['dim', 'ii°'], ['m7b5', 'iiø7']],
  3: [['M', 'III'], ['maj7', 'IIImaj7']],
  5: [['m', 'iv'], ['m7', 'iv7'], ['m6', 'iv6']],
  7: [['M', 'V'], ['7', 'V7']],
  8: [['M', 'VI'], ['maj7', 'VImaj7']],
  10: [['M', 'VII'], ['7', 'VII7']],
};
/** The Roman numeral of a diatonic chord in the context's key (null = not diatonic). */
export function rbNumeral(c: Pick<RbChord, 'root' | 'q'>, x: Pick<RbCtx, 'key' | 'minor'>): string | null {
  const row = (x.minor ? MIN_NUM : MAJ_NUM)[pc(c.root - x.key)];
  return row?.find(([q]) => q === c.q)?.[1] ?? null;
}
const inScale = (c: Pick<RbChord, 'root' | 'q'>, key: number, scale: number[]): boolean => corePcs(c).every((p) => scale.includes(pc(p - key)));
/** Diatonic: every core tone in the key (minor: natural or harmonic minor, the raised 7th for V). */
export const rbDiatonic = (c: Pick<RbChord, 'root' | 'q'>, x: Pick<RbCtx, 'key' | 'minor'>): boolean =>
  x.minor ? inScale(c, x.key, NAT_MIN) || inScale(c, x.key, HARM_MIN) : inScale(c, x.key, MAJ);

/** The degree name of an interval over a quality (the melody note's role). */
export function roleName(i0: number, q: RbQ): T2 {
  const i = pc(i0);
  const has = (n: number) => RB_Q[q].ints.includes(n);
  switch (i) {
    case 0: return { en: 'root', he: 'השורש' };
    case 1: return { en: '♭9', he: 'ה־♭9' };
    case 2: return { en: '9th', he: 'הנונה' };
    case 3: return q === '7' ? { en: '♯9', he: 'ה־♯9' } : { en: '3rd', he: 'הטרצה' };
    case 4: return has(4) ? { en: '3rd', he: 'הטרצה' } : { en: '♭11', he: 'ה־♭11' };
    case 5: return q === '7sus4' ? { en: '4th', he: 'הקוורטה' } : { en: '11th', he: 'האונדצימה' };
    case 6: return has(6) ? { en: '♭5', he: 'ה־♭5' } : { en: '♯11', he: 'ה־♯11' };
    case 7: return { en: '5th', he: 'הקווינטה' };
    case 8: return has(8) ? { en: '♯5', he: 'ה־♯5' } : { en: '♭13', he: 'ה־♭13' };
    case 9: return q === '6' || q === 'm6' ? { en: '6th', he: 'הסקסטה' } : q === 'dim7' ? { en: '7th', he: 'הספטימה' } : { en: '13th', he: 'ה־13' };
    default: return { en: '7th', he: 'הספטימה' };
  }
}

// ───────────────────────────── the rule table ─────────────────────────────

export type RbMiss = 'empty' | 'incomplete' | 'top' | 'unknown' | 'quality' | 'avoid' | 'role' | 'shape';
export interface RbSlotVerdict {
  ok: boolean;
  miss?: RbMiss;
  read: RbChord | null;
  line?: T2;
}
/** A relation (sequence) failure: the slot it is named at and its line. */
export interface RbSeqFail {
  at: number;
  line: T2;
}
/** One rule. `level` 9 = beyond Level 8 (a record, never gating). */
export interface RbRule {
  id: string;
  step: number;
  level: number;
  kind: 'role' | 'vocab';
  /** The smallest material: a single note, a cell of held / repeated notes, or a phrase. */
  scope: 'note' | 'cell' | 'phrase';
  /** Slots the rule needs at least (a relation over 3 chords needs 3). */
  minSlots: number;
  /** The closed quality set; null = a shape rule (no tertian reading). */
  Q: readonly RbQ[] | null;
  mode: 'major' | 'minor' | 'both';
  /** Moved steps that are this rule's given form (SPEC §2). */
  given?: readonly string[];
  /** Named choices, one per take (colour interval, quality, shape, direction, the L8 rule at sight). */
  params?: readonly (string | number)[];
  /** No material yet (rb-chorale: after the edition check G-R8). Never served. */
  waits?: string;
  /** The rule reads the given chord of each slot (`RbSlot.orig`): generated material carries one (rb-negative). */
  needsOrig?: boolean;
  /** Inversions allowed (the bass need not be the root). */
  inv?: boolean;
  /** The pedal rule: the chord is read above the bass when the whole set does not read. */
  overBass?: boolean;
  name: T2;
  /** The rule card ("Melody = the 3rd of each chord"). */
  card(param?: string | number): T2;
  /** The rule's own predicate on one slot (after the base check). */
  slot?(c: RbChord, s: RbSlot, x: RbCtx, i: number): T2 | null;
  /** A shape rule's check on the voicing (replaces the tertian reading). */
  shape?(ps: number[], s: RbSlot, x: RbCtx, i: number, prev: number[] | null): T2 | null;
  /** A relation between consecutive chords, checked at every i ≥ 1 (the solver prunes with it too). */
  pair?(a: RbChord, b: RbChord, x: RbCtx, i: number, cs: RbChord[]): T2 | null;
  /** The whole-sequence predicate (existence rules, cadences). */
  seq?(cs: RbChord[], x: RbCtx, played: number[][]): RbSeqFail | null;
}

const T = (en: string, he: string): T2 => ({ en, he });
const bar = (x: RbCtx, i: number) => x.slots[i].bar + 1;
/** A chord in the key by its root offset (the example in a line names chords of the take's key). */
const cn = (x: RbCtx, off: number, q: RbQ): string => rbChordName({ root: x.key + off, q }, x);
const isDom = (c: Pick<RbChord, 'q'>) => c.q === '7';
const isDim7Set = (c: Pick<RbChord, 'root' | 'q'>) => c.q === 'dim7';
const circ = (a: number, b: number) => Math.min(pc(b - a), pc(a - b));
const signedStep = (a: number, b: number) => {
  const d = pc(b - a);
  return d > 5 ? d - 12 : d;
};
const IV_NAME: Record<number, T2> = {
  1: T('half step', 'חצי טון'), 2: T('whole step', 'טון'), 3: T('minor 3rd', 'טרצה קטנה'), 4: T('major 3rd', 'טרצה גדולה'), 5: T('4th', 'קוורטה'), 6: T('tritone', 'טריטון'),
};
/** A role rule's slot check: the melody's interval above the root in `ivs`. */
const roleIs = (ivs: number[], want: T2) => (c: RbChord, s: RbSlot, x: RbCtx, i: number): T2 | null => {
  const iv = pc(s.m - c.root);
  if (ivs.includes(iv)) return null;
  const was = roleName(iv, c.q);
  return T(
    `Bar ${bar(x, i)}: ${noteName(s.m, x)} was the ${was.en} of ${rbChordName(c, x)}; rule: the ${want.en}.`,
    `תיבה ${bar(x, i)}: ${iso(noteName(s.m, x))} היה ${was.he} של ${iso(rbChordName(c, x))}; הכלל: ${want.he}.`,
  );
};
const onlyChords = (allowed: string[], label: T2) => (c: RbChord, _s: RbSlot, x: RbCtx, i: number): T2 | null => {
  const n = rbNumeral(c, x);
  if (n && allowed.includes(n)) return null;
  return T(`Bar ${bar(x, i)}: ${rbChordName(c, x)} isn't allowed here; rule: ${label.en}.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(c, x))} לא מותר כאן; הכלל: ${label.he}.`);
};
const rootInBass = (c: RbChord, x: RbCtx, i: number): T2 | null =>
  c.bass === c.root ? null : T(`Bar ${bar(x, i)}: ${rootName(c.bass, flatsOf(x))} in the bass; rule: the root in the bass.`, `תיבה ${bar(x, i)}: ${iso(rootName(c.bass, flatsOf(x)))} בבס; הכלל: השורש בבס.`);
const notSameAsBefore = (a: RbChord, b: RbChord, x: RbCtx, i: number): T2 | null =>
  sameChord(a, b) ? T(`Bar ${bar(x, i)}: ${rbChordName(b, x)} again; rule: a new chord each time.`, `תיבה ${bar(x, i)}: שוב ${iso(rbChordName(b, x))}; הכלל: אקורד חדש בכל פעם.`) : null;
/** "At least one" rules: the line when none was found. */
const none = (en: string, he: string, at = 0): RbSeqFail => ({ at, line: T(en, he) });
/** A cadence at each phrase end: V–I, IV–I or a half cadence (x–V); minor: V–i, iv–i, x–V. A pair check at each end
 *  slot (the solver prunes with it). */
function cadencePair(a: RbChord, b: RbChord, x: RbCtx, i: number): T2 | null {
  return x.slots[i].end ? cadenceFail([a, b], { ...x, slots: [x.slots[i - 1], x.slots[i]] }, i - 1)?.line ?? null : null;
}
function cadenceFail(cs: RbChord[], x: RbCtx, off = 0): RbSeqFail | null {
  for (let e = 0; e < cs.length; e++) {
    if (!x.slots[e].end || (off > 0 && e === 0)) continue;
    const last = rbNumeral(cs[e], x);
    const before = e > 0 ? rbNumeral(cs[e - 1], x) : null;
    const tonic = x.minor ? ['i', 'i7', 'i6'] : ['I', 'Imaj7', 'I6'];
    const dom = ['V', 'V7'];
    const sub = x.minor ? ['iv', 'iv7', 'iv6'] : ['IV', 'IVmaj7', 'IV6'];
    const ok = (last && dom.includes(last)) || (last && tonic.includes(last) && before && (dom.includes(before) || sub.includes(before)));
    if (!ok) {
      const endsOn = last ?? rbChordName(cs[e], x);
      return { at: e + off, line: T(`The phrase ends on ${endsOn}; rule: a cadence. Try V in bar ${bar(x, Math.max(0, e - 1))}.`, `המשפט נגמר על ${iso(endsOn)}; הכלל: קדנצה. נסו ${iso('V')} בתיבה ${bar(x, Math.max(0, e - 1))}.`) };
    }
  }
  return null;
}
/** Pitch classes of the parallel minor (natural). */
const parallelMinorHas = (c: RbChord, key: number) => inScale(c, key, NAT_MIN);
const majorHas = (c: RbChord, key: number) => inScale(c, key, MAJ);

// ── helpers of the SPEC-HARMONIZE rules (steps 44–52) ──
/** The 3rd of the chord in the bass (I/3 = I6). */
const isFirstInv = (c: RbChord): boolean => c.bass === pc(c.root + RB_Q[c.q].ints[1]);
const isVOf = (c: RbChord | undefined, x: Pick<RbCtx, 'key'>): boolean => !!c && pc(c.root - x.key) === 7 && (c.q === 'M' || c.q === '7');
/** A slot check: a chord of the key (minor: natural or harmonic), or one the rule names (`extra`). */
function inKeyOr(extra: (c: RbChord, x: RbCtx) => boolean) {
  return (c: RbChord, _s: RbSlot, x: RbCtx, i: number): T2 | null =>
    rbDiatonic(c, x) || extra(c, x) ? null : T(`Bar ${bar(x, i)}: ${rbChordName(c, x)} is outside the key; rule: a chord of the key.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(c, x))} מחוץ לסולם; הכלל: אקורד מהסולם.`);
}
/** V (or V7) at j, or I6/4 at j and V after it (the cadential 6/4 between a chromatic chord and V). */
function toDominant(cs: RbChord[], j: number, x: RbCtx): boolean {
  const c = cs[j];
  if (!c) return false;
  if (isVOf(c, x)) return true;
  return pc(c.root - x.key) === 0 && (c.q === 'M' || c.q === 'm') && c.bass === pc(x.key + 7) && isVOf(cs[j + 1], x);
}
const isLtDim7 = (c: RbChord, x: RbCtx): boolean => c.q === 'dim7' && corePcs(c).includes(pc(x.key - 1));
const isN6 = (c: RbChord, x: RbCtx): boolean => pc(c.root - x.key) === 1 && c.q === 'M' && c.bass === pc(x.key + 5);
const AUG6_NAME: Record<string, T2> = { it: T('Italian', 'איטלקית'), fr: T('French', 'צרפתית'), ger: T('German', 'גרמנית') };
/** The augmented sixth `kind` over ♭6: It {♭6, 1, ♯4}, Fr + 2, Ger + ♭3 (reads as a 7th chord on ♭6). */
const aug6Chord = (x: Pick<RbCtx, 'key'>, kind: string): RbChord => ({ root: pc(x.key + 8), q: kind === 'fr' ? 'fr6' : kind === 'ger' ? '7' : 'it6', bass: pc(x.key + 8) });
const isAug6 = (c: RbChord, x: RbCtx, kind: string): boolean => {
  const w = aug6Chord(x, kind);
  return c.root === w.root && c.q === w.q && c.bass === w.bass;
};
/** rb-cad64: the final tonic arrives on the first slot of the last bar; I6/4 on a strong slot two slots before, then V
 *  (or V7) over the same bass, then I in root position (every later slot of the bar on I). */
function cad64Fail(cs: RbChord[], x: RbCtx): RbSeqFail | null {
  const n = cs.length;
  const e = x.slots.findIndex((s) => s.bar === x.slots[n - 1].bar);
  const k = x.key;
  const i64: RbChord = { root: pc(k), q: 'M', bass: pc(k + 7) };
  const v: RbChord = { root: pc(k + 7), q: '7', bass: pc(k + 7) };
  const one: RbChord = { root: pc(k), q: 'M', bass: pc(k) };
  const at = (j: number, want: RbChord, role: T2): RbSeqFail => ({
    at: j,
    line: T(`Bar ${bar(x, j)}: ${rbSlashName(cs[j], x)}; rule: ${role.en} here. Try ${rbSlashName(want, x)}.`, `תיבה ${bar(x, j)}: ${iso(rbSlashName(cs[j], x))}; הכלל: ${role.he} כאן. נסו ${iso(rbSlashName(want, x))}.`),
  });
  if (e < 2 || (e - 2 > 0 && x.slots[e - 3].bar === x.slots[e - 2].bar))
    return { at: n - 1, line: T('No strong beat for I6/4 before the final V – I here.', `אין כאן פעמה חזקה ל־${iso('I6/4')} לפני ה־${iso('V – I')} האחרון.`) };
  const c0 = cs[e - 2];
  if (!(c0.root === i64.root && c0.q === 'M' && c0.bass === i64.bass)) return at(e - 2, i64, T('I over its 5th (I6/4)', `‏I מעל הקווינטה שלו (${iso('I6/4')})`));
  if (!(isVOf(cs[e - 1], x) && cs[e - 1].bass === i64.bass)) return at(e - 1, v, T('V over the same bass', '‏V מעל אותו בס'));
  for (let j = e; j < n; j++) if (!(cs[j].root === one.root && cs[j].q === 'M' && (j > e || cs[j].bass === one.bass))) return at(j, one, T('I, the root in the bass', '‏I, השורש בבס'));
  return null;
}
/** rb-predom: at a phrase end, the V of the cadence comes after IV, ii6 or ii6/5. */
const isPredom = (c: RbChord, x: RbCtx): boolean => {
  const n = rbNumeral(c, x);
  return n === 'IV' || ((n === 'ii' || n === 'ii7') && isFirstInv(c));
};
function predomPair(a: RbChord, b: RbChord, x: RbCtx, i: number, cs: RbChord[]): T2 | null {
  if (!x.slots[i].end) return null;
  let at: number;
  if (isVOf(b, x)) at = i - 1;
  else if (isVOf(a, x)) at = i - 2;
  else return null;
  const pre = at >= 0 ? (at === i - 1 ? a : cs[at]) : undefined;
  if (pre && isPredom(pre, x)) return null;
  const tryIV = rbChordName({ root: x.key + 5, q: 'M' }, x);
  const tryii6 = rbSlashName({ root: pc(x.key + 2), q: 'm', bass: pc(x.key + 5) }, x);
  const j = Math.max(0, at);
  const was = pre ? rbSlashName(pre, x) : null;
  return T(
    `Bar ${bar(x, j)}: ${was ? `${was} before V` : 'nothing before V'}; rule: IV, ii6 or ii6/5. Try ${tryIV} or ${tryii6}.`,
    `תיבה ${bar(x, j)}: ${was ? `${iso(was)} לפני ${iso('V')}` : `אין אקורד לפני ${iso('V')}`}; הכלל: ${iso('IV')}, ${iso('ii6')} או ${iso('ii6/5')}. נסו ${iso(tryIV)} או ${iso(tryii6)}.`,
  );
}
/** rb-nct: each weak note outside the chord moves by step in and by step out (passing or auxiliary). */
function weakFail(c: RbChord, s: RbSlot, x: RbCtx, i: number): T2 | null {
  const step = (a: number | null, b: number | null) => a !== null && b !== null && Math.abs(b - a) >= 1 && Math.abs(b - a) <= 2;
  for (const w of s.weak ?? []) {
    if (corePcs(c).includes(pc(w.m))) continue;
    if (step(w.prev, w.m) && step(w.m, w.next)) continue;
    return T(
      `Bar ${bar(x, i)}: ${noteName(w.m, x)} is outside ${rbChordName(c, x)} and leaps; rule: a note outside the chord moves by step in and out.`,
      `תיבה ${bar(x, i)}: ${iso(noteName(w.m, x))} מחוץ ל־${iso(rbChordName(c, x))} וקופץ; הכלל: צליל מחוץ לאקורד נכנס ויוצא בצעד.`,
    );
  }
  return null;
}
/** rb-func-sub: the function of a chord of the key (iii and vi are tonic, ii subdominant, vii dominant). */
type Fn = 'T' | 'S' | 'D';
const FUNC_OF_NUM: Record<string, Fn> = { I: 'T', Imaj7: 'T', I6: 'T', iii: 'T', iii7: 'T', vi: 'T', vi7: 'T', ii: 'S', ii7: 'S', IV: 'S', IVmaj7: 'S', IV6: 'S', V: 'D', V7: 'D', 'vii°': 'D', 'viiø7': 'D' };
const FUNC_NAME: Record<Fn, T2> = { T: T('a tonic chord', 'אקורד טוניקה'), S: T('a subdominant chord', 'אקורד סובדומיננטה'), D: T('a dominant chord', 'אקורד דומיננטה') };
/** The substitutes the spec's table names first (I → iii7, vi7; IV → ii7; V7 → viiø7), by the given numeral: the "Try". */
const FUNC_SUBS: Record<string, [number, RbQ][]> = { I: [[9, 'm7'], [4, 'm7']], Imaj7: [[9, 'm7'], [4, 'm7']], I6: [[9, 'm7'], [4, 'm7']], IV: [[2, 'm7']], IVmaj7: [[2, 'm7']], IV6: [[2, 'm7']], V: [[11, 'm7b5']], V7: [[11, 'm7b5']], ii: [[5, 'maj7']], ii7: [[5, 'maj7']], vi: [[0, 'maj7']], vi7: [[0, 'maj7']], iii: [[0, 'maj7']], iii7: [[0, 'maj7']] };
const funcOf = (c: Pick<RbChord, 'root' | 'q'>, x: Pick<RbCtx, 'key' | 'minor'>): Fn | null => FUNC_OF_NUM[rbNumeral(c, x) ?? ''] ?? null;
/** The slot's given chord is replaced by another chord (another root) of the same function. */
const replacedAt = (c: RbChord | null | undefined, x: RbCtx, i: number): boolean => {
  const o = x.slots[i]?.orig;
  if (!c || !o) return false;
  const f = funcOf(o, x);
  return !!f && c.root !== o.root && funcOf(c, x) === f;
};
/** rb-satb (SPEC-HARMONIZE §3.5, the voice-leading check): four voices from each played cluster (lowest = bass, highest =
 *  the melody, the two inner by pitch); no parallel 5ths or 8ves; upper voices within an octave of each other; the leading
 *  tone in an outer voice rises to the tonic at V – I. */
const VOICE: T2[] = [T('bass', 'הבס'), T('tenor', 'הטנור'), T('alto', 'האלט'), T('soprano', 'הסופרן')];
export function satbFail(cs: RbChord[], x: RbCtx, played: number[][]): RbSeqFail | null {
  const vs = played.map((p) => [...new Set(p)].sort((a, b) => a - b));
  for (let i = 0; i < vs.length; i++) {
    const v = vs[i];
    if (v.length !== 4) return { at: i, line: T(`Bar ${bar(x, i)}: ${v.length} notes; rule: four voices.`, `תיבה ${bar(x, i)}: ${v.length} צלילים; הכלל: ארבעה קולות.`) };
    const gap = v[3] - v[2] > 12 ? [2, 3] : v[2] - v[1] > 12 ? [1, 2] : null;
    if (gap) return { at: i, line: T(`Bar ${bar(x, i)}: more than an octave between the ${VOICE[gap[0]].en} and the ${VOICE[gap[1]].en}; rule: an octave at most.`, `תיבה ${bar(x, i)}: יותר מאוקטבה בין ${VOICE[gap[0]].he} ל${VOICE[gap[1]].he.slice(1)}; הכלל: אוקטבה לכל היותר.`) };
  }
  for (let i = 1; i < vs.length; i++) {
    const [u, w] = [vs[i - 1], vs[i]];
    for (let p = 0; p < 4; p++)
      for (let q = p + 1; q < 4; q++) {
        const a = pc(u[q] - u[p]);
        const b = pc(w[q] - w[p]);
        if (a === b && (a === 0 || a === 7) && u[p] !== w[p] && u[q] !== w[q]) {
          const what = a === 7 ? T('5ths', 'קווינטות') : T('8ves', 'אוקטבות');
          return { at: i, line: T(`Bar ${bar(x, i)}: parallel ${what.en} between the ${VOICE[p].en} and the ${VOICE[q].en}; rule: no parallel 5ths or 8ves.`, `תיבה ${bar(x, i)}: ${what.he} מקבילות בין ${VOICE[p].he} ל${VOICE[q].he.slice(1)}; הכלל: בלי קווינטות או אוקטבות מקבילות.`) };
        }
      }
    if (isVOf(cs[i - 1], x) && pc(cs[i].root - x.key) === 0 && rbDiatonic(cs[i], x))
      for (const o of [0, 3])
        if (pc(u[o] - x.key) === 11 && w[o] !== u[o] + 1)
          return { at: i, line: T(`Bar ${bar(x, i)}: the leading tone in the ${VOICE[o].en} did not rise to the tonic; rule: it rises at V – I.`, `תיבה ${bar(x, i)}: הצליל המוביל ב${VOICE[o].he.slice(1)} לא עלה לטוניקה; הכלל: הוא עולה ב־${iso('V – I')}.`) };
  }
  return null;
}
/** Four-voice voicings of a chord sequence that keep satbFail (the melody on top), or null: a depth-first search over
 *  each slot's voicings, smoothest inner voices first. */
export function satbVoices(cs: RbChord[], x: RbCtx): number[][] | null {
  const opts = cs.map((c, i) => {
    const S = x.slots[i].m;
    const core = corePcs(c);
    const need = core; // every core tone sounds (the one reader needs them all)
    const out: number[][] = [];
    // the bass may take any chord tone (the rule allows inversions; the checks read root and quality)
    for (const bp of [c.bass, ...core.filter((p) => p !== c.bass)])
    for (let b = 36 + pc(bp - 36); b < S - 9; b += 12)
      for (let t = b + 1; t < S; t++) {
        if (!core.includes(pc(t))) continue;
        for (let a = t + 1; a < S; a++) {
          if (!core.includes(pc(a)) || a - t > 12 || S - a > 12) continue;
          const v = [b, t, a, S];
          if (need.every((p) => v.some((y) => pc(y) === p))) out.push(v);
        }
      }
    return out;
  });
  if (opts.some((o) => !o.length)) return null;
  let nodes = 0;
  const pick: number[][] = [];
  const dfs = (i: number): boolean => {
    if (++nodes > 20000) return false;
    if (i === cs.length) return true;
    const prev = pick[i - 1];
    // the chord's own bass first (an inversion only when the voice leading needs it), then the smoothest inner voices
    const cost = (v: number[]) => (pc(v[0]) === cs[i].bass ? 0 : 24) + (prev ? Math.abs(v[1] - prev[1]) + Math.abs(v[2] - prev[2]) : 0);
    const list = [...opts[i]].sort((p, q) => cost(p) - cost(q));
    for (const v of list) {
      pick[i] = v;
      if (!satbFail(cs.slice(0, i + 1), { ...x, slots: x.slots.slice(0, i + 1) }, pick.slice(0, i + 1)) && dfs(i + 1)) return true;
    }
    pick.length = i;
    return false;
  };
  return dfs(0) ? pick.slice() : null;
}

/** The rules, in step order (append only). */
export const RBR_RULES: readonly RbRule[] = [
  // ── role rules (the melody note's function) and the vocabulary ladder, by step number ──
  {
    id: 'rb-root', step: 1, level: 0, kind: 'role', scope: 'note', minSlots: 1, Q: TRIADS, mode: 'major',
    name: T('The melody note is the root', 'צליל המנגינה הוא השורש'),
    card: () => T('Melody = the root of each chord', 'המנגינה = השורש של כל אקורד'),
    slot: (c, s, x, i) => roleIs([0], T('root', 'השורש'))(c, s, x, i) ?? (rbDiatonic(c, x) ? null : T(`Bar ${bar(x, i)}: ${rbChordName(c, x)} is outside the key; rule: a chord of the key.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(c, x))} מחוץ לסולם; הכלל: אקורד מהסולם.`)),
  },
  {
    id: 'rb-third', step: 2, level: 1, kind: 'role', scope: 'note', minSlots: 1, Q: TRIADS, mode: 'major',
    name: T('The melody note is the 3rd', 'צליל המנגינה הוא הטרצה'),
    card: () => T('Melody = the 3rd of each chord', 'המנגינה = הטרצה של כל אקורד'),
    slot: roleIs([3, 4], T('3rd', 'הטרצה')),
  },
  {
    id: 'rb-fifth', step: 3, level: 1, kind: 'role', scope: 'note', minSlots: 1, Q: TRIADS, mode: 'major',
    name: T('The melody note is the 5th', 'צליל המנגינה הוא הקווינטה'),
    card: () => T('Melody = the 5th of each chord', 'המנגינה = הקווינטה של כל אקורד'),
    slot: roleIs([7], T('5th', 'הקווינטה')),
  },
  {
    id: 'rb-I-V', step: 4, level: 2, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M'], mode: 'major',
    name: T('Only I and V', 'רק I ו־V'),
    card: () => T('Only I and V, the root in the bass', 'רק I ו־V, השורש בבס'),
    slot: (c, s, x, i) => onlyChords(['I', 'V'], T('I and V only', `רק ${iso('I')} ו־${iso('V')}`))(c, s, x, i) ?? rootInBass(c, x, i),
  },
  {
    id: 'rb-135', step: 5, level: 2, kind: 'role', scope: 'note', minSlots: 2, Q: TRIADS, mode: 'major', given: ['k-ctone-1'],
    name: T('Root, 3rd or 5th, a new triad each time', 'שורש, טרצה או קווינטה, משולש חדש בכל פעם'),
    card: () => T('Melody = root, 3rd or 5th; never the same chord twice in a row', 'המנגינה = שורש, טרצה או קווינטה; אף אקורד לא פעמיים ברצף'),
    slot: roleIs([0, 3, 4, 7], T('root, 3rd or 5th', 'שורש, טרצה או קווינטה')),
    pair: notSameAsBefore,
  },
  {
    id: 'rb-I-IV-V', step: 6, level: 3, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M'], mode: 'major',
    name: T('Only I, IV and V', 'רק I, ‏IV ו־V'),
    card: () => T('Only I, IV and V', 'רק I, ‏IV ו־V'),
    slot: onlyChords(['I', 'IV', 'V'], T('I, IV, V only', `רק ${iso('I')}, ${iso('IV')} ו־${iso('V')}`)),
  },
  {
    id: 'rb-cadence', step: 7, level: 3, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M'], mode: 'major',
    name: T('I, IV, V with a cadence at each phrase end', 'I, ‏IV, ‏V עם קדנצה בסוף כל משפט'),
    card: () => T('I, IV, V; a cadence at each phrase end', 'I, ‏IV, ‏V; קדנצה בסוף כל משפט'),
    slot: onlyChords(['I', 'IV', 'V'], T('I, IV, V only', `רק ${iso('I')}, ${iso('IV')} ו־${iso('V')}`)),
    pair: cadencePair,
    seq: (cs, x) => (x.slots.length === 1 ? cadenceFail(cs, x) : null),
  },
  {
    id: 'rb-seventh', step: 8, level: 3, kind: 'role', scope: 'note', minSlots: 1, Q: SEVENTHS, mode: 'major',
    name: T('The melody note is the 7th', 'צליל המנגינה הוא הספטימה'),
    card: () => T('Melody = the 7th of a 7th chord of the key', 'המנגינה = הספטימה של ספטאקורד מהסולם'),
    slot: (c, s, x, i) => roleIs([10, 11], T('7th', 'הספטימה'))(c, s, x, i) ?? (rbDiatonic(c, x) ? null : T(`Bar ${bar(x, i)}: ${rbChordName(c, x)} is outside the key; rule: a 7th chord of the key.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(c, x))} מחוץ לסולם; הכלל: ספטאקורד מהסולם.`)),
  },
  {
    id: 'rb-1357', step: 9, level: 4, kind: 'role', scope: 'note', minSlots: 1, Q: SEVENTHS, mode: 'major', given: ['k-ctone-2'],
    name: T('Any chord tone of a 7th chord', 'כל צליל של ספטאקורד'),
    card: () => T('Melody = root, 3rd, 5th or 7th of a 7th chord, any root', 'המנגינה = שורש, טרצה, קווינטה או ספטימה של ספטאקורד, כל שורש'),
    slot: (c, s, x, i) => (RB_Q[c.q].ints.includes(pc(s.m - c.root)) ? null : roleIs(RB_Q[c.q].ints, T('a chord tone', 'צליל של האקורד'))(c, s, x, i)),
  },
  {
    id: 'rb-diatonic', step: 10, level: 4, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: TRIADS, mode: 'major',
    name: T('The six triads of the key', 'ששת המשולשים של הסולם'),
    card: () => T('I, ii, iii, IV, V, vi; use ii, iii or vi at least once', 'I, ‏ii, ‏iii, ‏IV, ‏V, ‏vi; לפחות פעם אחת ii, ‏iii או vi'),
    slot: onlyChords(['I', 'ii', 'iii', 'IV', 'V', 'vi'], T('the six triads of the key', 'ששת המשולשים של הסולם')),
    seq: (cs, x) => (cs.some((c) => ['ii', 'iii', 'vi'].includes(rbNumeral(c, x) ?? '')) ? null : none(`No ii, iii or vi yet; rule: use one at least once. Try ${cn(x, 9, 'm')} under ${noteName(x.key, x)}.`, `עוד אין ${iso('ii')}, ${iso('iii')} או ${iso('vi')}; הכלל: לפחות אחד. נסו ${iso(cn(x, 9, 'm'))} מתחת ל־${iso(noteName(x.key, x))}.`)),
  },
  {
    id: 'rb-ninth', step: 11, level: 5, kind: 'role', scope: 'note', minSlots: 1, Q: ['maj7', 'm7', '7', '6', 'm6'], mode: 'major',
    name: T('The melody note is the 9th', 'צליל המנגינה הוא הנונה'),
    card: () => T('Melody = the 9th of each chord', 'המנגינה = הנונה של כל אקורד'),
    slot: roleIs([2], T('9th', 'הנונה')),
  },
  {
    id: 'rb-sixth', step: 12, level: 5, kind: 'role', scope: 'note', minSlots: 1, Q: ['6', 'm6', 'maj7'], mode: 'major',
    name: T('The melody note is the 6th / 13th', 'צליל המנגינה הוא הסקסטה / 13'),
    card: () => T('Melody = the 6th (13th) of a tonic chord', 'המנגינה = הסקסטה (13) של אקורד טוניקה'),
    slot: roleIs([9], T('6th', 'הסקסטה')),
  },
  {
    id: 'rb-secdom', step: 13, level: 5, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', '7', 'maj7', 'm7', 'm7b5'], mode: 'major',
    name: T('A secondary dominant', 'דומיננטה משנית'),
    card: () => T('At least one secondary dominant, resolving to its target', 'לפחות דומיננטה משנית אחת, שנפתרת אל היעד שלה'),
    seq: (cs, x) => {
      for (let i = 0; i + 1 < cs.length; i++) {
        const t = cs[i + 1];
        if (isDom(cs[i]) && pc(t.root - cs[i].root) === 5 && rbDiatonic(t, x) && pc(t.root - x.key) !== 0) return null;
      }
      return none(`No secondary dominant yet; rule: one V7 of a chord of the key, then that chord. Try ${cn(x, 9, '7')} before ${cn(x, 2, 'm')}.`, `עוד אין דומיננטה משנית; הכלל: ${iso('V7')} של אקורד מהסולם, ואז האקורד. נסו ${iso(cn(x, 9, '7'))} לפני ${iso(cn(x, 2, 'm'))}.`);
    },
  },
  {
    id: 'rb-v7-inv', step: 14, level: 5, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', '7'], mode: 'major', inv: true,
    name: T('I, IV, V7, ii, vi with inversions', 'I, ‏IV, ‏V7, ‏ii, ‏vi עם היפוכים'),
    card: () => T('I, IV, V7, ii, vi and inversions; the bass moves by step at each cadence', 'I, ‏IV, ‏V7, ‏ii, ‏vi והיפוכים; הבס זז בצעד בכל קדנצה'),
    slot: onlyChords(['I', 'IV', 'V7', 'ii', 'vi'], T('I, IV, V7, ii, vi', `${iso('I')}, ${iso('IV')}, ${iso('V7')}, ${iso('ii')}, ${iso('vi')}`)),
    pair: (a, b, x, e) => {
      if (!x.slots[e].end) return null;
      const d = circ(a.bass, b.bass);
      return d === 1 || d === 2 ? null : T(`Bar ${bar(x, e)}: the bass moved a ${IV_NAME[d]?.en ?? 'leap'}; rule: by step at the cadence.`, `תיבה ${bar(x, e)}: הבס זז ${IV_NAME[d]?.he ?? 'בקפיצה'}; הכלל: בצעד בקדנצה.`);
    },
  },
  {
    id: 'rb-eleven', step: 15, level: 6, kind: 'role', scope: 'note', minSlots: 1, Q: ['m7', '7sus4', 'maj7', '7'], mode: 'major',
    name: T('The melody note is the 11th or ♯11', 'צליל המנגינה הוא האונדצימה או ה־♯11'),
    card: () => T('Melody = the 11th (m7, 7sus4) or the ♯11 (maj7, 7)', 'המנגינה = האונדצימה (m7, ‏7sus4) או ה־♯11 (maj7, ‏7)'),
    slot: (c, s, x, i) => {
      const iv = pc(s.m - c.root);
      if ((iv === 5 && (c.q === 'm7' || c.q === '7sus4')) || (iv === 6 && (c.q === 'maj7' || c.q === '7'))) return null;
      return roleIs([], T('11th or ♯11', 'האונדצימה או ה־♯11'))(c, s, x, i);
    },
  },
  {
    id: 'rb-iiV', step: 16, level: 5, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: ['M', 'm', 'maj7', 'm7', '7', 'm7b5', '6', 'm6'], mode: 'both',
    name: T('Insert a ii–V', 'הוספת ii–V'),
    card: () => T('Insert a ii–V before at least one target', 'הוסיפו ii–V לפני יעד אחד לפחות'),
    seq: (cs, x) => {
      for (let i = 0; i + 2 < cs.length; i++)
        if ((cs[i].q === 'm7' || cs[i].q === 'm7b5') && isDom(cs[i + 1]) && pc(cs[i + 1].root - cs[i].root) === 5 && pc(cs[i + 2].root - cs[i + 1].root) === 5) return null;
      return none(`No ii–V yet; rule: a m7, then its V7, then the target. Try ${cn(x, 2, 'm7')} – ${cn(x, 7, '7')} before ${cn(x, 0, 'M')}.`, `עוד אין ${iso('ii–V')}; הכלל: ${iso('m7')}, ה־${iso('V7')} שלו ואז היעד. נסו ${iso(`${cn(x, 2, 'm7')} – ${cn(x, 7, '7')}`)} לפני ${iso(cn(x, 0, 'M'))}.`);
    },
  },
  {
    id: 'rb-tritone', step: 17, level: 6, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', 'maj7', 'm7', '7', 'm7b5', '6', 'm6'], mode: 'both',
    name: T('A tritone substitute', 'תחליף טריטון'),
    card: () => T('Replace at least one V7 by its tritone substitute', 'החליפו לפחות V7 אחד בתחליף הטריטון שלו'),
    seq: (cs, x) => {
      for (let i = 0; i + 1 < cs.length; i++) {
        const o = x.slots[i].orig;
        if (isDom(cs[i]) && pc(cs[i + 1].root - cs[i].root) === 11 && o && pc(o.root - cs[i].root) === 6) return null;
      }
      return none(`No tritone substitute yet; rule: the V7 a tritone away, resolving down a half step. Try ${cn(x, 1, '7')} for ${cn(x, 7, '7')}.`, `עוד אין תחליף טריטון; הכלל: ה־${iso('V7')} במרחק טריטון, נפתר חצי טון למטה. נסו ${iso(cn(x, 1, '7'))} במקום ${iso(cn(x, 7, '7'))}.`);
    },
  },
  {
    id: 'rb-minor', step: 18, level: 6, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', '7', 'm7b5', 'dim'], mode: 'minor', inv: true,
    name: T('Minor key: i, iv, V, VI, iiø', 'סולם מינורי: i, ‏iv, ‏V, ‏VI, ‏iiø'),
    card: () => T('Minor: i, iv, V, V7, VI, iiø and inversions; a cadence', 'מינור: i, ‏iv, ‏V, ‏V7, ‏VI, ‏iiø והיפוכים; קדנצה'),
    slot: onlyChords(['i', 'iv', 'V', 'V7', 'VI', 'iiø7', 'ii°'], T('i, iv, V, V7, VI, iiø', `${iso('i')}, ${iso('iv')}, ${iso('V')}, ${iso('V7')}, ${iso('VI')}, ${iso('iiø')}`)),
    pair: cadencePair,
    seq: (cs, x) => (x.slots.length === 1 ? cadenceFail(cs, x) : null),
  },
  {
    id: 'rb-colour13', step: 19, level: 7, kind: 'role', scope: 'note', minSlots: 1, Q: ['7'], mode: 'major', given: ['k-ctone-4'],
    name: T('The 13th or an altered tone of a dominant', 'ה־13 או צליל מוגבה / מונמך של דומיננטה'),
    card: () => T('Melody = the 13, ♭9, ♯9 or ♭13 of a dominant', 'המנגינה = ה־13, ‏♭9, ‏♯9 או ♭13 של דומיננטה'),
    slot: roleIs([9, 1, 3, 8], T('13, ♭9, ♯9 or ♭13', '13, ‏♭9, ‏♯9 או ♭13')),
  },
  {
    id: 'rb-mi', step: 20, level: 7, kind: 'vocab', scope: 'phrase', minSlots: 1, Q: TERTIAN, mode: 'major',
    name: T('A borrowed chord', 'אקורד שאול'),
    card: () => T('At least one chord borrowed from the parallel minor', 'לפחות אקורד אחד שאול מהמינור המקביל'),
    seq: (cs, x) =>
      cs.some((c) => parallelMinorHas(c, x.key) && !majorHas(c, x.key))
        ? null
        : none(`No borrowed chord yet; rule: one chord from the parallel minor. Try ${cn(x, 5, 'm')} or ${cn(x, 8, 'M')}.`, `עוד אין אקורד שאול; הכלל: אקורד מהמינור המקביל. נסו ${iso(cn(x, 5, 'm'))} או ${iso(cn(x, 8, 'M'))}.`),
  },
  {
    id: 'rb-pdim', step: 21, level: 5, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: TERTIAN, mode: 'major',
    name: T('A passing diminished', 'מוקטן עובר'),
    card: () => T('A passing °7 between two chords a whole step apart', 'אקורד °7 עובר בין שני אקורדים במרחק טון'),
    seq: (cs, x) => {
      for (let i = 1; i + 1 < cs.length; i++)
        if (isDim7Set(cs[i]) && corePcs(cs[i]).includes(pc(cs[i - 1].root + 1)) && pc(cs[i + 1].root - cs[i - 1].root) === 2) return null;
      return none(`No passing °7 yet; rule: a chord, the °7 a half step above its root, then the chord a whole step up. Try ${cn(x, 0, 'M')} – ${cn(x, 1, 'dim7')} – ${cn(x, 2, 'm')}.`, `עוד אין ${iso('°7')} עובר; הכלל: אקורד, ה־${iso('°7')} חצי טון מעל השורש שלו, ואז האקורד טון מעליו. נסו ${iso(`${cn(x, 0, 'M')} – ${cn(x, 1, 'dim7')} – ${cn(x, 2, 'm')}`)}.`);
    },
  },
  {
    id: 'rb-cliche', step: 22, level: 7, kind: 'vocab', scope: 'cell', minSlots: 3, Q: RB_ALL, mode: 'both', given: ['k-theory-5'], inv: true,
    name: T('Line cliché', 'קו קלישאה'),
    card: () => T('Line cliché: three tones held, one voice moves by half steps one way', 'קו קלישאה: שלושה צלילים נשארים, קול אחד זז בחצאי טון לכיוון אחד'),
    seq: (_cs, x, played) => {
      let sign = 0;
      for (let i = 1; i < played.length; i++) {
        const a = [...new Set(played[i - 1])].sort((p, q) => p - q);
        const b = [...new Set(played[i])].sort((p, q) => p - q);
        const moved = a.length === b.length ? a.map((p, k) => b[k] - p).filter((d) => d !== 0) : [99];
        const d = moved.length === 1 ? moved[0] : 99;
        if (Math.abs(d) !== 1 || (sign && Math.sign(d) !== sign))
          return { at: i, line: T(`Bar ${bar(x, i)}: ${moved.length === 1 ? 'the moving voice changed direction or leapt' : `${moved.filter((m) => m !== 99).length || 'no'} voices moved`}; rule: one voice by a half step, one way.`, `תיבה ${bar(x, i)}: ${moved.length === 1 ? 'הקול הנע שינה כיוון או קפץ' : 'זזו כמה קולות'}; הכלל: קול אחד בחצי טון, לכיוון אחד.`) };
        sign = Math.sign(d);
      }
      return null;
    },
  },
  {
    id: 'rb-pedal', step: 23, level: 7, kind: 'vocab', scope: 'cell', minSlots: 3, Q: TERTIAN, mode: 'both', inv: true, overBass: true,
    name: T('Pedal point', 'צליל עוגב'),
    card: () => T('Pedal point: the bass holds, the chords above change', 'צליל עוגב: הבס נשאר, האקורדים מעליו מתחלפים'),
    pair: (a, b, x, i) =>
      a.bass !== b.bass
        ? T(`Bar ${bar(x, i)}: the bass moved to ${rootName(b.bass, flatsOf(x))}; rule: it holds ${rootName(a.bass, flatsOf(x))}.`, `תיבה ${bar(x, i)}: הבס עבר ל־${iso(rootName(b.bass, flatsOf(x)))}; הכלל: הוא נשאר על ${iso(rootName(a.bass, flatsOf(x)))}.`)
        : sameChord(a, b)
          ? T(`Bar ${bar(x, i)}: the same chord above the pedal; rule: change it each bar.`, `תיבה ${bar(x, i)}: אותו אקורד מעל העוגב; הכלל: להחליף בכל תיבה.`)
          : null,
  },
  {
    id: 'rb-per-note', step: 24, level: 7, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: TERTIAN, mode: 'major',
    name: T('A chord for every melody note', 'אקורד לכל צליל במנגינה'),
    card: () => T('Every melody note gets its own chord', 'לכל צליל במנגינה אקורד משלו'),
    pair: notSameAsBefore,
  },
  {
    id: 'rb-rotate', step: 25, level: 5, kind: 'role', scope: 'cell', minSlots: 2, Q: TERTIAN, mode: 'major',
    name: T('A new role on every chord', 'תפקיד חדש בכל אקורד'),
    card: () => T('The held note changes role on every chord', 'הצליל המוחזק מחליף תפקיד בכל אקורד'),
    pair: (a, b, x, i) => {
      const ra = roleName(pc(x.slots[i - 1].m - a.root), a.q);
      const rb = roleName(pc(x.slots[i].m - b.root), b.q);
      return ra.en === rb.en ? T(`Bar ${bar(x, i)}: ${noteName(x.slots[i].m, x)} was the ${rb.en} again; rule: a new role each chord.`, `תיבה ${bar(x, i)}: ${iso(noteName(x.slots[i].m, x))} היה שוב ${rb.he}; הכלל: תפקיד חדש בכל אקורד.`) : null;
    },
  },
  {
    id: 'rb-bass-chrom', step: 26, level: 7, kind: 'vocab', scope: 'cell', minSlots: 3, Q: TERTIAN, mode: 'major', given: ['k-ctone-6'], inv: true, params: [-1, 1],
    name: T('Chromatic bass', 'בס כרומטי'),
    card: (p) => (Number(p) > 0 ? T('The bass rises by half steps', 'הבס עולה בחצאי טון') : T('The bass falls by half steps', 'הבס יורד בחצאי טון')),
    pair: (a, b, x, i) => {
      const dir = Number(x.param ?? -1) > 0 ? 1 : -1;
      const d = signedStep(a.bass, b.bass);
      if (d === dir) return null;
      const want = rootName(a.bass + dir, flatsOf(x));
      const moved = d === 0 ? T('stayed', 'נשאר') : T(`went ${d > 0 ? 'up' : 'down'} a ${IV_NAME[Math.abs(d)]?.en ?? 'leap'}`, `${d > 0 ? 'עלה' : 'ירד'} ${IV_NAME[Math.abs(d)]?.he ?? 'בקפיצה'}`);
      return T(`Bar ${bar(x, i)}: the bass ${moved.en}; rule: ${dir < 0 ? 'down' : 'up'} by half steps. Try ${want} in the bass.`, `תיבה ${bar(x, i)}: הבס ${moved.he}; הכלל: ${dir < 0 ? 'יורד' : 'עולה'} בחצאי טונים. נסו ${iso(want)} בבס.`);
    },
  },
  {
    id: 'rb-bass-step', step: 27, level: 7, kind: 'vocab', scope: 'cell', minSlots: 3, Q: TERTIAN, mode: 'major', inv: true,
    name: T('Stepwise bass, one direction', 'בס בצעדים, לכיוון אחד'),
    card: () => T('The bass moves by step, one direction for the phrase', 'הבס זז בצעדים, לכיוון אחד לאורך המשפט'),
    pair: (a, b, x, i, cs) => {
      const d = signedStep(a.bass, b.bass);
      const first = i >= 2 ? Math.sign(signedStep(cs[0].bass, cs[1].bass)) : Math.sign(d);
      if ((Math.abs(d) === 1 || Math.abs(d) === 2) && Math.sign(d) === first) return null;
      return T(`Bar ${bar(x, i)}: the bass ${d === 0 ? 'stayed' : `moved a ${IV_NAME[Math.abs(d)]?.en ?? 'leap'} ${d > 0 ? 'up' : 'down'}`}; rule: a step, the same way.`, `תיבה ${bar(x, i)}: הבס ${d === 0 ? 'נשאר' : `זז ${IV_NAME[Math.abs(d)]?.he ?? 'בקפיצה'}`}; הכלל: צעד, לאותו כיוון.`);
    },
  },
  {
    id: 'rb-secdom-all', step: 28, level: 7, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', '7', 'maj7', 'm7'], mode: 'major',
    name: T('A V7 before every target', 'V7 לפני כל יעד'),
    card: () => T('Every chord of the key but I is preceded by its own V7', 'לפני כל אקורד מהסולם חוץ מ־I בא ה־V7 שלו'),
    seq: (cs, x) => {
      let targets = 0;
      for (let j = 0; j < cs.length; j++) {
        const c = cs[j];
        if (!rbDiatonic(c, x) || pc(c.root - x.key) === 0) continue;
        if (isDom(c) && j + 1 < cs.length && pc(cs[j + 1].root - c.root) === 5) continue; // it is itself a V7 of the next
        targets++;
        if (j === 0 || !isDom(cs[j - 1]) || pc(c.root - cs[j - 1].root) !== 5) {
          const v = rbChordName({ root: c.root + 7, q: '7' }, x);
          return { at: j, line: T(`Bar ${bar(x, j)}: ${rbChordName(c, x)} has no V7 before it. Try ${v}.`, `תיבה ${bar(x, j)}: לפני ${iso(rbChordName(c, x))} אין ${iso('V7')}. נסו ${iso(v)}.`) };
        }
      }
      return targets ? null : none('Only I so far; rule: other chords of the key, each after its V7.', `רק ${iso('I')} עד עכשיו; הכלל: אקורדים אחרים מהסולם, כל אחד אחרי ה־${iso('V7')} שלו.`);
    },
  },
  {
    id: 'rb-backcycle', step: 29, level: 6, kind: 'vocab', scope: 'phrase', minSlots: 4, Q: ['M', 'm', 'maj7', 'm7', '7', '6', 'm6'], mode: 'both',
    name: T('Backcycling', 'מעגל דומיננטות'),
    card: () => T('Three dominants or more round the cycle of 5ths into the target', 'שלוש דומיננטות או יותר במעגל הקווינטות אל היעד'),
    seq: (cs, x) => {
      for (let i = 0; i < cs.length; i++) {
        let k = 0;
        while (i + k < cs.length && isDom(cs[i + k]) && (k === 0 || pc(cs[i + k].root - cs[i + k - 1].root) === 5)) k++;
        if (k >= 3 && i + k < cs.length && pc(cs[i + k].root - cs[i + k - 1].root) === 5) return null;
      }
      return none(`No chain of 3 dominants yet; rule: V7s a 5th apart into the target. Try ${cn(x, 9, '7')} – ${cn(x, 2, '7')} – ${cn(x, 7, '7')} – ${cn(x, 0, 'M')}.`, `עוד אין שרשרת של 3 דומיננטות; הכלל: ${iso('V7')} בהפרש קווינטה אל היעד. נסו ${iso(`${cn(x, 9, '7')} – ${cn(x, 2, '7')} – ${cn(x, 7, '7')} – ${cn(x, 0, 'M')}`)}.`);
    },
  },
  {
    id: 'rb-chrom-iiV', step: 30, level: 6, kind: 'vocab', scope: 'phrase', minSlots: 4, Q: ['M', 'm', 'maj7', 'm7', '7', '6', 'm6', 'm7b5'], mode: 'both',
    name: T('ii–Vs down by half steps', 'ii–V יורדים בחצאי טון'),
    card: () => T('ii–V pairs falling by half steps', 'זוגות ii–V שיורדים בחצאי טון'),
    seq: (cs, x) => {
      const pairAt = (i: number) => i + 1 < cs.length && cs[i].q === 'm7' && isDom(cs[i + 1]) && pc(cs[i + 1].root - cs[i].root) === 5;
      for (let i = 0; i + 3 < cs.length; i++) if (pairAt(i) && pairAt(i + 2) && pc(cs[i + 2].root - cs[i].root) === 11) return null;
      return none(`No falling ii–V pair yet; rule: a ii–V, then the ii–V a half step lower. Try ${cn(x, 3, 'm7')} – ${cn(x, 8, '7')} – ${cn(x, 2, 'm7')} – ${cn(x, 7, '7')}.`, `עוד אין זוג ${iso('ii–V')} יורד; הכלל: ${iso('ii–V')}, ואז ה־${iso('ii–V')} חצי טון מתחת. נסו ${iso(`${cn(x, 3, 'm7')} – ${cn(x, 8, '7')} – ${cn(x, 2, 'm7')} – ${cn(x, 7, '7')}`)}.`);
    },
  },
  {
    id: 'rb-tt11', step: 31, level: 8, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', 'maj7', 'm7', '7', '6', 'm6', 'm7b5'], mode: 'both',
    name: T('The melody as the ♯11 of a tritone sub', 'המנגינה כ־♯11 של תחליף טריטון'),
    card: () => T('The melody note is the ♯11 of a tritone-substitute dominant', 'צליל המנגינה הוא ה־♯11 של דומיננטת תחליף טריטון'),
    seq: (cs, x) => {
      for (let i = 0; i + 1 < cs.length; i++) if (isDom(cs[i]) && pc(x.slots[i].m - cs[i].root) === 6 && pc(cs[i + 1].root - cs[i].root) === 11) return null;
      return none(`No ♯11 tritone sub yet; rule: a V7 whose ♯11 is the melody, resolving down a half step. Try ${cn(x, 1, '7')} under ${noteName(x.key + 7, x)}, then ${cn(x, 0, 'M')}.`, `עוד אין תחליף טריטון עם ${iso('♯11')}; הכלל: ${iso('V7')} שה־${iso('♯11')} שלו הוא המנגינה, נפתר חצי טון למטה. נסו ${iso(cn(x, 1, '7'))} מתחת ל־${iso(noteName(x.key + 7, x))}, ואז ${iso(cn(x, 0, 'M'))}.`);
    },
  },
  {
    id: 'rb-constant', step: 32, level: 9, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: ['maj7', 'm7', '7', 'm7b5'], mode: 'both', given: ['k-reharm-18'], params: ['maj7', 'm7', '7', 'm7b5'],
    name: T('Constant structure', 'מבנה קבוע'),
    card: (p) => T(`Constant structure: every chord a ${RB_Q[(p as RbQ) ?? 'maj7'].sym}, any roots`, `מבנה קבוע: כל אקורד ${iso(RB_Q[(p as RbQ) ?? 'maj7'].sym)}, כל שורש`),
    slot: (c, _s, x, i) => {
      const want = (x.param as RbQ) ?? 'maj7';
      return c.q === want ? null : T(`Bar ${bar(x, i)}: ${rbChordName(c, x)}; rule: every chord a ${RB_Q[want].sym}.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(c, x))}; הכלל: כל אקורד ${iso(RB_Q[want].sym)}.`);
    },
    seq: (cs) => (new Set(cs.map((c) => c.root)).size >= Math.min(3, cs.length) ? null : none('Fewer than 3 roots; rule: move the structure to 3 roots or more.', 'פחות מ־3 שורשים; הכלל: להזיז את המבנה ל־3 שורשים לפחות.')),
  },
  {
    id: 'rb-plane', step: 33, level: 9, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: null, mode: 'both', given: ['k-reharm-18'], params: ['maj7-d2', 'm7-d2', 'quartal'],
    name: T('Planing', 'הזזה מקבילה'),
    card: (p) => T(`Planing: the same ${p === 'quartal' ? '4-note quartal stack' : `${String(p ?? 'maj7-d2').split('-')[0]} drop 2`} under every melody note`, `הזזה מקבילה: אותו ${p === 'quartal' ? 'מבנה קוורטות בן 4 צלילים' : `${iso(String(p ?? 'maj7-d2').split('-')[0])} דרופ 2`} מתחת לכל צליל`),
    shape: (ps, _s, x, i, prev) => {
      const v = topDown(ps);
      const want = PLANE_SHAPES[String(x.param ?? 'maj7-d2')];
      const ok = want.some((w) => w.length === v.length && w.every((d, k) => d === v[k]));
      if (ok && (!prev || topDown(prev).join() === v.join())) return null;
      return T(`Bar ${bar(x, i)}: the shape changed; rule: the same ${x.param === 'quartal' ? 'quartal stack' : 'drop 2'} under each note.`, `תיבה ${bar(x, i)}: המבנה השתנה; הכלל: אותו ${x.param === 'quartal' ? 'מבנה קוורטות' : 'דרופ 2'} מתחת לכל צליל.`);
    },
  },
  {
    id: 'rb-colour-fix', step: 34, level: 8, kind: 'role', scope: 'phrase', minSlots: 1, Q: ['maj7', 'm7', '7', '6', 'm6', '7sus4'], mode: 'both', params: [2, 6, 9, 1],
    name: T('One colour for the phrase', 'צבע אחד למשפט'),
    card: (p) => {
      const r = roleName(Number(p ?? 2), Number(p) === 6 || Number(p) === 1 ? '7' : 'maj7');
      return T(`Melody = the ${r.en} of every chord`, `המנגינה = ${r.he} של כל אקורד`);
    },
    slot: (c, s, x, i) => roleIs([Number(x.param ?? 2)], roleName(Number(x.param ?? 2), Number(x.param) === 6 || Number(x.param) === 1 ? '7' : 'maj7'))(c, s, x, i),
  },
  {
    id: 'rb-dimsub', step: 35, level: 6, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', 'maj7', 'm7', '7', '6', 'm6', 'm7b5', 'dim7'], mode: 'both',
    name: T('Diminished for a dominant', 'מוקטן במקום דומיננטה'),
    card: () => T('Replace a V7 by the °7 on its 3rd, 5th, 7th or ♭9', 'החליפו V7 ב־°7 על הטרצה, הקווינטה, הספטימה או ה־♭9 שלו'),
    seq: (cs, x) => {
      for (let i = 0; i < cs.length; i++) {
        const o = x.slots[i].orig;
        if (isDim7Set(cs[i]) && o && (o.q === '7' || o.q === 'M') && corePcs(cs[i]).includes(pc(o.root + 4))) return null;
      }
      return none(`No diminished substitute yet; rule: the °7 on the V7's 3rd. Try ${cn(x, 11, 'dim7')} for ${cn(x, 7, '7')}.`, `עוד אין מוקטן במקום דומיננטה; הכלל: ה־${iso('°7')} על הטרצה של ה־${iso('V7')}. נסו ${iso(cn(x, 11, 'dim7'))} במקום ${iso(cn(x, 7, '7'))}.`);
    },
  },
  {
    id: 'rb-quartal', step: 36, level: 9, kind: 'vocab', scope: 'phrase', minSlots: 1, Q: null, mode: 'both',
    name: T('Quartal chords', 'אקורדי קוורטות'),
    card: () => T('Every chord a stack of 4ths under the melody', 'כל אקורד מבנה קוורטות מתחת למנגינה'),
    shape: (ps, _s, x, i) => {
      const v = [...new Set(ps)].sort((a, b) => a - b);
      const gaps = v.slice(1).map((p, k) => p - v[k]);
      const sixes = gaps.filter((g) => g === 6).length;
      if (gaps.every((g) => g === 5 || g === 6) && sixes <= 1) return null;
      return T(`Bar ${bar(x, i)}: not a stack of 4ths; rule: every voice a 4th apart.`, `תיבה ${bar(x, i)}: לא מבנה קוורטות; הכלל: כל קול בהפרש קוורטה.`);
    },
  },
  {
    id: 'rb-ust', step: 37, level: 8, kind: 'vocab', scope: 'phrase', minSlots: 1, Q: null, mode: 'both',
    name: T('Upper structures', 'מבנים עליונים'),
    card: () => T('A triad over a dominant\'s 3–7 shell; the melody on top of the triad', 'משולש מעל מעטפת 3–7 של דומיננטה; המנגינה בראש המשולש'),
    shape: (ps, _s, x, i) => (readUst(ps) !== null ? null : T(`Bar ${bar(x, i)}: no upper structure; rule: LH the 3rd and 7th, RH a triad of the chord's tensions.`, `תיבה ${bar(x, i)}: אין מבנה עליון; הכלל: ביד שמאל טרצה וספטימה, ביד ימין משולש מהטנשנים.`)),
  },
  {
    id: 'rb-free-mod', step: 38, level: 7, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: ['M', 'm', 'dim', 'maj7', 'm7', '7', 'm7b5'], mode: 'major', inv: true,
    name: T('Free diatonic with one modulation', 'חופשי מהסולם עם מודולציה אחת'),
    card: () => T('Free chords of the key; one modulation to a close key, entered by its V; a final cadence', 'אקורדים חופשיים מהסולם; מודולציה אחת לסולם קרוב, דרך ה־V שלו; קדנצה בסוף'),
    pair: finalCadencePair,
    seq: (cs, x) => freeModFail(cs, x),
  },
  {
    id: 'rb-coltrane', step: 39, level: 9, kind: 'vocab', scope: 'phrase', minSlots: 4, Q: ['M', 'maj7', '6', '7', 'm7'], mode: 'major',
    name: T('Coltrane substitution', 'תחליף קולטריין'),
    card: () => T('Tonics a major 3rd apart, each after its V7', 'טוניקות בהפרש טרצה גדולה, כל אחת אחרי ה־V7 שלה'),
    seq: (cs, x) => {
      const tonicAt: number[] = [];
      cs.forEach((c, i) => {
        if ((c.q === 'M' || c.q === 'maj7' || c.q === '6') && i > 0 && isDom(cs[i - 1]) && pc(c.root - cs[i - 1].root) === 5) tonicAt.push(i);
      });
      for (let k = 0; k + 1 < tonicAt.length; k++) {
        const d = pc(cs[tonicAt[k + 1]].root - cs[tonicAt[k]].root);
        if (d === 4 || d === 8) return null;
      }
      return none(`No Coltrane move yet; rule: V7 – I, then V7 – I a major 3rd away. Try ${cn(x, 7, '7')} – ${cn(x, 0, 'M')} – ${cn(x, 11, '7')} – ${cn(x, 4, 'M')}.`, `עוד אין מהלך קולטריין; הכלל: ${iso('V7 – I')}, ואז ${iso('V7 – I')} בהפרש טרצה גדולה. נסו ${iso(`${cn(x, 7, '7')} – ${cn(x, 0, 'M')} – ${cn(x, 11, '7')} – ${cn(x, 4, 'M')}`)}.`);
    },
  },
  {
    id: 'rb-cycle-tune', step: 40, level: 9, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: ['M', 'm', 'maj7', 'm7', '7', '6', 'm6', 'm7b5'], mode: 'major',
    name: T('A whole tune round the cycle', 'שיר שלם במעגל הקווינטות'),
    card: () => T('Every chord is the dominant of the next, ending on I', 'כל אקורד הוא הדומיננטה של הבא, ובסוף I'),
    pair: (a, b, x, i) => (pc(b.root - a.root) === 5 ? null : T(`Bar ${bar(x, i)}: ${rbChordName(b, x)} is not a 5th below ${rbChordName(a, x)}. Try ${rbChordName({ root: a.root + 5, q: b.q }, x)}.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(b, x))} לא קווינטה מתחת ל־${iso(rbChordName(a, x))}. נסו ${iso(rbChordName({ root: a.root + 5, q: b.q }, x))}.`)),
    seq: (cs, x) => (cs.length && pc(cs[cs.length - 1].root - x.key) === 0 && ['M', 'maj7', '6'].includes(cs[cs.length - 1].q) ? null : { at: cs.length - 1, line: T('The tune does not end on I; rule: the cycle lands on I.', `השיר לא נגמר על ${iso('I')}; הכלל: המעגל נוחת על ${iso('I')}.`) }),
  },
  {
    id: 'rb-negative', step: 41, level: 9, kind: 'vocab', scope: 'cell', minSlots: 1, Q: null, mode: 'major', needsOrig: true,
    name: T('Negative harmony', 'הרמוניה שלילית'),
    card: () => T('Play the reflection of the given chord around the tonic–dominant axis', 'נגנו את השיקוף של האקורד הנתון סביב ציר הטוניקה–דומיננטה'),
    shape: (ps, s, x, i) => {
      const o = s.orig;
      if (!o) return T('No given chord here.', 'אין כאן אקורד נתון.');
      const want = new Set(corePcs(o).map((p) => negPc(p, x.key)));
      const got = new Set(ps.map(pc));
      got.delete(pc(s.m));
      const ok = [...want].every((p) => got.has(p) || p === pc(s.m)) && [...got].every((p) => want.has(p));
      return ok ? null : T(`Bar ${bar(x, i)}: not the reflection of ${rbChordName(o, x)}; rule: each tone mirrored around the axis.`, `תיבה ${bar(x, i)}: זה לא השיקוף של ${iso(rbChordName(o, x))}; הכלל: כל צליל משתקף סביב הציר.`);
    },
  },
  {
    id: 'rb-sight', step: 42, level: 9, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', 'maj7', 'm7', '7', '6', 'm6', 'm7b5', 'dim7'], mode: 'both',
    params: ['rb-backcycle', 'rb-chrom-iiV', 'rb-tt11', 'rb-constant', 'rb-colour-fix', 'rb-dimsub', 'rb-free-mod'],
    name: T('Reharm at sight', 'הרמון מחדש ממבט ראשון'),
    card: (p) => {
      const r = RBR_BY_ID.get(String(p ?? 'rb-backcycle'));
      return T(`At sight, in tempo: ${r?.name.en ?? ''}`, `ממבט ראשון, בטמפו: ${r?.name.he ?? ''}`);
    },
  },
  {
    id: 'rb-chorale', step: 43, level: 9, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: ['M', 'm', 'dim', 'maj7', 'm7', '7', 'm7b5'], mode: 'both', inv: true, waits: 'G-R8: the Bach chorale edition check',
    name: T('Harmonize a chorale', 'הרמון של כוראל'),
    card: () => T('Harmonize a chorale melody in four voices; Bach\'s version after', 'הרמנו מנגינת כוראל בארבעה קולות; הגרסה של באך אחר כך'),
    pair: finalCadencePair,
    seq: (cs, x) => freeModFail(cs, x),
  },
  // ── SPEC-HARMONIZE v0.3 §3.5 / §4.5 (owner 2026-12-15): the 9 new rules, steps 44–52 ──
  {
    id: 'rb-inv6', step: 44, level: 4, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: TRIADS, mode: 'major', inv: true,
    name: T('First inversions', 'היפוך ראשון'),
    card: () => T('I, ii, IV, V, vi; at least two chords with the 3rd in the bass (I/3)', 'I, ‏ii, ‏IV, ‏V, ‏vi; לפחות שני אקורדים עם הטרצה בבס'),
    slot: onlyChords(['I', 'ii', 'IV', 'V', 'vi'], T('I, ii, IV, V, vi', `${iso('I')}, ${iso('ii')}, ${iso('IV')}, ${iso('V')}, ${iso('vi')}`)),
    seq: (cs, x) => {
      const k = cs.filter(isFirstInv).length;
      if (k >= 2) return null;
      const tryC = rbSlashName({ root: x.key + 7, q: 'M', bass: pc(x.key + 11) }, x);
      return none(
        `${k ? 'One chord' : 'No chord'} with the 3rd in the bass yet; rule: at least two. Try ${tryC}.`,
        `${k ? 'רק אקורד אחד' : 'עוד אין אקורד'} עם הטרצה בבס; הכלל: לפחות שניים. נסו ${iso(tryC)}.`,
      );
    },
  },
  {
    id: 'rb-cad64', step: 45, level: 5, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: ['M', 'm', '7'], mode: 'major', inv: true,
    name: T('The cadential 6/4', 'קוורט־סקסט קדנציאלי'),
    card: () => T('End with I6/4 – V – I: I over its 5th, V over the same bass, then I', `סיום ב־${iso('I6/4 – V – I')}: ‏I מעל הקווינטה שלו, ‏V מעל אותו בס, ואז I`),
    slot: onlyChords(['I', 'ii', 'iii', 'IV', 'V', 'V7', 'vi'], T('the chords of the key', 'האקורדים של הסולם')),
    seq: (cs, x) => cad64Fail(cs, x),
  },
  {
    id: 'rb-predom', step: 46, level: 6, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: ['M', 'm', '7', 'm7'], mode: 'major', inv: true,
    name: T('A predominant before V', 'פרה־דומיננטה לפני V'),
    card: () => T('A cadence at each phrase end; its V comes after IV, ii6 or ii6/5', 'קדנצה בסוף כל משפט; לפני ה־V שלה בא IV, ‏ii6 או ii6/5'),
    slot: onlyChords(['I', 'ii', 'ii7', 'iii', 'IV', 'V', 'V7', 'vi'], T('the chords of the key', 'האקורדים של הסולם')),
    pair: (a, b, x, i, cs) => cadencePair(a, b, x, i) ?? predomPair(a, b, x, i, cs),
  },
  {
    id: 'rb-nct', step: 47, level: 5, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', '7'], mode: 'major',
    name: T('Passing and auxiliary notes', 'צלילים עוברים וצלילי עזר'),
    card: () => T('Harmonize the strong notes; any other note outside the chord passes or turns by step', 'הרמנו את הצלילים החזקים; כל צליל אחר מחוץ לאקורד עובר או חוזר בצעד'),
    slot: (c, s, x, i) => onlyChords(['I', 'ii', 'iii', 'IV', 'V', 'V7', 'vi'], T('the chords of the key', 'האקורדים של הסולם'))(c, s, x, i) ?? weakFail(c, s, x, i),
  },
  {
    id: 'rb-dim7', step: 48, level: 7, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', '7', 'm7b5', 'dim', 'dim7'], mode: 'minor', inv: true,
    name: T('The leading-tone diminished 7th', 'ספטאקורד מוקטן על הצליל המוביל'),
    card: () => T('Minor key: vii°7 on the leading tone, resolving to i, at least once', 'מינור: ‏vii°7 על הצליל המוביל, שנפתר ל־i, לפחות פעם אחת'),
    slot: inKeyOr(() => false),
    seq: (cs, x) => {
      for (let i = 0; i + 1 < cs.length; i++) if (isLtDim7(cs[i], x) && pc(cs[i + 1].root - x.key) === 0 && cs[i + 1].q === 'm') return null;
      return none(`No vii°7 into i yet; rule: the °7 on the leading tone, then i. Try ${cn(x, 11, 'dim7')} before ${cn(x, 0, 'm')}.`, `עוד אין ${iso('vii°7')} אל ${iso('i')}; הכלל: ה־${iso('°7')} על הצליל המוביל, ואז ${iso('i')}. נסו ${iso(cn(x, 11, 'dim7'))} לפני ${iso(cn(x, 0, 'm'))}.`);
    },
  },
  {
    id: 'rb-neap', step: 49, level: 7, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', '7', 'm7b5', 'dim', 'dim7'], mode: 'minor', inv: true,
    name: T('The Neapolitan sixth', 'הסקסטה הנפוליטנית'),
    card: () => T('Minor key: ♭II with its 3rd in the bass (N6) before V, at least once', 'מינור: ‏♭II עם הטרצה בבס (N6) לפני V, לפחות פעם אחת'),
    slot: inKeyOr((c, x) => pc(c.root - x.key) === 1 && c.q === 'M'),
    seq: (cs, x) => {
      for (let i = 0; i + 1 < cs.length; i++) if (isN6(cs[i], x) && toDominant(cs, i + 1, x)) return null;
      const n6 = rbSlashName({ root: x.key + 1, q: 'M', bass: pc(x.key + 5) }, x);
      return none(`No N6 before V yet; rule: ♭II with its 3rd in the bass, then V. Try ${n6} before ${cn(x, 7, '7')}.`, `עוד אין ${iso('N6')} לפני ${iso('V')}; הכלל: ${iso('♭II')} עם הטרצה בבס, ואז ${iso('V')}. נסו ${iso(n6)} לפני ${iso(cn(x, 7, '7'))}.`);
    },
  },
  {
    id: 'rb-aug6', step: 50, level: 8, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', '7', 'm7b5', 'dim', 'dim7', 'it6', 'fr6'], mode: 'both', inv: true, params: ['it', 'fr', 'ger'],
    name: T('An augmented sixth', 'סקסטה מוגדלת'),
    card: (p) => {
      const n = AUG6_NAME[String(p ?? 'it')] ?? AUG6_NAME.it;
      return T(`The ${n.en} augmented sixth (♭6 in the bass) before V, at least once`, `הסקסטה המוגדלת ה${n.he} (♭6 בבס) לפני V, לפחות פעם אחת`);
    },
    slot: inKeyOr((c, x) => pc(c.root - x.key) === 8 && (c.q === 'it6' || c.q === 'fr6' || c.q === '7')),
    seq: (cs, x) => {
      const kind = String(x.param ?? 'it');
      for (let i = 0; i + 1 < cs.length; i++) if (isAug6(cs[i], x, kind) && toDominant(cs, i + 1, x)) return null;
      const n = AUG6_NAME[kind] ?? AUG6_NAME.it;
      return none(`No ${n.en} sixth before V yet; rule: the ${n.en} sixth over ♭6, then V. Try it before ${cn(x, 7, x.minor ? '7' : 'M')}.`, `עוד אין סקסטה ${n.he} לפני ${iso('V')}; הכלל: הסקסטה ה${n.he} מעל ${iso('♭6')}, ואז ${iso('V')}. נסו אותה לפני ${iso(cn(x, 7, x.minor ? '7' : 'M'))}.`);
    },
  },
  {
    id: 'rb-satb', step: 51, level: 8, kind: 'vocab', scope: 'phrase', minSlots: 3, Q: ['M', 'm', 'dim', 'maj7', 'm7', '7', 'm7b5'], mode: 'major', inv: true,
    name: T('Four voices with one modulation', 'ארבעה קולות עם מודולציה אחת'),
    card: () => T('Four voices: free chords of the key, one modulation to a close key, a final cadence; no parallel 5ths or 8ves', 'ארבעה קולות: אקורדים חופשיים מהסולם, מודולציה אחת לסולם קרוב, קדנצה בסוף; בלי קווינטות או אוקטבות מקבילות'),
    pair: finalCadencePair,
    seq: (cs, x, played) => freeModFail(cs, x) ?? satbFail(cs, x, played),
  },
  {
    id: 'rb-func-sub', step: 52, level: 4, kind: 'vocab', scope: 'phrase', minSlots: 2, Q: ['M', 'm', 'dim', 'maj7', 'm7', '7', 'm7b5', '6'], mode: 'major', needsOrig: true,
    name: T('Same function, another chord', 'אותה פונקציה, אקורד אחר'),
    card: () => T('Replace at least two given chords by another chord of the same function', 'החליפו לפחות שני אקורדים נתונים באקורד אחר עם אותה פונקציה'),
    slot: (c, s, x, i) => {
      const o = s.orig;
      if (o && sameChord(o, c)) return null;
      const f = funcOf(c, x);
      if (!f) return T(`Bar ${bar(x, i)}: ${rbChordName(c, x)} is outside the key; rule: a chord of the key.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(c, x))} מחוץ לסולם; הכלל: אקורד מהסולם.`);
      const of = o ? funcOf(o, x) : null;
      if (of && of !== f)
        return T(`Bar ${bar(x, i)}: ${rbChordName(c, x)} is ${FUNC_NAME[f].en}; the given ${rbChordName(o!, x)} is ${FUNC_NAME[of].en}; rule: the same function.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(c, x))} הוא ${FUNC_NAME[f].he}; ה־${iso(rbChordName(o!, x))} הנתון הוא ${FUNC_NAME[of].he}; הכלל: אותה פונקציה.`);
      return null;
    },
    seq: (cs, x) => {
      const k = cs.filter((c, i) => replacedAt(c, x, i)).length;
      if (k >= 2) return null;
      const at = x.slots.findIndex((s, i) => s.orig && funcOf(s.orig, x) && !replacedAt(cs[i], x, i));
      const o = at >= 0 ? x.slots[at].orig! : { root: x.key, q: 'M' as RbQ };
      const alt = FUNC_SUBS[rbNumeral(o, x) ?? 'I']?.map((d): RbChord => ({ root: pc(x.key + d[0]), q: d[1], bass: pc(x.key + d[0]) })).find((c) => rbCarries(c.root, c.q, x.slots[Math.max(0, at)].m));
      const tryL = alt ? ` Try ${rbChordName(alt, x)} for ${rbChordName(o, x)}.` : '';
      const tryH = alt ? ` נסו ${iso(rbChordName(alt, x))} במקום ${iso(rbChordName(o, x))}.` : '';
      return none(`${k ? 'One given chord' : 'No given chord'} replaced yet; rule: at least two.${tryL}`, `${k ? 'רק אקורד נתון אחד הוחלף' : 'עוד לא הוחלף אקורד נתון'}; הכלל: לפחות שניים.${tryH}`, Math.max(0, at));
    },
  },
];
export const RBR_BY_ID: ReadonlyMap<string, RbRule> = new Map(RBR_RULES.map((r) => [r.id, r]));

/**
 * SPEC-HARMONIZE v0.3 §5.3 (owner 2026-12-15): the teaching order inside each level, per track — rule ids and the moved
 * steps (their own ids), read left to right. It breaks ties inside a level only: the offer gate, the level and the pass
 * rules are untouched. A shared rule is in both lists and is served once (TRACKS §2 S).
 */
export const RBR_ORDER: Readonly<Record<'classical' | 'jazz', readonly string[]>> = {
  classical: [
    'rb-root', 'rb-third', 'rb-fifth', 'k-ctone-1', 'rb-135', 'rb-I-V', 'rb-I-IV-V', 'rb-cadence', 'rb-diatonic', 'rb-inv6',
    'rb-v7-inv', 'rb-cad64', 'rb-nct', 'rb-predom', 'rb-minor',
    'rb-per-note', 'rb-bass-step', 'rb-pedal', 'rb-dim7', 'rb-secdom-all', 'rb-free-mod', 'rb-mi', 'rb-neap',
    'rb-aug6', 'rb-satb', 'rb-chorale',
  ],
  jazz: [
    'rb-root', 'rb-third', 'rb-fifth', 'k-ctone-1', 'rb-135', 'rb-I-V', 'rb-seventh', 'rb-I-IV-V', 'rb-cadence',
    'k-ctone-2', 'rb-1357', 'rb-diatonic', 'rb-inv6', 'rb-func-sub',
    'rb-sixth', 'rb-ninth', 'rb-rotate', 'rb-secdom', 'rb-iiV', 'rb-v7-inv', 'rb-pdim',
    'rb-eleven', 'k-ctone-3', 'rb-tritone', 'rb-backcycle', 'rb-chrom-iiV', 'rb-dimsub', 'k-reharm-23', 'k-reharm-4',
    'k-ctone-4', 'rb-colour13', 'rb-mi', 'rb-pedal', 'k-ctone-6', 'rb-bass-chrom', 'k-theory-5', 'rb-cliche', 'k-reharm-24',
    'rb-colour-fix', 'rb-tt11', 'rb-ust', 'k-reharm-16', 'k-ctone-5', 'k-ctone-7', 'k-tune-7', 'k-tune-8', 'k-tune-9', 'k-tune-10',
    'k-reharm-18', 'rb-constant', 'rb-plane', 'rb-quartal', 'rb-cycle-tune', 'rb-coltrane', 'rb-negative', 'rb-sight',
  ],
};
/** A Harmony · reharm step id in RBR_ORDER's terms (k-rbr-N → its rule id; a moved step keeps its own id). */
const orderKey = (stepId: string): string => rbrOfStep(stepId)?.id ?? stepId;
/**
 * The teaching-order rank of a step for the learner's tracks (the first track that lists it wins, so a two-track learner
 * gets both lists and a shared step once); Infinity = not in the lists (sorted after, in its old order).
 */
export function rbrOrderRank(stepId: string, tracks: readonly ('classical' | 'jazz')[]): number {
  const k = orderKey(stepId);
  let best = Infinity;
  for (const t of tracks) {
    const i = RBR_ORDER[t].indexOf(k);
    if (i >= 0) best = Math.min(best, i);
  }
  return best;
}
/** Sort Harmony · reharm step ids by level first (`levelOf`), then by RBR_ORDER for the tracks (a stable tie-break). */
export function rbrTeachingOrder(ids: readonly string[], tracks: readonly ('classical' | 'jazz')[], levelOf: (id: string) => number): string[] {
  return ids.map((id, i) => ({ id, i, L: levelOf(id), r: rbrOrderRank(id, tracks) })).sort((a, b) => a.L - b.L || a.r - b.r || a.i - b.i).map((x) => x.id);
}
export const rbrStepId = (r: Pick<RbRule, 'step'>): string => `k-rbr-${r.step}`;
export const rbrOfStep = (stepId: string): RbRule | undefined => {
  const head = 'k-rbr-';
  if (!stepId.startsWith(head)) return undefined;
  const n = Number(stepId.slice(head.length));
  return Number.isInteger(n) && n >= 1 ? RBR_RULES[n - 1] : undefined;
};

// ───────────────────────────── shape helpers ─────────────────────────────

/** Intervals from the top voice down (the planing fingerprint). */
const topDown = (ps: number[]): number[] => {
  const v = [...new Set(ps)].sort((a, b) => b - a);
  return v.slice(1).map((p) => v[0] - p);
};
/** Drop 2 voicings of a 4-note quality, every inversion, as top-down vectors. */
function drop2Vectors(q: RbQ): number[][] {
  const ints = RB_Q[q].ints;
  const out: number[][] = [];
  for (let inv = 0; inv < 4; inv++) {
    const close = [0, 1, 2, 3].map((k) => ints[(inv + k) % 4] + (inv + k >= 4 ? 12 : 0));
    const v = [close[0], close[1], close[3], close[2] - 12].sort((a, b) => a - b); // the 2nd voice from the top dropped
    out.push(topDown(v));
  }
  return out;
}
const PLANE_SHAPES: Record<string, number[][]> = { 'maj7-d2': drop2Vectors('maj7'), 'm7-d2': drop2Vectors('m7'), quartal: [[5, 10, 15]] };

/** Negative harmony: pc → 2T + 7 − pc (the axis between the tonic and the dominant). */
export const negPc = (p: number, key: number): number => pc(2 * key + 7 - p);

/** The last two slots are V – I in the key (rb-free-mod, rb-chorale), checked as a pair so the solver prunes. */
function finalCadencePair(a: RbChord, b: RbChord, x: RbCtx, i: number): T2 | null {
  if (i !== x.slots.length - 1) return null;
  const ok = pc(b.root - x.key) === 0 && rbDiatonic(b, x) && pc(a.root - x.key) === 7 && (a.q === '7' || a.q === 'M');
  return ok ? null : T('No final cadence; rule: end with V – I in the key.', `אין קדנצה בסוף; הכלל: לסיים ב־${iso('V – I')} בסולם.`);
}
/** rb-free-mod: each chord diatonic to the key or to one close key (entered by its V), and a final cadence in the key. */
function freeModFail(cs: RbChord[], x: RbCtx): RbSeqFail | null {
  const home = { key: x.key, minor: !!x.minor };
  const close = [7, 5, 9, 2, 4].map((d) => ({ key: pc(x.key + d), minor: d === 9 || d === 2 || d === 4 }));
  let other: { key: number; minor: boolean } | null = null;
  for (let i = 0; i < cs.length; i++) {
    if (rbDiatonic(cs[i], home)) continue;
    const k: { key: number; minor: boolean } | undefined = other && rbDiatonic(cs[i], other) ? other : close.find((c) => rbDiatonic(cs[i], c) && (other === null || c.key === other.key));
    if (!k) return { at: i, line: T(`Bar ${bar(x, i)}: ${rbChordName(cs[i], x)} is in no close key; rule: the key or one close key.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(cs[i], x))} לא בסולם קרוב; הכלל: הסולם או סולם קרוב אחד.`) };
    if (!other) {
      // entered by its V: this chord is the close key's V (7) or follows it
      const isV = pc(cs[i].root - k.key) === 7 && (cs[i].q === '7' || cs[i].q === 'M');
      if (!isV) return { at: i, line: T(`Bar ${bar(x, i)}: the new key starts without its V. Try ${rbChordName({ root: k.key + 7, q: '7' }, x)} first.`, `תיבה ${bar(x, i)}: הסולם החדש מתחיל בלי ה־${iso('V')} שלו. נסו קודם ${iso(rbChordName({ root: k.key + 7, q: '7' }, x))}.`) };
      other = k;
    }
  }
  const n = cs.length;
  const lastIsTonic = n > 0 && pc(cs[n - 1].root - x.key) === 0 && rbDiatonic(cs[n - 1], home);
  const beforeIsDom = n > 1 && pc(cs[n - 2].root - x.key) === 7 && (cs[n - 2].q === '7' || cs[n - 2].q === 'M');
  if (!lastIsTonic || !beforeIsDom) return { at: n - 1, line: T('No final cadence; rule: end with V – I in the key.', `אין קדנצה בסוף; הכלל: לסיים ב־${iso('V – I')} בסולם.`) };
  return null;
}

// ───────────────────────────── grading ─────────────────────────────

export interface RbGrade {
  slots: RbSlotVerdict[];
  /** The relation failure, if any (after every slot passed its own checks). */
  seq: RbSeqFail | null;
  clean: boolean;
  /** The first line to show (worst first: a slot miss, else the relation), or the clean line. */
  line: T2;
  /** Slots that keep the rule (no discouraging zero: the take names what held). */
  kept: number;
}
const RB_LINE_EMPTY = (x: RbCtx, i: number) => T(`Bar ${bar(x, i)}: no chord. Play a chord under ${noteName(x.slots[i].m, x)}.`, `תיבה ${bar(x, i)}: אין אקורד. נגנו אקורד מתחת ל־${iso(noteName(x.slots[i].m, x))}.`);

/** The base check + the rule's own check on one slot. `prev` = the slot before's voicing (shape rules). */
function gradeSlot(rule: RbRule, x: RbCtx, i: number, played: number[], prev: number[] | null): RbSlotVerdict {
  const s = x.slots[i];
  const ps = [...new Set(played)].sort((a, b) => a - b);
  if (!ps.length) return { ok: false, miss: 'empty', read: null, line: RB_LINE_EMPTY(x, i) };
  const own = new Set(ps.map(pc));
  if (own.size < 3)
    return { ok: false, miss: 'incomplete', read: null, line: T(`Bar ${bar(x, i)}: only ${own.size === 1 ? 'one note' : 'two notes'} sounded. Play the whole chord.`, `תיבה ${bar(x, i)}: ${own.size === 1 ? 'נשמע רק צליל אחד' : 'נשמעו רק שני צלילים'}. נגנו את כל האקורד.`) };
  if (x.top && pc(ps[ps.length - 1]) !== pc(s.m))
    return { ok: false, miss: 'top', read: null, line: T(`Bar ${bar(x, i)}: the melody ${noteName(s.m, x)} wasn't on top. Put it in the top voice.`, `תיבה ${bar(x, i)}: ה־${iso(noteName(s.m, x))} של המנגינה לא היה למעלה. שימו אותו בקול העליון.`) };
  if (x.top && !own.has(pc(s.m)))
    return { ok: false, miss: 'top', read: null, line: T(`Bar ${bar(x, i)}: the melody ${noteName(s.m, x)} didn't sound. Play it on top.`, `תיבה ${bar(x, i)}: ה־${iso(noteName(s.m, x))} של המנגינה לא נשמע. נגנו אותו למעלה.`) };
  if (rule.Q && s.also?.length) {
    const any = readRuleChord(ps, RB_ALL, x.top ? [] : [s.m]);
    const clash = any ? s.also.find((p) => !rbCarries(any.root, any.q, p)) : undefined;
    if (any && clash !== undefined) return { ok: false, miss: 'avoid', read: any, line: T(`Bar ${bar(x, i)}: ${noteName(clash, x)} later in the bar clashes with ${rbChordName(any, x)}. Pick a chord that holds it.`, `תיבה ${bar(x, i)}: ${iso(noteName(clash, x))} בהמשך התיבה מתנגש עם ${iso(rbChordName(any, x))}. בחרו אקורד שמחזיק אותו.`) };
  }
  if (!rule.Q) {
    const l = rule.shape!(ps, s, x, i, prev);
    return l ? { ok: false, miss: 'shape', read: null, line: l } : { ok: true, read: null };
  }
  const extra = [...(x.top ? [] : [s.m]), ...(s.also ?? [])];
  let c = readRuleChord(ps, rule.Q, extra);
  if (!c && rule.overBass && ps.length > 3) {
    const up = readRuleChord(ps.slice(1), rule.Q, extra);
    if (up) c = { ...up, bass: pc(ps[0]) };
  }
  if (!c) {
    const any = readRuleChord(ps, RB_ALL);
    if (any && rule.Q.includes(any.q) && !rbCarries(any.root, any.q, s.m)) {
      const name = rbChordName(any, x);
      const soft = ['M', 'm'].includes(any.q) && rbCarries(any.root, any.q === 'M' ? 'maj7' : 'm7', s.m);
      return {
        ok: false,
        miss: 'avoid',
        read: any,
        line: soft
          ? T(`Bar ${bar(x, i)}: ${noteName(s.m, x)} is not in ${name}. Pick a chord that holds ${noteName(s.m, x)}.`, `תיבה ${bar(x, i)}: ${iso(noteName(s.m, x))} לא נמצא ב־${iso(name)}. בחרו אקורד שמחזיק את ${iso(noteName(s.m, x))}.`)
          : T(`Bar ${bar(x, i)}: ${noteName(s.m, x)} over ${name} is an avoid note. Pick a chord that holds ${noteName(s.m, x)}.`, `תיבה ${bar(x, i)}: ${iso(noteName(s.m, x))} מעל ${iso(name)} הוא צליל להימנע ממנו. בחרו אקורד שמחזיק את ${iso(noteName(s.m, x))}.`),
      };
    }
    if (any) {
      const tryC = suggest(rule, x, i);
      return { ok: false, miss: 'quality', read: any, line: withTry(T(`Bar ${bar(x, i)}: ${rbChordName(any, x)} isn't allowed here; rule: ${rule.card(x.param).en.toLowerCase()}.`, `תיבה ${bar(x, i)}: ${iso(rbChordName(any, x))} לא מותר כאן; הכלל: ${rule.card(x.param).he}.`), tryC, x) };
    }
    return { ok: false, miss: 'unknown', read: null, line: T(`Bar ${bar(x, i)}: not a chord the app can read here. Play a chord the rule allows.`, `תיבה ${bar(x, i)}: לא אקורד שאפשר לזהות כאן. נגנו אקורד שהכלל מתיר.`) };
  }
  if (!rbCarries(c.root, c.q, s.m)) {
    return { ok: false, miss: 'avoid', read: c, line: T(`Bar ${bar(x, i)}: ${noteName(s.m, x)} over ${rbChordName(c, x)} is an avoid note. Pick a chord that holds ${noteName(s.m, x)}.`, `תיבה ${bar(x, i)}: ${iso(noteName(s.m, x))} מעל ${iso(rbChordName(c, x))} הוא צליל להימנע ממנו. בחרו אקורד שמחזיק את ${iso(noteName(s.m, x))}.`) };
  }
  const own2 = rule.slot?.(c, s, x, i) ?? null;
  if (own2) return { ok: false, miss: 'role', read: c, line: withTry(own2, suggest(rule, x, i), x) };
  return { ok: true, read: c };
}
const withTry = (l: T2, c: RbChord | null, x: RbCtx): T2 => (c && !/Try /.test(l.en) ? T(`${l.en} Try ${rbChordName(c, x)}.`, `${l.he} נסו ${iso(rbChordName(c, x))}.`) : l);

/** A chord for slot i that keeps the rule's slot checks (the "Try" of a miss): diatonic first, then the tune's own chord. */
export function suggest(rule: RbRule, x: RbCtx, i: number): RbChord | null {
  const cs = candidatesAt(rule, x, i);
  return cs[0] ?? null;
}

/** Every chord (root, q, bass) that passes slot i's base and own checks, best first. */
function candidatesAt(rule: RbRule, x: RbCtx, i: number): RbChord[] {
  if (!rule.Q) return [];
  const s = x.slots[i];
  const out: { c: RbChord; score: number }[] = [];
  for (const q of rule.Q)
    for (let r = 0; r < 12; r++) {
      if (!rbCarries(r, q, s.m) || (s.also ?? []).some((a) => !rbCarries(r, q, a))) continue;
      const basses = rule.overBass ? [...new Set([...corePcs({ root: r, q }), pc(x.key), pc(x.key + 7)])] : rule.inv ? corePcs({ root: r, q }) : [r];
      for (const b of basses) {
        const c: RbChord = { root: r, q, bass: b };
        if (rule.slot?.(c, s, x, i)) continue;
        const o = s.orig;
        const score = (rbDiatonic(c, x) ? 0 : 4) + (o && sameChord(o, c) ? -2 : 0) + (b === r ? 0 : 1) + RB_Q[q].ints.length * 0.1 + (pc(r - x.key) === 0 ? -0.5 : 0);
        out.push({ c, score });
      }
    }
  return out.sort((a, b) => a.score - b.score).map((o) => o.c);
}

/** Grade a take: one played cluster per slot (pitches, MIDI). */
export function gradeRule(rule: RbRule, x: RbCtx, played: number[][]): RbGrade {
  if (rule.id === 'rb-sight') {
    const inner = RBR_BY_ID.get(String(x.param ?? 'rb-backcycle'));
    if (inner && inner.id !== 'rb-sight') return gradeRule(inner, { ...x, param: undefined }, played);
  }
  const slots: RbSlotVerdict[] = x.slots.map((_, i) => gradeSlot(rule, x, i, played[i] ?? [], i > 0 ? played[i - 1] ?? null : null));
  let pairFail: RbSeqFail | null = null;
  const cs = slots.map((s) => s.read);
  if (rule.pair && slots.every((s) => s.ok))
    for (let i = 1; i < cs.length; i++) {
      const l = rule.pair(cs[i - 1]!, cs[i]!, x, i, cs as RbChord[]);
      if (l) {
        pairFail = { at: i, line: l };
        break;
      }
    }
  const seq = pairFail ?? (rule.seq && slots.every((s) => s.ok) ? rule.seq(cs as RbChord[], x, played) : null);
  const badAt = slots.findIndex((s) => !s.ok);
  const kept = slots.filter((s) => s.ok).length;
  const clean = badAt < 0 && !seq;
  const n = x.slots.length;
  const line = badAt >= 0 ? slots[badAt].line! : seq ? seq.line : n > 1 ? T(`All ${n} chords keep the rule.`, `כל ${n} האקורדים שומרים על הכלל.`) : T('The chord keeps the rule.', 'האקורד שומר על הכלל.');
  return { slots, seq, clean, line, kept };
}

// ───────────────────────────── the solver ─────────────────────────────

/** A voicing of a chord under (or with) the melody: bass in the octave from 36, the other tones close below the melody
 *  (from Level 4 the melody on top), or above the bass when the app plays the melody. */
export function voiceChord(c: RbChord, m: number, top: boolean): number[] {
  const bass = 36 + pc(c.bass - 36);
  const tones = corePcs(c).filter((p) => p !== c.bass || corePcs(c).length === 3);
  if (top) {
    const upper = tones.filter((p) => p !== pc(m)).map((p) => m - 1 - pc(m - 1 - p));
    return [...new Set([bass, ...upper, m])].sort((a, b) => a - b);
  }
  const upper = tones.map((p) => 53 + pc(p - 53));
  return [...new Set([bass, ...upper])].sort((a, b) => a - b);
}

const NODE_BUDGET = 60000;
/** What a sequence check that never reads the voicings is handed in their place. */
const NO_VOICES: number[][] = [];
const rot = <X>(xs: X[]): X[] => (xs.length > 1 ? [...xs.slice(1), xs[0]] : xs);
/**
 * One valid answer as voicings, or null (the material's solvability filter). Depth-first over each slot's candidates
 * with the rule's pair check; existence rules are reached by planting their pattern first (`plants`).
 */
export function solveRule(rule0: RbRule, x0: RbCtx, opt: { alt?: boolean } = {}): number[][] | null {
  let rule = rule0;
  let x = x0;
  if (rule.id === 'rb-sight') {
    const inner = RBR_BY_ID.get(String(x.param ?? 'rb-backcycle'));
    if (!inner || inner.id === 'rb-sight') return null;
    rule = inner;
    x = { ...x, param: inner.params?.[0] };
  }
  if (!rule.Q) return solveShape(rule, x);
  if (rule.id === 'rb-cliche') return solveCliche(x, !!opt.alt);
  const n = x.slots.length;
  // `alt`: the candidates from the other end (a second, different valid answer: tests, the masher sim)
  // rb-satb: four voices hold a 7th chord only when the melody is one of its tones (no room for a tension)
  const fits = (c: RbChord, i: number) => rule.id !== 'rb-satb' || RB_Q[c.q].ints.length < 4 || corePcs(c).includes(pc(x.slots[i].m));
  const cands = x.slots.map((_, i) => (opt.alt ? rot(candidatesAt(rule, x, i)) : candidatesAt(rule, x, i)).filter((c) => fits(c, i)).slice(0, rule.pair ? 400 : 40));
  if (cands.some((c) => !c.length)) return null;
  // the voicings a chord sequence is checked and answered with: rb-satb voices four parts (a bounded number of tries)
  let satbTries = 0;
  const voicesOf = (cs: RbChord[]): number[][] | null =>
    rule.id === 'rb-satb' ? (++satbTries > 40 || freeModFail(cs, x) ? null : satbVoices(cs, x)) : cs.map((c, k) => voiceChord(c, x.slots[k].m, x.top));
  let answer: number[][] | null = null;
  // a pair check that reads only (a, b, x, i) (a declared arity under 5: no `cs`) is the same answer whichever path reached
  // `a`, so it is asked once per (slot, previous candidate, candidate): the search revisits a pair thousands of times, and a
  // failing check builds its message lines each time (the verdict is all the search reads)
  const pairPure = !!rule.pair && rule.pair.length < 5;
  const seqBlind = !!rule.seq && rule.seq.length < 3 && rule.id !== 'rb-satb';
  const tryWith = (forced: Map<number, RbChord>): RbChord[] | null => {
    let nodes = 0;
    const pick: RbChord[] = [];
    const pickAt: number[] = [];
    const lists: RbChord[][] = [];
    const listOf = (i: number): RbChord[] => (lists[i] ??= forced.has(i) ? [forced.get(i)!] : cands[i]);
    const seen: Int8Array[] = [];
    /** The pair verdicts of slot i (1 = it holds, 2 = it is refused; 0 = not asked yet), by the candidates' places in their lists. */
    const tableOf = (i: number): Int8Array => (seen[i] ??= new Int8Array(listOf(i - 1).length * listOf(i).length));
    const dfs = (i: number): boolean => {
      if (++nodes > NODE_BUDGET) return false;
      if (i === n) {
        // a sequence check that does not read the voicings (a declared arity under 3) is asked first: a failing leaf then
        // voices nothing (rb-satb keeps its order: its voicing is counted)
        if (seqBlind && rule.seq!(pick, x, NO_VOICES)) return false;
        const vs = voicesOf(pick);
        if (!vs || (rule.seq && !seqBlind && rule.seq(pick, x, vs))) return false;
        answer = vs;
        return true;
      }
      const list = listOf(i);
      const tab = i > 0 && pairPure ? tableOf(i) : null;
      const row = tab ? pickAt[i - 1] * list.length : 0;
      for (let ci = 0; ci < list.length; ci++) {
        const c = list[ci];
        if (i > 0 && rule.pair) {
          if (tab) {
            let v = tab[row + ci];
            if (!v) tab[row + ci] = v = rule.pair(pick[i - 1], c, x, i, pick) ? 2 : 1;
            if (v === 2) continue;
          } else if (rule.pair(pick[i - 1], c, x, i, pick)) continue;
        }
        pick[i] = c;
        pickAt[i] = ci;
        if (dfs(i + 1)) return true;
      }
      pick.length = i;
      return false;
    };
    return dfs(0) ? pick.slice() : null;
  };
  for (const forced of plants(rule, x, cands)) {
    const got = tryWith(forced) ? (answer as number[][] | null) : null;
    if (got) return got;
  }
  return null;
}

/** The forced chords that make an existence rule true (none = a plain search), tried in order. */
function* plants(rule: RbRule, x: RbCtx, cands: RbChord[][]): Generator<Map<number, RbChord>> {
  const n = x.slots.length;
  const holds = (i: number, c: Omit<RbChord, 'bass'>): RbChord | null => (i < n && rbCarries(c.root, c.q, x.slots[i].m) ? { ...c, root: pc(c.root), bass: pc(c.root) } : null);
  const M = (...xs: [number, RbChord | null][]) => (xs.every(([, c]) => c) ? new Map(xs as [number, RbChord][]) : null);
  const tonicish = (i: number) => cands[i].filter((c) => !isDom(c));
  /** A forced chord with its own bass that keeps slot i's base and own checks (melody, strong notes, the rule's slot). */
  const okAt = (i: number, c0: RbChord): RbChord | null => {
    if (i < 0 || i >= n) return null;
    const c = { ...c0, root: pc(c0.root), bass: pc(c0.bass) };
    const s = x.slots[i];
    if (!rbCarries(c.root, c.q, s.m) || (s.also ?? []).some((a) => !rbCarries(c.root, c.q, a))) return null;
    return rule.slot?.(c, s, x, i) ? null : c;
  };
  let any = false;
  const out: Map<number, RbChord>[] = [];
  switch (rule.id) {
    case 'rb-secdom':
      for (let i = 0; i + 1 < n; i++)
        for (const t of cands[i + 1].filter((c) => rbDiatonic(c, x) && pc(c.root - x.key) !== 0 && !isDom(c))) {
          const m = M([i, holds(i, { root: t.root + 7, q: '7' })], [i + 1, t]);
          if (m) out.push(m);
        }
      break;
    case 'rb-iiV':
      for (let i = 0; i + 2 < n; i++)
        for (const t of tonicish(i + 2))
          for (const iiq of ['m7', 'm7b5'] as RbQ[]) {
            const m = M([i, holds(i, { root: t.root + 2, q: iiq })], [i + 1, holds(i + 1, { root: t.root + 7, q: '7' })], [i + 2, t]);
            if (m) out.push(m);
          }
      break;
    case 'rb-tritone':
      for (let i = 0; i + 1 < n; i++) {
        const o = x.slots[i].orig;
        if (!o) continue;
        const nextRoot = pc(o.root + 5);
        for (const t of cands[i + 1].filter((c) => c.root === nextRoot)) {
          const m = M([i, holds(i, { root: o.root + 6, q: '7' })], [i + 1, t]);
          if (m) out.push(m);
        }
      }
      break;
    case 'rb-tt11':
      for (let i = 0; i + 1 < n; i++) {
        const sub = holds(i, { root: x.slots[i].m - 6, q: '7' });
        if (!sub) continue;
        for (const t of cands[i + 1].filter((c) => c.root === pc(sub.root - 1))) {
          const m = M([i, sub], [i + 1, t]);
          if (m) out.push(m);
        }
      }
      break;
    case 'rb-mi':
      for (let i = 0; i < n; i++)
        for (const c of cands[i].filter((c) => parallelMinorHas(c, x.key) && !majorHas(c, x.key))) out.push(new Map([[i, c]]));
      break;
    case 'rb-pdim':
      for (let i = 1; i + 1 < n; i++)
        for (const a of cands[i - 1])
          for (const r of [a.root + 1, a.root + 4, a.root + 7, a.root + 10]) {
            const d = holds(i, { root: r, q: 'dim7' });
            const t = cands[i + 1].find((c) => c.root === pc(a.root + 2));
            const m = d && t ? M([i - 1, a], [i, d], [i + 1, t]) : null;
            if (m) out.push(m);
          }
      break;
    case 'rb-dimsub':
      for (let i = 0; i < n; i++) {
        const o = x.slots[i].orig;
        if (!o || !(o.q === '7' || o.q === 'M')) continue;
        for (const r of [0, 3, 6, 9].map((k) => o.root + 4 + k)) {
          const d = holds(i, { root: r, q: 'dim7' });
          if (d) out.push(new Map([[i, d]]));
        }
      }
      break;
    case 'rb-backcycle':
      for (let i = 0; i + 3 < n; i++)
        for (const t of tonicish(i + 3)) {
          const m = M([i, holds(i, { root: t.root + 7 * 3, q: '7' })], [i + 1, holds(i + 1, { root: t.root + 14, q: '7' })], [i + 2, holds(i + 2, { root: t.root + 7, q: '7' })], [i + 3, t]);
          if (m) out.push(m);
        }
      break;
    case 'rb-chrom-iiV':
      for (let i = 0; i + 3 < n; i++)
        for (let X = 0; X < 12; X++) {
          const m = M([i, holds(i, { root: X, q: 'm7' })], [i + 1, holds(i + 1, { root: X + 5, q: '7' })], [i + 2, holds(i + 2, { root: X - 1, q: 'm7' })], [i + 3, holds(i + 3, { root: X + 4, q: '7' })]);
          if (m) out.push(m);
        }
      break;
    case 'rb-coltrane':
      for (let i = 0; i + 3 < n; i++)
        for (let T0 = 0; T0 < 12; T0++)
          for (const d of [4, 8])
            for (const tq of ['maj7', 'M', '6'] as RbQ[]) {
              const m = M([i, holds(i, { root: T0 + 7, q: '7' })], [i + 1, holds(i + 1, { root: T0, q: tq })], [i + 2, holds(i + 2, { root: T0 + d + 7, q: '7' })], [i + 3, holds(i + 3, { root: T0 + d, q: tq })]);
              if (m) out.push(m);
            }
      break;
    // SPEC-HARMONIZE §3.5 / §4.5: the new existence rules plant their pattern
    case 'rb-inv6': {
      const fi = cands.map((cs) => cs.filter(isFirstInv));
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (fi[i].length && fi[j].length) out.push(new Map([[i, fi[i][0]], [j, fi[j][0]]]));
      break;
    }
    case 'rb-cad64': {
      const e = x.slots.findIndex((s) => s.bar === x.slots[n - 1].bar);
      if (e < 2) break;
      for (const vq of ['7', 'M'] as RbQ[]) {
        const xs: [number, RbChord | null][] = [
          [e - 2, okAt(e - 2, { root: x.key, q: 'M', bass: x.key + 7 })],
          [e - 1, okAt(e - 1, { root: x.key + 7, q: vq, bass: x.key + 7 })],
          ...Array.from({ length: n - e }, (_, k): [number, RbChord | null] => [e + k, okAt(e + k, { root: x.key, q: 'M', bass: x.key })]),
        ];
        const m = M(...xs);
        if (m) out.push(m);
      }
      break;
    }
    case 'rb-dim7':
      for (let i = 0; i + 1 < n; i++) {
        const d = okAt(i, { root: x.key - 1, q: 'dim7', bass: x.key - 1 });
        const t = cands[i + 1].find((c) => c.root === pc(x.key) && c.q === 'm');
        const m = d && t ? M([i, d], [i + 1, t]) : null;
        if (m) out.push(m);
      }
      break;
    case 'rb-neap':
    case 'rb-aug6':
      for (let i = 0; i + 1 < n; i++) {
        const c = okAt(i, rule.id === 'rb-neap' ? { root: x.key + 1, q: 'M', bass: x.key + 5 } : aug6Chord(x, String(x.param ?? 'it')));
        const v = cands[i + 1].find((c2) => isVOf(c2, x));
        const m = c && v ? M([i, c], [i + 1, v]) : null;
        if (m) out.push(m);
      }
      break;
    case 'rb-func-sub': {
      const alt = cands.map((cs, i) => cs.filter((c) => replacedAt(c, x, i)));
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (alt[i].length && alt[j].length) out.push(new Map([[i, alt[i][0]], [j, alt[j][0]]]));
      break;
    }
    default:
      any = true;
  }
  if (any) {
    yield new Map();
    return;
  }
  // a planted pattern near the end of the phrase first (the cadence shape), then the rest
  for (const m of out.reverse().slice(0, 200)) yield m;
}

/** Shape rules: the voicing built down from each melody note (quartal, planing, upper structure, the reflection). */
function solveShape(rule: RbRule, x: RbCtx): number[][] | null {
  const out: number[][] = [];
  for (const s of x.slots) {
    const m = x.top ? s.m : s.m;
    if (rule.id === 'rb-quartal') out.push([m - 15, m - 10, m - 5, m]);
    else if (rule.id === 'rb-plane') {
      const v = PLANE_SHAPES[String(x.param ?? 'maj7-d2')][0];
      out.push([m, ...v.map((d) => m - d)].sort((a, b) => a - b));
    } else if (rule.id === 'rb-ust') {
      // the melody as the top of a II triad (9, ♯11, 13) over the dominant a whole step below the triad's root
      const tri = [m - 7, m - 3, m]; // a major triad with m as its 5th
      const R = pc(tri[0] - 2);
      const shellLo = 40 + pc(R + 4 - 40);
      const shell = [shellLo, shellLo + 6];
      if (shell[1] >= tri[0]) return null;
      out.push([...shell, ...tri]);
    } else if (rule.id === 'rb-negative') {
      const o = s.orig;
      if (!o) return null;
      const want = [...new Set(corePcs(o).map((p) => negPc(p, x.key)))];
      const v = want.filter((p) => p !== pc(m)).map((p) => m - 1 - pc(m - 1 - p));
      out.push([...v, m].sort((a, b) => a - b));
    } else return null;
  }
  const g = gradeRule(rule, x, out);
  return g.clean ? out : null;
}

/** The line cliché on a held melody note: minor (the root falls in the bass under the held tones: m, m(maj7), m7, m6)
 *  or major (the 5th rises in an inner voice: M, +, 6, 7). The melody is one of the held tones. */
function solveCliche(x: RbCtx, alt = false): number[][] | null {
  const n = x.slots.length;
  if (n < 3 || n > 4 || x.slots.some((s) => pc(s.m) !== pc(x.slots[0].m))) return null;
  const m = x.slots[0].m;
  const below = (p: number) => m - 1 - pc(m - 1 - p);
  for (let r0 = 0; r0 < 12; r0++) {
    const r = alt ? 11 - r0 : r0;
    // minor: held r, ♭3, 5 above; the bass r, r−1, r−2, r−3
    if ([0, 3, 7].map((i) => pc(r + i)).includes(pc(m))) {
      const held = [0, 3, 7].map((i) => pc(r + i)).filter((p) => p !== pc(m)).map(below);
      const b0 = Math.min(...held) - 1 - pc(Math.min(...held) - 1 - r);
      const vs = Array.from({ length: n }, (_, k) => [b0 - k, ...held, m].sort((a, b) => a - b));
      if (gradeRule(RBR_BY_ID.get('rb-cliche')!, x, vs).clean) return vs;
    }
    // major: the root in the bass, the 3rd held; an inner voice 5, ♯5, 6, ♭7
    if ([0, 4].map((i) => pc(r + i)).includes(pc(m))) {
      const held = [0, 4].map((i) => pc(r + i)).filter((p) => p !== pc(m)).map(below);
      const fifth = below(r + 7);
      const bass = Math.min(...held, fifth) - 1 - pc(Math.min(...held, fifth) - 1 - r);
      const vs = Array.from({ length: n }, (_, k) => [bass, fifth + k, ...held, m].sort((a, b) => a - b));
      if (gradeRule(RBR_BY_ID.get('rb-cliche')!, x, vs).clean) return vs;
    }
  }
  return null;
}
