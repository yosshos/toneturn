// Opens a drill step on its take screen (the wide-screen specs: wideScore, scoreStill), as a player who opened every group of the hub.
import { expect, type Page } from '@playwright/test';
import { revealLevel, startLevel } from './drillLevels';
import { seedLearner, stubMidi } from './pieceScreenKit';

export const GROUPS = ['byear', 'chordmelody', 'comping', 'coord', 'expression', 'form', 'grooves', 'harmony', 'improv', 'lines', 'melody', 'other', 'pitch', 'range', 'reading', 'repertoire', 'rhythm', 'solo', 'technique', 'theory', 'time', 'touch'];

export interface TakeItem {
  family: string;
  level: string;
  mode?: 'diagram' | 'symbol' | 'staff';
  /** The key the step is opened in (its cell); absent: the step's own first. */
  key?: string;
  /** A list run that goes on by itself (hands-free is off in an automated browser unless asked for). */
  handsFree?: boolean;
}

export async function openTake(page: Page, it: TakeItem, LANG: 'en' | 'he') {
  await page.addInitScript(
    ({ g, m }) => {
      localStorage.setItem('toneturn.drillgroups', JSON.stringify(g));
      if (m) (window as unknown as { __mode?: string }).__mode = m;
    },
    { g: GROUPS, m: it.mode },
  );
  await stubMidi(page);
  await seedLearner(page, LANG);
  await page.goto('about:blank');
  await page.goto(`/?unlock=all${it.handsFree ? '&handsfree=1' : ''}&lang=${LANG}#/drills`);
  await page.locator('[data-topic="all"]').click();
  // (a family split over the hub's groups: the card that holds this step)
  await page.locator(`[data-family-levels="${it.family}"][data-steps~="${it.level}"], [data-family="${it.family}"][data-steps~="${it.level}"]:not([data-family-direct])`).first().click();
  if (it.key) {
    const card = await revealLevel(page, it.level);
    if ((await card.getAttribute('aria-expanded')) !== 'true') await card.click();
    await page.locator(`[data-level="${it.level}"] ~ .drill-opts .heat-cell, .drill-level-block:has([data-level="${it.level}"]) .heat-cell`).filter({ hasText: new RegExp(`^${it.key}$`) }).first().click();
  } else await startLevel(page, it.level);
  await page.locator('[data-brief-play]').click({ timeout: 2500 }).catch(() => {});
  await expect(page.locator('[data-drills="run"]')).toBeVisible();
  const speaker = page.locator('[data-drums-choice="speaker"]');
  if (await speaker.isVisible().catch(() => false)) await speaker.click();
  const look = page.locator('[data-glance-start]');
  if (await look.isVisible().catch(() => false)) await look.click();
  const skip = page.locator('[data-rubato-skip]');
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.locator('.score-view svg, .keys-pad, .chord-chart').first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(1200);
}
