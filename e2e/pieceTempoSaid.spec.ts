// Owner 2026-12-23 (Czerny Op. 599 No. 89): "he said he is lowering the tempo and gave no reason", and "Clean, up to 34" over a
// task line that still said 33. His own session (tests/czernyReplay.ts) opened on the take screen, the next take played in real
// time on the stub keys: while the line after it is on screen the task line shows the announced take (its bars, its tempo),
// a slower one says why, and the take then starts at exactly that tempo. Hebrew and English, 390 and 1280.
// SHOT_DIR=… keeps the screenshots.
import { expect, test, type Page } from '@playwright/test';
import { preparePieces, seedLearner, stubMidi } from './pieceScreenKit';
import { stubSpeech } from './pieceOwnerKit';

/** His session up to `until`, moved in time so that its last take ended a moment ago (the same session goes on). */
async function hisSession(page: Page, until: string): Promise<void> {
  await page.evaluate(async (until) => {
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const store = await imp('/src/storage/pieceStore.ts');
    const { replayCzerny } = await imp('/tests/czernyReplay.ts');
    const F = await (await fetch('/tests/fixtures/czernySession-2026-12-23.json')).json();
    const last = F.takes.filter((x: { at: string }) => x.at <= until).pop();
    const ps = await store.loadPieces();
    const sp = ps.find((x: { libId?: string }) => x.libId === 'czerny-599-89');
    // (his takes recorded by the rules of that morning, as in the unit replay; the take played here by today's)
    const { BPS_TUNED } = await imp('/src/engine/piece/bps.ts');
    const today = { ...BPS_TUNED };
    Object.assign(BPS_TUNED, { fixBroken: false, stopLocal: false });
    const r = replayCzerny(sp.piece, F, { until, shiftMs: Date.now() - 20_000 - Date.parse(last.at) });
    Object.assign(BPS_TUNED, today);
    sp.plan = r.plan;
    sp.flow = { ...r.flow, met: true };
    delete sp.session;
    await store.savePieces(ps);
  }, until);
}
/** The task line: its bars and its tempo. */
const taskLine = (page: Page) =>
  page.evaluate(() => ({
    range: (document.querySelector('[data-piece-range]')?.textContent ?? '').replace(/[\u2066-\u2069]/g, ''),
    bpm: Number((document.querySelector('.pc-task bdi')?.textContent ?? '').match(/\d+/)?.[0] ?? 0),
  }));
/** Every written note of the marked bars, in time at `bpm`, from the take's first beat; `skip`: bars left out (the run breaks there). */
const play = (page: Page, bpm: number, skip: readonly number[] = []) =>
  page.evaluate(async ({ bpm, skip }) => {
    const acc = await navigator.requestMIDIAccess();
    const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    const send = (b: number[], ts: number) => input.onmidimessage?.({ data: new Uint8Array(b), timeStamp: ts });
    const store = await import(/* @vite-ignore */ '/src/storage/pieceStore.ts' as string);
    const piece = (await store.loadPieces()).find((x: { libId?: string }) => x.libId === 'czerny-599-89').piece as { bars: { start: number }[]; notes: { midi: number; start: number; bar: number; dur: number }[] };
    const shown = () => {
      const c = document.querySelector('.score-cursor') as HTMLElement | null;
      return !!c && c.style.display !== 'none' && !!c.style.left;
    };
    while (!shown()) await new Promise((r) => setTimeout(r, 5));
    const t0 = performance.now();
    const range = [...document.querySelectorAll('[data-score-bar].range')].map((e) => Number(e.getAttribute('data-score-bar')));
    const [from, to] = [Math.min(...range), Math.max(...range)];
    const ns = piece.notes.filter((n) => n.bar >= from && n.bar <= to && !skip.includes(n.bar));
    const beat0 = piece.bars[from].start;
    for (const s of [...new Set(ns.map((n) => n.start))].sort((a, b) => a - b)) {
      const due = t0 + ((s - beat0) * 60000) / bpm;
      while (performance.now() < due) await new Promise((r) => setTimeout(r, Math.max(0, Math.min(4, due - performance.now()))));
      const now = ns.filter((n) => n.start === s);
      for (const n of now) send([0x90, n.midi, 80], due);
      for (const n of now) setTimeout(() => send([0x80, n.midi, 0], performance.now()), Math.max(60, (n.dur * 60000) / bpm - 40));
    }
    while (!document.querySelector('[data-piece-result="take"] [data-result-next]')) await new Promise((r) => setTimeout(r, 20));
  }, { bpm, skip });

