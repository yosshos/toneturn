import { test } from '@playwright/test';
import { jazzLearner, open, openStep } from './kit';

// Improvisation over I-IV-V in G flat (its IV is C flat): the chart, the staff and the keyboard spell the key's own names —
// never B or F sharp — and three takes in a row climb.
test('improvisation: I-IV-V in G flat, three takes', async ({ page }) => {
  const run = await open(page, 'improv');
  await jazzLearner(page);
  await openStep(page, 'k-istage', 'k-istage-11', 'F♯|G♭');
  const names = async () =>
    page.evaluate(() => {
      const plain = (s: string | null) => (s ?? '').replace(/[⁠⁦-⁩\s]/g, '');
      const vis = (e: Element) => e.getClientRects().length > 0;
      return {
        chart: [...document.querySelectorAll('.impro [data-chord], .impro .sv-chord')].filter(vis).map((e) => plain(e.textContent)).filter(Boolean),
        keys: [...document.querySelectorAll('.keys-pad text, .keys-pad [class*="name"], .keys-pad span')].filter(vis).map((e) => plain(e.textContent)).filter(Boolean),
      };
    });
  const check = async (when: string) => {
    const n = await names();
    run.log(`names ${when}: chart ${[...new Set(n.chart)].join(' ')} | keyboard ${[...new Set(n.keys)].join(' ')}`);
    const bad = [...n.chart, ...n.keys].filter((x) => /^(B(?!♭|b)|[A-G](♯|#))/.test(x));
    if (bad.length) run.fault(`in G flat the screen names ${[...new Set(bad)].join(', ')} (${when})`);
    return n;
  };
  const seen: string[] = [];
  for (let k = 1; k <= 3; k++) {
    const stop = await run.drive({ takes: 1, ms: 4 * 60_000 });
    seen.push(...(await check(`after take ${k}`)).chart);
    if (stop.why !== 'takes') {
      run.fault(`take ${k} did not come (${stop.why})`);
      break;
    }
  }
  if (!seen.some((x) => x.startsWith('C♭'))) run.script.push('no C♭ chord was seen on the chart: the scenario no longer shows what it is for');
  await run.finish();
});
