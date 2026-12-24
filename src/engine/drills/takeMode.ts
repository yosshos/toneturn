// SPEC-PRESENTATION-MODES §3: the ONE place a practice take's presentation mode is chosen. Every drill module (key
// session, by topic, workout blocks, list runs) calls takeModeOf; the renderer (Drills.tsx DrillScore) only draws the
// mode it is given. The step's own list is data read from the generated drill (stepModesOf: ear families, from-symbols
// steps and written-only content), never a module's choice. Pure.
//
// ONE rule for every instrument reads a step's modes: the generator's declared list (`Drill.modes`; channel.ts
// declaredModes, which also reads the allow-listed courses' legacy `show`), else what the content is:
//   a heard call (`listen` / `phrase`, notation hidden)   -> ear
//   the bars only (a chord chart, no call, no answer)      -> symbol  (the learner supplies the notes: an improvisation,
//                                                                      a tune; reading the chart, never hearing)
//   a from-symbols step / a declared chart step            -> symbol
//   a declared staff step and written-only content         -> staff

import type { Drill, ItemState } from './types';
import { candidateModes, modeEvidence, MODE_LOG, pickMode, type Mode, type ModeCtx, type ModesDef } from '../presentationMode';
import { SUB_AREA, STEP_SUB, type PianoSubId } from '../subAreas';
import { isFromSymbols, stepClean, stepOfDrill, voicingClassOf, HARMONY_STEPS } from './symbolsView';
import { onKit, onNeck } from './events';
import { chartOnlyHidden, declaredModes, hiddenHeard } from './channel';
import { levelOfDrill } from './plan';
import { contentTier } from '../contentTier';
import { drillShape } from './diagramSteps';

/** The step's own modes (spec §2.2, StepDef.modes), read from the drill's data: null = the sub-area's list. */
export function stepModesOf(d: Drill): Mode[] | null {
  // a call to hear with the notation hidden: by ear
  if (hiddenHeard(d)) return ['ear'];
  // the bars only, no call: the chord chart is read, the notes are the learner's (never an ear take)
  if (chartOnlyHidden(d)) return d.chart?.length ? ['symbol'] : null;
  if (isFromSymbols(d)) return ['symbol'];
  const declared = declaredModes(d);
  if (declared) return [...declared];
  // guitar / bass / drums / voice: the drill's own notation is the mode
  if (onNeck(d) || onKit(d) || d.sung) return ['staff'];
  // written-only content: an improvisation, a trade, a piece part, a rhythm subject (§7.5)
  if (d.goal.improv || d.goal.free || d.goal.freeComp || d.spec.part) return ['staff'];
  return null;
}

/** The drill's sub-area (piano steps only). */
export function subOfDrill(d: Drill): PianoSubId | undefined {
  const step = stepOfDrill(d);
  return step ? STEP_SUB[step] : undefined;
}

/** A sub-area's modes. Outside the piano table (guitar / bass / drums / voice have no registry row yet) the step's own
 *  list is the only data: it is the take's mode, nothing narrows it to the staff. */
export const modesOfSub = (sub: PianoSubId | undefined, step?: readonly Mode[] | null): ModesDef => {
  if (sub) return SUB_AREA[sub].modes;
  const allow: Mode[] = step?.length ? [...step] : ['staff'];
  return { allow, home: allow[0], rotate: false };
};

/** The item's level (its step's content tier; the level's number when the step has none). */
export const itemLevelOf = (d: Drill): number => gradedLevelOf(d) ?? 0;
/** …null where it is no step of a course (a piece, a drill of one's own): nothing is graded by a level there. */
export function gradedLevelOf(d: Drill): number | null {
  const l = levelOfDrill(d);
  return l ? (contentTier(l.id) ?? l.level) : null;
}

const HARMONY_SUBS = new Set<PianoSubId>(['build', 'connect', 'comping', 'lhharmony', 'chordmelody']);

/** §3.2: the chord name / voicing type / scale name is taught and its teaching step clean. Harmony: one of the voicing
 *  class's teaching steps; elsewhere (Technique: the pattern's name): the item's own step clean in some key. */
export function symbolTaught(d: Drill, items: Readonly<Record<string, ItemState>>): boolean {
  const sub = subOfDrill(d);
  if (sub && HARMONY_SUBS.has(sub)) {
    if (!d.chart?.length) return false;
    const cls = voicingClassOf(d);
    const steps = cls ? (HARMONY_STEPS[cls] ?? []) : [];
    return steps.some((s) => stepClean(s, items));
  }
  const step = stepOfDrill(d);
  return !!step && stepClean(step, items);
}

