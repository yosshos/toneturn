import { describe, expect, it } from 'vitest';
import { gateLine, keepRanges, latinRuns } from '../src/ui/Pieces';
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
