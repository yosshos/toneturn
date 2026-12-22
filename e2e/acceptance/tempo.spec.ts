import { test, type Page } from '@playwright/test';
import { boot, gate, instrument, judge, manual, playTake, seed, shot, tap, textOf, type TakeInfo } from './kit';
import { flowTake, openKeySession, type TakeRec, type Timeline } from './journey';
import { startLevel } from '../drillLevels';

// AREA: tempo & progression. Real key / topic sessions on the stub keyboard; tempi read from the take the app arms.
test.describe.configure({ timeout: 600_000 });

const MAELZEL = [40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 126, 132, 138, 144, 152, 160, 168, 176, 184, 192, 200, 208];
const day = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const item = (id: string, hands: 'R' | 'L' | 'RL', bpm: number, daysAgo: number) => ({
  itemId: id,
  family: 'scales',
  key: 0,
  hands,
  cleanBpm: bpm,
  goalBpm: bpm,
  streak: 1,
  fails: 0,
  ewma: { cv: 0.04, sd: 12, vsd: 6, hands: 10, acc: 1 },
  takes: 12,
  last: day(daysAgo),
  history: [{ at: day(daysAgo), bpm, cv: 0.04 }],
  rubato: { free: 2, quarters: 1 },
});
// The scatter is per beat (both hands together at a beat): indexed per note, the two hands of a hands-together scale sat
// ~40 ms apart, past the T1 hands limit (30 ms), and every "sloppy-clean" take was graded "almost" (held) ג€” L-150 then
// measured holds, not the climb (2026-12-07). The looser scatter stays inside the clean limits with a lower quality.
const perBeat = (xs: number[]) => (_i: number, n: { beat: number }) => xs[Math.round(n.beat * 4) % xs.length];
const precise = perBeat([2, -1, 3, -2, 1, -3, 2, 0]);
const sloppy = perBeat([9, -7, 11, -10, 6, -9, 10, -8]);
const nps = (t: TakeInfo) => {
  const beats = [...new Set(t.notes.map((n) => n.beat))];
  const span = Math.max(...beats) - Math.min(...beats);
  return span > 0 ? (((beats.length - 1) / span) * t.bpm) / 60 : 0;
};

