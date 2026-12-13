// The By key line and the totals tell the same time (owner 2026-12-13: "about 4 h" on a key page beside "39.7 h" for the
// keys in all). Root cause: matrixSummary.byKey.minutes summed EVERY cell's minutes (closed review cells and resting cells
// too) while minutesLeft and byRung counted only the open, non-resting ones, and two local formatters rounded the same
// minutes in two ways. One figure now: byKey adds up to minutesLeft, and one wording (estimateWords) says it.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { families } from '../src/engine/drills/plan';
import { keyMatrix, matrixSummary, type MatrixCell } from '../src/engine/drills/keyMatrix';
import { estimateWords } from '../src/engine/estimateWords';
import { KeyMatrixLine } from '../src/ui/PracticeKeys';

const fresh = () => keyMatrix(families('piano'), 3, {});
/** The same cells with some closed (review minutes) and some resting after a plateau. */
const worked = (cells: MatrixCell[]): MatrixCell[] =>
  cells.map((c, i) => (i % 5 === 0 ? { ...c, need: { ...c.need, s: 2 as const, share: 1 } } : i % 7 === 0 ? { ...c, need: { ...c.need, cool: true } } : c));

describe('one figure for the time left (By key line = the keys added up)', () => {
  it('byKey minutes are the time LEFT: closed and resting cells add none', () => {
    const cells = worked(fresh());
    const sum = matrixSummary(cells);
    const row = sum.byKey.find((k) => k.root === 0 && k.group === 'major')!;
    const own = cells.filter((c) => c.root === 0 && c.group === 'major' && c.tier !== 'rest');
    expect(row.minutes).toBeCloseTo(own.filter((c) => c.need.s < 2 && !c.need.cool).reduce((n, c) => n + c.minutes, 0), 6);
    // the old figure (every cell) was larger whenever a cell was closed or resting
    expect(own.reduce((n, c) => n + c.minutes, 0)).toBeGreaterThan(row.minutes);
  });
  it('the keys add up to the whole and to the exercise rows (a key page and any total can never disagree)', () => {
    for (const cells of [fresh(), worked(fresh())]) {
      const sum = matrixSummary(cells);
      const keys = sum.byKey.reduce((n, k) => n + k.minutes, 0);
      expect(keys).toBeCloseTo(sum.minutesLeft, 6);
      expect(sum.byRung.reduce((n, r) => n + r.minutes, 0)).toBeCloseTo(sum.minutesLeft, 6);
    }
  });
  it('estimateWords: one wording, whole hours from 90 minutes, never "about 0"', () => {
    expect(estimateWords(25, 'en')).toBe('about 25 min');
    expect(estimateWords(89.4, 'en')).toBe('about 89 min');
    expect(estimateWords(238, 'en')).toBe('about 4 h');
    expect(estimateWords(238, 'he')).toBe('כ־4 שעות');
    expect(estimateWords(25, 'he')).toBe('כ־25 דקות');
    expect(estimateWords(0.2, 'en')).toBe('about 1 min');
    expect(estimateWords(2380, 'en')).toBe('about 40 h');
  });
  it('the line names what the time is: "left", and "closed" only once one is closed (no zero)', () => {
    const row = { root: 0, group: 'major' as const, cells: 12, closed: 0, minutes: 238 };
    const en = renderToStaticMarkup(createElement(KeyMatrixLine, { row, lang: 'en' }));
    expect(en).toContain('about 4 h left');
    expect(en).not.toContain('closed');
    const he = renderToStaticMarkup(createElement(KeyMatrixLine, { row: { ...row, closed: 3 }, lang: 'he' }));
    expect(he).toContain('נשארו כ־4 שעות');
    expect(he).toContain('סגורים 3');
    // everything closed: no time part at all
    expect(renderToStaticMarkup(createElement(KeyMatrixLine, { row: { ...row, closed: 12, minutes: 0 }, lang: 'en' }))).not.toContain('left');
  });
});
