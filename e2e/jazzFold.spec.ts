import { expect, test } from '@playwright/test';
import { repSearch } from './repSearch';

// SPEC-JAZZ-FOLD (owner 2026-11-19): the Jazz course is folded into the other courses. A player of the old Jazz course
// lands in Ear & theory with jazz focus on, keeps everything, goes on from "What's next" and finds the
// jazz standards in Repertoire.
test.describe('the Jazz course folded into Ear (jazz focus)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('an old Jazz-course player lands in Ear with jazz focus and goes on from there (he)', async ({ page }) => {
    await page.goto('/manifest.webmanifest');
    await page.evaluate(async () => {
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 120, applied: [], lessons: {}, history: [{ lessonId: 'practice-log', lessonVersion: 1, sessionId: 'old-jazz', completedAt: now, firstTry: 1, total: 1, xp: 20, missed: [], course: 'jazz' }], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
      const settings = {
        version: 2, uiLang: 'he', inputLang: 'he', outputLang: 'he', mode: 'buttons', voiceConsent: true, seenVersion: '9.9.9', track: 'hobby',
        intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'jazz', leaveOut: [], packs: [], noSing: false, noMic: false },
        goal: 'jazz', courses: ['ear', 'keys', 'jazz'], activeCourse: 'jazz',
        pathFacts: { steps: { 'topic:swing-ratio:1': { stars: 3, at: now }, 'lesson:jazz-welcome': { stars: 3, at: now } } },
        pathFactsBy: { ear: { steps: { 'lesson:basics-pitch': { stars: 3, at: now } } } },
        courseStart: { jazz: { legacy: true }, ear: { legacy: true }, keys: { legacy: true } },
        openers: { course: { jazz: now, ear: now, keys: now } },
      };
      await new Promise((res, rej) => {
        const r = indexedDB.open('toneturn', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => {
          const tx = r.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(progress, 'progress');
          tx.objectStore('kv').put(settings, 'settings');
          tx.oncomplete = res;
          tx.onerror = rej;
        };
        r.onerror = rej;
      });
    });
    await page.goto('/?unlock#/path');
    // Ear is the active course; no notice about the fold (owner 2026-11-19: no users yet).
    await expect(page.locator('[data-course-chip="ear"]:visible').first()).toBeVisible();
    await expect(page.locator('[data-jazz-notice="fold"]')).toHaveCount(0);
    // SPEC-STYLE-FOCUS: no jazz-focus switch any more (the style chips in Settings); jazz is open in every course.
    await expect(page.locator('[data-jazz-focus]')).toHaveCount(0);
    // The path screen is gone (IA 2026-12-07): its address lands on Progress, whose "What's next" holds the Ear path's order. That the
    // Ear path has the jazz steps is held by tests/jazzFold.test.ts; here, that this player has a path to go on with.
    await expect(page.locator('[data-whats-next]')).toBeVisible();
    await expect(page.locator('[data-whats-next] [data-next-step]').first()).toBeAttached();
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: 'docs/fresh-shots/jazz-fold-he.png' });
    // No Jazz course in the switcher.
    await page.locator('[data-course-chip]:visible').first().click();
    await expect(page.locator('.course-sheet [data-course="jazz"]')).toHaveCount(0);
    await expect(page.locator('.course-sheet [data-course="keys"]')).toBeVisible();
    await page.locator('.course-sheet [data-course="ear"]').click();
    // Practice (phase 3): the jazz pack changes the content, not the places — Ear's jazz standards are in Repertoire.
    await page.goto('/#/arcade');
    await expect(page.locator('[data-hub="standards"]')).toHaveCount(0);
    await page.locator('[data-hub="repertoire"]').click();
    await (await repSearch(page, 'rep')).fill('Autumn');
    await expect(page.locator('[data-rep-key^="rep:jazz:"]').first()).toBeVisible();
  });
});
