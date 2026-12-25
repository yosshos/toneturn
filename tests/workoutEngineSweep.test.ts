// Owner 2026-12-08 (unified engines; docs/AUDIT-UNIFY-2026-12-06.md "Not yet: the daily workout's own walk"): the daily
// workout keeps its time budget and block structure (dailyAllocation.allocate / sessionOrder) as product rules, and asks
// THE one selection engine (src/engine/drills/select.ts) which items go in a block and which one is played next:
//   - the plan: a block's cells are select.ts pickBudget's answer for the same candidates (pickCells is only eligibility);
//   - the run: a block's cells rotate on the key axis with select.ts pickSet (the same call as By key and By topic);
//   - voice: a block's next level is select.ts nextVisit;
// and a replay of a few owner-like days behaves: a warm-up before the measured tempo, never the same clean take twice at
// one tempo, the challenge rising from day to day, the achievement memory carried over (never a reset to the start tempo).
import { ladderRankOf } from '../src/engine/practice/keySets';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { families, itemTargetBpm, levelKeys, specDrills } from '../src/engine/drills/plan';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, slotCand, takeKindOf, type CoachBackground, type CoachTake } from '../src/engine/drills/coach';
import { withStageTake } from '../src/engine/drills/rubato';
import { clickSay } from '../src/engine/drills/expr';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { pickBudget, pickSet, pickUnits, sessionSlots } from '../src/engine/drills/select';
import { CARRIER_NEED, cellUnits, CONFIRM_TAKE_MINUTES, FRONTIER_NEED, isFrontier, pickCells, REVIEW_SHARE_WITH_FRONTIER, type CandCell } from '../src/engine/dailyAllocation';
import { daPlan, matrixSource, type Ctx } from '../src/ui/dailyPlan';
import { keyMatrix, cellKey, type MatrixCell } from '../src/engine/drills/keyMatrix';
import { planFamily } from '../src/engine/drills/todayPlan';
import { matrixTierOf } from '../src/ui/todayTech';
import { achieved, reachedBpm } from '../src/engine/drills/achievement';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';

const THIN_SAY = (['all', '13', '24', 'one', 'gap', 'bar2', 'bar4'] as const).map((k) => clickSay(k).en);
const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const order = 'fifths-up' as const;
const P = families('piano');
const DAY = '2026-12-08';
const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const S = { courseStart: { keys: { report: 'bit' } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } } } as unknown as Settings;
const DS = { instrument: 'piano', keyOrder: order } as never;
const ctx = (items: Record<string, ItemState>, day = DAY, T = 30): Ctx => ({ s: S, ds: DS, items, course: 'keys', day, T, reviewsDue: 0, view, midi: true, input: true, cover: {} }) as Ctx;

/** An owner-like history: the first levels of the scales, the arpeggios and the triads played on earlier days, at 60–95 %. */
function ownerItems(): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  let n = 0;
  for (const id of ['scales', 'arpeggios', 'triads'])
    for (const l of P.find((f) => f.id === id)?.levels.slice(0, 2) ?? [])
      l.specs.forEach((_, k) => {
        for (const d of specDrills(l, k, order).slice(0, 5)) {
          const bpm = Math.round(itemTargetBpm(d) * (0.6 + ((n++ * 7) % 36) / 100));
          const at = `2026-12-0${3 + (n % 4)}T09:00:00Z`;
          items[d.itemId] = { ...newItem(d), takes: 10, cleanBpm: bpm, rubato: { free: 2, quarters: 2 }, last: at, history: [{ at, bpm, cv: 0 }] };
        }
      });
  return items;
}

