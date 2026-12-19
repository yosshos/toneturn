// Solo jazz piano after Jeremy Siskind (docs/research/SISKIND-SOLO-PIANO.md, Parts A–C). Pure music, no drills:
// the three registers, the left hand's three positions (bass notes, bass shells, rootless voicings), the two-note "Bud
// Powell" and three-note Type A / Type B bass shells with their variants, stride and its variations, stride-style
// comping, the left-hand shuttle, the comping vocabulary, and the four shared-hands rules. src/engine/drills/
// soloPianoDrills.ts builds the k-lh, k-tex, k-comp and k-impro families from these; voiceLead.ts grades the 'shared'
// voicing type with sharedCandidates / sharedRules.
//
// Sources (all fetched 2026-11-15, listed in the doc's source list):
//   [PSJP-B]  Siskind, Playing Solo Jazz Piano, 2nd ed., Chapter B "Three positions of the left hand" (free PDF)
//   [PSJP-A]  the same, Chapter A: three elements, three registers, the "mango problem" (free PDF)
//   [7SS]     "7 Secrets of Stride Piano" (YouTube TNm1i71s4is); [SS] "Shell Stride" (kLBp_CIizWg)
//   [SSC]     PSJP Ch. 5–6 stride-style comping (PianoWithJonny summary); [LI] "Lead-ins …" (faprE9by2bI);
//   [B3C]     "Comping Basics: Beat 3 Charleston" (__ugekzPa1w); [PO] "The Comping Variation Every Pianist Should
//             Master" (l-x_5vDpglY); [AC] "Accent Comping" (OnhS3jwnR8g); [JPF2] Jazz Piano Fundamentals Book 2
//   [SHV]     "Pro-Level Voicings for Solo Piano Jazz Ballads" (ExcZLksoxoA): the four shared-hands guidelines
//   [SHUT]    "Do the Left Hand Shuttle Like Bill Evans" (wVQRfHJF3jY)
// Procedures the free sources only name are marked `verify` exactly as the doc marks them (Part A3 "Procedures I
// inferred", A2 "verify against Ex. B.3", A5 "verify the spacing taste").

import type { WhyLine } from './drills/types';
import { APPROACH_RESOLVE_BEATS, approachKind, assignSpan, chordMarkOf, classifyVoicing, demandLine, guideInts, isApproachNote, judgeEvent, noteLine, noteName, spanDemand, vchord, whyOf, type ChordMark, type JudgedNote, type VChord, type VCtx, type VSpan } from './voicing';
import type { LineParams } from './diagnose/lines';
import { guideShell, pitchIn, REG, rootless, splitShared, SQI, strideHandChord, type SChord, type TChord } from './voicing/build';

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
const r6 = (x: number): number => Math.round(x * 1e6) / 1e6;

// ───────────────────────────── chords ─────────────────────────────

/** The chord at a beat. */
export function chordAt<T extends TChord>(cs: T[], beat: number): T {
  let cur = cs[0];
  for (const c of cs) if (c.beat <= beat + 1e-6) cur = c;
  return cur;
}

// ───────────────────────────── the three registers [PSJP-A] ─────────────────────────────

export type RegisterVerdict = 'ok' | 'muddy' | 'thin';
/** Where the essential tones (3rd and 7th) of a voicing sit: C3–G4 is ok, below muddy, above thin [PSJP-A]. */
export function registerCheck(essentials: number[]): RegisterVerdict {
  if (essentials.some((p) => p < REG.chordLo)) return 'muddy';
  if (essentials.some((p) => p > REG.chordHi)) return 'thin';
  return 'ok';
}
/** The 3rd and 7th of a chord inside a voicing (the pitches, not pitch classes). */
export const essentialsOf = (v: number[], c: SChord): number[] => v.filter((p) => mod12(p - c.root) === SQI[c.q].third || mod12(p - c.root) === mod12(SQI[c.q].seventh));

// ───────────────────────────── bass notes and bass shells [PSJP-B] ─────────────────────────────




// ───────────────────────────── shells (3 + 7) and rootless voicings ─────────────────────────────


