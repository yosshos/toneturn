import { expect, test, type Page } from '@playwright/test';

// The coach's weekly tilt in the NEW daily plan (owner 2026-12-11; BUILD-DA-SLICE-1 had it out of scope): on Today the
// suggestion speaks of the new plan's area shares; accepted, the plan's Technique / Improvisation minutes move and the
// plan card names the change with its measured reason; the next ISO week it has expired. (e2e/phase8.spec.ts keeps the
// classic plan's version of this test.)

test.use({ viewport: { width: 390, height: 844 } });
test.beforeEach(async ({ page }) => {
  await page.addLocatorHandler(page.locator('.streak-celebrate, [data-streak-sheet]'), async () => {
    await page.locator('.streak-celebrate .btn.primary, [data-streak-continue]').first().click();
  });
});

/** A Wednesday, so a few days either side stay in the same ISO week; the next week is 7 days on. */
const T0 = new Date('2026-12-09T12:00:00');
const NEXT_WEEK = new Date('2026-12-16T12:00:00');

/** 14 days where the drills closed items every day and improvisation closed none: the coach proposes more improvisation. */
const practised = (k: number) => ({ status: { 'keys:technique': { closed: 20 + k, learning: 6 }, 'keys:improv': { closed: 2, learning: 3 } }, minutes: k % 7 === 6 ? {} : { technique: 24, improv: 8 }, practised: k % 7 !== 6 });

const seed = async (page: Page, lang: 'en' | 'he') => {
  await page.addInitScript(
    ({ lang, snaps }) => {
      if (sessionStorage.getItem('tt.seeded')) return;
      sessionStorage.setItem('tt.seeded', '1');
      const now = new Date().toISOString();
      const progress = { version: 1, xp: 0, applied: [], lessons: { placement: { completions: 1 } }, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [], drillItems: {} };
      const s = {
        version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, midiInput: true,
        intake: { v: 1, at: now, music: 3, singing: 1, theory: 3, reading: 3, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 30, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false },
        courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', courseStart: { keys: { legacy: true } }, styleFocus: { keys: { main: 'jazz', also: [] } },
      };
      const r = indexedDB.open('toneturn', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => {
        const tx = r.result.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(progress, 'progress');
        tx.objectStore('kv').put(s, 'settings');
      };
      const days: Record<string, unknown> = {};
      const today = new Date();
      for (let i = 27; i >= 0; i--) {
        const d = new Date(today.getTime() - i * 86400000);
        const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        days[day] = { day, tempo: {}, channels: { ear: null, reading: null }, keys: {}, vocab: { played: 0, closed: 0 }, ...snaps[27 - i] };
      }
      const q = indexedDB.open('toneturn-snapshots', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onsuccess = () => q.result.transaction('kv', 'readwrite').objectStore('kv').put({ v: 1, backfilled: true, days }, 'all');
    },
    { lang, snaps: Array.from({ length: 28 }, (_, k) => practised(k)) },
  );
};

const fits = async (page: Page) => {
  const m = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: innerWidth }));
  expect(m.w).toBeLessThanOrEqual(m.iw + 1);
};

/** The plan's blocks as "kind:minutes", and the improvisation block's minutes. */
const blocks = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.wk-split-seg')].map((e) => `${e.getAttribute('data-seg')}:${e.getAttribute('data-min')}`).join(' '));
const improvMin = async (page: Page) => Number(/improv:(\d+)/.exec(await blocks(page))?.[1] ?? 0);

for (const lang of ['he', 'en'] as const)
  test(`Today, new daily plan: the coach's tilt moves Technique / Improvisation minutes with its reason, then expires (${lang})`, async ({ page }) => {
    await page.clock.setFixedTime(T0);
    await seed(page, lang);
    await page.goto(`/?unlock=all&lang=${lang}#/home`);
    const c = page.locator('[data-coach-tilt-today]');
    await expect(c).toBeVisible({ timeout: 30_000 });
    // the new plan is on (its pace control), and the suggestion speaks of its area shares
    await expect(c.locator('.ct-line')).toContainText('Improvisation');
    await expect(c.locator('.ct-line')).toContainText('→');
    if (lang === 'en') await expect(c.locator('.ct-line')).toContainText('of the Technique and Improvisation time');
    await expect(c.locator('.ct-reasons li').first()).toBeVisible();
    await expect(page.locator('[data-wk-reason]')).toHaveCount(0);
    await fits(page);
    const before = await blocks(page);
    const imp0 = await improvMin(page);
    expect(imp0).toBeGreaterThan(0);
    await c.locator('[data-tilt-accept]').click();
    await expect(page.locator('[data-coach-tilt-today]')).toHaveCount(0);
    // the new plan changes at once, and its card says why (the change and the measured fact)
    await expect.poll(() => blocks(page)).not.toBe(before);
    expect(await improvMin(page)).toBeGreaterThan(imp0);
    const reason = page.locator('[data-wk-reason]');
    await expect(reason).toBeVisible();
    await expect(reason).toContainText('Improvisation');
    await expect(reason).toContainText(lang === 'he' ? 'פריטים' : 'items');
    await fits(page);
    // the next ISO week the accepted tilt has expired: no reason line, the plan as it was
    await page.clock.setFixedTime(NEXT_WEEK);
    await page.reload();
    await expect(page.locator('.wk-split-seg').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-wk-reason]')).toHaveCount(0);
    expect(await improvMin(page)).toBe(imp0);
  });
