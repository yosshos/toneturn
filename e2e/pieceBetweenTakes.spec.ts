// Owner 2026-12-18 (Czerny op.599 no.21, live 0.223), the between-takes state of the piece coach: Toni's line is being said, the
// next take has not counted in. (2) The score already shows where the next take starts (the next passage's first bar is in view,
// not at the count-in); (3) the stage line names the passage on the score ("Whole piece ♩X of ♩Y · now bars A–B"), never "Last
// stage: the whole piece" over a take of other bars. Hebrew and English, 390x844. Screenshots go to docs/bt-shots/ (not committed).
import { expect, test, type Page } from '@playwright/test';
import { playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

/** The first bar of the highlighted passage is inside the score box (the score has scrolled to it). */
const rangeInView = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector('.score-view') as HTMLElement;
    const bars = [...document.querySelectorAll('[data-score-bar].range')] as HTMLElement[];
    if (!bars.length) return { ok: false, why: 'no range bars' };
    const first = bars.reduce((a, b) => (Number(a.dataset.scoreBar) <= Number(b.dataset.scoreBar) ? a : b));
    const r = first.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return { ok: r.top >= b.top - 2 && r.top <= b.bottom - 8, from: Number(first.dataset.scoreBar), top: Math.round(r.top - b.top), box: Math.round(b.height), scroll: Math.round(box.scrollTop) };
  });

for (const lang of ['he', 'en'] as const)
  test(`piece between takes: the score is on the next passage and the stage line follows it (${lang} 390)`, async ({ page }) => {
    test.setTimeout(300_000);
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['minuet-g-anh114'], { owner: true });
    // a clean whole-piece run in the log (♩101 of the target), so the stage line has its numbers
    await page.evaluate(async () => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const store = await imp('/src/storage/pieceStore.ts');
      const ps = await store.loadPieces();
      for (const sp of ps) sp.plan.log = [...sp.plan.log, { at: new Date().toISOString(), chunk: 'all', tempo: 101, acc: 1, clean: true, from: 0, to: sp.piece.bars.length - 1, u: 0.9 }];
      await store.savePieces(ps);
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    const entry = page.locator('[data-session-frame="entry"]');
    await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
    if (await entry.count()) await entry.getByRole('button').last().click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
    await page.locator('[data-drill-play]').click();
    await expect(page.locator('html[data-taking]')).toHaveCount(1, { timeout: 60_000 });
    const rangeOfTake = await page.evaluate(() => [...document.querySelectorAll('[data-score-bar].range')].map((e) => Number(e.getAttribute('data-score-bar'))));
    await playPassage(page, { id, wrong: true });
    // between takes: Toni's line is on (data-piece-next = the Next button), the count-in has not begun
    await expect(page.locator('[data-piece-result="take"] [data-result-next]')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(250);
    const during = await rangeInView(page);
    expect(during.ok, `the next passage's first bar is on the score during Toni's line: ${JSON.stringify(during)}`).toBe(true);
    // the stage line (when the piece has a clean whole run) names the passage on the score, and is never "Last stage" over a part
    const line = page.locator('[data-stage-line]');
    const nowBars = await page.evaluate(() => {
      const r = [...document.querySelectorAll('[data-score-bar].range')].map((e) => Number(e.getAttribute('data-score-bar')));
      return { from: Math.min(...r), to: Math.max(...r), n: document.querySelectorAll('[data-score-bar]').length };
    });
    await expect(line, 'the stage line is there (the log holds a clean whole run)').toHaveCount(1);
    {
      const kind = await line.getAttribute('data-stage-line');
      const text = (await line.innerText()).replace(/\s+/g, ' ');
      const whole = nowBars.from === 0 && nowBars.to >= nowBars.n - 1;
      if (!whole) {
        expect(kind, `the stage line over a part: ${text}`).toBe('live');
        expect(text).toContain(lang === 'he' ? 'עכשיו' : 'now');
        expect(text).not.toContain(lang === 'he' ? 'שלב אחרון' : 'Last stage');
      }
      // every isolate holds one range or one tempo, never a list
      const isolates = await line.locator('bdi').allInnerTexts();
      for (const t of isolates) expect(t, 'an isolate holds one range or tempo').toMatch(/^(♩\d+|\d+([–-]\d+)?)$/);
      // fits the width, one or two lines
      const fit = await line.evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth, h: e.getBoundingClientRect().height }));
      expect(fit.sw, 'no horizontal overflow').toBeLessThanOrEqual(fit.cw + 1);
    }
    await page.screenshot({ path: `docs/bt-shots/between-${lang}-390.png` });
    void rangeOfTake;
    // and when the next take starts (a count-in, or a wait pass waiting for the first key) it is on that same passage
    await expect(page.locator('[data-piece-result="take"] [data-result-next]')).toHaveCount(0, { timeout: 40_000 });
    await page.waitForTimeout(400);
    const after = await rangeInView(page);
    expect(after.ok, `the passage stays in view at the count-in: ${JSON.stringify(after)}`).toBe(true);
    expect(after.from).toBe(during.from);
  });
