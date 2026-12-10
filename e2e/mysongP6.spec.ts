import { expect, test, type Page } from '@playwright/test';

// SPEC-MYSONG-IMPORT P6 (owner answer 3): a PDF or photo picked in My song opens a short guide page (scan it to MusicXML
// with a tool the learner chooses, check it, add the file) instead of a one-line hint; a link under the add button opens
// it too. The page fits one phone screen, survives a reload, and its own add button takes the converted file to the
// import page (whose tempo row stays inside the card at 390). Hebrew and English at 390 and 320.

const xml = (title: string) => {
  const bars = Array.from({ length: 8 }, (_, i) => `<measure number="${i + 1}">${i === 0 ? '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>' : ''}${['C', 'D', 'E', 'F'].map((s) => `<note><pitch><step>${s}</step><octave>4</octave></pitch><duration>1</duration></note>`).join('')}</measure>`).join('');
  return `<?xml version="1.0"?><score-partwise><work><work-title>${title}</work-title></work><part-list><score-part id="P1"/></part-list><part id="P1">${bars}</part></score-partwise>`;
};

/** A returning keys player (onboarding done), the "keep your files" notice due. */
async function seed(page: Page, lang: 'en' | 'he') {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(async (lang) => {
    const now = new Date().toISOString();
    const progress = { version: 1, xp: 0, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: now.slice(0, 10) }, review: [] };
    const settings = { version: 2, uiLang: lang, inputLang: lang, outputLang: lang, mode: 'buttons', voiceConsent: true, headphones: true, micLatencyMs: 60, intake: { v: 1, at: now, music: 1, singing: 1, theory: 1, reading: 1, plays: [], priorities: null, motivation: 'learn', minutes: 10, goal: 'general', leaveOut: [], packs: [], noSing: false, noMic: false }, courses: ['ear', 'keys'], activeCourse: 'keys', seenVersion: '9.9.9' };
    await new Promise((res, rej) => {
      const r = indexedDB.open('toneturn', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => {
        const tx = r.result.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(progress, 'progress');
        tx.objectStore('kv').put(settings, 'settings');
        tx.oncomplete = () => (r.result.close(), res(null));
        tx.onerror = rej;
      };
      r.onerror = rej;
    });
    localStorage.setItem('toneturn-persist-notice', 'due');
  }, lang);
}

const overflowX = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollWidth - innerWidth);
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/mysong-p6/${name}.png` });

for (const lang of ['he', 'en'] as const)
  for (const w of [390, 320])
    test(`My song: the PDF / photo guide page (${lang}, ${w})`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: w, height: 844 });
      await seed(page, lang);
      const sfx = `${lang}-${w}`;
      await page.goto(`/?lang=${lang}#/repertoire/recording`);
      await expect(page.locator('[data-ms-add="any"]')).toBeVisible({ timeout: 60_000 });
      await expect(page.locator('[data-ms-guide-open]')).toBeVisible();
      await shot(page, `mysong-link-${sfx}`);
      // a PDF opens the guide; nothing is read
      await page.locator('[data-ms-file]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
      const guide = page.locator('[data-ms-pdf-guide]');
      await expect(guide).toBeVisible();
      for (const name of ['Audiveris', 'PlayScore 2', 'Soundslice', 'MuseScore Studio', 'MusicXML']) await expect(guide).toContainText(name);
      expect(await overflowX(page)).toBeLessThanOrEqual(0);
      // one phone screen: the page's last line is above the fold
      const box = await page.locator('[data-ms-pdf-guide] > :last-child').boundingBox();
      expect(box!.y + box!.height, 'the guide fits one screen').toBeLessThanOrEqual(844);
      await shot(page, `guide-${sfx}`);
      // a reload keeps the page; Back returns to the list
      await page.reload();
      await expect(guide).toBeVisible({ timeout: 60_000 });
      await page.locator('[data-ms-guide-back]').click();
      await expect(page.locator('[data-ms-add="any"]')).toBeVisible();
      // a photo opens it too; so does the link
      await page.locator('[data-ms-file]').setInputFiles({ name: 'page.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]) });
      await expect(guide).toBeVisible();
      await page.locator('[data-ms-guide-back]').click();
      await page.locator('[data-ms-guide-open]').click();
      await expect(guide).toBeVisible();
      // the converted file, added from the guide, goes to the import page
      await page.locator('[data-ms-add="guide"] [data-ms-file]').setInputFiles({ name: 'converted.musicxml', mimeType: 'application/xml', buffer: Buffer.from(xml('Minuet in G')) });
      await expect(page.locator('[data-score-preview] svg').first()).toBeVisible({ timeout: 30_000 });
      expect(await overflowX(page)).toBeLessThanOrEqual(0);
      // the tempo row's buttons stay inside the upload card
      const su = (await page.locator('[data-score-upload]').boundingBox())!;
      for (const l of ['−', '+']) {
        const b = (await page.locator(`[data-score-upload] button[aria-label="${l}"]`).boundingBox())!;
        expect(b.x, l).toBeGreaterThanOrEqual(su.x);
        expect(b.x + b.width, l).toBeLessThanOrEqual(su.x + su.width);
      }
      await page.locator('[data-score-target]').scrollIntoViewIfNeeded();
      await shot(page, `import-tempo-${sfx}`);
      await expect(page.locator('[data-ms-pdf-guide]')).toHaveCount(0);
    });
