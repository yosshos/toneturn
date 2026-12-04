// Drills perf (cold open, 2026-12-04): right after the app starts, in idle time, generate what the drills hub of the
// active instrument course will ask for — the core levels that set the technique tier, the played levels of the hub's
// cards in screen order, then the key matrix's shape at the player's tier — so the first open of Drills finds it built.
// Small steps between frames (idleWork.ts): the app never blocks on it. Loaded on demand (App imports it lazily).

import type { Settings } from '../storage/progress';
import { bassTuningOf } from '../storage/progress';
import type { Starts } from '../storage/testRows';
import type { ItemState } from '../engine/drills/types';
import { families, itemKinds, levelPlayed, levelWarmSteps, shownFamilies } from '../engine/drills/plan';
import { matrixShapeSteps } from '../engine/drills/keyMatrix';
import { lickPool } from '../engine/vocab';
import { focusOf } from '../engine/styleFocus';
import { courseOfInstrument } from '../engine/channelPlan';
import { drumMicOf } from '../engine/drumKit';
import { coreTierSteps, matrixInst, matrixTierOf } from './todayTech';
import { drillSettingsOf } from './drillSettings';
import { drillAreaOf, drillAreaOrder } from './drillAreas';
import { runSliced, type IdleJob, type Step } from './idleWork';
import { familyDirect, familyDirectWarm } from './hubCards';

const INSTRUMENT_COURSES = ['keys', 'guitar', 'bass', 'drums'];

/** The warm-up's steps (exported for the tests); none outside an instrument course. */
export function* drillWarmSteps(settings: Settings, items: Record<string, ItemState>, starts: Starts): Generator<Step> {
  if (!INSTRUMENT_COURSES.includes(settings.activeCourse ?? '')) return;
  const ds = drillSettingsOf(settings);
  const inst = ds.instrument ?? 'piano';
  yield* coreTierSteps(inst, ds.keyOrder, items);
  // the hub's cards, in the order they show (the families' played levels)
  const fams = shownFamilies({ ...ds, bassTuning: bassTuningOf(settings), drumMic: inst === 'drums' && drumMicOf(settings.drumKit) });
  const kinds = itemKinds(items);
  for (const area of drillAreaOrder(ds.instrument))
    for (const f of fams.filter((x) => drillAreaOf(ds.instrument, x.id) === area)) {
      // the card's "starts practice" test (its first drill), then its played levels
      if (!familyDirectWarm(f, ds)) yield () => void familyDirect(f, ds);
      for (const l of f.levels.filter((x) => levelPlayed(x, kinds))) yield* levelWarmSteps(l, ds.keyOrder);
    }
  // the key matrix's shape at the player's tier, with the hub's options
  const mi = matrixInst(ds.instrument);
  if (!mi) return;
  let tier = 0;
  yield () => void (tier = matrixTierOf(settings, ds, items, starts));
  yield* matrixShapeSteps(families(mi), tier, { jazz: ds.emphasis === 'jazz', instrument: mi, ...(mi === 'piano' ? { licks: lickPool(items, settings.lickBook) } : {}), focus: focusOf(settings, courseOfInstrument(ds.instrument)) });
}

/** Start the warm-up in idle time; cancel it with the returned job. */
export function warmDrills(settings: Settings, items: Record<string, ItemState>, starts: Starts): IdleJob {
  return runSliced(drillWarmSteps(settings, items, starts));
}
