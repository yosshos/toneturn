import { expect, test, type Page } from '@playwright/test';

// Owner bug 2026-12-21: k-switch-2 was titled "C and G major" over a take that played F major (B flat) in bars 3 and 4.
// A switch item draws its line at the take's start (partner side, start degree, direction); a plain run's header took the
// title of the queue's base drill (no draw), so it named the 5th above while the first take drew the 5th below. The header
// names the take on the screen: the keys in its title are the keys of the "Play" card's title, for every level of the family.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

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

const keysOf = (t: string | null | undefined): string => t?.match(/\b([A-G][\u266d\u266f]?) and ([A-G][\u266d\u266f]?) major/)?.slice(1, 3).join('+') ?? '';

test('k-switch-2: the header names the keys of the take it plays (C and F, not C and G)', async ({ page }) => {
  test.setTimeout(200_000);
  await seed(page, 'en', 'keys');
  await page.goto('about:blank');
  await page.goto('/?unlock=all&lang=en#/drills');
  await page.waitForTimeout(800);
  await page.locator('[data-topic="all"]').click();
  await page.waitForTimeout(400);
  await page.locator('[data-family-levels="k-switch"], [data-family="k-switch"]:not([data-family-direct])').click();
  const card = page.locator('[data-level="k-switch-2"]');
  await card.scrollIntoViewIfNeeded();
  if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
  await page.locator('[data-level-start="k-switch-2"]').click();
  await expect(page.locator('[data-drills="run"]')).toBeVisible();
  await page.waitForTimeout(1500);
  const head = await page.locator('h1').first().textContent();
  // the title of the take as the Play card names it (the drill the take plays)
  const play = await page.locator('main').getByText(/^Play: .* major/).first().textContent();
  expect(keysOf(play), `the Play card names two keys: ${play}`).not.toBe('');
  expect(keysOf(head), `the header "${head}" names the keys of the take "${play}"`).toBe(keysOf(play));
});
