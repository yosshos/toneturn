// Drills cold open (2026-12-04, review 1): the branch's readings against a FROZEN copy of the algorithms before it
// (redesign-v2 195e261d: levelStars with the families shortcut over uncached-list levelDrills, the matrix shape built in
// one loop), the tier never provisional once the plan is ready (B1), and the slices' runner (busy gate, a failing step).
// The levelDone sweep reads a fixed sample by default (each family's first, last and every 5th level, one key order);
// DRILLS_FULL_SWEEP=1 reads every level in both key orders (review 2: a minute or two).
import { afterEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { cachedDrill, families, itemTargetBpm, LEVEL_DONE_STARS, levelDone, levelKeys, levelStars, passableKinds, specDrills } from '../src/engine/drills/plan';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';
import { itemPass, newItem } from '../src/engine/drills/ladder';
import { passTwins } from '../src/engine/practice/passUnion';
import { targetBpmOf } from '../src/engine/drills/targetTempo';
import { matrixShapeOf, matrixShapeSteps, MINOR_FROM_TIER } from '../src/engine/drills/keyMatrix';
import { openKeyRungs, rungIdOf, type LadderInst } from '../src/engine/drills/keyIndex';
import { playerTier } from '../src/engine/drills/tiers';
import { CORE_FAMILIES, coreTier, coreTierJob, provisionalTier } from '../src/ui/todayTech';
import { runSliced } from '../src/ui/idleWork';
import { holdPracticeScreen } from '../src/ui/activity';
import { LICKS } from '../src/engine/licks';
import type { Drill, DrillSettings, ItemState } from '../src/engine/drills/types';

type Order = DrillSettings['keyOrder'];
const FULL = !!process.env.DRILLS_FULL_SWEEP;
/** The levels the sweep reads: every one (full), else each family's first, last and every 5th. */
const sampled = (f: FamilyDef): LevelDef[] => f.levels.filter((_, i) => FULL || i === 0 || i === f.levels.length - 1 || i % 5 === 0);
const ORDERS: Order[] = FULL ? ['fifths-up', 'chromatic-up'] : ['fifths-up'];
const DAYS = ['2026-11-18', '2026-11-19', '2026-11-20'];
const skipped = (l: LevelDef) => l.specs.some((s) => (s as { kind: string }).kind === 'sl-chorus' || (s as { family: string }).family === 'licks');

// ---- the frozen pre-branch reading (195e261d plan.ts: itemFamilies, levelDrills, levelStars ≥ LEVEL_DONE_STARS) ----
// (generation through the shared cache, as the old gen did: the reading is under test, not generate)
const oldLevelDrills = (level: LevelDef, order: Order): Drill[] => {
  const out: Drill[] = [];
  for (const key of levelKeys(level, order)) for (const s of level.specs) out.push(cachedDrill({ ...s, key }));
  const seen = new Set<string>();
  return out.filter((d) => !seen.has(d.itemId) && !!seen.add(d.itemId));
};
const oldDone = (level: LevelDef, items: Record<string, ItemState>, order: Order): boolean => {
  const fams = new Set(Object.keys(items).map((k) => k.slice(0, k.indexOf(':') >>> 0)));
  if (!level.specs.some((sp) => fams.has(sp.family))) return false;
  const ds = oldLevelDrills(level, order);
  if (!ds.length) return false;
  // (an item's pass twins — same material, one set of marks, Q12 — are a rule after the frozen reading: the item passes when
  // it or a twin does at the target; the counting around it (stars, half, three) is the frozen reading. A twin level's sampled
  // history makes the item pass, whatever the sample's order — adding a level shifts which level gets which history)
  const passes = (d: Drill) => [d.itemId, ...passTwins(d.itemId)].some((id) => itemPass(items[id], d.startBpm, targetBpmOf(level, d)).target);
  const n = ds.filter(passes).length;
  // levelStars: 5 every item, 4 half, 3 three (or all) at the target — the rest is below LEVEL_DONE_STARS (3)
  return n >= ds.length || n >= Math.ceil(ds.length / 2) || n >= Math.min(3, ds.length);
};

/** A history over the swept levels (review 1, probe A): none / two / half / all items passed; a third of "all" on history only. */
function wideHistory(inst: 'piano' | 'guitar' | 'bass' | 'drums'): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  let n = 0;
  for (const f of families(inst))
    for (const l of sampled(f)) {
      if (skipped(l)) continue;
      const mode = n++ % 4;
      if (mode === 0) continue;
      l.specs.forEach((_, k) => {
        let ds: Drill[] = [];
        try {
          ds = specDrills(l, k, 'fifths-up');
        } catch {
          return;
        }
        ds.forEach((d, j) => {
          const pass = mode === 3 || (mode === 2 && j % 2 === 0) || (mode === 1 && j < 2);
          const tb = itemTargetBpm(d);
          const log = pass ? DAYS.map((at) => ({ at, bpm: tb })) : [{ at: DAYS[0], bpm: Math.round(tb * 0.7) }];
          const histOnly = mode === 3 && j % 3 === 0;
          items[d.itemId] = { ...newItem(d), takes: log.length, cleanBpm: Math.max(...log.map((x) => x.bpm)), last: DAYS[2], history: log.map((x) => ({ ...x, cv: 0.05 })), ...(histOnly ? {} : { passLog: log }) };
        });
      });
    }
  return items;
}

