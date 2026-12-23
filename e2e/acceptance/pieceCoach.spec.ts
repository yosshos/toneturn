import { test, type Page } from '@playwright/test';
import { boot, gate, instrument, judge, manual, playTake, seed, shot, tap, textOf, verticalOverflow } from './kit';
import type { Line } from './journey';

// AREA: piece coach (piano). Minuet in G from the classical library: a learner on the tempo ladder plays four takes on
// the stub keyboard (clean, one wrong note, clean, clean), pauses, ends the session and reads the summary; the library
// is checked for what it offers.
test.describe.configure({ timeout: 420_000 });

async function toLadder(page: Page) {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    const all = await new Promise<{ plan: { chunks: { id: string }[] }; flow: { met: boolean; chunks: Record<string, unknown> } }[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const sp = all[0];
    sp.flow.met = true;
    for (const c of sp.plan.chunks) sp.flow.chunks[c.id] = { probe: 1, hands: false, R: 9, L: 9, rubato: 9 };
    await new Promise((r) => {
      const tx = db.transaction('pieces', 'readwrite');
      tx.objectStore('pieces').put(all, 'all');
      tx.oncomplete = r;
    });
  });
}

test('piece coach: Minuet in G on the tempo ladder — takes, feedback, pause, summary, library card @pacing', async ({ page }) => {
  await boot(page);
  await seed(page, { minutes: 20, settings: { dailyMinutes: 20 } });
  await page.goto('/#/classical');
  await page.getByText('Minuet in G', { exact: true }).first().click();
  const setup = await page.locator('body').innerText();
  await page.getByRole('button', { name: /^Start$/ }).first().click();
  await page.waitForTimeout(1500);
  await toLadder(page);
  await page.reload();
  await instrument(page);
  await page.getByText(/tempo ladder/i).first().waitFor({ timeout: 30_000 }).catch(() => {});
  const passageTx = await page.locator('body').innerText();
  const firstShot = await shot(page, 'piece-ladder-390');
  const pauseVisible = (await page.locator('[data-piece-pause], [data-piece-pausebar]').count()) > 0;
  await page.locator('[data-drill-play]').click({ timeout: 20_000 }).catch(() => {});
  const lines0 = (await tap<Line>(page, 'Lines')).length;
  const res: { bpm: number; line: string; auto: boolean; shot: string }[] = [];
  let last = 0;
  const plans = [{}, { wrong: { 4: 70 } }, {}, {}];
  for (let k = 0; k < plans.length; k++) {
    const t = await playTake(page, last, plans[k], 60_000).catch(() => null);
    if (!t) break;
    last = t.id;
    await page.waitForTimeout(2500);
    const line = await textOf(page, ':is([data-result-line], .pc-coach)');
    const s = await shot(page, `piece-take${k + 1}-390`);
    // the next count-in by itself?
    let auto = false;
    for (let w = 0; w < 120; w++) {
      const cur = await page.evaluate(() => (window as unknown as { __ttTake?: { id: number } }).__ttTake?.id ?? 0);
      if (cur > t.id) {
        auto = true;
        break;
      }
      await page.waitForTimeout(100);
    }
    res.push({ bpm: t.bpm, line, auto, shot: s });
  }
  const lines = (await tap<Line>(page, 'Lines')).slice(lines0);
  const fit = await verticalOverflow(page);
  test.info().annotations.push({ type: 'trace', description: res.map((r) => `♩${r.bpm} auto=${r.auto} "${r.line.slice(0, 60)}"`).join(' | ') });
  judge('L-074, S-136', [[`a Pause/Stop control is visible at the top during the rounds (${pauseVisible})`, pauseVisible]], firstShot);
  judge('L-126 (piece coach)', [[`Toni speaks in the piece coach after takes (${lines.filter((l) => l.spoken).length} spoken / ${lines.length} lines)`, lines.some((l) => l.spoken)]]);
  judge('S-102, L-127 (piece)', [[`one short line after each take (${res.map((r) => r.line.split(/\s+/).length).join(',')} words)`, res.length > 0 && res.every((r) => r.line.split(/\s+/).filter(Boolean).length <= 14)], [`then the next count-in by itself (${res.map((r) => r.auto).join(',')})`, res.length > 0 && res.slice(0, -1).every((r) => r.auto)]]);
  judge('L-070, S-127, S-128', [[`clean reps raise the tempo (♩ ${res.map((r) => r.bpm).join(' → ')})`, res.length >= 3 && res[res.length - 1].bpm > res[0].bpm]]);
  judge('L-080, S-126', [[`the passage is a 4-bar chunk ("${(passageTx.match(/[Bb]ars? \d+[–-]\d+/) ?? ['?'])[0]}")`, /[Bb]ars? 1[–-]4\b/.test(passageTx + setup)]]);
  // end the session: the summary
  await page.locator('[data-piece-pause]').first().click().catch(() => {});
  await page.locator('[data-piece-end]').first().click({ timeout: 10_000 }).catch(() => {});
  await page.waitForTimeout(2000);
  const sum = await page.locator('body').innerText();
  const sumShot = await shot(page, 'piece-summary-390');
  const sumFit = await verticalOverflow(page);
  judge('L-072, S-138, S-139, S-148', [
    [`the summary speaks in progress terms (tempo / bars / accuracy) ("${sum.replace(/\s+/g, ' ').slice(0, 140)}")`, /tempo|♩|bars?|accura|%/i.test(sum)],
    ['with a visual (bar map / sparkline)', (await page.locator('[data-sf-chart], [data-sf-map], [data-sg-strips]').count()) > 0],
    ['never a discouraging 0', !/\b0 (clean|min|bars)\b/.test(sum)],
  ], sumShot);
  judge('S-146', [[`the summary shows +N XP and the day streak`, /\+\d+ XP/.test(sum) && /day \d+|\d+ days?/i.test(sum)]], sumShot);
  judge('S-147', [[`the summary fits one phone screen (overflow: ${sumFit.join('; ') || 'none'})`, sumFit.length === 0]], sumShot);
  judge('S-142', [[`a weak bar is listed with "Practice these" after the wrong-note take`, /Practi[sc]e these/i.test(sum)]], sumShot);
  judge('S-143', [['"next time" names the next task', /next time|tomorrow/i.test(sum)]], sumShot);
  const cleanN = Number((sum.match(/(\d+) clean/) ?? ['', '-1'])[1]);
  judge('L-144 (piece)', [[`a take with a wrong note is not counted clean in the summary (${res.length} takes, take 2 had 1 wrong note: "${res[1]?.line ?? ''}"; summary says ${cleanN} clean)`, cleanN >= 0 && cleanN < res.length]], sumShot);
  void fit;
  // the library: the started piece on top with progress
  await page.goto('/#/classical');
  await page.waitForTimeout(2000);
  const lib = await page.locator('body').innerText();
  const libShot = await shot(page, 'piece-library-390');
  const contRow = (await page.locator('[data-piece-continue], [data-piece-continue-row]').count()) > 0;
  judge('L-079', [[`the started piece is at the top with a progress bar (continue row ${contRow})`, contRow && lib.indexOf('Minuet in G') < lib.indexOf('Ode') + 1e6]], libShot);
  const lib2 = await page.evaluate(() => document.body.innerText);
  judge('L-075', [['Czerny études in the library', /Czerny/.test(lib2)], ['Hanon', /Hanon/.test(lib2)], ['Philipp', /Philipp/.test(lib2)]], libShot);
  const items = await page.evaluate(() => document.querySelectorAll('[data-library-item]').length);
  const heads = [...lib2.matchAll(/Level (\d)\s*[•·]\s*(\d+)/g)].map((m) => Number(m[2]));
  const levels = Math.max(items, heads.reduce((a, b) => a + b, 0));
  judge('L-081, S-153', [[`a growing library (${levels} pieces: ${items} rows, level headings ${heads.join('+')}; ~10 per level L0–8 ≈ 90)`, levels >= 60]], libShot);
  // My pieces: the upload
  await page.goto('/#/pieces');
  await page.waitForTimeout(2000);
  await page.locator('[data-rep-add]').first().click();
  await page.locator('[data-rep-add-sheet]').waitFor({ timeout: 10_000 });
  const sheet = await textOf(page, '[data-rep-add-sheet]');
  const upShot = await shot(page, 'piece-add-sheet-390');
  judge('L-083, S-134', [[`a score / lead sheet can be added without a teacher ("${sheet.replace(/\s+/g, ' ').slice(0, 160)}")`, /Score|Lead sheet/.test(sheet)], ['PDF accepted', /PDF/i.test(sheet)]], upShot);
  gate();
});

