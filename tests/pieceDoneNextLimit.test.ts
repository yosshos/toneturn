// Owner 2026-12-22: the piece coach's learned screen is one screen at 320 x 640 and 390 x 844 (e2e/pieceLearnedFit.spec.ts measures
// it in the browser). This is the part that does not need a browser: the "What next" list stays within its limit — at most
// NEXT_SHOWN picks at once (one on a short screen), the rest behind one "More picks" button — and each pick's reason is a few words,
// for every piece in the library, in both languages.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LIBRARY } from '../src/content/classicalLibrary';
import { whatNextPieces } from '../src/engine/piece/whatNext';
import { NEXT_SHOWN, NEXT_SHOWN_SHORT, PieceDone, nextShown, nextWhyText, type PieceDoneNext } from '../src/ui/PieceDone';

const piano = LIBRARY.filter((x) => x.instrument === 'piano');
const pieces = piano.filter((x) => x.type === 'piece');
const picksOf = (n: number): PieceDoneNext[] =>
  pieces.slice(0, n).map((it) => ({ id: it.id, title: it.title, composer: it.composer, composerKey: it.composerKey, level: it.level, why: { shared: [], fills: [], step: 0 } }));
const done = (n: number, lang: 'he' | 'en') =>
  renderToStaticMarkup(createElement(PieceDone, { lang, title: 'Sonatina', tempo: 120, target: 120, next: picksOf(n), kept: false, onOpen() {}, onKeep() {}, onContinue() {} }));
const count = (h: string, re: RegExp) => (h.match(re) ?? []).length;

describe('the learned screen: What next stays within its limit', () => {
  it('shows at most NEXT_SHOWN picks, the rest behind one More picks button', () => {
    expect(NEXT_SHOWN).toBeLessThanOrEqual(2);
    expect(NEXT_SHOWN_SHORT).toBeLessThanOrEqual(NEXT_SHOWN);
    for (const lang of ['en', 'he'] as const) {
      const three = done(3, lang);
      expect(count(three, /data-next-pick=/g)).toBe(NEXT_SHOWN);
      expect(three).toContain(`data-piece-next="${NEXT_SHOWN}"`);
      expect(count(three, /data-piece-next-more=/g)).toBe(1);
      expect(three).toContain(`data-piece-next-more="${3 - NEXT_SHOWN}"`);
      // two picks (the engine's least): no More button
      const two = done(2, lang);
      expect(count(two, /data-next-pick=/g)).toBe(2);
      expect(two).not.toContain('data-piece-next-more');
    }
  });
  it('the limit: all shows everything, a short screen shows one', () => {
    expect(nextShown(false, false)).toBe(NEXT_SHOWN);
    expect(nextShown(false, true)).toBe(NEXT_SHOWN_SHORT);
    expect(nextShown(true, true)).toBe(Infinity);
    // the variant offer (the coach's next step) keeps its place on a short screen: no pick listed, only More picks
    expect(nextShown(false, true, true)).toBe(0);
    expect(nextShown(false, false, true)).toBe(NEXT_SHOWN);
    expect(nextShown(true, true, true)).toBe(Infinity);
  });
  it('the reason of every pick is a few words, for every piece in the library (one line at 320 px, two at the most)', () => {
    let worst = { en: 0, he: 0 };
    for (const just of pieces) {
      for (const p of whatNextPieces({ just, level: null, library: piano, learned: new Set([just.id]) })) {
        for (const lang of ['en', 'he'] as const) {
          const t = nextWhyText(p.why, lang);
          worst[lang] = Math.max(worst[lang], t.length);
          expect(t.length, `${just.id} -> ${p.id} (${lang}): ${t}`).toBeLessThanOrEqual(lang === 'en' ? 46 : 42);
          expect(t).not.toMatch(/\p{Extended_Pictographic}/u);
        }
      }
    }
    expect(worst.en).toBeGreaterThan(0);
  });
  it('a pick at the same level does not repeat "same level" in its reason (the row names its level; the caption says the range)', () => {
    expect(nextWhyText({ shared: ['staccato'], fills: [], step: 0 }, 'en')).toBe('Builds on staccato');
    expect(nextWhyText({ shared: [], fills: [], step: 1 }, 'en')).toBe('Something new · a step up');
  });
});
