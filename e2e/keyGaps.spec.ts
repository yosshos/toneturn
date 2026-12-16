import { expect, test, type Page } from '@playwright/test';
import { KEY_GAP_HW, KEY_GAP_PASSES } from '../tests/fixtures/keyGapLearner';

// Owner 2026-12-12 (SPEC-PRACTICE-BY-SUBAREA B7a): what is left for the next level is named exactly — the sub-area and
// its keys — as a small mark and one line on Overview and the Skill map, and one tap opens that drill in that key. The
// learner: Technique at Level 3, Level 4 scales in every key, Level 4 arpeggios in every key but G and D major.

test.use({ viewport: { width: 390, height: 844 } });

const SHOTS = process.env.B7A_SHOTS;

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
    { lang, passes: KEY_GAP_PASSES, hw: KEY_GAP_HW },
  );
};

for (const lang of ['en', 'he'] as const) {
  test(`${lang}: the next-level gap is named on Overview and the Skill map, and a tap opens that drill`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, lang);
    await page.goto(`/?unlock=all&rubato=1&lang=${lang}#/skills`);
    await page.locator('#ps-tab-overview').click();
    const line = page.locator('.pv-gaps .gap-line');
    await expect(line).toBeVisible();
    await expect(line).toHaveAttribute('data-gaps-level', '4');
    await expect(line).toContainText('Arpeggios');
    // G6: the sub-area name is English in every language, in its own isolate (the same source as the level bar)
    await expect(line.locator('bdi[data-axis="sub:arpeggios"]').first()).toHaveText('Arpeggios');
    // D1 (keySets.test): the closest gap leads — Technique's arpeggios in G and D; Melodic's first steps follow it
    await expect(line.locator('.gap-item').first().locator('bdi')).toHaveText(['Arpeggios', 'G', 'D']);
    await expect(line.locator('.gap-mark')).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/overview-${lang}.png`, fullPage: false });
    // the Skill map row of Technique carries the same line
    await page.locator('[data-pv-radar="keys"]').click();
    // owner 2026-12-12: the Skill map row is the level bar now — its one gap line names the same keys
    const row = page.locator('[data-area-row="technique"]');
    await expect(row.locator('.lb-gap')).toBeVisible();
    await expect(row.locator('.lb-gap .lb-link').first().locator('.lb-keys')).toHaveText(lang === 'he' ? 'G · D' : 'G, D');
    if (SHOTS) {
      await row.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${SHOTS}/skillmap-${lang}.png`, fullPage: false });
    }
    // one tap: that drill step in G major
    const item = row.locator('.lb-gap .lb-link').first();
    const target = (await item.getAttribute('data-gap-target'))!;
    expect(target).toMatch(/^arpeggios-\d+@7$/);
    await item.click();
    const run = page.locator('[data-drills="run"]');
    await expect.poll(() => errors).toEqual([]);
    await expect(run).toBeVisible({ timeout: 90_000 }); // the drills screen is a lazy chunk (slow on a cold dev server)
    await expect(run).toHaveAttribute('data-run-item', /^arpeggios:[^:]+:7:/);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/drill-${lang}.png`, fullPage: false });
  });
}