/** What a run tells about this take (levels, session tallies, the draw). */
export interface TakeModeRun {
  items: Readonly<Record<string, ItemState>>;
  /** The learner's working level per piano sub-area (the sub-area gates: reading, melodic, harmonic …). */
  subW?: Partial<Record<PianoSubId, number>>;
  /** The take's tempo in the drill's note value (null: untimed). */
  bpm: number | null;
  session?: ModeCtx['session'];
  hash: number;
  force?: Mode | null;
  requested?: 'diagram' | null;
  strongestOnly?: boolean;
  /** §3.2 memory: the item passed from memory or closed here (channelPlan.memoryOpenOf). */
  memoryOpen?: boolean;
}

/** An item's id without its seed: the same pattern in the same key, hands and options (a seeded variation of it). */
const patternOf = (id: string): string => id.split(':').filter((t) => !/^sd\d+$/.test(t)).join(':');

/** One item's clean take was played from the notation: a clean take (at tempo, or free time) whose mode ring holds no
 *  other evidence than the staff or the keyboard diagram (a ring with no entry is an old take: all were staff; a full ring
 *  may have lost it, so it is not held against the item). */
function cleanFromNotation(s: ItemState): boolean {
  if (!(s.cleanBpm > 0) && !((s.rubato?.free ?? 0) > 0)) return false;
  const log = s.modeLog;
  return !log?.length || log.length >= MODE_LOG || log.some((e) => e.ok && (e.m === 'staff' || e.m === 'diagram'));
}

/**
 * Owner 2026-12-21 (a technique exercise must let you see the notes): a presentation without the notation — the name of
 * the pattern (the symbol mode of an item with no chart) or memory — is only for material the learner has already played
 * clean from the notation: this item, or the same pattern in this key (its seeded variations). Another item of the same
 * step being clean never made this one known. Pure, one rule for every module and instrument.
 */
export function playedFromNotation(d: Drill, items: Readonly<Record<string, ItemState>>): boolean {
  const own = items[d.itemId];
  if (own && cleanFromNotation(own)) return true;
  const pat = patternOf(d.itemId);
  return Object.values(items).some((s) => s.itemId !== d.itemId && patternOf(s.itemId) === pat && cleanFromNotation(s));
}

/** The take's mode: the sub-area's data, the step's list, the learner's channels and the one picker. A mode with no
 *  notation on screen (the name of an item with no chart, memory) falls back to the staff for an item not yet played
 *  clean from the notation (a first meeting): `playedFromNotation`. A forced mode (a path step, an assignment, a test) is
 *  the requirement and stays. */
export function takeModeOf(d: Drill, run: TakeModeRun): Mode {
  const m = pickTakeMode(d, run);
  const bare = m === 'memory' || (m === 'symbol' && !d.chart?.length);
  if (!bare || run.force || playedFromNotation(d, run.items)) return m;
  // the staff is the universal view (every instrument, every sub-area: a Comping step too, its bridge): Show notes' own view
  return 'staff';
}

function pickTakeMode(d: Drill, run: TakeModeRun): Mode {
  const sub = subOfDrill(d);
  const step = stepModesOf(d);
  const def = modesOfSub(sub, step);
  const cands = candidateModes(def, step);
  if (cands.length === 1 && !run.force && !run.requested) return cands[0];
  const chordy = sub ? HARMONY_SUBS.has(sub) : false;
  const ear = chordy ? SUB_AREA.harmonic : SUB_AREA.melodic;
  const ctx: ModeCtx = {
    level: itemLevelOf(d),
    reading: run.subW?.reading ?? null,
    byEar: run.subW?.[ear.id] ?? null,
    shape: drillShape(d, d.untimed ? null : run.bpm),
    symbolTaught: symbolTaught(d, run.items),
    stepPassed: !!stepOfDrill(d) && stepClean(stepOfDrill(d)!, run.items),
    earFrom: ear.first,
    force: run.force ?? null,
    memoryOpen: !!run.memoryOpen,
    requested: run.requested ?? null,
    strongestOnly: run.strongestOnly,
    session: run.session,
    hash: run.hash,
  };
  const ev = modeEvidence(
    Object.values(run.items).map((s) => s.modeLog),
    sub,
  );
  return pickMode(def, step, ev, ctx);
}

/** A deterministic draw for (item, session, take index): spec §16 #14. */
export function modeHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
