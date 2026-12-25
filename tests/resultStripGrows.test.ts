// The result strip's box grows with its text (hostile classical review, finding 20): its hosts gave it a fixed height (--take-h, 92-96 px),
// so a two-line verdict over a two-line count ran out of the box above and below ("Bumps at thumb crossings (2); aim at most 1" over the
// top edge, "check at Level 7" under the bottom). The hosts now give it a MINIMUM height (the block the music leaves room for) and the strip
// stretches inside it; the one screen is the screen's own (the score above takes what is left).
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readdirSync('src').filter((f) => f.endsWith('.css')).map((f) => ({ f, s: readFileSync(`src/${f}`, 'utf-8') }));
/** Every rule (outside comments) as [selector, body]. */
function rules(s: string): [string, string][] {
  const out: [string, string][] = [];
  const clean = s.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push([m[1].trim(), m[2]]);
  return out;
}
const fixed = (body: string) => /(?:^|[;\s])height\s*:/.test(body);

describe('the result strip is never given a fixed height', () => {
  it('no rule for .k-res, .k-res-in, .pc-res or .coach-res sets `height` (min-height only)', () => {
    const bad: string[] = [];
    for (const { f, s } of css)
      for (const [sel, body] of rules(s)) {
        if (!sel.split(',').some((x) => /(?:\.k-res|\.k-res-in|\.pc-res|\.coach-res)\)?\s*$/.test(x.trim()))) continue;
        if (fixed(body)) bad.push(`${f}: ${sel.replace(/\s+/g, ' ').slice(0, 90)}`);
      }
    expect(bad).toEqual([]);
  });
});
