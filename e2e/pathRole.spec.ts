import { expect, test, type Page } from '@playwright/test';

// SPEC-PATH-ROLE (owner 2026-11-14): the path's step states (open / opened / mastered), the opened step's Practice,
// the workout's three blocks (new / strengthen / review), the "Path: guide me / I choose" setting, and the checkpoint's
// technique part — all on a 320×720 phone with no sideways scroll, in English and Hebrew.
// IA 2026-12-07: the path screen is gone; its order lives in Progress › Overview "What's next" (old #/path lands there).
// Same intent at the new home: a mastered step leaves the list, an opened step stays on it and opens its practice, the
// unit after the current one is named, and the checkpoint still opens on its technique part.
test.use({ viewport: { width: 320, height: 720 } });

type Seed = { lang: 'en' | 'he'; course: 'ear' | 'keys'; facts?: unknown; pathMode?: 'guide' | 'choose' };
const put = async (page: Page, seed: Seed) => {
  await page.evaluate(async ({ lang, course, facts, pathMode }) => {
    const iso = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: iso.slice(0, 10) }, review: [], drillItems: {} };
    const settings = {
      version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, seenVersion: '9.9.9', miniLessons: false,
      intake: { v: 1, at: iso, music: 1, singing: 1, theory: 1, reading: 1, plays: course === 'keys' ? ['piano'] : [], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true },
      noSing: true, noMic: true, courses: course === 'keys' ? ['ear', 'keys'] : ['ear'], activeCourse: course, drillStart: course === 'keys' ? { scales: 1 } : {},
      // past the course start (What's next shows once the course start is done)
      courseStart: { [course]: { legacy: true } },
      ...(facts ? { pathFacts: facts } : {}), ...(pathMode ? { pathMode } : {}),
    };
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
  }, seed);
};
const noSideScroll = async (page: Page, what: string) => {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, `${what}: no horizontal scroll`).toBeLessThanOrEqual(iw + 1);
};
const noEmoji = async (page: Page) => {
  const text = await page.locator('[data-whats-next]').innerText();
  expect(/[\u{1F300}-\u{1FAFF}]/u.test(text)).toBe(false);
};
const ago = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

/** What's next on Progress › Overview (the old #/path address lands there). */
const next = (page: Page) => page.locator('[data-whats-next]');
const nextIds = (page: Page) => page.locator('[data-next-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-next-step')!));

