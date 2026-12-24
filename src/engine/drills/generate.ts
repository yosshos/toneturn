// Technique drills (spec AI §4–§5): DrillSpec → Drill (the notes to play and how they are judged).
// Pure and deterministic. Fingerings: research §1.1 (help only, never graded; omitted where unsure).

import { dedupeNotes, guideShells, leadNotes, nineForDoubled } from './voicePlan';
import { MAJOR_KEY_NAMES, MINOR_KEY_NAMES } from '../keyNames';
import { TOUCH_EXCERPTS, touchExcerptsOfLevel } from '../../content/touchExcerpts'; // Touch · balance L5–L7: passages copied from library scores
import { EAR_EXCERPTS, earExcerptsOfLevel } from '../../content/earExcerpts'; // AUDIT-BY-EAR §4.4: classical melodies by ear, copied from library scores
import { pcsAbove } from '../chordPcs';
import { generateGuitar } from './guitar';
import { generateDrums } from './drums';
import { chartKind, type ChartMode, type ChartVoicing, type CompRhythm } from './chartDrills';
import { genVoiceLead, pianoVoiceLeadFamily } from './voiceLeadDrills';
// AUDIT-GAPS-2 #5/#6/#12: key changes and turnarounds (keyMoveDrills.ts).
import { genKeyMovePiano, pianoKeyMoveFamily } from './keyMoveDrills';
import { pianoCadenceFamily } from './cadenceLibrary';
import { ARPEGGIO_FACTOR, PIANO_DIPLOMA_NPS, PIANO_GRADE_NPS } from './tierBounds';
import { widenFamilies } from './keys12';
import { notesPerBeat } from './analyze';
import { hasQuarters } from './rubato';
import { applyGradeSpeeds } from './gradeSpeeds'; // CALIBRATION-PIANO-GRADES §8.2: the Drills-menu speed caps
import { capStartNps } from '../tempo/start'; // the ladder start of a level whose target is its tier's grade speed
import { chartDrillData, chartIsStraight } from './chartDrills';
import { roles, SHELL_ROOT_LO } from '../voicing/build';
import { cadenceBass, closeUp, rootGuideShells, rootlessNear, sixDrop, SIX_DROPS, voiceCadenceSteps, voiceNear } from '../voicing/build';
import { applyForm, type FormPlan, type FormSection } from './roadmap';
import { parseChart } from '../charts';
import { genKeysRhythm, keysRhythmFamily } from './keysRhythm'; // AUDIT-CONTENT-THEORY R-1/R-2/R-5
import { ARP_QUALITIES, ARP_SYM, mirrorArp, pivotArp, pivotEnclosureLine, scalePivotLine, straightArp, type ArpQuality } from '../pivotArp'; // BH-G: the pivot
import { genKeysVocab, keysVocabFamily } from './vocabDrills'; // AUDIT-GAPS-2: bebop vocabulary
import { genHarmPiano, pianoScaleHarmFamily } from './harmLadder'; // AUDIT-SCALES: harmonization ladder, borrowing
import { genIndep, indepFamily } from './indepDrills'; // AUDIT-SCALES §3: hand independence
import { genKeysPhrase, keysPhraseFamily } from './phraseDrills'; // phrases by ear
import { genHarrisLine, genHlFast, harrisLineFamily, hlFastFamily } from './harrisLineDrills'; // Barry Harris lines (BARRY-HARRIS-METHOD Part D)
import { COLOR_RH_KINDS, colorReharmLevels, ctoneFamily, genColor, MI_PROGS, mediantFamily, organFamily } from './colorDrills'; // HARMONY-REHARM
import { genRbr, rbrFamily } from './rbrDrills'; // SPEC-REHARM v2: reharm by rule
import { genTpairKeys, keysTpairFamily } from './tpairDrills'; // triad pairs, deep (2026-11-16)
import { dimColourFamily, genDimColours } from './dimColours'; // colours of the diminished (DIM-COLOURS.md)
import { genKeyLicks, keyExtraFamily, keyLickFamily } from './keyLicks'; // SPEC-KEY-SESSION §1C approach licks, §1b more in the key
import { compVocabFamily, genSoloPiano, improHabitsFamily, isSoloPianoFamily, soloLhFamily, soloTexFamily } from './soloPianoDrills'; // Siskind solo piano (SISKIND-SOLO-PIANO Part C)
import { genKeysFirst, keysFirstFamily, keysReadFamily, KEYS_FIRST_KINDS } from './keysFirst'; // AUDIT-6 Stage B: the first steps and graded sight-reading
import { genKeysPop, keysPedalFamily, keysPopFamily } from './keysPop';
import { genLatinPiano, keysBrazilFamily, keysMontunoFamily } from './latinStyles'; // SPEC-JAZZ-NEIGHBOURS §2, §3
import { genSoulPiano, keysGospelFamily, keysSoulJazzFamily } from './soulStyles'; // SPEC-JAZZ-NEIGHBOURS §4
import { genNolaPiano, keysNolaFamily } from './nolaStyles'; // SPEC-JAZZ-NEIGHBOURS §5
import { genOddJazz, keysOddFamily } from './oddJazz'; // SPEC-JAZZ-NEIGHBOURS §6
import type { StyleId } from '../styles'; // AUDIT-7 #10: pop accompaniment, pedal levels 2–4
import { genKeysClassic, keysClassicFamily } from './keysClassic'; // AUDIT-7 #11: public-domain classical pieces
import { genModeScale, keysModesFamily, keysMmhmFamily, MODE_OPT, modeCustom } from './modeScales'; // SPEC-PRACTICE-KEYS §6: modes as full scales
import { keysSwitchFamily } from './switchFamily'; // SPEC-SCALE-SWITCHING P2: the k-switch levels
import { A_SECTION, beatsOf, callNotes, harmonyPlan, KEYS_STYLE, placeChords, progEarChords, PROG_EAR_NAME, type ProgEarKind } from './progEar'; // progressions by ear
import { colourPcs, keyName as progKeyName, voiceChords } from '../progGrid';
// AUDIT-DEPTH-3 #2–#4, C1/C3/C4: heads — harmonise a melody, comp a head, reharmonise it (headDrills.ts).
import { genHeadPiano, phraseOpenAt, pianoHarmFamily, pianoTuneFamily } from './headDrills';
import { genKeysSolo, keysSoloFamily } from './soloDrills'; // AUDIT-DEPTH-3 C5–C7
import { genImprovStage, improvStageFamily } from '../improv/stageGen'; // SPEC-PRACTICE-BY-SUBAREA §5 (B5): the improvisation ladder
import { spansOfChart } from '../ruleCards';
import { keySet } from '../practice/keySets'; // AUDIT-BY-EAR §6.1: the transposition key set K_T(L)
import { genKeysCtx, keysCtxFamily } from './ctxDrills'; // AUDIT-DEPTH-3 #5, #6
import { genKeysGig, keysGigFamily, keysTuneLeadSpans } from './gigDrills'; // AUDIT-DEPTH-3 #11, #12, C8
// THEORY_PLAY: the k-theory family's music.
import { LINE_CLICHE, RQ_SYM, RQ_TONES, pairLineUp, pentGroups, upFrom, pairById, pairName, pairTriads, pentById, pentName, pentNotes, ustById, type PairId, type PentId, type RQ, type Ust, type UstId } from '../theoryPlay';
import { gateFamilies } from '../verifiedContent';
import { DOM_FAMILY, HARRIS_SCALES, m6FromFifth, isHarrisScale, harrisBlockUnder, harrisChordAt, harrisInts, harrisUpDown, type HarrisScaleId } from '../harrisEngine'; // canon wave 6: the one Harris engine
import { hearAndContinue } from '../repMelody';
import { handParts, partOf } from './part';
import { withHarmony } from './chordSymbols';
import { capColours, specCore } from './colourLimit';
import { withInstruction } from './typeInstruction';
import { harrisAsk, harrisAsks, withKeyNotes } from '../verdict/keyNotes';
import { INSTRUCTION } from './instruction.gen';
import { nearestIn, rungOf } from './rhRung';
import type { Drill, DrillGoal, DrillSpec, DrillSwitch, DynamicsGoal, ExpNote, FamilyId, Grace, Hand, KeyOrder, Motion, ScaleType, Variant } from './types';
// SPEC-SCALE-SWITCHING §3, §4: the switch rungs' line core.
import { drawTable, drawVaryFor, inRange, majorPcs, majorSpell, MAJOR_INTS, parseName, partnerOf, run, sameSet, spellUp, stayLine, switchLine, varyEntry, type PartnerKind, type Seg } from './switchLines';
import { familyOnNeck, isKitFamily } from '../registry/owner';
import { withSig } from './exerciseSig';
import { INTERVALS_FIRST_POOL } from '../intervalPool';

type T2 = { en: string; he: string };
const t = (en: string, he: string): T2 => ({ en, he });

export const mod = (n: number, m: number): number => ((n % m) + m) % m;
const r6 = (x: number): number => Math.round(x * 1e6) / 1e6;

// ───────────────────────────── scales, keys, names ─────────────────────────────

/** Ascending scale intervals from the tonic (one octave, without the octave). */
export const SCALE_INTERVALS: Record<ScaleType, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  natural: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  melodic: [0, 2, 3, 5, 7, 9, 11],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  'bebop-dom': [0, 2, 4, 5, 7, 9, 10, 11],
  // the four Harris scales come from the one Harris engine (canon wave 6; the dominant two added to the scale engine)
  'six-dim': harrisInts('six-dim'),
  blues: [0, 3, 5, 6, 7, 10],
  pentatonic: [0, 2, 4, 7, 9],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  'six-dim-m': harrisInts('six-dim-m'),
  'dom-dim': harrisInts('dom-dim'),
  'dom5-dim': harrisInts('dom5-dim'),
  'minor-pent': [0, 3, 5, 7, 10],
};

/** Intervals for a direction: melodic minor comes down natural. */
export function scaleIntervals(type: ScaleType, down = false): number[] {
  return type === 'melodic' && down ? SCALE_INTERVALS.natural : SCALE_INTERVALS[type];
}

/** Pitch of scale index k (0 = tonic, 7 = tonic an octave up for 7-note scales, negative = below). */
export function degPitch(tonic: number, ints: number[], k: number): number {
  const n = ints.length;
  return tonic + 12 * Math.floor(k / n) + ints[mod(k, n)];
}

/** The scale a spec means (minor without a scale → harmonic minor). */
export function scaleTypeOf(spec: DrillSpec): ScaleType {
  if (spec.scale) return spec.scale;
  return spec.minor ? 'harmonic' : 'major';
}

const MAJOR_NAMES = MAJOR_KEY_NAMES;
const MINOR_NAMES = MINOR_KEY_NAMES;
const SIG = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Display name of a tonic (♭ for majors, ♯ where usual for minors). */
export function keyName(key: number, minor = false): string {
  return (minor ? MINOR_NAMES : MAJOR_NAMES)[mod(key, 12)];
}

/** RH register: the tonic between G3 and F♯4 (so 2 octaves stay inside C4–C6-ish). */
export function rhBase(pc: number): number {
  const p = mod(pc, 12);
  return p <= 6 ? 60 + p : 48 + p;
}
/** The pitch with pitch class pc inside [lo, lo+11]. */
const pitchIn = (pc: number, lo: number): number => lo + mod(pc - lo, 12);

// ───────────────────────────── key orders ─────────────────────────────

const DIFF_MAJOR = [0, 7, 2, 9, 4, 5, 11, 10, 3, 8, 1, 6];
const DIFF_MINOR = [9, 4, 2, 11, 7, 0, 6, 5, 1, 8, 10, 3];

/** The 12 tonics in the chosen order (spec §4.1 key orders; minor lists start on A). */
export function keysInOrder(order: KeyOrder, minor = false): number[] {
  const start = minor ? 9 : 0;
  const seq = (step: number) => Array.from({ length: 12 }, (_, i) => mod(start + i * step, 12));
  switch (order) {
    case 'chromatic-up':
      return seq(1);
    case 'chromatic-down':
      return seq(-1);
    case 'fifths-up':
      return seq(7);
    case 'fifths-down':
      return seq(5);
    case 'difficulty':
      return (minor ? DIFF_MINOR : DIFF_MAJOR).slice();
    case 'fingering':
      // the common teaching order by shared fingering: C G D A E (one pattern), B F♯ D♭ (thumbs on the white keys
      // between black-key groups), then F and the flats; minors A E D G C, then B F♯ C♯ G♯, then F B♭ E♭
      return (minor ? [9, 4, 2, 7, 0, 11, 6, 1, 8, 5, 10, 3] : [0, 7, 2, 9, 4, 11, 6, 1, 5, 10, 3, 8]).slice();
  }
}

// ───────────────────────────── fingerings (research §1.1) ─────────────────────────────

interface FingRow {
  r: number[];
  l: number[];
}
const WHITE: FingRow = {
  r: [1, 2, 3, 1, 2, 3, 4, 5],
  l: [5, 4, 3, 2, 1, 3, 2, 1],
};
const B_ROW: FingRow = {
  r: [1, 2, 3, 1, 2, 3, 4, 5],
  l: [4, 3, 2, 1, 4, 3, 2, 1],
};
const F_ROW: FingRow = {
  r: [1, 2, 3, 4, 1, 2, 3, 4],
  l: [5, 4, 3, 2, 1, 3, 2, 1],
};
const FLAT_L = [3, 2, 1, 4, 3, 2, 1, 3];

/** Major scales, one octave from the tonic, ascending (research table). */
export const MAJOR_FINGERING: Record<number, FingRow> = {
  0: WHITE,
  7: WHITE,
  2: WHITE,
  9: WHITE,
  4: WHITE,
  11: B_ROW,
  5: F_ROW,
  10: { r: [2, 1, 2, 3, 1, 2, 3, 4], l: FLAT_L },
  3: { r: [3, 1, 2, 3, 4, 1, 2, 3], l: FLAT_L },
  8: { r: [3, 4, 1, 2, 3, 1, 2, 3], l: FLAT_L },
  1: { r: [2, 3, 1, 2, 3, 4, 1, 2], l: FLAT_L },
  6: { r: [2, 3, 4, 1, 2, 3, 1, 2], l: [4, 3, 2, 1, 3, 2, 1, 4] },
};

/** Harmonic minor (research table + the white-key rows; B minor = B major fingering). */
export const MINOR_FINGERING: Record<number, FingRow> = {
  9: WHITE,
  4: WHITE,
  2: WHITE,
  7: WHITE,
  0: WHITE,
  11: B_ROW,
  6: { r: [3, 4, 1, 2, 3, 1, 2, 3], l: [4, 3, 2, 1, 3, 2, 1, 4] },
  1: { r: [3, 4, 1, 2, 3, 1, 2, 3], l: [3, 2, 1, 4, 3, 2, 1, 3] },
  8: { r: [3, 4, 1, 2, 3, 1, 2, 3], l: [3, 2, 1, 3, 2, 1, 4, 3] },
  3: { r: [3, 1, 2, 3, 4, 1, 2, 3], l: [2, 1, 4, 3, 2, 1, 3, 2] },
  10: { r: [2, 1, 2, 3, 1, 2, 3, 4], l: [2, 1, 3, 2, 1, 4, 3, 2] },
  5: F_ROW,
};

/**
 * Melodic minor going up where it differs from the harmonic row (PIANO_AUDIT C1): F♯ and C♯ have a black 6th and 7th
 * going up, so the RH thumb moves to the 3rd and the raised 7th (2 3 1 2 3 4 1 2, as F♯ / D♭ major). Every other key
 * keeps its harmonic-minor row; the LH rows hold in every key.
 */
const MELODIC_UP_RH: Record<number, number[]> = {
  6: [2, 3, 1, 2, 3, 4, 1, 2],
  1: [2, 3, 1, 2, 3, 4, 1, 2],
};

/**
 * The fingering row of a scale in one direction. Natural minor (and melodic minor coming down, which is natural) uses
 * the harmonic-minor rows: the changed 7th is a white key in every key where the thumb falls on it, and checked key by
 * key in PIANO_AUDIT §2 (C1).
 */
function fingRowFor(type: ScaleType, key: number, down = false): FingRow | null {
  const k = mod(key, 12);
  if (type === 'major') return MAJOR_FINGERING[k];
  if (type === 'harmonic' || type === 'natural') return MINOR_FINGERING[k];
  if (type === 'melodic') return !down && MELODIC_UP_RH[k] ? { r: MELODIC_UP_RH[k], l: MINOR_FINGERING[k].l } : MINOR_FINGERING[k];
  return null;
}

/** Finger for scale index k of one hand's run (kLo / kHi = lowest / highest index the hand plays). `turn` = the row going down (the top note starts the way down). */
function scaleFinger(row: FingRow, hand: Hand, k: number, kLo: number, kHi: number, turn: FingRow = row): number {
  const f = hand === 'R' ? row.r : row.l;
  const d = mod(k, 7);
  if (d !== 0) return f[d];
  if (k === kLo) return f[0];
  if (k === kHi) return (hand === 'R' ? turn.r : turn.l)[7];
  // A tonic in the middle of a run: RH keeps the thumb only when the scale starts with it (e.g. B♭: 4).
  return hand === 'R' ? (f[0] === 1 ? 1 : f[7]) : f[7];
}

const isBlack = (p: number): boolean => [1, 3, 6, 8, 10].includes(mod(p, 12));

/** Chromatic: 3 on black keys, 1 on white, 2 on F and C (RH) / E and B (LH) between two whites. */
function chromaticFinger(hand: Hand, pitch: number, first: boolean): number {
  if (isBlack(pitch)) return 3;
  const pc = mod(pitch, 12);
  if (first) return 1;
  if (hand === 'R') return pc === 5 || pc === 0 ? 2 : 1;
  return pc === 4 || pc === 11 ? 2 : 1;
}

/**
 * Fingering for any scale without a table row (AUDIT-SCALES: the modes, pentatonic, blues, 6th-diminished, bebop): the
 * octave is cut into groups that each start (RH, going up) or end (LH, going up) on the thumb — groups of 2–4 notes,
 * the thumb never on a black key (a group on black keys only starts on finger 2, as in G♭ pentatonic: 2 3 4 · 2 3),
 * as few crossings as possible, a crossing from a black key onto a white one preferred, the tonic on the thumb when it
 * can be. One finger per pitch class in the middle of a run; at the top the RH's thumb note becomes the next finger
 * after the group below it (C major: 5), at the bottom the LH's likewise (C major: 5, B major: 4). Help only, never graded.
 */
export interface AutoFing {
  /** Finger per scale index (0 = tonic) in the middle of a run. */
  r: number[];
  l: number[];
  /** The finger when this index is the RH's top note / the LH's bottom note. */
  rTop: number[];
  lBottom: number[];
}
const AUTO_FING = new Map<string, AutoFing>();
export function autoFingering(tonic: number, ints: number[]): AutoFing {
  const id = `${mod(tonic, 12)}:${ints.join(',')}`;
  const hit = AUTO_FING.get(id);
  if (hit) return hit;
  const n = ints.length;
  const black = ints.map((x) => isBlack(tonic + x));
  type Plan = { score: number; fing: number[]; groups: { start: number; size: number; first: number }[] };
  // side 'R': groups start on the anchor (finger f, then f+1 …); side 'L': groups end on the anchor (… f+1, f).
  const solve = (side: 'R' | 'L'): Plan => {
    let best: Plan | null = null;
    for (let mask = 1; mask < 1 << n; mask++) {
      const anchors = Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i));
      let score = 0;
      let ok = true;
      const fing = new Array<number>(n).fill(0);
      const groups: Plan['groups'] = [];
      anchors.forEach((a, gi) => {
        const b = anchors[(gi + 1) % anchors.length];
        const size = anchors.length === 1 ? n : mod(b - a, n) || n;
        // R: the group is a, a+1 … (anchor first); L: the group is a+1 … b (anchor last) — expressed from its anchor.
        const anchor = side === 'R' ? a : b;
        const start = side === 'R' ? a : mod(a + 1, n);
        let f = 1;
        if (black[anchor]) {
          if (size <= 3) {
            f = 2;
            score += 4;
          } else score += 100;
        }
        if (size < 2 || f + size - 1 > 4) ok = false;
        if (size === 2) score += 3;
        score += 1;
        for (let j = 0; j < size; j++) {
          const idx = mod(start + j, n);
          fing[idx] = side === 'R' ? f + j : f + (size - 1 - j);
        }
        // a crossing from a black key onto a white thumb
        const before = side === 'R' ? mod(anchor - 1, n) : mod(anchor + 1, n);
        if (black[before] && !black[anchor] && f === 1) score -= 0.25;
        if (anchor === 0 && f === 1) score -= 0.5;
        groups.push({ start, size, first: side === 'R' ? f : f + size - 1 });
      });
      if (!ok) continue;
      // never the same finger on two neighbouring notes (a group ending on 2 next to one starting on 2)
      if (fing.some((x, i) => x === fing[(i + 1) % n])) continue;
      // the 4-note group next to the tonic (RH: the group under the top tonic, so it ends on 5; LH: the group above the
      // bottom tonic, so it starts on 5) — C major RH 1 2 3 1 2 3 4 5, LH 5 4 3 2 1 3 2 1
      const nearTonic = side === 'R' ? groups.find((g) => mod(g.start + g.size, n) === 0) : groups.find((g) => g.start === mod(1, n));
      if (nearTonic && nearTonic.size === 4) score -= 0.6;
      if (!best || score < best.score) best = { score, fing, groups };
    }
    return best!;
  };
  const R = solve('R');
  const Lp = solve('L');
  const rTop = R.fing.map((f, i) => {
    const gi = R.groups.findIndex((g) => g.start === i);
    if (gi < 0) return f;
    const prev = R.groups[mod(gi - 1, R.groups.length)];
    return Math.min(5, prev.first + prev.size);
  });
  const lBottom = Lp.fing.map((f, i) => {
    const endsHere = Lp.groups.findIndex((g) => mod(g.start + g.size - 1, n) === i);
    if (endsHere < 0) return f;
    const next = Lp.groups[mod(endsHere + 1, Lp.groups.length)];
    return Math.min(5, next.first + 1);
  });
  const out = { r: R.fing, l: Lp.fing, rTop, lBottom };
  AUTO_FING.set(id, out);
  return out;
}

// ───────────────────────────── note buffer ─────────────────────────────

interface SN {
  pitch: number;
  hand: Hand;
  finger?: number;
  accent?: boolean;
  chordTone?: boolean;
  /** Grace notes before the note (drawn small, graded softly: grace.ts). */
  graces?: Grace[];
}
type Step = SN[];

class Buf {
  notes: ExpNote[] = [];
  private cid = 0;
  /** Add simultaneous notes; ≥ 2 notes (or force) share a new chordId. */
  add(beat: number, dur: number, sns: SN[], force = false): number | undefined {
    const id = sns.length > 1 || force ? ++this.cid : undefined;
    for (const s of sns) {
      const n: ExpNote = {
        pitch: s.pitch,
        beat: r6(beat),
        dur: r6(dur),
        hand: s.hand,
      };
      if (s.finger) n.finger = s.finger;
      if (id !== undefined) n.chordId = id;
      if (s.accent) n.accent = true;
      if (s.chordTone !== undefined) n.chordTone = s.chordTone;
      if (s.graces?.length) n.graces = s.graces;
      this.notes.push(n);
    }
    return id;
  }
  /** Lay out steps in a steady stream of `unit` beats with a rhythm variant and accent goal. Returns the end beat. */
  steps(steps: Step[], unit: number, variant?: Variant, dyn?: DynamicsGoal, start = 0, lastDur?: number): number {
    let end = start;
    steps.forEach((st, i) => {
      let b = start + i * unit;
      let d = unit;
      if (variant === 'dotted' || variant === 'rev-dotted') {
        const p = Math.floor(i / 2) * 2 * unit;
        const second = i % 2 === 1;
        const long = variant === 'dotted' ? !second : second;
        b = start + p + (second ? (variant === 'dotted' ? 1.5 : 0.5) * unit : 0);
        d = long ? 1.5 * unit : 0.5 * unit;
      }
      if (i === steps.length - 1) d = lastDur ?? Math.max(unit, 1);
      const acc =
        (variant === 'groups3' && i % 3 === 0) ||
        (variant === 'groups4' && i % 4 === 0) ||
        (variant === 'accent-shift' && i % 4 === Math.floor(i / 4) % 4) ||
        (dyn === 'accent3' && i % 3 === 0) ||
        (dyn === 'accent4' && i % 4 === 0);
      this.add(
        b,
        d,
        st.map((s) => (acc ? { ...s, accent: true } : s)),
      );
      end = Math.max(end, b + d);
    });
    return end;
  }
}

// ───────────────────────────── ids, titles, goals, tempo ─────────────────────────────

/** Stable id of an item: family + kind + key + hands + every option that changes the notes or the goal. */
export function itemIdOf(s: DrillSpec): string {
  const p: string[] = [s.family, s.kind, String(mod(s.key, 12)), s.hands];
  if (s.scale) p.push(s.scale);
  if (s.minor) p.push('m');
  if (s.motion && s.motion !== 'parallel') p.push(s.motion);
  if (s.octaves) p.push('o' + s.octaves);
  if (s.articulation) p.push(s.articulation);
  if (s.dynamics) p.push(s.dynamics);
  if (s.variant && s.variant !== 'even') p.push(s.variant);
  if (s.perBeat) p.push('pb' + s.perBeat);
  if (s.swing) p.push('sw');
  if (s.option !== undefined) p.push('op' + s.option);
  if (s.seed !== undefined) p.push('sd' + s.seed);
  if (s.ear === 'continue') p.push('hc');
  // SPEC-SIGHT-READING-LADDER R1: a reading stage a / b item; stage c keeps the id it always had
  if (s.stage) p.push('st' + s.stage);
  // SPEC-LH-FOUNDATIONS §3: one hand's part of a two-hand item is its own item
  if (s.part) p.push('p' + s.part);
  // SPEC-LH-FOUNDATIONS v0.2 §12.3: an RH rung over the item's LH is its own item
  if (s.rung) p.push('r' + s.rung + (s.rungOp ? 'o' + s.rungOp : ''));
  return p.join(':');
}

/** The hands' label every title ends its name with (part.ts drops the HT one from a one-hand part's title). */
export const HANDS_T: Record<'R' | 'L' | 'RL', T2> = {
  R: t('RH', 'יד ימין'),
  L: t('LH', 'יד שמאל'),
  RL: t('HT', 'ידיים יחד'),
};
const SCALE_T: Record<ScaleType, T2> = {
  major: t('major', "מז׳ור"),
  harmonic: t('harmonic minor', 'מינור הרמוני'),
  melodic: t('melodic minor', 'מינור מלודי'),
  natural: t('natural minor', 'מינור טבעי'),
  chromatic: t('chromatic', 'כרומטי'),
  mixolydian: t('dominant (mixolydian)', 'דומיננטי (מיקסולידי)'),
  'bebop-dom': t('bebop dominant', 'ביבופ דומיננטי'),
  'six-dim': t('6th-diminished', 'שישית-מוקטן'),
  // owner 2026-12-22: [0,3,5,6,7,10] is the MINOR blues scale — named so (the major blues scale is another set)
  blues: t('minor blues', 'בלוז מינורי'),
  pentatonic: t('major pentatonic', 'פנטטוני מז׳ורי'),
  dorian: t('dorian', 'דורי'),
  phrygian: t('phrygian', 'פריגי'),
  lydian: t('lydian', 'לידי'),
  locrian: t('locrian', 'לוקרי'),
  'six-dim-m': t('minor 6th-diminished', 'מינור שישית-מוקטן'),
  'minor-pent': t('minor pentatonic', 'פנטטוני מינורי'),
  'dom-dim': t('dominant 7th-diminished', 'דומיננט שביעית-מוקטן'),
  'dom5-dim': t('7♭5-diminished', 'שביעית♭5-מוקטן'),
};
const MOTION_T: Record<Motion, T2> = {
  parallel: t('parallel', 'תנועה מקבילה'),
  contrary: t('contrary motion', 'תנועה נגדית'),
  third: t('a 3rd apart', 'בהפרש טרצה'),
  sixth: t('a 6th apart', 'בהפרש סקסטה'),
  tenth: t('a 10th apart', 'בהפרש דצימה'),
  formula: t('formula pattern', 'תבנית פורמולה'),
};
const ART_T = {
  legato: t('legato', 'לגאטו'),
  staccato: t('staccato', 'סטקטו'),
  portato: t('portato', 'פורטטו'),
};
const DYN_T: Record<DynamicsGoal, T2> = {
  'even-mf': t('even mf', 'אחיד mf'),
  'even-p': t('even p', 'אחיד p'),
  'even-f': t('even f', 'אחיד f'),
  'even-pp': t('even pp', 'אחיד pp'),
  'even-ff': t('even ff', 'אחיד ff'),
  cresc: t('cresc. out, dim. back', 'קרשנדו החוצה, דימינואנדו בחזרה'),
  'dim-cresc': t('dim. out, cresc. back', 'דימינואנדו החוצה, קרשנדו בחזרה'),
  terraced: t('p then f', 'p ואז f'),
  accent3: t('accent every 3rd', 'הטעמה כל 3'),
  accent4: t('accent every 4th', 'הטעמה כל 4'),
  voicing: t('top voice sings', 'הקול העליון בולט'),
};
const VAR_T: Record<Variant, T2> = {
  even: t('even', 'שווה'),
  dotted: t('dotted long-short', 'מנוקד ארוך-קצר'),
  'rev-dotted': t('short-long', 'קצר-ארוך'),
  groups3: t('groups of 3', 'קבוצות של 3'),
  groups4: t('groups of 4', 'קבוצות של 4'),
  'accent-shift': t('moving accent', 'הטעמה נודדת'),
};

function extras(s: DrillSpec): T2[] {
  const out: T2[] = [];
  if (s.articulation) out.push(ART_T[s.articulation]);
  if (s.dynamics) out.push(DYN_T[s.dynamics]);
  if (s.variant && s.variant !== 'even') out.push(VAR_T[s.variant]);
  if (s.perBeat === 3) out.push(t('triplets', 'טריולות'));
  if (s.perBeat === 4) out.push(t('16ths', 'שש-עשריות'));
  if (s.swing) out.push(t('swing', 'סווינג'));
  return out;
}
/**
 * Hebrew titles: every Latin run (a key, a chord symbol, a dynamic mark — "C", "D♭", "mf") is wrapped in Unicode
 * isolates (FSI … PDI), the plain-text form of <bdi>, so it never reorders the Hebrew around it; the run screen's header
 * turns the isolated runs into <bdi> elements (BidiText).
 */
// (a leaf module: diagnose/lines reads it while this module is still loading — the coach phrase cycle)
export { FSI, PDI, isoLatin } from './isoLatin';
import { isoLatin, isoTokens } from './isoLatin';

function title(parts: (T2 | string | null | undefined)[], s: DrillSpec): T2 {
  const all = [...parts.filter((x): x is T2 | string => !!x), HANDS_T[s.hands], ...extras(s)];
  return {
    en: all.map((x) => (typeof x === 'string' ? x : x.en)).join(' · '),
    he: isoLatin(all.map((x) => (typeof x === 'string' ? x : x.he)).join(' · ')),
  };
}

function goalOf(s: DrillSpec, evenness: boolean, more: Partial<DrillGoal> = {}): DrillGoal {
  const g: DrillGoal = { evenness, hands: s.hands === 'RL' };
  if (s.dynamics) g.dynamics = s.dynamics;
  if (s.articulation) g.articulation = s.articulation;
  return { ...g, ...more };
}

/** Starting tempo (♩) for a target notes/s at perBeat notes per beat, clamped to 40–200. */
const bpmFor = (nps: number, perBeat: number): number => Math.max(40, Math.min(200, Math.round((nps * 60) / perBeat)));

/** The chromatic scale's spelling (owner 2026-12-18): a black key is written with a sharp on the way up and a flat on
 *  the way down (the direction it was reached from; the first note by the next one), per hand. */
const CHROM_UP: Record<number, string> = { 1: 'C♯', 3: 'D♯', 6: 'F♯', 8: 'G♯', 10: 'A♯' };
const CHROM_DOWN: Record<number, string> = { 1: 'D♭', 3: 'E♭', 6: 'G♭', 8: 'A♭', 10: 'B♭' };
export function spellChromatic(notes: ExpNote[]): void {
  for (const h of ['R', 'L'] as Hand[]) {
    const xs = notes.filter((nt) => nt.hand === h).sort((a, b) => a.beat - b.beat);
    xs.forEach((nt, i) => {
      const pc = mod(nt.pitch, 12);
      if (!CHROM_UP[pc]) return;
      const ref = i > 0 ? xs[i - 1].pitch : xs[i + 1]?.pitch;
      const up = ref === undefined ? true : i > 0 ? nt.pitch > ref : ref > nt.pitch;
      nt.spell = up ? CHROM_UP[pc] : CHROM_DOWN[pc];
    });
  }
}

function keySigOf(s: DrillSpec): string {
  const type = scaleTypeOf(s);
  if (type === 'chromatic') return 'C';
  if (type === 'mixolydian' || type === 'bebop-dom') return SIG[mod(s.key + 5, 12)];
  // The modes: the key signature of the parent major scale (D dorian → C).
  const parent: Partial<Record<ScaleType, number>> = { dorian: 10, phrygian: 8, lydian: 7, locrian: 1 };
  if (parent[type] !== undefined) return SIG[mod(s.key + parent[type]!, 12)];
  if (s.minor) return SIG[mod(s.key + 3, 12)];
  return SIG[mod(s.key, 12)];
}

function finish(spec: DrillSpec, buf: Buf, ttl: T2, goal: DrillGoal, startBpm: number, meter = 4, keySig?: string): Drill {
  const notes = buf.notes.slice().sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
  const beats = r6(Math.max(...notes.map((n) => n.beat + n.dur)));
  return {
    spec: { ...spec },
    itemId: itemIdOf(spec),
    title: ttl,
    notes,
    beats,
    meter,
    keySig: keySig ?? keySigOf(spec),
    goal,
    // A level's exam-based start speed (PIANO_AUDIT T1) comes in as the spec's tempo.
    startBpm: spec.tempo ?? startBpm,
  };
}

const keyLabel = (s: DrillSpec): string => keyName(s.key, !!s.minor);

// ───────────────────────────── S: scales (and K articulation / dynamics, X octaves) ─────────────────────────────

/**
 * A scale outside the ScaleType list run through the same forms (modeScales.ts: the modes on a root, melodic / harmonic
 * minor modes, the symmetric scales): its intervals, its name, the key signature, per-pitch-class spelling (one letter
 * per degree), and whether the automatic fingering applies (off where no standard fingering is sure).
 */
export interface CustomScale {
  ints: number[];
  name: T2;
  keySig: string;
  spell?: Record<number, string>;
  finger: boolean;
}

/** The scale drill of a custom scale (every form genScale knows: each hand, together, contrary, apart, 1–4 octaves). */
export function genScaleWith(s: DrillSpec, custom: CustomScale): Drill {
  return genScale(s, custom);
}

function genScale(s: DrillSpec, custom?: CustomScale): Drill {
  const type = scaleTypeOf(s);
  const up = custom ? custom.ints : scaleIntervals(type);
  const n = up.length;
  const oct = s.octaves ?? 2;
  const N = n * oct;
  const seven = n === 7;
  let motion: Motion = s.hands === 'RL' ? (s.motion ?? 'parallel') : 'parallel';
  // Chromatic scales may also run a minor 3rd / major 6th apart (ABRSM grades 6–8); other non-7-note scales stay parallel.
  const chromApart = !custom && type === 'chromatic' && (motion === 'third' || motion === 'sixth');
  // canon wave 6 (owner 2026-12-07, canon-approval §6): every scale form runs on the four Harris 8-note scales too — a
  // "3rd" there skips one step of the eight (the owner's Harris 3rd), the formula runs over the eight; marked as the app's
  // application of Harris's scales, not as Harris's teaching (the title says so)
  const harrisForm = !custom && isHarrisScale(type) && (motion === 'third' || motion === 'sixth' || motion === 'tenth' || motion === 'formula');
  if (!seven && !chromApart && !harrisForm && motion !== 'parallel' && motion !== 'contrary') motion = 'parallel';
  const apart = chromApart ? 3 : 2;
  // ABRSM Piano 2021–22, Grade 5 "hands starting a major third apart" (LH F♯, RH A♯) and Grade 7 (LH C♯, RH E, a minor
  // third): the chromatic scale in contrary motion with the RH starting `option` semitones (4 or 3) above the LH, which
  // starts on the key note; both hands go outward and back (AUDIT-TECH-CANON §1, SPEC-TECHNIQUE §4.11)
  const contraryOff = !custom && type === 'chromatic' && motion === 'contrary' && (s.option === 3 || s.option === 4) ? s.option : 0;
  const octavesKind = s.kind === 'octaves';
  let base = rhBase(s.key);
  if (octavesKind && oct < 3) base = pitchIn(s.key, 48);
  // 3–4 octaves: start low enough that the run stays on an 88-key keyboard (RH from C3 / G2 region).
  if (oct >= 3 && motion !== 'contrary' && motion !== 'formula') base = pitchIn(s.key, oct >= 4 ? 43 : 48);
  // The 4-octave formula pattern (out two octaves each way, then the RH two more up): from the tonic at A2–G♯3, so the
  // LH bottoms out at A0–G♯1 and the RH tops out at A6–G♯7 (all on the keyboard).
  if (oct >= 4 && motion === 'formula') base = pitchIn(s.key, 45);

  // Path: (kR, kL) pairs; tonics and index offsets per hand.
  let tR = base;
  let tL = base - 12;
  let oR = 0;
  let oL = 0;
  const path: [number, number][] = [];
  const upDown = () => {
    for (let k = 0; k <= N; k++) path.push([k, k]);
    for (let k = N - 1; k >= 0; k--) path.push([k, k]);
  };
  switch (motion) {
    case 'parallel':
      upDown();
      break;
    case 'third':
      tR = tL = pitchIn(s.key, 44);
      oR = apart;
      upDown();
      break;
    case 'tenth':
      oR = 2;
      upDown();
      break;
    case 'sixth':
      oL = apart;
      upDown();
      break;
    case 'contrary':
      tR = tL = base;
      oR = contraryOff;
      for (let k = 0; k <= N; k++) path.push([k, -k]);
      for (let k = N - 1; k >= 0; k--) path.push([k, -k]);
      break;
    case 'formula': {
      tR = tL = base;
      const M = n * Math.max(1, Math.floor(oct / 2));
      for (let i = 0; i <= M; i++) path.push([i, -i]);
      for (let i = 1; i <= M; i++) path.push([M + i, -M + i]);
      for (let i = 1; i <= M; i++) path.push([2 * M - i, -i]);
      for (let i = 1; i <= M; i++) path.push([M - i, -M + i]);
      break;
    }
  }

  // Keep the LH below about G5: move the whole drill down an octave when it climbs higher.
  if (degPitch(tL, up, Math.max(...path.map((p) => p[1])) + oL) > 79 && (motion === 'sixth' || motion === 'tenth')) {
    tL -= 12;
    tR -= 12;
  }
  // LH alone over 2+ octaves sits an octave lower (C2–C4 region).
  if (s.hands === 'L' && oct >= 2 && oct < 3 && !octavesKind) tL = base - 24;
  if (octavesKind && oct < 3) tL = pitchIn(s.key, 31);
  // PIANO_AUDIT C3: hands-together octaves had the LH's top note on the RH's bottom key (C1–C2 under C2–C3 shared C2).
  // Two octaves apart, so the hands never share a key.
  if (octavesKind && s.hands === 'RL') {
    tR = pitchIn(s.key, 52);
    tL = tR - 24;
  }
  const row = custom || type === 'chromatic' ? null : fingRowFor(type, s.key);
  const auto = custom ? (custom.finger ? autoFingering(s.key, up) : null) : type === 'chromatic' || row ? null : autoFingering(s.key, up);
  const rowDown = custom || type === 'chromatic' ? null : fingRowFor(type, s.key, true);
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const kOf = (h: Hand, i: number) => (h === 'R' ? path[i][0] + oR : path[i][1] + oL);
  const range = (h: Hand) => {
    const ks = path.map((_, i) => kOf(h, i));
    return [Math.min(...ks), Math.max(...ks)];
  };
  const ranges = { R: range('R'), L: range('L') };
  const prevK: Record<Hand, number | null> = { R: null, L: null };

  const steps: Step[] = path.map((_, i) => {
    const st: Step = [];
    for (const h of handsUsed) {
      const k = kOf(h, i);
      const pk = prevK[h];
      const down = pk !== null && k < pk;
      prevK[h] = k;
      const p = degPitch(h === 'R' ? tR : tL, custom ? custom.ints : scaleIntervals(type, down), k);
      let finger: number | undefined;
      if (octavesKind) finger = undefined;
      else if (!custom && type === 'chromatic') finger = chromaticFinger(h, p, i === 0);
      else if (row && rowDown && seven) {
        const [lo, hi] = ranges[h];
        // Endpoints that are not tonics take the cycle finger (scales a 3rd / 6th apart). Melodic minor: the row of the
        // direction the hand is moving (the LH in contrary motion moves down while the RH goes up).
        const goingDown = down || (pk === null && path.length > 1 && kOf(h, 1) < k);
        finger = scaleFinger(goingDown ? rowDown : row, h, k, mod(lo, 7) === 0 ? lo : Number.NaN, mod(hi, 7) === 0 ? hi : Number.NaN, rowDown);
      } else if (auto) {
        const [lo, hi] = ranges[h];
        const d = mod(k, n);
        finger = h === 'R' ? (k === hi ? auto.rTop[d] : auto.r[d]) : k === lo ? auto.lBottom[d] : auto.l[d];
      }
      if (octavesKind) {
        const top = p + 12;
        if (h === 'R') st.push({ pitch: p, hand: 'R', finger: 1 }, { pitch: top, hand: 'R', finger: isBlack(top) ? 4 : 5 });
        else st.push({ pitch: p, hand: 'L', finger: isBlack(p) ? 4 : 5 }, { pitch: p + 12, hand: 'L', finger: 1 });
      } else st.push({ pitch: p, hand: h, finger });
    }
    return st;
  });

  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  // MEASUREMENT-AUDIT E3b: terraced dynamics — the first octave out from the start p, the next f (each note keeps its
  // written level; the take is graded zone by zone).
  if (s.dynamics === 'terraced')
    for (const nt of buf.notes) {
      const i = Math.round(nt.beat * perBeat);
      const k = path[Math.max(0, Math.min(path.length - 1, i))];
      nt.dynMark = Math.abs(nt.hand === 'R' ? k[0] : k[1]) < n ? 'p' : 'f';
    }
  const ttl = title(
    [
      octavesKind ? t('Octaves', 'אוקטבות') : null,
      custom ? custom.name : t(`${keyLabel(s)} ${SCALE_T[type].en}`, `${keyLabel(s)} ${SCALE_T[type].he}`),
      // SPEC-DIAGNOSTIC-FEEDBACK B5 (rule B1): hands together the motion is always named — "parallel" too
      motion !== 'parallel' || (s.hands === 'RL' && !octavesKind) ? MOTION_T[motion] : null,
      contraryOff === 4 ? t('hands a major 3rd apart', 'הידיים בהפרש טרצה גדולה') : contraryOff === 3 ? t('hands a minor 3rd apart', 'הידיים בהפרש טרצה קטנה') : null,
      t(`${oct} oct`, `${oct} אוק׳`),
      harrisForm ? t("the app's application of Harris's scale", 'יישום של האפליקציה לסולם של האריס') : null,
    ],
    s,
  );
  const fam = s.family;
  const nps = fam === 'control' ? 2.0 : fam === 'advanced' ? 1.8 : oct >= 3 ? 2.4 : 2.2;
  // the dominant Harris scales read in the key a 4th up (C7-dim: one flat), as the Harris line drills write them
  const hSig = !custom && (type === 'dom-dim' || type === 'dom5-dim') ? SIG[mod(s.key + HARRIS_SCALES[type].sig, 12)] : undefined;
  const d = finish(s, buf, ttl, goalOf(s, true), bpmFor(nps, perBeat), 4, custom?.keySig ?? hSig);
  if (custom?.spell) for (const nt of d.notes) nt.spell = custom.spell[mod(nt.pitch, 12)];
  if (!custom && type === 'chromatic' && !octavesKind) spellChromatic(d.notes);
  return d;
}

// ───────────────────────────── A: arpeggios and broken chords ─────────────────────────────

const CHORD: Record<string, number[]> = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dom7: [0, 4, 7, 10],
  dim7: [0, 3, 6, 9],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  hd7: [0, 3, 6, 10],
};
const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];

function arpChord(s: DrillSpec): { root: number; tones: number[]; name: T2 } {
  const k = mod(s.key, 12);
  const kn = keyLabel(s);
  switch (s.kind) {
    case 'arp-dom7': {
      const r = mod(k + 7, 12);
      return {
        root: r,
        tones: CHORD.dom7,
        name: t(`${keyName(r)}7 (V7 of ${kn})`, `${keyName(r)}7 (V7 של ${kn})`),
      };
    }
    case 'arp-dim7': {
      const r = mod(k + 11, 12);
      return {
        root: r,
        tones: CHORD.dim7,
        name: t(`${keyName(r, true)}°7 (vii°7 of ${kn} minor)`, `${keyName(r, true)}°7 (vii°7 של ${kn} מינור)`),
      };
    }
    case 'arp-maj7':
      return {
        root: k,
        tones: CHORD.maj7,
        name: t(`${kn}maj7 arpeggio`, `ארפז׳ ${kn}maj7`),
      };
    case 'arp-m7':
      return {
        root: k,
        tones: CHORD.m7,
        name: t(`${kn}m7 arpeggio`, `ארפז׳ ${kn}m7`),
      };
    case 'arp-hd7':
      return {
        root: k,
        tones: CHORD.hd7,
        name: t(`${kn}ø7 arpeggio`, `ארפז׳ ${kn}ø7`),
      };
    default:
      return {
        root: k,
        tones: s.minor ? CHORD.min : CHORD.maj,
        name: t(`${kn} ${s.minor ? 'minor' : 'major'} arpeggio`, `ארפז׳ ${kn} ${s.minor ? 'מינור' : "מז׳ור"}`),
      };
  }
}
const INV_T = [null, t('1st inversion', 'היפוך 1'), t('2nd inversion', 'היפוך 2'), t('3rd inversion', 'היפוך 3')];

/**
 * The standard fingering of a triad arpeggio (technique gaps 2026-12-07), for chord-tone index k of a path whose lowest
 * index is `loK` and highest `hiK` (k counted from the root; 3 tones an octave). The usual rules of the arpeggio
 * fingering books, in every key and inversion:
 *  - the thumb only on a white key: the RH thumb starts each 3-note group (1-2-3, or 1-2-4 when the group spans more
 *    than a 5th), the LH thumb ends it (3-2-1, or 4-2-1); the thumb's tone is the lowest note when it is white, else
 *    the first white chord tone above it (D♭ major: RH 2-1-2-4, LH 2-1-4-2; C 1st inversion: RH 1-2-4, LH 5-4-2-1);
 *  - the notes before the first thumb: one note takes 2, two take the end of a group; the RH's top thumb note takes 5,
 *    the LH's white bottom note 5;
 *  - an all-black triad (F♯ / G♭ major, E♭ / D♯ minor) in root position (owner 2026-12-08: the ABRSM-style default):
 *    the thumbs go on the root as if it were white — RH 1-2-3 each octave, 5 on the top note; LH 5 on the bottom
 *    note, then 3-2-1 (F♯ major) or 4-2-1 (E♭ minor) each octave. Sources: Robert T. Kelley, "Arpeggio Fingering
 *    Chart" (robertkelleyphd.com/home/arpfing.htm: F♯/G♭ major RH 1231, LH 1321; D♯/E♭ minor RH 1231, LH 1421); the
 *    "black keys treated as white" rule of Piano Science, "Major and minor arpeggios in all inversions" (2020, group
 *    1c, RH 1235). Checked against those two; the ABRSM book itself was not at hand. Their inversions: no verified
 *    source yet, so no finger is written (no suggestion is better than a doubtful one).
 * The same finger on a note going up and coming down.
 */
export function triadArpFinger(root: number, tones: number[], h: Hand, k: number, loK: number, hiK: number): number | undefined {
  const white = (j: number) => WHITE_PCS.includes(mod(root + tones[mod(j, 3)], 12));
  const span = (a: number) => degPitch(0, tones, a + 2) - degPitch(0, tones, a);
  let T = -Infinity;
  for (let j = loK; j < loK + 3; j++)
    if (white(j)) {
      T = j;
      break;
    }
  if (T === -Infinity) {
    if (mod(loK, 3) !== 0) return undefined;
    const pos = mod(k - loK, 3);
    if (h === 'R') return k === hiK && pos === 0 && k !== loK ? 5 : pos + 1;
    if (k === loK) return 5;
    return pos === 1 ? (tones[1] === 4 ? 3 : 4) : pos === 2 ? 2 : 1;
  }
  const pre = T - loK;
  if (h === 'R') {
    if (k < T) {
      if (pre === 1) return 2;
      return k === T - 2 ? 2 : span(T - 3) <= 7 ? 3 : 4;
    }
    const pos = mod(k - T, 3);
    const f = pos === 0 ? 1 : pos === 1 ? 2 : span(k - 2) <= 7 ? 3 : 4;
    return k === hiK && f === 1 ? 5 : f;
  }
  if (k === loK && pre === 0) return 5;
  if (k < T) {
    if (pre === 1) return 2;
    return k === T - 2 ? (span(T - 2) <= 7 ? 3 : 4) : 2;
  }
  if (k === T) return 1;
  const pos = mod(k - T - 1, 3);
  return pos === 0 ? (span(k) <= 7 ? 3 : 4) : pos === 1 ? 2 : 1;
}

function genArp(s: DrillSpec): Drill {
  const { root, tones, name } = arpChord(s);
  const len = tones.length;
  const oct = s.octaves ?? 2;
  const inv = Math.min(len - 1, Math.max(0, s.option ?? 0));
  const N = len * oct;
  const motion = s.hands === 'RL' && s.motion === 'contrary' ? 'contrary' : 'parallel';
  let rootR = rhBase(root);
  while (degPitch(rootR, tones, inv) > 67) rootR -= 12;
  if (oct >= 3 && motion === 'parallel') rootR = pitchIn(root, oct >= 4 ? 43 : 48);
  // an inversion over 3–4 octaves (technique gaps 2026-12-07): its top stays on the keyboard's usual top (≤ E7)
  if (inv > 0 && oct >= 3 && motion === 'parallel') while (degPitch(rootR, tones, inv + N) > 100) rootR -= 12;
  const rootL = motion === 'contrary' ? rootR : s.hands === 'L' && oct === 2 ? rootR - 24 : rootR - 12;
  const path: [number, number][] = [];
  for (let k = inv; k <= inv + N; k++) path.push([k, motion === 'contrary' ? 2 * inv - k : k]);
  for (let k = inv + N - 1; k >= inv; k--) path.push([k, motion === 'contrary' ? 2 * inv - k : k]);
  const white = tones.every((x) => WHITE_PCS.includes(mod(root + x, 12)));
  const fingered = white && inv === 0;
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const lo = {
    R: Math.min(...path.map((p) => p[0])),
    L: Math.min(...path.map((p) => p[1])),
  };
  const hi = {
    R: Math.max(...path.map((p) => p[0])),
    L: Math.max(...path.map((p) => p[1])),
  };
  const finger = (h: Hand, k: number): number | undefined => {
    // triads (every key, every inversion): the rule-based standard fingering (thumb on a white key, 3 or 4 by the span)
    if (len === 3) return triadArpFinger(root, tones, h, k, h === 'R' ? lo.R : lo.L, h === 'R' ? hi.R : hi.L);
    if (!fingered) return undefined;
    const d = mod(k, len);
    if (h === 'R') return k === hi.R ? 5 : d + 1;
    if (k === lo.L) return 5;
    return len === 3 ? [1, 4, 2][d] : [1, 4, 3, 2][d];
  };
  const steps: Step[] = path.map(([kr, kl]) =>
    handsUsed.map((h) => {
      const k = h === 'R' ? kr : kl;
      return {
        pitch: degPitch(h === 'R' ? rootR : rootL, tones, k),
        hand: h,
        finger: finger(h, k),
      };
    }),
  );
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  // B5 (rule B1): hands together the motion is always named, "parallel" too
  const ttl = title([name, INV_T[inv], s.hands === 'RL' ? MOTION_T[motion] : null, t(`${oct} oct`, `${oct} אוק׳`)], s);
  return finish(s, buf, ttl, goalOf(s, true), bpmFor(2.0, perBeat));
}

/**
 * The four-note chords of RCM's "Dominant 7th / Leading-Tone Dim. 7th - with inversions" (RCM Piano Syllabus 2022,
 * Levels 5–10: broken and blocked): `broken-7` / `blocked-7`, option 0 = V7 of the key, 1 = its leading-tone diminished
 * 7th (vii°7; the same chord in major and minor, as arp-dim7). Root and name read the one arpeggio table (arpChord).
 */
const chord7Of = (s: DrillSpec) => arpChord({ ...s, kind: s.option === 1 ? 'arp-dim7' : 'arp-dom7' });

/**
 * Four-note chords broken through the inversions (RCM Levels 5–9, "Broken"): each position played upward (1-3-5-7,
 * 3-5-7-8, …) from root position up to the root an octave higher, then each position downward on the way back, ending on
 * the root. No written fingering (none verified for the four-note shapes, as genBrokenAlt).
 */
function genBroken7(s: DrillSpec): Drill {
  const { root, tones, name } = chord7Of(s);
  const base = rhBase(root);
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const at = (h: Hand, k: number) => degPitch(h === 'R' ? base : base - 12, tones, k);
  const steps: Step[] = [];
  for (let j = 0; j <= 4; j++) for (let q = 0; q < 4; q++) steps.push(handsUsed.map((h) => ({ pitch: at(h, j + q), hand: h })));
  for (let j = 3; j >= 0; j--) for (let q = 3; q >= 0; q--) steps.push(handsUsed.map((h) => ({ pitch: at(h, j + q), hand: h })));
  steps.push(handsUsed.map((h) => ({ pitch: at(h, 0), hand: h })));
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  const ttl = title([name, t('broken through the inversions', 'שבור דרך ההיפוכים'), s.hands === 'RL' ? MOTION_T.parallel : null], s);
  return finish(s, buf, ttl, goalOf(s, true), bpmFor(2.0, perBeat));
}

function genBroken(s: DrillSpec): Drill {
  if (s.kind === 'broken-7') return genBroken7(s);
  const tones = s.minor ? CHORD.min : CHORD.maj;
  const rootR = rhBase(s.key);
  const pat = s.option === 1 ? [0, 2, 1, 2] : [0, 1, 2, 1];
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const FR = [
    [1, 3, 5],
    [1, 2, 5],
    [1, 3, 5],
  ];
  const FL = [
    [5, 3, 1],
    [5, 3, 1],
    [5, 2, 1],
  ];
  const order = [0, 1, 2, 3, 2, 1, 0];
  const steps: Step[] = [];
  for (const j of order) {
    for (const q of pat)
      steps.push(
        handsUsed.map((h) => ({
          pitch: degPitch(h === 'R' ? rootR : rootR - 12, tones, j + q),
          hand: h,
          finger: (h === 'R' ? FR : FL)[mod(j, 3)][q],
        })),
      );
  }
  steps.push(
    handsUsed.map((h) => ({
      pitch: h === 'R' ? rootR : rootR - 12,
      hand: h,
      finger: h === 'R' ? 1 : 5,
    })),
  );
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  const ttl = title(
    [
      t(
        `${keyLabel(s)} ${s.minor ? 'minor' : 'major'} broken chords ${s.option === 1 ? '1-5-3-5' : '1-3-5-3'}`,
        `אקורדים שבורים ${keyLabel(s)} ${s.minor ? 'מינור' : "מז׳ור"} ${s.option === 1 ? '1-5-3-5' : '1-3-5-3'}`,
      ),
    ],
    s,
  );
  return finish(s, buf, ttl, goalOf(s, true), bpmFor(2.0, perBeat));
}

/**
 * N3 (RESEARCH-TOP-TIERS §4.1; RCM Levels 9–10): broken four-note chords in the alternate-note pattern — each position of
 * the chord played 1-3-2-4 (C–G–E–C, E–C–G–E, …), up through the inversions over two octaves and back, hands together an
 * octave apart, in 16ths. Option 0 the tonic (I with its octave), 1 the dominant 7th (V7), 2 the leading-note diminished
 * 7th (vii°7). Rule-generated.
 */
function genBrokenAlt(s: DrillSpec): Drill {
  const op = Math.min(2, Math.max(0, s.option ?? 0));
  // the minor key (technique gaps 2026-12-07): the tonic triad is minor; V7 and vii°7 are the same chords (harmonic minor)
  const minor = !!s.minor;
  const set = [minor ? [0, 3, 7] : [0, 4, 7], [0, 4, 7, 10], [0, 3, 6, 9]][op];
  const root = mod(s.key + [0, 7, 11][op], 12);
  const base = rhBase(root);
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const per = set.length;
  const pat = [0, 2, 1, 3];
  // the skip arpeggio on the triad (1-5-3-8, 3-8-5-10, 5-10-8-12): each position fingered as its blocked chord with the
  // octave — RH 1-2-3-5 / 1-2-4-5 / 1-2-4-5, LH 5-3-2-1 / 5-4-2-1 / 5-3-2-1 (root / 1st / 2nd inversion); the
  // four-note chords (V7, vii°7) keep no written fingering
  const FR = [[1, 2, 3, 5], [1, 2, 4, 5], [1, 2, 4, 5]];
  const FL = [[5, 3, 2, 1], [5, 4, 2, 1], [5, 3, 2, 1]];
  const fingerOf = (h: Hand, j: number, q: number): number | undefined => (per === 3 ? (h === 'R' ? FR : FL)[mod(j, 3)][q] : undefined);
  // two octaves: every position up to the one an octave above the root (its top note two octaves up)
  const tops = Array.from({ length: per + 1 }, (_, j) => j);
  const order = [...tops, ...tops.slice(0, -1).reverse()];
  const steps: Step[] = [];
  for (const j of order) for (const q of pat) steps.push(handsUsed.map((h) => ({ pitch: degPitch(h === 'R' ? base : base - 12, set, j + q), hand: h, ...(fingerOf(h, j, q) ? { finger: fingerOf(h, j, q) } : {}) })));
  steps.push(handsUsed.map((h) => ({ pitch: h === 'R' ? base : base - 12, hand: h, ...(per === 3 ? { finger: h === 'R' ? 1 : 5 } : {}) })));
  const perBeat = s.perBeat ?? 4;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  const nm = [t('I', 'I'), t('V7', 'V7'), t('vii°7', 'vii°7')][op];
  const mode = minor ? t('minor', 'מינור') : t('major', 'מז׳ור');
  const ttl =
    op === 0
      ? title([t(`${keyLabel(s)} ${mode.en}: skip arpeggio 1-5-3-8 through the inversions (alternate notes 1-3-2-4)`, `${keyLabel(s)} ${mode.he}: ארפג׳יו בדילוג 1-5-3-8 דרך ההיפוכים (צלילים מתחלפים 1-3-2-4)`)], s)
      : title([t(`${keyLabel(s)} ${mode.en}: broken ${nm.en} in the alternate-note pattern 1-3-2-4`, `${keyLabel(s)} ${mode.he}: ${nm.he} שבור בתבנית הצלילים המתחלפים 1-3-2-4`)], s);
  return finish(s, buf, ttl, goalOf(s, true), bpmFor(4.0, perBeat));
}

/**
 * Hand-over-hand arpeggios (technique gaps 2026-12-07; RESEARCH-KEY-EXERCISES A9 / #16): the tonic triad (major, or
 * minor with `minor`) as 1-3-5 groups that climb an octave each, the hands taking turns — LH, RH, the LH crossing over
 * the RH, … — then the top root, and back down the same way. Each group fingered as its blocked position (RH 1-3-5,
 * LH 5-3-1), so it is the same in every key; the top root starts the next group (RH 1, LH 5). 3 or 4 octaves. The hands
 * never sound together (the goal is not a hands-together one); 8ths, a flowing tempo (the research caps it).
 */
function genHandOverHand(s: DrillSpec): Drill {
  const tones = s.minor ? CHORD.min : CHORD.maj;
  const oct = Math.max(3, Math.min(4, s.octaves ?? 3));
  const root = mod(s.key, 12);
  const start = pitchIn(root, oct >= 4 ? 33 : 43);
  const up: SN[] = [];
  for (let g = 0; g < oct; g++) {
    const hand: Hand = g % 2 === 0 ? 'L' : 'R';
    tones.forEach((x, i) => up.push({ pitch: start + 12 * g + x, hand, finger: hand === 'R' ? [1, 3, 5][i] : [5, 3, 1][i] }));
  }
  const topHand: Hand = oct % 2 === 0 ? 'L' : 'R';
  const top: SN = { pitch: start + 12 * oct, hand: topHand, finger: topHand === 'R' ? 1 : 5 };
  const steps: Step[] = [...up, top, ...up.slice().reverse()].map((n) => [n]);
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  const mode = s.minor ? t('minor', 'מינור') : t('major', 'מז׳ור');
  const ttl = title([t(`${keyLabel(s)} ${mode.en} hand-over-hand arpeggio: LH, RH, then each hand crossing over`, `ארפג׳יו יד־מעל־יד ${keyLabel(s)} ${mode.he}: יד שמאל, יד ימין, ואז כל יד חוצה מעל השנייה`), t(`${oct} oct`, `${oct} אוק׳`)], s);
  return finish(s, buf, ttl, goalOf(s, true, { hands: false }), bpmFor(2.0, perBeat));
}

// ───────────────────────────── chord voicing helpers ─────────────────────────────



interface ChordEv {
  beat: number;
  dur: number;
  notes: SN[];
  required: number[];
  allowed: number[];
  chord?: { root: number; iv: number[] };
  /** The written melody pitches played with the chord (the engine's ctx.melody; setPcs makes them required). */
  melody?: number[];
}
function chordDrill(s: DrillSpec, evs: ChordEv[], ttl: T2, startBpm: number, more: Partial<DrillGoal> = {}, keySig?: string, meter = 4): Drill {
  const buf = new Buf();
  const sets: NonNullable<DrillGoal['chordSets']> = [];
  for (const e of evs) {
    const id = buf.add(e.beat, e.dur, e.notes, true)!;
    sets.push({
      chordId: id,
      required: [...new Set(e.required.map((p) => mod(p, 12)))].sort((a, b) => a - b),
      allowed: [...new Set(e.allowed.map((p) => mod(p, 12)))].sort((a, b) => a - b),
      ...(e.chord ? { chord: e.chord } : {}),
      ...(e.melody?.length ? { melody: [...new Set(e.melody.map((p) => mod(p, 12)))].sort((a, b) => a - b) } : {}),
    });
  }
  const handsSet = new Set(evs.flatMap((e) => e.notes.map((n) => n.hand)));
  return finish(s, buf, ttl, { evenness: false, hands: handsSet.size > 1, chordSets: sets, ...more }, startBpm, meter, keySig);
}

// ───────────────────────────── any progression as voicings / comping / stride (chartDrills.ts) ─────────────────────────────

function genChart(s: DrillSpec): Drill {
  const d = chartDrillData(s.kind, s.key);
  if (!d) throw new Error(`Unknown chart drill: ${s.kind}`);
  const evs: ChordEv[] = d.evs.map((e) => ({ beat: e.beat, dur: e.dur, notes: e.notes, required: e.required, allowed: e.allowed, ...(e.chord ? { chord: e.chord } : {}) }));
  const sp: DrillSpec = { ...s, hands: evs.some((e) => e.notes.some((n) => n.hand === 'R')) ? 'RL' : 'L', swing: s.swing ?? !chartIsStraight(s.kind) };
  // AUDIT-DEPTH-3 C5: the improvising right hand (voicings 17, accomp 16) is graded by rule cards — inside the changes,
  // a chord tone on every change, something played in most bars — not only shown against the chord-scales.
  const improv = d.freeAbove !== undefined ? (() => {
    const parsed = parseChart(d.text, d.meter);
    const spans = spansOfChart(parsed, d.meter, parsed.bars);
    // The model right hand: the chord's 3rd then its 5th above the split, on each chord.
    const model = spans.flatMap((sp) => {
      const third = d.freeAbove! + ((sp.root + (sp.iv.includes(3) && !sp.iv.includes(4) ? 3 : 4) - d.freeAbove! + 120) % 12);
      const fifth = third + (sp.iv.includes(6) && !sp.iv.includes(7) ? 3 : sp.iv.includes(3) && !sp.iv.includes(4) ? 4 : 3);
      const half = Math.min(2, sp.beats / 2);
      return [{ beat: sp.at, dur: half, pitch: third }, { beat: sp.at + half, dur: half, pitch: fifth }];
    });
    return { cards: ['inside', 'target-ct', 'active'], spans, model };
  })() : undefined;
  // Owner 2026-12-05 (ii–V–I with triads in A♭: the low B♭m triad's flats crowded the stem): a chart drill is written in
  // its tonic's key signature (as the guitar's cadence charts are), not in C with every flat as an accidental. Display
  // only — the chord sets graded are pitch classes.
  const drill = chordDrill(sp, evs, d.title, d.startBpm, improv ? { improv } : {}, SIG[mod(d.tonic.minor ? d.tonic.key + 3 : d.tonic.key, 12)], d.meter);
  return { ...drill, tonic: d.tonic, chart: d.text.split(' | '), ...(d.freeAbove !== undefined ? { freeAbove: d.freeAbove } : {}) };
}

// ───────────────────────────── C: cadences ─────────────────────────────

/**
 * One chord of a cadence: the right hand's pitch classes and the bass (offsets from the tonic). Canon wave 3 (2026-12-07,
 * .claude/docs-src/pedagogy/canon-waves-3-4-sources.md): `dbl` the only offsets the 4-voice texture may double (a
 * root-position V of a half cadence doubles its bass, the Phrygian iv6 its ♭6 or its root — W-phc, SFCM-12); `dur` the
 * chord's beats (default 2); `spell` a written name for one offset (the German 6th in major spells its ♯2, MT21c).
 */
export type CadStep = {
  rh: number[];
  bass: number;
  dbl?: number[];
  dur?: number;
  spell?: [number, number, number];
  /** The chord's local leading tone (offset from the tonic; default 11): never doubled. A secondary dominant or a chord of
   *  a new key has its own (V7/V: 6). */
  lt?: number;
  /** Tendency tones of this chord (offsets): each [from, to] sounding in an upper voice goes to `to` by step (at most a tone)
   *  in the next chord: the leading tone up, a chordal 7th down (Aldwell & Schachter; Kostka-Payne). The bass is the
   *  progression's own line. */
  res?: [number, number][];
};
function cadenceProg(kind: string, minor: boolean): CadStep[] {
  const I = minor ? [0, 3, 7] : [0, 4, 7];
  const IV = minor ? [5, 8, 0] : [5, 9, 0];
  const V = [7, 11, 2];
  const V7 = [11, 5, 7];
  // the complete dominant 7th (an inverted V7 sounds all four tones: canon wave 3)
  const V7f = [7, 11, 2, 5];
  const ii = minor ? [2, 5, 8] : [2, 5, 9];
  const vi = minor ? [8, 0, 3] : [9, 0, 4];
  switch (kind) {
    case 'cadence-64':
      return [
        { rh: I, bass: 0 },
        { rh: IV, bass: 5 },
        { rh: I, bass: 7 },
        { rh: V7, bass: 7 },
        { rh: I, bass: 0 },
      ];
    case 'cadence-ii6':
      return [
        { rh: I, bass: 0 },
        { rh: ii, bass: 5 },
        { rh: V7, bass: 7 },
        { rh: I, bass: 0 },
      ];
    case 'cadence-circle':
      return [
        { rh: I, bass: 0 },
        { rh: vi, bass: minor ? 8 : 9 },
        { rh: ii, bass: 2 },
        { rh: V7, bass: 7 },
        { rh: I, bass: 0 },
      ];
    case 'cadence-vofv':
      return [
        { rh: I, bass: 0 },
        { rh: [2, 6, 9], bass: 2 },
        { rh: V7, bass: 7 },
        { rh: I, bass: 0 },
      ];
    case 'cadence-n6':
      return [
        { rh: I, bass: 0 },
        { rh: [1, 5, 8], bass: 5 },
        { rh: V7, bass: 7 },
        { rh: I, bass: 0 },
      ];
    case 'cadence-aug6':
      return [
        { rh: I, bass: 0 },
        // in major the German 6th before I6/4 spells its ♭3 as ♯2 (rising to the 3rd: MT21c, OMT1-alt; owner 2026-12-07)
        { rh: [0, 3, 6], bass: 8, ...(minor ? {} : { spell: [3, 1, 1] as [number, number, number] }) },
        { rh: I, bass: 7 },
        { rh: V7, bass: 7 },
        { rh: I, bass: 0 },
      ];
    case 'cadence-plagal':
      return [
        { rh: I, bass: 0 },
        { rh: V7, bass: 7 },
        { rh: I, bass: 0 },
        { rh: IV, bass: 5 },
        { rh: I, bass: 0 },
      ];
    case 'cadence-deceptive':
      // voice-leading ledger part 2 (2026-12-08): the complete V7 over its root (B D F above G) — its tones fall by step into
      // vi with the 3rd doubled (the textbook resolution); the 3-note V7 (B F G) could only reach vi by a leap or parallel 8ves
      return [
        { rh: I, bass: 0 },
        { rh: IV, bass: 5 },
        { rh: V7f, bass: 7 },
        { rh: vi, bass: minor ? 8 : 9 },
        { rh: ii, bass: 5 },
        { rh: V7f, bass: 7 },
        { rh: I, bass: 0 },
      ];
    // ── canon wave 3 (canon-waves-3-4-sources.md §3.1–3.7)
    case 'cadence-half':
      // §3.1: the half cadence ends the phrase on a root-position V triad (OMT1-cad), the bass doubled; I–V, then IV–V (IV
      // doubles its bass, OMT2-4.03), then ii6–V (minor: ii°6, the ii in first inversion) — IV before ii, never after
      return [
        { rh: I, bass: 0 },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0 },
        { rh: IV, bass: 5, dbl: [5] },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0 },
        { rh: ii, bass: 5 },
        { rh: V, bass: 7, dbl: [7], dur: 4 },
      ];
    case 'cadence-phc':
      // §3.2 (verified parts only): minor, iv6–V, the bass ♭6 → 5 by a half step (W-phc; OMT2-4.11); iv6 doubles its 3rd
      // (the bass ♭6) or its root (SFCM-12); the V a root-position triad, not a 7th, and the phrase stops on it. The level
      // starts with the 3rd on top: iv6 then doubles its root and every voice moves by step or a 3rd, no augmented 2nd
      return [
        { rh: I, bass: 0 },
        { rh: IV, bass: 8, dbl: [8, 5] },
        { rh: V, bass: 7, dbl: [7], dur: 4 },
      ];
    case 'cadence-inv':
      // §3.3 / §3.4: the dominant 7th inverted, to the tonic — V4/3–I6 (bass 2–3), V4/2–I6 (the 7th in the bass falls to
      // 3), V6/5–I (bass 7–1): each V7 inversion holds its four tones (no doubling); the tonic doubles any tone (never the leading tone)
      return [
        { rh: I, bass: 0 },
        { rh: V7f, bass: 2 },
        { rh: I, bass: minor ? 3 : 4 },
        { rh: V7f, bass: 5 },
        { rh: I, bass: minor ? 3 : 4 },
        { rh: V7f, bass: 11 },
        { rh: I, bass: 0, dbl: [0], dur: 4 },
      ];
    case 'cadence-rcm8':
      // §3.6, RCM 2022 Level 8 as printed: I–IV–V6/4–5/3–I (the cadential 6/4 resolving to the V triad)
      return [
        { rh: I, bass: 0, dbl: [0] },
        { rh: IV, bass: 5, dbl: [5] },
        { rh: I, bass: 7, dbl: [7] },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0, dbl: [0], dur: 4 },
      ];
    case 'cadence-rcm9':
      // §3.6, RCM 2022 Levels 9–10 as printed: I–VI–IV–V6/4–V8–7–I (minor i–VI–iv–V6/4–V7–i): the 6/4 doubles its bass
      // (SFCM-12), and the octave above the bass falls to the 7th
      return [
        { rh: I, bass: 0, dbl: [0] },
        { rh: vi, bass: minor ? 8 : 9, dbl: [minor ? 8 : 9] },
        { rh: IV, bass: 5, dbl: [5] },
        { rh: I, bass: 7, dbl: [7] },
        { rh: V7f, bass: 7 },
        { rh: I, bass: 0, dbl: [0], dur: 4 },
      ];
    case 'cadence-octave': {
      // §3.7, the rule of the octave after Fenaroli (1775), major, up and down: a chord on each bass degree (GETT; DEM-M;
      // W-ro); any chord tone but the leading tone may be doubled (the sources name no doubling) — up: I, V4/3, I6, ii6/5, V, IV6, V6/5, I; down: I, V6, V4/3 of V, V, V4/2, I6, V4/3, I
      const V43 = { rh: V7f, bass: 2 };
      return [
        { rh: I, bass: 0 },
        V43,
        { rh: I, bass: 4 },
        { rh: [5, 9, 0, 2], bass: 5 },
        { rh: V, bass: 7 },
        { rh: IV, bass: 9 },
        { rh: V7f, bass: 11 },
        { rh: I, bass: 0 },
        { rh: V, bass: 11 },
        { rh: [2, 6, 9, 0], bass: 9 },
        { rh: V, bass: 7 },
        { rh: V7f, bass: 5 },
        { rh: I, bass: 4 },
        V43,
        { rh: I, bass: 0, dur: 4 },
      ];
    }
    // ── classical harmony gaps (owner 2026-12-19; standard texts: Aldwell & Schachter, Harmony and Voice Leading; Kostka &
    // Payne, Tonal Harmony): four parts = the bass and the right hand's three voices; each chord's tendency tones resolve
    // (`res`), the leading tone of the key or of the tonicised chord is never doubled (`lt`)
    case 'cadence-vii7': {
      // the leading-tone 7th chord to the tonic: vii°ø7 in major (B D F A), vii°7 in minor (B D F A♭); the leading tone
      // rises, the chordal 7th falls a step, the diminished 5th falls to the 3rd; root position, 4/3 and 6/5, each to the
      // tonic (the 6/5 to I6: the bass D rising to E, since D–A falling to C–G would be parallel 5ths) (A&S: vii°7 chords)
      const sev = minor ? 8 : 9;
      const vii = [11, 2, 5, sev];
      const res: [number, number][] = [[11, 0], [sev, 7], [5, minor ? 3 : 4]];
      const I6 = minor ? 3 : 4;
      return [
        { rh: I, bass: 0 },
        { rh: vii, bass: 11, res },
        { rh: I, bass: 0 },
        { rh: vii, bass: 5, res },
        { rh: I, bass: I6 },
        { rh: vii, bass: 2, res },
        { rh: I, bass: I6, dur: 4 },
      ];
    }
    case 'cadence-v7v': {
      // V7/V (D F♯ A C in C) in 6/5 and 4/3 to V (the root position would leave the A without a smooth way to V's 5th, the 4/2 a
      // leap): the leading tone F♯ rises to G, the 7th C falls to B
      const res: [number, number][] = [[6, 7], [0, 11]];
      const V7v = [2, 6, 9, 0];
      return [
        { rh: I, bass: 0 },
        { rh: V7v, bass: 6, res, lt: 6 },
        { rh: V, bass: 7, dbl: [7] },
        { rh: V7v, bass: 9, res, lt: 6 },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0, dur: 4 },
      ];
    }
    case 'cadence-secdom':
      // V7/vi and V7/ii in inversion, each to its goal (A&S: secondary dominants): V6/5/vi (E G♯ B D) → vi, the leading
      // tone G♯ rises to A, the 7th D falls to C; V4/3/ii (A C♯ E G) → ii, C♯ rises to D, G falls to F; then V7 → I
      return [
        { rh: I, bass: 0 },
        { rh: [4, 8, 11, 2], bass: 8, lt: 8, res: [[8, 9], [2, 0]] },
        { rh: vi, bass: 9 },
        { rh: [9, 1, 4, 7], bass: 4, lt: 1, res: [[1, 2], [7, 5]] },
        { rh: ii, bass: 2 },
        { rh: V7f, bass: 7 },
        { rh: I, bass: 0, dur: 4 },
      ];
    case 'cadence-vii7v': {
      // the leading-tone 7th of V (F♯ A C E♭ in C, the same chord in major and minor): F♯ rises to G, E♭ falls to D, C falls
      // to B; root position and 6/5
      const res: [number, number][] = [[6, 7], [3, 2], [0, 11]];
      const vv = [6, 9, 0, 3];
      return [
        { rh: I, bass: 0 },
        { rh: vv, bass: 6, res, lt: 6 },
        { rh: V, bass: 7, dbl: [7] },
        { rh: vv, bass: 9, res, lt: 6 },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0, dur: 4 },
      ];
    }
    case 'cadence-secdom2':
      // V7/iii (B D♯ F♯ A) → iii, the leading tone D♯ rises to E, the 7th A falls to G; V4/3/IV (C E G B♭) → IV, E rises to
      // F, B♭ falls to A
      return [
        { rh: I, bass: 0 },
        { rh: [11, 3, 6, 9], bass: 3, lt: 3, res: [[3, 4], [9, 7]] },
        { rh: [4, 7, 11], bass: 4 },
        { rh: [0, 4, 7, 10], bass: 7, lt: 4, res: [[4, 5], [10, 9]] },
        { rh: IV, bass: 5 },
        { rh: V7f, bass: 7 },
        { rh: I, bass: 0, dur: 4 },
      ];
    case 'cadence-chorale':
      // a four-part phrase from Roman numerals and figures: I–V6–vi–iii6–IV–I6–ii6/5–V–I over a bass that descends by step
      // (minor: i–V6–VI–III6–iv–i6–ii°6/5–V–i); the 7th of ii6/5 falls to the 3rd of V
      return minor
        ? [
            { rh: I, bass: 0 },
            { rh: V, bass: 11 },
            { rh: [8, 0, 3], bass: 8 },
            { rh: [3, 7, 10], bass: 7 },
            { rh: IV, bass: 5 },
            { rh: I, bass: 3 },
            { rh: [2, 5, 8, 0], bass: 5, res: [[0, 11]] },
            { rh: V, bass: 7, dbl: [7] },
            { rh: I, bass: 0, dur: 4 },
          ]
        : [
            { rh: I, bass: 0 },
            { rh: V, bass: 11 },
            { rh: vi, bass: 9 },
            { rh: [4, 7, 11], bass: 7 },
            { rh: IV, bass: 5 },
            { rh: I, bass: 4 },
            { rh: [2, 5, 9, 0], bass: 5, res: [[0, 11]] },
            { rh: V, bass: 7, dbl: [7] },
            { rh: I, bass: 0, dur: 4 },
          ];
    case 'cadence-it6':
      // the Italian 6th (♭6, 1, ♯4: A♭ C F♯ in C): the tonic is doubled; the two outer notes spread to 5 (A♭ and F♯ to G),
      // to V, or to the cadential I6/4 and V (Kostka-Payne: augmented sixth chords)
      return [
        { rh: I, bass: 0 },
        { rh: [8, 0, 6], bass: 8, dbl: [0], res: [[6, 7]] },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0 },
        { rh: [8, 0, 6], bass: 8, dbl: [0], res: [[6, 7]] },
        { rh: I, bass: 7, dbl: [7] },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0, dur: 4 },
      ];
    case 'cadence-fr6':
      // the French 6th (♭6, 1, 2, ♯4: A♭ C D F♯): to V the ♯4 rises to 5, ♭6 falls to 5, 1 falls to 7 and 2 stays; or to I6/4 and V
      return [
        { rh: I, bass: 0 },
        { rh: [8, 0, 2, 6], bass: 8, res: [[6, 7], [0, 11], [2, 2]] },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0 },
        { rh: [8, 0, 2, 6], bass: 8, res: [[6, 7]] },
        { rh: I, bass: 7, dbl: [7] },
        { rh: V, bass: 7, dbl: [7] },
        { rh: I, bass: 0, dur: 4 },
      ];
    case 'cadence-ct7':
      // the common-tone diminished 7th of the tonic (C E♭ F♯ A over C): the root stays in the bass, E♭ and F♯ rise to E and
      // G, A falls to G (A&S: common-tone diminished seventh chords), then V7 – I
      return [
        { rh: I, bass: 0 },
        { rh: [3, 6, 9], bass: 0, res: [[3, 4], [6, 7], [9, 7]] },
        { rh: I, bass: 0 },
        { rh: V7f, bass: 7 },
        { rh: I, bass: 0, dur: 4 },
      ];
    case 'cadence-modd':
      // modulation by a pivot chord to a closely related key (Kostka-Payne: common-chord modulation): major to the
      // dominant through vi (= ii of G), then V6/5 and I of the new key, and its cadence ii–V4/3–I; minor to the relative
      // major through iv (= ii of E♭)
      return minor
        ? [
            { rh: I, bass: 0 },
            { rh: [5, 8, 0], bass: 5 },
            { rh: [10, 2, 5, 8], bass: 2, lt: 2, res: [[2, 3], [8, 7]] },
            { rh: [3, 7, 10], bass: 3, lt: 2 },
            { rh: [5, 8, 0], bass: 5, lt: 2 },
            { rh: [10, 2, 5, 8], bass: 5, lt: 2, res: [[2, 3], [8, 7]] },
            { rh: [3, 7, 10], bass: 3, lt: 2, dur: 4 },
          ]
        : [
            { rh: I, bass: 0 },
            { rh: vi, bass: 9 },
            { rh: [2, 6, 9, 0], bass: 6, lt: 6, res: [[6, 7], [0, 11]] },
            { rh: [7, 11, 2], bass: 7, lt: 6 },
            { rh: [9, 0, 4], bass: 9, lt: 6 },
            { rh: [2, 6, 9, 0], bass: 9, lt: 6, res: [[6, 7], [0, 11]] },
            { rh: [7, 11, 2], bass: 7, lt: 6, dur: 4 },
          ];
    case 'cadence-chrom':
      // chromatic voice leading: the leading-tone 7th of ii (C♯ E G B♭ in C) between I and ii, the bass rising C – C♯ – D;
      // its 7th B♭ falls to A (A&S: chromatic passing chords)
      return [
        { rh: I, bass: 0 },
        { rh: [1, 4, 7, 10], bass: 1, lt: 1, res: [[10, 9]] },
        { rh: ii, bass: 2 },
        { rh: V7f, bass: 7 },
        { rh: I, bass: 0, dur: 4 },
      ];
    case 'cadence-dim7piv':
      // the diminished 7th as a pivot: one chord, C♯ E G B♭, is the vii°7 of D (to ii: C♯ rises to D, B♭ falls to A) and,
      // read from E, the vii°7 of F (to IV: E rises to F, B♭ falls to A, D♭ falls to C): its four notes name four leading
      // tones (Kostka-Payne: the diminished 7th as a pivot chord)
      return [
        { rh: I, bass: 0 },
        { rh: [1, 4, 7, 10], bass: 1, lt: 1, res: [[10, 9]] },
        { rh: ii, bass: 2 },
        { rh: V7f, bass: 7 },
        { rh: I, bass: 0 },
        { rh: [1, 4, 7, 10], bass: 4, lt: 4, res: [[10, 9], [1, 0]] },
        { rh: IV, bass: 5 },
        { rh: V7f, bass: 7 },
        { rh: I, bass: 0, dur: 4 },
      ];
    case 'cadence-picardy':
      // Minor key, ending on the major tonic (tierce de Picardie).
      return [
        { rh: I, bass: 0 },
        { rh: IV, bass: 5 },
        { rh: V7, bass: 7 },
        { rh: [0, 4, 7], bass: 0 },
      ];
    default:
      return [
        { rh: I, bass: 0 },
        { rh: IV, bass: 5 },
        { rh: V, bass: 7 },
        { rh: I, bass: 0 },
      ];
  }
}
const CAD_T: Record<string, T2> = {
  'cadence-1': t('I–IV–V–I', 'I–IV–V–I'),
  'cadence-64': t('I–IV–I6/4–V7–I', 'I–IV–I6/4–V7–I'),
  'cadence-ii6': t('I–ii6–V7–I', 'I–ii6–V7–I'),
  'cadence-circle': t('I–vi–ii–V7–I', 'I–vi–ii–V7–I'),
  'cadence-vofv': t('I–V/V–V7–I', 'I–V/V–V7–I'),
  'cadence-n6': t('I–N6–V7–I (Neapolitan)', 'I–N6–V7–I (נפוליטני)'),
  'cadence-aug6': t('I–Ger+6–I6/4–V7–I', 'I–Ger+6–I6/4–V7–I'),
  'cadence-plagal': t('I–V7–I–IV–I (plagal "Amen")', 'I–V7–I–IV–I (פלגאלית "אמן")'),
  'cadence-deceptive': t('I–IV–V7–vi (deceptive)–ii–V7–I', 'I–IV–V7–vi (מטעה)–ii–V7–I'),
  'cadence-picardy': t('i–iv–V7–I (Picardy 3rd)', 'i–iv–V7–I (טרצה פיקרדית)'),
  // canon wave 3: named after their chords (the terms "evaded" / "IAC" are disputed: canon-waves-3-4-sources.md §3.3–3.4)
  'cadence-half': t('Half cadences: I–V, I–IV–V, I–ii6–V', 'קדנצות חצויות: I–V, I–IV–V, I–ii6–V'),
  'cadence-inv': t('Inverted V7 to the tonic: V4/3–I6, V4/2–I6, V6/5–I', 'V7 בהיפוך אל הטוניקה: V4/3–I6, V4/2–I6, V6/5–I'),
  'cadence-rcm8': t('I–IV–V6/4–5/3–I', 'I–IV–V6/4–5/3–I'),
  'cadence-rcm9': t('I–vi–IV–V6/4–V7–I (the octave falls to the 7th)', 'I–vi–IV–V6/4–V7–I (האוקטבה יורדת לספטימה)'),
  'cadence-vii7': t('I–vii°ø7–I (root, 4/3, 6/5)', 'I–vii°ø7–I (יסודי, 4/3, 6/5)'),
  'cadence-v7v': t('V7/V to V: 6/5 and 4/3', 'V7/V אל V: 6/5 ו-4/3'),
  'cadence-secdom': t('V6/5/vi–vi and V4/3/ii–ii', 'V6/5/vi–vi ו-V4/3/ii–ii'),
  'cadence-vii7v': t('vii°7/V to V: root and 6/5', 'vii°7/V אל V: יסודי ו-6/5'),
  'cadence-secdom2': t('V6/5/iii–iii and V4/3/IV–IV', 'V6/5/iii–iii ו-V4/3/IV–IV'),
  'cadence-chorale': t('I–V6–vi–iii6–IV–I6–ii6/5–V–I', 'I–V6–vi–iii6–IV–I6–ii6/5–V–I'),
  'cadence-it6': t('I–It+6–V and I–It+6–I6/4–V', 'I–It+6–V ו-I–It+6–I6/4–V'),
  'cadence-fr6': t('I–Fr+6–V and I–Fr+6–I6/4–V', 'I–Fr+6–V ו-I–Fr+6–I6/4–V'),
  'cadence-ct7': t('I–CT°7–I–V7–I', 'I–CT°7–I–V7–I'),
  'cadence-modd': t('I–vi (= ii)–V6/5–I of G, cadence in G', 'I–vi (= ii)–V6/5–I של G, קדנצה ב־G'),
  'cadence-chrom': t('I–vii°7/ii–ii–V7–I (bass C–C♯–D)', 'I–vii°7/ii–ii–V7–I (בס C–C♯–D)'),
  'cadence-dim7piv': t('vii°7 as a pivot: to ii and to IV', 'vii°7 כציר: אל ii ואל IV'),
  'cadence-octave': t('The rule of the octave (Fenaroli), up and down', 'כלל האוקטבה (פנרולי), עולה ויורד'),
};
/**
 * The same cadences in a minor key, numbered as cadenceProg writes them (JAZZ-CADENCE-INVENTORY §3.4 item 2): the tonic
 * and subdominant minor (i, iv), the supertonic diminished (ii°: D F A♭ in C minor), the submediant major (VI: A♭ C E♭),
 * the dominant with the raised 7th (V7). ii° over the subdominant bass is ii°6.
 */
const CAD_T_MINOR: Record<string, T2> = {
  'cadence-64': t('i–iv–i6/4–V7–i', 'i–iv–i6/4–V7–i'),
  'cadence-ii6': t('i–ii°6–V7–i', 'i–ii°6–V7–i'),
  'cadence-circle': t('i–VI–ii°–V7–i', 'i–VI–ii°–V7–i'),
  'cadence-n6': t('i–N6–V7–i (Neapolitan)', 'i–N6–V7–i (נפוליטני)'),
  'cadence-aug6': t('i–Ger+6–i6/4–V7–i', 'i–Ger+6–i6/4–V7–i'),
  'cadence-plagal': t('i–V7–i–iv–i (plagal "Amen")', 'i–V7–i–iv–i (פלגאלית "אמן")'),
  'cadence-deceptive': t('i–iv–V7–VI (deceptive)–ii°6–V7–i', 'i–iv–V7–VI (מטעה)–ii°6–V7–i'),
  'cadence-picardy': t('i–iv–V7–I (Picardy 3rd)', 'i–iv–V7–I (טרצה פיקרדית)'),
  'cadence-1': t('i–iv–V–i', 'i–iv–V–i'),
  'cadence-half': t('Half cadences: i–V, i–iv–V, i–ii°6–V', 'קדנצות חצויות: i–V, i–iv–V, i–ii°6–V'),
  'cadence-phc': t('Phrygian half cadence: i–iv6–V', 'קדנצה חצויה פריגית: i–iv6–V'),
  'cadence-inv': t('Inverted V7 to the tonic: V4/3–i6, V4/2–i6, V6/5–i', 'V7 בהיפוך אל הטוניקה: V4/3–i6, V4/2–i6, V6/5–i'),
  'cadence-rcm8': t('i–iv–V6/4–5/3–i', 'i–iv–V6/4–5/3–i'),
  'cadence-rcm9': t('i–VI–iv–V6/4–V7–i (the octave falls to the 7th)', 'i–VI–iv–V6/4–V7–i (האוקטבה יורדת לספטימה)'),
  'cadence-vii7': t('i–vii°7–i (root, 4/3, 6/5)', 'i–vii°7–i (יסודי, 4/3, 6/5)'),
  'cadence-v7v': t('V7/V to V: 6/5 and 4/3', 'V7/V אל V: 6/5 ו-4/3'),
  'cadence-vii7v': t('vii°7/V to V: root and 6/5', 'vii°7/V אל V: יסודי ו-6/5'),
  'cadence-chorale': t('i–V6–VI–III6–iv–i6–ii°6/5–V–i', 'i–V6–VI–III6–iv–i6–ii°6/5–V–i'),
  'cadence-it6': t('i–It+6–V and i–It+6–i6/4–V', 'i–It+6–V ו-i–It+6–i6/4–V'),
  'cadence-fr6': t('i–Fr+6–V and i–Fr+6–i6/4–V', 'i–Fr+6–V ו-i–Fr+6–i6/4–V'),
  'cadence-modd': t('i–iv (= ii)–V6/5–I of E♭, cadence in E♭', 'i–iv (= ii)–V6/5–I של E♭, קדנצה ב־E♭'),
};
const TOP_T = [t('root on top', 'שורש למעלה'), t('3rd on top', 'טרצה למעלה'), t('5th on top', 'קווינטה למעלה')];



/** The classical harmony kinds (owner 2026-12-19): planned like the canon wave 3 ones, with each chord's own leading tone and
 *  its tendency tones (CadStep.lt, .res). */
export const CAD_TENDENCY = ['cadence-vii7', 'cadence-v7v', 'cadence-secdom', 'cadence-vii7v', 'cadence-secdom2', 'cadence-chorale', 'cadence-it6', 'cadence-fr6', 'cadence-ct7', 'cadence-modd', 'cadence-chrom', 'cadence-dim7piv'];
/** The canon wave 3 cadence kinds: planned over the whole progression (planCadence), not chord by chord. */
// (voice-leading ledger part 2, 2026-12-08: the deceptive cadence too - chord by chord its RH leapt a 4th into vi)
const CAD_PLANNED = new Set(['cadence-half', 'cadence-phc', 'cadence-inv', 'cadence-rcm8', 'cadence-rcm9', 'cadence-octave', 'cadence-deceptive', ...CAD_TENDENCY]);

/**
 * The voiced cadence (one engine for the cadence drills and the classical left-hand patterns over them): per chord its
 * bass pitch and its right-hand voicing — planned over the whole progression for the canon-wave-3 kinds, else chord by
 * chord with the smallest motion.
 */
export function cadenceVoices(kind: string, minor: boolean, key: number, pos: number): { prog: CadStep[]; bass: number[]; rh: number[][] } {
  const prog = cadenceProg(kind, minor);
  return { prog, ...voiceCadenceSteps(prog, key, pos, CAD_PLANNED.has(kind)) };
}

function genCadence(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const pos = Math.min(2, Math.max(0, s.option ?? 0));
  const { prog, bass, rh } = cadenceVoices(s.kind, !!s.minor, key, pos);
  let at = 0;
  const spells: { beat: number; pc: number; name: string }[] = [];
  const evs: ChordEv[] = prog.map((c, i) => {
    const pcs = c.rh.map((p) => p + key);
    const bassP = bass[i];
    const v = rh[i];
    const notes: SN[] = [];
    if (s.hands !== 'R') notes.push({ pitch: bassP, hand: 'L' });
    if (s.hands !== 'L') for (const p of v) notes.push({ pitch: p, hand: 'R' });
    const all = [...pcs, c.bass + key];
    const beat = at;
    const dur = c.dur ?? 2;
    at += dur;
    // a written name (offset, semitones and letters above the tonic: the German 6th's ♯2 in major)
    if (c.spell) spells.push({ beat, pc: mod(key + c.spell[0], 12), name: spellUp(keyName(key), c.spell[0], c.spell[2]) });
    return {
      beat,
      dur,
      notes,
      required: s.hands === 'L' ? [c.bass + key] : all,
      allowed: all,
    };
  });
  const ttl = title(
    [
      t(`${keyLabel(s)} ${s.minor ? 'minor' : 'major'} cadence`, `קדנצה ${keyLabel(s)} ${s.minor ? 'מינור' : "מז׳ור"}`),
      (s.minor ? CAD_T_MINOR[s.kind] : undefined) ?? CAD_T[s.kind] ?? CAD_T['cadence-1'],
      TOP_T[pos],
    ],
    s,
  );
  const d = chordDrill(s, evs, ttl, 60);
  for (const x of spells) for (const n of d.notes) if (Math.abs(n.beat - x.beat) < 1e-6 && mod(n.pitch, 12) === x.pc) n.spell = x.name;
  return d;
}

// ───────────────────────────── F: fingers ─────────────────────────────

const FIVE_PATTERNS = [
  [0, 1, 2, 3, 4, 3, 2, 1],
  [0, 2, 1, 3, 2, 4, 3, 1],
  [0, 1, 0, 2, 0, 3, 0, 4],
];

function genFive(s: DrillSpec): Drill {
  const ints = s.minor ? SCALE_INTERVALS.natural : SCALE_INTERVALS.major;
  const base = rhBase(s.key);
  const pat = FIVE_PATTERNS[Math.min(FIVE_PATTERNS.length - 1, s.option ?? 0)];
  const seq = [...pat, ...pat, 0];
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const steps: Step[] = seq.map((d) =>
    handsUsed.map((h) => ({
      pitch: degPitch(h === 'R' ? base : base - 12, ints, d),
      hand: h,
      finger: h === 'R' ? d + 1 : 5 - d,
    })),
  );
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  const ttl = title(
    [t(`${keyLabel(s)} five-finger pattern ${pat.map((d) => d + 1).join('-')}`, `חמש אצבעות ${keyLabel(s)} ${pat.map((d) => d + 1).join('-')}`)],
    s,
  );
  return finish(s, buf, ttl, goalOf(s, true), bpmFor(2.2, perBeat));
}

/**
 * SPEC-PIANO-DEPTH B2.2 A2.1-A3.3 (Touch · articulation, Levels 1-3): the written slurs and staccato dots of the
 * grades' first pieces, on the app's own technical figures (the five-finger pattern or a scale), no generated tune.
 * Option 0: two-note slurs (pairs joined, released between pairs); 1: two slurred, two staccato, in groups of four;
 * 2: three slurred, one staccato. The notes carry `slur` / `stac`, the staff draws them and `goal.marks = 'artic'` is
 * the one existing reader (touch.ts articulationOf: a dot released within 60 % of the gap, a slur joined to the next
 * note). With `octaves` the figure is a scale, else the five-finger pattern; each hand's notes are grouped on their own.
 */
const ART_GROUP_T: readonly T2[] = [t('two-note slurs', 'קשתות של שני צלילים'), t('two slurred, two staccato', 'שניים בקשת, שניים בסטקטו'), t('three slurred, one staccato', 'שלושה בקשת, אחד בסטקטו')];
function genArtGroup(s: DrillSpec): Drill {
  const op = Math.max(0, Math.min(2, s.option ?? 0));
  const base = s.octaves ? genScale({ ...s, kind: 'scale', option: undefined }) : genFive({ ...s, kind: 'five', option: undefined });
  const size = op === 0 ? 2 : 4;
  const notes: ExpNote[] = base.notes.map((n) => ({ ...n }));
  let slurId = 1;
  for (const h of ['R', 'L'] as const) {
    const idx = notes.map((n, i) => ({ n, i })).filter((x) => x.n.hand === h).sort((a, b) => a.n.beat - b.n.beat || a.i - b.i);
    for (let g = 0; g + size <= idx.length; g += size) {
      const grp = idx.slice(g, g + size);
      const joined = op === 0 ? grp : op === 1 ? grp.slice(0, 2) : grp.slice(0, 3);
      const sid = slurId++;
      for (const x of joined) notes[x.i].slur = sid;
      if (op > 0) for (const x of grp.slice(joined.length)) notes[x.i].stac = true;
    }
  }
  const say = ART_GROUP_T[op];
  return { ...base, itemId: itemIdOf(s), spec: { ...base.spec, kind: s.kind, option: s.option }, notes, title: { en: `${base.title.en} · ${say.en}`, he: `${base.title.he} · ${say.he}` }, goal: { ...base.goal, marks: 'artic' } };
}

/** Hanon No. 1 (Part I), the one pattern encoded exactly: C-E-F-G-A-G-F-E up by step, mirrored down. */
export const HANON_1 = [0, 2, 3, 4, 5, 4, 3, 2];
/** Hanon-style sequential 5-finger patterns (not Hanon's own numbers). */
export const HANON_STYLE: number[][] = [
  [0, 1, 2, 3, 4, 3, 2, 1],
  [0, 2, 1, 3, 2, 4, 3, 1],
  [0, 4, 3, 2, 1, 2, 3, 4],
  [0, 2, 4, 3, 2, 1, 2, 3],
  [0, 1, 0, 2, 0, 3, 0, 4],
  [0, 2, 1, 2, 3, 2, 3, 4],
];

/** A motif as it is sequenced (owner 2026-12-17): a motif that ends on the degree the next group starts on (its own first
 *  note one step up, degree 1) would play that note twice at every group boundary, so its last note is left out. */
export const sequenced = (motif: readonly number[]): number[] => (motif[motif.length - 1] === motif[0] + 1 ? motif.slice(0, -1) : [...motif]);

/** Sequence a motif up by step `steps` times, then the mirrored motif down from the top, ending on the tonic. No group
 *  repeats the note the one before it ended on (see `sequenced`). */
function sequenceMotif(motif0: number[], steps: number, downSteps = steps): { deg: number; up: boolean; group: number[] }[] {
  const motif = sequenced(motif0);
  const out: { deg: number; up: boolean; group: number[] }[] = [];
  for (let s = 0; s < steps; s++) for (const m of motif) out.push({ deg: s + m, up: true, group: motif.map((x) => x + s) });
  const mirror = motif.map((m) => -m);
  const top = steps + Math.max(...motif) - 1;
  for (let s = 0; s < downSteps; s++)
    for (const m of mirror)
      out.push({
        deg: top - s + m,
        up: false,
        group: mirror.map((x) => x + top - s),
      });
  out.push({ deg: 0, up: false, group: [0] });
  // the turn at the top and the closing tonic can repeat a note too (a pattern that ends on its highest note): played once
  return out.filter((e, i) => i === 0 || e.deg !== out[i - 1].deg);
}

/** Finger by rank inside the 5-note group (RH thumb on the lowest; LH thumb on the highest). */
function rankFinger(group: number[], deg: number, hand: Hand): number | undefined {
  const distinct = [...new Set(group)].sort((a, b) => a - b);
  if (distinct.length > 5) return undefined;
  const rank = distinct.indexOf(deg);
  return hand === 'R' ? rank + 1 : 5 - rank;
}

function genHanon(s: DrillSpec): Drill {
  const exact = s.kind === 'hanon-1';
  const idx = Math.min(HANON_STYLE.length - 1, Math.max(0, (s.option ?? 1) - 1));
  const motif = exact ? HANON_1 : HANON_STYLE[idx];
  const ints = s.minor ? SCALE_INTERVALS.natural : SCALE_INTERVALS.major;
  const oct = Math.min(2, s.octaves ?? 2);
  const base = oct === 2 ? pitchIn(s.key, 48) : rhBase(s.key); // as printed: RH from C3, LH from C2
  // Hanon No. 1 as printed (Schirmer 1900): 14 groups up, 15 down (the last falls G-E-D-C-B-C-D-E), then C.
  const seq = sequenceMotif(motif, 7 * oct, exact ? 7 * oct + 1 : 7 * oct);
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const steps: Step[] = seq.map((e, i) =>
    handsUsed.map((h) => ({
      pitch: degPitch(h === 'R' ? base : base - 12, ints, e.deg),
      hand: h,
      finger: i === seq.length - 1 ? (h === 'R' ? 1 : 5) : rankFinger(e.group, e.deg, h),
    })),
  );
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  const name = exact
    ? t(`Hanon No. 1 in ${keyLabel(s)}`, `האנון מס׳ 1 ב־${keyLabel(s)}`)
    : t(`Hanon-style pattern ${idx + 1} in ${keyLabel(s)}`, `תבנית בסגנון האנון ${idx + 1} ב־${keyLabel(s)}`);
  return finish(s, buf, title([name], s), goalOf(s, true), bpmFor(2.2, perBeat));
}

/**
 * Hanon, The Virtuoso Pianist, Part I Nos. 2–20 (public domain, 1873; checked note by note against the Schirmer 1900
 * edition as typeset by the Mutopia Project, Mutopia-2015/07/23-2037). Scale degrees above the tonic, two octaves as
 * printed (RH from C3, LH an octave lower playing the same notes). Each group of eight 16ths is a figure on a base
 * degree: the ascent runs `n` groups from `start` up by step, the descent `dn` groups from `top` down by step. Hanon
 * changes the last group of a half where a note would repeat at the turn (`upLast`, `downLast`), No. 12 opens with a
 * narrower first group and closes with an extra one, and No. 20 ends on a two-note chord.
 */
export interface HanonDef {
  up: number[];
  down: number[];
  top: number;
  n?: number;
  dn?: number;
  start?: number;
  first?: number[];
  upLast?: number[];
  downLast?: number[];
  tail?: [number, number[]][];
  endR?: number[];
  endL?: number[];
}
export const HANON_PART1: Record<number, HanonDef> = {
  2: { up: [0, 2, 5, 4, 3, 4, 3, 2], down: [0, -3, -5, -4, -3, -4, -3, -2], top: 18 },
  3: { up: [0, 2, 5, 4, 3, 2, 3, 4], down: [0, -3, -5, -4, -3, -2, -3, -4], top: 18 },
  4: { up: [0, 1, 0, 2, 5, 4, 3, 2], down: [0, -1, 0, -3, -5, -4, -3, -2], top: 18 },
  5: { up: [0, 5, 4, 5, 3, 4, 2, 3], down: [0, 1, 0, 2, 1, 3, 2, 4], top: 14 },
  6: { up: [0, 5, 4, 5, 3, 5, 2, 5], down: [0, -5, -4, -5, -3, -5, -2, -5], top: 18, upLast: [0, 5, 4, 5, 3, 5, 2, 1], downLast: [0, -5, -4, -5, -3, -5, -2, -3] },
  7: { up: [0, 2, 1, 3, 2, 4, 3, 2], down: [0, -2, -1, -3, -2, -4, -3, -2], top: 18 },
  8: { up: [0, 2, 4, 5, 3, 4, 2, 3], down: [0, -2, -4, -5, -3, -4, -2, -3], top: 18 },
  9: { up: [0, 2, 3, 2, 4, 3, 5, 4], down: [0, -2, -3, -2, -4, -3, -5, -4], top: 18, downLast: [0, -2, -3, -2, -4, -3, -4, -3] },
  10: { up: [0, 5, 4, 3, 2, 3, 2, 3], down: [0, -5, -4, -3, -2, -3, -2, -3], top: 18 },
  11: { up: [0, 2, 5, 4, 5, 4, 3, 4], down: [0, -3, -5, -4, -5, -4, -3, -4], top: 18 },
  12: { first: [4, 0, 2, 1, 0, 1, 2, 0], up: [5, 0, 2, 1, 0, 1, 2, 0], upLast: [5, 0, 2, 1, 0, 1, 2, 3], down: [0, 5, 3, 4, 5, 4, 3, 5], top: 13, tail: [[0, [0, 4, 2, 3, 4, 3, 2, 3]]] },
  13: { up: [2, 0, 3, 1, 4, 2, 3, 4], down: [2, 4, 1, 3, 2, 0, 1, 2], top: 14 },
  14: { up: [0, 1, 3, 2, 3, 2, 4, 3], down: [0, -1, -3, -2, -3, -2, -4, -3], top: 18 },
  15: { up: [0, 2, 1, 3, 2, 4, 3, 5], upLast: [0, 2, 1, 3, 2, 4, 3, 4], down: [0, -2, -1, -3, -2, -4, -3, -5], downLast: [0, -2, -1, -3, -2, -4, -3, -4], top: 18 },
  16: { up: [0, 2, 1, 2, 5, 4, 3, 4], down: [0, -3, -2, -3, -5, -4, -3, -4], top: 18 },
  17: { up: [0, 2, 5, 4, 6, 5, 4, 5], upLast: [0, 2, 5, 4, 6, 5, 4, 3], down: [0, -3, -5, -4, -6, -5, -4, -6], downLast: [0, -3, -5, -4, -6, -5, -4, -5], top: 18, dn: 13 },
  18: { up: [0, 1, 3, 2, 4, 3, 1, 2], down: [0, -1, -3, -2, -4, -3, -1, -2], top: 18 },
  19: { up: [0, 5, 3, 4, 5, 3, 2, 4], down: [0, -5, -3, -4, -5, -3, -2, -4], top: 18 },
  20: { start: 2, n: 15, up: [0, 2, 5, 7, 5, 4, 5, 3], upLast: [0, 2, 5, 7, 5, 4, 5, 2], down: [0, -2, -5, -7, -5, -6, -5, -7], downLast: [0, -2, -5, -7, -5, -6, -5, -6], top: 23, dn: 15, endR: [2, 7], endL: [0, 7] },
};
/** The Hanon numbers encoded (2–20). */
export const HANON_NUMBERS = Object.keys(HANON_PART1).map(Number);

/** One Hanon number as scale degrees: the 8-note groups in order, then the closing note(s) per hand. */
export function hanonDegrees(no: number): { groups: number[][]; endR: number[]; endL: number[] } {
  const h = HANON_PART1[no];
  if (!h) throw new Error(`Hanon No. ${no} is not encoded`);
  const n = h.n ?? 14;
  const dn = h.dn ?? 14;
  const start = h.start ?? 0;
  const groups: number[][] = [];
  for (let i = 0; i < n; i++) {
    const fig = i === 0 && h.first ? h.first : i === n - 1 && h.upLast ? h.upLast : h.up;
    groups.push(fig.map((x) => start + i + x));
  }
  for (let j = 0; j < dn; j++) {
    const fig = j === dn - 1 && h.downLast ? h.downLast : h.down;
    groups.push(fig.map((x) => h.top - j + x));
  }
  for (const [b, fig] of h.tail ?? []) groups.push(fig.map((x) => b + x));
  return { groups, endR: h.endR ?? [0], endL: h.endL ?? [0] };
}

/** Finger inside a group of up to five notes: RH thumb on the lowest and 5 on the highest (LH mirrored). */
function groupFinger(group: number[], deg: number, hand: Hand): number | undefined {
  const distinct = [...new Set(group)].sort((a, b) => a - b);
  if (distinct.length > 5) return undefined;
  const rank = distinct.indexOf(deg);
  const last = distinct.length - 1;
  if (hand === 'R') return rank === last ? 5 : rank + 1;
  return rank === 0 ? 5 : last - rank + 1;
}

function genHanonPart1(s: DrillSpec): Drill {
  const no = HANON_PART1[s.option ?? 2] ? (s.option ?? 2) : 2;
  const { groups, endR, endL } = hanonDegrees(no);
  const ints = SCALE_INTERVALS.major;
  const base = pitchIn(s.key, 47); // as printed: RH from C3 (B2–B♭3 in the other keys), LH an octave lower
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const steps: Step[] = groups.flatMap((g) => g.map((deg) => handsUsed.map((h) => ({ pitch: degPitch(h === 'R' ? base : base - 12, ints, deg), hand: h, finger: groupFinger(g, deg, h) }))));
  steps.push(
    handsUsed.flatMap((h) => {
      const ds = h === 'R' ? endR : endL;
      return ds.map((deg, i) => ({ pitch: degPitch(h === 'R' ? base : base - 12, ints, deg), hand: h, finger: ds.length === 1 ? (h === 'R' ? 1 : 5) : h === 'R' ? (i === 0 ? 1 : 5) : i === 0 ? 5 : 1 }));
    }),
  );
  const perBeat = s.perBeat ?? 4;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics, 0, 2);
  return finish(s, buf, title([t(`Hanon No. ${no} in ${keyLabel(s)}`, `האנון מס׳ ${no} ב־${keyLabel(s)}`)], s), goalOf(s, true), bpmFor(2.67, perBeat));
}

export const TRILL_PAIRS: [number, number][] = [
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 4],
  [4, 5],
];

function genTrill(s: DrillSpec): Drill {
  const pair = TRILL_PAIRS[Math.min(4, Math.max(0, s.option ?? 0))];
  const ints = SCALE_INTERVALS.major;
  const base = rhBase(s.key);
  const perBeat = s.perBeat ?? 4;
  const count = 4 * perBeat;
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const steps: Step[] = [];
  for (let i = 0; i <= count; i++) {
    const f = i % 2 === 0 ? pair[0] : pair[1];
    steps.push(
      handsUsed.map((h) => ({
        pitch: degPitch(h === 'R' ? base : base - 12, ints, h === 'R' ? f - 1 : 5 - f),
        hand: h,
        finger: f,
      })),
    );
  }
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  return finish(
    s,
    buf,
    title([t(`Trill ${pair[0]}-${pair[1]} in ${keyLabel(s)}`, `טריל ${pair[0]}-${pair[1]} ב־${keyLabel(s)}`), t(`${perBeat} per beat`, `${perBeat} לפעמה`)], s),
    goalOf(s, true),
    bpmFor(2.4, perBeat),
  );
}

function genRepeated(s: DrillSpec): Drill {
  const ints = SCALE_INTERVALS.major;
  const base = rhBase(s.key);
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const steps: Step[] = [];
  for (const d of [0, 1, 2, 3, 4, 3, 2, 1, 0])
    for (const f of [4, 3, 2, 1])
      steps.push(
        handsUsed.map((h) => ({
          pitch: degPitch(h === 'R' ? base : base - 12, ints, d),
          hand: h,
          finger: f,
        })),
      );
  const perBeat = s.perBeat ?? 4;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics, 0, 1 / perBeat);
  return finish(
    s,
    buf,
    title([t(`Repeated notes 4-3-2-1 in ${keyLabel(s)}`, `צלילים חוזרים 4-3-2-1 ב־${keyLabel(s)}`)], s),
    goalOf(s, true),
    bpmFor(2.4, perBeat),
  );
}

/** Held notes, Pischna / Dohnányi style: option 1 = hold 1 + 5 while 2-3-4 move; option 2 = hold the middle finger. */
function genHeldMore(s: DrillSpec): Drill {
  const ints = SCALE_INTERVALS.major;
  const base = rhBase(s.key);
  const buf = new Buf();
  const two = s.option === 2;
  const heldDeg = two ? [2] : [0, 4];
  const moving = two ? [0, 1, 3, 4, 3, 1, 0, 1] : [1, 2, 3, 2, 1, 2, 3, 2];
  const hs: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const tonicOf = (h: Hand) => (h === 'R' ? base : base - 12);
  const fing = (h: Hand, d: number) => (h === 'R' ? d + 1 : 5 - d);
  for (let half = 0; half < 4; half++) {
    const b0 = half * 2;
    for (const h of hs) for (const d of heldDeg) buf.add(b0, 2, [{ pitch: degPitch(tonicOf(h), ints, d), hand: h, finger: fing(h, d) }]);
    for (let i = 0; i < 4; i++) {
      const d = moving[(half % 2) * 4 + i];
      for (const h of hs) buf.add(b0 + i * 0.5, 0.5, [{ pitch: degPitch(tonicOf(h), ints, d), hand: h, finger: fing(h, d) }]);
    }
  }
  buf.add(
    8,
    1,
    hs.map((h) => ({ pitch: tonicOf(h), hand: h })),
  );
  const nm = two ? t(`hold the middle finger, the others move, in ${keyLabel(s)}`, `האצבע האמצעית מוחזקת, האחרות נעות, ב־${keyLabel(s)}`) : t(`hold 1 + 5, fingers 2-3-4 move, in ${keyLabel(s)}`, `1 ו-5 מוחזקות, 2-3-4 נעות, ב־${keyLabel(s)}`);
  return finish(s, buf, title([t('Held-note independence', 'עצמאות עם צלילים מוחזקים'), nm], s), goalOf(s, false), 60);
}

function genHeld(s: DrillSpec): Drill {
  if (s.option === 1 || s.option === 2) return genHeldMore(s);
  const ints = SCALE_INTERVALS.major;
  const base = rhBase(s.key);
  const buf = new Buf();
  const moving = [1, 2, 3, 4, 3, 2, 1, 2];
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  for (let bar = 0; bar < 2; bar++)
    for (let half = 0; half < 2; half++) {
      const b0 = bar * 4 + half * 2;
      for (let i = 0; i < 4; i++) {
        const d = moving[half * 4 + i];
        const sns: SN[] = [];
        for (const h of handsUsed) {
          const tonic = h === 'R' ? base : base - 12;
          if (i === 0)
            sns.push({
              pitch: degPitch(tonic, ints, 0),
              hand: h,
              finger: h === 'R' ? 1 : 5,
            });
          sns.push({
            pitch: degPitch(tonic, ints, d),
            hand: h,
            finger: h === 'R' ? d + 1 : 5 - d,
          });
        }
        // The held thumb (RH) / fifth finger (LH) sounds for 2 beats; the others move in 8ths.
        for (const n of sns) {
          const held = i === 0 && n.pitch === degPitch(n.hand === 'R' ? base : base - 12, ints, 0);
          buf.add(b0 + i * 0.5, held ? 2 : 0.5, [n]);
        }
      }
    }
  buf.add(
    8,
    1,
    handsUsed.map((h) => ({
      pitch: degPitch(h === 'R' ? base : base - 12, ints, 0),
      hand: h,
    })),
  );
  return finish(s, buf, title([t(`Held-note independence in ${keyLabel(s)}`, `עצמאות אצבעות עם צליל מוחזק ב־${keyLabel(s)}`)], s), goalOf(s, true), 60);
}

// ───────────────────────────── K: control (voicing, melody over Alberti) ─────────────────────────────

const PROG_VOICING = [
  [0, 4, 7],
  [5, 9, 0],
  [7, 11, 2],
  [0, 4, 7],
  [9, 0, 4],
  [2, 5, 9],
  [7, 11, 2],
  [0, 4, 7],
];

function triadFinger(v: number[], rootPc: number, hand: Hand): (number | undefined)[] {
  if (v.length !== 3) return v.map(() => undefined);
  const bottom = mod(v[0] - rootPc, 12);
  const which = bottom === 0 ? 0 : bottom === 7 ? 2 : 1;
  if (hand === 'R')
    return [
      [1, 3, 5],
      [1, 2, 5],
      [1, 3, 5],
    ][which];
  return [
    [5, 3, 1],
    [5, 3, 1],
    [5, 2, 1],
  ][which];
}

function genVoicingChords(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const hand: Hand = s.hands === 'L' ? 'L' : 'R';
  const [lo, hi] = hand === 'R' ? [60, 81] : [45, 64];
  let prev: number[] | null = null;
  const buf = new Buf();
  PROG_VOICING.forEach((c, i) => {
    const pcs = c.map((p) => p + key);
    const v: number[] = prev ? voiceNear(pcs, prev, lo, hi) : voiceNear(pcs, null, lo, hi, c[1] + key, hand === 'R' ? 72 : 57);
    prev = v;
    const fs = triadFinger(v, mod(c[0] + key, 12), hand);
    buf.add(
      i * 2,
      2,
      v.map((p, j) => ({
        pitch: p,
        hand,
        finger: fs[j],
        accent: j === v.length - 1,
      })),
    );
  });
  const g = goalOf({ ...s, dynamics: 'voicing' }, false);
  return finish(s, buf, title([t(`${keyLabel(s)} chords, top note louder`, `אקורדים ב־${keyLabel(s)}, הצליל העליון חזק יותר`)], s), g, 60);
}

const ALBERTI_PROG = [
  [0, 4, 7],
  [5, 9, 0],
  [11, 5, 7],
  [0, 4, 7],
];
const ALBERTI_ROOTS = [0, 5, 7, 0];

function genAlberti(s: DrillSpec, melody: boolean): Drill {
  const key = mod(s.key, 12);
  const buf = new Buf();
  // 4/4 in 8ths, or 2/4 in 16ths (Touch · balance L5: eight notes a bar either way, so the page stays readable)
  const per = s.perBeat ?? 2;
  const M = per === 4 ? 2 : 4;
  let prevL: number[] | null = null;
  let prevR: number[] | null = null;
  // Root-position I with the 5th on top inside E♭2…D4 (46–62) for C, G, F; other keys (A: the root would fall below 46)
  // use the same voicing a little lower (from E2, 40) — before this fix those keys produced empty notes.
  const I = ALBERTI_PROG[0].map((p) => p + key);
  const fits = voiceNear(I, null, 46, 62, ALBERTI_PROG[0][2] + key, 55).length === 3;
  const loL = fits ? 46 : 40;
  ALBERTI_PROG.forEach((c, bar) => {
    const pcs = c.map((p) => p + key);
    const v: number[] = prevL ? voiceNear(pcs, prevL, loL, 62) : voiceNear(pcs, null, loL, 62, c[2] + key, fits ? 55 : 52);
    prevL = v;
    const [lo, mid, hi] = v;
    const pat = [lo, hi, mid, hi];
    const fing = [5, 1, 3, 1];
    for (let i = 0; i < 8; i++) buf.add(bar * M + i / per, 1 / per, [{ pitch: pat[i % 4], hand: 'L', finger: fing[i % 4] }]);
    if (melody) {
      const rpcs = [ALBERTI_ROOTS[bar], ...c].map((p) => p + key);
      const rv: number[] = prevR ? voiceNear(rpcs.slice(1), prevR, 64, 84) : voiceNear(rpcs.slice(1), null, 64, 84, c[1] + key, 76);
      prevR = rv;
      buf.add(bar * M, M / 2, [{ pitch: rv[rv.length - 1], hand: 'R', accent: true }]);
      buf.add(bar * M + M / 2, M / 2, [{ pitch: rv[rv.length - 2], hand: 'R', accent: true }]);
    }
  });
  buf.add(4 * M, M / 2, [{ pitch: pitchIn(key, 46), hand: 'L', finger: 5 }, ...(melody ? [{ pitch: pitchIn(key, 72), hand: 'R' as Hand, accent: true }] : [])]);
  const g = goalOf(melody ? { ...s, dynamics: 'voicing' } : s, true, {
    hands: melody,
  });
  const name = melody
    ? t(`Melody over Alberti bass in ${keyLabel(s)}`, `מנגינה מעל בס אלברטי ב־${keyLabel(s)}`)
    : t(`Alberti bass I–IV–V7–I in ${keyLabel(s)}`, `בס אלברטי I–IV–V7–I ב־${keyLabel(s)}`);
  return finish(s, buf, title([name], s), g, bpmFor(2.0, per), M);
}

/**
 * The classical left hand (SPEC-ETUDES §8.3 / §10 Q10, owner decision 7 of 2026-12-18; SPEC-PIANO-DEPTH §6): the standard
 * accompaniment figures of the classical style over the cadence progressions of the cadence engine (`clh:<cadence kind>`;
 * cadenceProg, its smooth bass line cadenceBass and, hands together, the top voice of the voiced cadence). No melody is
 * composed: the right hand, when it plays, holds the cadence's own top voice. `option` is the figure:
 *  0 the bass line in quarters (each chord's bass on every beat);   1 drum bass (the bass in repeated 8ths);
 *  2 broken-octave ("Murky") bass in 8ths;                         3 the same in 16ths;
 *  4 block chords in quarters (the chordal accompaniment);         5 Alberti bass in 8ths (low-high-middle-high);
 *  6 waltz bass in 3/4 (bass, chord, chord; one chord a bar);      7 broken chord 1-5-8-5 in 8ths;
 *  8 Alberti bass in 16ths;                                        9 arpeggiated 1-5-10-5 in 8ths (the 10th, or the
 *                                                                    octave where the chord has no tone a 10th up).
 * The left hand's chord is the bass with the chord tones inside the octave above it, so an inversion's bass leads.
 */
export const CLH_FIGURES = 10;
const CLH_T: T2[] = [
  t('bass line in quarters', 'קו בס ברבעים'),
  t('drum bass in 8ths', 'בס תוף בשמיניות'),
  t('broken-octave bass in 8ths', 'בס באוקטבות שבורות בשמיניות'),
  t('broken-octave bass in 16ths', 'בס באוקטבות שבורות בשש־עשריות'),
  t('block chords in quarters', 'אקורדים סגורים ברבעים'),
  t('Alberti bass in 8ths', 'בס אלברטי בשמיניות'),
  t('waltz bass in 3/4', 'בס ואלס ב־3/4'),
  t('broken chords 1-5-8-5', 'אקורדים שבורים 1-5-8-5'),
  t('Alberti bass in 16ths', 'בס אלברטי בשש־עשריות'),
  t('arpeggiated 1-5-10-5', 'ארפג׳יו 1-5-10-5'),
];
/** The notes a beat of each figure (the spec's `perBeat`, so the level's ♩ reads the shared nps ladder). */
export const CLH_PER_BEAT = [1, 2, 2, 4, 1, 2, 1, 2, 4, 2];
function genClassicLH(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const kind = s.kind.slice(4);
  const fig = Math.min(CLH_FIGURES - 1, Math.max(0, s.option ?? 0));
  // the rule of the octave is voiced with the 5th on top (cadences-16: the other tops find no strict path)
  const { prog, rh } = cadenceVoices(kind, !!s.minor, key, kind === 'cadence-octave' ? 2 : 0);
  const line = cadenceBass(prog, key);
  const waltz = fig === 6;
  const buf = new Buf();
  const L = (pitch: number, finger?: number): SN => ({ pitch, hand: 'L', ...(finger ? { finger } : {}) });
  let at = 0;
  prog.forEach((c, i) => {
    const b = line[i];
    // hands together the right hand plays the top voice, so the left hand takes the other voices only: the chord's
    // pitch classes without that one (the leading tone on top is never sounded again below it)
    const top = Math.max(...rh[i]);
    const pcs = new Set([...c.rh.map((p) => p + key), c.bass + key].map((p) => mod(p, 12)));
    if (s.hands === 'RL') {
      // the left hand takes every chord tone but the top voice's (a note the right hand sounds is not doubled below it); a
      // figure needs three tones, so when that leaves only a dyad the top's pitch class goes back in (a triad under its 5th),
      // except the leading tone, never sounded again below it: there the bass's 5th joins (the V7 whose voicing left it out).
      // Else the Alberti and the broken chords degenerate to a bass note and one repeated tone, which reads as a bass line.
      const topPc = mod(top, 12);
      pcs.delete(topPc);
      pcs.add(mod(b, 12));
      if (pcs.size < 3) pcs.add(mod(topPc - key, 12) !== 11 ? topPc : mod(b + 7, 12));
    }
    const upper: number[] = [];
    for (let p = b + 1; p < b + 12; p++) if (pcs.has(mod(p, 12)) && mod(p, 12) !== mod(b, 12)) upper.push(p);
    if (!upper.length) upper.push(b + 12);
    const dur = waltz ? 3 : (c.dur ?? 2);
    const end = i === prog.length - 1;
    if (s.hands === 'RL') buf.add(at, dur, [{ pitch: Math.max(...rh[i]), hand: 'R', accent: true }]);
    if (end) {
      // the last chord held: the bass (with its octave in the octave figures), else the bass and its chord
      const fin = fig <= 1 ? [L(b, 5)] : fig <= 3 ? [L(b, 5), L(b + 12, 1)] : [b, ...upper].map((p) => L(p));
      buf.add(at, dur, fin);
      at += dur;
      return;
    }
    const near = (aim: number) => upper.reduce((x, y) => (Math.abs(y - aim) < Math.abs(x - aim) ? y : x));
    const tenth = [...pcs].map((pc) => b + 12 + mod(pc - b, 12)).filter((p) => p - b >= 15 && p - b <= 16 && mod(p, 12) !== mod(b, 12));
    const per = CLH_PER_BEAT[fig];
    const n = dur * per;
    const fifth = near(b + 7);
    const cycle: SN[][] = (() => {
      switch (fig) {
        case 0:
          return [[L(b)]];
        case 1:
          return [[L(b)]];
        case 2:
        case 3:
          return [[L(b, 5)], [L(b + 12, 1)]];
        case 4:
          return [[b, ...upper].map((p) => L(p))];
        case 5:
        case 8:
          return [[L(b, 5)], [L(upper[upper.length - 1], 1)], [L(upper[0], 3)], [L(upper[upper.length - 1], 1)]];
        case 6:
          return [[L(b, 5)], upper.map((p) => L(p)), upper.map((p) => L(p))];
        case 7:
          return [[L(b, 5)], [L(fifth, 2)], [L(b + 12, 1)], [L(fifth, 2)]];
        default:
          return [[L(b, 5)], [L(fifth, 2)], [L(tenth[0] ?? b + 12, 1)], [L(fifth, 2)]];
      }
    })();
    for (let k = 0; k < n; k++) buf.add(at + k / per, 1 / per, cycle[k % cycle.length]);
    at += dur;
  });
  // hands together: the bass climbs with the key (F♯ and up lie a 5th higher), so the figure's upper tones reached the
  // top voice (C3 PIANO_AUDIT: the hands never share a key); the right hand then takes the top voice an octave higher
  if (s.hands === 'RL') {
    const lhTop = Math.max(...buf.notes.filter((n) => n.hand === 'L').map((n) => n.pitch));
    const rhNotes = buf.notes.filter((n) => n.hand === 'R');
    if (Math.min(...rhNotes.map((n) => n.pitch)) - lhTop < 3) for (const n of rhNotes) n.pitch += 12;
  }
  const progT = (s.minor ? CAD_T_MINOR[kind] : undefined) ?? CAD_T[kind] ?? CAD_T['cadence-1'];
  const mm = s.minor ? t('minor', 'מינור') : t('major', 'מז׳ור');
  const ttl = title([t(`${keyLabel(s)} ${mm.en}: ${CLH_T[fig].en}`, `${keyLabel(s)} ${mm.he}: ${CLH_T[fig].he}`), progT, s.hands === 'RL' ? t('the right hand holds the top voice', 'יד ימין מחזיקה את הקול העליון') : null], s);
  const g = goalOf(s.hands === 'RL' ? { ...s, dynamics: 'voicing' } : s, fig !== 4 && fig !== 6, { hands: s.hands === 'RL' });
  return finish(s, buf, ttl, g, bpmFor(2.0, CLH_PER_BEAT[fig]), waltz ? 3 : 4);
}

// ───────────────────────────── X: advanced (polyrhythm; octaves use genScale) ─────────────────────────────

function genPoly(s: DrillSpec): Drill {
  if ((s.option ?? 0) >= 4) return genPolyFigures(s);
  // RH : LH. 0 = 3:2, 1 = 4:3, 2 = 2:3 (hands swapped), 3 = 3:4 (hands swapped).
  const [r, l] = (
    [
      [3, 2],
      [4, 3],
      [2, 3],
      [3, 4],
    ] as const
  )[Math.min(3, Math.max(0, s.option ?? 0))];
  const key = mod(s.key, 12);
  const base = rhBase(key);
  const buf = new Buf();
  const triad = [0, 4, 7];
  for (let b = 0; b < 4; b++) {
    for (let i = 0; i < r; i++) buf.add(b + i / r, 1 / r, [{ pitch: degPitch(base, triad, (b * r + i) % 3), hand: 'R' }]);
    for (let i = 0; i < l; i++) buf.add(b + i / l, 1 / l, [{ pitch: base - 12 + (i % 2 === 0 ? 0 : 7), hand: 'L' }]);
  }
  buf.add(4, 1, [
    { pitch: base, hand: 'R' },
    { pitch: base - 12, hand: 'L' },
  ]);
  return finish(
    s,
    buf,
    title([t(`Polyrhythm ${r}:${l} in ${keyLabel(s)}`, `פוליריתמיקה ${r}:${l} ב־${keyLabel(s)}`)], { ...s, hands: 'RL' }),
    { evenness: true, hands: true },
    50,
  );
}

/**
 * Polyrhythm with moving figures (RESEARCH-TOP-TIERS §4.1, T8): option 4 — the right hand runs the major scale in triplets
 * (3 a beat) against a left-hand broken chord in 16ths (4 a beat), the chord following I–IV–V7–I a beat each, two bars;
 * option 5 — swapped: the left hand's scale in 3 against the right hand's broken chords in 4. Rule-generated.
 */
function genPolyFigures(s: DrillSpec): Drill {
  const swapped = (s.option ?? 4) >= 5;
  const key = mod(s.key, 12);
  const base = rhBase(key);
  const buf = new Buf();
  const scale = [0, 2, 4, 5, 7, 9, 11];
  const chords = [[0, 4, 7], [5, 9, 12], [7, 11, 14, 17], [0, 4, 7]];
  const scaleHand: Hand = swapped ? 'L' : 'R';
  const chordHand: Hand = swapped ? 'R' : 'L';
  // the LH scale two octaves below the RH so the hands never share a key
  const scaleBase = swapped ? base - 24 : base;
  const chordBase = swapped ? base : base - 12;
  // the scale up two octaves and back part way, in 24 triplet 8ths (8 beats)
  const run = [...Array.from({ length: 15 }, (_, k) => k), ...Array.from({ length: 9 }, (_, k) => 13 - k)];
  run.forEach((k, i) => buf.add(i / 3, 1 / 3, [{ pitch: degPitch(scaleBase, scale, k), hand: scaleHand }]));
  for (let b = 0; b < 8; b++) {
    const c = chords[b % 4];
    const fig = [c[0], c[2], c[1], c[2]];
    fig.forEach((x, i) => buf.add(b + i / 4, 1 / 4, [{ pitch: chordBase + x, hand: chordHand }]));
  }
  buf.add(8, 1, [
    { pitch: base, hand: 'R' },
    { pitch: base - 12, hand: 'L' },
  ]);
  const nm = swapped
    ? t(`Polyrhythm with figures: LH scale in 3, RH broken chords in 4 · ${keyLabel(s)}`, `פוליריתמיקה עם דמויות: סולם ביד שמאל ב־3, אקורדים שבורים ביד ימין ב־4 · ${keyLabel(s)}`)
    : t(`Polyrhythm with figures: RH scale in 3, LH broken chords in 4 · ${keyLabel(s)}`, `פוליריתמיקה עם דמויות: סולם ביד ימין ב־3, אקורדים שבורים ביד שמאל ב־4 · ${keyLabel(s)}`);
  return finish(s, buf, title([nm], { ...s, hands: 'RL' }), { evenness: true, hands: true }, 48);
}

// ───────────────────────────── H: Barry Harris ─────────────────────────────

const DOM_CT = [0, 4, 7, 10];
/** The descending dominant scale with the half step between root and ♭7 (the root → ♮7 → ♭7 rule). */
const DOM_DESC = [0, 2, 4, 5, 7, 9, 10, 11];

function lineDrill(
  s: DrillSpec,
  line: { p: number; beat: number; dur: number; ct?: boolean }[],
  ttl: T2,
  more: Partial<DrillGoal>,
  keySig?: string,
  startBpm = 60,
): Drill {
  const buf = new Buf();
  const handsUsed: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  for (const n of line)
    buf.add(
      n.beat,
      n.dur,
      handsUsed.map((h) => ({
        pitch: h === 'R' ? n.p : n.p - 12,
        hand: h,
        chordTone: n.ct,
      })),
    );
  return finish(s, buf, ttl, { ...goalOf(s, true), ...more }, startBpm, 4, keySig);
}

const eighths = (ps: number[], cts?: (p: number) => boolean, start = 0) =>
  ps.map((p, i) => ({
    p,
    beat: start + i / 2,
    dur: i === ps.length - 1 ? 1 : 0.5,
    ct: cts ? cts(p) : undefined,
  }));

/**
 * The 6th-diminished scale up and down (Barry Harris): `octaves` octaves up from `tonic` and back in the same eight
 * notes. Index k even = a tone of the 6 chord (1 3 5 6, or 1 ♭3 5 6 in minor), odd = a tone of the diminished 7th on
 * the 7th degree (7 2 4 ♭6). In 8ths from the tonic on beat 1, every even index lands on a beat going up and coming down.
 */
export function sixDimUpDown(tonic: number, minor = false, octaves = 2): number[] {
  return harrisUpDown(tonic, minor ? 'six-dim-m' : 'six-dim', octaves);
}

function genHarris(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const kn = keyName(key);
  const isCt = (set: number[]) => (p: number) => set.includes(mod(p - key, 12));
  const maj = SCALE_INTERVALS.major;
  const base = rhBase(key);
  const H = (n: number, en: string, he: string) => t(`Barry Harris H${n}: ${en}`, `בארי האריס H${n}: ${he}`);
  switch (s.kind) {
    case 'h1-linear': {
      // The 6th-diminished scale (owner 2026-11-14): the 6 chord's tones alternating with the diminished 7th a half step
      // under its root (C6 + B°7 = C D E F G A♭ A B), UP and DOWN in the same eight notes, two octaves in 8ths, so the
      // 6 chord's tones fall on the beats both ways. (It was the plain major scale up with a ♭6 passing tone only on the
      // way down — not how Harris taught it.) Option 1: the minor 6th-diminished scale (Cm6 + B°7 = C D E♭ F G A♭ A B).
      // Item ids are unchanged (h1-linear, no option = the major scale), so saved progress stays valid.
      const minor6 = s.option === 1;
      const dimN = `${keyName(key + 11)}°7`;
      if ((s.option ?? 0) >= 2) {
        // Options 2 / 3: the dominant 7th-diminished (C7 + B°7: C D E F G A♭ B♭ B) and the 7♭5-diminished scale
        // (C7♭5 + B°7: C D E F G♭ A♭ B♭ B) — the dominant's tones on the beats, up and down.
        const flat5 = s.option === 3;
        const hs: HarrisScaleId = flat5 ? 'dom5-dim' : 'dom-dim';
        const ps2 = harrisUpDown(base, hs, 2);
        const sym = flat5 ? '7♭5' : '7';
        const ttl2 = H(1, `the ${kn} ${flat5 ? '7♭5' : 'dominant 7th'}-diminished scale, up and down (${kn}${sym} + ${dimN})`, `סולם ${kn} ${flat5 ? 'שביעית♭5' : 'דומיננט שביעית'}־מוקטן, עולה ויורד (${kn}${sym} + ${dimN})`);
        return lineDrill(s, eighths(ps2, isCt(HARRIS_SCALES[hs].chord)), title([ttl2], s), { chordTonesOnBeats: true }, SIG[mod(key + 5, 12)]);
      }
      const ps = sixDimUpDown(base, minor6, 2);
      const ct = HARRIS_SCALES[minor6 ? 'six-dim-m' : 'six-dim'].chord;
      const ttl = minor6
        ? H(1, `the ${keyName(key, true)} minor 6th-diminished scale, up and down (${keyName(key, true)}m6 + ${dimN})`, `סולם ${keyName(key, true)} מינור השישית־מוקטן, עולה ויורד (${keyName(key, true)}m6 + ${dimN})`)
        : H(1, `the ${kn} 6th-diminished scale, up and down (${kn}6 + ${dimN})`, `סולם ${kn} השישית־מוקטן, עולה ויורד (${kn}6 + ${dimN})`);
      return lineDrill(s, eighths(ps, isCt(ct)), title([ttl], s), { chordTonesOnBeats: true }, SIG[minor6 ? mod(key + 3, 12) : key]);
    }
    case 'h2-dominant': {
      const op = Math.min(3, Math.max(0, s.option ?? 0));
      const start = pitchIn(key + DOM_CT[op], 74);
      const ps = [start];
      let p = start;
      for (let i = 0; i < 16; i++) {
        do p--;
        while (!DOM_DESC.includes(mod(p - key, 12)));
        ps.push(p);
      }
      const from = [t('root', 'השורש'), t('3rd', 'הטרצה'), t('5th', 'הקווינטה'), t('7th', 'הספטימה')][op];
      return lineDrill(
        s,
        eighths(ps, isCt(DOM_CT)),
        title([H(2, `${kn}7 scale down from the ${from.en} (root → ♮7 → ♭7)`, `סולם ${kn}7 בירידה מ${from.he} (שורש → ♮7 → ♭7)`)], s),
        { chordTonesOnBeats: true },
        SIG[mod(key + 5, 12)],
      );
    }
    case 'h3-triads': {
      const ps: number[] = [];
      for (let d = 0; d <= 6; d++) for (const x of [0, 2, 4, 3]) ps.push(degPitch(base, maj, d + x));
      for (let d = 7; d >= 1; d--) for (const x of [0, -2, -4, -3]) ps.push(degPitch(base, maj, d + x));
      ps.push(base);
      return lineDrill(s, eighths(ps), title([H(3, `triads on every degree of ${kn}, up and down`, `משולשים על כל דרגה של ${kn}, למעלה ולמטה`)], s), {});
    }
    case 'h4-chords': {
      const nine = s.option === 1;
      const ps: number[] = [];
      const cts: boolean[] = [];
      const up = nine ? [2, 4, 6, 8] : [0, 2, 4, 6];
      for (let d = 0; d <= 7; d++)
        for (const x of up) {
          ps.push(degPitch(base, maj, d + x));
          cts.push(x !== 8);
        }
      for (let d = 6; d >= 0; d--)
        for (const x of up.slice().reverse()) {
          ps.push(degPitch(base, maj, d + x));
          cts.push(x !== 8);
        }
      const line = ps.map((p, i) => ({
        p,
        beat: i / 2,
        dur: i === ps.length - 1 ? 1 : 0.5,
        ct: cts[i],
      }));
      return lineDrill(
        s,
        line,
        title(
          [
            H(
              4,
              nine ? `"3 to 9" arpeggios on every degree of ${kn}` : `1-3-5-7 chords on every degree of ${kn}`,
              nine ? `ארפז׳ "3 עד 9" על כל דרגה של ${kn}` : `אקורדי 1-3-5-7 על כל דרגה של ${kn}`,
            ),
          ],
          s,
        ),
        { chordTonesOnBeats: true },
      );
    }
    case 'h5-pivots': {
      const ps: number[] = [];
      for (let d = 0; d <= 6; d++) for (const x of [0, 2, 4, 6, 7, 6, 4, 2]) ps.push(degPitch(base, maj, d + x));
      ps.push(degPitch(base, maj, 7));
      return lineDrill(
        s,
        eighths(ps, () => true),
        title(
          [H(5, `pivots: 1-3-5-7 up, turn on the octave, down — every degree of ${kn}`, `פיבוטים: 1-3-5-7 למעלה, סיבוב באוקטבה, למטה — כל דרגה של ${kn}`)],
          s,
        ),
        { chordTonesOnBeats: true },
      );
    }
    case 'h6-approach': {
      const enclose = s.option === 1;
      const ks = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0];
      const line: { p: number; beat: number; dur: number; ct?: boolean }[] = [];
      ks.forEach((k, j) => {
        const target = degPitch(base, maj, k);
        if (j > 0) {
          if (enclose) {
            line.push({
              p: degPitch(base, maj, k + 1),
              beat: j - 2 / 3,
              dur: 1 / 3,
              ct: false,
            });
            line.push({
              p: target - 1,
              beat: j - 1 / 3,
              dur: 1 / 3,
              ct: false,
            });
          } else line.push({ p: target - 1, beat: j - 0.5, dur: 0.5, ct: false });
        }
        line.push({
          p: target,
          beat: j,
          dur: j === ks.length - 1 ? 1 : enclose ? 1 / 3 : 0.5,
          ct: true,
        });
      });
      return lineDrill(
        s,
        line,
        title(
          [
            H(
              6,
              enclose ? `enclosures (step above, half step below, target) in ${kn}` : `a half step below before each note of ${kn}`,
              enclose ? `כיתור (צעד מעל, חצי טון מתחת, מטרה) ב־${kn}` : `חצי טון מתחת לפני כל צליל של ${kn}`,
            ),
          ],
          s,
        ),
        { chordTonesOnBeats: true },
        undefined,
        50,
      );
    }
    case 'h7-line': {
      const R0 = pitchIn(key, 60);
      const line: { p: number; beat: number; dur: number; ct?: boolean }[] = [];
      let off = 0;
      if (s.option === 1) {
        let p = pitchIn(key + 7, 67);
        const ps = [p];
        for (let i = 0; i < 7; i++) {
          do p--;
          while (!DOM_DESC.includes(mod(p - key, 12)));
          ps.push(p);
        }
        ps.forEach((q, i) =>
          line.push({
            p: q,
            beat: i / 2,
            dur: 0.5,
            ct: DOM_CT.includes(mod(q - key, 12)),
          }),
        );
        off = 4;
      }
      const lick: [number, number][] = [
        [4, 0],
        [5, 1 / 3],
        [3, 2 / 3],
      ];
      lick.forEach(([x, b]) =>
        line.push({
          p: R0 + x,
          beat: off + b,
          dur: 1 / 3,
          ct: DOM_CT.includes(mod(x, 12)),
        }),
      );
      [4, 7, 10, 14, 12, 11, 10, 9, 7, 5, 4, 2, 0].forEach((x, i, a) =>
        line.push({
          p: R0 + x,
          beat: off + 1 + i / 2,
          dur: i === a.length - 1 ? 1 : 0.5,
          ct: DOM_CT.includes(mod(x, 12)),
        }),
      );
      const ttl =
        s.option === 1
          ? H(7, `ii–V in ${keyName(key + 5)}: think ${kn}7 — scale, then lick + line`, `ii–V ב־${keyName(key + 5)}: לחשוב ${kn}7 — סולם ואז ליק + שורה`)
          : H(7, `lick + line over ${kn}7 (triplet, 3-to-9, scale down)`, `ליק + שורה על ${kn}7 (טריולה, 3 עד 9, סולם למטה)`);
      return lineDrill(s, line, title([ttl], s), { chordTonesOnBeats: true }, SIG[mod(key + 5, 12)]);
    }
    case 'h8-brothers': {
      const R0 = pitchIn(key, 55);
      const line: { p: number; beat: number; dur: number; ct?: boolean }[] = [];
      [0, 3, 6, 9].forEach((b, g) =>
        [4, 7, 10, 14].forEach((x, i) =>
          line.push({
            p: R0 + b + x,
            beat: g * 2 + i / 2,
            dur: 0.5,
            ct: x !== 14,
          }),
        ),
      );
      line.push({ p: R0 + 24, beat: 8, dur: 1, ct: true });
      const names = [0, 3, 6, 9].map((b) => keyName(key + b) + '7').join(' · ');
      // The four brothers resolve to the key a 5th below the first (C7 → F): the item files under that tonic, as the
      // brothers in context do (k-ctx-1; JAZZ-CADENCE-INVENTORY §3.4 item 3).
      return {
        ...lineDrill(
          s,
          line,
          title([H(8, `brothers: 3-to-9 over ${names}`, `"אחים": 3 עד 9 על ${names}`)], s),
          { chordTonesOnBeats: true },
          SIG[mod(key + 5, 12)],
        ),
        tonic: { key: mod(key + 5, 12) },
      };
    }
    case 'h11-arp-scale': {
      // Arpeggio up from a chord tone (8ths), then the dominant scale down from the next chord tone above, by the rules.
      const op = Math.min(3, Math.max(0, s.option ?? 0));
      const arp = [
        [0, 4, 7, 10],
        [4, 7, 10, 14],
        [7, 10, 12, 16],
        [10, 12, 16, 19],
      ][op];
      const R0 = pitchIn(key, 60);
      const line: { p: number; beat: number; dur: number; ct?: boolean }[] = arp.map((x, i) => ({ p: R0 + x, beat: i / 2, dur: 0.5, ct: DOM_CT.includes(mod(x, 12)) }));
      let p = R0 + arp[3] + 1;
      while (!DOM_CT.includes(mod(p - key, 12))) p++;
      for (let i = 0; i <= 12; i++) {
        if (i > 0)
          do p--;
          while (!DOM_DESC.includes(mod(p - key, 12)));
        line.push({ p, beat: 2 + i / 2, dur: i === 12 ? 1 : 0.5, ct: DOM_CT.includes(mod(p - key, 12)) });
      }
      const from = [t('root', 'השורש'), t('3rd', 'הטרצה'), t('5th', 'הקווינטה'), t('7th', 'הספטימה')][op];
      return lineDrill(
        s,
        line,
        title([H(11, `${kn}7: arpeggio up from the ${from.en}, the scale down by the rules`, `${kn}7: ארפג׳יו למעלה מ${from.he}, הסולם למטה לפי הכללים`)], s),
        { chordTonesOnBeats: true },
        SIG[mod(key + 5, 12)],
      );
    }
    case 'h14-rules': {
      // Barry's half-step rules (PIANO_JAZZ): from a tension (9th, 13th) the half step comes at once; between chord
      // tones one scale tone, a chromatic one where none fits — chord tones always land on the beats.
      const o = Math.min(3, Math.max(0, s.option ?? 0));
      const km = keyName(key, true);
      const sp = [
        { ct: DOM_CT, sc: SCALE_INTERVALS.mixolydian, from: 2, en: `${kn}7 from the 9th`, he: `${kn}7 מה-9`, sig: SIG[mod(key + 5, 12)] },
        { ct: DOM_CT, sc: SCALE_INTERVALS.mixolydian, from: 9, en: `${kn}7 from the 13th`, he: `${kn}7 מה-13`, sig: SIG[mod(key + 5, 12)] },
        { ct: [0, 4, 7, 9], sc: maj, from: 2, en: `${kn}6 from the 9th`, he: `${kn}6 מה-9`, sig: SIG[key] },
        { ct: [0, 3, 7, 9], sc: SCALE_INTERVALS.melodic, from: 2, en: `${km}m6 from the 9th`, he: `${km}m6 מה-9`, sig: SIG[mod(key + 3, 12)] },
      ][o];
      const { line, next } = ruleDown(pitchIn(key + sp.from, 79), sp.ct.map((x) => mod(x + key, 12)), sp.sc.map((x) => mod(x + key, 12)), 6);
      line.push({ p: next, beat: 6, dur: 1, ct: true });
      return lineDrill(s, line, title([H(14, `the half-step rule, a descending line — ${sp.en}, chord tones on the beats`, `חוק חצי הטון, קו יורד — ${sp.he}, צלילי אקורד על הפעמות`)], s), { chordTonesOnBeats: true }, sp.sig);
    }
    case 'h15-iivi': {
      // ii–V–I lines by the rules (PIANO_JAZZ): each chord an arpeggio up from a chord tone, then the scale down by the
      // half-step rules from the next chord tone above. Minor: Dø is Fm6, G7♭9 comes down its diminished, Cm6.
      const mi = s.option === 1;
      const segs: { up: number[]; down: number[]; sc: number[]; beats: number }[] = (
        mi
          ? [
              { up: [2, 5, 8, 0], down: [5, 8, 0, 2], sc: [5, 7, 8, 10, 0, 2, 4], beats: 4 },
              { up: [7, 11, 2, 5], down: [11, 2, 5, 8], sc: [7, 8, 10, 11, 1, 2, 4, 5], beats: 4 },
              { up: [0, 3, 7, 11], down: [0, 3, 7, 9], sc: [0, 2, 3, 5, 7, 9, 11], beats: 8 },
            ]
          : [
              { up: [2, 5, 9, 0], down: [5, 9, 0, 2], sc: maj, beats: 4 },
              { up: [7, 11, 2, 5], down: [7, 11, 2, 5], sc: SCALE_INTERVALS.mixolydian.map((x) => x + 7), beats: 4 },
              { up: [0, 4, 7, 11], down: [0, 4, 7, 9], sc: maj, beats: 8 },
            ]
      ).map((g) => ({ up: g.up.map((x) => mod(x + key, 12)), down: g.down.map((x) => mod(x + key, 12)), sc: g.sc.map((x) => mod(x + key, 12)), beats: g.beats }));
      const line: { p: number; beat: number; dur: number; ct?: boolean }[] = [];
      let at = 0;
      let next = pitchIn(key + 5, 60);
      for (const g of segs)
        for (let b = 0; b < g.beats; b += 4) {
          let p = nearestIn(g.up, next, 57, 68);
          for (let i = 0; i < 4; i++) {
            if (i > 0) {
              p++;
              while (!g.up.includes(mod(p, 12))) p++;
            }
            line.push({ p, beat: at + i / 2, dur: 0.5, ct: true });
          }
          let top = p + 1;
          while (!g.down.includes(mod(top, 12))) top++;
          const r = ruleDown(top, g.down, g.sc, 2, at + 2);
          line.push(...r.line);
          next = r.next;
          at += 4;
        }
      line.push({ p: nearestIn([key], next, 55, 72), beat: at, dur: 1, ct: true });
      const ttl = mi
        ? H(15, `minor ii–V–i in ${keyName(key, true)}: arpeggio up, the scale down by the rules (ø as m6, V7♭9 down its diminished)`, `ii–V–i מינורי ב־${keyName(key, true)}: ארפג׳יו למעלה, הסולם למטה לפי החוקים (ø כ-m6, V7♭9 דרך המוקטן)`)
        : H(15, `ii–V–I in ${kn}: arpeggio up, the scale down by the rules`, `ii–V–I ב־${kn}: ארפג׳יו למעלה, הסולם למטה לפי החוקים`);
      return lineDrill(s, line, title([ttl], s), { chordTonesOnBeats: true }, SIG[mi ? mod(key + 3, 12) : key]);
    }
    case 'h16-chains':
    case 'h17-chromatic':
    case 'h18-sixfive':
      return harrisChromatic(s);
    case 'h24-m6chain':
      return harrisM6Chain(s);
    case 'h19-pivot':
    case 'h20-pivotrot':
    case 'h21-pivotiivi':
    case 'h22-scalepivot':
    case 'h23-pivotencl':
      return harrisPivot(s);
    case 'h9-sixdim':
    case 'h10-minor6dim': {
      const minor6 = s.kind === 'h10-minor6dim';
      const drop = Math.min(2, Math.max(0, s.option ?? 0));
      const hs: HarrisScaleId = minor6 ? 'six-dim-m' : 'six-dim';
      const mel0 = pitchIn(key, 67);
      const ks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0];
      const evs: ChordEv[] = ks.map((k, i) => {
        const m = degPitch(mel0, harrisInts(hs), k);
        const chord = harrisChordAt(key, hs, k);
        const v = harrisBlockUnder(m, chord, drop as 0 | 1 | 2);
        const notes: SN[] = v.map((p, j) => ({
          pitch: p,
          hand: drop > 0 && j === 0 ? 'L' : 'R',
          accent: j === 3,
        }));
        return {
          beat: i,
          dur: i === ks.length - 1 ? 2 : 1,
          notes,
          required: chord,
          allowed: chord,
        };
      });
      const dn = [t('close position', 'מצב צמוד'), t('drop 2', 'דרופ 2'), t('drop 3', 'דרופ 3')][drop];
      const sp: DrillSpec = { ...s, hands: drop > 0 ? 'RL' : 'R' };
      const ttl = minor6
        ? title([H(10, `${keyName(key, true)}m6 / diminished block chords (minor 6th-diminished scale)`, `אקורדי בלוק ${keyName(key, true)}m6 / מוקטן (סולם שישית-מוקטן מינורי)`), dn], sp)
        : title([H(9, `${kn}6 / diminished block chords`, `אקורדי בלוק ${kn}6 / מוקטן`), dn], sp);
      return chordDrill(s, evs, ttl, 60, {}, SIG[minor6 ? mod(key + 3, 12) : key]);
    }
    case 'h13-dimmoves': {
      // Barry's diminished moves on the keys (owner 2026-11-08): the diminished chord a half step under the key, then one
      // note moves a half step — down: a dominant 7 that resolves to its key (all four keys of the diminished chord);
      // up (option 1): a minor 6 chord, itself a home chord.
      const up = (s.option ?? 0) === 1;
      const dimRoot = mod(key + 11, 12);
      const close = (pcs: number[], from = 55) => {
        const out: number[] = [];
        for (let p = from; out.length < pcs.length; p++) if (pcs.includes(mod(p, 12))) out.push(p);
        return out;
      };
      const dim = [0, 3, 6, 9].map((x) => mod(dimRoot + x, 12));
      const evs: ChordEv[] = [];
      let beat = 0;
      const push = (pcs: number[], dur: number, voiced?: number[]) => {
        const v = voiced ?? close(pcs);
        evs.push({ beat, dur, notes: v.map((p, j) => ({ pitch: p, hand: 'R' as const, accent: j === v.length - 1 })), required: pcs, allowed: pcs });
        beat += dur;
      };
      const dimV = close(dim);
      // the order Barry teaches: the move that lands in the key first, then round the other three
      const first = dimV.findIndex((p) => mod(p + (up ? 1 : -1), 12) === mod(up ? key + 7 : key + 7, 12));
      const order = [0, 1, 2, 3].map((x) => (x + Math.max(0, first)) % 4);
      for (const j of order) {
        push(dim, 1, dimV);
        const moved = dimV.map((p, i) => (i === j ? p + (up ? 1 : -1) : p));
        const pcs = moved.map((p) => mod(p, 12));
        push(pcs, 1, moved);
        if (!up) {
          // V7 → I6: the lowered note is the dominant's root; home is a fourth above it
          const home = mod(moved[j] + 5, 12);
          push([0, 4, 7, 9].map((x) => mod(home + x, 12)), 2);
        } else beat += 0;
      }
      const ttl = up
        ? title([H(13, `${keyName(dimRoot)}°7: raise one note — four minor 6 chords`, `${keyName(dimRoot)}°7: מעלים צליל אחד — ארבעה אקורדי מינור 6`)], s)
        : title([H(13, `${keyName(dimRoot)}°7: lower one note — a dominant, then home, in four keys`, `${keyName(dimRoot)}°7: מורידים צליל אחד — דומיננט ואז הביתה, בארבעה סולמות`)], s);
      return chordDrill(s, evs, ttl, 60, {}, SIG[key]);
    }
  }
  throw new Error(`Unknown Barry Harris drill: ${s.kind}`);
}

// ───────────────────────────── J / V: jazz voicings and lines ─────────────────────────────

/** Voicings written for C (ii–V–I of C); transposed by the key, the whole progression shifted to stay in the LH register. */
function transposeProg(prog: number[][], key: number, maxLow = 58): number[][] {
  let o = mod(key, 12);
  if (Math.min(...prog[0]) + o > maxLow) o -= 12;
  return prog.map((c) => c.map((p) => p + o));
}

interface JChord {
  v: number[];
  req: number[];
  allow: number[];
  /** How many of the lowest notes the LH plays (the rest RH); default: all in the drill's hand. */
  lh?: number;
  /** SPEC-LH-FOUNDATIONS v0.2 §14.3: the chord symbol (root pitch class, intervals), data only. */
  sym?: { root: number; iv: number[] };
}
/** The ii–V–I tables' chord symbols by their allowed set (relative to the key): ii, V, I, the minor ii–V–i, VI. */
const SYM_BY_ALLOW: [number[], number, number[]][] = [
  [[2, 4, 5, 7, 9, 0], 2, [0, 3, 7, 10]], [[2, 5, 9, 0], 2, [0, 3, 7, 10]],
  [[7, 9, 11, 2, 4, 5], 7, [0, 4, 7, 10]], [[7, 11, 2, 5], 7, [0, 4, 7, 10]],
  [[0, 2, 4, 7, 9, 11], 0, [0, 4, 7, 11]], [[0, 4, 7, 11], 0, [0, 4, 7, 11]],
  [[2, 4, 5, 7, 8, 0], 2, [0, 3, 6, 10]], [[7, 8, 11, 2, 3, 5], 7, [0, 1, 4, 7, 10]], [[0, 2, 3, 5, 7, 9, 10, 11], 0, [0, 2, 3, 7, 9]],
  [[9, 11, 1, 4, 6, 7], 9, [0, 4, 7, 10]],
];
const sameSetM = (a: number[], b: number[]) => { const x = new Set(a.map((p) => mod(p, 12))), y = new Set(b.map((p) => mod(p, 12))); return x.size === y.size && [...x].every((p) => y.has(p)); };
function symOfAllow(allow: number[], key: number): { root: number; iv: number[] } | undefined {
  const hit = SYM_BY_ALLOW.find(([a]) => sameSetM(a, allow.map((p) => p - key)));
  return hit ? { root: mod(hit[1] + key, 12), iv: hit[2] } : undefined;
}

const DM = { root: 2, tones: [2, 5, 9, 0], allow: [2, 4, 5, 7, 9, 0] };
const G7 = { root: 7, tones: [7, 11, 2, 5], allow: [7, 9, 11, 2, 4, 5] };
const CM = { root: 0, tones: [0, 4, 7, 11], allow: [0, 2, 4, 7, 9, 11] };

function genVoicings(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const kn = keyName(key);
  const op = s.option ?? 0;
  let chords: JChord[] = [];
  let name: T2 = t('', '');
  let beatsPer = 2;
  /** Explicit [beat, length] per chord (comping rhythms). */
  let times: [number, number][] | null = null;
  const hand: Hand = s.kind === 'guide-tones' ? 'R' : 'L';
  const tp = (vs: number[][], reqs: number[][], allows: number[][], maxLow?: number) => {
    const t2 = transposeProg(vs, key, maxLow);
    return t2.map((v, i) => ({
      v,
      req: reqs[i].map((p) => p + key),
      allow: allows[i].map((p) => p + key),
    }));
  };
  switch (s.kind) {
    case 'v-triads': {
      let prev: number[] | null = null;
      chords = [
        [0, 4, 7],
        [5, 9, 0],
        [7, 11, 2],
        [0, 4, 7],
      ].map((c) => {
        const pcs = c.map((p) => p + key);
        // In some keys no voicing under E4 has the 5th on top (B♭: F would sit at F4): the nearest voicing instead.
        const first = prev ? [] : voiceNear(pcs, null, 47, 64, c[2] + key, 55);
        const v: number[] = prev ? voiceNear(pcs, prev, 47, 64) : first.length ? first : voiceNear(pcs, null, 47, 64, undefined, 55);
        prev = v;
        return { v, req: pcs, allow: pcs };
      });
      name = t(`Triads I–IV–V–I in ${kn}, smooth voice leading`, `משולשים I–IV–V–I ב־${kn}, הובלת קולות חלקה`);
      break;
    }
    case 'v-sevenths': {
      chords = [DM, G7, CM].map((c) => {
        const root = pitchIn(c.root + key, 43);
        const v = c.tones.map((x) => root + mod(x - c.root, 12));
        return {
          v,
          req: c.tones.map((p) => p + key),
          allow: c.tones.map((p) => p + key),
        };
      });
      name = t(`7th chords ii7–V7–Imaj7 in ${kn}, root position`, `ספטאקורדים ii7–V7–Imaj7 ב־${kn}, מצב יסודי`);
      break;
    }
    case 'shells': {
      const vs =
        op === 1
          ? [
              [50, 53],
              [43, 53],
              [48, 52],
            ]
          : [
              [50, 60],
              [43, 59],
              [48, 59],
            ];
      const reqs =
        op === 1
          ? [
              [2, 5],
              [7, 5],
              [0, 4],
            ]
          : [
              [2, 0],
              [7, 11],
              [0, 11],
            ];
      chords = tp(
        vs,
        reqs,
        [
          [2, 5, 9, 0],
          [7, 11, 2, 5],
          [0, 4, 7, 11],
        ],
        52,
      );
      name = t(
        `Shell voicings ii–V–I in ${kn} (${op === 1 ? '1-3 / 1-7 / 1-3' : '1-7 / 1-10 / 1-7'})`,
        `שלדים ii–V–I ב־${kn} (${op === 1 ? '1-3 / 1-7 / 1-3' : '1-7 / 1-10 / 1-7'})`,
      );
      break;
    }
    case 'rootless': {
      if (op === 2) {
        chords = tp(
          [
            [53, 56, 60, 64],
            [53, 56, 59, 63],
            [51, 55, 57, 62],
          ],
          [
            [5, 0],
            [11, 5],
            [3, 9],
          ],
          [
            [2, 4, 5, 7, 8, 0],
            [7, 8, 11, 2, 3, 5],
            [0, 2, 3, 5, 7, 9, 10, 11],
          ],
        );
        name = t(
          `Rootless minor ii–V–i in ${keyName(key, true)} minor (ø7 – 7♭9 – m6/9)`,
          `ללא שורש ii–V–i מינורי ב־${keyName(key, true)} מינור (ø7 – 7♭9 – m6/9)`,
        );
      } else {
        const vs =
          op === 1
            ? [
                [48, 52, 53, 57],
                [47, 52, 53, 57],
                [47, 50, 52, 55],
              ]
            : [
                [53, 57, 60, 64],
                [53, 57, 59, 64],
                [52, 55, 59, 62],
              ];
        chords = tp(
          vs,
          [
            [5, 0],
            [11, 5],
            [4, 11],
          ],
          [DM.allow, G7.allow, CM.allow],
        );
        name = t(`Rootless ${op === 1 ? 'B' : 'A'}-start ii–V–I in ${kn}`, `ללא שורש מתחילים ב-${op === 1 ? 'B' : 'A'}, ii–V–I ב־${kn}`);
      }
      break;
    }
    case 'one-minute': {
      beatsPer = 2;
      let pair: {
        vs: number[][];
        reqs: number[][];
        allows: number[][];
        maxLow?: number;
      };
      if (op === 1)
        pair = {
          vs: [
            [50, 60],
            [43, 59],
          ],
          reqs: [
            [2, 0],
            [7, 11],
          ],
          allows: [DM.tones, G7.tones],
          maxLow: 52,
        };
      else if (op === 2)
        pair = {
          vs: [
            [52, 55, 59, 62],
            [49, 54, 55, 59],
            [53, 57, 60, 64],
            [53, 57, 59, 64],
          ],
          reqs: [
            [4, 11],
            [1, 7],
            [5, 0],
            [11, 5],
          ],
          allows: [CM.allow, [9, 11, 1, 4, 6, 7], DM.allow, G7.allow],
        };
      else
        pair = {
          vs: [
            [53, 57, 60, 64],
            [53, 57, 59, 64],
          ],
          reqs: [
            [5, 0],
            [11, 5],
          ],
          allows: [DM.allow, G7.allow],
        };
      const base = tp(pair.vs, pair.reqs, pair.allows, pair.maxLow);
      chords = Array.from({ length: 16 }, (_, i) => base[i % base.length]);
      const nm = [
        t(`rootless ${keyName(key + 2)}m9 (A) ↔ ${keyName(key + 7)}13 (B)`, `ללא שורש ${keyName(key + 2)}m9 (A) ↔ ${keyName(key + 7)}13 (B)`),
        t('shells ii 1-7 ↔ V 1-10', 'שלדים ii 1-7 ↔ V 1-10'),
        t('cycle I–VI–ii–V (A/B)', 'מחזור I–VI–ii–V (A/B)'),
      ][Math.min(2, op)];
      name = t(`One-minute changes in ${kn}: ${nm.en}`, `החלפות בדקה ב־${kn}: ${nm.he}`);
      break;
    }
    case 'so-what': {
      const r = pitchIn(key, 38);
      const v = [2, 7, 12, 17, 21].map((x) => r + x);
      const dor = [0, 2, 3, 5, 7, 9, 10];
      const mk = (o: number) => ({
        v: v.map((p) => p + o),
        req: [2, 7, 0, 5, 9].map((x) => x + key + o),
        allow: dor.map((x) => x + key + o),
        sym: { root: mod(key + o, 12), iv: [0, 3, 7, 10] },
      });
      chords = [mk(0), mk(1), mk(0), mk(1), mk(0)];
      name = t(
        `"So What" quartal voicing on ${keyName(key, true)} dorian, up a half step and back`,
        `קוורטל "So What" על ${keyName(key, true)} דורי, חצי טון למעלה ובחזרה`,
      );
      break;
    }
    case 'blues-shells': {
      const roots = [0, 5, 0, 0, 5, 5, 0, 9, 2, 7, 0, 7];
      let prevTop: number | null = null;
      chords = roots.map((r) => {
        const rp = pitchIn(r + key, 41);
        const third = r === 2 ? 3 : 4;
        const cands = [rp + third, rp + 10, rp + 12 + third];
        const top: number = prevTop === null ? cands[1] : cands.reduce((a, b) => (Math.abs(b - prevTop!) < Math.abs(a - prevTop!) ? b : a));
        prevTop = top;
        const tones = [r, r + third, r + 7, r + 10].map((x) => x + key);
        return {
          v: [rp, top],
          req: [r + key, mod(top - rp, 12) === 10 ? r + 10 + key : r + third + key],
          allow: tones,
          sym: { root: mod(r + key, 12), iv: [0, third, 7, 10] },
        };
      });
      beatsPer = 4;
      name = t(`12-bar blues in ${kn} with shells`, `בלוז 12 תיבות ב־${kn} בשלדים`);
      break;
    }
    case 'guide-tones': {
      const vs =
        op === 1
          ? [
              [60, 65],
              [59, 65],
              [59, 64],
            ]
          : [
              [65, 72],
              [65, 71],
              [64, 71],
            ];
      chords = tp(
        vs,
        [
          [5, 0],
          [11, 5],
          [4, 11],
        ],
        [DM.tones, G7.tones, CM.tones],
        70,
      );
      name = t(`Guide tones (3rds & 7ths) ii–V–I in ${kn}`, `צלילים מנחים (טרצות וספטימות) ii–V–I ב־${kn}`);
      break;
    }
    case 'ust': {
      const which = Math.min(4, Math.max(0, op));
      const dom = mod(key + 7, 12);
      const triRoot = [2, 3, 6, 8, 9][which];
      const lhV = [pitchIn(dom + 4, 46), pitchIn(dom + 4, 46) + 6];
      const tri = [0, 4, 7].map((x) => mod(dom + triRoot + x, 12));
      const rhV = voiceNear(tri, null, Math.max(62, lhV[1] + 1), 79, undefined, 70);
      const ton = mod(key, 12);
      const lhI = [lhV[0], lhV[1] - 1];
      const rhI = voiceNear([ton + 7, ton + 11, ton + 2], rhV, Math.max(62, lhV[1] + 1), 79);
      const vDom = {
        v: [...lhV, ...rhV],
        req: [dom + 4, dom + 10, ...tri],
        allow: [dom + 4, dom + 10, ...tri, dom],
        lh: 2,
        sym: { root: dom, iv: [0, 4, 7, 10] },
      };
      const vTon = {
        v: [...lhI, ...rhI],
        req: [ton + 4, ton + 11],
        allow: [ton, ton + 2, ton + 4, ton + 7, ton + 9, ton + 11],
        lh: 2,
        sym: { root: ton, iv: [0, 4, 7, 11] },
      };
      chords = [vDom, vTon, vDom, vTon];
      const nm = ['II', '♭III', '♭V', '♭VI', 'VI'][which];
      name = t(`Upper structure ${nm} over ${keyName(dom)}7 → ${kn}`, `מבנה עליון ${nm} מעל ${keyName(dom)}7 → ${kn}`);
      break;
    }
    case 'digital': {
      const desc = op === 1;
      const line: { p: number; beat: number; dur: number; ct?: boolean }[] = [];
      const cs = [DM, G7, CM, CM];
      cs.forEach((c, ci) => {
        const rp = pitchIn(c.root + key, 55);
        const pat = desc ? [7, 4, 2, 0] : [0, 2, 4, 7];
        const third = c === DM ? 3 : 4;
        pat.forEach((x, i) => {
          const semis = x === 4 ? third : x;
          line.push({
            p: rp + semis,
            beat: ci * 2 + i / 2,
            dur: 0.5,
            ct: x !== 2,
          });
        });
      });
      line.push({ p: pitchIn(key, 60), beat: 8, dur: 1, ct: true });
      // SPEC-HAND-BALANCE B1: hands together is the line in octaves (lineDrill: the LH an octave below)
      const sp = { ...s, hands: s.hands === 'L' || s.hands === 'RL' ? s.hands : 'R' } as DrillSpec;
      return lineDrill(
        sp,
        line,
        title(
          [t(`Digital pattern ${desc ? '5-3-2-1' : '1-2-3-5'} over ii–V–I in ${kn}`, `תבנית דיגיטלית ${desc ? '5-3-2-1' : '1-2-3-5'} על ii–V–I ב־${kn}`)],
          sp,
        ),
        { chordTonesOnBeats: true },
        SIG[key],
      );
    }
    case 'quartal': {
      // Stacked diatonic 4ths on every degree of the dorian scale (McCoy Tyner / Levine): 3 notes LH, or 4 notes split.
      const four = op === 1;
      const dor = [0, 2, 3, 5, 7, 9, 10];
      const base = pitchIn(key, 43);
      chords = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0].map((k) => {
        const v = [0, 3, 6, ...(four ? [9] : [])].map((x) => degPitch(base, dor, k + x));
        return { v, req: v, allow: dor.map((x) => x + key), ...(four ? { lh: 2 } : {}) };
      });
      beatsPer = 1;
      name = t(
        `Quartal voicings (${four ? '4' : '3'} notes in 4ths) through ${keyName(key, true)} dorian`,
        `קולות קוורטליים (${four ? '4' : '3'} צלילים בקוורטות) דרך ${keyName(key, true)} דורי`,
      );
      break;
    }
    case 'drop2': {
      // Close 4-note voicings with the top voice led smoothly; the 2nd voice from the top dropped an octave into the LH.
      let prevClose: number[] | null = null;
      chords = [DM, G7, CM].map((c) => {
        const pcs = c.tones.map((p) => p + key);
        const close: number[] = prevClose ? voiceNear(pcs, prevClose, 55, 81) : voiceNear(pcs, null, 55, 81, c.tones[0] + 10 + key, 74);
        prevClose = close;
        const [a, b, cc, d] = close;
        return { v: [cc - 12, a, b, d], req: c.tones.map((p) => p + key), allow: c.allow.map((p) => p + key), lh: 1 };
      });
      name = t(`Drop-2 voicings, two hands, ii–V–I in ${kn}`, `קולות דרופ 2 בשתי ידיים, ii–V–I ב־${kn}`);
      break;
    }
    case 'two-hand': {
      // The owner's two-handed A / B (2026-12-07), alternating on the 4ths: Dm7 A = LH 3-7-9 / RH 5-1 (F C E / A D),
      // G7 B = LH 7-3 / RH 13-9-5 (F B / E A D), Cmaj7 A = LH 3-7 / RH 9-5-1 (E B / D G C) - chartDrills 'two-hand'.
      const LH = [3, 2, 2];
      chords = tp(
        [
          [53, 60, 64, 69, 74],
          [53, 59, 64, 69, 74],
          [52, 59, 62, 67, 72],
        ],
        [
          [5, 0, 4],
          [11, 5, 4],
          [4, 11, 2],
        ],
        [DM.allow, G7.allow, CM.allow],
        55,
      ).map((c, i) => ({ ...c, lh: LH[i] }));
      name = t(`Two-handed A / B voicings, ii–V–I in ${kn}`, `קולות A / B בשתי ידיים, ii–V–I ב־${kn}`);
      break;
    }
    case 'tritone-sub': {
      chords = tp(
        [
          [53, 57, 60, 64],
          [53, 58, 59, 63],
          [52, 55, 59, 62],
        ],
        [
          [5, 0],
          [5, 11],
          [4, 11],
        ],
        [DM.allow, [1, 3, 5, 8, 10, 11], CM.allow],
      );
      name = t(`Tritone substitution ii–♭II7–I in ${kn} (rootless)`, `תחליף טריטון ii–♭II7–I ב־${kn} (ללא שורש)`);
      break;
    }
    case 'comp': {
      // Comping rhythms with rootless A / B voicings: Charleston, reverse Charleston, anticipations, Red Garland (&2, &4).
      const which = Math.min(3, Math.max(0, op));
      const base = tp(
        [
          [53, 57, 60, 64],
          [53, 57, 59, 64],
          [52, 55, 59, 62],
          [52, 55, 59, 62],
        ],
        [
          [5, 0],
          [11, 5],
          [4, 11],
          [4, 11],
        ],
        [DM.allow, G7.allow, CM.allow, CM.allow],
      );
      const hits: [number, number][] = [
        [
          [0, 1.5],
          [1.5, 2.5],
        ],
        [
          [0.5, 1.5],
          [2, 2],
        ],
        [[0, 3.5]],
        [
          [1.5, 2],
          [3.5, 0.5],
        ],
      ][which] as [number, number][];
      chords = [];
      const tt: [number, number][] = [];
      times = tt;
      base.forEach((c, bar) => {
        for (const [b, d] of hits) {
          // Anticipations: every chord after the first arrives on the "and" of 4 of the bar before.
          const at = which === 2 && bar > 0 ? bar * 4 - 0.5 : bar * 4 + b;
          const dur = which === 2 ? (bar === 0 ? 3.5 : bar === base.length - 1 ? 4.5 : 4) : d;
          chords.push(c);
          tt.push([at, dur]);
        }
      });
      const nm = [t('Charleston', "צ'רלסטון"), t('reverse Charleston', "צ'רלסטון הפוך"), t('anticipations (the "and" of 4)', 'הקדמות (ה"וְ" של 4)'), t('Red Garland (&2, &4)', 'רד גרלנד (וְ-2, וְ-4)')][which];
      name = t(`Comping rhythm: ${nm.en} · ii–V–I in ${kn}`, `מקצב ליווי: ${nm.he} · ii–V–I ב־${kn}`);
      break;
    }
    case 'coltrane-v': {
      // Coltrane changes (Giant Steps cycle) with root + guide tones in the LH.
      let prev: number[] | null = null;
      chords = COLTRANE.map(([d, q]) => {
        const r = mod(key + d, 12);
        const ints = Q7[q];
        const g = [r + ints[1], r + ints[3]];
        const gv: number[] = prev ? voiceNear(g, prev, 50, 62) : voiceNear(g, null, 50, 62, undefined, 56);
        prev = gv;
        return { v: [pitchIn(r, 36), ...gv], req: [r, ...g], allow: [...ints.map((x) => r + x), r + 2], sym: { root: r, iv: [...ints] } };
      });
      name = t(`Coltrane changes in ${kn}: root + guide tones (${coltraneNames(key)})`, `מהלכי קולטריין ב־${kn}: שורש + צלילים מנחים (${coltraneNames(key)})`);
      break;
    }
    default:
      throw new Error(`Unknown voicing drill: ${s.kind}`);
  }
  const evs: ChordEv[] = chords.map((c, i) => {
    const notes: SN[] = c.v.map((p, j) => ({
      pitch: p,
      hand: c.lh !== undefined ? (j < c.lh ? 'L' : 'R') : hand,
    }));
    if (s.kind === 'guide-tones' && s.hands === 'RL') {
      const root = [DM, G7, CM][i].root;
      notes.push({ pitch: pitchIn(root + key, 41), hand: 'L' });
    }
    const beat = times ? times[i][0] : s.kind === 'guide-tones' ? [0, 2, 4][i] : i * beatsPer;
    const dur = times ? times[i][1] : s.kind === 'guide-tones' ? [2, 2, 4][i] : beatsPer;
    return { beat, dur, notes, required: c.req, allowed: c.allow };
  });
  const sp: DrillSpec = s.kind === 'ust' ? { ...s, hands: 'RL' } : s;
  const bpm = s.kind === 'one-minute' ? 40 : 60;
  const vd = chordDrill(s, evs, title([name], sp), bpm, {}, SIG[key]);
  // SPEC-LH-FOUNDATIONS v0.2 §14.3: the symbol of each chord (its own, or the ii–V–I table's by its allowed set); the
  // quartal stacks are voicings of the dorian chord on the key (Levine), so they name it
  const syms = chords.map((c) => c.sym ?? (s.kind === 'quartal' ? { root: key, iv: [0, 3, 7, 10] } : symOfAllow(c.allow, key)));
  if (!syms.every(Boolean)) return vd;
  return { ...vd, chords: evs.map((e, i) => ({ beat: e.beat, beats: e.dur, root: syms[i]!.root, iv: syms[i]!.iv })) };
}

// ───────────────────────────── M: accompaniment ─────────────────────────────

function genStride(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = Math.min(2, Math.max(0, s.option ?? 0));
  const prog = [
    { root: 0, ch: [0, 4, 7] },
    { root: 5, ch: [5, 9, 0] },
    { root: 7, ch: [11, 2, 5] },
    { root: 0, ch: [0, 4, 7] },
  ];
  const buf = new Buf();
  let prev: number[] | null = null;
  const bassNotes = (pc: number): SN[] => {
    const b = pitchIn(pc, 36);
    if (op === 0) return [{ pitch: b, hand: 'L', finger: 5 }];
    return [
      { pitch: b, hand: 'L', finger: 5 },
      { pitch: b + (op === 1 ? 12 : 16), hand: 'L', finger: 1 },
    ];
  };
  prog.forEach((c, bar) => {
    const pcs = c.ch.map((p) => p + key);
    const v: number[] = prev ? voiceNear(pcs, prev, 52, 67) : voiceNear(pcs, null, 52, 67, undefined, 60);
    prev = v;
    buf.add(bar * 4, 1, bassNotes(c.root + key));
    buf.add(
      bar * 4 + 1,
      1,
      v.map((p) => ({ pitch: p, hand: 'L' as Hand })),
    );
    buf.add(bar * 4 + 2, 1, bassNotes(op === 2 ? c.root + key : c.root + key + 7));
    buf.add(
      bar * 4 + 3,
      1,
      v.map((p) => ({ pitch: p, hand: 'L' as Hand })),
    );
  });
  buf.add(16, 2, bassNotes(key));
  const nm = [t('single bass', 'בס בודד'), t('octave bass', 'בס באוקטבות'), t('10ths', 'דצימות')][op];
  const sp: DrillSpec = { ...s, hands: 'L' };
  const sd = finish(s, buf, title([t(`Stride I–IV–V7–I in ${keyName(key)}`, `סטרייד I–IV–V7–I ב־${keyName(key)}`), nm], sp), { evenness: false, hands: false }, 80);
  // SPEC-LH-FOUNDATIONS v0.2 §14.3: I–IV–V7–I, a bar each, the tonic held at the end (data, not graded)
  const Q = [[0, 4, 7], [0, 4, 7], [0, 4, 7, 10], [0, 4, 7]];
  return { ...sd, chords: [...prog.map((c, bar) => ({ beat: bar * 4, beats: 4, root: mod(c.root + key, 12), iv: Q[bar] })), { beat: 16, beats: 2, root: key, iv: [0, 4, 7] }] };
}

function genWalking(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = Math.min(2, Math.max(0, s.option ?? 0));
  const bars = [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
  const buf = new Buf();
  const rootP = (pc: number) => pitchIn(pc + key, 40);
  bars.forEach((r, bar) => {
    const rp = rootP(r);
    const next = rootP(bars[(bar + 1) % bars.length]);
    const appr = next === rp ? next + 1 : next - 1;
    const pat: [number, boolean][] =
      op === 0
        ? [
            [rp, true],
            [rp, true],
            [rp + 7, true],
            [appr, false],
          ]
        : op === 1
          ? [
              [rp, true],
              [rp + 4, true],
              [rp + 7, true],
              [appr, false],
            ]
          : [
              [rp, true],
              [rp + 2, false],
              [rp + 4, true],
              [appr, false],
            ];
    pat.forEach(([p, ct], i) => buf.add(bar * 4 + i, 1, [{ pitch: p, hand: 'L', chordTone: ct }]));
  });
  buf.add(48, 2, [{ pitch: rootP(0), hand: 'L', chordTone: true }]);
  const nm = [t('roots + approach', 'שורשים + צליל גישה'), t('chord tones + approach', 'צלילי אקורד + גישה'), t('scale walk + approach', 'הליכה בסולם + גישה')][
    op
  ];
  const sp: DrillSpec = { ...s, hands: 'L' };
  return finish(
    s,
    buf,
    title([t(`Walking bass, blues in ${keyName(key)}`, `בס מהלך, בלוז ב־${keyName(key)}`), nm], sp),
    { evenness: true, hands: false, chordTonesOnBeats: true },
    80,
    4,
    SIG[key],
  );
}

// ───────────────────────────── coverage additions (docs/research/DRILLS_COVERAGE_AUDIT.md) ─────────────────────────────

const handsOf = (s: DrillSpec): Hand[] => (s.hands === 'RL' ? ['R', 'L'] : [s.hands]);
const opOf = (s: DrillSpec, max: number): number => Math.min(max, Math.max(0, s.option ?? 0));

/** Small deterministic PRNG (mulberry32) seeded from a string: sight-reading melodies are stable per item. */
function rng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Chord qualities as intervals from the root (forms, Coltrane cycle). */
const Q7: Record<string, number[]> = {
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  hd7: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
};
/** The Giant Steps cycle resolving to the tonic: I – V7/♭VI – ♭VI – V7/III – III – V7 – I (2 beats each). */
const COLTRANE: [number, string][] = [
  [0, 'maj7'],
  [3, '7'],
  [8, 'maj7'],
  [11, '7'],
  [4, 'maj7'],
  [7, '7'],
  [0, 'maj7'],
];
const coltraneNames = (key: number): string => COLTRANE.map(([d, q]) => keyName(key + d) + (q === '7' ? '7' : 'maj7')).join(' ');

/** Jazz scales beyond the ScaleType list (chord-scale practice: Levine, Aebersold). */
export const JAZZ_SCALES: { ints: number[]; name: T2 }[] = [
  { ints: [0, 2, 3, 5, 7, 9, 10], name: t('dorian', 'דורי') },
  { ints: [0, 2, 4, 6, 7, 9, 10], name: t('lydian dominant', 'לידי דומיננטי') },
  { ints: [0, 1, 3, 4, 6, 8, 10], name: t('altered (super-locrian)', 'אלטרד (סופר-לוקרי)') },
  { ints: [0, 2, 4, 6, 8, 10], name: t('whole-tone', 'טון שלם') },
  { ints: [0, 1, 3, 4, 6, 7, 9, 10], name: t('diminished half-whole', 'מוקטן חצי-שלם') },
  { ints: [0, 2, 3, 5, 6, 8, 9, 11], name: t('diminished whole-half', 'מוקטן שלם-חצי') },
  { ints: [0, 2, 3, 4, 5, 7, 9, 10], name: t('bebop dorian', 'ביבופ דורי') },
  { ints: [0, 2, 3, 5, 7, 9, 11], name: t('jazz melodic minor', 'מינור מלודי ג׳אזי') },
  { ints: [0, 3, 5, 7, 10], name: t('minor pentatonic', 'פנטטוני מינורי') },
  { ints: [0, 2, 4, 6, 7, 9, 11], name: t('lydian', 'לידי') },
];

function genJScale(s: DrillSpec): Drill {
  const sc = JAZZ_SCALES[opOf(s, JAZZ_SCALES.length - 1)];
  const oct = s.octaves ?? 2;
  const N = sc.ints.length * oct;
  const base = rhBase(s.key);
  const ks = [...Array.from({ length: N + 1 }, (_, k) => k), ...Array.from({ length: N }, (_, k) => N - 1 - k)];
  const steps: Step[] = ks.map((k) => handsOf(s).map((h) => ({ pitch: degPitch(h === 'R' ? base : s.hands === 'L' && oct >= 2 ? base - 24 : base - 12, sc.ints, k), hand: h })));
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  return finish(s, buf, title([t(`${keyName(s.key)} ${sc.name.en} scale`, `סולם ${sc.name.he} ${keyName(s.key)}`), s.hands === 'RL' ? MOTION_T.parallel : null, t(`${oct} oct`, `${oct} אוק׳`)], s), goalOf(s, true), bpmFor(2.2, perBeat), 4, 'C');
}

/** Balance (K8): a hands-together scale with one hand louder (the melody hand) — the accented hand must sing. */
function genBalance(s: DrillSpec): Drill {
  const loud: Hand = s.option === 1 ? 'L' : 'R';
  const d = genScale({ ...s, hands: 'RL' });
  const nm = loud === 'R' ? t('RH loud, LH soft (balance)', 'יד ימין חזקה, שמאל רכה (איזון)') : t('LH loud, RH soft (balance)', 'יד שמאל חזקה, ימין רכה (איזון)');
  return {
    ...d,
    notes: d.notes.map((n) => (n.hand === loud ? { ...n, accent: true } : n)),
    title: title([t(`${keyLabel(s)} ${SCALE_T[scaleTypeOf(s)].en}`, `${keyLabel(s)} ${SCALE_T[scaleTypeOf(s)].he}`), nm], s),
    goal: { ...d.goal, dynamics: 'voicing' },
  };
}

/**
 * SPEC-PIANO-DEPTH B3.3 (Touch · balance, Levels 1–3): a five-finger FIGURE (a technical figure like fingers-1, never a
 * tune) as the louder line over a soft accompaniment of the same harmony: held notes (balance-held, Level 1), a moving
 * left hand in quarters (balance-moving, Level 2), the left hand leading under a held right-hand note (balance-lh, Level 3).
 * The leading hand's notes carry the accent, as `balance` does; the goal is the same voicing goal.
 */
function genBalanceFig(s: DrillSpec): Drill {
  const ints = SCALE_INTERVALS.major;
  const base = rhBase(s.key);
  const o = s.option ?? 0;
  const lead: Hand = s.kind === 'balance-lh' ? 'L' : 'R';
  const soft: Hand = lead === 'R' ? 'L' : 'R';
  const root = (h: Hand) => (h === 'R' ? base : base - 12);
  const P = (h: Hand, d: number): number => degPitch(root(h), ints, d);
  const fing = (h: Hand, d: number): number | undefined => (d >= 0 && d <= 4 ? (h === 'R' ? d + 1 : 5 - d) : undefined);
  const fig = [...FIVE_PATTERNS[0], ...FIVE_PATTERNS[0]]; // 16 quarters, four bars
  const buf = new Buf();
  fig.forEach((d, i) => buf.add(i, 1, [{ pitch: P(lead, d), hand: lead, finger: fing(lead, d), accent: true }]));
  let desc: T2;
  if (s.kind === 'balance-held') {
    // option 0: the tonic in whole notes; option 1: a held 5th for two bars, then half notes (tonic, 5th)
    for (let bar = 0; bar < 4; bar++) {
      if (o === 0) buf.add(bar * 4, 4, [{ pitch: P('L', 0), hand: 'L', finger: fing('L', 0) }]);
      else if (bar < 2) buf.add(bar * 4, 4, [{ pitch: P('L', 4), hand: 'L', finger: fing('L', 4) }]);
      else [0, 4].forEach((d, j) => buf.add(bar * 4 + j * 2, 2, [{ pitch: P('L', d), hand: 'L', finger: fing('L', d) }]));
    }
    desc = o === 0 ? t('the figure loud over a held tonic', 'הדמות חזקה מעל טוניקה מוחזקת') : t('the figure loud over a held 5th, then half notes', 'הדמות חזקה מעל קווינטה מוחזקת ואז חצאים');
  } else if (s.kind === 'balance-moving') {
    // option 0: the left hand 1-5-1-5 in quarters; option 1: 1-5-8-5 in quarters
    const pat = o === 0 ? [0, 4, 0, 4] : [0, 4, 7, 4];
    for (let i = 0; i < 16; i++) buf.add(i, 1, [{ pitch: P('L', pat[i % 4]), hand: 'L', finger: fing('L', pat[i % 4]) }]);
    desc = o === 0 ? t('the figure loud over a soft left hand, 1-5-1-5', 'הדמות חזקה מעל יד שמאל רכה, 1-5-1-5') : t('the figure loud over a soft left hand, 1-5-8-5', 'הדמות חזקה מעל יד שמאל רכה, 1-5-8-5');
  } else {
    // the left hand leads; the right hand holds a 5th (option 0) or a 3rd-5th pair (option 1), soft, in whole notes
    const held = o === 0 ? [4] : [2, 4];
    for (let bar = 0; bar < 4; bar++) buf.add(bar * 4, 4, held.map((d) => ({ pitch: P(soft, d), hand: soft, finger: fing(soft, d) })));
    desc = o === 0 ? t('left hand loud over a held right-hand 5th', 'יד שמאל חזקה מעל קווינטה מוחזקת ביד ימין') : t('left hand loud over a held right-hand 3rd and 5th', 'יד שמאל חזקה מעל טרצה וקווינטה מוחזקות ביד ימין');
  }
  buf.add(16, 2, [{ pitch: P(lead, 0), hand: lead, finger: fing(lead, 0), accent: true }, { pitch: P(soft, 0), hand: soft, finger: fing(soft, 0) }]);
  return finish(s, buf, title([t(`${keyLabel(s)} balance: ${desc.en}`, `${keyLabel(s)} איזון: ${desc.he}`)], s), goalOf(s, false, { dynamics: 'voicing', hands: false }), 60);
}

// ---- Touch · balance L5–L8 and dynamics L8 (SPEC-LEVELS-BY-COMBINATION §4.1, §4.3; SPEC-PIANO-DEPTH B1.8, B3.3) ----
// One goal for all of balance, the voicing goal: the leading notes carry the accent (touch.ts chordsOf / analyze.ts read the
// gap). From L7 the leading line also carries a hairpin (touch.ts leadShapeOf), and at L8 the hand that only accompanies its
// written level (softHandOf). No generated tune: scales, chord patterns, the bebop line of k-bebop, or a library passage.

/** The leading hand under one hairpin up to `turn` (the last note that still grows) and one down after it, from p. */
const swellOf = (notes: ExpNote[], hand: Hand, turn: number): ExpNote[] => notes.map((n) => (n.hand === hand ? { ...n, dynMark: 'p' as const, hair: n.beat <= turn + 1e-6 ? ('cresc' as const) : ('dim' as const) } : n));
const GROWS: T2 = t('the top line grows, then falls', 'הקו העליון מתחזק ואז נחלש');

/** L5–L7, classical (`balance-piece`, option = the passage's index in content/touchExcerpts.ts): both hands as the score
 *  writes them, moved to the item's key, the melody read from the notes. */
function genBalancePiece(s: DrillSpec): Drill {
  const ex = TOUCH_EXCERPTS[s.option ?? 0];
  if (!ex?.notes.length) throw new Error(`Unknown balance passage ${s.option}`);
  const key = mod(s.key, 12);
  let sh = mod(key - ex.tonic + 6, 12) - 6;
  if (Math.min(...ex.notes.map((n) => n[2])) + sh < 21) sh += 12; // never under the piano's lowest key
  const at0 = ex.pickup > 0 ? ex.meter : 0;
  const size = new Map<string, number>();
  for (const [at, , , hand] of ex.notes) size.set(`${at}${hand}`, (size.get(`${at}${hand}`) ?? 0) + 1);
  const ids = new Map<string, number>();
  const buf = new Buf();
  for (const [at, dur, midi, hand, lead, voice] of ex.notes) {
    const k = `${at}${hand}`;
    const n: ExpNote = { pitch: midi + sh, beat: r6(at0 + at), dur: r6(dur), hand };
    if (size.get(k)! > 1) {
      if (!ids.has(k)) ids.set(k, ids.size + 1);
      n.chordId = ids.get(k)!;
    }
    if (lead) n.accent = true;
    if (voice) n.staffVoice = voice;
    if (hand === 'R') {
      if (ex.dyn) n.dynMark = ex.dyn;
      if (ex.hair && at >= ex.hair.from - 1e-6 && at <= ex.hair.to + 1e-6) n.hair = ex.hair.kind;
    }
    buf.notes.push(n);
  }
  // drawing only: a left-hand chord far under the bass staff is written an octave up, under 8vb
  // (and a bar the score writes in two voices is written so all through, the melody stems up: no rest lands on a chord)
  const barOf2 = (n: ExpNote) => `${n.hand}${Math.floor(n.beat / ex.meter + 1e-6)}`;
  const two = new Set(buf.notes.filter((n) => n.staffVoice === 2).map(barOf2));
  const on2 = new Set(buf.notes.filter((n) => n.staffVoice === 2).map((n) => `${n.hand}${n.beat}`));
  for (const n of buf.notes) {
    if (n.hand === 'R' && !n.accent && two.has(barOf2(n)) && !on2.has(`${n.hand}${n.beat}`)) n.staffVoice = 2;
    if (n.hand === 'L' && Math.min(...buf.notes.filter((o) => o.hand === 'L' && o.beat === n.beat).map((o) => o.pitch)) < 33) n.ott = -12;
  }
  const d = finish(s, buf, title([ex.name, `${keyName(key, ex.minor)}${ex.minor ? 'm' : ''}`], s), goalOf(s, false, { dynamics: 'voicing' }), 60, ex.meter, SIG[mod(ex.minor ? key + 3 : key, 12)]);
  return ex.raised ? { ...d, sharps: pcsAbove(key, ex.raised) } : d;
}

/** L6–L7, classical (`balance-top`): the scale in the top voice of first-inversion triads (parallel 6/3 chords), each hand
 *  and together. Option 1 (L7): the top line grows up the scale and falls back. */
function genBalanceTop(s: DrillSpec): Drill {
  const ints = SCALE_INTERVALS.major;
  const key = mod(s.key, 12);
  const top: Record<Hand, number> = { R: pitchIn(key, 64), L: pitchIn(key, 48) };
  const hs: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const ks = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0];
  const buf = new Buf();
  ks.forEach((k, i) => {
    for (const h of hs) {
      const v = [k - 5, k - 3, k].map((x) => degPitch(top[h], ints, x)); // 3rd, 5th, root on top
      buf.add(i, i === ks.length - 1 ? 2 : 1, v.map((p, j) => ({ pitch: p, hand: h, accent: j === 2 }))); // one shape all the way: no fingering
    }
  });
  if (s.option === 1) for (const h of hs) buf.notes = swellOf(buf.notes, h, 7);
  return finish(s, buf, title([t(`${keyLabel(s)} major: 6/3 chords, top note louder`, `${keyLabel(s)} מז׳ור: אקורדי 6/3, הצליל העליון חזק יותר`), s.option === 1 ? GROWS : null], s), goalOf(s, false, { dynamics: 'voicing' }), 50);
}

/** L6, jazz (`balance-block`). Option 0: the right hand's four-note block under every note of the 6th-diminished scale (the
 *  right hand of locked hands). Option 1: ii–V–I, two rootless voicings a chord with the melody note on top, the root in
 *  the left hand (melody, bass and three inner tones: the solo-piano shape). */
function genBalanceBlock(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const buf = new Buf();
  if (s.option === 1) {
    const form = BEBOP_FORMS['ii-v-i'];
    const chords = formChords(form.bars, key);
    let prev: number[] = [];
    let beat = 0;
    chords.forEach((c, ci) => {
      const last = ci === chords.length - 1;
      const kinds = ROOTLESS_AB[c.q];
      buf.add(beat, c.beats, [{ pitch: pitchIn(c.r, 38), hand: 'L', chordTone: true }]);
      const first = rootlessNear(kinds, c.r, prev, 50, 72, 55);
      const other = kinds.filter((v) => mod(v[0] + c.r, 12) !== mod(first[0], 12));
      const vs = last ? [first] : [first, rootlessNear(other, c.r, first, 50, 72, 55)];
      vs.forEach((v, i) => buf.add(beat + i * 2, last ? c.beats : 2, v.map((p, j) => ({ pitch: p, hand: 'R' as Hand, chordTone: true, accent: j === v.length - 1 }))));
      prev = vs[vs.length - 1];
      beat += c.beats;
    });
    const hs: DrillSpec = { ...s, hands: 'RL' };
    const d = finish(hs, buf, title([t(`ii–V–I in ${keyName(key)}: the top note of each chord louder, the root in the left hand`, `ii–V–I ב־${keyName(key)}: הצליל העליון בכל אקורד חזק יותר, השורש ביד שמאל`)], hs), { evenness: false, hands: true, dynamics: 'voicing' }, 56, 4, SIG[key]);
    return { ...d, chart: chartOf(form.bars, key) };
  }
  for (const e of lockedBlocks(key, !!s.minor, 4)) buf.add(e.beat, e.dur, e.rh.map((p, j) => ({ pitch: p, hand: 'R' as Hand, accent: j === 0 })));
  return finish(s, buf, title([t(`${sixName(key, !!s.minor)} / diminished block chords, top note louder`, `אקורדי בלוק ${sixName(key, !!s.minor)} / מוקטן, הצליל העליון חזק יותר`)], s), { evenness: false, hands: false, dynamics: 'voicing' }, 56, 4, SIG[s.minor ? mod(key + 3, 12) : key]);
}

/** L7, jazz (`balance-locked`): locked hands (genLocked's own blocks) with a singing top voice that grows and falls. */
function genBalanceLocked(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const buf = new Buf();
  for (const e of lockedBlocks(key, !!s.minor, 4)) {
    buf.add(e.beat, e.dur, e.rh.map((p, j) => ({ pitch: p, hand: 'R' as Hand, accent: j === 0 })));
    buf.add(e.beat, e.dur, [{ pitch: e.rh[0] - 12, hand: 'L' }]);
  }
  buf.notes = swellOf(buf.notes, 'R', 8);
  return finish(s, buf, title([t(`Locked hands: ${sixName(key, !!s.minor)} / diminished, top note louder`, `ידיים נעולות: ${sixName(key, !!s.minor)} / מוקטן, הצליל העליון חזק יותר`), GROWS], s), { evenness: false, hands: true, dynamics: 'voicing' }, 60, 4, SIG[s.minor ? mod(key + 3, 12) : key]);
}

/** L8 (`balance-shape`): a scale hands together, one hand growing to the top and falling back, the other held at p (Trinity
 *  Grade 8: different dynamics for the right and the left hand). Option 0: the right hand leads; 1: the left. */
function genBalanceShape(s: DrillSpec): Drill {
  const lead: Hand = s.option === 1 ? 'L' : 'R';
  const d = genScale({ ...s, hands: 'RL', option: undefined });
  const turn = Math.max(...d.notes.map((n) => n.beat)) / 2;
  const notes = swellOf(d.notes, lead, turn).map((n) => (n.hand === lead ? { ...n, accent: true } : { ...n, dynMark: 'p' as const }));
  const nm = lead === 'R' ? t('RH grows and falls, LH stays p', 'יד ימין מתחזקת ונחלשת, שמאל נשארת ב־p') : t('LH grows and falls, RH stays p', 'יד שמאל מתחזקת ונחלשת, ימין נשארת ב־p');
  return { ...d, spec: { ...s }, itemId: itemIdOf(s), notes, title: title([t(`${keyLabel(s)} ${SCALE_T[scaleTypeOf(s)].en}`, `${keyLabel(s)} ${SCALE_T[scaleTypeOf(s)].he}`), nm], s), goal: { ...d.goal, dynamics: 'voicing' } };
}

/** L5 and L8, jazz: a right-hand bebop line (k-bebop's generator, swung) over ii–V–I, major (option 0) or minor (1).
 *  `balance-over` (L5): over quiet rootless voicings, one a bar. `balance-walk` (L8): over a walking bass held at p, the line
 *  growing through the ii–V and falling through the I. */
function genBalanceLine(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const walk = s.kind === 'balance-walk';
  const form = BEBOP_FORMS[s.option === 1 ? 'minor-ii-v-i' : 'ii-v-i'];
  const chords = formChords(form.bars, key);
  const buf = new Buf();
  for (const n of bebopLine(chords, `${s.kind}:${key}:${s.option ?? 0}`, walk ? { lo: 62, hi: 84, start: 69 } : { lo: 70, hi: 89, start: 77 })) buf.add(n.beat, n.dur, [{ pitch: n.p, hand: 'R', chordTone: n.ct, accent: true }]);
  if (walk) {
    walkInto(buf, chords.map((c) => ({ root: c.r, ints: LINE_Q[c.q].ct, beats: c.beats })), key, true);
    buf.notes = swellOf(buf.notes, 'R', 8).map((n) => (n.hand === 'L' ? { ...n, dynMark: 'p' as const } : n));
  } else {
    let prev: number[] = [];
    let beat = 0;
    for (const c of chords) {
      prev = rootlessNear(ROOTLESS_AB[c.q] ?? ROOTLESS_AB['7'], c.r, prev, 48, 68, 55);
      buf.add(beat, c.beats, prev.map((p) => ({ pitch: p, hand: 'L' as Hand, chordTone: true })));
      beat += c.beats;
    }
  }
  const hs: DrillSpec = { ...s, hands: 'RL' };
  const kn = `${keyName(key, !!form.minor)}${form.minor ? 'm' : ''}`;
  const nm = walk
    ? t(`${form.name.en} in ${kn}: the line grows and falls, the walking bass stays p`, `${form.name.he} ב־${kn}: הקו מתחזק ונחלש, הבס המהלך נשאר ב־p`)
    : t(`${form.name.en} in ${kn}: the line louder, the left-hand chords quiet`, `${form.name.he} ב־${kn}: הקו חזק יותר, האקורדים ביד שמאל שקטים`);
  const d = finish(hs, buf, title([nm], hs), { evenness: false, hands: true, dynamics: 'voicing' }, 70, 4, SIG[mod(form.minor ? key + 3 : key, 12)]);
  return { ...d, chart: chartOf(form.bars, key, form.minor) };
}

/** Dynamics L8 (`scale-extremes`): one scale with both extremes, ff all the way up and pp all the way down: two written levels
 *  graded zone by zone as the terraced scales are (touch.ts zonesOf). The top of a long scale is written under 8va. */
function genScaleExtremes(s: DrillSpec): Drill {
  const d = genScale(s);
  const turn = Math.max(...d.notes.map((n) => n.beat)) / 2;
  const nm = t('ff up, pp down', 'ff למעלה, pp למטה');
  const high = (n: ExpNote) => (s.octaves ?? 2) > 2 && n.pitch >= (n.hand === 'R' ? 86 : 74);
  return { ...d, notes: d.notes.map((n) => ({ ...n, dynMark: n.beat <= turn + 1e-6 ? ('ff' as const) : ('pp' as const), ...(high(n) ? { ott: 12 } : {}) })), title: { en: `${d.title.en} · ${nm.en}`, he: isoLatin(`${d.title.he} · ${nm.he}`) }, goal: { ...d.goal, dynamics: 'terraced' } };
}

/** Blocked (solid) chords through the inversions (ABRSM / RCM "solid chords"): the tonic triad (`blocked`), or the four-note V7 / vii°7 (`blocked-7`, RCM
 *  Levels 5–10 "Blocked"; no written fingering for the four-note shapes). Up to the root position an octave higher and
 *  back, the last chord held. */
function genBlocked(s: DrillSpec): Drill {
  const four = s.kind === 'blocked-7';
  const c7 = four ? chord7Of(s) : null;
  const tones = c7 ? c7.tones : s.minor ? CHORD.min : CHORD.maj;
  const len = tones.length;
  const rootR = rhBase(c7 ? c7.root : s.key);
  const buf = new Buf();
  const order = four ? [0, 1, 2, 3, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 2, 1, 0];
  order.forEach((inv, i) => {
    const sns: SN[] = [];
    for (const h of handsOf(s)) {
      const v = Array.from({ length: len }, (_, q) => degPitch(h === 'R' ? rootR : rootR - 12, tones, inv + q));
      const fs = four ? [] : triadFinger(v, mod(s.key, 12), h);
      v.forEach((p, j) => sns.push({ pitch: p, hand: h, ...(fs[j] ? { finger: fs[j] } : {}) }));
    }
    buf.add(i, i === order.length - 1 ? 2 : 1, sns);
  });
  if (c7) return finish(s, buf, title([c7.name, t('blocked through the inversions', 'סגור דרך ההיפוכים'), s.hands === 'RL' ? MOTION_T.parallel : null], s), goalOf(s, false), 60);
  const mm = s.minor ? t('minor', 'מינור') : t('major', "מז׳ור");
  return finish(s, buf, title([t(`${keyLabel(s)} ${mm.en} blocked chords through the inversions`, `אקורדים סגורים ${keyLabel(s)} ${mm.he} דרך ההיפוכים`)], s), goalOf(s, false), 60);
}

const ORN_T = [
  t('upper mordent', 'מורדנט עליון'),
  t('lower mordent', 'מורדנט תחתון'),
  t('turn (upper note first)', 'גרופטו (מהצליל העליון)'),
  t('acciaccatura (grace note before the beat)', 'אקצ׳קטורה (צליל חן לפני הפעמה)'),
  t('appoggiatura (on the beat, half the value)', 'אפוג׳טורה (על הפעמה, חצי מהערך)'),
  t('trill from the upper note with a turned ending', 'טריל מהצליל העליון עם סיום מסובב'),
];

/** Ornaments on a five-finger melody: mordents, turn, grace notes, appoggiatura, trill with a Nachschlag. */
function genOrnament(s: DrillSpec): Drill {
  const op = opOf(s, 5);
  const hand: Hand = s.hands === 'L' ? 'L' : 'R';
  const base = hand === 'L' ? rhBase(s.key) - 12 : rhBase(s.key);
  const P = (k: number) => degPitch(base, SCALE_INTERVALS.major, k);
  const buf = new Buf();
  const add = (b: number, d: number, k: number, graces?: Grace[]) => buf.add(b, d, [{ pitch: P(k), hand, ...(graces ? { graces } : {}) }]);
  if (op === 5) {
    [0, 1, 2, 3].forEach((d, bar) => {
      const b0 = bar * 4;
      for (let i = 0; i < 10; i++) add(b0 + i / 4, 0.25, i % 2 === 0 ? d + 1 : d);
      add(b0 + 2.5, 0.25, d - 1);
      add(b0 + 2.75, 0.25, d);
      add(b0 + 3, 1, d + 1);
    });
    add(16, 1, 0);
  } else {
    const start = 0;
    [0, 1, 2, 3, 4, 3, 2, 1].forEach((k, i) => {
      const b = start + i;
      if (op === 0 || op === 1) {
        add(b, 0.125, k);
        add(b + 0.125, 0.125, op === 0 ? k + 1 : k - 1);
        add(b + 0.25, 0.75, k);
      } else if (op === 2) {
        add(b, 0.25, k + 1);
        add(b + 0.25, 0.25, k);
        add(b + 0.5, 0.25, k - 1);
        add(b + 0.75, 0.25, k);
      } else if (op === 3) {
        // 0.99: a real grace note — the upper neighbour, slashed, crushed in just before the beat
        add(b, 1, k, [{ pitch: P(k + 1), slash: true }]);
      } else {
        // 0.99: the appoggiatura as a small unslashed note on the beat, taking time from the main note (played as two
        // eighths; graded as one note with its grace, grace.ts)
        add(b, 1, k, [{ pitch: P(k + 1) }]);
      }
    });
    add(start + 8, 1, 0);
  }
  // an item about grace notes: one left out keeps the take from clean
  const goal = op === 3 || op === 4 ? { ...goalOf(s, false), graces: 'strict' as const } : goalOf(s, false);
  return finish(s, buf, title([t(`Ornaments: ${ORN_T[op].en} in ${keyLabel(s)}`, `קישוטים: ${ORN_T[op].he} ב־${keyLabel(s)}`)], s), goal, 60);
}

/** Thumb-under preparation: the thumb passes under 3 (option 0) or 4 (option 1) and back. Each group stops one note short
 *  of the next one's first (0-1-2-3-2, then 1-2-3-4-3 …), so no note is played twice at a group boundary. */
function genThumbUnder(s: DrillSpec): Drill {
  const four = s.option === 1;
  const motif = four ? [0, 1, 2, 3, 4, 3, 2, 1] : [0, 1, 2, 3, 2, 1];
  const cut = <T,>(xs: T[]): T[] => xs.slice(0, sequenced(motif).length);
  const fUp = cut(four ? [1, 2, 3, 4, 1, 4, 3, 2] : [1, 2, 3, 1, 3, 2]);
  const fDown = cut(four ? [4, 3, 2, 1, 4, 1, 2, 3] : [3, 2, 1, 3, 1, 2]);
  const ints = s.minor ? SCALE_INTERVALS.natural : SCALE_INTERVALS.major;
  const base = rhBase(s.key);
  const seq = sequenceMotif(motif, 7);
  const m = fUp.length;
  const steps: Step[] = seq.map((e, i) =>
    handsOf(s).map((h) => {
      // RH up = thumb under; RH down = 3 / 4 over; the LH mirrors (its way up is the RH's way down).
      const fr = e.up === (h === 'R') ? fUp : fDown;
      return { pitch: degPitch(h === 'R' ? base : base - 12, ints, e.deg), hand: h, finger: i === seq.length - 1 ? undefined : fr[i % m] };
    }),
  );
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  return finish(s, buf, title([t(`Thumb under after finger ${four ? 4 : 3} in ${keyLabel(s)}`, `העברת אגודל אחרי אצבע ${four ? 4 : 3} ב־${keyLabel(s)}`)], s), goalOf(s, true), bpmFor(2.2, perBeat));
}

/** Double 3rds (option 0) / 6ths (option 1) in one hand, diatonic, up and down. */
function genDoubleNotes(s: DrillSpec): Drill {
  const gap = s.option === 1 ? 5 : 2;
  const ints = s.minor ? SCALE_INTERVALS.harmonic : SCALE_INTERVALS.major;
  const oct = s.octaves ?? 1;
  const N = 7 * oct;
  // SPEC-HAND-BALANCE B1: hands together = each hand's own form at once (the LH in its own register), parallel
  const hands: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands === 'L' ? 'L' : 'R'];
  const baseOf = (hand: Hand): number => {
    let base = hand === 'R' ? rhBase(s.key) : rhBase(s.key) - (oct >= 2 ? 24 : 12);
    if (hand === 'R' && degPitch(base, ints, N + gap) > 92) base -= 12;
    return base;
  };
  const bases = hands.map(baseOf);
  const ks = [...Array.from({ length: N + 1 }, (_, k) => k), ...Array.from({ length: N }, (_, k) => N - 1 - k)];
  const steps: Step[] = ks.map((k) =>
    hands.flatMap((hand, i) => [
      { pitch: degPitch(bases[i], ints, k), hand },
      { pitch: degPitch(bases[i], ints, k + gap), hand },
    ]),
  );
  const perBeat = s.perBeat ?? 2;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  const nm = gap === 2 ? t('Double 3rds', 'טרצות כפולות') : t('Double 6ths', 'סקסטות כפולות');
  return finish(s, buf, title([nm, t(`${keyLabel(s)} ${s.minor ? 'harmonic minor' : 'major'}`, `${keyLabel(s)} ${s.minor ? 'מינור הרמוני' : "מז׳ור"}`), t(`${oct} oct`, `${oct} אוק׳`)], s), goalOf(s, true), bpmFor(1.6, perBeat));
}

/** Leaps: waltz bass (LH, 3/4), RH two-octave jumps, both hands leaping outwards, LH crossing over the RH (option 3). */
function genLeaps(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = opOf(s, 3);
  const buf = new Buf();
  if (op === 3) {
    // Hand crossing (Czerny Op. 740, Scarlatti): the RH keeps a broken chord going in the middle; the LH plays the bass
    // on beat 1 and crosses over the RH to play the chord's 3rd above it on beat 3. I–IV–V7–I twice.
    const prog = [
      { r: 0, ch: [0, 4, 7], third: 4 },
      { r: 5, ch: [5, 9, 0], third: 9 },
      { r: 7, ch: [11, 5, 7], third: 11 },
      { r: 0, ch: [0, 4, 7], third: 4 },
    ];
    let prev: number[] | null = null;
    for (let bar = 0; bar < 8; bar++) {
      const c = prog[bar % 4];
      const v: number[] = voiceNear(
        c.ch.map((p) => p + key),
        prev,
        55,
        67,
        undefined,
        60,
      );
      prev = v;
      [v[0], v[2], v[1], v[2], v[0], v[2], v[1], v[2]].forEach((p, i) => buf.add(bar * 4 + i / 2, 0.5, [{ pitch: p, hand: 'R', finger: p === v[0] ? 1 : p === v[1] ? 3 : 5 }]));
      buf.add(bar * 4, 2, [{ pitch: pitchIn(c.r + key, 36), hand: 'L', finger: 5 }]);
      buf.add(bar * 4 + 2, 2, [{ pitch: pitchIn(c.third + key, 68), hand: 'L', finger: 2 }]);
    }
    buf.add(32, 2, [
      { pitch: pitchIn(key, 36), hand: 'L', finger: 5 },
      { pitch: prev![0], hand: 'R', finger: 1 },
    ]);
    return finish(s, buf, title([t(`Hand crossing: LH bass, then over the RH, I–IV–V7–I in ${keyName(key)}`, `הצלבת ידיים: בס ביד שמאל, ואז מעל יד ימין, I–IV–V7–I ב־${keyName(key)}`)], s), { evenness: true, hands: false }, 72, 4, SIG[key]);
  }
  if (op === 0) {
    const prog = [
      { r: 0, ch: [0, 4, 7] },
      { r: 5, ch: [5, 9, 0] },
      { r: 7, ch: [11, 5, 7] },
      { r: 0, ch: [0, 4, 7] },
    ];
    let prev: number[] | null = null;
    for (let bar = 0; bar < 8; bar++) {
      const c = prog[bar % 4];
      const pcs = c.ch.map((p) => p + key);
      const v: number[] = prev ? voiceNear(pcs, prev, 52, 67) : voiceNear(pcs, null, 52, 67, undefined, 60);
      prev = v;
      buf.add(bar * 3, 1, [{ pitch: pitchIn(c.r + key, 36), hand: 'L', finger: 5 }]);
      for (const k of [1, 2]) buf.add(bar * 3 + k, 1, v.map((p) => ({ pitch: p, hand: 'L' as Hand })));
    }
    buf.add(24, 3, [{ pitch: pitchIn(key, 36), hand: 'L', finger: 5 }]);
    return finish(s, buf, title([t(`Waltz bass leaps I–IV–V7–I in ${keyName(key)}`, `קפיצות בס ואלס I–IV–V7–I ב־${keyName(key)}`)], { ...s, hands: 'L' }), { evenness: false, hands: false }, 90, 3, SIG[key]);
  }
  const base = rhBase(key);
  [0, 1, 2, 3, 4, 3, 2, 1, 0].forEach((d, i) => {
    const p = degPitch(base, SCALE_INTERVALS.major, d);
    if (op === 1) {
      buf.add(i * 2, 1, [{ pitch: p, hand: 'R' }]);
      buf.add(i * 2 + 1, 1, [{ pitch: p + 24, hand: 'R' }]);
    } else {
      buf.add(i * 2, 1, [
        { pitch: p, hand: 'R' },
        { pitch: p - 12, hand: 'L' },
      ]);
      buf.add(i * 2 + 1, 1, [
        { pitch: p + 24, hand: 'R' },
        { pitch: p - 24, hand: 'L' },
      ]);
    }
  });
  const nm = op === 1 ? t(`RH two-octave leaps in ${keyName(key)}`, `קפיצות של שתי אוקטבות ביד ימין ב־${keyName(key)}`) : t(`Both hands leap outwards in ${keyName(key)}`, `שתי הידיים קופצות החוצה ב־${keyName(key)}`);
  return finish(s, buf, title([nm], s), { evenness: false, hands: op === 2 }, 60, 4, SIG[key]);
}

/** Rotation (forearm): broken 6ths (option 0) or broken octaves (option 1) through the scale, 16ths. */
function genRotation(s: DrillSpec): Drill {
  const gap = s.option === 1 ? 7 : 5;
  const base = rhBase(s.key);
  const ints = SCALE_INTERVALS.major;
  const steps: Step[] = [];
  for (const d of [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0])
    for (let r = 0; r < 4; r++) {
      const upper = r % 2 === 1;
      steps.push(handsOf(s).map((h) => ({ pitch: degPitch(h === 'R' ? base : base - 12, ints, upper ? d + gap : d), hand: h, finger: h === 'R' ? (upper ? 5 : 1) : upper ? 1 : 5 })));
    }
  const perBeat = s.perBeat ?? 4;
  const buf = new Buf();
  buf.steps(steps, 1 / perBeat, s.variant, s.dynamics);
  const nm = gap === 7 ? t('broken octaves', 'אוקטבות שבורות') : t('broken 6ths', 'סקסטות שבורות');
  return finish(s, buf, title([t(`Rotation: ${nm.en} in ${keyLabel(s)}`, `רוטציה: ${nm.he} ב־${keyLabel(s)}`)], s), goalOf(s, true), bpmFor(2.4, perBeat));
}

/**
 * Measured tremolo (Hanon, The Virtuoso Pianist Part III, "tremolos"; Dohnányi, Essential Finger Exercises No. 17a,
 * broken-chord tremolo; AUDIT-TECH-CANON §3; RESEARCH-EXERCISE-GAPS-PIANO C4): 16ths over I–IV–V7–I in the key, two beats
 * a chord, by rotation of the forearm.
 *  - option 0, broken octaves: the chord's root and its octave alternate (RH 1–5, LH 5–1; 4 on a black top or bottom key);
 *  - option 1, chord tremolo: the lowest note of the chord's close position alternates with the notes above it (the thumb
 *    on the RH's lower note, the 5th finger on the LH's; the upper notes unfingered).
 * The pattern is the generic tremolo figure, not a copy of either book's notes.
 */
function genTremolo(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const hand: Hand = s.hands === 'L' ? 'L' : 'R';
  const chordT = s.option === 1;
  const [lo, hi] = hand === 'R' ? [60, 76] : [43, 59];
  const buf = new Buf();
  let prev: number[] | null = null;
  let last: SN[] = [];
  ALBERTI_PROG.forEach((c, bar) => {
    let a: SN[];
    let b: SN[];
    if (!chordT) {
      const root = pitchIn(ALBERTI_ROOTS[bar] + key, hand === 'R' ? 60 : 43);
      const top = root + 12;
      a = [{ pitch: root, hand, finger: hand === 'R' ? 1 : isBlack(root) ? 4 : 5 }];
      b = [{ pitch: top, hand, finger: hand === 'R' ? (isBlack(top) ? 4 : 5) : 1 }];
    } else {
      const pcs = c.map((p) => p + key);
      // the close position nearest the last one (the first inside the hand's register, no top note asked)
      const v: number[] = voiceNear(pcs, prev, lo, hi);
      prev = v;
      a = [{ pitch: v[0], hand, finger: hand === 'R' ? 1 : 5 }];
      b = v.slice(1).map((p) => ({ pitch: p, hand }));
    }
    for (let k = 0; k < 8; k++) buf.add(bar * 2 + k * 0.25, 0.25, k % 2 === 0 ? a : b);
    last = [...a, ...b];
  });
  buf.add(8, 2, last.map((n) => ({ pitch: n.pitch, hand: n.hand })));
  const nm = chordT ? t('chord tremolo', 'טרמולו אקורדים') : t('broken-octave tremolo', 'טרמולו באוקטבות שבורות');
  return finish(s, buf, title([t(`${keyLabel(s)} ${nm.en}, I–IV–V7–I`, `${nm.he} ב־${keyLabel(s)}, I–IV–V7–I`)], s), goalOf(s, true), bpmFor(4.0, 4));
}

/** Repeated chords (Hanon Part III): I–IV–V–I triads, each struck 4 times. */
function genRepChords(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const hand: Hand = s.hands === 'L' ? 'L' : 'R';
  const [lo, hi] = hand === 'R' ? [60, 79] : [47, 64];
  const buf = new Buf();
  let prev: number[] | null = null;
  [
    [0, 4, 7],
    [5, 9, 0],
    [7, 11, 2],
    [0, 4, 7],
  ].forEach((c, bar) => {
    const pcs = c.map((p) => p + key);
    const v: number[] = prev ? voiceNear(pcs, prev, lo, hi) : voiceNear(pcs, null, lo, hi, c[0] + key, hand === 'R' ? 72 : 57);
    prev = v;
    const fs = triadFinger(v, mod(c[0] + key, 12), hand);
    for (let k = 0; k < 4; k++) buf.add(bar * 2 + k * 0.5, 0.5, v.map((p, j) => ({ pitch: p, hand, finger: fs[j] })));
  });
  buf.add(8, 1, (prev as number[] | null)!.map((p) => ({ pitch: p, hand })));
  return finish(s, buf, title([t(`Repeated chords I–IV–V–I in ${keyLabel(s)}`, `אקורדים חוזרים I–IV–V–I ב־${keyLabel(s)}`)], s), goalOf(s, true), bpmFor(2.0, 2));
}

/** Czerny-style velocity (School of Velocity type figures, not Czerny's notes): scale runs over chords; broken-chord figuration. */
function genVelocity(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const base = rhBase(key);
  const maj = SCALE_INTERVALS.major;
  const buf = new Buf();
  const I = [0, 4, 7];
  const IV = [5, 9, 0];
  const V7 = [7, 11, 2, 5];
  let prevL: number[] | null = null;
  // PIANO_AUDIT C3: the LH chord stays under the RH's lowest note of the bar (the run below the tonic shared keys with it).
  const lhChord = (pcs: number[], b: number, d: number, under = 61) => {
    const hi = Math.min(60, under - 1);
    const v: number[] = prevL ? voiceNear(pcs.map((p) => p + key), prevL, hi - 17, hi) : voiceNear(pcs.map((p) => p + key), null, hi - 17, hi, undefined, hi - 8);
    prevL = v;
    buf.add(b, d, v.map((p) => ({ pitch: p, hand: 'L' as Hand })));
  };
  if (s.option === 1) {
    let prevR: number[] | null = null;
    [I, IV, V7.slice(0, 3), I].forEach((c, bar) => {
      const v: number[] = prevR ? voiceNear(c.map((p) => p + key), prevR, 60, 79) : voiceNear(c.map((p) => p + key), null, 60, 79, undefined, 67);
      prevR = v;
      for (let b = 0; b < 4; b++) [v[0], v[1], v[2], v[1]].forEach((p, i) => buf.add(bar * 4 + b + i / 4, 0.25, [{ pitch: p, hand: 'R' }]));
      const root = pitchIn(c === IV ? key + 5 : bar === 2 ? key + 7 : key, 36);
      buf.add(bar * 4, 2, [{ pitch: root, hand: 'L' }]);
      buf.add(bar * 4 + 2, 2, [{ pitch: root + 7, hand: 'L' }]);
    });
    buf.add(16, 1, [
      { pitch: pitchIn(key, 60), hand: 'R' },
      { pitch: pitchIn(key, 36), hand: 'L' },
    ]);
  } else {
    const runs = [
      [...[0, 1, 2, 3, 4, 5, 6, 7, 8], ...[7, 6, 5, 4, 3, 2, 1]],
      [...[-3, -2, -1, 0, 1, 2, 3, 4, 5], ...[4, 3, 2, 1, 0, -1, -2]],
    ];
    for (let bar = 0; bar < 4; bar++) {
      runs[bar % 2].forEach((k, i) => buf.add(bar * 4 + i / 4, 0.25, [{ pitch: degPitch(base, maj, k), hand: 'R' }]));
      const ch = bar % 2 === 0 ? I : V7;
      const low = Math.min(...runs[bar % 2].map((k) => degPitch(base, maj, k)));
      lhChord(ch, bar * 4, 2, low);
      lhChord(ch, bar * 4 + 2, 2, low);
    }
    buf.add(16, 1, [{ pitch: base, hand: 'R' }]);
    lhChord(I, 16, 1);
  }
  const nm = s.option === 1 ? t('broken-chord figuration over a bass', 'פיגורציה של אקורדים שבורים מעל בס') : t('scale runs over chords', 'ריצות סולם מעל אקורדים');
  return finish(s, buf, title([t(`Czerny-style velocity: ${nm.en} in ${keyName(key)}`, `מהירות בסגנון צ׳רני: ${nm.he} ב־${keyName(key)}`)], { ...s, hands: 'RL' }), { evenness: true, hands: true }, bpmFor(2.4, 4), 4, SIG[key]);
}

/** Sight-reading: a seeded random melody (stable per item, new per key), so it cannot be memorised. */
function genReading(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = opOf(s, 2);
  const rnd = rng(saltedId(s));
  const ints = s.minor ? SCALE_INTERVALS.natural : SCALE_INTERVALS.major;
  const hand: Hand = s.hands === 'L' ? 'L' : 'R';
  const base = hand === 'L' ? rhBase(key) - 12 : rhBase(key);
  const maxK = op === 1 ? 7 : 4;
  const durs = op === 1 ? [0.5, 0.5, 1, 1, 2] : [1, 1, 1, 2];
  const moves = op === 1 ? [-3, -2, -1, -1, 1, 1, 2, 3] : [-2, -1, -1, 1, 1, 2];
  const buf = new Buf();
  let k = 0;
  let beat = 0;
  while (beat < 15) {
    const d = Math.min(durs[Math.floor(rnd() * durs.length)], 15 - beat);
    buf.add(beat, d, [{ pitch: degPitch(base, ints, k), hand }]);
    beat += d;
    const step = moves[Math.floor(rnd() * moves.length)];
    k = Math.max(0, Math.min(maxK, k + step === k ? k + 1 : k + step));
  }
  buf.add(15, 1, [{ pitch: base, hand }]);
  if (op === 2) {
    [0, 5, 7, 0].forEach((r, bar) => {
      const root = pitchIn(key + r, 43);
      buf.add(bar * 4, 2, [{ pitch: root, hand: 'L' }]);
      buf.add(bar * 4 + 2, 2, [{ pitch: root + 7 > 55 ? root - 5 : root + 7, hand: 'L' }]);
    });
  }
  const nm = [t('five-finger melody', 'מנגינת חמש אצבעות'), t('one octave, mixed rhythms', 'אוקטבה אחת, מקצבים מעורבים'), t('melody over a bass, hands together', 'מנגינה מעל בס, ידיים יחד')][op];
  const sp: DrillSpec = op === 2 ? { ...s, hands: 'RL' } : s;
  return finish(s, buf, title([t(`Sight-reading: ${nm.en} in ${keyLabel(s)}`, `קריאה מהדף: ${nm.he} ב־${keyLabel(s)}`)], sp), { evenness: false, hands: op === 2 }, 60);
}

/** Pedalling (spec AI §5.6): bass + chord, the pedal plan in the goal (direct, legato, two changes a bar). */
function genPedal(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = opOf(s, 2);
  const I: [number, number[]] = [0, [0, 4, 7]];
  const vi: [number, number[]] = [9, [9, 0, 4]];
  const IV: [number, number[]] = [5, [5, 9, 0]];
  const ii: [number, number[]] = [2, [2, 5, 9]];
  const V7: [number, number[]] = [7, [7, 11, 5]];
  const prog = op === 2 ? [I, IV, ii, V7, vi, IV, V7, I] : [I, vi, IV, V7, I];
  const L = op === 2 ? 2 : 4;
  const buf = new Buf();
  let prev: number[] | null = null;
  const changes: number[] = [];
  prog.forEach(([r, ch], i) => {
    const b = i * L;
    changes.push(b);
    const pcs = ch.map((p) => p + key);
    const v: number[] = prev ? voiceNear(pcs, prev, 60, 76) : voiceNear(pcs, null, 60, 76, undefined, 67);
    prev = v;
    const last = i === prog.length - 1;
    buf.add(b, last ? 4 : L, [{ pitch: pitchIn(r + key, 36), hand: 'L' }]);
    if (last) buf.add(b + 1, 3, v.map((p) => ({ pitch: p, hand: 'R' as Hand })));
    else if (L === 4) v.forEach((p, j) => buf.add(b + 1 + j, 1, [{ pitch: p, hand: 'R' }]));
    else buf.add(b + 1, 1, v.map((p) => ({ pitch: p, hand: 'R' as Hand })));
  });
  const nm = [t('direct pedal (down with the bass, up before the next)', 'פדל ישיר (למטה עם הבס, למעלה לפני הבא)'), t('legato pedal (up at the change, down just after)', 'פדל לגאטו (למעלה בהחלפה, למטה מיד אחריה)'), t('legato pedal, two changes a bar', 'פדל לגאטו, שתי החלפות בתיבה')][op];
  return finish(
    s,
    buf,
    title([t(`Pedaling: ${nm.en} in ${keyName(key)}`, `פדל: ${nm.he} ב־${keyName(key)}`)], { ...s, hands: 'RL' }),
    { evenness: false, hands: false, pedal: { style: op === 0 ? 'direct' : 'legato', changes } },
    60,
    4,
    SIG[key],
  );
}

/** Jazz forms in C (transposed by the key): bars of [root offset, quality]. */
export const JAZZ_FORMS: { name: T2; bars: [number, string][][] }[] = [
  { name: t('12-bar blues', 'בלוז 12 תיבות'), bars: [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7].map((d): [number, string][] => [[d, '7']]) },
  {
    name: t('minor blues', 'בלוז מינורי'),
    bars: (
      [
        [0, 'm7'],
        [0, 'm7'],
        [0, 'm7'],
        [0, 'm7'],
        [5, 'm7'],
        [5, 'm7'],
        [0, 'm7'],
        [0, 'm7'],
        [8, '7'],
        [7, '7'],
        [0, 'm7'],
        [7, '7'],
      ] as [number, string][]
    ).map((c) => [c]),
  },
  {
    name: t('rhythm changes, A section', 'ריתם צ׳יינג׳ס, חלק A'),
    bars: [
      [
        [0, 'maj7'],
        [9, '7'],
      ],
      [
        [2, 'm7'],
        [7, '7'],
      ],
      [
        [0, 'maj7'],
        [9, '7'],
      ],
      [
        [2, 'm7'],
        [7, '7'],
      ],
      [
        [0, 'maj7'],
        [0, '7'],
      ],
      [
        [5, 'maj7'],
        [6, 'dim7'],
      ],
      [
        [0, 'maj7'],
        [7, '7'],
      ],
      [[0, 'maj7']],
    ],
  },
  {
    name: t('a standard: the ii–V–I cycle (Autumn Leaves type)', 'סטנדרט: מעגל ii–V–I (בסגנון Autumn Leaves)'),
    bars: (
      [
        [2, 'm7'],
        [7, '7'],
        [0, 'maj7'],
        [5, 'maj7'],
        [11, 'hd7'],
        [4, '7'],
        [9, 'm7'],
        [9, 'm7'],
      ] as [number, string][]
    ).map((c) => [c]),
  },
];

/** Improvising over a form (spec AI §5.4): target 3rds, guide-tone lines, chord-tone arpeggios, chord tones on the beats. */
function genFormLine(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const form = JAZZ_FORMS[opOf(s, JAZZ_FORMS.length - 1)];
  const line: { p: number; beat: number; dur: number; ct?: boolean }[] = [];
  let prev = 67;
  // the one RH voice-leading step (rhRung.ts, SPEC-LH-FOUNDATIONS D9): the nearest pitch of the class to the last note
  const near = (pc: number, lo = 57, hi = 79): number => nearestIn([mod(pc, 12)], prev, lo, hi) || 0;
  form.bars.forEach((bar, bi) => {
    const L = 4 / bar.length;
    bar.forEach(([d, q], ci) => {
      const r = key + d;
      const ints = Q7[q];
      const b0 = bi * 4 + ci * L;
      const push = (p: number, b: number, dur: number) => {
        line.push({ p, beat: b, dur, ct: true });
        prev = p;
      };
      if (s.kind === 'form-thirds') push(near(r + ints[1]), b0, L);
      else if (s.kind === 'form-guide') {
        const a = near(r + ints[1]);
        const b = near(r + ints[3]);
        const first = Math.abs(a - prev) <= Math.abs(b - prev) ? a : b;
        push(first, b0, L === 4 ? 2 : L);
        if (L === 4) push(near(first === a ? r + ints[3] : r + ints[1]), b0 + 2, 2);
      } else {
        let p = near(r, 55, 67);
        const n = L === 4 ? 4 : 2;
        for (let k = 0; k < n; k++) {
          if (k > 0) {
            p++;
            while (mod(p - r - ints[k], 12) !== 0) p++;
          }
          push(p, b0 + k, 1);
        }
      }
    });
  });
  const what: Record<string, T2> = {
    'form-thirds': t('the 3rd of each chord on its first beat', 'הטרצה של כל אקורד בפעמה הראשונה שלו'),
    'form-guide': t('guide-tone line (3rds and 7ths)', 'קו צלילים מנחים (טרצות וספטימות)'),
    'form-arp': t('chord-tone arpeggios through the changes', 'ארפג׳יו צלילי אקורד דרך המהלך'),
  };
  const w = what[s.kind] ?? what['form-arp'];
  const kn = keyName(key, opOf(s, 9) === 1);
  return lineDrill(s, line, title([t(`${form.name.en} in ${kn}: ${w.en}`, `${form.name.he} ב־${kn}: ${w.he}`)], s), { chordTonesOnBeats: true, evenness: false }, opOf(s, 9) === 1 ? SIG[mod(key + 3, 12)] : SIG[key], 80);
}

/** The 6th-diminished scale up and back with its four-note block under every note (the one Harris engine): `rh` = the block,
 *  melody first (top down). The last block is held `last` beats. */
function lockedBlocks(key: number, minor: boolean, last = 2): { beat: number; dur: number; rh: number[]; chord: number[] }[] {
  const hs: HarrisScaleId = minor ? 'six-dim-m' : 'six-dim';
  const mel0 = pitchIn(key, 67);
  const ks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0];
  return ks.map((k, i) => {
    const chord = harrisChordAt(key, hs, k);
    return { beat: i, dur: i === ks.length - 1 ? last : 1, rh: harrisBlockUnder(degPitch(mel0, harrisInts(hs), k), chord).reverse(), chord };
  });
}
const sixName = (key: number, minor: boolean): string => (minor ? `${keyName(key, true)}m6` : `${keyName(key)}6`);

/** Locked hands (Milt Buckner / George Shearing): 4-way close under the melody, the melody doubled an octave down in the LH. */
function genLocked(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const evs: ChordEv[] = lockedBlocks(key, !!s.minor).map((e) => ({
    beat: e.beat,
    dur: e.dur,
    notes: [...e.rh.map((p, j) => ({ pitch: p, hand: 'R' as Hand, accent: j === 0 })), { pitch: e.rh[0] - 12, hand: 'L' as Hand }],
    required: e.chord,
    allowed: e.chord,
  }));
  const nm = sixName(key, !!s.minor);
  return chordDrill(s, evs, title([t(`Locked hands (Shearing): ${nm} / diminished, melody doubled in the LH`, `ידיים נעולות (שירינג): ${nm} / מוקטן, המנגינה מוכפלת ביד שמאל`)], { ...s, hands: 'RL' }), 60, {}, SIG[s.minor ? mod(key + 3, 12) : key]);
}

/** Coltrane changes: digital pattern 1-2-3-5 (option 0) or 1-3-5-7 arpeggios (option 1) through the Giant Steps cycle. */
function genColtrane(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const arp = s.option === 1;
  const line: { p: number; beat: number; dur: number; ct?: boolean }[] = [];
  COLTRANE.forEach(([d, q], ci) => {
    const r = mod(key + d, 12);
    const ints = Q7[q];
    const rp = pitchIn(r, 55);
    const pat = arp ? [0, ints[1], 7, ints[3]] : [0, 2, ints[1], 7];
    pat.forEach((x, i) => line.push({ p: rp + x, beat: ci * 2 + i / 2, dur: 0.5, ct: x !== 2 }));
  });
  line.push({ p: pitchIn(key, 60), beat: 14, dur: 1, ct: true });
  return lineDrill(
    s,
    line,
    title([t(`Coltrane changes in ${keyName(key)}: ${arp ? '1-3-5-7' : '1-2-3-5'} on every chord (${coltraneNames(key)})`, `מהלכי קולטריין ב־${keyName(key)}: ${arp ? '1-3-5-7' : '1-2-3-5'} על כל אקורד (${coltraneNames(key)})`)], s),
    { chordTonesOnBeats: true },
    SIG[key],
  );
}

/** Blues vocabulary: turnaround with a falling inner line (0), rising-bass turnaround (1), the ♭3→3 crush lick (2). */
function genBluesLick(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = opOf(s, 2);
  const buf = new Buf();
  const T = pitchIn(key, 67);
  const root = pitchIn(key, 43);
  const five = pitchIn(key + 7, 38);
  const I7 = [T - 8, T - 2]; // 3rd and ♭7 below the tonic
  const V7 = [pitchIn(key + 5, 60), pitchIn(key + 11, 64)]; // ♭7 and 3rd of V7
  if (op === 0) {
    [-2, -3, -4, -5].forEach((x, i) => buf.add(i, 1, [{ pitch: T + x, hand: 'R' }, { pitch: T, hand: 'R' }]));
    buf.add(0, 4, [{ pitch: root, hand: 'L' }]);
    buf.add(4, 4, [{ pitch: five, hand: 'L' }, ...V7.map((p) => ({ pitch: p, hand: 'R' as Hand }))]);
    buf.add(8, 2, [{ pitch: root, hand: 'L' }, ...I7.map((p) => ({ pitch: p, hand: 'R' as Hand }))]);
  } else if (op === 1) {
    [0, 4, 5, 6].forEach((x, i) => buf.add(i, 1, [{ pitch: root + x, hand: 'L' }]));
    buf.add(0, 2, I7.map((p) => ({ pitch: p, hand: 'R' as Hand })));
    buf.add(2, 2, I7.map((p) => ({ pitch: p, hand: 'R' as Hand })));
    buf.add(4, 4, [{ pitch: root + 7, hand: 'L' }, ...V7.map((p) => ({ pitch: p, hand: 'R' as Hand }))]);
    buf.add(8, 2, [{ pitch: root, hand: 'L' }, ...I7.map((p) => ({ pitch: p, hand: 'R' as Hand }))]);
  } else {
    const R = pitchIn(key, 60);
    // 0.99: the crush written as it is played and read — the ♭3 a slashed grace note crushed into the 3rd
    const lick: [number, number, boolean?][] = [
      [4, 1, true],
      [7, 1],
      [10, 0.5],
      [9, 0.5],
      [7, 1],
      [4, 1, true],
      [0, 3],
    ];
    let b = 0;
    for (const [x, d, crush] of lick) {
      buf.add(b, d, [{ pitch: R + x, hand: 'R', ...(crush ? { graces: [{ pitch: R + 3, slash: true }] } : {}) }]);
      b += d;
    }
    buf.add(0, 4, [{ pitch: root, hand: 'L' }]);
    buf.add(4, 4, [{ pitch: root, hand: 'L' }]);
  }
  const nm = [t('turnaround, falling inner line', 'טרנאראונד, קו פנימי יורד'), t('turnaround, rising bass 1-3-4-♯4-5', 'טרנאראונד, בס עולה 1-3-4-♯4-5'), t('the ♭3 → 3 "crush" lick', 'ליק "הריסוק" ♭3 → 3')][op];
  return finish(s, buf, title([t(`Blues in ${keyName(key)}: ${nm.en}`, `בלוז ב־${keyName(key)}: ${nm.he}`)], { ...s, hands: 'RL' }), { evenness: false, hands: true, ...(op === 2 ? { graces: 'strict' as const } : {}) }, 70, 4, SIG[key]);
}

const BLUES_ROOTS = [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];

/** Boogie-woogie LH over a 12-bar blues: 5-6 shuffle (0), walking 1-3-5-6-♭7-6-5-3 (1), broken octaves (2). */
function genBoogie(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = opOf(s, 2);
  const buf = new Buf();
  BLUES_ROOTS.forEach((d, bar) => {
    const r = pitchIn(key + d, 36);
    for (let k = 0; k < 8; k++) {
      const b = bar * 4 + k / 2;
      if (op === 0) {
        buf.add(b, 0.5, [
          { pitch: r, hand: 'L', finger: 5 },
          { pitch: r + (Math.floor(k / 2) % 2 === 1 ? 9 : 7), hand: 'L', finger: Math.floor(k / 2) % 2 === 1 ? 1 : 2 },
        ]);
      } else if (op === 1) buf.add(b, 0.5, [{ pitch: r + [0, 4, 7, 9, 10, 9, 7, 4][k], hand: 'L' }]);
      else buf.add(b, 0.5, [{ pitch: r + [0, 4, 7, 9][Math.floor(k / 2)] + (k % 2 === 1 ? 12 : 0), hand: 'L' }]);
    }
  });
  buf.add(48, 2, [{ pitch: pitchIn(key, 36), hand: 'L' }]);
  const nm = [t('5-6 shuffle', 'שאפל 5-6'), t('walking 1-3-5-6-♭7', 'הליכה 1-3-5-6-♭7'), t('broken octaves', 'אוקטבות שבורות')][op];
  const d = finish(s, buf, title([t(`Boogie-woogie LH, blues in ${keyName(key)}`, `בוגי-ווגי ביד שמאל, בלוז ב־${keyName(key)}`), nm], { ...s, hands: 'L' }), { evenness: true, hands: false }, 80, 4, SIG[key]);
  // the 12-bar blues as the chart (a band or a lead sheet can follow it; SPEC-JAZZ-NEIGHBOURS §5)
  return { ...d, chart: [...BLUES_ROOTS.map((x) => `${keyName(mod(key + x, 12))}7`), `${keyName(key)}7`] };
}

/** Latin piano: bossa nova (0) — LH root / 5th, RH rootless chords on the bossa rhythm; montuno (1) — RH octaves over a tumbao bass. */
function genLatin(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const buf = new Buf();
  if (s.kind === 'bossa') {
    const vs = transposeProg(
      [
        [65, 69, 72, 76],
        [65, 69, 71, 76],
        [64, 67, 71, 74],
        [64, 67, 71, 74],
      ],
      key,
      70,
    );
    [2, 7, 0, 0].forEach((d, bar) => {
      const r = pitchIn(key + d, 36);
      buf.add(bar * 4, 2, [{ pitch: r, hand: 'L' }]);
      buf.add(bar * 4 + 2, 2, [{ pitch: r + 7, hand: 'L' }]);
      for (const [b, dur] of [
        [0, 1.5],
        [1.5, 1.5],
        [3, 1],
      ])
        buf.add(bar * 4 + b, dur, vs[bar].map((p) => ({ pitch: p, hand: 'R' as Hand })));
    });
    buf.add(16, 2, [{ pitch: pitchIn(key, 36), hand: 'L' }, ...vs[3].map((p) => ({ pitch: p, hand: 'R' as Hand }))]);
    const bd = finish(s, buf, title([t(`Bossa nova piano ii–V–I in ${keyName(key)}`, `בוסה נובה בפסנתר ii–V–I ב־${keyName(key)}`)], { ...s, hands: 'RL' }), { evenness: false, hands: true }, 90, 4, SIG[key]);
    // SPEC-LH-FOUNDATIONS v0.2 §14.3: ii7–V7–Imaj7 (a bar, a bar, two bars), the tonic at the end (data, not graded)
    const BQ: [number, number[]][] = [[2, [0, 3, 7, 10]], [7, [0, 4, 7, 10]], [0, [0, 4, 7, 11]], [0, [0, 4, 7, 11]], [0, [0, 4, 7, 11]]];
    return { ...bd, chords: BQ.map(([d, iv], bar) => ({ beat: bar * 4, beats: bar === 4 ? 2 : 4, root: mod(key + d, 12), iv })) };
  }
  // Montuno: I–IV–V–IV (two beats each), RH octaves on a syncopated 2-bar figure, LH tumbao (anticipated on the "and" of 2 and on 4).
  const harm = [0, 5, 7, 5];
  const hits = [0, 1.5, 2, 3, 3.5, 4.5, 5, 6.5, 7];
  const tones = [0, 4, 7, 4, 0, 4, 7, 4, 0];
  for (let rep = 0; rep < 2; rep++) {
    hits.forEach((h, i) => {
      const b = rep * 8 + h;
      const r = key + harm[Math.floor(h / 2)];
      const third = 4;
      const x = tones[i] === 4 ? third : tones[i];
      const p = pitchIn(r + x, 64);
      buf.add(b, 0.5, [
        { pitch: p, hand: 'R' },
        { pitch: p + 12, hand: 'R' },
      ]);
    });
    for (let bar = 0; bar < 2; bar++) {
      const b0 = rep * 8 + bar * 4;
      const next = harm[(bar * 2 + 1) % 4];
      const after = harm[(bar * 2 + 2) % 4];
      if (rep === 0 && bar === 0) buf.add(0, 1.5, [{ pitch: pitchIn(key, 36), hand: 'L' }]);
      buf.add(b0 + 1.5, 1.5, [{ pitch: pitchIn(key + next, 36), hand: 'L' }]);
      buf.add(b0 + 3, 1, [{ pitch: pitchIn(key + after, 36), hand: 'L' }]);
    }
  }
  buf.add(16, 2, [
    { pitch: pitchIn(key, 64), hand: 'R' },
    { pitch: pitchIn(key, 64) + 12, hand: 'R' },
    { pitch: pitchIn(key, 36), hand: 'L' },
  ]);
  const md = finish(s, buf, title([t(`Montuno (I–IV–V–IV) with a tumbao bass in ${keyName(key)}`, `מונטונו (I–IV–V–IV) עם בס טומבאו ב־${keyName(key)}`)], { ...s, hands: 'RL' }), { evenness: false, hands: true }, 90, 4, SIG[key]);
  // SPEC-LH-FOUNDATIONS v0.2 §14.3: I–IV–V–IV, two beats each, twice, the tonic at the end (data, not graded)
  return { ...md, chords: [...Array.from({ length: 8 }, (_, i) => ({ beat: i * 2, beats: 2, root: mod(key + harm[i % 4], 12), iv: [0, 4, 7] })), { beat: 16, beats: 2, root: key, iv: [0, 4, 7] }] };
}

/** Pop LH patterns over I–V–vi–IV: 1-5-8-9-10-9-8-5 (0) and 1-5-8-5 (1), 8ths. */
function genPopLH(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const wide = s.option !== 1;
  const buf = new Buf();
  [
    [0, false],
    [7, false],
    [9, true],
    [5, false],
  ].forEach(([d, minor], bar) => {
    const r = pitchIn(key + (d as number), 36);
    const third = minor ? 15 : 16;
    const pat = wide ? [0, 7, 12, 14, third, 14, 12, 7] : [0, 7, 12, 7, 0, 7, 12, 7];
    pat.forEach((x, i) => buf.add(bar * 4 + i / 2, 0.5, [{ pitch: r + x, hand: 'L', finger: wide ? [5, 2, 1, undefined, undefined, undefined, 1, 2][i] : [5, 2, 1, 2, 5, 2, 1, 2][i] }]));
  });
  buf.add(16, 2, [{ pitch: pitchIn(key, 36), hand: 'L', finger: 5 }]);
  const nm = wide ? '1-5-8-9-10' : '1-5-8-5';
  return finish(s, buf, title([t(`Pop LH ${nm} over I–V–vi–IV in ${keyName(key)}`, `יד שמאל פופ ${nm} על I–V–vi–IV ב־${keyName(key)}`)], { ...s, hands: 'L' }), { evenness: true, hands: false }, bpmFor(2.0, 2), 4, SIG[key]);
}

/** A walking bass in the left hand, in quarters: root, 3rd, 5th and a half step into the next root (two beats: the root and
 *  the approach), then the tonic held two beats. `rest`: the last chord is the tonic itself, its root and 5th in half notes. */
function walkInto(buf: Buf, chords: { root: number; ints: number[]; beats: number }[], key: number, rest = false): void {
  const rootP = (pc: number) => pitchIn(pc, 40);
  let b = 0;
  chords.forEach((c, i) => {
    const rp = rootP(c.root);
    if (rest && i === chords.length - 1) {
      [0, c.ints[2]].forEach((x, j) => buf.add(b + j * 2, 2, [{ pitch: rp + x, hand: 'L', chordTone: true }]));
      return;
    }
    const next = rootP(i + 1 < chords.length ? chords[i + 1].root : key);
    const appr = next === rp ? next + 1 : next - 1;
    const pat: [number, boolean][] = c.beats === 4 ? [[rp, true], [rp + c.ints[1], true], [rp + c.ints[2], true], [appr, false]] : [[rp, true], [appr, false]];
    pat.forEach(([p, ct]) => {
      buf.add(b, 1, [{ pitch: p, hand: 'L', chordTone: ct }]);
      b++;
    });
  });
  if (!rest) buf.add(b, 2, [{ pitch: rootP(key), hand: 'L', chordTone: true }]);
}

/** Walking bass through changes: ii–V–I–VI7 cycle (0, one chord a bar), rhythm changes A (1, two chords a bar). */
function genWalkChanges(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const rhythm = s.option === 1;
  const chords: [number, string, number][] = []; // root offset, quality, beats
  if (rhythm)
    for (const bar of JAZZ_FORMS[2].bars) for (const [d, q] of bar) chords.push([d, q, 4 / bar.length]);
  else {
    for (let rep = 0; rep < 2; rep++)
      for (const [d, q] of [
        [2, 'm7'],
        [7, '7'],
        [0, 'maj7'],
        [9, '7'],
      ] as [number, string][])
        chords.push([d, q, 4]);
    chords.push([2, 'm7', 4], [7, '7', 4]);
  }
  const buf = new Buf();
  walkInto(buf, chords.map(([d, q, len]) => ({ root: mod(key + d, 12), ints: Q7[q], beats: len })), key);
  const nm = rhythm ? t('rhythm changes, A section', 'ריתם צ׳יינג׳ס, חלק A') : t('ii–V–I–VI7 cycle', 'מעגל ii–V–I–VI7');
  return finish(s, buf, title([t(`Walking bass through changes in ${keyName(key)}`, `בס מהלך דרך מהלך אקורדים ב־${keyName(key)}`), nm], { ...s, hands: 'L' }), { evenness: true, hands: false, chordTonesOnBeats: true }, 80, 4, SIG[key]);
}

// ───────────────────────────── dispatch ─────────────────────────────

/** Build the drill a spec describes (any family except 'custom', which goes through customToDrill). */
// ───────────────────────────── k-ear: the pianist's ear (PIANO_AUDIT §3) ─────────────────────────────
//
// Call and response inside one take, as the bass ear (b-ear) and the drummer's ear (d-ear): the app's piano plays the
// call (`listen`), the player answers ON THE KEYS in the bars after it. Every answer is measured by what is played
// (MIDI notes, or the microphone's chroma, score-informed) — never by a tap. The answer is matched by pitch class (any
// octave), each note or chord as its own set, so a melody played an octave up still counts. The written answer stays
// hidden until the result. All material is generated (seeded per key and option), nothing copied.

type EarListen = NonNullable<Drill['listen']>;
/**
 * The key lead-in of every tonal by-ear call (AUDIT-BY-EAR §2 axis 2, §6 "hearing in the key"), the one function that
 * every by-ear generator plays before EACH excerpt it calls (owner 2026-12-22, level test: the key was heard once, then
 * excerpt after excerpt), in the drills, the workout and the level test alike. Up to Level 6 the cadence ii–V–I (ii and V a
 * beat each, I to the end of the lead-in); from LEAD_TONIC_FROM one tonic chord, held. `beats`: the lead-in's length (one
 * bar of 3 or 4, two bars of 2); the bass an octave and a half below the triad. `tonic` is the key's tonic pitch, `ints`
 * its scale (harmonic minor: ii° V i). `level`: the item's level (absent: the cadence).
 */
export const LEAD_TONIC_FROM = 7;
/** The beats a lead-in takes in a metre: one bar of 3 or 4, two bars of 2. */
export const leadBeats = (meter: number): number => (meter >= 3 ? meter : meter * Math.ceil(3 / Math.max(1, meter)));
export function keyLeadIn(tonic: number, ints: number[], b0 = 0, o: { level?: number; beats?: number } = {}): EarListen['notes'] {
  const beats = o.beats ?? 4;
  const chord = (d: number, at: number, dur: number) => ({
    beat: b0 + at,
    dur,
    midi: [pitchIn(degPitch(tonic, ints, d), 40), ...[0, 2, 4].map((x) => pitchIn(degPitch(tonic, ints, d + x), 55)).sort((a, b) => a - b)],
    inst: 'piano' as const,
  });
  if ((o.level ?? 0) >= LEAD_TONIC_FROM) return [chord(0, 0, beats - 0.1)];
  return [chord(1, 0, 0.9), chord(4, 1, 0.9), chord(0, 2, Math.max(0.9, beats - 2.1))];
}
const EAR_PROGS = [
  [0, 3, 4, 0],
  [0, 5, 3, 4],
  [0, 4, 5, 3],
  [5, 3, 0, 4],
  [0, 1, 4, 0],
  [0, 3, 0, 4],
];
const EAR_RHYTHMS = [
  [0, 1, 2, 2.5, 3, 4, 5, 6],
  [0, 0.5, 1, 2, 3, 4, 4.5, 5, 6],
  [0, 1, 1.5, 2, 3, 4, 6],
  [0, 1, 2, 3, 4, 5, 5.5, 6],
];
/** AUDIT-BY-EAR §4.4 melodic L3 / harmonic L3-L4 (AUDIT-PIANO-READY S4): the rhythms with a dotted quarter (two bars) and
 *  the progressions the new steps draw from — only I, IV, V (L3); then + ii and vi, a V7 at the end of a chord round (L4). */
const EAR_RHYTHMS_DOT = [
  [0, 1.5, 2, 3, 4, 5.5, 6, 7],
  [0, 1, 2.5, 3, 4, 5, 6.5, 7],
  [0, 1.5, 2, 4, 5.5, 6, 7],
];
const EAR_PROGS_145 = [
  [0, 3, 4, 0],
  [0, 4, 3, 0],
  [0, 3, 0, 4],
  [0, 0, 3, 4],
  [0, 4, 4, 0],
];
const EAR_PROGS_L4 = [
  [0, 5, 1, 4],
  [0, 1, 4, 0],
  [0, 5, 3, 4],
  [5, 1, 4, 0],
  [0, 3, 1, 4],
];

/**
 * B3b / AUDIT-BY-EAR §4.4 `transpose` rows L1–L8 (index = level − 1): the play-back material of the level below, at
 * about 2/3 of its length — notes, degree range (0 = tonic), steps and skips, the start degrees, 8th rhythms (two bars)
 * from L4 on. Practice-sized: shorter and simpler than play-back at the same level (owner 2026-12-12).
 */
export const TRANSPOSE_ROWS: readonly { n: number; lo: number; hi: number; moves: readonly number[]; starts: readonly number[]; rhythm?: true }[] = [
  { n: 3, lo: 0, hi: 2, moves: [-1, 1], starts: [0, 2] },
  { n: 4, lo: 0, hi: 4, moves: [-1, 1], starts: [0, 2, 4] },
  { n: 5, lo: 0, hi: 4, moves: [-2, -1, 1, 2], starts: [0, 2, 4] },
  { n: 6, lo: 0, hi: 7, moves: [-2, -1, 1, 2], starts: [0, 2, 4], rhythm: true },
  { n: 7, lo: -1, hi: 8, moves: [-2, -1, 1, 2, 3], starts: [0, 2, 4], rhythm: true },
  { n: 7, lo: -2, hi: 9, moves: [-3, -2, -1, 1, 2, 3], starts: [0, 2, 4, 7], rhythm: true },
  { n: 8, lo: -2, hi: 9, moves: [-4, -2, -1, 1, 2, 4], starts: [0, 2, 4, 7], rhythm: true },
  { n: 8, lo: -3, hi: 10, moves: [-4, -3, -1, 1, 3, 4], starts: [0, 2, 4, 7], rhythm: true },
];

/** AUDIT-BY-EAR §4.4 `transpose`: start → target ♩ per level L1–L8 (guesses there, to calibrate). Index = level − 1. */
export const TRANSPOSE_TEMPO: readonly [number, number][] = [
  [60, 72],
  [60, 76],
  [66, 80],
  [72, 84],
  [72, 88],
  [76, 96],
  [80, 108],
  [88, 120],
];
/** The By topic step of each transposition level (B10, SPEC-PRACTICE-BY-SUBAREA §10): k-ear-8 holds L4 (its own
 *  up-a-5th / up-a-4th kind); the other levels are `transpose-k` steps, option = the level. Index = level − 1. */
export const TRANSPOSE_STEPS: readonly string[] = ['k-ear-17', 'k-ear-18', 'k-ear-19', 'k-ear-8', 'k-ear-20', 'k-ear-21', 'k-ear-22', 'k-ear-23'];

/** The circle-of-5ths position of a pitch class (C 0, G 1, D 2 …, F 11). */
const fifthsPos = (pc: number) => (mod(pc, 12) * 7) % 12;
/**
 * A transposition's source key when the spec names none (By topic): the nearest other key of K_T(level) in the same mode
 * on the circle of 5ths, ties to the flat side (the fresh slot's fallback, practice/freshSlot.ts transposeSource); a key
 * outside K_T(level) keeps the old default, a 5th above (practice, AUDIT-BY-EAR §4.4).
 */
function transposeSrcDefault(key: number, minor: boolean, level: number): number {
  const set = keySet('transpose', level, minor ? 'minor' : 'major').map((k) => mod(k, 12));
  const others = set.filter((k) => k !== mod(key, 12));
  if (!set.includes(mod(key, 12)) || !others.length) return mod(key + 7, 12);
  const p = fifthsPos(key);
  const dist = (k: number) => {
    const d = (fifthsPos(k) - p + 12) % 12;
    return { d: Math.min(d, 12 - d), flat: d > 6 || d === 0 ? 0 : 1 };
  };
  return [...others].sort((a, b) => dist(a).d - dist(b).d || dist(a).flat - dist(b).flat)[0];
}

/** The level's tempo for every k-ear item (♩): a calm call, the same pace to answer in. */
export const KEYS_EAR_TEMPO: [number, number] = [72, 88];
/** The placement probe for the pianist's ear: three notes by step, played back (ear L2), in C. */
export const KEYS_EAR_PROBE: DrillSpec = { family: 'k-ear', kind: 'echo-motif', key: 0, hands: 'R', tempo: 72 };

/**
 * Progressions by ear on the keys (k-ear 10–16, progEar.ts): the band plays a progression (shells, rootless, an AABA's A
 * then its bridge), then the player plays it back — the bass in the left hand, the voicing in the right (any voicing of
 * the right notes passes the chord sets). Graded per chord for root, colour and bass (harmonyGrade.ts).
 */
/** AUDIT-BY-EAR G1: a by-ear take's fresh-call salt on the seed (DrillSpec.salt; none = the item's fixed call). */
const saltOf = (s: DrillSpec): string => (s.salt ? `~${s.salt}` : '');
/** B3b (SPEC-SIGHT-READING-LADDER §3.2): a fresh item's seed — the item id plus this take's salt (unsalted: the item id, so
 *  every stored passage is unchanged). */
export function saltedId(s: DrillSpec): string {
  return itemIdOf(s) + saltOf(s);
}

function genKeysProgEar(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = s.option ?? 0;
  const kind = s.kind.slice(5) as ProgEarKind;
  const rnd = rng(`k-ear:${s.kind}:${key}:${op}${saltOf(s)}`);
  const ds = progEarChords(kind, op, rnd);
  const style = KEYS_STYLE[kind];
  const heard = kind === 'bridge' ? [...A_SECTION, ...ds] : ds;
  const callLen = beatsOf(heard);
  // The key first, as in every by-ear call: a progression that opens on the tonic (the blues, the bridge's A) states it
  // itself; one that opens off it (a ii–V–I opens on ii) gets the key's tonic chord before the call — never the ii–V–I
  // cadence, which would play the answer of a ii–V–I item before it is asked.
  const lead = mod(placeChords(key, heard, 0)[0].c.root, 12) === key ? 0 : 4;
  const callPlaced = placeChords(key, heard, lead);
  const notes: NonNullable<Drill['listen']>['notes'] = [...(lead ? keyLeadIn(pitchIn(key, 60), SCALE_INTERVALS.major, 0, { level: LEAD_TONIC_FROM }) : []), ...callNotes(callPlaced, style)];
  // The answer: the progression (the bridge only) again, right after the call.
  const ans = placeChords(key, ds, lead + callLen);
  const vs = voiceChords(ans.map((a) => a.c), style);
  const evs: ChordEv[] = ans.map(({ c, beat }, i) => {
    // The left hand plays the bass an octave up from the band's, always below the right hand (the hands never share a key).
    let bass = vs[i].bass + 12;
    while (bass >= Math.min(...vs[i].upper)) bass -= 12;
    const required = [bass, ...colourPcs(c)];
    const allowed = [...required, c.root, c.root + 7, ...vs[i].upper];
    return { beat, dur: c.beats, notes: [{ pitch: bass, hand: 'L' as Hand }, ...vs[i].upper.map((p) => ({ pitch: p, hand: 'R' as Hand }))], required, allowed };
  });
  const nm = PROG_EAR_NAME[kind][Math.min(op, PROG_EAR_NAME[kind].length - 1)];
  const ask = kind === 'bridge'
    ? t('Hear the A, then the bridge — play the bridge back: bass in the left hand, the chord in the right', 'שמעו את ה־A ואז את הגשר — נגנו את הגשר בחזרה: בס ביד שמאל, האקורד ביד ימין')
    : lead
      ? t('Hear the key, then the progression — play it back: bass in the left hand, the chord in the right', 'שמעו את הסולם ואז את המהלך — נגנו אותו בחזרה: בס ביד שמאל, האקורד ביד ימין')
      : t('Hear the progression — play it back: bass in the left hand, the chord in the right', 'שמעו את המהלך — נגנו אותו בחזרה: בס ביד שמאל, האקורד ביד ימין');
  const ttl = { en: `${nm.en} · ${progKeyName(key)}`, he: `${nm.he} · ${progKeyName(key, true)}` };
  const d = chordDrill({ ...s, key, hands: 'RL' }, evs, ttl, KEYS_EAR_TEMPO[0], {}, SIG[key]);
  return { ...d, modes: ['ear'], chart: ans.map((a) => a.c.sym), harmony: harmonyPlan(ans, 'chords', true), listen: { notes, windows: lead ? [[0, lead], [lead, lead + callLen]] : [[0, callLen]], ask } };
}

/** The level of a k-ear kind for its lead-in (keyLeadIn), where it is above Level 6: the harmonisation is a Level 8 item
 *  (tierOverride.ts k-ear-7). The excerpts carry their own level, a transposition its level as its option; every other
 *  kind sits at Level 6 or below (tests/earLeadIn.test.ts holds this table to the registry). */
export const EAR_LEAD_LEVEL: Readonly<Record<string, number>> = { harmonise: 8 };

function genKeysEar(s: DrillSpec): Drill {
  if (s.kind.startsWith('prog-')) return genKeysProgEar(s);
  const key = mod(s.key, 12);
  const op = s.option ?? 0;
  const rnd = rng(`k-ear:${s.kind}:${key}:${op}${saltOf(s)}`);
  const pick = <X,>(xs: X[]): X => xs[Math.floor(rnd() * xs.length)];
  const tonic = pitchIn(key, 60);
  // B3b: a minor key session's by-ear call in the key (harmonic minor; no stored item sets `minor`, so their calls stay)
  const maj = s.minor ? SCALE_INTERVALS.harmonic : SCALE_INTERVALS.major;
  const deg = (d: number) => degPitch(tonic, maj, d);
  /** A diatonic triad (degree 0–6) in close position around middle C, and its bass an octave and more below. */
  const triad = (d: number) => [0, 2, 4].map((x) => deg(d + x)).map((p) => pitchIn(p, 55)).sort((a, b) => a - b);
  const bassOf = (d: number) => pitchIn(deg(d), 40);
  const notes: EarListen['notes'] = [];
  const windows: [number, number][] = [];
  const evs: ChordEv[] = [];
  const call = (beat: number, dur: number, midi: number[]) => notes.push({ beat, dur, midi, inst: 'piano' });
  const ans = (beat: number, dur: number, pitches: number[], hand: Hand = 'R', required = pitches) =>
    evs.push({ beat, dur, notes: pitches.map((p) => ({ pitch: p, hand })), required, allowed: [...required, ...pitches] });
  // Owner 2026-12-22: the key before EVERY excerpt (keyLeadIn: ii–V–I up to Level 6, one tonic chord above). A round is
  // the lead-in bar, the call, then the answer; its listening window holds the lead-in and the call (echoFree.ts plays a
  // round's window as its call), so no excerpt follows the last answer without its own key.
  const leadLevel = EAR_LEAD_LEVEL[s.kind] ?? 0;
  /** The key (one bar of four) from `b0`. */
  const leadBar = (b0: number) => notes.push(...keyLeadIn(tonic, maj, b0, { level: leadLevel }));
  if (s.kind.startsWith('echo-ee-')) {
    // AUDIT-BY-EAR §4.4, the classical rows of Melody by ear (L4, L5, L7, L8): the call is an excerpt copied from a library
    // score (content/earExcerpts.ts, checked against the score by tests/earExcerpts.test.ts), nothing generated or composed.
    // The key (I–IV–V in the item's key) first, then the excerpt, transposed to the key, and the answer in the bars after it:
    // the melody in the right hand, or the lower of two parts in the left (the call plays both). An anacrusis sits at the end
    // of a bar of its own, so the cadence and the answer never overlap it.
    const ex = EAR_EXCERPTS.find((x) => `echo-${x.id}` === s.kind);
    if (!ex || !ex.notes.length) throw new Error(`Unknown k-ear excerpt ${s.kind}`);
    const M = ex.meter;
    const sh = mod(key - ex.tonic + 6, 12) - 6;
    const LB = leadBeats(M);
    const first = LB + (ex.pickup > 0 ? M : 0);
    const bars = Math.max(1, Math.ceil(Math.max(...ex.notes.map((n) => n[0] + n[1])) / M - 1e-6));
    const back = first + bars * M + (ex.pickup > 0 ? M : 0);
    notes.push(...keyLeadIn(tonic, maj, 0, { level: ex.level, beats: LB }));
    for (const [at, dur, midi] of ex.notes) call(first + at, Math.min(dur * 0.95, 3), [midi + sh]);
    windows.push([0, first + bars * M]);
    for (const [at, dur, midi, hand] of ex.notes) if (hand === ex.ask) ans(back + at, dur, [midi + sh], hand);
    const askTx = ex.ask === 'L'
      ? t('Hear two parts — play the lower part back, in the left hand', 'שמעו שני קולות — נגנו בחזרה את הקול התחתון, ביד שמאל')
      : t('Hear the melody — play it back', 'שמעו את המנגינה — נגנו אותה בחזרה');
    const ttl = { en: `${ex.name.en} · ${keyName(key, ex.minor)}${ex.minor ? ' minor' : ''}`, he: `${ex.name.he} · ${keyName(key, ex.minor)}${ex.minor ? ' מינור' : ''}` };
    const dx = chordDrill({ ...s, key, hands: ex.ask }, evs, ttl, s.tempo ?? KEYS_EAR_TEMPO[0], {}, SIG[mod(ex.minor ? key + 3 : key, 12)], M);
    return { ...dx, modes: ['ear'], listen: { notes, windows, ask: askTx } };
  }
  let ask: T2;
  let name: T2;
  switch (s.kind) {
    case 'echo-note': {
      // Four rounds: the key, the note (a half note), then play it in the next bar.
      for (let r = 0; r < 4; r++) {
        const b0 = r * 12;
        leadBar(b0);
        const p = deg(Math.floor(rnd() * 8));
        call(b0 + 4, 1.8, [p]);
        windows.push([b0, b0 + 8]);
        ans(b0 + 8, 4, [p]);
      }
      ask = t('Hear the key, then a note — play the note', 'שמעו את הסולם ואז צליל — נגנו את הצליל');
      name = t('One note in the key', 'צליל אחד בסולם');
      break;
    }
    case 'echo-motif': {
      // Four rounds: the key, three notes by step in quarters; play them back in the next bar.
      for (let r = 0; r < 4; r++) {
        const b0 = 4 + r * 12;
        leadBar(b0 - 4);
        let d = Math.floor(rnd() * 6);
        const ds = [d];
        for (let i = 1; i < 3; i++) {
          d = Math.max(0, Math.min(7, d + (op === 1 ? pick([-2, -1, 1, 2]) : pick([-1, 1]))));
          ds.push(d);
        }
        ds.forEach((x, i) => call(b0 + i, 0.9, [deg(x)]));
        windows.push([b0 - 4, b0 + 4]);
        ds.forEach((x, i) => ans(b0 + 4 + i, i === 2 ? 2 : 1, [deg(x)]));
      }
      ask = t('Hear three notes — play them back', 'שמעו שלושה צלילים — נגנו אותם בחזרה');
      name = op === 1 ? t('Three notes with skips', 'שלושה צלילים עם דילוגים') : t('Three notes by step', 'שלושה צלילים בצעדים');
      break;
    }
    case 'echo-melody': {
      // Two rounds: the key, a two-bar diatonic melody (8ths and quarters, leaps up to a 5th), echoed.
      for (let r = 0; r < 2; r++) {
        const b0 = 4 + r * 20;
        leadBar(b0 - 4);
        const rh = pick(EAR_RHYTHMS);
        let d = pick([0, 2, 4, 7]);
        rh.forEach((at, i) => {
          const dur = (rh[i + 1] ?? 8) - at;
          const p = deg(d);
          call(b0 + at, Math.min(dur, 2) * 0.9, [p]);
          ans(b0 + 8 + at, dur, [p]);
          const step = op === 1 ? pick([-4, -2, -1, 1, 2, 3, 4]) : pick([-2, -1, -1, 1, 1, 2]);
          d = Math.max(-1, Math.min(9, d + step));
          if (i === rh.length - 2) d = pick([0, 2, 4, 7]);
        });
        windows.push([b0 - 4, b0 + 8]);
      }
      ask = t('Hear two bars — play them back', 'שמעו שתי תיבות — נגנו אותן בחזרה');
      name = op === 1 ? t('A two-bar melody with leaps', 'מנגינה של שתי תיבות עם קפיצות') : t('A two-bar melody', 'מנגינה של שתי תיבות');
      break;
    }
    case 'echo-tones': {
      // AUDIT-BY-EAR §4.4 melodic L3 (AUDIT-PIANO-READY S4; RCM L4 playback of 5-6 notes): the key, then two rounds of a
      // two-bar melody over the full octave, built on the chords of I / IV / V (a chord tone on the beat, a passing step
      // between) with a dotted quarter in the rhythm. Op 1 plays it in the left hand's register, an octave lower.
      const low = op === 1;
      const tones = (c: number) => [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => [0, 2, 4].includes(mod(x - c, 7)));
      for (let r = 0; r < 2; r++) {
        const b0 = 4 + r * 20;
        leadBar(b0 - 4);
        const rh = pick([EAR_RHYTHMS[0], EAR_RHYTHMS[2], ...EAR_RHYTHMS_DOT]);
        const chords = [pick([0, 3]), pick([4, 0])];
        let d = pick(tones(chords[0]).filter((x) => x <= 4));
        rh.forEach((at, i) => {
          const dur = (rh[i + 1] ?? 8) - at;
          const c = chords[at >= 4 ? 1 : 0];
          if (i === rh.length - 1) d = pick(tones(0));
          else if (i > 0) {
            if (Number.isInteger(at)) {
              const near = tones(c).filter((x) => x !== d && Math.abs(x - d) <= 4);
              d = pick(near.length ? near : tones(c));
            } else d = Math.max(0, Math.min(7, d + pick([-1, 1])));
          }
          const p = deg(d) - (low ? 12 : 0);
          call(b0 + at, Math.min(dur, 2) * 0.9, [p]);
          ans(b0 + 8 + at, dur, [p], low ? 'L' : 'R');
        });
        windows.push([b0 - 4, b0 + 8]);
      }
      ask = t('Hear two bars — play them back', 'שמעו שתי תיבות — נגנו אותן בחזרה');
      name = low ? t('A two-bar melody in the left hand', 'מנגינה של שתי תיבות ביד שמאל') : t('A two-bar melody with leaps in the chords', 'מנגינה של שתי תיבות עם קפיצות באקורדים');
      break;
    }
    case 'intervals': {
      // The key (its cadence), then four rounds of two notes (melodic, op 0 up; op 1 up or down; op 2 together) — play
      // both. The notes are degrees of the key inside its tonic octave, so a header that says A♭ major is true of every
      // note, and the sizes are the first interval pool of the app (the 3rds, 4th, 5th and octave: INTERVALS_FIRST_POOL,
      // the Ear course's first level). The chromatic sizes and the wider range wait for a later tier; none is built here.
      const pairs: [number, number][] = [];
      for (let lo = 0; lo <= 7; lo++) for (let hi = lo + 1; hi <= 7; hi++) if (INTERVALS_FIRST_POOL.includes(deg(hi) - deg(lo))) pairs.push([lo, hi]);
      let prev = -1;
      for (let r = 0; r < 4; r++) {
        const b0 = 4 + r * 12;
        leadBar(b0 - 4);
        const fresh = pairs.map((_, i) => i).filter((i) => i !== prev);
        prev = pick(fresh);
        const [dl, dh] = pairs[prev];
        const down = op === 1 && rnd() < 0.5;
        const a = deg(down ? dh : dl);
        const b = deg(down ? dl : dh);
        if (op === 2) call(b0, 3.6, [a, b]);
        else {
          call(b0, 1.8, [a]);
          call(b0 + 2, 1.8, [b]);
        }
        windows.push([b0 - 4, b0 + 4]);
        if (op === 2) ans(b0 + 4, 4, [Math.min(a, b), Math.max(a, b)]);
        else {
          ans(b0 + 4, 2, [a]);
          ans(b0 + 6, 2, [b]);
        }
      }
      ask = op === 2 ? t('Hear the key, then two notes together — play both', 'שמעו את הסולם ואז שני צלילים יחד — נגנו את שניהם') : t('Hear the key, then two notes — play both, in order', 'שמעו את הסולם ואז שני צלילים — נגנו את שניהם, לפי הסדר');
      name = op === 2 ? t('Intervals together', 'מרווחים הרמוניים') : op === 1 ? t('Intervals up and down', 'מרווחים למעלה ולמטה') : t('Intervals up', 'מרווחים למעלה');
      break;
    }
    case 'bass-line': {
      // Four chords (op 1: with inversions, the bass moving by step) — then play their bass notes with the LH.
      // AUDIT-PIANO-READY S4, harmonic L3 / L4: op 2 the roots of I, IV, V only; op 3 + ii and vi (AUDIT-BY-EAR §4.4)
      const prog = pick(op === 2 ? EAR_PROGS_145 : op === 3 ? EAR_PROGS_L4 : EAR_PROGS);
      const inv = op === 1 ? [0, 2, 0, 1] : [0, 0, 0, 0];
      // the key first, always (owner 2026-12-22: every excerpt has its own lead-in)
      const o = 4;
      leadBar(0);
      prog.forEach((d, i) => {
        const b = bassOf(d + inv[i]);
        call(o + i * 4, 3.8, [b, ...triad(d)]);
        ans(o + 16 + i * 4, 4, [b], 'L');
      });
      windows.push([0, o + 16]);
      ask = o ? t('Hear the key, then four chords — play their bass notes with the left hand', 'שמעו את הסולם ואז ארבעה אקורדים — נגנו את צלילי הבס ביד שמאל') : t('Hear four chords — play their bass notes with the left hand', 'שמעו ארבעה אקורדים — נגנו את צלילי הבס ביד שמאל');
      name = op === 1 ? t('The bass line, with inversions', 'קו הבס, עם היפוכים') : op === 2 ? t('The bass line of I, IV and V', 'קו הבס של הדרגות 1, 4 ו־5') : op === 3 ? t('The bass line with ii and vi', 'קו הבס עם הדרגות 2 ו־6') : t('The bass line of four chords', 'קו הבס של ארבעה אקורדים');
      break;
    }
    case 'chords': {
      // Two rounds: four chords in half notes (op 1: with V7 and ii7) — play them back, any voicing.
      const progs = [0, 1].map(() => pick(op === 2 ? EAR_PROGS_145 : op === 3 ? EAR_PROGS_L4 : EAR_PROGS));
      // the key before each round (owner 2026-12-22)
      const o = 4;
      for (let r = 0; r < 2; r++) {
        const b0 = o + r * 20;
        leadBar(b0 - 4);
        const prog = progs[r];
        prog.forEach((d, i) => {
          const seventh = (op === 1 && (d === 4 || d === 1)) || (op === 3 && d === 4);
          const pcs = seventh ? [...triad(d), pitchIn(deg(d + 6), 55)] : triad(d);
          call(b0 + i * 2, 1.8, [bassOf(d), ...pcs]);
          ans(b0 + 8 + i * 2, 2, voiceNear(pcs, null, 55, 72), 'R', [...pcs, bassOf(d)]);
        });
        windows.push([b0 - 4, b0 + 8]);
      }
      ask = o ? t('Hear the key, then four chords — play them back (any voicing)', 'שמעו את הסולם ואז ארבעה אקורדים — נגנו אותם בחזרה (בכל קול)') : t('Hear four chords — play them back (any voicing)', 'שמעו ארבעה אקורדים — נגנו אותם בחזרה (בכל קול)');
      name = op === 1 ? t('A progression with 7th chords', 'מהלך עם ספטאקורדים') : op === 2 ? t('A progression of I, IV and V', 'מהלך של הדרגות 1, 4 ו־5') : op === 3 ? t('A progression with ii, vi and V7', 'מהלך עם הדרגות 2 ו־6 וספטאקורד דומיננטי') : t('A progression of triads', 'מהלך של משולשים');
      break;
    }
    case 'harmonise': {
      // A melody of four notes, one a bar, each fitting only one of I, IV, V (3, 6, 7, 2, 4 → I, IV, V, V, IV), ending
      // on the 3rd over I. Answer: the chord under each note (both hands as you like).
      const pool: [number, number][] = [
        [2, 0],
        [5, 3],
        [6, 4],
        [1, 4],
        [3, 3],
      ];
      const mel: [number, number][] = [];
      while (mel.length < 3) {
        const x = pick(pool);
        if (!mel.length || mel[mel.length - 1][1] !== x[1]) mel.push(x);
      }
      mel.push([2, 0]);
      let prevV: number[] | null = null;
      leadBar(0);
      mel.forEach(([md, cd], i) => {
        call(4 + i * 4, 3.6, [pitchIn(deg(md), 67)]);
        const pcs = triad(cd);
        const v: number[] = prevV ? voiceNear(pcs, prevV, 55, 76) : voiceNear(pcs, null, 55, 76, deg(md));
        prevV = v;
        // The bass in the LH, the chord in the RH, moving smoothly (any voicing passes: pitch classes).
        evs.push({ beat: 20 + i * 4, dur: 4, notes: [{ pitch: bassOf(cd), hand: 'L' }, ...v.map((p) => ({ pitch: p, hand: 'R' as Hand }))], required: pcs, allowed: pcs });
      });
      windows.push([0, 20]);
      ask = t('Hear the key, then a melody — play a chord under each note: I, IV or V', 'שמעו את הסולם ואז מנגינה — נגנו אקורד מתחת לכל צליל: I, IV או V');
      name = t('Harmonize a melody with I, IV, V', 'הרמוניזציה של מנגינה ב-I, IV, V');
      break;
    }
    case 'transpose': {
      // Hear a two-bar melody in the key (the key first), then play it in another key, from the note named.
      const to = mod(key + (op === 1 ? 5 : 7), 12);
      leadBar(0);
      const rh = pick(EAR_RHYTHMS);
      let d = 0;
      const t2 = pitchIn(to, 60);
      rh.forEach((at, i) => {
        const dur = (rh[i + 1] ?? 8) - at;
        call(4 + at, Math.min(dur, 2) * 0.9, [deg(d)]);
        ans(12 + at, dur, [degPitch(t2, maj, d)]);
        d = Math.max(0, Math.min(7, d + pick([-2, -1, 1, 1, 2])));
        if (i === rh.length - 2) d = pick([0, 2, 4]);
      });
      windows.push([0, 12]);
      const first = keyName(to);
      ask = t(`Hear two bars in ${keyName(key)} — play them in ${first}, from ${first}`, isoLatin(`שמעו שתי תיבות ב־${keyName(key)} — נגנו אותן ב־${first}, מ־${first}`));
      name = op === 1 ? t('Transpose a melody up a 4th', 'טרנספוזיציה של מנגינה קוורטה למעלה') : t('Transpose a melody up a 5th', 'טרנספוזיציה של מנגינה קווינטה למעלה');
      break;
    }
    case 'transpose-k': {
      // B3b / AUDIT-BY-EAR §4.4 `transpose` (owner 2026-12-12, from L1): hear a melody in the source key (`src`: its
      // cadence, then the melody), then the target key's cadence; play the melody in the target key — the item's key. The
      // material is the play-back material of the level below at about 2/3 of its length (TRANSPOSE_ROWS, op = the level).
      const row = TRANSPOSE_ROWS[Math.max(1, Math.min(8, op || 1)) - 1];
      const src = mod(s.src ?? transposeSrcDefault(key, !!s.minor, Math.max(1, Math.min(8, op || 1))), 12);
      const ints = s.minor ? SCALE_INTERVALS.harmonic : maj;
      const sT = pitchIn(src, 60);
      const tT = pitchIn(key, 60);
      const tl = Math.max(1, Math.min(8, op || 1));
      const cad = (tonic: number, b0: number) => notes.push(...keyLeadIn(tonic, ints, b0, { level: tl }));
      const onsets = row.rhythm ? pick(EAR_RHYTHMS).slice(0, row.n) : Array.from({ length: row.n }, (_, i) => i);
      const span = row.rhythm ? 8 : row.n + 1;
      let d = pick([...row.starts]);
      const ds = onsets.map((_, i) => {
        if (i > 0) d = Math.max(row.lo, Math.min(row.hi, d + pick([...row.moves])));
        return d;
      });
      cad(src, 0);
      const ans0 = 8 + span;
      onsets.forEach((at, i) => {
        const dur = (onsets[i + 1] ?? span) - at;
        call(4 + at, Math.min(dur, 2) * 0.9, [degPitch(sT, ints, ds[i])]);
        ans(ans0 + at, dur, [degPitch(tT, ints, ds[i])]);
      });
      cad(tT, 4 + span);
      windows.push([0, 8 + span]);
      const [from, to] = [keyName(src, !!s.minor), keyName(key, !!s.minor)];
      ask = t(`Hear it in ${from}, then play it in ${to}`, isoLatin(`שמעו ב-${from}, ואז נגנו ב-${to}`));
      name = t(`Transpose ${onsets.length} notes: ${from} to ${to}`, isoLatin(`טרנספוזיציה של ${onsets.length} צלילים: מ-${from} ל-${to}`));
      break;
    }
    case 'two-part': {
      // PIANO_AUDIT P3, two-part playback: the key, then two rounds of two bars in two voices — a melody (RH) over a
      // bass (LH) — played back with both hands. Op 0: the bass in half notes on the roots, the melody in quarters (a
      // chord tone on the beat, a step after it). Op 1: the bass walks in quarters (root, then a step into the next
      // root), the melody holds a chord tone for each chord.
      const mel = (md: number) => deg(md);
      /** The chord tone of degree `d`'s triad nearest to melody degree `md` (inside 0–9). */
      const nearTone = (d: number, md: number) => {
        let best = md;
        let dist = Infinity;
        for (let x = Math.max(0, md - 3); x <= Math.min(9, md + 3); x++)
          if ([0, 2, 4].includes(mod(x - d, 7)) && Math.abs(x - md) < dist) {
            best = x;
            dist = Math.abs(x - md);
          }
        return best;
      };
      for (let r = 0; r < 2; r++) {
        const b0 = 4 + r * 20;
        leadBar(b0 - 4);
        const prog = pick(EAR_PROGS);
        const parts: { beat: number; dur: number; p: number; hand: Hand }[] = [];
        let md = pick([2, 4, 7]);
        prog.forEach((d, i) => {
          md = nearTone(d, md);
          if (op === 0) {
            parts.push({ beat: i * 2, dur: 2, p: bassOf(d), hand: 'L' });
            parts.push({ beat: i * 2, dur: 1, p: mel(md), hand: 'R' });
            const next = i < 3 ? nearTone(prog[i + 1], md) : md;
            const step = next > md ? 1 : next < md ? -1 : md >= 8 ? -1 : 1;
            md = Math.max(0, Math.min(9, md + step));
            parts.push({ beat: i * 2 + 1, dur: 1, p: mel(md), hand: 'R' });
          } else {
            parts.push({ beat: i * 2, dur: 1, p: bassOf(d), hand: 'L' });
            const nd = i < 3 ? prog[i + 1] : 0;
            const nb = bassOf(nd);
            // a scale step next to the next root, on the side the bass comes from
            const appr = pitchIn(deg(nd + (nb > bassOf(d) ? -1 : 1)), 40);
            parts.push({ beat: i * 2 + 1, dur: 1, p: appr === nb ? pitchIn(deg(nd + 1), 40) : appr, hand: 'L' });
            parts.push({ beat: i * 2, dur: 2, p: mel(md), hand: 'R' });
          }
        });
        for (const x of parts) call(b0 + x.beat, x.dur * 0.9, [x.p]);
        windows.push([b0 - 4, b0 + 8]);
        for (let beat = 0; beat < 8; beat++) {
          const on = parts.filter((x) => x.beat === beat);
          if (on.length) evs.push({ beat: b0 + 8 + beat, dur: 1, notes: on.map((x) => ({ pitch: x.p, hand: x.hand })), required: on.map((x) => x.p), allowed: on.map((x) => x.p) });
        }
      }
      ask = t('Hear a melody over a bass — play both back, the melody in the right hand, the bass in the left', 'שמעו מנגינה מעל בס — נגנו את שניהם בחזרה, המנגינה ביד ימין והבס ביד שמאל');
      name = op === 1 ? t('Two parts: a walking bass', 'שני קולות: בס הולך') : t('Two parts: melody and bass', 'שני קולות: מנגינה ובס');
      break;
    }
    default:
      throw new Error(`Unknown k-ear kind ${s.kind}`);
  }
  // (a transposition names both keys in its own title)
  const ttl = s.kind === 'transpose-k' ? name : { en: `${name.en} · ${keyName(key)}`, he: `${name.he} · ${keyName(key)}` };
  const d = chordDrill({ ...s, key }, evs, ttl, KEYS_EAR_TEMPO[0], {}, SIG[key]);
  return { ...d, modes: ['ear'], listen: { notes, windows, ask } };
}

// ═════════════════════════════ PIANO_JAZZ (2026-11-10) ═════════════════════════════
// Barry Harris harmony (k-sixdim), bebop lines over forms and trading fours (k-bebop), jazz-piano harmony (k-reharm),
// and two more Harris line levels (h14 / h15). Own material in the tradition: every line and voicing is generated from
// rules — chord tones, scales, voice leading — and none is copied from a book or a course.

/** A close block chord with `top` as the melody: the next n − 1 notes of `pcs` under it, low to high. */
function blockUnder(top: number, pcs: number[], n = 4): number[] {
  const v = [top];
  for (let p = top - 1; v.length < n; p--) if (pcs.includes(mod(p, 12))) v.push(p);
  return v.sort((a, b) => a - b);
}
/** A chord event: LH and RH pitches; required = every pitch class played, allowed = those plus `more`. */
function evOf(beat: number, dur: number, rh: number[], lh: number[] = [], more: number[] = []): ChordEv {
  const notes: SN[] = [...lh.map((p) => ({ pitch: p, hand: 'L' as Hand })), ...rh.map((p) => ({ pitch: p, hand: 'R' as Hand }))];
  const all = [...lh, ...rh];
  return { beat, dur, notes, required: all, allowed: [...all, ...more] };
}
/** The pitch with a pitch class in `pcs` nearest to `p` inside [lo, hi] (ties: the lower; `avoid` only as a last resort). */
type LineN = { p: number; beat: number; dur: number; ct?: boolean };

/**
 * Barry's half-step rule for a line going down (PIANO_JAZZ): chord tones fall on the beats. Between two chord tones goes
 * the one scale tone between them; where none fits (root → 7th of a dominant, 6th → 5th of a 6th chord, a 9th → the
 * root) a chromatic passing tone. From a tension (the 9th, the 13th) the half step comes at once. Returns 2 × beats
 * notes in 8ths (the first on the beat) and the chord tone the line would land on next.
 */
function ruleDown(start: number, ct: number[], scale: number[], beats: number, b0 = 0): { line: LineN[]; next: number } {
  const line: LineN[] = [];
  let p = start;
  for (let b = 0; b < beats; b++) {
    let tgt = p - 1;
    while (!ct.includes(mod(tgt, 12))) tgt--;
    if (p - tgt === 1) {
      tgt--;
      while (!ct.includes(mod(tgt, 12))) tgt--;
    }
    const between: number[] = [];
    for (let q = p - 1; q > tgt; q--) if (scale.includes(mod(q, 12))) between.push(q);
    const off = between.length ? between[between.length - 1] : p - 1;
    line.push({ p, beat: b0 + b, dur: 0.5, ct: ct.includes(mod(p, 12)) });
    line.push({ p: off, beat: b0 + b + 0.5, dur: 0.5, ct: false });
    p = tgt;
  }
  return { line, next: p };
}

// ───────────────────────────── harris 16–18: chromatic lines (PIANO_JAZZ P2) ─────────────────────────────

/** The 12 roots round the cycle of 4ths from I (C7 F7 B♭7 … G7 in C): HS1 and its m6 twin (SPEC-SCALE-SWITCHING §2.1). */
export const CYCLE12 = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];
/**
 * Dominants for h16, then I6: op 0 a half step apart (half steps down), op 1 round the cycle (4ths up, E7 A7 D7 G7);
 * SPEC-SCALE-SWITCHING §2.1 HS1, op 2–3: all 12 round the cycle of 4ths from I7 to V7 ([EXT]: our own extension of
 * Harris's half-step rules through a chain of dominants, BARRY-HARRIS-METHOD F2.1); HS2, op 4–5: the family of
 * dominants a minor 3rd apart (BARRY-HARRIS-THEORY §2), descending E7 D♭7 B♭7 G7 (op 4, ends V → I) and ascending
 * G7 B♭7 D♭7 E7 (op 5, ends on the ♭9 relative). Bars per chord: H16_BARS.
 */
export const H16_ROOTS = [[4, 3, 2, 1], [4, 9, 2, 7], CYCLE12, CYCLE12, [4, 1, 10, 7], [7, 10, 1, 4]];
/** Bars per chord of each h16 option: 1 (op 0, 1, 3), 2 (op 2, 4, 5; the family never moves inside one bar, §9). */
export const H16_BARS = [1, 1, 2, 1, 2, 2];
/**
 * Barry's conversions as lines (h18): the 6th chord a chord is played as, and the diminished between its tones — the
 * 8-note scale alternates them, so stepping in 8ths puts the 6th chord's tones on the beats. Dm7 = F6, G7 = Dm6 (the
 * minor 6th on its 5th), Dø = Fm6, G7♭9 = A♭°7 (its 3, 5, 7, ♭9) with the other diminished between, Cm6, C6.
 */
export function sixLinePair(r: number, q: string): { home: number[]; dim: number[] } {
  const six = (x: number) => pcsAbove(x, [0, 4, 7, 9]);
  const min6 = (x: number) => pcsAbove(x, [0, 3, 7, 9]);
  const dimOn = (x: number) => pcsAbove(x, [11, 2, 5, 8]);
  if (q === 'm7') return { home: six(r + 3), dim: dimOn(r + 3) };
  if (q === '7') return { home: min6(r + 7), dim: dimOn(r + 7) };
  if (q === 'hd7') return { home: min6(r + 3), dim: dimOn(r + 3) };
  if (q === '7b9') return { home: pcsAbove(r, [1, 4, 7, 10]), dim: pcsAbove(r, [0, 3, 6, 9]) };
  if (q === 'm6') return { home: min6(r), dim: dimOn(r) };
  return { home: six(r), dim: dimOn(r) };
}
export const H18_FORMS: [number, string][][] = [
  [
    [7, '7'],
    [7, '7'],
    [0, 'maj7'],
    [0, 'maj7'],
  ],
  [
    [2, 'm7'],
    [7, '7'],
    [0, 'maj7'],
    [0, 'maj7'],
  ],
  [
    [2, 'hd7'],
    [7, '7b9'],
    [0, 'm6'],
    [0, 'm6'],
  ],
];

/**
 * Barry Harris chromatic lines (PIANO_JAZZ §5 P1). Own material, generated from the rules:
 * - h16: chromatic dominants as lines — each dominant a bar, the scale down by the half-step rules (chord tones on
 *   the beats), and the last 8th of every bar a half step into a chord tone of the next chord (the approach);
 * - h17: chromatic runs between chord tones — a chord tone on every beat and every half step between: the beat splits
 *   into as many notes as the gap needs (2 = 8ths, 3 = triplets, 4 = 16ths); the LH plays it in the bass;
 * - h18: the important minor — each chord as its 6th chord (G7 as Dm6, Harris's "important minor"), the line stepping
 *   through its 6th-diminished scale. Not "the sixth on the fifth", which is G6 over Cmaj7 (BARRY-HARRIS-THEORY §7).
 * Barry's own chromatic scale (scale degrees on the beats, a skip back at each half step) is k-harrisline (harrisLines.ts).
 */
function harrisChromatic(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const kn = keyName(key);
  const km = keyName(key, true);
  const H = (n: number, en: string, he: string) => t(`Barry Harris H${n}: ${en}`, `בארי האריס H${n}: ${he}`);
  const line: LineN[] = [];
  if (s.kind === 'h16-chains') {
    const o = opOf(s, H16_ROOTS.length - 1);
    const bars = H16_BARS[o];
    const roots = H16_ROOTS[o].map((d) => mod(key + d, 12));
    const doms = roots.map((r) => ({ ct: pcsAbove(r, DOM_CT), sc: pcsAbove(r, SCALE_INTERVALS.mixolydian) }));
    const home = pcsAbove(key, [0, 4, 7, 9]);
    let p = nearestIn(doms[0].ct, 79, 74, 84);
    // Every bar: 3 beats down by the rules, the 4th beat's chord tone, then a half step into a chord tone of the next
    // bar's chord (on a 2-bar chord the first bar's "next" is the same chord: the line re-enters it the same way).
    doms.forEach((c, i) => {
      for (let bar = 0; bar < bars; bar++) {
        const b0 = (i * bars + bar) * 4;
        const r = ruleDown(p, c.ct, c.sc, 3, b0);
        line.push(...r.line);
        const q = r.next;
        const nct = bar < bars - 1 ? c.ct : i + 1 < doms.length ? doms[i + 1].ct : home;
        // Keep falling; from low in the range the next bar starts up again (a leap, then the approach).
        const tgt = nearestIn(nct, q < 70 ? q + 10 : q - 2, 58, 84, q);
        const appr = tgt + 1 === q ? tgt - 1 : tgt + 1;
        line.push({ p: q, beat: b0 + 3, dur: 0.5, ct: true }, { p: appr, beat: b0 + 3.5, dur: 0.5, ct: false });
        p = tgt;
      }
    });
    line.push({ p, beat: doms.length * bars * 4, dur: 2, ct: true });
    const names = roots.map((r) => `${keyName(r)}7`).join(' ');
    const each = bars === 2 ? { en: ', 2 bars each', he: ', 2 תיבות לכל אחד' } : { en: '', he: '' };
    const ttl =
      o === 0
        ? H(16, `dominants a half step apart as lines: ${names} → ${kn}6, a half step into each chord`, `דומיננטות בהפרש חצי טון כקווים: ${names} → ${kn}6, חצי טון לכל אקורד`)
        : o === 1
          ? H(16, `dominants round the cycle as lines: ${names} → ${kn}6, a half step into each chord`, `דומיננטות במעגל הקוורטות כקווים: ${names} → ${kn}6, חצי טון לכל אקורד`)
          : o <= 3
            ? H(16, `all 12 dominants round the cycle of 4ths as lines${each.en}: ${names} → ${kn}6, a half step into each chord`, `כל 12 הדומיננטות במעגל הקוורטות כקווים${each.he}: ${names} → ${kn}6, חצי טון לכל אקורד`)
            : H(16, `the family of dominants into each other, ${o === 4 ? 'descending' : 'ascending'}${each.en}: ${names} → ${kn}6, a half step into each chord`, `משפחת הדומיננטות זו לתוך זו, ${o === 4 ? 'בירידה' : 'בעלייה'}${each.he}: ${names} → ${kn}6, חצי טון לכל אקורד`);
    const d = lineDrill(s, line, title([ttl], s), { chordTonesOnBeats: true }, SIG[key]);
    return d;
  }
  if (s.kind === 'h17-chromatic') {
    const o = opOf(s, 2);
    const sp = [
      { ct: DOM_CT, en: `${kn}7`, sig: SIG[mod(key + 5, 12)] },
      { ct: [0, 4, 7, 9], en: `${kn}6`, sig: SIG[key] },
      { ct: [0, 3, 7, 9], en: `${km}m6`, sig: SIG[mod(key + 3, 12)] },
    ][o];
    const ct = sp.ct.map((x) => mod(x + key, 12));
    let p = pitchIn(key, 72);
    const end = p - 24;
    let beat = 0;
    while (p > end) {
      let q = p - 1;
      while (!ct.includes(mod(q, 12))) q--;
      const n = p - q;
      for (let i = 0; i < n; i++) line.push({ p: p - i, beat: r6(beat + i / n), dur: r6(1 / n), ct: i === 0 });
      p = q;
      beat++;
    }
    line.push({ p, beat, dur: 1, ct: true });
    const bass = s.hands === 'L';
    return lineDrill(
      s,
      line,
      title([H(17, `chromatic runs between chord tones — ${sp.en}${bass ? ' in the bass' : ''}: a chord tone on every beat (8ths, triplets, 16ths between)`, `ריצות כרומטיות בין צלילי אקורד — ${sp.en}${bass ? ' בבס' : ''}: צליל אקורד על כל פעמה (שמיניות, טריולות, שש-עשריות ביניהן)`)], s),
      { chordTonesOnBeats: true },
      sp.sig,
    );
  }
  // h18-sixfive
  const o = opOf(s, 2);
  const bars = H18_FORMS[o].map(([d, q]) => ({ r: mod(key + d, 12), q, ...sixLinePair(mod(key + d, 12), q) }));
  let prev = 74;
  let dir = -1;
  bars.forEach((b, bi) => {
    const scale = [...b.home, ...b.dim];
    const last = bi === bars.length - 1;
    let p = bi === 0 ? nearestIn(b.home, prev, 70, 79) : nearestIn(b.home, prev + dir, 58, 86, prev);
    const n = last ? 5 : 8;
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        if (p + dir * 2 < 58 || p + dir * 2 > 86) dir = -dir;
        do p += dir;
        while (!scale.includes(mod(p, 12)));
      }
      const end = last && i === n - 1;
      line.push({ p, beat: bi * 4 + i / 2, dur: end ? 2 : 0.5, ct: i % 2 === 0 });
    }
    prev = p;
    dir = -dir;
  });
  const chord = (d: number, q: string) => `${keyName(key + d, q === 'm6' && d === 0)}${{ '7': '7', m7: 'm7', maj7: 'maj7', hd7: 'ø7', '7b9': '7♭9', m6: 'm6' }[q]}`;
  const as = (d: number, q: string) => {
    const r = mod(key + d, 12);
    if (q === 'm7') return `${keyName(r + 3)}6`;
    if (q === '7') return `${keyName(r + 7)}m6`;
    if (q === 'hd7') return `${keyName(r + 3)}m6`;
    if (q === '7b9') return `${keyName(r + 1)}°7`;
    if (q === 'm6') return `${keyName(r, true)}m6`;
    return `${keyName(r)}6`;
  };
  const seen = new Set<string>();
  const pairs = H18_FORMS[o].filter(([d, q]) => !seen.has(`${d}${q}`) && seen.add(`${d}${q}`)).map(([d, q]) => `${chord(d, q)} = ${as(d, q)}`).join(', ');
  const ttl = [
    H(18, `the important minor: ${pairs} — the 6th chord's tones on the beats, its diminished between`, `המינור החשוב: ${pairs} — צלילי אקורד השישית על הפעמות, המוקטן ביניהם`),
    H(18, `ii–V–I in ${kn} as 6th chords: ${pairs} — each chord's 6th-diminished scale`, `ii–V–I ב־${kn} כאקורדי שישית: ${pairs} — סולם השישית-מוקטן של כל אקורד`),
    H(18, `minor ii–V–i in ${km} as 6th chords: ${pairs} — each chord's 6th-diminished scale`, `ii–V–i מינורי ב-${km} כאקורדי שישית: ${pairs} — סולם השישית-מוקטן של כל אקורד`),
  ][o];
  return { ...lineDrill(s, line, title([ttl], s), { chordTonesOnBeats: true }, SIG[o === 2 ? mod(key + 3, 12) : key]), asks: harrisAsks(bars.map((b, i) => ({ ...b, from: i * 4, to: i * 4 + 4 }))) };
}

// ───────────────────────────── h24: the family of minor 6ths into each other (SPEC-SCALE-SWITCHING HS3) ─────────────────────────────

/** The HS rungs' range on the piano (§2.1 HS3 notes, the span ending): MIDI 55–86, G3–D6. */
export const HS_RANGE: [number, number] = [55, 86];
/**
 * h24-m6chain roots (offsets from the tonic) per option: op 0–1 the family of minor 6ths descending (Bm6 G♯m6 Fm6 Dm6
 * in C, BARRY-HARRIS-THEORY §3), op 2–3 ascending (Dm6 Fm6 G♯m6 Bm6); op 4–5 the HS1 twin, each dominant of the cycle
 * C7 F7 … G7 as its important minor, the m6 on its 5th (Gm6 Cm6 … Dm6; [EXT], our own extension).
 */
export const H24_ROOTS = [[11, 8, 5, 2], [11, 8, 5, 2], [2, 5, 8, 11], [2, 5, 8, 11], CYCLE12.map((d) => mod(d + 7, 12)), CYCLE12.map((d) => mod(d + 7, 12))];
/** The minor 6th-diminished scale's degrees as [letters, semitones] above the root: 1 2 ♭3 4 5 ♭6 6 7 (♭6 and 6 share a letter, BARRY-HARRIS-THEORY §5). */
const M6DIM_DEGS: [number, number][] = [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [5, 9], [6, 11]];
/**
 * Pitch class → written name, each degree from the root's letter with at most one accidental; a note that would need a
 * double accidental takes its plain name (`plain`, by pitch class): G♯m6-dim's 7th is G, not F𝄪 (§2.1 HS3 notes).
 */
function spellDegs(root: string, degs: [number, number][], plain: readonly string[]): Record<number, string> {
  const out: Record<number, string> = {};
  const r = parseName(root).pc;
  for (const [l, x] of degs) {
    const nm = spellUp(root, x, l);
    out[mod(r + x, 12)] = /𝄪|𝄫|\?/.test(nm) || nm.length > 2 ? plain[mod(r + x, 12)] : nm;
  }
  return out;
}

/**
 * SPEC-SCALE-SWITCHING §2.1 HS3 (`harris-29`, op 0–3) and the HS1 twin (`harris-27`, op 4–5): a chain of minor 6th
 * chords, each on its minor 6th-diminished scale (the m6 + the diminished a half step below its root), 2 bars each (op 5:
 * 1 bar), then the resolution (C6, or Cm6 on op 1 / 3). Chord tones on the beats: the line steps through the scale, whose
 * tones alternate chord tone / diminished. The span ending (§2.1, v6.1 M3): note 16 (the approach a) is a note of the
 * current scale a half step from a target t of the next chord, t = q + d·k (k = 1…6, q = beat 4's note) inside the
 * range, a beyond q in direction d and inside the range, the candidate nearest q (a tie: the smaller k, then a = t − 1);
 * if none, the same search the other way (the line turns). The next span starts on t, going sign(t − a). The line starts
 * on the first chord's lowest root inside the range, going up; it turns at the range edges. Not h16's chromatic approach.
 * Spelling: roots (and Cm6) by keyName(root, true) (MINOR_NAMES), C6 by keyName; every note carries `spell`; no key
 * signature. The specs carry no `scale` / `minor` (tonality.ts would misclassify them); op 1 / 3 set `tonic.minor`.
 */
function harrisM6Chain(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const o = opOf(s, H24_ROOTS.length - 1);
  const bars = o === 5 ? 1 : 2;
  const toMinor = o === 1 || o === 3;
  const [LO, HI] = HS_RANGE;
  const chords = H24_ROOTS[o].map((d) => {
    const r = mod(key + d, 12);
    const name = keyName(r, true);
    return { r, name, ct: pcsAbove(r, [0, 3, 7, 9]), sc: pcsAbove(r, SCALE_INTERVALS['six-dim-m']), spell: spellDegs(name, M6DIM_DEGS, MINOR_NAMES) };
  });
  const endName = keyName(key, toMinor);
  const endCt = pcsAbove(key, toMinor ? [0, 3, 7, 9] : [0, 4, 7, 9]);
  const endSpell = spellDegs(endName, toMinor ? [[0, 0], [2, 3], [4, 7], [5, 9]] : [[0, 0], [2, 4], [4, 7], [5, 9]], toMinor ? MINOR_NAMES : MAJOR_NAMES);
  const stepIn = (x: number, d: number, sc: number[]) => {
    let y = x;
    do y += d;
    while (!sc.includes(mod(y, 12)));
    return y;
  };
  const line: LineN[] = [];
  const names: string[] = [];
  const n = 8 * bars;
  let p = LO;
  while (mod(p, 12) !== chords[0].r) p++;
  let d: 1 | -1 = 1;
  chords.forEach((c, i) => {
    const span = [p];
    for (let m = 1; m < n - 1; m++) {
      let y = stepIn(span[m - 1], d, c.sc);
      if (y < LO || y > HI) {
        d = -d as 1 | -1;
        y = stepIn(span[m - 1], d, c.sc);
      }
      span.push(y);
    }
    const q = span[n - 2];
    const Y = i + 1 < chords.length ? chords[i + 1].ct : endCt;
    const search = (dir: 1 | -1) => {
      let best: { t: number; a: number } | null = null;
      for (let k = 1; k <= 6; k++) {
        const t = q + dir * k;
        if (t < LO || t > HI || !Y.includes(mod(t, 12))) continue;
        for (const a of [t - 1, t + 1])
          if (a >= LO && a <= HI && a !== q && Math.sign(a - q) === dir && c.sc.includes(mod(a, 12)) && (!best || Math.abs(a - q) < Math.abs(best.a - q))) best = { t, a };
      }
      return best;
    };
    const hit = search(d) ?? search(-d as 1 | -1);
    if (!hit) throw new Error(`h24-m6chain: no in-scale approach after ${c.name}m6 (key ${key}, op ${o})`);
    span.push(hit.a);
    const b0 = i * bars * 4;
    span.forEach((x, m) => {
      line.push({ p: x, beat: b0 + m / 2, dur: 0.5, ct: m % 2 === 0 });
      names.push(c.spell[mod(x, 12)]);
    });
    p = hit.t;
    d = Math.sign(hit.t - hit.a) as 1 | -1;
  });
  line.push({ p, beat: chords.length * bars * 4, dur: 2, ct: true });
  names.push(endSpell[mod(p, 12)]);
  const chain = chords.map((c) => `${c.name}m6`).join(' ');
  const end = `${endName}${toMinor ? 'm6' : '6'}`;
  const each = bars === 2 ? { en: ', 2 bars each', he: ', 2 תיבות לכל אחד' } : { en: ', a bar each', he: ', תיבה לכל אחד' };
  const H = (en: string, he: string) => t(`Barry Harris H24: ${en}`, `בארי האריס H24: ${he}`);
  const ttl =
    o <= 3
      ? H(
          `the family of minor 6ths into each other, ${o < 2 ? 'descending' : 'ascending'}${each.en}: ${chain} → ${end}, each on its minor 6th-diminished scale`,
          `משפחת המינור שישית זה לתוך זה, ${o < 2 ? 'בירידה' : 'בעלייה'}${each.he}: ${chain} → ${end}, כל אחד בסולם המינור שישית־מוקטן שלו`,
        )
      : H(
          `the important minors round the cycle of 4ths${each.en}: ${chain} → ${end}, each on its minor 6th-diminished scale`,
          `המינורים החשובים במעגל הקוורטות${each.he}: ${chain} → ${end}, כל אחד בסולם המינור שישית־מוקטן שלו`,
        );
  const dr = lineDrill(s, line, title([ttl], s), { chordTonesOnBeats: true }, 'C');
  const at = new Map(line.map((x, i) => [r6(x.beat), names[i]]));
  for (const nt of dr.notes) nt.spell = at.get(r6(nt.beat));
  return { ...dr, asks: chords.map((c, i) => harrisAsk(c.r, 'six-dim-m', i * bars * 4, (i + 1) * bars * 4)), ...(toMinor ? { tonic: { key, minor: true } } : {}) };
}

// ───────────────────────────── harris 19–24: the pivot (BH-G) ─────────────────────────────

/** Key signature for a chord quality on `r` (the key it most often lives in). */
const ARP_SIG: Record<ArpQuality, number> = { maj7: 0, '6': 0, m7: 10, '7': 5, m7b5: 1, dim7: 1, m6: 3 };
/**
 * BH-G (AUDIT-CONTENT-THEORY §ז.2): the pivot — Barry Harris's pivot arpeggio (owner-confirmed 2026-11-14: an arpeggio
 * with some notes moved an octave, same order, new contour; canonical: the root on top, a drop to the 3rd, the climb —
 * Cmaj7 = C5 E4 G4 B4). Chord tones on the beats throughout; every item runs through all 12 keys (cyc4).
 * - h19 (options 0–5 = maj7, m7, 7, m7♭5, 6, °7): the pivot, then the arpeggio straight down to the root;
 * - h20 (options 0–2 = maj7, m7, 7): each chord tone in turn on top, climbing; option 3: the mirror on m7;
 * - h21: through ii–V–I (option 1 minor): each chord's pivot on beats 1–2, then the scale down by the half-step rules;
 * - h22: descending scale plus pivot (option 0 = the 6 chord over the major scale, 1 = the 7 chord over its descending
 *   scale): the scale down by the rules, a pivot on the chord tone it lands on, the scale on down (scalePivotLine);
 * - h23: pivot plus enclosure, the Harry Likas / Harris warm-up down the major bebop scale (option 0 from the root, 1
 *   from the 5th; pivotEnclosureLine).
 */
function harrisPivot(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const kn = keyName(key);
  const H = (n: number, en: string, he: string) => t(`Barry Harris H${n}: ${en}`, `בארי האריס H${n}: ${he}`);
  const line: LineN[] = [];
  const push = (ps: number[], b0: number, last = false) => ps.forEach((p, i) => line.push({ p, beat: r6(b0 + i / 2), dur: last && i === ps.length - 1 ? 2 : 0.5, ct: true }));
  if (s.kind === 'h19-pivot') {
    const q = ARP_QUALITIES[opOf(s, 5)];
    const root = pitchIn(key, 55);
    const up = pivotArp(root, q);
    push([...up, up[0], ...straightArp(root, q).slice(1).reverse(), root], 0, true);
    const nm = `${kn}${ARP_SYM[q]}`;
    return lineDrill(s, line, title([H(19, `${nm} pivot: the root on top, drop to the 3rd, climb — then down`, `פיבוט ${nm}: השורש למעלה, ירידה לטרצה, עלייה — ואז למטה`)], s), { chordTonesOnBeats: true }, SIG[mod(key + ARP_SIG[q], 12)]);
  }
  if (s.kind === 'h20-pivotrot') {
    const o = opOf(s, 3);
    const mirror = o === 3;
    const q: ArpQuality = (['maj7', 'm7', '7', 'm7'] as ArpQuality[])[o];
    const root = pitchIn(key, mirror ? 52 : 48);
    for (let r = 0; r < 4; r++) push(mirror ? mirrorArp(root, q, r) : pivotArp(root, q, r), r * 2);
    const last = mirror ? root + 12 : root + 24;
    line.push({ p: last, beat: 8, dur: 2, ct: true });
    const nm = `${kn}${ARP_SYM[q]}`;
    const ttl = mirror
      ? H(20, `${nm} pivot, the mirror: a chord tone at the bottom, leap up, fall — from each chord tone`, `פיבוט ${nm} במראה: צליל אקורד למטה, קפיצה למעלה, ירידה — מכל צליל אקורד`)
      : H(20, `${nm} pivot from each chord tone: root, 3rd, 5th, 7th on top`, `פיבוט ${nm} מכל צליל אקורד: שורש, טרצה, קווינטה, ספטימה למעלה`);
    return lineDrill(s, line, title([ttl], s), { chordTonesOnBeats: true }, SIG[mod(key + ARP_SIG[q], 12)]);
  }
  if (s.kind === 'h22-scalepivot') {
    const dom = s.option === 1;
    const q = dom ? '7' : '6';
    const top = pitchIn(key, 67);
    const ln = [...scalePivotLine(top, q, 2).line, ...scalePivotLine(top, q, 3).line.map((n) => ({ ...n, beat: n.beat + 8 }))];
    const nm = `${kn}${q}`;
    return lineDrill(s, ln, title([H(22, `${nm}: the scale down by the rules with a pivot inside, on beat 3, then on beat 4`, `${nm}: הסולם למטה לפי החוקים עם פיבוט בתוכו, בפעמה 3 ואז בפעמה 4`)], s), { chordTonesOnBeats: true }, SIG[mod(key + (dom ? 5 : 0), 12)]);
  }
  if (s.kind === 'h23-pivotencl') {
    const from = s.option === 1 ? 2 : 0;
    const ln = pivotEnclosureLine(key, from, 64);
    return lineDrill(s, ln, title([H(23, `pivot and enclosure down the ${kn} bebop scale${from ? ', from the 5th' : ''}: chord tones on the beats`, `פיבוט וכיתור במורד סולם הביבופ של ${kn}${from ? ', מהקווינטה' : ''}: צלילי אקורד על הפעמות`)], s), { chordTonesOnBeats: true }, SIG[key]);
  }
  // h21-pivotiivi
  const mi = s.option === 1;
  const maj = SCALE_INTERVALS.major;
  const segs: { r: number; q: ArpQuality; down: number[]; sc: number[]; beats: number }[] = mi
    ? [
        { r: 2, q: 'm7b5', down: [2, 5, 8, 0], sc: [5, 7, 8, 10, 0, 2, 4], beats: 4 },
        { r: 7, q: '7', down: [7, 11, 2, 5, 8], sc: [7, 8, 10, 11, 1, 2, 4, 5], beats: 4 },
        { r: 0, q: 'm6', down: [0, 3, 7, 9], sc: [0, 2, 3, 5, 7, 9, 11], beats: 4 },
      ]
    : [
        { r: 2, q: 'm7', down: [2, 5, 9, 0], sc: maj, beats: 4 },
        { r: 7, q: '7', down: [7, 11, 2, 5], sc: SCALE_INTERVALS.mixolydian.map((x) => x + 7), beats: 4 },
        { r: 0, q: 'maj7', down: [0, 4, 7, 9], sc: maj, beats: 4 },
      ];
  let next = 70;
  segs.forEach((g, i) => {
    const pc = mod(key + g.r, 12);
    // the top root nearest the last note, inside G4…F♯5
    const top = nearestIn([pc], next + 1, 67, 78);
    const up = pivotArp(top - 12, g.q);
    push(up, i * 4);
    const r = ruleDown(top, g.down.map((x) => mod(x + key, 12)), g.sc.map((x) => mod(x + key, 12)), 2, i * 4 + 2);
    line.push(...r.line);
    next = r.next;
  });
  line.push({ p: next, beat: 12, dur: 2, ct: true });
  const ttl = mi
    ? H(21, `minor ii–V–i in ${keyName(key, true)}: a pivot on each chord, then the scale down by the rules`, `ii–V–i מינורי ב־${keyName(key, true)}: פיבוט על כל אקורד, ואז הסולם למטה לפי החוקים`)
    : H(21, `ii–V–I in ${kn}: a pivot on each chord, then the scale down by the rules`, `ii–V–I ב־${kn}: פיבוט על כל אקורד, ואז הסולם למטה לפי החוקים`);
  return lineDrill(s, line, title([ttl], s), { chordTonesOnBeats: true }, SIG[mi ? mod(key + 3, 12) : key]);
}

// ───────────────────────────── k-sixdim: Barry Harris harmony ─────────────────────────────

const DEG4 = [t('root', 'השורש'), t('3rd', 'הטרצה'), t('5th', 'הקווינטה'), t('6th', 'הסקסטה')];

/** Barry's chord conversions (PIANO_JAZZ): the 6th chord and the diminished that move a chord of a form. */
function sixPair(root: number, q: string): { home: number[]; dim: number[] } {
  const dimOn = (r: number) => pcsAbove(r, [11, 2, 5, 8]);
  if (q === 'maj7') return { home: pcsAbove(root, [0, 4, 7, 9]), dim: dimOn(root) };
  // m7 = the 6th chord a minor 3rd up (Dm7 = F6); ø7 = the minor 6th a minor 3rd up (Dø = Fm6); 7 = the minor 6th on
  // its 5th (G7 = Dm6, the 9th chord without its root); a diminished chord moves through its own inversions.
  if (q === 'm7') return { home: pcsAbove(root + 3, [0, 4, 7, 9]), dim: dimOn(root + 3) };
  if (q === 'hd7') return { home: pcsAbove(root + 3, [0, 3, 7, 9]), dim: dimOn(root + 3) };
  if (q === '7') return { home: pcsAbove(root + 7, [0, 3, 7, 9]), dim: dimOn(root + 7) };
  const d = pcsAbove(root, [0, 3, 6, 9]);
  return { home: d, dim: d };
}

/** The kinds that move on the exercise's own 6th-diminished scale from beginning to end. */
const ON_SIX_DIM = new Set(['sd-inversions', 'sd-borrow', 'sd-oblique', 'sd-spread', 'sd-move']);
/** k-sixdim, with the scale each stretch of it moves on (its added note is what the exercise is about: verdict/keyNotes.ts). */
function genSixDim(s: DrillSpec): Drill {
  const d = sixDimDrill(s);
  return ON_SIX_DIM.has(s.kind) ? { ...d, asks: [harrisAsk(s.key, s.minor ? 'six-dim-m' : 'six-dim')] } : d;
}
function sixDimDrill(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const minor = !!s.minor;
  const hs: HarrisScaleId = minor ? 'six-dim-m' : 'six-dim';
  const six = harrisInts(hs);
  const home = pcsAbove(key, HARRIS_SCALES[hs].chord);
  const dim = pcsAbove(key, [11, 2, 5, 8]);
  const chordAt = (k: number) => (mod(k, 2) === 0 ? home : dim);
  const h6 = minor ? `${keyName(key, true)}m6` : `${keyName(key)}6`;
  const d7 = `${keyName(key + 11)}°7`;
  const sig = SIG[minor ? mod(key + 3, 12) : key];
  const op = s.option ?? 0;
  const N = (en: string, he: string) => t(`${h6} / ${d7}: ${en}`, `${h6} / ${d7}: ${he}`);
  /** The tonic pitch under which scale index k0 sounds between `lo` and lo + 11. */
  const baseFor = (k0: number, lo: number) => pitchIn(key + six[mod(k0, 8)], lo) - six[mod(k0, 8)];
  const upDown = (k0: number) => {
    const up = Array.from({ length: 9 }, (_, i) => k0 + i);
    return [...up, ...up.slice(0, -1).reverse()];
  };
  switch (s.kind) {
    case 'sd-inversions': {
      // The scale of chords from each tone of the 6th chord: the melody on top, four voices close.
      const o = Math.min(3, Math.max(0, op));
      const base = baseFor(2 * o, 64);
      const ks = upDown(2 * o);
      const evs = ks.map((k, i) => evOf(i, i === ks.length - 1 ? 2 : 1, blockUnder(degPitch(base, six, k), chordAt(k))));
      return chordDrill(s, evs, title([N(`the scale of chords, melody from the ${DEG4[o].en}`, `סולם האקורדים, המנגינה מ${DEG4[o].he}`)], s), 60, {}, sig);
    }
    case 'sd-borrow': {
      // Each voice in turn borrows the nearest note of the diminished (a half step where there is one) and comes back:
      // the other three hold (oblique motion inside the chord).
      const o = Math.min(3, Math.max(0, op));
      const v = blockUnder(degPitch(baseFor(2 * o, 64), six, 2 * o), home);
      const evs: ChordEv[] = [];
      const voices = new Map<string, Pick<ExpNote, 'vox' | 'ret'>>();
      let beat = 0;
      for (let j = 3; j >= 0; j--) {
        evs.push(evOf(beat++, 1, v));
        const moved = v.slice();
        moved[j] = [-1, 1, -2, 2].map((d) => v[j] + d).find((p) => dim.includes(mod(p, 12)))!;
        voices.set(`${beat}:${moved[j]}`, { vox: 3 - j, ret: false }).set(`${beat + 1}:${v[j]}`, { vox: 3 - j, ret: true });
        evs.push(evOf(beat++, 1, moved.sort((a, b) => a - b)));
      }
      evs.push(evOf(beat, 2, v));
      const d = chordDrill(s, evs, title([N(`borrowing from the diminished, one voice at a time (melody on the ${DEG4[o].en})`, `השאלה מהמוקטן, קול אחד בכל פעם (המנגינה על ${DEG4[o].he})`)], s), 60, {}, sig);
      return { ...d, notes: d.notes.map((n) => ({ ...n, ...voices.get(`${n.beat}:${n.pitch}`) })) };
    }
    case 'sd-oblique': {
      // Oblique motion: the left hand holds the root (op 1: root and 5th) a bar at a time while three voices move.
      const fifth = op === 1;
      const ped = pitchIn(key, 36);
      const lh = fifth ? [ped, ped + 7] : [ped];
      const base = baseFor(0, 60);
      const ks = upDown(0);
      const evs = ks.map((k, i) => {
        const rh = blockUnder(degPitch(base, six, k), chordAt(k), 3);
        const last = i === ks.length - 1;
        return i % 4 === 0 ? evOf(i, last ? 2 : 1, rh, lh) : evOf(i, last ? 2 : 1, rh, [], lh);
      });
      // The pedal sounds through the bar (held to the next one).
      return holdLH(chordDrill({ ...s, hands: 'RL' }, evs, title([N(`oblique motion over a held ${fifth ? 'root and 5th' : 'root'}`, `תנועה אלכסונית מעל ${fifth ? 'שורש וקווינטה מוחזקים' : 'שורש מוחזק'}`)], { ...s, hands: 'RL' }), 60, {}, sig));
    }
    case 'sd-spread': {
      // Spreads (two hands): the 2nd and 4th voices from the top go down an octave into the LH; op 1 doubles the melody
      // an octave down in the RH (an octave with the inner voice between).
      const oct = op === 1;
      const base = baseFor(0, 67);
      const ks = upDown(0);
      const evs = ks.map((k, i) => {
        const [a, b, c, top] = blockUnder(degPitch(base, six, k), chordAt(k));
        const lh = [a - 12, c - 12];
        const rh = oct ? [top - 12, b, top] : [b, top];
        return evOf(i, i === ks.length - 1 ? 2 : 1, rh, lh);
      });
      const sp = { ...s, hands: 'RL' as const };
      return chordDrill(sp, evs, title([N(oct ? 'spread in two hands, the melody in octaves' : 'spread in two hands (2nd and 4th voices down)', oct ? 'פרוש בשתי ידיים, המנגינה באוקטבות' : 'פרוש בשתי ידיים (הקול השני והרביעי למטה)')], sp), 60, {}, sig);
    }
    case 'sd-passing': {
      // Diminished chords passing between the scale's chords (the bass moves by half steps), voice-led close in the RH.
      const C6 = [0, 4, 7, 9];
      const up: [number, number[]][] = [
        [0, C6],
        [1, [1, 4, 7, 10]],
        [2, [2, 5, 9, 0]],
        [3, [3, 6, 9, 0]],
        [4, C6],
        [5, [5, 9, 0, 2]],
        [6, [6, 9, 0, 3]],
        [7, C6],
        [9, [9, 1, 4, 7]],
        [2, [2, 5, 9, 0]],
        [7, [7, 11, 2, 5]],
        [0, C6],
      ];
      const down: [number, number[]][] = [
        [7, C6],
        [6, [6, 9, 0, 3]],
        [5, [5, 9, 0, 2]],
        [4, C6],
        [3, [3, 6, 9, 0]],
        [2, [2, 5, 9, 0]],
        [7, [7, 11, 2, 5]],
        [0, C6],
      ];
      const prog = op === 1 ? down : up;
      let prev: number[] | null = null;
      const evs = prog.map(([b, c], i) => {
        const pcs = pcsAbove(key, c);
        const rh: number[] = prev ? voiceNear(pcs, prev, 60, 79) : voiceNear(pcs, null, 60, 79, undefined, 72);
        prev = rh;
        return evOf(i * 2, i === prog.length - 1 ? 4 : 2, rh, [pitchIn(key + b, 40)]);
      });
      const sp = { ...s, hands: 'RL' as const };
      const ttl =
        op === 1
          ? t(`Passing diminished chords, the bass down: ${keyName(key)}6/5 – ${keyName(key + 6)}°7 – ${keyName(key + 5)}6 – ${keyName(key)}6/3 – ${keyName(key + 3)}°7 – ii7 – V7 – I6`, `אקורדים מוקטנים עוברים, הבס יורד: ${keyName(key)}6/5 – ${keyName(key + 6)}°7 – ${keyName(key + 5)}6 – ${keyName(key)}6/3 – ${keyName(key + 3)}°7 – ii7 – V7 – I6`)
          : t(`Passing diminished chords, the bass up: I6 – ♯I°7 – ii7 – ♯ii°7 – I6/3 – IV6 – ♯IV°7 – I6/5 – VI7 – ii7 – V7 – I6 in ${keyName(key)}`, `אקורדים מוקטנים עוברים, הבס עולה: I6 – ♯I°7 – ii7 – ♯ii°7 – I6/3 – IV6 – ♯IV°7 – I6/5 – VI7 – ii7 – V7 – I6 ב־${keyName(key)}`);
      return chordDrill(sp, dropSpread(evs), title([ttl], sp), 60, {}, SIG[key]);
    }
    case 'sd-dom': {
      // Borrowing from the next diminished: raise one note of the diminished a whole step and it is a dominant 7♭9 with
      // that note as its root; it resolves to its 6th chord a 4th up. All four notes in turn — four keys from one chord.
      const dRoot = mod(key + 11, 12);
      const dimPcs = pcsAbove(dRoot, [0, 3, 6, 9]);
      const dimV: number[] = [];
      for (let p = 60; dimV.length < 4; p++) if (dimPcs.includes(mod(p, 12))) dimV.push(p);
      const first = Math.max(0, dimV.findIndex((p) => mod(p + 2, 12) === mod(key + 7, 12)));
      const evs: ChordEv[] = [];
      let beat = 0;
      for (let x = 0; x < 4; x++) {
        const j = (first + x) % 4;
        evs.push(evOf(beat, 1, dimV));
        const dom = dimV.map((p, i) => (i === j ? p + 2 : p)).sort((a, b) => a - b);
        evs.push(evOf(beat + 1, 1, dom));
        const res = voiceNear(pcsAbove(dimV[j] + 2 + 5, [0, 4, 7, 9]), dom, 57, 79);
        evs.push(evOf(beat + 2, 2, res));
        beat += 4;
      }
      return chordDrill(s, evs, title([t(`${keyName(dRoot)}°7: raise one note a whole step — a dominant 7♭9, then its 6th chord, in four keys`, `${keyName(dRoot)}°7: מעלים צליל אחד בטון — דומיננט 7♭9 ואז אקורד השישית שלו, בארבעה סולמות`)], s), 60, {}, SIG[key]);
    }
    case 'sd-iivi': {
      // ii–V–I the 6th-diminished way. Major: Dm7 = F6 / E°7, G7 = Dm6 / C♯°7, C6 / B°7. Minor (op 1): Dø = Fm6 / E°7,
      // G7♭9 = G7 / A♭°7, Cm6 / B°7. The melody steps through each pair's scale; the LH holds the root a bar.
      const mi = op === 1;
      const bars: { root: number; a: number[]; b: number[]; beats: number }[] = mi
        ? [
            { root: 2, a: pcsAbove(key + 5, [0, 3, 7, 9]), b: pcsAbove(key + 5, [11, 2, 5, 8]), beats: 4 },
            { root: 7, a: pcsAbove(key + 7, [0, 4, 7, 10]), b: pcsAbove(key + 8, [0, 3, 6, 9]), beats: 4 },
            { root: 0, a: pcsAbove(key, [0, 3, 7, 9]), b: pcsAbove(key, [11, 2, 5, 8]), beats: 8 },
          ]
        : [
            { root: 2, a: pcsAbove(key + 5, [0, 4, 7, 9]), b: pcsAbove(key + 5, [11, 2, 5, 8]), beats: 4 },
            { root: 7, a: pcsAbove(key + 2, [0, 3, 7, 9]), b: pcsAbove(key + 2, [11, 2, 5, 8]), beats: 4 },
            { root: 0, a: pcsAbove(key, [0, 4, 7, 9]), b: pcsAbove(key, [11, 2, 5, 8]), beats: 8 },
          ];
      const evs: ChordEv[] = [];
      let beat = 0;
      let mel = 69;
      let prevRh: number[] | null = null;
      bars.forEach((bar, bi) => {
        const lh = [pitchIn(key + bar.root, 36)];
        const scale = [...new Set([...bar.a, ...bar.b])];
        const stepping = scale.length === 8;
        const n = bar.beats === 8 ? 5 : 4;
        const dirs = bar.beats === 8 ? [1, 1, -1, -1] : bi % 2 === 0 ? [1, 1, 1] : [-1, -1, -1];
        mel = nearestIn(bar.a, mel, 64, 77);
        for (let i = 0; i < n; i++) {
          const pcs = i % 2 === 0 ? bar.a : bar.b;
          let rh: number[];
          if (stepping) rh = blockUnder(mel, pcs);
          else rh = prevRh ? voiceNear(pcs, prevRh, 60, 79) : voiceNear(pcs, null, 60, 79, undefined, 70);
          prevRh = rh;
          const dur = i === n - 1 ? (bar.beats === 8 ? 4 : 1) : 1;
          evs.push(i === 0 ? evOf(beat, dur, rh, lh) : evOf(beat, dur, rh, [], [mod(lh[0], 12)]));
          beat += dur;
          if (i < n - 1 && stepping) {
            const d = dirs[i];
            do mel += d;
            while (!scale.includes(mod(mel, 12)));
          }
        }
      });
      const sp = { ...s, hands: 'RL' as const };
      const ttl = mi
        ? t(`ii–V–i in ${keyName(key, true)} minor the 6th-diminished way: ${keyName(key + 5)}m6 over ${keyName(key + 2)}, ${keyName(key + 7)}7 / ${keyName(key + 8)}°7, ${keyName(key, true)}m6`, `ii–V–i ב־${keyName(key, true)} מינור בדרך השישית-מוקטן: ${keyName(key + 5)}m6 מעל ${keyName(key + 2)}, ${keyName(key + 7)}7 / ${keyName(key + 8)}°7, ${keyName(key, true)}m6`)
        : t(`ii–V–I in ${keyName(key)} the 6th-diminished way: ${keyName(key + 5)}6 over ${keyName(key + 2)}, ${keyName(key + 2)}m6 over ${keyName(key + 7)}, ${keyName(key)}6`, `ii–V–I ב־${keyName(key)} בדרך השישית-מוקטן: ${keyName(key + 5)}6 מעל ${keyName(key + 2)}, ${keyName(key + 2)}m6 מעל ${keyName(key + 7)}, ${keyName(key)}6`);
      const d = chordDrill(sp, dropSpread(evs), title([ttl], sp), 60, {}, SIG[mi ? mod(key + 3, 12) : key]);
      let at = 0;
      return { ...holdLH(d), asks: harrisAsks(bars.map((b) => ({ home: b.a, dim: b.b, from: at, to: (at += b.beats) }))) };
    }
    case 'sd-form': {
      // A form the 6th-diminished way: each chord becomes its 6th chord (Barry's conversions), moving to the diminished
      // and back, the melody stepping up; the LH plays the root.
      const form = JAZZ_FORMS[op === 1 ? 2 : 3];
      const evs = sixFormEvs(form.bars, key, sixPair);
      const sp = { ...s, hands: 'RL' as const };
      const d = chordDrill(sp, dropSpread(evs), title([t(`${form.name.en} in ${keyName(key)}: every chord as its 6th chord and diminished`, `${form.name.he} ב־${keyName(key)}: כל אקורד כאקורד השישית שלו והמוקטן`)], sp), 60, {}, SIG[key]);
      return { ...holdLH(d), chart: formChart(form, key), asks: formAsks(form.bars, key, sixPair) };
    }
    case 'sd-forms': {
      // PIANO_JAZZ P1: more forms the 6th-diminished way — the minor blues, the bridge of rhythm changes, a ballad AABA
      // — every chord converted, with the form's road map (a bar lost in the form is "not").
      const f = PIANO_FORMS[(['minor-blues', 'rhythm-bridge', 'ballad'] as const)[Math.min(2, op)]];
      const evs = sixFormEvs(formBars(f), key, sixPairForm);
      const sp = { ...s, hands: 'RL' as const };
      const kn = keyName(key, !!f.minor);
      const d = chordDrill(sp, dropSpread(evs), title([t(`${f.name.en} in ${kn}: every chord as its 6th chord and diminished`, `${f.name.he} ב־${kn}: כל אקורד כאקורד השישית שלו והמוקטן`)], sp), 60, {}, SIG[f.minor ? mod(key + 3, 12) : key]);
      return { ...withPianoForm(holdLH(d), f, key), asks: formAsks(formBars(f), key, sixPairForm) };
    }
    // ── HARRIS_2 (AUDIT-CONTENT-THEORY §ז.2 BH-C, BH-D, BH-E) ──
    case 'sd-aux': {
      // The auxiliary (common-tone) diminished: X6 – X°7 – X6 over the root. The root and the 6th are common tones,
      // written held through the bar (struck again they count as wrong notes); the 3rd and the 5th dip a half step.
      // Op 0: on I from each close position; op 1: on I and IV, then ii7 – V7 – I6.
      // Owner 2026-12-08 (voice-leading-default): from T3 the 6th chord over its root spreads over the hands with no
      // doubled root — drop 2, drop 3 or drop 2&4 of each close position, rotated over the keys (one drop through the
      // item, so each voice still moves by a step or a 3rd from position to position: four keys each, all twelve keys).
      const six = [0, 4, 7, 9];
      const evs: ChordEv[] = [];
      const holds: { pitch: number; beat: number; dur: number }[] = [];
      let beat = 0;
      let prev: number[] | null = null;
      const drop = SIX_DROPS[mod(key, 3)];
      const nextDrop = () => drop;
      // the dropped voices go to the octave nearest the last LH (below the RH, inside the keyboard), so the LH walks
      let prevLh: number[] | null = null;
      const placeLh = (lh0: number[], rh: number[]) => {
        const opts = [-12, 0, 12].map((o) => lh0.map((p) => p + o)).filter((l) => Math.max(...l) < Math.min(...rh) && Math.min(...l) >= 36);
        const pick = !prevLh || !opts.length ? lh0 : opts.reduce((a, b) => (Math.abs(b[0] - prevLh![0]) < Math.abs(a[0] - prevLh![0]) ? b : a));
        prevLh = pick;
        return pick;
      };
      const dropAt = (close: number[]) => {
        const { lh, rh } = sixDrop(close, nextDrop());
        return { lh: placeLh(lh, rh), rh };
      };
      const aux = (root: number, close: number[]) => {
        const { lh, rh } = dropAt(close);
        const held = [...lh, ...rh].filter((p) => [0, 9].includes(mod(p - root, 12)));
        const movR = rh.filter((p) => !held.includes(p));
        const movL = lh.filter((p) => !held.includes(p));
        evs.push(evOf(beat, 2, rh, lh));
        evs.push(evOf(beat + 2, 1, movR.map((p) => p - 1), movL.map((p) => p - 1)));
        evs.push(evOf(beat + 3, 1, movR, movL));
        for (const p of held) holds.push({ pitch: p, beat, dur: 4 });
        beat += 4;
        prev = close;
      };
      /** A closing chord over its root: dropped when close (no doubled root), else the RH alone over no doubled bass. */
      const closing = (b: number, dur: number, v: number[], root: number) => {
        if (v.length === 4 && v[3] - v[0] < 12) {
          const { lh, rh } = dropAt(v);
          evs.push(evOf(b, dur, rh, lh));
        } else evs.push(evOf(b, dur, v, v.some((p) => mod(p - root, 12) === 0) ? [] : [pitchIn(root, 36)]));
      };
      if (op !== 1) {
        // the positions climb from the root (each a step or a 3rd above the last: the dropped voices walk with them)
        const base = pitchIn(key, 53);
        for (let o = 0; o < 4; o++) {
          const start = base + six[o];
          const order = [...six.slice(o), ...six.slice(0, o)];
          const rh: number[] = [start];
          for (const x of order.slice(1)) {
            let p = rh[rh.length - 1] + 1;
            while (mod(p - key - x, 12) !== 0) p++;
            rh.push(p);
          }
          aux(key, rh);
        }
        closing(beat, 4, closeUp(pcsAbove(key, six), voiceNear(pcsAbove(key, six), prev, 57, 79)[0]), key);
      } else {
        aux(key, closeUp(pcsAbove(key, six), voiceNear(pcsAbove(key, six), null, 60, 76, undefined, 70)[0]));
        aux(mod(key + 5, 12), closeUp(pcsAbove(key + 5, six), voiceNear(pcsAbove(key + 5, six), prev, 57, 79)[0]));
        const ii = closeUp(pcsAbove(key + 2, [0, 3, 7, 10]), voiceNear(pcsAbove(key + 2, [0, 3, 7, 10]), prev, 57, 79)[0]);
        closing(beat, 2, ii, mod(key + 2, 12));
        const v = closeUp(pcsAbove(key + 7, [0, 4, 7, 10]), voiceNear(pcsAbove(key + 7, [0, 4, 7, 10]), ii, 57, 79)[0]);
        closing(beat + 2, 2, v, mod(key + 7, 12));
        closing(beat + 4, 4, closeUp(pcsAbove(key, six), voiceNear(pcsAbove(key, six), v, 57, 79)[0]), key);
      }
      const sp = { ...s, hands: 'RL' as const };
      const ttl = op === 1
        ? t(`The auxiliary diminished on I and IV, then ii–V–I: ${keyName(key)}6 – ${keyName(key)}°7 – ${keyName(key)}6, ${keyName(key + 5)}6 – ${keyName(key + 5)}°7 – ${keyName(key + 5)}6, root and 6th held`, `המוקטן העזר על I ועל IV, ואז ii–V–I: ${keyName(key)}6 – ${keyName(key)}°7 – ${keyName(key)}6, ${keyName(key + 5)}6 – ${keyName(key + 5)}°7 – ${keyName(key + 5)}6, השורש והסקסטה מוחזקים`)
        : t(`The auxiliary diminished: ${keyName(key)}6 – ${keyName(key)}°7 – ${keyName(key)}6 from each position, root and 6th held`, `המוקטן העזר: ${keyName(key)}6 – ${keyName(key)}°7 – ${keyName(key)}6 מכל מצב, השורש והסקסטה מוחזקים`);
      return holdNotes(chordDrill(sp, evs, title([ttl], sp), 60, {}, SIG[key]), holds);
    }
    case 'sd-move': {
      // "Chords move to chords": from each position of the 6th chord, all four voices step up to the scale's diminished
      // and back, then down to it and back (parallel motion inside the 6th-diminished scale). Spread as drop 2 over
      // the hands (no doubled note, owner 2026-12-07), so the bass moves too.
      const evs: ChordEv[] = [];
      const nb = (p: number, dir: 1 | -1) => {
        let q = p + dir;
        while (!dim.includes(mod(q, 12))) q += dir;
        return q;
      };
      let beat = 0;
      for (let o = 0; o < 4; o++) {
        const v = blockUnder(degPitch(baseFor(2 * o, 64), six, 2 * o), home);
        const up = v.map((p) => nb(p, 1));
        const down = v.map((p) => nb(p, -1));
        for (const c of [v, up, v, down]) {
          evs.push(evOf(beat, 1, c, [c[0] - 12]));
          beat += 1;
        }
      }
      const last = blockUnder(degPitch(baseFor(0, 64), six, 8), home);
      evs.push(evOf(beat, 2, last, [last[0] - 12]));
      const sp = { ...s, hands: 'RL' as const };
      return chordDrill(sp, dropSpread(evs), title([N('chords move to chords — each position steps to the diminished above and below, the bass too', 'אקורדים זזים לאקורדים — כל מצב צועד אל המוקטן שמעל ושמתחת, גם הבס')], sp), 60, {}, sig);
    }
    case 'sd-m6keys': {
      // One minor 6th, three basses: Xm6 over X, then over the 6th (= m7♭5 a minor 3rd below) and the 4th (= the 9 chord
      // without its root a 5th below), resolving to the 6th chord a 4th above that 9 chord. Op 1: from the ♭3 up.
      const m6 = pcsAbove(key, [0, 3, 7, 9]);
      const rh = op === 1 ? voiceNear(m6, null, 60, 75, undefined, 66) : voiceNear(m6, null, 62, 77, undefined, 70);
      // Owner 2026-12-08 (voice-leading-default, from T3): no doubled root — over a bass the shape already holds (its
      // root, its 6th) the RH leaves that note to the bass; the moving bass is the point, so it stays.
      const basses = [0, 9, 5];
      const noBass = (v: number[], bassPc: number) => v.filter((p) => mod(p - bassPc, 12) !== 0);
      const evs: ChordEv[] = basses.map((b, i) => evOf(i * 2, 2, noBass(rh, key + b), [pitchIn(key + b, 36)]));
      const res = voiceNear(pcsAbove(key + 10, [0, 4, 7, 9]), rh, 57, 79);
      evs.push(evOf(6, 4, noBass(res, key + 10), [pitchIn(key + 10, 36)]));
      const sp = { ...s, hands: 'RL' as const };
      const k = keyName(key);
      const ttl = t(`One shape, three basses: ${k}m6 = ${keyName(key + 9)}m7♭5 = ${keyName(key + 5)}9 without its root, then ${keyName(key + 10)}6`, `צורה אחת, שלושה בסים: ${k}m6 = ${keyName(key + 9)}m7♭5 = ${keyName(key + 5)}9 בלי השורש, ואז ${keyName(key + 10)}6`);
      return chordDrill(sp, evs, title([ttl], sp), 60, {}, SIG[mod(key + 10, 12)]);
    }
    case 'sd-m6fifth': {
      // The minor 6th from the fifth (docs/BARRY-HARRIS-THEORY.md §3, owner 2026-11-14 / 11-29; harrisEngine
      // m6FromFifth): every dominant's m6 on its 5th is its 9th chord without the root. Op 0, the two families together:
      // each dominant of the family (V, ♭VII, ♭II, III — §2) in the bass, its m6 from the fifth on top (= its rootless
      // 9th, §3 table), each resolving to I6 (all four resolve to the same tonic, §2). Op 1, ii–V as one sound (§4, the
      // Dm6 row): the V's m6 from the fifth over the ii bass, then over the V bass, then I6. The RH voice-leads (smallest
      // motion, voiceNear) and leaves the bass's note to the bass (no doubled root, voice-leading-default).
      const noBass = (v: number[], bassPc: number) => v.filter((p) => mod(p - bassPc, 12) !== 0);
      const I6 = pcsAbove(key, HARRIS_SCALES['six-dim'].chord);
      const evs: ChordEv[] = [];
      let prev: number[] | null = null;
      const push = (pcs: number[], bassPc: number, beat: number, dur: number) => {
        const v: number[] = voiceNear(pcs, prev, 60, 79, undefined, 69);
        prev = v;
        evs.push(evOf(beat, dur, noBass(v, bassPc), [pitchIn(bassPc, 36)]));
      };
      // the m6 roots spelled as the doc spells the family (A♭m6, not G♯m6): flat-side names, as the dominants
      const n = (pc: number) => keyName(mod(pc, 12));
      let ttl: { en: string; he: string };
      if (op === 1) {
        const v = mod(key + 7, 12);
        const m6 = m6FromFifth(v);
        push(m6, key + 2, 0, 2);
        push(m6, v, 2, 2);
        push(I6, key, 4, 4);
        ttl = t(`ii–V as one sound: ${n(v + 7)}m6 over ${n(key + 2)}, then over ${n(v)} (= ${n(v)}9 without its root), then ${n(key)}6`, `ii–V כצליל אחד: ${n(v + 7)}m6 מעל ${n(key + 2)}, ואז מעל ${n(v)} (= ${n(v)}9 בלי השורש), ואז ${n(key)}6`);
      } else {
        DOM_FAMILY.forEach((d, i) => {
          const r = mod(key + d, 12);
          push(m6FromFifth(r), r, i * 4, 2);
          push(I6, key, i * 4 + 2, i === DOM_FAMILY.length - 1 ? 4 : 2);
        });
        const list = DOM_FAMILY.map((d) => `${n(key + d + 7)}m6/${n(key + d)}`).join(', ');
        ttl = t(`The minor 6th from the fifth of each dominant: ${list}, each to ${n(key)}6`, `המינור 6 מהקווינטה של כל דומיננט: ${list}, כל אחד אל ${n(key)}6`);
      }
      const sp = { ...s, hands: 'RL' as const };
      return chordDrill(sp, evs, title([ttl], sp), 60, {}, SIG[key]);
    }
  }
  throw new Error(`Unknown k-sixdim kind: ${s.kind}`);
}

/**
 * A form the 6th-diminished way (k-sixdim 9, 10): each chord becomes its 6th chord (Barry's conversions) moving to the
 * diminished and back, the melody stepping up; the LH plays the root (held by holdLH).
 */
function sixFormEvs(bars: [number, string][][], key: number, pair: (r: number, q: string) => { home: number[]; dim: number[] }): ChordEv[] {
  const evs: ChordEv[] = [];
  let mel = 72;
  // the melody steps up through each chord's pair and turns down at the top of its range (and up again at the bottom),
  // so it never drops back an octave (voice-leading sweep, 2026-12-07)
  let dir = 1;
  bars.forEach((bar, bi) => {
    const L = 4 / bar.length;
    bar.forEach(([d, q], ci) => {
      const r = mod(key + d, 12);
      const pr = pair(r, q);
      const b0 = bi * 4 + ci * L;
      const slots: [number, number, number[]][] = L === 4 ? [[0, 2, pr.home], [2, 1, pr.dim], [3, 1, pr.home]] : [[0, 1, pr.home], [1, 1, pr.dim]];
      const scale = [...new Set([...pr.home, ...pr.dim])];
      if (mel >= 75) dir = -1;
      else if (mel <= 68) dir = 1;
      mel = nearestIn(pr.home, mel - dir, 64, 79);
      const lh = [pitchIn(r, 36)];
      slots.forEach(([o, dur, pcs], i) => {
        if (i > 0) {
          do mel += dir;
          while (!scale.includes(mod(mel, 12)) || !pcs.includes(mod(mel, 12)));
        }
        const rh = blockUnder(mel, pcs);
        evs.push(i === 0 ? evOf(b0 + o, dur, rh, lh) : evOf(b0 + o, dur, rh, [], [r]));
      });
    });
  });
  return evs;
}
/** The Harris scale each chord of such a form moves on. */
const formAsks = (bars: [number, string][][], key: number, pair: typeof sixPair) =>
  harrisAsks(bars.flatMap((bar, bi) => bar.map(([d, q], ci) => ({ ...pair(mod(key + d, 12), q), from: bi * 4 + (ci * 4) / bar.length, to: bi * 4 + ((ci + 1) * 4) / bar.length }))));
/** sixPair for the new forms: a minor tonic as its m6 (Cm6 / B°7), V7♭9 and V7alt as G7 ↔ A♭°7 (as k-sixdim 8 minor), I6 as I. */
function sixPairForm(r: number, q: string): { home: number[]; dim: number[] } {
  if (q === 'm6') return { home: pcsAbove(r, [0, 3, 7, 9]), dim: pcsAbove(r, [11, 2, 5, 8]) };
  if (q === '7b9' || q === 'alt') return { home: pcsAbove(r, [0, 4, 7, 10]), dim: pcsAbove(r, [1, 4, 7, 10]) };
  return sixPair(r, q === '6' ? 'maj7' : q);
}

/** HARRIS_2: common tones written held over the next chords — each lengthens the note of that pitch struck at that beat. */
function holdNotes(d: Drill, holds: { pitch: number; beat: number; dur: number }[]): Drill {
  return { ...d, notes: d.notes.map((n) => {
    const h = holds.find((x) => x.pitch === n.pitch && Math.abs(x.beat - n.beat) < 1e-6);
    return h ? { ...n, dur: h.dur } : n;
  }) };
}

/**
 * Harris drills (owner 2026-12-07): no LH root under a RH 6th chord that holds it. When any chord of the run doubles a
 * LH note in the RH, the whole run is spread as drop 2 over the hands — each close 4-note RH chord's second voice from
 * the top an octave down, in the LH (one drop for every chord, so the moving inversions keep their voice leading) —
 * and the LH keeps only the notes the chord does not hold (a root under its converted 6th chord: D under F6).
 */

function dropSpread(evs: ChordEv[]): ChordEv[] {
  const pcsOf2 = (ns: SN[]) => new Set(ns.map((n) => mod(n.pitch, 12)));
  const doubles = (e: ChordEv) => {
    const r = pcsOf2(e.notes.filter((n) => n.hand === 'R'));
    return e.notes.some((n) => n.hand === 'L' && r.has(mod(n.pitch, 12)));
  };
  if (!evs.some(doubles)) return evs;
  let prevDrop: number | null = null;
  return evs.map((e) => {
    const rh = e.notes.filter((n) => n.hand === 'R').map((n) => n.pitch).sort((a, b) => a - b);
    const r = new Set(rh.map((p) => mod(p, 12)));
    const lhKeep = e.notes.filter((n) => n.hand === 'L' && !r.has(mod(n.pitch, 12))).map((n) => n.pitch);
    const close = rh.length === 4 && rh[3] - rh[0] < 12;
    // the dropped voice goes to the octave nearest the last dropped voice (above the kept bass), so the LH walks
    let drop = rh[2] - 12;
    if (close && prevDrop !== null) {
      const floor = Math.max(...lhKeep, 0);
      const opts = [drop - 12, drop].filter((q) => q > floor);
      if (opts.length) drop = opts.reduce((a, b) => (Math.abs(b - prevDrop!) < Math.abs(a - prevDrop!) ? b : a));
    }
    if (close) prevDrop = drop;
    const lh = close ? [...lhKeep, drop] : lhKeep;
    const up = close ? [rh[0], rh[1], rh[3]] : rh;
    const ev = evOf(e.beat, e.dur, up, lh.sort((a, b) => a - b));
    return { ...ev, allowed: [...new Set([...ev.allowed, ...e.allowed])], ...(e.chord ? { chord: e.chord } : {}), ...(e.melody ? { melody: e.melody } : {}) };
  });
}

/** The LH of a chord drill holds its notes until its next note (a root a bar, a pedal). */
function holdLH(d: Drill): Drill {
  const lh = d.notes.filter((n) => n.hand === 'L').map((n) => n.beat);
  const next = (b: number) => Math.min(d.beats, ...lh.filter((x) => x > b + 1e-6));
  return { ...d, notes: d.notes.map((n) => (n.hand === 'L' ? { ...n, dur: r6(next(n.beat) - n.beat) } : n)) };
}

/** A JAZZ_FORMS form as chart bars ("Dm7 G7"). */
function formChart(form: (typeof JAZZ_FORMS)[number], key: number): string[] {
  const sym: Record<string, string> = { '7': '7', m7: 'm7', maj7: 'maj7', hd7: 'ø7', dim7: '°7', '7b9': '7♭9', alt: '7alt', m6: 'm6', '6': '6', mmaj7: 'm(maj7)' };
  return form.bars.map((bar) => bar.map(([d, q]) => keyName(key + d) + (sym[q] ?? q)).join(' '));
}

// ───────────────────────────── k-bebop: bebop lines over forms, trading fours ─────────────────────────────

/** Chord tones (targets on the beats), the scale between them and the guide tones (3rd, 7th), above the root. */
const LINE_Q: Record<string, { ct: number[]; sc: number[]; guide: number[] }> = {
  maj7: { ct: [0, 4, 7, 11], sc: [0, 2, 4, 5, 7, 9, 11], guide: [4, 11] },
  '6': { ct: [0, 4, 7, 9], sc: [0, 2, 4, 5, 7, 9, 11], guide: [4, 9] },
  m7: { ct: [0, 3, 7, 10], sc: [0, 2, 3, 5, 7, 9, 10], guide: [3, 10] },
  m6: { ct: [0, 3, 7, 9], sc: [0, 2, 3, 5, 7, 9, 11], guide: [3, 9] },
  '7': { ct: [0, 4, 7, 10], sc: [0, 2, 4, 5, 7, 9, 10], guide: [4, 10] },
  // V7♭9 in minor: the 5th mode of harmonic minor.
  '7b9': { ct: [0, 4, 7, 10, 1], sc: [0, 1, 4, 5, 7, 8, 10], guide: [4, 10] },
  // Altered dominant: 3, ♭7 and the altered tensions are the targets (the altered scale).
  alt: { ct: [0, 4, 10, 1, 3, 8], sc: [0, 1, 3, 4, 6, 8, 10], guide: [4, 10] },
  hd7: { ct: [0, 3, 6, 10], sc: [0, 2, 3, 5, 6, 8, 10], guide: [3, 10] },
  dim7: { ct: [0, 3, 6, 9], sc: [0, 2, 3, 5, 6, 8, 9, 11], guide: [3, 9] },
};
type LChord = { r: number; q: string; beats: number; tones?: number[] };
const lineChord = (c: LChord) => {
  const own = c.tones;
  // a chord whose own tones differ from its template (a triad, an augmented chord): they are the targets, the guide tones its 3rd and 7th
  const guide = own ? own.filter((x) => x === 3 || x === 4 || x === 9 || x === 10 || x === 11).filter((x) => x !== 9 || own.some((y) => y === 3 || y === 4)) : LINE_Q[c.q].guide;
  return { ct: pcsAbove(c.r, own ?? LINE_Q[c.q].ct), sc: pcsAbove(c.r, LINE_Q[c.q].sc), guide: pcsAbove(c.r, guide.length ? guide : [own?.[0] ?? 0]) };
};

/**
 * A bebop line over chords (8ths, generated, seeded): a chord tone on every beat — the next chord tone up or down, the
 * scale tone between (a chromatic one where none fits) — a chromatic approach into each new chord's guide tone (3rd
 * or 7th), an occasional triplet turn on a chord's first beat, and the last chord's guide tone held for two beats.
 */
export function bebopLine(chords: LChord[], seed: string, o: { lo: number; hi: number; start: number; triplets?: boolean }): LineN[] {
  const rnd = rng(seed);
  const out: LineN[] = [];
  let beat = 0;
  let dir = -1;
  let p = nearestIn(lineChord(chords[0]).guide, o.start, o.lo, o.hi);
  let start = 0;
  chords.forEach((c, ci) => {
    const lc = lineChord(c);
    const last = ci === chords.length - 1;
    const play = last ? Math.max(0, c.beats - 2) : c.beats;
    // a chord of a fractional length (three chords in a bar: 1⅓ beats each) plays whole beats from its own start, so the line
    // stays on the chart: the next chord's landing is on its own first beat, not drifted by the part-beat before it
    beat = start;
    start += c.beats;
    for (let b = 0; b < Math.max(play > 1e-9 ? 1 : 0, Math.floor(play + 1e-9)); b++) {
      const toNew = b === Math.max(1, Math.floor(play + 1e-9)) - 1;
      let q: number;
      if (toNew) {
        const nx = last ? lc : lineChord(chords[ci + 1]);
        q = nearestIn(nx.guide, p + (rnd() < 0.5 ? -1 : 1), o.lo, o.hi, p);
      } else {
        if (p <= o.lo + 3) dir = 1;
        else if (p >= o.hi - 3) dir = -1;
        else if (rnd() < 0.3) dir = -dir;
        q = p + dir;
        while (!lc.ct.includes(mod(q, 12))) q += dir;
      }
      if (o.triplets && b === 0 && !toNew && rnd() < 0.5) {
        let up = p + 1;
        while (!lc.sc.includes(mod(up, 12))) up++;
        out.push({ p, beat, dur: 1 / 3, ct: true }, { p: up, beat: beat + 1 / 3, dur: 1 / 3, ct: false }, { p, beat: beat + 2 / 3, dur: 1 / 3, ct: false });
      } else {
        let off: number;
        if (toNew) off = q < p ? q + 1 : q > p ? q - 1 : q + 1;
        else {
          const between: number[] = [];
          for (let x = Math.min(p, q) + 1; x < Math.max(p, q); x++) if (lc.sc.includes(mod(x, 12))) between.push(x);
          if (between.length) off = q < p ? between[0] : between[between.length - 1];
          else if (Math.abs(q - p) >= 2) off = p + Math.sign(q - p);
          else {
            // A half step between chord tones: step past the target and come back to it.
            off = q + Math.sign(q - p);
            while (!lc.sc.includes(mod(off, 12))) off += Math.sign(q - p);
          }
        }
        if (off === p) off = q < p ? q - 1 : q + 1;
        out.push({ p, beat, dur: 0.5, ct: true }, { p: off, beat: beat + 0.5, dur: 0.5, ct: false });
      }
      p = q;
      beat++;
    }
    if (last) out.push({ p, beat, dur: c.beats - play, ct: true });
  });
  return out;
}

/** Forms for lines (roots relative to the key, qualities of LINE_Q), one or two chords a bar. */
const BEBOP_FORMS: Record<string, { name: T2; bars: [number, string][][]; minor?: boolean }> = {
  'ii-v-i': { name: t('ii–V–I', 'ii–V–I'), bars: [[[2, 'm7']], [[7, '7']], [[0, 'maj7']], [[0, '6']]] },
  'minor-ii-v-i': { name: t('minor ii–V–i', 'ii–V–i מינורי'), bars: [[[2, 'hd7']], [[7, '7b9']], [[0, 'm6']], [[0, 'm6']]], minor: true },
  altered: { name: t('ii–V7alt–I', 'ii–V7alt–I'), bars: [[[2, 'm7']], [[7, 'alt']], [[0, 'maj7']], [[0, '6']]] },
  blues: {
    name: t('jazz blues', 'בלוז ג׳אז'),
    bars: [[[0, '7']], [[5, '7']], [[0, '7']], [[7, 'm7'], [0, '7']], [[5, '7']], [[6, 'dim7']], [[0, '7']], [[9, '7']], [[2, 'm7']], [[7, '7']], [[0, '7'], [9, '7']], [[2, 'm7'], [7, '7']]],
  },
  rhythm: {
    name: t('rhythm changes, A section', 'ריתם צ׳יינג׳ס, חלק A'),
    bars: [[[0, 'maj7'], [9, '7']], [[2, 'm7'], [7, '7']], [[0, 'maj7'], [9, '7']], [[2, 'm7'], [7, '7']], [[0, '7'], [0, '7']], [[5, 'maj7'], [6, 'dim7']], [[0, 'maj7'], [7, '7']], [[0, '6']]],
  },
  cycle: {
    name: t('a standard: the ii–V–I cycle', 'סטנדרט: מעגל ii–V–I'),
    bars: [[[2, 'm7']], [[7, '7']], [[0, 'maj7']], [[5, 'maj7']], [[11, 'hd7']], [[4, '7b9']], [[9, 'm6']], [[9, 'm6']]],
  },
  'minor-standard': {
    name: t('a minor standard', 'סטנדרט במינור'),
    bars: [[[2, 'hd7']], [[7, '7b9']], [[0, 'm6']], [[0, 'm6']], [[5, 'm7']], [[10, '7']], [[3, 'maj7']], [[8, 'maj7']], [[2, 'hd7']], [[7, '7b9']], [[0, 'm6']], [[0, 'm6']]],
    minor: true,
  },
};
const SYM: Record<string, string> = { '7': '7', m7: 'm7', maj7: 'maj7', hd7: 'ø7', dim7: '°7', '7b9': '7♭9', alt: '7alt', m6: 'm6', '6': '6' };
const formChords = (bars: [number, string][][], key: number): LChord[] => bars.flatMap((bar) => bar.map(([d, q]) => ({ r: mod(key + d, 12), q, beats: 4 / bar.length })));
const chartOf = (bars: [number, string][][], key: number, minor = false): string[] => bars.map((bar) => bar.map(([d, q]) => keyName(key + d, minor && d === 0) + SYM[q]).join(' '));

/** LH shells (root + 3rd or 7th, the one nearer the last) on each chord's first beat, under a line (C2–B3). */
const lineShells = (chords: LChord[]) => rootGuideShells(chords.map((c) => ({ root: c.r, guide: LINE_Q[c.q].guide, beats: c.beats })));

function genBebop(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = s.option ?? 0;
  const formId = { 'bb-251': 'ii-v-i', 'bb-minor': 'minor-ii-v-i', 'bb-alt': 'altered', 'bb-blues': 'blues', 'bb-rhythm': 'rhythm', 'bb-standard': op === 1 ? 'minor-standard' : 'cycle' }[s.kind];
  const sp: DrillSpec = { ...s, swing: true };
  if (formId) {
    const form = BEBOP_FORMS[formId];
    const chords = formChords(form.bars, key);
    // A line starting high (op 0) or low (op 1), with triplet turns on op 2.
    const line = bebopLine(chords, `${s.kind}:${key}:${op}`, { lo: 58, hi: 82, start: op === 1 ? 62 : 74, triplets: op === 2 });
    const kn = keyName(key, !!form.minor);
    const how = [t('from the top', 'מלמעלה'), t('from below', 'מלמטה'), t('with triplet turns', 'עם סיבובי טריולה')][Math.min(2, op)];
    const d = lineDrill(sp, line, title([t(`Bebop line, ${form.name.en} in ${kn}: chord tones on the beats, approach notes into each change (${how.en})`, `קו ביבופ, ${form.name.he} ב־${kn}: צלילי אקורד על הפעמות, צלילי גישה לכל החלפה (${how.he})`)], sp), { chordTonesOnBeats: true }, SIG[form.minor ? mod(key + 3, 12) : key], 80);
    return { ...d, chart: chartOf(form.bars, key, form.minor) };
  }
  if (s.kind === 'bb-hands') {
    // Both hands: LH shells on each chord, the RH line above them (from C4).
    const form = BEBOP_FORMS[op === 1 ? 'blues' : 'ii-v-i'];
    const chords = formChords(form.bars, key);
    const line = bebopLine(chords, `bb-hands:${key}:${op}`, { lo: 62, hi: 84, start: 74 });
    const buf = new Buf();
    for (const n of line) buf.add(n.beat, n.dur, [{ pitch: n.p, hand: 'R', chordTone: n.ct }]);
    for (const sh of lineShells(chords)) buf.add(sh.beat, sh.dur, sh.v.map((p) => ({ pitch: p, hand: 'L' as Hand, chordTone: true })));
    const hs: DrillSpec = { ...sp, hands: 'RL' };
    const d = finish(hs, buf, title([t(`Left-hand shells, right-hand bebop line: ${form.name.en} in ${keyName(key)}`, `שלדים ביד שמאל, קו ביבופ ביד ימין: ${form.name.he} ב־${keyName(key)}`)], hs), { evenness: false, hands: true, chordTonesOnBeats: true }, 70, 4, SIG[key]);
    return { ...d, chart: chartOf(form.bars, key) };
  }
  if (s.kind === 'bb-compsolo') return genCompSolo(sp);
  if (s.kind === 'bb-trade') return genTrade(sp);
  if (s.kind === 'bb-form' || s.kind === 'bb-matrix') return genBebopForm(sp);
  throw new Error(`Unknown k-bebop kind: ${s.kind}`);
}

/** Rootless voicings above the root (Bill Evans types A and B): A = 3-5-7-9, B = 7-9-3-5 (a 6 / 13 on the dominant). */
const ROOTLESS_AB: Record<string, [number[], number[]]> = {
  maj7: [[4, 7, 11, 14], [11, 14, 16, 19]],
  '6': [[4, 7, 9, 14], [9, 14, 16, 19]],
  m7: [[3, 7, 10, 14], [10, 14, 15, 19]],
  m6: [[3, 7, 9, 14], [9, 14, 15, 19]],
  '7': [[4, 9, 10, 14], [10, 14, 16, 21]],
  hd7: [[3, 6, 10, 14], [10, 14, 15, 18]],
  dim7: [[3, 6, 9, 12], [9, 12, 15, 18]],
};
/**
 * Comping while soloing (RESEARCH-TOP-TIERS §4.1 T8, SPEC-HOLISTIC-2 §8.8; after k-bebop-7): the left hand comps rootless
 * voicings in short cells — a 4-beat chord on 1 and the "and" of 2 (the Charleston), a 2-beat chord on its first beat —
 * each voicing type A or B, whichever moves least from the last; over it the right hand plays a generated bebop line
 * (the line card). Option 0 ii–V–I, 1 the jazz blues, 2 rhythm changes (A section). Rule-generated.
 */
function genCompSolo(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = Math.min(2, Math.max(0, s.option ?? 0));
  const form = BEBOP_FORMS[['ii-v-i', 'blues', 'rhythm'][op]];
  const chords = formChords(form.bars, key);
  const line = bebopLine(chords, `bb-compsolo:${key}:${op}`, { lo: 67, hi: 88, start: 76 });
  const buf = new Buf();
  for (const n of line) buf.add(n.beat, n.dur, [{ pitch: n.p, hand: 'R', chordTone: n.ct }]);
  let prev: number[] = [];
  let beat = 0;
  for (const c of chords) {
    const v = rootlessNear(ROOTLESS_AB[c.q] ?? ROOTLESS_AB['7'], c.r, prev, 50, 66, 55);
    const hits: [number, number][] = c.beats >= 4 ? [[0, 1], [1.5, 0.5]] : [[0, Math.min(1, c.beats)]];
    for (const [at, len] of hits) buf.add(beat + at, len, v.map((p) => ({ pitch: p, hand: 'L' as Hand, chordTone: true })));
    prev = v;
    beat += c.beats;
  }
  const hs: DrillSpec = { ...s, hands: 'RL' };
  const ttl = title([t(`Comping while soloing: LH rootless voicings in short cells, RH bebop line · ${form.name.en} in ${keyName(key)}`, `ליווי תוך כדי סולו: וויסינגים בלי שורש ביד שמאל בתאים קצרים, קו ביבופ ביד ימין · ${form.name.he} ב־${keyName(key)}`)], hs);
  const d = finish(hs, buf, ttl, { evenness: false, hands: true, chordTonesOnBeats: true }, 70, 4, SIG[key]);
  return { ...d, chart: chartOf(form.bars, key) };
}

// ───────────────────────────── whole forms (PIANO_JAZZ P2): AABA, the bridge, minor blues, ballad, Coltrane ─────────────────────────────

type FBars = [number, string][][];
const B1 = (d: number, q: string): [number, string][] => [[d, q]];
const B2 = (d: number, q: string, e: number, r: string): [number, string][] => [
  [d, q],
  [e, r],
];
/** Rhythm changes: A1 ends on a turnaround into A2, A2 ends home; the bridge is III7–VI7–II7–V7, two bars each. */
const RC_A1: FBars = [B2(0, 'maj7', 9, '7'), B2(2, 'm7', 7, '7'), B2(0, 'maj7', 9, '7'), B2(2, 'm7', 7, '7'), B2(0, '7', 0, '7'), B2(5, 'maj7', 6, 'dim7'), B2(0, 'maj7', 7, '7'), B2(2, 'm7', 7, '7')];
const RC_A2: FBars = [...RC_A1.slice(0, 7), B1(0, '6')];
const RC_B: FBars = [B1(4, '7'), B1(4, '7'), B1(9, '7'), B1(9, '7'), B1(2, '7'), B1(2, '7'), B1(7, '7'), B1(7, '7')];
/** Minor blues: i (m6) four bars, iv two, i two, ♭VI7, V7alt, i, iiø–V7alt; a tag bar home. */
const MINOR_BLUES: FBars = [B1(0, 'm6'), B1(0, 'm6'), B1(0, 'm6'), B1(0, 'm6'), B1(5, 'm7'), B1(5, 'm7'), B1(0, 'm6'), B1(0, 'm6'), B1(8, '7'), B1(7, 'alt'), B1(0, 'm6'), B2(2, 'hd7', 7, 'alt')];
/** A ballad AABA of our own (16 bars): I–vi–ii–V, iii–VI–ii–V; the bridge on IV and the minor iv. */
const BALLAD_A: FBars = [B2(0, 'maj7', 9, 'm7'), B2(2, 'm7', 7, '7'), B2(4, 'm7', 9, '7'), B2(2, 'm7', 7, '7')];
const BALLAD_B: FBars = [B1(5, 'maj7'), B2(5, 'm7', 10, '7'), B2(4, 'm7', 9, '7'), B2(2, 'm7', 7, '7')];
/** A Coltrane matrix cell into tonic T: ii of T, then V–I in T + 8, T + 4 and T (keys a major 3rd apart). */
const matrixCell = (T: number): FBars => [B2(T + 2, 'm7', T + 3, '7'), B2(T + 8, 'maj7', T + 11, '7'), B2(T + 4, 'maj7', T + 7, '7'), B1(T, 'maj7')];
/** The cells falling by whole steps into the key (a Countdown-type form, our own). */
export const MATRIX: FBars = [...matrixCell(4), ...matrixCell(2), ...matrixCell(0)];

export interface PianoForm {
  name: T2;
  sections: { name: string; kind: FormSection['kind']; bars: FBars }[];
  order: number[];
  minor?: boolean;
}
/** Whole forms for k-bebop 9, k-bebop 10 and k-sixdim 10, with their road map (PROG_ENGINE §4: applyForm / analyzeForm). */
export const PIANO_FORMS: Record<string, PianoForm> = {
  'rhythm-aaba': { name: t('rhythm changes, the whole AABA form', 'ריתם צ׳יינג׳ס, כל צורת AABA'), sections: [{ name: 'A1', kind: 'head', bars: RC_A1 }, { name: 'A2', kind: 'head', bars: RC_A2 }, { name: 'B', kind: 'bridge', bars: RC_B }], order: [0, 1, 2, 1] },
  'rhythm-bridge': { name: t('the bridge of rhythm changes (III7–VI7–II7–V7)', 'הגשר של ריתם צ׳יינג׳ס (III7–VI7–II7–V7)'), sections: [{ name: 'B', kind: 'bridge', bars: RC_B }, { name: 'Tag', kind: 'tag', bars: [B1(0, '6')] }], order: [0, 1] },
  'minor-blues': { name: t('the minor blues', 'הבלוז המינורי'), sections: [{ name: 'Blues', kind: 'head', bars: MINOR_BLUES }, { name: 'Tag', kind: 'tag', bars: [B1(0, 'm6')] }], order: [0, 1], minor: true },
  ballad: { name: t('a ballad form (AABA, 16 bars)', 'צורת בלדה (AABA, ‏16 תיבות)'), sections: [{ name: 'A', kind: 'head', bars: BALLAD_A }, { name: 'B', kind: 'bridge', bars: BALLAD_B }, { name: 'Tag', kind: 'tag', bars: [B1(0, '6')] }], order: [0, 0, 1, 0, 2] },
  matrix: { name: t('the Coltrane matrix (a Countdown-type form)', 'מטריצת קולטריין (צורה בסגנון Countdown)'), sections: [{ name: 'A', kind: 'head', bars: MATRIX.slice(0, 4) }, { name: 'B', kind: 'head', bars: MATRIX.slice(4, 8) }, { name: 'C', kind: 'head', bars: MATRIX.slice(8) }], order: [0, 1, 2] },
};
/** The form's bars in play order. */
export const formBars = (f: PianoForm): FBars => f.order.flatMap((i) => f.sections[i].bars);
/** The form's road map in a key (chart per section bar). */
function formPlanOf(f: PianoForm, key: number): FormPlan {
  return { sections: f.sections.map((x) => ({ name: x.name, kind: x.kind, bars: x.bars.length, chart: chartOf(x.bars, key, f.minor) })), order: f.order };
}
/**
 * Form goals on the piano: no bar lost, section starts within 40 ms, tempo drift ≤ 2 % (as the bass's J4). Swung 8th
 * lines leave the drift out: the road map's section tempo compares played IOIs with straight 8ths, so swing itself
 * would read as rushing and dragging (the timing SD and the outliers still judge the time).
 */
const PIANO_FORM_GOAL = { lost: 0, landMs: 40, drift: 0.02 };
function withPianoForm(d: Drill, f: PianoForm, key: number): Drill {
  const formed = applyForm(d, formPlanOf(f, key));
  const goal = d.spec.swing ? { lost: 0, landMs: 40 } : PIANO_FORM_GOAL;
  return { ...formed, beats: Math.max(d.beats, formed.beats), goal: { ...formed.goal, prog: { ...(formed.goal.prog ?? {}), form: goal } } };
}

/** k-bebop 9 (whole forms) and 10 (the Coltrane matrix): a bebop line over every bar of the form, measured against its road map. */
function genBebopForm(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = s.option ?? 0;
  const id = s.kind === 'bb-matrix' ? 'matrix' : (['rhythm-aaba', 'rhythm-bridge', 'minor-blues'] as const)[Math.min(2, op)];
  const f = PIANO_FORMS[id];
  const chords = formChords(formBars(f), key);
  const low = s.kind === 'bb-matrix' && op === 1;
  const line = bebopLine(chords, `${s.kind}:${key}:${op}`, { lo: 58, hi: 82, start: low ? 62 : 74 });
  const kn = keyName(key, !!f.minor);
  const how = s.kind === 'bb-matrix' ? (low ? t(' (from below)', ' (מלמטה)') : t(' (from the top)', ' (מלמעלה)')) : t('', '');
  const d = lineDrill(s, line, title([t(`Bebop line over ${f.name.en} in ${kn}${how.en}: chord tones on the beats, every bar of the form`, `קו ביבופ על ${f.name.he} ב־${kn}${how.he}: צלילי אקורד על הפעמות, כל תיבה בצורה`)], s), { chordTonesOnBeats: true }, SIG[f.minor ? mod(key + 3, 12) : key], 80);
  return withPianoForm(d, f, key);
}

/**
 * Trading fours with the band (PIANO_JAZZ): the app's piano plays four bars (a bebop line over LH shells), the player
 * answers with four bars of their own, twice. The player's bars are free: a chord tone on beats 1 and 3 of every bar
 * (any octave, within a quarter beat), the rest inside the chord's scale or a half step into it, at least two notes a
 * bar. The band's phrase stops a beat before the player's bars, so the microphone never takes it for the answer.
 */
function genTrade(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const op = opOf(s, 2);
  const form = BEBOP_FORMS[op === 1 ? 'blues' : op === 2 ? 'rhythm' : 'ii-v-i'];
  // 16 bars: the form repeated as needed (blues: bars 1–12 then 1–4; rhythm: the A section twice; ii–V–I four times).
  const bars: [number, string][][] = [];
  while (bars.length < 16) bars.push(...form.bars);
  bars.length = 16;
  const chords = formChords(bars, key);
  const model = bebopLine(chords, `bb-trade:${key}:${op}`, { lo: 60, hi: 82, start: 72 });
  const yours: [number, number][] = [
    [16, 32],
    [48, 64],
  ];
  const mine = (b: number) => yours.some(([a, z]) => b >= a - 1e-6 && b < z - 1e-6);
  // The band: its line (to beat 3 of its 4th bar) and LH shells, on the piano.
  const bandLine = model.filter((n) => !mine(n.beat) && mod(n.beat, 16) < 15 - 1e-6);
  const listen: NonNullable<Drill['listen']>['notes'] = [
    ...bandLine.map((n) => ({ beat: n.beat, dur: Math.min(n.dur, 0.5), midi: [n.p], inst: 'piano' as const })),
    ...lineShells(chords)
      .filter((sh) => !mine(sh.beat))
      .map((sh) => ({ beat: sh.beat, dur: Math.min(sh.dur, 15 - mod(sh.beat, 16)), midi: sh.v, inst: 'piano' as const })),
  ];
  // Your landings: beats 1 and 3 of each of your bars, any chord tone; the model's note is the written one.
  const buf = new Buf();
  let at = 0;
  const scale: { from: number; to: number; pcs: number[] }[] = [];
  for (const c of chords) {
    const lc = lineChord(c);
    scale.push({ from: at, to: at + c.beats, pcs: [...new Set([...lc.sc, ...lc.ct])] });
    for (let b = at; b < at + c.beats; b += 2) {
      if (!mine(b)) continue;
      const m = model.find((n) => Math.abs(n.beat - b) < 1e-6)!;
      buf.add(b, 1, [{ pitch: m.p, hand: 'R', chordTone: true }]);
      buf.notes[buf.notes.length - 1].land = lc.ct;
    }
    at += c.beats;
  }
  const kn = keyName(key);
  const d = finish(s, buf, title([t(`Trading fours with the band: ${form.name.en} in ${kn} — land a chord tone on 1 and 3`, `חילופי ארבע עם הלהקה: ${form.name.he} ב־${kn} — לנחות על צליל אקורד ב-1 וב-3`)], s), { evenness: false, hands: false, free: { windows: yours, scale, minPerBar: 2, model: model.filter((n) => mine(n.beat)).map((n) => ({ beat: n.beat, dur: n.dur, pitch: n.p })) } }, 100, 4, SIG[key]);
  return {
    ...d,
    beats: 64,
    // the band's call is heard; your four bars answer it (the chart under it)
    modes: ['ear'],
    chart: chartOf(bars, key),
    // PIANO_JAZZ P2: under your bars the band comps (bass and comping) and the drums keep swinging — heard only with
    // MIDI or headphones (DrillTake); by microphone on a speaker it stays out there, so the mic hears only you. In its
    // own bars the band's phrase and shells (listen) already sound, so the comping rests there.
    band: {
      style: 'swing',
      bass: true,
      rests: [
        [0, 16],
        [32, 48],
      ],
    },
    drums: { groove: 'swing' },
    listen: {
      notes: listen,
      windows: [
        [0, 15],
        [32, 47],
      ],
      ask: { en: 'The band plays four bars, you answer four: a chord tone on beats 1 and 3, your own line between.', he: 'הלהקה מנגנת ארבע תיבות ואתם עונים בארבע: צליל אקורד בפעמות 1 ו-3, וקו משלכם ביניהן.' },
    },
  };
}

// ───────────────────────────── k-reharm: jazz-piano harmony ─────────────────────────────

/** A two-handed chord: root (pc), LH intervals above the root (pitched from C2 when `exact`), RH pitch classes, beats. */
interface HCh {
  r: number;
  lh: number[];
  rh: number[];
  beats: number;
  /** LH as written intervals over a root in C2–B2 (10ths, root–7th); else voice-led (guide tones). */
  exact?: boolean;
  /** More allowed tones (tensions of the chord). */
  more?: number[];
}
function twoHand(s: DrillSpec, chords: HCh[], ttl: T2, keySig: string, o: { lh: [number, number]; rh: [number, number]; rhAim?: number; times?: [number, number][] } = { lh: [48, 62], rh: [60, 81] }): Drill {
  let pl: number[] | null = null;
  let pr: number[] | null = null;
  let beat = 0;
  const evs = chords.map((c, i) => {
    const lhPcs = pcsAbove(c.r, c.lh);
    const lh: number[] = c.exact ? c.lh.map((x) => pitchIn(c.r, 36) + x) : pl ? voiceNear(lhPcs, pl, o.lh[0], o.lh[1]) : voiceNear(lhPcs, null, o.lh[0], o.lh[1], undefined, (o.lh[0] + o.lh[1]) / 2);
    const lo = Math.max(o.rh[0], Math.max(...lh) + 1);
    const rhPcs = pcsAbove(c.r, c.rh);
    const rh: number[] = pr ? voiceNear(rhPcs, pr, lo, o.rh[1]) : voiceNear(rhPcs, null, lo, o.rh[1], undefined, o.rhAim ?? 72);
    pl = lh;
    pr = rh;
    const [b, d] = o.times ? o.times[i] : [beat, c.beats];
    beat += c.beats;
    return evOf(b, d, rh, lh, pcsAbove(c.r, c.more ?? []));
  });
  const sp: DrillSpec = { ...s, hands: 'RL' };
  const hd = chordDrill(sp, evs, title([ttl], sp), 60, {}, keySig);
  // SPEC-LH-FOUNDATIONS v0.2 §14.3: each chord's symbol, the root and every interval the two hands write over it (data)
  return { ...hd, chords: chords.map((c, i) => ({ beat: evs[i].beat, beats: evs[i].dur, root: mod(c.r, 12), iv: [...new Set([0, ...c.lh, ...c.rh].map((x) => mod(x, 12)))].sort((a, b) => a - b) })) };
}

/** Rootless RH colours (3, 5 / 13, 7, 9) and LH root–7th shells by quality (k-reharm). */
const RH_Q: Record<string, number[]> = { maj7: [4, 7, 11, 2], '6': [4, 7, 9, 2], m7: [3, 7, 10, 2], '7': [4, 9, 10, 2], alt: [4, 10, 1, 3], '7b9': [4, 7, 10, 1], hd7: [3, 6, 10, 0], dim7: [0, 3, 6, 9], m6: [3, 7, 9, 2] };
const LH_Q: Record<string, number[]> = { maj7: [0, 11], '6': [0, 9], m7: [0, 10], '7': [0, 10], alt: [0, 10], '7b9': [0, 10], hd7: [0, 10], dim7: [0, 9], m6: [0, 9] };
const MORE_Q: Record<string, number[]> = { maj7: [0, 2, 4, 7, 9, 11], '6': [0, 2, 4, 7, 9, 11], m7: [0, 2, 3, 5, 7, 10], '7': [0, 2, 4, 7, 9, 10], alt: [0, 1, 3, 4, 6, 8, 10], '7b9': [0, 1, 4, 7, 8, 10], hd7: [0, 2, 3, 5, 6, 10], dim7: [0, 3, 6, 9, 2, 5, 8, 11], m6: [0, 2, 3, 7, 9, 11] };

function genReharm(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const kn = keyName(key);
  const op = s.option ?? 0;
  const R = (d: number) => mod(key + d, 12);
  switch (s.kind) {
    case 'rh-altered': {
      // ii–V7alt–I twice: LH guide tones (3 & 7, voice-led), RH three tones — the altered shape on V.
      const o = Math.min(3, Math.max(0, op));
      const alt = [
        { rh: [8, 0, 3], en: '7♯9♭13 (the ♭VI triad: ♭13, root, ♯9)', he: '7♯9♭13 (משולש ♭VI: ♭13, שורש, ♯9)' },
        { rh: [6, 10, 1], en: '7♭9♯11 (the ♭V triad: ♯11, 7, ♭9)', he: '7♭9♯11 (משולש ♭V: ♯11, 7, ♭9)' },
        { rh: [3, 6, 10], en: '7♯9♯11 (the ♭III minor triad: ♯9, ♯11, 7)', he: '7♯9♯11 (משולש ♭III מינורי: ♯9, ♯11, 7)' },
        { rh: [1, 4, 9], en: '13♭9 (♭9, 3, 13)', he: '13♭9 (♭9, 3, 13)' },
      ][o];
      const ii: HCh = { r: R(2), lh: [3, 10], rh: [7, 2, 5], beats: 2, more: MORE_Q.m7 };
      const v: HCh = { r: R(7), lh: [4, 10], rh: alt.rh, beats: 2, more: [...MORE_Q.alt, 9, 2] };
      const I: HCh = { r: R(0), lh: [4, 11], rh: [7, 2, 9], beats: 4, more: MORE_Q.maj7 };
      return twoHand(s, [ii, v, I, ii, v, I], t(`ii–V–I in ${kn}, the V altered: ${keyName(key + 7)}${alt.en}`, `ii–V–I ב־${kn}, ה-V אלטרד: ${keyName(key + 7)}${alt.he}`), SIG[key], { lh: [50, 62], rh: [63, 82], rhAim: 72 });
    }
    case 'rh-minor': {
      // Minor ii–V–i in two hands: Dø11 (♭5 9 11), G7♭9♭13 (op 1: 7♯9♭13), then Cm6/9 (op 1: Cm(maj9)).
      const b = op === 1;
      const ii: HCh = { r: R(2), lh: [3, 10], rh: [6, 2, 5], beats: 2, more: MORE_Q.hd7 };
      const v: HCh = { r: R(7), lh: [4, 10], rh: b ? [3, 8, 0] : [1, 4, 8], beats: 2, more: [...MORE_Q.alt, 7] };
      const i: HCh = b ? { r: R(0), lh: [3, 11], rh: [7, 2, 3], beats: 4, more: [0, 2, 3, 7, 11] } : { r: R(0), lh: [3, 9], rh: [7, 2, 0], beats: 4, more: MORE_Q.m6 };
      const km = keyName(key, true);
      return twoHand(s, [ii, v, i, ii, v, i], b ? t(`Minor ii–V–i in ${km}: ø11, 7♯9♭13, m(maj9)`, `ii–V–i מינורי ב-${km}: ø11, 7♯9♭13, m(maj9)`) : t(`Minor ii–V–i in ${km}: ø11, 7♭9♭13, m6/9`, `ii–V–i מינורי ב-${km}: ø11, 7♭9♭13, m6/9`), SIG[mod(key + 3, 12)], { lh: [50, 62], rh: [63, 82], rhAim: 72 });
    }
    case 'rh-ballad': {
      // Ballad voicings: LH root + 10th (op 0) or root + 7th (op 1), RH four notes, the top voice leading.
      const tenth = op !== 1;
      const prog: [number, string, number[]][] = [
        [0, 'maj7', [4, 7, 11, 2]],
        [9, 'm7', [3, 7, 10, 2]],
        [2, 'm7', [3, 7, 10, 2]],
        [7, '7', [4, 9, 10, 2]],
        [4, 'm7', [3, 7, 10, 2]],
        [9, '7', [4, 8, 10, 1]],
        [2, 'm7', [3, 7, 10, 2]],
        [7, '7b9', [4, 7, 10, 1]],
        [0, 'maj7', [4, 7, 11, 2]],
      ];
      const chords: HCh[] = prog.map(([d, q, rh]) => ({ r: R(d), lh: tenth ? [0, q.startsWith('m') ? 15 : 16] : [0, q === 'maj7' ? 11 : 10], rh, beats: 4, exact: true, more: MORE_Q[q] ?? [] }));
      return twoHand(s, chords, tenth ? t(`Ballad voicings in ${kn}: LH 10ths, RH four notes — I–vi–ii–V, iii–VI–ii–V–I`, `קולות בלדה ב־${kn}: דצימות ביד שמאל, ארבעה צלילים בימין — I–vi–ii–V, iii–VI–ii–V–I`) : t(`Ballad voicings in ${kn}: LH root and 7th or 10th, RH four notes — I–vi–ii–V, iii–VI–ii–V–I`, `קולות בלדה ב־${kn}: שורש וספטימה או דצימה ביד שמאל, ארבעה צלילים בימין — I–vi–ii–V, iii–VI–ii–V–I`), SIG[key], { lh: [36, 64], rh: [64, 84], rhAim: 76 });
    }
    case 'rh-reharm': {
      // Reharmonisation, two hands (LH root–7th, RH rootless): tritone subs, backdoor, passing diminished, ii–V inserted.
      const o = Math.min(3, Math.max(0, op));
      const progs: [number, string, number][][] = [
        [[0, 'maj7', 4], [4, 'm7', 2], [3, '7', 2], [2, 'm7', 2], [1, '7', 2], [0, 'maj7', 4]],
        [[0, 'maj7', 4], [5, 'm7', 2], [10, '7', 2], [0, 'maj7', 4], [2, 'm7', 2], [7, '7', 2], [0, 'maj7', 4]],
        [[0, 'maj7', 2], [1, 'dim7', 2], [2, 'm7', 2], [3, 'dim7', 2], [4, 'm7', 2], [9, '7', 2], [2, 'm7', 2], [7, '7', 2], [0, '6', 4]],
        [[0, 'maj7', 4], [4, 'hd7', 2], [9, '7', 2], [2, 'm7', 4], [9, 'm7', 2], [2, '7', 2], [2, 'm7', 2], [7, '7', 2], [0, 'maj7', 4]],
      ];
      const nm = [
        t(`tritone substitutes: ${keyName(key + 3)}7 for ${keyName(key + 9)}7, ${keyName(key + 1)}7 for ${keyName(key + 7)}7`, `תחליפי טריטון: ${keyName(key + 3)}7 במקום ${keyName(key + 9)}7, ${keyName(key + 1)}7 במקום ${keyName(key + 7)}7`),
        t(`the backdoor: iv7–♭VII7–I (${keyName(key + 5)}m7 ${keyName(key + 10)}7) against ii–V–I`, `הדלת האחורית: iv7–♭VII7–I (${keyName(key + 5)}m7 ${keyName(key + 10)}7) מול ii–V–I`),
        t('passing diminished chords: I – ♯I°7 – ii7 – ♯ii°7 – iii7', 'אקורדים מוקטנים עוברים: I – ♯I°7 – ii7 – ♯ii°7 – iii7'),
        t('a ii added before every dominant: I – iiø–V/ii – ii – ii–V/V – ii–V – I', 'ii לפני כל דומיננט: I – iiø–V/ii – ii – ii–V/V – ii–V – I'),
      ][o];
      const chords: HCh[] = progs[o].map(([d, q, b]) => ({ r: R(d), lh: LH_Q[q], rh: RH_Q[q], beats: b, exact: true, more: MORE_Q[q] }));
      return twoHand(s, chords, t(`Reharmonizing in ${kn}: ${nm.en}`, `הרמוניה מחודשת ב־${kn}: ${nm.he}`), SIG[key], { lh: [36, 59], rh: [60, 81], rhAim: 70 });
    }
    case 'rh-chains': {
      // Chains (two hands, LH root–7th, RH rootless): ii–Vs falling by whole steps into a new key (op 0), and the family
      // of dominants falling by half steps, each one the tritone substitute of the next one's V (op 1).
      const chains: [number, string, number][][] = [
        [[4, 'm7', 2], [9, '7', 2], [2, 'm7', 2], [7, '7', 2], [0, 'm7', 2], [5, '7', 2], [10, 'maj7', 4]],
        [[4, '7', 2], [3, '7', 2], [2, '7', 2], [1, '7', 2], [0, 'maj7', 4], [9, '7', 2], [8, '7', 2], [7, '7', 2], [6, '7', 2], [5, 'maj7', 4]],
      ];
      const c = chains[op === 1 ? 1 : 0];
      const chords: HCh[] = c.map(([d, q, b]) => ({ r: R(d), lh: LH_Q[q], rh: RH_Q[q], beats: b, exact: true, more: MORE_Q[q] }));
      const ttl =
        op === 1
          ? t(`Dominants a half step apart: ${keyName(key + 4)}7 ${keyName(key + 3)}7 ${keyName(key + 2)}7 ${keyName(key + 1)}7 → ${kn}, then on to ${keyName(key + 5)}`, `דומיננטות בהפרש חצי טון: ${keyName(key + 4)}7 ${keyName(key + 3)}7 ${keyName(key + 2)}7 ${keyName(key + 1)}7 → ${kn}, ואז הלאה ל־${keyName(key + 5)}`)
          : t(`ii–V chains falling by whole steps: ${keyName(key + 4)}m7 ${keyName(key + 9)}7 · ${keyName(key + 2)}m7 ${keyName(key + 7)}7 · ${kn}m7 ${keyName(key + 5)}7 → ${keyName(key + 10)}maj7`, `שרשראות ii–V יורדות בטונים: ${keyName(key + 4)}m7 ${keyName(key + 9)}7 · ${keyName(key + 2)}m7 ${keyName(key + 7)}7 · ${kn}m7 ${keyName(key + 5)}7 → ${keyName(key + 10)}maj7`);
      return twoHand(s, chords, ttl, SIG[key], { lh: [36, 59], rh: [60, 81], rhAim: 70 });
    }
    case 'rh-modal': {
      // Modal comping over a pedal (LH root and 5th). Op 0: three-note 4ths through the dorian scale on a comping
      // rhythm (1, the "and" of 2, 4). Op 1: triads of the mode over the pedal (♭III, IV, v, ii, ♭VII).
      const dor = [0, 2, 3, 5, 7, 9, 10];
      const ped = pitchIn(key, 36);
      const lh = [ped, ped + 7];
      const evs: ChordEv[] = [];
      if (op !== 1) {
        const base = pitchIn(key, 55);
        const ks = [
          [0, 1, 2],
          [3, 2, 1],
          [2, 3, 4],
          [3, 1, 0],
        ];
        ks.forEach((bar, bi) =>
          bar.forEach((k, i) => {
            const rh = [0, 3, 6].map((x) => degPitch(base, dor, k + x));
            const [b, d] = [
              [0, 1.5],
              [1.5, 1.5],
              [3, 1],
            ][i];
            evs.push(i === 0 ? evOf(bi * 4 + b, d, rh, lh) : evOf(bi * 4 + b, d, rh, [], [key, key + 7]));
          }),
        );
        const d = holdLH(chordDrill({ ...s, hands: 'RL' }, evs, title([t(`Modal comping in ${keyName(key, true)} dorian: 4ths over a pedal, on 1, the "and" of 2, and 4`, `ליווי מודאלי ב־${keyName(key, true)} דורי: קוורטות מעל פדל, ב-1, ב"וְ" של 2 וב-4`)], { ...s, hands: 'RL' }), 60, {}, SIG[mod(key + 10, 12)]));
        return d;
      }
      const tri: [number, boolean][] = [
        [3, true],
        [5, true],
        [7, false],
        [5, true],
        [3, true],
        [2, false],
        [10, true],
        [5, true],
      ];
      let prev: number[] | null = null;
      tri.forEach(([d, maj], i) => {
        const pcs = pcsAbove(key + d, maj ? [0, 4, 7] : [0, 3, 7]);
        const rh: number[] = prev ? voiceNear(pcs, prev, 57, 79) : voiceNear(pcs, null, 57, 79, undefined, 67);
        prev = rh;
        evs.push(i % 2 === 0 ? evOf(i * 2, 2, rh, lh) : evOf(i * 2, 2, rh, [], [key, key + 7]));
      });
      return holdLH(chordDrill({ ...s, hands: 'RL' }, evs, title([t(`Modal comping in ${keyName(key, true)} dorian: triads of the mode over a pedal`, `ליווי מודאלי ב־${keyName(key, true)} דורי: משולשים של המודוס מעל פדל`)], { ...s, hands: 'RL' }), 60, {}, SIG[mod(key + 10, 12)]));
    }
    case 'rh-solo': {
      // Solo piano: the LH keeps the bass, the RH the harmony — I–VI7–ii–V, iii–VI7–ii–V–I.
      const prog: [number, string, number][] = [
        [0, 'maj7', 4],
        [9, '7', 4],
        [2, 'm7', 4],
        [7, '7', 4],
        [4, 'm7', 4],
        [9, '7', 4],
        [2, 'm7', 2],
        [7, '7', 2],
        [0, '6', 4],
      ];
      const buf = new Buf();
      let beat = 0;
      let bass = pitchIn(key, 40);
      let prevG: number[] | null = null;
      let mel = 72;
      prog.forEach(([d, q, len], ci) => {
        const r = R(d);
        const ct = LINE_Q[q].ct;
        const nextR = ci + 1 < prog.length ? R(prog[ci + 1][0]) : r;
        if (op === 0) {
          // Walking LH in quarters (root, chord tones, a half step into the next root); RH guide tones on 1 and the "and" of 2.
          const root = nearestIn([r], bass, 36, 48);
          const walk: number[] = [root];
          for (let k = 1; k < len; k++) {
            if (k === len - 1) {
              const nr = nearestIn([nextR], walk[k - 1], 36, 48);
              walk.push(nr > walk[k - 1] ? nr - 1 : nr + 1);
            } else walk.push(root + ct[Math.min(k, 2)]);
          }
          walk.forEach((p, k) => buf.add(beat + k, 1, [{ pitch: p, hand: 'L' }]));
          bass = walk[walk.length - 1];
          const g = pcsAbove(r, LINE_Q[q].guide);
          const gv: number[] = prevG ? voiceNear(g, prevG, 57, 69) : voiceNear(g, null, 57, 69, undefined, 62);
          prevG = gv;
          const hits: [number, number][] = len === 4 ? [[0, 1.5], [1.5, 2.5]] : [[0, 2]];
          for (const [b, l] of hits) buf.add(beat + b, l, gv.map((p) => ({ pitch: p, hand: 'R' as Hand })));
        } else if (op === 1) {
          // LH 10ths on 1 and 3; RH a quarter-note line of chord tones (3-5-7-9 up, or 3 and 7).
          const root = pitchIn(r, 36);
          const ten = root + 12 + LINE_Q[q].guide[0];
          for (let b = 0; b < len; b += 2) buf.add(beat + b, 2, [{ pitch: root, hand: 'L' }, { pitch: ten, hand: 'L' }]);
          const g = LINE_Q[q].guide;
          const up = len === 4 ? [g[0], 7, g[1], 14] : [g[0], g[1]];
          let p = nearestIn([mod(r + up[0], 12)], mel, 66, 77);
          up.forEach((x, k) => {
            if (k > 0) {
              p++;
              while (mod(p - r - x, 12) !== 0) p++;
            }
            buf.add(beat + k, 1, [{ pitch: p, hand: 'R' }]);
          });
          mel = p - 7;
        } else {
          // A two-feel: LH root on 1, the 5th on 3; RH rootless chords on 2 and 4.
          const root = nearestIn([r], bass, 36, 47);
          bass = root;
          const g = pcsAbove(r, RH_Q[q].slice(0, 3));
          const gv: number[] = prevG ? voiceNear(g, prevG, 55, 70) : voiceNear(g, null, 55, 70, undefined, 62);
          prevG = gv;
          for (let b = 0; b < len; b += 2) {
            buf.add(beat + b, 1, [{ pitch: b === 0 ? root : root + 7, hand: 'L' }]);
            buf.add(beat + b + 1, 1, gv.map((p) => ({ pitch: p, hand: 'R' as Hand })));
          }
        }
        beat += len;
      });
      const nm = [t('walking left hand, guide tones on 1 and the "and" of 2', 'יד שמאל מהלכת, צלילים מנחים ב-1 וב"וְ" של 2'), t('left-hand 10ths, a right-hand line of chord tones', 'דצימות ביד שמאל, קו צלילי אקורד ביד ימין'), t('two-feel: bass on 1 and 3, chords on 2 and 4', 'בשניים: בס ב-1 וב-3, אקורדים ב-2 וב-4')][Math.min(2, op)];
      const sp: DrillSpec = { ...s, hands: 'RL', swing: true };
      return finish(sp, buf, title([t(`Solo piano in ${kn}, I–VI7–ii–V–iii–VI7–ii–V–I: ${nm.en}`, `פסנתר סולו ב־${kn}, I–VI7–ii–V–iii–VI7–ii–V–I: ${nm.he}`)], sp), { evenness: false, hands: true }, 80, 4, SIG[key]);
    }
    case 'rh-pedal': {
      // PIANO_JAZZ P2: upper structures over a pedal (LH root and 5th, held a bar). Op 0 lydian: the triads of the
      // lydian mode over the root — II (9, ♯11, 13), V (5, 7, 9), vii (7, 9, ♯11), iii (3, 5, 7). Op 1 sus
      // ("Maiden Voyage"-type colours): ♭VII (♭7, 9, 11), v (5, ♭7, 9), IV (11, 13, 1), ii (9, 11, 13) over the root,
      // then the same a minor 3rd up.
      const lyd = op !== 1;
      const tri: [number, number, boolean][] = lyd
        ? [[0, 7, true], [0, 2, true], [0, 11, false], [0, 2, true], [0, 4, false], [0, 2, true], [0, 7, true], [0, 2, true]]
        : [[0, 10, true], [0, 7, false], [0, 5, true], [0, 2, false], [3, 10, true], [3, 7, false], [3, 5, true], [3, 2, false]];
      const mode = lyd ? [0, 2, 4, 6, 7, 9, 11] : [0, 2, 5, 7, 9, 10];
      const evs: ChordEv[] = [];
      let prev: number[] | null = null;
      tri.forEach(([ped, d, maj], i) => {
        const root = mod(key + ped, 12);
        const lp = pitchIn(root, 36);
        const lh = [lp, lp + 7];
        const pcs = pcsAbove(root + d, maj ? [0, 4, 7] : [0, 3, 7]);
        const rh: number[] = prev ? voiceNear(pcs, prev, 60, 81) : voiceNear(pcs, null, 60, 81, undefined, 70);
        prev = rh;
        const more = pcsAbove(root, mode);
        evs.push(i % 2 === 0 ? evOf(i * 2, 2, rh, lh, more) : evOf(i * 2, 2, rh, [], [...more, root, root + 7]));
      });
      const sp: DrillSpec = { ...s, hands: 'RL' };
      const ttl = lyd
        ? t(`Upper structures over a ${kn} pedal, lydian: ${keyName(key + 7)}, ${keyName(key + 2)}, ${keyName(key + 11)}m, ${keyName(key + 4)}m over ${kn}`, `מבנים עליונים מעל פדל ${kn}, לידי: ${keyName(key + 7)}, ${keyName(key + 2)}, ${keyName(key + 11)}m, ${keyName(key + 4)}m מעל ${kn}`)
        : t(`Upper structures over a pedal, sus: ${keyName(key + 10)}, ${keyName(key + 7)}m, ${keyName(key + 5)}, ${keyName(key + 2)}m over ${kn}, then a minor 3rd up over ${keyName(key + 3)}`, `מבנים עליונים מעל פדל, סאס:${keyName(key + 10)}, ${keyName(key + 7)}m, ${keyName(key + 5)}, ${keyName(key + 2)}m מעל ${kn}, ואז טרצה קטנה למעלה מעל ${keyName(key + 3)}`);
      return holdLH(chordDrill(sp, evs, title([ttl], sp), 60, {}, SIG[lyd ? mod(key + 7, 12) : mod(key + 5, 12)]));
    }
    // ── HARMONY_3 (AUDIT-CONTENT-THEORY §ז.2 H-3, H-5): borrowed chords in comping, planing ──
    case 'rh-borrowed': {
      // Borrowed jazz colours (LH root–7th, RH rootless): op 0 ♭VImaj7–♭VII7–I and the backdoor ivm7–♭VII7–I; op 1 Tadd
      // Dameron's ending Imaj7 – ♭IIImaj7 ♭VImaj7 – ♭IImaj7 – Imaj7.
      const progs: [number, string, number][][] = [
        [[0, 'maj7', 4], [8, 'maj7', 2], [10, '7', 2], [0, 'maj7', 4], [5, 'm7', 2], [10, '7', 2], [0, 'maj7', 4]],
        [[0, 'maj7', 4], [3, 'maj7', 2], [8, 'maj7', 2], [1, 'maj7', 4], [0, 'maj7', 4]],
      ];
      const o = op === 1 ? 1 : 0;
      const chords: HCh[] = progs[o].map(([d, q, b]) => ({ r: R(d), lh: LH_Q[q], rh: RH_Q[q], beats: b, exact: true, more: MORE_Q[q] }));
      const nm = o === 1
        ? t(`Tadd Dameron's ending in ${kn}: ${kn}maj7 – ${keyName(key + 3)}maj7 ${keyName(key + 8)}maj7 – ${keyName(key + 1)}maj7 – ${kn}maj7`, `הסיום של טאד דמרון ב־${kn}: ${kn}maj7 – ${keyName(key + 3)}maj7 ${keyName(key + 8)}maj7 – ${keyName(key + 1)}maj7 – ${kn}maj7`)
        : t(`Borrowed colors in ${kn}: ♭VImaj7–♭VII7–I (${keyName(key + 8)}maj7 ${keyName(key + 10)}7), then the backdoor ivm7–♭VII7–I (${keyName(key + 5)}m7 ${keyName(key + 10)}7)`, `צבעים שאולים ב־${kn}: ♭VImaj7–♭VII7–I (${keyName(key + 8)}maj7 ${keyName(key + 10)}7), ואז הדלת האחורית ivm7–♭VII7–I (${keyName(key + 5)}m7 ${keyName(key + 10)}7)`);
      return twoHand(s, chords, nm, SIG[key], { lh: [36, 59], rh: [60, 81], rhAim: 70 });
    }
    case 'rh-planing': {
      // Planing: one exact shape moved in parallel, the LH on the root. Op 0: the So What voicing (three 4ths and a
      // major 3rd) on the 2nd and 1st degrees of a dorian key, then the same a half step up. Op 1: constant structure —
      // a rootless maj9 (3 5 7 9) on roots a minor 3rd apart.
      const so = op !== 1;
      const iv = so ? [0, 5, 10, 15, 19] : [4, 7, 11, 14];
      const roots = so ? [2, 0, 2, 0, 3, 1, 3, 1, 2, 0] : [0, 3, 6, 9, 0];
      const evs: ChordEv[] = roots.map((d, i) => {
        const r = mod(key + d, 12);
        const base = so ? pitchIn(r, 50) : pitchIn(r, 48);
        const rh = iv.map((x) => base + x);
        const lh = [pitchIn(r, 36)];
        return evOf(i * 2, i === roots.length - 1 ? 4 : 2, rh, lh);
      });
      const sp: DrillSpec = { ...s, hands: 'RL' };
      const ttl = so
        ? t(`Planing the So What voicing in ${kn} dorian: on ${keyName(key + 2)} and ${kn}, then a half step up`, `פליינינג של קול So What ב־${kn} דורי: על ${keyName(key + 2)} ועל ${kn}, ואז חצי טון למעלה`)
        : t(`Constant structure: a rootless maj9 on ${kn}, ${keyName(key + 3)}, ${keyName(key + 6)}, ${keyName(key + 9)}`, `מבנה קבוע: maj9 בלי שורש על ${kn}, ${keyName(key + 3)}, ${keyName(key + 6)}, ${keyName(key + 9)}`);
      return chordDrill(sp, evs, title([ttl], sp), 60, {}, SIG[so ? mod(key + 10, 12) : key]);
    }
  }
  throw new Error(`Unknown k-reharm kind: ${s.kind}`);
}

/** accomp 18 (PIANO_JAZZ P2): the stride charts with a written RH melody — chart, LH stride. */
export const STRIDE_MELODY: [string, ChartVoicing][] = [
  ['lv:turnaround', 'stride-tenth'],
  ['std:a-train', 'stride-octave'],
  ['lv:blues', 'stride-single'],
];
/**
 * Stride with a right-hand melody (accomp 18): the stride LH of the chart and a measured RH line above it — a guide
 * tone (3rd or 7th) of the chord on beats 1 and 3, a half note each, each the nearer one to the last (voice leading),
 * between F4 and G5. Before, accomp 16 left the RH free (not measured).
 */
function genStrideMelody(s: DrillSpec): Drill {
  const [ref, voicing] = STRIDE_MELODY[opOf(s, STRIDE_MELODY.length - 1)];
  const kind = chartKind(ref, voicing, 'whole', 'comp');
  const d = chartDrillData(kind, s.key);
  if (!d) throw new Error(`Unknown stride chart: ${ref}`);
  const parsed = parseChart(d.text, d.meter);
  const chordAt = (beat: number) => {
    let cur = parsed.chords[0];
    for (const c of parsed.chords) if (c.bar * d.meter + c.at <= beat + 1e-6) cur = c;
    return cur;
  };
  let mel = 72;
  const evs: ChordEv[] = d.evs.map((e) => ({ beat: e.beat, dur: e.dur, notes: [...e.notes], required: [...e.required], allowed: [...e.allowed], ...(e.chord ? { chord: e.chord } : {}) }));
  for (const e of evs) {
    if (mod(e.beat, 2) > 1e-6 || !e.notes.some((n) => n.hand === 'L')) continue;
    const c = chordAt(e.beat);
    const R = roles(c);
    const guide = [mod(c.root + R.third, 12), mod(c.root + R.seventh, 12)];
    mel = nearestIn(guide, mel, 65, 79, mel);
    // the RH guide-tone melody is the engine's ctx.melody (SPEC-VOICING-ENGINE §3): played, so required; a stride
    // note against it is named as a clash (Q6)
    e.notes.push({ pitch: mel, hand: 'R', accent: true });
    e.melody = [mel];
  }
  const sp: DrillSpec = { ...s, hands: 'RL', swing: s.swing ?? true };
  const ttl = t(`${d.title.en} · RH melody: guide tones on 1 and 3`, `${d.title.he} · מנגינה ביד ימין: צלילים מנחים ב-1 וב-3`);
  const drill = chordDrill(sp, evs, ttl, d.startBpm, {}, 'C', d.meter);
  // The RH half notes sound through beats 1–2 and 3–4 (the LH stride keeps its quarters).
  const notes = drill.notes.map((n) => (n.hand === 'R' ? { ...n, dur: 2 } : n));
  return { ...drill, notes, tonic: d.tonic, chart: d.text.split(' | ') };
}

// ───────────────────────────── k-theory: theory you play (THEORY_PLAY, TP-1…TP-4) ─────────────────────────────
// Pentatonic superimposition and triad-pair lines over a vamp (the band comps the chart), upper structures over maj7,
// m7 and 7 in two hands, natural vs altered colours on the V, the triad pairs in inversions, line clichés and a
// reharmonised melody. The music comes from ../theoryPlay.ts; lines are written out (graded note for note), chords
// graded by pitch classes (any voicing of the written notes passes).

const TP_SYM: Record<string, string> = { maj7: 'maj7', m7: 'm7', '7': '7', '7alt': '7alt', '7♯11': '7#11', 'maj7♯11': 'maj7#11', 'maj7♯5': 'maj7#5' };
/** A vamp chart of `bars` bars on one chord symbol. */
const vamp = (key: number, symb: string, bars: number): string[] => Array.from({ length: bars }, () => keyName(key) + (TP_SYM[symb] ?? symb));
/** Lines over a vamp: written, swung 8ths, the band comping the chart. */
function overVamp(d: Drill, chart: string[]): Drill {
  return { ...d, chart, band: { style: 'swing', bass: true }, drums: { groove: 'swing' } };
}
const TP_PENT_OPS: PentId[] = ['inside-maj', 'lydian', 'dorian', 'altered'];
const TP_PAIR_OPS: PairId[] = ['dorian', 'lydian', 'altered', 'lydian-dom', 'mixolydian'];

/** The 24 orders of 1-2-3-5 (digital patterns), from 1-2-3-5 to 5-3-2-1, grouped by their first note. */
const DIGITAL_ORDERS: number[][] = (() => {
  const out: number[][] = [];
  const go = (pre: number[], rest: number[]): void => {
    if (!rest.length) out.push(pre);
    else rest.forEach((d, i) => go([...pre, d], [...rest.slice(0, i), ...rest.slice(i + 1)]));
  };
  go([], [1, 2, 3, 5]);
  return out;
})();

function genTheoryPlay(s: DrillSpec): Drill {
  const key = mod(s.key, 12);
  const kn = keyName(key);
  const op = s.option ?? 0;
  const sw: DrillSpec = { ...s, swing: true };
  switch (s.kind) {
    case 'tp-pent': {
      // A pentatonic over a one-chord vamp, in 4-note groups up two octaves (8ths), the top note held.
      const p = pentById(TP_PENT_OPS[Math.min(TP_PENT_OPS.length - 1, op)]);
      const pcs = pentNotes(p, key);
      const ms = pentGroups(pcs, pitchIn(key, 57), 7);
      const line = eighths(ms.slice(0, -1)).concat([{ p: ms[ms.length - 1], beat: (ms.length - 1) / 2, dur: 2, ct: undefined }]);
      const pn = pentName(p, key, (x) => keyName(x));
      const pnHe = pentName(p, key, (x) => keyName(x), true);
      const ttl = title([t(`${pn} over ${kn}${p.chord}: ${p.colour.en}`, `${pnHe} מעל ${kn}${p.chord}: ${p.colour.he}`)], sw);
      return overVamp(lineDrill(sw, line, ttl, {}, SIG[key], 80), vamp(key, p.chord, Math.ceil(line[line.length - 1].beat / 4 + 0.5)));
    }
    case 'tp-ust': {
      // Upper structures in two hands (LH 3rd and 7th, voice-led; RH a triad): op 0 over a maj7 vamp (V, II, vii, II),
      // op 1 over a m7 vamp (IV, ♭VII), op 2 through ii–V–I with natural colours (IV / II / II), op 3 altered (♭VII / ♭VI / V).
      const tri = (u: Ust) => [u.t, u.t + (u.minor ? 3 : 4), u.t + 7];
      const U = (id: UstId) => ustById(id);
      const guide: Record<'maj7' | '7' | 'm7', number[]> = { maj7: [4, 11], '7': [4, 10], m7: [3, 10] };
      const mk = (d: number, u: Ust, beats: number): HCh => ({ r: mod(key + d, 12), lh: guide[u.q], rh: tri(u), beats, more: [0, 7] });
      let chords: HCh[];
      let nm: T2;
      let chart: string[];
      if (op === 0) {
        chords = (['v-maj', 'ii-maj', 'vii-maj', 'ii-maj'] as UstId[]).map((id) => mk(0, U(id), 4));
        const four = `${keyName(key + 7)}, ${keyName(key + 2)}, ${keyName(key + 11)}m, ${keyName(key + 2)}`;
        nm = t(`over ${kn}maj7: ${four} (maj9, maj13♯11, maj9♯11)`, `מעל ${kn}maj7: ${four} (maj9, maj13♯11, maj9♯11)`);
        chart = vamp(key, 'maj7', 4);
      } else if (op === 1) {
        chords = (['iv-min', 'bvii-min', 'iv-min', 'bvii-min'] as UstId[]).map((id) => mk(0, U(id), 4));
        nm = t(`over ${kn}m7: ${keyName(key + 5)} and ${keyName(key + 10)} (m13, m11)`, `מעל ${kn}m7: ${keyName(key + 5)} ו־${keyName(key + 10)} (m13, m11)`);
        chart = vamp(key, 'm7', 4);
      } else {
        const alt = op === 3;
        const ii = mk(2, U(alt ? 'bvii-min' : 'iv-min'), 4);
        const v = mk(7, U(alt ? 'bvi-dom' : 'ii-dom'), 4);
        const I = mk(0, U(alt ? 'v-maj' : 'ii-maj'), 8);
        chords = [ii, v, I];
        nm = alt
          ? t(`ii–V–I in ${kn}: ${keyName(key + 0)} over ${keyName(key + 2)}m7, ${keyName(key + 3)} over ${keyName(key + 7)}7 (♯9 ♭13), ${keyName(key + 7)} over ${kn}maj7`, `ii–V–I ב־${kn}: ${keyName(key)} מעל ${keyName(key + 2)}m7, ${keyName(key + 3)} מעל ${keyName(key + 7)}7 (♯9 ♭13), ${keyName(key + 7)} מעל ${kn}maj7`)
          : t(`ii–V–I in ${kn}: ${keyName(key + 7)} over ${keyName(key + 2)}m7, ${keyName(key + 9)} over ${keyName(key + 7)}7 (13♯11), ${keyName(key + 2)} over ${kn}maj7 (♯11)`, `ii–V–I ב־${kn}: ${keyName(key + 7)} מעל ${keyName(key + 2)}m7, ${keyName(key + 9)} מעל ${keyName(key + 7)}7 (13♯11), ${keyName(key + 2)} מעל ${kn}maj7 (♯11)`);
        chart = [`${keyName(key + 2)}m7`, `${keyName(key + 7)}7`, `${kn}maj7`, `${kn}maj7`];
      }
      const d = twoHand(s, chords, t(`Upper structures ${nm.en}`, `מבנים עליונים ${nm.he}`), SIG[key], { lh: [50, 62], rh: [63, 84], rhAim: 72 });
      return { ...d, chart };
    }
    case 'tp-domcol': {
      // The V's colour changes halfway: natural or lydian dominant, then altered, resolving to I. LH 3rd and 7th.
      const pairs: [UstId, UstId, string, string][] = [
        ['ii-dom', 'bvi-dom', '13♯11 → 7♯9♭13', 'לידי דומיננטי → אלטרד'],
        ['vm-dom', 'bv-dom', '9 → 7♭9♯11', 'טבעי → ♭9♯11'],
        ['vi-dom', 'biii-dom', '13♭9 → 7♯9', '13♭9 → 7♯9'],
      ];
      const [a, b, en, he] = pairs[Math.min(2, op)];
      const tri = (u: Ust) => [u.t, u.t + (u.minor ? 3 : 4), u.t + 7];
      const ii: HCh = { r: mod(key + 2, 12), lh: [3, 10], rh: [7, 14, 17], beats: 4, more: MORE_Q.m7 };
      const v1: HCh = { r: mod(key + 7, 12), lh: [4, 10], rh: tri(ustById(a)), beats: 2, more: [0, 7] };
      const v2: HCh = { r: mod(key + 7, 12), lh: [4, 10], rh: tri(ustById(b)), beats: 2, more: [0] };
      const I: HCh = { r: key, lh: [4, 11], rh: [7, 11, 14], beats: 4, more: MORE_Q.maj7 };
      const d = twoHand(s, [ii, v1, v2, I, ii, v1, v2, I], t(`The V's color in ${kn}: ${keyName(key + 7)}${en}`, `הצבע של ה־V ב־${kn}: ${keyName(key + 7)} ${he} (${en})`), SIG[key], { lh: [50, 62], rh: [63, 84], rhAim: 72 });
      return { ...d, chart: [`${keyName(key + 2)}m7`, `${keyName(key + 7)}7`, `${kn}maj7`, `${keyName(key + 2)}m7`, `${keyName(key + 7)}7`, `${kn}maj7`] };
    }
    case 'tp-pairs': {
      // A triad pair in inversions, quarter-note chords: A, B, A 1st inv, B 1st inv, A 2nd inv, B 2nd inv, A, B an
      // octave up — then back down.
      const p = pairById(TP_PAIR_OPS[Math.min(TP_PAIR_OPS.length - 1, op)]);
      const [a, b] = pairTriads(p, key);
      const evs: ChordEv[] = [];
      const up: number[][] = [];
      let floor = pitchIn(key + p.a[0], 57);
      for (let i = 0; i < 8; i++) {
        const tri = i % 2 === 0 ? a : b;
        const inv = Math.floor(i / 2) % 3;
        const v = upFrom([...tri.slice(inv), ...tri.slice(0, inv)], floor);
        up.push(v);
        if (i % 2 === 1) floor = up[i - 1][0] + 1;
      }
      const seq = [...up, ...up.slice(0, -1).reverse()];
      seq.forEach((v, i) => evs.push(evOf(i, i === seq.length - 1 ? 2 : 1, v)));
      const nm = pairName(p, key, (x) => keyName(x));
      const sp: DrillSpec = { ...s, hands: 'R' };
      const d = chordDrill(sp, evs, title([t(`Triad pair ${nm} over ${kn}${p.chord} (${p.colour.en}): inversions up and down`, `זוג משולשים ${nm} מעל ${kn}${p.chord} (${p.colour.he}): היפוכים למעלה ולמטה`)], sp), 60, {}, SIG[key]);
      return { ...d, chart: vamp(key, p.chord, Math.ceil(d.beats / 4)) };
    }
    case 'tp-cliche': {
      // Op 0: the minor line cliché (i – i(maj7) – i7 – i6, the line falling under ♭3 and 5); op 1: the major one
      // (I – I+ – I6 – I7, the 5th rising). Op 2: a melody reharmonised (I – ♯I°7 – ii7 – ♭II7 – I, the melody on top);
      // op 3: the backdoor under the melody (I – iv7 – ♭VII7 – I). LH the root (op 0–1) or the chord's root.
      const evs: ChordEv[] = [];
      let chart: string[];
      let nm: T2;
      if (op <= 1) {
        const minor = op === 0;
        const lc = LINE_CLICHE[minor ? 'minor' : 'major'];
        const base = pitchIn(key, minor ? 57 : 50);
        const lh = [pitchIn(key, 36)];
        for (let rep = 0; rep < 2; rep++)
          lc.line.forEach((x, i) => {
            const lineP = minor ? base + 12 - (12 - x) % 12 : base + x;
            // Above the moving line: ♭3 and 5 (minor) or root and 3rd (major), held.
            const [x1, x2] = minor ? [3, 7] : [0, 4];
            const n1 = pitchIn(key + x1, lineP + 1);
            const rh = [lineP, n1, pitchIn(key + x2, n1 + 1)];
            evs.push(evOf((rep * 4 + i) * 4, 4, rh, i === 0 ? lh : [], [key]));
          });
        chart = [...lc.syms, ...lc.syms].map((x) => kn + x);
        nm = minor ? t(`The minor line cliché in ${kn}m: ${chart.slice(0, 4).join(' – ')}`, `הליין קלישה במינור ב־${kn}m: ${chart.slice(0, 4).join(' – ')}`) : t(`The major line cliché in ${kn}: ${chart.slice(0, 4).join(' – ')}`, `הליין קלישה במז׳ור ב־${kn}: ${chart.slice(0, 4).join(' – ')}`);
        const sp: DrillSpec = { ...s, hands: 'RL' };
        return { ...holdLH(chordDrill(sp, evs, title([nm], sp), 60, {}, SIG[minor ? mod(key + 3, 12) : key])), chart };
      }
      const prog: [number, RQ, number][] =
        op === 2
          ? [[0, 'maj7', 4], [1, 'dim7', 4], [2, 'm7', 5], [1, '7', 5], [0, 'maj7', 4]]
          : [[0, 'maj7', 7], [5, 'm7', 8], [10, '7', 8], [0, 'maj7', 7]];
      prog.forEach(([d, q, mel], i) => {
        const r = mod(key + d, 12);
        const pcs = RQ_TONES[q].map((x) => mod(r + x, 12));
        const top = pitchIn(key + mel, 67);
        const rh = blockUnder(top, [...new Set([...pcs, mod(top, 12)])], 4);
        evs.push(evOf(i * 4, 4, rh, [pitchIn(r, 36)]));
      });
      chart = prog.map(([d, q]) => keyName(key + d) + RQ_SYM[q].replace('°7', 'dim7'));
      nm = op === 2 ? t(`A melody reharmonized in ${kn}: passing ${keyName(key + 1)}°7, tritone sub ${keyName(key + 1)}7, the melody on top`, `מנגינה בהרמוניה מחודשת ב־${kn}: ${keyName(key + 1)}°7 עובר, תחליף טריטון ${keyName(key + 1)}7, המנגינה למעלה`) : t(`The backdoor under a melody in ${kn}: ${keyName(key + 5)}m7 – ${keyName(key + 10)}7 – ${kn}maj7`, `הדלת האחורית מתחת למנגינה ב־${kn}: ${keyName(key + 5)}m7 – ${keyName(key + 10)}7 – ${kn}maj7`);
      const sp: DrillSpec = { ...s, hands: 'RL' };
      return { ...chordDrill(sp, evs, title([nm], sp), 60, {}, SIG[key]), chart };
    }
    case 'tp-pairline': {
      // A triad pair as a line over a vamp: A, B, A 1st inv, B 1st inv … in 8ths (3-note groups across the beat), 4 bars.
      const p = pairById(TP_PAIR_OPS[Math.min(TP_PAIR_OPS.length - 1, op)]);
      const [a, b] = pairTriads(p, key);
      const ms = pairLineUp(a, b, pitchIn(key + p.a[0], 55), 8);
      const line = eighths(ms.slice(0, -1)).concat([{ p: ms[ms.length - 1], beat: (ms.length - 1) / 2, dur: 2, ct: undefined }]);
      const nm = pairName(p, key, (x) => keyName(x));
      const ttl = title([t(`Triad-pair line ${nm} over ${kn}${p.chord} (${p.colour.en})`, `קו זוג משולשים ${nm} מעל ${kn}${p.chord} (${p.colour.he})`)], sw);
      return overVamp(lineDrill(sw, line, ttl, {}, SIG[key], 80), vamp(key, p.chord, Math.ceil(line[line.length - 1].beat / 4 + 0.5)));
    }
    case 'tp-digital': {
      // The 24 orders of 1-2-3-5 (Bergonzi, Inside Improvisation 1, Melodic Structures): the option picks the first note
      // (1, 2, 3 or 5) and its six orders, in close position above the root — over the major chord, then the minor (♭3).
      const first = [1, 2, 3, 5][Math.min(3, op)];
      const orders = DIGITAL_ORDERS.filter((o) => o[0] === first);
      const root = pitchIn(key, 60);
      const at = (d: number, minor: boolean) => root + (d === 1 ? 0 : d === 2 ? 2 : d === 3 ? (minor ? 3 : 4) : 7);
      const ms = [false, true].flatMap((mi) => orders.flatMap((o) => o.map((d) => ({ p: at(d, mi), ct: d !== 2 }))));
      const line = ms.map((m, i) => ({ p: m.p, beat: i / 2, dur: 0.5, ct: m.ct })).concat([{ p: root, beat: ms.length / 2, dur: 4, ct: true }]);
      const names = orders.map((o) => o.join('')).join(' ');
      const ttl = title([t(`1-2-3-5 orders from ${first}: ${names} · ${kn} then ${kn}m`, `סדרי 1-2-3-5 מ־${first}: ${names} · ${kn} ואז ${kn}m`)], s);
      const bars = Math.ceil(line[line.length - 1].beat / 4) + 1;
      return { ...lineDrill(s, line, ttl, {}, SIG[key], 60), chart: Array.from({ length: bars }, (_, b) => (b * 4 < ms.length / 4 ? kn : `${kn}m`)) };
    }
    case 'tp-digcycle':
    case 'tp-digcycle16': {
      // 1-2-3-5 round the cycle of 4ths (Bergonzi; the Aebersold cycle drills): a dominant 7th on each of the 12 roots
      // from the key, each cell starting from the root nearest the last note (option 1: up, then 5-3-2-1 down from the
      // 5th, alternating); two beats a chord in 8ths, or one beat a chord in 16ths. The key's root held at the end.
      const per = s.kind === 'tp-digcycle16' ? 1 : 2;
      const step = per / 4;
      const ms: { p: number; ct: boolean }[] = [];
      let last = pitchIn(key, 60);
      for (let i = 0; i < 12; i++) {
        const r = mod(key + 5 * i, 12);
        const down = op === 1 && i % 2 === 1;
        const cell = down ? [7, 4, 2, 0] : [0, 2, 4, 7];
        const start = down ? nearestIn([mod(r + 7, 12)], last, 62, 79) : nearestIn([r], last, 55, 72);
        const base = down ? start - 7 : start;
        for (const c of cell) ms.push({ p: base + c, ct: c !== 2 });
        last = ms[ms.length - 1].p;
      }
      const end = nearestIn([key], last, 55, 72);
      const line = ms.map((m, i) => ({ p: m.p, beat: i * step, dur: step, ct: m.ct })).concat([{ p: end, beat: 12 * per, dur: 4, ct: true }]);
      const how = op === 1 ? t('up, then 5-3-2-1 down', 'עולה, ואז 5-3-2-1 יורד') : t('1-2-3-5 up', '1-2-3-5 עולה');
      const pace = per === 2 ? t('two beats a chord', 'שתי פעמות לאקורד') : t('a chord a beat', 'אקורד בכל פעמה');
      const ttl = title([t(`Round the cycle of 4ths from ${kn}7: ${how.en}, ${pace.en}`, `לאורך מעגל הקוורטות מ־${kn}7: ${how.he}, ${pace.he}`)], s);
      const perBar = 4 / per;
      const chart = Array.from({ length: Math.ceil((12 * per) / 4) }, (_, b) => Array.from({ length: perBar }, (_, j) => `${keyName(key + 5 * (b * perBar + j))}7`).join('  ')).concat([`${kn}7`]);
      return { ...lineDrill(s, line, ttl, {}, SIG[key], 60), chart };
    }
    case 'tp-iivi': {
      // ii–V–I in lines: the dorian pentatonic over ii (a minor pentatonic a step up), the altered triad pair over V
      // (♭V + ♭VI major), the lydian pentatonic over I (major pentatonic a step up), 8ths, the last note held.
      const iiR = mod(key + 2, 12);
      const vR = mod(key + 7, 12);
      const bar1 = pentGroups(pentNotes(pentById('dorian'), iiR), pitchIn(iiR + 2, 62), 2).slice(0, 8);
      const [a, b] = pairTriads(pairById('altered'), vR);
      const bar2 = pairLineUp(a, b, bar1[bar1.length - 1] - 2, 3).slice(0, 8);
      const bar3 = pentGroups(pentNotes(pentById('lydian'), key), bar2[bar2.length - 1] - 3, 2).slice(0, 8);
      const last = nearestIn([mod(key + 4, 12)], bar3[bar3.length - 1], 60, 86);
      const ms = [...bar1, ...bar2, ...bar3];
      const line = eighths(ms).map((n) => ({ ...n, dur: 0.5 })).concat([{ p: last, beat: 12, dur: 4, ct: undefined }]);
      const ttl = title([t(`ii–V–I in ${kn}: ${keyName(iiR + 2)} minor pentatonic, the ${keyName(vR + 6)} + ${keyName(vR + 8)} pair, ${keyName(key + 2)} major pentatonic`, `ii–V–I ב־${kn}: ${keyName(iiR + 2)} מינור פנטטוני, הזוג ${keyName(vR + 6)} + ${keyName(vR + 8)}, ‏${keyName(key + 2)} מז׳ור פנטטוני`)], sw);
      return overVamp(lineDrill(sw, line, ttl, {}, SIG[key], 80), [`${keyName(iiR)}m7`, `${keyName(vR)}7alt`, `${kn}maj7#11`, `${kn}maj7#11`]);
    }
  }
  throw new Error(`Unknown k-theory kind: ${s.kind}`);
}

/**
 * MEASUREMENT-AUDIT G4: families where note lengths matter (reading, the classical pieces, Alberti and pop left hands)
 * grade long notes held and releases at rests (MIDI; touch.ts).
 */
const LENGTH_KINDS = new Set(['reading', 'alberti', 'melody-alberti', 'pop-lh']);

/**
 * The style generators whose comping is re-placed by the shared voice-leading pass (voicePlan.leadNotes): each chord
 * keeps its notes, the voices move to the nearest octave. Leap drills (stride, walking left hands, positions / forms
 * drills, block-chord melody) are not in the list; voicings whose shape is the content (drop 2 / 3, quartal, upper
 * structures, two-hand) move only as a whole; the melody on top never moves.
 */
const LEAD_FAMILIES = new Set(['k-tune', 'k-gig', 'k-reharm', 'k-tex', 'k-brazil', 'k-comp', 'k-ctx', 'k-bebop', 'k-vocab', 'k-impro', 'k-theory', 'k-indep', 'k-lh']);
/** Single kinds of other families led by the same pass (their family holds ear / reading kinds whose voicing is the
 * answer, so the family as a whole stays out). */
const LEAD_KINDS = new Set(['k-ear:harmonise', 'k-ear:prog-secinv', 'k-ear:prog-blues', 'k-ear:prog-subs', 'k-ear:prog-altered', 'k-pedal:kped-half',
  'k-solo:sl-duo', 'k-gospel:gs-1625', 'k-gospel:gs-trit', 'k-organ:org-stab', 'k-organ:org-texture', 'k-organ:org-walk', 'k-organ:org-inner',
  'k-ctone:ct-phrase', 'k-ctone:ct-tens', 'voicings:one-minute', 'k-harrisline:hl-upbeat', 'k-tpair:tpk-comp', 'k-tpair:tpk-spread', 'k-sixdim:sd-form', 'k-sixdim:sd-forms']);
/** Kinds whose right hand's shape is the content (a Harris drop 2, a triad, the 3–5 dyad): only the LH is led. */
const LEAD_LH_ONLY = new Set(['k-tpair:tpk-comp', 'k-sixdim:sd-form', 'k-sixdim:sd-forms']);
/** Kinds left as written: the gig's head is k-tune's head note for note (gigDrills.test), planing keeps one shape.
 * (k-solo is out: its comping hand plays under the free improvising range, graded by pitch zone.) */
const LEAD_SKIP = new Set(['k-gig:gg-tune', 'k-reharm:rh-planing']);
/** Families whose right hand only comps (no melody on top): its top voice may move too. */
const RH_FREE = new Set(['k-brazil', 'k-indep', 'k-ear:harmonise', 'k-theory:tp-cliche', 'k-theory:tp-domcol', 'k-theory:tp-ust', 'k-reharm:rh-approach', 'k-reharm:rh-slip', 'k-reharm:rh-solo', 'k-reharm:rh-reharm', 'k-reharm:rh-chains', 'k-reharm:rh-minor', 'k-reharm:rh-borrowed', 'k-reharm:rh-altered',
  'k-gospel:gs-1625', 'k-gospel:gs-trit', 'k-organ:org-stab', 'k-organ:org-texture', 'k-organ:org-walk', 'k-organ:org-inner', 'k-gig:gg-b2h', 'k-gig:gg-intro', 'k-ctx:cx-ballad', 'k-reharm:rh-ballad', 'k-ear:prog-secinv', 'k-ear:prog-blues', 'k-ear:prog-subs', 'k-ear:prog-altered', 'k-pedal:kped-half']);
/**
 * The shared no-doubling pass (voicePlan.dedupeNotes, owner 2026-12-07: no pitch class twice in one jazz voicing), by
 * `family:kind`: the hand whose shape is the content keeps its notes, the other hand's copy goes (never the bass, never
 * the top note). Runs before the voice-leading pass.
 */
const DEDUP: Record<string, import('./voicePlan').DedupeOpts> = {
  // the ballad two-hand voicing: LH root–10th (the texture), the RH rootless chord leaves out the 10th's copy
  // (no melody on top: the RH chord's top may go too)
  'k-gig:gg-b2h': { keep: 'L', top: false },
  'k-gig:gg-intro': { keep: 'L', top: false },
  'k-ctx:cx-ballad': { keep: 'L', top: false },
  'k-reharm:rh-ballad': { keep: 'L', top: false },
  // modal interchange 7th chords: the LH root–7th shell under a RH 3-5-7-9 — the RH copy of the 7th goes
  'k-reharm:rh-mi': { keep: 'L' },
  // a root under a rootless / 4-note voicing that holds the root (or the bass's 5th) again: the RH copy goes
  'k-ear:harmonise': { keep: 'L', top: false },
  'k-ear:prog-blues': { keep: 'L', top: false },
  'k-ear:prog-secinv': { keep: 'L', top: false },
  // ... under a melody on top (it stays)
  'k-reharm:rh-dev': { keep: 'L' },
  // bossa: the bass alternates root and 5th under one comping chord, so the chord leaves its 5th (the first tone a
  // jazz voicing omits) out for the whole bar, not only on the beats the bass takes it
  'k-brazil:bz-band': { keep: 'L', sustain: true, top: false },
  'k-brazil:bz-vary': { keep: 'L', sustain: true, top: false },
  'k-brazil:sb-ant': { keep: 'L', sustain: true, top: false },
  'k-brazil:sb-band': { keep: 'L', sustain: true, top: false },
  // the RH chord / triad is the content (a rootless voicing, a triad pair, an upper-structure triad): the LH's copy goes
  'k-reharm:rh-borrowed': { keep: 'R' },
  'k-reharm:rh-chains': { keep: 'R' },
  'k-reharm:rh-reharm': { keep: 'R', top: false },
  'k-tex:tx-juggle': { keep: 'R' },
  // ... over a rootless LH (the 3–7 shell): its copy goes even when it is the lowest note
  'k-reharm:rh-altered': { keep: 'R', bass: false },
  'k-reharm:rh-minor': { keep: 'R', bass: false },
  'k-theory:tp-domcol': { keep: 'R', bass: false },
  'k-theory:tp-ust': { keep: 'R', bass: false },
  'jazz:ust': { keep: 'R', bass: false },
};
/**
 * The pop / gospel tier rule as a shared pass (voicePlan.nineForDoubled, owner 2026-12-07): kinds that play plain
 * triads over a LH root or slash bass, every level of them above T2 (tests/voiceLeadingSweep.test.ts checks the tiers):
 * the RH's copy of the bass becomes the 9 (or the 6 over the 5th). `true` = the RH top note is a melody / a held voice
 * and stays. Runs before the no-doubling pass (which then finds only the 4-note voicings' doublings).
 */
const NINE: Record<string, boolean> = {
  'k-pedal:kped-half': false,
};
export const NINE_KINDS = new Set(Object.keys(NINE));
/**
 * The ballad shells alternate root–7th / root–10th by chord (voicePlan.guideShells, owner 2026-12-08), so the LH's top
 * voice steps; Harris's root–7th drills keep one shape (tagged in the sweep). The chart engine's open voicing (LH 1-7,
 * RH 3-5-9) alternates in every family it is used in (one engine).
 */
// (sd-form is not here: its LH dyad is the root under the drop-2's dropped voice, a voice of the shape)
const GUIDE_SHELLS = new Set(['k-bebop:bb-hands', 'k-ctx:cx-ballad', 'k-reharm:rh-ballad', 'k-tex:tx-juggle', 'k-tex:tx-repq', 'k-tex:tx-stop']);
// (rh-ballad op 0 is the LH-10ths drill by name: it keeps its 10ths)
const guideShellsOf = (s: DrillSpec): boolean => (GUIDE_SHELLS.has(`${s.family}:${s.kind}`) && !(s.kind === 'rh-ballad' && !s.option)) || /^chart~.*~open(~|$)/.test(s.kind);
/** The chord at a beat from a drill's own chart line (root, intervals), for the shared passes. */
function chordAtOf(d: Drill): ((beat: number) => { root: number; iv: number[] } | undefined) | undefined {
  if (!d.chart?.length) return undefined;
  try {
    const meter = d.meter || 4;
    const parsed = parseChart(d.chart.join(' | '), meter);
    const spans = spansOfChart(parsed, meter, Math.max(1, Math.ceil(d.beats / meter)));
    return (beat) => spans.find((x) => beat >= x.at - 1e-6 && beat < x.at + x.beats - 1e-6);
  } catch {
    return undefined;
  }
}
/** Kinds whose LH voicing has no bass (rootless, guide tones, drops...): each of its voices is led (as the sweep measures). */
const LEAD_NO_BASS = /rootless|guide|drop|quartal|upper|two-hand|close|sowhat|barron/;
const LEAD_WHOLE = /drop|quartal|sowhat|upper|two-hand|ust|barron|spread/;
function leadOf(s: DrillSpec): import('./voicePlan').LeadOpts | null {
  // Siskind's shared voicings are graded by their own spacing rules (voiceLead.classify 'shared'): left as built
  const fk = `${s.family}:${s.kind}`;
  // the chart engine's comping voicings (no melody on top): open / spread voice by voice, the upper-structure triad
  // whole over its LH shell, the 3-note shells voice by voice (the LH root free)
  if (s.family === 'voicings' && /^chart~.*~(open|upper|shell)(~|$)/.test(s.kind)) return /~upper(~|$)/.test(s.kind) ? { keepTop: false, wholeHands: ['R'] } : { keepTop: false };
  if ((!LEAD_FAMILIES.has(s.family) && !LEAD_KINDS.has(fk)) || LEAD_SKIP.has(fk) || /shared/.test(s.kind)) return null;
  // an upper-structure triad over a LH shell: the triad moves whole, the shell under it voice by voice
  // (Harris's upbeat comping: no melody on top — the RH's 3 and 5 take the nearer octave, a 3rd or a 6th apart)
  if (fk === 'k-harrisline:hl-upbeat') return { keepTop: false };
  // SPEC-LH-FOUNDATIONS S8 / C1: the grip is the content (compVoicings already picks the nearer of its two forms)
  if (fk === 'k-comp:cp-shell' || fk === 'k-comp:cp-2hand') return { keepTop: false, whole: true };
  // modal interchange: the RH only comps (graded by pitch class) unless the progression holds a tonic on top
  if (fk === 'k-reharm:rh-mi') return { keepTop: MI_PROGS[(s.option ?? 0) % MI_PROGS.length].top !== undefined };
  if (/ust/.test(s.kind)) return { keepTop: !RH_FREE.has(s.family) && !RH_FREE.has(fk), wholeHands: ['R'] };
  return { keepTop: !RH_FREE.has(s.family) && !RH_FREE.has(fk), whole: LEAD_WHOLE.test(s.kind), ...(LEAD_NO_BASS.test(s.kind) ? { noBass: true } : {}), ...(LEAD_LH_ONLY.has(fk) ? { hands: ['L' as const] } : {}), ...(s.family === 'k-tpair' ? { lhLo: 36 } : {}), ...(s.family === 'k-tune' && /^tn-(shell|melcomp|rhmel|ownmel)(~|$)/.test(s.kind) ? { lhLo: SHELL_ROOT_LO, lowLimits: true } : {}) };
}
// ───────────────────────────── SPEC-SCALE-SWITCHING: the switch rungs SW0–SW4 (P0) ─────────────────────────────

const SW_DEG_EN = ['the root', 'the 2nd', 'the 3rd', 'the 4th', 'the 5th', 'the 6th', 'the 7th'];
const SW_DEG_HE = ['מהשורש', 'מהדרגה השנייה', 'מהדרגה השלישית', 'מהדרגה הרביעית', 'מהדרגה החמישית', 'מהדרגה השישית', 'מהדרגה השביעית'];
const SW_PARTNER: PartnerKind[] = ['fifth-up', 'step', 'm3', 'tritone'];
const majName = (name: string): T2 => t(`${name} major`, `${name} מז׳ור`);
/** SW5 (`sw-par`, §2.1): the scale-type sequences on one root, each run twice; the modes by modeScales option. */
const SW_PAR: (keyof typeof MODE_OPT)[][] = [
  ['lydian', 'ionian', 'mixolydian'],
  ['ionian', 'mixolydian', 'dorian', 'harmonicMinor'],
  ['dorian', 'aeolian', 'phrygian'],
];
const SW_PAR_NAME: Record<string, T2> = {
  lydian: t('Lydian', 'לידי'),
  ionian: t('major', 'מז׳ור'),
  mixolydian: t('Mixolydian', 'מיקסולידי'),
  dorian: t('Dorian', 'דורי'),
  aeolian: t('Aeolian', 'איולי'),
  phrygian: t('Phrygian', 'פריגי'),
  harmonicMinor: t('harmonic minor', 'מינור הרמוני'),
};

export { hasDrawTable } from './switchLines';
/**
 * SPEC-SCALE-SWITCHING §4.2 the draw: the `vary` a take of this spec plays, element vyN mod N of the item's permutation
 * (seeded by its item id), the closed partner sides dropped. Undefined for kinds without a draw table.
 */
export function drawVary(spec: DrillSpec, vyN: number, open?: readonly ('up' | 'down')[]): number | undefined {
  const T = drawTable(spec);
  return T ? drawVaryFor(itemIdOf(spec), T, vyN, open) : undefined;
}
/**
 * The drill a take of `base` plays once its draw `vary` is known (§4.2): the same item generated with that draw — its
 * title, notes and switches all from the one drawing, so the title a player sees names the keys he plays. No draw (0 /
 * undefined) or a generator refusal keeps the base. Every screen that names or shows a take of a drawn item goes through
 * this one function (the take's staff, the run's header, the coach's lead), never the base drill's own title.
 */
export function withVary(base: Drill, vary: number | undefined): Drill {
  if (!vary) return base;
  try {
    return generate({ ...base.spec, vary });
  } catch {
    return base;
  }
}

/**
 * SPEC-SCALE-SWITCHING §2.1, §3, §4 (P0, piano): the switch rungs.
 * - `sw-degree` (SW0): the key's scale from degree n, an octave up (or down) and back.
 * - `sw-pair` (SW1 op 0, SW4 op 1–3): the anchor and a partner (op 0: a 5th up or down, by `vary`'s side; op 1–3: a
 *   step, a minor 3rd, a tritone above), 8 segments of 2 bars, 7 switches, the `next` rule.
 * - `sw-updown` (SW2): up 1 bar in one key, down 1 bar in the other (5th pairs), 8 segments, fixed directions.
 * - `sw-cycle` (SW3 op 0–1, SW4 op 2–3): all 12 keys round the cycle of 4ths (op 0, 2) or 5ths (op 1, 3), 2 bars each
 *   (op 0–1) or 1 bar (op 2–3), 11 switches.
 * - `sw-par` (SW5, P4): one root, the scale type changes every 2 bars (SW_PAR), each sequence twice: op 0 and op 2 6
 *   segments (5 switches), op 1 8 (7). Spelled one letter per degree (spellMode) from the one root name of the two
 *   (keyName, the minor-key name) with no double accidental and the fewest accidentals in the whole sequence.
 * - SW6 (P4): `sw-cycle` and `sw-pair` at `perBeat: 4`, 16ths over 4 octaves: base = pitchIn(anchor, 43), 48 semitones
 *   (genScale's 4-octave base), the LH an octave below (hands together, and alone): top ≤ 102, LH ≥ 31.
 * Range: 2 octaves from rhBase(anchor); LH alone 2 octaves lower; hands together in parallel, the LH an octave below.
 * Every segment of every form has a tell note (asserted here: a missing tell is a generator bug). `vary` picks the start
 * degree, direction and partner side (switchLines.ts drawTable); `sib` builds the diagnosis siblings.
 */
export function genSwitch(s: DrillSpec): Drill {
  if ((s.instrument ?? 'piano') !== 'piano') throw new Error('genSwitch: guitar and bass switch rungs come in P6 / P7');
  const key = mod(s.key, 12);
  const op = s.option ?? 0;
  const pb = s.perBeat ?? 2;
  if (pb !== 2 && !(pb === 4 && (s.kind === 'sw-cycle' || s.kind === 'sw-pair'))) throw new Error(`genSwitch: perBeat ${pb} on ${s.kind}`);
  const four = pb === 4;
  const unit = 1 / pb;
  const barN = 4 * pb;
  const e = varyEntry(s);
  const deg = e.deg ?? 1;
  const lo = four ? pitchIn(key, 43) : rhBase(key);
  const hi = lo + (four ? 48 : 24);
  let aName = keyName(key);
  /** One segment's scale: its tonic, name, pitch classes, spelling, display name; `ints` its intervals from the tonic. */
  type K = { pc: number; name: string; pcs: number[]; ints: number[]; spell: Record<number, string>; label: T2 };
  const keyOf = (pc: number, name: string): K => ({ pc, name, pcs: majorPcs(pc), ints: MAJOR_INTS, spell: majorSpell(name), label: majName(name) });
  let A = keyOf(key, aName);
  if (s.kind === 'sw-par') {
    if (op < 0 || op > 2) throw new Error(`genSwitch: sw-par op ${op}`);
    // the root name the whole sequence spells best from (no double accidental, the fewest accidentals; a tie: keyName)
    const cost = (nm: string) =>
      SW_PAR[op].reduce((c, md) => {
        const v = Object.values(modeCustom(key, MODE_OPT[md], nm).spell ?? {});
        return c + (v.some((x) => /𝄫|𝄪/.test(x)) ? 99 : v.filter((x) => x.length > 1).length);
      }, 0);
    const cands = [keyName(key), keyName(key, true)];
    aName = cands.reduce((b, x) => (cost(x) < cost(b) ? x : b), cands[0]);
    const md = SW_PAR[op][0];
    const c = modeCustom(key, MODE_OPT[md], aName);
    A = { pc: key, name: aName, pcs: c.ints.map((x) => mod(key + x, 12)), ints: c.ints, spell: c.spell!, label: t(`${aName} ${SW_PAR_NAME[md].en}`, `${aName} ${SW_PAR_NAME[md].he}`) };
  }
  const startPc = mod(key + A.ints[deg - 1], 12);
  const start = e.dir > 0 ? pitchIn(startPc, lo) : hi - mod(hi - startPc, 12);
  let keys: K[];
  let segLen = 0;
  let fixed = false;
  let ttl: T2;
  let sig = 'C';
  if (s.kind === 'sw-degree') {
    keys = [A];
    sig = SIG[key];
    ttl = t(`${aName} major from ${SW_DEG_EN[deg - 1]}, an octave ${e.dir > 0 ? 'up' : 'down'} and back`, `${aName} מז׳ור ${SW_DEG_HE[deg - 1]}, אוקטבה ${e.dir > 0 ? 'למעלה' : 'למטה'} וחזרה`);
  } else if (s.kind === 'sw-pair' || s.kind === 'sw-updown') {
    if (s.kind === 'sw-pair' && (op < 0 || op > 3)) throw new Error(`genSwitch: sw-pair op ${op}`);
    if (s.kind === 'sw-updown' && op !== 0) throw new Error(`genSwitch: sw-updown op ${op}`);
    const kind: PartnerKind = s.kind === 'sw-updown' || op === 0 ? (e.side === 'down' ? 'fifth-down' : 'fifth-up') : SW_PARTNER[op];
    const P = partnerOf(key, kind);
    const B = keyOf(P.pc, P.name);
    keys = Array.from({ length: 8 }, (_, i) => (i % 2 ? B : A));
    fixed = s.kind === 'sw-updown';
    segLen = (fixed ? 1 : 2) * barN;
    // SW0–SW2: the anchor's signature; the SW4 pairs and the cycles: none (every alteration written)
    if (fixed || op === 0) sig = SIG[key];
    ttl = fixed
      ? e.dir > 0
        ? t(`Up in ${aName} major, down in ${B.name} major`, `למעלה ב־${aName} מז׳ור, למטה ב־${B.name} מז׳ור`)
        : t(`Down in ${aName} major, up in ${B.name} major`, `למטה ב־${aName} מז׳ור, למעלה ב־${B.name} מז׳ור`)
      : t(`${aName} and ${B.name} major, switching every 2 bars`, `${aName} ו־${B.name} מז׳ור, מחליפים כל 2 תיבות`);
  } else if (s.kind === 'sw-par') {
    const seq = SW_PAR[op].map((md): K => {
      const c = modeCustom(key, MODE_OPT[md], aName);
      return { pc: key, name: aName, pcs: c.ints.map((x) => mod(key + x, 12)), ints: c.ints, spell: c.spell!, label: t(`${aName} ${SW_PAR_NAME[md].en}`, `${aName} ${SW_PAR_NAME[md].he}`) };
    });
    keys = [...seq, ...seq];
    segLen = 2 * barN;
    const list = (l: 'en' | 'he') => seq.map((k) => k.label[l]).join(', ');
    ttl = t(`One root, the scale changes every 2 bars: ${list('en')}`, `שורש אחד, הסולם מתחלף כל 2 תיבות: ${list('he')}`);
  } else if (s.kind === 'sw-cycle') {
    if (op < 0 || op > 3) throw new Error(`genSwitch: sw-cycle op ${op}`);
    const stepN = op % 2 === 0 ? 5 : 7;
    keys = Array.from({ length: 12 }, (_, i) => keyOf(mod(key + stepN * i, 12), keyName(key + stepN * i)));
    const bars = op < 2 ? 2 : 1;
    segLen = bars * barN;
    ttl = t(
      `All 12 major scales round the cycle of ${stepN === 5 ? '4ths' : '5ths'} from ${aName}, ${bars === 2 ? '2 bars' : '1 bar'} each`,
      `כל 12 הסולמות המז׳וריים במעגל ה${stepN === 5 ? 'קוורטות' : 'קווינטות'} מ־${aName}, ${bars === 2 ? '2 תיבות' : 'תיבה אחת'} לכל אחד`,
    );
  } else throw new Error(`genSwitch: unknown kind ${s.kind}`);

  // the line
  type Ln = { pitch: number; seg: number; dir: 1 | -1; bar?: true; tell?: true; edge?: true };
  let line: Ln[];
  let segs: Seg[];
  // the key each segment is played in (the siblings: the anchor or the partner throughout)
  const playKey = (i: number): K => (s.sib === 'stayA' ? A : s.sib === 'stayB' ? keys[1] : keys[i]);
  if (s.kind === 'sw-degree') {
    const R = inRange(A.pcs, lo, hi);
    const i0 = R.indexOf(start);
    const idx = [...Array.from({ length: 8 }, (_, i) => i0 + e.dir * i), ...Array.from({ length: 7 }, (_, i) => i0 + e.dir * (6 - i))];
    line = idx.map((i, n) => ({ pitch: R[i], seg: 0, dir: (n < 7 ? e.dir : -e.dir) as 1 | -1 }));
    segs = [{ pcs: A.pcs, spell: A.spell, notes: line.length }];
  } else {
    segs = keys.map((_, i) => {
      const g: Seg = { pcs: playKey(i).pcs, spell: playKey(i).spell, notes: segLen };
      if (fixed) g.dir = (i % 2 ? -e.dir : e.dir) as 1 | -1;
      if (s.sib === 'restart' && i > 0) g.restart = keys[i].pc;
      return g;
    });
    let p0 = start;
    if (s.sib === 'stayB' && !keys[1].pcs.includes(mod(start, 12))) p0 = run(start, e.dir, keys[1].pcs, 1, lo, hi)[0];
    line = switchLine(segs, { pitch: p0, dir: e.dir }, () => [lo, hi], 'next', { tells: !s.sib });
    if (!s.sib)
      for (let i = 1; i < segs.length; i++)
        if (!sameSet(segs[i].pcs, segs[i - 1].pcs) && !line.some((n) => n.seg === i && n.tell)) throw new Error(`genSwitch: segment ${i} of ${itemIdOf(s)} vary ${s.vary ?? 0} has no tell note`);
  }

  // the notes: parallel hands, the segment's scale row for fingering (help only)
  const hands: Hand[] = s.hands === 'RL' ? ['R', 'L'] : [s.hands];
  const shift = (h: Hand) => (h === 'R' ? 0 : s.hands === 'RL' || four ? -12 : -24);
  const steps: Step[] = line.map((n) => {
    const K0 = playKey(n.seg);
    const tonic = K0.pc;
    // the major scale's fingering row (help only); the modes of SW5 carry none
    const row = K0.ints === MAJOR_INTS ? fingRowFor('major', tonic) : undefined;
    const k = MAJOR_INTS.indexOf(mod(n.pitch - tonic, 12));
    return hands.map((h) => ({ pitch: n.pitch + shift(h), hand: h, finger: row && k >= 0 ? scaleFinger(row, h, k, Number.NaN, Number.NaN) : undefined }));
  });
  const buf = new Buf();
  buf.steps(steps, unit, undefined, s.dynamics, 0, s.kind === 'sw-degree' ? 1 : unit);
  const d = finish(s, buf, title([ttl], s), goalOf(s, true), bpmFor(2.0, pb), 4, sig);
  // the marks: the bar note, the tell, and the note after the tell in the same segment
  const role = new Map<number, 'bar' | 'tell' | 'tell2'>();
  line.forEach((n, i) => {
    if (n.bar) role.set(i, 'bar');
    if (n.tell) {
      role.set(i, 'tell');
      if (line[i + 1]?.seg === n.seg) role.set(i + 1, 'tell2');
    }
  });
  for (const nt of d.notes) {
    const i = Math.round(nt.beat * pb);
    const ln = line[i];
    nt.spell = segs[ln.seg].spell[mod(nt.pitch, 12)];
    const r = role.get(i);
    if (r) nt.sw = { j: ln.seg - 1, role: r };
  }
  d.switches = [];
  for (let sg = 1; sg < segs.length; sg++) {
    const i0 = line.findIndex((n) => n.seg === sg);
    const bn = line[i0];
    const tl = line.findIndex((n) => n.seg === sg && n.tell);
    const from = playKey(sg - 1);
    const to = playKey(sg);
    const sw: DrillSwitch = {
      j: sg - 1,
      kind: sameSet(segs[sg].pcs, segs[sg - 1].pcs) ? 'change' : 'switch',
      beat: r6(i0 * unit),
      bar: Math.floor(r6(i0 * unit) / 4),
      from: { pcs: [...from.pcs].sort((a, b) => a - b), name: from.label },
      to: { pcs: [...to.pcs].sort((a, b) => a - b), name: to.label, tonic: to.pc },
      dir: bn.dir,
      rule: 'next',
    };
    if (tl >= 0) sw.tellBeat = r6(tl * unit);
    // P1 (§5.2): the stay line from the tell on, where it differs from the written line (the measure's stayed / late)
    if (tl >= 0 && !s.sib) {
      const st = stayLine(segs, { pitch: line[0].pitch, dir: e.dir }, () => [lo, hi], 'next', sg);
      const diff: { beat: number; d: number }[] = [];
      for (let i = tl; i < line.length && line[i].seg === sg; i++) if (st[i].pitch !== line[i].pitch) diff.push({ beat: r6(i * unit), d: st[i].pitch - line[i].pitch });
      if (diff.length) sw.stay = diff;
    }
    if (bn.edge) sw.edge = true;
    if (s.kind === 'sw-cycle' && ((from.name === 'G♭' && to.name === 'B') || (from.name === 'B' && to.name === 'G♭'))) sw.seam = true;
    d.switches.push(sw);
  }
  // SPEC-SCALE-SWITCHING §8.2 / §8.3: the scale lane, folded into the chart row — one chip per segment on the bar it
  // starts in (the bars after it empty), the cycle seam's chip carrying its enharmonic for that bar. Letter names; SW5
  // (one root) adds the mode. Its own field, not `chart`: the chart is read as harmony (tonality, the offer's sub scan).
  if (segs.length > 1) {
    const bars = Math.max(1, Math.ceil(d.beats / 4 - 1e-6));
    const chart: string[] = Array.from({ length: bars }, () => '');
    const ENH: Record<string, string> = { B: 'C♭', 'G♭': 'F♯' };
    for (let sg = 0; sg < segs.length; sg++) {
      const i0 = line.findIndex((n) => n.seg === sg);
      if (i0 < 0) continue;
      const bar = Math.floor(r6(i0 * unit) / 4);
      if (bar >= bars) continue;
      const K = playKey(sg);
      const mode = s.kind === 'sw-par' ? SW_PAR[op][sg % SW_PAR[op].length] : null;
      const seam = d.switches[sg - 1]?.seam;
      chart[bar] = `${K.name}${seam && ENH[K.name] ? `(=${ENH[K.name]})` : ''}${mode ? `·${SW_PAR_NAME[mode].en}` : ''}`;
    }
    d.lane = chart;
  }
  return d;
}

export function generate(spec: DrillSpec): Drill {
  // the LH-foundations items: every Latin / number token of the Hebrew title in its own isolate (isoTokens). Read by the
  // item's id (a spec rebuilt from an id carries no flag), once the catalogue is built.
  // SPEC-LH-FOUNDATIONS v0.2 §14.3: the chord symbol under every chord group (data, not graded)
  // SPEC-HARMONY-ORDER §18 R1: a Comping / Solo item plays only the colours taught before its step (colourLimit.ts)
  // SPEC-LH-FOUNDATIONS Q8 (owner 2026-12-19): a from-symbols item's voicing instruction at its level, and its demand
  // SPEC-EXERCISE-GLYPHS: the exercise signature, last (it reads the finished drill's own fields and notes)
  // SPEC-FOCUS-NOTES: the key notes, on the finished notes
  const d0 = withSig(withKeyNotes(unvalued(askedOf(withInstruction(capColours(withHarmony(generateNoIso(spec)), spec), INSTRUCTION[specCore(spec)]), spec))));
  return lfItem(spec) ? { ...d0, title: { en: d0.title.en, he: isoTokens(d0.title.he) } } : d0;
}
/**
 * A title never names a note value the take may not be played in (owner 2026-12-19: "Hanon No. 6 · HT · 16ths" while the
 * take plays 8ths). Where stages.ts playOf decides the note value (a plain meter, no swing / tempo map / groups: rubato.ts
 * hasQuarters, and a pulse of 4 a beat to choose 8ths from) the generated title carries none: the take header and the step
 * card say it, in the value and ♩ the take is shown at. Fixed content (a swung feel, an eighth-pulse meter, a rhythm
 * pattern, triplets) keeps its note value: playOf never changes it.
 */
function unvalued(d: Drill): Drill {
  if (d.spec.perBeat !== 4 || !hasQuarters(d) || notesPerBeat(d) < 3.5) return d;
  const drop = (txt: string, word: string): string => txt.split(' · ').filter((x) => x !== word).join(' · ');
  const en = drop(d.title.en, '16ths');
  const he = drop(d.title.he, 'שש-עשריות');
  return en === d.title.en && he === d.title.he ? d : { ...d, title: { en, he } };
}
/**
 * levelOfDrill finds a drill's step by the spec the step's template asked for. A generator may rewrite fields of the
 * spec it hands back (the hands of an item played by one hand, a chart's hands from its notes), so the fields it changed
 * are kept as they were asked (`asked`, only where they differ; none from an inner generate() the item was built over).
 */
function askedOf(d: Drill, spec: DrillSpec): Drill {
  const asked: Record<string, unknown> = {};
  const a = spec as unknown as Record<string, unknown>;
  const got = d.spec as unknown as Record<string, unknown>;
  for (const k of Object.keys(a)) if (k !== 'key' && k !== 'tempo' && k !== 'target' && JSON.stringify(a[k]) !== JSON.stringify(got[k])) asked[k] = a[k];
  const { asked: _old, ...rest } = d;
  void _old;
  return Object.keys(asked).length ? { ...rest, asked: asked as Partial<DrillSpec> } : rest;
}
const keyless = (s: DrillSpec): string => itemIdOf({ ...s, key: 0 });
let LF_IDS: Set<string> | null = null;
function lfItem(s: DrillSpec): boolean {
  if (!CATALOG) return false;
  LF_IDS ??= new Set(CATALOG.flatMap((f) => f.levels).filter((l) => LF_STEPS.has(l.id)).flatMap((l) => l.specs.map((x) => keyless({ ...x, key: 0 } as DrillSpec))));
  return LF_IDS.has(keyless(s));
}
function generateNoIso(spec: DrillSpec): Drill {
  // SPEC-LH-FOUNDATIONS §3: the part filter, once, after the whole pipeline of the two-hand source item
  if (spec.part) return partOf(generate({ ...spec, part: undefined, hands: 'RL' }), spec);
  // SPEC-LH-FOUNDATIONS v0.2 §12.3: the RH rung, once, over the source item's LH and chord timeline
  if (spec.rung) return rungOf(generate({ ...spec, rung: undefined, rungOp: undefined, hands: 'RL' }), spec);
  const d = generateRaw(spec);
  // S7 (2026-11-25): harmonic / melodic minor's raised degrees are written as sharps or naturals (G♯ in A minor, not A♭)
  const kh = spec.family === 'k-sharm' && /^hl-/.test(spec.kind);
  const raised = spec.scale === 'harmonic' || (kh && spec.option === 7) ? [11] : spec.scale === 'melodic' || (kh && spec.option === 8) ? [9, 11] : [];
  if (raised.length && !d.sharps && (spec.instrument ?? 'piano') === 'piano') d.sharps = raised.map((x) => mod(spec.key + x, 12));
  // voice-leading sweep part 3 (owner 2026-12-07): the style generators' progressions move minimally (the shared pass)
  if (guideShellsOf(spec) && d.freeAbove === undefined) guideShells(d.notes, chordAtOf(d));
  const nine = NINE[`${spec.family}:${spec.kind}`];
  if (nine !== undefined) nineForDoubled(d.notes, { keepTop: nine });
  const dd = DEDUP[`${spec.family}:${spec.kind}`];
  if (dd && d.freeAbove === undefined) dedupeNotes(d.notes, dd);
  const lead = leadOf(spec);
  // the keys gig tune: each section led on its own, the head as k-tune's head (its intro and ending comp freely)
  if (spec.family === 'k-gig' && spec.kind === 'gg-tune' && (spec.instrument ?? 'piano') === 'piano')
    for (const sp of keysTuneLeadSpans(spec)) {
      const part = d.notes.filter((n) => n.beat >= sp.from - 1e-6 && n.beat < sp.to - 1e-6);
      const o = sp.kind === 'comp' ? { keepTop: false } : leadOf({ ...spec, family: 'k-tune', kind: sp.kind });
      if (o) leadNotes(part, o);
    }
  // (not in improv mode: the free right hand above `freeAbove` is not graded, the comping below it is)
  if (lead && d.freeAbove === undefined) leadNotes(d.notes, { ...lead, openAt: phraseOpenAt(spec, d.meter || 4) });
  // improv mode: only the comping LH is led, below the split (the free right hand above `freeAbove` is not graded)
  else if (lead && d.freeAbove !== undefined) leadNotes(d.notes, { ...lead, hands: ['L'], lhHi: d.freeAbove - 1 });
  if ((spec.family === 'k-read' || spec.family === 'k-classic' || LENGTH_KINDS.has(spec.kind)) && !d.goal.lengths && d.spec.instrument !== 'guitar' && d.spec.instrument !== 'bass') d.goal = { ...d.goal, lengths: true };
  // SPEC-EAR-AND-READING §3.1: hear and continue (the key session's block R) — the first two segments heard, the rest by ear
  if (spec.ear === 'continue') return hearAndContinue({ ...d, spec: { ...d.spec, ear: 'continue' }, itemId: itemIdOf({ ...d.spec, ear: 'continue' }) });
  return d;
}

/** A right-hand drill played by the left hand (SPEC-KEY-SESSION-2 B-2, B-4): its notes down one octave per octave of range. */
function leftHandOf(r: Drill, s: DrillSpec): Drill {
  // block chords start near middle C whatever their range: one octave down keeps the left hand on the keyboard's middle
  const down = (s.octaves === 1 || /^hl-(tb|7b)$/.test(s.kind) ? 1 : 2) * 12;
  const notes = r.notes.map((n) => {
    const { finger: _f, ...rest } = n as typeof n & { finger?: number };
    void _f;
    return { ...rest, pitch: n.pitch - down, hand: 'L' as const };
  });
  const lh = { en: ' · LH', he: ' · יד שמאל' };
  return { ...r, spec: { ...r.spec, hands: 'L' }, itemId: itemIdOf(s), notes, title: { en: r.title.en + lh.en, he: r.title.he + lh.he }, goal: { ...r.goal, hands: false } };
}

/** SOLO §1.5 Solo forms (SPEC-LH-FOUNDATIONS §4.2 S12, k-montuno-30…34): the RH comp figures played by the left hand. */
const LH_FIGURE_KINDS: ReadonlySet<string> = new Set(['mt-ponch', 'mt-broken', 'mt-songo', 'cc-beats', 'cc-oct']);
/**
 * An RH comp figure in the left hand alone (SOLO §1.5): the figure moved down by octaves until its top is at or below C4
 * ("top voice ≤ C4", "C3–C4"); a chord wider than an octave keeps its outer notes and the inner note nearest the top (the
 * octave figure's "inner pair becomes one note" for the LH span, SOLO §1.5 row 3). Graded as its source, one hand.
 */
function lhFigureOf(r: Drill, s: DrillSpec): Drill {
  const top = Math.max(...r.notes.map((n) => n.pitch));
  const lo = Math.min(...r.notes.map((n) => n.pitch));
  // the top at C4 or below, the bottom not under C2 (the bass register's floor)
  let down = 12 * Math.max(0, Math.ceil((top - 60) / 12));
  while (down > 0 && lo - down < 36) down -= 12;
  const groups = new Map<number, ExpNote[]>();
  for (const n of r.notes) if (n.chordId !== undefined) groups.set(n.chordId, [...(groups.get(n.chordId) ?? []), n]);
  const drop = new Set<ExpNote>();
  for (const g of groups.values()) {
    const ps = g.map((n) => n.pitch).sort((a, b) => a - b);
    if (g.length < 4 || ps[ps.length - 1] - ps[0] < 12) continue;
    const keep = new Set([ps[0], ps[ps.length - 1], ps[ps.length - 2]]);
    for (const n of g) if (!keep.has(n.pitch)) drop.add(n);
  }
  const notes = r.notes.filter((n) => !drop.has(n)).map((n) => {
    const { finger: _f, ...rest } = n as typeof n & { finger?: number };
    void _f;
    return { ...rest, pitch: n.pitch - down, hand: 'L' as const };
  });
  const held = new Map<number, Set<number>>();
  for (const n of notes) if (n.chordId !== undefined) held.set(n.chordId, (held.get(n.chordId) ?? new Set()).add(mod(n.pitch, 12)));
  const chordSets = r.goal.chordSets?.map((c) => ({ ...c, required: c.required.filter((x) => held.get(c.chordId)?.has(x)), allowed: c.allowed.filter((x) => held.get(c.chordId)?.has(x)) }));
  const lh = { en: ' · LH', he: ' · יד שמאל' };
  return { ...r, spec: { ...r.spec, hands: 'L' }, itemId: itemIdOf(s), notes, title: { en: r.title.en + lh.en, he: r.title.he + lh.he }, goal: { ...r.goal, hands: false, ...(chordSets ? { chordSets } : {}) } };
}

/** A right-hand broken form played hands together (B-HT): the right hand as written, the left hand the same notes down
 *  one octave per octave of range (as leftHandOf), in parallel; the hands graded together. */
function bothHandsOf(r: Drill, s: DrillSpec): Drill {
  const down = (s.octaves === 1 ? 1 : 2) * 12;
  const lhNotes = r.notes.map((n) => {
    const { finger: _f, ...rest } = n as typeof n & { finger?: number };
    void _f;
    return { ...rest, pitch: n.pitch - down, hand: 'L' as const };
  });
  const notes = [...r.notes, ...lhNotes].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
  const ht = { en: ' · hands together', he: ' · ידיים יחד' };
  return { ...r, spec: { ...r.spec, hands: 'RL' }, itemId: itemIdOf(s), notes, title: { en: r.title.en + ht.en, he: r.title.he + ht.he }, goal: { ...r.goal, hands: true } };
}

function generateRaw(spec: DrillSpec): Drill {
  if (isKitFamily(spec.family)) return generateDrums(spec); // the d- families
  if (familyOnNeck(spec.family)) return generateGuitar(spec); // the g- and b- families ('g-bass' too)
  const s: DrillSpec = { ...spec, key: mod(spec.key, 12) };
  // SPEC-SCALE-SWITCHING P1: the switch rungs by kind (the `k-switch` family's registries come in P2), so a take's drawn
  // line (`vary`) and the diagnosis siblings (`sib`) regenerate through generate() / gen()
  if (/^sw-/.test(s.kind)) return genSwitch(s);
  if (s.family === 'k-ear') return genKeysEar(s);
  if (s.family === 'k-sixdim') return genSixDim(s);
  if (s.family === 'k-bebop') return genBebop(s);
  // HARMONY-REHARM (colorDrills.ts): one note, many chords; mediants; organ; k-reharm 11–22.
  if (s.family === 'k-rbr') return genRbr(s);
  if (s.family === 'k-ctone' || s.family === 'k-mediant' || s.family === 'k-organ' || (s.family === 'k-reharm' && COLOR_RH_KINDS.has(s.kind))) return genColor(s);
  if (s.family === 'k-reharm') return genReharm(s);
  if (s.family === 'k-rhythm') return genKeysRhythm(s);
  // Voice leading as a performed skill (AUDIT-CONTENT-THEORY §ה.2): voiceLeadDrills.ts.
  if (s.family === 'k-vl') return genVoiceLead(s);
  if (s.family === 'k-theory') return genTheoryPlay(s);
  if (s.family === 'k-tpair') return genTpairKeys(s);
  if (s.family === 'k-dimcol') return genDimColours(s);
  if (s.family === 'k-keylick' || s.family === 'k-keyx') return genKeyLicks(s);
  if (s.family === 'k-keys') return genKeyMovePiano(s);
  if (s.family === 'k-vocab') return genKeysVocab(s);
  // AUDIT-SCALES: the harmonization ladder + Barry Harris borrowing, hand independence.
  // SPEC-KEY-SESSION-2 B-2, B-4: the harmonised ladder's broken forms in the left hand — the right hand's notes an octave
  // lower per octave of range (1 octave: C3–C4, 2 octaves: C2–C4), played by the left hand.
  if (s.family === 'k-sharm' && s.hands === 'L' && /^hl-(line|3b|3t|ta|tb|7a|7b|c4)$/.test(s.kind)) return leftHandOf(genHarmPiano({ ...s, hands: 'R' }), s);
  // AUDIT-KEY-SESSION-FLOW #1 (owner 2026-11-29): the broken forms hands together (B-HT), the left hand an octave per
  // octave of range below the right, in parallel (no catalogue level uses RL on these steps)
  if (s.family === 'k-sharm' && s.hands === 'RL' && /^hl-(line|3b|ta|7a|c4)$/.test(s.kind)) return bothHandsOf(genHarmPiano({ ...s, hands: 'R' }), s);
  // SPEC-LH-FOUNDATIONS §4.1 H2, H7: a written chart cell (shells in the Charleston) and locked hands as k-sharm items
  // (the solo-piano families' chart cells too: SPEC-LH-FOUNDATIONS v0.2 k-comp-17, 18 and the RH rungs)
  if ((s.family === 'k-sharm' || isSoloPianoFamily(s.family)) && s.kind.startsWith('chart~')) return genChart(s);
  if (s.family === 'k-sharm' && s.kind === 'locked') return genLocked(s);
  if (s.family === 'k-sharm') return genHarmPiano(s);
  if (s.family === 'k-indep') return genIndep(s);
  if (s.family === 'k-phrase') return genKeysPhrase(s);
  if (s.family === 'k-harm' || s.family === 'k-tune') return genHeadPiano(s);
  if (s.family === 'k-solo') return genKeysSolo(s);
  if (s.family === 'k-istage') return genImprovStage(s);
  if (s.family === 'k-ctx') return genKeysCtx(s);
  if (s.family === 'k-gig') return genKeysGig(s);
  if (s.family === 'k-harrisline') return genHarrisLine(s);
  // RESEARCH-TOP-TIERS §4.1: the Harris line rows at bebop tempo (k-hlfast), under their own item ids.
  if (s.family === 'k-hlfast') return genHlFast(s, itemIdOf);
  // Solo jazz piano after Jeremy Siskind (SISKIND-SOLO-PIANO Part C): k-lh, k-tex, k-comp, k-impro.
  if (isSoloPianoFamily(s.family)) return genSoloPiano(s);
  // AUDIT-6 Stage B: k-first 4–11 and graded sight-reading (keysFirst.ts).
  if (s.family === 'k-read' || (s.family === 'k-first' && KEYS_FIRST_KINDS.has(s.kind))) return genKeysFirst(s);
  // AUDIT-7 #10, #11: pop accompaniment, pedalling 2–4, the public-domain classical tier.
  if (s.family === 'k-pop' || s.family === 'k-pedal') return genKeysPop(s);
  if (s.family === 'k-montuno' && s.hands === 'L' && LH_FIGURE_KINDS.has(s.kind)) return lhFigureOf(genLatinPiano({ ...s, hands: 'R' }), s);
  if (s.family === 'k-brazil' || s.family === 'k-montuno') return genLatinPiano(s);
  // SPEC-JAZZ-NEIGHBOURS §4–§6: gospel, the soul-jazz band level, the stride / boogie band level, odd meters in jazz
  // (the soul-jazz and stride chart levels go to genChart, the boogie levels to genBoogie, below).
  if (s.family === 'k-gospel' || (s.family === 'k-souljazz' && s.kind === 'sj-band')) return genSoulPiano(s);
  if (s.family === 'k-nola' && s.kind === 'nola-band') return genNolaPiano(s);
  if (s.family === 'k-odd') return genOddJazz(s);
  if (s.family === 'k-classic') return genKeysClassic(s);
  // SPEC-PRACTICE-KEYS §6: the modes on a root, melodic / harmonic minor modes, symmetric scales (modeScales.ts).
  if (s.family === 'k-modes' || s.family === 'k-mmhm') return genModeScale(s);
  if (s.kind.startsWith('chart~')) return genChart(s);
  if (s.kind.startsWith('clh:')) return genClassicLH(s);
  switch (s.kind) {
    case 'scale':
    case 'octaves':
      return genScale(s);
    case 'arpeggio':
    case 'arp-triad':
    case 'arp-dom7':
    case 'arp-dim7':
    case 'arp-maj7':
    case 'arp-m7':
    case 'arp-hd7':
      return genArp(s);
    case 'broken':
    case 'broken-7':
      return genBroken(s);
    case 'broken-alt':
      return genBrokenAlt(s);
    case 'arp-hoh':
      return genHandOverHand(s);
    case 'cadence-1':
    case 'cadence-64':
    case 'cadence-ii6':
    case 'cadence-circle':
    case 'cadence-vofv':
    case 'cadence-n6':
    case 'cadence-aug6':
    case 'cadence-half':
    case 'cadence-phc':
    case 'cadence-inv':
    case 'cadence-rcm8':
    case 'cadence-rcm9':
    case 'cadence-octave':
    case 'cadence-vii7':
    case 'cadence-v7v':
    case 'cadence-secdom':
    case 'cadence-vii7v':
    case 'cadence-secdom2':
    case 'cadence-chorale':
    case 'cadence-it6':
    case 'cadence-fr6':
    case 'cadence-ct7':
    case 'cadence-modd':
    case 'cadence-chrom':
    case 'cadence-dim7piv':
      return genCadence(s);
    case 'five':
      return genFive(s);
    case 'art-group':
      return genArtGroup(s);
    case 'hanon-1':
    case 'hanon-style':
      return genHanon(s);
    case 'hanon':
      return genHanonPart1(s);
    case 'trill':
      return genTrill(s);
    case 'repeated':
      return genRepeated(s);
    case 'held':
      return genHeld(s);
    case 'voicing':
      return genVoicingChords(s);
    case 'alberti':
      return genAlberti(s, s.option === 1);
    case 'melody-alberti':
      return genAlberti(s, true);
    case 'polyrhythm':
      return genPoly(s);
    case 'stride':
      return genStride(s);
    case 'walking':
      return genWalking(s);
    case 'v-triads':
    case 'v-sevenths':
    case 'shells':
    case 'rootless':
    case 'one-minute':
    case 'so-what':
    case 'blues-shells':
    case 'guide-tones':
    case 'ust':
    case 'digital':
    case 'quartal':
    case 'drop2':
    case 'two-hand':
    case 'tritone-sub':
    case 'comp':
    case 'coltrane-v':
      return genVoicings(s);
    case 'cadence-plagal':
    case 'cadence-deceptive':
    case 'cadence-picardy':
      return genCadence(s);
    case 'jscale':
      return genJScale(s);
    case 'balance':
      return genBalance(s);
    case 'balance-held':
    case 'balance-moving':
    case 'balance-lh':
      return genBalanceFig(s);
    case 'balance-piece':
      return genBalancePiece(s);
    case 'balance-top':
      return genBalanceTop(s);
    case 'balance-block':
      return genBalanceBlock(s);
    case 'balance-locked':
      return genBalanceLocked(s);
    case 'balance-shape':
      return genBalanceShape(s);
    case 'balance-over':
    case 'balance-walk':
      return genBalanceLine(s);
    case 'scale-extremes':
      return genScaleExtremes(s);
    case 'blocked':
    case 'blocked-7':
      return genBlocked(s);
    case 'ornament':
      return genOrnament(s);
    case 'thumb-under':
      return genThumbUnder(s);
    case 'double-notes':
      return genDoubleNotes(s);
    case 'leaps':
      return genLeaps(s);
    case 'rotation':
      return genRotation(s);
    case 'tremolo':
      return genTremolo(s);
    case 'rep-chords':
      return genRepChords(s);
    case 'velocity':
      return genVelocity(s);
    case 'reading':
      return genReading(s);
    case 'pedal':
      return genPedal(s);
    case 'form-thirds':
    case 'form-guide':
    case 'form-arp':
      return genFormLine(s);
    case 'locked':
      return genLocked(s);
    case 'coltrane':
      return genColtrane(s);
    case 'blues-lick':
      return genBluesLick(s);
    case 'boogie':
      return genBoogie(s);
    case 'bossa':
    case 'montuno':
      return genLatin(s);
    case 'pop-lh':
      return genPopLH(s);
    case 'walk-changes':
      return genWalkChanges(s);
    case 'stride-melody':
      return genStrideMelody(s);
  }
  if (s.kind.startsWith('h')) return genHarris(s);
  throw new Error(`Unknown drill kind: ${s.kind}`);
}

// ───────────────────────────── catalogue ─────────────────────────────

export type SpecTemplate = Omit<DrillSpec, 'key'>;
export interface LevelDef {
  /** Stable id, e.g. "scales-3". */
  id: string;
  level: number;
  title: T2;
  /** Items of the level (each runs through the keys). */
  specs: SpecTemplate[];
  /** Key list: minor keys order, major keys order, or fixed keys (e.g. C, G, F at C1). */
  keys: 'major' | 'minor' | number[];
  /**
   * Piano (PIANO_AUDIT T1): start → target speed in notes per second, from the exam grade the level matches
   * (ABRSM minimum speeds). Items start at the first (their `tempo`) and the level's target is the second, whatever the
   * item's note value. Levels without it: the generator's start tempo × 1.25.
   */
  nps?: [number, number];
  /** A fixed start → target tempo (♩) for every item (the pianist's ear: a calm call, no speed ladder to climb). */
  tempo?: [number, number];
  /** SPEC-STYLE-FOCUS: the style this level belongs to (absent = the course's core). */
  style?: StyleId;
  /** SPEC-KEY-SESSION-2 §2: a stage of a rung in the key session (stages.ts) — the coach climbs a rung stage by stage. */
  stage?: import('./stages').StageInfo;
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: a planned quick confirmation take of an unconfirmed ("Not yet checked") step — the
   *  coach plays it once at its target (no ladder, no warm-up, no free time), then moves on (coach.ts). */
  confirm?: true;
}

/**
 * The exam speeds of Grades 1–8, notes per second (index g − 1), from the one piano speed table (tierBounds.ts
 * PIANO_GRADE_NPS, CALIBRATION-PIANO-GRADES §5.1): scales = the ABRSM 2021–2028 speeds (G4 3.3, G5 4.0, G6 4.8; the
 * pre-2021 3.47 / 4.2 / 5.07 are gone); arpeggios = the scale speed × the piano arpeggio factor 0.78 — the key-ladder
 * rung's own target (stages.ts rungTargetNps), so the Drills menu and the key ladder read one table (no two layers).
 */
export const EXAM_NPS: { scales: readonly number[]; arpeggios: readonly number[] } = {
  scales: PIANO_GRADE_NPS.slice(1),
  arpeggios: PIANO_GRADE_NPS.slice(1).map((x) => Math.round(x * ARPEGGIO_FACTOR.piano * 100) / 100),
};
/**
 * RESEARCH-TOP-TIERS §2.4: exam speeds per instrument, Grades 1–8 then the diploma entry (index 8), notes per second.
 * - piano: EXAM_NPS, + the diploma (PIANO_DIPLOMA_NPS 7.0, beyond Level 8); arpeggios × 0.78;
 * - guitar: ABRSM Guitar 2019 p. 11 in quavers (scales ♩48/56/66/80/96, G6–G8 ♩112/126/144; arpeggios G6–G8 ♩96/104/116,
 *   below G6 scales × 0.8 [E]); the diploma = grade 8 × 1.2 [E];
 * - bass: RSL Bass 2018 (70/70/80/90 quarters, 80/80 8ths, 100 8ths G6–G8; arpeggios at scale tempo, × 1.0); diploma ♩120 8ths [E].
 * The plain EXAM_NPS stays the piano's 8 grades (the piano levels' speeds are built from it).
 */
export const EXAM_NPS_INST: Record<'piano' | 'guitar' | 'bass', { scales: readonly number[]; arpeggios: readonly number[] }> = {
  piano: { scales: [...EXAM_NPS.scales, PIANO_DIPLOMA_NPS], arpeggios: [...EXAM_NPS.arpeggios, Math.round(PIANO_DIPLOMA_NPS * ARPEGGIO_FACTOR.piano * 100) / 100] },
  guitar: { scales: [1.6, 1.87, 2.2, 2.67, 3.2, 3.73, 4.2, 4.8, 5.76], arpeggios: [1.28, 1.49, 1.76, 2.13, 2.56, 3.2, 3.47, 3.87, 4.61] },
  bass: { scales: [1.17, 1.33, 1.5, 2.67, 2.67, 3.33, 3.33, 3.33, 4.0], arpeggios: [1.17, 1.33, 1.5, 2.67, 2.67, 3.33, 3.33, 3.33, 4.0] },
};
export interface FamilyDef {
  id: FamilyId;
  title: T2;
  levels: LevelDef[];
  /** SPEC-STYLE-FOCUS: the style the whole family belongs to (absent = core or mixed). Read a family's style only through
   *  styles.ts styleOfFamily, and its track (SPEC-TRACKS §6) only through styles.ts trackOfLevel. */
  styleId?: StyleId;
  /** A key session (stages.keySessionLadder, SPEC-PRACTICE-BY-SUBAREA §3.4): its key round when it was built — the
   *  caller stores `start` when `fresh` (DrillSettings.keyRound); ENTRY / EXIT read the rest (B8). */
  keyRound?: import('../practice/keyRound').KeyRoundState;
  /** Lead rotation (owner 2026-12-12): the exercise that led the last session in this key (DrillSettings.keyLead). */
  lastLead?: import('../practice/keyRound').KeyLead;
  /** BYKEY-AUDIT P2/P3: the start (ms) of every session played in this key (any item of any gated rung), ascending — the
   *  clock the coach's balance terms count "sessions since" on (keyCoach keySelect). */
  keySessions?: number[];
  /** A list run (planFamily, owner 2026-12-23): how many of the leading levels the plan chose; the levels after them are the
   *  reserve — other exercises, in the order they are served once the plan has been played (coach.ts walkNext). Absent: all. */
  planned?: number;
}

/**
 * Families → ordered levels → spec templates (spec §4–§5). Load speed 2: built once and shared (the catalogue is pure
 * — its only input, the verified-content gate, is static — and ≈1 s to build); callers must not mutate it.
 */
export function catalog(): FamilyDef[] {
  return (CATALOG ??= buildCatalog());
}
let CATALOG: FamilyDef[] | null = null;
/** The catalogue built afresh (tests compare it with the shared one). */
export function buildCatalog(): FamilyDef[] {
  const L =(fam: string, level: number, en: string, he: string, specs: SpecTemplate[], keys: LevelDef['keys'] = 'major', nps?: [number, number]): LevelDef => ({
    id: `${fam}-${level}`,
    level,
    title: t(en, he),
    // The start speed as each item's tempo (♩ = nps × 60 ÷ notes a beat; 8ths unless the item says otherwise).
    specs: nps ? specs.map((x) => ({ ...x, tempo: Math.max(40, Math.round((nps[0] * 60) / (x.perBeat ?? 2))) })) : specs,
    keys,
    ...(nps ? { nps } : {}),
  });
  // The pianist's ear: one tempo range for every level.
  const E = (level: number, en: string, he: string, specs: SpecTemplate[], keys: number[]): LevelDef => ({ id: `k-ear-${level}`, level, title: t(en, he), specs: specs.map((x) => ({ ...x, tempo: KEYS_EAR_TEMPO[0] })), keys, tempo: KEYS_EAR_TEMPO });
  const ke = (kind: string, option?: number): SpecTemplate => ({ family: 'k-ear', kind, hands: 'R', ...(option !== undefined ? { option } : {}) });
  // By ear · melodic, classical track (AUDIT-BY-EAR §4.4 rows L4, L5, L7, L8): one step per level, one item per library excerpt
  // (content/earExcerpts.ts); the calm k-ear tempo of every by-ear level (the call and the answer at one pace).
  const EX = (id: number, tier: number, en: string, he: string, keys: number[]): LevelDef => ({
    id: `k-ear-${id}`,
    level: id,
    title: t(en, he),
    specs: earExcerptsOfLevel(tier).map((x) => ({ ...ke(`echo-${x.id}`), hands: x.ask, ...(x.minor ? { minor: true } : {}), tempo: KEYS_EAR_TEMPO[0] })),
    keys,
    tempo: KEYS_EAR_TEMPO,
  });
  // Progressions by ear: every key, up the cycle of 4ths from C.
  const ALL12 = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];
  // B10: a transposition level (AUDIT-BY-EAR §4.4) — `transpose-k` at its level, major and minor, at the row's tempo.
  const ET = (level: number, L: number, en: string, he: string): LevelDef => {
    const tempo = TRANSPOSE_TEMPO[L - 1];
    const sp = { ...ke('transpose-k', L), tempo: tempo[0] };
    return { id: `k-ear-${level}`, level, title: t(en, he), specs: [sp, { ...sp, minor: true }], keys: ALL12, tempo: [tempo[0], tempo[1]] };
  };
  // PIANO_JAZZ: jazz-piano levels with a start → target tempo (♩) for every item (chords and swung 8ths alike).
  const JT = (fam: FamilyId, level: number, en: string, he: string, specs: SpecTemplate[], keys: LevelDef['keys'], tempo: [number, number]): LevelDef => ({ id: `${fam}-${level}`, level, title: t(en, he), specs: specs.map((x) => ({ ...x, tempo: tempo[0] })), keys, tempo });
  const sd = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({ family: 'k-sixdim', kind, hands: 'R', ...o });
  const bb = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({ family: 'k-bebop', kind, hands: 'R', swing: true, ...o });
  const rh = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({ family: 'k-reharm', kind, hands: 'RL', ...o });
  const tp = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({ family: 'k-theory', kind, hands: 'R', ...o });
  const SN = EXAM_NPS.scales;
  const AN = EXAM_NPS.arpeggios;
  /** Trinity Grade 8 scales with a dynamic asked: ♩140 in 8ths (SPEC-LEVELS-BY-COMBINATION §4.1 F(8)). */
  const T8_NPS = 4.67;
  // A level whose target is its content tier's speed on the one ladder (PIANO_GRADE_NPS) and whose start is the ladder's
  // start share (tempo/start.ts capStartNps): the figures the grade-speed pass does not cap (tremolo, the classical LH).
  const LADDER = (tier: number): [number, number] => [capStartNps(undefined, PIANO_GRADE_NPS[tier]), PIANO_GRADE_NPS[tier]];
  const sc = (o: Partial<SpecTemplate>): SpecTemplate => ({
    family: 'scales',
    kind: 'scale',
    hands: 'R',
    ...o,
  });
  const HS = (o: Partial<SpecTemplate>): SpecTemplate[] => [sc({ ...o, hands: 'R' }), sc({ ...o, hands: 'L' })];
  // AUDIT-SCALES: scales 19–29 — per mode / scale, each hand at 1 and 2 octaves, then hands together parallel and contrary.
  // canon wave 6: the four Harris scales (scale, minor row)
  const HARRIS4: [ScaleType, boolean][] = [['six-dim', false], ['six-dim-m', true], ['dom-dim', false], ['dom5-dim', false]];
  const HT4 = (o: Partial<SpecTemplate>): SpecTemplate[] => [sc({ ...o, hands: 'RL', octaves: 1 }), sc({ ...o, hands: 'RL', octaves: 1, motion: 'contrary' }), sc({ ...o, hands: 'RL', octaves: 2 }), sc({ ...o, hands: 'RL', octaves: 2, motion: 'contrary' })];
  const MODE_LEVELS = (from: number): LevelDef[] => {
    const two = (sc0: ScaleType, en: string, he: string): [string, string, SpecTemplate[], string, string, SpecTemplate[]] => [
      `${en}: each hand, one and two octaves`, `${he}: כל יד, אוקטבה ושתיים`, [...HS({ scale: sc0, octaves: 1 }), ...HS({ scale: sc0, octaves: 2 })],
      `${en}: hands together, parallel and contrary`, `${he}: ידיים יחד, מקביל ונגדי`, HT4({ scale: sc0 }),
    ];
    // Scales whose RH 2-octave item already exists (scales 12): one level with the rest.
    const one = (sc0: ScaleType, en: string, he: string): [string, string, SpecTemplate[]] => [`${en}: each hand, then hands together, parallel and contrary`, `${he}: כל יד, ואז ידיים יחד, מקביל ונגדי`, [...HS({ scale: sc0, octaves: 1 }), sc({ scale: sc0, hands: 'L', octaves: 2 }), ...HT4({ scale: sc0 })]];
    const rows: [string, string, SpecTemplate[]][] = [];
    const push2 = (x: ReturnType<typeof two>) => rows.push([x[0], x[1], x[2]], [x[3], x[4], x[5]]);
    push2(two('dorian', 'Dorian', 'דורי'));
    rows.push(one('mixolydian', 'Mixolydian', 'מיקסולידי'));
    push2(two('lydian', 'Lydian', 'לידי'));
    push2(two('phrygian', 'Phrygian', 'פריגי'));
    push2(two('locrian', 'Locrian', 'לוקרי'));
    rows.push(one('pentatonic', 'Major pentatonic', 'פנטטוני מז׳ורי'));
    rows.push(one('blues', 'Minor blues scale', 'סולם בלוז מינורי'));
    // pentatonic and blues (5 and 6 notes an octave) a grade lower at the top: one octave hands together turns quickly
    return rows.map(([en, he, specs], i) => L('scales', from + i, en, he, specs, 'major', /pentatonic|blues/i.test(en) ? [SN[2], SN[3]] : [SN[2], SN[4]]));
  };
  const ar = (o: Partial<SpecTemplate>): SpecTemplate => ({
    family: 'arpeggios',
    kind: 'arp-triad',
    hands: 'R',
    ...o,
  });
  const f = (o: Partial<SpecTemplate>): SpecTemplate => ({
    family: 'fingers',
    kind: 'five',
    hands: 'R',
    ...o,
  });
  const k = (o: Partial<SpecTemplate>): SpecTemplate => ({
    family: 'control',
    kind: 'scale',
    hands: 'R',
    octaves: 2,
    ...o,
  });
  const h = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({
    family: 'harris',
    kind,
    hands: 'R',
    ...o,
  });
  const v = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({
    family: 'voicings',
    kind,
    hands: 'L',
    ...o,
  });
  const j = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({
    family: 'jazz',
    kind,
    hands: 'R',
    ...o,
  });
  const m = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({
    family: 'accomp',
    kind,
    hands: 'L',
    ...o,
  });
  // the classical left hand (genClassicLH): a figure over a cadence progression, in the figure's own note value
  const cl = (prog: string, fig: number, minor = false, hands: 'L' | 'RL' = 'L'): SpecTemplate => m(`clh:${prog}`, { option: fig, perBeat: CLH_PER_BEAT[fig], hands, ...(minor ? { minor } : {}) });
  // Any progression as a drill (chartDrills.ts): voicings / comping / stride over levels, standards and templates.
  // Swung, except a bossa chart (STYLE-BRAZIL §0.2: swing = 0 on every Brazilian item).
  const cv = (ref: string, voicing: ChartVoicing, rhythm: CompRhythm = 'whole', mode: ChartMode = 'comp', fam: 'voicings' | 'accomp' = 'voicings'): SpecTemplate => {
    const kind = chartKind(ref, voicing, rhythm, mode);
    return { family: fam, kind, hands: 'L', ...(chartIsStraight(kind) ? {} : { swing: true }) };
  };
  const st = (ref: string, voicing: ChartVoicing, mode: ChartMode = 'comp') => cv(ref, voicing, 'whole', mode, 'accomp');
  const c = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({
    family: 'cadences',
    kind,
    hands: 'RL',
    ...o,
  });
  const x = (kind: string, o: Partial<SpecTemplate> = {}): SpecTemplate => ({
    family: 'advanced',
    kind,
    hands: 'RL',
    ...o,
  });
  const FOURS = [10, 3, 8, 1, 6, 11, 4, 9, 2, 7, 0, 5].reverse(); // C F B♭ … up the cycle of 4ths
  const cyc4 = FOURS.slice(FOURS.indexOf(0)).concat(FOURS.slice(0, FOURS.indexOf(0)));
  // The owner's rule: jazz / theory families in all 12 keys (keys12.ts), the listed keys first.
  // CALIBRATION-PIANO-GRADES §8.2: a scale-like level never targets more than its own level's speed (gradeSpeeds.ts).
  return isoLF(applyGradeSpeeds(gateFamilies(widenFamilies([
    // AUDIT-6 Stage B: the first steps at the piano grew to 11 levels (keysFirst.ts; levels 1–3 unchanged).
    keysFirstFamily(),
    {
      id: 'scales',
      title: t('Scales', 'סולמות'),
      levels: [
        L('scales', 1, 'Major, each hand, 1 octave', "מז׳ור, כל יד לחוד, אוקטבה אחת", HS({ octaves: 1 })),
        L('scales', 2, 'Major, each hand, 2 octaves', "מז׳ור, כל יד לחוד, 2 אוקטבות", HS({ octaves: 2 })),
        L('scales', 3, 'Hands together, 2 octaves', 'ידיים יחד, 2 אוקטבות', [sc({ hands: 'RL', octaves: 2 })]),
        L('scales', 4, 'Contrary motion', 'תנועה נגדית', [sc({ hands: 'RL', octaves: 2, motion: 'contrary' })]),
        L(
          'scales',
          5,
          'Harmonic minor',
          'מינור הרמוני',
          [...HS({ minor: true, scale: 'harmonic', octaves: 2 }), sc({ hands: 'RL', minor: true, scale: 'harmonic', octaves: 2 })],
          'minor',
        ),
        L(
          'scales',
          6,
          'Melodic and natural minor',
          'מינור מלודי וטבעי',
          [sc({ hands: 'RL', minor: true, scale: 'melodic', octaves: 2 }), sc({ hands: 'RL', minor: true, scale: 'natural', octaves: 2 })],
          'minor',
          [SN[2], SN[3]],
        ),
        L('scales', 7, 'Chromatic', 'כרומטי', [
          ...HS({ scale: 'chromatic', octaves: 2 }),
          sc({
            hands: 'RL',
            scale: 'chromatic',
            octaves: 2,
            motion: 'contrary',
          }),
        ], 'major', [SN[1], SN[3]]),
        L('scales', 8, 'A 3rd, 6th and 10th apart', 'בהפרש טרצה, סקסטה ודצימה', [
          sc({ hands: 'RL', motion: 'third' }),
          sc({ hands: 'RL', motion: 'sixth' }),
          sc({ hands: 'RL', motion: 'tenth' }),
        ], 'major', [SN[2], SN[4]]),
        L('scales', 9, 'Formula pattern', 'תבנית פורמולה', [sc({ hands: 'RL', motion: 'formula', octaves: 2 })], 'major', [SN[2], SN[4]]),
        L('scales', 10, '4 octaves', '4 אוקטבות', [
          sc({ hands: 'RL', octaves: 4, perBeat: 4 }),
          sc({
            hands: 'RL',
            octaves: 4,
            perBeat: 4,
            minor: true,
            scale: 'harmonic',
          }),
        ], 'major', [SN[3], SN[7]]),
        L('scales', 11, 'Rhythm variants', 'וריאציות קצב', [
          sc({ hands: 'RL', variant: 'dotted' }),
          sc({ hands: 'RL', variant: 'rev-dotted' }),
          sc({ hands: 'RL', variant: 'groups3', perBeat: 3 }),
          sc({ hands: 'RL', variant: 'accent-shift', perBeat: 4 }),
        ], 'major', [SN[1], SN[3]]),
        L('scales', 12, 'Jazz scales', "סולמות ג'אז", [
          sc({ scale: 'mixolydian' }),
          sc({ scale: 'bebop-dom' }),
          sc({ scale: 'blues' }),
          sc({ scale: 'pentatonic' }),
          sc({ scale: 'six-dim' }),
          // SPEC-HAND-BALANCE B1: the right hand of the bebop chord-scale whose left hand and hands together are scales-34
          sc({ kind: 'jscale', option: 6 }),
        ]),
        L(
          'scales',
          13,
          'Minor scales: contrary motion, a 3rd / 6th / 10th apart',
          'סולמות מינור: תנועה נגדית, בהפרש טרצה / סקסטה / דצימה',
          [
            sc({ hands: 'RL', minor: true, scale: 'harmonic', octaves: 2, motion: 'contrary' }),
            sc({ hands: 'RL', minor: true, scale: 'harmonic', motion: 'third' }),
            sc({ hands: 'RL', minor: true, scale: 'harmonic', motion: 'sixth' }),
            sc({ hands: 'RL', minor: true, scale: 'harmonic', motion: 'tenth' }),
            sc({ hands: 'RL', minor: true, scale: 'melodic', octaves: 2, motion: 'contrary' }),
          ],
          'minor',
          [SN[2], SN[4]],
        ),
        L('scales', 14, 'Chromatic a minor 3rd and a major 6th apart; 3 octaves', 'כרומטי בהפרש טרצה קטנה וסקסטה גדולה; 3 אוקטבות', [
          sc({ hands: 'RL', scale: 'chromatic', motion: 'third' }),
          sc({ hands: 'RL', scale: 'chromatic', motion: 'sixth' }),
          sc({ hands: 'RL', octaves: 3 }),
          sc({ hands: 'RL', octaves: 3, minor: true, scale: 'harmonic' }),
          sc({ hands: 'RL', octaves: 3, scale: 'chromatic' }),
        ], 'major', [SN[3], SN[5]]),
        L('scales', 15, 'Melodic and natural minor, each hand', 'מינור מלודי וטבעי, כל יד', [...HS({ minor: true, scale: 'melodic', octaves: 2 }), ...HS({ minor: true, scale: 'natural', octaves: 2 })], 'minor', [SN[2], SN[3]]),
        // AUDIT-SCALES (owner 2026-11-14): every scale type × RH / LH / hands together parallel / contrary × 1, 2, 4
        // octaves in all 12 keys (docs/AUDIT-SCALES.md, scaleMatrix.ts). Contrary motion starts on one shared note and
        // both hands go outward and back; parallel motion is an octave apart. Placed on the path by KEYS_LEVEL_DIFF.
        L('scales', 16, 'Major and harmonic minor, one octave hands together: parallel and contrary', 'מז׳ור ומינור הרמוני, אוקטבה אחת בידיים יחד: מקביל ונגדי', [
          sc({ hands: 'RL', octaves: 1 }),
          sc({ hands: 'RL', octaves: 1, motion: 'contrary' }),
          sc({ hands: 'RL', octaves: 1, minor: true, scale: 'harmonic' }),
          sc({ hands: 'RL', octaves: 1, minor: true, scale: 'harmonic', motion: 'contrary' }),
        ], 'major', [SN[1], SN[3]]),
        L('scales', 17, 'Minor scales, one octave, each hand', 'סולמות מינור, אוקטבה אחת, כל יד', [...HS({ minor: true, scale: 'harmonic', octaves: 1 }), ...HS({ minor: true, scale: 'natural', octaves: 1 }), ...HS({ minor: true, scale: 'melodic', octaves: 1 })], 'minor', [SN[1], SN[3]]),
        L('scales', 18, 'Natural and melodic minor hands together, parallel and contrary', 'מינור טבעי ומלודי בידיים יחד, מקביל ונגדי', [
          sc({ hands: 'RL', octaves: 1, minor: true, scale: 'natural' }),
          sc({ hands: 'RL', octaves: 1, minor: true, scale: 'natural', motion: 'contrary' }),
          sc({ hands: 'RL', octaves: 1, minor: true, scale: 'melodic' }),
          sc({ hands: 'RL', octaves: 1, minor: true, scale: 'melodic', motion: 'contrary' }),
          sc({ hands: 'RL', octaves: 2, minor: true, scale: 'natural', motion: 'contrary' }),
        ], 'minor', [SN[2], SN[3]]),
        ...MODE_LEVELS(19),
        L('scales', 30, '6th-diminished: one octave each hand, hands together, contrary motion', 'שישית-מוקטן: אוקטבה אחת בכל יד, ידיים יחד, תנועה נגדית', [
          ...HS({ scale: 'six-dim', octaves: 1 }),
          sc({ hands: 'RL', scale: 'six-dim', octaves: 1 }),
          sc({ hands: 'RL', scale: 'six-dim', octaves: 1, motion: 'contrary' }),
          sc({ hands: 'RL', scale: 'six-dim', octaves: 2, motion: 'contrary' }),
        ], 'major', [SN[2], SN[4]]),
        L('scales', 31, 'Minor 6th-diminished: one octave each hand, hands together, contrary motion', 'מינור שישית-מוקטן: אוקטבה אחת בכל יד, ידיים יחד, תנועה נגדית', [
          ...HS({ scale: 'six-dim-m', minor: true, octaves: 1 }),
          sc({ hands: 'RL', scale: 'six-dim-m', minor: true, octaves: 1 }),
          sc({ hands: 'RL', scale: 'six-dim-m', minor: true, octaves: 1, motion: 'contrary' }),
          sc({ hands: 'RL', scale: 'six-dim-m', minor: true, octaves: 2, motion: 'contrary' }),
        ], 'minor', [SN[2], SN[4]]),
        L('scales', 32, 'The modes, 4 octaves hands together', 'המודוסים, 4 אוקטבות בידיים יחד', (['dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'] as ScaleType[]).map((x) => sc({ hands: 'RL', octaves: 4, perBeat: 4, scale: x })), 'major', [SN[3], SN[7]]),
        L('scales', 33, '4 octaves hands together: natural and melodic minor, pentatonic, blues, 6th-diminished', '4 אוקטבות בידיים יחד: מינור טבעי ומלודי, פנטטוני, בלוז, שישית-מוקטן', [
          sc({ hands: 'RL', octaves: 4, perBeat: 4, minor: true, scale: 'natural' }),
          sc({ hands: 'RL', octaves: 4, perBeat: 4, minor: true, scale: 'melodic' }),
          sc({ hands: 'RL', octaves: 4, perBeat: 4, scale: 'pentatonic' }),
          sc({ hands: 'RL', octaves: 4, perBeat: 4, scale: 'blues' }),
          sc({ hands: 'RL', octaves: 4, perBeat: 4, scale: 'six-dim' }),
          sc({ hands: 'RL', octaves: 4, perBeat: 4, scale: 'six-dim-m', minor: true }),
        ], 'major', [SN[3], SN[7]]),
        // TECHNIQUE-COVERAGE-AUDIT §4.6 #5: the bebop scales were right hand only (scales-12, jazz-5) — now the left hand
        // and hands together (the bebop major is the 6th-diminished scale, scales-30).
        L('scales', 34, 'Bebop scales: left hand and hands together', 'סולמות ביבופ: יד שמאל וידיים יחד', [
          sc({ scale: 'bebop-dom', hands: 'L' }),
          sc({ scale: 'bebop-dom', hands: 'RL' }),
          sc({ kind: 'jscale', option: 6, hands: 'L' }),
          sc({ kind: 'jscale', option: 6, hands: 'RL' }),
        ], 'major', [SN[2], SN[4]]),
        // §4.6 #3: melodic minor a 3rd, 6th and 10th apart (harmonic minor is in scales-13).
        L('scales', 35, 'Melodic minor a 3rd, 6th and 10th apart', 'מינור מלודי בהפרש טרצה, סקסטה ודצימה', [
          sc({ hands: 'RL', minor: true, scale: 'melodic', motion: 'third' }),
          sc({ hands: 'RL', minor: true, scale: 'melodic', motion: 'sixth' }),
          sc({ hands: 'RL', minor: true, scale: 'melodic', motion: 'tenth' }),
        ], 'minor', [SN[2], SN[4]]),
        // The harmonic minor formula pattern over four octaves (RCM Piano Syllabus 2022, Levels 9–10): the major's
        // formula (scales-9) with the harmonic minor — out two octaves in contrary motion, two more up in parallel, back
        // down in parallel and in again in contrary motion.
        L('scales', 36, 'Harmonic minor formula pattern, 4 octaves', 'תבנית פורמולה במינור הרמוני, 4 אוקטבות', [
          sc({ hands: 'RL', minor: true, scale: 'harmonic', motion: 'formula', octaves: 4, perBeat: 4 }),
        ], 'minor', [SN[3], SN[7]]),
        // Zoom-out A J13 (ABRSM jazz and RSL scale lists): the minor pentatonic in the minor keys, each hand at one and two
        // octaves, then hands together parallel and contrary — placed beside the major pentatonic (levelPlacement.ts).
        L('scales', 37, 'Minor pentatonic: each hand, then hands together, parallel and contrary', 'פנטטוני מינורי: כל יד, ואז ידיים יחד, מקביל ונגדי', [
          ...HS({ scale: 'minor-pent', minor: true, octaves: 1 }),
          ...HS({ scale: 'minor-pent', minor: true, octaves: 2 }),
          ...HT4({ scale: 'minor-pent', minor: true }),
        ], 'minor', [SN[2], SN[3]]),
        // canon wave 6 (owner 2026-12-07, canon-approval §6; docs/BARRY-HARRIS-THEORY.md §5): Harris's two dominant
        // 6th-dim scales in the scale engine beside the major and minor ones (scales-30 / 31), then every scale form on
        // all four — a 3rd / 6th / 10th apart (a Harris 3rd skips one step of the eight), the formula pattern, 4 octaves
        // in 16ths — titled as the app's application of Harris's scales. Appended: the ids above stay.
        L('scales', 38, 'Dominant 7th- and 7♭5-diminished: one octave each hand, hands together, contrary motion', 'דומיננט שביעית־ ושביעית♭5־מוקטן: אוקטבה אחת בכל יד, ידיים יחד, תנועה נגדית', (['dom-dim', 'dom5-dim'] as ScaleType[]).flatMap((x) => [
          ...HS({ scale: x, octaves: 1 }),
          sc({ hands: 'RL', scale: x, octaves: 1 }),
          sc({ hands: 'RL', scale: x, octaves: 1, motion: 'contrary' }),
          sc({ hands: 'RL', scale: x, octaves: 2, motion: 'contrary' }),
        ]), 'major', [SN[2], SN[4]]),
        L('scales', 39, 'The four Harris scales a 3rd, 6th and 10th apart', 'ארבעת סולמות האריס בהפרש טרצה, סקסטה ודצימה', HARRIS4.flatMap(([x, minor]) => (['third', 'sixth', 'tenth'] as Motion[]).map((m) => sc({ hands: 'RL', scale: x, ...(minor ? { minor: true } : {}), motion: m }))), 'major', [SN[2], SN[4]]),
        L('scales', 40, 'The four Harris scales: formula pattern; the dominant two in 4 octaves', 'ארבעת סולמות האריס: תבנית פורמולה; שני הדומיננטיים ב-4 אוקטבות', [
          ...HARRIS4.map(([x, minor]) => sc({ hands: 'RL', scale: x, ...(minor ? { minor: true } : {}), motion: 'formula', octaves: 2 })),
          sc({ hands: 'RL', octaves: 4, perBeat: 4, scale: 'dom-dim' }),
          sc({ hands: 'RL', octaves: 4, perBeat: 4, scale: 'dom5-dim' }),
        ], 'major', [SN[3], SN[7]]),
        // AUDIT-TECH-CANON §1 / §6 #3 (SPEC-TECHNIQUE §4.11): the chromatic scale in contrary motion with the hands starting
        // a major 3rd apart (ABRSM Piano 2021–22, Grade 5: LH F♯, RH A♯) and a minor 3rd apart (Grade 7: LH C♯, RH E), 2
        // octaves, every key (the LH on the key note); the speed is the level's (gradeSpeeds)
        L('scales', 41, 'Chromatic in contrary motion, hands a major 3rd apart', 'כרומטי בתנועה נגדית, הידיים בהפרש טרצה גדולה', [sc({ hands: 'RL', scale: 'chromatic', octaves: 2, motion: 'contrary', option: 4 })]),
        L('scales', 42, 'Chromatic in contrary motion, hands a minor 3rd apart', 'כרומטי בתנועה נגדית, הידיים בהפרש טרצה קטנה', [sc({ hands: 'RL', scale: 'chromatic', octaves: 2, motion: 'contrary', option: 3 })]),
      ],
    },
    {
      id: 'arpeggios',
      title: t('Arpeggios', "ארפג'יו"),
      levels: [
        L('arpeggios', 1, 'Major triads, root position, each hand', "משולשים מז׳וריים, מצב יסודי, כל יד", [
          ar({ hands: 'R', octaves: 1 }),
          ar({ hands: 'L', octaves: 1 }),
          ar({ hands: 'R', octaves: 2 }),
          ar({ hands: 'L', octaves: 2 }),
        ]),
        L('arpeggios', 2, 'Inversions, each hand', 'היפוכים, כל יד', [
          ar({ option: 1 }),
          ar({ option: 2 }),
          ar({ hands: 'L', option: 1 }),
          ar({ hands: 'L', option: 2 }),
        ]),
        L('arpeggios', 3, 'Hands together, 2 octaves (major and minor)', "ידיים יחד, 2 אוקטבות (מז׳ור ומינור)", [
          ar({ hands: 'RL', octaves: 2 }),
          ar({ hands: 'RL', octaves: 2, minor: true }),
        ]),
        L('arpeggios', 4, 'Dominant 7th', 'ספטאקורד דומיננטי', [
          ar({ kind: 'arp-dom7' }),
          ar({ kind: 'arp-dom7', hands: 'L' }),
          ar({ kind: 'arp-dom7', hands: 'RL' }),
        ]),
        L('arpeggios', 5, 'Diminished 7th', 'ספטאקורד מוקטן', [ar({ kind: 'arp-dim7' }), ar({ kind: 'arp-dim7', hands: 'RL' })], 'minor'),
        L('arpeggios', 6, '4 octaves, contrary motion', '4 אוקטבות, תנועה נגדית', [
          ar({ hands: 'RL', octaves: 4, perBeat: 4 }),
          ar({ hands: 'RL', octaves: 2, motion: 'contrary' }),
        ], 'major', [AN[4], AN[7]]),
        // SPEC-HAND-BALANCE B1: each jazz 7th's left hand (appended: the right-hand items keep their places)
        L('arpeggios', 7, 'maj7 / m7 / ø7 (jazz)', "maj7 / m7 / ø7 (ג'אז)", [ar({ kind: 'arp-maj7' }), ar({ kind: 'arp-m7' }), ar({ kind: 'arp-hd7' }), ar({ kind: 'arp-maj7', hands: 'L' }), ar({ kind: 'arp-m7', hands: 'L' }), ar({ kind: 'arp-hd7', hands: 'L' })], cyc4),
        L('arpeggios', 8, 'Broken chords through the inversions', 'אקורדים שבורים דרך ההיפוכים', [
          ar({ kind: 'broken' }),
          ar({ kind: 'broken', option: 1 }),
          ar({ kind: 'broken', hands: 'RL' }),
        ]),
        L(
          'arpeggios',
          9,
          'Minor triads: inversions, each hand',
          'משולשים מינוריים: היפוכים, כל יד',
          [ar({ minor: true }), ar({ minor: true, option: 1 }), ar({ minor: true, option: 2 }), ar({ hands: 'L', minor: true, option: 1 }), ar({ hands: 'L', minor: true, option: 2 })],
          'minor',
        ),
        L('arpeggios', 10, 'Dominant 7th from every chord tone', 'ספטאקורד דומיננטי מכל צליל אקורד', [
          ar({ kind: 'arp-dom7', option: 1 }),
          ar({ kind: 'arp-dom7', option: 2 }),
          ar({ kind: 'arp-dom7', option: 3 }),
          ar({ kind: 'arp-dom7', hands: 'RL', option: 1 }),
        ], 'major', [AN[3], AN[5]]),
        L(
          'arpeggios',
          11,
          'Diminished 7th from every note',
          'ספטאקורד מוקטן מכל צליל',
          [ar({ kind: 'arp-dim7', option: 1 }), ar({ kind: 'arp-dim7', option: 2 }), ar({ kind: 'arp-dim7', option: 3 }), ar({ kind: 'arp-dim7', hands: 'L' })],
          'minor',
          [AN[3], AN[5]],
        ),
        L('arpeggios', 12, '3 octaves hands together; jazz 7ths hands together', '3 אוקטבות בידיים יחד; ספטאקורדי ג׳אז בידיים יחד', [
          ar({ hands: 'RL', octaves: 3 }),
          ar({ hands: 'RL', octaves: 3, minor: true }),
          ar({ kind: 'arp-maj7', hands: 'RL' }),
          ar({ kind: 'arp-m7', hands: 'RL' }),
          ar({ kind: 'arp-hd7', hands: 'RL' }),
        ], 'major', [AN[4], AN[6]]),
        L('arpeggios', 13, 'Blocked chords through the inversions', 'אקורדים סגורים דרך ההיפוכים', [ar({ kind: 'blocked' }), ar({ kind: 'blocked', hands: 'L' }), ar({ kind: 'blocked', hands: 'RL' })]),
        L(
          'arpeggios',
          14,
          'Minor broken and blocked chords',
          'אקורדים שבורים וסגורים במינור',
          [ar({ kind: 'broken', minor: true }), ar({ kind: 'broken', minor: true, option: 1 }), ar({ kind: 'broken', minor: true, hands: 'RL' }), ar({ kind: 'blocked', minor: true, hands: 'RL' })],
          'minor',
        ),
        // TECHNIQUE-COVERAGE-AUDIT §4.6 #4: contrary motion beyond the major triad (arpeggios-6), and the dominant and
        // diminished 7ths at 4 octaves hands together (ABRSM Grades 6–8, RCM Levels 8–10).
        L('arpeggios', 15, 'Contrary motion: minor, dominant 7th and diminished 7th', 'תנועה נגדית: מינור, ספטאקורד דומיננטי וספטאקורד מוקטן', [
          ar({ hands: 'RL', octaves: 2, motion: 'contrary', minor: true }),
          ar({ kind: 'arp-dom7', hands: 'RL', octaves: 2, motion: 'contrary' }),
          ar({ kind: 'arp-dim7', hands: 'RL', octaves: 2, motion: 'contrary' }),
        ], 'major', [AN[4], AN[6]]),
        L('arpeggios', 16, 'Dominant 7th and diminished 7th, 4 octaves hands together', 'ספטאקורד דומיננטי ומוקטן, 4 אוקטבות בידיים יחד', [
          ar({ kind: 'arp-dom7', hands: 'RL', octaves: 4, perBeat: 4 }),
          ar({ kind: 'arp-dim7', hands: 'RL', octaves: 4, perBeat: 4 }),
        ], 'major', [AN[5], AN[7]]),
        // N3 (RESEARCH-TOP-TIERS §4.1; RCM Levels 9–10, 16ths ♩80 / ♩96): broken four-note chords on I, V7 and vii°7 in the
        // alternate-note pattern, hands together — the arpeggio targets T6–T8 (4.13 → 5.46 n/s, factor 0.78).
        L('arpeggios', 17, 'Broken four-note chords, alternate notes: I, V7, vii°7', 'אקורדים שבורים בני ארבעה צלילים, צלילים מתחלפים: I, V7, vii°7', [0, 1, 2].map((o) => ar({ kind: 'broken-alt', option: o, hands: 'RL', perBeat: 4 })), 'major', [4.13, 5.46]),
        // Technique gaps 2026-12-07 (acceptance run; canon-gap A16, RESEARCH-KEY-EXERCISES A9 / #16, RCM broken patterns):
        // the triad arpeggios hands together in the inversions (2 octaves, then 4), hand-over-hand, and the skip arpeggio
        // 1-5-3-8 on the triad — major and minor, every key, standard fingering (triadArpFinger, genBrokenAlt).
        L('arpeggios', 18, 'Inversions hands together, 2 octaves (major and minor)', 'היפוכים בידיים יחד, 2 אוקטבות (מז׳ור ומינור)', [
          ar({ hands: 'RL', octaves: 2, option: 1 }),
          ar({ hands: 'RL', octaves: 2, option: 2 }),
          ar({ hands: 'RL', octaves: 2, option: 1, minor: true }),
          ar({ hands: 'RL', octaves: 2, option: 2, minor: true }),
        ], 'major', [AN[5], AN[7]]),
        L('arpeggios', 19, 'Inversions hands together, 4 octaves (major and minor)', 'היפוכים בידיים יחד, 4 אוקטבות (מז׳ור ומינור)', [
          ar({ hands: 'RL', octaves: 4, option: 1, perBeat: 4 }),
          ar({ hands: 'RL', octaves: 4, option: 2, perBeat: 4 }),
          ar({ hands: 'RL', octaves: 4, option: 1, perBeat: 4, minor: true }),
          ar({ hands: 'RL', octaves: 4, option: 2, perBeat: 4, minor: true }),
        ], 'major', [AN[6], AN[7]]),
        L('arpeggios', 20, 'Hand-over-hand arpeggios, 3 and 4 octaves (major and minor)', 'ארפג׳יו יד־מעל־יד, 3 ו־4 אוקטבות (מז׳ור ומינור)', [
          ar({ kind: 'arp-hoh', hands: 'RL', octaves: 3 }),
          ar({ kind: 'arp-hoh', hands: 'RL', octaves: 3, minor: true }),
          ar({ kind: 'arp-hoh', hands: 'RL', octaves: 4 }),
          ar({ kind: 'arp-hoh', hands: 'RL', octaves: 4, minor: true }),
        ], 'major', [AN[3], AN[5]]),
        L('arpeggios', 21, 'Skip arpeggios 1-5-3-8 through the inversions: each hand, then hands together (major and minor)', 'ארפג׳יו בדילוג 1-5-3-8 דרך ההיפוכים: כל יד, ואז ידיים יחד (מז׳ור ומינור)', [
          ...[false, true].flatMap((minor) => (['R', 'L', 'RL'] as const).map((hands) => ar({ kind: 'broken-alt', option: 0, hands, perBeat: 2, ...(minor ? { minor } : {}) }))),
        ], 'major', [AN[3], AN[5]]),
        // B10 (SPEC-PRACTICE-BY-SUBAREA §10; CALIBRATION-PIANO-GRADES §3.2, the boards marked [V] there): the empty
        // arpeggio cells L1 and L2, on the existing triad and broken-chord kinds, every key, major and minor.
        // The major triads each hand (1 and 2 octaves) are arpeggios-1 (L0) and the right-hand broken chords are
        // arpeggios-8 / -14: an item belongs to one level (unique item ids), so these steps hold the rest.
        // - L1: minor triad arpeggios, 1 octave, each hand (ABRSM G1: A minor); broken chords in the left hand, major and
        //   minor (Trinity G1 broken chords hands separately; RCM L1 tonic triads broken through the inversions);
        // - L2: minor triad arpeggios, 2 octaves, each hand (ABRSM G2, Trinity G2: 2 octaves hands separately).
        L('arpeggios', 22, 'Minor triads, 1 octave, each hand; left-hand broken chords', 'משולשים מינוריים, אוקטבה אחת, כל יד; אקורדים שבורים ביד שמאל', [
          ar({ hands: 'R', octaves: 1, minor: true }),
          ar({ hands: 'L', octaves: 1, minor: true }),
          ar({ kind: 'broken', hands: 'L' }),
          ar({ kind: 'broken', hands: 'L', minor: true }),
        ], 'major', [AN[0] * 0.75, AN[0]]),
        L('arpeggios', 23, 'Minor triads, 2 octaves, each hand', 'משולשים מינוריים, 2 אוקטבות, כל יד', [
          ar({ hands: 'R', octaves: 2, minor: true }),
          ar({ hands: 'L', octaves: 2, minor: true }),
        ], 'major', [AN[0], AN[1]]),
        // AUDIT-TECH-CANON §1 / §6 #2 (canon-gap A22; SPEC-TECHNIQUE §4.11): RCM Piano Syllabus 2022 "Dominant 7th - with
        // inversions" and "Leading-Tone Dim. 7th - with inversions", broken and blocked: hands separately at Levels 5 (V7) and 6
        // (vii°7), hands together from Level 7. Then the four-note arpeggios from every inversion (RCM Level 9 "with
        // inversions, HT, 4 octaves"): the left hand (the right is arpeggios-10 / -11), then hands together over 4 octaves.
        L('arpeggios', 24, 'Dominant 7th chords broken through the inversions, each hand', 'ספטאקורד דומיננטי שבור דרך ההיפוכים, כל יד', [ar({ kind: 'broken-7' }), ar({ kind: 'broken-7', hands: 'L' })]),
        L('arpeggios', 25, 'Dominant 7th chords blocked through the inversions, each hand', 'ספטאקורד דומיננטי סגור דרך ההיפוכים, כל יד', [ar({ kind: 'blocked-7' }), ar({ kind: 'blocked-7', hands: 'L' })]),
        L('arpeggios', 26, 'Diminished 7th chords broken through the inversions, each hand', 'ספטאקורד מוקטן שבור דרך ההיפוכים, כל יד', [ar({ kind: 'broken-7', option: 1 }), ar({ kind: 'broken-7', option: 1, hands: 'L' })], 'minor'),
        L('arpeggios', 27, 'Diminished 7th chords blocked through the inversions, each hand', 'ספטאקורד מוקטן סגור דרך ההיפוכים, כל יד', [ar({ kind: 'blocked-7', option: 1 }), ar({ kind: 'blocked-7', option: 1, hands: 'L' })], 'minor'),
        L('arpeggios', 28, 'Dominant and diminished 7th chords broken through the inversions, hands together', 'ספטאקורד דומיננטי ומוקטן שבורים דרך ההיפוכים, ידיים יחד', [ar({ kind: 'broken-7', hands: 'RL' }), ar({ kind: 'broken-7', option: 1, hands: 'RL' })]),
        L('arpeggios', 29, 'Dominant and diminished 7th chords blocked through the inversions, hands together', 'ספטאקורד דומיננטי ומוקטן סגורים דרך ההיפוכים, ידיים יחד', [ar({ kind: 'blocked-7', hands: 'RL' }), ar({ kind: 'blocked-7', option: 1, hands: 'RL' })]),
        L('arpeggios', 30, 'Dominant and diminished 7th arpeggios from every inversion, left hand', 'ארפג׳יו ספטאקורד דומיננטי ומוקטן מכל היפוך, יד שמאל', (['arp-dom7', 'arp-dim7'] as const).flatMap((kind) => [1, 2, 3].map((o) => ar({ kind, hands: 'L', option: o })))),
        L('arpeggios', 31, 'Dominant and diminished 7th arpeggios from every inversion, 4 octaves hands together', 'ארפג׳יו ספטאקורד דומיננטי ומוקטן מכל היפוך, 4 אוקטבות בידיים יחד', (['arp-dom7', 'arp-dim7'] as const).flatMap((kind) => [1, 2, 3].map((o) => ar({ kind, hands: 'RL', octaves: 4, perBeat: 4, option: o })))),
      ],
    },
    {
      id: 'cadences',
      title: t('Cadences', 'קדנצות'),
      levels: [
        L(
          'cadences',
          1,
          'I–IV–V–I in C, G, F',
          'I–IV–V–I ב־C, G, F',
          [c('cadence-1', { option: 0 }), c('cadence-1', { option: 1 }), c('cadence-1', { option: 2 })],
          [0, 7, 5],
        ),
        L(
          'cadences',
          2,
          'I–IV–I6/4–V7–I, three top positions',
          'I–IV–I6/4–V7–I, שלושה מצבים עליונים',
          [0, 1, 2].map((o) => c('cadence-64', { option: o })),
          [0, 7, 5, 2, 10, 9],
        ),
        L('cadences', 3, 'All keys, major and minor', "כל הסולמות, מז׳ור ומינור", [c('cadence-64'), c('cadence-64', { minor: true })]),
        L('cadences', 4, 'ii6–V7–I, the circle, V/V', 'ii6–V7–I, המעגל, V/V', [c('cadence-ii6'), c('cadence-circle'), c('cadence-vofv')]),
        L(
          'cadences',
          5,
          'Neapolitan 6th and augmented 6th',
          'שישית נפוליטנית ושישית מוגדלת',
          [c('cadence-n6', { minor: true }), c('cadence-aug6', { minor: true })],
          'minor',
        ),
        L('cadences', 6, 'Plagal and deceptive cadences', 'קדנצה פלגאלית ומטעה', [c('cadence-plagal'), c('cadence-deceptive'), c('cadence-plagal', { option: 1 }), c('cadence-deceptive', { option: 2 })]),
        L(
          'cadences',
          7,
          'Minor: deceptive, plagal, Picardy 3rd; ii6 and the circle',
          'מינור: מטעה, פלגאלית, טרצה פיקרדית; ii6 והמעגל',
          [c('cadence-deceptive', { minor: true }), c('cadence-plagal', { minor: true }), c('cadence-picardy', { minor: true }), c('cadence-ii6', { minor: true }), c('cadence-circle', { minor: true })],
          'minor',
        ),
        // canon wave 3 (2026-12-07, .claude/docs-src/pedagogy/canon-waves-3-4-sources.md): the classical vocabulary in the
        // key session, major and minor rows; appended, so the ids above stay
        L('cadences', 8, 'Half cadences: I–V, I–IV–V, I–ii6–V', 'קדנצות חצויות: I–V, I–IV–V, I–ii6–V', [c('cadence-half'), c('cadence-half', { minor: true })]),
        L('cadences', 9, 'Phrygian half cadence: i–iv6–V', 'קדנצה חצויה פריגית: i–iv6–V', [c('cadence-phc', { minor: true, option: 1 })], 'minor'),
        L('cadences', 10, 'Inverted V7 to the tonic: V4/3–I6, V4/2–I6, V6/5–I', 'V7 בהיפוך אל הטוניקה: V4/3–I6, V4/2–I6, V6/5–I', [c('cadence-inv'), c('cadence-inv', { minor: true })]),
        L('cadences', 11, 'The perfect cadence in minor: i–iv–V–i', 'הקדנצה המושלמת במינור: i–iv–V–i', [0, 1, 2].map((o) => c('cadence-1', { minor: true, option: o })), 'minor'),
        L('cadences', 12, 'The Neapolitan 6th in major: I–N6–V7–I', 'השישית הנפוליטנית במז׳ור: I–N6–V7–I', [c('cadence-n6')]),
        L('cadences', 13, 'The German augmented 6th in major (♯2): I–Ger+6–I6/4–V7–I', 'השישית הגרמנית המוגדלת במז׳ור (♯2): I–Ger+6–I6/4–V7–I', [c('cadence-aug6')]),
        L('cadences', 14, 'The progression I–IV–V6/4–5/3–I', 'המהלך I–IV–V6/4–5/3–I', [c('cadence-rcm8'), c('cadence-rcm8', { minor: true })]),
        L('cadences', 15, 'The progression I–vi–IV–V6/4–V7–I', 'המהלך I–vi–IV–V6/4–V7–I', [c('cadence-rcm9'), c('cadence-rcm9', { minor: true })]),
        // the rule of the octave with the 5th on top: the root / 3rd-on-top starts find no path in strict four voices (no
        // unison, no doubled leading tone, no parallels) without a voice leaping a 4th (the I–V6 at the top): left out
        L('cadences', 16, 'The rule of the octave (Fenaroli), up and down', 'כלל האוקטבה (פנרולי), עולה ויורד', [c('cadence-octave', { option: 2 })]),
        // classical harmony gaps (owner 2026-12-19; docs/AUDIT-TRACK-SUBAREAS-2026-12-19.md): four parts from Roman numerals and
        // figures, every tendency tone resolved. Building chords (classical) Levels 6-8, then Connecting chords Level 8.
        L('cadences', 17, 'The leading-tone 7th chord to the tonic: root, 4/3, 6/5', 'ספטאקורד הצליל המוביל אל הטוניקה: יסודי, 4/3, 6/5', [c('cadence-vii7'), c('cadence-vii7', { minor: true })]),
        L('cadences', 18, 'V7/V in four parts: 6/5 and 4/3 to V', 'V7/V בארבעה קולות: 6/5 ו-4/3 אל V', [c('cadence-v7v'), c('cadence-v7v', { minor: true })]),
        L('cadences', 19, 'Secondary dominants of vi and ii in inversion', 'דומיננטות משניות של vi ושל ii בהיפוך', [c('cadence-secdom')]),
        L('cadences', 20, 'The leading-tone 7th of V: root and 6/5', 'ספטאקורד הצליל המוביל של V: יסודי ו-6/5', [c('cadence-vii7v'), c('cadence-vii7v', { minor: true })]),
        L('cadences', 21, 'Secondary dominants of iii and IV in inversion', 'דומיננטות משניות של iii ושל IV בהיפוך', [c('cadence-secdom2')]),
        L('cadences', 22, 'A four-part phrase from Roman numerals and figures', 'משפט בארבעה קולות מספרות רומיות וספרות הבס', [c('cadence-chorale'), c('cadence-chorale', { minor: true })]),
        L('cadences', 23, 'The Italian 6th (It+6) in four parts', 'השישית האיטלקית המוגדלת בארבעה קולות', [c('cadence-it6'), c('cadence-it6', { minor: true })]),
        L('cadences', 24, 'The French 6th (Fr+6) in four parts', 'השישית הצרפתית המוגדלת בארבעה קולות', [c('cadence-fr6'), c('cadence-fr6', { minor: true })]),
        L('cadences', 25, 'The common-tone diminished 7th of the tonic', 'ספטאקורד מוקטן עם צליל משותף על הטוניקה', [c('cadence-ct7', { option: 2 })]),
        L('cadences', 26, 'Modulation by a pivot chord to a closely related key', 'מודולציה באקורד ציר אל סולם קרוב', [c('cadence-modd'), c('cadence-modd', { minor: true })]),
        L('cadences', 27, 'Chromatic voice leading: the leading-tone 7th of ii', 'הובלת קולות כרומטית: ספטאקורד הצליל המוביל של ii', [c('cadence-chrom')]),
        L('cadences', 28, 'The diminished 7th as a pivot: to ii and to IV', 'הספטאקורד המוקטן כציר: אל ii ואל IV', [c('cadence-dim7piv')]),
      ],
    },
    {
      id: 'fingers',
      title: t('Finger independence', 'עצמאות אצבעות'),
      levels: [
        L('fingers', 1, 'Five-finger patterns', 'תבניות חמש אצבעות', [f({}), f({ hands: 'L' }), f({ hands: 'RL' }), f({ hands: 'RL', option: 1 })]),
        L(
          'fingers',
          2,
          'Hanon No. 1 and Hanon-style patterns',
          'האנון מס׳ 1 ותבניות בסגנון האנון',
          // SPEC-HAND-BALANCE B1: each hand alone of Hanon No. 1 and the first Hanon-style pattern (part.ts parts of the
          // hands-together items), appended
          [f({ kind: 'hanon-1', hands: 'RL' }), ...[1, 2, 3, 4, 5, 6].map((o) => f({ kind: 'hanon-style', hands: 'RL', option: o })), ...handParts(f({ kind: 'hanon-1', hands: 'RL' })), ...handParts(f({ kind: 'hanon-style', hands: 'RL', option: 1 }))],
          [0],
        ),
        L('fingers', 3, 'Held-note independence', 'צליל מוחזק', [f({ kind: 'held' }), f({ kind: 'held', hands: 'L' })], [0, 7, 5]),
        L(
          'fingers',
          4,
          'Trills on finger pairs',
          'טרילים בזוגות אצבעות',
          [0, 1, 2, 3, 4].map((o) => f({ kind: 'trill', option: o })),
          [0],
        ),
        L('fingers', 5, 'Repeated notes 4-3-2-1', 'צלילים חוזרים 4-3-2-1', [f({ kind: 'repeated' }), f({ kind: 'repeated', hands: 'L' })], [0, 7, 5]),
        L('fingers', 6, 'Hanon in all keys', 'האנון בכל הסולמות', [
          f({ kind: 'hanon-1', hands: 'RL', perBeat: 4 }),
          f({ kind: 'hanon-style', hands: 'RL', option: 2, perBeat: 4 }),
        ], 'major', [SN[3], AN[7]]),
        L('fingers', 7, 'Hanon Part II 39–43 (scales and arpeggios)', 'האנון חלק ב׳ 39–43 (סולמות וארפג׳יו)', [
          sc({ hands: 'RL', perBeat: 4 }),
          sc({ hands: 'RL', perBeat: 4, scale: 'chromatic' }),
          ar({ hands: 'RL', perBeat: 4 }),
          ar({ kind: 'arp-dim7', hands: 'RL', perBeat: 4 }),
          ar({ kind: 'arp-dom7', hands: 'RL', perBeat: 4 }),
        ], 'major', [SN[3], AN[7]]),
        L(
          'fingers',
          8,
          'Thumb under: passing after 3 and after 4',
          'העברת אגודל: אחרי 3 ואחרי 4',
          [f({ kind: 'thumb-under' }), f({ kind: 'thumb-under', hands: 'L' }), f({ kind: 'thumb-under', option: 1 }), f({ kind: 'thumb-under', hands: 'L', option: 1 }), f({ kind: 'thumb-under', hands: 'RL', option: 1, perBeat: 4 })],
          [0, 7, 2, 5, 9],
        ),
        L(
          'fingers',
          9,
          'Ornaments: mordents, turn, grace notes, trill with a turn',
          'קישוטים: מורדנטים, גרופטו, צלילי חן, טריל עם סיום',
          [...[0, 1, 2, 3, 4, 5].map((o) => f({ kind: 'ornament', option: o })), f({ kind: 'ornament', hands: 'L', option: 0 }), f({ kind: 'ornament', hands: 'L', option: 2 })],
          [0, 7, 5, 2, 9],
        ),
        L(
          'fingers',
          10,
          'Held notes: hold 1 + 5, hold the middle finger (Pischna / Dohnányi style)',
          'צלילים מוחזקים: 1 ו-5, האצבע האמצעית (בסגנון פישנה / דוהנאני)',
          [f({ kind: 'held', option: 1 }), f({ kind: 'held', hands: 'L', option: 1 }), f({ kind: 'held', option: 2 }), f({ kind: 'held', hands: 'L', option: 2 })],
          [0, 7, 5, 2],
        ),
        L(
          'fingers',
          11,
          'Measured trills 6 and 8 per beat',
          'טרילים מדודים, 6 ו-8 לפעמה',
          [f({ kind: 'trill', option: 1, perBeat: 6 }), f({ kind: 'trill', option: 3, perBeat: 6 }), f({ kind: 'trill', option: 4, perBeat: 6 }), f({ kind: 'trill', option: 1, perBeat: 8 }), f({ kind: 'trill', hands: 'L', option: 1, perBeat: 6 })],
          [0, 7],
        ),
        L(
          'fingers',
          12,
          'Repeated chords and rotation (broken 6ths and octaves)',
          'אקורדים חוזרים ורוטציה (סקסטות ואוקטבות שבורות)',
          [f({ kind: 'rep-chords' }), f({ kind: 'rep-chords', hands: 'L' }), f({ kind: 'rotation' }), f({ kind: 'rotation', option: 1 }), f({ kind: 'rotation', hands: 'L' })],
          [0, 7, 5, 2],
        ),
        L('fingers', 13, 'Czerny-style velocity: runs and figuration over the LH', 'מהירות בסגנון צ׳רני: ריצות ופיגורציה מעל יד שמאל', [
          f({ kind: 'velocity', hands: 'RL' }),
          f({ kind: 'velocity', hands: 'RL', option: 1 }),
          // SPEC-HAND-BALANCE B1: each hand's part of the first study alone (part.ts)
          ...handParts(f({ kind: 'velocity', hands: 'RL' })),
        ]),
        L('fingers', 14, 'Repeated notes and Hanon-style patterns in all keys', 'צלילים חוזרים ותבניות בסגנון האנון בכל הסולמות', [
          f({ kind: 'repeated', perBeat: 3 }),
          f({ kind: 'hanon-style', hands: 'RL', option: 3, perBeat: 4 }),
          f({ kind: 'hanon-style', hands: 'RL', option: 5, perBeat: 4 }),
          f({ kind: 'hanon-style', hands: 'RL', option: 6, perBeat: 4 }),
        ], 'major', [SN[3], SN[5]]),
        // TECHNIQUE-COVERAGE-AUDIT §4.6 #2: Hanon Part I Nos. 2–20 as printed (two octaves, 16ths, hands together), in all
        // 12 keys — Hanon's own advice is to learn them a few at a time. No. 20 spans three octaves (octaves: 3 marks its range).
        // SPEC-HAND-BALANCE B1: No. 2 each hand alone (part.ts), after the four hands-together items
        L('fingers', 15, 'Hanon Nos. 2–5, hands together; No. 2 each hand', 'האנון מס׳ 2–5, ידיים יחד; מס׳ 2 בכל יד', [...[2, 3, 4, 5].map((o) => f({ kind: 'hanon', hands: 'RL', option: o, perBeat: 4 })), ...handParts(f({ kind: 'hanon', hands: 'RL', option: 2, perBeat: 4 }))], 'major', [SN[2], SN[4]]),
        L('fingers', 16, 'Hanon Nos. 6–10, hands together', 'האנון מס׳ 6–10, ידיים יחד', [6, 7, 8, 9, 10].map((o) => f({ kind: 'hanon', hands: 'RL', option: o, perBeat: 4 })), 'major', [SN[2], SN[4]]),
        L('fingers', 17, 'Hanon Nos. 11–15, hands together', 'האנון מס׳ 11–15, ידיים יחד', [11, 12, 13, 14, 15].map((o) => f({ kind: 'hanon', hands: 'RL', option: o, perBeat: 4 })), 'major', [SN[3], SN[5]]),
        L('fingers', 18, 'Hanon Nos. 16–20, hands together', 'האנון מס׳ 16–20, ידיים יחד', [16, 17, 18, 19, 20].map((o) => f({ kind: 'hanon', hands: 'RL', option: o, perBeat: 4, ...(o === 20 ? { octaves: 3 } : {}) })), 'major', [SN[3], SN[5]]),
        // AUDIT-TECH-CANON §3 / §6 #4 (SPEC-TECHNIQUE §4.11): measured tremolo, rotation (Hanon Part III "tremolos";
        // Dohnányi No. 17a broken-chord tremolo). No exam board lists it (ABRSM / RCM technique: none); placed by the audit's
        // L6–8 band beside rotation (fingers-12, L7): broken octaves at L6, the chord tremolo at L7. Each hand, every key.
        L('fingers', 19, 'Tremolo in broken octaves, each hand', 'טרמולו באוקטבות שבורות, כל יד', [f({ kind: 'tremolo', perBeat: 4 }), f({ kind: 'tremolo', hands: 'L', perBeat: 4 })], 'major', LADDER(6)),
        L('fingers', 20, 'Chord tremolo, each hand', 'טרמולו אקורדים, כל יד', [f({ kind: 'tremolo', option: 1, perBeat: 4 }), f({ kind: 'tremolo', option: 1, hands: 'L', perBeat: 4 })], 'major', LADDER(7)),
      ],
    },
    {
      id: 'control',
      title: t('Control', 'שליטה'),
      levels: [
        L(
          'control',
          1,
          'Legato vs staccato',
          'לגאטו מול סטקטו',
          [
            k({ articulation: 'legato' }),
            k({ articulation: 'staccato' }),
            k({ hands: 'L', articulation: 'legato' }),
            k({ hands: 'L', articulation: 'staccato' }),
          ],
          [0, 7, 5],
        ),
        L('control', 2, 'Portato', 'פורטטו', [k({ articulation: 'portato' }), k({ hands: 'L', articulation: 'portato' })], [0, 7, 5]),
        L(
          'control',
          3,
          'One dynamic level',
          'רמת עוצמה אחת',
          (['even-mf', 'even-p', 'even-f', 'even-pp', 'even-ff'] as DynamicsGoal[]).map((d) => k({ dynamics: d })),
          [0, 7, 5],
        ),
        // MEASUREMENT-AUDIT E1: crescendo up the scale and diminuendo back down, the halves graded as separate lines,
        // each hand then hands together, in all 12 keys.
        L(
          'control',
          4,
          'Crescendo up, diminuendo down',
          'קרשנדו למעלה, דימינואנדו למטה',
          [k({ dynamics: 'cresc' }), k({ hands: 'L', dynamics: 'cresc' }), k({ hands: 'RL', dynamics: 'cresc' })],
          ALL12,
        ),
        L(
          'control',
          5,
          'Accents every 3rd / 4th note',
          'הטעמה כל צליל שלישי / רביעי',
          [k({ dynamics: 'accent3', perBeat: 3 }), k({ dynamics: 'accent4', perBeat: 4 })],
          [0, 7, 5],
        ),
        L(
          'control',
          6,
          'Voicing: top note louder',
          'הבלטת הצליל העליון',
          [k({ kind: 'voicing', octaves: undefined }), k({ kind: 'voicing', hands: 'L', octaves: undefined })],
          [0, 7, 5],
        ),
        L('control', 7, 'Melody over Alberti bass', 'מנגינה מעל בס אלברטי', [k({ kind: 'melody-alberti', hands: 'RL', octaves: undefined })], [0, 7, 5]),
        L('control', 8, 'Balance: one hand louder than the other', 'איזון: יד אחת חזקה מהשנייה', [k({ kind: 'balance', hands: 'RL', option: 0 }), k({ kind: 'balance', hands: 'RL', option: 1 })], [0, 7, 5, 2]),
        L(
          'control',
          9,
          'Legato, staccato and portato hands together',
          'לגאטו, סטקטו ופורטטו בידיים יחד',
          [k({ hands: 'RL', articulation: 'legato' }), k({ hands: 'RL', articulation: 'staccato' }), k({ hands: 'RL', articulation: 'portato' }), k({ hands: 'RL', articulation: 'staccato', motion: 'contrary' })],
          [0, 7, 5, 2, 9],
        ),
        L('control', 10, 'Pedaling: direct and legato pedal', 'פדל: ישיר ולגאטו', [0, 1, 2].map((o) => ({ family: 'control' as FamilyId, kind: 'pedal', hands: 'RL' as const, option: o })), [0, 7, 5, 2, 10]),
        L(
          'control',
          11,
          'Sight-reading: five-finger melodies',
          'קריאה מהדף: מנגינות חמש אצבעות',
          [
            { family: 'control', kind: 'reading', hands: 'R', option: 0 },
            { family: 'control', kind: 'reading', hands: 'L', option: 0 },
            { family: 'control', kind: 'reading', hands: 'R', option: 0, minor: true },
          ],
          [0, 7, 5, 2, 9],
        ),
        L(
          'control',
          12,
          'Sight-reading: wider range, mixed rhythms, hands together',
          'קריאה מהדף: טווח רחב, מקצבים מעורבים, ידיים יחד',
          [
            { family: 'control', kind: 'reading', hands: 'R', option: 1 },
            { family: 'control', kind: 'reading', hands: 'RL', option: 2 },
          ],
          [0, 7, 5, 2, 10, 9, 4, 3],
        ),
        // MEASUREMENT-AUDIT §7 (owner's examples): dynamics measured as shapes, every item rubato first, then the tempo
        // ladder, in all 12 keys.
        // E1 variant: soft at the top, loud at both ends — against the scale's own pull to get louder as it rises.
        L('control', 13, 'Diminuendo up, crescendo down', 'דימינואנדו למעלה, קרשנדו למטה', [k({ dynamics: 'dim-cresc' }), k({ hands: 'L', dynamics: 'dim-cresc' }), k({ hands: 'RL', dynamics: 'dim-cresc' })], ALL12),
        // E2: contrary motion from the unison — louder as the hands move apart, softer as they come back; both hands'
        // lines are checked together (parallel dynamics), one and two octaves.
        L('control', 14, 'Contrary motion: louder out, softer in', 'תנועה נגדית: חזק החוצה, שקט פנימה', [k({ hands: 'RL', motion: 'contrary', octaves: 1, dynamics: 'cresc' }), k({ hands: 'RL', motion: 'contrary', dynamics: 'cresc' })], ALL12),
        // E3: the chromatic scale (2 octaves, 1-3 fingering) with a crescendo out and back, terraced p / f, hands together;
        // twelve starting notes.
        L(
          'control',
          15,
          'Chromatic scale with dynamics',
          'סולם כרומטי עם דינמיקה',
          [k({ scale: 'chromatic', dynamics: 'cresc' }), k({ hands: 'L', scale: 'chromatic', dynamics: 'cresc' }), k({ scale: 'chromatic', dynamics: 'terraced' }), k({ hands: 'L', scale: 'chromatic', dynamics: 'terraced' }), k({ hands: 'RL', scale: 'chromatic', dynamics: 'cresc' })],
          ALL12,
        ),
        // E3c + E4: a soft level held at speed — 16ths up the tempo ladder at p (and the chromatic at pp, where the 1-3
        // fingering tempts the 3rd finger to accent). Getting faster by getting louder fails.
        L(
          'control',
          16,
          'Soft at speed: p and pp',
          'שקט במהירות: פיאנו ופיאניסימו',
          [k({ dynamics: 'even-p', perBeat: 4 }), k({ hands: 'L', dynamics: 'even-p', perBeat: 4 }), k({ hands: 'RL', dynamics: 'even-p', perBeat: 4 }), k({ scale: 'chromatic', dynamics: 'even-pp', perBeat: 4 }), k({ hands: 'L', scale: 'chromatic', dynamics: 'even-pp', perBeat: 4 })],
          ALL12,
          [SN[2], SN[5]],
        ),
        // B10 (SPEC-PRACTICE-BY-SUBAREA §10; CALIBRATION-PIANO-GRADES §3.5 / §3.7, the boards' requirements marked [V]
        // there): the empty Touch cells, on the existing five-finger and scale kinds, every key, major and minor rows.
        // - articulation L0: staccato and legato on the five-finger pattern, each hand (RCM Prep A staccato pentascales;
        //   ABRSM Initial sight-reading staccato);
        // - articulation L4: staccato harmonic minor scales, each hand, 2 octaves (Trinity G4 staccato scales; the major
        //   staccato scale each hand is control-1, L5);
        // - dynamics L0: the five-finger pattern at f, then at p (ABRSM Initial sight-reading f / p);
        // - dynamics L1: one octave each hand at mf and at p, then a crescendo up / diminuendo down (ABRSM G1 mf / mp and
        //   hairpins; Trinity scales at mf);
        // - dynamics L7: hands together over 4 octaves, crescendo up / diminuendo down, major and harmonic minor (Trinity
        //   G7 scales with crescendo / diminuendo; ABRSM G6–G7 four-octave scales).
        L('control', 17, 'Staccato and legato: the five-finger pattern', 'סטקטו ולגאטו: תבנית חמש האצבעות', [
          k({ kind: 'five', octaves: undefined, articulation: 'staccato' }),
          k({ kind: 'five', octaves: undefined, articulation: 'legato' }),
          k({ kind: 'five', hands: 'L', octaves: undefined, articulation: 'staccato' }),
          k({ kind: 'five', hands: 'L', octaves: undefined, articulation: 'legato' }),
          k({ kind: 'five', octaves: undefined, articulation: 'staccato', minor: true }),
          k({ kind: 'five', hands: 'L', octaves: undefined, articulation: 'staccato', minor: true }),
          // SPEC-HAND-BALANCE B1: the parallel five-finger pattern hands together, staccato
          k({ kind: 'five', hands: 'RL', octaves: undefined, articulation: 'staccato' }),
        ], ALL12, [1.4, 1.8]),
        L('control', 18, 'Staccato scales: harmonic minor, each hand', 'סולמות בסטקטו: מינור הרמוני, כל יד', [
          k({ articulation: 'staccato', scale: 'harmonic', minor: true }),
          k({ hands: 'L', articulation: 'staccato', scale: 'harmonic', minor: true }),
        ], ALL12, [SN[2], SN[3]]),
        L('control', 19, 'Loud and soft: the five-finger pattern at f, then at p', 'חזק וחלש: תבנית חמש האצבעות בפורטה ואז בפיאנו', [
          k({ kind: 'five', octaves: undefined, dynamics: 'even-f' }),
          k({ kind: 'five', octaves: undefined, dynamics: 'even-p' }),
          k({ kind: 'five', hands: 'L', octaves: undefined, dynamics: 'even-f' }),
          k({ kind: 'five', hands: 'L', octaves: undefined, dynamics: 'even-p' }),
          k({ kind: 'five', octaves: undefined, dynamics: 'even-p', minor: true }),
        ], ALL12, [1.4, 1.8]),
        L('control', 20, 'One octave at mf and at p, then a crescendo and diminuendo', 'אוקטבה אחת במצו־פורטה ובפיאנו, ואז קרשנדו ודימינואנדו', [
          k({ octaves: 1, dynamics: 'even-mf' }),
          k({ octaves: 1, dynamics: 'even-p' }),
          k({ hands: 'L', octaves: 1, dynamics: 'even-mf' }),
          k({ hands: 'L', octaves: 1, dynamics: 'even-p' }),
          k({ octaves: 1, dynamics: 'cresc' }),
          k({ hands: 'L', octaves: 1, dynamics: 'cresc' }),
        ], ALL12, [1.6, SN[0]]),
        L('control', 21, 'Four octaves hands together: crescendo up, diminuendo down', 'ארבע אוקטבות בידיים יחד: קרשנדו למעלה, דימינואנדו למטה', [
          k({ hands: 'RL', octaves: 4, dynamics: 'cresc', perBeat: 4 }),
          k({ hands: 'RL', octaves: 4, dynamics: 'cresc', scale: 'harmonic', minor: true, perBeat: 4 }),
        ], ALL12, [SN[5], SN[6]]),
        // SPEC-PIANO-DEPTH B3.3 (Touch · balance, Levels 1–3; owner 2026-12-14): a five-finger figure, loud, over a soft
        // accompaniment of the same harmony. The material rule: the app's own technical figures, no generated tune.
        // - L1 (control-28): over a held tonic, then a held 5th and half notes; (k-indep-7, the scale form, moves to L1);
        // - L2 (control-29): over a moving left hand in quarters;
        // - L3 (control-30): the left hand leads, under a held right-hand 5th or 3rd and 5th.
        L('control', 28, 'Balance: a five-finger figure loud over held notes', 'איזון: דמות של חמש אצבעות חזקה מעל צלילים מוחזקים', [
          k({ kind: 'balance-held', hands: 'RL', octaves: undefined, option: 0 }),
          k({ kind: 'balance-held', hands: 'RL', octaves: undefined, option: 1 }),
        ], ALL12, [1.4, 1.8]),
        L('control', 29, 'Balance: a five-finger figure loud over a moving left hand', 'איזון: דמות של חמש אצבעות חזקה מעל יד שמאל נעה', [
          k({ kind: 'balance-moving', hands: 'RL', octaves: undefined, option: 0 }),
          k({ kind: 'balance-moving', hands: 'RL', octaves: undefined, option: 1 }),
        ], ALL12, [1.4, 1.8]),
        L('control', 30, 'Balance: the left hand loud over a held right-hand note', 'איזון: יד שמאל חזקה מעל צליל מוחזק ביד ימין', [
          k({ kind: 'balance-lh', hands: 'RL', octaves: undefined, option: 0 }),
          k({ kind: 'balance-lh', hands: 'RL', octaves: undefined, option: 1 }),
        ], ALL12, [1.4, 1.8]),
        // AUDIT-PIANO-READY S4 (Touch · articulation at Levels 1-3, the first cells a tester meets), SPEC-PIANO-DEPTH B2.2:
        // the app's own technical figures, every key. A new step per ABRSM / Trinity grade that asks for the touch:
        // - L1 (control-31, -32): legato and staccato over one octave, each hand, major then harmonic minor (ABRSM G1 and
        //   Trinity G1 one-octave scales, ABRSM G1 sight-reading legato / staccato; B2.2 L1 "1 octave, each hand");
        // - L2 (control-22, -33): two-note slurs, on the five-finger pattern and on one octave, each hand (ABRSM G2 slurs and
        //   ties in the sight-reading, B2.2 A2.1-A2.2);
        // - L3 (control-23, -34): two slurred and two staccato in a group, one octave each hand; three slurred and one
        //   staccato; the 2 + 2 group hands together over two octaves (Trinity G3 sight-reading slurs, B2.2 A3.1-A3.3).
        L('control', 22, 'Two-note slurs: the five-finger pattern', 'קשתות של שני צלילים: תבנית חמש האצבעות', [
          k({ kind: 'art-group', octaves: undefined, option: 0 }),
          k({ kind: 'art-group', hands: 'L', octaves: undefined, option: 0 }),
          k({ kind: 'art-group', octaves: undefined, option: 0, minor: true }),
          k({ kind: 'art-group', hands: 'L', octaves: undefined, option: 0, minor: true }),
        ], ALL12, [SN[0], SN[1]]),
        L('control', 23, 'Two slurred, two staccato: eight notes, each hand', 'שניים בקשת, שניים בסטקטו: שמונה צלילים, כל יד', [
          k({ kind: 'art-group', octaves: 1, option: 1 }),
          k({ kind: 'art-group', hands: 'L', octaves: 1, option: 1 }),
          k({ kind: 'art-group', octaves: 1, option: 1, scale: 'harmonic', minor: true }),
          k({ kind: 'art-group', hands: 'L', octaves: 1, option: 1, scale: 'harmonic', minor: true }),
        ], ALL12, [SN[1], SN[2]]),
        L('control', 31, 'Legato and staccato: eight notes, each hand', 'לגאטו וסטקטו: שמונה צלילים, כל יד', [
          k({ octaves: 1, articulation: 'legato' }),
          k({ octaves: 1, articulation: 'staccato' }),
          k({ hands: 'L', octaves: 1, articulation: 'legato' }),
          k({ hands: 'L', octaves: 1, articulation: 'staccato' }),
        ], ALL12, [1.6, SN[0]]),
        L('control', 32, 'Legato and staccato: eight notes, harmonic form', 'לגאטו וסטקטו: שמונה צלילים, צורה הרמונית', [
          k({ octaves: 1, articulation: 'legato', scale: 'harmonic', minor: true }),
          k({ octaves: 1, articulation: 'staccato', scale: 'harmonic', minor: true }),
          k({ hands: 'L', octaves: 1, articulation: 'legato', scale: 'harmonic', minor: true }),
          k({ hands: 'L', octaves: 1, articulation: 'staccato', scale: 'harmonic', minor: true }),
        ], ALL12, [1.6, SN[0]]),
        L('control', 33, 'Two-note slurs: eight notes, each hand', 'קשתות של שני צלילים: שמונה צלילים, כל יד', [
          k({ kind: 'art-group', octaves: 1, option: 0 }),
          k({ kind: 'art-group', hands: 'L', octaves: 1, option: 0 }),
          k({ kind: 'art-group', octaves: 1, option: 0, scale: 'harmonic', minor: true }),
          k({ kind: 'art-group', hands: 'L', octaves: 1, option: 0, scale: 'harmonic', minor: true }),
        ], ALL12, [SN[0], SN[1]]),
        L('control', 34, 'Slur three, staccato one; two and two hands together', 'שלושה בקשת ואחד בסטקטו; שניים ושניים בשתי הידיים', [
          k({ kind: 'art-group', octaves: 1, option: 2 }),
          k({ kind: 'art-group', hands: 'L', octaves: 1, option: 2 }),
          k({ kind: 'art-group', hands: 'RL', octaves: 2, option: 1 }),
        ], ALL12, [SN[1], SN[2]]),
        // Owner 2026-12-22 (Touch above Level 4; SPEC-LEVELS-BY-COMBINATION §4.1 / §4.3): balance L5–L8 and dynamics L8, each
        // with a classical and a jazz form (styles.ts tags the forms that belong to one track), every key.
        // - balance L5: a melody over a faster accompaniment (Alberti bass in 16ths, then K. 545 and Kuhlau Op. 20 No. 1);
        //   jazz: a swung line over quiet rootless voicings;
        // - balance L6: the top note inside one hand's chords (each hand, then a Chopin and a Schubert phrase); jazz: the
        //   right hand's blocks, and ii–V–I with the melody on top and the root in the left hand;
        // - balance L7: the same with the top line growing and falling (then Chopin's own crescendo); jazz: locked hands;
        // - balance L8: one hand shaped, the other at p (Trinity G8 "different dynamics for RH and LH"); jazz: the line over a
        //   walking bass at p;
        // - dynamics L8: ff and pp in one scale (Trinity G8 "ff and pp"; ♩140 in 8ths = 4.67 notes a second, LBC §4.1).
        L('control', 24, 'Fortissimo up, pianissimo down, hands together', 'פורטיסימו למעלה, פיאניסימו למטה, ידיים יחד', [
          k({ kind: 'scale-extremes', hands: 'RL', octaves: 4 }),
          k({ kind: 'scale-extremes', hands: 'RL', octaves: 4, scale: 'harmonic', minor: true }),
        ], ALL12, [SN[3], T8_NPS]),
        L('control', 42, 'Fortissimo up, pianissimo down: jazz scales', 'פורטיסימו למעלה, פיאניסימו למטה: סולמות ג׳אז', [
          k({ kind: 'scale-extremes', scale: 'mixolydian', hands: 'RL' }),
          k({ kind: 'scale-extremes', scale: 'bebop-dom', hands: 'RL' }),
        ], ALL12, [SN[3], T8_NPS]),
        L('control', 35, 'Melody over a flowing accompaniment', 'מנגינה מעל ליווי זורם', [
          k({ kind: 'melody-alberti', hands: 'RL', octaves: undefined, perBeat: 4 }),
          ...touchExcerptsOfLevel(5).map((o) => k({ kind: 'balance-piece', hands: 'RL', octaves: undefined, option: o })),
        ], ALL12, [SN[2], 3.67]),
        JT('control', 36, 'A right-hand line over quiet left-hand chords', 'קו ביד ימין מעל אקורדים שקטים ביד שמאל', [0, 1].map((o) => k({ kind: 'balance-over', hands: 'RL', octaves: undefined, option: o, swing: true })), ALL12, [60, 100]),
        JT('control', 37, 'Melody on top of chords, in one hand', 'מנגינה בראש אקורדים, ביד אחת', [
          ...(['R', 'L', 'RL'] as const).map((hands) => k({ kind: 'balance-top', hands, octaves: undefined, option: 0 })),
          ...touchExcerptsOfLevel(6).map((o) => k({ kind: 'balance-piece', hands: 'RL', octaves: undefined, option: o })),
        ], ALL12, [44, 60]),
        JT('control', 38, 'Jazz chords with the melody on top, in one hand', 'אקורדי ג׳אז עם המנגינה למעלה, ביד אחת', [
          k({ kind: 'balance-block', octaves: undefined, option: 0 }),
          k({ kind: 'balance-block', octaves: undefined, option: 0, minor: true }),
          k({ kind: 'balance-block', hands: 'RL', octaves: undefined, option: 1 }),
        ], ALL12, [50, 72]),
        JT('control', 39, 'Melody on top of chords, growing and falling over the phrase', 'מנגינה בראש אקורדים, מתחזקת ונחלשת לאורך המשפט', [
          ...(['R', 'L', 'RL'] as const).map((hands) => k({ kind: 'balance-top', hands, octaves: undefined, option: 1 })),
          ...touchExcerptsOfLevel(7).map((o) => k({ kind: 'balance-piece', hands: 'RL', octaves: undefined, option: o })),
        ], ALL12, [44, 60]),
        JT('control', 40, 'Locked hands with a singing top voice', 'ידיים נעולות עם קול עליון ששר', [k({ kind: 'balance-locked', hands: 'RL', octaves: undefined }), k({ kind: 'balance-locked', hands: 'RL', octaves: undefined, minor: true })], ALL12, [56, 80]),
        L('control', 25, 'One hand grows and falls, the other stays soft', 'יד אחת מתחזקת ונחלשת, השנייה נשארת שקטה', [
          k({ kind: 'balance-shape', hands: 'RL', option: 0 }),
          k({ kind: 'balance-shape', hands: 'RL', option: 1 }),
          k({ kind: 'balance-shape', hands: 'RL', option: 0, scale: 'harmonic', minor: true }),
          k({ kind: 'balance-shape', hands: 'RL', option: 1, scale: 'harmonic', minor: true }),
        ], ALL12, [SN[2], T8_NPS]),
        JT('control', 41, 'A solo line over a quiet moving bass', 'קו סולו מעל בס מהלך שקט', [0, 1].map((o) => k({ kind: 'balance-walk', hands: 'RL', octaves: undefined, option: o, swing: true })), ALL12, [72, 120]),
      ],
    },
    {
      id: 'advanced',
      title: t('Advanced', 'מתקדם'),
      levels: [
        L('advanced', 1, 'Scales in octaves', 'סולמות באוקטבות', [x('octaves', { hands: 'R', octaves: 2 }), x('octaves', { hands: 'L', octaves: 2 })]),
        L('advanced', 2, 'Polyrhythm 3:2 and 4:3', 'פוליריתמיקה 3:2 ו-4:3', [x('polyrhythm', { option: 0 }), x('polyrhythm', { option: 1 })], [0]),
        L('advanced', 3, 'Staccato, chromatic and hands-together octaves', 'אוקטבות בסטקטו, כרומטיות ובידיים יחד', [
          x('octaves', { hands: 'R', octaves: 2, articulation: 'staccato' }),
          x('octaves', { hands: 'L', octaves: 2, articulation: 'staccato' }),
          x('octaves', { hands: 'R', octaves: 2, scale: 'chromatic' }),
          x('octaves', { hands: 'L', octaves: 2, scale: 'chromatic' }),
          x('octaves', { hands: 'RL', octaves: 2 }),
        ]),
        L('advanced', 4, 'Double 3rds and 6ths in one hand', 'טרצות וסקסטות כפולות ביד אחת', [
          x('double-notes', { hands: 'R', option: 0 }),
          x('double-notes', { hands: 'L', option: 0 }),
          x('double-notes', { hands: 'R', option: 1 }),
          x('double-notes', { hands: 'L', option: 1 }),
          x('double-notes', { hands: 'R', option: 0, octaves: 2 }),
          x('double-notes', { hands: 'R', option: 0, minor: true }),
        ]),
        L('advanced', 5, 'Leaps: waltz bass, two-octave jumps, outward leaps', 'קפיצות: בס ואלס, קפיצות של שתי אוקטבות, קפיצות החוצה', [x('leaps', { hands: 'L', option: 0 }), x('leaps', { hands: 'R', option: 1 }), x('leaps', { option: 2 })], [0, 7, 5, 2, 10]),
        L('advanced', 6, 'Polyrhythm with the hands swapped: 2:3 and 3:4', 'פוליריתמיקה בהחלפת ידיים: 2:3 ו-3:4', [x('polyrhythm', { option: 2 }), x('polyrhythm', { option: 3 })], [0, 7, 5]),
        L('advanced', 7, 'Polyrhythm in more keys', 'פוליריתמיקה בעוד סולמות', [x('polyrhythm', { option: 0 }), x('polyrhythm', { option: 1 })], [7, 5, 2, 10, 9]),
        L('advanced', 8, 'Hand crossing; leaps and double 6ths in more keys', 'הצלבת ידיים; קפיצות וסקסטות כפולות בעוד סולמות', [
          x('leaps', { hands: 'RL', option: 3 }),
          x('leaps', { hands: 'L', option: 0 }),
          x('leaps', { hands: 'RL', option: 2 }),
          x('double-notes', { hands: 'R', option: 1, minor: true }),
        ], [0, 7, 5, 2, 10, 9, 4, 3]),
        // TECHNIQUE-COVERAGE-AUDIT §4.6 #3: the minor forms — harmonic-minor octaves (each hand, hands together) and
        // double 3rds in the left hand (the right hand's are in advanced-4).
        L('advanced', 9, 'Minor: scales in octaves, double 3rds in the left hand', 'מינור: סולמות באוקטבות, טרצות כפולות ביד שמאל', [
          x('octaves', { hands: 'R', octaves: 2, minor: true }),
          x('octaves', { hands: 'L', octaves: 2, minor: true }),
          x('octaves', { hands: 'RL', octaves: 2, minor: true }),
          x('double-notes', { hands: 'L', option: 0, minor: true }),
        ], 'minor'),
        // N15 (RESEARCH-TOP-TIERS §4.1, T7–T8): the chromatic scale in octaves, hands together (RCM L9 16ths ♩60, L10 ♩80);
        // the octave factor 0.63 sets the content tier, the item climbs from 16ths ♩48 to ♩80.
        L('advanced', 10, 'The chromatic scale in octaves, hands together', 'הסולם הכרומטי באוקטבות, ידיים יחד', [x('octaves', { hands: 'RL', octaves: 2, scale: 'chromatic', perBeat: 4 })], 'major', [3.2, 5.33]),
        // Polyrhythm with moving figures (T8): a scale in 3 against a broken chord in 4, then the hands swapped.
        L('advanced', 11, 'Polyrhythm with moving figures: a scale in 3 against broken chords in 4', 'פוליריתמיקה עם דמויות נעות: סולם ב־3 מול אקורדים שבורים ב־4', [x('polyrhythm', { option: 4 }), x('polyrhythm', { option: 5 })], 'major'),
        // B10 (SPEC-PRACTICE-BY-SUBAREA §10; CALIBRATION-PIANO-GRADES §3.1 / §3.7, ABRSM [V]): Touch · articulation at
        // L7–L8 — ABRSM G7 legato and staccato double 3rds, each hand, 2 octaves; ABRSM G8 staccato double 6ths, each
        // hand. The existing double-notes kind (diatonic, up and down), every major key. SPEC-HAND-BALANCE B1: then the
        // legato thirds hands together (parallel, each hand in its own register), appended.
        L('advanced', 12, 'Double 3rds legato and staccato, each hand and hands together, 2 octaves', 'טרצות כפולות בלגאטו ובסטקטו, כל יד וידיים יחד, 2 אוקטבות', [
          x('double-notes', { hands: 'R', option: 0, octaves: 2, articulation: 'legato' }),
          x('double-notes', { hands: 'R', option: 0, octaves: 2, articulation: 'staccato' }),
          x('double-notes', { hands: 'L', option: 0, octaves: 2, articulation: 'legato' }),
          x('double-notes', { hands: 'L', option: 0, octaves: 2, articulation: 'staccato' }),
          x('double-notes', { hands: 'RL', option: 0, octaves: 2, articulation: 'legato' }),
        ], 'major'),
        L('advanced', 13, 'Double 6ths staccato, each hand', 'סקסטות כפולות בסטקטו, כל יד', [
          x('double-notes', { hands: 'R', option: 1, articulation: 'staccato' }),
          x('double-notes', { hands: 'L', option: 1, articulation: 'staccato' }),
        ], 'major'),
      ],
    },
    {
      id: 'harris',
      title: t('Barry Harris', 'בארי האריס'),
      levels: [
        // Owner 2026-11-14: the 6th-diminished scale up AND down (was "the linear scale": major up, ♭6 only coming down).
        // Level and item ids kept so saved progress stays valid.
        L('harris', 1, 'The 6th-diminished scale, up and down', 'סולם השישית־מוקטן, עולה ויורד', [h('h1-linear'), h('h1-linear', { hands: 'L' }), h('h1-linear', { hands: 'RL' })], cyc4),
        L(
          'harris',
          2,
          'Dominant scale down from each chord tone',
          'הסולם הדומיננטי בירידה מכל צליל אקורד',
          [0, 1, 2, 3].map((o) => h('h2-dominant', { option: o })),
          cyc4,
        ),
        L('harris', 3, 'Triads on every degree', 'משולשים על כל דרגה', [h('h3-triads')], cyc4),
        L('harris', 4, '4-note chords and "3 to 9"', 'אקורדים בני 4 ו-"3 עד 9"', [h('h4-chords'), h('h4-chords', { option: 1 })], cyc4),
        // RESEARCH-TOP-TIERS §4.1: not the owner-confirmed pivot arpeggio (BARRY-HARRIS-THEORY §7) — named for what it drills.
        L('harris', 5, 'Chord tones up, turn at the octave', 'צלילי האקורד למעלה, פנייה באוקטבה', [h('h5-pivots')], cyc4),
        L('harris', 6, 'Half step below, enclosures', 'חצי טון מתחת, כיתורים', [h('h6-approach'), h('h6-approach', { option: 1 })], cyc4),
        L(
          'harris',
          7,
          'Lick + line over V7, then ii–V',
          'ליק + שורה על V7, ואז ii–V',
          [h('h7-line', { swing: true }), h('h7-line', { option: 1, swing: true })],
          cyc4,
        ),
        L('harris', 8, 'Brothers (dominants a minor 3rd apart)', '"אחים" (דומיננטות בהפרש טרצה קטנה)', [h('h8-brothers', { swing: true })], cyc4),
        L(
          'harris',
          9,
          '6th-diminished block chords, drop 2 / drop 3',
          'אקורדי בלוק שישית-מוקטן, דרופ 2 / 3',
          [h('h9-sixdim'), h('h9-sixdim', { option: 1, hands: 'RL' }), h('h9-sixdim', { option: 2, hands: 'RL' })],
          cyc4,
        ),
        L(
          'harris',
          10,
          'Minor 6th-diminished block chords',
          'אקורדי בלוק מינור שישית-מוקטן',
          [h('h10-minor6dim'), h('h10-minor6dim', { option: 1, hands: 'RL' }), h('h10-minor6dim', { option: 2, hands: 'RL' })],
          cyc4,
        ),
        L(
          'harris',
          11,
          'Arpeggio up, dominant scale down (from each chord tone)',
          'ארפג׳יו למעלה, הסולם הדומיננטי למטה (מכל צליל אקורד)',
          [...[0, 1, 2, 3].map((o) => h('h11-arp-scale', { option: o, swing: true })), h('h11-arp-scale', { option: 1, hands: 'L', swing: true })],
          cyc4,
        ),
        L('harris', 12, 'Harris lines with the left hand and hands together', 'שורות האריס ביד שמאל ובידיים יחד', [
          h('h2-dominant', { option: 1, hands: 'L' }),
          h('h3-triads', { hands: 'L' }),
          h('h5-pivots', { hands: 'L' }),
          h('h6-approach', { hands: 'L' }),
        ], cyc4),
        L('harris', 13, 'Diminished moves: four keys from one chord', 'תנועות המוקטן: ארבעה סולמות מאקורד אחד', [h('h13-dimmoves'), h('h13-dimmoves', { option: 1 })], cyc4),
        // PIANO_JAZZ: the half-step rules from any start, and ii–V–I lines by the rules.
        L('harris', 14, 'The half-step rules on descending lines: chord tones on the beats from any start', 'חוקי חצי הטון בקווים יורדים: צלילי אקורד על הפעמות מכל התחלה', [...[0, 1, 2, 3].map((o) => h('h14-rules', { option: o, swing: true })), h('h14-rules', { hands: 'L', swing: true })], cyc4, [2.33, 4]),
        L('harris', 15, 'ii–V–I lines by the rules, major and minor', 'שורות ii–V–I לפי החוקים, מז׳ור ומינור', [h('h15-iivi', { swing: true }), h('h15-iivi', { option: 1, swing: true })], cyc4, [2.33, 4]),
        // PIANO_JAZZ P2: Barry's chromatic lines — chromatic dominants as lines, chromatic runs between chord tones, the
        // important minor (renamed per BARRY-HARRIS-METHOD Part D0a, ids kept; Barry's chromatic scale is k-harrisline).
        L('harris', 16, 'Dominants as lines: a half step into each chord', 'דומיננטות כקווים: חצי טון לכל אקורד', [h('h16-chains', { swing: true }), h('h16-chains', { option: 1, swing: true }), h('h16-chains', { hands: 'L', swing: true })], cyc4, [2.33, 4]),
        L('harris', 17, 'Chromatic runs between chord tones', 'ריצות כרומטיות בין צלילי אקורד', [...[0, 1, 2].map((o) => h('h17-chromatic', { option: o, perBeat: 3 })), h('h17-chromatic', { hands: 'L', perBeat: 3 })], cyc4, [2.33, 4]),
        L('harris', 18, "The important minor: lines through each chord's 6th-dim scale", 'המינור החשוב: קווים בסולם השישית־מוקטן של כל אקורד', [0, 1, 2].map((o) => h('h18-sixfive', { option: o, swing: true })), cyc4, [2.33, 4]),
        // BH-G (AUDIT-CONTENT-THEORY §ז.2): the pivot — the root on top, drop to the next chord tone, climb; then inside a
        // scale line and with enclosures. New technique items: rubato first, then quarters, then the tempo ladder
        // (rubato.ts); all 12 keys (cyc4). Path ~1450–1650 (path.ts KEYS_LEVEL_DIFF).
        L('harris', 19, 'The pivot: maj7, m7, 7, m7♭5', 'הפיבוט: maj7, ‏m7, ‏7, ‏m7♭5', [0, 1, 2, 3].map((o) => h('h19-pivot', { option: o })), cyc4, [2.33, 3.33]),
        L('harris', 20, 'The pivot: 6 and diminished 7th', 'הפיבוט: 6 ומוקטן', [4, 5].map((o) => h('h19-pivot', { option: o })), cyc4, [2.33, 3.33]),
        L('harris', 21, 'The pivot from every chord tone, and the mirror', 'הפיבוט מכל צליל אקורד, ובמראה', [0, 1, 2, 3].map((o) => h('h20-pivotrot', { option: o })), cyc4, [2.33, 3.73]),
        L('harris', 22, 'The pivot through ii–V–I, the scale down by the rules', 'הפיבוט דרך ii–V–I, הסולם למטה לפי החוקים', [h('h21-pivotiivi'), h('h21-pivotiivi', { option: 1 })], cyc4, [2.33, 4]),
        L('harris', 23, 'Descending scale with a pivot inside: 6 and 7', 'סולם יורד עם פיבוט בתוכו: 6 ו־7', [h('h22-scalepivot'), h('h22-scalepivot', { option: 1 })], cyc4, [2.33, 4]),
        L('harris', 24, 'Pivot and enclosure down the bebop scale', 'פיבוט וכיתור במורד סולם הביבופ', [h('h23-pivotencl'), h('h23-pivotencl', { option: 1 })], cyc4, [2.33, 4]),
        // Owner 2026-11-14: the minor 6th-diminished scale (m6 + the diminished a half step under the root), up and down.
        L('harris', 25, 'The minor 6th-diminished scale, up and down', 'סולם מינור השישית־מוקטן, עולה ויורד', [h('h1-linear', { option: 1 }), h('h1-linear', { option: 1, hands: 'L' }), h('h1-linear', { option: 1, hands: 'RL' })], cyc4),
        // The other two of Barry Harris's four diminished scales: dominant 7th-diminished and 7♭5-diminished.
        L('harris', 26, 'The dominant diminished scales (7 and 7♭5), up and down', 'סולמות המוקטן של הדומיננט (7 ו־7♭5), עולים ויורדים', [2, 3].flatMap((o) => [h('h1-linear', { option: o }), h('h1-linear', { option: o, hands: 'L' }), h('h1-linear', { option: o, hands: 'RL' })]), cyc4),
        // SPEC-SCALE-SWITCHING §2.1 (P4), all at T8 (topLadder): HS1 — the 12 dominants round the cycle of 4ths, 2 bars
        // then 1 bar a chord, and its m6 twin (each dominant as its important minor), both [EXT]: our own extension of the
        // half-step rules through a chain of dominants (BARRY-HARRIS-METHOD F2.1); HS2 — the family of dominants a minor
        // 3rd apart into each other (BARRY-HARRIS-THEORY §2), descending first; HS3 — the family of minor 6ths (§3), each
        // on its minor 6th-diminished scale, both orders, → C6 or Cm6. Planner prerequisites: keyIndex.ts hsPrereqOf.
        L('harris', 27, 'The 12 dominants round the cycle, and their important minors', '12 הדומיננטות במעגל, והמינורים החשובים שלהן', [h('h16-chains', { option: 2, swing: true }), h('h16-chains', { option: 3, swing: true }), h('h24-m6chain', { option: 4, swing: true }), h('h24-m6chain', { option: 5, swing: true })], cyc4, [2.33, 4]),
        L('harris', 28, 'The family of dominants into each other', 'משפחת הדומיננטות זו לתוך זו', [h('h16-chains', { option: 4, swing: true }), h('h16-chains', { option: 5, swing: true })], cyc4, [2.33, 4]),
        L('harris', 29, 'The family of minor 6ths into each other', 'משפחת המינור שישית זה לתוך זה', [0, 1, 2, 3].map((o) => h('h24-m6chain', { option: o, swing: true })), cyc4, [2.33, 4]),
      ],
    },
    {
      // PIANO_JAZZ: Barry Harris's harmony — the 6th-diminished scale of chords and what grows out of it.
      id: 'k-sixdim',
      title: t('Barry Harris harmony', 'ההרמוניה של בארי האריס'),
      levels: [
        JT('k-sixdim', 1, 'The scale of chords from every chord tone', 'סולם האקורדים מכל צליל של האקורד', [0, 1, 2, 3].map((o) => sd('sd-inversions', { option: o })), cyc4, [60, 100]),
        JT('k-sixdim', 2, 'Borrowing: one voice moves to the diminished', 'השאלה: קול אחד עובר למוקטן', [0, 1, 2, 3].map((o) => sd('sd-borrow', { option: o })), cyc4, [60, 100]),
        JT('k-sixdim', 3, 'Oblique motion over a held bass', 'תנועה אלכסונית מעל בס מוחזק', [sd('sd-oblique', { hands: 'RL' }), sd('sd-oblique', { option: 1, hands: 'RL' })], cyc4, [60, 100]),
        JT('k-sixdim', 4, 'Spreads in two hands', 'פריסות בשתי ידיים', [sd('sd-spread', { hands: 'RL' }), sd('sd-spread', { option: 1, hands: 'RL' })], cyc4, [60, 96]),
        JT('k-sixdim', 5, 'Diminished passing chords', 'אקורדים מוקטנים עוברים', [sd('sd-passing', { hands: 'RL' }), sd('sd-passing', { option: 1, hands: 'RL' })], cyc4, [50, 84]),
        JT('k-sixdim', 6, 'Minor 6th-diminished: inversions and borrowing', 'שישית-מוקטן במינור: היפוכים והשאלה', [sd('sd-inversions', { minor: true }), sd('sd-inversions', { minor: true, option: 2 }), sd('sd-borrow', { minor: true }), sd('sd-borrow', { minor: true, option: 3 })], cyc4, [60, 100]),
        JT('k-sixdim', 7, 'The dominant ♭9 from the diminished', 'הדומיננט ♭9 מתוך המוקטן', [sd('sd-dom')], cyc4, [60, 96]),
        JT('k-sixdim', 8, 'ii–V–I the 6th-diminished way, major and minor', 'ii–V–I בדרך השישית-מוקטן, מז׳ור ומינור', [sd('sd-iivi', { hands: 'RL' }), sd('sd-iivi', { option: 1, hands: 'RL' })], cyc4, [60, 100]),
        JT('k-sixdim', 9, "A standard's form in 6th chords and diminished", 'צורת סטנדרט באקורדי שישית ומוקטן', [sd('sd-form', { hands: 'RL' }), sd('sd-form', { option: 1, hands: 'RL' })], [0, 5, 10, 7, 3], [60, 92]),
        JT('k-sixdim', 10, 'More forms: the minor blues, the bridge of rhythm changes, a ballad', 'עוד צורות: הבלוז המינורי, הגשר של ריתם צ׳יינג׳ס, בלדה', [0, 1, 2].map((o) => sd('sd-forms', { option: o, hands: 'RL' })), [0, 5, 10, 7, 3], [60, 92]),
        // HARRIS_2 (AUDIT-CONTENT-THEORY §ז.2): the auxiliary diminished with its common tones held (BH-C), chords move to
        // chords (BH-D), one minor 6th over three basses in all twelve keys (BH-E).
        JT('k-sixdim', 11, 'The auxiliary diminished: common tones held', 'המוקטן העזר: הצלילים המשותפים מוחזקים', [sd('sd-aux', { hands: 'RL' }), sd('sd-aux', { option: 1, hands: 'RL' })], cyc4, [50, 84]),
        JT('k-sixdim', 12, 'Chords move to chords: to the diminished and back, the bass too', 'אקורדים זזים לאקורדים: אל המוקטן וחזרה, גם הבס', [sd('sd-move', { hands: 'RL' }), sd('sd-move', { minor: true, hands: 'RL' })], cyc4, [60, 100]),
        JT('k-sixdim', 13, 'One minor 6th, three basses: m6 = m7♭5 = 9, in all twelve keys', 'מינור 6 אחד, שלושה בסים: m6 = m7♭5 = 9, בכל שנים־עשר הסולמות', [sd('sd-m6keys', { hands: 'RL' }), sd('sd-m6keys', { option: 1, hands: 'RL' })], cyc4, [60, 100]),
        // L-017 (owner 2026-11-14 / 11-29): the minor 6th from the fifth — each dominant of the family with its m6 (the
        // rootless 9th, BARRY-HARRIS-THEORY §3), both families in one exercise, then ii–V as one sound (§4); all 12 keys.
        JT('k-sixdim', 14, 'The minor 6th from the fifth: the four dominants and their four minor 6ths, then ii–V as one sound', 'המינור 6 מהקווינטה: ארבעת הדומיננטות וארבעת המינור 6 שלהן, ואז ii–V כצליל אחד', [sd('sd-m6fifth', { hands: 'RL' }), sd('sd-m6fifth', { option: 1, hands: 'RL' })], cyc4, [60, 100]),
      ],
    },
    {
      id: 'voicings',
      title: t('LH voicings and changes', 'קולות ליד שמאל והחלפות'),
      levels: [
        L('voicings', 1, 'Triads I–IV–V, smooth', 'משולשים I–IV–V, חלק', [v('v-triads')], [0, 7, 5]),
        L('voicings', 2, '7th chords, root position', 'ספטאקורדים, מצב יסודי', [v('v-sevenths')], [0, 7, 5, 2, 10, 9]),
        L('voicings', 3, 'Shells ii–V–I', 'שלדים ii–V–I', [v('shells'), v('shells', { option: 1 })], cyc4),
        L(
          'voicings',
          4,
          'Rootless A / B ii–V–I, minor ii–V–i',
          'ללא שורש A / B, ii–V–I מינורי',
          [v('rootless'), v('rootless', { option: 1 }), v('rootless', { option: 2 })],
          cyc4,
        ),
        L('voicings', 5, 'One-minute changes', 'החלפות בדקה', [v('one-minute'), v('one-minute', { option: 1 }), v('one-minute', { option: 2 })], cyc4),
        L('voicings', 6, 'Blues with shells', 'בלוז בשלדים', [v('blues-shells')], [5, 10, 0, 3, 7]),
        L('voicings', 7, 'Quartal "So What"', 'קוורטל "So What"', [{ ...v('so-what'), hands: 'RL' }], [2, 7, 0, 9, 4]),
        L('voicings', 8, 'Quartal voicings through the dorian scale', 'קולות קוורטליים דרך הסולם הדורי', [v('quartal'), v('quartal', { option: 1, hands: 'RL' })], [2, 9, 4, 7, 0, 5]),
        L('voicings', 9, 'Two-handed voicings and drop 2', 'קולות בשתי ידיים ודרופ 2', [v('two-hand', { hands: 'RL' }), v('drop2', { hands: 'RL' })], cyc4),
        L('voicings', 10, 'Tritone substitution ii–♭II7–I', 'תחליף טריטון ii–♭II7–I', [v('tritone-sub')], cyc4),
        L('voicings', 11, 'Comping rhythms: Charleston, reverse, anticipations, Red Garland', "מקצבי ליווי: צ'רלסטון, הפוך, הקדמות, רד גרלנד", [0, 1, 2, 3].map((o) => v('comp', { option: o, swing: true })), cyc4),
        L('voicings', 12, 'Coltrane changes with root and guide tones', 'מהלכי קולטריין עם שורש וצלילים מנחים', [v('coltrane-v')], [0, 5, 10, 3, 7, 2]),
        L('voicings', 13, 'Rootless A / B through the progressions', 'בלי שורש A / B לאורך המהלכים', [cv('lv:two-five-one', 'rootless-a'), cv('lv:two-five-one', 'rootless-b'), cv('lv:minor-two-five', 'rootless'), cv('lv:turnaround', 'rootless'), cv('lv:tritone-subs', 'rootless'), cv('lv:extensions', 'rootless')], [0, 5, 10, 3]),
        L('voicings', 14, 'Comping rhythms on standards', 'מקצבי ליווי על סטנדרטים', [cv('std:autumn', 'rootless', 'charleston'), cv('std:fly', 'rootless', 'reverse'), cv('std:satin', 'shell', 'garland'), cv('std:blue-bossa', 'rootless', 'anticip'), cv('std:a-train', 'shell', 'four')], [0]),
        L('voicings', 15, 'Drop 2, drop 3 and block chords on standards', 'דרופ 2, דרופ 3 ואקורדי בלוק על סטנדרטים', [cv('std:autumn', 'drop2'), cv('std:attya', 'drop2', 'charleston'), cv('std:fly', 'drop3'), cv('std:satin', 'block'), cv('std:solar', 'drop2', 'reverse')], [0]),
        L('voicings', 16, 'Open, two-handed, quartal and upper structures', 'פתוח, שתי ידיים, קוורטלי ומשולשי מבנה עליון', [cv('lv:two-five-one', 'open'), cv('std:autumn', 'two-hand'), cv('std:so-what', 'quartal'), cv('lv:altered-chain', 'upper'), cv('std:ladybird', 'two-hand', 'charleston'), cv('lv:coltrane', 'open')], [0]),
        L('voicings', 17, 'Left hand comps, right hand improvises', 'יד שמאל מלווה, יד ימין מאלתרת', [cv('lv:two-five-one', 'rootless', 'charleston', 'improv'), cv('lv:blues', 'shell', 'charleston', 'improv'), cv('std:autumn', 'rootless', 'reverse', 'improv'), cv('std:bird-blues', 'rootless', 'charleston', 'improv'), cv('lv:rhythm-changes', 'shell', 'garland', 'improv'), cv('std:giant', 'guide', 'whole', 'improv')], [0]),
        // SPEC-LH-FOUNDATIONS §4.1 H3 (append only): rootless A / B written first — ii–V–I in major, whole notes (the first
        // item of voicings-4), then written in the Charleston — before k-brazil-3, k-brazil-5, voicings-11 and k-comp-1, 2
        L('voicings', 18, 'Rootless A / B ii–V–I, then in the Charleston', 'בלי שורש A / B ‏ii–V–I, ואז בצ׳רלסטון', [v('rootless'), cv('lv:two-five-one', 'rootless', 'charleston')], cyc4),
      ],
    },
    {
      // PIANO_JAZZ: jazz-piano harmony in two hands — altered dominants, minor ii–V–i, ballads, reharmonising, modal
      // comping and solo-piano left hands.
      id: 'k-reharm',
      title: t('Jazz piano harmony', 'הרמוניה של פסנתר ג׳אז'),
      levels: [
        JT('k-reharm', 1, 'Altered dominants in ii–V–I', 'דומיננטות אלטרד ב-ii–V–I', [0, 1, 2, 3].map((o) => rh('rh-altered', { option: o })), cyc4, [60, 100]),
        JT('k-reharm', 2, 'Minor ii–V–i in two hands', 'ii–V–i מינורי בשתי ידיים', [rh('rh-minor'), rh('rh-minor', { option: 1 })], [9, 2, 7, 0, 5, 10, 4, 11], [60, 100]),
        JT('k-reharm', 3, 'Ballad voicings', 'קולות בלדה', [rh('rh-ballad'), rh('rh-ballad', { option: 1 })], [0, 5, 10, 3, 7, 2], [50, 72]),
        JT('k-reharm', 4, 'Reharmonizing: tritone subs, backdoor, passing diminished, an added ii–V', 'הרמוניה מחודשת: תחליפי טריטון, דלת אחורית, מוקטנים עוברים, ii–V נוסף', [0, 1, 2, 3].map((o) => rh('rh-reharm', { option: o })), [0, 5, 10, 7, 3], [60, 100]),
        JT('k-reharm', 5, 'Modal comping over a pedal', 'ליווי מודאלי מעל פדל', [rh('rh-modal'), rh('rh-modal', { option: 1 })], [2, 7, 0, 9, 4, 5], [70, 120]),
        JT('k-reharm', 6, 'Chains: ii–Vs by whole steps, dominants by half steps', 'שרשראות: ii–V בטונים, דומיננטות בחצאי טונים', [rh('rh-chains'), rh('rh-chains', { option: 1 })], [0, 5, 10, 3, 7, 2], [60, 104]),
        JT('k-reharm', 7, 'Solo piano: walking bass, 10ths, two-feel', 'פסנתר סולו: בס מהלך, דצימות, בשניים', [0, 1, 2].map((o) => rh('rh-solo', { option: o, swing: true })), [0, 5, 7, 10, 3], [80, 140]),
        JT('k-reharm', 8, 'Upper structures over a pedal: lydian and sus', 'מבנים עליונים מעל פדל: לידי וסאס', [rh('rh-pedal'), rh('rh-pedal', { option: 1 })], [2, 7, 0, 5, 10, 3], [60, 100]),
        // HARMONY_3 (AUDIT-CONTENT-THEORY §ז.2): borrowed chords in comping (H-3), planing and constant structure (H-5).
        // HARMONY-REHARM: 9 and 10 in all 12 keys from C (they listed 6).
        JT('k-reharm', 9, 'Borrowed colors: ♭VImaj7–♭VII7, the backdoor, Tadd Dameron’s ending', 'צבעים שאולים: ♭VI–♭VII7, הדלת האחורית, הסיום של טאד דמרון', [rh('rh-borrowed'), rh('rh-borrowed', { option: 1 })], cyc4, [60, 100]),
        JT('k-reharm', 10, 'Planing: the So What voicing and constant structure', 'פליינינג: קול So What ומבנה קבוע', [rh('rh-planing'), rh('rh-planing', { option: 1 })], cyc4, [60, 100]),
        // HARMONY-REHARM (docs/research/REHARM-AND-COLOR.md C.3–C.9): modal interchange complete, pedal point, planing
        // under a melody, half-step approach chords, side-slip, the sus reharm, non-functional sequences, maj7♯5.
        ...colorReharmLevels(),
      ],
    },
    {
      // THEORY_PLAY (TP-1…TP-4): theory you play — pentatonic and triad-pair lines over a vamp, upper structures over
      // maj7, m7 and 7, natural vs altered on the V, triad pairs in inversions, line clichés and a reharmonised melody.
      id: 'k-theory',
      title: t('Theory you play', 'תאוריה בביצוע'),
      levels: [
        JT('k-theory', 1, 'Pentatonic superimposition over a vamp', 'פנטטוני מוסט מעל וואמפ', [0, 1, 2, 3].map((o) => tp('tp-pent', { option: o, swing: true })), cyc4, [70, 140]),
        JT('k-theory', 2, 'Upper structures over maj7, m7 and ii–V–I', 'מבנים עליונים מעל maj7, ‏m7 ו־ii–V–I', [0, 1, 2, 3].map((o) => tp('tp-ust', { option: o, hands: 'RL' })), cyc4, [60, 100]),
        JT('k-theory', 3, "The V's color: natural, lydian dominant, altered", 'הצבע של ה־V: טבעי, לידי דומיננטי, אלטרד', [0, 1, 2].map((o) => tp('tp-domcol', { option: o, hands: 'RL' })), cyc4, [60, 100]),
        JT('k-theory', 4, 'Triad pairs in inversions', 'זוגות משולשים בהיפוכים', [0, 1, 2, 3, 4].map((o) => tp('tp-pairs', { option: o })), cyc4, [60, 120]),
        JT('k-theory', 5, 'Line clichés and a melody reharmonized', 'ליין קלישה ומנגינה בהרמוניה מחודשת', [0, 1, 2, 3].map((o) => tp('tp-cliche', { option: o, hands: 'RL' })), cyc4, [50, 90]),
        JT('k-theory', 6, 'Triad-pair lines over a vamp', 'קווי זוגות משולשים מעל וואמפ', [0, 1, 2, 3, 4].map((o) => tp('tp-pairline', { option: o, swing: true })), cyc4, [70, 140]),
        JT('k-theory', 7, 'Colors through ii–V–I: pentatonics and the altered pair', 'צבעים לאורך ii–V–I: פנטטוניים והזוג האלטרד', [tp('tp-iivi', { swing: true })], cyc4, [70, 140]),
        // Zoom-out A J1–J2: digital patterns (Bergonzi, Inside Improvisation 1) — the 24 orders of 1-2-3-5, then 1-2-3-5
        // round the cycle of 4ths, two beats and then one beat a chord. Placed by KEYS_LEVEL_DIFF before the levels above.
        JT('k-theory', 8, 'Digital patterns: the 24 orders of 1-2-3-5', 'תבניות דיגיטליות: 24 הסדרים של 1-2-3-5', [0, 1, 2, 3].map((o) => tp('tp-digital', { option: o })), cyc4, [60, 132]),
        JT('k-theory', 9, '1-2-3-5 round the cycle of 4ths, two beats a chord', '1-2-3-5 לאורך מעגל הקוורטות, שתי פעמות לאקורד', [0, 1].map((o) => tp('tp-digcycle', { option: o })), cyc4, [60, 132]),
        JT('k-theory', 10, '1-2-3-5 round the cycle of 4ths, a chord a beat', '1-2-3-5 לאורך מעגל הקוורטות, אקורד בכל פעמה', [0, 1].map((o) => tp('tp-digcycle16', { option: o })), cyc4, [50, 96]),
      ],
    },
    {
      id: 'jazz',
      title: t('Jazz lines', "קווי ג'אז"),
      levels: [
        L(
          'jazz',
          1,
          'Guide tones ii–V–I',
          'צלילים מנחים ii–V–I',
          [j('guide-tones'), j('guide-tones', { option: 1 }), j('guide-tones', { hands: 'RL' })],
          cyc4,
        ),
        // SPEC-HAND-BALANCE B1: the pattern hands together, in octaves
        L('jazz', 2, 'Digital patterns 1-2-3-5', 'תבניות דיגיטליות 1-2-3-5', [j('digital', { swing: true }), j('digital', { option: 1, swing: true }), j('digital', { swing: true, hands: 'RL' })], cyc4),
        L(
          'jazz',
          3,
          'Blues and pentatonic scales',
          'סולמות בלוז ופנטטוני',
          [
            { ...sc({ scale: 'blues' }), family: 'jazz' },
            { ...sc({ scale: 'pentatonic' }), family: 'jazz' },
            // SPEC-HAND-BALANCE B1: the blues scale in the left hand and hands together
            { ...sc({ scale: 'blues', hands: 'L' }), family: 'jazz' },
            { ...sc({ scale: 'blues', hands: 'RL' }), family: 'jazz' },
          ],
          cyc4,
        ),
        L(
          'jazz',
          4,
          'Upper-structure triads',
          'משולשי מבנה עליון',
          [0, 1, 2, 3, 4].map((o) => j('ust', { option: o, hands: 'RL' })),
          cyc4,
        ),
        L(
          'jazz',
          5,
          'Chord scales: dorian, lydian dominant, altered, whole-tone, diminished, bebop, melodic minor',
          'סולמות אקורד: דורי, לידי דומיננטי, אלטרד, טון שלם, מוקטן, ביבופ, מינור מלודי',
          // SPEC-HAND-BALANCE B1: the first chord scale (dorian) in the left hand and hands together, after the ten
          [...JAZZ_SCALES.map((_, o) => j('jscale', { option: o })), j('jscale', { option: 0, hands: 'L' }), j('jscale', { option: 0, hands: 'RL' })],
          cyc4,
        ),
        L('jazz', 6, 'Target notes over forms: blues, minor blues, rhythm changes, a standard', 'צלילי מטרה על צורות: בלוז, בלוז מינורי, ריתם צ׳יינג׳ס, סטנדרט', [0, 1, 2, 3].map((o) => j('form-thirds', { option: o })), [5, 10, 0, 7, 3]),
        L(
          'jazz',
          7,
          'Guide-tone lines and chord-tone arpeggios over forms',
          'קווי צלילים מנחים וארפג׳יו צלילי אקורד על צורות',
          [...[0, 1, 2, 3].map((o) => j('form-guide', { option: o })), ...[0, 2, 3].map((o) => j('form-arp', { option: o, swing: true }))],
          [5, 10, 0, 7, 3],
        ),
        L('jazz', 8, 'Locked hands (Shearing block chords)', 'ידיים נעולות (אקורדי בלוק של שירינג)', [j('locked', { hands: 'RL' }), j('locked', { hands: 'RL', minor: true })], cyc4),
        L('jazz', 9, 'Coltrane changes: digital patterns and arpeggios', 'מהלכי קולטריין: תבניות דיגיטליות וארפג׳יו', [j('coltrane', { swing: true }), j('coltrane', { option: 1, swing: true }), j('digital', { option: 1, swing: true, hands: 'L' })], [0, 5, 10, 3, 7, 2]),
        L('jazz', 10, 'Blues licks and turnarounds', 'ליקים וטרנאראונדים של בלוז', [0, 1, 2].map((o) => j('blues-lick', { option: o, hands: 'RL' })), [5, 10, 0, 7, 3, 2]),
      ],
    },
    {
      // PIANO_JAZZ: bebop lines over forms (chord tones on the beats, approach notes into the changes) and trading fours.
      id: 'k-bebop',
      title: t('Bebop lines', 'קווי ביבופ'),
      levels: [
        JT('k-bebop', 1, 'Bebop lines over ii–V–I', 'קווי ביבופ על ii–V–I', [0, 1, 2].map((o) => bb('bb-251', { option: o })), cyc4, [80, 140]),
        JT('k-bebop', 2, 'Minor ii–V–i lines', 'קווים על ii–V–i מינורי', [bb('bb-minor'), bb('bb-minor', { option: 1 })], [9, 2, 7, 0, 5, 10, 4, 11], [80, 140]),
        JT('k-bebop', 3, 'Altered dominant lines', 'קווים על דומיננט אלטרד', [bb('bb-alt'), bb('bb-alt', { option: 1 })], cyc4, [80, 140]),
        JT('k-bebop', 4, 'Lines over the jazz blues', 'קווים על בלוז ג׳אז', [0, 1, 2].map((o) => bb('bb-blues', { option: o })), [5, 10, 0, 7, 3, 8], [90, 160]),
        JT('k-bebop', 5, 'Lines over rhythm changes', 'קווים על ריתם צ׳יינג׳ס', [bb('bb-rhythm'), bb('bb-rhythm', { option: 1 })], [10, 3, 8, 1, 0, 5], [100, 180]),
        JT('k-bebop', 6, 'Lines over standards, major and minor', 'קווים על סטנדרטים, מז׳ור ומינור', [bb('bb-standard'), bb('bb-standard', { option: 1 })], [0, 5, 10, 7], [90, 160]),
        JT('k-bebop', 7, 'Both hands: shells and a line', 'שתי ידיים: שלדים וקו', [bb('bb-hands', { hands: 'RL' }), bb('bb-hands', { option: 1, hands: 'RL' })], cyc4, [70, 120]),
        JT('k-bebop', 8, 'Trading fours with the band', 'חילופי ארבע עם הלהקה', [0, 1, 2].map((o) => bb('bb-trade', { option: o })), [0, 5, 10, 7], [90, 140]),
        JT('k-bebop', 9, 'Lines over whole forms: rhythm changes AABA, the bridge, the minor blues', 'קווים על צורות שלמות: כל ריתם צ׳יינג׳ס, הגשר, הבלוז המינורי', [0, 1, 2].map((o) => bb('bb-form', { option: o })), [10, 3, 8, 0, 5], [90, 170]),
        JT('k-bebop', 10, 'The Coltrane matrix: lines through keys a major 3rd apart', 'מטריצת קולטריין: קווים בסולמות במרחק טרצה גדולה', [bb('bb-matrix'), bb('bb-matrix', { option: 1 })], [0, 5, 10, 3, 7, 2], [70, 140]),
        // RESEARCH-TOP-TIERS §4.1 T8 (after k-bebop-7; a new number so every id above keeps its items): comping while soloing.
        JT('k-bebop', 11, 'Comping while soloing: rootless cells under a bebop line', 'ליווי תוך כדי סולו: תאים בלי שורש מתחת לקו ביבופ', [0, 1, 2].map((o) => bb('bb-compsolo', { option: o, hands: 'RL' })), [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7], [70, 140]),
      ],
    },
    {
      id: 'accomp',
      title: t('Accompaniment', 'ליווי'),
      levels: [
        L('accomp', 1, 'Alberti bass', 'בס אלברטי', [m('alberti')], [0, 7, 5]),
        L('accomp', 2, 'Walking bass: roots + approach', 'בס מהלך: שורשים + גישה', [m('walking'), m('walking', { option: 1 })], [5, 10, 0, 7, 3]),
        L('accomp', 3, 'Stride: single bass and octaves', 'סטרייד: בס בודד ואוקטבות', [m('stride'), m('stride', { option: 1 })], [0, 5, 7, 10, 3]),
        L(
          'accomp',
          4,
          'Stride with 10ths, walking scale lines',
          'סטרייד בדצימות, הליכה בסולם',
          [m('stride', { option: 2 }), m('walking', { option: 2 })],
          [0, 5, 7, 10, 3],
        ),
        L('accomp', 5, 'Boogie-woogie left hand', 'בוגי-ווגי ביד שמאל', [0, 1, 2].map((o) => m('boogie', { option: o, swing: true })), [0, 5, 7, 10, 3, 9]),
        L('accomp', 6, 'Latin: bossa nova and montuno', 'לטיני: בוסה נובה ומונטונו', [m('bossa', { hands: 'RL' }), m('montuno', { hands: 'RL' })], [0, 5, 7, 2, 10, 9]),
        L('accomp', 7, 'Pop left-hand patterns', 'תבניות פופ ליד שמאל', [m('pop-lh'), m('pop-lh', { option: 1 })], [0, 7, 5, 2, 9, 4]),
        L('accomp', 8, 'Walking bass through changes: ii–V–I and rhythm changes', 'בס מהלך דרך מהלכים: ii–V–I וריתם צ׳יינג׳ס', [m('walk-changes'), m('walk-changes', { option: 1 })], [0, 5, 10, 3, 7]),
        L('accomp', 9, 'Stride and walking bass in more keys', 'סטרייד ובס מהלך בעוד סולמות', [m('stride', { option: 1 }), m('stride', { option: 2 }), m('walking', { option: 1 })], [2, 9, 4, 8, 1, 6, 11]),
        L('accomp', 10, 'Alberti, pop, boogie and Latin left hands in more keys', 'אלברטי, פופ, בוגי ולטיני ביד שמאל בעוד סולמות', [
          m('alberti'),
          m('pop-lh'),
          m('pop-lh', { option: 1 }),
          m('boogie', { option: 1, swing: true }),
          m('bossa', { hands: 'RL' }),
        ], [2, 9, 4, 10, 3, 8, 1, 11]),
        L('accomp', 11, 'Stride: tenths', 'סטרייד: דצימות', [st('tpl:fifties', 'stride-tenth'), st('lv:turnaround', 'stride-tenth')], [0, 7, 5, 2]),
        L('accomp', 12, 'Stride: broken tenths', 'סטרייד: דצימות שבורות', [st('tpl:fifties', 'stride-broken'), st('lv:turnaround', 'stride-broken')], [0, 7, 5, 10]),
        L('accomp', 13, 'Stride: the bass walks to the next chord', 'סטרייד: הבס הולך לאקורד הבא', [st('lv:blues', 'stride-walk'), st('lv:turnaround', 'stride-walk')], [0, 5, 10]),
        L('accomp', 14, 'Stride through the blues and rhythm changes', 'סטרייד בבלוז ובריתם צ׳יינג׳ס', [st('lv:blues', 'stride-octave'), st('lv:rhythm-changes', 'stride-single'), st('std:rhythm-bridge', 'stride-tenth')], [0, 5]),
        L('accomp', 15, 'Stride on standards', 'סטרייד על סטנדרטים', [st('std:a-train', 'stride-tenth'), st('std:satin', 'stride-octave'), st('std:fly', 'stride-broken'), st('std:attya', 'stride-tenth')], [0]),
        L('accomp', 16, 'Stride with the right hand free', 'סטרייד עם יד ימין חופשית', [st('lv:blues', 'stride-tenth', 'improv'), st('std:a-train', 'stride-octave', 'improv'), st('lv:turnaround', 'stride-walk', 'improv')], [0]),
        // PIANO_AUDIT P2: stride standards want ♩ 140 and up — the level's own target tempo (was start × 1.25).
        { ...L('accomp', 17, 'Stride in all keys, up to tempo', 'סטרייד בכל הסולמות, עד הטמפו', [st('lv:two-five-one', 'stride-tenth'), st('lv:turnaround', 'stride-broken')], [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]), tempo: [80, 140] as [number, number] },
        // PIANO_JAZZ P2: stride with a written RH melody (guide tones on 1 and 3) — measured, where accomp 16 leaves the RH free.
        L('accomp', 18, 'Stride with a right-hand melody', 'סטרייד עם מנגינה ביד ימין', [0, 1, 2].map((o) => m('stride-melody', { option: o, hands: 'RL', swing: true })), [0, 5, 7]),
        // SPEC-LH-FOUNDATIONS v0.2 §12.5 A (Q5 compressed): the RH rung R2 (guide tones in rhythm, rhRung.ts) over the stride
        // LH, before the stride steps that put a head or a free RH over it
        L('accomp', 19, 'Stride, RH: guide tones in rhythm', 'סטרייד, יד ימין: צלילים מנחים בקצב', [{ ...st('lv:turnaround', 'stride-single'), hands: 'RL', rung: 2 }, { ...st('tpl:fifties', 'stride-octave'), hands: 'RL', rung: 2, rungOp: 1 }], [0, 7, 5]),
        L('accomp', 20, 'Stride tenths, RH: guide tones in rhythm', 'סטרייד בדצימות, יד ימין: צלילים מנחים בקצב', [{ ...st('lv:turnaround', 'stride-tenth'), hands: 'RL', rung: 2 }, { ...st('lv:turnaround', 'stride-tenth'), hands: 'RL', rung: 2, rungOp: 2 }], [0, 7, 5]),
        // The classical left hand (owner decision 7, 2026-12-18; SPEC-ETUDES §8.3 / §10 Q10; SPEC-PIANO-DEPTH §6): the
        // classical accompaniment figures over the cadence engine's progressions (genClassicLH), every key, major and minor,
        // one figure × progression grid rising by level. Solo · bass: 21–29; Solo · left-hand harmony: 30–37. No melody is
        // composed (hands together the RH holds the cadence's own top voice). Single-note figures read the shared speed
        // ladder at their level; the chord figures (block chords, waltz) keep the generator's start, as the blocked chords.
        L('accomp', 21, 'Classical bass line in quarters: I–IV–V–I', 'קו בס קלאסי ברבעים: I–IV–V–I', [cl('cadence-1', 0)], 'major', LADDER(0)),
        L('accomp', 22, 'Classical bass line in quarters: with the cadential 6/4, major and minor', 'קו בס קלאסי ברבעים: עם ה־6/4 הקדנציאלי, מז׳ור ומינור', [cl('cadence-64', 0), cl('cadence-1', 0, true), cl('cadence-64', 0, true)], 'major', LADDER(1)),
        L('accomp', 23, 'Drum bass in 8ths, major and minor', 'בס תוף בשמיניות, מז׳ור ומינור', [cl('cadence-64', 1), cl('cadence-64', 1, true)], 'major', LADDER(2)),
        L('accomp', 24, 'Drum bass in 8ths: the circle and ii6', 'בס תוף בשמיניות: המעגל ו־ii6', [cl('cadence-circle', 1), cl('cadence-ii6', 1), cl('cadence-circle', 1, true)], 'major', LADDER(3)),
        L('accomp', 25, 'Broken-octave bass in 8ths, major and minor', 'בס באוקטבות שבורות בשמיניות, מז׳ור ומינור', [cl('cadence-64', 2), cl('cadence-64', 2, true)], 'major', LADDER(4)),
        L('accomp', 26, 'Broken-octave bass in 8ths: the circle and V/V', 'בס באוקטבות שבורות בשמיניות: המעגל ו־V/V', [cl('cadence-circle', 2), cl('cadence-vofv', 2), cl('cadence-circle', 2, true)], 'major', LADDER(5)),
        L('accomp', 27, 'Broken-octave bass in 8ths: deceptive, Neapolitan and augmented 6th', 'בס באוקטבות שבורות בשמיניות: מטעה, נפוליטנית ושישית מוגדלת', [cl('cadence-deceptive', 2), cl('cadence-n6', 2, true), cl('cadence-aug6', 2, true)], 'major', LADDER(6)),
        L('accomp', 28, 'Broken-octave bass in 16ths, major and minor', 'בס באוקטבות שבורות בשש־עשריות, מז׳ור ומינור', [cl('cadence-64', 3), cl('cadence-rcm9', 3), cl('cadence-rcm9', 3, true)], 'major', LADDER(7)),
        L('accomp', 29, 'Broken-octave bass in 16ths: the rule of the octave and the circle', 'בס באוקטבות שבורות בשש־עשריות: כלל האוקטבה והמעגל', [cl('cadence-octave', 3), cl('cadence-circle', 3, true)], 'major', LADDER(8)),
        L('accomp', 30, 'Left-hand block chords: I–IV–V–I', 'אקורדים סגורים ביד שמאל: I–IV–V–I', [cl('cadence-1', 4)]),
        L('accomp', 31, 'Left-hand block chords and the waltz bass, major and minor', 'אקורדים סגורים ביד שמאל ובס ואלס, מז׳ור ומינור', [cl('cadence-64', 4), cl('cadence-64', 4, true), cl('cadence-1', 6), cl('cadence-64', 4, false, 'RL')]),
        L('accomp', 32, 'Alberti bass in 8ths through the cadence, major and minor', 'בס אלברטי בשמיניות לאורך הקדנצה, מז׳ור ומינור', [cl('cadence-64', 5), cl('cadence-64', 5, true), cl('cadence-64', 5, false, 'RL')], 'major', LADDER(3)),
        L('accomp', 33, 'Waltz bass through the circle, major and minor', 'בס ואלס לאורך המעגל, מז׳ור ומינור', [cl('cadence-circle', 6), cl('cadence-circle', 6, true), cl('cadence-circle', 6, false, 'RL')]),
        L('accomp', 34, 'Broken chords 1-5-8-5: ii6 and V/V', 'אקורדים שבורים 1-5-8-5: ii6 ו־V/V', [cl('cadence-ii6', 7), cl('cadence-vofv', 7), cl('cadence-ii6', 7, true), cl('cadence-vofv', 7, false, 'RL')], 'major', LADDER(5)),
        L('accomp', 35, 'Alberti bass in 16ths: deceptive cadence and the circle', 'בס אלברטי בשש־עשריות: קדנצה מטעה והמעגל', [cl('cadence-deceptive', 8), cl('cadence-circle', 8, true), cl('cadence-deceptive', 8, false, 'RL')], 'major', LADDER(6)),
        L('accomp', 36, 'Arpeggiated left hand 1-5-10-5, major and minor', 'יד שמאל בארפג׳יו 1-5-10-5, מז׳ור ומינור', [cl('cadence-rcm9', 9), cl('cadence-rcm9', 9, true), cl('cadence-rcm9', 9, false, 'RL')], 'major', LADDER(7)),
        L('accomp', 37, 'Alberti bass in 16ths: Neapolitan and augmented 6th', 'בס אלברטי בשש־עשריות: נפוליטנית ושישית מוגדלת', [cl('cadence-n6', 8), cl('cadence-aug6', 8), cl('cadence-n6', 8, true), cl('cadence-aug6', 8, true), cl('cadence-aug6', 8, false, 'RL')], 'major', LADDER(8)),
      ],
    },
    {
      id: 'k-ear',
      title: t("Pianist's ear", 'אוזן של פסנתרן'),
      levels: [
        E(1, 'One note in the key', 'צליל אחד בסולם', [ke('echo-note')], [0, 7, 5, 2, 9]),
        E(2, 'Three notes, by step and with skips', 'שלושה צלילים, בצעדים ובדילוגים', [ke('echo-motif'), ke('echo-motif', 1)], [0, 7, 5, 2, 9]),
        E(3, 'Intervals up, down and together', 'מרווחים למעלה, למטה ויחד', [ke('intervals'), ke('intervals', 1), ke('intervals', 2)], [0, 5, 7]),
        E(4, 'A two-bar melody', 'מנגינה של שתי תיבות', [ke('echo-melody'), ke('echo-melody', 1)], [0, 7, 5, 2, 10]),
        E(5, 'The bass line of four chords', 'קו הבס של ארבעה אקורדים', [{ ...ke('bass-line'), hands: 'L' }, { ...ke('bass-line', 1), hands: 'L' }], [0, 7, 5, 2, 9]),
        E(6, 'A progression by ear', 'מהלך אקורדים בשמיעה', [ke('chords'), ke('chords', 1)], [0, 7, 5, 2, 10]),
        E(7, 'Harmonize a melody with I, IV, V', 'הרמוניזציה של מנגינה ב-I, IV, V', [{ ...ke('harmonise'), hands: 'RL' }], [0, 7, 5, 2, 10, 9]),
        E(8, 'Transpose a melody', 'טרנספוזיציה של מנגינה', [ke('transpose'), ke('transpose', 1)], [0, 7, 5, 2, 10, 3]),
        // PIANO_AUDIT P3: two-part playback — a melody over a bass, both hands.
        E(9, 'Two parts: melody and bass', 'שני קולות: מנגינה ובס', [{ ...ke('two-part'), hands: 'RL' }, { ...ke('two-part', 1), hands: 'RL' }], [0, 7, 5, 2, 10]),
        // Progressions by ear (progEar.ts), all 12 keys: played back with the bass in the LH, graded per chord.
        E(10, 'ii–V–I by ear, as shells', 'ii–V–I בשמיעה, בשלדים', [{ ...ke('prog-iivi'), hands: 'RL' }, { ...ke('prog-iivi', 1), hands: 'RL' }], ALL12),
        E(11, 'ii–V–I by ear, rootless A / B', 'ii–V–I בשמיעה, בלי שורש A / B', [{ ...ke('prog-rootless'), hands: 'RL' }, { ...ke('prog-rootless', 1), hands: 'RL' }], ALL12),
        E(12, 'Eight bars: secondaries and inversions', 'שמונה תיבות: משניות והיפוכים', [{ ...ke('prog-secinv'), hands: 'RL' }], ALL12),
        E(13, 'Tritone subs and the backdoor by ear', 'תחליפי טריטון ודלת אחורית בשמיעה', [{ ...ke('prog-subs'), hands: 'RL' }], ALL12),
        E(14, 'Altered dominants and upper structures', 'דומיננטות אלטרד ומבנים עליונים', [{ ...ke('prog-altered'), hands: 'RL' }, { ...ke('prog-altered', 1), hands: 'RL' }], ALL12),
        E(15, 'A 12-bar jazz blues by ear', 'בלוז ג׳אז של 12 תיבות בשמיעה', [{ ...ke('prog-blues'), hands: 'RL' }, { ...ke('prog-blues', 1), hands: 'RL' }], ALL12),
        E(16, 'An AABA bridge by ear', 'הגשר של שיר בצורת 32 תיבות, בשמיעה', [{ ...ke('prog-bridge'), hands: 'RL' }], ALL12),
        // SPEC-PRACTICE-BY-SUBAREA §10 B10 / AUDIT-BY-EAR §4.4 `transpose` (owner 2026-12-12: required from L1): hear a
        // melody in one key of the level's set, play it in another of the same mode — the generated `transpose-k` call
        // (TRANSPOSE_ROWS, option = the level: the play-back material of the level below at about 2/3 of its length),
        // major and harmonic minor. L4 stays k-ear-8. All 12 keys here; the key session keeps both keys in K_T(L) and a
        // By topic take outside it is practice (progressView readLevelId).
        ET(17, 1, 'Transpose three notes into a nearby key', 'טרנספוזיציה של שלושה צלילים לסולם קרוב'),
        ET(18, 2, 'Transpose four notes in the five-finger scale', 'טרנספוזיציה של ארבעה צלילים בחמשת הצלילים'),
        ET(19, 3, 'Transpose five notes with skips', 'טרנספוזיציה של חמישה צלילים עם דילוגים'),
        ET(20, 5, 'Transpose a two-bar melody', 'טרנספוזיציה של מנגינה בת שתי תיבות'),
        ET(21, 6, 'Transpose a two-bar melody with wider leaps', 'טרנספוזיציה של מנגינה בת שתי תיבות עם קפיצות רחבות'),
        ET(22, 7, 'Transpose eight notes with leaps of a 5th', 'טרנספוזיציה של שמונה צלילים עם קפיצות של קווינטה'),
        ET(23, 8, 'Transpose eight notes over a tenth', 'טרנספוזיציה של שמונה צלילים במרחב של דצימה'),
        // AUDIT-PIANO-READY S4 (By ear · melodic L3, harmonic L3 and L4; AUDIT-BY-EAR §4.4): the first rows a tester meets
        // after the transposition steps. All on the existing play-back graders (note-by-note melody, `harmonyGrade` for the
        // chords, the bass line by pitch): the call is generated fresh from I / IV / V (and ii, vi, V7 at L4), never composed.
        E(24, 'A short melody with leaps inside the chords', 'מנגינה קצרה עם קפיצות בתוך האקורדים', [ke('echo-tones'), { ...ke('echo-tones'), minor: true }], [0, 7, 5, 2, 10, 3]),
        E(25, 'A short melody in the left hand', 'מנגינה קצרה ביד שמאל', [{ ...ke('echo-tones', 1), hands: 'L' }, { ...ke('echo-tones', 1), hands: 'L', minor: true }], [0, 7, 5, 2, 10, 3]),
        E(26, 'The bass line of I, IV and V', 'קו הבס של הדרגות 1, 4 ו־5', [{ ...ke('bass-line', 2), hands: 'L' }, { ...ke('bass-line', 2), hands: 'L', minor: true }], [0, 7, 5, 2, 10, 3]),
        E(27, 'A progression of I, IV and V by ear', 'מהלך בשמיעה: הדרגות 1, 4 ו־5', [ke('chords', 2), { ...ke('chords', 2), minor: true }], [0, 7, 5, 2, 10, 3]),
        E(28, 'The bass line with ii and vi', 'קו הבס עם הדרגות 2 ו־6', [{ ...ke('bass-line', 3), hands: 'L' }, { ...ke('bass-line', 3), hands: 'L', minor: true }], [0, 7, 5, 2, 10, 3, 9]),
        E(29, 'A progression with ii, vi and V7 by ear', 'מהלך בשמיעה: הדרגות 2 ו־6 וספטאקורד דומיננטי', [ke('chords', 3), { ...ke('chords', 3), minor: true }], [0, 7, 5, 2, 10, 3, 9]),
        // By ear · melodic, classical track (AUDIT-BY-EAR §4.4): excerpts of library scores, copied note for note (content/earExcerpts.ts).
        EX(30, 4, 'A classical melody in a minor key, with an anacrusis or a dotted rhythm', 'מנגינה קלאסית במינור, עם אנקרוזה או קצב מנוקד', [0, 7, 5, 2, 10, 3]),
        EX(31, 5, 'A classical melody with a leap of a sixth and chromatic notes', 'מנגינה קלאסית עם קפיצה של סקסטה ותווים כרומטיים', ALL12),
        EX(32, 7, 'Two parts from the classics: play the lower part', 'שני קולות מהקלאסיקה: נגנו את הקול התחתון', ALL12),
        EX(33, 8, 'Eight bars of a classical line that turns to the dominant', 'שמונה תיבות של קו קלאסי שפונה אל הדומיננטה', ALL12),
      ],
    },
    // AUDIT-CONTENT-THEORY R-1/R-2/R-5: rhythm & meter on the keys, for either track (keysRhythm.ts).
    keysRhythmFamily(),
    // Voice leading as a performed skill (AUDIT-CONTENT-THEORY §ה.2, VL-1…VL-7): voiceLeadDrills.ts.
    pianoVoiceLeadFamily(),
    // AUDIT-GAPS-2 #5/#6/#12: key changes (common dim, pivot, ii–V, tritone, direct, pop) and turnarounds.
    pianoKeyMoveFamily(),
    // AUDIT-GAPS-2 High #1–#3, #7, #8: bebop vocabulary — approach notes, enclosures, Harris lines, time (vocabDrills.ts).
    keysVocabFamily(),
    // AUDIT-SCALES (owner 2026-11-14): hand independence (Philipp style) and the scale-harmonization ladder with borrowing.
    indepFamily(),
    pianoScaleHarmFamily(),
    // Phrases by ear (owner 2026-11-14): hear a phrase over its chords, play it back — chord tones to 8 bars over a form.
    keysPhraseFamily(),
    // AUDIT-DEPTH-3 C1: harmonise a melody (shells, four-way close, drop 2, drop 3; pluggable styles) — headDrills.ts.
    pianoHarmFamily(),
    // AUDIT-DEPTH-3 C4 + C3/#2: a head comped step by step, then reharmonised and comped (headDrills.ts).
    pianoTuneFamily(),
    // AUDIT-DEPTH-3 C5–C7: improvising under rule cards, the comp-and-solo duo, the written chorus (soloDrills.ts).
    keysSoloFamily(),
    // AUDIT-DEPTH-3 #5, #6: the brothers in context, backdoor, superimposition, the Coltrane sub, intros / endings, ballads.
    keysCtxFamily(),
    // Barry Harris lines (docs/research/BARRY-HARRIS-METHOD.md Part D): the chromatic scale, scale outlines, 5-4-3-2,
    // the important arpeggios, seven down to the 3rd, the triplet and miscellaneous rules, upbeats, compose a line.
    harrisLineFamily(),
    // RESEARCH-TOP-TIERS §4.1: the same lines at bebop tempo (T8), the piano mirror of the guitar's g-hlfast.
    hlFastFamily(),
    // HARMONY-REHARM (docs/HARMONY-REHARM.md): one note, many chords; chromatic mediants; organ comping (Goldings).
    ctoneFamily(),
    mediantFamily(),
    organFamily(),
    // SPEC-REHARM v2: reharm by rule (the Reharm sub-area of Harmony), one step per rule (rbrDrills.ts).
    rbrFamily(),
    // Triad pairs, deep (owner 2026-11-16): patterns, voicings, lines over changes, side-slip (tpairDrills.ts).
    keysTpairFamily(),
    dimColourFamily(),
    // SPEC-KEY-SESSION §1C: the owner's approach licks over the harmonised scale (keyLicks.ts).
    keyLickFamily(),
    // SPEC-KEY-SESSION §1b: broken octaves, octave leaps, canon, bass leaps and ostinato in every key (keyLicks.ts).
    keyExtraFamily(),
    // Solo jazz piano after Jeremy Siskind (docs/research/SISKIND-SOLO-PIANO.md Part C): the left hand for solo piano, the
    // texture ladder through the heads, the comping vocabulary, improvisation habits (soloPianoDrills.ts).
    soloLhFamily(),
    soloTexFamily(),
    compVocabFamily(),
    improHabitsFamily(),
    // SPEC-PRACTICE-BY-SUBAREA §5 (B5): the improvisation ladder — Improvisation · lines L0–L8 and vocabulary's "use it" stages.
    improvStageFamily(),
    // AUDIT-6 Stage B: graded sight-reading, ~800–1400 (keysFirst.ts).
    keysReadFamily(),
    // AUDIT-7 #10, #11: pop accompaniment (k-pop), pedal levels 2–4 (k-pedal), graded public-domain pieces (k-classic).
    keysPopFamily(),
    // SPEC-JAZZ-NEIGHBOURS §2, §3: bossa and samba comping, the montuno (latinStyles.ts).
    keysBrazilFamily(),
    keysMontunoFamily(),
    // SPEC-JAZZ-NEIGHBOURS §4–§6: gospel, soul-jazz comping, stride and boogie-woogie, odd meters in jazz.
    keysGospelFamily(),
    keysSoulJazzFamily(),
    keysNolaFamily(),
    keysOddFamily(),
    keysPedalFamily(),
    keysClassicFamily(),
    // AUDIT-DEPTH-3 #11, #12, C8: on the bandstand — intros, endings, the ballad ladder, the whole tune (gigDrills.ts).
    keysGigFamily(),
    // SPEC-PRACTICE-KEYS §6: the major modes on a root as full scales; melodic / harmonic minor modes and symmetric scales.
    keysModesFamily(),
    keysMmhmFamily(),
    // SPEC-SCALE-SWITCHING §2.1 (P2): switching scales mid-line (switchFamily.ts; the generator is genSwitch).
    keysSwitchFamily(),
    // The jazz cadence chart library (JAZZ-CADENCE-INVENTORY gap list 1–7): every cadence in nine voicings, 12 keys.
    pianoCadenceFamily(),
  ]))));
}

/** The LH-foundations steps (docs/SPEC-LH-FOUNDATIONS.md): their Hebrew titles, the step's and each item's, hold every
 *  Latin / number token in its own isolate (isoTokens; the item's in generate(), by its id). */
/** v0.2 (owner 2026-12-18): the prerequisite fix, the balance steps, the RH rungs, the drop 2 / drop 3 split's LH parts. */
export const LF2_BUILT: readonly string[] = [
  'k-sharm-71', 'k-comp-17', 'k-comp-18',
  // §12.5 A: the RH rungs
  ...Array.from({ length: 19 }, (_, i) => `k-tex-${28 + i}`), 'k-comp-11', 'k-comp-12', 'accomp-19', 'accomp-20',
  // Q2: S6 / S7 and their R2 rungs
  'k-tex-26', 'k-tex-27', 'k-tex-55', 'k-tex-56',
];
export const LF_STEPS: ReadonlySet<string> = new Set([
  ...[65, 66, 67, 68, 69].map((n) => `k-sharm-${n}`), 'voicings-18', 'k-cadlib-42', ...[21, 22, 23, 24, 25].map((n) => `k-tex-${n}`),
  'k-comp-9', 'k-comp-10', 'k-pop-7', 'k-brazil-15', 'k-montuno-40', ...[30, 31, 32, 33, 34].map((n) => `k-montuno-${n}`), 'k-harrisline-37',
  // v0.2 (owner 2026-12-18): the prerequisite fix, the balance steps, the RH rungs, the drop 2 / drop 3 split's LH parts
  ...LF2_BUILT,
]);
function isoLF(fams: FamilyDef[]): FamilyDef[] {
  return fams.map((f) =>
    f.levels.some((l) => LF_STEPS.has(l.id))
      ? { ...f, levels: f.levels.map((l) => (LF_STEPS.has(l.id) ? { ...l, title: { en: l.title.en, he: isoTokens(l.title.he) }, } : l)) }
      : f,
  );
}

// For harrisLineDrills.ts: the k-harrisline family builds its drills with the same line / chord / free-bar machinery.
export { Buf, finish as pianoFinish, lineDrill, chordDrill, title as pianoTitle };
