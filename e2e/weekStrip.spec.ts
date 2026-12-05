import { expect, test, type Page } from '@playwright/test';

// DA §10 / §9.7: Today's week strip on a phone. At 320 and 390 px, in English and Hebrew: the strip counts only the
// active course's week (another course's busy week beside it changes nothing), no text is cut, no 0 is rendered, the
// plan sheet's header fits on one line inside the screen, and a sheet row opens that area on the Skill Map.

const WIDTHS = [320, 390];

async function seed(page: Page, lang: 'en' | 'he') {
  await page.goto('/manifest.webmanifest');
  return page.evaluate(async (lang) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const now = new Date();
    const today = dayOf(now);
    // the Monday week (no week start stored: Monday, datedLog DEFAULT_WEEK_START)
    const mon = new Date(now);
    mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const weekStart = dayOf(mon);
    const week: string[] = [];
    for (let d = new Date(mon); dayOf(d) <= today; d.setDate(d.getDate() + 1)) week.push(dayOf(d));
    // piano: the week's first day and today; guitar (another course): every day, every mark
    const keys: Record<string, string[]> = { [weekStart]: ['technique', 'dose-time'], [today]: ['harmony'] };
    const guitar = Object.fromEntries(week.map((d) => [d, ['technique', 'harmony', 'rhythm', 'dose-time']]));
    localStorage.setItem('toneturn.daCover', JSON.stringify({ keys, guitar }));
    const iso = now.toISOString();
    // a course already started (its opener is past): some lessons on earlier days
    const ago = (d: number) => new Date(Date.now() - d * 86400000 + 3600e3).toISOString();
    const history = [];
    for (let d = 13; d >= 1; d--) history.push({ lessonId: 'tech:scales', lessonVersion: 1, sessionId: `tech-${d}`, completedAt: ago(d), firstTry: 8, total: 10, xp: 20, missed: [], durationMs: 15 * 60000 });
    const progress = { version: 1, xp: 600, applied: [], lessons: {}, history, streak: { count: 2, lastDay: today }, review: [], drillItems: {} };
    const settings = {
      version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, seenVersion: '9.9.9', miniLessons: false,
      intake: { v: 1, at: iso, music: 1, singing: 1, theory: 1, reading: 1, plays: ['piano'], priorities: null, motivation: 'learn', minutes: 30, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false },
      courses: ['ear', 'keys', 'guitar'], activeCourse: 'keys', courseStart: { keys: { legacy: true } }, drillStart: { scales: 1 },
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
    return new Set([weekStart, today]).size;
  }, lang);
}

/** Text under `sel` that is cut (ellipsis, clamp, clip) or runs past the screen's edge. */
async function cutOrOut(page: Page, sel: string): Promise<string[]> {
  return page.evaluate((sel) => {
    const out: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      const t = (el.textContent ?? '').trim().slice(0, 40);
      if (/…$/.test(t)) out.push(`ellipsis: ${t}`);
      if ((cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden' || cs.overflowX === 'hidden') && el.scrollWidth > el.clientWidth + 1) out.push(`clipped: ${t}`);
      if (r.left < -1 || r.right > innerWidth + 1) out.push(`off screen: ${t}`);
    }
    return out;
  }, sel);
}

for (const lang of ['en', 'he'] as const)
  for (const w of WIDTHS)
    test(`week strip and plan sheet at ${w} px (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 720 });
      const own = await seed(page, lang);
      await page.goto('/?unlock#/');
      const strip = page.locator('[data-week-strip="keys"]');
      await expect(strip).toBeVisible({ timeout: 45_000 });
      // only piano's days count (guitar practised every day of this week)
      await expect(strip).toHaveAttribute('data-week-k', String(own));
      const head = strip.locator('.wk-week-head');
      await expect(head).toHaveText(lang === 'he' ? new RegExp(`^השבוע: ${own} מתוך \\d$`) : new RegExp(`^This week: ${own} of \\d$`));
      // no 0 anywhere in the strip, its dose line or its aria line
      const texts = await strip.evaluate((el) => [el.textContent ?? '', ...Array.from(el.querySelectorAll('[aria-label]')).map((x) => x.getAttribute('aria-label') ?? '')]);
      for (const t of texts) expect(t, t).not.toMatch(/(^|[^\d.])0(?![\d.])/);
      expect(await cutOrOut(page, '.wk-week-bar, .wk-week-head, .wk-week-dose'), 'strip').toEqual([]);
      // the bar is one compact row
      expect((await strip.locator('.wk-week-bar').boundingBox())!.height).toBeLessThanOrEqual(64);

      await strip.locator('[data-week-open]').click();
      const sheet = strip.locator('[data-week-sheet]');
      await expect(sheet).toBeVisible();
      const sh = sheet.locator('.wk-week-sheet-h');
      await sh.scrollIntoViewIfNeeded();
      const box = (await sh.boundingBox())!;
      expect(box.height, 'sheet header on one line').toBeLessThanOrEqual(48);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(w + 1);
      expect(await sh.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true);
      // nothing in the header overlaps: the days, then the close button, each inside the header
      const parts = await sh.evaluate((el) => Array.from(el.children).map((c) => c.getBoundingClientRect()).map((r) => [r.left, r.right]));
      const hb = await sh.evaluate((el) => { const r = el.getBoundingClientRect(); return [r.left, r.right]; });
      for (const [l, r] of parts) expect(l >= hb[0] - 1 && r <= hb[1] + 1, 'inside the header').toBe(true);
      const sorted = [...parts].sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < sorted.length; i++) expect(sorted[i][0], 'no overlap').toBeGreaterThanOrEqual(sorted[i - 1][1] - 1);
      expect(await sheet.locator('.wk-week-days').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      // the week's days: piano's practised days are marked, the rest are not
      await expect(sheet.locator('[data-week-day-done="1"]')).toHaveCount(own);
      expect(await cutOrOut(page, '.wk-week-sheet-h, .wk-week-row-t > *'), 'sheet').toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
      const sheetText = await sheet.evaluate((el) => [el.textContent ?? '', ...Array.from(el.querySelectorAll('[aria-label]')).map((x) => x.getAttribute('aria-label') ?? '')]);
      for (const t of sheetText) expect(t, t).not.toMatch(/(^|[^\d.])0(?![\d.])/);

      // a row opens its area on the Skill Map
      const row = sheet.locator('[data-week-row="technique"]');
      await expect(row).toBeVisible();
      await row.click();
      await expect(page.locator('details[data-section="technique"]')).toHaveAttribute('open', '', { timeout: 15_000 });
    });
