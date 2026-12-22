import { test } from '@playwright/test';
import { boot, gate, instrument, judge, manual, playTake, seed, shot, tap, textOf } from './kit';
import { flowTake, openKeySession, type Line, type TakeRec } from './journey';
import { startLevel } from '../drillLevels';

// AREA: feedback & Toni. A key session with misunderstandings and repeated errors (one hand only, the same wrong note
// twice), the drill take's buttons in a topic run, a Hebrew learner, and the narrator settings.
test.describe.configure({ timeout: 480_000 });

test('feedback in a key session: one hand only, the same wrong note twice, plain words, end screen @pacing', async ({ page }) => {
  await boot(page);
  await seed(page, { minutes: 20, settings: { dailyMinutes: 20 } });
  await openKeySession(page, 0);
  await page.locator('[data-coach-start]').click();
  const recs: TakeRec[] = [];
  let last = 0;
  const play = async (label: string, plan: Parameters<typeof flowTake>[4]) => {
    const r = await flowTake(page, recs.length + 1, last, label, plan, { shotName: `fb-take${recs.length + 1}-390` });
    recs.push(r);
    last = r.take.id;
    return r;
  };
  // the item the coach asks next (a timed take armed after `last`, or a free take waiting behind its brief)
  const nextItem = async () => {
    const t0 = Date.now();
    while (Date.now() - t0 < 60_000) {
      const id = await page.evaluate((after) => {
        const w = window as unknown as { __ttTake?: { id: number; itemId: string }; __ttPending?: { itemId: string } };
        return w.__ttTake && w.__ttTake.id > after ? w.__ttTake.itemId : w.__ttPending?.itemId ?? '';
      }, last);
      if (id) return id;
      await page.waitForTimeout(150);
    }
    return '';
  };
  await play('clean', {});
  // ACC-HARNESS (2026-12-09): since L-156 a fresh learner's session opens on one hand (R, free time, then L), so the
  // "one hand where both were asked" take waits for the first both-hands item, reached by clean takes
  for (let k = 0; k < 6 && !/:RL:/.test(await nextItem()); k++) await play('clean (on to a both-hands item)', {});
  const one = await play('right hand only (both asked)', { hands: ['R'] });
  const nextAfterOne = await play('same wrong note (E→F at note 3)', { wrong: { 2: 65 } });
  const wrongAgain = await play('same wrong note again', { wrong: { 2: 65 } });
  await play('clean', {});
  const lines = await tap<Line>(page, 'Lines');
  const help = (await page.locator('[data-theory-link], [data-help], [aria-label*="About"]').count()) > 0 || (await page.getByRole('button', { name: /About|Why\?/ }).count()) > 0;
  const hdr = await page.locator('header, .screen-head').first().innerHTML().catch(() => '');
  test.info().annotations.push({ type: 'trace', description: recs.map((r) => `#${r.n} ${r.label}: ${r.take.itemId} ♩${r.take.bpm} → "${r.after.slice(0, 90)}"`).join(' || ') });
  judge('L-133 (one hand), S-106, S-107', [[`playing one hand where both were asked is named ("${one.after.slice(0, 90)}")`, /one hand|both hands|left hand|right hand only|LH|RH/i.test(one.after)], [`the diagnosis is one short line (${one.after.split(/\s+/).length} words)`, one.after.split(/\s+/).length <= 16]]);
  judge('L-134, S-109, S-111', [[`a clean other exercise (one hand) is neither pass nor fail: no tempo drop and no stage change (♩${one.take.bpm} → ♩${nextAfterOne.take.bpm}, ${one.take.itemId} → ${nextAfterOne.take.itemId})`, nextAfterOne.take.itemId === one.take.itemId && nextAfterOne.take.bpm === one.take.bpm]]);
  judge('S-108, S-112', [[`an imperfect diagnosis line is shown (matcher path) — the one-hand take's line names the misunderstanding`, /hand/i.test(one.after)]]);
  const w1 = nextAfterOne.after;
  const w2 = wrongAgain.after;
  judge('L-146', [[`the same error twice gets different wording ("${w1.slice(0, 50)}" / "${w2.slice(0, 50)}")`, w1 !== w2]]);
  // ACC-HARNESS (2026-12-08): note index 2 of a hands-together scale is the right hand's 2nd note (D), not E
  const nm = (p: number) => ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][p % 12];
  const meant = nm(nextAfterOne.take.notes[2].pitch);
  judge('L-139, L-128 (specific)', [[`the wrong-note line names the played note (F) and the written one (${meant}) ("${w1.slice(0, 80)}")`, /\bF\b/.test(w1) && new RegExp(`\\b${meant}(?![♯♭])`).test(w1)]]);
  const cryptic = lines.filter((l) => /zero measures|measures? of \d|\(\+\d+|\bNaN\b|undefined|[a-z]+:[a-z]+:\d/.test(l.raw)).map((l) => l.raw);
  judge('L-137', [[`no cryptic strings in Toni's lines (${cryptic.join(' / ') || 'none'})`, cryptic.length === 0]]);
  const fing = lines.filter((l) => /finger|thumb/i.test(l.raw));
  judge('L-138, S-099', [[`fingering lines are suggestions, never facts (${fing.map((l) => l.raw).join(' / ') || 'no fingering lines in this run'})`, fing.every((l) => /try|suggest|maybe|could|might/i.test(l.raw) && !/your thumb/i.test(l.raw))]]);
  judge('L-142', [[`the take screen offers help on the concept (About / theory link)`, help]]);
  judge('L-147', [[`a reading-mode (voice off) switch at the top`, /voice|narrat|read|talk/i.test(hdr)]]);
  // S-110 (owner 2026-12-06/08): a take under half right OFFERS "Show me" (never played by itself); one tap plays the
  // passage with the cursor, then the session returns to the take by itself (the same item, after the reset)
  const bad = await playTake(page, last, { wrong: Object.fromEntries(Array.from({ length: 96 }, (_, i) => [i, 61]).filter(([i]) => i % 5 !== 0)) }, 90_000);
  const showBtn = page.locator('[data-coach-bar] [data-diag-show]');
  const offered = await showBtn.first().waitFor({ timeout: 15_000 }).then(() => true).catch(() => false);
  const idle = offered && /Show me|Listen first/.test(await showBtn.first().innerText());
  const badShot = await shot(page, 'fb-showme-offer-390');
  let playing = false;
  let cursor = false;
  let back: Awaited<ReturnType<typeof playTake>> | null = null;
  if (offered) {
    await showBtn.first().click();
    playing = await page.locator('[data-diag-show]').filter({ hasText: /This one|What you played/ }).first().isVisible({ timeout: 6000 }).catch(() => false);
    // the moving cursor on the staff while the intended version plays
    const t0 = Date.now();
    // (on MIDI the take as played sounds first, then the intended version with its cursor)
    while (Date.now() - t0 < 40_000 && !cursor) {
      cursor = await page.locator('.take-staff .score-cursor').first().isVisible().catch(() => false);
      if (!cursor) await page.waitForTimeout(200);
    }
    back = await playTake(page, bad.id, {}, 90_000).catch(() => null);
    last = back?.id ?? last;
  }
  judge('S-110', [
    [`a take under half right offers "Show me", not played by itself (offered ${offered}, idle ${idle})`, offered && idle],
    [`one tap plays the passage with the moving cursor (playing ${playing}; cursor seen ${cursor})`, playing && cursor],
    [`then the session returns to the take by itself (${bad.itemId} ♩${bad.bpm} → ${back ? `${back.itemId} ♩${back.bpm}` : 'no take'})`, !!back && back.itemId === bad.itemId],
  ], badShot);
  await page.locator('[data-coach-stop]').click();
  await page.locator('[data-coach-end]').waitFor({ timeout: 15_000 });
  const end = await textOf(page, '[data-coach-end]');
  const endShot = await shot(page, 'fb-end-390');
  judge('L-144', [[`after takes with errors the end screen does not say "accurate" / "perfect" ("${end.replace(/\s+/g, ' ').slice(0, 120)}")`, !/accurate|perfect|flawless/i.test(end)]], endShot);
  // S-151 (owner 2026-12-08): one end-of-session debrief shared by the key session, By topic and the workout — what rose,
  // what passed, what needs work next time, the minutes (never a zero), accuracy take by take (the piece summary's line)
  const sum = page.locator('[data-coach-end] [data-drill-summary]');
  const sumTx = (await sum.count()) ? (await sum.innerText()).replace(/\s+/g, ' ') : '';
  judge('S-151', [
    [`the key session's end uses the shared session summary (sparkline / bar map)`, (await page.locator('[data-sg-strips], [data-sum-bars]').count()) > 0],
    [`it names the minutes and takes, what rose or is new, and what needs work next time ("${sumTx.slice(0, 160)}")`, /\d+ min/.test(sumTx) && /♩\d+/.test(sumTx) && /Next time/.test(sumTx)],
    [`no zero on it`, !/0\s*(min|clean|takes?|%|XP)/i.test(sumTx)],
  ], endShot);
  judge('S-093', [[`no line calls a tempo "your level" (${lines.filter((l) => /your level/i.test(l.raw)).length} such lines)`, !lines.some((l) => /your level/i.test(l.raw))]]);
  gate();
});

