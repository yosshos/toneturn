import { test } from '@playwright/test';
import { boot, gate, instrument, judge, manual, seed, shot, tap } from './kit';
import { flowTake, type Line, type TakeRec, type Timeline } from './journey';

// AREA: timing cue & count-in, and the spiral (by topic) rows of the key session area. Scales by topic: twelve takes,
// hands-free; the brief cards, the count-ins, the keys rotating and coming back.
test.describe.configure({ timeout: 600_000 });

const MAELZEL = [40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 126, 132, 138, 144, 152, 160, 168, 176, 184, 192, 200, 208];
const keyOf = (id: string) => id.split(':')[2] ?? '?';

test('by topic (scales): twelve hands-free takes — spiral rotation, briefs, count-ins @pacing', async ({ page }) => {
  test.setTimeout(900_000);
  await boot(page);
  await seed(page, { minutes: 20, settings: { dailyMinutes: 20 } });
  await page.goto('/#/drills');
  await instrument(page);
  await page.locator('[data-practice-view="topic"]').click();
  await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').first().click();
  await page.locator('[data-coach-open="scales"]').click();
  await page.locator('[data-coach-intro]').waitFor({ timeout: 30_000 });
  const introShot = await shot(page, 'ci-topic-intro-390');
  await page.locator('[data-coach-start]').click();
  const recs: TakeRec[] = [];
  let last = 0;
  // ACC-HARNESS (2026-12-08): twelve takes, then on (up to sixteen) until a key comes back: a challenge take on the way
  // shifts the rotation by one, and the re-entry then fell just past take 12
  const keyBack = () => {
    const ks = recs.map((r) => keyOf(r.take.itemId));
    return ks.some((k, i) => i > 1 && ks.slice(0, i - 1).includes(k) && ks[i - 1] !== k);
  };
  for (let k = 0; k < 16 && (k < 12 || !keyBack()); k++) {
    const r = await flowTake(page, k + 1, last, 'clean', { waitBrief: true }, k === 0 ? { shotName: 'ci-topic-take1-390' } : {});
    recs.push(r);
    last = r.take.id;
    if (await page.locator('[data-coach-end]').count()) break;
  }
  const tl = await tap<Timeline>(page, 'Timeline');
  const brief = await tap<{ perf: number; on: boolean; text: string }>(page, 'Brief');
  const lines = await tap<Line>(page, 'Lines');
  const seq = recs.map((r) => `${r.take.itemId.replace('scales:', '')}@${r.take.bpm}`);
  test.info().annotations.push({ type: 'trace', description: seq.join(' ') + ' || briefs: ' + brief.filter((b) => b.on).map((b) => Math.round(b.perf)).join(',') });
  const keys = recs.map((r) => keyOf(r.take.itemId));
  judge('L-004, S-020', [[`by topic the same exercise rotates through keys (keys: ${keys.join(',')})`, new Set(keys).size >= 2], [`and returns to a key after a break (a key seen again after another: ${keys.some((k, i) => i > 1 && keys.slice(0, i - 1).includes(k) && keys[i - 1] !== k)})`, keys.some((k, i) => i > 1 && keys.slice(0, i - 1).includes(k) && keys[i - 1] !== k)]]);
  const firstSwitch = keys.findIndex((k) => k !== keys[0]);
  judge('S-017', [[`a new slot stays until 2 clean pulsed takes before rotating (first key change after take ${firstSwitch})`, firstSwitch >= 2]]);
  // re-entry: first take back on a key is one Maelzel mark below the last tempo there
  const reentries: string[] = [];
  let reOk = true;
  for (let i = 1; i < recs.length; i++) {
    const k = keys[i];
    if (keys[i - 1] === k) continue;
    // ACC-HARNESS (2026-12-08): a challenge take ("Let's try something harder", off the grid, e.g. ♩91) is a probe, not
    // the session tempo: the reference is the last ordinary take on that slot
    const isChallenge = (j: number) => j > 0 && /harder|challenge/i.test(recs[j - 1].after);
    const prev = recs.slice(0, i).map((r, j) => ({ r, j })).filter((x) => keyOf(x.r.take.itemId) === k && x.r.take.itemId === recs[i].take.itemId && x.r.take.bpm > 0 && !isChallenge(x.j));
    if (!prev.length) continue;
    const before = prev[prev.length - 1].r.take.bpm;
    const now = recs[i].take.bpm;
    const want = [...MAELZEL].reverse().find((m) => m <= before - 2) ?? before - 2;
    reentries.push(`${k}: ♩${before} → ♩${now} (one mark below = ♩${want})`);
    if (now !== want) reOk = false;
  }
  judge('S-019', [[`a re-entered slot starts one mark below the session tempo (${reentries.join('; ') || 'no re-entry seen'})`, reentries.length > 0 && reOk]]);
  // briefs: shown only on a kind's first appearance; an open brief starts its count-in by itself in ~4 s
  const ons = brief.filter((b) => b.on);
  // the harness plays nothing while a brief is open (waitBrief), so the card closes only when the take starts by itself:
  // timed from when the card is up AND Toni's line over it has ended (the countdown waits for him), to the card closing
  const auto = ons.map((b) => {
    const off = brief.find((x) => !x.on && x.perf > b.perf);
    if (!off) return -1;
    const over = lines.filter((l) => l.perf < off.perf && (l.end ?? 0) > b.perf).map((l) => l.end ?? b.perf);
    return Math.round(off.perf - Math.max(b.perf, ...over));
  });
  const kinds = recs.map((r) => r.take.itemId.split(':').slice(0, 2).join(':') + ':' + r.take.itemId.split(':').slice(3).join(':'));
  const newKinds = kinds.filter((k, i) => kinds.indexOf(k) === i).length;
  judge('S-155', [[`an open brief card in the flowing run counts in by itself after ~4 s (brief → count-in ms: ${auto.join(',') || 'no brief card shown'})`, auto.length > 0 && auto.every((a) => a >= 2500 && a <= 7000)]]);
  judge('S-156', [[`return visits get no brief card (brief cards ${ons.length} for ${newKinds} new kinds over ${recs.length} takes)`, ons.length <= newKinds]]);
  judge('S-158', [[`between takes of the same task nothing waits for a press (${recs.length} takes, no press)`, recs.length >= 10]]);
  const lineEnds = tl.map((t, i) => {
    const before = lines.filter((l) => l.perf < t.perf && (i === 0 || l.perf > tl[i - 1].perf));
    return before.length ? Math.round(t.perf - Math.max(...before.map((l) => l.end ?? Infinity))) : null;
  });
  judge('L-136 (topic), S-163', [[`count-ins wait for Toni (count-in − last line end, ms: ${lineEnds.map((x) => x ?? '-').join(',')})`, lineEnds.every((x) => x === null || x >= 0)]]);
  judge('L-088 (topic), S-162', [[`count-in clicks on every take (clicks before beat 1: ${tl.map((t) => t.clicks.filter((c) => c.t < t.responseAt - 0.01).length).join(',')})`, tl.length > 0 && tl.every((t) => t.clicks.filter((c) => c.t < t.responseAt - 0.01).length >= 2)]]);
  manual('S-018', 'Topic session with ≥2 angles in the set (e.g. scale + broken 3rds): never two visits of the same angle in a row. Watch 10 visits.');
  manual('S-021, S-033', 'By topic → Symmetric (whole-tone / diminished / augmented): only distinct transpositions rotate (whole-tone 2 keys, diminished 3, augmented 4).');
  manual('S-023', 'Hands-together takes where the LH alone lags RH by > 12 %: the rotation adds one LH visit per session.');
  manual('S-024', 'Small-hands profile flag: octaves broken, 10ths → 3rds, leaps ≤ 2 octaves.');
  manual('S-027', 'Create a custom drill (degrees typed): it runs like a built-in drill (12 keys, tempo ladder, metrics).');
  manual('S-035', 'Switch-drill rotation tiers: tier 4 opens from technique level 4–5, tier 5 from 6+, capped at T3.');
  manual('S-006', 'Near the end of a key session (last ~3 min): a closing visit returns to the scale\'s first open stage / A-6 (at most two takes at the target).');
  manual('S-009', 'Pass the probe for C major 3rds; open G major: the 3rds rung opens with the probe at comfort and skips RH / LH on a clean take.');
  manual('S-015', 'Inside a key the coach prefers never-touched rungs, then the lowest share of target, then longest ago — never the rung just passed. Watch the rung order over a 20-min session.');
  manual('L-010', 'When the session time runs out mid-climb: no "session over, we\'ll return" followed by the same item, and no "raise tempo" followed by a sudden switch.');
  manual('L-011', 'Practise 2× the planned time on Monday; Tuesday\'s plan rebalances areas toward the target mix and never caps more practice.');
  manual('L-006', 'The daily workout introducing chord progressions for the first time: the first item is a plain progression (no extensions, no tritone sub, slow).');
  manual('L-005', 'Daily workout / key session order: scale before its arpeggio, modes after major, plain ii–V–I before its tritone-sub version.');
  manual('L-008, S-029, S-063', 'With C major weak (seed low clean tempo) and other keys strong, "Focus on weak keys" on: today\'s key workout and the topic order serve C first; weak keys highlighted on the 12-key map.');
  void introShot;
  gate();
});
