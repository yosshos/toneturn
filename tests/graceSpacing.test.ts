import { describe, expect, it } from 'vitest';
import { graceSpacing, GRACE_UNITS, htSpacing, HT_UNITS } from '../src/ui/DrillTake';

// One phone screen (owner rule): a staff line with grace notes is laid out with each grace as a column, so it is not
// blown up on a phone (fingers-9's acciaccatura bar of graced quarters came out ~120 px a line and pushed Play off).
describe('grace notes take a column on a phone staff', () => {
  it('a bar of four graced quarters (8 columns) is ~280 units wide: heads ≥ 9 px in the 255 px score card', () => {
    const w = 90 + 8 * graceSpacing(8);
    expect(w).toBeLessThanOrEqual(GRACE_UNITS);
    expect((255 / w) * 10).toBeGreaterThanOrEqual(9);
  });
  it('a sparse graced line keeps the plain phone spacing; a crowded one never goes under 22', () => {
    expect(graceSpacing(3)).toBe(32);
    expect(graceSpacing(20)).toBe(22);
  });
  it('hands together counts the graces too, so the system stays ~300 units', () => {
    const items = [0, 1, 2, 3].map((at) => ({ at, n: { graces: [{}] } }));
    const sp = htSpacing(items);
    expect(90 + 8 * sp).toBeLessThanOrEqual(HT_UNITS);
    expect(sp).toBeLessThan(htSpacing(items.map(({ at }) => ({ at }))));
  });
});
