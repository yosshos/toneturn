import { expect, test, type Page } from '@playwright/test';

// SPEC-MYSONG-IMPORT P2 (owner answer 4): "My pieces" folds into "My song": one home for the learner's own scores and
// recordings, one import button (a score goes to the import page, a PDF gets the export line), backup and restore. A
// score saved by an older build (its score inside the piece list) moves to its own record (toneturn-myscores) on the
// next open, losing nothing. Screens in Hebrew and English at 390 and 320 px, with a 60-character title.

const LONG = 'Nocturne for the Long Evening Walk Home, Second Version, Op 9';
const REC = 'Rehearsal with the whole band, Friday night at the studio';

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

/** Turn the device's import back into how an older build stored it (the score inside the list, no origin, no score
 *  record), and add a recording. */
const makeLegacy = (page: Page) =>
  page.evaluate(
    (REC) =>
      new Promise<string>((res, rej) => {
        const r = indexedDB.open('toneturn-pieces', 1);
        r.onsuccess = () => {
          const g = r.result.transaction('pieces', 'readonly').objectStore('pieces').get('all');
          g.onsuccess = () => {
            const rows = g.result as { id: string; origin?: string; piece?: unknown }[];
            const imp = rows.find((x) => x.origin === 'import')!;
            const d = indexedDB.open('toneturn-myscores', 1);
            d.onsuccess = () => {
              const s = d.result.transaction('scores', 'readonly').objectStore('scores').get(imp.id);
              s.onsuccess = () => {
                const { origin: _o, ...old } = imp;
                void _o;
                const legacy = rows.map((x) => (x.id === imp.id ? { ...old, piece: s.result } : x));
                const tx = d.result.transaction(['scores', 'originals'], 'readwrite');
                tx.objectStore('scores').delete(imp.id);
                tx.objectStore('originals').delete(imp.id);
                tx.oncomplete = () => {
                  const w = r.result.transaction('pieces', 'readwrite');
                  w.objectStore('pieces').put(legacy, 'all');
                  w.oncomplete = () => {
                    const m = indexedDB.open('toneturn-mysongs', 1);
                    m.onupgradeneeded = () => m.result.createObjectStore('songs', { keyPath: 'id' });
                    m.onsuccess = () => {
                      const t = m.result.transaction('songs', 'readwrite');
                      t.objectStore('songs').put({ id: 'rec-1', name: REC, addedAt: '2026-12-03T10:00:00.000Z', duration: 184, size: 4, type: 'audio/wav', analysis: null, blob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'audio/wav' }) });
                      t.oncomplete = () => res(imp.id);
                    };
                  };
                };
              };
            };
            d.onerror = rej;
          };
        };
        r.onerror = rej;
      }),
    REC,
  );
/** Where the import's score is: inside the list, or its own record. */
const whereIs = (page: Page, id: string) =>
  page.evaluate(
    (id) =>
      new Promise<{ inList: boolean; record: string | null }>((res) => {
        const r = indexedDB.open('toneturn-pieces', 1);
        r.onsuccess = () => {
          const g = r.result.transaction('pieces', 'readonly').objectStore('pieces').get('all');
          g.onsuccess = () => {
            const row = (g.result as { id: string; piece?: unknown }[]).find((x) => x.id === id)!;
            const d = indexedDB.open('toneturn-myscores', 1);
            d.onsuccess = () => {
              const s = d.result.transaction('scores', 'readonly').objectStore('scores').get(id);
              s.onsuccess = () => res({ inList: !!row.piece, record: (s.result as { title: string } | undefined)?.title ?? null });
            };
          };
        };
      }),
    id,
  );
const originals = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((res) => {
        const d = indexedDB.open('toneturn-myscores', 1);
        d.onsuccess = () => {
          const g = d.result.transaction('originals', 'readonly').objectStore('originals').getAll();
          g.onsuccess = () => res((g.result as unknown[]).length);
        };
      }),
  );
const overflowX = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollWidth - innerWidth);
const shot = (page: Page, name: string, full = true) => page.screenshot({ path: `test-results/mysong-p2/${name}.png`, fullPage: full });

