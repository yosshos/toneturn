import { expect, test, type Page } from '@playwright/test';

// SPEC-MULTI-TRACK v0.4 (docs/mock-multi-track.html, owner 2026-12-16): the Progress overview (one hero block per track,
// the compact table, "What's next" with one card per track, the week per track), the skill map (the table with a column
// per track, the held line, the legend, one radar per track), Today (the lead line and its swap) and the course
// settings' Tracks row. One track has no track parts but its own What's next card.
// MT_SHOTS=<dir>: Hebrew and English at 390 and 1280 px, a one-track and a two-track learner.

const SHOTS = process.env.MT_SHOTS;

// the mockup's learner: Technique 5 and Touch 6 shared; Classical's own areas at 6 (held at 5); Jazz at 3
const CLASSICAL = { technique: 5, touch: 6, time: 6, harmony: 6, solo: 6, byear: 5, reading: 6, repertoire: 6 };
const JAZZ = { technique: 5, touch: 6, time: 4, harmony: 3, comping: 3, solo: 3, improv: 2, byear: 3, reading: 3, repertoire: 3 };

const seed = async (page: Page, lang: 'en' | 'he', tracks: string[]) => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ({ lang, tracks, CLASSICAL, JAZZ }) => {
      const now = new Date().toISOString();
      const sec = (hw: Record<string, number>, l: number) => ({ shownHW: hw, rankHW: hw, courseHW: { l, nLast: 0 } });
      const per: Record<string, unknown> = { classical: sec(CLASSICAL, 5), jazz: sec(JAZZ, 3) };
      const wide: Record<string, number> = { ...JAZZ };
      for (const [k, v] of Object.entries(CLASSICAL)) wide[k] = Math.max(wide[k] ?? 0, v);
      const store = { kind: 'store', shownHW: wide, rankHW: wide, courseHW: { l: 5, nLast: 0 }, tracks: Object.fromEntries(tracks.map((t) => [t, per[t]])) };
      const axisRows = { 'ax:keys:store': store };
      // scales passed in G, D, A and E: the technique area has counted passes, so its key lines (keys left) show
      const ago = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
      const drillItems: Record<string, unknown> = {};
      for (const k of [7, 2, 9, 4]) {
        const id = `scales:scale:${k}:R:o1`;
        drillItems[id] = {
          itemId: id, family: 'scales', key: k, hands: 'R', cleanBpm: 90, goalBpm: 90, streak: 0, fails: 0,
          ewma: { cv: 0.03, sd: 10, vsd: 5, hands: 0, acc: 0.98 }, takes: 6, last: ago(1), history: [{ at: ago(1), bpm: 90, cv: 0.03 }], targetBpm: 83,
          passLog: [{ at: ago(3), bpm: 88 }, { at: ago(3), bpm: 88 }, { at: ago(1), bpm: 90 }],
        };
      }
      const progress = { version: 1, xp: 300, applied: [], lessons: {}, history: [{ lessonId: 'practice-log', lessonVersion: 1, sessionId: 's1', completedAt: now, firstTry: 1, total: 1, xp: 20, missed: [], course: 'keys' }], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [], drillItems, axisRows };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, midiInput: true, miniLessons: false, noSing: true, noMic: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['piano'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true }, courses: ['keys', 'ear'], activeCourse: 'keys', courseTracks: { keys: { tracks, electives: [] } }, drillStart: { scales: 1 }, seenVersion: '9.9.9', courseStart: { keys: { legacy: true }, ear: { legacy: true } }, openers: { course: { keys: now, ear: now } } };
      localStorage.clear();
      sessionStorage.clear();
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
    { lang, tracks, CLASSICAL, JAZZ },
  );
};

const shot = async (page: Page, name: string, el?: string) => {
  if (!SHOTS) return;
  if (el) await page.locator(el).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
};

/** No text runs out of the card that holds it. */
const fits = async (page: Page, sel: string) => {
  const bad = await page.locator(sel).evaluateAll((els) =>
    els
      .map((el) => {
        const box = (el.closest('.k-card') as HTMLElement | null)?.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        return box && (r.left < box.left - 1 || r.right > box.right + 1) ? (el.textContent ?? '').slice(0, 60) : null;
      })
      .filter(Boolean),
  );
  expect(bad).toEqual([]);
};