describe('levelDone / levelStars ≥ 3 = the frozen pre-branch reading', () => {
  for (const inst of ['piano', 'guitar', 'bass', 'drums'] as const)
    it(`${FULL ? 'every' : 'sampled'} ${inst} level${FULL ? 's, key orders fifths-up and chromatic-up' : 's'}`, () => {
      const items = wideHistory(inst);
      const bad: string[] = [];
      let compared = 0;
      let done = 0;
      for (const order of ORDERS) {
        const passable = passableKinds(items);
        for (const f of families(inst))
          for (const l of sampled(f)) {
            if (skipped(l)) continue;
            let want: boolean;
            try {
              want = oldDone(l, items, order);
            } catch {
              continue;
            }
            compared++;
            if (want) done++;
            const a = levelDone(l, items, order);
            const b = levelDone(l, items, order, passable);
            const c = levelStars(l, items, order) >= LEVEL_DONE_STARS;
            if (a !== want || b !== want || c !== want) bad.push(`${order} ${l.id} old=${want} new=${a}/${b}/${c}`);
          }
      }
      expect(compared).toBeGreaterThan(inst === 'drums' ? 10 : 30);
      expect(done).toBeGreaterThan(5);
      expect(bad).toEqual([]);
    }, 600000);
});

// ---- the frozen pre-branch matrix shape (195e261d keyMatrix.ts matrixShape: one loop, openKeyRungs per key) ----
const oldCellDrills = (level: LevelDef) => level.specs.flatMap((_, k) => specDrills(level, k, 'fifths-up').map((d) => ({ itemId: d.itemId, beats: d.beats, startBpm: d.startBpm, target: itemTargetBpm(d), spec: k })));
function oldShape(fams: FamilyDef[], tier: number, opts: NonNullable<Parameters<typeof openKeyRungs>[4]> & { groups?: ('major' | 'minor')[] }) {
  const groups = opts.groups ?? (tier >= MINOR_FROM_TIER ? ['major', 'minor'] : ['major']);
  const out: unknown[] = [];
  for (const group of groups)
    for (let root = 0; root < 12; root++) {
      const { warm, built } = openKeyRungs(fams, root, group, tier, opts);
      const cell = (level: LevelDef, rung: string, block: string, i: number, mode?: string) => ({ root, group, rung, block, i, level: level.id, specs: JSON.stringify(level.specs), keys: level.keys, ...(mode ? { mode } : {}), drills: oldCellDrills(level) });
      if (warm) out.push(cell(warm, warm.id.replace(`key-${root}-`, ''), 'W', -1));
      // SPEC-PRACTICE-BY-SUBAREA §10 B3a (after the freeze, by design): the sub-area rungs (`keyOnly`, subRungs.ts) are
      // the key session's only and never join the matrix — the frozen build leaves them out the same way
      for (const b of built.filter((x) => !x.warm && x.rung.block !== 'K' && !x.rung.keyOnly)) out.push({ ...cell(b.lvl, rungIdOf(b.rung), b.rung.block, b.i, b.rung.mode), src: `${b.rung.fam}/${b.rung.id}`, ...(b.rung.style ? { style: b.rung.style } : {}), ...(b.rung.tier ? { tier: b.rung.tier } : {}) });
    }
  return out;
}
const newShapeView = (cells: ReturnType<typeof matrixShapeOf>) =>
  cells.map((c) => ({ root: c.root, group: c.group, rung: c.rung, block: c.block, i: c.i, level: c.level.id, specs: JSON.stringify(c.level.specs), keys: c.level.keys, ...(c.mode ? { mode: c.mode } : {}), drills: c.drills, ...(c.src ? { src: `${c.src.fam}/${c.src.id}` } : {}), ...(c.style ? { style: c.style } : {}), ...(c.tier ? { tier: c.tier } : {}) }));

