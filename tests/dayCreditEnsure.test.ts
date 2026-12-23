// SPEC-CROSS-MODULE-CREDIT §2.6: the first credit of the day builds the plan with Today's builder, from the state before
// the take; no daily length → no plan, the take is logged with no match (and no note).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Progress } from '../src/storage/progress';
import type { DayPlan } from '../src/engine/dayCredit';

let P: Progress = { axisRows: {} } as unknown as Progress;
vi.mock('../src/ui/services', () => ({
  store: {
    loadProgress: async () => P,
    updateProgress: async (f: (p: Progress) => Progress) => (P = await f(P)),
  },
}));
vi.mock('../src/ui/axisWriters', () => ({ axisDeviceId: () => 'devA' }));
vi.mock('../src/ui/activity', () => ({ activeSince: () => 30000 }));

const { recordTake, setDayCreditHost, dayCreditOf, dayProgressOf, factOfTakeEnd } = await import('../src/ui/dayCreditStore');
const DAY = '2026-12-14';
const NOW = new Date(2026, 11, 14, 19, 0, 0).getTime();
const ITEM = 'scales:scale:1:RL:o2';
const todayPlan = (): DayPlan => ({ course: 'keys', created: new Date(NOW).toISOString(), device: 'devA', rev: 0, total: 15, blocks: [{ id: 'keys-1', target: { kind: 'keys' }, minutes: 10, items: [ITEM] }, { id: 'improv-1', target: { kind: 'improv', mode: 'improv' }, minutes: 5 }], cells: [], week: { root: 1, group: 'major' }, at: 0 });

beforeEach(() => {
  P = { axisRows: {} } as unknown as Progress;
});

describe('ensureDayPlan / recordTake', () => {
  it('the first credit builds the plan from the state before the take, and the plan is what Today shows', async () => {
    const seen: number[] = [];
    setDayCreditHost({
      buildPlan: () => {
        // the take is not in the log yet when the plan is built
        seen.push(Object.keys(dayCreditOf(P, DAY)?.log ?? {}).length);
        return todayPlan();
      },
      course: () => 'keys',
    });
    const m = await recordTake({ course: 'keys', module: 'drills-key', sitting: 's1', item: ITEM, activeMs: 30000, soundingMs: 20000 }, NOW);
    expect(seen).toEqual([0]);
    expect(m).toEqual({ kind: 'block', blockKey: 'keys-1' });
    expect(dayCreditOf(P, DAY)?.plan).toEqual([todayPlan()]);
    // a second take reuses the stored plan (the builder is not asked again)
    await recordTake({ course: 'keys', module: 'drills-key', sitting: 's1', item: ITEM, activeMs: 30000, soundingMs: 20000 }, NOW + 30000);
    expect(seen).toEqual([0]);
    expect(dayProgressOf(P, 'keys', DAY)!.progress.blocks[0].credited).toBe(60000);
  });
  it('inside a live block the take adds no minutes: the run books them (played run 2026-12-23, a 2 min block over after 78 s)', async () => {
    let live = true;
    const plan = (): DayPlan => ({ ...todayPlan(), blocks: [{ id: 'rep', target: { kind: 'improv', mode: 'repertoire', piece: 'lib:x' }, minutes: 2 }] });
    setDayCreditHost({ buildPlan: plan, course: () => 'keys', inRun: () => live });
    const take = { course: 'keys', module: 'piece', sitting: 'p1', piece: 'lib:x', activeMs: 30000, soundingMs: 20000 } as const;
    const credited = () => dayProgressOf(P, 'keys', DAY)!.progress.blocks[0].credited;
    // the run's own booking of the 30 s, and the coach's take of the same 30 s
    await recordTake({ course: 'keys', module: 'workout', sitting: 'w1', block: 'rep', activeMs: 30000, soundingMs: 30000 }, NOW);
    expect(await recordTake(take, NOW)).toEqual({ kind: 'block', blockKey: 'rep' });
    expect(credited()).toBe(30000);
    // what sounded is still in the log (the warm-up rule reads it)
    expect(Object.values(dayCreditOf(P, DAY)!.log).some((r) => r.f.module === 'piece' && r.e === 20000)).toBe(true);
    // outside the workout the same take fills the block
    live = false;
    await recordTake(take, NOW + 60000);
    expect(credited()).toBe(60000);
  });
  it('no daily length (the builder has no plan): logged with no match, no plan, no note', async () => {
    setDayCreditHost({ buildPlan: () => null, course: () => 'keys' });
    const m = await recordTake({ course: 'keys', module: 'drills-key', sitting: 's1', item: 'scales:scale:0:RL:o2', activeMs: 30000, soundingMs: 20000 }, NOW);
    expect(m).toEqual({ kind: 'off', reason: 'none', planTarget: { kind: 'none' } });
    expect(dayCreditOf(P, DAY)?.plan).toBeUndefined();
    expect(Object.keys(dayCreditOf(P, DAY)!.log)).toHaveLength(1);
  });
  it('store take ends become facts: games, voice, lessons, path steps, the review session; piece minutes (the coach credits each take), the off-app log and tools do not', () => {
    const h = { course: () => 'keys' as const, isPathStep: (id: string) => id === 'u1-s2' };
    const res = (lessonId: string) => ({ lessonId, lessonVersion: 1, sessionId: 'x', completedAt: new Date(NOW).toISOString(), firstTry: 1, total: 1, xp: 0, missed: [], course: 'ear' as const, durationMs: 60000, items: [{ id: 'q', skill: 'intervals' as const, difficulty: 1, correct: true, tag: '' }] });
    expect(factOfTakeEnd({ kind: 'game', game: 'rush', detail: {}, tool: false }, h, NOW)).toMatchObject({ module: 'game', game: 'rush', course: 'keys' });
    expect(factOfTakeEnd({ kind: 'game', game: 'cadence-builder', detail: {}, tool: true }, h, NOW)).toBeNull();
    expect(factOfTakeEnd({ kind: 'vocal', r: { ...res('vocal-3'), course: 'voice' }, takes: 3 }, h, NOW)).toMatchObject({ module: 'voice', course: 'voice' });
    expect(factOfTakeEnd({ kind: 'result', r: res('ear-intervals-1') }, h, NOW)).toMatchObject({ module: 'ear', skill: 'intervals', area: 'pitch', activeMs: 60000 });
    expect(factOfTakeEnd({ kind: 'result', r: res('u1-s2') }, h, NOW)).toMatchObject({ module: 'path', path: 'u1-s2' });
    expect(factOfTakeEnd({ kind: 'result', r: { ...res('log:piece'), course: 'keys' } }, h, NOW)).toBeNull();
    expect(factOfTakeEnd({ kind: 'result', r: res('review') }, h, NOW)).toMatchObject({ module: 'ear', item: 'review', skill: 'intervals' });
    expect(factOfTakeEnd({ kind: 'result', r: res('log:practice') }, h, NOW)).toBeNull();
  });
});
