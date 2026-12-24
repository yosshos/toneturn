// Repertoire's search in both widths (owner-approved mockup 2026-12-24): on a wide screen the field stands in the head, on a phone a
// button in the head opens it.
import type { Locator, Page } from '@playwright/test';

/** The search field of the Classical ('library') or Jazz ('rep') tab, opened if a phone's button still hides it. */
export async function repSearch(page: Page, tab: 'library' | 'rep'): Promise<Locator> {
  await page.locator('.rf').waitFor({ timeout: 60_000 });
  const field = page.locator(`[data-${tab}-search]`);
  if (!(await field.count())) await page.locator('[data-rep-find]').click();
  return field;
}
