import { expect, test, type Page } from '@playwright/test';
import { levelBarLearner } from '../tests/fixtures/levelBarLearner';

// Owner 2026-12-12 (docs/mock-level-progress.html approved): the segmented bar to the next level in context — Drills
// By topic entry and exit, By key entry and exit, the piece coach entry, Progress. A seeded piano learner: Technique at
// Level 3 with Level 4 arpeggios left in G and D major, one scale key fading, level-ups over sessions; records that land
// during the session (G arpeggios, F vocabulary) give the exit's "closed this session".
// LEVELBAR_SHOTS=<dir>: every context in Hebrew and English at 390 and 1280 px.

const SHOTS = process.env.LEVELBAR_SHOTS;

const seed = async (page: Page, lang: 'en' | 'he') => {
  await page.goto('/manifest.webmanifest');
  const now = Date.now();
  // the session's closes are stamped a few minutes ahead (after the session's start): already counted on entry, they
  // read as "closed this session" at the exit
  const L = levelBarLearner(now, now + 5 * 60_000);
  await page.evaluate(
    async ({ lang, L }) => {
      const now = new Date().toISOString();
      const axisRows = { 'ax:keys:store': { kind: 'store', passes: L.passes, rankHW: L.rankHW }, 'ax:keys:log:level': { kind: 'levels', ups: L.ups } };
      const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [], drillItems: L.items, axisRows };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, midiInput: true, miniLessons: false, noSing: true, noMic: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['piano'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true }, courses: ['ear', 'keys'], activeCourse: 'keys', drillStart: { scales: 1 }, seenVersion: '9.9.9' };
      localStorage.clear();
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
    { lang, L },
  );
};

const shot = async (page: Page, name: string, el?: string) => {
  if (!SHOTS) return;
  if (el) await page.locator(el).first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
};

/** Drills › By topic › Technique, the arpeggios row: the coach's intro (it starts practice at once). */
const openArpeggios = async (page: Page, lang: string) => {
  await page.goto(`/?unlock=all&rubato=1&lang=${lang}#/drills`);
  await page.locator('[data-topic="technique"]').click();
  const row = page.locator('[data-tree-sub="arpeggios"] .tt-row[data-family-direct="1"]').first();
  await row.click({ timeout: 60_000 });
  await expect(page.locator('[data-coach-intro]')).toBeVisible({ timeout: 60_000 });
};

