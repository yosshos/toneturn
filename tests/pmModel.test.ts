// docs/SPEC-PROGRESS-MODEL.md v12.18 §2 (phase 1 engine) and SPEC-SKILL-MAP §4.3–§4.5 (Stage A core): G5 model rules.
import { describe, expect, it } from 'vitest';
import { areaRecOf, areaShown, barView, courseLevel, courseLevelsPayload, gradeHint, isCounted, levelUpRewards, levelUpsFor, majorityLevel, majorityNeed, mergeCourseHW, mergeHW, mergeLevelUps, nextCourseHW, placedMarker, seedCourseHW, type AreaLevel, type LevelUp } from '../src/engine/progressModel';
import { axisRankStageA, instrumentAreaLevel, mergePassRecords, techniqueRank, type AxisExercise, type AxisPass } from '../src/engine/axisRank';

describe('§2.3 course level: the majority rule (G5)', () => {
  it('the §2.3 table', () => {
    expect(majorityLevel([3, 3, 3, 2, 2, 2, 2, 1])).toBe(2);
    expect(majorityLevel([3, 3, 3, 3, 3, 2, 2, 1])).toBe(3);
    expect(majorityLevel([4, 4, 0, 0, null, null])).toBe(0);
    expect(majorityLevel([5, 5, 5, 4, 4, 3, 3, 3, 2])).toBe(4);
    expect([8, 6, 4, 2, 9, 7, 5].map(majorityNeed)).toEqual([5, 4, 3, 2, 5, 4, 3]);
    expect(majorityLevel([])).toBeNull();
    expect(majorityLevel([null, null, 1])).toBeNull();
  });
  it('m7: guitar Improvisation gated (N 8 → 7) stays 2; an unrelated level-up does not release 3 (needs 5 of 8)', () => {
    const hw = { l: 2, nLast: 8 };
    const n7 = [3, 3, 3, 3, 2, 2, 2];
    expect(majorityLevel(n7)).toBe(3);
    expect(nextCourseHW(hw, n7, false).hw).toEqual(hw);
    const afterRise = [3, 3, 3, 3, 3, 2, 2].map((x, i) => (i === 6 ? 2 : x)); // another area 2 → 3
    expect(nextCourseHW(hw, [3, 3, 3, 3, 2, 2, 2].map((x, i) => (i === 4 ? 2 : x)), true).rose).toBe(false);
    const r = nextCourseHW(hw, afterRise, true);
    expect(r.rose).toBe(true); // 5 of 7 at Level 3, and 5 > 8 / 2
    expect(r.hw).toEqual({ l: 3, nLast: 7 });
  });
  it('courseHW never drops; no area rise → no write; the fallback writes nothing', () => {
    const hw = { l: 3, nLast: 5 };
    expect(nextCourseHW(hw, [1, 1, 1, 1, 1], true).hw).toEqual(hw);
    expect(nextCourseHW(hw, [5, 5, 5, 5, 5], false).hw).toEqual(hw);
    expect(mergeCourseHW({ l: 2, nLast: 8 }, { l: 3, nLast: 7 })).toEqual({ l: 3, nLast: 7 });
    expect(seedCourseHW([2, 2, 1])).toEqual({ l: 2, nLast: 3 });
    const v = courseLevel([{ area: 'time', status: 'started', level: null }], null, { practised: true });
    expect(v.level).toBeNull();
    expect(v.fallback).toBe('first-steps');
    expect(courseLevel([], null, { practised: false }).fallback).toBe('later');
  });
  it('counted areas: Repertoire, not-measured, opens-later, gated Improvisation and placed-only are out (pm-course-placed-only)', () => {
    expect(isCounted({ area: 'repertoire', status: 'ranked' })).toBe(false);
    expect(isCounted({ area: 'chordmelody', status: 'opens-later' })).toBe(false);
    expect(isCounted({ area: 'improv', status: 'ranked', gated: true })).toBe(false);
    expect(isCounted({ area: 'improv', status: 'placed-only' })).toBe(false);
    // Ear, Improvisation placed-only: N 6 → 5, levels 3 3 3 2 2 → course 3
    const areas = [3, 3, 3, 2, 2].map((l, i) => ({ area: `a${i}`, status: 'ranked' as const, level: l }));
    const v = courseLevel([...areas, { area: 'improv', status: 'placed-only', level: null }], { l: 3, nLast: 5 }, { practised: true });
    expect(v.counted).toBe(5);
    expect(v.computed).toBe(3);
    expect(v.atLevel).toBe(3);
    expect(v.bar).toEqual({ next: 4, have: 0, need: 3 });
  });
});

