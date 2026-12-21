import { expect, test } from '@playwright/test';
import { asWritten, midiSession, nextTake, openKeySession, playInto, resultLine } from './keySessionKit';

// Owner 2026-12-09: the timing lines after the noteheads came and went. 8a7c301de had drawn each note against the take's
// own steady offset (display only), so a take ~150 ms behind the heard click — an output delay its route's calibration did
// not cover — showed no lag, and an uneven one flickered. Now every note is marked against the click as heard, as the
// grade reads it, on every take: on the click → no tick; 60 ms late → a tick after every note, live and in the result;
// far behind (a sound delay) → the same ticks and one line that offers "Calibrate timing". Real flow: key session, MIDI stub.
const SHOT = process.env.SHOT_DIR ?? 'test-results/no-lag-bars';

test.describe.configure({ timeout: 300_000 });

type Count = { notes: number; ticked: number; late: number };
/**
 * The marked heads of a layer, how many carry a timing tick (strong or faint), how many of those ticks are late. Staff
 * part 4: the shared staff paints the heads in place (review: data-mark, live: data-live) and draws one tick a note in its
 * own layer over them (mk-ticks / mk-live-ticks).
 */
const marks = (page: import('@playwright/test').Page, layer: string): Promise<Count> =>
  page.evaluate((l) => {
    const view = document.querySelector('.take-staff .score-view');
    const live = l === 'mk-live';
    const heads = view ? view.querySelectorAll(live ? '[data-live]' : '[data-mark]') : [];
    const ticks = view ? [...view.querySelectorAll(`g.${live ? 'mk-live-ticks' : 'mk-ticks'} .mk-tick`)] : [];
    return { notes: heads.length, ticked: ticks.length, late: ticks.filter((t) => t.classList.contains('late')).length };
  }, layer);

test('every note is marked against the heard click, consistently: on time none, 60 ms late all, a sound delay offers calibration', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await midiSession(page, 'return undefined;');
  await openKeySession(page, 11);

  // 1. exactly on the heard click: no tick anywhere. A clean take's result screen shows the NEXT take's staff (owner 2026-12-10:
  // the line names the next take, its marks belong to the one just played: the left hand after the right), so this take's
  // marks are read live, while it is played, as on the late takes below
  let t = await nextTake(page, 0);
  const w0 = asWritten(t);
  const play0 = playInto(page, t, w0);
  await page.waitForFunction((ms) => performance.now() > ms, t.zero + w0[Math.floor(w0.length / 2)].at + 400);
  const on = await marks(page, 'mk-live');
  await play0;
  await resultLine(page);
  console.log('on the click:', on);
  expect(on.notes).toBeGreaterThan(3);
  expect(on.ticked, 'on the click: no timing tick').toBe(0);
  await expect(page.locator('[data-lat-lag]')).toHaveCount(0);

  // 2. and 3. two takes 60 ms late: a late tick after every note, live and in the result, the same both times
  const lateRuns: Count[] = [];
  for (let k = 0; k < 2; k++) {
    t = await nextTake(page, t.zero);
    const w = asWritten(t);
    const half = w[Math.floor(w.length / 2)].at;
    const play = playInto(page, t, w.map((e) => ({ ...e, at: e.at + 60 })));
    await page.waitForFunction((ms) => performance.now() > ms, t.zero + half + 400);
    const live = await marks(page, 'mk-live');
    await play;
    await resultLine(page);
    const res = await marks(page, 'mk-layer');
    console.log(`60 ms late #${k + 1}:`, { live, res });
    if (live.notes) expect(live.ticked, 'live: every settled note ticked').toBe(live.notes);
    expect(res.notes).toBeGreaterThan(3);
    expect(res.ticked, 'result: every note ticked').toBe(res.notes);
    expect(res.late).toBe(res.ticked);
    await expect(page.locator('[data-lat-lag]'), '60 ms is within a habit: no calibration offer').toHaveCount(0);
    lateRuns.push(res);
    if (k === 0) await page.screenshot({ path: `${SHOT}/late-60-result.png` });
  }
  expect(lateRuns[1].ticked).toBe(lateRuns[1].notes);

  // 4. 160 ms behind (an uncalibrated sound delay): every note still marked, and one line offers calibration
  t = await nextTake(page, t.zero);
  await playInto(page, t, asWritten(t).map((e) => ({ ...e, at: e.at + 160 })));
  await resultLine(page);
  const far = await marks(page, 'mk-layer');
  console.log('160 ms late:', far);
  expect(far.ticked).toBe(far.notes);
  const lag = page.locator('[data-lat-lag]');
  await expect(lag).toHaveCount(1);
  expect(Number(await lag.getAttribute('data-lat-lag'))).toBeGreaterThanOrEqual(140);
  await expect(lag.locator('[data-lat-lag-cal]')).toHaveText('Calibrate timing');
  await page.screenshot({ path: `${SHOT}/late-160-offer.png` });
});
