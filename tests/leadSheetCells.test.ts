// Coordinator design fix 2026-12-14 (screen rule: text fits its box): the scale rotation sheet shows one chord name a
// cell (the sounding chord: a sub replaces the original), never cut with an ellipsis; a narrow sheet with split bars
// shows 4 bars a page (2 rows of 2) so a half-bar cell keeps its chord and, below it, its scale; bars run left to right.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { sheetPage } from '../src/ui/ScaleRotation';
import { buildRotationSheet } from '../src/engine/rotationSheet';
import { STAGES } from '../src/engine/improv/stageLadder';
import { genImprovStage } from '../src/engine/improv/stageGen';
import { chartCells } from '../src/engine/drills/chartCells';
import { prettyChord } from '../src/engine/drills/chartCells';

const ui = readFileSync('src/ui/ScaleRotation.tsx', 'utf8');
const css = readFileSync('src/rotation.css', 'utf8');
const ccCss = readFileSync('src/feedback.css', 'utf8');
const ccUi = readFileSync('src/ui/ChordChart.tsx', 'utf8');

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

// Owner rule 2026-12-14 (a chord name is never cut, text never spills out of its box): the shared chord chart (stage run and
// entry screens, the ear, rule and chart-only cards, the reharm studio) wraps a bar's chords onto a second line inside the
// cell, three chords shrink to a floor first; it never ellipsizes. A browser sweep of all 2,136 stage charts (every stage,
// 12 keys, major and minor, 6 salts; 390 px, Hebrew and English alike) measured 0 cut chords and a tallest cell of 63 px;
// this is the same check without a browser: a width model calibrated on those measurements (+12 %), the cell geometry of
// a 390 px phone (the chart is 308 px: four 77 px bars, 5 px padding, a 2.5 px bar line), a greedy wrap.
describe('the shared chord chart: a bar of several chords wraps, never an ellipsis (390 px)', () => {
  const FLOOR_FS = 12.5;
  const CELL = 308 / 4 - 5 - 5 - 2.5; // content width of a bar at 390 px
  const ROW_MAX = 66; // a row may grow one chord line (44 -> 54, 63 with a note line); never more
  /** A chord name's width in px as the chart sets it (root at fs, quality at 0.68 fs, Rubik 650), measured in Chromium at 390 px
   *  for 12.5 and 14 px: tests/fixtures/chordWidths390.json. A name not in it (a new chord) is estimated, generously, + 12 %. */
  const MEASURED = JSON.parse(readFileSync('tests/fixtures/chordWidths390.json', 'utf8')) as Record<string, [number, number]>;
  const widthOf = (sym: string, fs: number) => {
    const hit = MEASURED[prettyChord(sym)];
    if (hit) return hit[fs === FLOOR_FS ? 0 : 1];
    const m = /^([A-G][♭♯]?)(.*)$/.exec(prettyChord(sym)) ?? [sym, sym, ''];
    const root = [...m[1]].reduce((a, ch) => a + (/[♭♯]/.test(ch) ? 0.6 : 0.74) * fs, 0);
    const q = [...m[2]].reduce((a, ch) => a + (/[♭♯]/.test(ch) ? 0.6 : /[()/]/.test(ch) ? 0.5 : ch === 'm' ? 0.95 : 0.62) * fs * 0.68, 0);
    return (root + q) * 1.12;
  };
  /** Greedy wrap of whole chords into lines of CELL px with the chart's column gap; a chord alone too wide breaks at root | quality. */
  const lines = (chords: string[], fs: number, gap: number) => {
    let n = 1;
    let x = 0;
    for (const c of chords) {
      const w = widthOf(c, fs);
      const root = /^[A-G][♭♯]?/.exec(prettyChord(c))?.[0] ?? '';
      if (w > CELL) {
        // broken between root and quality: each part has to fit by itself
        expect(widthOf(root, fs), `${c} root`).toBeLessThanOrEqual(CELL);
        expect(w - widthOf(root, fs), `${c} quality`).toBeLessThanOrEqual(CELL);
        n += x > 0 ? 2 : 1;
        x = 0;
        continue;
      }
      if (x > 0 && x + gap + w > CELL) (n++, (x = 0));
      x += (x > 0 ? gap : 0) + w;
    }
    return n;
  };

  it('the css: whole chords wrap in a flex row inside the cell; no ellipsis, no clip; three chords shrink to a floor', () => {
    const rule = (sel: string) => ccCss.match(new RegExp(sel.replace(/[.[\]]/g, '\\$&') + ' \\{([^}]*)\\}'))?.[1] ?? '';
    const chord = rule('.chord-chart .cc-chord');
    expect(chord).toContain('display: flex');
    expect(chord).toContain('flex-wrap: wrap');
    expect(chord).toContain('white-space: normal');
    expect(chord).toContain('overflow: visible');
    expect(chord).toContain('text-overflow: clip');
    expect(chord).not.toContain('ellipsis');
    expect(rule('.chord-chart .cc-chord .cc-one')).toContain('white-space: normal');
    expect(rule('.chord-chart .cc-bar.multi3 .cc-chord')).toContain('font-size: 12.5px');
    expect(ccUi).toContain("chords.length > 2 ? 'multi3'");
    // the quality may only start a new line: a <wbr> between the root and the quality (as in the rotation sheet)
    expect(ccUi).toMatch(/\{m\[1\]\}\s*<wbr \/>\s*<span className="cc-q">/);
    // no rule for a chord name (the chart's or the staff's) holds an ellipsis any more
    expect(ccCss.split('\n').filter((l) => /cc-chord[^{]*\{[^}]*ellipsis/.test(l))).toEqual([]);
    expect(ccCss).toMatch(/\.staff-chord \.cc-chord \{[^}]*overflow: visible/);
  });

  it('every stage chart in every key: no chord name cut, every bar within two chord lines and its row height', () => {
    const seen = new Set<string>();
    let charts = 0;
    let multi = 0;
    let tallest = 0;
    for (let i = 0; i < STAGES.length; i++) {
      const st = STAGES[i];
      for (const minor of st.mode === 'either' ? [false, true] : [st.mode === 'minor']) {
        for (let key = 0; key < 12; key++) {
          for (const salt of [undefined, 'a', 'b', 'c']) {
            const d = genImprovStage({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, ...(minor ? { minor: true } : {}), ...(st.feel === 'swing' ? { swing: true } : {}), salt });
            const cells = chartCells(d);
            const sig = cells.map((c) => `${c.chord}|${c.target ?? ''}`).join(';');
            if (seen.has(sig)) continue;
            seen.add(sig);
            charts++;
            for (const c of cells) {
              const chords = c.chord ? c.chord.split(/\s+/).filter(Boolean) : [];
              if (chords.length < 2) continue;
              multi++;
              const fs = chords.length > 2 ? FLOOR_FS : 14;
              const n = lines(chords, fs, chords.length > 2 ? 5 : 6);
              const h = 7 + 4 + n * fs * 1.1 + (n - 1) * 0 + (c.target || c.note || c.role ? 13 : 13) + 2;
              tallest = Math.max(tallest, h);
              expect(n, `${st.code} key ${key}: ${c.chord} wraps to ${n} lines`).toBeLessThanOrEqual(2);
              expect(Math.max(44, h), `${st.code} key ${key}: ${c.chord} is ${Math.round(h)} px tall`).toBeLessThanOrEqual(ROW_MAX);
            }
          }
        }
      }
    }
    expect(charts).toBeGreaterThan(300);
    expect(multi).toBeGreaterThan(300); // the sweep does reach bars of two and three chords (6f, the ii-V bars, ...)
    expect(tallest).toBeLessThanOrEqual(ROW_MAX);
  });

  it('the stage 6f bar from the owner report (Cmaj7 Am7♭5 D7 in C): three chords fit in two lines at the floor, none cut', () => {
    expect(lines(['Cmaj7', 'Am7b5', 'D7'], FLOOR_FS, 5)).toBeLessThanOrEqual(2);
    // the same bar at the old 14 px would need more than the 66 px cell for one line
    expect(widthOf('Cmaj7', 14) + widthOf('Am7b5', 14) + widthOf('D7', 14)).toBeGreaterThan(CELL);
  });
});
