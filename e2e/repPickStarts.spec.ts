// Played run 2026-12-23: Today > Start > Repertoire > Go > "Choose and start" on the default pick came back to the picker's Pieces
// tab (a minor tune had no key to start in at Level 0). Clicked through: the default pick opens its take, for a learner whose
// tracks come from the first questions and for one with a stored track record; a piece from the Pieces tab opens too.
import { expect, test, type Page } from '@playwright/test';
import { seedLearner, stubMidi } from './pieceScreenKit';

const LANG = process.env.WIDE_LANG === 'he' ? 'he' : 'en';
const SHOT = process.env.SHOT_DIR;
test.use({ viewport: { width: 1371, height: 738 }, ...(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {}) });

const intake = { v: 1, at: '2026-12-20T10:00:00.000Z', music: 2, singing: 1, theory: 2, reading: 2, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 30, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false };
/** Today > Start > Go: the Repertoire block with nothing in progress opens the picker. */
async function picker(page: Page, extra: Record<string, unknown>) {
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  await stubMidi(page);
  await seedLearner(page, LANG, { midiSoundAsked: true, midiInput: 'auto', intake, workoutToday: { day, blocks: [{ id: 'rep-1', target: { kind: 'improv', mode: 'repertoire' }, minutes: 5 }, { id: 'practice-2', target: { kind: 'practice' }, minutes: 3 }] }, ...extra });
  await page.goto(`/?lang=${LANG}#/home`);
  await page.reload();
  await page.locator('.wk-start').first().click({ timeout: 90_000 });
  await page.locator('[data-wk-go]').first().click();
  await expect(page.locator('[data-rep-picker]')).toBeVisible();
}
const RECORDS: [string, Record<string, unknown>][] = [
  ['tracks from the first questions', {}],
  ['stored: jazz and classical', { courseTracks: { keys: { tracks: ['jazz', 'classical'], electives: [] } } }],
  ['stored: classical and jazz', { courseTracks: { keys: { tracks: ['classical', 'jazz'], electives: [] } } }],
];
for (const [name, extra] of RECORDS)
  test(`the default pick opens (${name})`, async ({ page }) => {
    await picker(page, extra);
    if (SHOT) await page.screenshot({ path: `${SHOT}/rep-picker-${LANG}-${name.replace(/\W+/g, '-')}.png` });
    const tune = (await page.locator('[data-rep-picker]').getAttribute('data-rep-picker')) === 'standards';
    await page.locator('[data-rp-start]').click();
    if (tune) await expect(page).toHaveURL(/#\/drills/, { timeout: 60_000 });
    else await expect(page.locator('[data-piece-practice], [data-sf-start], [data-session-frame]').first()).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('[data-rep-picker]')).toHaveCount(0);
    await expect(page.locator('.score-view svg, .chord-chart, [data-brief-ready], [data-sf-start], [data-drill-play]').first()).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(1500);
    if (SHOT) await page.screenshot({ path: `${SHOT}/rep-started-${LANG}-${name.replace(/\W+/g, '-')}.png` });
  });
for (const sub of ['pieces', 'standards'])
  test(`from the ${sub} tab, every row opens`, async ({ page }) => {
    await picker(page, RECORDS[1][1]);
    const tab = async () => {
      const at = await page.locator('[data-rep-picker]').getAttribute('data-rep-picker');
      if (at !== sub) await page.locator('[data-rep-picker] [role=tab], [data-rep-picker] [role=radio]').filter({ hasText: sub === 'pieces' ? /^(Pieces|יצירות)$/ : /^(Standards|סטנדרטים)$/ }).first().click();
      await expect(page.locator(`[data-rep-picker="${sub}"]`)).toBeVisible();
    };
    await tab();
    const n = await page.locator('[data-rp-pick]').count();
    expect(n).toBeGreaterThan(0);
    for (let k = 0; k < n; k++) {
      if (k) {
        await picker(page, RECORDS[1][1]);
        await tab();
      }
      await page.locator('[data-rp-pick]').nth(k).click();
      await page.locator('[data-rp-start]').click();
      await expect(page.locator('[data-rep-picker]')).toHaveCount(0);
      await expect(page).toHaveURL(sub === 'pieces' ? /#\/(pieces|repertoire\/score)/ : /#\/drills/, { timeout: 60_000 });
      await expect(page.locator('.score-view svg, .chord-chart, [data-brief-ready], [data-sf-start], [data-drill-play]').first()).toBeVisible({ timeout: 60_000 });
    }
  });
