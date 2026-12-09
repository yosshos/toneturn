// SPEC-DESIGN-PASS §4.8 / principle 5: every chart mark at least 3:1 on the card, light and dark; no green, no lemon;
// one kinds taxonomy (no "Path"; repertoire is a kind; "Other" only as a residue).
import { describe, expect, it } from 'vitest';
import { AREA_PALETTE, CARD, contrast, KIND_COLOR, KIND_NAME } from '../src/ui/kit/charts/palette';
import { AREA_SLOTS } from '../src/engine/areaColors';
import { KIND_ROWS, kindRowOf } from '../src/engine/progressTime';

const hue = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return { h: 0, s: 0 };
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: d / (1 - Math.abs(mx + mn - 1)) };
};
const greenOrLemon = (hex: string) => {
  const { h, s } = hue(hex);
  return s > 0.35 && h >= 45 && h <= 160;
};

describe('chart palette', () => {
  for (const mode of ['light', 'dark'] as const) {
    it(`every kind and area mark holds 3:1 on the ${mode} card`, () => {
      for (const k of KIND_ROWS) expect(contrast(KIND_COLOR[k][mode], CARD[mode]), `${k} ${mode}`).toBeGreaterThanOrEqual(3);
      for (const c of AREA_PALETTE[mode]) expect(contrast(c, CARD[mode]), c).toBeGreaterThanOrEqual(3);
      for (const c of AREA_SLOTS[mode]) expect(contrast(c, CARD[mode]), c).toBeGreaterThanOrEqual(3);
    });
    it(`no green and no lemon (${mode})`, () => {
      for (const k of KIND_ROWS) expect(greenOrLemon(KIND_COLOR[k][mode]), k).toBe(false);
      for (const c of [...AREA_PALETTE[mode], ...AREA_SLOTS[mode]]) expect(greenOrLemon(c), c).toBe(false);
    });
  }
  it('one taxonomy: no Path row, repertoire is Pieces & tunes, tools and tests are not practice', () => {
    expect(Object.values(KIND_NAME).map((n) => n.en)).not.toContain('Path');
    expect(kindRowOf('piece')).toBe('pieces');
    expect(kindRowOf('song')).toBe('pieces');
    expect(kindRowOf('technique')).toBe('drills');
    expect(kindRowOf('tool')).toBeNull();
    expect(kindRowOf('test')).toBeNull();
  });
});