// ───────────────────────────── left-hand patterns: stride and its variations ─────────────────────────────

export type LRole = 'bass' | 'chord';
export interface LEv {
  beat: number;
  dur: number;
  notes: number[];
  role: LRole;
}
/** The stride bass on 1 (the root, A1–G♯2) and on 3 (the 5th, E1–D♯2: C2 | … | G1, as in Shell Stride [SS]). */
const bassOne = (c: SChord): number => pitchIn(c.root, 33);
const bassThree = (c: SChord): number => pitchIn(c.root + SQI[c.q].fifth, 28);
/** A chromatic approach from below to the next root (the Peace Piece pattern's beat 4 walks or approaches the next downbeat). */
const approachBelow = (next: SChord): number => pitchIn(next.root - 1, 31);

/**
 * Stride and its variations, one pattern for every bar ([7SS]; the Peace Piece, 3+3+2, reversed, skip-beat and 3:4
 * procedures are the doc's inferred readings — verify every row against the book and the videos):
 *  - stride: bass on 1 and 3, chord on 2 and 4 [7SS]; shell-stride: the same with the shell (3 + 7) as the chord [SS]
 *  - peace: "low-high-high-low" — bass 1, chord 2 and 3, bass 4 approaching the next downbeat (verify)
 *  - reverse: chord on 1 and 3, bass on 2 and 4 [PSJP-B "shells on the strong beats"; reversed stride] (verify)
 *  - skip: one beat of the pattern left out (beat 4 of every second bar), room for a right-hand fill (verify)
 *  - three32: 3 + 3 + 2 in 8ths — bass on 1, chord on the "and" of 2, bass on 4 (verify)
 *  - antic-bass: the next bar's bass anticipated on the "and" of 4 [7SS "anticipate the bass"] (verify the placement)
 *  - antic-both: bass on the "and" of 4 and the chord an 8th early too [7SS "anticipate bass and chord"] (verify)
 *  - early: the chord placed earlier, on the "and" of 1 and of 3 [7SS "rhythmic variety"] (verify)
 *  - three4: a bass-chord-chord cell of three beats across 4/4 bars, realigning after three bars [7SS 3 against 4] (verify)
 *  - tenths: root + 10th on 1, the 5th + its 10th on 3, chord on 2 and 4 (stride with 10ths)
 *  - shells-strong: shell on 1 and 3, bass on 2 and 4 [PSJP-B "the shells on the strong beats"]
 *  - evans: essentials first, bass after — the shell on the "and" of 4 of the bar before, the bass on 1 [PSJP-B "Bill
 *    Evans style"] (verify the exact syncopation against his "Alone" recording)
 */
export type StridePat = 'stride' | 'shell-stride' | 'peace' | 'reverse' | 'skip' | 'three32' | 'antic-bass' | 'antic-both' | 'early' | 'three4' | 'tenths' | 'shells-strong' | 'evans';

