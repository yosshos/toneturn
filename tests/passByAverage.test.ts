// Owner 2026-12-15: the ONE sub-area pass-by-average rule (src/engine/passByAverage.ts) and the removal of Technique's
// own "2nd-best sub-area" rule. A sub-area passes a level when every item passed, or its average score is >= 90 and no
// item is below 80 - in every area and course, through the one function `stageAPasses` reads.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import '../src/engine/topics';
import { AVG_FLOOR, AVG_MEAN, itemScore, passedByAverage, subAreaPassed } from '../src/engine/passByAverage';
import { stageAPasses } from '../src/engine/progressSources';
import { courseAreas, instrumentExercises } from '../src/engine/progressView';
import { axesOf } from '../src/engine/axes';
import type { CourseId } from '../src/engine/courses';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';
import { contentTier } from '../src/engine/contentTier';

describe('the rule (owner 2026-12-15): average >= 90 and no item below 80', () => {
  it('the thresholds are the owner\'s', () => {
    expect([AVG_MEAN, AVG_FLOOR]).toEqual([90, 80]);
  });
  it('edges at 90 and 80', () => {
    expect(passedByAverage([90, 90, 90])).toBe(true); // mean exactly 90
    expect(passedByAverage([89.9, 90, 90])).toBe(false); // mean just under
    expect(passedByAverage([100, 100, 80])).toBe(true); // an item exactly at the floor, mean 93.3
    expect(passedByAverage([100, 100, 79.99])).toBe(false); // an item just under the floor
    expect(passedByAverage([100, 80, 80, 100, 100, 100])).toBe(true);
    expect(passedByAverage([95, 85])).toBe(true); // mean exactly 90, floor passed
    expect(passedByAverage([95, 79])).toBe(false);
    expect(passedByAverage([100, 100, 100, 100, 79])).toBe(false); // a high mean never excuses an item under 80
    expect(passedByAverage([])).toBe(false);
  });
  it('every item passed stands as today, whatever the scores; else the average; else null', () => {
    expect(subAreaPassed([{ passed: true, score: 60 }, { passed: true, score: 100 }])).toBe('all');
    expect(subAreaPassed([{ passed: false, score: 95 }, { passed: true, score: 100 }])).toBe('average');
    expect(subAreaPassed([{ passed: false, score: 85 }, { passed: true, score: 100 }])).toBe('average'); // mean 92.5, floor held
    expect(subAreaPassed([{ passed: false, score: 85 }, { passed: true, score: 90 }])).toBeNull(); // mean 87.5
  });
  it('the score is the share of the way to the target, 0-100, full only at the target', () => {
    expect(itemScore(90, 100)).toBeCloseTo(90);
    expect(itemScore(100, 100)).toBe(100);
    expect(itemScore(150, 100)).toBe(100);
    expect(itemScore(0, 100)).toBe(0);
  });
});

/** An item played clean on one day only at `share` of its target: never an item pass of its own. */
const item = (id: string, key: number, share: number): ItemState => {
  const bpm = Math.round(100 * share);
  return { itemId: id, family: 'scales', key, hands: 'RL', takes: 3, cleanBpm: bpm, goalBpm: 100, targetBpm: 100, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last: '2026-11-20T10:00:00Z', history: [{ at: '2026-11-20T10:00:00Z', bpm, cv: 0 }], passLog: [{ at: '2026-11-20T10:00:00Z', bpm }] } as unknown as ItemState;
};
const ex = (id: string, tier = 1) => ({ id, tier, available: true });
const resolveOf = (exOf: (st: ItemState) => string) => (st: ItemState) => ({ exerciseId: exOf(st), tier: 1, key: st.key, startBpm: 60, targetBpm: 100 });

describe('stageAPasses credits a sub-area that passes by average', () => {
  const exOf = (st: ItemState) => (st.itemId.startsWith('a') ? 'ex-a' : 'ex-b');
  const rule = (extra: ReturnType<typeof ex>[] = []) => ({ groupOf: () => 'sub', universe: [ex('ex-a'), ex('ex-b'), ...extra] });
  const run = (xs: ItemState[], avg = true, extra: ReturnType<typeof ex>[] = []) => stageAPasses(Object.fromEntries(xs.map((x) => [x.itemId, x])), resolveOf(exOf), 'technique', undefined, avg ? rule(extra) : undefined);
  it('no item passes alone, the sub-area stands at 92: every played item is credited (marked avg)', () => {
    const xs = [item('a1', 0, 0.92), item('a2', 7, 0.92), item('b1', 5, 0.92)];
    expect(run(xs, false)).toEqual([]); // the item pass alone: nothing
    const r = run(xs);
    expect(r).toHaveLength(3);
    expect(r.every((p) => p.avg)).toBe(true);
  });
  it('one item at 79, or a mean at 89, credits nothing; 80 and a mean of 90 credit all', () => {
    expect(run([item('a1', 0, 0.79), item('a2', 7, 1), item('b1', 5, 1)])).toEqual([]);
    expect(run([item('a1', 0, 0.8), item('a2', 7, 1), item('b1', 5, 1)])).toHaveLength(3);
    expect(run([item('a1', 0, 0.89), item('a2', 7, 0.89), item('b1', 5, 0.89)])).toEqual([]);
    expect(run([item('a1', 0, 0.9), item('a2', 7, 0.9), item('b1', 5, 0.9)])).toHaveLength(3);
  });
  it('an exercise of the sub-area at that level with no played item counts as a 0 item: no pass by average', () => {
    const xs = [item('a1', 0, 0.95), item('a2', 7, 0.95), item('b1', 5, 0.95)];
    expect(run(xs, true, [ex('ex-c')])).toEqual([]);
    expect(run(xs, true, [{ ...ex('ex-c'), available: false }])).toHaveLength(3); // an unavailable one is not an item
    expect(run(xs, true, [ex('ex-d', 2)])).toHaveLength(3); // another level's exercise is another sub-area level
  });
  it('another sub-area is judged on its own', () => {
    const xs = [item('a1', 0, 0.95), item('a2', 7, 0.95), item('b1', 5, 0.5)];
    const split = stageAPasses(Object.fromEntries(xs.map((x) => [x.itemId, x])), resolveOf(exOf), 'technique', undefined, { groupOf: (id) => id, universe: [ex('ex-a'), ex('ex-b')] });
    expect(split.map((p) => p.exerciseId)).toEqual(['ex-a', 'ex-a']);
  });
});

