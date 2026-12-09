// The research harness's item pass is the app's (2026-12-09): measure/sim/itemPass.ts LIVE replays the cell's takes
// through ladder.ts itemPass — normal 3 takes on 2 days at 95 % with the cold record's pair (two clean day checks on two
// later days, a missed check between resets it; 2026-12-09) and its 2/3 share, the margin (a day's
// first take, cold, clean at ≥ 1.2 × the target), cross-key retention (a sibling key passed by the normal rule; one day
// whose cold take is clean at the full target), and a declared warm-up at ≤ 85 % that never spoils the cold take.
// Owner 2026-12-09: sessions ≥ 2 h apart (measureSession.ts) from the takes' own times; cold by the app's gap rule.
import { describe, expect, it } from 'vitest';
import { DEFAULT_PASS_VARIANT, ItemPassTracker, itemPassAt, PASS_VARIANTS, type Take } from '../src/engine/measure/sim';

const H = (day: number, hour: number) => day * 24 + hour;
const take = (day: number, hour: number, o: Partial<Take> = {}): Take => ({ at: H(day, hour), day, clean: true, cold: false, firstColdOfDay: false, atTarget: true, ...o });
const cold = (day: number, hour: number, o: Partial<Take> = {}) => take(day, hour, { cold: true, firstColdOfDay: true, ...o });
const live = (ts: Take[]) => itemPassAt(ts, 'anyCold', 'LIVE');

describe('LIVE: the harness asks the app', () => {
  // the default stays V1 until the owner decides (22 pinned targets fail under LIVE, itemPass.ts DEFAULT_PASS_VARIANT)
  it('is selectable; V1 stays the default', () => {
    expect(PASS_VARIANTS).toContain('LIVE');
    expect(DEFAULT_PASS_VARIANT).toBe('V1');
  });
  // a session counts toward the spread only with ≥ 3 takes in it (measureSession.ts sessionCounts): 3 here
  const sess = (day: number, h: number, o: Partial<Take> = {}): Take[] => [cold(day, h, o), take(day, h + 0.05), take(day, h + 0.1)];
  // the pass lands on the session's third take (its 3 takes are in)
  const end = (day: number, h: number) => H(day, h + 0.1);
  it('normal: 3 clean takes at target in 2 sessions and two clean independent cold checks in later sessions', () => {
    const d0 = sess(0, 18);
    expect(live(d0)).toBeNull();
    expect(live([...d0, ...sess(1, 18)])).toBeNull();
    expect(live([...d0, ...sess(1, 18), ...sess(2, 18)])).toBe(end(2, 18));
    // a missed check between the two resets the pair; the misses count (the share)
    expect(live([...d0, ...sess(1, 18), ...sess(2, 18, { clean: false }), ...sess(3, 18)])).toBeNull();
    // sessions, not days (owner 2026-12-09): later takes of the same session (< 2 h) are never checks
    expect(live([...d0, take(0, 19), take(0, 19.9), take(0, 21.5)])).toBeNull();
    // two checks of one day 3 h apart share its form: one independent check (ladder.ts independentChecks)
    expect(live([...d0, ...sess(1, 9), ...sess(1, 12)])).toBeNull();
    expect(live([...d0, ...sess(1, 9), ...sess(1, 12), ...sess(1, 18)])).toBe(end(1, 18));
    // a session of one take never counts (no farming one take every 2 h)
    expect(live([...d0, cold(1, 9), cold(1, 18), cold(2, 9), cold(2, 18)])).toBeNull();
  });
  it('the margin: one session, the first take cold and clean at ≥ 1.2 × the target', () => {
    // (a one-session pass needs PASS_TAKES clean takes at the target in it: the session's third)
    expect(live(sess(0, 18, { ratio: 1.25 }))).toBe(H(0, 18.1));
    expect(live(sess(0, 18, { ratio: 1.15 }))).toBeNull();
  });
  it('retention: after a sibling key passed by the normal rule, one session whose cold take is clean at the full target', () => {
    const tr = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => H(2, 18) });
    for (const t of sess(3, 18)) tr.add(t);
    expect(tr.passedBy).toBe('retain');
    expect(tr.normalDay).toBeNull();
    // the cold take only at 95 %: no retention session
    const t2 = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => H(2, 18) });
    for (const t of sess(3, 18, { ratio: 0.96 })) t2.add(t);
    expect(t2.passedAt).toBeNull();
    // before the sibling's pass: none
    const t3 = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => H(5, 18) });
    for (const t of sess(3, 18)) t3.add(t);
    expect(t3.passedAt).toBeNull();
  });
  it('one declared warm-up at ≤ 85 % of the take after it never spoils that cold take (ladder.ts passCold); faster, or two, do', () => {
    const d1 = [...sess(0, 18), ...sess(1, 18)];
    // (the warm-up is a take of the session: its 3 takes are in at the second take after the check)
    expect(live([...d1, take(2, 17.9, { warmUp: true, ratio: 0.8 }), ...sess(2, 18)])).toBe(H(2, 18.05));
    expect(live([...d1, take(2, 17.9, { warmUp: true, ratio: 0.9 }), ...sess(2, 18)])).toBeNull();
    expect(live([...d1, take(2, 17.8, { warmUp: true, ratio: 0.7 }), take(2, 17.9, { warmUp: true, ratio: 0.7 }), ...sess(2, 18)])).toBeNull();
    // a warm-up in an earlier session does not carry over
    expect(live([...d1, take(1, 23, { warmUp: true, ratio: 0.95 }), ...sess(2, 18)])).toBe(end(2, 18));
  });
  it('the normal pass day is kept as the retention source for sibling keys', () => {
    const tr = new ItemPassTracker('anyCold', 'LIVE');
    for (const t of [...sess(0, 18), ...sess(1, 18), ...sess(2, 18)]) tr.add(t);
    expect(tr.passedBy).toBe('normal');
    expect(tr.normalDay).toBe(2);
    expect(tr.normalAt).toBe(end(2, 18));
  });
});
