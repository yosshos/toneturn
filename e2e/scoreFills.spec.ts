// Owner 2026-12-23 (0.262.0, 1920 × 1080 at 140 %: the whole etude on one line of three bars, half the screen empty): "a user must
// never meet this problem". The score as it is really SEEN after every step of a long way through a session — the timing
// check's card, an untimed pass, a take, a Pause, a window made smaller and larger again, a short part and then the whole piece:
// while lines are hidden, no whole line's height stands free. (In 0.262.0 a row that once took room in the take frame kept it
// for the rest of the session: ui/pageRoom.ts heldRoom.)
import { expect, test, type Page } from '@playwright/test';
import { playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';
import { openTake } from './wideTake';

const LANG = process.env.WIDE_LANG === 'he' ? 'he' : 'en';
const SHOT = process.env.SHOT_DIR;
const REPORT = !!process.env.WIDE_REPORT;
test.describe.configure({ timeout: 600_000 });
test.use({ actionTimeout: 60_000, deviceScaleFactor: 1.4, launchOptions: { args: ['--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } });

/** (the owner's laptop first; a small window; laptops; a desktop; tablets; a phone) */
const SIZES = [
  [1371, 738],
  [1280, 600],
  [1280, 720],
  [1536, 730],
  [1920, 960],
  [1024, 700],
  [820, 1180],
  [390, 844],
] as const;

interface Seen {
  /** Lines drawn, whole in view, cut by the box's edge; a line's height (px); the staff gap. */
  lines: number;
  inView: number;
  cut: number;
  line: number;
  gap: number;
  /** The height that stands free round the lines in view (from the row over them to the row under them) and under the page's last row. */
  free: number;
  grand: boolean;
  /** Bars of the part being played (0: a drill). */
  part: number;
}
const seen = (page: Page): Promise<Seen> =>
  page.evaluate(() => {
    const box = [...document.querySelectorAll<HTMLElement>('.score-view[data-score]')].find((e) => e.getClientRects().length)!;
    const svg = box.querySelector<SVGSVGElement>('.score-inner > div > svg')!;
    const b = box.getBoundingClientRect();
    const r = svg.getBoundingClientRect();
    const staves = [...svg.querySelectorAll('.vf-stave')].map((e) => e.getBoundingClientRect());
    const tops = [...new Set(staves.map((s) => Math.round(s.top)))].sort((x, y) => x - y).filter((y, i, a) => !i || y - a[i - 1] > 3);
    const grand = svg.dataset.staves ? svg.dataset.staves === '2' : !!svg.querySelector('[data-staff="L"]') && !!svg.querySelector('[data-staff="R"]');
    const per = grand ? 2 : 1;
    const lines = Math.max(1, Math.round(tops.length / per));
    const line = lines > 1 ? tops[per] - tops[0] : r.height;
    const scale = r.width / svg.viewBox.baseVal.width;
    let inView = 0;
    let cut = 0;
    for (let i = 0; i < lines; i++) {
      const t = tops[i * per];
      const z = tops[i * per + per - 1] + 40 * scale;
      if (t >= b.top - 1 && z <= b.bottom + 1 && z <= innerHeight + 1) inView++;
      else if (z > b.top + 1 && t < b.bottom - 1) cut++;
    }
    // the rows over and under the box, as painted: anything with ink of its own that is not the score's
    let over = 0;
    let under = innerHeight;
    let last = 0;
    for (const e of document.querySelectorAll<HTMLElement>('body *')) {
      if (box.contains(e) || e.contains(box) || e.closest('.sr-only')) continue;
      const ink = e.matches('button, input, svg, canvas, hr') || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (!ink) continue;
      const q = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      if (!(q.width > 1 && q.height > 1) || cs.visibility === 'hidden' || cs.opacity === '0' || q.bottom <= 0 || q.top >= innerHeight) continue;
      if (q.right <= b.left || q.left >= b.right) continue;
      if (q.bottom <= innerHeight) last = Math.max(last, q.bottom);
      if (q.bottom <= b.top + 12) over = Math.max(over, q.bottom);
      else if (q.top >= b.bottom - 12) under = Math.min(under, q.top);
    }
    return { lines, inView, cut, line: Math.round(line), gap: Math.round(scale * 100) / 10, free: Math.round(under - over - inView * line + Math.max(0, innerHeight - last - 24)), grand, part: box.dataset.part ? Number(box.dataset.part.split('-')[1]) - Number(box.dataset.part.split('-')[0]) + 1 : 0 };
  });

async function look(page: Page, what: string, wide: boolean) {
  await page.waitForTimeout(900);
  const m = await seen(page);
  console.log(`FILL|${what}|${JSON.stringify(m)}`);
  if (SHOT) await page.screenshot({ path: `${SHOT}/${what.replace(/[|\s]+/g, '-')}-${LANG}.png` });
  if (REPORT) return m;
  expect.soft(m.inView, `${what}: a whole line in view`).toBeGreaterThanOrEqual(1);
  expect.soft(m.cut, `${what}: no line cut`).toBe(0);
  if (m.inView < m.lines) {
    expect.soft(m.free, `${what}: ${m.lines - m.inView} lines hidden, ${m.free} px free, a line is ${m.line} px`).toBeLessThan(m.line);
    if (wide && m.part > 4) expect.soft(m.inView, `${what}: the next line is in view`).toBeGreaterThanOrEqual(2);
  }
  return m;
}

/** The coach asks for the bars in window.__bars (a part, then the whole piece), whatever its plan says. */
async function partsByHand(page: Page) {
  await page.route('**/src/engine/piece/balanced.ts*', async (route) => {
    const res = await route.fetch();
    const src = await res.text();
    const out = src.replace(/return \{\s*\.\.\.t,\s*bps:/, 'return { ...t, from: (window.__bars ?? [20, 21])[0], to: (window.__bars ?? [20, 21])[1], bps:');
    if (out === src) throw new Error('partsByHand: balancedTask changed');
    await route.fulfill({ response: res, body: out });
  });
}

/** The first passage the coach serves still has its untimed pass to come. */
const openUntimed = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const store = await imp('/src/storage/pieceStore.ts');
    const { flowTask } = await imp('/src/engine/piece/stages.ts');
    const ps = await store.loadPieces();
    const sp = ps.find((x: { id: string }) => x.id === id);
    const c = flowTask(sp.plan, sp.flow, sp.piece).task.chunk;
    sp.flow.chunks[c] = { ...sp.flow.chunks[c], rubato: 0 };
    await store.savePieces(ps);
  }, id);
/** The untimed pass of the bars on screen, on the stub keys. */
const playUntimed = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    type P = { id: string; piece: { notes: { midi: number; start: number; bar: number }[] } };
    const acc = await navigator.requestMIDIAccess();
    const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    const send = (b: number[]) => input.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('toneturn-pieces'); q.onsuccess = () => r(q.result); });
    const all = await new Promise<P[]>((r) => { const q = db.transaction('pieces').objectStore('pieces').get('all'); q.onsuccess = () => r(q.result); });
    const bars = [...document.querySelectorAll('[data-score-bar].range')].map((e) => Number(e.getAttribute('data-score-bar')));
    const ns = all.find((x) => x.id === id)!.piece.notes.filter((n) => bars.includes(n.bar));
    for (const s of [...new Set(ns.map((n) => n.start))].sort((a, b) => a - b)) {
      const keys = ns.filter((n) => n.start === s).map((n) => n.midi);
      keys.forEach((m) => send([0x90, m, 80]));
      await new Promise((r) => setTimeout(r, 90));
      keys.forEach((m) => send([0x80, m, 0]));
      await new Promise((r) => setTimeout(r, 40));
    }
  }, id);

