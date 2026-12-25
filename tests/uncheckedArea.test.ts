// Owner 2026-12-25: what was not checked and has no level of its own stands outside the course level a level test gives; no area by name.
// Repertoire is never tested, so it only pulled the level down. And a level shown never drops: once such an area has its own, lower level,
// the shown level is the higher of the two counts, and the area's row says its own level.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { courseView } from '../src/engine/progressView';
import { coursePlacedLevel, majorityLevel } from '../src/engine/progressModel';
import { trackLevels } from '../src/engine/trackLevels';
import { nextSteps } from '../src/engine/nextStep';
import { AreaLine } from '../src/ui/SkillMap';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';

const J = ['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv', 'byear', 'reading'];
const C = J.filter((a) => a !== 'comping' && a !== 'improv');
type Row = [string, 'jazz' | 'classical', (number | null)[], number | null, number | null];
/** Name, track, the areas as placed, the level with every area counted, the level shown. */
const ROWS: Row[] = [
  ['reviewer 3, both parts', 'jazz', [8, 0, 6, 4, 8, 8, 8, 8, 6], 6, 8],
  ['jazz, all at 4', 'jazz', Array(9).fill(4), 4, 4],
  ['jazz 5 5 4 4 4 3 3 2 2', 'jazz', [5, 5, 4, 4, 4, 3, 3, 2, 2], 3, 4],
  ['jazz 5 5 5 4 4 3 3 3 2', 'jazz', [5, 5, 5, 4, 4, 3, 3, 3, 2], 3, 4],
  ['jazz five at 6, four at 2', 'jazz', [6, 6, 6, 6, 6, 2, 2, 2, 2], 2, 6],
  ['classical, all at 4', 'classical', Array(7).fill(4), 4, 4],
  ['classical 5 5 5 4 3 3 3', 'classical', [5, 5, 5, 4, 3, 3, 3], 3, 4],
  ['classical four at 6, three at 3', 'classical', [6, 6, 6, 6, 3, 3, 3], 3, 6],
  ['a Level 5 player', 'classical', Array(7).fill(5), 5, 5],
];
const src = (track: string, lv: (number | null)[]) => {
  const areas = track === 'jazz' ? J : C;
  const ax = axisReaders(mergeAxisRows({}, axisStoreRow('keys', { placedTier: Object.fromEntries(areas.flatMap((a, i) => (lv[i] === null ? [] : [[a, { t: lv[i], src: 'test', at: '2026-12-01T10:00:00.000Z' }]]))) } as never)) as never);
  return { items: {}, axis: ax, track } as never;
};

describe('an area not checked stands outside the level the test gives', () => {
  it.each(ROWS)('%s', (_n, track, lv, all, shown) => {
    const v = courseView('keys', src(track, lv));
    const counted = v.areas.filter((a) => a.counted);
    expect(majorityLevel(counted.map((a) => a.level ?? a.placed))).toBe(all);
    expect(v.placed).toBe(shown);
    expect(nextSteps(trackLevels('keys', src(track, lv), [track as never]))[0].placed).toBe(shown);
    expect(counted.filter((a) => a.unchecked).map((a) => a.area)).toEqual(['repertoire']);
  });
  it('never drops: repertoire at its first own level, or any area rising, leaves the shown level or lifts it', () => {
    for (const [n, , lv, , shown] of ROWS) for (const own of [0, 1, 3, 8]) {
      const rows = lv.map((p) => ({ level: null as number | null, placed: p, tested: true }));
      const got = coursePlacedLevel([...rows, { level: own, placed: null, tested: false }]);
      expect(got, `${n}, repertoire ${own}`).toBeGreaterThanOrEqual(shown!);
      for (let i = 0; i < rows.length; i++) expect(coursePlacedLevel([...rows.map((r, k) => (k === i ? { ...r, level: 8 } : r)), { level: own, placed: null, tested: false }])).toBeGreaterThanOrEqual(got!);
    }
  });
  it('a test still open says how much is left, not a level its next part could take back', () => {
    for (const lv of [[8, null, null, 0, 6, 4, null, 8, 6], [5, 5, 5, 5, 5, null, null, null, null]]) {
      const v = courseView('keys', src('jazz', lv));
      expect(v.placed ?? null).toBeNull();
      expect(v.partial).toEqual({ placed: lv.filter((x) => x !== null).length, left: lv.filter((x) => x === null).length });
    }
  });
  it('a player without a test is as he was: areas not played count', () => {
    expect(coursePlacedLevel([{ level: 3, placed: null, tested: true }, { level: null, placed: null, tested: true }, { level: null, placed: null, tested: true }])).toBeNull();
    const v = courseView('keys', { items: {}, track: 'jazz' } as never);
    expect(v.placed).toBeUndefined();
    expect(v.areas.some((a) => a.unchecked)).toBe(false);
  });
  it('the row says "Not yet checked"', () => {
    const a = courseView('keys', src('classical', Array(7).fill(4))).areas.find((x) => x.area === 'repertoire')!;
    expect(renderToStaticMarkup(h(AreaLine, { a, lang: 'en' }))).toContain('Not yet checked');
    expect(renderToStaticMarkup(h(AreaLine, { a, lang: 'he' }))).toContain('עוד לא נבדק');
  });
});
