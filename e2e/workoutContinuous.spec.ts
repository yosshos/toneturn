import { expect, test, type Page } from '@playwright/test';

// Owner 2026-12-20 (live 0.233.1): the workout is continuous. Between two blocks the summary stays brief, then a visible
// countdown ("Next: <area> — <sub-area>", Go now, Stay) starts the next block by itself; a screen a block hands the
// player to (the improvisation studio) carries the workout strip with the block's name and time left.
// SHOTS=1 saves the screens to docs/ui-shots-handoff/ (390 and 1280 px, English and Hebrew).
test.describe.configure({ timeout: 150_000 });

const SHOTS = !!process.env.SHOTS;
const day = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `docs/ui-shots-handoff/${name}.png` });
};

async function seed(page: Page, o: { lang: 'en' | 'he'; blocks: unknown[]; run?: unknown }) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ([o, today]) => {
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 40, applied: [], lessons: { 'bflat-two-homes': { best: 6, completions: 1, lastAt: now } }, history: [{ lessonId: 'bflat-two-homes', lessonVersion: 1, sessionId: 's1', completedAt: now, firstTry: 5, total: 6, xp: 40, missed: [] }], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
      const settings = {
        version: 2,
        uiLang: o.lang,
        inputLang: o.lang,
        outputLang: o.lang,
        mode: 'buttons',
        voiceConsent: true,
        intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 30, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false },
        courses: ['ear', 'keys'],
        activeCourse: 'keys',
        courseStart: { keys: { legacy: true } },
        seenVersion: '9.9.9',
        workoutToday: { day: today, blocks: o.blocks },
      };
      if (o.run) localStorage.setItem('toneturn.slots.v1', JSON.stringify([{ key: `workout:${today}`, title: "Today's workout", route: 'home', done: 1, total: 2, data: o.run, savedAt: now }]));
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
    [{ ...o, run: o.run ? { ...(o.run as object), day: day() } : undefined }, day()] as const,
  );
}

const fits = async (page: Page) => {
  const o = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  expect(o.wide).toBeLessThanOrEqual(1);
};

for (const lang of ['en', 'he'] as const) {
  for (const [w, h] of [[390, 844], [1280, 800]] as const) {
    test(`between blocks: summary, then the countdown with Go now / Stay, then the next block by itself (${lang} ${w})`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      const blocks = [{ id: 'practice-1', target: { kind: 'practice' }, minutes: 2 }, { id: 'rung-1', target: { kind: 'topic', topic: 'intervals-all', level: 1, axis: 'byear' }, minutes: 3 }, { id: 'practice-2', target: { kind: 'practice' }, minutes: 3 }];
      const run = { blocks, at: 1, used: { 'practice-1': 120000 }, steps: [], items: { 'practice-1': [4, 3] }, between: 'practice-1' };
      await seed(page, { lang, blocks, run });
      await page.goto(`/?unlock=all&lang=${lang}`);
      await page.locator('.wk-start').click({ timeout: 60_000 });
      const between = page.locator('[data-between="practice-1"]');
      await expect(between).toBeVisible();
      const bar = between.locator('[data-handoff]');
      await expect(bar).toBeVisible();
      await expect(bar.locator('[data-handoff-go]')).toBeVisible();
      await expect(bar.locator('[data-handoff-stay]')).toBeVisible();
      await expect(bar).toContainText(lang === 'he' ? 'הבא:' : 'Next:');
      await fits(page);
      await shot(page, `between-${lang}-${w}`);
      // Stay: the countdown stops and nothing starts
      await bar.locator('[data-handoff-stay]').click();
      await expect(bar).toHaveAttribute('data-handoff', 'stayed');
      await page.waitForTimeout(6500);
      await expect(between).toBeVisible();
      await shot(page, `between-stayed-${lang}-${w}`);
      // Go now starts the block
      await bar.locator('[data-handoff-go]').click();
      await expect(between).toHaveCount(0);
    });
  }
}

test('between blocks: nothing pressed — the next block starts by itself after the countdown', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const blocks = [{ id: 'practice-1', target: { kind: 'practice' }, minutes: 2 }, { id: 'practice-2', target: { kind: 'practice' }, minutes: 3 }];
  await seed(page, { lang: 'en', blocks, run: { blocks, at: 1, used: { 'practice-1': 120000 }, steps: [], items: {}, between: 'practice-1' } });
  await page.goto('/?unlock=all');
  await page.locator('.wk-start').click({ timeout: 60_000 });
  const bar = page.locator('[data-between] [data-handoff]');
  await expect(bar).toBeVisible();
  const first = Number(await bar.getAttribute('data-handoff'));
  expect(first).toBeGreaterThanOrEqual(3);
  expect(first).toBeLessThanOrEqual(5);
  await expect(page.locator('[data-between]')).toHaveCount(0, { timeout: 9_000 });
  await expect(page.locator('.wk-run .wk-timer')).toHaveText(/^(3:00|2:5\d)$/);
});

for (const lang of ['en', 'he'] as const) {
  for (const [w, h] of [[390, 844], [1280, 800]] as const) {
    test(`a screen the block hands over to carries the workout strip: block name and time left (${lang} ${w})`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      const blocks = [{ id: 'improv-1', target: { kind: 'improv', mode: 'improv' }, minutes: 5 }, { id: 'practice-1', target: { kind: 'practice' }, minutes: 3 }];
      await seed(page, { lang, blocks });
      await page.goto(`/?unlock=all&lang=${lang}`);
      await page.locator('.wk-start').click({ timeout: 60_000 });
      await page.locator('[data-wk-go]').click();
      const strip = page.locator('[data-wk-strip]');
      await expect(strip).toBeVisible({ timeout: 30_000 });
      await expect(strip.locator('.wk-strip-time')).toHaveText(/^[0-5]:\d\d$/);
      await expect(strip.locator('.wk-strip-name')).not.toBeEmpty();
      await fits(page);
      await shot(page, `strip-${lang}-${w}`);
    });
  }
}