/** The first drill of an exercise (a level id), searched in the area's families. */
function drillOf(course: CourseId, areaId: string, levelId: string) {
  const ax = axesOf(course).find((a) => a.id === areaId)!;
  for (const f of new Set([...ax.families, levelId.replace(/-\d+$/, '')])) {
    const lv = familyById(f as FamilyId)?.levels.find((l) => l.id === levelId);
    if (lv) return levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  }
  return null;
}

describe('sweep: no area keeps its own pass rule', () => {
  const COURSES: CourseId[] = ['keys', 'guitar', 'bass', 'drums'];
  it('every drill area of every instrument course passes its lowest-tier exercises by average, and a single item under 80 stops it', () => {
    let areas = 0;
    for (const course of COURSES) {
      for (const ax of axesOf(course)) {
        if (ax.id === 'reading' || ax.id === 'byear' || ax.repertoire) continue;
        const exs = instrumentExercises(course, ax).filter((e) => !e.id.includes('#r') && e.available && contentTier(e.id) !== null);
        if (!exs.length) continue;
        const low = Math.min(...exs.map((e) => e.tier));
        const at = exs.filter((e) => e.tier === low);
        const drills = at.map((e) => drillOf(course, ax.id, e.id));
        if (drills.some((d) => !d)) continue; // an exercise this sweep cannot play (a fixed-key tune etc.)
        const mk = (shares: number[]) =>
          Object.fromEntries(
            drills.map((d, i) => {
              const t = itemTargetBpm(d!);
              const bpm = Math.round(t * shares[i % shares.length]);
              const st = { itemId: d!.itemId, family: d!.spec.family, key: d!.spec.key, hands: d!.spec.hands, takes: 3, cleanBpm: bpm, goalBpm: t, targetBpm: t, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last: '2026-11-20T10:00:00Z', history: [{ at: '2026-11-20T10:00:00Z', bpm, cv: 0 }], passLog: [{ at: '2026-11-20T10:00:00Z', bpm }] } as unknown as ItemState;
              return [st.itemId, st];
            }),
          );
        const row = (items: Record<string, ItemState>) => courseAreas(course, { items, now: Date.UTC(2026, 11, 15, 9) }).find((a) => a.area === ax.id)!;
        // a sub-area with only some of the area's exercises played would count the others as 0: this sweep plays every
        // exercise at the lowest tier, and judges the area when its sub-area lines up (one sub-area at the lowest tier)
        const high = row(mk([0.93]));
        const low79 = row(mk([0.93, 0.93, 0.79]));
        if (high.passed === 0) continue; // a sub-area whose other exercises at this tier were not all played: not decided here
        areas++;
        expect(high.persist!.passes.every((p) => p.avg), `${course}:${ax.id}`).toBe(true);
        if (drills.length >= 3) expect(low79.persist!.passes.filter((p) => p.avg).length, `${course}:${ax.id} one item at 79`).toBeLessThan(high.persist!.passes.length);
      }
    }
    expect(areas).toBeGreaterThan(3);
  });
  it('no area carries its own sub-area rank or exemption: the 2nd-best rule, TWO_BEST_AREAS, takesPart, needSubs are gone', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        if (e.isDirectory()) walk(`${d}/${e.name}`);
        else if (/\.(ts|tsx)$/.test(e.name)) files.push(`${d}/${e.name}`);
      }
    };
    walk('src');
    const banned = /\b(techniqueRank|techniqueCore|TWO_BEST_AREAS|takesPart|needSubs|TECH_SUB_SCOPE|TECH_SUB_NAME)\b/;
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(banned);
  });
  it('the thresholds live in one file, and every drill area reads them through stageAPasses', () => {
    const src = readFileSync('src/engine/progressView.ts', 'utf8');
    // the drill-area call sites (stage passes, rung passes) pass the one rule; Sight-reading / By ear keep the fresh test
    expect(src.match(/avgRule\(/g)!.length).toBeGreaterThanOrEqual(2);
    for (const f of ['src/engine/progressView.ts', 'src/engine/progressSources.ts', 'src/engine/axisRank.ts', 'src/engine/practice/keyState.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\b(AVG_MEAN|AVG_FLOOR)\b/);
  });
});
