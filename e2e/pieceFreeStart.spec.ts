// The timed start from the free pass, on the take screen (owner 2026-12-09, Behr "In May": the first bars played freely at
// about ♩100, then the coach timed them at ♩36). The last untimed pass of bars 1–4 is played at ♩100 on a stub MIDI
// keyboard: the line says the tempo played and the timed start ("Bars 1–4: you played them at ♩100 free; timed from ♩87"), and the
// next take is timed there — never at ♩32. English and Hebrew at 390 px; SHOT_DIR=… keeps the screenshots.
import { expect, test } from '@playwright/test';
import { openPiece, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

for (const lang of ['en', 'he'] as const)
  test(`In May: a free pass at ♩100 sets the timed start, and the line says so (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubMidi(page);
    await seedLearner(page, lang);
    const [id] = await preparePieces(page, lang, ['behr-in-may']);
    // the first passage: read through fluently, one rubato pass still to go
    await page.evaluate(async (id) => {
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const store = await imp('/src/storage/pieceStore.ts');
      const ps = await store.loadPieces();
      const sp = ps.find((x: { id: string }) => x.id === id)!;
      sp.flow = { ...sp.flow, chunks: { ...sp.flow.chunks, c0: { probe: 1, hands: false, rubato: 0 } } };
      await store.savePieces(ps);
    }, id);
    await openPiece(page, lang, id);
    // the untimed pass, at ♩100: each written onset on time, every note of it down then up
    await page.evaluate(async (id) => {
      const acc = await navigator.requestMIDIAccess();
      const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
      const send = (b: number[]) => input.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
      const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
      const store = await imp('/src/storage/pieceStore.ts');
      const sp = (await store.loadPieces()).find((x: { id: string }) => x.id === id)!;
      const c0 = sp.plan.chunks.find((c: { id: string }) => c.id === 'c0');
      const ns = sp.piece.notes.filter((n: { bar: number }) => n.bar >= c0.from && n.bar <= c0.to);
      const onsets = [...new Set(ns.map((n: { start: number }) => n.start))].sort((a, b) => (a as number) - (b as number)) as number[];
      const t0 = performance.now() + 300;
      const beat0 = onsets[0];
      for (const s of onsets) {
        const due = t0 + ((s - beat0) * 60000) / 100;
        while (performance.now() < due) await new Promise((r) => setTimeout(r, 2));
        const ks = ns.filter((n: { start: number }) => n.start === s).map((n: { midi: number }) => n.midi);
        for (const k of ks) send([0x90, k, 80]);
        await new Promise((r) => setTimeout(r, 40));
        for (const k of ks) send([0x80, k, 0]);
      }
    }, id);
    const line = lang === 'en' ? /Bars 1–4: you played them at ♩\s*100 free; timed from ♩\s*8[5-9]/ : /תיבות 1–4: ניגנתם בחופשי ב־.*♩\s*100/;
    await expect(page.locator('[data-piece-practice]')).toContainText(line, { timeout: 15_000 });
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/free-start-${lang}-390.png` });
    // Next: the timed ladder, from there (♩85–90), never the old ♩32
    await page.getByRole('button', { name: lang === 'en' ? /^Next/ : /הלאה/ }).first().click();
    await page.waitForTimeout(800);
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/free-start-next-${lang}-390.png` });
    const body = await page.locator('[data-piece-practice]').innerText();
    const m = body.match(/♩\s*=?\s*(\d+)/);
    expect(m, body).not.toBeNull();
    expect(Number(m![1])).toBeGreaterThanOrEqual(77);
  });
