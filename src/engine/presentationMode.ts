// SPEC-PRESENTATION-MODES + SPEC-LEVEL-TEST-ADAPTIVE: how an item is shown. ONE engine for practice and the level test.
//
// The rule (owner decisions 2026-12-17 evening item 4): the learner's strongest fitting channel.
//   • staff when the Reading level ≥ the item's level;
//   • else ear when By-ear is clearly stronger (EAR_STRONGER_BY) and the item is short enough to take in by ear;
//   • else the neutral mode: the keyboard diagram where it applies (the shape fits; up to DIAGRAM_TEST_MAX_LEVEL in the
//     level test, up to DIAGRAM_PRACTICE_MAX_LEVEL as practice's default display), else the symbol (chord symbol +
//     voicing name, or the exercise's name). Owner decisions 2026-12-17 (late): Technique the same.
// The Reading and By-ear units themselves keep their own channel (fresh, unnamed, generated material).
//
// Practice (pickMode, §3.1 of the spec with the owner decisions at its end): which modes a sub-area allows is registry
// data (subAreas.ts `modes`), narrowed per step by data; the take's mode is the strongest fitting one, rotated by the one
// ranker (variation/rank.ts rankAxes) toward the learner's weaker channel. Owner decision 2026-12-18 item 4: the lean
// applies to staff (reading) and by ear only; the chord name rotates normally; the diagram is never a trained mode (it is
// the default display at Levels 0–1 and support on request). Pure: no React, no storage.

import { drawBest, rankAxes, type RankEvidence } from './variation/rank';

export type ProbeMode = 'staff' | 'ear' | 'diagram' | 'symbol';
/** The presentation axis: the four modes plus `memory` (nothing shown; the old fade `none`, spec D2 / Q1). */
export type Mode = ProbeMode | 'memory';
export const MODES: readonly Mode[] = ['staff', 'symbol', 'diagram', 'ear', 'memory'];

/** Level test: the diagram is a neutral probe mode up to this level (owner 2026-12-17 late; Technique the same). */
export const DIAGRAM_TEST_MAX_LEVEL = 3;
/** Practice: the diagram is the default display up to this level only; from the next it is support on request. */
export const DIAGRAM_PRACTICE_MAX_LEVEL = 1;
/** "Clearly stronger": By-ear at least this many levels above Reading (guess; calibration per the spec's constants row). */
export const EAR_STRONGER_BY = 2;
/** Short enough to take in by ear: at most this many notes (guess). Mockup question 1 (approved): Technique by ear only
 *  for patterns this short. */
export const EAR_MAX_NOTES = 16;
/** The diagram applies to at most this many steps and octaves (SPEC-PRESENTATION-MODES §17: DIAG_MAX_STEPS, DIAG_MAX_OCT). */
export const DIAG_MAX_STEPS = 32;
export const DIAG_MAX_OCT = 3;
/** §7.5: more note groups a second than this at the take's tempo is too fast to follow on the keyboard (guess). */
export const DIAG_MAX_NPS = 4;
/** §3.1: the mode ring kept per item (newest last) and the sub-area window read from it (guesses). */
export const MODE_LOG = 8;
export const MODE_WINDOW = 60;
/** §3.1 rule 3: the weak mode takes at most this share of a sub-area's takes in a session (guess). */
export const MODE_WEAK_MAX = 0.5;
/** §3.1 rule 3: the home mode at least once in this many takes of a sub-area (guess). */
export const MODE_HOME_EVERY = 4;
/** Owner decision 2026-12-18 item 4: the weak-mode lean trains these channels only. */
export const TRAINED_MODES: readonly Mode[] = ['staff', 'ear'];
/** §8 step 2: the ear prompt's extra plays before the count-in (guess; Q7 approved). */
export const EAR_REPLAYS = 2;

/** Which modes a sub-area allows (spec §2.1): registry data, never code in a module. */
export interface ModesDef {
  allow: readonly Mode[];
  /** The mode the sub-area is about when it is not neutral; never filtered out (red team #3). */
  home: Mode;
  /** False = the mode is fixed per step (no rotation). */
  rotate: boolean;
  /** A mode a take may use that credits another sub-area (§5.2: Show notes in Comping / from-symbols Solo steps). */
  bridge?: { mode: Mode; to: 'prereq' };
}

export interface ModeInput {
  /** The item's level (the unit's level being probed). */
  level: number;
  /** The measured Reading and By-ear levels (null = unknown). */
  reading: number | null;
  byEar: number | null;
  /** The item's size, when known (null: not known, so never ear and never a diagram). `nps`: note groups a second at the
   *  take's tempo (absent / null: untimed, the diagram's speed limit does not apply, §7.3). */
  shape: { notes: number; octaves: number; nps?: number | null; rhythm?: boolean } | null;
  /** The item is itself a Reading or By-ear item: it keeps its channel. */
  channel?: 'reading' | 'byear' | null;
  /** Where the rule runs (the diagram's level limit differs): default the level test. */
  use?: 'test' | 'practice';
}

