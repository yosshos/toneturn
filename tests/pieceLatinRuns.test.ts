import { describe, expect, it } from 'vitest';
import { keepRanges, latinRuns } from '../src/ui/Pieces';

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
