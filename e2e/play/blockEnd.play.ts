import { test } from '@playwright/test';
import { goTo, jazzLearner, open, preparedPiece, replan, savedBlocks } from './kit';

// The Repertoire block to the end of its time: once with the time running out inside a take, once between two takes (minutes
// chosen for it, PLAY_BLOCK_MIN overrides). The take that runs is played to its end and gets its line, the workout's line stays
// until then, no other take starts, the next block comes, and the block's minutes are booked. A trace of the screen every
// 100 ms is the evidence.
interface Mark { t: number; clock: string; over: boolean; strip: boolean; take: number; live: boolean; armed: boolean; toast: string; between: string; used: number }
const RUNS: [string, number][] = process.env.PLAY_BLOCK_MIN ? [['given', Number(process.env.PLAY_BLOCK_MIN)]] : [['inside', 1.55], ['between', 2.2]];
for (const [tag, minutes] of RUNS)
  test(`repertoire block to its time-up: ${tag}`, async ({ page }) => {
    const run = await open(page, `blockEnd-${tag}`);
    await jazzLearner(page, { piece: preparedPiece });
    await goTo(page, '#/home');
    await page.locator('.wk-start').first().click({ timeout: 90_000 });
    await page.waitForTimeout(1200);
    const plan = await savedBlocks(page);
    const rep = plan.find((b) => b.target.mode === 'repertoire')!;
    const next = plan.find((b) => b.target.axis === 'technique') ?? plan.find((b) => b !== rep)!;
    await replan(page, [{ ...rep, minutes }, next]);
    await page.evaluate((id) => {
      const w = window as unknown as { __marks: unknown[]; __ttTake?: { id: number; ended: boolean; zero: number | null } };
      w.__marks = [];
      const T = (s: string) => ([...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getClientRects().length)?.innerText ?? '').replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
      setInterval(() => {
        const t = w.__ttTake;
        w.__marks.push({ t: performance.now(), clock: T('.wm-time'), over: !!document.querySelector('[data-wm-time="over"]'), strip: !!document.querySelector('.wm-bar'), take: t?.id ?? 0, live: !!t && !t.ended && t.zero !== null && performance.now() >= t.zero, armed: !!t && !t.ended, toast: T('[data-piece-toast] .k-toast-l'), between: document.querySelector('[data-between]')?.getAttribute('data-between') ?? '', used: Math.round(((JSON.parse(localStorage.getItem('toneturn.slots.v1') ?? '[]') as { key: string; data: { used?: Record<string, number> } }[]).find((x) => x.key.startsWith('workout:'))?.data.used?.[id] ?? 0) / 100) / 10 });
      }, 100);
    }, rep.id);
    // (the page is the same app until the next block's take: the trace lives with it)
    const stop = await run.drive({ until: (l) => !!l.between, ms: 9 * 60_000 });
    await run.shot('handover');
    const used = await page.evaluate(() => (JSON.parse(localStorage.getItem('toneturn.slots.v1') ?? '[]') as { key: string; data: { used: Record<string, number>; items: Record<string, unknown>; between?: string; at: number } }[]).find((x) => x.key.startsWith('workout:'))?.data);
    const m = (await page.evaluate(() => (window as unknown as { __marks: Mark[] }).__marks)) as Mark[];
    const go = m.findIndex((x) => x.clock && !x.over);
    const z = m.findIndex((x) => x.over);
    const h = m.findIndex((x) => !!x.between);
    const sec = (i: number) => ((m[i].t - m[go].t) / 1000).toFixed(1);
    // the clock on the line against the time that passed
    const left = (s: string) => Number(s.split(':')[0]) * 60 + Number(s.split(':')[1]);
    const jumps: string[] = [];
    for (let i = go + 1, j = go; i < (z < 0 ? m.length : z); i++) {
      if (!m[i].clock) continue;
      if (left(m[j].clock) - left(m[i].clock) > 3) jumps.push(`${m[j].clock}→${m[i].clock} at +${sec(i)} s`);
      j = i;
    }
    // the booked time beside the wall clock, at each change of the booking, and every row of the day's credit log
    const book: string[] = [];
    for (let i = go; i < (h < 0 ? m.length : h + 1); i++) if (i === go || m[i].used !== m[i - 1].used) book.push(`+${sec(i)} s: ${m[i].used}${m[i].armed ? '' : ' (between takes)'}`);
    run.log(`booked seconds beside the wall clock: ${book.join('; ')}`);
    const rows = await page.evaluate(async () => {
      const p = await new Promise<{ axisRows?: Record<string, { kind: string }> }>((r) => { const q = indexedDB.open('toneturn', 1); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('progress'); g.onsuccess = () => (q.result.close(), r(g.result)); }; });
      return Object.entries(p.axisRows ?? {}).filter(([, v]) => v.kind === 'dayc').map(([, v]) => JSON.stringify((v as unknown as { day: { log: unknown } }).day.log).slice(0, 2600));
    });
    run.log(`the day's credit log: ${rows.join(' ')}`);
    run.log(`clock jumps: ${jumps.join(', ') || 'none'}`);
    if (z < 0 || h < 0) run.fault(`no ${z < 0 ? 'time-up' : 'hand-over'} (stopped: ${stop.why})`);
    else {
      const at = m[z];
      const ends = m.findIndex((x, i) => i >= z && x.take === at.take && !x.armed);
      const later = m.slice(z, h).filter((x) => x.take > at.take);
      const gone = m.findIndex((x, i) => i >= z && !x.strip);
      const lines = [...new Set(m.slice(z, h).map((x) => x.toast).filter(Boolean))];
      const real = (m[z].t - m[go].t) / 1000;
      run.log(`time-up at +${sec(z)} s of a ${minutes} min block (${Math.round((100 * real) / (minutes * 60))} % of its time), ${at.live ? `inside take ${at.take}` : at.armed ? `in the count-in of take ${at.take}` : `between takes (after take ${at.take})`}; the take ended at +${ends < 0 ? '?' : sec(ends)} s; hand-over at +${sec(h)} s; the line went at ${gone < 0 ? 'never' : `+${sec(gone)} s`}; takes started after time-up: ${new Set(later.map((x) => x.take)).size}; lines seen: ${lines.join(' | ')}`);
      run.log(`booked: ${JSON.stringify(used?.used)} items ${JSON.stringify(used?.items)}; next block ${used?.at}`);
      if (later.length) run.fault('a take started after the block’s time was up');
      if (gone >= 0 && gone < h - 15) run.fault(`the workout’s line went ${((m[h].t - m[gone].t) / 1000).toFixed(1)} s before the hand-over`);
      if (at.armed && !lines.length) run.fault('the last take got no line');
      if (!(used?.used[rep.id] ?? 0)) run.fault('the block was not booked');
      if (real < minutes * 60 * 0.85) run.fault(`the block’s time was up after ${Math.round(real)} s of ${Math.round(minutes * 60)} s`);
    }
    await page.waitForTimeout(1500);
    const last = run.rows[run.rows.length - 1];
    if (last) await run.spoken(last);
    // the next block counts its own time: its booked seconds beside the wall clock over three takes
    const usedOf = () => page.evaluate((id) => ({ t: performance.now(), used: (JSON.parse(localStorage.getItem('toneturn.slots.v1') ?? '[]') as { key: string; data: { used?: Record<string, number> } }[]).find((x) => x.key.startsWith('workout:'))?.data.used?.[id] ?? 0 }), next.id);
    const u: string[] = [];
    let first: { t: number; used: number } | null = null;
    for (let k = 1; k <= 3; k++) {
      const goOn = await run.drive({ takes: 1, ms: 120_000 });
      if (goOn.why !== 'takes') {
        if (k === 1) run.fault(`the next block did not start (${goOn.why})`);
        break;
      }
      const x = await usedOf();
      first ??= x;
      u.push(`${Math.round((x.t - first.t) / 100) / 10} s wall, +${Math.round((x.used - first.used) / 100) / 10} s booked (${Math.round(x.used / 1000)} in all)`);
    }
    run.log(`the next block (${next.id}): ${u.join('; ')}`);
    await run.finish();
  });
