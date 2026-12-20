import { expect, test, type Page } from '@playwright/test';

// Course separation, in the browser (owner 2026-12-05; the unit sweep is tests/courseIsolationSweep.test.ts): storage
// holds resume sessions, slots, last places and history from every course; in each course, Today and the Practice tab
// show that course's own continue card and nothing named for another course. Phone width (390 px), English and Hebrew.
test.describe.configure({ timeout: 150_000 });

const COURSES = ['ear', 'voice', 'keys', 'guitar', 'bass', 'drums'] as const;
type C = (typeof COURSES)[number];
/** Each course's last place is a different place, so its card is told apart by data-continue-place. The drums course's
 *  is a place the card names by its saved title (no route name), so that title must show there and nowhere else. */
const PLACE: Record<C, { place: string; hash: string }> = {
  ear: { place: 'lessons', hash: '#/learned' },
  voice: { place: 'technique', hash: '#/drills' },
  keys: { place: 'repertoire', hash: '#/repertoire' },
  guitar: { place: 'licks', hash: '#/encore' },
  bass: { place: 'improv', hash: '#/improv' },
  drums: { place: 'games', hash: '#/arcade' },
};
const tok = (c: C, what: string) => `ISO-${c}-${what}`;

async function seed(page: Page, active: C, lang: 'en' | 'he') {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    async ([active, lang, courses, places]) => {
      const now = Date.now();
      const iso = (msAgo: number) => new Date(now - msAgo).toISOString();
      const d = new Date();
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const cs = courses as string[];
      const pl = places as Record<string, { place: string; hash: string }>;
      const sessions: unknown[] = [];
      const slots: unknown[] = [];
      cs.forEach((c, i) => {
        const lesson = { id: `iso-${c}`, title: `ISO-${c}-lesson`, questions: [{ id: 'q1' }, { id: 'q2' }] };
        // a stamped session (the course's newest entry), a legacy key that names the course, and a stamped slot;
        // the courses are staggered so another course's entry is always the newest overall for most courses
        sessions.push({ key: `topic:iso-${c}:2`, title: `ISO-${c}-session`, lesson, records: [{ outcome: 'right', attempts: [1] }, { outcome: 'right', attempts: [1] }], index: 2, xp: 0, savedAt: iso(60_000 * (i + 1)), course: c });
        sessions.push({ key: `taste:${c}`, title: `ISO-${c}-taste`, lesson, records: [{ outcome: 'right', attempts: [1] }, { outcome: 'right', attempts: [1] }], index: 2, xp: 0, savedAt: iso(60_000 * (i + 1) + 30_000) });
        slots.push({ key: `game:iso-${c}`, title: `ISO-${c}-slot`, route: 'home', done: 1, total: 3, data: {}, savedAt: iso(60_000 * (i + 1) + 40_000), course: c });
        localStorage.setItem(`toneturn.lastPlace.v2.${c}`, JSON.stringify({ place: pl[c].place, hash: pl[c].hash, title: `ISO-${c}-place`, at: iso(5_000), course: c }));
      });
      // an old unstamped place and course-less entries belong to no course
      localStorage.setItem('toneturn.lastPlace.v1', JSON.stringify({ place: 'games', hash: '#/arcade', title: 'ISO-none-place', at: iso(1_000) }));
      sessions.push({ key: 'topic:intervals:2', title: 'ISO-none-session', lesson: { id: 'x', questions: [{ id: 'q1' }] }, records: [{ outcome: 'right', attempts: [1] }], index: 1, xp: 0, savedAt: iso(1_000) });
      slots.push({ key: 'game:euclid', title: 'ISO-none-slot', route: 'home', done: 1, total: 3, data: {}, savedAt: iso(1_000) });
      localStorage.setItem('toneturn.resume.v2', JSON.stringify(sessions));
      localStorage.setItem('toneturn.slots.v1', JSON.stringify(slots));
      const history = cs.map((c, i) => ({ lessonId: 'practice-log', lessonVersion: 1, sessionId: `iso-${c}`, completedAt: iso(3_600_000 * (i + 1)), firstTry: 1, total: 1, xp: 10, missed: [], course: c, durationMs: 600_000, note: `ISO-${c}-note` }));
      const at = iso(0);
      const progress = { version: 1, xp: 60, applied: [], lessons: {}, history, streak: { count: 1, lastDay: day }, review: [] };
      const settings = {
        version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, seenVersion: '9.9.9', track: 'hobby',
        intake: { v: 1, at, music: 2, singing: 2, theory: 2, reading: 1, plays: ['keys', 'guitar', 'bass', 'drums', 'voice'], priorities: null, motivation: 'learn', minutes: 20, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false },
        courses: cs, activeCourse: active,
        courseStart: Object.fromEntries(cs.map((c) => [c, { legacy: true }])), openers: { course: Object.fromEntries(cs.map((c) => [c, at])) },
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
    },
    [active, lang, COURSES as unknown as string[], PLACE] as const,
  );
}

/** Every visible "ISO-<course>-…" token on the page. */
const visibleTokens = (page: Page) => page.evaluate(() => [...new Set((document.body.innerText.match(/ISO-[a-z]+-[a-z]+/g) ?? []))]);

for (const lang of ['en', 'he'] as const) {
  test(`each course's Today and Practice show only that course (${lang}, 390 px)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const c of COURSES) {
      await seed(page, c, lang);
      // `catchup` keeps Today's resume card on in an automated browser (App: automatedRun)
      await page.goto(`/?catchup=1&lang=${lang}#/`);
      const card = page.getByText(tok(c, 'session')).first();
      await expect(card, `${c}: its own continue card on Today`).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('[data-today-continue]'), `${c}: its own last place on Today`).toHaveAttribute('data-continue-place', PLACE[c].place);
      const today = await visibleTokens(page);
      expect(today.filter((x) => !x.startsWith(`ISO-${c}-`)), `${c}: nothing from another course on Today`).toEqual([]);

      await page.goto(`/?catchup=1&lang=${lang}#/arcade`);
      const cont = page.locator('[data-continue-place]').first();
      await expect(cont, `${c}: its own last place on Practice`).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('[data-continue-place]')).toHaveCount(1);
      await expect(cont).toHaveAttribute('data-continue-place', PLACE[c].place);
      if (c === 'drums') await expect(cont).toContainText(tok('drums', 'place'));
      const practice = await visibleTokens(page);
      expect(practice.filter((x) => !x.startsWith(`ISO-${c}-`)), `${c}: nothing from another course on Practice`).toEqual([]);
    }
  });
}

test('Progress → Time: the course alone, a small switch for all courses (320 px)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await seed(page, 'keys', 'en');
  await page.evaluate(() => {
    localStorage.removeItem('toneturn.activityScope');
    sessionStorage.setItem('toneturn.progressTab', 'time');
  });
  await page.goto('/?catchup=1&lang=en#/skills');
  const sw = page.locator('.ps-scope-sw');
  await expect(sw).toBeVisible({ timeout: 30_000 });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  // the keys course has its own log row: its 10 minutes, never another course's
  await page.locator('#ps-tab-time').click();
  await expect(page.locator('[data-pt-minutes]')).toHaveAttribute('data-pt-minutes', '10');
  await page.screenshot({ path: 'test-results/activity-course-320.png' });
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('[data-pt-minutes]')).toHaveAttribute('data-pt-minutes', '60');
  const [w, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(w).toBeLessThanOrEqual(iw + 1);
  // kept on this device
  await page.reload();
  await expect(page.locator('.ps-scope-sw')).toHaveAttribute('aria-checked', 'true', { timeout: 30_000 });
});
