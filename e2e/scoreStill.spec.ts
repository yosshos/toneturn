// Owner 2026-12-22 (0.261.0 live: "the notes jump, they flash like crazy" — finger patterns, the lead sheet of an improvisation
// stage; a window with a page scrollbar): the score is set once for a passage and a window and then stands still. Every redraw
// of the staff and every frame's size and place are counted from the ready screen, through the take, to its result — with
// classic scrollbars, which take their width from the page (a headless browser hides them).
import { expect, test, type Page } from '@playwright/test';
import { openTake, GROUPS } from './wideTake';
import { preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const LANG = process.env.WIDE_LANG === 'he' ? 'he' : 'en';
const SHOT = process.env.SHOT_DIR;
const REPORT = !!process.env.WIDE_REPORT;
test.describe.configure({ timeout: 240_000 });
test.use({ actionTimeout: 60_000, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}), launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } });

const SIZES = [
  [1280, 590], // (a 720 px laptop screen less the browser's own bars)
  [1280, 650],
  [1280, 720],
  [1366, 768],
  [1536, 730],
] as const;
/** A finger pattern, the first improvisation stages (a lead sheet), a reading take, two hands. */
const ITEMS = [
  { name: 'finger-pattern', family: 'fingers', level: 'fingers-1' },
  { name: 'hanon-ht', family: 'fingers', level: 'fingers-6' },
  { name: 'improv-first', family: 'k-istage', level: 'k-istage-1' },
  { name: 'improv-sheet', family: 'k-istage', level: 'k-istage-9' },
  { name: 'reading-ht', family: 'k-read', level: 'k-read-15' },
];

interface Still { ms: number; draws: number; sizes: string[]; moves: number; bar: number; bars: number }
/** Counts from now on: the staff's redraws, its sizes and places as they follow each other, the page's scrollbar coming and going. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __still?: { t0: number; draws: number; at: string[]; bar: boolean[]; stop: boolean } };
    if (w.__still) w.__still.stop = true;
    const s = { t0: performance.now(), draws: 0, at: [] as string[], bar: [] as boolean[], stop: false };
    w.__still = s;
    const seen = new WeakSet<Element>();
    document.querySelectorAll('.score-inner > div > svg').forEach((x) => seen.add(x));
    const f = () => {
      if (s.stop) return;
      const svg = document.querySelector('.score-view[data-score] .score-inner > div > svg');
      if (svg) {
        if (!seen.has(svg)) (seen.add(svg), s.draws++);
        const r = svg.getBoundingClientRect();
        const b = svg.closest('.score-view')!.getBoundingClientRect();
        const at = `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(b.left)},${Math.round(b.top)}`;
        if (s.at.at(-1) !== at) s.at.push(at);
      }
      const bar = innerWidth > document.documentElement.clientWidth;
      if (s.bar.at(-1) !== bar) s.bar.push(bar);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
const read = (page: Page): Promise<Still> =>
  page.evaluate(() => {
    const s = (window as unknown as { __still: { t0: number; draws: number; at: string[]; bar: boolean[] } }).__still;
    return { ms: Math.round(performance.now() - s.t0), draws: s.draws, sizes: s.at.slice(0, 8), moves: s.at.length - 1, bar: s.bar.length - 1, bars: innerWidth - document.documentElement.clientWidth };
  });

function still(m: Still, what: string, most: { draws: number; moves: number }) {
  console.log(`STILL|${what}|${JSON.stringify(m)}`);
  if (REPORT) return;
  expect.soft(m.draws, `${what}: the staff is drawn again at most ${most.draws}×`).toBeLessThanOrEqual(most.draws);
  expect.soft(m.moves, `${what}: its size and place change at most ${most.moves}×: ${m.sizes.join(' → ')}`).toBeLessThanOrEqual(most.moves);
}

/** Ready (5 s), the take (5 s), its result (5 s). */
async function run(page: Page, what: string, size: string) {
  const shot = (n: string) => (SHOT ? page.screenshot({ path: `${SHOT}/still-${what}-${size}-${LANG}-${n}.png` }) : null);
  await watch(page);
  await page.waitForTimeout(5000);
  still(await read(page), `${what}|${size}|${LANG}|ready`, { draws: 0, moves: 0 });
  await shot('ready');
  const play = page.locator('[data-drill-play]').first();
  if (!(await play.isVisible().catch(() => false))) return console.log(`STILL|${what}|${size}|no play button`);
  await play.click();
  await page.waitForTimeout(700); // (the take frame settles once: its rows step aside)
  await watch(page);
  await page.waitForTimeout(5000);
  still(await read(page), `${what}|${size}|${LANG}|take`, { draws: 0, moves: 0 });
  await shot('take');
  const stop = page.locator('[data-drill-stop], [data-piece-pause]').first();
  if (await stop.isVisible().catch(() => false)) await stop.click();
  await page.waitForTimeout(1500);
  await watch(page);
  await page.waitForTimeout(5000);
  still(await read(page), `${what}|${size}|${LANG}|after`, { draws: 0, moves: 0 });
  await shot('after');
}

