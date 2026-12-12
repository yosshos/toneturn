import { expect, test, type Page } from '@playwright/test';

// Piano / keys course (PIANO_AUDIT): Technique with the pianist's ear topic, every level's run screen on one phone
// screen (390 × 844, Hebrew and English), the ear card before a take, the MIDI notice for loudness goals by
// microphone, and the new keys topics on the path.

/** A returning player in the keys course (onboarding done). */
const seed = async (page: Page, lang: 'en' | 'he' = 'en') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (lang) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills: { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' } };
    await new Promise((res, rej) => {
      const r = indexedDB.open('toneturn', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => {
        const tx = r.result.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(progress, 'progress');
        tx.objectStore('kv').put(settings, 'settings');
        tx.oncomplete = res;
        tx.onerror = rej;
      };
      r.onerror = rej;
    });
  }, lang);
};
const overflow = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollHeight - window.innerHeight);
const openLevel = async (page: Page, family: string, level: string) => {
  await page.goto('about:blank');
  await page.goto('/?unlock#/drills');
  await page.locator('[data-topic="all"]').click();
  await page.locator(`[data-family-levels="${family}"][data-steps~="${level}"], [data-family="${family}"][data-steps~="${level}"]:not([data-family-direct])`).click();
  const card = page.locator(`[data-level="${level}"]`);
  if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
  await page.locator(`[data-level-start="${level}"]`).click();
  await expect(page.locator('[data-drills="run"]')).toBeVisible();
};

const FAMS: [string, number][] = [
  ['scales', 15], ['arpeggios', 14], ['cadences', 7], ['fingers', 14], ['control', 12], ['advanced', 8], ['harris', 18], ['voicings', 17], ['jazz', 10], ['accomp', 18], ['k-ear', 8],
  // PIANO_JAZZ: Barry Harris harmony, bebop lines and trading, jazz-piano harmony.
  ['k-sixdim', 10], ['k-bebop', 10], ['k-reharm', 8],
  // AUDIT-SCALES: hand independence (9–12 the harmonic-minor forms, 2026-11-23).
  ['k-indep', 12],
];

test.describe('keys course', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("Drills: the By ear area and the pianist's ear family; an ear level shows what to do, not the answer", async ({ page }) => {
    await seed(page);
    await page.goto('/?unlock#/drills');
    await expect(page.locator('[data-topic="byear"]')).toContainText('By ear');
    await expect(page.locator('[data-family="k-ear"]').first()).toBeVisible();
    await openLevel(page, 'k-ear', 'k-ear-4');
    await expect(page.locator('[data-ear-card]')).toBeVisible();
    await expect(page.locator('.drill-staff, svg.staff')).toHaveCount(0);
    expect(await overflow(page)).toBeLessThanOrEqual(4);
  });

  test('trading fours: the card shows Listen / You bars with their chords, not the notes', async ({ page }) => {
    await seed(page);
    await page.goto('/?unlock#/drills');
    await expect(page.locator('[data-topic="improv"]')).toContainText('Improvisation');
    await openLevel(page, 'k-bebop', 'k-bebop-8');
    await expect(page.locator('[data-ear-card]')).toBeVisible();
    await expect(page.locator('[data-ear-bars] .cc-chord').first()).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(4);
  });

  test('a loudness goal by microphone: the take waits for a MIDI keyboard', async ({ page }) => {
    await seed(page);
    await openLevel(page, 'control', 'control-3');
    await expect(page.locator('[data-piano-needs-midi]')).toBeVisible();
    // the take never starts by mic: Play asks for MIDI where the browser can (Connect MIDI), else it is disabled (Needs MIDI)
    await expect(page.locator('[data-drill-play]')).toHaveAttribute('data-play-blocked', /^(connect|midi)$/);
    await openLevel(page, 'scales', 'scales-1');
    await expect(page.locator('[data-piano-needs-midi]')).toHaveCount(0);
    await expect(page.locator('[data-drill-play]')).toBeEnabled();
  });

  // a family's levels in chunks of at most 7 (each level reloads the app: 14-15 levels in one test outran 10 min on a
  // loaded machine)
  const CHUNK = 7;
  for (const lang of ['he', 'en'] as const)
    for (const [f, n] of FAMS)
      for (let from = 1; from <= n; from += CHUNK)
      test(`every ${f} level's run screen fits 390 × 844 (${lang})${n > CHUNK ? ` ${from}–${Math.min(n, from + CHUNK - 1)}` : ''}`, async ({ page, context }) => {
        test.setTimeout(600_000); // scales / arpeggios run every level in all 12 keys (0.91)
        await seed(page, lang);
        const bad: string[] = [];
        // Each level in a fresh tab: reloading the app 15+ times in one tab piles up the renderer's audio memory (the
        // sampled piano, several GB) until the machine runs out; a player never reloads like that.
        let tab = page;
        for (let i = from; i <= Math.min(n, from + CHUNK - 1); i++) {
          if (i > from) {
            const next = await context.newPage();
            await tab.close();
            tab = next;
          }
          await openLevel(tab, f, `${f}-${i}`);
          const o = await overflow(tab);
          if (o > 4) bad.push(`${f}-${i}: ${o}px`);
        }
        expect(bad).toEqual([]);
      });
});
