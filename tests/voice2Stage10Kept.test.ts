// Review round 2 of SPEC-VOICE-2 stages 6/10a/10d ([[never-lose-progress]]): stage 10 put 2423/2424 between 202 and 203,
// 2425 between 204 and 1701, and 2411–2416 / 2421–2422 before 1101 / 201. A learner who passed or sang there before the
// release keeps those levels open; one who starts after the release follows the new order.
import { describe, expect, it } from 'vitest';
import { familyOfRef, ORDER_BEFORE_STAGE10, STAGE10_RELEASE_AT, VOICE2_BUILT_SINCE, voiceLevelUnlocked } from '../src/engine/voiceFamilies';
import { voiceDone, voiceKeptOpen } from '../src/storage/drillStarts';
import type { Progress } from '../src/storage/progress';

const BEFORE = '2026-12-04T10:00:00.000Z';
const AFTER = '2026-12-07T10:00:00.000Z';
type P = Pick<Progress, 'axisRows' | 'vocal'>;
const take = (level: number, at: string) => ({ level, at, itemId: `x${level}`, score: 0.9 });
const learner = (passed: number[], takes: { level: number; at: string }[], axisRows: P['axisRows'] = {}): P => ({ axisRows, vocal: { best: {}, passed, takes: takes.map((t) => take(t.level, t.at)) } as unknown as P['vocal'] });
const open = (p: P, ref: number) => {
  const f = familyOfRef(ref)!;
  return voiceLevelUnlocked(f, ref, voiceDone(f.id, p, undefined), voiceKeptOpen(p));
};

describe('stage 10 keeps what was open before its release', () => {
  it('the release time is the one the new levels are placed from', () => {
    for (const ref of [2411, 2412, 2413, 2414, 2415, 2416, 2421, 2422, 2423, 2424, 2425]) expect(parseInt(VOICE2_BUILT_SINCE[ref], 36) * 1000).toBe(Date.parse(STAGE10_RELEASE_AT));
    // the frozen orders are the shown orders without the stage 10 levels
    for (const [id, o] of Object.entries(ORDER_BEFORE_STAGE10)) {
      expect(familyOfRef(o[0])!.id).toBe(id);
      expect(familyOfRef(o[0])!.refs.filter((r) => r < 2400 || r > 2499)).toEqual(o);
    }
  });

  it('203 stays open for a learner who passed 201 and 202 before the release (2423 and 2424 not done)', () => {
    const p = learner([201, 202], [
      { level: 201, at: BEFORE },
      { level: 202, at: BEFORE },
    ]);
    expect(open(p, 203)).toBe(true);
    expect(open(p, 2423)).toBe(true); // the next new level, by 202 done
    expect(open(p, 204)).toBe(false); // 203 not passed yet
  });

  it('the same passes after the release follow the new order: 203 waits for 2424', () => {
    const p = learner([201, 202], [
      { level: 201, at: AFTER },
      { level: 202, at: AFTER },
    ]);
    expect(open(p, 203)).toBe(false);
  });

  it('a sticky pass record dated before the release counts (another device), one after it does not', () => {
    const rows = (at: number) => ({ 'ax:voice:store': { kind: 'store', passes: { harmony: [{ exerciseId: 'vocal:204', tier: 3, key: null, at }] } } }) as unknown as P['axisRows'];
    expect(open(learner([], [], rows(Date.parse(BEFORE))), 1701)).toBe(true);
    expect(open(learner([], [], rows(Date.parse(AFTER))), 1701)).toBe(false);
  });

  it('203 practised (a take of it) stays open, before or after the release', () => {
    expect(open(learner([], [{ level: 203, at: AFTER }]), 203)).toBe(true);
  });

  it('v-time: 1101 stays open once anything at or after it was sung or passed before the release; a new learner follows the planned order', () => {
    expect(open(learner([], [{ level: 1103, at: BEFORE }]), 1101)).toBe(true);
    expect(open(learner([1104], [{ level: 1104, at: BEFORE }]), 1101)).toBe(true);
    expect(open(learner([1101], [{ level: 1101, at: BEFORE }]), 1102)).toBe(true);
    expect(open(learner([], []), 1101)).toBe(false);
    expect(open(learner([], [{ level: 1103, at: AFTER }]), 1101)).toBe(false);
    // and 201 likewise
    expect(open(learner([], [{ level: 202, at: BEFORE }]), 201)).toBe(true);
    expect(open(learner([], []), 201)).toBe(false);
  });
});