/** §7.5: the keyboard diagram is easier to read than the staff for this item (pure). */
export function diagrammable(shape: ModeInput['shape']): boolean {
  if (!shape || shape.rhythm) return false;
  if (shape.notes > DIAG_MAX_STEPS || shape.octaves > DIAG_MAX_OCT) return false;
  return shape.nps == null || shape.nps <= DIAG_MAX_NPS;
}

/** The strongest fitting channel for an item (pure). */
export function strongestMode(x: ModeInput): ProbeMode {
  if (x.channel === 'reading') return 'staff';
  if (x.channel === 'byear') return 'ear';
  if (x.reading !== null && x.reading >= x.level) return 'staff';
  if (x.byEar !== null && x.byEar >= (x.reading ?? 0) + EAR_STRONGER_BY && x.shape && x.shape.notes <= EAR_MAX_NOTES) return 'ear';
  const diagramMax = x.use === 'practice' ? DIAGRAM_PRACTICE_MAX_LEVEL : DIAGRAM_TEST_MAX_LEVEL;
  return x.level <= diagramMax && diagrammable(x.shape) ? 'diagram' : 'symbol';
}

// ───────────────────────────── the level-test re-probe (owner decision 2026-12-18 morning) ─────────────────────────────

/** A Harmony symbol miss in the level test gets one re-probe on the staff at every level; when the learner's Reading is
 *  2 or more levels below the item, in the diagram up to DIAGRAM_TEST_MAX_LEVEL and none above. The miss stays a miss;
 *  the re-probe only names the cause (name vs playing). */
export const REPROBE_READING_GAP = 2;
export function symbolReprobeMode(level: number, reading: number | null): 'staff' | 'diagram' | null {
  if (reading === null || level - reading < REPROBE_READING_GAP) return 'staff';
  return level <= DIAGRAM_TEST_MAX_LEVEL ? 'diagram' : null;
}

// ───────────────────────────── the mode ring (evidence) ─────────────────────────────

export interface ModeLogEntry {
  m: Mode;
  ok: boolean;
  /** ISO time of the take. */
  at: string;
  /** The take's sub-area (the sub-area window reads its own entries; absent = any). */
  s?: string;
}

/** The item's ring after one take (newest last, at most MODE_LOG). */
export function pushModeLog(log: readonly ModeLogEntry[] | undefined, e: ModeLogEntry): ModeLogEntry[] {
  return [...(log ?? []), e].slice(-MODE_LOG);
}

/** Two copies of an item's ring (sync): the union by time, newest MODE_LOG kept. */
export function mergeModeLog(a: readonly ModeLogEntry[] | undefined, b: readonly ModeLogEntry[] | undefined): ModeLogEntry[] | undefined {
  if (!a?.length) return b?.length ? [...b] : undefined;
  if (!b?.length) return [...a];
  const seen = new Map<string, ModeLogEntry>();
  for (const e of [...a, ...b]) seen.set(`${e.at}|${e.m}`, e);
  return [...seen.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)).slice(-MODE_LOG);
}

/** §3.1: the learner's use and clean share per mode in a sub-area, over the newest MODE_WINDOW entries of its items'
 *  rings. Only the trained channels carry a share (owner decision 4): the chord name rotates by use, the diagram is not
 *  ranked. */
export function modeEvidence(logs: Iterable<readonly ModeLogEntry[] | undefined>, sub?: string): RankEvidence {
  const all: ModeLogEntry[] = [];
  for (const l of logs) if (l) for (const e of l) if (!sub || !e.s || e.s === sub) all.push(e);
  all.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
  const win = all.slice(-MODE_WINDOW);
  const use: Partial<Record<Mode, number>> = {};
  const clean: Partial<Record<Mode, number>> = {};
  for (const e of win) {
    use[e.m] = (use[e.m] ?? 0) + 1;
    if (e.ok) clean[e.m] = (clean[e.m] ?? 0) + 1;
  }
  const weak: Partial<Record<Mode, number>> = {};
  for (const m of TRAINED_MODES) if (use[m]) weak[m] = (clean[m] ?? 0) / use[m]!;
  return { use, weak };
}

// ───────────────────────────── choosing a take's mode ─────────────────────────────

