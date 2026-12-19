// Owner 2026-12-19 (SPEC-DESIGN-PASS §8.2): at wide widths the classical library's left column is the search and the
// composers only (no Level radio list; the folding level sections are the levels, one fold rule), the phone keeps its
// Level chip and sheet; Repertoire's jazz tab shows no empty "Pick a piece" pane before the first pick.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

describe('library at wide widths', () => {
  const lib = src('src/ui/ClassicalLibrary.tsx');
  const side = lib.slice(lib.indexOf('<aside className="lb-side"'), lib.indexOf('</aside>'));

  it('the side column holds the search and the composers, no level radios', () => {
    expect(side).toContain('{search}');
    expect(side).toContain('composerGrid(');
    expect(side).not.toMatch(/levelRadios|lb-radio|role="radio"/);
  });

  it('the level radios live only in the phone Level sheet (the chip is phone-only)', () => {
    expect(lib.match(/levelRadios\(/g)).toHaveLength(1); // the one call: inside the Level sheet
    expect(lib).toMatch(/\{!wide && \(\s*<Chip on=\{f\.level !== undefined\}/);
  });

  it('jazz tab: the empty pane is gone; the split exists only with a piece page', () => {
    const rep = src('src/ui/Repertoire.tsx');
    expect(rep).not.toContain('rep-pane-empty');
    expect(rep).toMatch(/if \(!wide \|\| !piecePage\) return list;/);
    expect(src('src/repertoire.css')).not.toContain('rep-pane-empty');
  });
});
