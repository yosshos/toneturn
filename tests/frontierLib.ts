// The frontier harness (owner 2026-12-20, docs/AUDIT-AREA-LEVEL-FRONTIER-2026-12-20.md section C): learners built from real records
// (a real level test through the real writer; real catalogue items passed in all 12 keys), served by the real daPlan over
// consecutive days. Shared by tests/dailyFrontier.test.ts.
import '../src/engine/topics';
import { familyOfLevel } from '../src/engine/testPlacement';
import { stepsOfSub } from '../src/engine/subAreaLevels';
import { SUB_AREAS, STEP_SUB, type PianoSubId } from '../src/engine/subAreas';
import { contentTier } from '../src/engine/contentTier';
import { passItems, levelIdx } from './pmFixtures';
import type { ItemState } from '../src/engine/drills/types';
import { testUnits, testEdges, unitStarts } from '../src/engine/testUnits';
import { isTested, resultsOf } from '../src/engine/levelTest/run';
import { unitsRun } from '../src/engine/levelTest/write';
import { levelTestRows } from '../src/ui/levelTestWrite';
import { ctxOf, rng, simulate } from './levelTest/simHarness';
import { axisReaders, axisStoreRow, mergeAxisRows, type AxisRow } from '../src/storage/axisRows';
import { registerProgressStores } from '../src/ui/courseProgress';
import { daysOf } from '../src/storage/testRows';

export const FRESH = new Set<PianoSubId>(['reading', 'melodic', 'harmonic', 'transpose', 'sing', 'pieces', 'etudes', 'standards', 'memory']);
export const gateSubs = SUB_AREAS.filter((s) => !FRESH.has(s.id)).map((s) => s.id);

/** Items that earn sub-area `sub` through level L: every step of the sub at content tier <= L passed in all 12 keys. */
export function earnedItems(sub: PianoSubId, L: number, last = '2026-12-19T10:00:00Z'): Record<string, ItemState> {
  const out: Record<string, ItemState> = {};
  for (let t = 0; t <= L; t++) {
    for (const id of stepsOfSub(sub, t)) {
      const fam = familyOfLevel(id);
      if (!fam) continue;
      const i = levelIdx(fam, id);
      if (i < 0) continue;
      Object.assign(out, passItems(fam, i, 999, false, undefined, last));
    }
  }
  return out;
}

export function earnedAll(L: number, extra: Partial<Record<PianoSubId, number>> = {}, last = '2026-12-19T10:00:00Z'): Record<string, ItemState> {
  const out: Record<string, ItemState> = {};
  for (const s of gateSubs) Object.assign(out, earnedItems(s, extra[s] ?? L, last));
  return out;
}

export function storeRows(shown: Record<string, number>): Record<string, AxisRow> {
  const e = (c: Record<string, number>) => c;
  return mergeAxisRows({}, axisStoreRow('keys', { rankHW: e(shown), shownHW: e(shown) } as never)) ?? {};
}

/** A real level-test run for a learner whose every unit has true level theta, through the real engine and writer. */
export function placedRows(theta: number, seed = 7) {
  const units = testUnits('keys', { tracks: ['jazz'] }).filter(isTested);
  const edges = testEdges(units);
  const ctx = ctxOf(units, edges);
  const r = rng(seed);
  const lr = { theta: Object.fromEntries(units.map((u) => [u.key, theta])) };
  const sim = simulate(ctx, lr, { kind: 'course' }, r, { seed: 's' + seed });
  const run = unitsRun(units, sim.st, 'jazz');
  const res = { course: 'keys' as const, starts: unitStarts('keys', run), runs: [run], setup: { byMic: false }, lowerAreas: [] as string[], takes: sim.takes, clean: 0 };
  const out = levelTestRows({ axisRows: {}, drillItems: {} } as never, res as never, undefined, new Date('2026-12-19T10:00:00Z'), '2026-12-19');
  return { out, run, takes: sim.takes, units, results: resultsOf(sim.st), testClean: Object.keys(daysOf(out.axisRows, 'placedlv')) };
}
export { registerProgressStores, axisReaders };

import { daPlan, type Ctx } from '../src/ui/dailyPlan';
import { families, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import type { LevelDef } from '../src/engine/drills/generate';
import { keyMatrix, cellKey } from '../src/engine/drills/keyMatrix';
import { families as _f, familyById } from '../src/engine/drills/plan';
import { matrixTierOf, pianoGatesOf } from '../src/ui/todayTech';
import { lickPool } from '../src/engine/vocab';
import { inJazz, planRecordOf } from '../src/engine/trackRecord';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';

export const S = { courseStart: { keys: {} }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } } } as unknown as Settings;
export const DS = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const P = families('piano');


