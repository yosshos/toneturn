import { expect, test, type Page } from '@playwright/test';
import { seed } from '../acceptance/kit';
import { goTo, jazzLearner, LANG, open } from './kit';

// The classical fixes of 2026-12-25 (branch worktree-agent-a5fb2933a883b9d42), seen and played in real time:
//  chopin:    the Prelude in E minor with its tempo at the target: one loud, dry take and one ordinary take (the result line of a take
//             whose notes are right and whose touch is not, the box with its text), then the take screen;
//  invention: Invention No. 1, the left hand failing twice: the offer of one hand, taking it, two clean one-hand takes, back to both
//             hands, the hand control and the Pause screen;
//  leveltest: the level test's strip after a rough take.
// Pictures after every take are taken by the diary (kit.ts); here the extra ones carry a name.
/** The piece's chunks at the target tempo (the music stage: marks are graded from 80 percent of it). */
const atTarget = (page: Page, id: string, from?: number) =>
  page.evaluate(async ([id, from]) => {
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const store = await imp('/src/storage/pieceStore.ts');
    const ps = await store.loadPieces();
    for (const sp of ps)
      if (sp.id === id) {
        for (const c of sp.plan.chunks) c.tempo = sp.plan.target;
        // (the passage to practise: the chunks before `from` are done at the target, the next two are open)
        if (from !== null && from !== undefined)
          sp.plan.chunks.forEach((c: { from: number; status: string; best: number }, i: number) => {
            const k = Math.floor(from / 4);
            if (c.from < from) [c.status, c.best] = ['done', sp.plan.target];
            else if (i <= k + 1) c.status = 'open';
          });
      }
    await store.savePieces(ps);
  }, [id, from ?? null] as const);

test('chopin: loud and dry, then ordinary', async ({ page }) => {
  const run = await open(page, `chopin${LANG === 'he' ? '-he' : ''}`);
  const id = (await jazzLearner(page, { piece: 'chopin-28-04' }))!;
  // (the plan is made when the piece is first opened and its first take is stored: one take, then the passage and tempo are set)
  await goTo(page, `#/repertoire/score/${encodeURIComponent(id)}`);
  await run.drive({ takes: 1, ms: 6 * 60_000, plan: () => ({ how: 'clean' }) });
  await atTarget(page, id, 12);
  await page.reload();
  await run.drive({ takes: 1, ms: 6 * 60_000, plan: () => ({ how: 'clean', vel: 105, dry: 0.25 }) });
  await run.shot('chopin-loud-dry-strip');
  await run.drive({ takes: 1, ms: 6 * 60_000, plan: () => ({ how: 'clean' }) });
  await run.shot('chopin-ordinary-strip');
  await run.finish();
});

test('invention: the left hand fails twice', async ({ page }) => {
  const run = await open(page, `invention${LANG === 'he' ? '-he' : ''}`);
  const id = (await jazzLearner(page, { piece: 'bach-invention-01' }))!;
  await atTarget(page, id);
  await goTo(page, `#/repertoire/score/${encodeURIComponent(id)}`);
  const offer = page.locator('[data-piece-hands-offer]');
  for (let i = 0; i < 4 && !(await offer.count()); i++) {
    await run.drive({ takes: 1, ms: 6 * 60_000, plan: () => ({ how: 'broken', hand: 'L', share: 0.3 }) });
    run.log(`failed take ${i + 1}; offer on the screen: ${await offer.count()}`);
  }
  await run.shot('offer');
  if (!(await offer.count())) run.script.push('no offer of one hand after the failed takes');
  else {
    await offer.first().click({ timeout: 4000 }).catch((e) => run.script.push(`the offer could not be pressed: ${String(e).slice(0, 80)}`));
    run.log(`hand control after the offer: ${await page.locator('[data-piece-hands-pick]').getAttribute('data-piece-hands-pick')}`);
    // (the untimed passes in between are the coach's own; the hand takes count when they are timed)
    for (let i = 0; i < 8 && (await page.locator('[data-piece-hands-pick]').first().getAttribute('data-piece-hands-pick').catch(() => 'both')) !== 'both'; i++) await run.drive({ takes: 1, ms: 6 * 60_000, plan: () => ({ how: 'clean' }) });
    await page.waitForTimeout(800);
    const pick = await page.locator('[data-piece-hands-pick]').first().getAttribute('data-piece-hands-pick').catch(() => null);
    run.log(`hand control after two clean one-hand takes: ${pick}`);
    if (pick !== 'both') run.script.push(`after two clean one-hand takes the hand control says ${pick}, not both`);
    await run.shot('back-to-both');
    // the control in Pause: a take runs, Pause is pressed
    const pause = page.locator('[data-piece-pause]').first();
    await pause.waitFor({ state: 'visible', timeout: 120_000 });
    await pause.click();
    await page.waitForTimeout(700);
    await run.shot('paused', { during: true });
    await page.locator('[data-piece-resume]').first().click({ timeout: 5000 }).catch(() => {});
  }
  await run.finish();
});

const LEARNER = { soundQuality: 'standard', headphones: true, midiSoundAsked: true, dailyMinutes: 15, courseStart: { keys: { legacy: true, report: 'well' } }, pathMode: 'choose', courseTracks: { keys: { tracks: ['jazz'], electives: [] } }, courses: ['keys'], intake: { v: 1, at: new Date().toISOString(), music: 3, singing: 1, theory: 3, reading: 2, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 15, goal: 'jazz', leaveOut: [], packs: [], noSing: true, noMic: true } };

test('leveltest: the strip after a rough take', async ({ page }) => {
  const run = await open(page, `leveltest${LANG === 'he' ? '-he' : ''}`);
  await seed(page, { lang: LANG, minutes: 15, settings: LEARNER, progress: { xp: 40, history: [{ lessonId: 'technique', lessonVersion: 1, sessionId: 's1', completedAt: new Date(Date.now() - 864e5).toISOString(), firstTry: 5, total: 6, xp: 40, missed: [] }] } } as never);
  await goTo(page, '#/drills');
  await page.locator('[data-drills-test]').first().click({ timeout: 60_000 });
  await page.locator('[data-test-start-scope], [data-scope-start], [data-test-resume]').first().click({ timeout: 20_000 }).catch(() => {});
  await page.locator('[data-test-resume]').first().click({ timeout: 5_000 }).catch(() => {});
  await run.drive({ takes: 1, ms: 5 * 60_000, plan: () => ({ how: 'broken', share: 0.5 }) });
  await run.shot('level-test-strip');
  await expect(page.locator('body')).toBeVisible();
  await run.finish();
});
