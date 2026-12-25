import { test, type Page } from '@playwright/test';
import { seed } from '../acceptance/kit';
import { goTo, LANG, open } from './kit';

// A finished part of the level test is in the progress record the moment it ends (reviewer 3, 2026-12-25: he left from the result
// page and lost 13 placed areas). Every way out, at a part's end and at the test's end, on the real store: Back, the menu, a
// reload, the page closed. The test is put one check before its end; "Too hard" ends it.
const LEARNER = { soundQuality: 'standard', headphones: true, midiSoundAsked: true, dailyMinutes: 15, courseStart: { keys: { legacy: true, report: 'well' } }, pathMode: 'choose', courseTracks: { keys: { tracks: ['jazz'], electives: [] } }, courses: ['keys'], intake: { v: 1, at: new Date().toISOString(), music: 3, singing: 1, theory: 3, reading: 2, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 15, goal: 'jazz', leaveOut: [], packs: [], noSing: true, noMic: true } };
/** Play the engine to one check before the end of its first part, or of the whole test, and keep that as the saved test. */
const nearEnd = (page: Page, whole: boolean) =>
  page.evaluate(async (whole) => {
    const I = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const [U, T, R, S] = [await I('/src/ui/levelTestUnits.ts'), await I('/src/engine/testUnits.ts'), await I('/src/engine/levelTest/run.ts'), await I('/src/ui/levelTestSaved.ts')];
    const units = U.levelTestUnitsOf({ ds: { instrument: 'piano', keyOrder: 'fifths-up' }, noJazz: false, tracks: ['jazz'], byMic: false });
    const catalogue = String(units.reduce((h: number, u: { steps: unknown[]; levels: unknown[] }) => (h * 31 + u.steps.length + u.levels.length * 7) >>> 0, units.length));
    const ctx = { units, edges: T.testEdges(units), known: () => null, knownArea: () => null, practice: () => null, selfLevel: 4, cleanSteps: new Set(), use: { takes: {} }, keysOf: (id: string, at?: { level: number }) => (at ? T.stepKeysAt(id, at.level) : T.stepKeys(id)), secondsOf: () => 45 };
    let st = R.openLevelTest({ kind: 'course' }, ctx, { seed: 'p', catalogue });
    for (let i = 0; i < 400; i++) {
      const s = R.nextProbe(st, ctx);
      if (s.kind === 'sitting-end') st = R.nextSitting(s.state);
      if (s.kind !== 'probe') continue;
      const missed = R.nextProbe(R.recordTake(s.state, ctx, 'miss'), ctx);
      if (missed.kind === 'done' || (!whole && missed.kind === 'sitting-end')) return S.saveTest('keys', s.state), Object.keys(s.state.units).length;
      st = R.recordTake(s.state, ctx, s.probe.level <= 5 ? 'clean' : 'miss');
    }
    return 0;
  }, whole);
const placed = (page: Page) =>
  page.evaluate(async () => {
    const I = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const p = await (await I('/src/ui/services.ts')).store.loadProgress();
    return Object.entries((p.axisRows?.['ax:keys:store']?.placedTier ?? {}) as Record<string, { t?: number }>).map(([k, r]) => `${k} ${r.t}`);
  });

for (const whole of [false, true])
  for (const way of ['back', 'menu', 'reload', 'close'] as const)
    test(`level test, ${whole ? 'the whole test' : 'a part'} ends, left by ${way}`, async ({ page, context }) => {
      const run = await open(page, `part-${whole ? 'test' : 'part'}-${way}`);
      await seed(page, { lang: LANG, minutes: 15, settings: LEARNER, progress: { xp: 40, history: [{ lessonId: 'technique', lessonVersion: 1, sessionId: 's1', completedAt: new Date(Date.now() - 864e5).toISOString(), firstTry: 5, total: 6, xp: 40, missed: [] }] } } as never);
      await goTo(page, '#/home');
      run.log(`one check before the end: ${await nearEnd(page, whole)} sub-areas asked`);
      await goTo(page, '#/drills');
      await page.locator('[data-drills-test]').first().click({ timeout: 60_000 });
      await page.locator('[data-test-start-scope], [data-scope-start], [data-test-resume]').first().click({ timeout: 20_000 }).catch(() => {});
      await page.locator('[data-test-resume]').first().click({ timeout: 5_000 }).catch(() => {});
      const end = page.locator('[data-test-sitting-end], [data-lt-result]').first();
      for (let i = 0; i < 25 && !(await end.count()); i++) {
        await page.locator('[data-test-too-hard]').first().click({ timeout: 15_000 }).catch(() => {});
        await page.waitForTimeout(400);
      }
      if (!(await end.count())) return void (run.script.push('the end of the part was not reached'), await run.finish());
      await page.waitForTimeout(700);
      await run.shot('end');
      let now = page;
      if (way === 'back') await page.getByRole('button', { name: /^(Back|חזרה)$/ }).first().click();
      else if (way === 'menu') await page.getByRole('button', { name: /^(Today|היום)$/ }).first().click();
      else if (way === 'reload') await page.reload();
      else {
        now = await context.newPage();
        await page.close();
        await now.goto(`/?lang=${LANG}#/home`);
      }
      await now.waitForTimeout(2500);
      const got = await placed(now);
      run.log(`left by ${way}: placed ${got.join(', ') || 'nothing'}`);
      if (!got.length) run.fault(`the ${whole ? 'test' : 'part'} was lost (left by ${way})`);
      if (way !== 'close') await run.finish();
    });
