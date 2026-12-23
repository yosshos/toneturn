// Owner 2026-12-21 (practice): the session opened on a passage at ♩132 with no warm-up in sight, and Toni said nothing at the
// start. A new session on a piece with history opens with the declared warm-up (SPEC-WARMUP §2.7: the passage under its own ask,
// the line naming the tempo it goes up to), and the opening line is ON SCREEN — the toast over the score for as long as Toni talks
// (Hebrew is never spoken: the text is all there is). Hebrew and English, 390x844. Screenshots go to docs/mt-shots/ (not committed).
import { expect, test } from '@playwright/test';
import { seedLearner, stubMidi, preparePieces } from './pieceScreenKit';
import { stubSpeech } from './pieceOwnerKit';

for (const lang of ['he', 'en'] as const)
  test(`piece opening: the warm-up is named and the opening line is on the screen (${lang} 390)`, async ({ page }) => {
    test.setTimeout(240_000);
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['minuet-g-anh114']);
    // the Minuet as the owner's 12-12 session left it (every part open, a clean log): a new session today
    await page.evaluate(async () => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const store = await imp('/src/storage/pieceStore.ts');
      const coach = await imp('/src/engine/piece/coach.ts');
      const balanced = await imp('/src/engine/piece/balanced.ts');
      const fix = await (await fetch('/tests/fixtures/minuetSession-2026-12-12.json')).json();
      const ps = await store.loadPieces();
      const sp = ps.find((x: { libId?: string }) => x.libId === 'minuet-g-anh114');
      const best = (cid: string) => Math.max(0, ...fix.log.filter((x: { chunk: string; clean: boolean }) => x.chunk === cid && x.clean).map((x: { tempo: number }) => x.tempo));
      const { sections: _s, phraseEnds: _p, ...p0 } = coach.planSeed(sp.piece, { target: fix.target }, '2026-12-11');
      const seeded = { ...p0, chunks: fix.chunksAfter.map((c: { id: string }) => ({ ...c, best: best(c.id) })), order: [...fix.order], log: fix.log.map((x: object) => ({ ...x })) };
      sp.plan = balanced.adoptBalanced(seeded, sp.piece, 'piece:lib:minuet-g-anh114');
      delete sp.session;
      await store.savePieces(ps);
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
    await page.reload();
    const entry = page.locator('[data-session-frame="entry"]');
    await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
    // (the line is read, not spoken: a speech that does not end keeps Toni "talking", so the toast stays for the screenshot)
    await stubSpeech(page, 'stuck');
    await page.screenshot({ path: `docs/mt-shots/open-warm-entry-${lang}-390.png` });
    await page.evaluate(() => {
      const w = window as unknown as { __toast: { t: number; text: string }[] };
      w.__toast = [];
      const t0 = performance.now();
      setInterval(() => {
        const el = document.querySelector('[data-piece-result] [data-result-line]') as HTMLElement | null;
        const last = w.__toast[w.__toast.length - 1];
        const text = el?.textContent ?? '';
        if (!last || last.text !== text) w.__toast.push({ t: Math.round(performance.now() - t0), text });
      }, 100);
    });
    const shown = page.locator('[data-piece-result] [data-result-line]').first().waitFor({ timeout: 30_000 });
    if (await entry.count()) await entry.getByRole('button').last().click();
    await shown;
    // (one line: no word wraps alone)
    const h = await page.evaluate(() => (document.querySelector('[data-piece-result] [data-result-line]') as HTMLElement | null)?.getBoundingClientRect().height ?? 0);
    expect(h, 'the opening line is one line').toBeGreaterThan(0);
    expect(h, 'the opening line is one line').toBeLessThanOrEqual(34);
    await page.screenshot({ path: `docs/mt-shots/open-warm-start-${lang}-390.png` });
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
    // the toast over the score while Toni talks (a read line passes in a few seconds): what was shown, and when
    await page.waitForTimeout(6000);
    const seen = await page.evaluate(() => (window as unknown as { __toast: { t: number; text: string }[] }).__toast);
    console.log(`OPENING ${lang}: ` + JSON.stringify(seen));
    const text = (seen.find((x) => x.text)?.text ?? '').replace(/[\u2066\u2069]/g, '');
    expect(text, 'the opening line on screen').toMatch(lang === 'he' ? /^חימום בטמפו/ : /^Warm-up at tempo/);
    expect(text).toMatch(/\d/);
    // the reason line under the task names the warm-up too (when the frame shows it) and the page never scrolls
    const sh = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight }));
    expect(sh.sh).toBeLessThanOrEqual(sh.ih);
  });