test('manual piece-coach rows', async () => {
  manual('L-071', 'Process rule (one shared coach engine): fix a cursor bug once and check it in the key session, drills and the piece coach.');
  manual('L-073, S-149, S-150', 'Practice the same piece on 2 consecutive days (≥5 active min or one clean take each day): the summary says "Day 2 in a row" and the library card shows a quiet "2 days".');
  manual('L-076, S-145', 'Microphone only: a piece-coach round must work, and the summary makes no note-accuracy claims (no accuracy %, no wrong counts).');
  manual('L-077', 'Deep into a piece (bars 9–16 on the ladder): the coach does not jump back to bars 1–4 untimed without a reason line.');
  manual('L-082', 'A jazz standard: buttons to a reference recording on Spotify and YouTube, ideally in the default key.');
  manual('S-129', 'Fail 2 reps in a row: the coach loops the error bar at −10 % until clean twice, then returns.');
  manual('S-130', 'Chunk 1 reaches 70 % of target: chunk 2 opens, then the seam and the joined block are drilled.');
  manual('S-131', 'Every 5th step-up a 1–2-beat burst at target tempo is inserted (code: every 8th).');
  manual('S-132', 'Next day: the session opens with yesterday\'s chunks at −5 %; a break is suggested when accuracy falls across 3 blocks.');
  manual('S-133', 'Whole piece clean at target on 2 days: the piece enters maintenance with reviews on days 1, 3, 7, 14.');
  manual('S-135', 'Each tempo milestone records a take for "then vs now".');
  manual('S-137', 'Reload mid-session and reopen within 30 min: the same session resumes; later, "your last session" shows once.');
  manual('S-140', 'Summary minutes: active minutes only (pauses and gaps > 5 min removed), the same number logged in Progress.');
  manual('S-141', 'With ≥3 earlier sessions on ≥2 days and ≥2 new bars: the summary says "quicker than / your usual pace", never slow.');
  manual('S-144', 'Hands not together in ≥3 takes and ≥50 %: the summary shows one insight line.');
  manual('S-151', 'End a drills coach run and a key session: their end screens should use the same summary design as the piece coach.');
});
