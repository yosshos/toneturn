import type { ModesDef, ProbeMode } from '../presentationMode';
// The adaptive level test's shared shapes (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4). Pure data types: the engine files of
// this folder read units only through these, never a course, level id, family or key by name (spec §9 test 8).

export type T2 = { en: string; he: string };

/** §3.5: an anchor = an ordered chain of families (or a generator's modes); the next continues where the previous ends. */
export interface AnchorDef {
  id: string;
  families: readonly string[];
}

/** §3.6: a unit read from other takes. `measure` + `gate`: its own measure; `baseline: 'area'`: no measure of its own,
 *  the area's passive level is its baseline. `dedicated`: the dimensions other takes cannot show. */
export interface PassiveFrom {
  measure?: string;
  gate?: 'note-clean' | 'notes-min';
  baseline?: 'area';
  dedicated: readonly string[];
}

/** One probe-able step of a unit: the registry's step id, its content level and the family (anchor member) it is in. */
export interface UnitStep {
  id: string;
  level: number;
  family: string;
  /** Ordered inside its level by combination load (§3.2): lower = easier. */
  load: number;
  /** The dimensions the step exercises (a dedicated passive take needs its dimension here). */
  dims?: readonly string[];
  /** false: a take of it says something, but may not set the unit's level (owner 2026-12-24): a side style of the learner's track,
   *  or one hand or a melody alone where the skill is of two hands or of chords. Never chosen as a probe. 'side': a side style that asks
   *  for the skill, at a level where the track's core has no exercise: it serves there, but never sets a level alone (game.ts `side`).
   *  Absent: it may. */
  sets?: false | 'side';
}

/** A unit = (sub-area, track) (§2.1), as the registry gives it. */
export interface TestUnit {
  /** Unique inside the course test: `<sub>` or `<sub>@<track>`. */
  key: string;
  /** The registry's sub-area (or area / skill) id. */
  sub: string;
  area: string;
  /** null = shared (S) or a course without tracks. */
  track: string | null;
  /** Registry order inside the course (areas, then units). */
  order: number;
  name: T2;
  /** V: the unit's levels with content, ascending (§4.1). */
  levels: readonly number[];
  steps: readonly UnitStep[];
  anchors: readonly AnchorDef[];
  /** §3.5: levels where only one anchor has content (data, reported by sweep 7m). */
  anchorGap?: readonly number[];
  /** §3.5: features / families no anchor covers, with the reason. */
  anchorExempt?: Readonly<Record<string, string>>;
  passiveFrom?: PassiveFrom;
  /** SPEC-PRESENTATION-MODES §2: the modes the sub-area's takes may use (registry data, the same row as practice): a probe is
   *  shown only in one of them, and a miss on a symbol take (the name) is re-probed once on the staff wherever it allows
   *  the symbol. Absent (an area-level unit, another instrument): the step's own list decides. */
  modes?: ModesDef;
  /** §2.1: false = one take cannot judge it ("measured in practice"). */
  probe: boolean;
  /** §2.1: not measurable on this input ("not measured on this input"). */
  micBlind: boolean;
  /** Credit-only (never in a gate): not probed. */
  gates: boolean;
  repertoire: boolean;
  /** Owner decisions 2026-12-17 (evening): a Reading or By-ear unit (fresh, unnamed material): tested first when its
   *  level is unknown, skipped when known; its level decides how every other unit is shown. */
  channel?: 'reading' | 'byear';
  /** The unit's first required level (in reach rule §2.1); the lowest of `levels` when absent. */
  first?: number;
  /** Untimed probes (§3.3: sing-back by ear, free-time harmonize). */
  untimed?: boolean;
  /** §4.2 item 6 (SPEC-CONTENT-PREREQ B.2, owner 2026-12-21): how the borderline confirmation asks. 'tempo': the bracket's own
   *  step, key and variant again, one tempo step up (`Probe.tempoUp`), instead of another anchor. Absent: another anchor. */
  confirmBy?: 'tempo';
}

/** A hard prerequisite edge between steps (§2.2): `to` waits for any one of `from`. */
export interface StepEdge {
  to: string;
  from: readonly string[];
}

/** §4.1: one probe's outcome from the one grader. */
export type Outcome = 'clean' | 'near' | 'almost' | 'miss';

/** The learner's practice use, per family / key / variation (the use data rankAxes reads). */
export interface UseData {
  /** Takes per family. */
  takes: Readonly<Record<string, number>>;
  /** Last take time (ISO or ms) per family. */
  last?: Readonly<Record<string, number>>;
  /** Takes per step × key (`<step>|<key>`). */
  keyTakes?: Readonly<Record<string, number>>;
  /** Takes of a step × key from the learner's record (read lazily; wins over `keyTakes`). */
  keyTakesOf?: (stepId: string, key: number) => number;
  /** Takes of a step over all its keys (read lazily). §3.5: the least practised step of the level is probed. */
  stepTakesOf?: (stepId: string) => number;
  /** The size of a step's probe at a level (levelTest/fit.ts probeSize); absent (a course without drills): every step fits. */
  sizeOf?: (stepId: string, level: number) => ProbeSize | null;
}
/** What a probe asks: its notes, their speed (a second) and its length (s). */
export interface ProbeSize {
  notes: number;
  nps: number;
  sec: number;
}

/** What the scope tests (§2.3). */
export type Scope = { kind: 'course' } | { kind: 'area'; areas: readonly string[] } | { kind: 'units'; units: readonly string[] };

/** How a probe is shown (a parameter of the probe, never baked into the engine or the screens). Today every probe is
 *  'staff'. TODO(SPEC-PRESENTATION-MODES, pending): symbol / diagram / ear modes, chosen per unit by `presentationFor`
 *  in run.ts (non-reading units probed in a neutral mode). */
export type Presentation = ProbeMode;
