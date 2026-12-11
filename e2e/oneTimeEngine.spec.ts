import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

// One time engine (owner 2026-12-09), the whole app: a slow lesson counts in two bars (a beat slower than 1 s), and a
// game whose click leaves beats out (the band's 2-and-4) says so in one line before the take and through the count-in.
// Screenshots (SHOTS=1) at 390 px, Hebrew and English, for the critical screen review.

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const SHOTS = !!process.env.SHOTS;
const SHOT_DIR = 'docs/time-engine-shots';
if (SHOTS) mkdirSync(SHOT_DIR, { recursive: true });
const shot = async (page: Page, file: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOT_DIR}/${file}.png` });
};

const stubMidi = (page: Page) =>
  page.addInitScript(() => {
    const input = { name: 'Test Keys', onmidimessage: null as null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['1', input]]), onstatechange: null }) });
  });

const fits = (page: Page) =>
  page.evaluate(() => {
    const se = document.scrollingElement!;
    return { over: se.scrollHeight - innerHeight, side: se.scrollWidth - innerWidth };
  });

for (const lang of ['en', 'he'] as const) {
  test(`a slow lesson counts in two bars (${lang})`, async ({ page }) => {
    test.setTimeout(120_000);
    // the first-run voice consent sheet: answer with buttons
    await page.addLocatorHandler(page.getByRole('button', { name: /Use buttons instead|כפתורים/ }), async (b) => {
      await b.click();
    });
    // poly-tap level 7: 7 against 4 at ♩ 54 — a beat of 1.11 s, so the count-in is two bars (8 clicks)
    await page.goto(`/?sim=1&brief=1&unlock=all&lang=${lang}#/topic/poly-tap/7`);
    await page.locator('main.lesson').waitFor({ timeout: 20_000 });
    await page.locator('[data-brief-play]').click({ timeout: 8000 }).catch(() => {});
    const count = page.locator('.lane-countdown, .tap-countdown').first();
    await expect(count).toBeVisible({ timeout: 30_000 });
    // the countdown starts at 8: two bars of four
    const first = Number((await count.textContent())?.trim());
    expect(first).toBeGreaterThan(4);
    await page.waitForTimeout(1200);
    await shot(page, `lesson-slow-countin-${lang}`);
    const s = await fits(page);
    expect(s.side).toBeLessThanOrEqual(1);
  });

  test(`a game with a 2-and-4 click announces it before the take (${lang})`, async ({ page }) => {
    test.setTimeout(120_000);
    await stubMidi(page);
    await page.goto(`/?unlock=all&lang=${lang}#/call5432`);
    await page.locator('main').first().waitFor();
    // a saved run at f (level 5: with the band) resumes there
    await page.evaluate(async () => {
      const path = '/src/storage/resume.ts';
      const m = await import(/* @vite-ignore */ path);
      m.saveSlot('game:call5432', { title: 'call5432', route: 'call5432', done: 0, total: 0, data: { v: 1, game: 'call5432', seed: 7, level: 5, bpm: 92, tier: 'f', takes: [], lives: 3 } });
    });
    await page.goto('about:blank');
    await page.goto(`/?unlock=all&lang=${lang}#/call5432`);
    await page.locator('main .g2-col .btn.take-btn').first().click();
    const notice = page.locator('[data-click-notice="take"]');
    await expect(notice).toBeVisible({ timeout: 10_000 });
    await expect(notice).toContainText(lang === 'en' ? /click/i : /קליק/);
    const midi = page.locator('main [role="radiogroup"] [role="radio"]').filter({ hasText: 'MIDI' }).first();
    if (await midi.count()) await midi.click();
    await page.locator('[data-take-play]').click();
    await page.waitForTimeout(700);
    await expect(notice).toBeVisible();
    await shot(page, `game-jazz-click-${lang}`);
    // the count-in and the bar's beats are ONE line of dots, the notice right under them (owner: one phone screen)
    const dots = await page.locator('.ng-beats').evaluate((d) => {
      const r = d.getBoundingClientRect();
      const n = document.querySelector('[data-click-notice]')!.getBoundingClientRect();
      return { h: r.height, gap: n.top - r.bottom };
    });
    expect(dots.h).toBeLessThanOrEqual(20);
    expect(dots.gap).toBeLessThanOrEqual(24);
    const s = await fits(page);
    expect(s.side).toBeLessThanOrEqual(1);
  });
}
