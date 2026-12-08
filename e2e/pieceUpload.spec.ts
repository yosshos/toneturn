import { expect, test } from '@playwright/test';

// Owner 2026-12-08: a learner uploads a score for themselves with the same interface the teacher has (ui/ScoreUpload.tsx):
// convert, preview in our notation, the whole piece or a bar range, instrument, target tempo. The range becomes the
// piece's practice range in My pieces (bars keep their printed numbers). A PDF gets the same honest "PDF later" line.
test.use(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {});

const xml = () => {
  const bars = Array.from(
    { length: 12 },
    (_, i) =>
      `<measure number="${i + 1}">${i === 0 ? '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><direction><sound tempo="88"/></direction>' : ''}${['C', 'D', 'E', 'F'].map((s) => `<note><pitch><step>${s}</step><octave>${i < 4 ? 4 : 5}</octave></pitch><duration>1</duration></note>`).join('')}</measure>`,
  ).join('');
  return `<?xml version="1.0"?><score-partwise><work><work-title>Learner Study</work-title></work><part-list><score-part id="P1"/></part-list><part id="P1">${bars}</part></score-partwise>`;
};

for (const lang of ['en', 'he'] as const) {
  test(`learner uploads a score, practises bars 5–8 at a target (${lang})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?sim=1&lang=${lang}#/repertoire/mine`);
    await page.locator('[data-rep-add]').click();
    await page.locator('[data-rep-src="score"]').click();
    const up = page.locator('[data-score-upload]');
    await expect(up).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: `test-results/piece-upload-empty-${lang}.png` });
    await up.locator('[data-score-file]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n') });
    await expect(up.locator('[data-score-err]')).toContainText('PDF');
    await up.locator('[data-score-file]').setInputFiles({ name: 'study.musicxml', mimeType: 'application/xml', buffer: Buffer.from(xml()) });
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
              const p = (g.result as { piece: { title: string; bars: { number: string }[] }; plan: { target: number } }[]).find((x) => x.piece.title === 'Learner Study')!;
              res({ bars: p.piece.bars.map((b) => b.number), target: p.plan.target, title: p.piece.title });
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
