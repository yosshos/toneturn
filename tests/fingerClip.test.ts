// Owner 2026-11-28: a finger number that the cropped staff box would cut is hidden (never cut in half); the decision is
// made from the digit's ink (baseline up to cap height), not the font box, so a fully readable digit stays.
import { describe, expect, it } from 'vitest';
import { fontPx, labelInk, outsideBox } from '../src/ui/NoteViews';

const vb = { x: 0, y: 31, width: 400, height: 89 }; // scales-32's treble staff on a phone: cropped 31..120

describe('finger numbers cut by the staff box', () => {
  it('reads VexFlow font sizes', () => {
    expect(fontPx('10pt')).toBeCloseTo(13.333, 2);
    expect(fontPx('12px')).toBe(12);
    expect(fontPx('9')).toBe(9);
    expect(fontPx('large')).toBeNull();
    expect(fontPx(null)).toBeNull();
  });
  it('a digit whose baseline sits on the box bottom is shown; one past it is hidden', () => {
    const font = { x: 100, y: 105, width: 7, height: 16 }; // the font box runs past 120 (empty descent)
    expect(outsideBox(font, vb)).toBe(true);
    expect(outsideBox(labelInk(font, 118, 13.333), vb)).toBe(false);
    expect(outsideBox(labelInk(font, 119.8, 13.333), vb)).toBe(false); // within tolerance
    expect(outsideBox(labelInk(font, 123, 13.333), vb)).toBe(true);
    expect(outsideBox(labelInk(font, 130, 13.333), vb)).toBe(true);
  });
  it('above the box top and past the sides count too; an empty box never does', () => {
    expect(outsideBox(labelInk({ x: 100, y: 0, width: 7, height: 16 }, 38, 13.333), vb)).toBe(true);
    expect(outsideBox({ x: 396, y: 60, width: 7, height: 10 }, vb)).toBe(true);
    expect(outsideBox({ x: -3, y: 60, width: 7, height: 10 }, vb)).toBe(true);
    expect(outsideBox({ x: 50, y: 200, width: 0, height: 0 }, vb)).toBe(false);
  });
  it('without a font size it falls back to the text box', () => {
    const b = { x: 10, y: 50, width: 6, height: 10 };
    expect(labelInk(b, 60, null)).toEqual(b);
  });
});
