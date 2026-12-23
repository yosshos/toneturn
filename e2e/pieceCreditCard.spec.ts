// Owner 2026-12-21 (rule B): the card the crediting whole run earns, in the REAL piece take screen (Clementi Op. 36 No. 1 i, target
// 120): below the piece's level (run at 101: the next-target line shows) and at its level (run at 107, 89% of the target: rule B's full
// level; a run AT the target is the learned screen's, which replaces the take screen). The whole
// piece is played on the stub keys, then the screen is looked at at 320 / 390 / 1280: one screen, text in its box, the card clear
// of the staff and the controls, the words in order. SHOT_DIR=… keeps the screenshots.
import { expect, test, type Page } from '@playwright/test';
import { clippedText, playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const LIB = 'clementi-36-1-i';

/** The stored piece as a plan with one open whole-piece chunk at `tempo`, the target the library's. */
async function wholeRunPlan(page: Page, id: string, tempo: number): Promise<void> {
  await page.evaluate(
    async ({ id, tempo }) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const store = await imp('/src/storage/pieceStore.ts');
      const ps = await store.loadPieces();
      const sp = ps.find((x: { id: string }) => x.id === id);
      const end = sp.piece.bars.length - 1;
      sp.plan = { ...sp.plan, trouble: [], warm: [], log: [], troubleQueue: [], totalUps: 0, done: false };
      // the whole piece is the next take: a run the scheduler queued, at the tempo given
      sp.plan.bps.sess.queue = [{ from: 0, to: end, bpm: tempo, ctx: true, zoom: true, seg: sp.plan.bps.sess.prevSeg || 'U0', why: 'zoom' }];
      await store.savePieces(ps);
    },
    { id, tempo },
  );
}

/** Toni's line takes long to say (a screen to look at): the between-takes hold, and with it the card, stays for the shots. */
async function slowSpeech(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const svc = await imp('/src/ui/services.ts');
    (svc.tts as unknown as { speak: unknown }).speak = (_t: string, _l: string, signal: AbortSignal, _v?: string, _parts?: unknown, o?: { progress?: { length(ms: number): void } }) => {
      o?.progress?.length(40_000);
      return new Promise<void>((res) => {
        const t = setTimeout(res, 40_000);
        signal.addEventListener('abort', () => (clearTimeout(t), res()), { once: true });
      });
    };
  });
}

const state = (page: Page) =>
  page.evaluate(() => {
    const r = (e: Element | null) => (e ? { top: Math.round(e.getBoundingClientRect().top), bottom: Math.round(e.getBoundingClientRect().bottom), left: Math.round(e.getBoundingClientRect().left), right: Math.round(e.getBoundingClientRect().right) } : null);
    const card = document.querySelector('[data-piece-credit-why]')?.closest('.pc-credit') ?? null;
    return {
      sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth,
      card: r(card), score: r(document.querySelector('.score-view')), take: r(document.querySelector('.pc-take')), play: r(document.querySelector('[data-drill-play], [data-drill-stop]')), next: r(document.querySelector('[data-piece-result="take"] [data-result-next]')),
      text: card ? (card as HTMLElement).innerText : null, html: card ? card.innerHTML : null,
      bpm: document.body.innerText.match(/♩ = (\d+)/)?.[1] ?? null,
    };
  });

// a whole run of the stub keys takes ~3.5 minutes and its grade can come late or with a stop: one retry
test.describe.configure({ retries: 1 });

for (const variant of ['below', 'at'] as const)
  for (const lang of ['en', 'he'] as const)
    test(`the crediting run's card in the real piece screen: ${variant} the piece's level (${lang})`, async ({ page }) => {
      test.setTimeout(600_000);
      await stubMidi(page);
      await seedLearner(page, lang);
      const [id] = await preparePieces(page, lang, [LIB]);
      await wholeRunPlan(page, id, variant === 'below' ? 101 : 107);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
      await page.reload();
      await page.locator('[data-sf-start], [data-drill-play]').first().waitFor({ timeout: 60_000 });
      if (await page.locator('[data-sf-start]').count()) await page.locator('[data-sf-start]').click();
      await expect(page.locator('[data-drill-play]')).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(600);
      console.log(`[credit] take screen: ${(await state(page)).bpm}`);
      await slowSpeech(page);
      await page.locator('[data-drill-play]').click();
      await playPassage(page, { id, missEvery: 0 });
      await expect(page.locator('[data-piece-credit-why]')).toBeVisible({ timeout: 10_000 });
      for (const [w, h] of [[390, 844], [320, 568], [1280, 800]] as const) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(500);
        const s = await state(page);
        if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/credit-${variant}-${lang}-${w}.png` });
        console.log(`[credit] ${variant} ${lang} ${w} ${JSON.stringify(s)}`);
        const bad = await clippedText(page, '.pc-credit');
        expect(bad, `${w}: card text clipped`).toEqual([]);
        expect(s.card, `${w}: card shown`).not.toBeNull();
        expect(s.sh, `${w}: one screen`).toBeLessThanOrEqual(s.ih);
        expect(s.sw, `${w}: no sideways scroll`).toBeLessThanOrEqual(s.iw);
        expect(s.card!.left, `${w}: card inside`).toBeGreaterThanOrEqual(0);
        expect(s.card!.right, `${w}: card inside`).toBeLessThanOrEqual(s.iw);
        if (s.score) expect(s.card!.top >= s.score.bottom - 1 || s.card!.bottom <= s.score.top + 1, `${w}: card clear of the staff`).toBe(true);
        if (s.play) expect(s.card!.bottom <= s.play.top + 1 || s.card!.top >= s.play.bottom - 1, `${w}: card clear of Play`).toBe(true);
        expect(s.text).not.toMatch(/\p{Extended_Pictographic}(?<![♩♪♫])/u);
        if (variant === 'at') expect(s.html, `${w}: at the piece's level there is no next-target line`).not.toContain('data-piece-credit-next');
        else expect(s.html).toContain('data-piece-credit-next');
      }
    });
