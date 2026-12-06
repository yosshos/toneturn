import { expect, test } from '@playwright/test';
import { asWritten, midiSession, nextTake, openKeySession, playInto, resultLine, snap } from './keySessionKit';

// Owner 2026-12-06 (B major key session, MIDI, said before too): "twice it did not catch the first note". A first note
// played on the downbeat or a little before it counts — a real take on the MIDI stub, its notes at the take's own clock.
// (The contrary-motion first note — both thumbs on one B — is e2e/contraryRead.spec.ts; a note on an open brief counting
// the take in is e2e/briefConsistency.spec.ts.)
const SHOT = process.env.SHOT_DIR ?? 'test-results/first-note';

test.describe.configure({ timeout: 300_000 });

test('a first note on or a little before beat 1 counts (key session, MIDI)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await midiSession(page, 'return undefined;');
  await openKeySession(page, 11);
  let z = 0;
  // the first take: the first key 180 ms before the downbeat, the rest as written
  for (const [k, early] of [[1, 180], [2, 60], [3, 230]] as const) {
    const t = await nextTake(page, z);
    z = t.zero;
    const w = asWritten(t);
    const firstAt = w[0].at;
    await playInto(page, t, w.map((e) => (e.at === firstAt ? { ...e, at: e.at - early } : e)));
    const line = await resultLine(page);
    await page.screenshot({ path: `${SHOT}/first-note-${k}-${early}ms.png` });
    const s = await snap(page);
    console.log(k, early, t.itemId, JSON.stringify(line), s.stage);
    expect(line, `take ${k}: the first note ${early} ms early`).not.toMatch(/missing|extra|didn’t|did not/i);
    expect(line).not.toMatch(/^Not yet/);
  }
});
