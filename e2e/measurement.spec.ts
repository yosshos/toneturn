import { expect, test, type Page } from '@playwright/test';

const seed = async (page: Page, lang: 'en' | 'he', plays: 'keys') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang, plays }) => {
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
      const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: [plays], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', plays], activeCourse: plays, seenVersion: '9.9.9', drills };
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
    },
    { lang, plays },
  );
};

// MEASUREMENT-AUDIT §7: the new control levels (dynamics as shapes, soft at speed) fit one phone screen at 320×720 in
// Hebrew and English, and a synthesized take (the real analysis on velocities and releases) shows the touch lines in
// the review's "Why?" sheet with a "Why?" on the misses. E2E_BASE: a worktree's own vite.
test.use({ viewport: { width: 320, height: 720 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

const openLevel = async (page: Page, lang: 'en' | 'he', level: string) => {
  await page.goto('about:blank');
  await page.goto(`/?unlock=all&lang=${lang}#/drills`);
  await page.locator('[data-topic="all"]').click();
  await page.locator(`[data-family-levels="control"][data-steps~="${level}"], [data-family="control"][data-steps~="${level}"]:not([data-family-direct])`).click();
  const card = page.locator(`[data-level="${level}"]`);
  // the family page's bands (docs/mock-drills-levels.html): Review is folded to one line, Above shows two steps and "N more";
  // a step outside the shown ones is under its band's fold (the control steps sit in Above; Review last)
  for (const band of ['above', 'review']) {
    if ((await card.count()) > 0) break;
    const fold = page.locator(`[data-band-fold="${band}"], [data-band-more="${band}"]`);
    if ((await fold.count()) > 0) await fold.first().click();
  }
  await card.scrollIntoViewIfNeeded();
  if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
  await page.locator(`[data-level-start="${level}"]`).click();
  await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
  await expect(page.locator('[data-drills="run"]')).toBeVisible();
};
const overflow = (page: Page) =>
  page.evaluate(() => {
    const banner = document.querySelector('.sim-banner') as HTMLElement | null;
    if (banner) banner.style.display = 'none';
    return { tall: document.scrollingElement!.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });

/** Chord-chart strips (Listen / You, a chart of chords) that spill out of their card, clip a word inside a bar, or have no top / bottom edge. */
const stripProblems = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const bad: string[] = [];
    for (const c of document.querySelectorAll<HTMLElement>('.chord-chart')) {
      const box = c.getBoundingClientRect();
      const host = (c.parentElement as HTMLElement).getBoundingClientRect();
      if (box.right > host.right + 1 || box.left < host.left - 1) bad.push(`chart ${Math.round(box.left)}-${Math.round(box.right)} outside its card ${Math.round(host.left)}-${Math.round(host.right)}`);
      for (const row of c.querySelectorAll<HTMLElement>('.cc-row')) {
        const cs = getComputedStyle(row);
        if (parseFloat(cs.borderTopWidth) < 1 || parseFloat(cs.borderBottomWidth) < 1) bad.push('a chart row has no top or bottom edge');
      }
      for (const bar of c.querySelectorAll<HTMLElement>('.cc-bar')) {
        const b = bar.getBoundingClientRect();
        for (const k of bar.querySelectorAll<HTMLElement>('*')) {
          const r = k.getBoundingClientRect();
          if (r.width > 0 && (r.right > b.right + 0.5 || k.scrollWidth > k.clientWidth + 1)) bad.push(`a word in a bar is clipped: ${k.textContent}`);
        }
      }
    }
    return bad;
  });

for (const lang of ['en', 'he'] as const) {
  for (const level of ['control-4', 'control-13', 'control-14', 'control-15', 'control-16'])
    test(`${level} fits one screen (${lang})`, async ({ page }) => {
      await page.addInitScript(() => ((window as unknown as { __fakeTake?: string }).__fakeTake = 'mixed'));
      await seed(page, lang, 'keys');
      await openLevel(page, lang, level);
      await expect.poll(() => page.locator('.drill-staff .vf-notehead').count(), { timeout: 15_000 }).toBeGreaterThan(0);
      const o = await overflow(page);
      expect(o.wide).toBeLessThanOrEqual(1);
      expect(o.tall, 'run screen taller than the phone').toBeLessThanOrEqual(2);
    });

  test(`a take on a shaped scale shows the touch lines, a Why? on misses, one screen (${lang})`, async ({ page }) => {
    await page.addInitScript(() => ((window as unknown as { __fakeTake?: string }).__fakeTake = 'mixed'));
    await seed(page, lang, 'keys');
    await openLevel(page, lang, 'control-14');
    await expect.poll(() => page.locator('.drill-staff .vf-notehead').count(), { timeout: 15_000 }).toBeGreaterThan(0);
    const speaker = page.locator('[data-drums-choice="speaker"]');
    if (await speaker.isVisible().catch(() => false)) await speaker.click();
    await page.locator('[data-drill-play], [data-rubato-play]').first().click();
    await expect(page.locator('.drill-result')).toBeVisible({ timeout: 20_000 });
    expect((await overflow(page)).tall, 'review taller than the screen').toBeLessThanOrEqual(2);
    await page.locator('[data-why]').first().click();
    const lines = page.locator('[data-touch-lines]');
    await expect(lines).toBeVisible();
    const miss = lines.locator('[data-touch-ok="0"]').first();
    await expect(miss).toBeVisible();
    await miss.locator('[data-touch-why]').click();
    await expect(miss.locator('.tl-why-text')).toBeVisible();
    // no Why? on a line that passed
    expect(await lines.locator('[data-touch-ok="1"] [data-touch-why]').count()).toBe(0);
    // B14: the sheet's velocity row reads like the live bars (calibrated steps, target outlines), not raw dots
    await expect(page.locator('[data-vel-curve="bars"] [data-vel-bars]')).toBeAttached();
  });
}

// MEASUREMENT-AUDIT (second round) + SPEC-LEVEL-TEST-ADAPTIVE §2.1: without MIDI the level test asks only what a phone can
// measure — a microphone-blind sub-area (Dynamics, Balance, Pedal) is never probed. Too hard everywhere: no place is claimed.
for (const lang of ['en', 'he'] as const)
  test(`level test by microphone: only what a phone can measure (${lang})`, async ({ page }) => {
    test.setTimeout(360_000); // the whole course, every probe too hard
    await seed(page, lang, 'keys');
    await page.goto('about:blank');
    await page.goto(`/?lang=${lang}#/drills`);
    await page.locator('[data-drills-test]').click();
    await expect(page.locator('[data-level-test="piano"]')).toBeVisible();
    await page.locator('[data-test-start]').click();
    const probe = page.locator('[data-test-probe]');
    const units: string[] = [];
    for (let k = 0; k < 100; k++) {
      if (await page.locator('[data-lt-result]').isVisible()) break;
      // a 20-minute part ends with its card: go on
      if (await page.locator('[data-test-continue]').isVisible()) await page.locator('[data-test-continue]').click();
      if (await page.locator('[data-lt-result]').isVisible()) break;
      await expect(probe).toBeVisible();
      units.push((await probe.getAttribute('data-test-unit')) ?? '');
      // the take is not blocked ("needs a MIDI keyboard") and the screen fits one phone
      await expect(page.locator('[data-piano-needs-midi]')).toHaveCount(0);
      // every probe type fits 320 x 720 (an exercise fits one screen), checked on every probe: the short-phone layout of
      // the level test's run screen (studio-rest.css) and the staff fit that counts the app frame's padding (DrillTake)
      const o = await overflow(page);
      const u = units[units.length - 1];
      expect(o.wide, u).toBeLessThanOrEqual(2);
      expect(o.tall, u).toBeLessThanOrEqual(2);
      // every strip on the probe (the Listen / You lane of a by-ear call, a chord chart) sits inside its card at this width, is a closed
      // strip (its rows have a top and a bottom edge) and clips none of its words (first-run audit S4, 2026-12-19)
      expect(await stripProblems(page), `${u}: a strip is clipped or open`).toEqual([]);
      await page.locator('[data-test-too-hard]').click();
    }
    await expect(page.locator('[data-lt-result]')).toBeVisible();
    expect(units.some((u) => ['dynamics', 'balance', 'pedal'].includes(u))).toBe(false);
    // nothing proved: no inferred note
    await expect(page.locator('[data-inferred-note]')).toHaveCount(0);
  });
