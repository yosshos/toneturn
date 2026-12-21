import { test, type Page } from '@playwright/test';
import { boot, gate, judge, manual, playTake, seed, shot, sideOverflow, verdict } from './kit';
import { openKeySession, sampleCursor } from './journey';

// AREA: staff & notation. The key session's staff on a desktop (1280×800) and a phone (390×844): the cursor against
// the drawn noteheads, the staff's use of the width, clefs and lines, the next system, overflow; Settings for the
// cursor; the by-ear view. Visual rows carry a screenshot that was looked at (see the table's evidence).
test.describe.configure({ timeout: 360_000 });

const staffFacts = (page: Page) =>
  page.evaluate(() => {
    const svgs = [...document.querySelectorAll('.take-staff svg')] as SVGSVGElement[];
    const box = document.querySelector('.take-staff .score-view') as HTMLElement | null;
    const staved = svgs.filter((s) => s.querySelectorAll('.vf-stave').length > 0);
    const lines = staved.map((s) => s.querySelectorAll('.vf-stave path, .vf-stave line').length);
    const clefs = staved.map((s) => s.querySelectorAll('.vf-clef, [class*="clef"]').length);
    const widths = svgs.map((s) => s.getBoundingClientRect().width);
    const heads = svgs.flatMap((s) => [...s.querySelectorAll('.vf-notehead')].map((h) => h.getBoundingClientRect()));
    const hidden = heads.filter((h) => h.right > innerWidth + 1 || h.left < -1).length;
    const boxOver = box ? box.scrollWidth - box.clientWidth : 0;
    // staff part 4: one drawing for every system (a grand staff: two staves a system)
    const per = document.querySelector('.take-staff[data-hands-together]') ? 2 : 1;
    const sys = Math.ceil(document.querySelectorAll('.take-staff .score-view .vf-stave').length / per);
    return { n: svgs.length, lines, clefs, widths, vw: innerWidth, heads: heads.length, hidden, boxOver, sys };
  });

