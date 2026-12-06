import { expect, test } from '@playwright/test';
import { asWritten, midiSession, nextTake, openKeySession, playInto, resultLine } from './keySessionKit';

// Owner 2026-12-06: "The blue bar that appears after the notes is still there." 0.172 (bc139d7a) removed a bar from the
// keyboard strip; the bar the owner sees is the timing tick right of each head — purple, on every note of a take that
// sits a little behind the click all through (a keyboard / speaker delay, a steady habit). A steady offset is said once
// in words; the staff marks only a note that is uneven against it. Real flow: key session, MIDI stub, live and result.
const SHOT = process.env.SHOT_DIR ?? 'test-results/no-lag-bars';

test.describe.configure({ timeout: 300_000 });

const ticks = (page: import('@playwright/test').Page, layer: string) => page.locator(`.drill-staff g.${layer} .mk-tick`).count();
/** The "+110" / "−80" labels under the heads (ms off the click). */
const msLabels = (page: import('@playwright/test').Page) => page.evaluate(() => [...document.querySelectorAll('.drill-staff svg text')].filter((t) => /^[+−]\d+$/.test(t.textContent?.trim() ?? '')).length);

test('a take a little late all through draws no bar after every note; an uneven note keeps its tick', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await midiSession(page, 'return undefined;');
  await openKeySession(page, 11);
  // 1. every note 110 ms late
  let t = await nextTake(page, 0);
  const w = asWritten(t);
  const half = w[Math.floor(w.length / 2)].at;
  const play = playInto(page, t, w.map((e) => ({ ...e, at: e.at + 110 })));
  await page.waitForFunction((ms) => performance.now() > ms, t.zero + half + 400);
  await page.screenshot({ path: `${SHOT}/steady-late-live.png` });
  const live = await ticks(page, 'mk-live');
  await play;
  const line = await resultLine(page);
  await page.screenshot({ path: `${SHOT}/steady-late-result.png` });
  const res = await ticks(page, 'mk-layer');
  const lab = await msLabels(page);
  console.log('steady late:', { live, res, lab, line });
  expect(live, 'live: no tick after every note').toBe(0);
  expect(res, 'result: no tick after every note').toBe(0);
  expect(lab, 'result: no "+110" under every note').toBe(0);

  // 2. the same, one note a further 300 ms late: that note alone carries a tick
  t = await nextTake(page, t.zero);
  const w2 = asWritten(t);
  // (a note of the first bar: the page the result opens on)
  const odd = w2[2];
  await playInto(page, t, w2.map((e) => ({ ...e, at: e.at + 110 + (e === odd ? 300 : 0) })));
  await resultLine(page);
  await page.screenshot({ path: `${SHOT}/steady-late-one-uneven.png` });
  const res2 = await ticks(page, 'mk-layer');
  const lab2 = await msLabels(page);
  console.log('one uneven:', { res2, lab2 });
  // (one onset late: its head — or, hands together, the onset's two heads the grade reads as one — and nothing else)
  expect(res2).toBeGreaterThanOrEqual(1);
  expect(res2).toBeLessThanOrEqual(2);
  expect(lab2).toBe(res2);
});
