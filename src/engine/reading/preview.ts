// The look before a measured sight-reading take (docs/SPEC-READ-PREVIEW.md §2, §8). Pure.
//
// One seam for every instrument: the passage's facts come from its own notes (never from labels), and the seconds of look
// come from the level, the stage and a density table per instrument. Null = an untimed flow (practice of a known
// passage, Read it first, the piece coach): no clock.
//
//   look = clamp( round5( stageF × (B + bars × s(L) × D) ), MIN[stage], MAX[stage] )
//
// Owner decisions 2026-12-22: keys may be tried during the look (a key never starts the take: Start or the sustain pedal
// does); stage a gets double time (30–120 s); 60 s is the most a stage b / c look gets; "More reading time" (Q3) is not
// built, so there is no extension factor here.

import type { Drill, ExpNote } from '../drills/types';
import { drillKeyPc } from '../notation/drillPiece';
import { fifthsOfKey } from '../notation/linePiece';
import { profileOf, singsOn } from '../registry/owner';

export type LookStage = 'a' | 'b' | 'c';

/** What a passage asks of a reader at first sight, read off its notes. */
export interface PreviewFacts {
  bars: number;
  /** Both hands (two staves) at once. */
  together: boolean;
  /** The most notes one hand strikes at once (1 = single notes). */
  maxChord: number;
  /** Onsets a bar, both hands (mean). */
  onsetsPerBar: number;
  /** A tie, a dot, a tuplet or a syncopation anywhere. */
  figures: boolean;
  /** Sharps or flats in the key signature. */
  keyAcc: number;
  /** Accidentals a bar (mean): notes outside the key signature's scale. */
  accPerBar: number;
  /** A clef change or an octave line. */
  clefOr8va: boolean;
}

const EPS = 1e-6;
const isPow2 = (x: number): boolean => x > EPS && Math.abs(Math.log2(x) - Math.round(Math.log2(x))) < 1e-6;
/** A plain written length (whole, half, quarter … 32nd); a dotted one is 1.5 × or 1.75 × a plain one. */
const dotted = (d: number): boolean => !isPow2(d) && (isPow2(d / 1.5) || isPow2(d / 1.75));
/** A triplet (or other tuplet) length: not a plain or dotted value, but a plain value × 2/3. */
const tuplet = (d: number): boolean => !isPow2(d) && !dotted(d) && isPow2((d * 3) / 2);

/** The key signature's scale (the major scale of its tonic: a minor key's signature is its relative major's). */
function keyScale(fifths: number): Set<number> {
  const tonic = (((fifths * 7) % 12) + 12) % 12;
  return new Set([0, 2, 4, 5, 7, 9, 11].map((s) => (tonic + s) % 12));
}

/** The passage's facts, from the drill's own notes. */
export function previewFacts(drill: Pick<Drill, 'notes' | 'meter' | 'beats' | 'keySig'>): PreviewFacts {
  const meter = drill.meter > 0 ? drill.meter : 4;
  const notes: readonly ExpNote[] = drill.notes;
  const lastEnd = notes.reduce((m, n) => Math.max(m, n.beat + Math.max(0, n.dur || 0)), 0);
  const bars = Math.max(1, Math.ceil((Math.max(drill.beats || 0, lastEnd) - EPS) / meter));
  const hands = new Set(notes.map((n) => (n.hand === 'L' ? 'L' : 'R')));
  // a chord: the notes one hand starts at the same moment
  const byOnset = new Map<string, number>();
  const onsets = new Set<string>();
  for (const n of notes) {
    const at = Math.round(n.beat * 1e4);
    const k = `${n.hand === 'L' ? 'L' : 'R'}:${at}`;
    byOnset.set(k, (byOnset.get(k) ?? 0) + 1);
    onsets.add(k);
  }
  const maxChord = Math.max(1, ...byOnset.values());
  const onsetsPerBar = onsets.size / bars;
  // rhythm figures: a dotted or tuplet length, a note held over a bar line (a tie), an onset off the beat held over the next beat (syncopation)
  let figures = false;
  for (const n of notes) {
    const d = n.dur || 0;
    if (d <= EPS) continue;
    if (dotted(d) || tuplet(d)) figures = true;
    const inBar = ((n.beat % meter) + meter) % meter;
    if (inBar + d > meter + EPS) figures = true;
    const off = n.beat - Math.floor(n.beat + EPS);
    if (off > EPS && off < 1 - EPS && n.beat + d > Math.ceil(n.beat) + EPS) figures = true;
    if (figures) break;
  }
  const fifths = fifthsOfKey(drillKeyPc(drill.keySig || 'C'));
  const scale = keyScale(fifths);
  const acc = notes.filter((n) => !scale.has(((n.pitch % 12) + 12) % 12)).length;
  const clefOr8va = notes.some((n) => !!n.clef || !!n.ott);
  return { bars, together: hands.size > 1, maxChord, onsetsPerBar, figures, keyAcc: Math.abs(fifths), accPerBar: acc / bars, clefOr8va };
}