describe('§2.2 / §2.9 the shown area level', () => {
  it('Stage A: max(shownHW, rank); never falls; provisional', () => {
    expect(areaShown({ stage: 'A', shownHW: 3, rankA: 2 })).toMatchObject({ level: 3, rose: false, provisional: true, basis: 'warm' });
    expect(areaShown({ stage: 'A', shownHW: 2, rankA: 4 })).toMatchObject({ level: 4, shownHW: 4, rose: true });
    expect(areaShown({ stage: 'A', shownHW: null, rankA: null }).level).toBeNull();
  });
  it('Stage B: a rise below the shown level is no rise (R7); provisional while rankB < shownAtEpoch (m8)', () => {
    const s = areaShown({ stage: 'B', shownHW: 4, stageAFrozen: 4, rankB: 3, shownAtEpoch: 4 });
    expect(s).toMatchObject({ level: 4, rose: false, provisional: true, basis: 'cold' });
    expect(areaShown({ stage: 'B', shownHW: 4, stageAFrozen: 4, rankB: 4, shownAtEpoch: 4 }).provisional).toBe(false);
    expect(mergeHW(2, null)).toBe(2);
    expect(mergeHW(2, 5)).toBe(5);
  });
  it('placed is hollow only above the reached level', () => {
    expect(placedMarker(null, 3)).toEqual({ show: true, tier: 3 });
    expect(placedMarker(3, 3).show).toBe(false);
    expect(placedMarker(4, 3).show).toBe(false);
    expect(placedMarker(2, null).show).toBe(false);
  });
});

describe('§2.8 level-ups', () => {
  const at = '2026-12-01T10:00:00.000Z';
  it('a Level 0 rise gives no moment and no XP (D5); one area rise that lifts the course counts 1 in Momentum (M9)', () => {
    const r0 = levelUpsFor({ course: 'keys', before: { time: null }, after: { time: 0 }, courseBefore: null, courseAfter: null, at, day: '2026-12-01' });
    const w0 = levelUpRewards(r0);
    expect(w0.moments).toHaveLength(0);
    expect(w0.xp).toBe(0);
    expect(w0.sessionLines).toHaveLength(1);
    const r = levelUpsFor({ course: 'keys', before: { time: 2, harmony: 3 }, after: { time: 3, harmony: 3 }, courseBefore: 2, courseAfter: 3, at, day: '2026-12-01' });
    expect(r.map((x) => x.id)).toEqual(['keys:time:3', 'keys:*:3']);
    const w = levelUpRewards(r);
    expect(w.momentum).toBe(1);
    expect(w.xp).toBe(100);
    expect(w.courseLine?.area).toBe('*');
    expect(levelUpRewards(r, new Set(['keys:time:3'])).xp).toBe(0);
  });
  it('a jump writes one record for the top level; the first derivation writes nothing', () => {
    const r = levelUpsFor({ course: 'guitar', before: { time: 1 }, after: { time: 4 }, courseBefore: 1, courseAfter: 1, at, day: '2026-12-01' });
    expect(r).toEqual([{ id: 'guitar:time:4', course: 'guitar', area: 'time', from: 1, to: 4, at, day: '2026-12-01' }]);
    expect(levelUpsFor({ course: 'guitar', before: {}, after: { time: 4 }, courseBefore: null, courseAfter: 2, at, day: 'x', first: true })).toEqual([]);
  });
  it('a course rise caused only by a Level 0 rise is a SessionEnd line (pm-levelup-course-record)', () => {
    const r = levelUpsFor({ course: 'drums', before: { coord: null }, after: { coord: 0 }, courseBefore: null, courseAfter: 0, at, day: 'd' });
    const w = levelUpRewards(r);
    expect(w.moments).toHaveLength(0);
    expect(w.sessionLines.map((x) => x.area)).toEqual(['coord', '*']);
    expect(w.momentum).toBe(0);
  });
  it('merge: union by id, earliest at wins whole, idempotent and order-free', () => {
    const a: LevelUp = { id: 'keys:time:3', course: 'keys', area: 'time', from: 2, to: 3, at: '2026-12-02T00:00:00Z', day: '2026-12-02' };
    const b: LevelUp = { ...a, from: 1, at: '2026-12-01T00:00:00Z', day: '2026-12-01' };
    const c: LevelUp = { ...a, id: 'keys:*:2', area: '*', to: 2 };
    expect(mergeLevelUps([a], [b, c])).toEqual(mergeLevelUps([c, b], [a]));
    expect(mergeLevelUps([a], [b]).find((x) => x.id === a.id)).toEqual(b);
    expect(mergeLevelUps(mergeLevelUps([a], [b]), [b])).toEqual(mergeLevelUps([a], [b]));
  });
  it('pm-levelup-row-size: 12 areas × 9 levels + 9 course levels at their longest ≤ 24 KB', () => {
    const rows: LevelUp[] = [];
    for (let a = 0; a < 12; a++) for (let l = 0; l <= 8; l++) rows.push({ id: `guitar:${'a'.repeat(15)}${a % 10}:${l}`, course: 'guitar', area: `${'a'.repeat(15)}${a % 10}`, from: l - 1, to: l, at: '2026-12-31T23:59:59.999Z', day: '2026-12-31' });
    for (let l = 0; l <= 8; l++) rows.push({ id: `guitar:*:${l}`, course: 'guitar', area: '*', from: l - 1, to: l, at: '2026-12-31T23:59:59.999Z', day: '2026-12-31' });
    expect(JSON.stringify(rows).length).toBeLessThanOrEqual(24 * 1024);
  });
});

