import { test } from '@playwright/test';
import { goTo, jazzLearner, LANG, open } from './kit';

// Play-along in A minor, kept to Encore: the raised 7th is written G♯ on the open transcript, on the saved phrase and on the staff it is
// practised from (tests/encoreSpelling.test.ts, tests/improvSpelling.test.ts).
const CHART = 'Am | E7 | Am | Dm | Am | E7 | Am | Am';
/** [bar (from 1), beat, midi] — a quarter each. */
const LINE: [number, number, number][] = [
  [2, 0, 68], [2, 1, 71], [2, 2, 74], [2, 3, 76], [3, 0, 69], [3, 1, 68], [3, 2, 69], [3, 3, 72], [4, 0, 65], [4, 1, 69], [4, 2, 74], [4, 3, 72],
  [5, 0, 69], [5, 1, 71], [5, 2, 72], [5, 3, 69], [6, 0, 68], [6, 1, 71], [6, 2, 76], [6, 3, 74], [7, 0, 72], [7, 1, 71], [7, 2, 68], [7, 3, 71], [8, 0, 69],
];

test('a Play-along line in A minor keeps its G♯ on the way to Encore', async ({ page }) => {
  const run = await open(page, `encoreNames-${LANG}`);
  await jazzLearner(page);
  await goTo(page, '#/repertoire/chart/tpl:blues-f', LANG, '&unlock=all');
  await page.locator('[data-chart-text]').fill(CHART, { timeout: 60_000 });
  const bpm = Number(await page.locator('[data-chart-jam] b').innerText());
  await page.locator('[data-chart-improv]').click();
  await page.locator('[data-tx-cursor]').first().waitFor({ state: 'attached', timeout: 60_000 });
  // the take's beat 0, read off the moving line; then the line, on its beats
  await page.evaluate(
    async ({ line, ms }) => {
      const at = () => Number(document.querySelector('[data-tx-cursor]')?.getAttribute('data-tx-cursor') ?? -1);
      let zero = Infinity;
      while (at() < 2.5) {
        await new Promise((r) => requestAnimationFrame(r));
        if (at() > 0.2) zero = Math.min(zero, performance.now() - at() * ms);
      }
      const send = (d: number[], t: number) => (window as unknown as { __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } }).__midiIn.onmidimessage?.({ data: new Uint8Array(d), timeStamp: t });
      const evs = line.flatMap(([bar, b, m]) => {
        const on = zero + ((bar - 1) * 4 + b) * ms;
        return [{ t: on, d: [0x90, m, 72] }, { t: on + ms * 0.92, d: [0x80, m, 0] }];
      });
      evs.sort((a, b) => a.t - b.t);
      for (const e of evs) {
        await new Promise((r) => setTimeout(r, Math.max(0, e.t - performance.now())));
        send(e.d, e.t);
      }
    },
    { line: LINE, ms: 60000 / bpm },
  );
  await page.locator('[data-tx-select-btn]').first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(800);
  await page.locator('[data-tx-card]').first().scrollIntoViewIfNeeded();
  await run.shot('play-along');
  // bars 2–3 to Encore
  await page.locator('[data-tx-select-btn]').first().click();
  await page.waitForTimeout(400);
  // (every bar is on a wide screen's sheet: no bar map, a tap on the sheet picks a bar)
  const sheet = (await page.locator('[data-tx-sheet] svg').first().boundingBox())!;
  for (const b of [2, 3]) await page.mouse.click(sheet.x + sheet.width * ((b - 0.4) / 4), sheet.y + sheet.height * 0.28);
  await run.shot('selected');
  await page.locator('[data-tx-send]').click();
  await page.locator('[data-tx-saved]').waitFor({ timeout: 20_000 });
  await run.shot('saved');
  await page.locator('[data-tx-saved] [data-tx-now], button[data-tx-now]').first().click();
  await page.waitForTimeout(4000);
  await run.shot('encore');
  await run.finish();
});
