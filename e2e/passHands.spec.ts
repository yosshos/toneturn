import { expect, test, type Page } from '@playwright/test';
import { KEY_GAP_HW, KEY_GAP_PASSES } from '../tests/fixtures/keyGapLearner';
import { contentAt, keyNeedsHands } from '../src/engine/practice/keyState';
import type { AxisPass } from '../src/engine/axisRank';

// Owner 2026-12-12 per-hand tracking: a key that asks each hand and has only one hand passed is named with the missing
// hand — on the level bar's gap line ("Left-hand arpeggios E") and in its cell (half filled, the legend says "one hand
// left"). The learner: tests/fixtures/keyGapLearner (Technique at Level 3, Level 4 arpeggios open in G and D) plus a
// right-hand pass of a Level 4 arpeggio step that asks each hand, in a key the fixture leaves open.

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

const SHOTS = process.env.HANDS_SHOTS;

/** G major (7): open in the fixture; a right-hand pass on a Level 4 arpeggio step with items for each hand. */
const G = { pc: 7, minor: false };
const step = contentAt('arpeggios', 4).find((s) => s.eachHand && s.forms.includes('major') && s.keys.includes(7));
const RH: AxisPass[] = step ? [{ exerciseId: step.ex ?? step.id, tier: 4, key: 7, at: Date.UTC(2026, 10, 5, 9), hand: 'R' }] : [];

const seed = async (page: Page, lang: 'en' | 'he') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang, passes, hw }) => {
      const now = new Date().toISOString();
      const axisRows = { 'ax:keys:store': { kind: 'store', passes: { technique: passes }, rankHW: { technique: hw }, shownHW: { technique: hw } } };
      const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [], drillItems: {}, axisRows };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, midiInput: true, miniLessons: false, noSing: true, noMic: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['piano'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true }, courses: ['ear', 'keys'], activeCourse: 'keys', drillStart: { scales: 1 }, seenVersion: '9.9.9' };
      localStorage.clear();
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
    },
    { lang, passes: [...KEY_GAP_PASSES, ...RH], hw: KEY_GAP_HW },
  );
};

for (const lang of ['en', 'he'] as const) {
  test(`${lang}: a key with one hand passed names the missing hand on the level bar`, async ({ page }) => {
    expect(keyNeedsHands('arpeggios', G, 4)).toEqual(['L', 'R']);
    expect(RH).toHaveLength(1);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, lang);
    await page.goto(`/?unlock=all&rubato=1&lang=${lang}#/skills`);
    await page.locator('#ps-tab-overview').click();
    const line = page.locator('.pv-gaps .gap-line');
    await expect(line).toBeVisible();
    await expect(line).toContainText(lang === 'he' ? 'Arpeggios ביד שמאל' : 'Left-hand arpeggios');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/overview-${lang}.png`, fullPage: false });
    await page.locator('[data-pv-radar="keys"]').click();
    const row = page.locator('[data-area-row="technique"]');
    await expect(row.locator('.lb-gap')).toBeVisible();
    await expect(row.locator('[data-lb-seg="arpeggios"] [data-lb-cell="7"]').first()).toHaveAttribute('data-lb-hand', 'L');
    await expect(row.locator('.lb-gap')).toContainText(lang === 'he' ? 'Arpeggios ביד שמאל' : 'Left-hand arpeggios');
    if (SHOTS) {
      await row.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${SHOTS}/skillmap-${lang}.png`, fullPage: false });
      await row.evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.screenshot({ path: `${SHOTS}/technique-row-${lang}.png`, fullPage: false });
    }
    expect(errors).toEqual([]);
  });
}