describe('bar to next (SM §4.5, D3: promotion, not full bars)', () => {
  it('≤ 0.95, drawn ≤ 92 %, nothing drawn at have = 0, never backward, full only at the top', () => {
    const b = barView({ next: 3, have: 3, need: 3, conditions: { apply: 1, met: 1 } })!;
    expect(b.into).toBe(0.95);
    expect(b.drawn).toBe(0.92);
    expect(barView({ next: 3, have: 0, need: 3 })!.drawn).toBeNull();
    const back = barView({ next: 3, have: 1, need: 3, barHW: { next: 3, into: 0.6 } })!;
    expect(back.into).toBe(0.6);
    expect(barView({ next: 4, have: 1, need: 3, barHW: { next: 3, into: 0.6 } })!.into).toBeCloseTo(1 / 3);
    expect(barView({ next: 8, have: 3, need: 3, atTop: true })!.drawn).toBe(1);
    expect(barView({ next: null, have: 0, need: 0 })).toBeNull();
  });
});

describe('§2.4 grade hint; §2.10 AreaRec', () => {
  it('hints', () => {
    expect(gradeHint('keys', 0)).toBeNull();
    expect(gradeHint('keys', 2)).toEqual({ board: 'ABRSM', grade: '2', covers: false });
    expect(gradeHint('keys', 3)?.grade).toBe('3');
    expect(gradeHint('keys', 8)?.grade).toBe('8');
    expect(gradeHint('bass', 8)?.grade).toBe('8+');
    expect(gradeHint('voice', 7)?.board).toBe('RSL Vocals');
    expect(gradeHint('ear', 3)).toBeNull();
    expect(gradeHint('ear', 3, { syllabus: true, reliable: false })).toBeNull();
    expect(gradeHint('ear', 3, { syllabus: true, reliable: true })).toEqual({ board: 'ABRSM aural', grade: '4', covers: true });
  });
  it('AreaRec: p only above l, v on instruments only, i ≤ 0.95', () => {
    const a: AreaLevel = { course: 'keys', area: 'time', level: 2, top: 8, status: 'ranked', placed: 4, provisional: true, bar: { next: 3, have: 2, need: 3, into: 0.97, missing: [] }, counted: true, basis: 'warm', lastUp: '2026-12-01T10:00:00Z' };
    expect(areaRecOf(a)).toEqual({ l: 2, i: 0.95, p: 4, v: 1, u: '2026-12-01' });
    expect(areaRecOf({ ...a, course: 'ear', placed: 1, provisional: true })).toEqual({ l: 2, i: 0.95, u: '2026-12-01' });
    expect(courseLevelsPayload([{ course: 'keys', level: 2, areas: [a] }]).keys.l).toBe(2);
  });
});

