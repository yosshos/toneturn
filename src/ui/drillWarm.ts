// Drills perf (cold open, 2026-12-04): right after the app starts, in idle time, generate what the drills hub of the
// active instrument course will ask for — the core levels that set the technique tier, the played levels of the hub's
// cards in screen order, then the key matrix's shape at the player's tier — so the first open of Drills finds it built.
// Small steps between frames (idleWork.ts): the app never blocks on it. Loaded on demand (App imports it lazily).

import type { Settings } from '../storage/progress';
import { bassTuningOf } from '../storage/progress';
import type { Starts } from '../storage/testRows';
import type { ItemState } from '../engine/drills/types';
import { families, levelMaybeDone, levelWarmSteps, passableKinds, shownFamilies } from '../engine/drills/plan';
import { matrixShapeSteps } from '../engine/drills/keyMatrix';
import { lickPool } from '../engine/vocab';
import { lineLicksSteps } from '../engine/licks';
import { inJazz, planRecordOf } from '../engine/trackRecord';
import { courseOfInstrument } from '../engine/channelPlan';
import { drumMicOf } from '../engine/drumKit';
import { coreTierJob, matrixInst, matrixTierOf, pianoGatesOf, priorTier } from './todayTech';
import { drillSettingsOf } from './drillSettings';
import { drillAreaOf, drillAreaOrder } from './drillAreas';
import { runSliced, type IdleJob, type Step } from './idleWork';
import { familyDirect, familyDirectWarm } from './hubCards';
import { ensureKeyIndex, keyIndexKey } from './keyIndexStore';

/** The warm-up's steps (exported for the tests); none outside an instrument course. */
export function* drillWarmSteps(settings: Settings, items: Record<string, ItemState>, starts: Starts): Generator<Step> {
  const ds = drillSettingsOf(settings);
  // only in the drill instrument's own course
  if (settings.activeCourse !== courseOfInstrument(ds.instrument)) return;
  // the tier, level by level (review 1, S1: never one long read)
  let measured: number | null = null;
  yield* coreTierJob(ds.instrument, ds.keyOrder, items, (t) => void (measured = t));
  // the hub's cards, in the order they show (the families' played levels); the families list in a step of its own (with
  // the piano's "microphone only" it reads every piano level)
  let fams: ReturnType<typeof shownFamilies> = [];
  yield () => void (fams = shownFamilies({ ...ds, bassTuning: bassTuningOf(settings), drumMic: !matrixInst(ds.instrument) && drumMicOf(settings.drumKit) }));
  // the levels the cards read (hubCards.ts: those an item could have passed)
  const passable = passableKinds(items);
  for (const area of drillAreaOrder(ds.instrument))
    for (const f of fams.filter((x) => drillAreaOf(ds.instrument, x.id) === area)) {
      // the card's "starts practice" test (its first drill), then its played levels
      if (!familyDirectWarm(f, ds)) yield () => void familyDirect(f, ds);
      for (const l of f.levels.filter((x) => levelMaybeDone(x, passable))) yield* levelWarmSteps(l, ds.keyOrder);
    }
  // the key matrix's shape at the player's tier, with the hub's options
  const mi = matrixInst(ds.instrument);
  if (!mi) return;
  // matrixTierOf, from the tier read above; the lick pool in a step of its own
  let tier = 0;
  // (a tier job that could not read every level leaves it to matrixTierOf itself)
  yield () => void (tier = measured === null ? matrixTierOf(settings, ds, items, starts) : measured >= 0 ? measured : priorTier(settings, ds, starts));
  let licks: ReturnType<typeof lickPool> = [];
  if (mi === 'piano') {
    yield* lineLicksSteps();
    yield () => void (licks = lickPool(items, settings.lickBook));
  }
  yield* matrixShapeSteps(families(mi), tier, { jazz: inJazz(settings, courseOfInstrument(ds.instrument)), instrument: mi, ...(mi === 'piano' ? { licks, gates: pianoGatesOf(settings, ds, items, starts) } : {}), tracks: planRecordOf(settings, courseOfInstrument(ds.instrument)) });
}

/**
 * Start the warm-up in idle time; cancel it with the returned job. Then (L-024 follow-up, 2026-12-09) the key index of
 * By key, still in idle time: read from the device's save, else built and saved (keyIndexStore.ts); that job is shared
 * and outlives this one, so Drills finds it done or joins it where it stands.
 */
export function warmDrills(settings: Settings, items: Record<string, ItemState>, starts: Starts): IdleJob {
  return runSliced(drillWarmSteps(settings, items, starts), () => warmKeyIndex(settings));
}

/** The key index of the active instrument course, in idle time (nothing for drums or outside an instrument course). */
export function warmKeyIndex(settings: Settings): void {
  const ds = drillSettingsOf(settings);
  if (settings.activeCourse !== courseOfInstrument(ds.instrument)) return;
  const bassTuning = bassTuningOf(settings);
  const key = keyIndexKey(ds, bassTuning);
  if (key) ensureKeyIndex(key, { fams: () => shownFamilies({ ...ds, bassTuning }), order: ds.keyOrder });
}
