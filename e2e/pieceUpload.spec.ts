import { expect, test, type Page } from '@playwright/test';

// Owner 2026-12-08: a learner uploads a score for themselves with the same interface the teacher has (ui/ScoreUpload.tsx):
// convert, preview in our notation, the whole piece or a bar range, instrument, target tempo. The range becomes the
// piece's practice range (bars keep their printed numbers). SPEC-MYSONG-IMPORT P2: the file is picked with My song's one
// import button (a PDF opens the guide page there, P6); the score is kept in its own record (toneturn-myscores).
test.use(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {});

const xml = () => {
  const bars = Array.from(
    { length: 12 },
    (_, i) =>
      `<measure number="${i + 1}">${i === 0 ? '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><direction><sound tempo="88"/></direction>' : ''}${['C', 'D', 'E', 'F'].map((s) => `<note><pitch><step>${s}</step><octave>${i < 4 ? 4 : 5}</octave></pitch><duration>1</duration></note>`).join('')}</measure>`,
  ).join('');
  return `<?xml version="1.0"?><score-partwise><work><work-title>Learner Study</work-title></work><part-list><score-part id="P1"/></part-list><part id="P1">${bars}</part></score-partwise>`;
};

/** A returning keys player (onboarding done): since P2 scores open where a course has the piece coach. */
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
  }, lang);
}

for (const lang of ['en', 'he'] as const) {
  test(`learner uploads a score, practises bars 5–8 at a target (${lang})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(page, lang);
    // no ?sim=1: the simulator keeps settings in memory and would ignore the seeded keys player
    await page.goto(`/?lang=${lang}#/repertoire/mine`);
    await page.locator('[data-rep-add]').click();
    await page.locator('[data-rep-src="device"]').click();
    const file = page.locator('[data-ms-file]');
    await expect(page.locator('[data-ms-add="any"]')).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: `test-results/piece-upload-empty-${lang}.png` });
    await file.setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n') });
    await expect(page.locator('[data-ms-pdf-guide]')).toContainText('MusicXML');
    await file.setInputFiles({ name: 'study.musicxml', mimeType: 'application/xml', buffer: Buffer.from(xml()) });
    const up = page.locator('[data-score-upload]');
    await expect(up).toBeVisible({ timeout: 20_000 });
    await expect(up.locator('[data-score-err]')).toHaveCount(0);
    await expect(up.locator('[data-score-preview] svg').first()).toBeVisible({ timeout: 15_000 });
    // the score's own tempo marking is the default target
    await expect(up.locator('[data-score-target]')).toHaveValue('88');
    await up.locator('[data-score-scope-pick="bars"]').click();
    await up.locator('[data-score-from]').selectOption({ value: '4' });
    await up.locator('[data-score-to]').selectOption({ value: '7' });
    await expect(up.locator('[data-score-section="4-7"]')).toBeVisible();
    await up.locator('[data-score-target]').fill('72');
    await page.screenshot({ path: `test-results/piece-upload-${lang}.png` });
    await page.screenshot({ path: `test-results/piece-upload-full-${lang}.png`, fullPage: true });
    await page.locator('[data-piece-start]').click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 20_000 });
    const sp = await page.evaluate(
      () =>
        new Promise<{ bars: string[]; target: number; title: string }>((res, rej) => {
          const r = indexedDB.open('toneturn-pieces', 1);
          r.onsuccess = () => {
            const g = r.result.transaction('pieces', 'readonly').objectStore('pieces').get('all');
            g.onsuccess = () => {
              // the list keeps the import without its score; the score is its own record
              const row = (g.result as { id: string; origin?: string; piece?: unknown; plan: { target: number } }[]).find((x) => x.origin === 'import' && !x.piece)!;
              const d = indexedDB.open('toneturn-myscores', 1);
              d.onsuccess = () => {
                const s = d.result.transaction('scores', 'readonly').objectStore('scores').get(row.id);
                s.onsuccess = () => {
                  const p = s.result as { title: string; bars: { number: string }[] };
                  res({ bars: p.bars.map((b) => b.number), target: row.plan.target, title: p.title });
                };
                s.onerror = rej;
              };
              d.onerror = rej;
            };
            g.onerror = rej;
          };
          r.onerror = rej;
        }),
    );
    expect(sp.bars).toEqual(['5', '6', '7', '8']);
    expect(sp.target).toBe(72);
  });
}