export function stridePattern(cs: TChord[], bars: number, pat: StridePat, meter = 4): LEv[] {
  const out: LEv[] = [];
  let prev: number[] | null = null;
  const chord = (c: SChord) => {
    const v = strideHandChord(c, pat === 'shell-stride' || pat === 'shells-strong' || pat === 'evans', prev);
    prev = v;
    return v;
  };
  const at = (b: number) => chordAt(cs, b);
  const push = (beat: number, dur: number, notes: number[], role: LRole) => out.push({ beat: r6(beat), dur: r6(dur), notes, role });
  // the root on 1 and wherever a chord starts; the 5th on 3 under a chord already sounding
  const bassAt = (b: number) => {
    const c = at(b);
    return b % meter === 0 || Math.abs(c.beat - b) < 1e-6 ? bassOne(c) : bassThree(c);
  };
  if (pat === 'three4') {
    for (let b = 0; b < bars * meter; b += 3) {
      push(b, 1, [bassAt(b)], 'bass');
      if (b + 1 < bars * meter) push(b + 1, 1, chord(at(b + 1)), 'chord');
      if (b + 2 < bars * meter) push(b + 2, 1, chord(at(b + 2)), 'chord');
    }
    return out;
  }
  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * meter;
    const c1 = at(b0);
    const c3 = at(b0 + 2);
    const next = at(b0 + meter);
    const last = bar === bars - 1;
    switch (pat) {
      case 'stride':
      case 'shell-stride':
        push(b0, 1, [bassAt(b0)], 'bass');
        push(b0 + 1, 1, chord(c1), 'chord');
        push(b0 + 2, 1, [bassAt(b0 + 2)], 'bass');
        push(b0 + 3, 1, chord(c3), 'chord');
        break;
      case 'tenths': {
        const ten = (c: SChord, onThree: boolean) => {
          const b = onThree && c === c1 ? bassThree(c) : pitchIn(c.root, 31);
          const third = onThree && c === c1 ? SQI[c.q].third - SQI[c.q].fifth : SQI[c.q].third;
          return [b, b + 12 + mod12(third)];
        };
        push(b0, 1, ten(c1, false), 'bass');
        push(b0 + 1, 1, chord(c1), 'chord');
        push(b0 + 2, 1, ten(c3, true), 'bass');
        push(b0 + 3, 1, chord(c3), 'chord');
        break;
      }
      case 'peace':
        push(b0, 1, [bassAt(b0)], 'bass');
        push(b0 + 1, 1, chord(c1), 'chord');
        push(b0 + 2, 1, chord(c3), 'chord');
        push(b0 + 3, 1, [last ? bassThree(c3) : next.root === c3.root && next.q === c3.q ? bassThree(c3) : approachBelow(next)], 'bass');
        break;
      case 'reverse':
      case 'shells-strong':
        push(b0, 1, chord(c1), 'chord');
        push(b0 + 1, 1, [bassOne(c1)], 'bass');
        push(b0 + 2, 1, chord(c3), 'chord');
        push(b0 + 3, 1, [c3 === c1 ? bassThree(c3) : bassOne(c3)], 'bass');
        break;
      case 'skip':
        push(b0, 1, [bassAt(b0)], 'bass');
        push(b0 + 1, 1, chord(c1), 'chord');
        push(b0 + 2, bar % 2 === 1 ? 2 : 1, [bassAt(b0 + 2)], 'bass');
        if (bar % 2 === 0) push(b0 + 3, 1, chord(c3), 'chord');
        break;
      case 'three32':
        push(b0, 1.5, [bassAt(b0)], 'bass');
        push(b0 + 1.5, 1.5, chord(at(b0 + 1.5)), 'chord');
        push(b0 + 3, 1, [bassAt(b0 + 2)], 'bass');
        break;
      case 'antic-bass':
        if (bar === 0) push(b0, 1, [bassAt(b0)], 'bass');
        push(b0 + 1, 1, chord(c1), 'chord');
        push(b0 + 2, 1, [bassAt(b0 + 2)], 'bass');
        push(b0 + 3, last ? 1 : 0.5, chord(c3), 'chord');
        if (!last) push(b0 + 3.5, 1.5, [bassOne(next)], 'bass');
        break;
      case 'antic-both':
        if (bar === 0) push(b0, 0.5, [bassAt(b0)], 'bass');
        push(b0 + 0.5, 1, chord(c1), 'chord');
        push(b0 + 2, 1, [bassAt(b0 + 2)], 'bass');
        push(b0 + 3, 0.5, chord(c3), 'chord');
        if (!last) push(b0 + 3.5, 1, [bassOne(next)], 'bass');
        break;
      case 'early':
        push(b0, 0.5, [bassAt(b0)], 'bass');
        push(b0 + 0.5, 1.5, chord(c1), 'chord');
        push(b0 + 2, 0.5, [bassAt(b0 + 2)], 'bass');
        push(b0 + 2.5, 1.5, chord(c3), 'chord');
        break;
      case 'evans': {
        // The shell of each bar sounds on the "and" of 4 before it (the first bar: on 1, the bass on 2), the bass after it.
        const sh = bar === 0 || !prev ? chord(c1) : prev;
        if (bar === 0) push(b0, 1, sh, 'chord');
        push(b0 + (bar === 0 ? 1 : 0), bar === 0 ? 2.5 : 3.5, [bassOne(c1)], 'bass');
        if (!last) push(b0 + 3.5, 1.5, chord(next), 'chord');
        break;
      }
    }
  }
  return out;
}

