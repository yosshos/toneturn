// Owner walk 2026-12-19 (G6, pmGuards): the level test's scope sheet named its sub-areas in Hebrew ("סולמות", "ארפג׳יו",
// "אצבעות") in a Hebrew UI. A sub-area's name is English in every language: every sub row is the shared SubName isolate.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LevelTestScopeSheet } from '../src/ui/LevelTestSummary';
import { subNameText } from '../src/ui/AxisName';
import { levelTestUnitsFromSettings } from '../src/ui/levelTestUnits';
import { DEFAULT_SETTINGS, type Settings } from '../src/storage/progress';

const settings = { ...DEFAULT_SETTINGS, activeCourse: 'keys', courses: ['keys'], courseTracks: { keys: { tracks: ['classical', 'jazz'], electives: [] } } } as unknown as Settings;

describe('the level test scope sheet names sub-areas in English, in a Hebrew UI too', () => {
  const units = levelTestUnitsFromSettings(settings, 'keys');
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: every sub-area row holds the English name in its own isolate`, () => {
      const html = renderToStaticMarkup(h(LevelTestScopeSheet, { lang, course: 'keys', units, area: 'technique', onStart: () => {}, onClose: () => {} }));
      const subs = units.filter((u) => u.area === 'technique' && u.sub !== u.area);
      expect(subs.length).toBeGreaterThan(2);
      for (const u of subs) {
        const en = subNameText(u.sub) !== u.sub ? subNameText(u.sub) : u.name.en;
        expect(html, u.key).toContain(`>${en}</bdi>`);
        if (u.name.he !== u.name.en) expect(html.replace(/<[^>]*>/g, ' '), `${u.key} ${u.name.he}`).not.toContain(` ${u.name.he} `);
      }
    });
});
