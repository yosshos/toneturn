// What the app's first render of an instrument course reads, built before it in small slices (measured 2026-12-22 on a
// production build: the exercises of every area were generated inside App's first render, one main-thread task of 2.4–5 s,
// the page dead meanwhile). The steps generate the same drills through the same shared caches (plan.ts gen, the exercise
// lists of progressView, the key matrix's shape), so the render that follows finds them; nothing is computed differently.

import type { ItemState } from '../engine/drills/types';
import { DEFAULT_DRILL_SETTINGS } from '../engine/drills/types';
import type { Settings } from '../storage/progress';
import type { Starts } from '../storage/testRows';
import { familyById, families, levelKeys, levelWarmSteps } from '../engine/drills/plan';
import { matrixShapeSteps } from '../engine/drills/keyMatrix';
import { areasOf, LEVEL_HOME } from '../engine/areaMap';
import { familyExercises } from '../engine/progressView';
import { lineLicksSteps } from '../engine/licks';
import { lickPool } from '../engine/vocab';
import { inJazz, planRecordOf } from '../engine/trackRecord';
import { courseOfInstrument } from '../engine/channelPlan';
import type { CourseId } from '../engine/courses';
import { atInstrument } from '../engine/answerMode';
import { coreTierJob, matrixInst, matrixTierOf, pianoGatesOf, priorTier } from './todayTech';
import { drillSettingsOf } from './drillSettings';
import { reportBackgroundError, type Step } from './idleWork';

/** The exercise lists of a course's areas (progressView instrumentExercises) and the levels of its played items, a drill a step. */
export function* exerciseSteps(course: CourseId, items: Record<string, ItemState>): Generator<Step> {
  const order = DEFAULT_DRILL_SETTINGS.keyOrder;
  const fams = new Set<string>(areasOf(course).flatMap((a) => a.families as readonly string[]));
  for (const [lv, home] of Object.entries(LEVEL_HOME)) if (fams.has(home) && !lv.startsWith('vocal:')) fams.add(lv.replace(/-\d+$/, ''));
  for (const f of fams) {
    for (const lv of familyById(f as never)?.levels ?? []) {
      const k = levelKeys(lv, order)[0];
      if (k !== undefined) yield* levelWarmSteps({ ...lv, keys: [k] }, order);
    }
    yield () => void familyExercises(f);
  }
  // the levels a played item is looked for in: its family's, in its key
  for (const tag of new Set(Object.values(items).filter((st) => st && fams.has(String(st.family))).map((st) => `${st.family}|${(((st.key ?? 0) % 12) + 12) % 12}`))) {
    const [f, k] = tag.split('|');
    for (const lv of familyById(f as never)?.levels ?? []) if (levelKeys(lv, order).some((x) => ((x % 12) + 12) % 12 === Number(k))) yield* levelWarmSteps({ ...lv, keys: [Number(k)] }, order);
  }
}

/** The key matrix's shape at the player's tier (the daily plan and the drills hub read it); `measured`: the tier when it was
 *  read already (-1: none measured). */
export function* matrixSteps(settings: Settings, items: Record<string, ItemState>, starts: Starts, measured: number | null): Generator<Step> {
  const ds = drillSettingsOf(settings);
  const mi = matrixInst(ds.instrument);
  if (!mi) return;
  const course = courseOfInstrument(ds.instrument);
  let tier = 0;
  // (a tier job that could not read every level leaves it to matrixTierOf itself)
  yield () => void (tier = measured === null ? matrixTierOf(settings, ds, items, starts) : measured >= 0 ? measured : priorTier(settings, ds, starts));
  let licks: ReturnType<typeof lickPool> = [];
  if (mi === 'piano') {
    yield* lineLicksSteps();
    yield () => void (licks = lickPool(items, settings.lickBook));
  }
  yield* matrixShapeSteps(families(mi), tier, { jazz: inJazz(settings, course), instrument: mi, ...(mi === 'piano' ? { licks, gates: pianoGatesOf(settings, ds, items, starts) } : {}), tracks: planRecordOf(settings, course) });
}

/** Everything the first render reads for the active instrument course; none outside one. */
export function* bootSteps(settings: Settings, items: Record<string, ItemState>, starts: Starts): Generator<Step> {
  if (!atInstrument(settings)) return;
  const ds = drillSettingsOf(settings);
  yield* exerciseSteps(settings.activeCourse as CourseId, items);
  let measured: number | null = null;
  yield* coreTierJob(ds.instrument, ds.keyOrder, items, (t) => void (measured = t));
  yield* matrixSteps(settings, items, starts, measured);
}

/** A slice of the start: long enough to spend most of the time on the work, short enough to paint and take a tap between. */
const BOOT_SLICE_MS = 40;

/** Run the steps, giving the page back between slices. Never rejects: a failed step is reported and left to the render. */
export async function runBoot(steps: Iterable<Step>, pause: () => Promise<void> = () => new Promise((r) => setTimeout(r, 0))): Promise<void> {
  const it = steps[Symbol.iterator]();
  let t0 = performance.now();
  for (;;) {
    try {
      const r = it.next();
      if (r.done) return;
      r.value();
    } catch (e) {
      reportBackgroundError('bootWarm', e);
    }
    if (performance.now() - t0 >= BOOT_SLICE_MS) {
      await pause();
      t0 = performance.now();
    }
  }
}
