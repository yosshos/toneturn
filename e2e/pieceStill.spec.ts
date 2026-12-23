// Owner 2026-12-22 (0.261.0: the notes flash; "bars 1–4" with three in view). The piece coach with a keyboard that plays in
// real time: ready → count-in → take → Pause → Resume → a whole take → its review → the next take. In every frame: the music
// is drawn once and stands in one place, every bar of the part is there to read, the cursor is on the bar being played, no note
// over a barline — with classic page scrollbars (a headless browser hides them), on laptop windows.
// PIECE_PARTS=all: every part of the plan (default: bars 1–4, 9–12 and the whole of the etude, one part of Clementi).
import { expect, test, type Page } from '@playwright/test';
import { askForBars, playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';
import { wideScore } from './wideScoreKit';

const LANG = process.env.WIDE_LANG === 'he' ? 'he' : 'en';
const SHOT = process.env.SHOT_DIR;
test.use({ actionTimeout: 60_000, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}), launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } });

const SIZES = [
  [1280, 650],
  [1280, 720],
  [1280, 800],
] as const;
type Part = [number, number];
const ETUDE: Part[] = [[0, 3], [8, 11], [0, 31]];
/** (…and joins over a line's end, a single bar) */
const ALL: Part[] = [[2, 5], [7, 8], [6, 6], [0, 3], [4, 7], [8, 11], [12, 15], [16, 19], [20, 23], [24, 27], [28, 31], [0, 7], [8, 15], [16, 23], [24, 31], [0, 15], [16, 31], [0, 31]];
const PIECES: { lib: string; parts: Part[] }[] = [
  { lib: 'czerny-599-89', parts: process.env.PIECE_PARTS === 'all' ? ALL : ETUDE },
  { lib: 'clementi-36-1-i', parts: [[0, 3]] },
];

