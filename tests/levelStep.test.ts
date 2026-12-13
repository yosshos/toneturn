// Owner 2026-12-13 (docs/REPERTOIRE-GAPS-2026-12-13.md): the library's pieces of a level in difficulty order, a step 1–5
// inside the level with a legend, the checked label as the listed level, and what-next preferring the next step up.

import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { LIBRARY, LIBRARY_ALL, libraryItem } from '../src/content/classicalLibrary';
import { VERIFIED_LABELS } from '../src/content/library/pieceLabels';
import { bandsOf, dAtTarget, difficultyOf, posInLevel, STEPS, stepOf } from '../src/engine/library/levelStep';
import { browseLibrary } from '../src/engine/library/browse';
import { whatNextPieces } from '../src/engine/piece/whatNext';
import { StepLegend, StepMark } from '../src/ui/StepMark';

describe('the listed level is the checked label', () => {
  it('every checked record is listed at its label', () => {
    for (const [id, v] of Object.entries(VERIFIED_LABELS)) expect(LIBRARY_ALL.find((x) => x.id === id)?.level, id).toBe(v.level);
  });
  it('Köhler op. 190 no. 27 (ABRSM G1) sits below Petzold BWV Anh. 114 (RCM L3 → 2), not beside it', () => {
    const k = libraryItem('kohler-190-27')!;
    const m = libraryItem('minuet-g-anh114')!;
    expect(k.level).toBe(1);
    expect(m.level).toBe(2);
    expect(difficultyOf(k)).toBeLessThan(difficultyOf(m));
  });
});

describe('the step inside a level', () => {
  it('is 1–5, from fixed bands per instrument and level', () => {
    for (const x of LIBRARY) {
      const s = stepOf(x);
      expect(s).toBeGreaterThanOrEqual(1);
      expect(s).toBeLessThanOrEqual(STEPS);
    }
    for (const b of bandsOf().values()) expect(b.hi).toBeGreaterThan(b.lo);
    // a band rests on the checked pieces once a level has 5 of them (piano Level 8 does)
    expect(bandsOf().get('piano|8')?.ref).toBe('checked');
  });
  it('a filtered view never moves a step (the bands come from the whole library)', () => {
    const it0 = libraryItem('kohler-190-27')!;
    const before = stepOf(it0);
    browseLibrary(LIBRARY, { composer: 'Köhler' }, 'en');
    expect(stepOf(it0)).toBe(before);
  });
  it('rises with the model D inside a level', () => {
    const l3 = LIBRARY.filter((x) => x.instrument === 'piano' && x.level === 3 && dAtTarget(x.id) !== null);
    const sorted = [...l3].sort((a, b) => dAtTarget(a.id)! - dAtTarget(b.id)!);
    const steps = sorted.map((x) => stepOf(x));
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(new Set(steps).size).toBeGreaterThan(2);
  });
  it('the lists run easiest first in both languages', () => {
    for (const lang of ['en', 'he'] as const)
      for (const inst of ['piano', 'guitar'] as const)
        for (let lv = 0; lv <= 8; lv++) {
          const xs = browseLibrary(LIBRARY.filter((x) => x.instrument === inst), { level: lv }, lang).map((x) => posInLevel(x));
          expect(xs).toEqual([...xs].sort((a, b) => a - b));
        }
  });
});

describe('the mark and its legend', () => {
  it('fills n of 5 bars (shape, not colour) and says it in words', () => {
    const en = renderToStaticMarkup(createElement(StepMark, { n: 3, lang: 'en' }));
    expect(en.match(/fill="currentColor"/g)?.length).toBe(3);
    expect(en.match(/fill="none"/g)?.length).toBe(2);
    expect(en).toContain('Step 3 of 5 in the level');
    expect(renderToStaticMarkup(createElement(StepMark, { n: 1, lang: 'he' }))).toContain('שלב 1 מתוך 5 ברמה');
  });
  it('has a legend line in English and Hebrew', () => {
    expect(renderToStaticMarkup(createElement(StepLegend, { lang: 'en' }))).toMatch(/Step inside the level: 1 filled bar = easiest.*5 = hardest/);
    expect(renderToStaticMarkup(createElement(StepLegend, { lang: 'he' }))).toContain('שלב בתוך הרמה');
  });
});

describe('what next prefers the next step up', () => {
  // the other parts made equal (no shared technique, one style, no essential mark, each its own composer), so only the
  // level fit and the step decide
  const flat = LIBRARY.filter((x) => x.instrument === 'piano' && x.type === 'piece').map((x, i) => ({ ...x, technique: [], essential: false, style: 'classical' as const, composerKey: `c${i}` }));
  for (const id of ['kohler-190-27', 'minuet-g-anh114', 'clementi-36-1-i']) {
    it(`after ${id}: a piece a little harder first`, () => {
      const just = flat.find((x) => x.id === id)!;
      const dj = difficultyOf(just);
      const picks = whatNextPieces({ just, level: null, library: flat, learned: new Set() });
      expect(picks.length).toBeGreaterThanOrEqual(2);
      const d0 = difficultyOf(flat.find((x) => x.id === picks[0].id)!);
      expect(d0).toBeGreaterThan(dj);
      expect(d0).toBeLessThan(dj + 0.75);
    });
  }
});
