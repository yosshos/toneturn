import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { buildPath, type PathInput } from '../src/engine/path';
import { addSession, canRescale, LIMITS, nextForBlock, rescale, startRun, suggestWorkout, total, type Block } from '../src/engine/workout2';

const now = new Date('2026-11-07T12:00:00Z');
const pin: PathInput = { track: 'hobby', hidden: [], noSing: false, noMic: false, priorities: ['time', 'pitch', 'memory', 'reading', 'voice', 'creative', 'instrument'], packs: [], plays: [], minutes: 10, ratings: {}, events: [], facts: {}, keep: [], reviewDue: 0, now };
const view = buildPath(pin);
const sugg = (t: number, extra: Partial<Parameters<typeof suggestWorkout>[0]> = {}) => suggestWorkout({ total: t, priorities: pin.priorities, reviewsDue: 0, singer: false, view, ...extra });

describe("today's workout (spec AH)", () => {
  it('suggestions have the exact shapes and sum to the total (W4)', () => {
    for (const t of [5, 10, 15, 20, 30, 45, 60]) {
      const bs = sugg(t);
      expect(total(bs), `total ${t}`).toBe(t);
      expect(bs.every((b) => b.minutes >= LIMITS.minBlock), `min ${t}`).toBe(true);
      expect(bs.some((b) => b.target.kind === 'path'), `path ${t}`).toBe(true);
    }
    // SPEC-PATH-ROLE §3: a new player (nothing opened) — the path with the strengthen share too; SPEC-PRACTICE-SESSION
    // §3.3: 10 minutes is the most needed block (a review only when due), a game ends the session from 30 minutes.
    expect(sugg(10).map((b) => b.target.kind)).toEqual(['path']);
    expect(sugg(10, { reviewsDue: 2 }).map((b) => b.target.kind)).toEqual(['warmup', 'path']);
    expect(sugg(30).at(-1)!.target.kind).toBe('game');
  });
  it('rescale keeps locked blocks, ≥ 2 each, sums exactly; refuses what cannot fit (W5)', () => {
    const bs: Block[] = sugg(20).map((b, i) => (i === 1 ? { ...b, locked: true } : b));
    for (const t of [10, 15, 30, 60]) {
      const r = rescale(bs, t);
      if (canRescale(bs, t)) {
        expect(total(r)).toBe(t);
        expect(r[1].minutes).toBe(bs[1].minutes);
        expect(r.every((b) => b.minutes >= 2)).toBe(true);
      }
    }
    expect(canRescale([{ id: 'a', target: { kind: 'path' }, minutes: 10, locked: true }, { id: 'b', target: { kind: 'warmup' }, minutes: 2 }], 5)).toBe(false);
  });
  it('blocks serve path steps of the current unit first (§9.1), the Path block in order', () => {
    const cur = view.units.find((u) => u.status === 'current')!;
    const area = cur.steps.find((x) => x.step.kind !== 'check')!.step.domain;
    const got = nextForBlock({ id: 'x', target: { kind: 'area', area }, minutes: 3 }, view, new Set());
    expect(got && 'step' in got && got.unitId).toBe(cur.id);
    expect(got && 'step' in got && got.step.step.domain).toBe(area);
    const pathNext = nextForBlock({ id: 'p', target: { kind: 'path' }, minutes: 3 }, view, new Set());
    expect(pathNext && 'step' in pathNext && pathNext.step.step.id).toBe(cur.steps[0].step.id);
  });
  it('the run: time-boxed blocks, active time capped per item', () => {
    let r = startRun('2026-11-07', [{ id: 'a', target: { kind: 'path' }, minutes: 2 }, { id: 'b', target: { kind: 'warmup' }, minutes: 2 }]);
    r = addSession(r, 30 * 60000, 1, 1); // a long idle session counts at most 60 s per item
    expect(r.at).toBe(0);
    r = addSession(r, 90000, 6, 5);
    expect(r.at).toBe(1);
    r = addSession(r, 200000, 6, 6);
    expect(r.finished).toBe(true);
  });
});