/** Bass first, shell on the beat [PSJP-B "not simultaneous"]: the bass an 8th before each chord, the shell exactly on it. */
export function rolledBass(cs: TChord[], shell: (c: SChord) => number[]): LEv[] {
  const out: LEv[] = [];
  for (const c of cs) {
    const v = shell(c);
    out.push({ beat: r6(c.beat + 4 - 0.5), dur: 0.5, notes: [v[0]], role: 'bass' });
    out.push({ beat: r6(c.beat + 4), dur: r6(c.beats), notes: v.slice(1), role: 'chord' });
  }
  return out;
}

// ───────────────────────────── walking 10ths [7SS #2] ─────────────────────────────


// ───────────────────────────── stride-style comping, shuttle [SSC, SHUT] ─────────────────────────────

/**
 * Stride-style comping [SSC]: the LH alone still covers bass and chord, spread syncopated rather than on every beat.
 *  - charleston: 1 and the "and" of 2 — bass on 1, chord on 2+
 *  - reverse: the "and" of 1, then 3 — bass on 1, chord on 1+ and on 3 (verify)
 *  - garland: the Red Garland pattern — chords on the offbeats with an anticipation (after the coursepack figure, verify)
 *  - pushoff: a chord repeated on a beat and the offbeat after it [PO] (verify the exact figure)
 *  - leadin: a chord on 4 leading into the next downbeat [LI] (verify)
 * Positions in beats within the bar; `next` = the next bar's chord sounds (an anticipation / lead-in).
 */
export const SSC_PATS: Record<'charleston' | 'reverse' | 'garland' | 'pushoff' | 'leadin', { at: number; role: LRole; next?: boolean }[]> = {
  charleston: [{ at: 0, role: 'bass' }, { at: 1.5, role: 'chord' }],
  reverse: [{ at: 0, role: 'bass' }, { at: 0.5, role: 'chord' }, { at: 2, role: 'chord' }],
  garland: [{ at: 0, role: 'bass' }, { at: 1.5, role: 'chord' }, { at: 3.5, role: 'chord', next: true }],
  pushoff: [{ at: 0, role: 'bass' }, { at: 1, role: 'chord' }, { at: 1.5, role: 'chord' }],
  leadin: [{ at: 0, role: 'bass' }, { at: 1.5, role: 'chord' }, { at: 3, role: 'chord', next: true }],
};
export type SscPat = keyof typeof SSC_PATS;
export function strideComp(cs: TChord[], bars: number, pat: SscPat): LEv[] {
  const out: LEv[] = [];
  let prev: number[] | null = null;
  const P = SSC_PATS[pat];
  for (let bar = 0; bar < bars; bar++) {
    const b0 = bar * 4;
    for (let k = 0; k < P.length; k++) {
      const h = P[k];
      if (h.next && bar === bars - 1) continue;
      const c = chordAt(cs, h.next ? b0 + 4 : b0 + h.at);
      const end = k + 1 < P.length ? P[k + 1].at : 4;
      const dur = Math.max(0.5, Math.min(end - h.at, 1.5));
      if (h.role === 'bass') {
        // a bar already reached by an anticipation keeps its chord: the bass still lands on 1
        out.push({ beat: r6(b0 + h.at), dur: r6(dur), notes: [bassOne(c)], role: 'bass' });
      } else {
        const v = guideShell(c, prev);
        prev = v;
        out.push({ beat: r6(b0 + h.at), dur: r6(h.next ? 1 : dur), notes: v, role: 'chord' });
      }
    }
  }
  return out;
}

/**
 * The left-hand shuttle [SHUT] (Bill Evans, "Waltz for Debby" with Tony Bennett): the LH moves back and forth between a
 * bass note and a mid-register voicing, under a sustained right hand. Type 0: bass on 1, the voicing on the "and" of 2;
 * type 1: the voicing on 1, the bass after it on 2 ("essentials first"). The public sources name the types without
 * describing them — both are the doc's reading (verify the shuttle types with the book).
 */
