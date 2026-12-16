// One Role take, graded by components (SPEC-STANDARDS-LIBRARY v1.8 §13.5, §14.4): the shared grader (drills/analyze.ts)
// measures the take once; each component reads its own part of that one measurement, never a second grader:
//   • the LEFT HAND: every written LH note played (the grader's note verdict; a chord across both hands is graded whole,
//     so an LH note is the LH's when only the chord's melody note was missed), with the mixed pattern's bass and chord
//     parts from the same take (TakeMetrics.parts);
//   • a written RIGHT HAND (a head chorus: the PD melody): the piece profile's note rule, >= 95 % of the written notes
//     (verdictOf 'piece', SPEC-EVIDENCE-RULE);
//   • an improvised RIGHT HAND (a solo chorus): the improvisation rule's own measures (stageFactors within their limits)
//     and the rule cards kept.
// Then a realisation take is the record the tunes engine reads: clean = every component clean, its chorus graded by the
// RH component, its LH content by the LH component, and the improvisation rule's stage for the Improvise card (§13.5
// v1.8, fresh.ts withSoloImprov). No instrument, course or Role literal. Pure.

import { verdictOf } from '../drills/analyze';
import type { Drill, TakeMetrics } from '../drills/types';
import { stageFactors } from '../improv/stageMeasure';
import type { RealisationContent, TuneChorus } from './roles';

export interface TakeComponents {
  /** Every written left-hand note played in its window (null: the take writes no LH). */
  lh: boolean | null;
  /** The right hand's verdict (null: no RH asked). */
  rh: boolean | null;
  /** What the right hand was: written notes (a melody) or an improvisation graded by a rule. */
  rhKind: 'melody' | 'improv' | null;
  /** The LH components' own verdicts (a mixed pattern). */
  parts?: { bass?: boolean; chord?: boolean };
}

/** §13.5 the components of one take, from the one measurement of the shared grader. */
export function takeComponents(drill: Pick<Drill, 'notes' | 'goal'>, m: Pick<TakeMetrics, 'perNote' | 'stage' | 'improv' | 'bpm' | 'parts'>): TakeComponents {
  const lhN = m.perNote.filter((r) => r.exp.hand === 'L');
  const rhN = m.perNote.filter((r) => r.exp.hand === 'R');
  // a chord written across both hands is graded whole (analyze.ts chord sets): an LH note of a chord whose melody note was
  // missed is still the LH's when it was played (its RH note fails the RH component, so the take is not clean)
  const rhMissed = new Set(rhN.filter((r) => !r.played && r.exp.chordId !== undefined).map((r) => r.exp.chordId));
  const lh = lhN.length ? lhN.every((r) => r.ok || (!!r.played && r.exp.chordId !== undefined && rhMissed.has(r.exp.chordId))) : null;
  const stage = drill.goal.stage;
  let rh: boolean | null = null;
  let rhKind: TakeComponents['rhKind'] = null;
  if (stage) {
    rhKind = 'improv';
    rh = !!m.stage && m.stage.notes > 0 && stageFactors(m.stage, stage, m.bpm).every((f) => f.sev <= 1 + 1e-9) && (m.improv ?? []).every((c) => c.pass);
  } else if (rhN.length) {
    rhKind = 'melody';
    rh = verdictOf({ right: rhN.filter((r) => r.ok).length / rhN.length, profile: 'piece' }) === 'clean';
  }
  const parts = m.parts && (m.parts.bass !== undefined || m.parts.chord !== undefined) ? { ...(m.parts.bass !== undefined ? { bass: m.parts.bass } : {}), ...(m.parts.chord !== undefined ? { chord: m.parts.chord } : {}) } : undefined;
  return { lh, rh, rhKind, ...(parts ? { parts } : {}) };
}

/** What a realisation Role take asked (the planner's: tuneRoleTakes.ts). */
export interface RealisationAsk {
  /** The LH content asked (its role; Chord melody / Harmonize flags). */
  content: RealisationContent;
  /** A take whose notes are one texture graded whole (Chord melody, Harmonize): its verdict is the take's. */
  whole?: boolean;
  /** The improvisation rule's stage level (an improvised RH). */
  stageLevel?: number;
}

/** The fields of the take record a realisation take's components set (§13.5, §14.4). */
export interface RealisationResult {
  clean: boolean;
  choruses: TuneChorus[];
  content: RealisationContent;
  improv?: { level: number; areaLevel: number | null };
}

/**
 * §13.5 v1.8 a realisation take from its components: clean when the LH and the RH are both clean (a failed component
 * credits nothing); one chorus, a head chorus (the melody) or a solo chorus (the improvisation), graded by the RH; the
 * mixed pattern's parts from the take; an improvised RH carries its rule's stage and the Improv area level when played,
 * so the same take id fills the Improvise card (fresh.ts withSoloImprov) and nothing else.
 */
export function realisationResult(ask: RealisationAsk, c: TakeComponents, verdictClean: boolean, improvArea: number | null): RealisationResult {
  if (ask.whole) return { clean: verdictClean, choruses: [{ kind: 'head', clean: verdictClean }], content: ask.content };
  const lh = c.lh === true;
  const rh = c.rh === true;
  const content: RealisationContent = ask.content.lh === 'mixed' ? { ...ask.content, parts: { bass: c.parts?.bass ?? lh, chord: c.parts?.chord ?? lh } } : ask.content;
  const chorus: TuneChorus = { kind: c.rhKind === 'melody' ? 'head' : 'improv', clean: rh };
  return {
    clean: lh && rh,
    choruses: [chorus],
    content,
    ...(c.rhKind === 'improv' && ask.stageLevel !== undefined ? { improv: { level: ask.stageLevel, areaLevel: improvArea } } : {}),
  };
}