describe('no block picks outside the engine (source guards)', () => {
  it('pickCells hands the choice to select.ts pickBudget and ranks nothing itself', () => {
    const s = src('engine/dailyAllocation.ts');
    const body = s.slice(s.indexOf('export function pickCells'), s.indexOf('// ----', s.indexOf('export function pickCells')));
    expect(body).toContain('pickBudget(');
    expect(body).not.toMatch(/\.sort\(/);
  });
  it('the run of a block (the key axis on a list run) asks pickSet; no second set-size rule', () => {
    const c = src('engine/drills/coach.ts');
    const body = c.slice(c.indexOf('function armKeySpiral'), c.indexOf('function keyAxisNext'));
    expect(body).toContain('pickSet(');
    expect(body).toContain('sessionSlots(');
    expect(src('engine/drills/spiral.ts')).not.toContain('setSizeOf');
  });
  it("a voice block's next level is nextVisit's", () => {
    const d = src('ui/dailyPlan.ts');
    const body = d.slice(d.indexOf('export function vocalBlockRef'), d.indexOf('export function vocalSource'));
    expect(body).toContain('nextVisit(');
  });
});

describe("the workout's picks equal the engine's picks for the same state", () => {
  for (const [label, items] of [
    ['fresh', {}],
    ['owner-like', ownerItems()],
  ] as const)
    it(`${label}: every cell block of the plan is pickBudget's answer over the cells left for it`, () => {
      const c = ctx(items as Record<string, ItemState>);
      const plan = daPlan(c)!;
      const cands = matrixSource(c)!.candidates();
      const rungBlocks = plan.blocks.filter((b) => (b.target.kind === 'rung' || b.target.kind === 'rubato') && (b.target as { cells?: string[] }).cells?.length);
      expect(rungBlocks.length, 'the plan has cell blocks').toBeGreaterThan(0);
      // the cells claimed before each block (no exercise or family in two blocks of a day): the segments pick in plan
      // order, the warm-up last (from what the segments left)
      const byKey = new Map(cands.map((x) => [x.key, x]));
      const segs = rungBlocks.filter((x) => x.target.kind === 'rung');
      const wk = weekOf(c);
      for (const b of rungBlocks) {
        const ks = (b.target as { cells: string[] }).cells;
        const axis = b.target.kind === 'rung' ? (b.target as { axis: string }).axis : byKey.get(ks[0])!.axis;
        // the warm-up's exercise is reserved first (its area has 2+ exercises), else it comes after the segments
        const warm = rungBlocks.filter((x) => x.target.kind === 'rubato');
        const variants = b.target.kind === 'rung' ? [[...warm, ...segs.slice(0, segs.indexOf(b))], segs.slice(0, segs.indexOf(b))] : [[], segs];
        let found = false;
        for (const before of variants) {
          const others = before.flatMap((x) => (x.target as { cells: string[] }).cells.map((k) => byKey.get(k)!));
          const left: CandCell[] = cands.filter((x) => !others.some((o) => o.rung === x.rung || (!!o.fam && o.fam === x.fam)));
          // some budget gives exactly the block's cells: the block is the engine's pick, not a copy of it
          for (let m = 0.5; m <= 90 && !found; m += 0.5) if (JSON.stringify(pickCells(left, axis, m, { day: DAY, ...wk })) === JSON.stringify(ks)) found = true;
          if (!found && b.target.kind === 'rubato' && JSON.stringify(pickCells(left, axis, Infinity, { day: DAY, ...wk }).slice(0, 1)) === JSON.stringify(ks)) found = true;
        }
        expect(found, `${label}: block ${b.id} cells ${ks.join(' ')} are not the engine's pick`).toBe(true);
        for (const k of ks) expect(byKey.get(k)?.offered, `${k} offered`).toBe(true);
      }
    }, 120_000);

  it('pickCells is pickUnits over the eligible cells\' units, then pickBudget inside each unit (SPEC-WORKOUT-SUBAREA §4.10)', () => {
    const items = ownerItems();
    const c = ctx(items);
    const cands = matrixSource(c)!.candidates();
    for (const axis of ['technique', 'harmony', 'comping']) {
      const pool = cands.filter((x) => x.axis === axis && x.offered && !x.cool && !(x.placed && !x.confirm) && (x.s < 2 || (x.due ?? '') <= `${DAY}T23:59:59.999Z`));
      // the frontier rules (53fad2505, owner 2026-12-20): while the pool holds an open cell above its sub-area's level the due
      // reviews leave the open pick (they take their own share, after it), a frontier cell carries FRONTIER_NEED and a carrier
      // CARRIER_NEED; the open pick then has the block's minutes less the reviews' share
      const front = pool.some(isFrontier);
      const open = front ? pool.filter((x) => x.s !== 2) : pool;
      const bc = (xs: typeof pool) => xs.map((x) => {
        const bonus = (isFrontier(x) ? FRONTIER_NEED : 0) + (x.offered && x.s < 2 && x.carries?.length ? CARRIER_NEED : 0);
        return { id: x.key, group: x.rung, order: x.i, keyRank: ladderRankOf(x.root, x.group === 'minor'), gap: x.s === 2 || x.placed ? 0 : Math.max(0, Math.min(1, 1 - x.share)), last: x.last ? x.last.slice(0, 10) : '', week: x.week ?? 0, ready: true, minutes: x.confirm ? CONFIRM_TAKE_MINUTES : x.minutes, ...(x.confirm ? { confirm: x.confirm } : {}), ...(bonus > 0 ? { bonus } : {}) };
      });
      const { byUnit, units } = cellUnits(open, axis, DAY);
      const left0 = 12 - (front ? Math.round(REVIEW_SHARE_WITH_FRONTIER * 12) : 0);
      const want = pickUnits(units, left0).flatMap((u) => pickBudget(bc(byUnit.get(u.id)!), u.minutes, DAY, undefined, 0));
      const got = pickCells(cands, axis, 12, { day: DAY, weekRoot: null });
      expect(got.slice(0, want.length)).toEqual(want);
    }
  });

  it("a block's run: the coach's rotation set is pickSet's over the block's cells, and it starts on the set's first", () => {
    const items = ownerItems();
    const c = ctx(items);
    const plan = daPlan(c)!;
    const b = plan.blocks.find((x) => x.target.kind === 'rung' && (x.target.cells?.length ?? 0) >= 2);
    expect(b, 'a block with 2+ cells').toBeTruthy();
    const cells = cellsOf(items, (b!.target as { cells: string[] }).cells);
    const fam = planFamily(cells.map((cell) => ({ cell, why: 'strengthen' as const })));
    const now = Date.parse(`${DAY}T08:00:00`);
    const st = coachStart(fam, items, order, now, { skilled: true, noProbe: true, walk: true, resumeAt: 0, spiral: true, minutes: b!.minutes });
    const cands = fam.levels.map((l, i) => slotCand(String(i), i, l.specs.map((_, sp) => specDrills(l, sp, order).find((d) => d.spec.key === levelKeys(l, order)[0]) ?? specDrills(l, sp, order)[0]), items, now));
    const sel = pickSet(cands, sessionSlots(b!.minutes, false), DAY, undefined, true);
    expect(st.spiral?.set).toEqual(sel.set);
    expect(String(st.step)).toBe(sel.order[0]);
  });
});

const weekOf = (c: Ctx) => {
  const s = matrixSource(c)!;
  return s.week ? { weekRoot: s.week.root, weekGroup: s.week.group } : {};
};
function cellsOf(items: Record<string, ItemState>, keys: string[]): MatrixCell[] {
  const tier = matrixTierOf(S, DS, items, {});
  const all = keyMatrix(P, tier, items, { jazz: true, day: DAY, instrument: 'piano', tracks: { tracks: ['jazz' as const], electives: [] } });
  const by = new Map(all.map((x) => [cellKey(x), x]));
  return keys.map((k) => by.get(k)!).filter(Boolean);
}

// ---------------------------------------------------------------- a replay of a few owner-like days

type V = 'clean' | 'almost' | 'not';
function metrics(t: CoachTake, v: V): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: v, bpm: t.bpm, nps: t.nps ?? 0, accuracy: v === 'clean' ? 1 : 0.8, wrong: v === 'not' ? 2 : 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : (v === 'clean' ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}
interface Row {
  day: number;
  t: CoachTake;
  v: V;
  nps: number;
  before: number;
  /** What the coach said after the take (the line that announces the next one). */
  after: string;
}
/** One block run by the coach as the screen runs it (walk + spiral, the block's minutes); its takes go into `rows`. */
function runBlock(fam: FamilyDef, items: Record<string, ItemState>, d: number, skill: number, start: number, minutes: number, rows: Row[]): void {
  let now = start;
  const bg: CoachBackground = { skilled: true, noProbe: true, walk: true, resumeAt: 0, spiral: true, minutes };
  let c = coachStart(fam, items, order, now, bg);
  const end = now + minutes * 60_000;
  for (let i = 0; i < 80 && now < end; i++) {
    const t = coachTake(fam, c, items, order);
    const nps = t.stage === 'free' ? 0 : (t.nps ?? (t.bpm * notesPerBeat(t.drill)) / 60);
    // the player: clean up to their skill (notes a second, rising a little every day), a miss above it
    const v: V = t.stage === 'free' || nps <= skill ? 'clean' : nps <= skill * 1.08 ? 'almost' : 'not';
    const m = metrics(t, v);
    const dr = t.drill;
    const s0 = items[dr.itemId] ?? newItem(dr);
    const before = reachedBpm(achieved(items, dr, now));
    items[dr.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(s0, t.stage, m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(dr), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
    const row: Row = { day: d, t, v, nps, before, after: '' };
    rows.push(row);
    now += 45_000;
    const nx = coachAfter(fam, c, t, m, items, order, now);
    row.after = nx.line?.en ?? '';
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
    c = nx.state;
    if (nx.end) break;
  }
}

/** One day's cell blocks of the workout, each run by the coach as the screen runs it (walk + spiral, the block's minutes). */
function replayDay(items: Record<string, ItemState>, d: number, skill: number): Row[] {
  const day = `2026-12-${String(8 + d).padStart(2, '0')}`;
  const plan = daPlan(ctx(items, day, 30))!;
  const rows: Row[] = [];
  let now = Date.parse(`${day}T07:30:00`);
  for (const b of plan.blocks) {
    if (b.target.kind !== 'rung' || !b.target.cells?.length) continue;
    const cells = cellsOf(items, b.target.cells);
    if (!cells.length) continue;
    const fam: FamilyDef = planFamily(cells.map((cell) => ({ cell, why: 'strengthen' as const })));
    runBlock(fam, items, d, skill, now, b.minutes, rows);
    now += b.minutes * 60_000;
  }
  return rows;
}

describe('a replay of four owner-like mornings of the daily workout', () => {
  const items = ownerItems();
  const days: Row[][] = [];
  for (let d = 0; d < 4; d++) days.push(replayDay(items, d, 4.5 + 0.4 * d));
  const all = days.flat();

  it('every day plays (the workout has cell blocks every morning)', () => {
    for (const [d, rows] of days.entries()) expect(rows.filter((r) => r.t.kind === 'main').length, `day ${d}`).toBeGreaterThan(5);
  });

  it('a warm-up before the measured tempo: an item played before never opens the day faster than where it was', () => {
    for (const rows of days) {
      const seen = new Set<string>();
      for (const r of rows) {
        if (r.t.kind !== 'main' || r.t.stage !== null || r.t.challenge) continue;
        const id = r.t.drill.itemId;
        if (seen.has(id)) continue;
        seen.add(id);
        if (r.before > 0) expect(r.t.bpm, `day ${r.day} ${id} opened at ${r.t.bpm} (reached ${r.before})`).toBeLessThanOrEqual(r.before + 1e-6);
      }
    }
  });

  it('the achievement memory carries over: an item played before never restarts at its start tempo', () => {
    let carried = 0;
    for (const r of all) {
      if (r.t.kind !== 'main' || r.t.stage !== null || r.before <= 0 || r.t.warm) continue;
      if (r.before > r.t.drill.startBpm * 1.15) {
        carried++;
        expect(r.t.bpm, `day ${r.day} ${r.t.drill.itemId}: ${r.t.bpm} vs reached ${r.before}, start ${r.t.drill.startBpm}`).toBeGreaterThan(r.t.drill.startBpm);
      }
    }
    expect(carried).toBeGreaterThan(0);
  });

  it('never the same clean take twice at one tempo; never faster after a miss on the same item', () => {
    for (const rows of days)
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1];
        const b = rows[i];
        if (a.nps <= 0 || b.nps <= 0 || b.t.drill.itemId !== a.t.drill.itemId || b.t.challenge || a.t.challenge) continue;
        if (a.v !== 'clean') expect(b.nps, `day ${b.day} take ${i}: ${a.v} at ${a.nps.toFixed(2)} → ${b.nps.toFixed(2)}`).toBeLessThanOrEqual(a.nps + 1e-6);
        else if (b.t.stage === null && !b.t.held && !b.t.thin && !a.t.warm && !b.t.warm) expect(b.nps, `day ${b.day} take ${i}: clean at ${a.nps.toFixed(2)}, then the same tempo`).not.toBeCloseTo(a.nps, 6);
      }
  });

  it('a drill with a click mode of its own is never thinned: no "now the click only on ..." for a take that comes back identical', () => {
    let own = 0;
    // The morning blocks no longer always hold such a drill (Comping and Solo steps wait for their Harmony steps,
    // SPEC-LH-FOUNDATIONS v0.2 §7), so the same coach also runs the click-mode levels of the piano's rhythm and vocabulary
    // families on those mornings (k-rhythm-21..25, k-vocab-1, 10: click on 2 and 4, on the one, the gap, the and).
    const ownRows: Row[] = [];
    for (const id of ['k-rhythm', 'k-vocab']) {
      const f = P.find((x) => x.id === id)!;
      const levels = f.levels.filter((l) => l.specs.some((_, k) => { const c = specDrills(l, k, order)[0]?.click; return !!c && c !== 'all'; }));
      for (let d = 0; d < 2; d++) runBlock({ ...f, levels }, items, d, 4.5 + 0.4 * d, Date.parse(`2026-12-${String(8 + d).padStart(2, '0')}T07:30:00`), 12, ownRows);
    }
    for (const r of [...all, ...ownRows]) {
      if (!r.t.drill.click || r.t.drill.click === 'all' || r.t.thin) continue;
      own++;
      // the thinning announcement is the coach's own clickSay ("Now the click only on 1 and 3."); a step TITLE that names its own
      // click mode ("Next: Scale in 8ths, click on 1 only") is the exercise, not a thinning of this drill
      expect(THIN_SAY.filter((p) => r.after.includes(p)), `day ${r.day} ${r.t.drill.itemId}: ${r.after}`).toEqual([]);
    }
    expect(own).toBeGreaterThan(0);
  });

  it('the challenge rises from day to day (a faster clean take, or new material)', () => {
    const best = (rows: Row[]) => Math.max(0, ...rows.filter((r) => r.v === 'clean' && r.nps > 0).map((r) => r.nps));
    const kinds = (rows: Row[]) => new Set(rows.filter((r) => r.t.kind === 'main').map((r) => r.t.level.id));
    const first = kinds(days[0]);
    const later = days.slice(1).flatMap((r) => [...kinds(r)]);
    expect(best(days[3]) > best(days[0]) || later.some((k) => !first.has(k)), `best ${best(days[0]).toFixed(2)} → ${best(days[3]).toFixed(2)}`).toBe(true);
  });

  it('the days differ: the engine rotates what the blocks hold (not the same cells every morning)', () => {
    const sets = days.map((rows) => [...new Set(rows.filter((r) => r.t.kind === 'main').map((r) => r.t.drill.itemId))].sort().join(','));
    expect(new Set(sets).size).toBeGreaterThan(1);
  });
});