for (const [w, h] of SIZES)
  for (const [lib, whole] of [['czerny-599-89', 31], ['clementi-36-1-i', 37]] as const)
    test(`${lib} ${w}x${h}: the room is full of music after every step`, async ({ page }) => {
      const at = (n: string) => `${lib}|${w}x${h}|${n}`;
      const wide = w >= 1024;
      await page.setViewportSize({ width: w, height: h });
      await stubMidi(page);
      await seedLearner(page, LANG, { latencyRoutes: {} });
      const [id] = await preparePieces(page, LANG, [lib]);
      await openUntimed(page, id);
      await partsByHand(page);
      await page.goto(`/?lang=${LANG}&latgate#/repertoire/score/${encodeURIComponent(id)}`);
      await page.reload();
      await page.locator('[data-piece-practice], [data-sf-start]').first().waitFor({ timeout: 90_000 });
      if (!(await page.locator('[data-piece-practice]').count())) await page.locator('[data-sf-start]').first().click();
      await page.locator('.score-view[data-score] svg').first().waitFor({ timeout: 60_000 });
      // the untimed pass, until its notes are learned
      await page.locator('[data-wait-mode]').first().waitFor({ timeout: 30_000 });
      await look(page, at('0-untimed'), wide);
      for (let i = 0; i < 4 && !(await page.locator('[data-lat-skip]').first().isVisible().catch(() => false)); i++) {
        if (await page.locator('[data-wait-mode]').first().isVisible().catch(() => false)) await playUntimed(page, id);
        await page.locator('[data-lat-skip], [data-wait-mode]').first().waitFor({ timeout: 20_000 });
        await page.waitForTimeout(6000);
      }
      // (the timing check asks once on a new device: its card stands over the score, then goes)
      await page.locator('[data-lat-skip]').first().waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1200);
      await page.locator('[data-lat-skip]').first().click();
      await look(page, at('1-short-part'), wide);
      await page.locator('[data-drill-play]').first().click();
      await page.locator('.score-cursor').first().waitFor({ state: 'visible', timeout: 40_000 });
      await look(page, at('2-take'), wide);
      await page.locator('[data-piece-pause]').first().click();
      await look(page, at('3-paused'), wide);
      // another window and back, while paused
      await page.setViewportSize({ width: w, height: Math.round(h * 0.72) });
      await page.waitForTimeout(900);
      await page.setViewportSize({ width: w, height: h });
      await look(page, at('4-window-back'), wide);
      await page.locator('[data-piece-resume]').first().click();
      await page.waitForTimeout(400);
      const again = page.locator('[data-drill-play]').first();
      if (await again.isVisible().catch(() => false)) await again.click();
      await playPassage(page, { id, missEvery: 9 });
      await look(page, at('5-after-the-take'), wide);
      await page.evaluate((to) => void Object.assign(window, { __bars: [0, to] }), whole);
      const go = page.locator('[data-piece-result="take"] [data-result-next], [data-drill-play]').first();
      if (await go.isVisible().catch(() => false)) await go.click({ timeout: 4000 }).catch(() => {});
      await page.waitForFunction(() => document.querySelector('[data-score-bar="0"].range') || document.querySelector('.score-view')?.getAttribute('data-part')?.startsWith('0-'), null, { timeout: 60_000 });
      await page.waitForTimeout(2500);
      const play = page.locator('[data-drill-play]').first();
      if (await play.isVisible().catch(() => false)) await play.click();
      await look(page, at('6-whole-piece'), wide);
      await page.locator('[data-piece-pause]').first().click();
      const m = await look(page, at('7-whole-piece-paused'), wide);
      expect(m.lines, 'the whole piece is longer than one line').toBeGreaterThan(1);
    });

for (const [w, h] of SIZES)
  for (const level of [{ family: 'k-first', level: 'k-first-7' }, { family: 'k-bebop', level: 'k-bebop-9' }])
  test(`a drill on one staff ${level.level} ${w}x${h}: the room is full of music after every step`, async ({ page }) => {
    const at = (n: string) => `${level.level}|${w}x${h}|${n}`;
    await page.setViewportSize({ width: w, height: h });
    await openTake(page, { ...level, mode: 'staff' }, LANG);
    await look(page, at('1-ready'), false);
    await page.setViewportSize({ width: w, height: Math.round(h * 0.72) });
    await page.waitForTimeout(900);
    await page.setViewportSize({ width: w, height: h });
    await look(page, at('2-window-back'), false);
    await page.locator('[data-drill-play]').first().click();
    await page.waitForTimeout(2500);
    await look(page, at('3-take'), false);
    const stop = page.locator('[data-drill-stop]').first();
    if (await stop.isVisible().catch(() => false)) await stop.click();
    await look(page, at('4-after'), false);
  });