export interface Learner { name: string; items: Record<string, ItemState>; rows: Record<string, AxisRow>; starts: Record<string, number>; testClean: string[]; /** The learner's level in a sub-area (the true one: what "L" means in "L + 1"). */ ref: (sub: string) => number }

export interface Served { id?: string; sub: string; tier: number; L: number; kind: 'new' | 'review' | 'known' | 'inprogress' }

const levelOfRung = (rung: string): string => { const k = rung.indexOf(':'); return k > 0 ? rung.slice(k + 1) : rung; };

/** The cells `days` consecutive daily plans (T minutes) serve, each with its content tier, the learner's level there and its kind. */
export function serve(l0: Learner, days: string[], T = 45): { cells: Served[]; gates: Record<string, number> | null } {
  // the learner practises what the plan serves: each served cell's items get one played take that day (so the next day's plan
  // reads real rotation: what was visited, what waits), never closed and never cleaner than the day before
  const l: Learner = { ...l0, items: { ...l0.items } };
  registerProgressStores({ axis: axisReaders(l.rows), earTrials: axisReaders(l.rows), earRounds: axisReaders(l.rows), levelUps: axisReaders(l.rows), improv: axisReaders(l.rows), track: 'jazz', tracks: ['jazz'] } as never);
  const now = Date.parse(days[0] + 'T12:00:00Z');
  const tier0 = matrixTierOf(S, DS, l.items, l.starts as never);
  const gates0 = pianoGatesOf(S, DS, l.items, l.starts as never, now);
  const cells0 = keyMatrix(P, tier0, l.items, { jazz: inJazz(S, 'keys'), day: days[0], instrument: 'piano', licks: lickPool(l.items, (S as any).lickBook), ...(gates0 ? { gates: gates0 } : {}), ...(planRecordOf(S, 'keys') ? { tracks: planRecordOf(S, 'keys') } : {}) } as never);
  const byKey = new Map(cells0.map((c) => [cellKey(c), c]));
  const kindOf = (k: string, id: string): Served['kind'] => {
    const fam = familyOfLevel(id);
    const lv = fam ? familyById(fam as never)?.levels.find((x) => x.id === id) : undefined;
    const st = fam ? (l.starts as any)[fam] : undefined;
    if (!!st && !!lv && lv.level < st) return 'known';
    const c = byKey.get(k);
    return c && c.need.s === 2 ? 'review' : c && c.need.s === 1 ? 'inprogress' : 'new';
  };
  const out: Served[] = [];
  for (const day of days) {
    const ctx = { s: S, ds: DS, items: l.items, course: 'keys', day, T, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {}, starts: l.starts, testClean: l.testClean } as unknown as Ctx;
    const plan = daPlan(ctx);
    for (const b of plan?.blocks ?? []) {
      if (b.target.kind !== 'rung' || !(b.target as any).cells?.length) continue;
      for (const k of (b.target as any).cells as string[]) {
        const id = levelOfRung(k.split(':').slice(2).join(':'));
        const sub = STEP_SUB[id];
        const t = contentTier(id);
        if (!sub || t === null || t === undefined) continue;
        out.push({ sub, tier: t, L: l.ref(sub), kind: kindOf(k, id), id });
        const cell = byKey.get(k);
        if (cell) played(l.items, cell.level, cell.root, day);
      }
    }
  }
  return { cells: out, gates: gates0 ? Object.fromEntries(SUB_AREAS.map((s) => [s.id, (gates0 as any)[s.id]])) : null };
}

/** One played, unfinished take on every item of the cell's level in its key. */
function played(items: Record<string, ItemState>, level: LevelDef, root: number, day: string): void {
  const all = level.specs.flatMap((_, k) => specDrills(level, k, 'fifths-up'));
  // a key-less level (a vocal or a position list) has no drill in this root: its whole level is played
  const mine = all.filter((d) => d.spec.key === root);
  for (const d of mine.length ? mine : all) {
    {
      const st = items[d.itemId] ?? newItem(d);
      if (st.takes > 0 && st.cleanBpm >= d.startBpm) continue;
      items[d.itemId] = { ...st, takes: st.takes + 1, last: `${day}T10:00:00Z`, cleanBpm: Math.max(st.cleanBpm, d.startBpm), history: [...st.history, { at: `${day}T10:00:00Z`, bpm: d.startBpm, cv: 0 }] };
    }
  }
}

/** The share of served cells at the learner's level + 1 or above. */
export const upShare = (cells: readonly Served[]): number => (cells.length ? cells.filter((c) => c.tier > c.L).length / cells.length : 0);
export const reviewShare = (cells: readonly Served[]): number => (cells.length ? cells.filter((c) => c.kind === 'review').length / cells.length : 0);