test('climb: twenty clean takes in one key session (T2) (step size, ceiling, challenge, click thinning, marks) @pacing', async ({ page }) => {
  test.setTimeout(1_500_000);
  await boot(page);
  // ACC-HARNESS (2026-12-08): a learner who reported "a bit" of playing (T2). A T0 learner's speed stage opens at its
  // target from the flow of the earlier stages, so the climb is the thinner click (owner Q4: a new take) and no same-item
  // tempo step can be seen in 16 takes; at T2 the speed stage climbs (eighths, triplets) and a challenge comes
  await seed(page, { minutes: 30, settings: { courseStart: { keys: { report: 'bit' } } } });
  await openKeySession(page, 0);
  await page.locator('[data-coach-start]').click();
  const recs: TakeRec[] = [];
  let last = 0;
  const challenge: boolean[] = [];
  for (let k = 0; k < 20; k++) {
    const p = k % 2 === 0 ? precise : sloppy;
    const r = await flowTake(page, k + 1, last, k % 2 === 0 ? 'precise' : 'sloppy-clean', { offset: p });
    challenge.push((await page.locator('[data-stage-challenge]').count()) > 0 || /challenge/i.test(r.before));
    recs.push(r);
    last = r.take.id;
    if (await page.locator('[data-coach-end]').count()) break;
  }
  const tl = await tap<Timeline>(page, 'Timeline');
  const seq = recs.map((r) => `${r.take.itemId.replace('scales:scale:0:', '')}@${r.take.bpm}`).join(' ');
  test.info().annotations.push({ type: 'trace', description: seq + ' || ' + recs.map((r) => r.after.slice(0, 50)).join(' | ') });
  // (L-150, the step size by accuracy, is judged in By topic below, where the same item climbs take after take: the key
  // session moves on through the rung's stages and items, so same-item steps are rare there — ACC-HARNESS 2026-12-08)
  const firstN = nps(recs.find((r) => r.take.kind === 'timed')?.take ?? recs[0].take);
  const topN = Math.max(...recs.map((r) => nps(r.take)));
  judge('L-002 (rising)', [[`the challenge keeps rising over a long run of clean takes (notes/s: first ${firstN.toFixed(2)}, max ${topN.toFixed(2)})`, topN > firstN * 1.2]]);
  // ACC-HARNESS (2026-12-08): "no daily ceiling" = the app probes above what the learner reached today: a challenge take
  // faster than every take before it. (Comparing thirds of the run failed on a new exercise, which rightly starts slower.)
  // (per exercise: the top reached today on the same exercise, its variants and stages included — another exercise's
  // speed is no ceiling for this one)
  // ACC-HARNESS (2026-12-09): and per hand, like the engine's ceiling and challenge (stages.ts comfortKey: family, kind,
  // hands): a right-hand challenge is read against today's right-hand top, not the both-hands one
  const exOf = (id: string) => { const p = id.replace(/:lens-[^:]+$/, '').split(':'); return [p[0], p[1], p[2], p[3]].join(':'); };
  const probes = recs.map((r, i) => ({ i, n: nps(r.take), before: Math.max(0, ...recs.slice(0, i).filter((x) => x.take.kind === 'timed' && exOf(x.take.itemId) === exOf(r.take.itemId)).map((x) => nps(x.take))) })).filter((p) => challenge[p.i] && recs[p.i].take.kind === 'timed');
  const above = probes.filter((p) => p.n > p.before);
  judge('L-152, S-040', [[`no daily ceiling: the speed keeps climbing over ${recs.length} clean takes (${firstN.toFixed(2)} → max ${topN.toFixed(2)} notes/s); a challenge probes above today's top (${probes.map((p) => `#${p.i + 1} ${p.n.toFixed(2)} vs ${p.before.toFixed(2)}`).join(', ') || 'no challenge'})`, topN > firstN * 1.25 && above.length > 0]]);
  judge('S-044, S-045', [[`a challenge take appears after ≥2 tidy clean takes and 6 takes (challenge flags: ${challenge.map((c) => (c ? 'C' : '.')).join('')})`, challenge.some(Boolean)]]);
  // (L-154 click thinning at a held tempo is judged in countIn.spec.ts: a T2 key session climbs instead of holding)
  void tl;
  // (a free-time take has no tempo: ♩0 is not a mark to judge)
  const timedBpm = recs.filter((r) => r.take.kind === 'timed' && r.take.bpm > 0).map((r) => r.take.bpm);
  judge('S-038', [[`every tempo is a Maelzel mark (${[...new Set(timedBpm)].join(',')})`, timedBpm.every((b) => MAELZEL.includes(b))]]);
  const trip = recs.some((r) => /triplet/i.test(r.after + r.before + r.linesAfter.map((l) => l.raw).join(' ')));
  judge('S-037, L-037', [[`after eighths the speed stage alternates triplet eighths (a "Triplet feel" line seen: ${trip})`, trip]]);
  await shot(page, 'tempo-climb-last-390');
  gate();
});

const step = (s: string) => test.info().annotations.push({ type: 'step', description: s });
/** Open Practice → Drills → By topic → Scales → the coach; the intro is showing. */
async function openTopicScales(page: Page) {
  await page.goto('/#/drills');
  await instrument(page);
  await page.locator('[data-practice-view="topic"]').click({ timeout: 20_000 });
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').first().click({ timeout: 20_000 });
  await page.locator('[data-coach-open="scales"]').click({ timeout: 20_000 });
  await page.locator('[data-coach-intro]').waitFor({ timeout: 30_000 });
}

test('climb by topic: the step size follows the accuracy of the take before (same item, take after take) @pacing', async ({ page }) => {
  test.setTimeout(1_500_000);
  await boot(page);
  // a learner who reported "a bit" (T2) and played C major yesterday at ♩72: By topic warms up on it, measures it, then
  // the same item climbs inside each key visit (spiral.ts: about 3 takes a visit)
  await seed(page, { minutes: 30, settings: { courseStart: { keys: { report: 'bit' } } }, drillItems: { 'scales:scale:0:R:o1': item('scales:scale:0:R:o1', 'R', 72, 1), 'scales:scale:0:RL:o1': item('scales:scale:0:RL:o1', 'RL', 66, 1) } });
  await openTopicScales(page);
  await page.locator('[data-coach-start]').click({ timeout: 20_000 });
  const recs: TakeRec[] = [];
  let last = 0;
  for (let k = 0; k < 18; k++) {
    const p = k % 2 === 0 ? precise : sloppy;
    const r = await flowTake(page, k + 1, last, k % 2 === 0 ? 'precise' : 'sloppy-clean', { offset: p }).catch(() => null);
    if (!r) break;
    recs.push(r);
    last = r.take.id;
    if (await page.locator('[data-coach-end]').count()) break;
  }
  const seq = recs.map((r) => `${r.take.itemId.replace('scales:scale:', '')}@${r.take.kind === 'free' ? 'free' : r.take.bpm}`).join(' ');
  test.info().annotations.push({ type: 'trace', description: seq + ' || ' + recs.map((r) => r.after.slice(0, 50)).join(' | ') });
  // a step: two timed takes in a row on the same item at the same click, the first one clean (no wrong or missed note, no
  // "almost" / miss / warm-up line) — the step is the second take's speed over the first's
  const cleanRec = (r: TakeRec) => r.take.kind === 'timed' && r.marks.wrong === 0 && r.marks.missed === 0 && !/almost|again|slower|miss|warm-up|same tempo|target reached|click/i.test(r.after);
  // ACC-HARNESS (2026-12-08): each step is read against the largest step allowed at its speed (tempoRule stepCap: up to
  // +20 % at 2 notes a second, less when faster), so a step at ♩59 and one at ♩78 compare fairly
  const stepCap = (n: number) => Math.max(0.035, Math.min(0.2, 0.2 * Math.pow(2 / Math.max(n, 0.1), 1.16)));
  const steps: { prec: boolean; pct: number; share: number; item: string; bpm: number }[] = [];
  for (let i = 1; i < recs.length; i++) {
    const a = recs[i - 1];
    const b = recs[i];
    if (b.take.itemId === a.take.itemId && b.take.kind === 'timed' && cleanRec(a) && (b.take.click ?? 'all') === (a.take.click ?? 'all')) {
      const pct = (nps(b.take) / nps(a.take) - 1) * 100;
      steps.push({ prec: a.label === 'precise', pct, share: pct / (100 * stepCap(nps(a.take))), item: b.take.itemId, bpm: b.take.bpm });
    }
  }
  // ACC-HARNESS (2026-12-09): two kinds of step say nothing about precision and are left out of the average: a catch-up
  // step back to the tempo already held (the only step allowed past the cap, share > 1) and a step clamped at the item's
  // target (the top tempo of that item, reached more than once)
  const topOf = new Map<string, { bpm: number; n: number }>();
  for (const r of recs) if (r.take.kind === 'timed') {
    const t = topOf.get(r.take.itemId);
    if (!t || r.take.bpm > t.bpm) topOf.set(r.take.itemId, { bpm: r.take.bpm, n: 1 });
    else if (r.take.bpm === t.bpm) t.n++;
  }
  const fair = (s: { share: number; item: string; bpm: number }) => {
    const t = topOf.get(s.item);
    return s.share <= 1.001 && !(t && t.n > 1 && s.bpm === t.bpm);
  };
  const avg = (xs: number[]) => (xs.length ? xs.reduce((x, y) => x + y, 0) / xs.length : NaN);
  const pStep = avg(steps.filter((s) => s.prec && fair(s)).map((s) => s.share));
  const sStep = avg(steps.filter((s) => !s.prec && fair(s)).map((s) => s.share));
  const sh = await shot(page, 'tempo-topic-climb-390');
  judge('L-150, S-042, S-043', [
    [`the tempo rises after clean takes (same-item steps %: ${steps.map((s) => `${s.prec ? 'P' : 'S'}${s.pct.toFixed(1)}`).join(' ') || 'none'})`, steps.some((s) => s.pct > 0)],
    [`a precise take earns a bigger step than a sloppy-clean one, as a share of the largest step at its speed (avg ${(100 * pStep).toFixed(0)} % vs ${(100 * sStep).toFixed(0)} % of the cap; shares ${steps.map((s) => `${s.prec ? 'P' : 'S'}${(100 * s.share).toFixed(0)}${fair(s) ? '' : '*'}`).join(' ')}; * = catch-up or at target, not averaged)`, pStep > sStep],
    ['steps are not one fixed grid (more than one step size)', new Set(steps.map((s) => s.pct.toFixed(0))).size > 1],
  ], `${seq} | ${sh}`);
  gate();
});
async function firstTakeOf(page: Page, open: () => Promise<void>) {
  await open();
  await page.locator('[data-coach-start]').click({ timeout: 20_000 });
  const t = await playTake(page, (await page.evaluate(() => (window as unknown as { __ttTakes?: number }).__ttTakes ?? 0)), {}, 90_000);
  return t;
}

test('start tempo carries over: RH reached ♩100 yesterday → key session, topic session, LH @pacing', async ({ page }) => {
  await boot(page);
  await seed(page, { drillItems: { 'scales:scale:0:R:o1': item('scales:scale:0:R:o1', 'R', 100, 1), 'scales:scale:0:RL:o1': item('scales:scale:0:RL:o1', 'RL', 96, 1) } });
  step('key session first take');
  const ks = await firstTakeOf(page, () => openKeySession(page, 0));
  step(`ks ${ks.itemId} ${ks.bpm}`);
  await page.waitForTimeout(3000);
  const ksLine = await textOf(page, '[data-coach-line]');
  const ks2 = await playTake(page, ks.id, {}, 90_000);
  await page.waitForTimeout(2500);
  step(`ks2 ${ks2.itemId} ${ks2.bpm}`);
  await page.locator('[data-coach-stop]').click({ timeout: 20_000 });
  // By topic: Scales, the coach
  let topicIntro = '';
  const topic0 = await firstTakeOf(page, async () => {
    await page.evaluate(() => localStorage.removeItem('toneturn.drillsOpen.v1')); // ACC-HARNESS: no reopen of the stopped run
    await page.goto('about:blank'); // ACC-HARNESS: a real reload (same-hash goto keeps the run view)
    await page.goto('/#/drills');
    await instrument(page);
    step('topic: drills hub');
    await page.locator('[data-practice-view="topic"]').click({ timeout: 20_000 });
    await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').first().click({ timeout: 20_000 });
    step('topic: scales family');
    await page.locator('[data-coach-open="scales"]').click({ timeout: 20_000 });
    await page.locator('[data-coach-intro]').waitFor({ timeout: 30_000 });
    topicIntro = await textOf(page, '[data-coach-intro]');
    step('topic intro open');
  });
  // owner Q42 (warmUp.ts): an item already played today opens with a DECLARED warm-up at 80 % of the tempo reached, then
  // the take at last time's tempo: the warm-up is not the start, the take after it is (ACC-HARNESS 2026-12-08)
  const warmFirst = /Warm-up/i.test(topicIntro);
  const topic = warmFirst ? await playTake(page, topic0.id, {}, 90_000) : topic0;
  step(`topic ${warmFirst ? `warm-up ♩${topic0.bpm}, then ` : ''}${topic.itemId} ♩${topic.bpm}`);
  // one shared achievement memory: the topic's first measured take is judged against what is known of ITS item — the key
  // session's last take of it, else the tempo reached yesterday (the seed) — never another item's tempo (ACC-HARNESS)
  const known: Record<string, number> = { 'scales:scale:0:R:o1': 100, 'scales:scale:0:RL:o1': 96, [ks.itemId]: ks.bpm, [ks2.itemId]: ks2.bpm };
  const ref = known[topic.itemId] ?? Math.max(ks.bpm, ks2.bpm);
  const src = topic.itemId === ks2.itemId || topic.itemId === ks.itemId ? 'the key session' : known[topic.itemId] ? 'yesterday' : 'the key session (another item)';
  const refNps = topic.bpm > 0 ? (nps(topic) / topic.bpm) * ref : 0;
  judge('L-149, S-022, S-032, S-036, S-039', [
    [`key session opens near 0.9 × the reached ♩96–100 (first take ${ks.itemId} ♩${ks.bpm}; nps ${nps(ks).toFixed(2)})`, ks.bpm >= 80 && ks.bpm <= 104],
    [`the item in By topic starts where it was left (${warmFirst ? `declared warm-up ♩${topic0.bpm}, then ` : ''}topic ${topic.itemId} ♩${topic.bpm} vs ♩${ref} from ${src})`, topic.bpm >= Math.round(ref * 0.85) && topic.bpm <= ref * 1.12],
    [`no jump in note speed: start nps ${nps(topic).toFixed(2)} vs reached on it ${refNps.toFixed(2)}`, nps(topic) <= refNps * 1.12 + 1e-6],
    // owner Q42 (2026-12-06 "80% warm-up then last tempo"): the declared warm-up is the same item as the take after it
    [`the By topic warm-up is the item of the take after it (${warmFirst ? `${topic0.itemId} ♩${topic0.bpm} → ${topic.itemId} ♩${topic.bpm}` : 'no declared warm-up'})`, !warmFirst || (topic0.itemId === topic.itemId && topic0.bpm < topic.bpm)],
  ], ksLine);
  gate();
});

test('a break does not lower the start: the same state played yesterday vs 20 days ago @pacing', async ({ browser }) => {
  const starts: number[] = [];
  for (const ago of [1, 20]) {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['midi'] })).newPage();
    await boot(page);
    await seed(page, { drillItems: { 'scales:scale:0:RL:o1': item('scales:scale:0:RL:o1', 'RL', 100, ago), 'scales:scale:0:R:o1': item('scales:scale:0:R:o1', 'R', 100, ago) } });
    const t = await firstTakeOf(page, () => openKeySession(page, 0));
    starts.push(t.bpm);
    await page.context().close();
  }
  judge('L-157', [[`start after 1 day ♩${starts[0]} vs after 20 days ♩${starts[1]}: no drop from time away alone`, starts[1] >= starts[0]]]);
  gate();
});

