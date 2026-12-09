// The research harness's item pass is the app's (2026-12-09): measure/sim/itemPass.ts LIVE replays the cell's takes
// through ladder.ts itemPass — normal 3 takes on 2 days at 95 % with a cold take on a later day, the margin (a day's
// first take, cold, clean at ≥ 1.2 × the target), cross-key retention (a sibling key passed by the normal rule; one day
// whose cold take is clean at the full target), and a declared warm-up at ≤ 85 % that never spoils the cold take.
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
  it('normal: 3 clean takes at target on 2 days and a clean cold take on a later day', () => {
    const d0 = [cold(0, 18), take(0, 18.1), take(0, 18.2)];
    expect(live(d0)).toBeNull();
    expect(live([...d0, cold(1, 18)])).toBe(H(1, 18));
    // a later-day take that is not cold does not stand in for the cold check
    expect(live([...d0, take(1, 18), take(1, 18.1)])).toBeNull();
  });
  it('the margin: one day, the first take cold and clean at ≥ 1.2 × the target', () => {
    expect(live([cold(0, 18, { ratio: 1.25 }), take(0, 18.1), take(0, 18.2)])).toBe(H(0, 18.2));
    expect(live([cold(0, 18, { ratio: 1.15 }), take(0, 18.1), take(0, 18.2)])).toBeNull();
  });
  it('retention: after a sibling key passed by the normal rule, one day whose cold take is clean at the full target', () => {
    const tr = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => 2 });
    for (const t of [cold(3, 18), take(3, 18.1), take(3, 18.2)]) tr.add(t);
    expect(tr.passedBy).toBe('retain');
    expect(tr.normalDay).toBeNull();
    // the cold take only at 95 %: no retention day
    const t2 = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => 2 });
    for (const t of [cold(3, 18, { ratio: 0.96 }), take(3, 18.1), take(3, 18.2)]) t2.add(t);
    expect(t2.passedAt).toBeNull();
    // before the sibling's pass day: none
    const t3 = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => 5 });
    for (const t of [cold(3, 18), take(3, 18.1), take(3, 18.2)]) t3.add(t);
    expect(t3.passedAt).toBeNull();
  });
  it('one declared warm-up at ≤ 85 % of the take after it never spoils that cold take (ladder.ts passCold); faster, or two, do', () => {
    const d0 = [cold(0, 18), take(0, 18.1), take(0, 18.2)];
    expect(live([...d0, take(1, 17.9, { warmUp: true, ratio: 0.8 }), cold(1, 18)])).toBe(H(1, 18));
    expect(live([...d0, take(1, 17.9, { warmUp: true, ratio: 0.9 }), cold(1, 18)])).toBeNull();
    expect(live([...d0, take(1, 17.8, { warmUp: true, ratio: 0.7 }), take(1, 17.9, { warmUp: true, ratio: 0.7 }), cold(1, 18)])).toBeNull();
    // a warm-up on another day does not carry over
    expect(live([...d0, take(0, 23, { warmUp: true, ratio: 0.95 }), cold(1, 18)])).toBe(H(1, 18));
  });
  it('the normal pass day is kept as the retention source for sibling keys', () => {
    const tr = new ItemPassTracker('anyCold', 'LIVE');
    for (const t of [cold(0, 18), take(0, 18.1), take(0, 18.2), cold(1, 18)]) tr.add(t);
    expect(tr.passedBy).toBe('normal');
    expect(tr.normalDay).toBe(1);
  });
});
