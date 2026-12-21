// The improvisation transcript in the real app (owner 2026-12-21, docs/mockups/improv-transcript.html): a real stage take
// played on the stub MIDI keyboard through the coach run (Drills › Improvisation), its result transcript, Listen back,
// Select bars → Send to Encore → the phrase open in Encore.
//   npx playwright test -c e2e/acceptance/acceptance.config.ts improvTranscript
import { expect, test, type Page } from '@playwright/test';
import { boot, seed, takeNow, type TakeInfo } from './kit';

const OUT = process.env.TX_SHOTS ?? 'test-results/acceptance/tx';
const shot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });

/** A line on the take's clock: two notes a beat (chord tones and steps of C), for `beats` beats. */
async function playLine(page: Page, info: TakeInfo, beats: number) {
  await page.evaluate(
    async ({ info, beats }) => {
      const inp = (window as unknown as { __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } }).__midiIn;
      const beatMs = 60000 / (info.bpm || 100);
      const line = [60, 64, 67, 71, 72, 69, 65, 62, 64, 67, 71, 74, 72, 67, 64, 61];
      const evs: { at: number; d: number[] }[] = [];
      for (let k = 0; k < beats * 2; k++) {
        const at = info.zero! + info.latencyMs + k * (beatMs / 2);
        const p = line[k % line.length];
        evs.push({ at, d: [0x90, p, 76] }, { at: at + beatMs * 0.4, d: [0x80, p, 0] });
      }
      evs.sort((a, b) => a.at - b.at);
      for (const e of evs) {
        const wait = e.at - performance.now();
        if (wait > 2) await new Promise((r) => setTimeout(r, wait));
        inp.onmidimessage?.({ data: new Uint8Array(e.d), timeStamp: e.at });
      }
    },
    { info, beats },
  );
}

test('a stage take: the line written out, Listen back, Send to Encore, the phrase in Encore', async ({ page }) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await boot(page);
  await seed(page, { lang: 'en' });
  await page.goto('/#/drills');
  const fam = page.locator('[data-family="k-istage"]').first();
  await fam.scrollIntoViewIfNeeded();
  await shot(page, '01-hub');
  await fam.click();
  await page.waitForTimeout(1500);
  await shot(page, '02-opened');
  // a family page (its stages) → the first stage; a brief → Ready
  // the session page: no level check first, then Start
  const check = page.getByRole('switch', { name: /level check first/ });
  if ((await check.count()) && (await check.getAttribute('aria-checked')) === 'true') await check.click();
  await page.getByRole('button', { name: /^Start$/ }).first().click();
  await page.waitForTimeout(1500);
  await shot(page, '02b-started');
  // the take: arm, play over the form, wait for its end
  let info: TakeInfo | null = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 60_000) {
    info = await takeNow(page);
    if (info && !info.ended && info.zero !== null) break;
    const skip = page.getByRole('button', { name: /Skip, I know this/ });
    if (await skip.count().catch(() => 0)) await skip.first().click({ timeout: 2000 }).catch(() => {});
    const cal = page.getByRole('button', { name: /Skip: timing may be off/ });
    if (await cal.count().catch(() => 0)) await cal.first().click({ timeout: 2000 }).catch(() => {});
    const ready = page.locator('[data-brief-ready], [data-take-start]').first();
    if (await ready.count().catch(() => 0)) await ready.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(300);
  }
  await shot(page, '03-take');
  console.log('TAKE', info?.itemId, info?.bpm, info?.kind);
  expect(info, 'a take armed').not.toBeNull();
  await expect(page.locator('[data-tx-live]')).toBeVisible();
  const lenBeats = Number((await page.locator('[data-tx-sheet]').first().getAttribute('data-tx-sheet'))?.split('-')[1] ?? 4) * 4;
  await playLine(page, info!, Math.min(lenBeats, 32));
  await shot(page, '04-live');
  await expect(page.locator('[data-tx-mode="graded"]')).toBeVisible({ timeout: 120_000 });
  await shot(page, '05-result');
  // Listen back: the playing bar lit
  await page.locator('[data-tx-listen-btn]').click();
  await page.locator('[data-tx-play]').click();
  await expect(page.locator('[data-tx-listen="on"]')).toBeVisible();
  await page.waitForTimeout(1500);
  await shot(page, '06-listen');
  await page.locator('[data-tx-play]').click();
  await page.locator('[data-tx-listen-btn]').click();
  // Select bars 1–2 → Send to Encore
  await page.locator('[data-tx-select-btn]').click();
  await page.locator('.tx-map [data-tx-bar="1"]').click();
  await page.locator('.tx-map [data-tx-bar="2"]').click();
  await expect(page.locator('[data-tx-selbar="1-2"]')).toBeVisible();
  await page.locator('[data-tx-send]').click();
  const saved = page.locator('[data-tx-saved]');
  await expect(saved).toBeVisible();
  await shot(page, '07-saved');
  const id = await saved.getAttribute('data-tx-saved');
  expect(id).toMatch(/^enc|^p/);
  // the phrase in Encore
  await page.goto(`/#/encore/phrase/${id}`);
  await page.waitForTimeout(2500);
  await shot(page, '08-encore');
  await expect(page.locator(`[data-encore]`).first()).toBeVisible();
  expect(errors).toEqual([]);
});
