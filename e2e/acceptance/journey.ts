import type { Page } from '@playwright/test';
import { instrument, playTake, shot, tap, textOf, type PlayPlan, type TakeInfo } from './kit';

// One take of a flowing session, as the learner lives it: what the screen said before, the take as played, what the
// screen and Toni said after, and how the next take started (with or without a press).

export interface Line {
  perf: number;
  raw: string;
  end: number | null;
  spoken: boolean;
}
export interface Timeline {
  perf: number;
  clicks: { t: number; count: boolean; accent: boolean; silent: boolean; kind: string | null; soft: boolean }[];
  responseAt: number;
  responseEnd: number;
  zero: number | null;
  aborted: number | false;
}
export interface TakeRec {
  n: number;
  label: string;
  take: TakeInfo;
  before: string;
  after: string;
  marks: { ok: number; wrong: number; missed: number; early: number; late: number; ghost: number; extra: number };
  cursor: { t: number; x: number; y: number; svgL: number; svgR: number; lastHeadR: number; line: string }[];
  shot?: string;
  linesAfter: Line[];
  clock: string;
  staffAtArm: boolean;
}

/** Sample the staff's now-cue (its x against the drawn music) every ~80 ms while a take runs. */
export async function sampleCursor(page: Page, ms: number) {
  return page.evaluate(async (ms) => {
    // `line`: the staff line / system the cue sits in (a phone pages one system at a time: the next line can sit at the
    // same height, so a line change is told by the line, not by y)
    const out: { t: number; x: number; y: number; svgL: number; svgR: number; lastHeadR: number; line: string }[] = [];
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      // staff part 4: the shared staff's cursor (ScoreView); its line is its height in the one drawing (a system)
      const c = document.querySelector('.take-staff .score-cursor') as HTMLElement | null;
      if (c && c.offsetParent !== null && c.style.display !== 'none') {
        const r = c.getBoundingClientRect();
        const svg = c.parentElement?.querySelector('svg');
        const sb = svg?.getBoundingClientRect();
        // the heads of the system the cursor is on (one drawing holds every system)
        const heads = svg ? [...svg.querySelectorAll('.vf-notehead, .vf-stavenote')].map((h) => h.getBoundingClientRect()).filter((h) => h.bottom > r.top - 4 && h.top < r.bottom + 4).map((h) => h.right) : [];
        out.push({ t: performance.now() - t0, x: r.left + r.width / 2, y: r.top, svgL: sb?.left ?? 0, svgR: sb?.right ?? 0, lastHeadR: heads.length ? Math.max(...heads) : 0, line: sb ? String(Math.round((r.top - sb.top) / 10)) : '' });
      }
      await new Promise((r) => setTimeout(r, 80));
    }
    return out;
  }, ms);
}

const marksOnPage = (page: Page) =>
  page.evaluate(() => {
    const n = (q: string) => document.querySelectorAll(q).length;
    return { ok: n('[data-mark="ok"]'), wrong: n('[data-mark="wrong"]'), missed: n('[data-mark="missed"]'), early: n('[data-mark="early"]'), late: n('[data-mark="late"]'), ghost: n('.mk-ghost'), extra: n('g.mk-extra > *') };
  });
/** The result marks over every page of the staff (a phone shows one or two lines at a time, "Next lines"). */
export async function marksNow(page: Page) {
  const tot = { ok: 0, wrong: 0, missed: 0, early: 0, late: 0, ghost: 0, extra: 0 };
  const prev = page.getByRole('button', { name: 'Previous lines' }).first();
  const next = page.getByRole('button', { name: 'Next lines' }).first();
  for (let k = 0; k < 8 && (await prev.isEnabled({ timeout: 300 }).catch(() => false)); k++) await prev.click();
  for (let k = 0; k < 10; k++) {
    const m = await marksOnPage(page);
    for (const key of Object.keys(tot) as (keyof typeof tot)[]) tot[key] += m[key];
    if (!(await next.isEnabled({ timeout: 300 }).catch(() => false))) break;
    await next.click();
    await page.waitForTimeout(150);
  }
  for (let k = 0; k < 8 && (await prev.isEnabled({ timeout: 300 }).catch(() => false)); k++) await prev.click();
  return tot;
}

