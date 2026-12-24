import { test } from '@playwright/test';
import { seed } from '../acceptance/kit';
import { blockLine, goTo, LANG, open, savedBlocks } from './kit';

// Someone new to the piano (owner 2026-12-24): the entry as he meets it (nothing preselected, his goal asked, the first lesson's
// keyboard), then one whole daily workout at Level 0 to its closing screen, and "Too hard" answered there.
test('a new beginner enters the piano course', async ({ page }) => {
  const run = await open(page, 'beginner-entry');
  await page.goto(`/?lang=${LANG}`);
  const click = async (sel: string, ms = 20_000) => page.locator(sel).first().click({ timeout: ms });
  await click('[data-ob="start"]', 90_000);
  await click('[data-ob="listen"]');
  await page.locator('[data-ob="taste-0"]:not([disabled])').waitFor({ timeout: 30_000 });
  await click('[data-ob="taste-0"]');
  await click('[data-ob="taste-next"]');
  await click('[data-ob="course-keys"]');
  await click('[data-ob="courses-next"]');
  await page.locator('[data-report="new"]').waitFor();
  await run.shot('where');
  await click('[data-report="new"]');
  await page.locator('[data-track-opt]').first().waitFor();
  await page.waitForTimeout(500);
  await run.shot('tracks');
  if (await page.locator('[data-track-opt][aria-pressed="true"], [data-track-opt][aria-checked="true"]').count()) run.fault('a track is preselected for someone new');
  await click('[data-track-opt="classical"]');
  await click('[data-tracks-next]');
  // the opener, the keyboard check: on to the first lesson
  for (let i = 0; i < 14 && !(await page.locator('[data-named-keys]').count()); i++) {
    await page.waitForTimeout(1200);
    const next = page.locator('[data-opener-start], [data-cs-setup-skip], [data-setup-next], .opener .btn.primary, main.onboarding .btn.primary, [data-course-hero] .btn.primary, [data-brief-play]').first();
    if (await next.isVisible().catch(() => false)) await next.click({ timeout: 3000 }).catch(() => {});
    await run.shot(`on-the-way-${i}`);
  }
  await page.locator('[data-named-keys]').waitFor({ timeout: 30_000 }).catch(() => run.script.push('the first lesson with the named keyboard was not reached'));
  await run.shot('first-lesson');
  await run.finish();
});

test('a new beginner plays one daily workout', async ({ page }) => {
  const run = await open(page, 'beginner-workout');
  const minutes = Number(process.env.PLAY_MINUTES ?? 20);
  const now = new Date().toISOString();
  await seed(page, {
    lang: LANG,
    minutes,
    settings: {
      soundQuality: 'standard', headphones: true, midiSoundAsked: true, dailyMinutes: minutes, courseStart: { keys: { legacy: true, report: 'new' } }, pathMode: 'choose', courseTracks: { keys: { tracks: ['jazz'], electives: [] } }, styleFocus: { keys: { main: 'jazz', also: [] } }, courses: ['keys'],
      intake: { v: 1, at: now, music: 0, singing: 1, theory: 0, reading: 0, plays: ['keys'], priorities: null, motivation: 'learn', minutes, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true },
    },
    progress: { xp: 0 },
  } as never);
  await goTo(page, '#/home');
  await page.locator('.wk-start').first().waitFor({ timeout: 90_000 });
  await page.waitForTimeout(1500);
  await run.shot('today');
  await page.locator('.wk-start').first().click();
  await page.waitForTimeout(1200);
  run.log(`the app's plan:\n    ${(await savedBlocks(page)).map(blockLine).join('\n    ')}`);
  // a beginner: every third take has a wrong note
  const stop = await run.drive({ plan: (k) => (k % 3 === 0 ? { how: 'slip' } : { how: 'clean' }), ms: 40 * 60_000 });
  await page.waitForTimeout(1500);
  await run.shot('closing');
  await page.locator('[data-feedback="hard"]').first().click({ timeout: 10_000 }).catch(() => run.script.push('no "Too hard" on the closing screen'));
  await page.waitForTimeout(400);
  run.log(`Too hard: ${await page.locator('[data-feedback-line]').first().innerText().catch(() => '(no answer)')}`);
  await run.shot('too-hard');
  run.checkWorkout(stop);
  await goTo(page, '#/repertoire');
  await page.waitForTimeout(1500);
  await run.shot('repertoire');
  await run.finish();
});
