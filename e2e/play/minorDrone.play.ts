import { test } from '@playwright/test';
import { LANG, goTo, jazzLearner, open } from './kit';
import { revealLevel } from '../drillLevels';

// The first minor drone (Level 0): natural minor, the key signature's own notes (owner 2026-12-24) — the small keyboard stays closed,
// the words say "the notes of the scale", and a clean take of chord notes passes.
test('improvisation: the Level 0 drone in C minor', async ({ page }) => {
  const run = await open(page, `minorDrone-${LANG}`);
  await jazzLearner(page);
  await goTo(page, '#/drills', LANG, '&unlock=all');
  await page.locator('[data-topic="all"]').click({ timeout: 60_000 });
  await page.locator('[data-family-levels="k-istage"][data-steps~="k-istage-1"], [data-family="k-istage"][data-steps~="k-istage-1"]:not([data-family-direct])').first().click();
  const card = await revealLevel(page, 'k-istage-1');
  if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
  // (the minor row's keys are written as the major ones: the name of the button says Cm)
  await page.locator('.heat-cell[aria-label*="· Cm"]').first().click();
  await page.locator('[data-impro-pass]').waitFor({ timeout: 30_000 });
  const skip = page.locator('[data-lat-skip]');
  if (await skip.waitFor({ timeout: 4000 }).then(() => true, () => false)) await skip.click();
  await run.shot('before');
  if (await page.locator('[data-impro-keys]').count()) run.fault('the keyboard is open: natural minor stands in the key signature');
  const said = await page.locator('[data-impro-pass]').innerText();
  run.log(`to pass: ${said.replace(/\s+/g, ' ')}`);
  if (/marked keys|הקלידים המסומנים/.test(said)) run.fault('the words speak of marked keys, and none are');
  const stop = await run.drive({ takes: 1, ms: 4 * 60_000 });
  if (stop.why !== 'takes') run.fault(`the take did not come (${stop.why})`);
  await page.waitForTimeout(250);
  await run.shot('after');
  await run.finish();
});
