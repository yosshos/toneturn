// The Reharm-by-rule lesson's header icon was the generic line-chart glyph ("≈" fell through glyphForEmoji to 'contour'):
// it names its own `rbr` glyph (the one its path step already uses), and that glyph is drawn in the Paper set too.
import { describe, expect, it } from 'vitest';
import { LESSONS } from '../src/content/mini/reharmColor';
import { glyphForEmoji } from '../src/ui/Glyph';
import { FAMILY_GLYPH } from '../src/ui/stepGlyphs';

describe('reharm-by-rule lesson icon', () => {
  const l = LESSONS.find((x) => x.id === 'reharm-by-rule')!;
  it('uses the rbr glyph, not the default line chart', () => {
    expect(glyphForEmoji(l.emoji)).toBe('rbr');
    expect(glyphForEmoji(l.emoji)).not.toBe('contour');
    expect(FAMILY_GLYPH['k-rbr']).toBe('rbr');
  });
});
