// The drills hub's family cards (Drills.tsx Hub): each card's numbers — its tempo level, its key strip, the level it is
// on and a pip per level done. Drills perf (2026-12-04): read once per item snapshot; the cheap parts (tempo level, key
// strip) for every card at once, the level and the pips per card. A card whose levels are generated already (a warm
// session) is read at once; on a cold start its played levels' drills are generated between frames (idleWork.ts), the
// cards in the order they show, each filled in when ready — the screen paints at once and never blocks for long.

import { useEffect, useMemo, useState } from 'react';
import type { DrillSettings, ItemState } from '../engine/drills/types';
import type { FamilyDef, LevelDef } from '../engine/drills/generate';
import type { Starts } from '../storage/testRows';
import { currentLevel, levelDone, levelMaybeDone, levelWarm, levelWarmSteps, passableKinds, withItemsSnapshot } from '../engine/drills/plan';
import { familyLevel } from '../engine/drills/ladder';
import { hubFamilyLevel, specRowOf, type HubInst } from '../engine/drills/offerLevel';
import { matrixInst } from './todayTech';
import { skillKeysByFamily, type KeyCell } from '../engine/analysis/keyMastery';
import { coachable, coachableWarm } from '../engine/drills/coach';
import type { FamilyId } from '../engine/drills/types';
import { FAMILY_LESSON } from '../content/mini/guitar';
import { VL_LEVEL_LESSON } from '../content/mini/voiceLead';
import { ladderInstOf } from '../engine/tuneLadder';
import { reportBackgroundError, runSliced, type Step } from './idleWork';

export interface HubCard {
  /** The family's tempo level (familyLevel). */
  lv: number;
  /** Its 12-key strip (key mastery). */
  cells?: KeyCell[];
  /** The level the hub serves (hubFamilyLevel) and a pip per level done — absent while the card is being read. */
  cur?: LevelDef;
  done?: boolean[];
  /** The card starts practice at once (familyDirect; only when the hub offers it) — absent while the card is being read. */
  direct?: boolean;
}

/** Owner 2026-11-25: a family card starts practice at once when its page would hold nothing beyond the levels: the coach
 *  can run it, and it has no quick lesson, voice-leading lessons, reharm studio or tune ladder of its own. */
export function familyDirect(f: FamilyDef, ds: DrillSettings): boolean {
  // drills perf (cold open): the cheap tests first (coachable generates the family's first drill)
  if (!directMaybe(f, ds)) return false;
  return coachable(f, ds.keyOrder);
}
function directMaybe(f: FamilyDef, ds: DrillSettings): boolean {
  // drums: no coach (the only drill instrument without a key matrix)
  if (!matrixInst(ds.instrument)) return false;
  if (FAMILY_LESSON[f.id]) return false;
  if (Object.keys(VL_LEVEL_LESSON).some((lv) => lv.startsWith(`${f.id}-`))) return false;
  if (f.id === 'k-tune' || f.id === 'g-tune' || f.id === 'b-tune' || ladderInstOf(f.id as FamilyId)) return false;
  return true;
}
/** familyDirect would generate nothing. */
export const familyDirectWarm = (f: FamilyDef, ds: DrillSettings): boolean => !directMaybe(f, ds) || coachableWarm(f, ds.keyOrder);

interface Ctx {
  items: Record<string, ItemState>;
  order: DrillSettings['keyOrder'];
  inst: NonNullable<DrillSettings['instrument']>;
  starts: Starts;
  passable: Set<string>;
  ds: DrillSettings;
  withDirect: boolean;
}

/** The levels of a family that reading its card may generate: those an item of their kinds could have passed (drills
 *  freeze 2026-12-05: any other level is not done without generating it — levelDone's own early exit). */
const readLevels = (f: FamilyDef, c: Ctx): LevelDef[] => f.levels.filter((l) => levelMaybeDone(l, c.passable));
const familyWarm = (f: FamilyDef, c: Ctx): boolean => (!c.withDirect || familyDirectWarm(f, c.ds)) && readLevels(f, c).every((l) => levelWarm(l, c.order));
type LevelPart = Pick<HubCard, 'cur' | 'done' | 'direct'>;
/**
 * A card's level part (`cur`: its hub level when already read). Review 1 (S3): a card that cannot be read (a level that
 * fails to generate) is logged and shows its current level without pips — never '…' for ever.
 */
