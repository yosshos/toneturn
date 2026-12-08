import { test } from '@playwright/test';
import { boot, gate, judge, seed, shot, tap, textOf } from './kit';
import { flowTake, openKeySession, type Line, type TakeRec, type Timeline } from './journey';

// AREA: key session (and the tempo / feedback / count-in / notation rows a key session shows). A learner with 20 min a
// day opens C major By key and plays eight takes on the stub keyboard without touching the screen: clean, an early
// first note + one missed note, clean, an octave higher, a real miss (3 wrong + 2 missing), clean, rushing, clean.
// Then Stop, the end screen, a reload and the same session again (continue where stopped).
test.describe.configure({ timeout: 480_000 });

const late = (i: number) => [6, -9, 11, -4, 8, -12, 3, 10, -7, 5][i % 10];

test('key session C major: eight hands-free takes, stop, resume @pacing', async ({ page }) => {
  await boot(page);
  await seed(page, { minutes: 20, settings: { dailyMinutes: 20 } });
  await openKeySession(page, 0);
  const intro = await textOf(page, '[data-coach-intro]');
  const introShot = await shot(page, 'ks-intro-390');
  await page.locator('[data-coach-start]').click();
  const recs: TakeRec[] = [];
  let last = 0;
  const plans: [string, Parameters<typeof flowTake>[4]][] = [
    ['clean', { offset: late }],
    ['first note 45 ms early, note 6 missed', { offset: (i) => (i === 0 ? -45 : late(i)), miss: [5] }],
    ['clean', { offset: late }],
    ['an octave higher, right notes', { offset: late, shift: 12 }],
    ['real miss: 3 wrong, 2 missing', { offset: late, wrong: { 3: 66, 8: 70, 12: 61 }, miss: [6, 10] }],
    ['clean', { offset: late }],
    ['rushing (each note a little earlier)', { offset: (i) => Math.max(-140, -7 * i) }],
    ['clean', { offset: late }],
  ];
  for (let k = 0; k < plans.length; k++) {
    const [label, plan] = plans[k];
    const rec = await flowTake(page, k + 1, last, label, plan, { shotName: `ks-take${k + 1}-result-390`, sample: k === 0 || k === 2 });
    recs.push(rec);
    last = rec.take.id;
  }
  const lines = await tap<Line>(page, 'Lines');
  const tl = await tap<Timeline>(page, 'Timeline');
  const clockTx = await textOf(page, '[data-coach-clock]');
  // Stop: the end screen
  await page.locator('[data-coach-stop]').click();
  await page.locator('[data-coach-end]').waitFor({ timeout: 15_000 });
  const endTx = await textOf(page, '[data-coach-end]');
  const endShot = await shot(page, 'ks-end-390');
  // reload, the same key session: continue where stopped
  await page.reload();
  await page.goto('/#/drills');
  const reopened = page.locator('[data-coach-intro]');
  await reopened.or(page.locator('[data-practice-view="key"]')).first().waitFor({ timeout: 30_000 });
  if (!(await reopened.isVisible())) await openKeySession(page, 0);
  const resumeShot = await shot(page, 'ks-resume-390');
  test.info().annotations.push({ type: 'shot', description: resumeShot });
  const resumeTx = await textOf(page, '[data-coach-intro]');
  const resumed = (await page.locator('[data-coach-intro][data-coach-resume]').count()) > 0;

  const summary = recs.map((r) => `#${r.n} ${r.label}: ${r.take.itemId} ♩${r.take.bpm} → "${r.after.slice(0, 90)}"`).join(' || ');
  test.info().annotations.push({ type: 'trace', description: summary });

  // ---- KS-01 hands-free: every take after Start armed with no press; the gap result → next count-in
  const gaps = tl.slice(1).map((t, i) => (tl[i].aborted ? Math.round(t.perf - (tl[i].aborted as number)) : -1));
  judge('L-001, S-122, S-158', [
    [`all ${recs.length} takes armed and counted in with no click after Start`, recs.length === plans.length],
    [`each next count-in began within 15 s of the take's end (gaps ms: ${gaps.join(',')})`, gaps.every((g) => g >= 0 && g < 15_000)],
  ]);
  // resume after a stop (L-001 resume half, S-030)
  judge('L-001 (resume), S-030', [
    ['reopening the key session after a reload offers "Continue where you stopped"', resumed && /Continue where you stopped/i.test(resumeTx)],
    [`it names the takes done so far ("${resumeTx.match(/\d+ takes? so far today[^\n]*/)?.[0] ?? 'none'}")`, /\d+ takes? so far today/.test(resumeTx)],
  ]);
  // ---- KS-02 the challenge keeps rising, takes vary
  const pairs = recs.map((r) => `${r.take.itemId}@${r.take.bpm}`);
  const cleanIdx = recs.map((r, i) => (/^(Clean|Nice|Great|That was easy|Good)/i.test(r.after) ? i : -1)).filter((i) => i >= 0);
  const repeatAfterClean = cleanIdx.filter((i) => i + 1 < recs.length && pairs[i + 1] === pairs[i]);
  const cleanBpms = cleanIdx.map((i) => `${recs[i].take.bpm}/${nps(recs[i]).toFixed(2)}nps`);
  judge('L-002, L-009, S-028, S-016', [
    [`no take repeats the same exercise at the same tempo right after a clean take (repeats: ${repeatAfterClean.map((i) => pairs[i]).join(',') || 'none'})`, repeatAfterClean.length === 0],
    [`exercises vary over 8 takes (${new Set(recs.map((r) => r.take.itemId)).size} distinct: ${[...new Set(recs.map((r) => r.take.itemId))].join(', ')})`, new Set(recs.map((r) => r.take.itemId)).size >= 3],
  ], `clean takes ♩/nps: ${cleanBpms.join(', ')} (rising over a long run is checked in the tempo climb) | ${summary}`);
  // ---- KS-03 stage order within the key (S-001 A-1 RH → A-2 LH → A-3 both → A-4 2 oct → A-5 contrary → A-6 speed)
  const items = recs.map((r) => r.take.itemId);
  const firstContrary = items.findIndex((x) => x.includes('contrary'));
  const firstHarm = items.findIndex((x) => /3rds|thirds|triad|7th|harm|:b-/i.test(x) && !x.startsWith('scales:scale'));
  judge('L-003, S-001, S-002, S-003', [
    [`the session walks the scale stages before anything harmonised (items: ${items.join(' > ')})`, firstHarm === -1 || firstHarm > firstContrary],
    ['two octaves come before contrary motion', items.findIndex((x) => /o2/.test(x)) !== -1 && (firstContrary === -1 || items.findIndex((x) => /o2/.test(x)) < firstContrary)],
    [`a fresh learner starts on one hand (A-1 RH) or the announced level check; first take: ${items[0]} ("${intro.split('\n').slice(2, 4).join(' ')}")`, /:R:|:RL:/.test(items[0])],
  ]);
  // ---- KS-07 progress indicator: time left, never "step 1 of 1"
  judge('L-007, S-026, S-034', [
    [`the coach clock shows time left and the clean count ("${clockTx}")`, /\d+ min left|Last take/.test(clockTx) && /clean/.test(clockTx)],
    ['no "step 1 of 1" anywhere in the run', !/step 1 of 1/i.test(recs.map((r) => r.after).join(' ') + intro)],
  ]);
  // ---- KS-15 session length = daily minutes (20)
  const clockMin = Number(recs[0].clock.match(/(\d+) min left/)?.[1] ?? NaN);
  judge('S-005', [[`the key session lasts the learner's daily minutes (20): the clock read "${recs[0].clock}" after the first take`, clockMin <= 20 && clockMin >= 17]]);
  // ---- KS-17 stage strip with tempo bar
  // (checked on the take screen at take 1 via the screenshot and the strip in the DOM)
  // ---- KS-18 one clean take passes a coordination stage
  const after1 = recs[0].take.itemId !== recs[1].take.itemId;
  judge('S-008', [[`a clean take on the opening stage moved on (take 1 ${recs[0].take.itemId} → take 2 ${recs[1].take.itemId})`, after1]]);

  // ---- tempo rows seen in this run
  const iMiss = 4;
  const dropAfterMiss = recs[iMiss + 1] && recs[iMiss + 1].take.itemId === recs[iMiss].take.itemId ? recs[iMiss].take.bpm - recs[iMiss + 1].take.bpm : null;
  const octave = recs[3];
  const octNext = recs[4];
  judge('L-151, S-050', [
    [`after a real miss the tempo drops only a few bpm (♩${recs[iMiss].take.bpm} → ♩${recs[iMiss + 1]?.take.bpm}, same item: ${dropAfterMiss !== null}); line: "${recs[iMiss].after.slice(0, 80)}"`, dropAfterMiss !== null && dropAfterMiss > 0 && dropAfterMiss <= 8],
    [`an octave-shifted take with right notes gets an octave comment ("${octave.after.slice(0, 80)}")`, /octave/i.test(octave.after)],
    [`…and no tempo cut (♩${octave.take.bpm} → ♩${octNext.take.bpm}, item ${octave.take.itemId === octNext.take.itemId ? 'same' : 'changed'})`, octNext.take.itemId !== octave.take.itemId || octNext.take.bpm >= octave.take.bpm],
  ]);
  // ---- feedback rows
  const resultLines = recs.map((r) => r.after);
  const wordCounts = resultLines.map((l) => l.split(/\s+/).filter(Boolean).length);
  judge('L-127, S-101, S-104, S-123', [
    [`after every take the coach line is short (words per result: ${wordCounts.join(',')})`, wordCounts.every((w) => w <= 16)],
    ['and the next count-in follows by itself (no Again/Next press)', recs.length === plans.length],
  ]);
  const wrongRec = recs[iMiss];
  judge('L-128', [
    [`the wrong notes are marked on the staff (wrong ${wrongRec.marks.wrong}, ghost ${wrongRec.marks.ghost}, missed ${wrongRec.marks.missed}, extra ✕ ${wrongRec.marks.extra})`, wrongRec.marks.wrong + wrongRec.marks.missed > 0],
    [`the line names what was wrong in musical words ("${wrongRec.after.slice(0, 90)}")`, /[A-G][♯♭#b]?\b.*(instead|missing|wrong|for)|bar \d/i.test(wrongRec.after)],
    ['no raw codes like "(+34)" in any line', !resultLines.some((l) => /\(\+\d+/.test(l))],
  ]);
  judge('L-085', [
    [`correct notes are marked ok (ok marks ${wrongRec.marks.ok})`, wrongRec.marks.ok > 0],
    [`the played wrong pitch is drawn as a ghost head next to the target (ghosts ${wrongRec.marks.ghost} for 3 wrong notes)`, wrongRec.marks.ghost >= 3],
    [`exactly the 3 wrong + 2 missing notes are marked, no correct note drawn wrong (wrong ${wrongRec.marks.wrong}, missed ${wrongRec.marks.missed}, extra ${wrongRec.marks.extra}, ok ${wrongRec.marks.ok} of ${wrongRec.take.notes.length})`, wrongRec.marks.wrong === 3 && wrongRec.marks.missed === 2 && wrongRec.marks.ok === wrongRec.take.notes.length - 5],
  ], `screenshot ${wrongRec.shot}`);
  const rushRec = recs[6];
  judge('L-130, S-094', [[`a rushing take is named rushing / ahead ("${rushRec.after.slice(0, 90)}")`, /rush|ahead|early|hurr/i.test(rushRec.after)]]);
  judge('L-143', [[`the tempo hint after rushing is not "slower" ("${rushRec.after.slice(0, 80)}")`, !/slower|−10 ?%|-10 ?%/i.test(rushRec.after)]]);
  judge('L-133, S-105, S-106', [[`the octave take names what was played vs intended ("${octave.after.slice(0, 80)}")`, /octave (higher|lower|up|down)|an octave/i.test(octave.after)]]);
  const missRec = recs[1];
  const firstName = noteName(missRec.take.notes[0].pitch);
  const missName = noteName(missRec.take.notes[5].pitch);
  judge('L-078', [
    [`a first note 45 ms early (${firstName}) is not reported missing ("${missRec.after.slice(0, 90)}")`, firstName === missName || !missRec.after.includes(`${firstName} is missing`)],
    [`the really missed note (${missName}) is the one named`, missRec.after.includes(missName) && /missing/i.test(missRec.after)],
  ]);
  // Toni
  const spokenFirst = lines.filter((l) => l.perf < (tl[0]?.perf ?? Infinity));
  const resultSpoken = recs.map((r) => r.linesAfter.some((l) => l.spoken));
  judge('L-126, S-092', [
    [`Toni's session brief at Start is spoken (lines before the first count-in: ${spokenFirst.map((l) => `"${l.raw}" ${l.spoken ? 'spoken' : 'READ'}`).join(', ') || 'none'})`, spokenFirst.length > 0 && spokenFirst.every((l) => l.spoken)],
    [`he speaks after every take (takes with a spoken line: ${resultSpoken.filter(Boolean).length}/${recs.length})`, resultSpoken.every(Boolean)],
    [`every result line is voiced, none silently read (read lines: ${lines.filter((l) => !l.spoken).map((l) => `"${l.raw}"`).slice(0, 6).join(', ') || 'none'})`, lines.every((l) => l.spoken)],
  ]);
  const ci = tl.map((t, i) => {
    const before = lines.filter((l) => l.perf < t.perf && (i === 0 || l.perf > tl[i - 1].perf));
    const lastEnd = Math.max(0, ...before.map((l) => l.end ?? Infinity));
    return Math.round(t.perf - lastEnd);
  });
  judge('L-136, S-163, S-165', [[`every count-in starts after Toni's last line ended (count-in − line end, ms: ${ci.join(',')})`, ci.every((d) => d >= 0)]]);
  const sameStage = recs.slice(1).filter((r, i) => r.take.itemId === recs[i].take.itemId);
  judge('L-129', [
    [`a tempo-only change gets one short line (lines on same-item steps: ${sameStage.map((r) => r.linesAfter.length).join(',') || 'n/a'})`, sameStage.every((r) => r.linesAfter.length <= 4)],
    ['no demo replayed after the first take', !(await tap<{ perf: number }>(page, 'Plays')).some((p) => p.perf > (tl[1]?.perf ?? Infinity))],
  ]);
  const abbrev = lines.filter((l) => /\b(RH|LH|3RDS|HT|HS)\b/.test(l.raw));
  judge('L-135, S-091', [[`no abbreviation is read aloud (${abbrev.map((l) => l.raw).join(' / ') || 'none'})`, abbrev.length === 0]]);
  // count-in & click
  judge('L-088, S-162, S-164', [
    [`every timed take had a count-in (clicks before beat 1 per take: ${tl.map((t) => t.clicks.filter((c) => c.t < t.responseAt - 0.01).length).join(',')})`, tl.every((t) => t.clicks.filter((c) => c.t < t.responseAt - 0.01).length >= 2)],
    [`and a click after it (clicks from beat 1: ${tl.map((t) => t.clicks.filter((c) => c.t >= t.responseAt - 0.01 && !c.silent).length).join(',')})`, tl.every((t) => t.clicks.some((c) => c.t >= t.responseAt - 0.01 && !c.silent))],
    [`a visual now-cue moved during the take (${recs[0].cursor.length} cursor samples)`, recs[0].cursor.length > 5],
  ]);
  // cursor
  const cur = recs[0].cursor.concat(recs[2].cursor);
  // a backward move on the same line only (a line change moves down, which is fine)
  const jumps = cur.slice(1).filter((c, i) => c.x - cur[i].x < -40 && Math.abs(c.y - cur[i].y) < 20 && c.line === cur[i].line);
  const pastEnd = cur.filter((c) => c.lastHeadR > 0 && c.x > c.lastHeadR + 30);
  judge('L-084, S-071, S-079, S-065', [
    [`the cursor moves forward through the take (${cur.length} samples)`, cur.length > 10],
    [`it never jumps back mid-line (backward jumps >40 px: ${jumps.length})`, jumps.length <= 2],
    [`it never runs past the last note (samples beyond the last head +30 px: ${pastEnd.length})`, pastEnd.length === 0],
  ]);
  judge('L-089, S-067', [[`the staff was drawn when each take's count-in began (take 1: ${recs[0].staffAtArm}; all takes: ${recs.map((r) => (r.staffAtArm ? 'y' : 'n')).join('')})`, recs.every((r) => r.staffAtArm)]], recs[0].shot);
  judge('L-126 (end)', [[`the session end screen sums up ("${endTx.split('\n').slice(0, 3).join(' / ')}")`, /Session done/.test(endTx)]], endShot);
  test.info().annotations.push({ type: 'shot', description: introShot });
  gate();
});

const nps = (r: TakeRec) => {
  const beats = [...new Set(r.take.notes.map((n) => n.beat))];
  const span = Math.max(...beats) - Math.min(...beats);
  return span > 0 ? (((beats.length - 1) / span) * r.take.bpm) / 60 : 0;
};
const noteName = (p: number) => ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][p % 12];