describe('the matrix shape built in slices = the frozen one-loop build', () => {
  const cases: [LadderInst, number, Record<string, unknown>][] = [
    ['piano', 1, { jazz: false }],
    ['piano', 5, { jazz: true, licks: LICKS.slice(0, 3), focus: { main: 'jazz', also: ['brazil'] } }],
    ['guitar', 4, { tracks: { tracks: ['jazz' as const], electives: [] } }],
    ['bass', 6, { focus: { main: 'soul', also: [] } }],
  ];
  for (const [inst, tier, extra] of cases)
    it(`${inst} T${tier}`, () => {
      const fams = families(inst);
      const opts = { instrument: inst, ...extra } as Parameters<typeof matrixShapeOf>[2];
      // the steps, run in the order they come (as runSliced does), then the kept shape
      for (const s of matrixShapeSteps(fams, tier, opts)) s();
      const sliced = newShapeView(matrixShapeOf(fams, tier, opts));
      expect(sliced.length).toBeGreaterThan(12);
      expect(sliced).toEqual(oldShape(fams, tier, opts as NonNullable<Parameters<typeof openKeyRungs>[4]>));
      // an instrument left out reads as the default ladder's shape (review 1, N1)
      if (inst === 'piano') expect(matrixShapeOf(fams, tier, { ...opts, instrument: undefined })).toBe(matrixShapeOf(fams, tier, opts));
    }, 600000);
});

