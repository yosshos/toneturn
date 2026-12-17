// Owner 2026-12-18 (live 0.218, Czerny 599/21): the one-time timing check ("latency gate") is due on his device route. In the
// piece it replaced the take's Start and sat BELOW the score, out of view: no count-in, Toni silent, notes never registered.
// The gate is the shared take's own first step now: it must be on the first screen (no scrolling), a key press starts its 16
// clicks (hands-free), and when the 16 clicks are done the take arms and notes register. Run with the owner's state, the gate on
// (`latgate`) and the routes emptied, at 1280x1080 and at 390, in English and Hebrew.
import { expect, test, type Page } from '@playwright/test';
import { seedLearner } from './pieceScreenKit';
import { armed, notes, seedOwnerPiece, stubKeyboard, stubSpeech } from './pieceOwnerKit';

const SHOTS = process.env.SHOTS_DIR;

async function open(page: Page, lang: 'en' | 'he', size: { width: number; height: number }): Promise<void> {
  await page.setViewportSize(size);
  await stubKeyboard(page, 'early');
  await seedLearner(page, lang, { latencyRoutes: {} });
  const id = await seedOwnerPiece(page, lang);
  await stubSpeech(page, 'default');
  await page.goto(`/?lang=${lang}&latgate#/repertoire/score/${encodeURIComponent(id)}`);
  const start = page.getByRole('button', { name: lang === 'en' ? /^Start$/ : /^מתחילים$/ });
  await expect(start.first().or(page.locator('[data-piece-pausebar]').first())).toBeVisible({ timeout: 60_000 });
  for (let i = 0; i < 12 && !(await page.locator('[data-piece-pausebar]').first().isVisible().catch(() => false)); i++) {
    if (await start.first().isVisible().catch(() => false)) await start.first().click().catch(() => {});
    await page.waitForTimeout(1500);
  }
  await expect(page.locator('[data-piece-pausebar]').first()).toBeVisible({ timeout: 10_000 });
}

/** The gate card's box against the viewport: its whole top part (title and the start control) is on the first screen. */
const inView = (page: Page, sel: string) =>
  page.evaluate((sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, vh: window.innerHeight, scrollY: window.scrollY };
  }, sel);

for (const size of [
  { width: 1280, height: 1080 },
  { width: 390, height: 844 },
])
  for (const lang of ['en', 'he'] as const)
    test(`the timing check is on the first screen and a key press runs it, then the take arms: ${lang} ${size.width}`, async ({ page }) => {
      test.setTimeout(150_000);
      await open(page, lang, size);
      const card = page.locator('[data-latency-gate]');
      await expect(card).toBeVisible({ timeout: 20_000 });
      // on the first screen without scrolling: the card and its start control end above the fold
      const box = await inView(page, '[data-latency-gate]');
      expect(box && box.top >= 0 && box.bottom <= box.vh, `the gate card is not in the viewport: ${JSON.stringify(box)}`).toBe(true);
      const startBtn = await inView(page, '[data-latency-gate] [data-lat-start]');
      expect(startBtn && startBtn.bottom <= startBtn.vh, `the gate's start control is below the fold: ${JSON.stringify(startBtn)}`).toBe(true);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/gate-${lang}-${size.width}-card.png` });
      // a key on every click once the clicks run: the key is sent as the pad shows the click (the offset is the page's own few ms)
      await page.evaluate(() => {
        const kb = (window as unknown as { __kb: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } }).__kb;
        let last = '';
        new MutationObserver(() => {
          const pad = document.querySelector('[data-lat-pad]');
          const t = pad?.textContent ?? '';
          if (!pad || t === last || t === '·') return;
          last = t;
          kb.onmidimessage?.({ data: new Uint8Array([0x90, 61, 80]), timeStamp: performance.now() });
          setTimeout(() => kb.onmidimessage?.({ data: new Uint8Array([0x80, 61, 0]), timeStamp: performance.now() }), 80);
        }).observe(document.body, { subtree: true, childList: true, characterData: true });
      });
      // a key press starts the 16 clicks (hands-free)
      await notes(page, [60]);
      await expect(page.locator('[data-lat-pad]')).toBeVisible({ timeout: 10_000 });
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/gate-${lang}-${size.width}-run.png` });
      // the 16 clicks (90 bpm) play out, then the delay is saved and the card goes
      // (a loaded machine can make a run unsteady: the card says so and "Try again" runs it once more — never a silent stall)
      const t2 = Date.now();
      while (Date.now() - t2 < 80_000 && (await page.locator('[data-latency-gate]').count()) > 0) {
        const again = page.locator('[data-latency-gate] [data-lat-start]');
        if (await again.isVisible().catch(() => false)) await again.click().catch(() => {});
        await page.waitForTimeout(500);
      }
      await expect(page.locator('[data-latency-gate]')).toHaveCount(0);
      // the take arms on a key and notes register
      const t1 = Date.now();
      let up = false;
      while (Date.now() - t1 < 20_000 && !(up = await armed(page))) {
        await notes(page, [60]);
        await page.waitForTimeout(600);
      }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/gate-${lang}-${size.width}-after.png` });
      expect(up, 'after the timing check the take did not arm on a key press').toBe(true);
    });

// a gate nobody touches never holds the loop silently: after 20 s the card shows itself again with a line, on the first screen,
// and the evidence ring has it
for (const lang of ['en', 'he'] as const)
  test(`an untouched timing check shows itself again after 20 s, with a line and in the evidence ring: ${lang} 390`, async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, lang, { width: 390, height: 844 });
    await expect(page.locator('[data-latency-gate]')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-lat-waiting]')).toHaveCount(0);
    await expect(page.locator('[data-lat-waiting]')).toBeVisible({ timeout: 30_000 });
    const box = await inView(page, '[data-latency-gate]');
    expect(box && box.top >= 0 && box.bottom <= box.vh, `the waiting gate card is not in the viewport: ${JSON.stringify(box)}`).toBe(true);
    const ring = await page.evaluate(async () => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const ev = await imp('/src/speech/evidenceRing.ts');
      return (ev.holdEvents() as { where: string; state: Record<string, unknown> }[]).filter((h) => h.where === 'gate').map((h) => h.state);
    });
    expect(ring.some((s: Record<string, unknown>) => Number(s.late) >= 1), `no late-gate record in the evidence ring: ${JSON.stringify(ring)}`).toBe(true);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/gate-${lang}-390-waiting.png` });
  });
