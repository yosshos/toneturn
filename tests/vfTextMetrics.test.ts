// 2026-12-09 (the Hebrew staff at 390 px drawn smaller than English): VexFlow measured a Hebrew letter as its widest
// Latin glyph, so a Hebrew label under a head widened the line. vfTextMetrics gives such characters their real width.
import { describe, expect, it } from 'vitest';
import * as VF from 'vexflow/bravura';
import { addMissingGlyphs, FALLBACK_EM, measureLabelGlyphs, type VfTextFormatterApi, type VfTextFontInfo } from '../src/ui/vfTextMetrics';

const TF = VF.TextFormatter as unknown as VfTextFormatterApi & { create(f: object): { getWidthForTextInPx(t: string): number; fontSizeInPixels: number } };
const font = () => ({ ...VF.Annotation.TEXT_FONT });

describe('VexFlow label widths: every language measured as drawn', () => {
  it('unpatched, a Hebrew letter is measured as the widest glyph (the cause)', () => {
    const f = TF.create(font());
    // (a string no other test measures: the width cache is per text)
    expect(f.getWidthForTextInPx('שת')).toBeCloseTo(2 * f.getWidthForTextInPx('@'), 3);
    expect(f.getWidthForTextInPx('שת')).toBeGreaterThan(1.6 * f.getWidthForTextInPx('ab'));
  });

  it('after measuring, a Hebrew label takes its real width, Latin labels are unchanged', () => {
    const late = TF.create(font()).getWidthForTextInPx('late');
    measureLabelGlyphs(TF, 'מאוחר late', () => 0.55);
    const f = TF.create(font());
    expect(f.getWidthForTextInPx('מאוחר')).toBeCloseTo(5 * 0.55 * f.fontSizeInPixels, 1);
    expect(f.getWidthForTextInPx('late')).toBe(late);
  });

  it('only missing characters are added; heights come from a Latin letter; no measure falls back', () => {
    const info: VfTextFontInfo = { family: 'X', resolution: 1000, glyphs: { k: { y_min: 0, y_max: 700, ha: 700, advanceWidth: 500 } } };
    expect(addMissingGlyphs(info, 'kדk', () => null)).toEqual(['ד']);
    expect(info.glyphs['ד']).toMatchObject({ advanceWidth: FALLBACK_EM * 1000, y_max: 700, ha: 700 });
    expect(info.glyphs.k.advanceWidth).toBe(500);
  });

  it('plain ASCII labels touch nothing', () => {
    let calls = 0;
    measureLabelGlyphs(TF, 'F♯4'.replace('♯', '#') + ' +110', () => (calls++, 0.5));
    expect(calls).toBe(0);
  });
});
