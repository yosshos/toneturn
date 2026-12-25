import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Played run 2026-12-25 at 390 px: the improvisation level test's title ("Improvisation level te…" under the sound button: one line,
// no wrap, 204 px in 169) and the lead sheet's name ("Autumn Leaves — Whol": an input cut mid-word). A title that does not fit wraps
// or ends in an ellipsis; it never runs under a button or is cut without a sign.
const rule = (css: string, sel: string): string => {
  const at = css.indexOf(sel);
  expect(at, sel).toBeGreaterThan(-1);
  return css.slice(at, css.indexOf('}', at));
};

describe('titles that do not fit', () => {
  it('the improvisation test title wraps', () => {
    const r = rule(readFileSync('src/studio-rest.css', 'utf-8'), ".drills-screen[data-drills='test'] .screen-head h1 .lt2-ititle");
    expect(r).not.toMatch(/white-space:\s*nowrap/);
    expect(r).toMatch(/white-space:\s*normal/);
  });
  it('the lead sheet name ends in an ellipsis when it is longer than its box', () => {
    expect(rule(readFileSync('src/path.css', 'utf-8'), '.ch-play .ch-title')).toMatch(/text-overflow:\s*ellipsis/);
  });
});