interface F { t: number; at: string; draws: number; off: number; bar: number; cur: number; under: number; sb: number }
const watch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __f?: { on: boolean; out: F[] } };
    type F = { t: number; at: string; draws: number; off: number; bar: number; cur: number; under: number; sb: number };
    if (w.__f) w.__f.on = false;
    const s = { on: true, out: [] as F[] };
    w.__f = s;
    let was = document.querySelector('.score-view[data-score] .score-inner > div > svg');
    let draws = 0;
    const f = () => {
      if (!s.on) return;
      const box = document.querySelector<HTMLElement>('.score-view[data-score]');
      const svg = box?.querySelector('.score-inner > div > svg');
      if (box && svg) {
        if (svg !== was) draws++;
        was = svg;
        const b = box.getBoundingClientRect();
        const r = svg.getBoundingClientRect();
        // the bar the cursor stands on, and whether it is in view
        const c = box.querySelector<HTMLElement>('.score-cursor');
        const cr = c && c.style.display !== 'none' && c.style.left ? c.getBoundingClientRect() : null;
        let bar = -1;
        if (cr) for (const e of box.querySelectorAll('[data-score-bar]')) { const q = e.getBoundingClientRect(); if (cr.left + cr.width / 2 >= q.left - 1 && cr.left + cr.width / 2 < q.right + 1 && cr.top < q.bottom - 4 && cr.bottom > q.top + 4) { bar = Number(e.getAttribute('data-score-bar')); break; } }
        s.out.push({ t: performance.now(), at: `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(b.left)},${Math.round(b.top)}+${Math.round(b.height)}`, draws, off: Math.round(box.scrollTop), bar, cur: cr ? 1 : 0, under: cr && (cr.top < b.top - 3 || cr.bottom > b.bottom + 3) ? 1 : 0, sb: innerWidth - document.documentElement.clientWidth });
      }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
const frames = (page: Page): Promise<F[]> => page.evaluate(() => (window as unknown as { __f: { out: F[] } }).__f.out);

for (const [w, h] of SIZES)
  for (const pc of PIECES)
    for (const part of pc.parts)
      test(`${pc.lib} bars ${part[0] + 1}-${part[1] + 1} ${w}x${h}: played in time, the music stands still`, async ({ page }) => {
        test.setTimeout(420_000);
        const what = `${pc.lib}-${part[0] + 1}-${part[1] + 1}-${w}x${h}-${LANG}`;
        const shot = (n: string) => (SHOT ? page.screenshot({ path: `${SHOT}/${what}-${n}.png` }) : null);
        await page.setViewportSize({ width: w, height: h });
        await stubMidi(page);
        await seedLearner(page, LANG);
        const [id] = await preparePieces(page, LANG, [pc.lib]);
        await askForBars(page, part[0], part[1]);
        await page.goto(`/?lang=${LANG}#/repertoire/score/${encodeURIComponent(id)}`);
        await page.reload();
        await page.locator('[data-piece-practice], [data-sf-start]').first().waitFor({ timeout: 90_000 });
        if (!(await page.locator('[data-piece-practice]').count())) await page.locator('[data-sf-start]').first().click();
        await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
        await page.locator('[data-drill-play]').first().waitFor({ timeout: 60_000 });
        await page.locator('.score-view[data-score] svg').first().waitFor();
        await page.waitForTimeout(1500);
        // (coordinator 2026-12-23: what was played never moves a written note — every head's place, in every state)
        const heads: { n: string; at: number[] }[] = [];
        const headsAt = async (n: string) =>
          heads.push({ n, at: await page.evaluate(() => { const s = document.querySelector('.score-view[data-score] .score-inner > div > svg')!; const o = s.getBoundingClientRect(); return [...s.querySelectorAll('.vf-notehead')].flatMap((e) => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top]; }); }) });
        const geometry = async (n: string) => {
          await headsAt(n);
          const m = await wideScore(page);
          await shot(n);
          console.log(`PART|${what}|${n}|${JSON.stringify({ gap: m.gap, part: m.part, partIn: m.partIn, share: m.share, over: m.over, under: m.under, inView: m.inView, systems: m.systems, boxH: m.boxH, onBarline: m.onBarline, runInto: m.runInto, clash: m.staffClash, scrollY: m.scrollY })}`);
          expect.soft(await page.locator('.score-view[data-score]').first().getAttribute('data-part'), `${n}: the part on screen is the one asked for`).toBe(`${part[0]}-${part[1]}`);
          if (m.part <= 4) expect.soft(m.partIn, `${n}: every bar of the part in view`).toBe(m.part);
          else expect.soft(m.inView, `${n}: two lines in view`).toBeGreaterThanOrEqual(2);
          expect.soft(m.cut + m.onBarline + m.runInto + m.staffClash, `${n}: whole systems, no note over a barline or into another`).toBe(0);
          expect.soft(m.scrollY, `${n}: the page does not scroll`).toBeLessThanOrEqual(2);
          expect.soft(m.share, `${n}: the lines fill the box's width`).toBeGreaterThanOrEqual(0.93);
        };
        await watch(page);
        await geometry('ready');
        await page.locator('[data-drill-play]').first().click();
        await page.locator('.score-cursor').first().waitFor({ state: 'visible', timeout: 30_000 });
        await page.waitForTimeout(900);
        await geometry('take');
        await page.locator('[data-piece-pause]').first().click();
        await page.waitForTimeout(900);
        await geometry('paused');
        await page.locator('[data-piece-resume]').first().click();
        await page.waitForTimeout(400);
        const again = page.locator('[data-drill-play]').first();
        if (await again.isVisible().catch(() => false)) await again.click();
        await page.evaluate(() => delete (window as unknown as { __was?: boolean }).__was);
        // (the review as it stands when the take ends: the session flows on by itself)
        const review = page
          .waitForFunction(() => {
            const w = window as unknown as { __was?: boolean };
            const c = document.querySelector<HTMLElement>('.score-cursor');
            const on = !!c && c.style.display !== 'none' && !!c.style.left;
            if (on && document.querySelector('.drill-take')?.getAttribute('data-take-phase') !== 'ready') w.__was = true;
            return !!w.__was && !on;
          }, null, { timeout: 200_000 })
          .then(() => page.waitForTimeout(350))
          .then(() => Promise.all([headsAt('review'), shot('review')]));
        const sent = await playPassage(page, { id, missEvery: 5 });
        await review;
        expect(sent).toBeGreaterThan(3);
        await page.waitForTimeout(700);
        await geometry('after');
        // the next take (the session flows by itself, or its button)
        const go = page.locator('[data-piece-result="take"] [data-result-next], [data-drill-play]').first();
        if (await go.isVisible().catch(() => false)) await go.click({ timeout: 4000 }).catch(() => {});
        await page.waitForTimeout(3500);
        await headsAt('next');
        await shot('next');
        for (const x of heads.slice(1)) {
          expect.soft(x.at.length, `${x.n}: the same heads`).toBe(heads[0].at.length);
          expect.soft(Math.max(0, ...x.at.map((v, i) => Math.abs(v - (heads[0].at[i] ?? 1e9)))), `${x.n}: every written head where it stood before the take`).toBeLessThanOrEqual(0.5);
        }
        const all = await frames(page);
        const seq = all.filter((x, i) => !i || x.at !== all[i - 1].at || x.draws !== all[i - 1].draws);
        const bars = all.filter((x) => x.cur).map((x) => x.bar).filter((b) => b >= 0).filter((x, i, a) => !i || x !== a[i - 1]);
        console.log(`FRAMES|${what}|${all.length} frames in ${Math.round((all.at(-1)!.t - all[0].t) / 1000)} s|redraws ${all.at(-1)!.draws}|places ${seq.map((x) => `${x.draws}:${x.at}`).join(' → ')}|cursor ${bars.map((b) => b + 1).join(' ')}|out of view ${all.filter((x) => x.under).length}|scrollbar ${[...new Set(all.map((x) => x.sb))].join(',')}`);
        expect.soft(all.at(-1)!.draws, 'redraws').toBe(0);
        expect.soft([...new Set(all.map((x) => x.at))], 'one size, one place, from ready to the next take').toHaveLength(1);
        // the cursor goes through the part's bars in order, from its first, never outside it
        expect.soft(bars.every((b) => b >= part[0] && b <= part[1]), `the cursor stays in the part: ${bars.map((b) => b + 1).join(' ')}`).toBe(true);
        expect.soft(bars.every((b, i) => !i || b === bars[i - 1] + 1 || b === part[0]), `the cursor moves a bar at a time: ${bars.map((b) => b + 1).join(' ')}`).toBe(true);
        expect.soft(new Set(bars).size, 'the cursor played every bar').toBe(part[1] - part[0] + 1);
      });
