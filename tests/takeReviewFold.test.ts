// The result of a drill's take is the one strip; everything else it measured (the error map, rule cards, phrasing) stays behind its
// "Why?" and never pushes the score. The verdict, the line and the actions are always in view.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TakeReview } from '../src/ui/TakeReview';

const m = { verdict: 'not', accuracy: 0.9, bpm: 56, nps: 2, mistake: null, wrong: 0, missing: 0, timingSD: null, perNote: [{ ok: true, ms: 0 }, { ok: true, ms: 10 }], hesitations: 1, extra: 0, missed: 0 } as never;
const render = (lang: 'he' | 'en') => renderToStaticMarkup(createElement(TakeReview, { m, lang, onAgain: () => {}, onNext: () => {} }, createElement('p', { className: 'drill-rh', 'data-secondary': '1' }, 'secondary line')));

describe('TakeReview: the strip, and the rest behind Why?', () => {
  it('the verdict, one line, Again, Why? and Next are in view; the rest is not', () => {
    for (const [lang, word, line] of [['en', 'Not yet', 'One stop'], ['he', 'עוד לא', 'עצירה אחת']] as const) {
      const h = render(lang);
      expect(h).toContain(word);
      expect(h).toContain(line);
      for (const a of ['data-again="1"', 'data-why="1"', 'data-result-next="wait"']) expect(h).toContain(a);
      expect(h).not.toContain('data-secondary');
    }
  });
});
