import { describe, expect, it } from 'vitest';
import { gateLine, keepRanges, latinRuns, titleLen } from '../src/ui/Pieces';
import { readFileSync } from 'node:fs';

// Review 2026-12-10: a Hebrew piece title wrapped at 320 px. The header's title has three size steps; under 360 px the
// middle one (15–24 characters) is set small as well (kit.css), so the title takes two lines at most.
describe('piece header title size', () => {
  it('steps by length; the CSS sets m small under 360 px and l small everywhere', () => {
    expect(titleLen('מינואט בסול')).toBe('s');
    expect(titleLen('סונטה „פתטית”, פרק ראשון')).toBe('m');
    expect(titleLen('כוראל „Aus meines Herzens Grunde”')).toBe('l');
    const css = readFileSync('src/kit.css', 'utf8');
    expect(css).toMatch(/\.pc-title h1\[data-title-len='l'\] \{ font-size: 0\.9375rem/);
    expect(css).toMatch(/@media \(max-width: 359px\) \{ :root:root \.pc-title h1\[data-title-len='m'\] \{ font-size: 0\.9375rem/);
  });
});
import type { Piece } from '../src/engine/piece/score';

// Review 2026-12-10: "New material: bars 5–8" and "New bars: now" said the same thing on one screen; one line stays.
describe('gate line beside the new material', () => {
  const p = { bars: [] } as unknown as Piece;
  it('no "New bars: now" while the task already is the new material; every other task still gets it', () => {
    expect(gateLine({ k: 'openNow' }, p, 'en', 'new')).toBeNull();
    expect(gateLine({ k: 'openNow' }, p, 'he', 'new')).toBeNull();
    expect(gateLine({ k: 'openNow' }, p, 'en', 'weakest')).toBe('New bars: now');
    expect(gateLine({ k: 'nextSession' }, p, 'en', 'new')).toBe('New bars open next session');
  });
});

describe('keepRanges', () => {
  it('a bar range never breaks at its dash', () => {
    expect(keepRanges('Weakest now: bars 2–3.')).toBe('Weakest now: bars 2–⁠3.');
    expect(keepRanges('bars 29-32, then 1–5')).toBe('bars 29-⁠32, then 1–⁠5');
    expect(keepRanges(null)).toBe(null);
  });
});

// A Hebrew piece title's Latin runs are isolated left to right with their own quotes (the take screen's header).
describe('latinRuns', () => {
  it('keeps the German quotes with the German words', () => {
    expect(latinRuns('כוראל „Wachet auf, ruft uns die Stimme”')).toEqual([
      { s: 'כוראל ', ltr: false },
      { s: '„Wachet auf, ruft uns die Stimme”', ltr: true },
    ]);
  });
  it('isolates a catalogue inside a Hebrew title, leaves pure Hebrew alone', () => {
    expect(latinRuns('ערבסקה Op. 100 מס׳ 2')).toEqual([
      { s: 'ערבסקה ', ltr: false },
      { s: 'Op. 100', ltr: true },
      { s: ' מס׳ 2', ltr: false },
    ]);
    expect(latinRuns('מינואט בסול מז׳ור')).toEqual([{ s: 'מינואט בסול מז׳ור', ltr: false }]);
  });
});