test('a new technique item starts in free time, then quarters, then tempo (topic level and key session) @pacing', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/drills');
  step('free: hub');
  await page.locator('[data-practice-view="topic"]').click({ timeout: 20_000 });
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').first().click({ timeout: 20_000 });
  await startLevel(page, 'scales-1');
  step('free: level started');
  await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
  const free = await page.locator('[data-rubato-stage="free"]').isVisible({ timeout: 10_000 }).catch(() => false);
  const sh = await shot(page, 'tempo-new-item-free-390');
  step(`free: topic level free=${free}`);
  await page.evaluate(() => localStorage.removeItem('toneturn.drillsOpen.v1')); // ACC-HARNESS: no reopen of the topic run
  await page.goto('about:blank'); // ACC-HARNESS: a real reload
  await openKeySession(page, 7);
  step('free: G key session intro');
  const intro = await textOf(page, '[data-coach-intro]');
  await page.locator('[data-coach-start]').click();
  const t = await playTake(page, (await page.evaluate(() => (window as unknown as { __ttTakes?: number }).__ttTakes ?? 0)), {}, 90_000);
  judge('L-156, S-052', [
    [`a new scale level in Drills opens in free time (${free})`, free],
    [`a fresh learner's key session (G) starts untimed too (first take: ${t.kind} ♩${t.bpm} ${t.itemId}; intro "${intro.split('\n').slice(2, 4).join(' ')}")`, t.kind === 'free'],
  ], sh);
  gate();
});

