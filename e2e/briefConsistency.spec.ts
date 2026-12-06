import { expect, test } from '@playwright/test';
import { asWritten, midiSession, nextTake, openKeySession, playInto, resultLine, runUntil } from './keySessionKit';

// Owner 2026-12-06 (B major key session, MIDI): "At the start it played me both hands together. Then when I played, it
// told me I should have played only the right hand, one octave. Toni never said that before." The session's quick check
// is both hands; when it misses, the coach drops to the right hand alone — and the count-in of that new task started by
// itself after 4 s of a brief card. Rule: every change of hands / motion / octaves opens a short brief that waits for
// Ready (or a note), and the demo, the brief, the staff and the grade describe the same item.
const SHOT = process.env.SHOT_DIR ?? 'test-results/brief-consistency';

test.describe.configure({ timeout: 420_000 });

test('a change of hands is briefed and waits; the demo is the item it labels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // the quick check (both hands) missed; the right hand alone on MIDI; then clean takes on to the next rung
  await page.addInitScript(() => ((window as unknown as { __rhDone?: boolean }).__rhDone = false));
  await midiSession(page, "if (/Both/.test(s.stage) && /scale:/.test(s.drill)) return 'weak'; if (/scale:11:R:/.test(s.drill) && !window.__rhDone) return undefined; return 'clean';");
  await openKeySession(page, 11);

  // 1. the right hand alone: its brief is open, names the hand and the octaves, and does not count in by itself
  await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:R:o1/, { timeout: 60_000 });
  const brief = page.locator('[data-task-brief]');
  await expect(brief).toBeVisible();
  await expect(brief).toContainText(/right hand/i);
  await expect(brief).toContainText(/1 octave|one octave/i);
  await page.screenshot({ path: `${SHOT}/rh-brief.png` });
  await expect(brief).not.toContainText(/starts by itself/);
  // well past the 4 s a flowing brief used to wait: still the brief, no take running
  await page.waitForTimeout(6500);
  await expect(brief).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __takeNow?: { itemId: string } }).__takeNow?.itemId ?? '')).toBe('');
  // a note (after the arm) counts it in; the take is graded as the right hand alone, which is what the brief said
  await page.evaluate(() => {
    const w = window as unknown as { __midiIn: { onmidimessage: (e: { data: Uint8Array; timeStamp: number }) => void } };
    w.__midiIn.onmidimessage({ data: new Uint8Array([0x90, 59, 70]), timeStamp: performance.now() });
    w.__midiIn.onmidimessage({ data: new Uint8Array([0x80, 59, 0]), timeStamp: performance.now() + 60 });
  });
  const t = await nextTake(page, 0, 15_000);
  expect(t.itemId).toMatch(/scales:scale:11:R:o1/);
  expect(new Set(t.notes.map((n) => n.hand))).toEqual(new Set(['R']));
  await page.evaluate(() => ((window as unknown as { __rhDone?: boolean }).__rhDone = true));
  await playInto(page, t, asWritten(t));
  const line = await resultLine(page);
  expect(line).not.toMatch(/both hands/i);

  // 2. on to the next rung (thirds, not probed after a missed scale check): its demo plays the item it labels
  // (each further change of hands — the left hand, both — opens its brief and waits too: Ready starts it)
  await runUntil(page, () => page.locator('[data-coach-demo]').isVisible(), 300_000);
  await expect(page.locator('[data-coach-demo]')).toBeVisible();
  const demoItem = await page.locator('[data-coach-demo]').getAttribute('data-demo-item');
  const runItem = await page.locator('.coach-run').getAttribute('data-drill');
  expect(demoItem).toBe(runItem);
  const demoLine = page.locator('[data-coach-demo] [data-task-brief-line]');
  await expect(demoLine).toBeVisible();
  await page.screenshot({ path: `${SHOT}/demo-labelled.png` });
  const said = (await demoLine.textContent()) ?? '';
  // the hands the line names are the hands the demo plays
  const sync = await page.waitForFunction(() => (window as unknown as { __demoSync?: { notes: { midi: number }[] }[] }).__demoSync?.length, undefined, { timeout: 60_000 });
  void sync;
  const staffHands = await page.evaluate(() => (document.querySelector('.drill-staff')?.getAttribute('data-hands-together') ? 'RL' : 'one'));
  if (/hands together/i.test(said)) expect(staffHands).toBe('RL');
  if (/right hand|left hand/i.test(said)) expect(staffHands).toBe('one');
});
