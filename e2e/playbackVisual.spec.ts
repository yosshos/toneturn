import { expect, test, type Page } from '@playwright/test';
import { midiSession, openKeySession } from './keySessionKit';

// Owner 2026-12-06 (B major key session, Listen / the coach's demo): the playback visual must follow the sound — every
// lit key and the staff's playhead on the audio clock of the scheduled notes (demoTimeline → piano.play), on the
// recorded grand, never the synthesised stand-in. Real flow: the preview plays in the browser; the page samples what is
// on screen every frame; playDrill's DEV log (__demoSync) holds the schedule and the audio clock against which it is read.
const SHOT = process.env.SHOT_DIR ?? 'test-results/playback-visual';

test.describe.configure({ timeout: 240_000 });

type Sample = { perf: number; sounding: string | null; beat: number | null; left: number | null; lit: number; progress: number | null; sh: number; pm: string | null; pmOn: number; ov: number };
type Sync = { grand: boolean; ctxT0: number; notes: { midi: number; start: number; duration: number }[]; frames: { perf: number; heard: number; pos: number; beat: number; sounding: string }[] };

async function listen(page: Page, shot: string): Promise<{ samples: Sample[]; sync: Sync; sh0: number; sh1: number }> {
  await page.locator('.hear-btn').first().waitFor({ timeout: 60_000 });
  const sh0 = await page.evaluate(() => document.scrollingElement!.scrollHeight);
  await page.evaluate(() => {
    const w = window as unknown as { __pvSamples: Sample[]; __pvOn: boolean; __demoSync?: unknown[] };
    w.__demoSync = [];
    w.__pvSamples = [];
    w.__pvOn = true;
    const loop = () => {
      if (!w.__pvOn) return;
      const fk = document.querySelector('[data-keys-diagram]'); // the keyboard is its own mode since SPEC-PRESENTATION-MODES Q8
      // staff part 4: the shared staff (TakeStaff ג†’ ScoreView): its cursor, and the heads it lights in place (data-lit)
      const st = document.querySelector('.take-staff');
      const cur = st?.querySelector<HTMLElement>('.score-cursor');
      const now = cur && cur.style.display !== 'none' ? cur : null;
      const pr = document.querySelector<HTMLElement>('[data-play-progress]');
      w.__pvSamples.push({
        perf: performance.now(),
        sounding: fk?.getAttribute('data-sounding') ?? null,
        beat: st?.getAttribute('data-now-beat') ? Number(st.getAttribute('data-now-beat')) : null,
        left: now ? now.getBoundingClientRect().left : null,
        lit: st?.querySelectorAll('.score-view [data-lit]').length ?? 0,
        progress: pr ? Number(pr.getAttribute('data-play-progress')) : null,
        sh: document.scrollingElement!.scrollHeight,
        pm: (() => { const m = document.querySelector('.drill-take > .drill-beat.pocket'); return m ? getComputedStyle(m).visibility : null; })(),
        pmOn: document.querySelectorAll('.drill-take > .drill-beat.pocket .pm-beats i.on').length,
        // the take's bottom panel over the score: px of overlap (0 = none)
        ov: (() => { const a = st?.querySelector('.score-view')?.getBoundingClientRect(); /* (the take staff is display: contents on a phone) */ const b = document.querySelector('.coach-run > .drill-take')?.getBoundingClientRect(); return a && b ? Math.max(0, Math.round(a.bottom - b.top)) : 0; })(),
      });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await page.locator('.hear-btn').first().click();
  await expect(page.locator('.hear-btn[data-hear="on"]')).toBeVisible();
  // mid-way: the screenshot
  await page.waitForFunction(() => {
    const s = (window as unknown as { __pvSamples: Sample[] }).__pvSamples;
    return s.filter((x) => x.sounding || x.lit).length > 40;
  }, undefined, { timeout: 30_000 });
  await page.screenshot({ path: shot });
  await page.waitForFunction(() => ((window as unknown as { __demoSync?: unknown[] }).__demoSync ?? []).length > 0, undefined, { timeout: 90_000 });
  return page.evaluate((sh0) => {
    const w = window as unknown as { __pvSamples: Sample[]; __pvOn: boolean; __demoSync: Sync[] };
    w.__pvOn = false;
    return { samples: w.__pvSamples, sync: w.__demoSync[w.__demoSync.length - 1], sh0, sh1: document.scrollingElement!.scrollHeight };
  }, sh0);
}

/** The audio position heard at `perf`, from the preview's own frames (perf → heard, the context's output clock). */
const posAt = (sync: Sync, perf: number): number | null => {
  const fs = sync.frames;
  if (fs.length < 2 || perf < fs[0].perf || perf > fs[fs.length - 1].perf + 40) return null;
  let i = fs.findIndex((f) => f.perf > perf);
  if (i <= 0) i = fs.length - 1;
  const a = fs[i - 1];
  const b = fs[i];
  const r = b.perf > a.perf ? (perf - a.perf) / (b.perf - a.perf) : 0;
  return a.heard + (b.heard - a.heard) * Math.max(0, Math.min(1.5, r)) - sync.ctxT0;
};

/** Each frame judged against the notes heard then (a sample within 50 ms of an onset or an end is not judged). */
function judge(samples: Sample[], sync: Sync, got: (s: Sample) => string | null, want: (ns: Sync['notes']) => string): { judged: number; bad: number } {
  const edges = sync.notes.flatMap((n) => [n.start, n.start + n.duration]);
  let judged = 0;
  let bad = 0;
  for (const s of samples) {
    const pos = posAt(sync, s.perf);
    const g = got(s);
    if (pos === null || pos < 0 || g === null) continue;
    if (edges.some((e) => Math.abs(e - pos) < 0.05)) continue;
    judged++;
    if (g !== want(sync.notes.filter((n) => pos >= n.start && pos < n.start + n.duration))) bad++;
  }
  return { judged, bad };
}

function check(samples: Sample[], sync: Sync, keys: boolean) {
  expect(sync.grand, 'the preview plays on the recorded grand').toBe(true);
  // 1. the lit keys (where the strip shows) are the scheduled notes sounding at the heard time
  if (keys) {
    const k = judge(samples, sync, (s) => (s.sounding === null ? null : s.sounding.split(' ').filter(Boolean).map(Number).sort((a, b) => a - b).join(' ')), (ns) => ns.map((n) => n.midi).sort((a, b) => a - b).join(' '));
    console.log('keys judged', k);
    expect(k.judged).toBeGreaterThan(40);
    expect(k.bad / k.judged, 'lit keys = the notes heard now').toBeLessThan(0.03);
  }
  // 1b. the lit heads on the staff: as many as the notes heard now, every frame
  const h = judge(samples, sync, (s) => String(s.lit), (ns) => String(ns.length));
  console.log('heads judged', h);
  expect(h.judged).toBeGreaterThan(40);
  expect(h.bad / h.judged, 'lit heads = the notes heard now').toBeLessThan(0.05);
  // 2. the playhead's beat is the audio clock's beat (a frame's lag at most), and it glides (never jumps back)
  let pb = 0;
  let pj = 0;
  let prev = -1;
  for (const s of samples) {
    if (s.beat === null) continue;
    const f = sync.frames.filter((x) => x.perf <= s.perf).pop();
    if (!f || f.pos < 0) continue;
    pj++;
    if (Math.abs(s.beat - f.beat) > 0.12) pb++;
    expect(s.beat, 'the playhead never runs back').toBeGreaterThanOrEqual(prev - 1e-3);
    prev = s.beat;
  }
  console.log('playhead judged', pj, 'off', pb);
  expect(pj).toBeGreaterThan(40);
  expect(pb / pj).toBeLessThan(0.05);
  // 3. the take's pocket meter (the player's timing: R/L window bars, beat cells) is hidden while the preview sounds —
  // it never shows static squares beside a passage it does not follow
  const during = samples.filter((x) => { const p = posAt(sync, x.perf); return p !== null && p >= 0.05 && p < sync.notes[sync.notes.length - 1].start; });
  const shown = during.filter((x) => x.pm !== null && x.pm !== 'hidden').length;
  console.log('pocket meter shown in', shown, 'of', during.length, 'preview frames; lit cells', [...new Set(during.map((x) => x.pmOn))]);
  expect(during.length).toBeGreaterThan(40);
  expect(shown, 'no pocket meter squares during a preview').toBe(0);
  // 4. the progress line ends with the sound
  const pr = samples.filter((s) => s.progress !== null).map((s) => s.progress as number);
  expect(pr.length).toBeGreaterThan(20);
  expect(Math.max(...pr)).toBeGreaterThan(0.9);
}

for (const vp of [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
])
  test(`the preview's keys, playhead and staff follow the sound (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await midiSession(page, 'return undefined;');
    await openKeySession(page, 11);
    const { samples, sync, sh0, sh1 } = await listen(page, `${SHOT}/listen-${vp.name}.png`);
    // the lit keys are judged where a keyboard shows: a staff take has none since SPEC-PRESENTATION-MODES Q8 (the diagram is its own mode)
    check(samples, sync, vp.name === 'desktop' && samples.some((x) => x.sounding !== null));
    expect(Math.max(...samples.map((x) => x.ov)), 'the take panel never covers the score').toBeLessThanOrEqual(1);
    // one screen: the preview's visual adds no height (nothing scrolls that did not before)
    expect(Math.max(...samples.map((s) => s.sh)) - Math.max(sh0, sh1), 'the preview adds no scroll').toBeLessThanOrEqual(1);
  });

test('the preview adds no scroll and nothing covers the score at 320×640', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await midiSession(page, 'return undefined;');
  await openKeySession(page, 11);
  const { samples, sh0, sh1 } = await listen(page, `${SHOT}/listen-320.png`);
  // owner 2026-12-06: at 320×640 the brief line and the take's bottom panel sat over the bass staff
  console.log('320 overlap px', Math.max(...samples.map((x) => x.ov)));
  expect(Math.max(...samples.map((x) => x.ov)), 'the take panel never covers the score').toBeLessThanOrEqual(1);
  expect(Math.max(...samples.map((s) => s.sh)) - Math.max(sh0, sh1), 'the preview adds no scroll').toBeLessThanOrEqual(1);
});
