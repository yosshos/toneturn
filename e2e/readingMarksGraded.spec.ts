// SPEC-LEVELS-BY-COMBINATION R5 on screen: a reading step from Level 4 (k-read-5) is graded on its written staccato and
// slurs (MIDI). The dev-only 'clean' take holds every note to the next one, so a staccato passage names the long staccato
// notes on the result card, and Why? lists the graded mark lines. English and Hebrew at 390 px; SHOT_DIR=… keeps the screenshots.
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

/** A keys learner (the feedbackUi seed, inlined: a spec never imports another spec). */
const seed = async (page: Page, lang: 'en' | 'he') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (lang) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
    const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills };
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
  }, lang);
};
const shot = async (page: Page, name: string) => {
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` });
};
const open = async (page: Page, lang: 'en' | 'he', level: string) => {
  await page.goto('about:blank');
  await page.goto(`/?unlock=all&lang=${lang}#/drills`);
  await page.locator('[data-topic="all"]').click();
  await page.locator(`[data-family-levels="k-read"][data-steps~="${level}"], [data-family="k-read"][data-steps~="${level}"]:not([data-family-direct])`).first().click();
  const card = page.locator(`[data-level="${level}"]`);
  await card.scrollIntoViewIfNeeded();
  if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
  await page.locator(`[data-level-start="${level}"]`).click();
  await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
  await expect(page.locator('[data-drills="run"]')).toBeVisible();
  await page.locator('[data-brief-ready]').click({ timeout: 5000 }).catch(() => {});
};
const take = async (page: Page) => {
  // Ready may already have started the synthesized take; else Play starts it
  if (!(await page.locator('.drill-result').isVisible())) await page.locator('[data-drill-play]').click({ timeout: 20_000 }).catch(() => {});
  await expect(page.locator('.drill-result')).toBeVisible({ timeout: 300_000 });
  await page.waitForTimeout(700);
  return (await page.locator('.drill-result').textContent())?.replace(/\s+/g, ' ').trim() ?? '';
};
const noSideScroll = async (page: Page) => {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw).toBeLessThanOrEqual(iw + 1);
};

for (const lang of ['en', 'he'] as const)
  test(`a Level 4 reading take is graded on its staccato and slurs (${lang})`, async ({ page }) => {
    test.setTimeout(420_000);
    // the dev-only synthesized take, read when the Play button renders (fakeTake.ts: graded as a keyboard take)
    await page.addInitScript(() => ((window as unknown as { __fakeTake?: string }).__fakeTake = 'clean'));
    await seed(page, lang);
    await open(page, lang, 'k-read-5');
    const r4 = await take(page);
    await noSideScroll(page);
    await shot(page, `lbc-r5-read-L4-${lang}-390`);
    console.log(`L4 (${lang}):`, r4);
    // the synthesized take holds every note: the written staccato is named, the take is not clean (R5)
    expect(r4).toMatch(lang === 'en' ? /Staccato too long/ : /סטקטו ארוך מדי/);
    // Why?: the graded mark lines of the take (slurs, staccato) beside notes and time
    await page.locator('.take-review [data-why]').first().click();
    await expect(page.locator('[data-why-sheet]')).toBeVisible();
    await page.waitForTimeout(400);
    await shot(page, `lbc-r5-read-L4-why-${lang}-390`);
    console.log(`L4 why (${lang}):`, (await page.locator('[data-why-sheet]').textContent())?.replace(/\s+/g, ' '));
  });
