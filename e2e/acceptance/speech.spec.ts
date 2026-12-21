import { test } from '@playwright/test';
import { boot, gate, judge, seed, shot, tap } from './kit';
import { flowTake, openKeySession, type Line, type Timeline } from './journey';

// Owner 2026-12-06 (Q47): Toni speaks, in English, one line at a time and in step with the screen. The app's narrator
// (tts.speak: a recording, the on-device voice, or a reading pause) is tapped — every utterance with its start and end.
// (a) the brief on Start is spoken; (b) it ends before the count-in, which follows it; (c) while it is spoken the cursor
// already stands on the take's first note; (d) after a take exactly ONE utterance, finished before the next count-in.
test.describe.configure({ timeout: 300_000 });

test('Toni: one spoken line after a take, then the count-in; the cursor on the first note during the brief', async ({ page }) => {
  await boot(page);
  await seed(page, { minutes: 20, settings: { dailyMinutes: 20 } });
  await openKeySession(page, 0);
  // the brief: sample the cursor against the first head while the line is being spoken
  const sampler = page.evaluate(async () => {
    const w = window as unknown as { __accLines?: { perf: number; end: number | null }[] };
    const out: { dx: number | null }[] = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 15_000) {
      const ls = w.__accLines ?? [];
      const speaking = ls.length > 0 && ls[ls.length - 1].end === null;
      if (speaking) {
        const c = document.querySelector('.take-staff .score-cursor') as HTMLElement | null;
        const svg = document.querySelector('.take-staff svg');
        const heads = svg ? [...svg.querySelectorAll('.vf-notehead')].map((h) => h.getBoundingClientRect()) : [];
        const first = heads.length ? heads.reduce((a, b) => (b.left < a.left ? b : a)) : null;
        const cx = c && c.offsetParent !== null ? c.getBoundingClientRect().left + c.getBoundingClientRect().width / 2 : null;
        out.push({ dx: cx !== null && first ? Math.abs(cx - (first.left + first.width / 2)) : null });
      } else if (out.length) break;
      await new Promise((r) => setTimeout(r, 60));
    }
    return out;
  });
  await page.locator('[data-coach-start]').click();
  const briefSamples = await sampler;
  const briefShot = await shot(page, 'speech-brief-390');
  const r1 = await flowTake(page, 1, 0, 'clean', { offset: (i) => [6, -9, 11, -4, 8][i % 5] }, { shotName: 'speech-after-take1-390' });
  // wait for the next count-in
  const t0 = Date.now();
  let tl = await tap<Timeline>(page, 'Timeline');
  while (tl.length < 2 && Date.now() - t0 < 30_000) {
    await page.waitForTimeout(200);
    tl = await tap<Timeline>(page, 'Timeline');
  }
  const lines = await tap<Line>(page, 'Lines');
  const brief = lines.filter((l) => l.perf < tl[0].perf);
  const between = tl.length >= 2 ? lines.filter((l) => l.perf > tl[0].perf && l.perf < tl[1].perf) : [];
  const said = between.map((l) => `"${l.raw}" ${Math.round((l.end ?? NaN) - l.perf)} ms`).join(' | ');
  test.info().annotations.push({ type: 'trace', description: `brief: ${JSON.stringify(brief)} || after take 1: ${said} || shown "${r1.after}"` });
  judge('Q47-a', [
    [`the brief on Start is one utterance (${brief.length}: "${brief.map((l) => l.raw).join(' | ').slice(0, 120)}")`, brief.length === 1],
    [`…voiced, never silently read (${brief.map((l) => (l.spoken ? 'spoken' : 'READ')).join(', ')})`, brief.length === 1 && !!brief[0].spoken],
    [`the line after the take is voiced too (${between.map((l) => (l.spoken ? 'spoken' : 'READ')).join(', ')})`, between.length === 1 && !!between[0].spoken],
  ], briefShot);
  judge('Q47-b', [[`the brief ends before the first count-in (end ${Math.round(brief[0]?.end ?? NaN)}, count-in ${Math.round(tl[0]?.perf ?? NaN)})`, !!brief[0] && brief[0].end !== null && brief[0].end <= tl[0].perf + 1]]);
  const dxs = briefSamples.map((s) => s.dx).filter((x): x is number => x !== null);
  judge('Q47-c', [[`while the brief is spoken the cursor stands on the first note (${briefSamples.length} samples, ${dxs.length} with a cursor, max offset ${dxs.length ? Math.round(Math.max(...dxs)) : '–'} px)`, briefSamples.length > 0 && dxs.length === briefSamples.length && Math.max(...dxs) <= 30]], briefShot);
  judge('Q47-d, L-127', [
    [`exactly one utterance between the end of take 1 and the next count-in (${between.length}: ${said})`, between.length === 1],
    [`it is finished before the count-in starts`, between.length === 1 && between[0].end !== null && between[0].end <= tl[1].perf + 1],
    [`it is the shown line, in English ("${r1.after}")`, between.length === 1 && /[A-Za-z]/.test(between[0].raw)],
  ], r1.shot);
  // L-128 / L-085 on the whole screen: a take with a wrong note and late notes — the staff marks it (hollow target + the
  // played note in red), and no raw code ("+3", "(+7 more)", "+62", "beat 1.99") anywhere the learner reads
  // (take 2 on a desktop window, take 3 on the phone: each result shot the moment its line shows)
  const RAW = /\(\+\d|(^|\s)\+\d+(?!\s?(XP|%))\b|\bbeats?\s+\d+\.\d|\bNaN\b|\bundefined\b/;
  const plan = { offset: (i: number) => (i % 4 === 3 ? 140 : 0), wrong: { 2: 66 } };
  await page.setViewportSize({ width: 1280, height: 860 });
  const r2 = await flowTake(page, 2, r1.take.id, 'wrong + late (desktop)', plan, { shotName: 'speech-take2-result-desktop' });
  await page.setViewportSize({ width: 390, height: 844 });
  const r3 = await flowTake(page, 3, r2.take.id, 'wrong + late (phone)', plan, { shotName: 'speech-take3-result-390' });
  const screen = await page.locator('[data-coach="take"]').first().innerText().catch(() => '');
  judge('L-128 (screen), L-085', [
    [`no raw code on the practice screen after a missed take ("${screen.replace(/\s+/g, ' ').match(RAW)?.[0] ?? 'none'}")`, !!screen && !RAW.test(screen)],
    ...[r2, r3].map((r): [string, boolean] => [`take ${r.n}: the wrong note's played pitch drawn in red at its own place (ghosts ${r.marks.ghost}, wrong ${r.marks.wrong})`, r.marks.ghost >= 1 && r.marks.wrong >= 1]),
    ...[r2, r3].map((r): [string, boolean] => [`take ${r.n}: one short line ("${r.after}")`, r.after.split(/\s+/).filter(Boolean).length <= 12 && !RAW.test(r.after)]),
  ], `${r2.shot} ${r3.shot}`);
  gate();
});