test('settings: no learning-rate / pace control; fingering stop; no slow-mastery block (what the learner can reach)', async ({ page }) => {
  await boot(page);
  await seed(page);
  await page.goto('/#/settings/learning'); // ACC-HARNESS: settings is a hub now
  await page.locator('[data-group="learning"]').first().waitFor({ timeout: 20_000 });
  const g = page.locator('details[data-group="learning"]');
  if ((await g.count()) && !(await g.first().evaluate((d) => (d as HTMLDetailsElement).open))) await g.first().locator('summary').click();
  await page.waitForTimeout(800);
  await page.locator('[data-group="learning"]').first().scrollIntoViewIfNeeded();
  const tx = await page.locator('[data-group="learning"]').first().innerText();
  const sh = await shot(page, 'tempo-settings-learning-390');
  // owner 2026-12-08 (L-155): "Learning pace: Auto" plus "Reset my pace" behind a confirm; no manual speed slider
  const pc = page.locator('[data-pace-card]');
  const auto = (await pc.count()) > 0 && /Auto/.test(await pc.innerText());
  const slider = (await pc.locator('input[type="range"]').count()) > 0;
  let confirmed = false;
  if (await pc.locator('[data-pace-reset]').count()) {
    await pc.locator('[data-pace-reset]').click();
    const asked = await pc.locator('[data-pace-confirm]').isVisible();
    await pc.locator('[data-pace-reset-yes]').click();
    confirmed = asked && (await pc.locator('[data-pace-reset-done]').isVisible({ timeout: 3000 }).catch(() => false));
  }
  const shPace = await shot(page, 'tempo-settings-pace-390');
  judge('L-155, S-057', [
    [`Settings → Learning shows the learning pace as Auto, with no manual speed slider (auto ${auto}, slider ${slider})`, auto && !slider],
    [`"Reset my pace" asks first, then resets (${confirmed})`, /Reset my pace/.test(tx) && confirmed],
  ], shPace);
  judge('L-019, S-053', [[`Settings offers fingering work (Fingering coach card)`, /Fingering coach/i.test(tx)]], sh);
  manual('L-160, S-060', 'A T2+ learner with a reliable ≥3 notes/s: after ~10 min of climbing, the session should drop to a slow accuracy block (½ → ⅓ → ¼ tempo) with a "slow mastery" 0–100 score. Not reachable in one automated session; play a 20-min key session and look for the slow block and score.');
  manual('L-158, S-055', 'Play one clean take on C major RH; wait ≥ 1 hour (same day); play it again: the stage strip / item page should mark the take as cold (a "cold" note in the take history), and the take counts as a new measurement.');
  manual('L-159', 'Calibration thresholds per user: compare the take-grade tolerances of the two calibration accounts on the same item; they should differ by their measured spread.');
  manual('S-046, S-047', 'Signed in on two devices: play C major RH on device A to a new best; within ~15 s device B (after 5 min away or a restart) starts that item at the same tempo.');
  manual('S-048', 'Hit the item limit twice in a session (or no new peak over 3 sessions on 2 days): the next visit must be a burst take (2→4→8 note groups, then a link take).');
  manual('S-049, L-033', 'After an item is acquired, later visits vary the feel (swing, 12/8, accents; every third straight) with a feel chip on the stage strip.');
  manual('S-051', 'In a 20-min session count challenge takes: at most 2, none in the last 5 minutes, one after minute 8.');
  manual('S-056, S-058', 'Item pass needs a clean cold take on a later day than the first target day; the start tempo uses the reliable tempo (highest clean in 2 of 3 takes on 2 days), not a single peak. Multi-day: play a single lucky peak, return the next day and check the start is not 0.9 × that peak.');
  manual('S-059', 'Session start: the first take should be a slow soft legato warm-up (~50–60 % tempo), then the cold opening at 90 %, then 1–2 steps up.');
  manual('S-061', 'Play a long session with growing velocity spread and timing drift (fatigue): the coach should stop climbing and offer a soft take or rest with "continue anyway".');
  manual('S-062', 'Internal thresholds per tempo band (T1–T2 / T3–T4 / T5+): at ♩60 vs ♩160 the same 25 ms spread should grade differently.');
  gate();
});

