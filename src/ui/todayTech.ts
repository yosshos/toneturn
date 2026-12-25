// Today's technique plan as the screens share it (BUILD-PLAN-2026-11 phase 2: "one today"). The workout's technique
// block and the technique screen's "part of today's workout" button run the SAME cells: the plan is built once a day
// from the matrix (todayPlan.ts) and kept on this device with where its run stopped, so both doors — and a reload —
// land on the same cell. The key of the week is kept per week here too (the key grid and the workout read one value).

import type { Starts } from '../storage/testRows';
import type { DrillSettings, ItemState } from '../engine/drills/types';
import type { Settings } from '../storage/progress';
import { activeSteps, heldBy, type StepForm } from '../engine/practice/planStep';
import { isPianoSub, subOf } from '../engine/subAreas';
import { gateOf, raisedGates, subWindow, type SubGates } from '../engine/practice/subGate';
import { contentTier } from '../engine/contentTier';
import { areaOf } from '../engine/areaMap';
import { specDrills } from '../engine/drills/plan';
import { families, itemKinds, levelDrills, levelPlayed, levelWarmSteps } from '../engine/drills/plan';
import { keysInOrder } from '../engine/drills/generate';
import { weekOf, type LadderInst } from '../engine/drills/keyIndex';
import { playerTier, playerTierAcc } from '../engine/drills/tiers';
import { cellKey, keyMatrix, type MatrixCell, type MatrixGroup, type MatrixView } from '../engine/drills/keyMatrix';
import { lickPool } from '../engine/vocab';
import { keyPreferOf, keySubGates, progressStores } from './courseProgress';
import { startsTierOf } from '../engine/testPlacement';
import { inJazz, planRecordOf, weightedFocus } from '../engine/trackRecord';
import { courseOfInstrument } from '../engine/channelPlan';
import { freezePlan, openedByTier, resizePlan, thawPlan, todayTechPlan, weekGroupFor, weekKeyFromMatrix, type FrozenPlan, type PlanCell } from '../engine/drills/todayPlan';
import { BOUNDARY_DEFAULTS, courseStored, ladderStored, profileOf, storedCourse } from '../engine/registry/owner';

const lsGet = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const lsSet = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* fine */
  }
};

/** The order of the rest of today's cells (SPEC-DAILY-WORKOUT §3): the player's view, remembered on this device. */
const MV_KEY = 'toneturn.matrixView';
export const readMatrixView = (): MatrixView => {
  const v = lsGet(MV_KEY);
  return v === 'key' || v === 'exercise' ? v : 'weak';
};
export const saveMatrixView = (v: MatrixView) => lsSet(MV_KEY, v);

/** The core families whose passes set the technique tier (SPEC-COACH-2 §1; the same list as the technique screen). */
export const CORE_FAMILIES = ['scales', 'arpeggios', 'g-scales', 'g-arps', 'b-scale', 'b-chord'];
/** The core families' levels the player has items of (only their drills can carry a measured tier). */
const playedCoreLevels = (inst: DrillSettings['instrument'], items: Record<string, ItemState>) => {
  const kinds = itemKinds(items);
  return families(inst).filter((f) => CORE_FAMILIES.includes(f.id)).flatMap((f) => f.levels.filter((l) => levelPlayed(l, kinds)));
};
/**
 * The measured technique tier (SPEC-COACH-2 §1): playerTier over the core families' drills. Drills perf (cold open):
 * only the levels with an item of their kinds are generated — a drill without an item adds nothing to playerTier.
 */
export function coreTier(inst: DrillSettings['instrument'], order: DrillSettings['keyOrder'], items: Record<string, ItemState>): number {
  return playerTier(playedCoreLevels(inst, items).flatMap((l) => levelDrills(l, order)), items);
}
/** coreTier's generation as steps to run between frames (ui/idleWork.ts). */
export function coreTierSteps(inst: DrillSettings['instrument'], order: DrillSettings['keyOrder'], items: Record<string, ItemState>): (() => void)[] {
  return playedCoreLevels(inst, items).flatMap((l) => levelWarmSteps(l, order));
}
/**
 * coreTier itself as steps (review 1, S1: on a long history its read is a long task): each played core level generated,
 * then its drills read into the tier, a level a step; `done(tier)` gets exactly coreTier(inst, order, items).
 */
