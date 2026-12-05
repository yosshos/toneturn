import { expect, test, type Page } from '@playwright/test';

// 0.179 spec gap 6 (review): a switch drill's scale lane rides in the chart row and keeps the staff's 8-bar cut (paged
// over 32 beats), so every k-switch level's run screen fits one phone screen (320x720): no vertical or sideways scroll.
// E2E_BASE: point at another dev server (a worktree's own vite).
test.use({ viewport: { width: 320, height: 720 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

const seed = async (page: Page, lang: 'en' | 'he', plays: 'keys' | 'guitar') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang, plays }) => {
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: plays === 'keys' ? 'piano' : plays, guitarAddOns: ['jazz'], bassTrack: 'both' };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: [plays], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', plays], activeCourse: plays, jazzFocus: [plays], seenVersion: '9.9.9', drills };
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
    { lang, plays },
  );
};
const LEVELS = ['k-switch-1', 'k-switch-2', 'k-switch-3', 'k-switch-4', 'k-switch-5', 'k-switch-6', 'k-switch-7'];

test('k-switch: the run screen with its scale lane fits one screen (320x720)', async ({ page }) => {
  test.setTimeout(400_000);
  await seed(page, 'en', 'keys');
  const bad: string[] = [];
  for (const level of LEVELS) {
    await page.goto('about:blank');
    await page.goto('/?unlock=all&lang=en#/drills');
    await page.waitForTimeout(800);
    await page.locator('[data-topic="all"]').click();
    await page.waitForTimeout(400);
    await page.locator('[data-family-levels="k-switch"], [data-family="k-switch"]:not([data-family-direct])').click();
    const card = page.locator(`[data-level="${level}"]`);
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
    await page.locator(`[data-level-start="${level}"]`).click();
    await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
    await expect(page.locator('[data-drills="run"]')).toBeVisible();
    await page.waitForTimeout(600);
    const p = await page.evaluate(() => {
      const out: string[] = [];
      const banner = document.querySelector('.sim-banner') as HTMLElement | null;
      if (banner) banner.style.display = 'none';
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.push(`wide ${document.documentElement.scrollWidth}`);
      const over = document.scrollingElement!.scrollHeight - innerHeight;
      if (over > 2) out.push(`taller by ${over}`);
      return out;
    });
    if (p.length) {
      bad.push(`${level}: ${p.join(', ')}`);
      await page.screenshot({ path: `test-results/switchlane-${level}.png`, fullPage: true });
    }
  }
  expect(bad).toEqual([]);
});
