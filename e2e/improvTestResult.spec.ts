import { expect, test, type Page } from '@playwright/test';
import { seedLearner } from './pieceScreenKit';

// Owner report 2026-12-22 (the improvisation level test on MIDI keys): the result of every check was gone in two seconds.
// Real app, a stubbed MIDI keyboard: the take screen says the task, the bars and what passes; the result waits; the tail of
// the take and a held key do not turn the page; a key after a quiet moment, the pedal or Space does.
// SHOT=<folder> [E2E_LANG=he] [E2E_W=390 E2E_H=844]: the screens as images.
const SHOT = process.env.SHOT;
const LANG = process.env.E2E_LANG === 'he' ? 'he' : 'en';
const W = Number(process.env.E2E_W ?? 1280);
const H = Number(process.env.E2E_H ?? 800);
test.use({ viewport: { width: W, height: H } });

type In = { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
const send = (page: Page, ...d: number[]) => page.evaluate((d) => (window as unknown as { __in: In }).__in.onmidimessage?.({ data: new Uint8Array(d), timeStamp: performance.now() }), d);
const shot = async (page: Page, name: string) => {
  if (SHOT) await page.screenshot({ path: `${SHOT}/${name}-${W}-${LANG}.png` });
};
const settle = async (page: Page) => {
  // the one-time timing check and a lesson offer step aside
  for (let k = 0; k < 12; k++) {
    const b = page.locator('button', { hasText: /^(Skip: |Skip, I know|דילוג|לדלג:)/ }).first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    if (await page.locator('[data-impro], [data-drill-play], [data-brief-ready]').first().isVisible().catch(() => false)) return;
    await page.waitForTimeout(250);
  }
};

/** The stubbed keyboard is taken as the input (Settings, MIDI: Auto). */
const useMidi = async (page: Page) => {
  await page.goto('/?unlock=all#/settings/midi');
  await page.getByRole('radio').filter({ hasText: /אוטומטי|Auto/ }).first().click();
  await expect(page.getByRole('status').filter({ hasText: /Test Keys/ }).first()).toBeVisible();
};

/** The browser gives the keyboard after a click. */
const reconnect = async (page: Page) => {
  const b = page.getByRole('button', { name: /^(Reconnect|לחבר מחדש|חיבור מחדש)$/ }).first();
  if (await b.isVisible().catch(() => false)) await b.click();
};

test('the improvisation test: the check says what it judges; its result waits for a key, never for its own tail', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    const input = { id: 'k1', name: 'Test Keys', state: 'connected', onmidimessage: null };
    (window as unknown as { __in: unknown }).__in = input;
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null }) });
    (window as unknown as { __fakeTake?: string }).__fakeTake = 'clean';
  });
  await seedLearner(page, LANG, { courseTracks: { keys: { tracks: ['jazz'], electives: [], extras: [] } } });
  await useMidi(page);
  await page.goto('about:blank');
  await page.goto(`/?unlock=all&lang=${LANG}#/drills`);
  await page.locator('[data-topic="improv"]').click();
  await page.locator('[data-lt-improv-start]').first().click();
  await settle(page);
  const probe = page.locator('[data-test-probe]');
  await expect(probe).toBeVisible();
  await page.waitForTimeout(1500);
  await shot(page, 'brief');
  // to a stage check (the unit also holds written steps): "Too hard" moves on
  for (let k = 0; k < 8 && !(await page.locator('[data-impro]').isVisible().catch(() => false)); k++) {
    await page.locator('[data-test-too-hard]').click();
    await page.waitForTimeout(400);
  }
  await expect(page.locator('[data-impro-task]')).toBeVisible();
  await expect(page.locator('[data-impro-pass]')).toBeVisible();
  await reconnect(page);
  await page.waitForTimeout(800);
  await shot(page, 'stage-brief');
  await page.locator('[data-drill-play]').first().click();
  const verdict = page.locator('[data-lt-verdict]');
  await expect(verdict).toBeVisible({ timeout: 60_000 });
  // the tail: a chord held over the end and let go, then a note soon after — the result stays
  await send(page, 0x90, 60, 70);
  await page.waitForTimeout(900);
  await send(page, 0x80, 60, 0);
  await page.waitForTimeout(500);
  await send(page, 0x90, 62, 70);
  await send(page, 0x80, 62, 0);
  await page.waitForTimeout(6000);
  await expect(verdict).toBeVisible();
  await expect(page.locator('[data-result-next="wait"]')).toBeInViewport({ ratio: 0.9 });
  await shot(page, 'result');
  // hands on the keys: one note after the quiet goes on
  await send(page, 0x90, 64, 70);
  await expect(verdict).toHaveCount(0);
  await send(page, 0x80, 64, 0);
  await page.waitForTimeout(800);
  // the next check waits to be read: no count-in by itself
  await page.waitForTimeout(3000);
  await expect(verdict).toHaveCount(0);
  await expect(page.locator('[data-drill-stop]')).toHaveCount(0);
});

test('by ear: the same waiting result; the pedal goes on', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    const input = { id: 'k1', name: 'Test Keys', state: 'connected', onmidimessage: null };
    (window as unknown as { __in: unknown }).__in = input;
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => ({ inputs: new Map([['1', input]]), outputs: new Map(), onstatechange: null }) });
    (window as unknown as { __fakeTake?: string }).__fakeTake = 'mixed';
  });
  await seedLearner(page, LANG, { courseTracks: { keys: { tracks: ['jazz'], electives: [], extras: [] } } });
  await useMidi(page);
  await page.goto('about:blank');
  await page.goto(`/?unlock=all&lang=${LANG}#/drills`);
  await page.locator('[data-drills-test]').first().click();
  await page.locator('[data-test-start]').click();
  await settle(page);
  const unit = page.locator('[data-test-probe]');
  // (walked at a tablet's width: only the by-ear screens are this test's)
  await page.setViewportSize({ width: Math.min(W, 1000), height: H });
  for (let k = 0; k < 20 && !(await page.locator('[data-lt-ear]').isVisible().catch(() => false)); k++) await page.locator('[data-glance-skip], [data-test-too-hard]').first().click();
  await expect(unit).toBeVisible();
  await page.setViewportSize({ width: W, height: H });
  // a free-time echo first (own time): the next echo is timed — either way the result waits
  await reconnect(page);
  await page.locator('[data-drill-play], [data-rubato-start], [data-brief-ready]').first().click();
  const verdict = page.locator('[data-lt-verdict]');
  // own time: a few notes, then Done
  const done = page.locator('[data-rubato-done], [data-rubato-stop]'); // (Done stands once a note was heard)
  await expect(done.or(verdict).first()).toBeVisible({ timeout: 90_000 });
  if (await done.isVisible()) {
    // (what is played during a call does not count: notes until every call has had its answer)
    for (const n of Array.from({ length: 30 }, (_, k) => [60, 64, 67, 72][k % 4])) {
      if (!(await done.isVisible().catch(() => false))) break;
      await send(page, 0x90, n, 70);
      await page.waitForTimeout(350);
      await send(page, 0x80, n, 0);
      await page.waitForTimeout(150);
    }
    if (await done.isVisible().catch(() => false)) await page.locator('[data-rubato-done]').click();
  }
  await expect(verdict).toBeVisible({ timeout: 90_000 });
  await page.waitForTimeout(6000);
  await expect(verdict).toBeVisible();
  await shot(page, 'ear-result');
  await send(page, 0xb0, 64, 127);
  await expect(verdict).toHaveCount(0);
});
