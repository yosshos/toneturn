import { expect, test } from '@playwright/test';

// 0.68.1 (owner): "Continue workout does nothing" — a warm-up block with due mistakes that can't be rebuilt as a
// review used to open nothing; and the card's title named the path step, not what Continue opens.
test.describe('workout Continue always opens something', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  const cases: [string, string, string | null][] = [
    ['an unbuildable due mistake falls back to practice', 'rread:1:1:notes:gone', null],
    ['a buildable due mistake opens the review the card names', 'degree:C0:5', 'Review'],
  ];
  for (const [name, key, title] of cases) {
    test(name, async ({ page }) => {
      await page.goto('/manifest.webmanifest');
      await page.evaluate(async (key) => {
        const now = new Date().toISOString();
        const progress = { version: 1, xp: 40, applied: [], lessons: { 'bflat-two-homes': { best: 6, completions: 1, lastAt: now } }, history: [{ lessonId: 'bflat-two-homes', lessonVersion: 1, sessionId: 's1', completedAt: now, firstTry: 5, total: 6, xp: 40, missed: [] }], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [{ lessonId: 'x', questionId: 'q1', key, answer: 5, addedAt: '2026-01-01T00:00:00.000Z' }] };
        const settings = { version: 2, uiLang: 'en', inputLang: 'en', outputLang: 'en', mode: 'buttons', voiceConsent: true, seenVersion: '9.9.9', miniLessons: false, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: [], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true }, courses: ['ear'], activeCourse: 'ear', workoutToday: { day: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`, blocks: [{ id: 'w1', target: { kind: 'warmup' }, minutes: 5 }, { id: 'w2', target: { kind: 'path' }, minutes: 5 }] } };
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
      }, key);
      await page.goto('/?unlock#/home');
      const card = page.locator('.wk-today');
      // 2026-12-05: the plan card's heading reads "10 min · first: <what Start opens>"; the name sits in [data-plan-next]
      const head = card.locator('.wk-title [data-plan-next], .wk-title:not(:has([data-plan-next]))').first();
      await expect(head).not.toBeEmpty();
      const shown = (await head.innerText()).trim();
      if (title) expect(shown).toBe(title);
      else expect(shown).not.toBe('Review');
      await card.locator('.wk-start').click();
      await expect(page.locator('main.lesson')).toBeVisible();
      expect(new URL(page.url()).hash).toBe('#/play');
    });
  }
});

// SPEC-PRACTICE-SESSION §4–§5: "End" mid-run goes to the end screen (not home); it fits a phone; Done goes home.
test.describe('the session end screen', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test('End early → the end screen with the minutes, the week ring and Momentum; Done → Today', async ({ page }) => {
    await page.goto('/manifest.webmanifest');
    await page.evaluate(async () => {
      const pad = (n: number) => String(n).padStart(2, '0');
      const now = new Date();
      const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const progress = { version: 1, xp: 40, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: today }, review: [], stats: { days: [today], goodSessions: 0, xpByDay: {} } };
      const settings = { version: 2, uiLang: 'en', inputLang: 'en', outputLang: 'en', mode: 'buttons', voiceConsent: true, seenVersion: '9.9.9', miniLessons: false, dailyMinutes: 30, practiceDays: 5, intake: { v: 1, at: now.toISOString(), music: 1, singing: 1, theory: 1, reading: 1, plays: [], priorities: null, motivation: 'learn', minutes: 30, goal: 'general', leaveOut: [], packs: [], noSing: true, noMic: true }, courses: ['ear'], activeCourse: 'ear', courseStart: { ear: { legacy: true } } };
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
      const blocks = [{ id: 'b1', target: { kind: 'practice' }, minutes: 10 }, { id: 'b2', target: { kind: 'practice' }, minutes: 20 }];
      const run = { day: today, blocks, at: 1, used: { b1: 10 * 60000, b2: 2 * 60000 }, steps: [], items: {}, id: `${today}:ear:e2e`, course: 'ear', focus: 'plan', planned: 30 };
      localStorage.setItem('toneturn.slots.v1', JSON.stringify([{ key: `workout:${today}:ear`, title: 'x', route: 'home', done: 1, total: 2, data: run, savedAt: now.toISOString() }]));
    });
    await page.goto('/?unlock#/workoutrun');
    await page.getByRole('button', { name: 'End workout' }).click();
    const end = page.locator('main[data-session-end]');
    await expect(end).toBeVisible();
    await expect(end).toHaveAttribute('data-session-end', '12');
    await expect(end.locator('[data-week-ring]')).toBeVisible();
    await expect(end.locator('[data-momentum]')).toBeVisible();
    await expect(end.locator('[data-feedback="right"]')).toBeVisible();
    await end.locator('[data-feedback="right"]').click();
    await expect(end.locator('[data-feedback="right"] button')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(376);
    await end.locator('[data-se-done]').click();
    await expect(page.locator('main[data-session-end]')).toHaveCount(0);
    expect(new URL(page.url()).hash).toMatch(/^#?\/?(home)?$/);
  });
});
