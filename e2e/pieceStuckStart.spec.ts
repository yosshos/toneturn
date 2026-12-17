// Owner-blocking bug 2026-12-17 (0.218): Czerny Op. 599 No. 21, "The music" 7/10, "Next part — bars 13–16": Toni says nothing,
// no count-in, notes are never registered, Pause → Resume does not help. This spec opens the owner's own piece state
// (tests/fixtures/czerny599-21-2026-12-17.json: the plan, the staged flow, the days) on a stub MIDI keyboard and asks, for
// every way the machine can differ (speech that never settles / settles / fails, the audio output suspended, the keyboard
// arriving after the screen, the page resumed at launch): does the next take arm (count-in or note wait) and does it hear the notes?
import { expect, test } from '@playwright/test';
import { seedLearner } from './pieceScreenKit';
import { armed, notes, playAndSeeResult, seedOwnerPiece, stubKeyboard, stubSpeech, suspendedAudio, type Audio, type Midi, type Speech } from './pieceOwnerKit';

export const SCENARIOS: { speech: Speech; audio: Audio; midi: Midi }[] = [
  { speech: 'default', audio: 'running', midi: 'early' },
  { speech: 'stuck', audio: 'running', midi: 'early' },
  { speech: 'works', audio: 'running', midi: 'early' },
  { speech: 'rejects', audio: 'running', midi: 'early' },
  { speech: 'works', audio: 'suspended', midi: 'early' },
  { speech: 'stuck', audio: 'suspended', midi: 'early' },
  { speech: 'default', audio: 'running', midi: 'late' },
  { speech: 'stuck', audio: 'suspended', midi: 'late' },
];

for (const lang of ['en', 'he'] as const)
  for (const sc of SCENARIOS)
    test(`owner's Czerny 599/21 "next part" arms its take and hears the keys (${lang}; speech ${sc.speech}, audio ${sc.audio}, keyboard ${sc.midi})`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.setViewportSize({ width: 390, height: 844 });
      await stubKeyboard(page, sc.midi);
      if (sc.audio === 'suspended') await suspendedAudio(page);
      await seedLearner(page, lang);
      const id = await seedOwnerPiece(page, lang);
      await stubSpeech(page, sc.speech);
      await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
      // the session's ENTRY screen (≥ 2 h since the last take): Start
      const start = page.getByRole('button', { name: lang === 'en' ? /^Start$/ : /^מתחילים$/ });
      await expect(start.first().or(page.locator('[data-piece-practice]'))).toBeVisible({ timeout: 60_000 });
      if (await start.first().isVisible().catch(() => false)) await start.first().click();
      await expect(page.locator('[data-piece-pausebar]').first()).toBeVisible({ timeout: 30_000 });
      const shown = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 600));
      // the take must arm by itself within the speech's own cap (8 s) + the count-in's lead
      const t0 = Date.now();
      let up = false;
      while (Date.now() - t0 < 12_000 && !(up = await armed(page))) await page.waitForTimeout(250);
      if (!up) {
        // the player presses a key: a note must start it (the take or the wait pass hears it)
        const t1 = Date.now();
        // (a key every 700 ms for 8 s: the first may only end a stuck line, the next starts the take)
        while (Date.now() - t1 < 8_000 && !(up = await armed(page))) {
          await notes(page, [60]);
          await page.waitForTimeout(700);
        }
        console.log(`[stuck ${lang} ${JSON.stringify(sc)}] not armed for 12 s on its own; after keys: ${up}. Screen: ${shown}`);
      } else console.log(`[armed ${lang} ${JSON.stringify(sc)}] after ${Date.now() - t0} ms`);
      expect(up, `no take armed (${JSON.stringify(sc)})`).toBe(true);
      // the take counts in and hears the keys: play its passage, the result comes (the next-take hold with its Next button)
      await playAndSeeResult(page, id);
      // hands-free: the next part is announced and its take arms by itself, three parts in a row (no key, no click). The parts after
      // the first are not played here: a timed take with no notes ends by itself ("Not played") and the next one arms again;
      // an untimed wait pass (after an unclean first take) waits for notes, so it ends the chain.
      for (let part = 2; part <= 3; part++) {
        // a line that NEVER STARTS is declared stuck after 3 s (between.ts SPEECH_NEVER_STARTED_MS), not 8: the next part arms soon after its result
        // (before the change the cap was 8 s from the request, so this took 8 s and more)
        if (part === 2 && sc.speech === 'stuck') {
          const nextAt = await page.evaluate(() => (window as unknown as { __nextAt: number }).__nextAt);
          await expect(page.locator('[data-drill-stop], [data-wait-mode]')).toBeVisible({ timeout: 40_000 });
          const took = Date.now() - nextAt;
          console.log(`[stuck-release ${lang}] next part armed ${took} ms after its result`);
          expect(took, 'a line that never started frees the next take within ~3 s (+ the count-in lead), not 8 s').toBeLessThan(7000);
        }
        // a timed take nobody played is "Not played - it starts when you play" (Pieces.tsx onTake 'void', by design: no count-in loop on an
        // empty room): the next take waits for ONE note, which starts it. Each take in the empty room is short, so the page itself
        // watches for the armed state on every frame (a poll from here could miss it between two takes)
        const seen = page.waitForFunction(() => !!document.querySelector('[data-drill-stop], [data-wait-mode]'), undefined, { polling: 'raf', timeout: 45_000 });
        const t2 = Date.now();
        while (Date.now() - t2 < 45_000 && !(await Promise.race([seen.then(() => true, () => false), page.waitForTimeout(1_000).then(() => false)]))) if (part > 2 && !process.env.NONOTES) await notes(page, [60]);
        if (process.env.DIAG) console.log('[evidence]', JSON.stringify(await page.evaluate(async () => (await import(/* @vite-ignore */ '/src/cloud/' + 'evidence.ts')).collectEvidence())).slice(0, 9000));
        expect(await seen.then(() => true, () => false), `part ${part} armed by itself, or by one note after "Not played" (${JSON.stringify(sc)})`).toBe(true);
        if (await page.locator('[data-wait-mode]').count()) break;
        await expect(page.locator('[data-drill-stop]'), `part ${part} ended by itself`).toBeHidden({ timeout: 60_000 });
      }
    });

