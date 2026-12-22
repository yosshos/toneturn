import { expect, test, type Page } from '@playwright/test';
import { asWritten, midiSession, nextTake, playInto } from './keySessionKit';

// Owner 2026-12-22 (live 0.261): in Drills › Harmony he tapped what is left for the next level ("Left: … C"), played ONE
// take and the app threw him to Insights; again: the same. A session goes back to where it was opened, a gap opens the
// step's coach session (its takes follow one another), and its end is a page left by a button.

const SHOTS = process.env.RETURN_SHOTS;
const ITEM = 'k-sharm:hl-ta:0:R:op0';
const STEP = 'k-sharm-7';

/** The learner as he was: the exercise clean at ♩30 two days ago, its goal ♩50, the free stages done. */
export const seedLearner = async (page: Page, lang: 'en' | 'he', placed = 0) => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang, item, placed }) => {
      const now = new Date();
      const ago = new Date(now.getTime() - 2 * 86_400_000).toISOString();
      const st = { itemId: item, family: 'k-sharm', key: 0, hands: 'R', takes: 4, streak: 0, fails: 0, goalBpm: 50, cleanBpm: 30, targetBpm: 90, last: ago, lastQual: ago, ewma: { acc: 0.99, sd: 25, cv: 0.04, vsd: 0, hands: 0 }, history: [{ at: ago, bpm: 30, cv: 0.03 }], passLog: [], rubato: { free: 2, quarters: 1 }, activeMs: 180000, channels: {} };
      const progress = { version: 1, xp: 40, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.toISOString().slice(0, 10) }, review: [], drillItems: { [item]: st }, axisRows: {} };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, midiInput: true, miniLessons: false, noSing: true, noMic: true, reading: true, intake: { v: 1, at: now.toISOString(), music: 1, singing: 1, theory: 1, reading: 1, plays: ['piano'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true }, courses: ['ear', 'keys'], activeCourse: 'keys', drillStart: placed ? { scales: placed } : { scales: 1 }, seenVersion: '9.9.9' };
      localStorage.clear();
      sessionStorage.clear();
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
    { lang, item: ITEM, placed },
  );
};

const openHarmony = async (page: Page, lang: 'en' | 'he') => {
  await page.goto(`/?unlock=all&handsfree=1&lang=${lang}#/drills`);
  await page.locator('[data-topic="harmony"]').click({ timeout: 180_000 });
  await expect(page.locator('[data-topic="harmony"]')).toHaveClass(/\bon\b/);
};

test('a gap opened in Drills > Harmony: two takes on a MIDI keyboard, the result page, then back in Harmony', async ({ page }) => {
  await midiSession(page, 'return undefined;');
  await seedLearner(page, 'en');
  await openHarmony(page, 'en');
  const link = page.locator(`[data-level-bar="harmony"] [data-gap-target="${STEP}@0"]`).first();
  await expect(link).toBeVisible();
  await link.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  await link.click();
  const run = page.locator('[data-drills="run"]');
  await expect(run).toBeVisible();
  const start = page.locator('[data-coach-start], [data-drill-play], [data-brief-ready]').first();
  await expect(start).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/entry-en.png` });
  await start.click();
  let zero = 0;
  for (let k = 0; k < 2; k++) {
    const t = await nextTake(page, zero, 90_000);
    zero = t.zero;
    expect(t.itemId).toBe(ITEM);
    await playInto(page, t, asWritten(t));
    // never thrown out: another take counts in by itself, on the same screen
    if (k === 0)
      await expect
        .poll(() => page.evaluate((z) => `${location.hash}${((window as unknown as { __takeNow?: { zero: number } }).__takeNow?.zero ?? 0) > z ? ' next take' : ''}`, zero), { timeout: 60_000 })
        .toMatch(/^#\/insights|next take/);
    expect(await page.evaluate(() => location.hash), `after take ${k + 1}`).toBe('#/drills');
    await expect(run).toBeVisible();
  }
  await page.waitForTimeout(4000);
  await page.locator('[data-coach-stop]').click();
  await expect(page.locator('[data-coach-end]')).toBeVisible();
  // the result waits for its button: a note does not leave it
  await page.waitForTimeout(1500);
  await page.evaluate(() => (window as unknown as { __midiIn: { onmidimessage: (e: { data: Uint8Array; timeStamp: number }) => void } }).__midiIn.onmidimessage({ data: new Uint8Array([0x90, 60, 80]), timeStamp: performance.now() }));
  await page.waitForTimeout(500);
  await expect(page.locator('[data-coach-end]')).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/end-en.png` });
  await page.locator('[data-coach-back]').click();
  await expect(page.locator('[data-drills="hub"]')).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toBe('#/drills');
  await expect(page.locator('[data-topic="harmony"]')).toHaveClass(/\bon\b/);
  await expect(link).toBeVisible();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(80);
});

test('the same gap from Progress: Back returns to Progress, at the same place, never to Insights', async ({ page }) => {
  await midiSession(page, 'return undefined;');
  await seedLearner(page, 'he');
  await page.goto('/?unlock=all&handsfree=1&lang=he#/skills');
  await page.locator('#ps-tab-skills').click({ timeout: 180_000 });
  const link = page.locator('[data-area-row="harmony"] [data-gap-target]').first();
  await expect(link).toBeVisible();
  await link.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  await link.click();
  await expect(page.locator('[data-coach-intro]')).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/entry-he.png` });
  await page.locator('button.k-ib[title="חזרה"]:visible').first().click();
  await expect(link).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toBe('#/skills');
  await expect.poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - y), { timeout: 10_000 }).toBeLessThan(80);
});