/** Play the next take with a plan and wait for its result line; nothing is pressed. */
export async function flowTake(page: Page, n: number, after: number, label: string, plan: PlayPlan = {}, o: { shotName?: string; sample?: boolean } = {}): Promise<TakeRec> {
  const before = await textOf(page, '[data-coach-line]');
  const linesBefore = (await tap<Line>(page, 'Lines')).length;
  const cursorP = o.sample ? waitAndSample(page, after) : Promise.resolve([]);
  const staffP = staffWhenArmed(page, after);
  const take = await playTake(page, after, plan, 90_000);
  const cursor = await cursorP;
  const staffAtArm = await staffP;
  // the result: the take is graded and the coach's line changes
  const t0 = Date.now();
  while (Date.now() - t0 < 20_000) {
    const cur = await page.evaluate(() => (window as unknown as { __ttTake?: { id: number; ended: boolean } }).__ttTake);
    if (cur && (cur.id !== take.id || cur.ended) && (await page.locator('[data-coach="result"], [data-coach-end]').count()) > 0) break;
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(400);
  // the result line as it stands now (a short line is spoken quickly and the next take may clear it while the staff is
  // paged for the marks below)
  const afterTx = await textOf(page, '[data-coach-line]');
  const shotPath = o.shotName ? await shot(page, o.shotName) : undefined;
  const marks = await marksNow(page);
  const clock = await textOf(page, '[data-coach-clock]');
  await page.waitForTimeout(2500);
  const linesAfter = (await tap<Line>(page, 'Lines')).slice(linesBefore);
  return { n, label, take, before, after: afterTx, marks, cursor, shot: shotPath, linesAfter, clock, staffAtArm };
}

async function waitAndSample(page: Page, after: number) {
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    const t = await page.evaluate(() => (window as unknown as { __ttTake?: { id: number; zero: number | null } }).__ttTake);
    if (t && t.id > after) break;
    await page.waitForTimeout(50);
  }
  return sampleCursor(page, 9000);
}

/** Open Practice → Drills → By key → a key → its continuous session; the intro is showing. */
export async function openKeySession(page: Page, pc = 0) {
  await page.goto('/#/drills');
  await page.locator('[data-practice-view="key"]').waitFor({ timeout: 30_000 });
  await instrument(page);
  await page.locator('[data-practice-view="key"]').click({ timeout: 20_000 });
  // ACC-HARNESS (2026-12-09): the 12 key pages build in slices (L-024); on a loaded machine (other agents' runs) that took
  // over 20 s, so the way in waits longer. L-024's own speed is judged in drills.spec.ts
  await page.locator(`[data-key-card="${pc}"]`).click({ timeout: 60_000 });
  await page.locator(`[data-key-session="${pc}"]`).click({ timeout: 20_000 });
  await page.locator('[data-coach-intro]').waitFor({ timeout: 30_000 });
}

/** Was a drawn staff (with notes) on screen when the take's count-in began? */
async function staffWhenArmed(page: Page, after: number) {
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    const t = await page.evaluate(() => (window as unknown as { __ttTake?: { id: number } }).__ttTake);
    if (t && t.id > after) break;
    await page.waitForTimeout(40);
  }
  return page.evaluate(() =>
    [...document.querySelectorAll('.take-staff svg')].some((s) => {
      const b = (s as SVGSVGElement).getBoundingClientRect();
      return b.height > 20 && b.width > 50 && (s.querySelectorAll('.vf-notehead, .vf-stavenote').length > 0 || s.querySelectorAll('path').length > 30);
    }),
  );
}
