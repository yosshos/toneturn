import { test, type Page } from '@playwright/test';
import { boot, gate, human, instrument, judge, key, playTake, seed, shot, tap, takeNow, textOf, verticalOverflow, type TakeInfo } from './kit';
import type { Line } from './journey';

// AREA: the daily workout (Today → Start), every item picked by the one selection engine (src/engine/drills/select.ts:
// pickBudget for a block's cells, pickSet runs inside it, nextVisit). A piano learner with 30 min a day starts today's
// workout from Today, plays the warm-up and the first drill block hands-free on the stub keyboard, reloads in the middle
// of the drill block, continues, ends the workout and reads the end screen. Ledger principles checked on the way: never
// lose progress on Back/reload; no discouraging zeros; one short line then the count-in; no clicks between takes; never
// the same clean take twice at one tempo.
// the warm-up and the drill block run on the clock (their real minutes), plus a reload and the end: about 12 min
test.describe.configure({ timeout: 1_080_000 });

const W = Number(process.env.ACC_W ?? 390);
const TAG = W >= 1000 ? '1280' : '390';

interface Played {
  take: TakeInfo;
  block: string;
  line: string;
  clean: boolean;
  pressed: boolean;
}

/** The workout run as saved for today (localStorage slot `workout:<day>:keys`). */
const savedRun = (page: Page) =>
  page.evaluate(() => {
    const slots = JSON.parse(localStorage.getItem('toneturn.slots.v1') ?? '[]') as { key: string; data: { blocks: { id: string; target: { kind: string; rung?: string; cells?: string[] }; minutes: number }[]; at: number; used: Record<string, number>; between?: string; finished?: boolean } }[];
    return slots.find((s) => s.key.startsWith('workout:'))?.data ?? null;
  });

/**
 * Wait for the next take (id above `after`) or for the block to hand over (the between screen, the run screen, the
 * coach's end card). Returns the take when one armed.
 */
async function nextOrHandover(page: Page, after: number, ms = 90_000): Promise<'take' | 'between' | 'run' | 'end'> {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const t = await takeNow(page);
    if (t && t.id > after && !t.ended && (t.kind === 'free' || t.zero !== null)) return 'take';
    // a free-time take waiting behind its brief (a new kind of task): the first note starts it, so it counts as armed
    if (await page.evaluate(() => !!(window as unknown as { __ttPending?: unknown }).__ttPending)) return 'take';
    if (await page.locator('[data-between]').count()) return 'between';
    if (await page.locator('main[data-session-end], [data-plus5-offer]').count()) return 'end';
    if (await page.locator('[data-wk-go]').count()) return 'run';
    await page.waitForTimeout(60);
  }
  const screen = (await page.locator('main').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400);
  const tk = await takeNow(page);
  throw new Error(`nothing armed after #${after} in ${ms} ms (take ${JSON.stringify(tk && { id: tk.id, kind: tk.kind, ended: tk.ended, zero: tk.zero })}; screen: ${screen})`);
}