/** Seed the course, read unit 1's next steps from What's next, then freeze unit 1 with a mastered and an opened step. */
async function seedUnit(page: Page, lang: 'en' | 'he', course: 'ear' | 'keys', pathMode?: 'guide' | 'choose') {
  await page.goto('/manifest.webmanifest');
  await put(page, { lang, course });
  await page.goto(`/?unlock&lang=${lang}#/path`);
  await expect(page).toHaveURL(/#\/skills/);
  await expect(page.locator('[data-next-step]').first()).toBeVisible();
  const u1 = await nextIds(page);
  const topics = u1.filter((id) => id.startsWith('topic:') || id.startsWith('lesson:'));
  const tech = u1.find((id) => id.startsWith('tech:'));
  const steps: Record<string, unknown> = {};
  const mastered = topics[0] ?? u1[0];
  const opened = course === 'keys' && tech ? tech : (topics[1] ?? u1[1]);
  steps[mastered] = { stars: 3, at: ago(1), times: 2, firstAt: ago(9) };
  steps[opened] = { stars: 1, at: ago(1), times: 1, firstAt: ago(1) };
  const facts = { units: [{ id: 'u1', n: 1, steps: u1, checked: [], at: ago(10) }], steps };
  // Leave the app first, so it can't save its own settings over the seed.
  await page.goto('/manifest.webmanifest');
  await put(page, { lang, course, facts, pathMode });
  return { u1, mastered, opened };
}

/** Open a drill step: past its brief (a gate page, owner 2026-12-01) when one shows, into the drill run. */
const intoRun = async (page: Page) => {
  const run = page.locator('[data-drills="run"]');
  const brief = page.locator('[data-brief-play]');
  await expect(run.or(brief).first()).toBeVisible();
  if (await brief.isVisible()) await brief.click();
  await expect(run).toBeVisible();
};

for (const lang of ['en', 'he'] as const) {
  test(`What's next: mastered and opened steps leave the order, the next open step leads and opens (${lang})`, async ({ page }) => {
    const { u1, mastered, opened } = await seedUnit(page, lang, 'ear');
    await page.goto(`/?unlock&lang=${lang}#/path`);
    await expect(next(page)).toBeVisible();
    // the path's order moves on: both played steps leave What's next (an opened one is strengthened by the workout's
    // Strengthen block, checked below), and an untouched step of the unit leads
    await expect(page.locator(`[data-next-step="${mastered}"]`)).toHaveCount(0);
    await expect(page.locator(`[data-next-step="${opened}"]`)).toHaveCount(0);
    const lead = page.locator('[data-next-step]').first();
    expect(u1.filter((id) => id !== mastered && id !== opened)).toContain(await lead.getAttribute('data-next-step'));
    // every row ahead is still to do (never a done or mastered one), and the unit after the current one is named
    const states = await page.locator('[data-next-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-next-state')));
    for (const st of states) expect(['done', 'mastered', 'tested', 'placed']).not.toContain(st);
    await expect(page.locator('[data-next-unit]')).toBeVisible();
    await noSideScroll(page, "what's next");
    await noEmoji(page);
    await next(page).screenshot({ path: `test-results/path-role-next-${lang}.png` });
    // the leading step opens
    await lead.click();
    await expect.poll(() => new URL(page.url()).hash).not.toBe('#/skills');
  });

  test(`workout: review, new and strengthen blocks; the setting "I choose" drops New (${lang})`, async ({ page }) => {
    await seedUnit(page, lang, 'ear');
    await page.goto(`/?unlock&lang=${lang}#/workout`);
    await expect(page.locator('.wk-block').first()).toBeVisible();
    const kinds = await page.locator('.wk-block').evaluateAll((els) => els.map((e) => e.getAttribute('data-block')));
    expect(kinds).toContain('path');
    expect(kinds).toContain('strengthen');
    expect(kinds).toContain('warmup');
    await noSideScroll(page, 'workout editor');
    await page.screenshot({ path: `test-results/path-role-workout-${lang}.png` });
    // Settings → My path: Path — guide me / I choose (default guide me).
    await page.goto(`/?unlock&lang=${lang}#/settings/learning`);
    const mode = page.locator('[data-path-mode]');
    await expect(mode).toHaveAttribute('data-path-mode', 'guide');
    await page.locator('[data-path-mode-opt="choose"]').click();
    await expect(mode).toHaveAttribute('data-path-mode', 'choose');
    await expect(page.locator('[data-path-mode-opt="choose"]')).toHaveAttribute('aria-checked', 'true');
    await noSideScroll(page, 'settings');
    await page.goto(`/?unlock&lang=${lang}#/workout`);
    await expect(page.locator('.wk-block').first()).toBeVisible();
    const kinds2 = await page.locator('.wk-block').evaluateAll((els) => els.map((e) => e.getAttribute('data-block')));
    expect(kinds2).not.toContain('path');
    expect(kinds2).toContain('strengthen');
  });
}

test("keys: a technique step in What's next opens its drill run (its open keys lead the queue)", async ({ page }) => {
  await page.goto('/manifest.webmanifest');
  await put(page, { lang: 'en', course: 'keys' });
  await page.goto('/?unlock&lang=en#/path');
  const o = page.locator('[data-next-step^="tech:"]').first();
  await expect(o).toBeVisible();
  await noSideScroll(page, "keys what's next");
  await o.click();
  await intoRun(page);
});

test('keys: a unit waiting for its checkpoint — the checkpoint is the row left and opens on its technique part', async ({ page }) => {
  await page.goto('/manifest.webmanifest');
  await put(page, { lang: 'en', course: 'keys' });
  await page.goto('/?unlock&lang=en#/path');
  await expect(page.locator('[data-next-step]').first()).toBeVisible();
  // A technique-only unit: its checkpoint is the technique part alone (the unit's levels in random keys at the target).
  const tech = (await nextIds(page)).filter((id) => id.startsWith('tech:')).slice(0, 3);
  test.skip(!tech.length, 'the keys start has no technique step in its first rows');
  const u1 = [...tech, 'check:u1'];
  const steps = Object.fromEntries(tech.map((id) => [id, { stars: 3, at: ago(1), times: 2, firstAt: ago(2) }]));
  await page.goto('/manifest.webmanifest');
  await put(page, { lang: 'en', course: 'keys', facts: { units: [{ id: 'u1', n: 1, steps: u1, checked: [], at: ago(3) }], steps } });
  await page.goto('/?unlock&lang=en#/path');
  // Not a gate: unit 1 is past and the next unit is current, yet its checkpoint leads What's next as "Rank up".
  const chk = page.locator('[data-next-step="check:u1"]');
  await expect(chk).toBeVisible();
  await expect(chk).toHaveAttribute('data-next-promo', 'u1');
  await expect(page.locator('[data-whats-next]')).not.toHaveAttribute('data-whats-next', 'u1');
  await noSideScroll(page, 'pending checkpoint');
  await chk.click();
  await intoRun(page);
  await noSideScroll(page, 'checkpoint technique part');
  await page.screenshot({ path: 'test-results/path-role-checkpoint-tech.png' });
});
