// Owner 2026-12-22 (three piano audits): the piano is played at a wide screen, read from 60–90 cm. On a screen 1024 px wide
// and up every take draws its score as large as the room allows (ui/wideScore.ts, one rule in ScoreView); a phone's drawing
// is as it was. Geometry over varied drills at 1280×800, 1180×820 and 390×844, before the take and while it runs.
// SHOT_DIR: a folder for the screenshots; WIDE_REPORT=1: print the sizes and check nothing (the before / after table);
// WIDE_LANG=he: the same in Hebrew.
import { expect, test } from '@playwright/test';
import { askForBars, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';
import { wideScore, type WideScore } from './wideScoreKit';
import { GROUPS, openTake } from './wideTake';

const REPORT = !!process.env.WIDE_REPORT;
const LANG = process.env.WIDE_LANG === 'he' ? 'he' : 'en';
const SHOT = process.env.SHOT_DIR;
test.describe.configure({ timeout: 240_000 });
test.use({ actionTimeout: 60_000, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

const SIZES = [
  { w: 1280, h: 800 },
  { w: 1180, h: 820 },
  { w: 390, h: 844 },
];

interface Item {
  name: string;
  family: string;
  level: string;
  /** The staff gap a wide screen must reach (px) before the take and while it runs. */
  gap?: number;
  mode?: 'diagram' | 'symbol' | 'staff';
  /** The key the step is opened in (its cell); absent: the step's own first. */
  key?: string;
  /** Its rules stand over the score before the take: the page scrolls then, as it did (the rule cards' own design). */
  crowded?: boolean;
}
const ITEMS: Item[] = [
  { name: 'scale-rh', family: 'scales', level: 'scales-1', gap: 14 },
  { name: 'scale-rh-2oct', family: 'scales', level: 'scales-2', gap: 14 },
  { name: 'first-melody', family: 'k-first', level: 'k-first-7', gap: 14 },
  { name: 'five-finger-ht', family: 'k-first', level: 'k-first-2' },
  { name: 'scale-ht-1oct', family: 'scales', level: 'scales-16' },
  { name: 'scale-ht-4oct-16ths', family: 'scales', level: 'scales-10', gap: 9.5 },
  { name: 'arp-ht-4oct', family: 'arpeggios', level: 'arpeggios-16' },
  { name: 'hanon-ht-16ths', family: 'fingers', level: 'fingers-6' },
  { name: 'rootless-lh', family: 'voicings', level: 'voicings-4', gap: 14 },
  { name: 'chorale', family: 'cadences', level: 'cadences-22' },
  { name: 'reading-ht', family: 'k-read', level: 'k-read-15' },
  { name: 'voice-leading', family: 'k-vl', level: 'k-vl-7' },
  { name: 'improv-sheet', family: 'k-istage', level: 'k-istage-9', crowded: true },
  // (four-note blocks with accidentals and seconds: a bar needs its music's real width, coordinator 2026-12-22)
  { name: 'jazz-block-flat', family: 'control', level: 'control-38', key: 'D♭' },
  { name: 'locked-hands-flat', family: 'control', level: 'control-40', key: 'D♭' },
  { name: 'locked-hands', family: 'control', level: 'control-40' },
  { name: 'diagram-chords', family: 'voicings', level: 'voicings-3', mode: 'diagram' },
];

function check(m: WideScore, what: string, wide: boolean, it: { gap?: number; mode?: string; review?: boolean; crowded?: boolean }) {
  const crowded = it.crowded && what.endsWith('|ready');
  console.log(`WS|${what}|${JSON.stringify(m)}`);
  if (REPORT) return;
  expect.soft(m.gap + m.keysH + m.chord, `${what}: something to read`).toBeGreaterThan(0);
  if (!crowded) expect.soft(m.scrollY, `${what}: the page does not scroll`).toBeLessThanOrEqual(2);
  expect.soft(m.scrollX, `${what}: nothing sticks out sideways`).toBeLessThanOrEqual(1);
  expect.soft(m.cut, `${what}: whole systems only`).toBe(0);
  if (!wide) return;
  if (!it.review && !crowded) expect.soft(m.play, `${what}: the take's button on screen`).toBe(true);
  if (m.gap) {
    expect.soft(m.staffClash, `${what}: the two staves never collide`).toBe(0);
    expect.soft(m.onBarline, `${what}: no note stands on a barline`).toBe(0);
    expect.soft(m.runInto, `${what}: no note runs into the next`).toBe(0);
    expect.soft(m.fingerOnHead, `${what}: no finger number on a head`).toBe(0);
    expect.soft(m.gap, `${what}: the staff gap`).toBeGreaterThanOrEqual(crowded ? 9 : (it.gap ?? 10));
    if (m.finger) expect.soft(m.finger, `${what}: the finger numbers`).toBeGreaterThanOrEqual(15);
    // (before the take the first system alone may be the bigger page; the next one is there while it runs — or the whole part
    // being played already is)
    const whole = m.part > 0 && m.partIn === m.part;
    expect.soft(m.inView, `${what}: whole systems in view`).toBeGreaterThanOrEqual(what.endsWith('|take') && !whole ? Math.min(2, m.systems) : 1);
    // (under the largest size the lines are as wide as their box: never a narrow block in the middle)
    if (m.gap < 19.5) expect.soft(m.share, `${what}: the lines fill the box's width`).toBeGreaterThanOrEqual(0.93);
  }
}

/** A low laptop screen and a large one: a drill and a reading take (the pieces run at every size). */
const MORE_SIZES = [
  { w: 1280, h: 720 },
  { w: 1536, h: 864 },
];
const MORE = ['scale-ht-1oct', 'reading-ht'];
for (const vp of [...SIZES, ...MORE_SIZES])
  for (const it of MORE_SIZES.includes(vp) ? ITEMS.filter((x) => MORE.includes(x.name)) : ITEMS)
    test(`${it.name} ${vp.w}x${vp.h}: the score fills the room`, async ({ page }) => {
      const wide = vp.w >= 1024;
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await openTake(page, it, LANG);
      const what = `${it.name}|${vp.w}x${vp.h}|${LANG}`;
      if (SHOT) await page.screenshot({ path: `${SHOT}/${it.name}-${vp.w}x${vp.h}-${LANG}-ready.png` });
      check(await wideScore(page), `${what}|ready`, wide, it);
      const play = page.locator('[data-drill-play]').first();
      if (await play.isVisible().catch(() => false)) {
        await play.click();
        await page.waitForTimeout(2600);
        if (SHOT) await page.screenshot({ path: `${SHOT}/${it.name}-${vp.w}x${vp.h}-${LANG}-take.png` });
        check(await wideScore(page), `${what}|take`, wide, it);
        // the review: the take stopped, one taken for the learner, its marks on the score
        const stop = page.locator('[data-drill-stop]').first();
        if (await stop.isVisible().catch(() => false)) await stop.click();
        await page.evaluate(() => ((window as unknown as { __fakeTake?: string }).__fakeTake = 'weak'));
        await page.locator('[data-drill-play]').first().click({ timeout: 6000 }).catch(() => {});
        const rev = page.locator('.take-staff[data-review="1"]').first();
        if (await rev.waitFor({ timeout: 25_000 }).then(() => true, () => false)) {
          await page.waitForTimeout(900);
          if (SHOT) await page.screenshot({ path: `${SHOT}/${it.name}-${vp.w}x${vp.h}-${LANG}-review.png` });
          check(await wideScore(page), `${what}|review`, wide, { ...it, gap: 8, review: true });
        }
      }
    });

// Owner 2026-12-22 (Czerny op. 599 no. 89 on his laptop: "bars 1–4", three of them in view, the bottom of the screen empty):
// the whole part being played is in view where it fits at the floor, the lines fill the box's width, and lines that leave
// room stand in its middle. `fits`: the part fits one screen at the floor on every wide size.
const PIECES: { name: string; lib: string; part?: [number, number]; fits: boolean }[] = [
  { name: 'czerny-599-89-1', lib: 'czerny-599-89', part: [0, 3], fits: true },
  { name: 'czerny-599-89-9', lib: 'czerny-599-89', part: [8, 11], fits: true },
  { name: 'clementi-36-1', lib: 'clementi-36-1-i', fits: false },
  { name: 'minuet', lib: 'minuet-g-anh114', fits: true },
];
const PIECE_SIZES = [...SIZES, ...MORE_SIZES];
for (const vp of PIECE_SIZES)
  for (const pc of PIECES)
    test(`piece coach ${pc.name} ${vp.w}x${vp.h}: the part in view, the width used`, async ({ page }) => {
      const wide = vp.w >= 1024;
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await stubMidi(page);
      await seedLearner(page, LANG);
      const [id] = await preparePieces(page, LANG, [pc.lib]);
      if (pc.part) await askForBars(page, pc.part[0], pc.part[1]);
      // (its session opens on the day's plan: Start)
      await page.goto(`/?lang=${LANG}#/repertoire/score/${encodeURIComponent(id)}`);
      await page.reload();
      await page.locator('[data-piece-practice], [data-sf-start]').first().waitFor({ timeout: 90_000 });
      if (!(await page.locator('[data-piece-practice]').count())) await page.locator('[data-sf-start]').first().click();
      await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
      const what = `piece-${pc.name}|${vp.w}x${vp.h}|${LANG}`;
      const shot = (n: string) => (SHOT ? page.screenshot({ path: `${SHOT}/piece-${pc.name}-${vp.w}x${vp.h}-${LANG}-${n}.png` }) : null);
      const look = async (n: string) => {
        const m = await wideScore(page);
        await shot(n);
        check(m, `${what}|${n}`, wide, { gap: pc.fits ? 10 : 9, review: n === 'paused' });
        if (!wide || REPORT) return m;
        if (pc.fits) expect.soft(m.partIn, `${what}|${n}: the whole part in view`).toBe(m.part);
        expect.soft(m.part, `${what}|${n}: the part is known`).toBeGreaterThan(0);
        // (the middle of the settled room: a row that went away since leaves its height under the lines)
        expect.soft(Math.abs(m.over - m.under), `${what}|${n}: in the middle of its room`).toBeLessThanOrEqual(24);
        return m;
      };
      await page.waitForTimeout(1500);
      const a = await look('ready');
      await page.locator('[data-drill-play]').first().click();
      await page.waitForTimeout(2600);
      const b = await look('take');
      await page.locator('[data-piece-pause]').first().click().catch(() => {});
      await page.waitForTimeout(700);
      const c = await look('paused');
      if (wide && !REPORT) expect.soft([b.gap, c.gap], `${what}: one size before, during and paused`).toEqual([a.gap, a.gap]);
    });

for (const vp of SIZES)
  test(`level-test probes ${vp.w}x${vp.h}: the score fills the room`, async ({ page }) => {
    const wide = vp.w >= 1024;
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.addInitScript((g) => localStorage.setItem('toneturn.drillgroups', JSON.stringify(g)), GROUPS);
    await stubMidi(page);
    await seedLearner(page, LANG);
    await page.goto(`/?lang=${LANG}#/drills`);
    await page.locator('[data-drills-test]').click();
    await page.locator('[data-test-start]').click();
    const probe = page.locator('[data-test-probe]');
    await expect(probe).toBeVisible();
    const seen = new Set<string>();
    for (let i = 0; i < 40 && seen.size < 6; i++) {
      await page.waitForTimeout(450);
      if (await page.locator('[data-test-sitting-end]').isVisible()) {
        await page.locator('[data-test-continue]').click();
        continue;
      }
      if (!(await probe.count())) break;
      if (await page.locator('[data-glance-page]').isVisible()) {
        await page.locator('[data-glance-start]').click();
        await page.waitForTimeout(300);
        await page.keyboard.press('Escape');
      }
      const step = `${await probe.getAttribute('data-test-step')}`;
      await page.waitForTimeout(500);
      const m = await wideScore(page);
      if ((m.gap || m.chord || m.keysH) && !seen.has(step)) {
        seen.add(step);
        const n = `probe${seen.size}`;
        if (SHOT) await page.screenshot({ path: `${SHOT}/${n}-${vp.w}-${LANG}-ready.png` });
        check(m, `${n} ${step}|${vp.w}|${LANG}|ready`, wide, {});
      }
      const hard = page.locator('[data-test-too-hard]');
      if (!(await hard.count())) break;
      await hard.click();
    }
    expect(seen.size).toBeGreaterThan(2);
  });