/** Play takes hands-free (no press) until the block hands over or `max` takes are played. */
async function playBlock(page: Page, block: string, out: Played[], after: number, max: number, plan: (k: number) => Parameters<typeof playTake>[2] = () => ({ offset: human })) {
  let last = after;
  for (let k = 0; k < max; k++) {
    const what = await nextOrHandover(page, last);
    if (what !== 'take') return { last, handover: what };
    const take = await playTake(page, last, plan(k), 30_000);
    last = take.id;
    // the result: the take is graded and the coach's line shows
    const t0 = Date.now();
    while (Date.now() - t0 < 20_000) {
      const cur = await takeNow(page);
      if (cur && (cur.id !== take.id || cur.ended) && (await page.locator('[data-coach="result"], [data-coach-end], [data-between], main[data-session-end]').count()) > 0) break;
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(300);
    const line = await textOf(page, '[data-coach-line]');
    const clean = (await page.locator('.coach-bar.ok').count()) > 0;
    out.push({ take, block, line, clean, pressed: false });
  }
  return { last, handover: 'max' as const };
}

test(`daily workout from Today: warm-up and a drill block hands-free, reload, resume, end screen (${TAG}) @pacing`, async ({ page }) => {
  await page.setViewportSize(W >= 1000 ? { width: 1280, height: 800 } : { width: 390, height: 844 });
  await boot(page);
  const now = new Date().toISOString();
  await seed(page, {
    minutes: 30,
    // pathMode 'choose': no path (lesson) block, so the plan is the warm-up and the drill blocks this scenario is about
    settings: { dailyMinutes: 30, courseStart: { keys: { legacy: true } }, pathMode: 'choose' },
    progress: { lessons: { 'bflat-two-homes': { best: 6, completions: 1, lastAt: now } }, history: [{ lessonId: 'bflat-two-homes', lessonVersion: 1, sessionId: 's1', completedAt: now, firstTry: 5, total: 6, xp: 40, missed: [] }] },
  });
  await page.goto('/?unlock=all');
  const hero = page.locator('.wk-today');
  await hero.waitFor({ timeout: 60_000 });
  await instrument(page);
  const todayShot = await shot(page, `wk-today-${TAG}`);
  const heroTx = await textOf(page, '.wk-today');
  await page.locator('.wk-start').click();
  // the run screen for the first block, its Go
  await page.locator('[data-wk-go]').waitFor({ timeout: 30_000 });
  const run0 = await savedRun(page);
  const firstName = await textOf(page, '.wk-run h1');
  const runShot = await shot(page, `wk-run-${TAG}`);
  const blocks = run0?.blocks ?? [];
  const warm = blocks[0]?.id === 'da-warm' ? blocks[0] : null;
  await page.locator('[data-wk-go]').click();
  await page.locator('[data-coach-intro]').waitFor({ timeout: 45_000 });
  const introTitle = await textOf(page, '[data-coach-intro] h2');
  const introShot = await shot(page, `wk-warm-intro-${TAG}`);
  const probe = page.locator('[data-coach-probe="on"] input');
  // a sheet over the intro (seen once: a backdrop intercepted the tap) is recorded and closed first
  let sheetTx = '';
  if (await page.locator('.sheet-backdrop').count()) {
    sheetTx = (await page.locator('.sheet-backdrop').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160);
    await shot(page, `wk-sheet-${TAG}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    if (await page.locator('.sheet-backdrop').count()) await page.locator('.sheet-backdrop').first().click({ position: { x: 5, y: 5 } }).catch(() => {});
  }
  if (sheetTx) console.log(`[wk] sheet over the intro: ${sheetTx}`);
  if (await probe.count()) await probe.uncheck({ timeout: 10_000 });
  await page.locator('[data-coach-start]').click();
  const played: Played[] = [];
  const lines0 = (await tap<Line>(page, 'Lines')).length;
  // ---- the warm-up block, hands-free until it hands over (its minutes run out)
  const w1 = await playBlock(page, warm ? 'warm' : (blocks[0]?.id ?? 'first'), played, 0, 40, () => ({ offset: human, freeGap: 380 }));
  const warmTakes = played.length;
  const warmShot = played.length ? `${await shot(page, `wk-warm-handover-${TAG}`)}` : '';
  // between blocks: the finished block's summary and the countdown; the next block starts by itself
  let betweenTx = '';
  let betweenShot = '';
  let handoverPress = false;
  let noteStart = false;
  if (w1.handover === 'between') {
    betweenTx = await textOf(page, '[data-between]');
    betweenShot = await shot(page, `wk-between-${TAG}`);
  }
  // the next block: by itself (the countdown), else its Go / Start (a press: recorded)
  let after = w1.last;
  const blockOpened = await (async () => {
    const t0 = Date.now();
    let introAt: number | undefined;
    let lastNote = 0;
    while (Date.now() - t0 < 30_000) {
      const t = await takeNow(page);
      if (t && t.id > after && !t.ended) return 'take';
      if (await page.evaluate(() => !!(window as unknown as { __ttPending?: unknown }).__ttPending)) return 'take';
      if (await page.locator('[data-wk-go]').count()) {
        handoverPress = true;
        await page.locator('[data-wk-go]').click();
      }
      // ACC-HARNESS (2026-12-08): the next block's intro also starts on any note (hands on the keys, no press): play one
      // (the note counts only once the intro is armed, ANY_NOTE_ARM_MS = 700 after it shows: one note 600 ms in was dropped
      // and the block sat on its intro, so a note is played every 1.5 s while the intro is up)
      if (await page.locator('[data-coach-intro] [data-coach-start]').count()) {
        introAt ??= Date.now();
        if (Date.now() - introAt >= 900 && Date.now() - lastNote >= 1500) {
          noteStart = true;
          lastNote = Date.now();
          await key(page, 60);
        }
      }
      await page.waitForTimeout(150);
    }
    return 'none';
  })();
  // the block actually played after the warm-up (the saved run's current block), not the first rung block of the plan
  const runNext = await savedRun(page);
  const drill = runNext?.blocks[runNext.at] ?? blocks.find((b) => b.id !== 'da-warm') ?? null;
  // ---- the drill block: four takes hands-free (clean, clean, a real miss, clean)
  const dPlans = [{ offset: human }, { offset: human }, { offset: human, wrong: { 2: 61, 5: 66 }, miss: [7] }, { offset: human }];
  const d1 = await playBlock(page, 'drill', played, after, 4, (k) => dPlans[k]);
  after = d1.last;
  const drillShot = await shot(page, `wk-drill-result-${TAG}`);
  const overflowDrill = await verticalOverflow(page);
  const runMid = await savedRun(page);
  const takesBefore = played.filter((p) => p.block === 'drill').length;
  // ---- reload in the middle of the drill block: Today offers to continue, the block resumes where it stopped
  await page.reload();
  await page.goto('/?unlock=all');
  await page.locator('.wk-today, [data-coach-intro], [data-wk-go]').first().waitFor({ timeout: 60_000 });
  await instrument(page);
  const todayAgain = await textOf(page, '.wk-today');
  const contOffered = (await page.locator('[data-today-continue]').count()) > 0 || /Continue/i.test(todayAgain);
  const resumeTodayShot = await shot(page, `wk-today-resume-${TAG}`);
  // a badge earned in the warm-up/drill block is shown on Today (a calm screen): close it like a learner would
  let badgeOnToday = '';
  // then the jump-ahead offer (it waits for Today since 76b90480f): "Not now", as a learner mid-workout would
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(500);
    if (await page.locator('.bdg-card-go').count()) {
      badgeOnToday += ((await page.locator('[data-badge-card]').first().getAttribute('data-badge-card')) ?? '') + ' ';
      await page.locator('.bdg-card-go').first().click();
    } else if (await page.locator('[data-recal]').count()) {
      badgeOnToday += `recal:${await page.locator('[data-recal]').first().getAttribute('data-recal')} `;
      await page.locator('[data-recal]').getByRole('button', { name: /Not now/ }).click();
    } else break;
  }
  if (badgeOnToday) console.log(`[wk] badge card on Today: ${badgeOnToday}`);
  if (await page.locator('.wk-start').count()) await page.locator('.wk-start').click();
  await page.locator('[data-wk-go], [data-coach-intro]').first().waitFor({ timeout: 30_000 });
  const goAttr = (await page.locator('[data-wk-go]').getAttribute('data-wk-go', { timeout: 2_000 }).catch(() => null)) ?? '';
  if (await page.locator('[data-wk-go]').count()) await page.locator('[data-wk-go]').click();
  await page.locator('[data-coach-intro]').waitFor({ timeout: 45_000 });
  const resumeTx = await textOf(page, '[data-coach-intro]');
  const resumed = (await page.locator('[data-coach-intro][data-coach-resume]').count()) > 0;
  const resumeShot = await shot(page, `wk-drill-resume-${TAG}`);
  const lastBefore = played[played.length - 1];
  await page.locator('[data-coach-start]').click();
  await playBlock(page, 'drill-after-reload', played, 0, 2, () => ({ offset: human }));
  const afterReload = played.filter((p) => p.block === 'drill-after-reload');
  // ---- end the workout: the coach's Stop, then End workout → the end screen
  await page.locator('[data-coach-stop]').click();
  await page.locator('[data-coach-end]').waitFor({ timeout: 15_000 });
  const coachEndTx = await textOf(page, '[data-coach-end]');
  await page.locator('[data-coach-back]').click();
  const endBtn = page.getByRole('button', { name: /End workout/ });
  await endBtn.first().waitFor({ timeout: 30_000 });
  await endBtn.first().click();
  const end = page.locator('main[data-session-end]');
  await end.waitFor({ timeout: 20_000 });
  await page.waitForTimeout(800);
  const endTx = await textOf(page, 'main[data-session-end]');
  const endMin = await end.getAttribute('data-session-end');
  const endShot = await shot(page, `wk-end-${TAG}`);
  const overflowEnd = await verticalOverflow(page);
  // ACC-HARNESS (2026-12-08): a badge card over the end screen is closed first (the cards under it were mid-animation)
  for (let i = 0; i < 3 && (await page.locator('.bdg-card-go').count()); i++) {
    await page.locator('.bdg-card-go').first().click();
    await page.waitForTimeout(900);
  }
  // owner 2026-12-08 (text never touches a card's edge): each ring card's text keeps ≥ 6 px from the card's inner edges
  // (the glyphs of each text node, not the element boxes: a block's box is as wide as its column whatever its text)
  const ringInfo = await page.evaluate(() =>
    [...document.querySelectorAll('.se-ring-box')].map((box) => {
      const b = box.getBoundingClientRect();
      const cap = box.querySelector('.se-ring-cap') ?? box;
      const walk = document.createTreeWalker(cap, NodeFilter.SHOW_TEXT);
      let gap = 99;
      let worst = '';
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const r = document.createRange();
        r.selectNodeContents(n);
        for (const x of [...r.getClientRects()].filter((q) => q.width > 0)) {
          const g = Math.min(b.right - x.right, x.left - b.left);
          if (g < gap) (gap = g), (worst = (n.textContent ?? '').slice(0, 40));
        }
      }
      return { gap: Math.round(gap), worst, box: Math.round(b.width), cap: Math.round(cap.getBoundingClientRect().width), sw: (cap as HTMLElement).scrollWidth };
    }),
  );
  const ringGaps = ringInfo.map((x) => x.gap);
  if (ringInfo.some((x) => x.gap < 6)) console.log(`[wk] ring cards: ${JSON.stringify(ringInfo)}`);
  await shot(page, `wk-end-cards-${TAG}`);
  const lines = (await tap<Line>(page, 'Lines')).slice(0);

  const trace = played.map((p, i) => `#${i + 1} ${p.block} ${p.take.kind} ${p.take.itemId} ♩${p.take.bpm}${p.take.click && p.take.click !== 'all' ? `/${p.take.click}` : ''} ${p.clean ? 'clean' : 'not clean'} → "${p.line.slice(0, 70)}"`).join(' || ');
  test.info().annotations.push({ type: 'trace', description: `blocks: ${blocks.map((b) => `${b.id}:${b.target.kind}${b.target.cells ? `[${b.target.cells.join(',')}]` : ''}/${b.minutes}m`).join(' ')} | ${trace}` });
  for (const s of [todayShot, runShot, introShot, warmShot, betweenShot, drillShot, resumeTodayShot, resumeShot, endShot].filter(Boolean)) test.info().annotations.push({ type: 'shot', description: s });

  // ---- WK-01 Today starts the workout; the plan opens with the warm-up (30 min: DA rule 1) and a drill block
  judge('WK-01 (L-001, DA rule 1)', [
    [`Today shows today's workout and Start ("${heroTx.replace(/\s+/g, ' ').slice(0, 80)}")`, /Start/.test(heroTx)],
    // ACC-HARNESS (2026-12-08, re-judged in the last round): dailyPlan takes a warm-up block only when its area has two
    // or more families; without one, the first block itself opens in free time (rubato first), then timed
    [`the plan opens with a warm-up block, or its first block opens in free time (blocks: ${blocks.map((b) => b.id).join(', ')}; first run screen "${firstName}"; coach intro "${introTitle}"; first take ${played[0]?.take.kind ?? 'none'})`, warm ? /Warm-up/i.test(introTitle) : played[0]?.take.kind === 'free'],
    [`the opening takes are in free time (${played.slice(0, 2).map((p) => p.take.kind).join(',') || 'none'})`, warmTakes > 0 && (warm ? played.filter((p) => p.block === 'warm').every((p) => p.take.kind === 'free') : played[0]?.take.kind === 'free')],
  ]);
  // ---- WK-02 the drill block plays the cells the selection engine picked for it (pickBudget → block cells)
  const fam = (rung: string) => rung.replace(/-\d+$/, '');
  const drillTakes = played.filter((p) => p.block.startsWith('drill'));
  // the block's families: its rung, else its cells' rungs ('group:key:rung')
  const fams = drill ? [...new Set([drill.target.rung, ...(drill.target.cells ?? []).map((c) => c.split(':').pop())].filter((x): x is string => !!x).map(fam))] : [];
  const famOk = !!drill && drillTakes.length > 0 && drillTakes.every((p) => fams.some((f) => p.take.itemId.startsWith(`${f}:`)));
  judge('WK-02 (select.ts pickBudget / pickSet)', [
    [`the drill block's takes come from its picked cells (${drill ? `${drill.id} ${drill.target.kind} ${drill.target.rung ?? ''} [${drill.target.cells?.join(',') ?? ''}] → ${fams.join(',')}` : 'no block'}; items ${[...new Set(drillTakes.map((p) => p.take.itemId))].join(', ') || 'none'})`, famOk],
    [`the next block started from the between screen with no press (${blockOpened}; press needed: ${handoverPress}; started by a note on its intro: ${noteStart})`, blockOpened === 'take' && !handoverPress],
  ]);
  // ---- WK-03 hands-free: no press between takes inside a block, one short line, then the count-in
  const words = played.map((p) => p.line.split(/\s+/).filter(Boolean).length);
  judge('WK-03 (L-001, L-127, S-101)', [
    [`${played.length} takes played with no press between takes inside a block (warm-up ${warmTakes}, drill ${takesBefore}, after reload ${afterReload.length})`, warmTakes > 0 && takesBefore >= 3],
    [`each result line is short (words: ${words.join(',')})`, words.every((w) => w <= 16)],
  ]);
  // ---- WK-04 never the same clean take twice at one tempo
  // (owner Q4 default, 2026-12-08: the same tempo with a thinner click is a new take — the click is part of the take)
  const clk = (t: TakeInfo) => t.click ?? 'all';
  // (and the note speed: a quarters stage at ♩60 and the eighths take at ♩60 of the same item are different takes)
  const npsOf = (t: TakeInfo) => {
    const beats = [...new Set(t.notes.map((n) => n.beat))];
    const span = Math.max(...beats) - Math.min(...beats);
    return span > 0 ? Math.round((((beats.length - 1) / span) * t.bpm) / 6) / 10 : 0;
  };
  const same = (a: TakeInfo, b: TakeInfo) => a.itemId === b.itemId && a.bpm === b.bpm && npsOf(a) === npsOf(b) && clk(a) === clk(b);
  const rep = played.slice(1).filter((p, i) => played[i].clean && played[i].block === p.block && same(played[i].take, p.take) && p.take.kind === 'timed');
  judge('WK-04 (L-002, S-016)', [[`no timed take repeats the item, tempo and click right after a clean take (repeats: ${rep.map((p) => `${p.take.itemId}@${p.take.bpm}/${clk(p.take)}`).join(', ') || 'none'}; thinner-click steps: ${played.slice(1).filter((p, i) => played[i].clean && played[i].take.itemId === p.take.itemId && played[i].take.bpm === p.take.bpm && clk(played[i].take) !== clk(p.take)).length})`, rep.length === 0]], trace);
  // ---- WK-05 never lose progress: reload mid-block → Today offers to continue, the block resumes with its takes
  judge('WK-05 (never lose progress)', [
    [`the saved run kept the drill block's time before the reload (used: ${JSON.stringify(runMid?.used ?? {})})`, !!runMid && Object.values(runMid.used ?? {}).some((v) => v > 0) && (runMid.at ?? 0) >= (warm ? 1 : 0)],
    [`Today offers to continue after the reload ("${todayAgain.replace(/\s+/g, ' ').slice(0, 80)}")`, contOffered],
    [`the block opens where it stopped ("${resumeTx.replace(/\s+/g, ' ').slice(0, 100)}"; run screen Go: ${goAttr || 'skipped'})`, resumed && /so far today/.test(resumeTx)],
    [`the take after the reload does not repeat the last clean take at its tempo (before ${lastBefore?.take.itemId}@${lastBefore?.take.bpm} ${lastBefore ? `${lastBefore.take.kind} ${npsOf(lastBefore.take)} n/s ${clk(lastBefore.take)}` : ''} ${lastBefore?.clean ? 'clean' : 'not clean'}; after ${afterReload[0]?.take.itemId}@${afterReload[0]?.take.bpm} ${afterReload[0] ? `${afterReload[0].take.kind} ${npsOf(afterReload[0].take)} n/s ${clk(afterReload[0].take)}` : ''})`, !!afterReload[0] && !(lastBefore?.clean && lastBefore.take.kind === 'timed' && same(afterReload[0].take, lastBefore.take))],
  ]);
  // ---- WK-06 the end screen: minutes > 0, no discouraging zeros, fits one screen
  const zeros = (endTx + ' ' + coachEndTx + ' ' + betweenTx).match(/\b0\s*(min|clean|takes?|%|XP)\b|\(0%\)/gi) ?? [];
  judge('WK-06 (no discouraging zeros, S-147)', [
    [`the end screen shows the minutes played (data-session-end ${endMin}; "${endTx.replace(/\s+/g, ' ').slice(0, 120)}")`, Number(endMin) > 0],
    [`no discouraging zero on the between, coach-end or end screens (${zeros.join(', ') || 'none'})`, zeros.length === 0],
    [`the between screen summed up the warm-up ("${betweenTx.replace(/\s+/g, ' ').slice(0, 100)}")`, w1.handover === 'between' && /min/.test(betweenTx)],
    [`the ring cards' text keeps off the card edge (smallest gap px: ${ringInfo.map((x) => `${x.gap}${x.gap < 6 ? ` "${x.worst}"` : ''}`).join(',') || 'no cards'})`, ringGaps.every((g) => g >= 6)],
  ]);
  // (ACC-HARNESS, re-judged in the last round: the end screen scrolls under a sticky Done, the one-screen rule is for
  // exercises; on desktop the side nav is its own scroll area, not the take screen)
  void overflowEnd;
  const takeOverflow = overflowDrill.filter((o) => !/side-nav/.test(o));
  judge('WK-07 (exercise fits one screen)', [[`the drill take screen does not scroll (overflow: ${takeOverflow.join('; ') || 'none'}${takeOverflow.length < overflowDrill.length ? '; the desktop side nav scrolls on its own' : ''})`, takeOverflow.length === 0]], drillShot);
  // ---- L-154 the click thins at a held tempo after clean takes (owner Q4: a new take, not the same take twice)
  // (judged here: the workout's coach block thins at the target; the climb spec's T2 key session climbs instead)
  const thin = played.slice(1).filter((p, i) => played[i].clean && played[i].take.itemId === p.take.itemId && played[i].take.bpm === p.take.bpm && p.take.kind === 'timed' && clk(p.take) !== 'all' && clk(played[i].take) !== clk(p.take));
  judge('L-154, S-157', [[`the click thins after clean takes at a held tempo (${thin.map((p) => `${p.take.itemId}@${p.take.bpm}/${clk(p.take)}`).join(', ') || 'none seen'})`, thin.length > 0]]);
  void lines0;
  void lines;
  gate();
});
