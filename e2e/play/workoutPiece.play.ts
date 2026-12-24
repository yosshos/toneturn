import { test } from '@playwright/test';
import { goTo, jazzLearner, open, preparedPiece, replan, savedBlocks, type Run } from './kit';

// The Repertoire block's take screen under the workout's line: before the take, during it and with its result, the task line and
// the result are whole and below the line, the take block is whole; on the wide screen two score lines fit. The same piece
// outside the workout beside it. (The picture during the take is of a take of its own: it is not judged.)
type Places = Awaited<ReturnType<Run['in']>>;
async function look(run: Run, when: string, o: { during?: boolean } = {}) {
  const p = (await run.in('places')) as Places & { window: number[]; strip: number[] | null; task: number[] | null; result: number[] | null; staves: number[]; take: number[] | null; play: number[] | null; hidden: string[] };
  run.log(`${when}: ${JSON.stringify(p)}`);
  await run.shot(when, o);
  const under = p.strip ? p.strip[1] : 0;
  for (const [name, b] of [['task line', p.task], ['result', when.includes('result') ? p.result : null]] as const) if (b && b[0] < under) run.fault(`${when}: the ${name} (${b.join('-')}) is under the workout's line (${under})`);
  if (p.hidden.length) run.fault(`${when}: covered or cut: ${p.hidden.join('; ')}`);
  const low = Math.max(p.take?.[1] ?? 0, p.play?.[1] ?? 0);
  if (low > p.window[1] + 1) run.fault(`${when}: the take block ends at ${low} of ${p.window[1]}`);
  return p;
}
async function takes(run: Run, tag: string) {
  const { page } = run;
  await run.drive({ until: (l) => l.press?.sel === '[data-drill-play]', ms: 90_000 });
  await page.waitForTimeout(800);
  await look(run, `${tag}-ready`);
  await page.locator('[data-drill-play]').first().click();
  await page.waitForFunction(() => { const t = (window as unknown as { __ttTake?: { zero: number | null } }).__ttTake; return !!t?.zero && performance.now() > t.zero + 1500; }, null, { timeout: 30_000 });
  await look(run, `${tag}-during`, { during: true });
  await run.letGo();
  await run.drive({ takes: 1, ms: 120_000 });
  await look(run, `${tag}-result`);
  // Toni's line is read before this page is left (in Hebrew it is only shown: no voice)
  await page.waitForTimeout(3500);
  const last = run.rows[run.rows.length - 1];
  await run.spoken(last);
  if (last.voice === null && last.voiceWhy !== 'language') run.fault(`${tag}: Toni was not heard after the take (${last.voiceWhy}); shown "${last.line}"`);
}
for (const [lang, w, h, dsf] of [['en', 1371, 738, 1.4], ['he', 390, 844, 2]] as const)
  test.describe(`${lang} ${w}`, () => {
    test.use({ viewport: { width: w, height: h }, deviceScaleFactor: dsf });
    test(`the piece's take under the workout's line (${lang} ${w})`, async ({ page }) => {
      const run = await open(page, `workoutPiece-${lang}-${w}`);
      const id = (await jazzLearner(page, { lang, piece: preparedPiece }))!;
      await goTo(page, `#/repertoire/score/${encodeURIComponent(id)}`, lang);
      await takes(run, 'alone');
      await goTo(page, '#/home', lang);
      await page.locator('.wk-start').first().click({ timeout: 90_000 });
      await page.waitForTimeout(1200);
      const rep = (await savedBlocks(page)).find((b) => b.target.mode === 'repertoire');
      if (!rep) run.script.push('the plan has no repertoire block');
      else {
        await replan(page, [rep], lang);
        await takes(run, 'workout');
      }
      await run.finish();
    });
  });
