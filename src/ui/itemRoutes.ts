// Where an item page opens from a path step (docs/SPEC-PATH-TODAY-PRACTICE.md §3.1, §3.3): a technique step opens the
// key page with its rung lit — in the key of the week when the level has it (the step = opening that cell) — and a lick
// step opens the page of its level's first lick not yet in all 12 keys.

import type { DrillSettings, ItemState } from '../engine/drills/types';
import type { FacetGroup } from '../engine/drills/keyFacet';
import { levelPageKey, type KeyIndex } from '../engine/drills/keyIndex';
import { levelKeys, shownFamilies } from '../engine/drills/plan';
import { LICKS } from '../engine/licks';
import { lickLadder } from '../engine/statusLadder';
import type { Settings } from '../storage/progress';
import { lickInstrumentOf } from './lickInstrument';
import { dayKeyIfKept } from './todayTech';
import { weekKeyForLevel } from '../engine/drills/todayPlan';
import { keyIndexKey, keyIndexState } from './keyIndexStore';
import { profileOf } from '../engine/registry/owner';

/** The index the app's one shared job holds (keyIndexStore.ts: idle build, device save), or null while it is not there. */
const sharedIndex = (ds: DrillSettings, bassTuning?: string | null): KeyIndex | null => {
  const k = keyIndexKey(ds, bassTuning);
  return k ? (keyIndexState(k)?.idx ?? null) : null;
};
const onPage = (idx: KeyIndex, root: number, levelId: string): FacetGroup | null => {
  const pages = idx.pages[root];
  for (const g of Object.keys(pages) as FacetGroup[]) if (Object.values(pages[g]).some((es) => (es ?? []).some((e) => e.level.id === levelId))) return g;
  return null;
};

const instOf = (ds: DrillSettings) => ds.instrument ?? 'piano';
/** An instrument with no pitched part (a kit) has no key pages. */
const hasKeyPages = (ds: DrillSettings) => profileOf(instOf(ds)).range !== null;

/** The key whose page shows a technique level's rung (the week's key first), or null (no key page: drums, key-free levels). A click (a
 *  path step, an assignment) needs it now: with no shared index yet it is read from the level's own items (levelPageKey), never from
 *  an index built on the spot (20 s of a frozen page on a cold device, 2026-12-23). */
export function rungKeyOf(levelId: string, ds: DrillSettings, now: number | string = Date.now(), bassTuning?: string | null): number | null {
  if (!hasKeyPages(ds)) return null;
  return rungKeyIn(sharedIndex(ds, bassTuning), levelId, ds, now, bassTuning);
}

/**
 * The same for a screen that is drawing: only the shared job's index, never a build on the render's thread. `undefined`
 * while the index is not there yet (the caller subscribes to keyIndexStore and asks again); null = no key page.
 */
export function rungKeyIfBuilt(levelId: string, ds: DrillSettings, bassTuning?: string | null, now: number | string = Date.now()): number | null | undefined {
  if (!hasKeyPages(ds)) return null;
  const idx = sharedIndex(ds, bassTuning);
  return idx ? rungKeyIn(idx, levelId, ds, now, bassTuning) : undefined;
}

function rungKeyIn(idx: KeyIndex | null, levelId: string, ds: DrillSettings, now: number | string, bassTuning?: string | null): number | null {
  const inst = instOf(ds);
  const fam = shownFamilies({ ...ds, bassTuning: bassTuning ?? undefined }).find((f) => f.levels.some((l) => l.id === levelId));
  const lv = fam?.levels.find((l) => l.id === levelId);
  if (!fam || !lv) return null;
  const keys = levelKeys(lv, ds.keyOrder).map((k) => ((k % 12) + 12) % 12);
  // D3: the week's key (major or a minor row) as this level's key — the same key the path step's run leads with
  const week = weekKeyForLevel(dayKeyIfKept(inst, now), lv.keys === 'minor');
  const order = week !== null && keys.includes(week) ? [week, ...keys.filter((k) => k !== week)] : keys;
  return idx ? (order.find((k) => onPage(idx, k, levelId)) ?? null) : levelPageKey(fam, lv, ds.keyOrder, order);
}

/** A lick step's full practice: its level's first library lick not yet closed in all 12 keys (else the level's first). */
export function stepLickOf(level: number, s: Pick<Settings, 'activeCourse' | 'instrument'>, items: Record<string, ItemState>): string | null {
  const inst = lickInstrumentOf(s);
  const lv = LICKS.filter((l) => l.level === level);
  return (lv.find((l) => !lickLadder(l, inst, items).lit.includes('keys12')) ?? lv[0])?.id ?? null;
}