test('floor: four misses at the lowest tempo → hands separately, then leave it for today @pacing', async ({ page }) => {
  await boot(page);
  await seed(page, { drillItems: { 'scales:scale:0:RL:o1': item('scales:scale:0:RL:o1', 'RL', 44, 1), 'scales:scale:0:R:o1': item('scales:scale:0:R:o1', 'R', 44, 1) } });
  await openKeySession(page, 0);
  await page.locator('[data-coach-start]').click();
  let last = 0;
  const seen: string[] = [];
  const bpms: number[] = [];
  for (let k = 0; k < 7; k++) {
    const r = await flowTake(page, k + 1, last, 'miss', { wrong: { 1: 61, 3: 63, 5: 66, 7: 68 }, miss: [2, 4, 9] }).catch(() => null);
    if (!r) break;
    last = r.take.id;
    seen.push(`${r.take.itemId.replace('scales:scale:0:', '')}@${r.take.bpm}: ${r.after.slice(0, 60)}`);
    // (a free-time take has no tempo: ♩0 is not "below ♩40" — ACC-HARNESS 2026-12-08)
    if (r.take.kind === 'timed') bpms.push(r.take.bpm);
    if (/leave it for today|hands separately|one hand/i.test(r.after)) break;
  }
  judge('S-041', [
    [`tempo never goes below ♩40 (${bpms.join(',')})`, bpms.every((b) => b >= 40)],
    [`after repeated misses near ♩40 the coach goes hands separately or "Let's leave it for today" (${seen.join(' | ')})`, seen.some((s) => /leave it for today|hands separately|:R@|:L@|one hand/i.test(s))],
  ]);
  gate();
});
