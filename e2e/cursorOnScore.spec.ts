import { expect, test, type Page } from '@playwright/test';
import { midiSession, openKeySession } from './keySessionKit';

// L-084 (owner, B major: "a blue bar after the notes"; acceptance run: 10 samples past the last note in the key session,
// 7 in the phone notation run) and L-087 (a phone, the two-octave take: 5 of 77 cursor samples off screen, the previous
// system cut at the top). The now-cue stops on the line's last note and never glides into the empty staff; on a phone
// the system being played stays whole in its box. Assertions as in the acceptance specs (notation / keySession).
const SHOT = process.env.SHOT_DIR ?? 'test-results/cursor-on-score';

test.describe.configure({ timeout: 600_000 });

type Sample = { t: number; x: number; y: number; lastHeadR: number; sysTop: number; sysBottom: number; boxTop: number; boxBottom: number; prevCut: boolean };

/** The staff's now-cue every ~80 ms while it is drawn (as acceptance/journey.ts sampleCursor), with its system's box. */
async function sampleTake(page: Page, ms: number): Promise<Sample[]> {
  return page.evaluate(async (ms) => {
    const out: Sample[] = [];
    const t0 = performance.now();
    let seen = false;
    let lastSeen = 0;
    while (performance.now() - t0 < ms) {
      // staff part 4: the shared staff's cursor (ScoreView), one drawing for every system
      const c = document.querySelector('.take-staff .score-cursor') as HTMLElement | null;
      if (c && c.offsetParent !== null && c.style.display !== 'none') {
        seen = true;
        lastSeen = performance.now();
        const r = c.getBoundingClientRect();
        const svg = c.parentElement?.querySelector('svg');
        // the heads of the system the cursor is on (one drawing holds every system)
        const heads = svg ? [...svg.querySelectorAll('.vf-notehead, .vf-stavenote')].map((h) => h.getBoundingClientRect()).filter((h) => h.bottom > r.top - 4 && h.top < r.bottom + 4).map((h) => h.right) : [];
        const view = c.closest('.score-view');
        const box = view?.getBoundingClientRect();
        // the system played: the staves the cursor spans
        const st = [...(view?.querySelectorAll('.vf-stave') ?? [])].map((s) => s.getBoundingClientRect());
        const mine = st.filter((q) => q.bottom > r.top - 2 && q.top < r.bottom + 2);
        const sys = mine.length ? { top: Math.min(...mine.map((q) => q.top)), bottom: Math.max(...mine.map((q) => q.bottom)) } : null;
        // a system above the one played: wholly out of the box or wholly in it, never cut at the top
        const prevCut = !!(sys && box && st.some((q) => q.bottom < sys.top && q.bottom > box.top + 2 && q.top < box.top - 2));
        out.push({ t: performance.now() - t0, x: r.left + r.width / 2, y: r.top, lastHeadR: heads.length ? Math.max(...heads) : 0, sysTop: sys?.top ?? 0, sysBottom: sys?.bottom ?? 0, boxTop: box?.top ?? 0, boxBottom: box?.bottom ?? 0, prevCut });
      } else if (seen && out.length > 10 && performance.now() - lastSeen > 1500) break; // (a line change hides it a moment)
      await new Promise((r) => setTimeout(r, 80));
    }
    return out;
  }, ms) as Promise<Sample[]>;
}

/** Start the take (Ready on an open brief, else Play) and sample its cursor. */
async function takeAndSample(page: Page): Promise<Sample[]> {
  const ready = page.locator('[data-brief-ready]');
  const p = sampleTake(page, 40_000);
  if (await ready.isVisible().catch(() => false)) await ready.click().catch(() => {});
  return p;
}

for (const vp of [
  { name: '390x844', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
])
  test(`the now-cue stops on the last note and the line played stays in view (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    // quick check (both hands) misses, right and left hand clean (synthesized); back to both hands: one take on the
    // MIDI stub (the cursor runs, no notes), then clean; two octaves: one take on the stub
    await page.addInitScript(() => Object.assign(window, { __probed: false, __done1: false, __done2: false }));
    await midiSession(
      page,
      "const w = window; if (/scale:11:R:/.test(s.drill)) w.__probed = true; if (/2 oct/.test(s.stage)) return w.__done2 ? 'clean' : undefined; if (/Both/.test(s.stage) && /scale:/.test(s.drill)) return !w.__probed ? 'weak' : w.__done1 ? 'clean' : undefined; return 'clean';",
    );
    await openKeySession(page, 11);
    await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:R:/, { timeout: 90_000 });
    await expect(page.locator('.coach-run')).toHaveAttribute('data-drill', /scales:scale:11:RL:/, { timeout: 120_000 });
    const one = await takeAndSample(page);
    await page.screenshot({ path: `${SHOT}/one-oct-end-${vp.name}.png` });
    // the take with no notes is taken again (Play), clean this time: on to two octaves by itself
    await page.evaluate(() => Object.assign(window, { __done1: true }));
    await page.locator('[data-drill-play]').first().click();
    const stage = page.locator('[data-stage-state="now"]');
    await expect(stage).toHaveText(/2 oct/, { timeout: 240_000 });
    await page.waitForTimeout(600);
    const two = await takeAndSample(page);
    await page.evaluate(() => Object.assign(window, { __done2: true }));
    await page.screenshot({ path: `${SHOT}/two-oct-end-${vp.name}.png` });
    const all = one.concat(two);
    const past = all.filter((c) => c.lastHeadR > 0 && c.x > c.lastHeadR + 25);
    console.log(vp.name, 'samples', one.length, two.length, 'past', past.length, JSON.stringify(past.slice(0, 3)));
    expect(one.length, 'cursor samples on the one-octave take').toBeGreaterThan(20);
    expect(two.length, 'cursor samples on the two-octave take').toBeGreaterThan(20);
    expect(past.length, 'L-084: never past the last note (+25 px)').toBe(0);
    // stricter than the acceptance run: the cue stands on the last head — it never leaves it for the empty staff at all
    const over = all.filter((c) => c.lastHeadR > 0).map((c) => c.x - c.lastHeadR);
    const beyond = over.filter((d) => d > 2);
    console.log(vp.name, 'max past the last head', Math.max(...over).toFixed(1), 'samples beyond +2 px', beyond.length);
    expect(beyond.length, 'L-084: the cue never moves past the last head (+2 px)').toBe(0);
    if (vp.width < 500) {
      const off = two.filter((c) => c.y < 0 || c.y > vp.height - 10);
      const cut = two.filter((c) => c.sysTop < c.boxTop - 1 || c.sysBottom > c.boxBottom + 1);
      const prevCut = two.filter((c) => c.prevCut);
      expect(prevCut.length, `L-087: the system before is never shown cut at the top (of ${two.length})`).toBe(0);
      console.log(vp.name, 'off', off.length, 'cut', cut.length, JSON.stringify(cut.slice(0, 3)));
      expect(off.length, `L-087: cursor samples off screen (of ${two.length})`).toBe(0);
      expect(cut.length, `L-087: the system being played is whole in its box (of ${two.length})`).toBe(0);
    }
  });
