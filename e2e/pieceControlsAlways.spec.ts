// Owner 2026-12-18 (Hanon, The Virtuoso Pianist No. 6, live 0.223): the approved Listen button and the Clear-marks button were
// missing on screen. Both must be reachable at every moment of a piece session — ready, while a take plays, between takes —
// in the one shared piece screen. Hebrew and English, 390x844; screenshots in docs/bt-shots/ (not committed).
import { expect, test, type Page } from '@playwright/test';
import { clippedText, playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const visible = (page: Page, sel: string) =>
  page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => { const r = (e as HTMLElement).getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'; }), sel);
const LISTEN = '[data-piece-listen-go], [data-piece-listen-take]'; // the listen row, or the take frame's own button
const CLEAR = '[data-score-clear]';

for (const lang of ['he', 'en'] as const)
  test(`piece session: Listen and Clear are reachable in every state (${lang} 390)`, async ({ page }) => {
    test.setTimeout(300_000);
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['hanon-vp-06']);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    const entry = page.locator('[data-session-frame="entry"]');
    await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
    if (await entry.count()) await entry.getByRole('button').last().click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(500);
    const state: Record<string, unknown> = {};
    state.ready = { listen: await visible(page, LISTEN), clear: await visible(page, CLEAR) };
    await page.screenshot({ path: `docs/bt-shots/controls-ready-${lang}-390.png` });
    await page.locator('[data-drill-play]').click();
    await expect(page.locator('html[data-taking]')).toHaveCount(1, { timeout: 60_000 });
    await page.waitForTimeout(400);
    state.taking = { listen: await visible(page, LISTEN), clear: await visible(page, CLEAR) };
    await page.screenshot({ path: `docs/bt-shots/controls-taking-${lang}-390.png` });
    // the take frame's Listen: the next take counts in or runs -> Listen pauses it and plays the task's bars
    const tk = page.locator('[data-piece-listen-take]');
    expect(await clippedText(page, '.score-clear-row'), 'the labels fit their buttons').toEqual([]);
    await tk.click();
    await expect(page.locator('[data-piece-paused]')).toBeVisible();
    await expect(page.locator('[data-piece-listen="on"]')).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: `docs/bt-shots/controls-listen-${lang}-390.png` });
    await page.locator('[data-piece-resume]').click();
    // the paused screen keeps the take frame (html[data-taking]), so the flag no longer says "a take began": its Stop button does
    await expect(page.locator('[data-drill-stop]')).toBeVisible({ timeout: 60_000 });
    await playPassage(page, { id, wrong: true });
    await expect(page.locator('[data-piece-result="take"] [data-result-next]')).toBeVisible({ timeout: 30_000 });
    state.between = { listen: await visible(page, LISTEN), clear: await visible(page, CLEAR) };
    await page.screenshot({ path: `docs/bt-shots/controls-between-${lang}-390.png` });
    console.log(JSON.stringify(state));
    expect((state.ready as { listen: boolean }).listen, 'Listen on the ready screen').toBe(true);
    expect(state.taking, 'Listen and Clear inside the take frame').toEqual({ listen: true, clear: true });
    expect((state.between as { listen: boolean }).listen, 'Listen between takes').toBe(true);
  });
