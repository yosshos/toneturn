import { expect, test } from '@playwright/test';

// Owner rules "an exercise fits one screen" and "text fits its button / never touches its neighbour" (design stage 3 audit,
// docs/AUDIT-DESIGN-CONFORMANCE-2026-12-20.md): the real lesson screen on one item (the dev gallery, #/dev/lesson).
//  - a degree question and a note-sequence question (with the lesson gate sheet over it) at 1280x800: nothing to scroll
//    (the shell's 24 px of bottom padding under the control row was the scroll);
//  - at 390 px the how-to line ("Tap the notes in order, then Done") keeps clear of the pace goal's time label.
// E2E_BASE: point at another dev server (a worktree's own vite).
test.use({ ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });
test.describe.configure({ timeout: 90_000 });

const open = async (page: import('@playwright/test').Page, lang: 'en' | 'he', s: string) => {
  await page.goto(`/?sim=1#/dev/lesson?lang=${lang}&s=${s}&mode=buttons`);
  await page.locator('main.lesson .ask').waitFor({ timeout: 30_000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => (document.querySelector('.sim-banner') as HTMLElement | null)?.style.setProperty('display', 'none'));
};

for (const lang of ['en', 'he'] as const)
  for (const s of ['degree', 'gate'])
    test(`${s} question fits one screen at 1280x800 (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, lang, s);
      const tall = await page.evaluate(() => document.scrollingElement!.scrollHeight - innerHeight);
      expect(tall, 'nothing to scroll').toBeLessThanOrEqual(4);
    });

for (const lang of ['en', 'he'] as const)
  test(`390 px: the how-to line keeps clear of the pace goal's time label (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, lang, 'gate');
    const g = await page.evaluate(() => {
      const label = document.querySelector('.pace-bar span')?.getBoundingClientRect();
      const hint = document.querySelector('.stage .hint')?.getBoundingClientRect();
      return label && hint ? { labelBottom: label.bottom, hintTop: hint.top, labelLeft: label.left, labelRight: label.right, hintLeft: hint.left, hintRight: hint.right } : null;
    });
    expect(g, 'both the label and the hint are there').not.toBeNull();
    // never touching: the label ends above the hint line, or they do not share any width
    const apart = g!.labelBottom <= g!.hintTop - 1 || g!.labelRight <= g!.hintLeft || g!.labelLeft >= g!.hintRight;
    expect(apart, JSON.stringify(g)).toBe(true);
  });