/** Pause then Resume with a speech that never settles: the take must come back (the owner: "Pause -> Resume does not help"). */
test("owner's Czerny 599/21: Pause then Resume on a stuck line starts the take", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await stubKeyboard(page, 'early');
  await seedLearner(page, 'en');
  const id = await seedOwnerPiece(page, 'en');
  await stubSpeech(page, 'stuck');
  await page.goto(`/?lang=en#/repertoire/score/${encodeURIComponent(id)}`);
  await page.getByRole('button', { name: /^Start$/ }).first().click({ timeout: 60_000 });
  await expect(page.locator('[data-piece-pausebar]').first()).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-piece-pause]').click();
  await page.locator('[data-piece-resume]').click();
  await expect(page.locator('[data-drill-stop]')).toBeVisible({ timeout: 20_000 });
});

/**
 * The line never starts (a stalled audio output). A person plays ONE note once Toni has been silent for a few seconds. The line is
 * declared stuck 3 s after it was asked for (never-started cap, between.ts), so by 4.5 s the screen is free and that one note
 * STARTS the take. Before the change the cap was 8 s from the request: at 4.5 s the line still held the take, the note only ended
 * the line (the screen then said "Not played - it starts when you play") and the player had to play again.
 */
for (const lang of ['en', 'he'] as const)
  test(`[${lang}] owner's Czerny 599/21: one note after a few seconds of a line that never started starts the take`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await stubKeyboard(page, 'early');
    await seedLearner(page, lang);
    const id = await seedOwnerPiece(page, lang);
    await stubSpeech(page, 'stuck');
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.getByRole('button', { name: lang === 'en' ? /^Start$/ : /^מתחילים$/ }).first().click({ timeout: 60_000 });
    await expect(page.locator('[data-piece-pausebar]').first()).toBeVisible({ timeout: 30_000 });
    expect(await armed(page)).toBe(false); // nothing has been played: the take waits
    await page.waitForTimeout(4500);
    await notes(page, [60]);
    await expect.poll(() => armed(page), { timeout: 3000, message: 'one note at 4.5 s must start the take (the line is stuck-released at 3 s)' }).toBe(true);
  });