function levelPart(f: FamilyDef, c: Ctx, cur?: LevelDef | null): LevelPart {
  return withItemsSnapshot(c.items, () => levelPartOf(f, c, cur));
}
function levelPartOf(f: FamilyDef, c: Ctx, cur?: LevelDef | null): LevelPart {
  try {
    return {
      cur: cur ?? hubFamilyLevel(f, c.items, c.order, c.starts[f.id], c.inst),
      done: f.levels.map((l) => levelDone(l, c.items, c.order, c.passable)),
      direct: c.withDirect && familyDirect(f, c.ds),
    };
  } catch (e) {
    reportBackgroundError(`hubCards ${f.id}`, e);
    const safe = <T,>(g: () => T, or: T): T => {
      try {
        return g();
      } catch {
        return or;
      }
    };
    return { cur: safe(() => currentLevel(f, c.items, c.order, c.starts[f.id]), f.levels[0]), done: f.levels.map(() => false), direct: safe(() => c.withDirect && familyDirect(f, c.ds), false) };
  }
}
/** The render reads warm cards for at most this long (a very long history: the rest come in the slices just after). */
const RENDER_BUDGET_MS = 40;
/** The cards' slices (one step is at most one generated drill or one card's numbers) and the re-render spacing. */
const SLICE_MS = 12;
const BUMP_MS = 150;

/**
 * The cards of `shown` (the families on screen, in screen order) for `fams` (the instrument's families). Returns a map
 * by family id; a card's `cur` / `done` / `direct` are absent until its levels are read. `withDirect`: the hub offers cards
 * that start practice at once.
 */
export function useHubCards(fams: FamilyDef[], shown: FamilyDef[], items: Record<string, ItemState>, ds: DrillSettings, inst: HubInst, starts: Starts, drums: boolean, withDirect = false): Map<string, HubCard> {
  const order = ds.keyOrder;
  const startsKey = JSON.stringify(starts);
  // the key strips fade by the day (review 1, N4): a new day reads them again
  const dayKey = new Date().toDateString();
  // the cheap part, every card at once; the context the level parts read
  const base = useMemo(() => {
    const byFam = new Map<string, ItemState[]>();
    for (const s of Object.values(items)) {
      const g = byFam.get(s.family);
      if (g) g.push(s);
      else byFam.set(s.family, [s]);
    }
    const keyCells = drums ? null : skillKeysByFamily(items);
    const ctx: Ctx = { items, order, inst, starts, passable: passableKinds(items), ds, withDirect };
    const cards = new Map<string, HubCard>(fams.map((f) => [f.id, { lv: familyLevel(byFam.get(f.id) ?? [], f.id), cells: keyCells?.get(f.id)?.cells }]));
    return { ctx, cards, done: new Map<string, LevelPart>() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, fams, order, inst, drums, startsKey, withDirect, dayKey]);
  // the level parts already read for this snapshot (a card read once is never read again on a re-render)
  const [tick, setTick] = useState(0);
  const shownIds = shown.map((f) => f.id).join(',');
  // warm cards are read during the render (no flash of empty pips in a warm session), within a time budget
  const t0 = performance.now();
  for (const f of shown) {
    if (base.done.has(f.id)) continue;
    if (performance.now() - t0 > RENDER_BUDGET_MS) break;
    if (familyWarm(f, base.ctx)) base.done.set(f.id, levelPart(f, base.ctx));
  }
  const pending = shown.filter((f) => !base.done.has(f.id));
  const pendingIds = pending.map((f) => f.id).join(',');
  useEffect(() => {
    if (!pending.length) return;
    function* steps(): Generator<Step> {
      for (const f of pending) {
        if (base.done.has(f.id)) continue;
        if (base.ctx.withDirect) yield () => void familyDirect(f, base.ctx.ds);
        for (const l of readLevels(f, base.ctx)) yield* levelWarmSteps(l, base.ctx.order);
        // the offer gate's tonality classes of the level it will look at, one spec a step (drills freeze 2026-12-05: the
        // cadence library's level classed 19 options in one step)
        let first: LevelDef | null = null;
        yield () => void (first = currentLevel(f, base.ctx.items, base.ctx.order, base.ctx.starts[f.id]));
        for (const sp of (first as LevelDef | null)?.specs ?? []) yield () => void specRowOf(f.id, sp);
        // the hub's level (the offer gate may read other families' levels) apart from the pips
        let cur: LevelDef | null = null;
        yield () => void (cur = withItemsSnapshot(base.ctx.items, () => hubFamilyLevel(f, base.ctx.items, base.ctx.order, base.ctx.starts[f.id], base.ctx.inst)));
        yield () => {
          if (!base.done.has(f.id)) base.done.set(f.id, levelPart(f, base.ctx, cur));
          bump();
        };
      }
    }
    // drills freeze (2026-12-05): one re-render per BUMP_MS while the cards come in, not one per card — each re-render
    // of the hub is a full render of the drills screen (51 cards on the owner's piano course: 51 long tasks)
    let timer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      setTick((t) => t + 1);
    };
    const bump = () => void (timer ??= setTimeout(flush, BUMP_MS));
    const job = runSliced(steps(), flush, { urgent: true, sliceMs: SLICE_MS });
    return () => {
      job.cancel();
      if (timer !== null) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, pendingIds, shownIds]);
  return useMemo(() => {
    const out = new Map<string, HubCard>();
    for (const [id, c] of base.cards) out.set(id, { ...c, ...base.done.get(id) });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, tick, shownIds, base.done.size]);
}
