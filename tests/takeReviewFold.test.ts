// The stage debrief fits one phone screen: TakeReview's secondary lines (the children) sit behind one "Details" fold when
// `foldMore` is set (an improvisation stage's take), and stay in view otherwise. The verdict and the actions are never folded.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TakeReview } from '../src/ui/TakeReview';

const m = { verdict: 'not', accuracy: 0.9, bpm: 56, nps: 2, mistake: null, perNote: [{ ok: true, ms: 0 }, { ok: true, ms: 10 }], hesitations: 0, extra: 0, missed: 0 } as never;
const render = (lang: 'he' | 'en', foldMore: boolean) =>
  renderToStaticMarkup(createElement(TakeReview, { m, lang, onAgain: () => {}, onNext: () => {}, foldMore }, createElement('p', { className: 'drill-rh', 'data-secondary': '1' }, 'secondary line')));

describe('TakeReview foldMore', () => {
  it('folds the children behind "Details" / "פרטים"', () => {
    for (const [lang, word] of [['en', 'Details'], ['he', 'פרטים']] as const) {
      const h = render(lang, true);
      expect(h).toMatch(new RegExp(`<details class="tr-more" data-tr-more="1"><summary>${word}</summary><p class="drill-rh" data-secondary="1">secondary line</p></details>`));
      // the actions stay outside the fold
      expect(h).toContain('data-next');
    }
  });
  it('without foldMore the children are in view, as before', () => {
    const h = render('en', false);
    expect(h).not.toContain('tr-more');
    expect(h).toContain('data-secondary="1"');
  });
});