/** What pickMode needs to know of the take beyond the sub-area's data. */
export interface ModeCtx extends Omit<ModeInput, 'use' | 'channel'> {
  /** The item's chord / voicing / scale name is taught and its teaching step clean (§3.2): the symbol is open. */
  symbolTaught: boolean;
  /** The step is passed in at least one key in some mode (§3.2 (a)): ear may open. */
  stepPassed: boolean;
  /** The first level of the matching by-ear sub-area (EAR_MODE_FROM: harmonic L3, melodic L0); null = no ear. */
  earFrom: number | null;
  /** memoryPassed / a closed item (§3.2): unchanged rule. */
  memoryOpen?: boolean;
  /** A mode a path step, an assignment or the level test requires: wins (§3.1 rule 6). */
  force?: Mode | null;
  /** "Show me on the keyboard" (owner 2026-12-17 late): the diagram as support on request, at any level. */
  requested?: 'diagram' | null;
  /** §3.1 rules 1, 2, 4: a content variation, a new item, a tempo climb — the strongest open mode. */
  strongestOnly?: boolean;
  /** This session's takes of the sub-area: all, those in a non-strongest mode, those since the home mode was shown. */
  session?: { takes: number; weak: number; sinceHome: number };
  /** The deterministic draw (item, session, take index: spec §16 #14). */
  hash: number;
}

/** §3.2: is a non-home mode open for this take (the home mode never needs to be). */
export function modeOpen(m: Mode, ctx: ModeCtx): boolean {
  // (a table, not a switch: a case label for the ear mode reads as a course check to the course-wiring ratchet)
  const open: Record<Mode, () => boolean> = {
    staff: () => true,
    // owner 2026-12-17 late: a practice display only at Levels 0–1 (support on request above, `requested`)
    diagram: () => diagrammable(ctx.shape) && ctx.level <= DIAGRAM_PRACTICE_MAX_LEVEL,
    symbol: () => ctx.symbolTaught,
    // the step passed in some key and the by-ear level reached its sub-area's first level; short enough to hear
    ear: () => ctx.stepPassed && ctx.earFrom !== null && (ctx.byEar ?? -1) >= ctx.earFrom && !!ctx.shape && ctx.shape.notes <= EAR_MAX_NOTES,
    memory: () => !!ctx.memoryOpen,
  };
  return open[m]();
}

/** A step's own list narrows the sub-area's (never widens it, except to the bridge mode on a bridge step). */
export function candidateModes(def: ModesDef, step?: readonly Mode[] | null, bridgeStep = false): Mode[] {
  if (!step?.length) return [...def.allow];
  const ok = (m: Mode) => def.allow.includes(m) || (bridgeStep && def.bridge?.mode === m);
  const out = step.filter(ok);
  return out.length ? out : [def.home];
}

/** The strongest open mode among the candidates: the one rule (strongestMode), falling back to the home mode. */
function strongestOf(cands: readonly Mode[], ctx: ModeCtx, home: Mode): Mode {
  const s = strongestMode({ ...ctx, use: 'practice' });
  if (cands.includes(s) && (s === home || modeOpen(s, ctx))) return s;
  // a learner below the reading level whose neutral mode is closed: the staff (he reads often enough to improve)
  if (cands.includes('staff')) return 'staff';
  return home;
}

/**
 * The take's mode (spec §3.1, the owner decisions of 2026-12-17 / 12-18). `step` = the step's own list (data);
 * `ev` = modeEvidence of the sub-area. Pure and deterministic for (item, session, take index) through `ctx.hash`.
 */
export function pickMode(def: ModesDef, step: readonly Mode[] | null | undefined, ev: RankEvidence, ctx: ModeCtx, o: { bridgeStep?: boolean } = {}): Mode {
  const cands = candidateModes(def, step, o.bridgeStep);
  // a forced ear take obeys the same length rule as every ear take (owner: by ear only for short patterns)
  const earFits = !!ctx.shape && ctx.shape.notes <= EAR_MAX_NOTES;
  if (ctx.force && (cands.includes(ctx.force) || ctx.force === 'diagram') && (ctx.force !== 'ear' || earFits)) return ctx.force;
  if (ctx.requested === 'diagram' && diagrammable(ctx.shape)) return 'diagram';
  if (cands.length === 1) return cands[0];
  const open = cands.filter((m) => m === def.home || modeOpen(m, ctx));
  const strongest = strongestOf(open, ctx, def.home);
  if (!def.rotate || ctx.strongestOnly) return strongest;
  const ss = ctx.session ?? { takes: 0, weak: 0, sinceHome: 0 };
  // rule 3: the home mode at least once in MODE_HOME_EVERY takes of the sub-area
  if (open.includes(def.home) && ss.sinceHome >= MODE_HOME_EVERY - 1) return def.home;
  // the rotation set: the trained channels, the chord name and memory (open for an item passed from memory or closed
  // here: the old weekly mix's memory draw, now ranked like the name); the diagram only as the strongest (Levels 0–1)
  const rot = open.filter((m) => m !== 'diagram' || m === strongest);
  if (rot.length <= 1) return strongest;
  // rule 3: the weak mode at most MODE_WEAK_MAX of the sub-area's takes in the session
  if ((ss.weak + 1) / (ss.takes + 1) > MODE_WEAK_MAX) return strongest;
  const ranked = rankAxes(rot, ev, { axisOf: (m) => m, markOf: (m) => m });
  return drawBest(ranked, ctx.hash) ?? strongest;
}
