import { expect, test } from '@playwright/test';
import { openSungTopic, singUntil, stimStarts, VF_CHUNK, watchStimulus } from './sungStaffKit';

// SPEC-EAR-SUNG-CHORD §3.2.5 (S2 of rounds 12–13, N2 of round 14): a failed VexFlow load is retried by the next
// question's staff. Every VexFlow request fails while `blocked` — the brief's, the idle prefetch's and the question's.
// The block is released only once the first load has really FAILED: at least one aborted request AND the first
// question's staff reports data-vf="failed" (its ScoreView's load rejected) — never on the stand-in being visible,
// which a still-loading staff shows too. Then the next question draws with VexFlow, from a request made after the
// release. The service worker is blocked so the network, not its cache, answers.
test.use({ serviceWorkers: 'block', permissions: ['microphone'], viewport: { width: 390, height: 844 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

test('a failed VexFlow load is retried by the next question', async ({ page }) => {
  let blocked = true;
  let aborted = 0;
  let afterRelease = 0;
  await page.route(VF_CHUNK, async (route) => {
    if (blocked) {
      aborted++;
      return route.abort('failed');
    }
    afterRelease++;
    return route.continue();
  });
  await watchStimulus(page);
  await openSungTopic(page);
  // the first sing-seq question's staff: its load failed, it stays on the stand-in
  const failed = page.locator('.sung-staff[data-vf="failed"]');
  await expect(failed).toBeVisible({ timeout: 60_000 });
  await expect(failed.locator('[data-staff-standin]')).toBeVisible();
  expect(aborted).toBeGreaterThan(0);
  await expect.poll(async () => (await stimStarts(page)).length, { timeout: 30_000 }).toBeGreaterThan(0);
  const firstQ = (await stimStarts(page)).length;
  blocked = false;
  // the next question mounts a new staff (key={q.id}); its load goes to the network again and draws. (It may land
  // after that question's 1.5 s wait on a busy machine: then the stand-in carries its take and the drawing shows after.)
  await singUntil(page, firstQ + 1);
  expect((await stimStarts(page))[firstQ].kind).toBe('kind-sing-seq');
  await expect(page.locator('.sung-staff[data-vf="drawn"] .vf-stave').first()).toBeAttached({ timeout: 30_000 });
  expect(afterRelease).toBeGreaterThan(0);
});
