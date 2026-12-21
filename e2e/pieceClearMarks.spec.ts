// Owner 2026-12-18: a small button clears the correct / wrong marks from the staff, and Pause clears them too (the clean
// score to look at and fix). A wait pass of the Minuet: a first key marks a note, Clear removes the mark, the next key's
// mark shows, Pause leaves a clean staff. Hebrew and English at 390x844; screenshots in docs/mt-shots/ (not committed).
import { expect, test, type Page } from '@playwright/test';
import { playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const key = (page: Page, midi: number) =>
  page.evaluate(async (m) => {
    const acc = await navigator.requestMIDIAccess();
    const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    input.onmidimessage?.({ data: new Uint8Array([0x90, m, 80]), timeStamp: performance.now() });
    setTimeout(() => input.onmidimessage?.({ data: new Uint8Array([0x80, m, 0]), timeStamp: performance.now() }), 100);
  }, midi);
const onStaff = (page: Page) => page.evaluate(() => document.querySelectorAll('.score-view [data-mark]:not([data-mark=""]), .score-view .score-played *').length);

for (const lang of ['he', 'en'] as const)
  test(`clear the marks from the staff: the button and Pause (${lang})`, async ({ page }) => {
    test.setTimeout(300_000);
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['minuet-g-anh114']);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    const entry = page.locator('[data-session-frame="entry"]');
    await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
    if (await entry.count()) await entry.getByRole('button').last().click();
    await page.locator('[data-drill-play]').click();
    await playPassage(page, { id, wrong: true });
    await expect(page.locator('[data-wait-mode]')).toBeVisible({ timeout: 30_000 });
    // a wait pass: the first notes of bar 1 are written D5 (74) and G5... play two wrong keys, then check
    await key(page, 61);
    await page.waitForTimeout(300);
    await key(page, 63);
    await page.waitForTimeout(300);
    await expect.poll(() => onStaff(page)).toBeGreaterThan(0);
    await expect(page.locator('[data-score-legend]')).toBeVisible();
    await page.screenshot({ path: `docs/mt-shots/pn-clear-1-marks-${lang}-390.png` });
    await page.locator('[data-score-clear]').click();
    await expect.poll(() => onStaff(page)).toBe(0);
    await page.screenshot({ path: `docs/mt-shots/pn-clear-2-cleared-${lang}-390.png` });
    // the next key marks again
    await key(page, 65);
    await expect.poll(() => onStaff(page)).toBeGreaterThan(0);
    // Pause: a clean staff, whatever was on it
    await page.locator('[data-piece-pause]').click();
    await expect(page.locator('[data-piece-paused]')).toBeVisible();
    expect(await onStaff(page)).toBe(0);
    await page.screenshot({ path: `docs/mt-shots/pn-clear-3-paused-${lang}-390.png` });
    // owner 2026-12-21: ONE button in ONE place toggles Pause / Resume (the same spot, not a second button below), and Resume
    // does not bring the cleared marks back: the take continues on a clean staff
    const toggle = page.locator('[data-piece-toggle]');
    await expect(toggle, 'ONE toggle button on the screen').toHaveCount(1);
    await expect(toggle).toHaveAttribute('data-piece-toggle', 'paused');
    expect(await toggle.innerText()).toMatch(lang === 'he' ? /להמשיך/ : /Resume/);
    const pausedBox = await toggle.boundingBox();
    await expect(page.locator('[data-piece-end]')).toBeVisible();
    await toggle.click();
    await expect(page.locator('[data-piece-paused]')).toHaveCount(0);
    await page.waitForTimeout(1500);
    expect(await onStaff(page), 'Resume leaves the staff clean').toBe(0);
    const resumedBox = await page.locator('[data-piece-toggle]').boundingBox();
    await expect(page.locator('[data-piece-toggle]')).toHaveAttribute('data-piece-toggle', 'running');
    expect(resumedBox?.y, 'the toggle stays in the same place').toBe(pausedBox?.y);
    await page.screenshot({ path: `docs/mt-shots/pn-clear-4-resumed-${lang}-390.png` });
  });