const progressTab = async (page: Page, lang: string, tab: 'overview' | 'skills') => {
  await page.goto(`/?unlock=all&lang=${lang}#/skills`);
  await page.evaluate((t) => sessionStorage.setItem('toneturn.progressTab', t), tab);
  await page.reload();
};

for (const lang of ['en', 'he'] as const) {
  for (const width of SHOTS ? [390, 1280] : [390]) {
    for (const tracks of [['classical', 'jazz'], ['classical']]) {
      const multi = tracks.length > 1;
      const tag = `${lang}-${width}-${multi ? '2tracks' : '1track'}`;
      test(`multi-track screens: ${tag}`, async ({ page }) => {
        test.setTimeout(240_000);
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.setViewportSize({ width, height: width < 600 ? 844 : 860 });
        await seed(page, lang, tracks);

        // Progress overview: the hero, the compact table, What's next
        await progressTab(page, lang, 'overview');
        await expect(page.locator('.pv-overview')).toBeVisible({ timeout: 60_000 });
        if (multi) {
          const hero = page.locator('[data-track-hero="keys"]');
          await expect(hero.locator('[data-hero-track]')).toHaveCount(2);
          await expect(hero.locator('[data-hero-track="classical"]')).toHaveAttribute('data-level', '5');
          await expect(hero.locator('[data-hero-track="jazz"]')).toHaveAttribute('data-level', '3');
          await expect(page.locator('[data-next-card]')).toHaveCount(2);
          // §2.7 the top bar's course chip carries the short form on a phone
          if (width < 600) await expect(page.locator('.v2-topbar [data-course-tracks="classical,jazz"] [data-track-pair]')).toHaveCount(2);
          await fits(page, '.trk-nx b, .trk-nx small, .trk-go');
        } else {
          await expect(page.locator('[data-track-hero], [data-track-table]')).toHaveCount(0);
          // owner 2026-12-22: one track has the same What's next card, without the "shared" tag
          await expect(page.locator('[data-next-card]')).toHaveCount(1);
          await expect(page.locator('[data-shared-tag]')).toHaveCount(0);
        }
        await shot(page, `mt-overview-${tag}`);
        if (multi) await shot(page, `mt-next-${tag}`, '[data-track-next]');

        // Skill map: the table, the held line, the legend, one radar per track
        await progressTab(page, lang, 'skills');
        await expect(page.locator('.skillmap')).toBeVisible({ timeout: 60_000 });
        if (multi) {
          const t = page.locator('.skillmap [data-track-table="keys"]');
          await expect(t).toBeVisible();
          await expect(t.locator('[data-tt-cell="technique:shared"]')).toBeVisible();
          await expect(t.locator('[data-tt-cell="comping:classical"] .trk-nc')).toHaveCount(0);
          await expect(t.locator('[data-track-legend]')).toBeVisible();
          await expect(page.locator('[data-track-radar]')).toHaveCount(2);
          await fits(page, '.trk-table .an, .trk-table .h, .trk-held, .trk-lg span');
          await shot(page, `mt-skillmap-${tag}`);
          await shot(page, `mt-radars-${tag}`, '[data-track-radars]');
        } else {
          await expect(page.locator('[data-track-table], [data-track-radar]')).toHaveCount(0);
          await shot(page, `mt-skillmap-${tag}`);
        }

        // Today: the workout card's lead line (two tracks) and its legend; one track: no line
        await page.goto(`/?unlock=all&lang=${lang}#/home`);
        await expect(page.locator('[data-plan-card]')).toBeVisible({ timeout: 60_000 });
        await expect(page.locator('[data-lead-track]')).toHaveCount(multi ? 1 : 0);
        await shot(page, `mt-today-${tag}`, '[data-plan-card]');

        // Settings: the Tracks row
        await page.goto(`/?lang=${lang}#/settings/learning`);
        const picker = page.locator('[data-track-picker="keys"]');
        await picker.scrollIntoViewIfNeeded({ timeout: 60_000 }).catch(() => {});
        await expect(picker).toBeVisible({ timeout: 60_000 });
        await expect(picker.locator('[data-main-track]')).toHaveCount(multi ? 1 : 0);
        await shot(page, `mt-settings-${tag}`, '[data-track-picker="keys"]');
        expect(errors).toEqual([]);
      });
    }
  }
}
