// Owner 2026-12-23 (a played run: one C major scale item asked 13 times in one drills block, left hand 41, 47, 54 … 73, 66, 73,
// 66, 66): a workout block that has played its planned exercises with time left goes on to ANOTHER exercise — the same area at the
// learner's level by need, then another area due today — never the last one again, and ends the block when none is left.
// The coach (coach.ts walk / walkNext) walks the plan and then its reserve (planFamily's third argument, the plan block's
// `reserve`); this drives it as the screen does (coachStart with { walk }, coachTake, coachAfter) and the planner (daPlan).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachBackground, type CoachState } from '../src/engine/drills/coach';
import type { FamilyDef } from '../src/engine/drills/generate';
import { newItem } from '../src/engine/drills/ladder';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { subDrill } from '../src/engine/drills/stages';
import { planFamily } from '../src/engine/drills/todayPlan';
import { cellKey, keyMatrix, type MatrixCell } from '../src/engine/drills/keyMatrix';
import { cellAxis, daPlan, type Ctx } from '../src/ui/dailyPlan';
import { matrixTierOf } from '../src/ui/todayTech';
import { chalMemSet } from '../src/engine/challenge';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';

const order = 'fifths-up' as const;
const P = families('piano');
const S = { courseStart: { keys: { report: 'bit' } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } } } as unknown as Settings;
const DS = { instrument: 'piano', keyOrder: order } as never;
const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const DAY = '2026-12-23';
const ctxOf = (items: Record<string, ItemState>, T = 30): Ctx => ({ s: S, ds: DS, items, course: 'keys', day: DAY, T, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {} }) as Ctx;
const matrix = (items: Record<string, ItemState>): MatrixCell[] => keyMatrix(P, matrixTierOf(S, DS, items, {}), items, { jazz: true, day: DAY, instrument: 'piano', tracks: { tracks: ['jazz' as const], electives: [] } });