for (const lang of ['he', 'en'] as const)
  for (const w of [390, 320])
    test(`My song: one import button, scores beside recordings, pre-P2 scores moved (${lang}, ${w})`, async ({ page }) => {
      test.setTimeout(300_000);
      await page.setViewportSize({ width: w, height: 844 });
      await seed(page, lang);
      const sfx = `${lang}-${w}`;
      // day 1: an empty My song invites; the notice to keep the files shows once
      await page.goto(`/?lang=${lang}#/repertoire/recording`);
      await expect(page.locator('[data-ms-add="any"]')).toBeVisible({ timeout: 60_000 });
      await expect(page.locator('[data-ms-persist]')).toBeVisible();
      expect(await overflowX(page)).toBeLessThanOrEqual(0);
      await shot(page, `mysong-empty-${sfx}`);
      // a PDF opens the guide page; nothing is read
      await page.locator('[data-ms-file]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n') });
      await expect(page.locator('[data-ms-pdf-guide]')).toBeVisible(); // P6: the guide page (e2e/mysongP6.spec.ts)
      await shot(page, `mysong-pdf-${sfx}`);
      await page.locator('[data-ms-guide-back]').click();
      // a score opens the import page with the file already read; a reload keeps it
      await page.locator('[data-ms-file]').setInputFiles({ name: 'long.musicxml', mimeType: 'application/xml', buffer: Buffer.from(xml(LONG)) });
      await expect(page.locator('[data-score-preview] svg').first()).toBeVisible({ timeout: 30_000 });
      await page.reload();
      await expect(page.locator('[data-score-preview] svg').first()).toBeVisible({ timeout: 60_000 });
      expect(await overflowX(page)).toBeLessThanOrEqual(0);
      await shot(page, `import-page-${sfx}`);
      await page.locator('[data-piece-start]').click();
      await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 30_000 });
      expect(await originals(page), 'the file as picked is kept for the backup').toBe(1);

      // as an older build kept it: the score inside the list; and a recording (written with the app closed)
      await page.goto('/manifest.webmanifest');
      const id = await makeLegacy(page);
      expect((await whereIs(page, id)).inList).toBe(true);
      await page.goto(`/?lang=${lang}#/repertoire/recording`);
      const row = page.locator(`[data-piece-open="${id}"]`);
      await expect(row).toBeVisible({ timeout: 60_000 });
      await expect(page.locator('[data-ms-open="rec-1"]')).toBeVisible();
      await expect(page.locator('[data-ms-persist]')).toHaveCount(0); // shown once only
      expect(await whereIs(page, id)).toEqual({ inList: false, record: LONG });
      expect(await overflowX(page)).toBeLessThanOrEqual(0);
      await shot(page, `mysong-${sfx}`);
      // the delete ask, inline
      await page.locator(`[data-piece-del="${id}"]`).click();
      await expect(page.locator(`[data-piece-ask="${id}"]`)).toBeVisible();
      expect(await overflowX(page)).toBeLessThanOrEqual(0);
      await shot(page, `mysong-delete-ask-${sfx}`, false);
      await page.locator('[data-piece-keep]').click();
      // the score opens in the piece coach; Back returns to My song
      await row.click();
      await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 30_000 });
      await page.locator('.screen-head :is(.icon-btn, .k-ib)').first().click();
      await expect(row).toBeVisible({ timeout: 30_000 });
      // Pieces: the library and the way to My song; the import is not listed twice
      await page.goto(`/?lang=${lang}#/repertoire/score`);
      await expect(page.locator('[data-pieces-mysong]')).toBeVisible({ timeout: 60_000 });
      await expect(page.locator(`[data-piece-open="${id}"]`)).toHaveCount(0);
      expect(await overflowX(page)).toBeLessThanOrEqual(0);
      await shot(page, `pieces-${sfx}`, false);
      // Repertoire › Add a piece: one row for the device
      await page.goto(`/?lang=${lang}#/repertoire/mine`);
      await page.locator('[data-rep-add]').click();
      await expect(page.locator('[data-rep-src="device"]')).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('[data-rep-src="score"], [data-rep-src="recording"]')).toHaveCount(0);
      await shot(page, `rep-add-${sfx}`, false);
      // close the sheet first (a hash change alone keeps it open over the filter)
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-rep-add-sheet]')).toHaveCount(0);
      // an old address lands in My song's filter
      await page.goto(`/?lang=${lang}#/pieces`);
      await expect(page.locator('[data-rep-mine="mysong"] [aria-pressed="true"]')).toBeVisible({ timeout: 30_000 });
      await page.locator('[data-rep-mine="mysong"]').scrollIntoViewIfNeeded();
      await shot(page, `mine-filter-${sfx}`, false);
    });
