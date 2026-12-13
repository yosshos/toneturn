// 0.179 spec gap 7a (SPEC-RBI-ROTATION §1 item 2, §2, §3): the scale rotation runs T1–T5, not only T1–T3.
// T4: the scales change every 2 bars and half-whole opens over V7 → minor; T5: a scale per chord.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildRotationSheet, RBI_SUBS_T45, RBI_TIERS, rbiTier, rbiTierMapped } from '../src/engine/rotationSheet';
import { menuFor, rotationBars, type HarmonySpan } from '../src/engine/rotation';

const src = (f: string) => readFileSync(`src/${f}`, 'utf8');

describe('scale rotation tiers 1–5', () => {
  it('the mapping reaches T4 and T5; a chosen tier 4 or 5 is kept (kept for when the content exists)', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 8].map((t) => rbiTierMapped(t))).toEqual([1, 1, 2, 3, 4, 4, 5, 5]);
    expect(rbiTierMapped(1, 5)).toBe(5);
    expect(rbiTierMapped(8, 4)).toBe(4);
    expect(rbiTierMapped(8, 7)).toBe(5); // an unknown stored value falls back to the technique tier
  });

  it('B8: T4/T5 open now that their substitution content exists (AUDIT-IMPROV-FINAL item 4) — the tier in use is the mapping', () => {
    expect(RBI_SUBS_T45).toBe(true);
    expect([0, 1, 2, 3, 4, 5, 6, 8].map((t) => rbiTier(t))).toEqual([1, 1, 2, 3, 4, 4, 5, 5]);
    expect(rbiTier(1, 5)).toBe(5);
    expect(rbiTier(8, 4)).toBe(4);
    expect(rbiTier(5, 1)).toBe(1);
    expect(RBI_TIERS).toEqual([1, 2, 3, 4, 5]);
  });
  it('B8: the studio sheet at T4 and T5 carries the tier\'s own subs', () => {
    const t4 = buildRotationSheet('Dm7b5 | G7 | Cm6 | Cm6', { tier: 4, seed: 1, choruses: 1 })!;
    expect(t4.cells.some((c) => c.sub?.sym === 'A♭7')).toBe(true);
    const t5 = buildRotationSheet('Dm7 | G7 | Cmaj7 | Cmaj7', { tier: 5, seed: 1, choruses: 1 })!;
    expect(t5.cells.filter((c) => c.sub).map((c) => c.sub!.sym)).toEqual(['E♭7', 'A♭maj7', 'B7', 'Emaj7', 'G7']);
  });

  it('the picker and the props use the tier list (not a hard-coded 1 | 2 | 3)', () => {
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