export function* coreTierJob(inst: DrillSettings['instrument'], order: DrillSettings['keyOrder'], items: Record<string, ItemState>, done: (tier: number) => void): Generator<() => void> {
  const acc = playerTierAcc();
  const levels = playedCoreLevels(inst, items);
  let read = 0;
  for (const l of levels) {
    yield* levelWarmSteps(l, order);
    yield () => {
      acc.add(levelDrills(l, order), items);
      read++;
    };
  }
  // review 2 (SF2): a level that failed to read (its step skipped) leaves the tier unknown — never a partial one
  yield () => {
    if (read === levels.length) done(acc.tier());
  };
}
/**
 * The drills screen's tier may be provisional (−1, read later in slices: coreTierJob) only before its plan is ready, on
 * the hub by topic, while the exact tier of the snapshot on screen is not known (review 1, B1): everything that keeps a
 * tier (the matrix, today's plan, the "new exercises" note, a take's grading) runs after that or on another view.
 */
export const provisionalTier = (o: { planReady: boolean; hub: boolean; keyView: boolean; known: boolean }): boolean => !o.planReady && o.hub && !o.keyView && !o.known;
/** The matrix tier: the measured tier or the level test's, the higher; before any measured take also the course answers. */
export function matrixTierOf(settings: Pick<Settings, 'courseStart'>, ds: DrillSettings, items: Record<string, ItemState>, starts: Starts): number {
  return matrixTierFrom(coreTier(ds.instrument, ds.keyOrder, items), settings, ds, starts);
}
/** matrixTierOf from a measured tier already read (−1: none; the drills screen and its warm-up read it in slices). Owner
 *  2026-12-22: a measured tier never replaces a higher placement. */
export function matrixTierFrom(measured: number, settings: Pick<Settings, 'courseStart'>, ds: Pick<DrillSettings, 'instrument'>, starts: Starts): number {
  return measured >= 0 ? Math.max(measured, placedTierOf(ds, starts)) : priorTier(settings, ds, starts);
}
/** The tier the level test gives the matrix: a start past the first levels (at least T2; else the hardest tier the starts
 *  place, startsTierOf), or Technique's placed level; 0 without a placement. */
function placedTierOf(ds: Pick<DrillSettings, 'instrument'>, starts0: Starts): number {
  const starts = Object.values(starts0).map((x) => x ?? 1);
  const inst = matrixInst(ds.instrument);
  const area = inst ? (progressStores().axis?.placedTier(courseOfInstrument(inst), 'technique') ?? 0) : 0;
  return Math.max(starts.some((x) => x > 1) ? Math.max(2, startsTierOf(starts0)) : 0, area);
}

/** SPEC-PRACTICE-BY-SUBAREA §3.3 (B3): the piano's key-session gate per sub-area (courseProgress keySubGates, never
 *  under the placement); undefined off the piano (the guitar and the bass keep the tier rule). */
export const pianoGatesOf = (settings: Pick<Settings, 'courseStart'>, ds: DrillSettings, items: Record<string, ItemState>, _starts: Starts, now?: number) =>
  profileOf(matrixInst(ds.instrument)).keySession?.bySubArea && matrixInst(ds.instrument) ? keySubGates(items, selfTier(settings, ds), now) : undefined;

/** The course self-report's tier (new T0, "a bit" T2, "well" T4): what a sub-area with no level and no placement of its own
 *  is gated at (practice/subGate.ts subGatesFrom `placed`). */
export function selfTier(settings: Pick<Settings, 'courseStart'>, ds: Pick<DrillSettings, 'instrument'>): number {
  const report = (settings.courseStart as Record<string, { report?: string } | undefined> | undefined)?.[storedCourse(ds.instrument)]?.report;
  return report === 'well' ? 4 : report === 'bit' ? 2 : 0;
}
/**
 * SPEC-KEY-SESSION-2 §4.1: the starting tier before any measured take — the course self-report (selfTier) or the level
 * test (placedTierOf), the higher.
 * Owner 2026-12-20: the placement is not capped at 4 — it is the matrix's tier prior only; the sub-area gates read the
 * placed level of each sub-area (AreaRow.placedSubs), never this one number.
 */
export function priorTier(settings: Pick<Settings, 'courseStart'>, ds: Pick<DrillSettings, 'instrument'>, starts0: Starts): number {
  // SPEC-LEVEL-TEST §5.2: the starts through drillStartOf (the caller's `starts`)
  return Math.max(selfTier(settings, ds), placedTierOf(ds, starts0));
}

