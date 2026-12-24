import { test, type Page } from '@playwright/test';
import { LANG, jazzLearner, open, openStep, type Run } from './kit';

// The notes to land on, marked on the staff (owner 2026-12-24, engine/landing.ts): before the take, in the middle of it and after it,
// for a chord note on each change (I-IV-V in G flat), one note (the 3rd on a blues: the keyboard stays open), two chords a bar, and
// a written scale switch. While a take runs nothing on the staff is green or red; the patches and the staff do not move.

interface Seen {
  land: { beat: string; state: string; x: number; y: number; w: number }[];
  marks: number;
  colours: string[];
  legend: string[];
  keys: string | null;
  btn: string | null;
  staff: number;
  scroll: number;
  clef: number;
}
const see = (page: Page): Promise<Seen> =>
  page.evaluate(() => {
    const box = (e: Element) => e.getBoundingClientRect();
    const sheet = document.querySelector('[data-tx-sheet] .score-view, .take-staff .score-view');
    const cur = getComputedStyle(document.documentElement);
    const bad = [cur.getPropertyValue('--fb-right'), cur.getPropertyValue('--fb-wrong')].map((v) => {
      const p = document.createElement('i');
      p.style.color = v;
      document.body.append(p);
      const c = getComputedStyle(p).color;
      p.remove();
      return c;
    });
    return {
      land: [...document.querySelectorAll('[data-land]')].map((g) => ({ beat: g.getAttribute('data-land')!, state: g.getAttribute('data-land-state')!, x: Math.round(box(g).x), y: Math.round(box(g).y), w: Math.round(box(g).width) })),
      marks: document.querySelectorAll('[data-land-mark]').length,
      colours: [...new Set([...document.querySelectorAll('.score-view svg *')].flatMap((e) => [getComputedStyle(e).fill, getComputedStyle(e).stroke]).filter((c) => bad.includes(c)))],
      legend: [...document.querySelectorAll('.impro-line [data-legend], .staff-legend [data-legend]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-legend')!),
      keys: document.querySelector('[data-impro-keys]')?.getAttribute('data-impro-keys') ?? null,
      btn: document.querySelector('[data-impro-keys-btn]')?.getAttribute('data-impro-keys-btn') ?? null,
      staff: sheet ? Math.round(box(sheet).y) : -1,
      scroll: document.documentElement.scrollHeight - innerHeight,
      clef: Math.round(box(document.querySelector('.score-view .vf-clef') ?? document.body).height),
    };
  });

/** Wait for the running take to come to this beat (null: it never did). */
async function atBeat(page: Page, beat: number, ms = 90_000): Promise<boolean> {
  return page
    .waitForFunction((b) => {
      const t = (window as unknown as { __ttTake?: { zero: number | null; bpm: number; ended: boolean } }).__ttTake;
      return !!t && !t.ended && t.zero !== null && (performance.now() - t.zero) / (60_000 / t.bpm) >= b;
    }, beat, { timeout: ms, polling: 50 })
    .then(() => true, () => false);
}

