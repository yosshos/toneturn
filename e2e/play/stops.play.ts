import { test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { goTo, jazzLearner, LANG, open, openStep, preparedPiece } from './kit';

// docs/SPEC-STOPPED-TAKES.md: a take going badly is paused and taken up again, three times in a row. Twice nothing is said and the
// tempo holds; on the third Pause the paused screen is as before, and Resume shows the result of the three before the next take.
type T = { id: number; zero: number | null; ended: boolean; bpm: number; latencyMs: number; notes: { pitch: number; due: number; dur: number }[] };
type W = Window & { __ttTake?: T; __midiIn: { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) } };
const seen = (page: Page) =>
  page.evaluate(() => {
    const T = (s: string) => ([...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getClientRects().length)?.innerText ?? '').replace(/[⁠⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
    return { result: T('.k-res'), long: document.querySelector('[data-result-line]')?.getBoundingClientRect().height ?? 0, paused: !!document.querySelector('[data-drill-take][data-take-paused], [data-take-paused], [data-piece-paused]'), bpm: (window as unknown as W).__ttTake?.bpm ?? 0, counts: localStorage.getItem('toneturn.stopCounts.v1') };
  });
/** One take: its first `onsets` onsets, the third of them a wrong key, then Pause. The take's tempo. */
async function badTake(page: Page, onsets: number, last: number): Promise<{ id: number; bpm: number }> {
  const until = Date.now() + 90_000;
  for (;;) {
    const go = await page.evaluate((was) => { const t = (window as unknown as W).__ttTake; return !!t && t.id > was && !t.ended && t.zero !== null; }, last);
    if (go) break;
    if (Date.now() > until) throw new Error('no take came');
    for (const sel of ['[data-lat-skip]', '[data-coach-start]', '[data-brief-ready]', '[data-rest-continue]', '[data-drill-play]']) {
      const b = page.locator(sel).first();
      if ((await b.isVisible().catch(() => false)) && !(await page.evaluate((w) => { const t = (window as unknown as W).__ttTake; return !!t && t.id > w && !t.ended; }, last))) {
        await b.click({ timeout: 2000 }).catch(() => {});
        break;
      }
    }
    await page.waitForTimeout(150);
  }
  return page.evaluate(async (n) => {
    const w = window as unknown as W;
    const t = w.__ttTake!;
    const dues = [...new Set(t.notes.map((x) => x.due))].sort((a, b) => a - b).slice(0, n);
    const send = (d: number[], at: number) => w.__midiIn.onmidimessage?.({ data: new Uint8Array(d), timeStamp: at });
    for (const [i, due] of dues.entries()) {
      const at = t.zero! + due + t.latencyMs;
      if (w.__ttTake !== t || t.ended) break;
      await new Promise((r) => setTimeout(r, Math.max(0, at - performance.now())));
      const ps = t.notes.filter((x) => x.due === due).map((x, k) => x.pitch + (i === 2 && k === 0 ? 1 : 0));
      for (const p of ps) send([0x90, p, 74], at);
      setTimeout(() => ps.forEach((p) => send([0x80, p, 0], performance.now())), 180);
    }
    await new Promise((r) => setTimeout(r, 300));
    return { id: t.id, bpm: t.bpm };
  }, onsets);
}

for (const where of ['drill', 'piece'] as const)
  test(`three stopped takes in a row: ${where}`, async ({ page }) => {
    const run = await open(page, `stops-${where}-${LANG}`);
    const id = await jazzLearner(page, { ...(where === 'piece' ? { piece: preparedPiece } : { clean: { level: 'scales-2', key: 0, bpm: 100 } }) });
    if (where === 'piece') await goTo(page, `#/repertoire/score/${encodeURIComponent(id!)}`);
    else await openStep(page, 'scales', 'scales-2', 'C');
    const pause = page.locator(where === 'piece' ? '[data-piece-toggle="running"]' : '[data-drill-pause="running"]').first();
    const resume = page.locator(where === 'piece' ? '[data-piece-toggle="paused"]' : '[data-drill-pause="paused"]').first();
    // (a piece opens with its untimed read-through: played on until its first timed take is behind)
    if (where === 'piece') await run.drive({ until: () => run.rows.some((r) => r.kind === 'timed'), ms: 6 * 60_000 });
    let last = await page.evaluate(() => { const t = (window as unknown as W).__ttTake; return t && !t.ended && t.zero !== null ? t.id : t?.ended ? t.id : (t?.id ?? 1) - 1; });
    // (an item opens a tenth under its best, where the first take that is not clean holds the tempo: the second three lower it)
    const rounds = where === 'drill' ? 2 : 1;
    const all: number[] = [];
    for (let round = 1; round <= rounds; round++) {
      const tempos: number[] = [];
      for (let k = 1; k <= 3; k++) {
        const t = await badTake(page, 6, last);
        last = t.id;
        tempos.push(t.bpm);
        await pause.click();
        await page.waitForTimeout(500);
        const s = await seen(page);
        run.log(`stop ${k} at ${t.bpm}: paused ${s.paused}, result "${s.result}", counts ${s.counts}`);
        if (s.result) run.fault(`the paused screen of stop ${k} shows a result: ${s.result}`);
        if (k === 3) await run.shot('third-pause');
        await resume.click();
      }
      await page.locator('.k-res').first().waitFor({ timeout: 8000 }).catch(() => run.fault('no result came with Resume after the third stop'));
      await page.waitForTimeout(350);
      const s = await seen(page);
      run.log(`the third stop's result: "${s.result}" (its line ${Math.round(s.long)} px high)`);
      if (!/3 stopped tries count as one take|3 ניסיונות שנעצרו נספרים כטייק אחד/.test(s.result)) run.fault(`the result does not say what was counted: "${s.result}"`);
      await run.shot('third-result');
      if (new Set(tempos).size > 1) run.fault(`the tempo moved between the stops: ${tempos.join(', ')}`);
      all.push(tempos[0]);
    }
    const next = await badTake(page, 1, last);
    run.log(`tempos: ${all.join(', ')}, then ${next.bpm}`);
    if (next.bpm >= all[0]) run.fault(`the tempo did not come down: ${all.join(', ')}, then ${next.bpm}`);
    await run.finish();
  });