/** The key of the week for an instrument and a tab: picked once a week (by `pick`) and kept on this device. */
export function keptWeekKey(group: string, instrument: string, pick: () => number | null, now: number | string = Date.now()): number | null {
  const tag = `${weekOf(now)}|${instrument}`;
  const k = `toneturn.weekKey.${group}`;
  const kept = lsGet(k);
  if (kept?.startsWith(tag + '|')) return Number(kept.split('|')[2]);
  const r = pick();
  if (r !== null) lsSet(k, `${tag}|${r}`);
  return r;
}
/** This week's key if already picked (cheap: no matrix), for labels. */
export function weekKeyIfKept(group: string, instrument: string, now: number | string = Date.now()): number | null {
  const kept = lsGet(`toneturn.weekKey.${group}`);
  const tag = `${weekOf(now)}|${instrument}`;
  return kept?.startsWith(tag + '|') ? Number(kept.split('|')[2]) : null;
}

/**
 * D3: the key of the week as one value — its row group (major, or a harmonic-minor row from T2: the groups alternate
 * week by week, todayPlan.weekGroupFor) and its root. The group is kept per week and instrument beside the key.
 */
export interface WeekKey {
  root: number;
  group: MatrixGroup;
}
const WG_KEY = 'toneturn.weekGroup';
/** The week's group, picked once a week (by `pick`) and kept on this device. */
export function keptWeekGroup(instrument: string, pick: () => MatrixGroup, now: number | string = Date.now()): MatrixGroup {
  const tag = `${weekOf(now)}|${instrument}`;
  const kept = lsGet(WG_KEY);
  if (kept?.startsWith(tag + '|')) return kept.split('|')[2] === 'minor' ? 'minor' : 'major';
  const g = pick();
  lsSet(WG_KEY, `${tag}|${g}`);
  return g;
}
/** This week's key with its group if already picked (cheap: no matrix), for labels and Improvise. */
export function dayKeyIfKept(instrument: string, now: number | string = Date.now()): WeekKey | null {
  const tag = `${weekOf(now)}|${instrument}`;
  const kept = lsGet(WG_KEY);
  const group: MatrixGroup = kept?.startsWith(tag + '|') && kept.split('|')[2] === 'minor' ? 'minor' : 'major';
  const root = weekKeyIfKept(group, instrument, now);
  return root === null ? null : { root, group };
}
/**
 * The major key Improvise and the rotation play in for a week key: the key itself, or a minor week key's relative major
 * (the same signature: C minor's week improvises on E♭ major's sheet).
 */
export const improvRootOf = (k: WeekKey): number => (k.group === 'minor' ? (k.root + 3) % 12 : k.root);

/**
 * The key of the week, picking it from the matrix when this week has none kept yet (Improvise used to fall back to C).
 * Builds the matrix only then; null off the piano / guitar / bass or with nothing open.
 */
export function ensureDayKey(settings: Pick<Settings, 'courseStart'> & Partial<Pick<Settings, 'lickBook' | 'styleFocus' | 'drills'>>, ds: DrillSettings, items: Record<string, ItemState>, day: string, starts: Starts): WeekKey | null {
  const inst = matrixInst(ds.instrument);
  if (!inst) return null;
  const kept = dayKeyIfKept(inst, `${day}T12:00:00`);
  if (kept) return kept;
  const cells = keyMatrix(families(inst), matrixTierOf(settings, ds, items, starts), items, { jazz: inJazz(settings, courseOfInstrument(inst)), day, instrument: inst, ...(profileOf(inst).keySession?.bySubArea ? { licks: lickPool(items, settings.lickBook), gates: pianoGatesOf(settings, ds, items, starts) } : {}), tracks: planRecordOf(settings, courseOfInstrument(inst)) });
  const order = keysInOrder(ds.keyOrder, false);
  const group = keptWeekGroup(inst, () => weekGroupFor(cells, weekOf(`${day}T12:00:00`)), `${day}T12:00:00`);
  const root = keptWeekKey(group, inst, () => weekKeyFromMatrix(cells, group, order, profileOf(inst).keySession?.bySubArea ? keyPreferOf(items, group === 'minor') : undefined), `${day}T12:00:00`);
  return root === null ? null : { root, group };
}

/**
 * SPEC-DAILY-WORKOUT §5: "+N new exercises opened" when the tier rises — the last seen tier and cell count are kept per
 * instrument; a rise records the gain, shown for 3 days. Returns the gain to show today (0: none).
 */