describe('Stage A axis rank core (SM §4.3–§4.5)', () => {
  const ex = (id: string, tier: number, extra: Partial<AxisExercise> = {}): AxisExercise => ({ id, tier, keys: 12, available: true, ...extra });
  const p = (exerciseId: string, tier: number, key: number, at = 1, extra: Partial<AxisPass> = {}): AxisPass => ({ exerciseId, tier, key, at, ...extra });
  const cat = [ex('a', 1), ex('b', 1), ex('c', 1), ex('d', 2), ex('e', 2), ex('f', 2), ex('g', 3), ex('h', 3)];
  it('3 exercises at T1 in 2 keys rank T1; the bar names the next tier, never "0 of N"', () => {
    const r = axisRankStageA({ exercises: cat, passes: [p('a', 1, 0), p('b', 1, 5), p('c', 1, 0)], rankHW: null, placedTier: null, courseTop: 8, started: true });
    expect(r.rank).toBe(1);
    expect(r.status).toBe('ranked');
    expect(r.bar?.next).toBe(2);
    expect(r.bar?.drawn).toBeNull(); // have 0 at T2
    expect(r.provisional).toBe(true);
  });
  it('one key only: not ranked, the bar misses a key; nothing passed → started / not-started', () => {
    const r = axisRankStageA({ exercises: cat, passes: [p('a', 1, 0), p('b', 1, 0), p('c', 1, 0)], rankHW: null, placedTier: null, courseTop: 8, started: true });
    expect(r.rank).toBeNull();
    expect(r.status).toBe('started');
    expect(r.bar?.missing).toContain('key');
    expect(axisRankStageA({ exercises: cat, passes: [], rankHW: null, placedTier: null, courseTop: 8, started: false }).status).toBe('not-started');
  });
  it('rank never falls: rankHW stands without passes; thinned-click passes never count', () => {
    expect(axisRankStageA({ exercises: cat, passes: [], rankHW: 2, placedTier: null, courseTop: 8, started: true }).rank).toBe(2);
    const r = axisRankStageA({ exercises: cat, passes: [p('a', 1, 0, 1, { fullClick: false }), p('b', 1, 5), p('c', 1, 0)], rankHW: null, placedTier: null, courseTop: 8, started: true });
    expect(r.rank).toBeNull();
  });
  it('band step: a band-capable exercise in R needs a band take (band-ready); with no source it is waived', () => {
    const bc = [ex('a', 2, { bandCapable: true }), ex('b', 2), ex('c', 2)];
    const passes = [p('a', 2, 0), p('b', 2, 5), p('c', 2, 0)];
    const r = axisRankStageA({ exercises: bc, passes, rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['band'], route: { band: true, recentBandTake: true } });
    expect(r.status).toBe('band-ready');
    expect(r.ready).toBe(2);
    expect(r.rank).toBeNull();
    const ok = axisRankStageA({ exercises: bc, passes: [...passes.slice(1), p('a', 2, 0, 2, { band: true })], rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['band'] });
    expect(ok.rank).toBe(2);
    const none = axisRankStageA({ exercises: [ex('a', 2), ex('b', 2), ex('c', 2)], passes, rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['band'] });
    expect(none.rank).toBe(2);
    expect(none.bandWaived).toBe('no-source');
  });
  it('route waiver is display only: shownRank lifts, rankHW does not', () => {
    const bc = [ex('a', 2, { bandCapable: true }), ex('b', 2), ex('c', 2)];
    const r = axisRankStageA({ exercises: bc, passes: [p('a', 2, 0), p('b', 2, 5), p('c', 2, 0)], rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['band'], route: { band: false, recentBandTake: false } });
    expect(r.shownRank).toBe(2);
    expect(r.rankHW).toBeNull();
    expect(r.bandWaived).toBe('route');
  });
  it('material-top below the course top: no bar', () => {
    const small = [ex('a', 1), ex('b', 1), ex('c', 1)];
    const r = axisRankStageA({ exercises: small, passes: [p('a', 1, 0), p('b', 1, 5), p('c', 1, 0)], rankHW: null, placedTier: null, courseTop: 8, started: true });
    expect(r.status).toBe('material-top');
    expect(r.bar).toBeNull();
  });
  it('technique = 2nd-best sub-area; sticky passes merge by (exercise, key) keeping the earliest', () => {
    expect(techniqueRank([4, 2, 3])).toBe(3);
    expect(techniqueRank([4, null])).toBeNull();
    expect(techniqueRank([5])).toBe(5);
    expect(mergePassRecords([p('a', 1, 0, 5)], [p('a', 1, 0, 3), p('a', 1, 1, 9)]).map((x) => x.at)).toEqual([3, 9]);
  });
  it('instrumentAreaLevel: the row shows max(shownHW, rank) and keeps the placement hollow', () => {
    const core = axisRankStageA({ exercises: cat, passes: [p('a', 1, 0), p('b', 1, 5), p('c', 1, 0)], rankHW: null, placedTier: 3, courseTop: 8, started: true });
    const { row, rose } = instrumentAreaLevel('keys', 'technique', core, 2, 8);
    expect(row.level).toBe(2);
    expect(rose).toBe(false);
    expect(row.placed).toBe(3);
    expect(row.provisional).toBe(true);
  });
});
