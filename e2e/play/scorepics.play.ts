import { test } from '@playwright/test';
import { resolve } from 'node:path';
import { goTo, jazzLearner, LANG, open } from './kit';

// Pictures of the score as the piece screen draws it (not taking): the pieces whose bars were too narrow for their music
// (hostile review 6). Run on the tree before the fix and on the tree after it, at 390 and 1371, in both languages.
const PIECES = (process.env.PLAY_PIECES ? process.env.PLAY_PIECES.split(',') : ['bach-invention-01', 'bach-invention-02', 'bach-invention-13', 'wtc1-prelude-06', 'czerny-821-05', 'burgmuller-100-08', 'mozart-331-i-var5', 'bach-partita-5-allemande', 'chopin-28-04', 'chopin-28-20']);

/** Pieces with one more picture: the bar to bring into view. */
const FAR: Record<string, number> = { 'chopin-28-04': 16 };
test('score pictures', async ({ page }) => {
  const run = await open(page, `scores${LANG === 'he' ? '-he' : ''}`);
  for (const lib of PIECES) {
    run.log(`opening ${lib}`);
    const id = await jazzLearner(page, { piece: lib });
    if (!id) {
      run.script.push(`${lib}: not opened`);
      continue;
    }
    await goTo(page, `#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    // (a piece's page opens on its entry card: Start brings the score, and the one-time timing check is skipped)
    await page.locator('[data-session-frame="entry"] button.pri').first().click({ timeout: 20_000 }).catch(() => {});
    await page.locator('[data-lat-skip]').first().click({ timeout: 6_000 }).catch(() => {});
    const sv = page.locator('.score-view').first();
    await sv.waitFor({ state: 'visible', timeout: 30_000 }).catch(() => run.script.push(`${lib}: no score`));
    await page.waitForTimeout(2500);
    run.log(`${lib} drawn`);
    await sv.screenshot({ path: resolve(process.env.PLAY_OUT!, `${lib}.png`), timeout: 15_000 }).catch((e) => run.script.push(`${lib}: ${String(e).slice(0, 80)}`));
    // (a bar far down the piece, scrolled into the score: the Prelude's bar 16, hostile review 6)
    const far = FAR[lib];
    if (far !== undefined) {
      await page.locator(`[data-score-bar="${far}"]`).first().scrollIntoViewIfNeeded({ timeout: 8000 }).catch((e) => run.script.push(`${lib}: bar ${far} not reached: ${String(e).slice(0, 60)}`));
      await page.waitForTimeout(900);
      await sv.screenshot({ path: resolve(process.env.PLAY_OUT!, `${lib}-bar${far}.png`), timeout: 15_000 }).catch((e) => run.script.push(`${lib} bar ${far}: ${String(e).slice(0, 80)}`));
    }
  }
  run.log('done');
  await run.finish();
});