const SEEN_KEY = 'toneturn.matrixSeen';
export function noteMatrixSeen(instrument: string, tier: number, n: number, day: string): number {
  let all: Record<string, { tier: number; n: number; gained?: number; day?: string }> = {};
  try {
    all = JSON.parse(lsGet(SEEN_KEY) ?? '{}') ?? {};
  } catch {
    all = {};
  }
  const prev = all[instrument] ?? null;
  const gained = openedByTier(prev, tier, n);
  if (!prev || gained > 0 || tier !== prev.tier || n !== prev.n) {
    all[instrument] = gained > 0 ? { tier, n, gained, day } : { ...(prev ?? {}), tier, n };
    lsSet(SEEN_KEY, JSON.stringify(all));
  }
  lsSet(SEEN_LAST, instrument);
  return gainedShown(all[instrument], day);
}
const SEEN_LAST = 'toneturn.matrixSeenLast';
const gainedShown = (cur: { gained?: number; day?: string } | undefined, day: string): number => {
  if (!cur) return 0;
  const age = cur.day ? Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${cur.day}T12:00:00Z`)) / 86400000) : 99;
  return cur.gained && age >= 0 && age < 3 ? cur.gained : 0;
};
/**
 * §5 on the Progress page: the "+N new exercises opened" kept by the technique screen (read only — no matrix), for
 * `instrument` or the last instrument whose matrix was seen. 0: none to show.
 */
export function matrixGained(day: string, instrument?: string): number {
  try {
    const all = JSON.parse(lsGet(SEEN_KEY) ?? '{}') ?? {};
    const inst = instrument ?? lsGet(SEEN_LAST);
    return inst ? gainedShown(all[inst], day) : 0;
  } catch {
    return 0;
  }
}

const PLAN_KEY = 'toneturn.todayKeys';
type Kept = FrozenPlan & { view: MatrixView; /** The instrument the plan was built for (phase 7: guitar and bass have their own ladders). */ inst?: string };
const readKept = (): Kept | null => {
  try {
    const raw = lsGet(PLAN_KEY);
    return raw ? (JSON.parse(raw) as Kept) : null;
  } catch {
    return null;
  }
};
/** Today's frozen plan (its cells, items and resume point) if built today — cheap, for counting takes from anywhere. */
export function keptPlan(day: string): Kept | null {
  const k = readKept();
  return k && k.day === day ? k : null;
}
/** Where today's run reached (the coach's step): the next run resumes at that cell. */
export function setPlanAt(day: string, at: number) {
  const k = keptPlan(day);
  if (k && at > k.at) lsSet(PLAN_KEY, JSON.stringify({ ...k, at }));
}

export interface TodayTech {
  plan: PlanCell[];
  weekRoot: number | null;
  /** The key of the week's rows (major, or a harmonic-minor row). */
  weekGroup?: MatrixGroup;
  /** The coach's step to resume at. */
  at: number;
  minutes: number;
  /** Owner 2026-12-23: the exercises the block goes on to when the plan is played with time left (other exercises than the
   *  plan's, in the plan's own order of need): planFamily's reserve. */
  reserve?: PlanCell[];
}

/** The instruments whose technique block runs the key × exercise matrix (phase 7: guitar and bass too; drums have no keys). */
export const matrixInst = (instrument?: string): LadderInst | null => ladderStored(instrument ?? BOUNDARY_DEFAULTS.instrumentDefault);

/**
 * What the workout's technique block runs in a course (one today, BUILD-PLAN phase 2 + 7): on the piano, the guitar and
 * the bass today's matrix cells under the coach (the same plan as the technique screen's "part of today's workout");
 * on the drums (no keys) the opened levels' drills — grooves, fills and trading are the drums' other share.
 */
export function techBlockRuns(course: string | undefined, instrument: string | undefined): 'matrix' | 'drills' {
  const byCourse = ladderStored(courseStored(course));
  return byCourse && matrixInst(instrument) === byCourse ? 'matrix' : 'drills';
}

/**
 * Today's technique cells on the piano, guitar or bass (null on drums: no keys — their technique block keeps the opened
 * levels' drills). Kept for the day; built again when the block's minutes, the view or the instrument change. `cells`:
 * the matrix when the caller has it.
 */
/** The notes of each of a matrix cell's items, both hands counted twice (what "the basic form" means, practice/planStep.ts). */
const specLoads = (cell: MatrixCell): number[] => cell.level.specs.map((_, k) => Math.min(Infinity, ...specDrills(cell.level, k, 'fifths-up').map((d) => d.notes.length * ((d.spec as { hands?: string }).hands === 'RL' ? 2 : 1))));
export const cellLoad = (cell: MatrixCell | undefined): number => (cell ? Math.min(...specLoads(cell)) : Infinity);
/** A cell in its basic or full form: the level with its lightest / heaviest item only (the first of equals: the teaching order). */
export function formCell(cell: MatrixCell, form: StepForm | undefined): MatrixCell {
  if (!form || cell.level.specs.length < 2) return cell;
  const ls = specLoads(cell);
  const want = form === 'basic' ? Math.min(...ls) : Math.max(...ls);
  return { ...cell, level: { ...cell.level, specs: [cell.level.specs[ls.indexOf(want)]] } };
}
/** The piano's gates as the plan reads them: a sub-area on a harder step opens one level higher (practice/planStep.ts). */
export function planGatesOf(settings: Pick<Settings, 'courseStart'>, ds: DrillSettings, items: Record<string, ItemState>, starts: Starts, tier: number, steps: Readonly<Record<string, -1 | 1>>, now?: number): SubGates | undefined {
  const g = pianoGatesOf(settings, ds, items, starts, now);
  return g ? raisedGates(g, Object.keys(steps).filter((u) => steps[u] > 0).filter(isPianoSub), tier) : undefined;
}
/** The top level of a sub-area's window at its gate (another unit: no top). */
export const windowTop = (gates: SubGates | undefined, unit: string, tier: number): number => (gates && isPianoSub(unit) ? (subWindow(unit, gateOf(gates, unit, tier))?.hi ?? Infinity) : Infinity);
/** Today's technique plan's cells on a "Too hard" / "Too easy" step: the held ones left out, the others in their form. */
function steppedMatrix(cells: readonly MatrixCell[], settings: Partial<Pick<Settings, 'planStep'>>, items: Record<string, ItemState>, crs: ReturnType<typeof courseOfInstrument>, day: string, gatesNow: () => { gates: SubGates | undefined; tier: number }): MatrixCell[] {
  const steps = activeSteps(settings.planStep, crs, items, Date.parse(`${day}T23:59:59Z`));
  if (!Object.keys(steps).length) return [...cells];
  const by = new Map(cells.map((c) => [cellKey(c), c]));
  const cands = cells.filter((c) => !c.outKey).map((c) => {
    const id = c.rung.slice(c.rung.indexOf(':') + 1);
    return { id: cellKey(c), unit: subOf(id) ?? areaOf(crs, String((c.level.specs[0] as { family?: string } | undefined)?.family ?? ''), id) ?? '', tier: contentTier(id) ?? 0, open: c.need.s < 2 && !c.need.cool, rung: c.rung };
  });
  const { gates, tier } = gatesNow();
  const { held, form } = heldBy(cands, steps, (k) => cellLoad(by.get(k)), (u) => windowTop(gates, u, tier));
  return cells.filter((c) => !held.has(cellKey(c))).map((c) => formCell(c, form.get(cellKey(c))));
}
export function todayTech(a: { settings: Pick<Settings, 'courseStart'> & Partial<Pick<Settings, 'lickBook' | 'styleFocus' | 'drills' | 'planStep'>>; starts: Starts; ds: DrillSettings; items: Record<string, ItemState>; minutes: number; day: string; cells?: MatrixCell[] }): TodayTech | null {
  const inst = matrixInst(a.ds.instrument);
  if (!inst || a.minutes <= 0) return null;
  const view = readMatrixView();
  // SPEC-STYLE-FOCUS §4–5: block H by the course's focus (60/30/10 in the plan's style slice)
  const crs = courseOfInstrument(inst);
  const cells = steppedMatrix(a.cells ?? keyMatrix(families(inst), matrixTierOf(a.settings, a.ds, a.items, a.starts), a.items, { jazz: inJazz(a.settings, crs), day: a.day, instrument: inst, ...(profileOf(inst).keySession?.bySubArea ? { licks: lickPool(a.items, a.settings.lickBook), gates: pianoGatesOf(a.settings, a.ds, a.items, a.starts) } : {}), tracks: planRecordOf(a.settings, crs) }), a.settings, a.items, crs, a.day, () => ({ gates: pianoGatesOf(a.settings, a.ds, a.items, a.starts), tier: matrixTierOf(a.settings, a.ds, a.items, a.starts) }));
  // D3: the key of the week — a major or (T2+, alternating weeks) a harmonic-minor row
  const group: MatrixGroup = keptWeekGroup(inst, () => weekGroupFor(cells, weekOf(`${a.day}T12:00:00`)), `${a.day}T12:00:00`);
  const order = keysInOrder(a.ds.keyOrder, false);
  const weekRoot = keptWeekKey(group, inst, () => weekKeyFromMatrix(cells, group, order, profileOf(inst).keySession?.bySubArea ? keyPreferOf(a.items, group === 'minor') : undefined), `${a.day}T12:00:00`);
  const kept = keptPlan(a.day);
  const sameInst = !!kept && (kept.inst ?? 'piano') === inst;
  const keptCells = kept && sameInst ? thawPlan(kept, cells) : [];
  // owner 2026-12-23: what the block goes on to after the plan — the same planner asked for twice the minutes, less the exercises
  // the plan holds (an exercise in another key is the same exercise)
  const focusNow = weightedFocus(a.settings, storedCourse(inst), a.day);
  const reserveOf = (plan: PlanCell[]): PlanCell[] => {
    const own = new Set(plan.map((p) => p.cell.rung));
    const seen = new Set<string>();
    return todayTechPlan(cells, { minutes: a.minutes * 2, weekRoot, weekGroup: group, view, keyOrder: order, focus: focusNow, day: a.day }).filter((p) => !own.has(p.cell.rung) && !seen.has(p.cell.rung) && !!seen.add(p.cell.rung));
  };
  if (kept && sameInst && kept.minutes === a.minutes && kept.view === view && keptCells.length) return { plan: keptCells, weekRoot, weekGroup: group, at: Math.min(kept.at, keptCells.length - 1), minutes: a.minutes, reserve: reserveOf(keptCells) };
  // …drawn by THE weights (styleWeight via weightedFocus: the rest by taste, liked ×2 / declined ×0.4)
  const fresh = todayTechPlan(cells, { minutes: a.minutes, weekRoot, weekGroup: group, view, keyOrder: order, focus: focusNow, day: a.day });
  // Never lose progress: "+2 min" (or a new view) keeps today's plan and the cell the run reached — the kept cells stay
  // (a new view re-orders only the cells not reached yet) and the fresh plan fills the rest.
  const at = kept && keptCells.length ? Math.min(kept.at, keptCells.length - 1) : 0;
  const plan = kept && keptCells.length ? resizePlan(keptCells, fresh, a.minutes, at, kept.view === view) : fresh;
  lsSet(PLAN_KEY, JSON.stringify({ ...freezePlan(plan, a.day, a.minutes), at, view, inst } satisfies Kept));
  return { plan, weekRoot, weekGroup: group, at, minutes: a.minutes, reserve: reserveOf(plan) };
}

/**
 * Phase 8 (D5): the matrix for the Progress page's measured time and projection — the same build as the key screen
 * (tier, jazz, the lick pool's block G on the piano, the focus's block H). Null off the piano / guitar / bass.
 */
export function projectionInput(settings: Pick<Settings, 'courseStart'> & Partial<Pick<Settings, 'lickBook' | 'styleFocus' | 'drills'>>, ds: DrillSettings, items: Record<string, ItemState>, starts: Starts, /** The plan's steps still on (the workout's run reads the cells the plan chose). */ steps: Readonly<Record<string, -1 | 1>> = {}): { cells: MatrixCell[]; items: Record<string, ItemState>; weekRoot: number | null; weekGroup?: MatrixGroup } | null {
  const inst = matrixInst(ds.instrument);
  if (!inst) return null;
  const tier = matrixTierOf(settings, ds, items, starts);
  const cells = keyMatrix(families(inst), tier, items, { jazz: inJazz(settings, courseOfInstrument(inst)), instrument: inst, ...(profileOf(inst).keySession?.bySubArea ? { licks: lickPool(items, settings.lickBook), gates: planGatesOf(settings, ds, items, starts, tier, steps) } : {}), tracks: planRecordOf(settings, courseOfInstrument(inst)) });
  const wk = dayKeyIfKept(inst);
  return { cells, items, weekRoot: wk?.root ?? null, ...(wk ? { weekGroup: wk.group } : {}) };
}
