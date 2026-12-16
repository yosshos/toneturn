import { expect, test, type Page } from '@playwright/test';

// SPEC-STYLE-FOCUS (owner 2026-11-22): the style chips beside the two self-ratings at the course start (jazz
// pre-selected first, up to three, the first is the main style), the same chips per course in Settings, and the style
// taster card on Today (one groove, one lick, 8 bars over the band, then "add it?"). Hebrew, one phone screen.
test.use({ viewport: { width: 390, height: 844 } });

const SHOTS = 'test-results/style-focus-shots';
const fits = async (page: Page, what: string) => {
  const over = await page.evaluate(() => document.scrollingElement!.scrollHeight - window.innerHeight);
  expect(over, `${what} fits one phone screen`).toBeLessThanOrEqual(4);
};
const noSideScroll = async (page: Page, what: string) => {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, `${what}: no horizontal scroll`).toBeLessThanOrEqual(iw + 1);
};

/** A keys player in Hebrew, past the course start, with the exposure service running for a while. */
async function seed(page: Page, settingsExtra: Record<string, unknown> = {}) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (settingsExtra) => {
    const now = new Date();
    const iso = now.toISOString();
    const ago = (d: number) => new Date(now.getTime() - d * 86400000).toISOString().slice(0, 10);
    const progress = { version: 1, xp: 300, applied: [], lessons: {}, history: [{ lessonId: 'practice-log', lessonVersion: 1, sessionId: 's1', completedAt: iso, firstTry: 1, total: 1, xp: 20, missed: [], course: 'keys' }], streak: { count: 1, lastDay: iso.slice(0, 10) }, review: [] };
    const settings = {
      version: 2, uiLang: 'he', inputLang: 'he', outputLang: 'he', mode: 'buttons', voiceConsent: true, seenVersion: '9.9.9', track: 'hobby',
      intake: { v: 1, at: iso, music: 2, singing: 1, theory: 2, reading: 1, plays: ['keys'], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false },
      courses: ['ear', 'keys'], activeCourse: 'keys',
      courseStart: { ear: { legacy: true }, keys: { legacy: true } },
      openers: { course: { ear: iso, keys: iso } },
      styleFocus: { keys: { main: 'jazz', also: [] } },
      styleTaste: { since: ago(40) },
      ...settingsExtra,
    };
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
  }, settingsExtra);
}

