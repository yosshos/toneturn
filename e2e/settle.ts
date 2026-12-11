import type { Page } from '@playwright/test';

/**
 * Wait until the layout stops moving before a one-screen check measures it: the fonts are in, and the page's scroll size
 * and the main screen's box read the same twice in a row (frames apart). A game's screen, a staff engraved by VexFlow or
 * a late chip row can still grow for a moment after the route opens; a fixed sleep measured it half-built ("taller by
 * N px" that was gone a frame later). Gives up after `timeout` ms and lets the check measure what is there.
 */
export async function settled(page: Page, timeout = 2500): Promise<void> {
  await page.evaluate(() => document.fonts?.ready.then(() => undefined)).catch(() => undefined);
  const sample = () =>
    page.evaluate(
      () =>
        new Promise<string>((res) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const se = document.scrollingElement ?? document.documentElement;
              const m = document.querySelector('main')?.getBoundingClientRect();
              res(`${se.scrollHeight}x${se.scrollWidth}|${m ? `${Math.round(m.height)}x${Math.round(m.width)}` : '-'}`);
            }),
          ),
        ),
    );
  const end = Date.now() + timeout;
  let last = await sample().catch(() => '');
  let same = 0;
  while (Date.now() < end) {
    await page.waitForTimeout(120);
    const now = await sample().catch(() => '');
    if (now === last) {
      if (++same >= 2) return;
    } else {
      same = 0;
      last = now;
    }
  }
}
