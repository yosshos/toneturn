import { expect, test, type Page } from '@playwright/test';
import { asWritten, midiSession, nextTake, openKeySession, playInto, resultLine } from './keySessionKit';

// Owner 2026-12-06 (B major key session, MIDI): "At the start it played me both hands together. Then when I played, it
// told me I should have played only the right hand, one octave. Toni never said that before." The session's quick check
// is both hands; when it misses, the coach drops to the right hand alone. Rules: every change of hands / motion /
// octaves opens the short brief — also a return to a kind seen earlier (0.189 gave that one compact line) — and (owner
// Q41) the count-in then starts by itself about 4 s after the brief is spoken and shown, with a Pause; the demo, the
// brief, the staff and the grade describe the same item.
const SHOT = process.env.SHOT_DIR ?? 'test-results/brief-consistency';

test.describe.configure({ timeout: 420_000 });

type W = { __probed?: boolean; __rhDone?: boolean };
const drillOf = async (page: Page) => (await page.locator('.coach-run').getAttribute('data-drill')) ?? '';

/** The brief is open for `re` and on screen before any count-in; the count-in then starts by itself (no Ready, no note). */
async function briefThenAutoCountIn(page: Page, re: RegExp, words: RegExp[], shot: string): Promise<void> {
  await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', re, { timeout: 120_000 });
  const brief = page.locator('[data-task-brief]');
  await expect(brief, `the brief opens for ${re}`).toBeVisible({ timeout: 30_000 });
  expect(await drillOf(page)).toMatch(re);
  for (const w of words) await expect(brief).toContainText(w);
  const shownAt = Date.now();
  // no take while the brief is read
  expect(await page.locator('[data-pocket="count"], [data-pocket="play"]').count()).toBe(0);
  await expect(brief).toContainText(/starts by itself/, { timeout: 20_000 });
  await expect(page.locator('[data-brief-pause]')).toBeVisible();
  // no blank card (owner 2026-12-06: an empty grey box over the brief): the coach's card shows a line, or folds to one row
  const bar = await page.locator('.coach-bar').evaluate((b) => ({ text: b.querySelector('.coach-line')?.textContent?.trim() ?? '', h: b.getBoundingClientRect().height }));
  if (!bar.text) expect(bar.h, 'an empty coach card collapses to one row').toBeLessThanOrEqual(64);
  await page.screenshot({ path: shot });
  // the count-in starts on its own after the reading pause (nothing pressed, no note played): the card gives way to the
  // take (a synthesized take has no audible count-in, so the card leaving is the sign)
  await expect(brief).toBeHidden({ timeout: 30_000 });
  expect(Date.now() - shownAt, 'the brief was on screen before the count-in').toBeGreaterThan(3000);
}

test('a change of hands is briefed, then counts in by itself; the demo is the item it labels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // the quick check (both hands) missed; the right hand alone on MIDI; then clean takes (left hand, both hands again)
  await page.addInitScript(() => {
    (window as unknown as W).__rhDone = false;
    (window as unknown as W).__probed = false;
  });
  await midiSession(page, "if (/Both/.test(s.stage) && /scale:/.test(s.drill) && !window.__probed) return 'weak'; if (/scale:11:R:/.test(s.drill) && !window.__rhDone) return undefined; return 'clean';");
  await openKeySession(page, 11);

  // 1. the right hand alone: the brief names the hand and the octaves, then the count-in starts by itself
  await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:R:o1/, { timeout: 60_000 });
  await page.evaluate(() => ((window as unknown as W).__probed = true));
  await briefThenAutoCountIn(page, /scales:scale:11:R:o1/, [/right hand/i, /1 octave|one octave/i], `${SHOT}/rh-brief.png`);
  const t = await nextTake(page, 0, 15_000);
  // the staff and the grade are the item the brief named: the right hand alone
  expect(t.itemId).toMatch(/scales:scale:11:R:o1/);
  expect(new Set(t.notes.map((n) => n.hand))).toEqual(new Set(['R']));
  expect(await page.locator('.drill-staff').first().getAttribute('data-hands-together')).toBeNull();
  await page.evaluate(() => ((window as unknown as W).__rhDone = true));
  await playInto(page, t, asWritten(t));
  const line = await resultLine(page);
  expect(line).not.toMatch(/both hands/i);

  // 2. the left hand (a new kind), then back to both hands — a RETURN to the quick check's kind: the full brief again
  //    (0.189: one compact line), and again the count-in starts by itself
  await briefThenAutoCountIn(page, /scales:scale:11:L:o1/, [/left hand/i], `${SHOT}/lh-brief.png`);
  await briefThenAutoCountIn(page, /scales:scale:11:RL:/, [/both hands|hands together/i], `${SHOT}/both-return-brief.png`);

  // 3. on to the next rung (thirds, not probed after a missed scale check): its demo plays the item it labels
  await expect(page.locator('[data-coach-demo]')).toBeVisible({ timeout: 300_000 });
  const demoItem = await page.locator('[data-coach-demo]').getAttribute('data-demo-item');
  const runItem = await page.locator('.coach-run').getAttribute('data-drill');
  expect(demoItem).toBe(runItem);
  const demoLine = page.locator('[data-coach-demo] [data-task-brief-line]');
  await expect(demoLine).toBeVisible();
  await page.screenshot({ path: `${SHOT}/demo-labelled.png` });
  const said = (await demoLine.textContent()) ?? '';
  // the hands the line names are the hands the demo plays and the staff shows
  await page.waitForFunction(() => (window as unknown as { __demoSync?: unknown[] }).__demoSync?.length, undefined, { timeout: 60_000 });
  const staffHands = await page.evaluate(() => (document.querySelector('.drill-staff')?.getAttribute('data-hands-together') ? 'RL' : 'one'));
  if (/hands together|both hands/i.test(said)) expect(staffHands).toBe('RL');
  if (/right hand|left hand/i.test(said)) expect(staffHands).toBe('one');

  // 4. after the demo, the take's brief counts down; Pause stops it — no count-in until Ready
  await expect(page.locator('[data-brief-pause]')).toBeVisible({ timeout: 60_000 });
  await page.locator('[data-brief-pause]').click();
  await expect(page.locator('[data-task-brief]')).not.toContainText(/starts by itself/);
  await page.screenshot({ path: `${SHOT}/paused-brief.png` });
  await page.waitForTimeout(6000);
  await expect(page.locator('[data-task-brief]'), 'Pause holds the count-in').toBeVisible();
  await page.locator('[data-brief-ready]').click();
  await expect(page.locator('[data-task-brief]')).toBeHidden({ timeout: 15_000 });
});
