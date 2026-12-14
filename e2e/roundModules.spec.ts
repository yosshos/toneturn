// SKILLS-FIX §1.4 / §1.5 (K7, re-applied 2026-12-14): the promotion round through the one host. A piano learner whose
// Technique Level 2 waits for its round (tests/pmFixtures PIANO_ITEMS: scales and arpeggios passed in every key, no
// round record yet) starts a session:
//   • Drills By topic (the scales card): the round brief opens over the module (Start / Later); Later goes on into the
//     family's own session, Start plays the round's first step (its light warm-up) in the normal take screen;
//   • the daily workout: the da-round block after the warm-up opens the same brief.
// SHOTS=1 writes the briefs and the first step in he + en at 390 and 1280 px to docs/fresh-shots/ (not committed).
import { expect, test, type Page } from '@playwright/test';

const SHOTS = !!process.env.SHOTS;
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `docs/fresh-shots/${name}.png` });
};

/** A started keys course (the placement done: a fresh learner gets the placement screen instead), PIANO_ITEMS, and
 *  optionally today's workout run with the round block at its head. */
async function seed(page: Page, lang: 'en' | 'he', withRun: boolean) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang, withRun }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const fx = await imp('/tests/pmFixtures.ts');
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const progress = { version: 1, xp: 120, applied: [], lessons: { placement: { completions: 1 } }, history: [], streak: { count: 1, lastDay: today }, review: [], drillItems: fx.PIANO_ITEMS };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, headphones: true, micLatencyMs: 60, dailyMinutes: 20, intake: { v: 1, at: now.toISOString(), music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 20, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', courseStart: { keys: { legacy: true } }, seenVersion: '9.9.9', drills };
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
      if (withRun) {
        const blocks = [
          { id: 'da-round', target: { kind: 'round', area: 'technique', t: 2 }, minutes: 3 },
          { id: 'da-technique', target: { kind: 'family', family: 'scales' }, minutes: 17 },
        ];
        const run = { day: today, blocks, at: 0, used: {}, steps: [], items: {}, id: `${today}:keys:e2e`, course: 'keys', focus: 'plan', planned: 20 };
        localStorage.setItem('toneturn.slots.v1', JSON.stringify([{ key: `workout:${today}:keys`, title: 'x', route: 'home', done: 0, total: 2, data: run, savedAt: now.toISOString() }]));
      }
    },
    { lang, withRun },
  );
}

const brief = (page: Page) => page.locator('[data-round-brief="technique"]');

for (const lang of ['en', 'he'] as const)
  for (const width of [390, 1280] as const) {
    test(`Drills By topic opens with the round; Later goes on into the session (${lang} ${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      await seed(page, lang, false);
      await page.goto(`/?lang=${lang}#/drills`);
      await page.locator('[data-family="scales"]').first().click();
      await expect(brief(page)).toBeVisible({ timeout: 30_000 });
      await expect(brief(page).locator('.tb-what')).toContainText(lang === 'he' ? 'בדיקת רמה 2' : 'Level 2 check');
      await expect(brief(page).locator('.tb-what')).toContainText('Technique');
      // the brief fits one screen: no scroll
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await shot(page, `round-brief-drills-${lang}-${width}`);
      await page.locator('[data-round-start]').click();
      await expect(page.locator('[data-round-run="technique"][data-round-step="warm"]')).toBeVisible({ timeout: 30_000 });
      await shot(page, `round-warm-drills-${lang}-${width}`);
    });

    test(`the workout's round block opens the same brief (${lang} ${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      await seed(page, lang, true);
      await page.goto(`/?lang=${lang}#/workoutrun`);
      await expect(page.locator('[data-wk-go]')).toBeVisible({ timeout: 30_000 });
      await shot(page, `round-block-workout-${lang}-${width}`);
      await page.locator('[data-wk-go]').click();
      await expect(brief(page)).toBeVisible({ timeout: 30_000 });
      await shot(page, `round-brief-workout-${lang}-${width}`);
    });
  }

test('Later: nothing written, the module goes on, and Check now in the same session says Ready next session', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, 'en', false);
  await page.goto('/?lang=en#/drills');
  await page.locator('[data-family="scales"]').first().click();
  await expect(brief(page)).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-round-later]').click();
  await expect(page.locator('[data-round-screen]')).toHaveCount(0);
  await expect(page.locator('[data-coach-intro]')).toBeVisible({ timeout: 30_000 });
  // Check now in the same session goes through the same gate: Later was this session's offer → "Ready next session"
  await page.goto('/?lang=en#/skills');
  await page.getByRole('tab', { name: /Skills/ }).click();
  await page.locator('[data-section="technique"] summary').click();
  await page.locator('[data-check-now="technique"]').click();
  await expect(page.locator('[data-round-next-session]')).toBeVisible();
  await expect(page.locator('[data-round-screen]')).toHaveCount(0);
});