/** One instrument's density weights (§2's table for the piano). */
export interface LookWeights {
  together: number;
  chord2: number;
  chord3: number;
  /** Per onset a bar above `onsetsFree`, at most `onsetsMax`. */
  onsetEach: number;
  onsetsFree: number;
  onsetsMax: number;
  figures: number;
  keyAccEach: number;
  accEach: number;
  accMax: number;
  clef: number;
}

const PIANO: LookWeights = { together: 0.3, chord2: 0.15, chord3: 0.3, onsetEach: 0.05, onsetsFree: 4, onsetsMax: 0.4, figures: 0.1, keyAccEach: 0.04, accEach: 0.1, accMax: 0.3, clef: 0.1 };

/**
 * The density table per instrument (§8). The piano's is §2. Guitar, bass, drums and voice fill theirs in their own
 * specs; until then they read the piano's terms that apply to one line (no hands term: one staff), so a quick study on
 * the bass or the drums keeps a clock from this engine instead of its old fixed seconds.
 */
export function lookWeightsOf(inst: string): LookWeights {
  const { hands, range } = profileOf(inst);
  return {
    ...PIANO,
    ...(hands === 1 ? { together: 0 } : {}),
    ...(range ? {} : { keyAccEach: 0, accEach: 0 }), // a kit: no key, no accidentals
    ...(singsOn(inst) ? { chord2: 0, chord3: 0 } : {}),
  };
}

/** The density factor D (1 = one plain line). */
export function densityOf(f: PreviewFacts, w: LookWeights = PIANO): number {
  let d = 1;
  if (f.together) d += w.together;
  if (f.maxChord >= 3) d += w.chord3;
  else if (f.maxChord === 2) d += w.chord2;
  d += Math.min(w.onsetsMax, Math.max(0, f.onsetsPerBar - w.onsetsFree) * w.onsetEach);
  if (f.figures) d += w.figures;
  d += f.keyAcc * w.keyAccEach;
  d += Math.min(w.accMax, f.accPerBar * w.accEach);
  if (f.clefOr8va) d += w.clef;
  return d;
}

/** §2's constants. */
export const LOOK = {
  /** Orient: clef, key, metre, tempo word (s). */
  B: 5,
  /** Seconds per plain bar at level L. */
  perBar: (level: number): number => 2.4 - 0.1 * Math.max(0, Math.min(8, level)),
  stageF: { a: 2, b: 1, c: 1 } as Readonly<Record<LookStage, number>>,
  min: { a: 30, b: 12, c: 12 } as Readonly<Record<LookStage, number>>,
  max: { a: 120, b: 60, c: 60 } as Readonly<Record<LookStage, number>>,
} as const;

const round5 = (x: number): number => Math.round(x / 5) * 5;

/** Seconds of look for a passage (null = the flow is untimed). */
export function lookSeconds(facts: PreviewFacts, o: { level: number; stage: LookStage; instrument?: string | null; timed?: boolean }): number | null {
  if (o.timed === false) return null;
  const w = o.instrument ? lookWeightsOf(o.instrument) : PIANO;
  const raw = LOOK.stageF[o.stage] * (LOOK.B + facts.bars * LOOK.perBar(o.level) * densityOf(facts, w));
  return Math.max(LOOK.min[o.stage], Math.min(LOOK.max[o.stage], round5(raw)));
}

/**
 * The look a drill gets as it is shown, or null. Timed: a passage served fresh for reading measurement (the caller says
 * so: a salted reading take — the level test, the promotion round, the practice fresh slot, By topic, the workout's
 * sight dose) or a quick study. A passage already met is practice (§3.5): the caller passes `met`.
 */
export function lookOf(drill: Drill, o: { reading: boolean; met?: boolean; level?: number | null; stage?: LookStage | null; level0?: number }): number | null {
  if (o.met || drill.untimed) return null;
  if (!o.reading && !drill.quickStudy) return null;
  const stage: LookStage = o.stage ?? 'c';
  const level = o.level ?? o.level0 ?? 0;
  return lookSeconds(previewFacts(drill), { level, stage, instrument: drill.spec.instrument });
}

/** A passage's identity: the item and its notes (a new salt draws new notes; a fixed quick study keeps its own). */
export function passageKey(drill: Pick<Drill, 'itemId' | 'notes'>): string {
  let h = 2166136261;
  for (const n of drill.notes) {
    h = Math.imul(h ^ (n.pitch & 0xff), 16777619);
    h = Math.imul(h ^ Math.round(n.beat * 48), 16777619);
    h = Math.imul(h ^ Math.round((n.dur || 0) * 48), 16777619);
  }
  return `${drill.itemId}#${(h >>> 0).toString(36)}`;
}