export function shuttle(cs: TChord[], bars: number, type: 0 | 1): LEv[] {
  const out: LEv[] = [];
  let prevType: 'A' | 'B' = 'A';
  for (let bar = 0; bar < bars; bar++) {
    const c = chordAt(cs, bar * 4);
    const c3 = chordAt(cs, bar * 4 + 2);
    const v = rootless(c, prevType);
    prevType = prevType === 'A' ? 'B' : 'A';
    const b0 = bar * 4;
    if (type === 0) {
      out.push({ beat: b0, dur: 1.5, notes: [bassOne(c)], role: 'bass' });
      out.push({ beat: b0 + 1.5, dur: c3 === c ? 2.5 : 0.5, notes: v, role: 'chord' });
      if (c3 !== c) {
        out.push({ beat: b0 + 2, dur: 1.5, notes: [bassOne(c3)], role: 'bass' });
        out.push({ beat: b0 + 3.5, dur: 0.5, notes: rootless(c3, prevType), role: 'chord' });
      }
    } else {
      out.push({ beat: b0, dur: 1, notes: v, role: 'chord' });
      out.push({ beat: b0 + 1, dur: c3 === c ? 3 : 1, notes: [bassOne(c)], role: 'bass' });
      if (c3 !== c) {
        out.push({ beat: b0 + 2, dur: 1, notes: rootless(c3, prevType), role: 'chord' });
        out.push({ beat: b0 + 3, dur: 1, notes: [bassOne(c3)], role: 'bass' });
      }
    }
  }
  return out;
}

// ───────────────────────────── the comping vocabulary [B3C, LI, PO, AC, JPF2] ─────────────────────────────

/**
 * Comping rhythms beyond Charleston / reverse / Red Garland (doc C3), hit positions in beats inside a bar; `next` hits
 * sound the next bar's chord (a lead-in / anticipation):
 *  - beat3: the Beat-3 Charleston — the Charleston started on beat 3: 3 and the "and" of 4 [B3C] (the name's reading — verify)
 *  - leadin3 / leadin4: a chord on the "and" of 3 / on 4 leading into the downbeat [LI]
 *  - basie: the Count Basie rhythm — light chords on 2 and 4 (verify: the free sources name the rhythm only)
 *  - pushoff: the Basie rhythm with a push-off — the chord repeated on 4 and the "and" of 4 [PO] (verify)
 *  - twobar: a two-bar pattern — Charleston, then reverse Charleston [JPF2 U3]
 */
export const COMP_RHYTHMS: Record<'beat3' | 'leadin3' | 'leadin4' | 'basie' | 'pushoff' | 'twobar' | 'halves' | 'charleston' | 'reverse' | 'antic', { at: number; next?: boolean }[][]> = {
  // SPEC-LH-FOUNDATIONS §4.2 S8 / §4.3 C1: the plain rhythms the shells and the two-hand grips are first practised in —
  // on 1 and 3; the Charleston (1, the "and" of 2); the reverse Charleston (the "and" of 1, 3); an anticipation (1, then
  // the next chord on the "and" of 4) [JPF2 U3; doc C3]
  halves: [[{ at: 0 }, { at: 2 }]],
  charleston: [[{ at: 0 }, { at: 1.5 }]],
  reverse: [[{ at: 0.5 }, { at: 2 }]],
  antic: [[{ at: 0 }, { at: 3.5, next: true }]],
  beat3: [[{ at: 2 }, { at: 3.5 }]],
  leadin3: [[{ at: 0 }, { at: 2.5, next: true }]],
  leadin4: [[{ at: 0 }, { at: 3, next: true }]],
  basie: [[{ at: 1 }, { at: 3 }]],
  pushoff: [[{ at: 1 }, { at: 3 }, { at: 3.5 }]],
  twobar: [[{ at: 0 }, { at: 1.5 }], [{ at: 0.5 }, { at: 2 }]],
};
export type CompRhythmId = keyof typeof COMP_RHYTHMS;
/** The hits of a comping rhythm over `bars` bars: beat and the chord that sounds. */
export function compHits(cs: TChord[], bars: number, id: CompRhythmId): { beat: number; dur: number; chord: TChord }[] {
  const pats = COMP_RHYTHMS[id];
  const out: { beat: number; dur: number; chord: TChord }[] = [];
  for (let bar = 0; bar < bars; bar++) {
    const P = pats[bar % pats.length];
    P.forEach((h, k) => {
      if (h.next && bar === bars - 1) return;
      const beat = bar * 4 + h.at;
      const end = k + 1 < P.length ? P[k + 1].at : 4;
      out.push({ beat, dur: Math.max(0.5, Math.min(1.5, end - h.at)), chord: chordAt(cs, h.next ? (bar + 1) * 4 : beat) });
    });
    // every chord change inside the bar gets a hit of its own when the pattern misses it
    for (const c of cs.filter((x) => x.beat > bar * 4 + 1e-6 && x.beat < bar * 4 + 4 - 1e-6)) if (!out.some((o) => o.chord === c)) out.push({ beat: c.beat, dur: 1, chord: c });
  }
  return out.sort((a, b) => a.beat - b.beat);
}

