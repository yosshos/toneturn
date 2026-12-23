// Owner 2026-12-23: "Toni is still not consistent: he starts with a big delay, and he does not always speak." In the real app, with
// the voice on (an automated browser is mute otherwise), a stub keyboard and real takes: every line shown over the score is said,
// from recordings, and its sound starts at once — the first line of the session too, and with the voice off none is said.
import { expect, test, type Page } from '@playwright/test';
import { playPassage, preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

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
      const t = (document.querySelector('[data-piece-toast]')?.textContent ?? '').trim();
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
  for (let i = 0; i < TAKES; i++) {
    await expect(page.locator('html[data-taking]')).toHaveCount(1, { timeout: 60_000 });
    await playPassage(page, { id, ...(i % 3 === 1 ? { wrong: true } : i % 3 === 2 ? { missEvery: 9 } : {}) });
    await expect(page.locator('[data-piece-next]'), `take ${i + 1} has its line`).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-piece-next]')).toHaveCount(0, { timeout: 30_000 }); // said, read, and on to the next take
  }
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
