import { expect, test, type Page } from '@playwright/test';

// Owner 2026-11-28: on a dense hands-together staff on a phone (scales-32: the modes, 4 octaves HT, B♭ dorian
// first) the finger numbers under the lowest ledger-line notes ran past the bottom of the cropped staff box, cut in half.
// The exercise stays on one screen (the box keeps its height); a finger number that would be clipped is hidden — each one
// is either fully inside its staff's box or not drawn at all, and the staff boxes are as tall as before.
// E2E_BASE: point at another dev server (a worktree's own vite). SHOTS: a folder for the screenshots.
test.use({ hasTouch: true, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

const seed = async (page: Page, lang: 'en' | 'he') => {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async ({ lang }) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const drills = { showFingering: true, keyOrder: 'fifths-up', continuous: 'off', continuousAccuracy: 0.95, emphasis: 'both', inPath: true, inWorkout: true, instrument: 'piano' };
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
  }, { lang });
};

/** Per staff SVG on the run screen: its drawn height, and the finger numbers drawn (visible) that stick out of its box. */
const measure = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.take-staff .score-view svg')].map((svg) => {
      const b = svg.getBoundingClientRect();
      const v = (svg as SVGSVGElement).viewBox.baseVal;
      const anns = [...svg.querySelectorAll('g.vf-annotation')];
      const shown = anns.filter((g) => getComputedStyle(g).visibility !== 'hidden');
      // the digit's ink: from its baseline up to its cap height (the computed font size), across its own box
      const cut = shown.filter((g) => {
        const t = g.querySelector('text')!;
        const base = Number(t.getAttribute('y'));
        const fs = parseFloat(getComputedStyle(t).fontSize);
        const bb = t.getBBox();
        return base > v.y + v.height + 0.5 || base - 0.75 * fs < v.y - 0.5 || bb.x < v.x - 0.5 || bb.x + bb.width > v.x + v.width + 0.5;
      }).length;
      return { h: Math.round(b.height * 10) / 10, vb: svg.getAttribute('viewBox'), fs: svg.querySelector('g.vf-annotation text')?.getAttribute('font-size'), anns: anns.length, shown: shown.length, cut };
    }),
  );

for (const w of [375, 320]) {
  test(`scales-32 hands together on a ${w} px phone: no finger number cut by the staff box (he)`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 720 });
    await seed(page, 'he');
    await page.goto('about:blank');
    await page.goto('/?unlock=all&lang=he#/drills');
    await page.waitForTimeout(800);
    await page.locator('[data-topic="all"]').click();
    await page.waitForTimeout(400);
    await page.locator('[data-family-levels="scales"], [data-family="scales"]:not([data-family-direct])').click();
    const card = page.locator('[data-level="scales-32"]');
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
    await page.locator('[data-level-start="scales-32"]').click();
    await page.locator('[data-brief-play]').click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(1200);
    await expect(page.locator('.take-staff[data-hands-together] .score-view svg').first()).toBeVisible();
    const m = await measure(page);
    console.log(`FINGERCLIP ${w} ${JSON.stringify(m)}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/fingerclip-${w}-he.png` });
    expect(m.length).toBeGreaterThan(1);
    expect(m.reduce((a, s) => a + s.anns, 0)).toBeGreaterThan(0);
    // every finger number either fully inside its staff's box or hidden
    expect(m.map((s) => s.cut)).toEqual(m.map(() => 0));
    // most fingers still shown (only the clipped few are hidden)
    expect(m.reduce((a, s) => a + s.shown, 0)).toBeGreaterThan(m.reduce((a, s) => a + s.anns, 0) / 2);
    // the boxes keep their height: the hiding happens after the crop, so the visible fingers' boxes still count
    const tops = await page.evaluate(() => [...document.querySelectorAll('.take-staff .score-view svg')].map((svg) => {
      const vb = (svg as SVGSVGElement).viewBox.baseVal;
      // un-hide for the measurement: the crop's box must not depend on what was hidden
      const hid = [...svg.querySelectorAll('g.vf-annotation[visibility="hidden"]')];
      hid.forEach((g) => g.removeAttribute('visibility'));
      const bb = (svg as SVGGraphicsElement).getBBox();
      hid.forEach((g) => g.setAttribute('visibility', 'hidden'));
      return { vbH: vb.height, full: Math.min(120, Math.ceil(bb.y + bb.height + 6)) - vb.y };
    }));
    for (const t of tops) expect(t.vbH).toBe(t.full);
    // still one screen
    const over = await page.evaluate(() => document.scrollingElement!.scrollHeight - innerHeight);
    expect(over).toBeLessThanOrEqual(2);
  });
}