for (const [w, h] of SIZES)
  for (const it of ITEMS)
    test(`${it.name} ${w}x${h}: the score stands still`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await openTake(page, it, LANG);
      await run(page, it.name, `${w}x${h}`);
    });

for (const [w, h] of SIZES)
  test(`piece ${w}x${h}: the score stands still`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((g) => localStorage.setItem('toneturn.drillgroups', JSON.stringify(g)), GROUPS);
    await stubMidi(page);
    await seedLearner(page, LANG);
    const [id] = await preparePieces(page, LANG, ['minuet-g-anh114']);
    await page.goto(`/?lang=${LANG}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    await page.locator('[data-piece-practice], [data-sf-start]').first().waitFor({ timeout: 90_000 });
    if (!(await page.locator('[data-piece-practice]').count())) await page.locator('[data-sf-start]').first().click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(1500);
    await run(page, 'piece-minuet', `${w}x${h}`);
  });

// The run that flows by itself (his finger pattern session): each item is set once and then stands still, take after take.
for (const [w, h] of SIZES)
  test(`finger pattern session ${w}x${h}: each item is set once`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((g) => {
      localStorage.setItem('toneturn.drillgroups', JSON.stringify(g));
      Object.assign(window, { __fakeTake: 'mixed', __fakeLive: 3 });
    }, GROUPS);
    await stubMidi(page);
    await seedLearner(page, LANG);
    await page.goto('about:blank');
    await page.goto(`/?unlock=all&lang=${LANG}#/drills`);
    await page.locator('[data-topic="all"]').click({ timeout: 90_000 });
    await page.locator('[data-family-levels="fingers"], [data-family="fingers"]:not([data-family-direct])').first().click();
    await page.locator('[data-coach-open="fingers"]').click();
    await page.locator('[data-coach-start]').first().click();
    await page.locator('.score-view[data-score] svg').first().waitFor({ timeout: 60_000 });
    await page.evaluate(() => {
      const out: { t: number; at: string; draw: boolean; item: string; bar: number }[] = [];
      Object.assign(window, { __run: out });
      const t0 = performance.now();
      let was: Element | null = null;
      const f = () => {
        const svg = document.querySelector('.score-view[data-score] .score-inner > div > svg');
        const run = document.querySelector('.coach-run');
        if (svg && run) {
          const r = svg.getBoundingClientRect();
          const b = svg.closest('.score-view')!.getBoundingClientRect();
          const x = { t: Math.round(performance.now() - t0), at: `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(b.left)},${Math.round(b.top)}`, draw: svg !== was, item: run.getAttribute('data-coach-shown') ?? run.getAttribute('data-drill') ?? '', bar: innerWidth - document.documentElement.clientWidth };
          was = svg;
          const l = out.at(-1);
          if (!l || x.draw || l.at !== x.at || l.item !== x.item || l.bar !== x.bar) out.push(x);
        }
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    await page.waitForTimeout(25_000);
    if (SHOT) await page.screenshot({ path: `${SHOT}/still-session-${w}x${h}-${LANG}.png` });
    await page.waitForTimeout(25_000);
    type R = { t: number; at: string; draw: boolean; item: string; bar: number };
    const run: R[] = await page.evaluate(() => (window as unknown as { __run: R[] }).__run);
    console.log(`STILL|session|${w}x${h}|${LANG}|draws ${run.filter((x) => x.draw).length}|changes ${run.length}|${JSON.stringify(run.slice(0, 40))}`);
    if (REPORT) return;
    let first = 0;
    run.forEach((x, i) => {
      if (!i || run[i - 1].item !== x.item) first = x.t;
      expect.soft(x.t - first, `${x.item} at ${x.t} ms: ${x.draw ? 'drawn again' : 'moved'} (${run[i - 1]?.at} → ${x.at})`).toBeLessThanOrEqual(1200);
    });
  });