/**
 * Free comping by rule (doc C3, final level; JPF2 U6 "free comping"): the player varies the rhythm, the grader checks
 * the density band (1–4 hits a bar), at least three different bar rhythms per chorus, no more than two identical bars in
 * a row, and anticipations (a hit in the last 8th before a change) that sound the next chord. The rule numbers are ours.
 * The notes of every hit are the voicing engine's verdict (SPEC-VOICING-ENGINE §11.1, Q2–Q5 approved 2026-12-17):
 * tensions in context (altered colour on a resolving dominant is right), re-voicing inside a span, one approach chord in
 * a span's last beat, approach notes, and every chord span holding its defining tones.
 */
export interface FreeCompReport {
  density: boolean;
  variety: number;
  repeats: boolean;
  anticipations: { ok: number; total: number };
  /** Hits whose notes clash with the chord (or, for an anticipation, the next chord), plus chord spans without their defining tones. */
  wrongHits: number;
  ok: boolean;
  /** The first wrong hit or span, as a voicing-engine line (diagnose catalogue vx-*). */
  line?: LineParams;
  /** The Why? of the first wrong hit (§8.2): the voicing by type and degree, the rule, the fix. */
  why?: WhyLine[];
  /** The marks of the take (owner 2026-12-18, mock-from-symbols / mock-voicing-marks): one class per chord span, and per
   *  hit its notes (right, colour or wrong), whether it approaches the next chord and whether it re-voices its chord. */
  marks: VxMarks;
}
/** A free take's marks, read from the engine's verdicts (no second judge). */
export interface VxMarks {
  spans: ChordMark[];
  hits: VxHit[];
}
export interface VxHit {
  beat: number;
  /** The chord span the hit belongs to (an anticipation: the next chord's). */
  span: number;
  notes: { pitch: number; mark: 'ok' | 'col' | 'bad' }[];
  approach?: boolean;
  /** A right voicing after another right one in the same chord. */
  revoice?: boolean;
}
/** A free-comping chord as the voicing engine's chord. */
export const vOfS = (c: SChord): VChord => vchord(c.root, [0, SQI[c.q].third, SQI[c.q].fifth, SQI[c.q].seventh]);
const symOfS = (c: SChord): string => `${noteName(c.root)}${SQI[c.q].label}`;
export function freeCompCheck(hits: { beat: number; pcs: number[] }[], cs: TChord[], bars: number): FreeCompReport {
  const perBar: string[] = [];
  let density = true;
  let wrongHits = 0;
  let line: LineParams | undefined;
  let why: WhyLine[] | undefined;
  const ant = { ok: 0, total: 0 };
  for (let bar = 0; bar < bars; bar++) {
    const hs = hits.filter((h) => h.beat >= bar * 4 - 0.25 && h.beat < bar * 4 + 4 - 0.25);
    if (hs.length < 1 || hs.length > 4) density = false;
    perBar.push(hs.map((h) => Math.round((h.beat - bar * 4) * 2) / 2).join(','));
  }
  const end = bars * 4;
  const spans: VSpan[] = cs.map((c, i) => ({ chord: vOfS(c), start: c.beat, end: cs[i + 1]?.beat ?? Math.max(end, c.beat + c.beats) }));
  const ctxOf = (i: number): VCtx => ({ ...(spans[i + 1] ? { next: spans[i + 1].chord } : {}), role: 'free', rhythm: 'free', style: 'jazz' });
  const hs = [...hits].sort((a, b) => a.beat - b.beat);
  // each hit's span (§6.2): an anticipation (the last 8th before a change) is the next chord's; the rest by the engine
  const spanOf = hs.map((h) => {
    const frac = h.beat - Math.floor(h.beat);
    const change = cs.findIndex((x) => x.beat > h.beat && x.beat - h.beat <= 0.6);
    if (change >= 0 && frac >= 0.4) return { k: change, ant: true };
    return { k: assignSpan(h.beat, h.pcs, spans, ctxOf), ant: false };
  });
  const later = hs.flatMap((h, i) => (spanOf[i].k >= 0 ? [{ beat: h.beat, pitches: h.pcs, chord: spans[spanOf[i].k].chord }] : []));
  const rightFor = (i: number, k: number) => judgeEvent(hs[i].pcs, spans[k].chord, ctxOf(k)).wrong === 0;
  const approached = new Set<number>();
  const spanEvents: number[][][] = spans.map(() => []);
  const spanNotes: JudgedNote[][] = spans.map(() => []);
  const marks: VxMarks = { spans: [], hits: [] };
  hs.forEach((h, i) => {
    const { k, ant: isAnt } = spanOf[i];
    if (k < 0) return;
    const X = spans[k];
    const v = judgeEvent(h.pcs, X.chord, ctxOf(k));
    // approach notes (§6.4): a clash that resolves by step to a chord tone within a beat
    const left = v.notes.filter((n) => n.wrong && (n.cls === 'contradiction' || !isApproachNote(n.pitch, h.beat, later, X.chord, spans[k + 1]?.chord, X.end)));
    let ok = left.length === 0;
    let approach = false;
    if (!ok && !isAnt && k + 1 < spans.length && !approached.has(k)) {
      // one approach chord in the span's last beat (Q4), resolving into the next chord's first voicing
      const Y = spans[k + 1];
      const j = i + 1;
      const nextOk = j < hs.length && spanOf[j].k === k + 1 && Math.abs(hs[j].beat - Y.start) <= APPROACH_RESOLVE_BEATS + 1e-6 && rightFor(j, k + 1);
      const sounded = hs.some((_, m) => m < i && spanOf[m].k === k && !spanOf[m].ant && rightFor(m, k));
      if (X.end - X.start > 1 + 1e-6 && X.end - h.beat <= 1 + 1e-6 && nextOk && sounded && approachKind(h.pcs, hs[j].pcs, Y.chord)) {
        approached.add(k);
        ok = approach = true;
      }
    }
    // the marks: what stays wrong after the time model, colour (altered) among the right notes
    const still = new Set(left);
    spanNotes[k].push(...v.notes.map((n) => (ok || !still.has(n) ? { ...n, wrong: false } : n)));
    marks.hits.push({
      beat: h.beat,
      span: k,
      notes: v.notes.map((n) => ({ pitch: n.pitch, mark: !ok && still.has(n) ? 'bad' : n.cls === 'altered' ? 'col' : 'ok' })),
      ...(approach ? { approach: true } : {}),
      ...(ok && !approach && spanEvents[k].length ? { revoice: true } : {}),
    });
    if (isAnt) {
      ant.total++;
      const g = guideInts(X.chord).map((x) => mod12(X.chord.root + x));
      if (ok && h.pcs.some((p) => g.includes(mod12(p)))) ant.ok++;
    } else if (!ok) {
      wrongHits++;
      if (!line) {
        // (the hit's own wrong notes first: an approach note that resolved is not the one named)
        const named = [...left, ...v.notes.filter((n) => !left.includes(n))];
        line = noteLine(named, X.chord, symOfS(cs[k]), ctxOf(k)) ?? undefined;
        if (line) why = whyOf(h.pcs, named, X.chord, symOfS(cs[k]), ctxOf(k), classifyVoicing(h.pcs, X.chord).type);
      }
    }
    if (ok && !approach) spanEvents[k].push(h.pcs);
  });
  // every chord span holds its defining tones (Q5): the union of its right events
  spans.forEach((sp, k) => {
    if (sp.start >= end - 1e-6) return;
    const d = spanDemand(spanEvents[k], sp.chord, ctxOf(k));
    marks.spans[k] = chordMarkOf(spanNotes[k], d.ok);
    if (!d.ok) {
      wrongHits++;
      line ??= demandLine(d, Math.floor(sp.start / 4) + 1, symOfS(cs[k])) ?? undefined;
    }
  });
  const variety = new Set(perBar).size;
  let repeats = false;
  for (let i = 2; i < perBar.length; i++) if (perBar[i] === perBar[i - 1] && perBar[i] === perBar[i - 2]) repeats = true;
  const ok = density && variety >= Math.min(3, bars) && !repeats && ant.ok === ant.total && wrongHits <= Math.max(1, Math.floor(hits.length * 0.1));
  return { density, variety, repeats, anticipations: ant, wrongHits, ok, ...(line ? { line } : {}), ...(why?.length ? { why } : {}), marks };
}

