// Icon audit 2026-12-09 (owner: Improvise and Styles shared one icon on the Practice page): on every swept screen no two
// tiles or rows that say different things carry the same icon. The rendered counterpart of tests/iconUnique.test.ts:
// every icon is tagged (LineIcon data-icon, a Glyph data-icon="g:<kind>", a chrome Icon its ico-<key> class).
import { expect, test, type Page } from '@playwright/test';

const ROUTES = ['', '#/arcade', '#/skills', '#/me', '#/settings', '#/settings/devices', '#/settings/account', '#/friends', '#/drills', '#/alltools', '#/classical', '#/repertoire', '#/games', '#/diary', '#/badges', '#/vocal'];
/** The controls' marks repeat by nature (a chevron on every row, a close on every sheet). */
const CONTROL = ['chev', 'x', 'close', 'back', 'fwd', 'next', 'plus', 'minus', 'search', 'down', 'up', 'more', 'tick', 'play', 'pause', 'stop', 'again', 'edit', 'pencil', 'lock', 'about', 'flag', 'check', 'star', 'record'];

async function seed(page: Page, course: string) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (course) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: { placement: { completions: 1 } }, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const courses = ['ear', 'keys', 'guitar', 'bass', 'drums', 'voice'];
    const settings = { version: 2, uiLang: 'en', inputLang: 'en', outputLang: 'en', mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses, activeCourse: course, courseStart: Object.fromEntries(courses.map((c) => [c, { legacy: true }])), seenVersion: '9.9.9' };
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
  }, course);
}

/** Pairs of different rows on the screen that share an icon. */
async function sharedIcons(page: Page): Promise<string[]> {
  return page.evaluate((control) => {
    const idOf = (el: Element): string | null => {
      const d = el.getAttribute('data-icon');
      if (d) return d;
      const m = (el.getAttribute('class') ?? '').match(/\bico-([a-z0-9]+)\b/);
      return m ? `c:${m[1]}` : null;
    };
    const rowOf = new Map<string, Set<string>>();
    for (const el of document.querySelectorAll('[data-icon], svg.ico')) {
      const id = idOf(el);
      if (!id || control.includes(id.replace(/^c:/, ''))) continue;
      // the global chrome (bottom nav, side menu) is checked on its own; a settings group's heading repeats its row's icon
      if (el.closest('.tabbar, .side-nav, .sg-icon, .k-close, .icon-btn, .tab-topbar, .ex-top, header')) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const row = el.closest('button, a, [role="tab"], .k-row, li, .k-card');
      if (!row) continue;
      const name = (row.querySelector('b, strong, .c2-name, .k-row-tx, small') ?? row).textContent?.replace(/\s+/g, ' ').trim().slice(0, 60) ?? '';
      if (!name) continue;
      rowOf.set(id, new Set([...(rowOf.get(id) ?? []), name]));
    }
    return [...rowOf].filter(([, names]) => names.size > 1).map(([id, names]) => `'${id}' on ${[...names].map((n) => `"${n}"`).join(' and ')}`);
  }, CONTROL);
}

test.describe('icons', () => {
  test.setTimeout(600_000);
  for (const course of ['keys', 'ear', 'guitar', 'bass', 'drums', 'voice']) {
    test(`no two rows share an icon on one screen (${course})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await seed(page, course);
      const bad: string[] = [];
      for (const r of ROUTES) {
        await page.goto(`/?lang=en${r}`);
        await page.locator('main, .tabbar').first().waitFor({ timeout: 90_000 });
        await page.waitForTimeout(700);
        for (const x of await sharedIcons(page)) bad.push(`${r || '#/'}: ${x}`);
      }
      expect(bad).toEqual([]);
    });
  }

  test('the bottom nav and the side menu: each section its own icon', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await seed(page, 'keys');
    await page.goto('/?lang=en#/arcade');
    await expect(page.locator('[data-side-nav]')).toBeVisible({ timeout: 90_000 });
    const ids = await page.locator('[data-side-nav] [data-icon]').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getAttribute('data-icon')!));
    expect(ids.length).toBeGreaterThan(4);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
  });
});
