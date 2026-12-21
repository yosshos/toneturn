import { describe, expect, it } from 'vitest';
import { gateLine, latinRuns, titleLen } from '../src/ui/Pieces';
import { keepRanges } from '../src/engine/drills/isoLatin';
import { readFileSync } from 'node:fs';
import { RUN_TITLE_STEPS } from '../src/ui/titleFit';

// Review 2026-12-10: a Hebrew piece title wrapped at 320 px. The header's title has three size steps; under 360 px the
// middle one (15–24 characters) is set small as well (kit.css), so the title takes two lines at most.
describe('piece header title size', () => {
  it('steps by length; the CSS sets m small under 360 px and l small everywhere', () => {
    expect(titleLen('מינואט בסול')).toBe('s');
    expect(titleLen('סונטה „פתטית”, פרק ראשון')).toBe('m');
    expect(titleLen('כוראל „Aus meines Herzens Grunde”')).toBe('l');
    const css = readFileSync('src/kit.css', 'utf8');
    // one shared rule (.fit-title) with the header's sizes as variables: the piece header's 20 px and 15 px
    expect(css).toMatch(/\.fit-title\.fit-title\[data-title-len='l'\] \{ font-size: var\(--fit-l/);
    expect(css).toMatch(/@media \(max-width: 359px\) \{ :root:root \.fit-title\.fit-title\[data-title-len='m'\] \{ font-size: var\(--fit-l/);
    expect(css).toMatch(/\.pc-title \{ --fit-s: 1\.25rem; --fit-l: 0\.9375rem; \}/);
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/className="fit-title" data-title-len=\{titleLen\(p\.title\)\}/);
  });
  // 2026-12-11 screenshot review: the drill run's header ("קדנצה D מז׳ור" and its details in four lines at 320 px) uses the
  // same steps against its own narrower box; bidi isolates are not counted
  it('the drill run header shares it with its own thresholds', () => {
    expect(titleLen('\u2066D\u2069 מז׳ור', RUN_TITLE_STEPS)).toBe('s');
    expect(titleLen('קדנצה \u2066D\u2069 מז׳ור', RUN_TITLE_STEPS)).toBe('m');
    expect(titleLen('Two-hand rootless voicings in all keys', RUN_TITLE_STEPS)).toBe('l');
    expect(readFileSync('src/ui/Drills.tsx', 'utf8').match(/className="st-title fit-title" data-title-len=\{titleLen\([^)]*\)?[^}]*RUN_TITLE_STEPS\)\}/g)).toHaveLength(2);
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
  // owner 2026-12-10: a part past the session's two is earned — the line names both of the engine's checks
  it('the earned part names the bar, its need and the clean whole runs (en, he)', () => {
    const g = { k: 'earn' as const, bar: 4, need: 90, now: 85, from: 0, to: 15, runs: 2, done: 1 };
    expect(gateLine(g, p, 'en')).toBe('More new bars today: bar 5 at ⁦♩90⁩ (now 85) and 2 clean runs of ⁦1–16⁩ (1 so far)');
    expect(gateLine(g, p, 'he')).toBe('עוד תיבות חדשות היום: תיבה 5 ב־⁦♩90⁩ (עכשיו 85) ו־2 ריצות נקיות של ⁦1–16⁩ (יש 1)');
    expect(gateLine({ ...g, bar: null }, p, 'en')).toBe('More new bars today after 2 clean runs of ⁦1–16⁩ (1 so far)');
    expect(gateLine({ ...g, bar: null }, p, 'he')).toBe('עוד תיבות חדשות היום אחרי 2 ריצות נקיות של ⁦1–16⁩ (יש 1)');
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
