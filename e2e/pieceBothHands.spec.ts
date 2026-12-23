// Owner 2026-12-18: a hand-separate step played with BOTH hands is graded on both (WaitJudge replayed per hand): both clean
// = "Both hands clean — moving on." and the next step is not the other hand; a miss in the other hand is named. The Minuet
// at a rough read-through (the hands come first), Hebrew and English, 390x844; screenshots in docs/mt-shots/ (not committed).
import { expect, test, type Page } from '@playwright/test';
import { preparePieces, seedLearner, stubMidi } from './pieceScreenKit';

/** Hands-separate flow on every chunk: a rough read-through, no hand done yet. */
async function roughFlow(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const imp = (x: string): Promise<any> => import(/* @vite-ignore */ x); // eslint-disable-line @typescript-eslint/no-explicit-any
    const store = await imp('/src/storage/pieceStore.ts');
    const ps = await store.loadPieces();
    for (const sp of ps) sp.flow = { ...sp.flow, met: true, chunks: Object.fromEntries(sp.plan.chunks.map((c: { id: string }) => [c.id, { probe: 0.5, hands: true }])) };
    await store.savePieces(ps);
  });
}
/** Both hands play the passage on the stub keys (the wait pass waits for each note): `wrongHand` presses a semitone off every other onset. */
async function playBoth(page: Page, o: { wrongHand?: 'R' | 'L' } = {}): Promise<void> {
  await page.evaluate(async ({ wrongHand }) => {
    const acc = await navigator.requestMIDIAccess();
    const input = [...acc.inputs.values()][0] as unknown as { onmidimessage: null | ((e: { data: Uint8Array; timeStamp: number }) => void) };
    const send = (b: number[]) => input.onmidimessage?.({ data: new Uint8Array(b), timeStamp: performance.now() });
    const db = await new Promise<IDBDatabase>((r) => {
      const q = indexedDB.open('toneturn-pieces');
      q.onsuccess = () => r(q.result);
    });
    type P = { id: string; piece: { notes: { midi: number; start: number; bar: number; hand: 'R' | 'L' }[] } };
    const all = await new Promise<P[]>((r) => {
      const q = db.transaction('pieces').objectStore('pieces').get('all');
      q.onsuccess = () => r(q.result);
    });
    const { piece } = all[0];
    const range = [...document.querySelectorAll('[data-score-bar].range')].map((e) => Number(e.getAttribute('data-score-bar')));
    const from = Math.min(...range);
    const to = Math.max(...range);
    const ns = piece.notes.filter((n) => n.bar >= from && n.bar <= to);
    const onsets = [...new Set(ns.map((n) => n.start))].sort((a, b) => a - b);
    for (const [i, s] of onsets.entries()) {
      const here = ns.filter((n) => n.start === s);
      const pitch = (n: (typeof here)[number]) => (wrongHand && n.hand === wrongHand && i % 2 === 0 ? n.midi + 1 : n.midi);
      for (const n of here) send([0x90, pitch(n), 80]);
      await new Promise((r) => setTimeout(r, 60));
      for (const n of here) send([0x80, pitch(n), 0]);
      await new Promise((r) => setTimeout(r, 140));
    }
  }, { wrongHand: o.wrongHand ?? null });
}

for (const lang of ['he', 'en'] as const)
  for (const clean of [true, false])
    test(`hand-by-hand with both hands: ${clean ? 'both clean, the other hand is skipped' : 'the left hand misses, it is named'} (${lang})`, async ({ page }) => {
      test.setTimeout(300_000);
      await stubMidi(page);
      await seedLearner(page, lang);
      const [id] = await preparePieces(page, lang, ['minuet-g-anh114']);
      await roughFlow(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/?lang=${lang}#/repertoire/score/${encodeURIComponent(id)}`);
      await page.reload();
      const entry = page.locator('[data-session-frame="entry"]');
      await expect(entry.or(page.locator('[data-piece-practice]')).first()).toBeVisible({ timeout: 60_000 });
      if (await entry.count()) await entry.getByRole('button').last().click();
      await expect(page.locator('[data-wait-mode]')).toBeVisible({ timeout: 60_000 });
      const hand = (page.locator('.pc-task').first());
      const asked = (await hand.innerText()).toLowerCase();
      expect(asked).toMatch(lang === 'en' ? /right hand|left hand/ : /יד ימין|יד שמאל/);
      const askedRight = lang === 'en' ? asked.includes('right hand') : asked.includes('ימין');
      await playBoth(page, clean ? {} : { wrongHand: askedRight ? 'L' : 'R' });
      const line = page.locator(':is([data-result-line], .pc-coach)').first();
      await expect(line).toBeVisible({ timeout: 20_000 });
      const text = await line.innerText();
      await page.screenshot({ path: `docs/mt-shots/pn-both-${clean ? 'clean' : 'miss'}-${lang}-390.png` });
      if (clean) {
        expect(text).toContain(lang === 'en' ? 'Both hands clean — moving on' : 'שתי הידיים נקיות — ממשיכים');
        // the next step is not the other hand
        await expect(page.locator('.pc-task').first()).not.toContainText(lang === 'en' ? (askedRight ? 'Left hand' : 'Right hand') : askedRight ? 'יד שמאל' : 'יד ימין');
      } else {
        expect(text).toMatch(lang === 'en' ? /(Left|Right) hand had \d+ miss/ : /ב(יד שמאל|יד ימין) (היה|היו)/);
      }
    });
