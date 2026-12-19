// Owner 2026-12-18: the steps played from chord symbols (mock-from-symbols.html, mock-voicing-marks.html + the
// Extensions switch). The per-chord marks come from the engine's verdicts; the names from its extension reader.
import { describe, expect, it } from 'vitest';
import { chordMarkOf, CHORD_MARKS, type JudgedNote } from '../src/engine/voicing';
import { freeCompCheck } from '../src/engine/soloPiano';
import { type TChord } from '../src/engine/voicing/build';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec, ItemState } from '../src/engine/drills/types';
import { HARMONY_STEPS, TAB_GLYPH, isFromSymbols, showNotesDefault, symbolCells, voicingClassOf } from '../src/engine/drills/symbolsView';
import { STEP_SUB } from '../src/engine/subAreas';

const n = (pitch: number, cls: JudgedNote['cls'], wrong = false): JudgedNote => ({ pitch, cls, wrong });

describe('per-chord marks per verdict class', () => {
  it('one class per chord, the strongest fault first', () => {
    expect(chordMarkOf([n(60, 'chord'), n(62, 'available')], true)).toBe('ok');
    expect(chordMarkOf([n(60, 'chord'), n(61, 'altered')], true)).toBe('col');
    expect(chordMarkOf([n(65, 'avoid', true), n(70, 'outside', true)], true)).toBe('avoid');
    expect(chordMarkOf([n(61, 'outside', true)], true)).toBe('out');
    expect(chordMarkOf([n(60, 'chord')], false)).toBe('miss');
    expect(chordMarkOf([n(62, 'contradiction', true), n(65, 'avoid', true)], false)).toBe('clash');
    // every class has its glyph (the legend draws the same)
    for (const c of CHORD_MARKS) expect(TAB_GLYPH[c]).toBeTruthy();
    expect(TAB_GLYPH.no).toBe('✕');
  });

  it('a free take: clean with a re-voicing, altered colour, an avoid note (freeCompCheck marks)', () => {
    const cs: TChord[] = [
      { beat: 0, beats: 4, root: 2, q: 'm7' },
      { beat: 4, beats: 4, root: 7, q: '7' },
      { beat: 8, beats: 4, root: 0, q: 'maj7' },
    ];
    const hits = [
      { beat: 0, pcs: [53, 57, 60, 64] }, // Dm9
      { beat: 2, pcs: [48, 52, 53, 57] }, // re-voiced
      { beat: 4, pcs: [53, 56, 59, 63] }, // G7 ♭9 ♭13
      { beat: 8, pcs: [52, 55, 59, 62] },
      { beat: 10, pcs: [59, 62, 64, 65] }, // F over Cmaj7
    ];
    const r = freeCompCheck(hits, cs, 3);
    expect(r.marks.spans).toEqual(['ok', 'col', 'avoid']);
    expect(r.marks.hits[1].revoice).toBe(true);
    expect(r.marks.hits[2].notes.filter((x) => x.mark === 'col').length).toBeGreaterThan(0);
    expect(r.marks.hits[4].notes.find((x) => x.pitch === 65)?.mark).toBe('bad');
  });
});

describe('steps from chord symbols', () => {
  const spec = (family: string, kind: string, option = 0): DrillSpec => ({ family, kind, key: 0, hands: 'L', option } as unknown as DrillSpec);
  it('free comping and the Charleston comping are from symbols; their class is rootless', () => {
    const free = generate(spec('k-comp', 'cp-free'));
    expect(isFromSymbols(free)).toBe(true);
    expect(voicingClassOf(free)).toBe('rootless');
  });
  it('the Show notes default: on until the rootless Harmony step is clean (free role); a written role keeps it on', () => {
    const free = generate(spec('k-comp', 'cp-free'));
    expect(showNotesDefault(free, {})).toBe(true);
    const items = { x: { itemId: 'voicings:rootless:0:L:op0', cleanBpm: 80 } as unknown as ItemState };
    expect(showNotesDefault(free, items)).toBe(false);
    const written = { ...free, goal: { ...free.goal, freeComp: undefined } };
    expect(showNotesDefault(written, items)).toBe(true);
  });
  it('each Harmony step of the default is a written Harmony step', () => {
    for (const ids of Object.values(HARMONY_STEPS)) for (const id of ids) expect(['build', 'connect'], id).toContain(STEP_SUB[id]);
  });
  it('the chart names: off = as written, on = the model voicing (rootless → 9 / 13)', () => {
    const free = generate(spec('k-comp', 'cp-free'));
    const off = symbolCells(free, null, false).map((c) => c.chord).join(' ');
    const on = symbolCells(free, null, true).map((c) => c.chord).join(' ');
    expect(off).toContain('Dm7');
    expect(on).toMatch(/Dm9/);
    expect(on).toMatch(/G13/);
    // the app's rootless voicing of a major 7th holds the 6th (E A B D: 3 13 7 9, soloPiano rootless), so it reads Cmaj13;
    // with the 5th (E G B D) it reads Cmaj9 (tests/voicing/names.test.ts)
    expect(on).toMatch(/Cmaj13/);
  });
});
