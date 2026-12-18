import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MyPieceRow } from '../src/engine/piece/continue';
import { MyPiecesList, continueWords, pieceMark } from '../src/ui/Pieces';

// No discouraging zeros (owner 2026-11-29), extended to the pieces' Continue list (Repertoire › Mine): a piece just
// started showed a "0%" pill and "0/24 bars". After real practice the row never shows a 0.

const row = (o: Partial<MyPieceRow>): MyPieceRow => ({ id: 'p1', title: 'Minuet in G', bars: 0, of: 24, pct: 0, stage: undefined, at: '2026-12-09T10:00:00Z', learned: false, ...o }) as MyPieceRow;
const zero = /(^|[^\d.])0(%|\/|\s*(bars|תיבות))/;

describe('Continue rows never show a discouraging zero', () => {
  it('a piece just started reads Started / התחלתם and its bar count, not 0% nor 0/24', () => {
    expect(continueWords(row({}), 'en')).toEqual({ mark: 'Started', bars: '24 bars' });
    expect(continueWords(row({}), 'he')).toEqual({ mark: 'התחלתם', bars: '24 תיבות' });
    // under half a percent still rounds to 0: Started
    expect(continueWords(row({ pct: 0.004 }), 'en').mark).toBe('Started');
  });
  it('real progress shows the share and the clean bars', () => {
    expect(continueWords(row({ pct: 0.25, bars: 6 }), 'en')).toEqual({ mark: '25%', bars: '6/24 bars' });
  });
  for (const lang of ['en', 'he'] as const)
    it(`the rendered list (${lang}): no 0 anywhere in a just-started row`, () => {
      const html = renderToStaticMarkup(h(MyPiecesList, { rows: [row({}), row({ id: 'p2', pct: 0.003, bars: 0 })], lang, onOpen: () => {} }));
      const text = html.replace(/<[^>]+>/g, ' ');
      expect(text).not.toMatch(zero);
      expect(text).toContain(lang === 'en' ? 'Started' : 'התחלתם');
    });
});

describe('My pieces rows: no "0% learned"', () => {
  it('started reads Started, never-practised reads nothing (no "New"), progress reads the share', () => {
    expect(pieceMark(0, true, 'en')).toBe('Started');
    expect(pieceMark(0.003, true, 'he')).toBe('התחלתם');
    expect(pieceMark(0, false, 'en')).toBe('');
    expect(pieceMark(0, false, 'he')).toBe('');
    expect(pieceMark(0.4, true, 'en')).toBe('40% learned');
    expect(pieceMark(0.4, true, 'he')).toBe('נלמד 40%');
    for (const lang of ['en', 'he'] as const) for (const st of [true, false]) expect(pieceMark(0.001, st, lang)).not.toMatch(/(^|\D)0%/);
  });
});