test('drill take in a topic run: one line, Again / Slower −10 % / Loop the spot / Next', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/drills');
  await instrument(page);
  await page.locator('[data-practice-view="topic"]').click();
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').first().click();
  await startLevel(page, 'scales-1');
  await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
  if (await page.locator('[data-rubato-skip]').isVisible({ timeout: 5000 }).catch(() => false)) await page.locator('[data-rubato-skip]').click();
  await page.locator('[data-drill-play]').click({ timeout: 15_000 });
  await playTake(page, 0, { wrong: { 3: 66 } }, 60_000);
  await page.locator('.drill-result, [data-coach="result"]').first().waitFor({ timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(800);
  const tx = await page.locator('body').innerText();
  const sh = await shot(page, 'fb-drill-result-390');
  // ACC-HARNESS (2026-12-08): the one tempo rule replaced the fixed "−10 %" (tempoRule slowerBpm, never under the item's
  // start): the review names the tempo ("Try at ♩N?"), none at the item's start tempo (floor); "Loop the spot" reads "Loop <bar>"
  judge('S-100, S-121', [['Again', /\bAgain\b/.test(tx)], ['Slower ("Try at ♩N?" / Slower, or "Once in free time" at the start tempo, S-100 2026-12-08)', /Try at|Slower|free time/i.test(tx)], ['Loop the spot', /Loop the spot|\bLoop\b/.test(tx)], ['Next', /\bNext\b/.test(tx)]], sh);
  judge('S-119', [[`a "Why?" expander only on a wrong take (present here after a wrong note: ${/Why\?/.test(tx)})`, /Why\?/.test(tx)]], sh);
  gate();
});

test('Hebrew learner: Toni in a key session (spoken or clearly read), diagnosis line', async ({ page }) => {
  await boot(page);
  await seed(page, { lang: 'he', minutes: 20, settings: { dailyMinutes: 20 } });
  await openKeySession(page, 0);
  await page.locator('[data-coach-start]').click();
  const r1 = await flowTake(page, 1, 0, 'clean', {});
  const r2 = await flowTake(page, 2, r1.take.id, 'wrong note', { wrong: { 2: 65 } }, { shotName: 'fb-he-wrong-390' });
  const lines = await tap<Line>(page, 'Lines');
  const media = await tap<{ src: string }>(page, 'Media');
  judge('L-126 (Hebrew), S-125', [[`Hebrew UI: Toni's lines are voiced (spoken ${lines.filter((l) => l.spoken).length}/${lines.length}; audio files played ${media.length})`, lines.some((l) => l.spoken) || media.length > 0], [`the diagnosis line is on screen in Hebrew ("${r2.after.slice(0, 60)}")`, /[֐-׿]/.test(r2.after)]], r2.shot);
  manual('L-141', 'Hebrew narration: if a Hebrew voice is added, every Hebrew line must be intelligible (Google Hebrew TTS was rejected). Today Hebrew is read only (see L-126 Hebrew).');
  gate();
});

test('settings: voices to choose from', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/settings/sound');
  await page.waitForTimeout(1500);
  const tx = await page.locator('body').innerText();
  await page.goto('/#/settings/language');
  await page.waitForTimeout(1500);
  const tx2 = await page.locator('body').innerText();
  const sh = await shot(page, 'fb-settings-voice-390');
  judge('L-148', [[`several male / female narrator voices to choose from`, /voice/i.test(tx + tx2) && /(female|male|voices)/i.test(tx + tx2)]], sh);
  gate();
});

