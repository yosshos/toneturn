import type { Page } from '@playwright/test';

/** Practice tab (0.44): open the games list from the hub (no-op when it is already showing). */
export async function openGames(page: Page) {
  const hubCard = page.locator('[data-hub="games"]');
  const list = page.locator('.play-hero');
  await hubCard.or(list).first().waitFor();
  if (await hubCard.isVisible()) await hubCard.click();
  await list.waitFor();
  // 0.61: the list opens on the course's own category — show them all.
  await page.locator('[data-cat="all"]').click();
}

/** Courses (0.61): switch the active course from the top-bar chip, adding it when it is not yet one of yours. */
export async function switchCourse(page: Page, id: string) {
  await page.locator('[data-course-chip]:visible').first().click();
  const row = page.locator(`[data-course="${id}"]`);
  await page.locator('.course-sheet').waitFor();
  const fresh = !(await row.isVisible());
  if (fresh) await page.locator('[data-course-add]').click();
  await row.click();
  if (!fresh) return;
  // SPEC-COURSE-ENTRY §2.1: a new course is only pending until its Tracks step is confirmed; one without that step joins at once
  const entry = page.locator('[data-course-start]');
  await entry.waitFor();
  if ((await entry.getAttribute('data-course-start')) === 'tracks') await page.locator('[data-tracks-next]').click();
  await page.locator('[data-course-start]:not([data-course-start="tracks"])').waitFor();
}

/**
 * IA 2026-12-07: the Path tab is gone — the path's order (What's next, the course start, Find my level, the practice
 * rooms and, under ?unlock=all, the numbered lesson list) lives on Progress › Overview. Opens it from the tab bar.
 */
export async function openPath(page: Page) {
  await page.locator('.tab[data-tab="skills"]').click();
  const overview = page.locator('#ps-tab-overview');
  await overview.waitFor();
  if ((await overview.getAttribute('aria-selected')) !== 'true') await overview.click();
}
