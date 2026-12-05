// 0.179 spec gap 7a (SPEC-RBI-ROTATION §1 item 2, §2, §3): the scale rotation runs T1–T5, not only T1–T3.
// T4: the scales change every 2 bars and half-whole opens over V7 → minor; T5: a scale per chord.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildRotationSheet, RBI_TIERS, rbiTier } from '../src/engine/rotationSheet';
import { menuFor, rotationBars, type HarmonySpan } from '../src/engine/rotation';

const src = (f: string) => readFileSync(`src/${f}`, 'utf8');

describe('scale rotation tiers 1–5', () => {
  it('the tier from technique reaches T4 and T5; a chosen tier 4 or 5 is kept', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 8].map((t) => rbiTier(t))).toEqual([1, 1, 2, 3, 4, 4, 5, 5]);
    expect(rbiTier(1, 5)).toBe(5);
    expect(rbiTier(8, 4)).toBe(4);
    expect(rbiTier(8, 7)).toBe(5); // an unknown stored value falls back to the technique tier
  });

  it('the picker and the props offer all five tiers', () => {
    expect(RBI_TIERS).toEqual([1, 2, 3, 4, 5]);
    expect(src('ui/ScaleRotation.tsx')).toContain('RBI_TIERS.map((t) =>');
    expect(src('ui/ScaleRotation.tsx')).not.toMatch(/tier: 1 \| 2 \| 3;/);
    expect(src('ui/ImprovStudio.tsx')).not.toMatch(/tier\?: 1 \| 2 \| 3;/);
  });

  it('T4 changes scales every 2 bars, T5 per chord (more windows than T3 on the same chart)', () => {
    expect([1, 2, 3, 4, 5].map((t) => rotationBars(t, 12))).toEqual([12, 12, 4, 2, 1]);
    const chart = '| Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | A7 |';
    const windows = (tier: number) => new Set(buildRotationSheet(chart, { tier, seed: 3, choruses: 1 })!.plan.map((p) => p.window)).size;
    expect(windows(4)).toBeGreaterThan(windows(3));
    expect(windows(5)).toBeGreaterThanOrEqual(windows(4));
  });

  it('half-whole over V7 → minor opens at T4, not before (§1 item 2, owner-approved)', () => {
    const v: HarmonySpan = { root: 7, iv: [0, 4, 7, 10], q: 'dom', fn: 'V-min' } as unknown as HarmonySpan;
    expect(menuFor(v, 3)).not.toContain('diminished');
    expect(menuFor(v, 4)).toContain('diminished');
  });
});
