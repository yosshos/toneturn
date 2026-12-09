// The timed start from the free pass, on the take screen (owner 2026-12-09, Behr "In May": the first bars played freely at
// about ♩100, then the coach timed them at ♩36). The last untimed pass of bars 1–4 is played at ♩100 on a stub MIDI
// keyboard: the line says the tempo played and the timed start ("Bars 1–4: you played them at ♩100 free; timed from ♩87"), and the
// next take is timed there — never at ♩32. English and Hebrew at 390 px; SHOT_DIR=… keeps the screenshots.
import { writeFileSync } from 'node:fs';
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
      // the owner's stored plan: LilyPond's ♩60 as its target (retargeted to ♩96 when the piece opens)
      const coach = await imp('/src/engine/piece/coach.ts');
      sp.plan = coach.initPlan(sp.piece, { target: 60 }, new Date().toISOString().slice(0, 10));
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
    // (the stub keyboard's timing jitters a few ms a note: the measured free tempo is ♩100 ± 3)
    const line = lang === 'en' ? /Bars 1–4: you played them at ♩\s*(9[7-9]|10[0-3]) free; timed from ♩\s*(8[4-9]|90)\./ : /תיבות 1–4: ניגנתם בחופשי ב־.*♩\s*(9[7-9]|10[0-3])/;
    await expect(page.locator('[data-piece-practice]')).toContainText(line, { timeout: 15_000 });
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/free-start-${lang}-390.png` });
    // the condition line is the state after the pass (not the plan before it: "New bars when 1–4 hit ♩60 (now 45)"):
    // the estimate is the timed start (♩87 of the retargeted ♩96), past the level that opens the next part
    const gate = page.locator('[data-piece-gate]');
    const gt = (await gate.count()) ? await gate.innerText() : '';
    if (process.env.SHOT_DIR) writeFileSync(`${process.env.SHOT_DIR}/free-start-gate-${lang}.txt`, gt);
    expect(gt).not.toMatch(/\(now 45\)|\(עכשיו 45\)/);
    // (the free start, ♩87 of 96, is past the opening level: the next take brings bars 5–8)
    expect(gt).toBe(lang === 'en' ? 'New bars: now' : 'תיבות חדשות: עכשיו');
    // Next: the timed ladder, from there (♩85–90), never the old ♩32
    // (hands-free: the next take may already have started by itself once the line was said)
    const next = page.getByRole('button', { name: lang === 'en' ? /^Next/ : /הלאה/ }).first();
    if (await next.isVisible()) await next.click().catch(() => {});
    await expect(page.locator('[data-piece-practice]')).toContainText(/♩\s*=\s*\d+/, { timeout: 15_000 });
    await page.waitForTimeout(500);
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/free-start-next-${lang}-390.png` });
    const body = await page.locator('[data-piece-practice]').innerText();
    const m = body.match(/♩\s*=?\s*(\d+)/);
    expect(m, body).not.toBeNull();
    expect(Number(m![1])).toBeGreaterThanOrEqual(77);
    // the retargeted ♩96 (LilyPond's default ♩60 is no marking), never the stored 60
    expect(body).toMatch(/\/\s*96/);
  });
