import { expect, test, type Page } from '@playwright/test';

// SPEC-DIAGNOSTIC-FEEDBACK §5.5 (Phase 1b′): a fast-path void at 320×720, English and Hebrew, hands-free on and off.
// The dev-only fake take `__fakeTake = 'as'` plays the item's contrary-motion sibling cleanly on a keyboard (MIDI).
// The review shows the line exactly once, no error map, no Loop, and fits the screen (no vertical overflow).
// E2E_BASE: point at another dev server (a worktree's own vite). SHOTS=1 saves the screens to SHOTS_DIR.
test.use({ viewport: { width: 320, height: 720 }, hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

// the player's state (as feedbackUi.spec.ts seeds it; importing that spec would register its tests here too)
const seed = async (page: Page, lang: 'en' | 'he') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (lang) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano', guitarAddOns: ['jazz'], bassTrack: 'both', drumView: 'staff' };
    const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9', drills };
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
  }, lang);
};

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS_DIR ?? 'test-results'}/${name}.png` });
};

for (const lang of ['en', 'he'] as const)
  for (const hf of [false, true]) {
    test(`a fast-path void: one line, no error map or Loop, no overflow (${lang}, hands-free ${hf ? 'on' : 'off'})`, async ({ page }) => {
      await seed(page, lang);
      await page.addInitScript(() => {
        (window as unknown as { __fakeTake: string }).__fakeTake = 'as';
        (window as unknown as { __fakeAs: object }).__fakeAs = { motion: 'contrary' };
      });
      await page.goto('about:blank');
      await page.goto(`/?unlock=all&lang=${lang}${hf ? '&handsfree' : ''}#/drills`);
      await page.locator('[data-family-levels="scales"]').click();
      await page.locator('[data-level="scales-3"]').click();
      await page.locator('[data-level-start="scales-3"]').click();
      await page.locator('[data-drill-play]').click();
      const review = page.locator('[data-review="void"]');
      // hands-free (design harvest item 5): between takes the staff and the toast; Pause opens the review and it stays
      // (the line is in the bar, the review keeps only Show me)
      if (hf) {
        await expect(page.locator('[data-hf-toast="1"]')).toBeVisible();
        await page.locator('[data-take-line="hf"] [data-hf-pause="running"]').click();
      }
      await expect(review).toBeVisible();
      const lines = page.locator('[data-diag-line]:not([data-diag-line="bare"])');
      await expect(lines).toHaveCount(1);
      const text = (await lines.first().innerText()).trim();
      expect(text).toContain(lang === 'en' ? 'You played contrary motion. This one is parallel.' : 'ניגנתם בתנועה נגדית');
      // the line once on screen (the bar or the review, never both)
      const body = await page.locator('body').innerText();
      const needle = lang === 'en' ? 'You played contrary motion' : 'ניגנתם בתנועה נגדית';
      expect(body.split(needle).length - 1).toBe(1);
      await expect(page.locator('[data-loop-start]')).toHaveCount(0);
      await expect(page.locator('.error-map, [data-error-map]')).toHaveCount(0);
      await expect(page.locator('[data-diag-show]')).toHaveCount(1);
      await shot(page, `diag-void-${lang}-${hf ? 'hf' : 'manual'}`);
      // no vertical overflow: the review fits the 720 px screen
      const over = await page.evaluate(() => document.scrollingElement!.scrollHeight - window.innerHeight);
      expect(over).toBeLessThanOrEqual(1);
    });
  }
