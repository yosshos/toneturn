import { expect, test, type Page } from '@playwright/test';
import { levelBarLearner } from '../tests/fixtures/levelBarLearner';

// SPEC-MULTI-TRACK v0.4 §2.7 (MT3, people surfaces): Me shows each of a course's tracks ("Classical 5 · Jazz 3") inside
// the course's stat, two lines, never shrunk and never overflowing; the friends' course board shows a friend's tracks in
// that friend's own order; Compare has one column per track. One track looks exactly as before.
// MT_SHOTS=<dir>: Hebrew and English at 390 and 1280 px, a one-track and a two-track learner (names start `p-`).

const SHOTS = process.env.MT_SHOTS;

const seed = async (page: Page, lang: 'en' | 'he', tracks: string[]) => {
  await page.goto('/manifest.webmanifest');
  const L = levelBarLearner(Date.now(), Date.now());
  await page.evaluate(
    async ({ lang, L, tracks }) => {
      const now = new Date().toISOString();
      const hw = (l: number) => ({ courseHW: { l, nLast: 0 } });
      const per: Record<string, unknown> = { classical: hw(5), jazz: hw(3) };
      const store = { kind: 'store', passes: L.passes, rankHW: L.rankHW, courseHW: { l: 5, nLast: 0 }, tracks: Object.fromEntries(tracks.map((t) => [t, per[t]])) };
      const axisRows = { 'ax:keys:store': store, 'ax:keys:log:level': { kind: 'levels', ups: L.ups } };
      const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [], drillItems: L.items, axisRows };
      const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, midiInput: true, miniLessons: false, noSing: true, noMic: true, birthYear: 1990, nickname: 'Pianista', intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['piano'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true }, courses: ['keys', 'ear', 'voice'], activeCourse: 'keys', courseTracks: { keys: { tracks, electives: [] } }, drillStart: { scales: 1 }, seenVersion: '9.9.9' };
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
    { lang, L, tracks },
  );
};

const shot = async (page: Page, name: string) => {
  if (!SHOTS) return;
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
};

/** No text runs out of its box: every pair stays inside the stat (or row) that holds it. */
const fits = async (page: Page, sel: string) => {
  const bad = await page.locator(sel).evaluateAll((els) =>
    els
      .map((el) => {
        const box = (el.closest('[data-stat], .fr-row, .cl-item') as HTMLElement | null)?.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        return box && (r.left < box.left - 1 || r.right > box.right + 1) ? el.textContent : null;
      })
      .filter(Boolean),
  );
  expect(bad).toEqual([]);
};

for (const lang of ['en', 'he'] as const) {
  for (const width of SHOTS ? [390, 1280] : [390]) {
    for (const tracks of [['classical', 'jazz'], ['classical']]) {
      const tag = `${lang}-${width}-${tracks.length === 1 ? '1track' : '2tracks'}`;
      test(`people surfaces show each track: ${tag}`, async ({ page }) => {
        await page.setViewportSize({ width, height: width < 600 ? 844 : 860 });
        await seed(page, lang, tracks);
        await page.goto(`/?lang=${lang}#/me`);
        const stat = page.locator('[data-stat="keys"]').first();
        await expect(stat).toBeVisible({ timeout: 60_000 });
        if (tracks.length > 1) {
          await expect(stat.locator('[data-me-tracks="keys"] [data-track-pair]')).toHaveCount(2);
          await expect(stat.locator('[data-track-pair="classical"]')).toHaveAttribute('data-level', '5');
          await expect(stat.locator('[data-track-pair="jazz"]')).toHaveAttribute('data-level', '3');
          await fits(page, '[data-track-pair]');
        } else {
          await expect(stat.locator('[data-me-tracks]')).toHaveCount(0);
        }
        await shot(page, `p-me-${tag}`);

        await page.goto(`/?demoFriends&lang=${lang}#/friends`);
        await page.locator('[data-fr-scope="course"]').click({ timeout: 60_000 });
        const board = page.locator('[data-fr-course="keys"]');
        await expect(board).toBeVisible();
        // the friend's tracks in the friend's own order (jazz first), whatever the learner's own
        await expect(board.locator('[data-fr-tracks="jazz,classical"]')).toHaveCount(1);
        await expect(board.locator(`[data-fr-tracks="${tracks.join(',')}"]`)).toHaveCount(tracks.length > 1 ? (tracks.join() === 'jazz,classical' ? 2 : 1) : 0);
        await fits(page, '.fr-trk [data-track-pair]');
        await shot(page, `p-friends-${tag}`);
        await board.locator('.fr-open:not([disabled])').filter({ has: page.locator('[data-fr-tracks]') }).first().click();
        const card = page.locator('[data-fc-tracks="jazz,classical"]');
        await expect(card).toBeVisible();
        await expect(card.locator('.fc-trk-grid .h')).toHaveCount(2);
        await shot(page, `p-compare-${tag}`);
      });
    }
  }
}

// §2.7 the Classical library's "your level" reads the Classical track: a learner with it sees the mark at that track's
// level; a learner without it (Jazz only) sees no "your level" mark at all.
for (const lang of ['en', 'he'] as const) {
  for (const tracks of [['jazz', 'classical'], ['jazz']]) {
    const tag = `${lang}-390-${tracks.length === 1 ? 'jazzonly' : '2tracks'}`;
    test(`classical library your level: ${tag}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await seed(page, lang, tracks);
      await page.goto(`/?lang=${lang}#/classical`);
      await expect(page.locator('.cl-row, [data-lib-level], h1').first()).toBeVisible({ timeout: 60_000 });
      await page.waitForTimeout(1500);
      if (tracks.includes('classical')) await expect(page.locator('[data-your-level]').first()).toBeVisible();
      else await expect(page.locator('[data-your-level]')).toHaveCount(0);
      await shot(page, `p-library-${tag}`);
    });
  }
}
