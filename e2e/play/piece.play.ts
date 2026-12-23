import { expect, test } from '@playwright/test';
import { goTo, jazzLearner, LANG, open, preparedPiece } from './kit';

// One piece: a clean take, then clean until the coach asks for a longer run; the run breaks in its second half; the bars that
// broke are asked, no faster than the run; then the run again, clean.
const span = (item: string) => {
  const m = item.match(/:(\d+)-(\d+)(?::|$)/);
  return m ? { from: Number(m[1]), to: Number(m[2]), n: Number(m[2]) - Number(m[1]) + 1 } : { from: 0, to: 0, n: 0 };
};
test('piece: clean, broken, the broken bars, the run again', async ({ page }) => {
  const run = await open(page, `piece${LANG === 'he' ? '-he' : ''}`);
  const id = (await jazzLearner(page, { piece: preparedPiece }))!;
  await goTo(page, `#/repertoire/score/${encodeURIComponent(id)}`);
  let broke: { from: number; to: number; bpm: number; row: number } | null = null;
  let again = 0;
  const stop = await run.drive({
    ms: 9 * 60_000,
    plan: (_k, l) => {
      const s = span(l.take?.itemId ?? '');
      if (!broke && s.n >= 6) {
        broke = { ...s, bpm: l.take!.bpm, row: run.rows.length };
        return { how: 'broken', part: [0.5, 0.8] };
      }
      // (the run again, or a longer one that holds all of it)
      if (broke && s.from <= broke.from && s.to >= broke.to) again++;
      return { how: 'clean' };
    },
    until: () => again > 0,
  });
  const b = broke as { from: number; to: number; bpm: number; row: number } | null;
  if (!b) run.script.push(`no run of six bars or more was asked in the time given (stopped: ${stop.why}); nothing was broken`);
  else {
    const next = run.rows[b.row + 1];
    const s = next && span(next.item);
    run.log(`broke bars ${b.from + 1}-${b.to + 1} at ${b.bpm}; then asked ${next ? `bars ${s!.from + 1}-${s!.to + 1} at ${next.bpm}` : 'nothing'}; the run again: ${again}`);
    if (run.rows[b.row]?.verdict) run.fault('the broken run was judged clean');
    if (next && !(s!.n < b.to - b.from + 1 && s!.from >= b.from && s!.to <= b.to)) run.fault(`after the run broke the next ask was bars ${s!.from + 1}-${s!.to + 1}, not the bars that broke`);
    if (next && next.kind === 'timed' && next.bpm > b.bpm) run.fault(`the broken bars were asked faster (${next.bpm}) than the run they broke in (${b.bpm})`);
    if (!again) run.fault(`the run was not asked again after its broken bars (stopped: ${stop.why})`);
  }
  expect(run.rows.length).toBeGreaterThan(1);
  await run.finish();
});