test.describe('style focus (SPEC-STYLE-FOCUS)', () => {
  // SPEC-MULTI-TRACK §2.9 (MT2): a course with tracks (the piano) picks its tracks in place of the style chips
  test('the track picker at the instrument choice: the default track, a second one, the main track and its line (he)', async ({ page }) => {
    await page.goto('/?sim=1&welcome=1&lang=he');
    await page.locator('[data-ob="start"]').click();
    await page.locator('[data-ob="listen"]').click();
    await expect(page.locator('[data-ob="taste-0"]')).toBeEnabled({ timeout: 10_000 });
    await page.locator('[data-ob="taste-0"]').click();
    await page.locator('[data-ob="taste-next"]').click();
    await page.locator('[data-ob="course-keys"]').click();
    await page.locator('[data-ob="courses-next"]').click();
    await page.locator('[data-report="bit"]').click();
    const r = page.locator('[data-course-start="ratings"][data-cs-course="keys"]');
    await expect(r).toBeVisible();
    await expect(r.locator('[data-style-focus]')).toHaveCount(0);
    const picker = r.locator('[data-track-picker="keys"]');
    await expect(picker).toHaveAttribute('data-tracks', 'jazz');
    // the last track can't go; one track has no main choice
    await expect(picker.locator('[data-track-opt="jazz"]')).toBeDisabled();
    await expect(picker.locator('[data-main-track]')).toHaveCount(0);
    await r.locator('[data-cs-rate="ear"] [data-rate="4"]').click();
    await r.locator('[data-cs-rate="reading"] [data-rate="3"]').click();
    await picker.locator('[data-track-opt="classical"]').click();
    await expect(picker).toHaveAttribute('data-tracks', 'jazz,classical');
    await expect(picker.locator('[data-track-note="add"]')).toBeVisible();
    await expect(picker.locator('.trk-main-hint')).toContainText('המסלול הראשי: מוצג ראשון ומוביל ראשון');
    await picker.locator('[data-main-opt="classical"]').click();
    await expect(picker).toHaveAttribute('data-tracks', 'classical,jazz');
    await fits(page, 'ratings + picker');
    await noSideScroll(page, 'ratings + picker');
    await page.screenshot({ path: `${SHOTS}/tracks-course-start-he.png` });
    await r.locator('[data-cs-ratings-done]').click();
    await expect(page.locator('[data-course-start="setup"], [data-opener]').first()).toBeVisible();
    // the ordered record is stored (first = main), never Settings.track
    const stored = await page.evaluate(
      () =>
        new Promise<unknown>((res) => {
          const q = indexedDB.open('toneturn', 1);
          q.onsuccess = () => {
            const g = q.result.transaction('kv').objectStore('kv').get('settings');
            g.onsuccess = () => res(g.result?.courseTracks?.keys?.tracks ?? null);
          };
        }),
    );
    expect(stored).toEqual(['classical', 'jazz']);
  });

  test('the Tracks row in Settings, the style chips only for courses without tracks (he)', async ({ page }) => {
    await seed(page, { courseTracks: { keys: { tracks: ['classical', 'jazz'], electives: [] } } });
    await page.goto('/?unlock#/settings/learning');
    const row = page.locator('[data-tracks-course="keys"] [data-track-picker="keys"]').first();
    await row.scrollIntoViewIfNeeded();
    await expect(row).toHaveAttribute('data-tracks', 'classical,jazz');
    await expect(row.locator('[data-main-track]')).toHaveAttribute('data-main-track', 'classical');
    await expect(page.locator('[data-style-focus-course="keys"]')).toHaveCount(0);
    await noSideScroll(page, 'settings');
    await row.screenshot({ path: `${SHOTS}/tracks-settings-he.png` });
  });

  test('the style taster from the Styles row on Practice (§6.2): three parts, a sentence, then add / not now / never (he)', async ({ page }) => {
    await seed(page);
    const openStyles = async () => {
      await page.goto('/?unlock#/arcade');
      await page.locator('[data-styles-row]').click();
    };
    await openStyles();
    const card = page.locator('[data-style-taster]');
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-taster-step', 'offer');
    // jazz main → gospel / soul first, with its one sentence (§9.3)
    await expect(card).toHaveAttribute('data-style-taster', 'soul');
    await expect(card.locator('.tc-gain')).toContainText('IV');
    await card.scrollIntoViewIfNeeded();
    await noSideScroll(page, 'taster');
    await card.screenshot({ path: `${SHOTS}/taster-offer-he.png` });
    // each part opens its place and is marked done; back on Today the card resumes (never lose progress)
    for (const part of ['groove', 'lick', 'band']) {
      const link = page.locator(`[data-style-taster] [data-taster-part="${part}"]`);
      if (!(await link.count())) continue;
      await link.click();
      // the part is stored (settings.styleTaste.cur.done) before the page is opened again
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              new Promise<string[]>((res) => {
                const r = indexedDB.open('toneturn', 1);
                r.onsuccess = () => {
                  const g = r.result.transaction('kv').objectStore('kv').get('settings');
                  g.onsuccess = () => res((g.result?.styleTaste?.cur?.done as string[] | undefined) ?? []);
                  g.onerror = () => res([]);
                };
                r.onerror = () => res([]);
              }),
          ),
        )
        .toContain(part);
      await openStyles();
      await expect(page.locator(`[data-style-taster] [data-taster-part="${part}"]`).locator('xpath=..')).toHaveClass(/done/);
    }
    await expect(page.locator('[data-style-taster]')).toHaveAttribute('data-taster-step', 'ask');
    await page.locator('[data-style-taster]').scrollIntoViewIfNeeded();
    await page.locator('[data-style-taster]').screenshot({ path: `${SHOTS}/taster-ask-he.png` });
    await page.locator('[data-taster-add]').click();
    await expect(page.locator('[data-style-taster]')).toHaveCount(0);
    // added as an "also" style
    await page.goto('/?unlock#/settings/learning');
    await expect(page.locator('[data-style-focus-course="keys"] [data-style-chip="soul"]').first()).toHaveAttribute('data-style-rank', '2', { timeout: 45_000 }); // a cold Settings load waits for its chunk
  });
});