// ───────────────────────────── shared-hands voicings [SHV] ─────────────────────────────



// ───────────────────────────── ballad styles [Siskind "Three Essential Ballad Styles", QBRae05tDnA] ─────────────────────────────

/**
 * The repeated-quarter-note ballad (Vnfm8aB9uvo; PianoWithJonny): keep a shared-hands voicing and repeat one of its notes
 * — usually the LH thumb, the top note of the left hand — in quarter notes as a timekeeper under the melody; skip the
 * extra quarter when the chords change every beat. Returns the beats (inside [from, to)) where the thumb restrikes.
 */
export function repeatedQuarters(from: number, to: number): number[] {
  const out: number[] = [];
  for (let b = Math.ceil(from + 1 - 1e-6); b < to - 1e-6; b++) out.push(b);
  return out;
}
/** The LH thumb of a shared voicing: the higher of the two lowest shared notes (the LH's top note). */
export const thumbOf = (v: number[]): number => {
  const { bass, inner } = splitShared(v);
  return inner.length >= 2 ? inner[1] : inner[0] ?? bass[bass.length - 1];
};

// ───────────────────────────── the mango problem [PSJP-A] ─────────────────────────────

/** [PSJP-A] Three mangos (bass, chords, melody), two hands: his five solutions, which double as his chapter map. */
export const MANGO = [
  { n: 1, en: 'Two in the LH, one in the RH', he: 'שניים ביד שמאל, אחד בימין', styles: { en: 'stride, bass shells, every LH that shuttles', he: 'סטרייד, שלדי בס, כל יד שמאל שמדלגת' } },
  { n: 2, en: 'Two in the RH, one in the LH', he: 'שניים ביד ימין, אחד בשמאל', styles: { en: 'a bassline; the RH shuttles, drapes, or implies the chords', he: 'קו בס; יד ימין מדלגת, עוטפת או מרמזת את האקורדים' } },
  { n: 3, en: 'One in each hand, the third shared', he: 'אחד בכל יד, השלישי משותף', styles: { en: 'shared-hands voicings, mainly ballads', he: 'וויסינג בשתי ידיים, בעיקר בבלדות' } },
  { n: 4, en: 'Drop a mango', he: 'מפילים מנגו', styles: { en: 'most often no bass: closed position, drop 2', he: 'לרוב בלי בס: מצב צמוד, דרופ 2' } },
  { n: 5, en: 'Juggle', he: 'ג׳אגלינג', styles: { en: 'switch which hand covers what', he: 'מחליפים איזו יד מכסה מה' } },
] as const;