for (const lang of ['en', 'he'] as const) {
  for (const width of SHOTS ? [390, 1280] : [390]) {
    const tag = `${lang}-${width}`;
    test.describe(`${tag}`, () => {
      test.use({ viewport: { width, height: width < 600 ? 844 : 800 } });

      test(`${tag}: By topic entry — the area bar, the gap line, the legend, a tap into the drill; the exit marks this session`, async ({ page }) => {
        test.setTimeout(240_000);
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await seed(page, lang);
        await openArpeggios(page, lang);
        const card = page.locator('[data-lb-ctx="topic-entry"] [data-level-bar="technique"]');
        await expect(card).toBeVisible();
        await expect(card).toHaveAttribute('data-lb-next', '4');
        // one block per required sub-area, the practised one outlined; the arpeggio key left (D) is an open cell
        await expect(card.locator('.lb-seg.cur')).toHaveAttribute('data-lb-seg', 'arpeggios');
        await expect(card.locator('[data-lb-seg="arpeggios"]')).toHaveAttribute('data-lb-left', '1');
        await expect(card.locator('[data-lb-mark="fading"]').first()).toBeVisible();
        // the one gap line: the current sub-area's gap first, its keys named
        const gap = card.locator('.lb-gap .lb-link').first();
        await expect(gap).toHaveAttribute('data-lb-gap', 'arpeggios');
        await expect(gap.locator('.lb-keys')).toHaveText('D');
        // the legend names every mark
        const lgd = card.locator('[data-lb-legend]');
        await expect(lgd).toContainText(lang === 'he' ? 'מוכן' : 'ready');
        await expect(lgd).toContainText(lang === 'he' ? 'נשאר' : 'left');
        await expect(lgd).toContainText(lang === 'he' ? 'דוהה' : 'fading');
        // the course line under it
        await expect(page.locator('[data-lb-ctx="topic-entry"] .lb-course')).toBeVisible();
        await shot(page, `1-topic-entry-${tag}`, '[data-lb-ctx="topic-entry"]');
        // exit: start, stop; the session closed G (a record landed during it), D is left
        await page.locator('[data-coach-start]').click();
        await page.locator('[data-coach-stop]').click({ timeout: 30_000 });
        const exit = page.locator('[data-lb-ctx="topic-exit"]');
        await expect(exit).toBeVisible({ timeout: 30_000 });
        await expect(exit.locator('.lb-adv')).toContainText(lang === 'he' ? 'סגרת את' : 'You closed');
        await expect(exit.locator('.lb-adv .lb-keys').first()).toHaveText('G');
        await expect(exit.locator('.lb-c.now')).toHaveCount(1);
        await expect(exit.locator('[data-lb-legend]')).toContainText(lang === 'he' ? 'נסגר בסשן הזה' : 'closed this session');
        await shot(page, `2-topic-exit-${tag}`, '[data-lb-ctx="topic-exit"]');
        expect(errors).toEqual([]);
      });

      test(`${tag}: a gap tap opens that drill step in that key`, async ({ page }) => {
        test.skip(width !== 390, 'one width is enough');
        test.setTimeout(240_000);
        await seed(page, lang);
        await openArpeggios(page, lang);
        const gap = page.locator('[data-lb-ctx="topic-entry"] .lb-gap .lb-link').first();
        const target = (await gap.getAttribute('data-gap-target'))!;
        expect(target).toMatch(/^arpeggios-\d+@2$/);
        await gap.click();
        const run = page.locator('[data-drills="run"]');
        await expect(run).toBeVisible({ timeout: 90_000 });
        await expect(run).toHaveAttribute('data-run-item', /^arpeggios:[^:]+:2:/);
      });

      test(`${tag}: By key entry and exit — the course bar, "By area" opens and closes, the session's closes marked`, async ({ page }) => {
        test.setTimeout(240_000);
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await seed(page, lang);
        await page.goto(`/?unlock=all&rubato=1&lang=${lang}#/drills`);
        await page.locator('[data-practice-view="key"]').click();
        await page.locator('[data-key-card="5"]').click();
        await page.locator('[data-key-session="5"]').click();
        await expect(page.locator('[data-coach-intro]')).toBeVisible({ timeout: 60_000 });
        const ctx = page.locator('[data-lb-ctx="key-entry"]');
        await expect(ctx.locator('[data-course-bar]')).toBeVisible();
        await expect(ctx.locator('[data-lb-legend]').first()).toBeVisible();
        const by = ctx.locator('[data-lb-by]');
        await expect(by).toHaveAttribute('data-lb-by', 'closed');
        await shot(page, `3-key-entry-${tag}`, '[data-lb-ctx="key-entry"]');
        await by.locator('[data-lb-by-toggle]').click();
        await expect(by).toHaveAttribute('data-lb-by', 'open');
        await expect(by.locator('[data-lb-row]').first()).toBeVisible();
        await expect(by.locator('[data-lb-run]').first()).toBeVisible();
        await shot(page, `3b-key-entry-open-${tag}`, '[data-lb-ctx="key-entry"] [data-lb-by]');
        await by.locator('[data-lb-by-toggle]').click();
        await expect(by).toHaveAttribute('data-lb-by', 'closed');
        await expect(by.locator('[data-lb-row]')).toHaveCount(0);
        // exit: "By area" open, the area this session advanced marked
        await page.locator('[data-coach-start]').click();
        await page.locator('[data-coach-stop]').click({ timeout: 30_000 });
        const exit = page.locator('[data-lb-ctx="key-exit"]');
        await expect(exit).toBeVisible({ timeout: 30_000 });
        await expect(exit.locator('.lb-adv')).toContainText(lang === 'he' ? 'סגרת את' : 'You closed');
        await expect(exit.locator('[data-lb-by]')).toHaveAttribute('data-lb-by', 'open');
        await expect(exit.locator('[data-lb-row="improv"]')).toHaveAttribute('data-lb-moved', /\d/);
        await shot(page, `4-key-exit-${tag}`, '[data-lb-ctx="key-exit"]');
        expect(errors).toEqual([]);
      });

      test(`${tag}: Progress — every area bar, a step chart, the pace line, the legend`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await seed(page, lang);
        await page.goto(`/?unlock=all&rubato=1&lang=${lang}#/skills`);
        await page.locator('#ps-tab-skills').click();
        await expect(page.locator('[data-sm-level-bars]')).toBeVisible();
        await expect(page.locator('[data-sm-level-bars] [data-course-bar]')).toBeVisible();
        await expect(page.locator('[data-sm-level-bars] [data-lb-legend]')).toBeVisible();
        await expect(page.locator('.lb-pace')).toBeVisible();
        await expect(page.locator('.lb-pace')).toContainText(lang === 'he' ? /סשן/ : /session/);
        const tech = page.locator('[data-area-row="technique"] .sm-line-lb');
        await expect(tech.locator('[data-lb-seg]').first()).toBeVisible();
        await expect(tech.locator('[data-lb-steps]')).toBeVisible();
        await expect(tech.locator('.lb-gap')).toBeVisible();
        await shot(page, `6-progress-${tag}`, '[data-sm-level-bars]');
        if (SHOTS) {
          await page.locator('[data-area-row="harmony"]').scrollIntoViewIfNeeded();
          await shot(page, `6b-progress-rows-${tag}`);
        }
        expect(errors).toEqual([]);
      });

      test(`${tag}: piece coach entry — the Repertoire bar, three cells for the next level`, async ({ page }) => {
        await seed(page, lang);
        await page.goto(`/?unlock=all&rubato=1&lang=${lang}#/pieces`);
        const card = page.locator('[data-lb-ctx="pieces"] [data-level-bar="repertoire"]');
        await expect(card).toBeVisible({ timeout: 30_000 });
        await expect(card.locator('.lb-segs .lb-c')).toHaveCount(3);
        await expect(card.locator('.lb-big')).toBeVisible();
        await expect(card.locator('[data-lb-legend]')).toBeVisible();
        await shot(page, `5-pieces-${tag}`, '[data-lb-ctx="pieces"]');
      });
    });
  }
}