const clean = (d: Drill, bpm: number, nps: number, free: boolean): TakeMetrics => {
  const th = thresholds(bandOfBpm(d, bpm));
  return { verdict: 'clean', bpm, nps, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: free ? null : 0.5 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
};

interface Take { item: string; level: string; step: number; bpm: number; shown: number | null; end: boolean; over: boolean; timed: boolean }
/** One workout block, the way the screen runs it, played by a learner who is clean on every take. */
function playBlock(cells: MatrixCell[], reserve: MatrixCell[], minutes: number): { takes: Take[]; ended: boolean; left: number; c: CoachState } {
  const plan = cells.map((cell) => ({ cell, why: 'strengthen' as const }));
  return playFam(planFamily(plan, undefined, reserve.map((cell) => ({ cell, why: 'strengthen' as const }))), { skilled: true, noProbe: true, walk: true, resumeAt: 0, spiral: true, minutes }, minutes);
}
function playFam(fam: FamilyDef, bg: CoachBackground, minutes: number): { takes: Take[]; ended: boolean; left: number; c: CoachState } {
  chalMemSet(null);
  const items: Record<string, ItemState> = {};
  let now = Date.UTC(2026, 11, 23, 8, 0, 0);
  const end = now + minutes * 60_000;
  let c = coachStart(fam, items, order, now, bg);
  const takes: Take[] = [];
  let ended = false;
  for (let n = 0; n < 400; n++) {
    const t = coachTake(fam, c, items, order, () => true);
    const d = t.drill;
    const free = t.stage === 'free';
    const nps = free ? 0 : (t.bpm * notesPerBeat(d)) / 60;
    const m = clean(d, t.bpm, nps, free);
    const st0 = items[d.itemId] ?? newItem(d);
    if (t.stage === 'free' || t.stage === 'quarters') items[d.itemId] = withStageTake(st0, t.stage, m);
    else items[d.itemId] = applyDrillTake(items, st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
    const played = t.play ? subDrill(d, t.play.per) : d;
    now += (free ? played.beats * 1.1 + 6 : ((played.beats + 4) * 60) / t.bpm + 6) * 1000;
    const nx = coachAfter(fam, c, t, m, items, order, now, () => true);
    takes.push({ item: d.itemId, level: t.level.id, step: c.step, bpm: t.bpm, shown: free ? null : t.bpm, end: nx.end, over: !!nx.state.over, timed: t.stage === null && !t.warm && !t.variation && !t.challenge });
    c = nx.state;
    if (nx.end) {
      ended = true;
      break;
    }
    if (now >= end + 120_000) break;
  }
  return { takes, ended, left: Math.round((end - now) / 60_000), c };
}

/** One cell of each of the first `n` exercises (different rungs) in C, from a learner with nothing played. */
const firstCells = (n: number, skip = 0): MatrixCell[] => {
  const seen = new Set<string>();
  return matrix({})
    .filter((x) => x.root === 0 && x.group === 'major' && x.need.s < 2 && !x.need.cool && x.level.specs.length > 0 && !seen.has(x.rung) && !!seen.add(x.rung))
    .slice(skip, skip + n);
};

describe('a block that runs out of planned steps goes on to another exercise (owner 2026-12-23)', () => {
  it('one planned exercise, nothing in reserve: its items are played and the block ENDS with time left, never the last exercise again', () => {
    const [cell] = firstCells(1);
    const r = playBlock([cell], [], 25);
    // a clean take is never followed by a slower take of the same item (the 73 → 66 of the played run)
    const timed = r.takes.filter((x) => x.timed);
    for (let i = 1; i < timed.length; i++) if (timed[i].item === timed[i - 1].item) expect(timed[i].bpm, `${timed[i].item} take ${i}: ${timed.map((x) => x.bpm).join(',')}`).toBeGreaterThan(timed[i - 1].bpm - 0.5);
    // never the "past the target, nothing else to do" repeat (the old fill: slightly slower, slightly faster, up to 10 takes)
    expect(r.takes.some((x) => x.over)).toBe(false);
    expect(r.ended, 'the block ends by itself').toBe(true);
    expect(r.left, 'with minutes still on its clock').toBeGreaterThanOrEqual(2);
  });

  it('the reserve is served in order after the plan, each exercise once; then the block ends', () => {
    const cells = firstCells(3);
    const r = playBlock(cells.slice(0, 1), cells.slice(1), 40);
    const levels: string[] = [];
    for (const t of r.takes) if (t.timed && levels[levels.length - 1] !== t.level) levels.push(t.level);
    // every exercise of the plan and its reserve was played, and none came back after it was left
    expect(new Set(levels).size, `levels in order: ${levels.join(' ')}`).toBe(levels.length);
    expect(levels).toEqual(cells.map((x) => x.level.id));
    expect(r.ended).toBe(true);
    expect(r.takes.some((x) => x.over)).toBe(false);
    expect(r.c.entered?.length).toBe(cells.length);
  });

  it('the plan\'s own exercises come first: the reserve is not entered while one of them has not been played', () => {
    const cells = firstCells(4);
    const r = playBlock(cells.slice(0, 2), cells.slice(2), 40);
    const order0 = cells.map((x) => x.level.id);
    const first = new Map<string, number>();
    r.takes.forEach((t, i) => {
      if (t.timed && !first.has(t.level)) first.set(t.level, i);
    });
    expect(first.size).toBe(4);
    const planned = Math.max(first.get(order0[0])!, first.get(order0[1])!);
    expect(Math.min(first.get(order0[2])!, first.get(order0[3])!)).toBeGreaterThan(planned);
  });
});

describe('a family block (the workout\'s dose levels) ends the same way', () => {
  it('its levels played, with time left, the block ends — it does not go through the same level again', () => {
    const scales = P.find((f) => f.id === 'scales')!;
    const fam = { ...scales, levels: scales.levels.slice(0, 2) } as FamilyDef;
    const r = playFam(fam, { skilled: true, noProbe: true, block: true, minutes: 40 }, 40);
    expect(r.takes.some((x) => x.over)).toBe(false);
    expect(r.ended, `levels ${[...new Set(r.takes.map((x) => x.level))].join(' ')}`).toBe(true);
    expect(r.left, 'with minutes still on its clock').toBeGreaterThanOrEqual(2);
    const levels: string[] = [];
    for (const t of r.takes) if (t.timed && levels[levels.length - 1] !== t.level) levels.push(t.level);
    expect(new Set(levels).size, levels.join(' ')).toBe(levels.length);
  });
});

describe('the planner gives each rung block its reserve (owner 2026-12-23)', () => {
  const plan = daPlan(ctxOf({}))!;
  const rung = plan.blocks.flatMap((b) => (b.target.kind === 'rung' && b.target.cells?.length ? [{ b, t: b.target }] : []));

  it('a reserve is the same area first, then another area due today; never a cell the session already holds', () => {
    expect(rung.length).toBeGreaterThan(0);
    const all = new Map(matrix({}).map((x) => [cellKey(x), x]));
    const held = new Set(rung.flatMap((x) => x.t.cells!));
    const seen = new Set<string>();
    const rungs = (ks: string[]) => ks.map((k) => all.get(k)!.rung);
    let any = 0;
    for (const { t } of rung) {
      const res = t.reserve ?? [];
      any += res.length;
      for (const k of res) {
        expect(all.has(k), 'a cell of the matrix').toBe(true);
        expect(held.has(k), `${k} is also a planned cell`).toBe(false);
        expect(seen.has(k), `${k} is in two reserves`).toBe(false);
        seen.add(k);
      }
      // none is an exercise the block plays itself (the same exercise in another key is the same exercise)
      const own = new Set(rungs(t.cells!));
      expect(new Set(rungs(res)).size, 'an exercise stands once in the reserve, not once a key').toBe(res.length);
      for (const r of rungs(res)) expect(own.has(r), `${r} is in the block and its reserve`).toBe(false);
      // the same area comes before any other
      const axes = res.map((k) => cellAxis('keys', all.get(k)!));
      const homeEnd = axes.lastIndexOf(t.axis ?? '');
      const otherStart = axes.findIndex((a) => a !== (t.axis ?? ''));
      if (homeEnd >= 0 && otherStart >= 0) expect(otherStart, `axes ${axes.join(',')}`).toBeGreaterThan(homeEnd);
    }
    expect(any, 'a day with blocks has something to go on to').toBeGreaterThan(0);
  });
});