const CASES = [
  // bars 13–16 (2nd ending side) clean at 35 → up to 36, the same bars
  { id: 'up', until: '2026-12-23T05:21:27', at: 35, up: true },
  // bars 1–4 clean at 43 → a run of bars 1–8 at 37: a longer stretch
  { id: 'run', until: '2026-12-23T05:19:31', at: 43, reason: { en: 'A longer stretch, so slower.', he: 'קטע ארוך יותר, לכן לאט יותר.' } },
  // the seam clean at 39 → bars 1–4 at 36: another part
  { id: 'part', until: '2026-12-23T05:17:31', at: 39, reason: { en: 'Another part, its own tempo.', he: 'קטע אחר, בטמפו שלו.' } },
  // the run of bars 9–16 (2nd time) breaks in bars 14–15 → those bars, then the run again
  { id: 'fix', until: '2026-12-23T05:09:30', at: 31, skip: [29, 30], fix: { en: 'where it broke', he: 'איפה שזה נשבר' } },
] as const;

for (const lang of ['en', 'he'] as const)
  for (const [width, height] of [[390, 844], [1280, 800], [1371, 738]] as const)
    for (const c of CASES.filter((x) => ('fix' in x ? width !== 1280 : width !== 1371)))
      test(`the tempo said is the tempo shown and played: ${c.id} (${lang} ${width})`, async ({ page }) => {
        test.setTimeout(240_000);
        await stubMidi(page);
        await seedLearner(page, lang);
        const [id] = await preparePieces(page, lang, ['czerny-599-89']);
        await hisSession(page, c.until);
        await page.setViewportSize({ width, height });
        await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
        await page.reload();
        await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
        // (a line that does not end keeps the between-takes state for the check and the screenshot)
        await stubSpeech(page, 'stuck');
        await expect(page.locator('[data-drill-play]')).toBeVisible({ timeout: 30_000 });
        const before = await taskLine(page);
        expect(before.bpm, 'the take is the one of his session').toBe(c.at);
        await page.locator('[data-drill-play]').click();
        await play(page, c.at, 'skip' in c ? c.skip : []);
        const toast = page.locator('[data-piece-result] [data-result-line]').first();
        await expect(toast).toBeVisible({ timeout: 10_000 });
        const line = ((await toast.textContent()) ?? '').replace(/[\u2066-\u2069]/g, '');
        const during = await taskLine(page);
        if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/tempo-${c.id}-${lang}-${width}.png` });
        console.log(`${c.id} ${lang} ${width}: ${before.range} ${before.bpm} | "${line}" | ${during.range} ${during.bpm}`);
        if ('fix' in c) {
          expect(line).toContain(c.fix[lang]);
          expect(during.range).not.toBe(before.range);
        } else if ('up' in c) expect(during.bpm).toBeGreaterThan(c.at);
        else {
          expect(during.bpm).toBeLessThan(c.at);
          expect(line).toContain(c.reason[lang]);
        }
        // a number in the line on screen is the number of the task line
        const n = line.match(/♩\s*=?\s*(\d+)/)?.[1];
        if (n) expect(Number(n)).toBe(during.bpm);
        // and the take starts at that tempo, on those bars
        // (a line only read, Hebrew, passes by itself: the button may be gone already)
        await page.locator('[data-piece-result="take"] [data-result-next]').click({ timeout: 3000 }).catch(() => {});
        await expect(page.locator('[data-piece-result="take"] [data-result-next]')).toHaveCount(0, { timeout: 20_000 });
        await page.waitForTimeout(300);
        expect(await taskLine(page)).toEqual(during);
      });