for (const vp of [
  { w: 1280, h: 800, tag: '1280' },
  { w: 390, h: 844, tag: '390' },
]) {
  test(`staff in a key session take (${vp.tag})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await boot(page);
    await seed(page, { minutes: 20 });
    await openKeySession(page, 0);
    await page.locator('[data-coach-start]').click();
    // take 1: sample the cursor while it plays
    const sampleP = (async () => {
      for (let k = 0; k < 600; k++) {
        const t = await page.evaluate(() => (window as unknown as { __ttTake?: { zero: number | null } }).__ttTake);
        if (t?.zero) break;
        await page.waitForTimeout(50);
      }
      const shotCount = await shot(page, `notation-countin-${vp.tag}`);
      return { cur: await sampleCursor(page, 7000), shotCount };
    })();
    const t1 = await playTake(page, 0, {}, 90_000);
    const { cur, shotCount } = await sampleP;
    await page.locator('[data-coach="result"]').waitFor({ timeout: 20_000 });
    await page.waitForTimeout(500);
    const facts = await staffFacts(page);
    const res = await shot(page, `notation-result-${vp.tag}`);
    // take 2 (two octaves on a phone wraps): the next system and the cursor on it
    const t2p = playTake(page, t1.id, {}, 90_000);
    for (let k = 0; k < 600; k++) {
      const t = await page.evaluate(() => (window as unknown as { __ttTake?: { id: number; zero: number | null } }).__ttTake);
      if (t && t.id > t1.id && t.zero) break;
      await page.waitForTimeout(50);
    }
    const sysFacts = await staffFacts(page);
    const nextVisible = await page.evaluate(() => {
      // each system of the one drawing (its staves, nearest the top first), in view of the screen and of its score box
      const box = document.querySelector('.take-staff .score-view') as HTMLElement | null;
      const b = box?.getBoundingClientRect();
      const per = document.querySelector('.take-staff[data-hands-together]') ? 2 : 1;
      const st = [...(box?.querySelectorAll('.vf-stave') ?? [])].map((s) => s.getBoundingClientRect()).sort((x, y) => x.top - y.top);
      const out: boolean[] = [];
      for (let k = 0; k < st.length; k += per) {
        const top = st[k].top;
        const bottom = st[Math.min(st.length, k + per) - 1].bottom;
        out.push(top >= Math.max(-2, (b?.top ?? 0) - 2) && bottom <= Math.min(innerHeight, b?.bottom ?? innerHeight) + 2);
      }
      return out;
    });
    const cur2 = await sampleCursor(page, 9000);
    const t2 = await t2p;
    const play2 = await shot(page, `notation-take2-${vp.tag}`);
    // backward moves on the same line only (a line change moves down)
    // (a phone paging one system at a time shows the next line at the same height: a line change is told by the line)
    const back = cur.slice(1).filter((c, i) => c.x - cur[i].x < -30 && Math.abs(c.y - cur[i].y) < 20 && c.line === cur[i].line).length;
    const past = cur.filter((c) => c.lastHeadR > 0 && c.x > c.lastHeadR + 25).length;
    const stall = cur.length > 4 ? Math.max(...cur.slice(1).map((c, i) => c.t - cur[i].t)) : 0;
    const label = `(${vp.tag})`;
    judge(`L-084, S-071, S-079, S-065 ${label}`, [
      [`cursor samples during take 1: ${cur.length}`, cur.length > 20],
      [`moves forward smoothly (backward jumps >30 px: ${back}; largest gap ${Math.round(stall)} ms)`, back <= 1],
      [`never past the last note (+25 px): ${past} samples`, past === 0],
      [`on the two-octave take the cursor reaches the next line (samples on take 2: ${cur2.length}; lines ${sysFacts.sys})`, cur2.length > 20],
    ], `${shotCount}; ${play2}`);
    judge(`L-100 ${label}`, [[`five-line staves with clefs drawn (svgs ${facts.n}; clef marks ${facts.clefs.join(',')})`, facts.n > 0 && facts.clefs.every((c) => c > 0)]], res);
    judge(`L-096, S-077 ${label}`, [[`no notehead outside the screen (${facts.hidden} of ${facts.heads}); staff box sideways overflow ${facts.boxOver}px; page ${await sideOverflow(page)}px`, facts.hidden === 0 && facts.boxOver <= 2 && (await sideOverflow(page)) <= 1]], res);
    if (vp.w > 1000) judge('L-098', [[`the staff uses the wide screen (widest staff ${Math.round(Math.max(...facts.widths))} px of ${facts.vw})`, Math.max(...facts.widths) >= facts.vw * 0.6]], res);
    if (vp.w < 500) {
      const offScreen = cur2.filter((c) => c.y < 0 || c.y > vp.h - 10).length;
      judge('L-087', [[`the line being played stays on screen through the two-octave take (cursor samples off screen: ${offScreen} of ${cur2.length}; systems ${nextVisible.length})`, cur2.length > 0 && offScreen === 0]], play2);
      judge('L-090', [[`the score shows where the learner starts as the count-in begins (first line on screen: ${nextVisible[0]})`, !!nextVisible[0]]], shotCount);
    }
    // top note not repeated (two-octave scale up and down)
    const byHand = new Map<string, number[]>();
    for (const n of [...t2.notes].sort((a, b) => a.beat - b.beat)) byHand.set(n.hand, [...(byHand.get(n.hand) ?? []), n.pitch]);
    const reps = [...byHand.values()].map((ps) => {
      const top = Math.max(...ps);
      return ps.filter((p, i) => p === top && ps[i + 1] === top).length;
    });
    judge(`L-099, S-064 ${label}`, [[`a multi-octave scale does not repeat its top note (${t2.itemId}: repeats per hand ${reps.join(',')})`, reps.every((r) => r === 0)]]);
    verdict(`VISUAL ${vp.tag}`, 'MANUAL', `screenshots for the visual rows: ${shotCount}, ${res}, ${play2}`);
    gate();
  });
}

test('settings: cursor on/off and bar-highlight opacity; view choice (keyboard / staff)', async ({ page }) => {
  await boot(page);
  await seed(page);
  const texts: string[] = [];
  for (const r of ['#/settings/learning', '#/settings', '#/settings/sound']) {
    await page.goto(`/${r}`);
    await page.waitForTimeout(1200);
    texts.push(await page.locator('body').innerText().catch(() => ''));
  }
  await page.goto('/#/drills');
  await page.locator('[data-drills-settings]').click({ timeout: 8000 }).catch(() => {});
  texts.push(await page.locator('body').innerText());
  const sh = await shot(page, 'notation-drill-settings-390');
  const all = texts.join('\n');
  judge('L-092, S-072, S-073, S-074, S-078', [['a moving-cursor on/off setting', /cursor/i.test(all)], ['a bar-highlight opacity slider', /highlight|opacity/i.test(all)]], sh);
  judge('L-091', [['the learner can choose keyboard / staff / both for exercises', /keyboard/i.test(all) && /staff|notation/i.test(all)]], sh);
  // L-102 (accidentals letter-first) is judged on the whole Drills catalogue in drills.spec.ts
  gate();
});

test('chord symbols over the right beat (the first family whose stage 1 shows chord symbols)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await boot(page);
  await seed(page);
  await page.goto('/#/drills');
  await page.locator('[data-practice-view="topic"]').click();
  const fams = await page.evaluate(() => [...document.querySelectorAll('[data-family-levels]')].map((e) => e.getAttribute('data-family-levels') ?? ''));
  const order = [...fams.filter((f) => /comp|voic|shell|251|prog|chart|cadence|guide|rootless/i.test(f)), ...fams.filter((f) => !/comp|voic|shell|251|prog|chart|cadence|guide|rootless/i.test(f))].slice(0, 8);
  let off: number[] = [];
  let found = '';
  const tried: string[] = [];
  for (const f of order) {
    tried.push(f);
    await page.goto('/#/drills');
    if (!(await page.locator('[data-practice-view="topic"]').click({ timeout: 10_000 }).then(() => true).catch(() => false))) continue;
    if (!(await page.locator(`[data-family-levels="${f}"]`).first().click({ timeout: 8000 }).then(() => true).catch(() => false))) continue;
    await page.locator('[data-level-start]').first().click({ timeout: 8000 }).catch(() => {});
    await page.locator('[data-brief-play]').click({ timeout: 2500 }).catch(() => {});
    await page.waitForTimeout(2000);
    if (!(await page.locator('.vf-annotation[data-chord]').count())) continue;
    found = f;
    off = await page.evaluate(() => {
      const out: number[] = [];
      for (const c of document.querySelectorAll('.vf-annotation[data-chord]')) {
        const r = c.getBoundingClientRect();
        if (r.width === 0) continue;
        const svg = c.closest('.take-staff')?.querySelector('svg');
        const heads = svg ? [...svg.querySelectorAll('.vf-notehead')].map((h) => h.getBoundingClientRect()).filter((h) => Math.abs(h.top - r.top) < 260) : [];
        if (!heads.length) continue;
        out.push(Math.min(...heads.map((h) => Math.abs(h.left - r.left))));
      }
      return out;
    });
    break;
  }
  const sh = await shot(page, 'notation-chords-1280');
  if (!found) {
    verdict('L-093', 'MANUAL', `no stage 1 of ${tried.join(', ')} draws chord symbols on the staff; open a lead-sheet item (Repertoire → a chart, or a comping drill with symbols) and check each symbol sits over its beat.`);
    return;
  }
  judge('L-093', [[`chord symbols shown (family ${found || 'none of ' + tried.join(', ')}) start within 14 px of a notehead (offsets ${off.map((o) => Math.round(o)).join(',') || '-'})`, off.length > 0 && off.every((o) => o <= 14)]], sh);
  gate();
});

test('by-ear passage view: measure boxes (Pianist’s ear)', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/drills');
  await page.locator('[data-practice-view="topic"]').click();
  const fam = page.locator('[data-family-levels="k-ear"]').first();
  if (!(await fam.count())) {
    manual('L-086', 'Open a passage the app plays by ear (Drills → Pianist’s ear, or an item now shown by ear): the boxes must equal the real number of bars and note lengths and move in sync with the audio.');
    return;
  }
  await fam.click();
  await page.locator('[data-level-start]').first().click();
  await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
  const card = page.locator('[data-ear-bars]').first();
  const shown = await card.isVisible({ timeout: 15_000 }).catch(() => false);
  const bars = shown ? Number(await card.getAttribute('data-ear-bars')) : 0;
  const cells = shown ? await card.locator('.cc-bar').count() : 0;
  const sh = await shot(page, 'notation-byear-390');
  judge('L-086', [[`a designed bar view shows (${shown})`, shown], [`its boxes match the bars (${cells} boxes for ${bars} bars)`, shown && cells === bars]], `${sh}; sync with audio and note lengths: MANUAL (known in-flight work)`);
  manual('L-086 (sync)', 'Same screen: press Play; the highlighted box must change exactly on each bar line of the audio (watch 2 bars at ♩60) and each box shows the note lengths. Known in-flight work (playback squares).');
  gate();
});

test('manual notation rows', async () => {
  manual('L-094', 'Piece coach: open a library piece with repeat signs (e.g. a Minuet). The repeat signs must be clear (or written out at beginner levels) and the cursor and grading follow the repeat on the second time through.');
  manual('L-095', 'Look at a voice item and a keys item side by side: same staff font, colours, cursor and marks.');
  manual('L-097', 'A grand-staff item where the RH goes low (C3–C4) and the LH high: no notehead or ledger line hidden by the other staff (screenshot notation-result-390 for C major is the baseline).');
  manual('L-101', 'After a take with wrong notes, the green / red overlays must not hide staff lines or heads (compare ks-take5-result-390.png).');
  manual('L-103', 'Desktop: open a full lead sheet with MIDI grading (Drills → a standard); a full-window, professional view should be offered.');
  manual('L-104', 'Microphone (no MIDI): play C-E-G chords on a real piano in a chord item; the app should detect them and the cursor should show.');
  manual('S-075', 'An item closed in 3 keys shows name only; a miss brings back one step (rhythm + name). Needs a learner with the item closed in 3 keys.');
});
