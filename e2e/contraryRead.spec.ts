import { expect, test } from '@playwright/test';
import { asWritten, midiSession, nextTake, openKeySession, playInto, resultLine, runUntil, snap } from './keySessionKit';

// Owner 2026-12-06, B major key session on MIDI, the contrary-motion stage: "twice it did not catch the first note" and
// "Bar 1: B is missing (+31 more)" for one slip. Both thumbs start (and end) on the same B — one key on a keyboard — and
// the read of a missed take marked the second B missing every time; a take a little behind the click put every note in
// its neighbour's column. Real flow: the session runs (synthesized clean takes) to the contrary stage, then each take is
// played on the MIDI stub at the take's own clock.
const SHOT = process.env.SHOT_DIR ?? 'test-results/contrary-read';

test.describe.configure({ timeout: 360_000 });

test('contrary motion on MIDI: the shared first B counts, one slip stays one slip, a drag is said once', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // clean synthesized takes until the contrary stage, then MIDI
  await midiSession(page, "return /Contrary/i.test(s.stage) ? undefined : 'clean';");
  await openKeySession(page, 11);
  await runUntil(page, async () => /Contrary/i.test((await page.locator('[data-stage-state="now"]').textContent().catch(() => '')) ?? ''));
  let z = (await snap(page)).zero;

  // 1. one wrong note mid-way (E for D♯ in the right hand), the shared B played once: the line names that note
  let t = await nextTake(page, z);
  z = t.zero;
  const w = asWritten(t);
  expect(w.filter((e) => e.at === 0)).toHaveLength(1); // the unison is one key
  const r = t.notes.filter((n) => n.hand === 'R');
  const slip = r[Math.floor(r.length / 2) - 2];
  await playInto(page, t, w.map((e) => (Math.abs(e.at - slip.at) < 1 && e.pitch === slip.pitch ? { ...e, pitch: e.pitch + 1 } : e)));
  let line = await resultLine(page);
  await page.screenshot({ path: `${SHOT}/contrary-one-slip.png` });
  console.log('slip:', line);
  expect(line).not.toMatch(/B is missing/);
  expect(line).toMatch(/you played [A-G][♯♭]? instead of [A-G][♯♭]?/);
  expect(line).not.toMatch(/\+\d|\d+ more|also \d{2,}/);

  // 2. the same take, dragging (8 % slow all through): said once, what happened — no cascade of "missing"
  t = await nextTake(page, z);
  z = t.zero;
  await playInto(page, t, asWritten(t).map((e) => ({ ...e, at: e.at / 0.92 })));
  line = await resultLine(page);
  await page.screenshot({ path: `${SHOT}/contrary-drag.png` });
  console.log('drag:', line);
  // (said once, as what happened; at 8 % the last B lands past the take's end — named, never a "+N" count)
  expect(line).not.toMatch(/\+\d|\d+ more|also \d/);
  expect((line.match(/missing/g) ?? []).length).toBeLessThanOrEqual(1);
  if (!/^(Clean|Great|Nice|Good)/.test(line)) expect(line).toMatch(/behind the click|came late/);
});