async function play(run: Run, page: Page, tag: string, o: { beat: number; written?: boolean; broken?: boolean }) {
  // (a new written item starts in free time: straight to the take in tempo)
  const skip = page.locator('[data-skip-rubato], button:has-text("Skip to tempo"), button:has-text("לדלג לטמפו")').first();
  if (o.written && (await skip.waitFor({ timeout: 8000 }).then(() => true, () => false))) await skip.click();
  await page.locator('[data-land]').first().waitFor({ state: 'attached', timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(400);
  const before = await see(page);
  await run.shot(`${tag}-1-before`);
  run.log(`${tag} before ${JSON.stringify(before)}`);
  // (the keyboard at a tap, and away again)
  if (before.btn === 'show') {
    const later = page.locator('[data-lat-skip]');
    if (await later.count()) await later.first().click();
    await page.locator('[data-impro-keys-btn="show"]').click();
    await page.waitForTimeout(500);
    const open = await see(page);
    await run.shot(`${tag}-keyboard`);
    if (!open.keys || open.btn !== 'hide') run.fault(`${tag}: "Show the keyboard" did not open it`);
    if (open.scroll > 0) run.fault(`${tag}: with the keyboard open the ready screen scrolls ${open.scroll} px`);
    await page.locator('[data-impro-keys-btn="hide"]').click();
  }
  const driving = run.drive({ takes: 1, ms: 4 * 60_000, plan: () => (o.broken ? { how: 'broken', share: 0.95 } : { how: 'clean' }) });
  let during: Seen | null = null;
  if (await atBeat(page, o.beat)) {
    during = await see(page);
    const over = await page.evaluate(() => {
      const l = document.querySelector('.k-take-line'), v = document.querySelector('.take-staff .score-view');
      return l && v ? Math.round(Math.max(...[...l.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom)) - v.getBoundingClientRect().top) : 0;
    });
    if (over > 1) run.fault(`${tag}: the sheet covers ${over} px of the take's line`);
    await run.shot(`${tag}-2-during`, { during: true });
    run.log(`${tag} during ${JSON.stringify(during)}`);
  } else run.script.push(`${tag}: no beat ${o.beat} came`);
  const stop = await driving;
  await page.waitForTimeout(250);
  const after = await see(page);
  await run.shot(`${tag}-3-after`);
  run.log(`${tag} after ${JSON.stringify(after)}`);
  if (stop.why !== 'takes') run.fault(`${tag}: the take did not come (${stop.why})`);
  if (!before.land.length) run.fault(`${tag}: no note to land on is marked before the take`);
  if (!during) return;
  if (during.marks || during.land.some((x) => x.state === 'hit' || x.state === 'missed')) run.fault(`${tag}: a landing is coloured while the take runs`);
  if (!o.written && during.colours.length) run.fault(`${tag}: green or red on the staff while the take runs (${during.colours.join(', ')})`);
  if (during.land.filter((x) => x.state === 'next').length > 1) run.fault(`${tag}: more than one coming patch`);
  // (the same page: a patch still to come stands where it stood, and the staff where it stood when the strip comes)
  for (const b of after.land.filter((x) => x.state !== 'hit')) {
    const was = during.land.find((x) => x.beat === b.beat);
    if (was && Math.abs(was.x - b.x) > 1) run.fault(`${tag}: the patch of beat ${b.beat} moved ${b.x - was.x} px`);
  }
  if (after.land.some((x) => during!.land.some((y) => y.beat === x.beat)) && Math.abs(after.staff - during.staff) > (o.written ? 4 : 1)) run.fault(`${tag}: the staff moved ${after.staff - during.staff} px when the take ended`);
  if (o.broken && !after.land.some((x) => x.state === 'missed')) run.script.push(`${tag}: no landing was missed: the scenario no longer shows what it is for`);
  if (!after.marks) run.fault(`${tag}: no landing is marked after the take`);
}

const ONES: [string, string, string, string | undefined, { beat: number; written?: boolean; broken?: boolean }][] = [
  ['chord', 'k-istage', 'k-istage-11', 'F♯|G♭', { beat: 11.5 }],
  ['third-blues', 'k-istage', 'k-istage-15', 'C', { beat: 13.5 }],
  ['two-a-bar', 'k-istage', 'k-istage-28', 'B♭', { beat: 7.4 }],
  ['missed', 'k-istage', 'k-istage-11', 'E♭|D♯', { beat: 11.5, broken: true }],
  ['switch', 'k-switch', 'k-switch-2', 'C', { beat: 10.4, written: true }],
];
for (const [tag, family, level, key, o] of ONES)
  test(`landing patches: ${tag}`, async ({ page }) => {
    const run = await open(page, `landing-${tag}-${LANG}`);
    await jazzLearner(page);
    await openStep(page, family, level, key);
    await play(run, page, tag, o);
    await run.finish();
  });
