// AUDIT-UNIFY step 7: the learner profile's maths over the one take record.
import { describe, expect, it } from 'vitest';
import type { TakeRecord } from '../src/engine/takes/read';
import { learnerProfile, NPB_GUESS, speedOf } from '../src/engine/takes/profile';
import { tempoBand } from '../src/engine/drills/analyze';

const H = 3_600_000;
const T0 = Date.parse('2026-12-01T08:00:00Z');
const at = (h: number) => new Date(T0 + h * H).toISOString();
const take = (h: number, o: Partial<TakeRecord>): TakeRecord => ({ at: at(h), course: 'keys', kind: 'technique', area: 'keys:technique', itemId: 'scales:maj:0:RL', key: 0, bpm: null, nps: null, verdict: 'clean', accuracy: null, timing: null, cold: null, channel: null, source: 'drillItems', ...o });

describe('per area', () => {
  const takes = [
    take(-40 * 24, { nps: 7 }), // 40 days ago: the best ever, not recent
    take(0, { nps: 4, cold: true }),
    take(0.2, { nps: 5, cold: false }),
    take(0.3, { nps: 6, verdict: 'not' }), // a miss is no clean speed
    take(24, { nps: 4.5, cold: true }),
    take(24.1, { nps: 5.5, cold: false }),
  ];
  const a = learnerProfile(takes).areas['keys:technique'];
  it('best clean ever; recent = the median of the recent sessions\' best clean takes', () => {
    expect(a.bestNps).toBe(7);
    expect(a.recentNps).toBe(5.25);
  });
  it('cold and warm bests, sessions, takes, clean takes, last seen', () => {
    expect(a.coldNps).toBe(4.5);
    expect(a.warmNps).toBe(7);
    expect(a).toMatchObject({ sessions: 3, takes: 6, clean: 5, lastSeen: at(24.1), estimated: false });
  });
  it('a take with ♩ only reads at NPB_GUESS notes a beat, and says so', () => {
    expect(speedOf({ nps: null, bpm: 90 })).toEqual({ nps: (90 * NPB_GUESS) / 60, estimated: true });
    expect(speedOf({ nps: null, bpm: null })).toBeNull();
    expect(learnerProfile([take(0, { bpm: 90 })]).areas['keys:technique']).toMatchObject({ bestNps: 3, estimated: true });
  });
});

describe('per course', () => {
  const piece = (h: number, part: string, bpm: number, verdict: TakeRecord['verdict'], itemId = 'own:p1'): TakeRecord =>
    take(h, { kind: 'piece', area: 'keys:repertoire', source: 'pieces', itemId, part, bpm, verdict, target: 100, level: 2, npb: 2, nps: (bpm * 2) / 60 });
  const p = learnerProfile(
    [
      take(0, { nps: 5 }),
      take(24, { nps: 6 }),
      piece(1, 'c0', 70, 'clean'),
      piece(1.1, 'c0', 80, 'clean'),
      piece(1.2, 'c1', 60, 'clean'),
      piece(1.3, 'c1', 75, 'not'),
      piece(1.4, 'c2', 90, 'clean'),
    ],
    { reading: { keys: 3, guitar: null } },
  );
  const c = p.courses.keys!;
  it('the reading level as passed in (the profile never rebuilds the rank)', () => {
    expect(c.readingLevel).toBe(3);
    expect(p.courses.guitar).toMatchObject({ readingLevel: null, pieces: [], techNps: { best: null, recent: null } });
  });
  it('technique speed and its tempo band', () => {
    expect(c.techNps).toEqual({ best: 6, recent: 5.5, estimated: false });
    expect(c.techBand).toEqual({ best: tempoBand(6), recent: tempoBand(5.5) });
  });
  it('a piece: the median of its chunks\' best clean tempo over the target', () => {
    // chunks' best clean: c0 80, c1 60 (the 75 was not clean), c2 90 → median 80 → 0.8
    expect(c.pieces).toEqual([{ itemId: 'own:p1', target: 100, level: 2, npb: 2, reached: 0.8, sessions: 1, lastSeen: at(1.4) }]);
  });
  it('the sessions of the course (2 h apart starts a new one)', () => {
    // hours 0–1.4 and hour 24
    expect(c.sessions).toBe(2);
  });
});
