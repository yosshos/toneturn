// First-run audit S3 (2026-12-19): ONE estimate of the level test's length. The start-choice line, the scope sheet's
// "The whole course" row and the first probe's header counted different lists and gave 3–6 minutes, 41 and 20. They now read
// one unit list (levelTestUnits.ts) and one estimate (run.ts testEstimate), so the sub-areas and the minutes agree.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { openLevelTest, progressOf, testEstimate, TEST_SITTING_MIN } from '../src/engine/levelTest/run';
import { testLengthLine, testShortLine } from '../src/engine/levelTest/estimateText';
import { levelTestEstimateFromSettings, levelTestUnitsFromSettings } from '../src/ui/levelTestUnits';
import { LevelTestScopeSheet } from '../src/ui/LevelTestSummary';
import { DEFAULT_SETTINGS, type Settings } from '../src/storage/progress';
import { ctxOf } from './levelTest/simHarness';

const settingsOf = (tracks: string[]): Settings => ({ ...DEFAULT_SETTINGS, activeCourse: 'keys', courses: ['keys'], courseTracks: { keys: { tracks, electives: [] } } } as unknown as Settings);

describe('one estimate for the level test', () => {
  it('the estimate is units x 2.5 takes x 45 s, in sittings of TEST_SITTING_MIN', () => {
    expect(testEstimate(16)).toEqual({ minutes: 30, parts: 2 });
    expect(testEstimate(1)).toEqual({ minutes: 2, parts: 1 });
    expect(testEstimate(0).minutes).toBe(1);
    expect(testEstimate(100).parts).toBe(Math.ceil(testEstimate(100).minutes / TEST_SITTING_MIN));
  });
  for (const tracks of [['classical'], ['jazz'], ['classical', 'jazz']])
    it(`${tracks.join(' + ')}: the sheet, the run header and the start line agree`, () => {
      const s = settingsOf(tracks);
      const est = levelTestEstimateFromSettings(s, 'keys');
      expect(est.subAreas).toBeGreaterThan(8);
      // the run: the registry's queue of the same list
      const units = levelTestUnitsFromSettings(s, 'keys');
      const ctx = { ...ctxOf(units), secondsOf: () => 45 }; // the runner's take length (Drills.tsx)
      const st = openLevelTest({ kind: 'course' }, ctx, { seed: 's', catalogue: '1' });
      const pr = progressOf(st, ctx);
      expect({ toGo: pr.toGo, minLeft: pr.minLeft, parts: pr.parts }).toEqual({ toGo: est.subAreas, minLeft: est.minutes, parts: est.parts });
      // the sheet's whole-course row
      for (const lang of ['en', 'he'] as const) {
        const html = renderToStaticMarkup(h(LevelTestScopeSheet, { lang, course: 'keys', units, area: 'technique', on: 'course', onStart: () => {}, onClose: () => {} }));
        expect(html).toContain(testShortLine(lang, est));
        expect(html).toContain(lang === 'en' ? `${est.subAreas} sub-areas` : `${est.subAreas} תת־תחומים`);
      }
    });
  it('the sentence: the same minutes and parts, in both languages', () => {
    expect(testLengthLine('en', { minutes: 40, parts: 3 })).toBe('About 40 minutes in 3 parts; stop after any part');
    expect(testLengthLine('en', { minutes: 12, parts: 1 })).toBe('About 12 minutes; stop any time');
    expect(testLengthLine('he', { minutes: 40, parts: 3 })).toBe('כ־40 דקות ב־3 חלקים, אפשר לעצור אחרי כל חלק');
    expect(testLengthLine('he', { minutes: 30, parts: 2 })).toBe('כ־30 דקות בשני חלקים, אפשר לעצור אחרי כל חלק');
  });
});
