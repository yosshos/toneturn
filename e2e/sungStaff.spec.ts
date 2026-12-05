import { expect, test } from '@playwright/test';
import { openSungTopic, singUntil, stimStarts, VF_CHUNK, watchStimulus } from './sungStaffKit';

// SPEC-EAR-SUNG-CHORD §3.2.5 (merge 1): the sung staff is on screen before the first sound of the first take — the
// VexFlow drawing or the stand-in staff, never an empty box — on a clean load (fresh browser context, service worker
// blocked) with VexFlow held on the network until that first sound, at 390 and 320 wide. On an Ear item the stand-in shows no note head (a head at
// its height would give the answer away). E2E_BASE: point at another server (a worktree's own build).
test.use({ serviceWorkers: 'block', permissions: ['microphone'], hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

for (const width of [390, 320]) {
  test(`a staff before the first stimulus, VexFlow held back, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 720 : 844 });
    // VexFlow held on the network until the first stimulus has started (the controller's wait times out on it)
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route(VF_CHUNK, async (route) => {
      await held;
      await route.continue().catch(() => {});
    });
    await watchStimulus(page);
    await openSungTopic(page);
    await expect.poll(async () => (await stimStarts(page)).length, { timeout: 90_000 }).toBeGreaterThan(0);
    const landed = page.waitForEvent('requestfinished', { predicate: (r) => VF_CHUNK.test(r.url()), timeout: 60_000 });
    release();
    const [first] = await stimStarts(page);
    expect(first.kind).toBe('kind-sing-seq');
    expect(first.vfStave || first.standin, JSON.stringify(first)).toBe(true);
    // VexFlow was not in: the stand-in carried the first take (after the 1.5 s wait), no head on this Ear item
    expect(first.view).toBe('standin');
    expect(first.wait).toBe('timeout');
    expect(first.heads).toBe(0);
    expect(first.slots).toBeGreaterThan(0);
    // once it has landed, the next question is drawn by VexFlow before its stimulus
    await landed;
    await singUntil(page, 2);
    const second = (await stimStarts(page))[1];
    expect(second.vfStave, JSON.stringify(second)).toBe(true);
    expect(second.view).toBe('score');
  });
}

test('an Ear item whose VexFlow load fails: the stand-in, no note head, never an empty box', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(VF_CHUNK, (route) => route.abort('failed'));
  await watchStimulus(page);
  await openSungTopic(page);
  const staff = page.locator('.sung-staff[data-vf="failed"]');
  await expect(staff).toBeVisible({ timeout: 60_000 });
  await expect(staff.locator('[data-staff-standin]')).toBeVisible();
  await expect(staff.locator('.standin-head')).toHaveCount(0);
  await expect(staff.locator('.standin-line')).toHaveCount(5);
  const box = await staff.locator('.sung-stage').boundingBox();
  expect(box!.height).toBeGreaterThan(60);
  await expect.poll(async () => (await stimStarts(page)).length, { timeout: 30_000 }).toBeGreaterThan(0);
  const [first] = await stimStarts(page);
  expect(first.standin).toBe(true);
  expect(first.heads).toBe(0);
});