// ---- B1: the tier is never provisional once the plan is ready; a new snapshot is read afresh ----
describe('the drills screen tier (review 1, B1)', () => {
  it('provisional only before the plan is ready, on the hub by topic, for a snapshot not yet read', () => {
    for (const planReady of [false, true])
      for (const hub of [false, true])
        for (const keyView of [false, true])
          for (const known of [false, true]) expect(provisionalTier({ planReady, hub, keyView, known })).toBe(!planReady && hub && !keyView && !known);
  });
  it('coreTierJob gives coreTier; a cloud snapshot with a new core level after the plan is ready is read exactly', () => {
    const fams = families('piano');
    const scales = fams.find((f) => f.id === 'scales')!;
    // snapshot A: the first scales level passed in two keys
    const pass = (d: Drill): ItemState => ({ ...newItem(d), takes: 3, cleanBpm: itemTargetBpm(d), last: DAYS[2], history: DAYS.map((at) => ({ at, bpm: itemTargetBpm(d), cv: 0.05 })), passLog: DAYS.map((at) => ({ at, bpm: itemTargetBpm(d) })) });
    const a: Record<string, ItemState> = {};
    for (const d of specDrills(scales.levels[0], 0, 'fifths-up').slice(0, 2)) a[d.itemId] = pass(d);
    let jobTier: number | null = null;
    for (const s of coreTierJob('piano', 'fifths-up', a, (t) => (jobTier = t))) s();
    expect(jobTier).toBe(coreTier('piano', 'fifths-up', a));
    // snapshot B (a sync from the other device): a later scales level, never generated before, passed in two keys
    const later = scales.levels.find((l) => l.level >= 8) ?? scales.levels[scales.levels.length - 1];
    const b = { ...a };
    for (const d of specDrills(later, 0, 'fifths-up').slice(0, 2)) b[d.itemId] = pass(d);
    // the plan is ready: nothing provisional, the screen reads coreTier(B) — the old reading over every core level
    expect(provisionalTier({ planReady: true, hub: true, keyView: false, known: false })).toBe(false);
    const all = fams.filter((f) => CORE_FAMILIES.includes(f.id)).flatMap((f) => f.levels.flatMap((l) => oldLevelDrills(l, 'fifths-up')));
    expect(coreTier('piano', 'fifths-up', b)).toBe(playerTier(all, b));
    expect(coreTier('piano', 'fifths-up', b)).toBeGreaterThanOrEqual(jobTier!);
  }, 600000);
  it('a tier job with a level it could not read gives no tier (never a partial one; review 2, SF2)', () => {
    const scales = families('piano').find((f) => f.id === 'scales')!;
    const a: Record<string, ItemState> = {};
    for (const l of scales.levels.slice(0, 2)) for (const d of specDrills(l, 0, 'fifths-up').slice(0, 2)) a[d.itemId] = { ...newItem(d), takes: 3, cleanBpm: itemTargetBpm(d), last: DAYS[2], history: [] };
    const steps = [...coreTierJob('piano', 'fifths-up', a, () => (got = true))];
    let got = false;
    // the last level's read (the step before the final one) skipped, as runSliced skips a step that throws
    steps.forEach((s, i) => i !== steps.length - 2 && s());
    expect(got).toBe(false);
    got = false;
    for (const s of coreTierJob('piano', 'fifths-up', a, () => (got = true))) s();
    expect(got).toBe(true);
  });
});

// ---- the slices' runner: waits while a practice screen is open, a failing step is skipped, the end always comes ----
describe('runSliced (review 1, S1, S3)', () => {
  const g = globalThis as { window?: unknown };
  afterEach(() => void delete g.window);
  const browserLike = () => (g.window = { setTimeout: (f: () => void, ms?: number) => setTimeout(f, ms), clearTimeout: (h: ReturnType<typeof setTimeout>) => clearTimeout(h) });
  const until = async (ok: () => boolean, ms = 3000) => {
    const end = Date.now() + ms;
    while (!ok() && Date.now() < end) await new Promise((r) => setTimeout(r, 10));
  };

  it('a step that throws is logged and skipped; the job reaches its end', async () => {
    browserLike();
    const ran: number[] = [];
    let ended = false;
    const err = console.error;
    console.error = () => {};
    try {
      runSliced([() => ran.push(1), () => { throw new Error('boom'); }, () => ran.push(3)], () => (ended = true));
      await until(() => ended);
    } finally {
      console.error = err;
    }
    expect(ran).toEqual([1, 3]);
    expect(ended).toBe(true);
  });
  it('waits while a practice screen is open, then goes on', async () => {
    browserLike();
    const release = holdPracticeScreen();
    let ran = 0;
    let ended = false;
    runSliced([() => ran++, () => ran++], () => (ended = true));
    await new Promise((r) => setTimeout(r, 150));
    expect(ran).toBe(0);
    release();
    await until(() => ended);
    expect(ran).toBe(2);
  });
  it('off the browser a throwing step throws (a bug fails the test)', () => {
    expect(() => runSliced([() => { throw new Error('boom'); }])).toThrow('boom');
  });
  it('a cancelled job runs nothing more and never ends', async () => {
    browserLike();
    let ran = 0;
    let ended = false;
    const job = runSliced([() => ran++], () => (ended = true));
    job.cancel();
    await new Promise((r) => setTimeout(r, 120));
    expect(ran).toBe(0);
    expect(ended).toBe(false);
  });
});
