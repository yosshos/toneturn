import { test } from '@playwright/test';
import { LANG, goTo, jazzLearner, open } from './kit';
import { revealLevel } from '../drillLevels';

// Develop a two-bar motif, in minor (stage 2c): the app's motif holds a raised 7th, the learner brings it back as it is. None of its notes
// is red after the take, and the words before it say they are allowed (tests/givenMaterial.test.ts).
test('improvisation: a minor motif with its raised 7th comes back', async ({ page }) => {
  const run = await open(page, `motifBack-${LANG}`);
  await jazzLearner(page);
  let said = '';
  // (A minor first, and a few motifs of it: its raised 7th is written G♯, tests/improvSpelling.test.ts)
  for (const key of ['Am', 'Am', 'Am', 'Am', 'Am', 'Am', 'Cm', 'Fm', 'Bm', 'F♯m', 'Gm', 'B♭m', 'G♯m']) {
    // (an unplayed motif is kept for the next opening: another one is drawn)
    await page.evaluate(() => localStorage.removeItem('toneturn.freshCall.v1'));
    await goTo(page, '#/drills', LANG, '&unlock=all');
    await page.locator('[data-topic="all"]').click({ timeout: 60_000 });
    await page.locator('[data-family-levels="k-istage"][data-steps~="k-istage-12"], [data-family="k-istage"][data-steps~="k-istage-12"]:not([data-family-direct])').first().click();
    const card = await revealLevel(page, 'k-istage-12');
    if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
    const cell = page.locator(`[data-level="k-istage-12"] ~ .drill-opts .heat-cell[aria-label*="· ${key}"], .drill-level-block:has([data-level="k-istage-12"]) .heat-cell[aria-label*="· ${key}"]`).first();
    if (!(await cell.waitFor({ timeout: 8000 }).then(() => true, () => false))) continue;
    await cell.click();
    await page.locator('[data-impro-pass]').waitFor({ timeout: 30_000 });
    said = (await page.locator('[data-impro-pass]').innerText()).replace(/\s+/g, ' ');
    run.log(`${key}: ${said}`);
    if (/own notes|צלילי המוטיב/.test(said)) break;
  }
  if (!/own notes|צלילי המוטיב/.test(said)) run.script.push('no motif held a note outside the scale: the scenario no longer shows what it is for');
  const skip = page.locator('[data-lat-skip]');
  if (await skip.waitFor({ timeout: 4000 }).then(() => true, () => false)) await skip.click();
  await run.shot('before');
  const stop = await run.drive({ takes: 1, ms: 4 * 60_000 });
  if (stop.why !== 'takes') run.fault(`the take did not come (${stop.why})`);
  await page.waitForTimeout(250);
  await run.shot('after');
  const red = await page.locator('[data-tx-ring]').count();
  if (red) run.fault(`${red} notes are red, and only the motif and chord notes were played`);
  await run.finish();
});