test('manual feedback rows', async () => {
  manual('L-131, S-097', 'After ≥10 takes in a session, the end screen shows one tendency line (or "Nothing consistent today"), worded as a suggestion; over weeks the app suggests weak keys / fingers / timing as AI-suggested.');
  manual('L-132', 'Look at Toni in a session (intro, after a clean take, after a miss, the end): idle motion in every pose, several emotions, matches the Paper design.');
  manual('L-140', 'An exercise whose pattern changes mid-way (e.g. an LH ostinato that changes at bar 5): Toni / the brief announce the change before it comes.');
  manual('L-145', 'The mascot relates to music (headphones, notes) — design review.');
  manual('S-095', 'Day 8 of practicing an item: the session end line compares today\'s first (cold) take with a week ago and shows today\'s best.');
  manual('S-096', 'Swing items: the graded swing ratio should be ≈0.60 (0.55 above ♩240), shuffle 0.667 — play a 0.60 ratio and check it grades clean.');
  manual('S-098', 'Self-assessment question after a take: answer with a key (low = rushed, middle = steady, high = dragged).');
  manual('S-103, S-124', 'In a long key session, when fatigue shows, a small Continue / Stop modal appears and nothing plays until answered.');
  manual('S-113', 'Out of piano scope (voice, ear, guitar, bass, drum diagnosis lines).');
  manual('S-114', 'Microphone take on a keys item that expects MIDI: marked not comparable; below 40 % heard it shows failed "listened by microphone".');
  manual('S-115', 'Settings → Learning → Fingering coach card: Suggest fingering work, Offer again, In retraining now, Learn keyboard range, device voice switch.');
  manual('S-116, S-117, S-118, S-120', 'A flagged fingering cell played in a session: the end line offers "A fingering block next time?" (Yes / Not now); Yes replaces the next visit with a 6–8 min block; once a day "Fingering OK? Top key = yes · bottom key = no". Shadow until ~12-13.');
  manual('L-135 (pronunciation)', 'Listen to a key session: musical terms (B♭, Dorian, ii–V–I, 3rds) are pronounced correctly.');
});
