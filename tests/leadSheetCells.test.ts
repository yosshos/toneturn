// Coordinator design fix 2026-12-14 (screen rule: text fits its box): the scale rotation sheet shows one chord name a
// cell (the sounding chord: a sub replaces the original), never cut with an ellipsis; a narrow sheet with split bars
// shows 4 bars a page (2 rows of 2) so a half-bar cell keeps its chord and, below it, its scale; bars run left to right.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { sheetPage } from '../src/ui/ScaleRotation';
import { buildRotationSheet } from '../src/engine/rotationSheet';

const ui = readFileSync('src/ui/ScaleRotation.tsx', 'utf8');
const css = readFileSync('src/rotation.css', 'utf8');

describe('the lead sheet cells', () => {
  it('a narrow sheet with split bars pages by 4 bars in 2 columns; wide or one chord a bar keeps 8 in 4', () => {
    const split = buildRotationSheet('Dm7 | G7 | Cmaj7 | Cmaj7', { tier: 5, seed: 1, choruses: 1 })!.cells;
    const plain = buildRotationSheet('Dm7 | G7 | Cmaj7 | Cmaj7', { tier: 1, seed: 1, choruses: 1 })!.cells;
    expect(sheetPage(358, split)).toEqual({ bars: 4, cols: 2 });
    expect(sheetPage(880, split)).toEqual({ bars: 8, cols: 4 });
    expect(sheetPage(358, plain)).toEqual({ bars: 8, cols: 4 });
    expect(sheetPage(0, split)).toEqual({ bars: 8, cols: 4 }); // before the first measure
  });
  it('one chord name a cell: the sub replaces the chord (its kind in the tooltip), no second chord line', () => {
    const sheet = ui.slice(ui.indexOf('export function LeadSheet'), ui.indexOf('export function ScaleStrip'));
    expect(sheet).toContain('<ChordSym sym={c.sub ? c.sub.sym : c.sym} />');
    expect(sheet).not.toContain('className="rs-sub');
    expect(sheet).toContain('dir="ltr" role="table"');
  });
  it('the chord name and the scale name wrap, never an ellipsis, in the rotation sheet', () => {
    expect(css).toMatch(/\.rs-sheet\[data-rs-cols\] \.rs-sym \{[^}]*text-overflow: clip/);
    expect(css).toMatch(/\.rs-sheet\[data-rs-cols\] \.rs-cell \.rs-scale \.rs-name \{[^}]*text-overflow: clip/);
    expect(css).toMatch(/\.rs-sheet\.two \{ grid-template-columns: repeat\(2/);
  });
});
