// Owner 2026-12-23: "Toni is still not consistent: he starts with a big delay, and he does not always speak." In the real app, with
// the voice on (an automated browser is mute otherwise), a stub keyboard and real takes: every line shown over the score is said,
// from recordings, and its sound starts at once — the first line of the session too, and with the voice off none is said.
import { expect, test, type Page } from '@playwright/test';
import { preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

const TAKES = Number(process.env.VOICE_TAKES ?? 5);

/** A browser the app takes for a learner's: the narrator speaks. Every line that shows and every voice clip that starts is noted. */
async function learner(page: Page, talk: boolean): Promise<void> {
  await page.addInitScript((talk) => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    localStorage.setItem('toneturn.talk', talk ? '1' : '0');
    localStorage.setItem('toneturn.epoch', '2026-11-24');
    const w = window as unknown as { __shown: { text: string; at: number }[] };
    w.__shown = [];
    let last = '';
    new MutationObserver(() => {
      const t = (document.querySelector('[data-piece-result]')?.textContent ?? '').trim();
      if (t && t !== last) w.__shown.push({ text: t, at: performance.now() });
      last = t;
    }).observe(document, { subtree: true, childList: true, characterData: true });
    // the one-time timing check is not what is tested here
    setInterval(() => [...document.querySelectorAll('button')].find((b) => /^Skip: timing/.test(b.textContent?.trim() ?? ''))?.click(), 300);
  }, talk);
}

const logged = (page: Page) =>
  page.evaluate(async () => {
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const v = await imp('/src/speech/voiceLog.ts');
    return { lines: v.voiceLog() as { line: string; said?: string; source: string; start?: number; why?: string; cut?: true }[], sum: v.voiceSummary() as { wanted: number; heard: number; worst: number | null; faults: number }, shown: (window as unknown as { __shown: { text: string }[] }).__shown };
  });

async function session(page: Page, talk: boolean): Promise<void> {
  await stubMidi(page);
  await learner(page, talk);
  await seedLearner(page, 'en', { progressEpoch: '2026-11-24', midiSoundAsked: true, midiInput: 'auto' });
  const [id] = await preparePieces(page, 'en', ['minuet-g-anh114']);
  await page.goto(`/?lang=en#/repertoire/score/${encodeURIComponent(id)}`);
  await page.reload();
  const entry = page.locator('[data-session-frame="entry"]');
  await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
  if (await entry.count()) await entry.getByRole('button').last().click();
  await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(2500); // the first line is over
  const play = page.locator('[data-drill-play]');
  if (await play.isVisible().catch(() => false)) await play.click();
  await playTakes(page, id, TAKES);
}

/** A player at the stub keys, in the page: take after take as the coach asks for them (every third with slips), until `n` were
 *  answered by a line. A take that did not register is simply played again: what is counted here is the lines. */
async function playTakes(page: Page, id: string, n: number): Promise<void> {
  await page.evaluate(({ id, n }) => {
    const w = window as unknown as { __shown: unknown[]; __over?: boolean };
    const first = w.__shown.length;
    void (async () => {
      const acc = await navigator.requestMIDIAccess();
      const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
      const send = (b: number[], ts = performance.now()) => input.onmidimessage?.({ data: new Uint8Array(b), timeStamp: ts });
      const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open('toneturn-pieces'); q.onsuccess = () => r(q.result); });
      type P = { id: string; piece: { bars: { start: number }[]; notes: { midi: number; start: number; bar: number }[] } };
      const all = await new Promise<P[]>((r) => { const q = db.transaction('pieces').objectStore('pieces').get('all'); q.onsuccess = () => r(q.result); });
      const { piece } = all.find((x) => x.id === id)!;
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const line = () => !!document.querySelector('[data-piece-result="take"] [data-result-next]');
      const inTake = () => {
        const c = document.querySelector('.score-cursor') as HTMLElement | null;
        return !!document.querySelector('[data-drill-stop]') && !!c?.style.left && c.style.display !== 'none' && !/Count-in \d+ bars? · \d/.test(document.body.innerText.replace(/\s+/g, ' '));
      };
      for (let k = 0; w.__shown.length - first < n; k++) {
        while (line()) await sleep(30);
        for (let t = performance.now(); !inTake() && performance.now() - t < 12_000; ) await sleep(5);
        if (!inTake()) {
          (document.querySelector('[data-drill-play]') as HTMLElement | null)?.click();
          continue;
        }
        const t0 = performance.now();
        const bars = [...document.querySelectorAll('[data-score-bar].range')].map((e) => Number(e.getAttribute('data-score-bar')));
        const from = Math.min(...bars);
        const bpm = Number(document.body.innerText.match(/♩ = (\d+)/)?.[1] ?? 80);
        const ns = piece.notes.filter((x) => x.bar >= from && x.bar <= Math.max(...bars));
        for (const [i, s] of [...new Set(ns.map((x) => x.start))].sort((a, b) => a - b).entries()) {
          const due = t0 + ((s - piece.bars[from].start) * 60000) / bpm;
          while (performance.now() < due) await sleep(Math.max(0, Math.min(4, due - performance.now())));
          const keys = ns.filter((x) => x.start === s).map((x) => (k % 3 === 2 && i % 5 === 4 ? x.midi + 1 : x.midi));
          keys.forEach((m) => send([0x90, m, 80], due));
          setTimeout(() => keys.forEach((m) => send([0x80, m, 0], due + 150)), 150);
        }
        for (let t = performance.now(); !line() && document.querySelector('[data-drill-stop]') && performance.now() - t < 8000; ) await sleep(20);
      }
      while (line()) await sleep(30); // the last line is over too
      w.__over = true;
    })();
  }, { id, n });
  await page.waitForFunction(() => (window as unknown as { __over?: boolean }).__over, null, { timeout: 240_000, polling: 500 });
}

test('every line of a piece session is said, from recordings, at once', async ({ page }) => {
  test.setTimeout(420_000);
  await session(page, true);
  const r = await logged(page);
  const told = r.lines.map((l) => `${l.start ?? l.why} ms ${l.source} "${l.said ?? ''}" <- ${l.line}`).join('\n');
  // a line on the screen, a line in the record: one for one (the session's first line included)
  expect(r.lines.length, told).toBe(r.shown.length);
  expect(r.shown.length).toBeGreaterThanOrEqual(TAKES + 1);
  expect(r.lines.filter((l) => l.source !== 'recorded'), told).toEqual([]);
  expect(r.sum.heard, told).toBe(r.sum.wanted);
  expect(r.lines.filter((l) => (l.start ?? 9999) > 400).length, told).toBe(0);
  // the count-in never cut a line
  expect(r.lines.filter((l) => l.cut), told).toEqual([]);
});

test('with the voice off every line is read, by the learner’s own setting: nothing is said and nothing is a fault', async ({ page }) => {
  test.setTimeout(300_000);
  await session(page, false);
  const r = await logged(page);
  expect(r.lines.length).toBeGreaterThanOrEqual(TAKES);
  expect(new Set(r.lines.map((l) => l.why))).toEqual(new Set(['voice-off']));
  expect(r.sum).toMatchObject({ wanted: 0, heard: 0, faults: 0 });
});
