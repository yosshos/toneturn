// A dominant on its way to a minor chord is voiced with its ♭9 and ♭13, and another version of a tension counts as it (reviewer 3,
// 2026-12-25: A7 after Em7♭5 in Stella, played G B♭ C♯ F, was refused with "B missing", and the page printed the natural 9 and 13; owner
// rule 2026-12-08). The grade only loosens: the 3rd and the 7th have no other version.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { analyzeTake } from '../src/engine/drills/analyze';
import { chartKind } from '../src/engine/drills/chartDrills';
import { cachedDrill } from '../src/engine/drills/plan';
import { takeSpots } from '../src/engine/drills/takeSpots';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { heardSet, sameTension, toMinor, vchord } from '../src/engine/voicing';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const comp = (ref: string, voicing: 'rootless' | 'shell' | 'drop2' | 'two-hand' = 'rootless', key = 0): Drill => cachedDrill({ family: 'voicings', kind: chartKind(ref, voicing, 'whole'), hands: 'L', key } as never);
const txt = (chart: string) => `txt:${encodeURIComponent(`t\n${chart}`)}`;
const rel = (d: Drill, beat: number, root: number): number[] => d.notes.filter((n) => n.beat === beat).map((n) => mod12(n.pitch - root)).sort((a, b) => a - b);
/** The take as written, with the pitches of one chord changed: interval above its root → interval played. */
const play = (d: Drill, beat: number, root: number, to: Record<number, number>): PlayedNote[] =>
  d.notes.map((n) => {
    const x = mod12(n.pitch - root);
    const on = (n.beat * 60000) / 60 + 10;
    return { pitch: n.beat === beat && to[x] !== undefined ? n.pitch + to[x] - x : n.pitch, on, off: on + 900 * n.dur, vel: 70 };
  });
const read = (d: Drill, p: PlayedNote[]) => {
  const m = analyzeTake(d, 60, p);
  return { wrong: m.wrong, missing: m.missing, spots: takeSpots(d, m, p, 60).spots.filter((s) => ['wrong', 'missing', 'extra'].includes(s.kind)).length };
};
const FINE = { wrong: 0, missing: 0, spots: 0 };

describe('what is printed', () => {
  it('A7 after Em7♭5 in Stella: ♭9 and ♭13; F7 on its way to B♭ keeps 9 and 13', () => {
    const d = comp('std:stella');
    const i = d.chart!.findIndex((b) => /^A7$/.test(b));
    expect(d.chart!.slice(i - 1, i + 2).join(' ')).toMatch(/^Em7(b5|♭5) A7 Cm7$/);
    expect(rel(d, 4 * i, 9)).toEqual([1, 4, 8, 10]);
    expect(rel(d, 4 * d.chart!.findIndex((b) => b === 'F7'), 5)).toEqual([2, 4, 9, 10]);
  });
  it('by where it goes too, and never over what the symbol says, nor in a voicing without tensions', () => {
    expect(rel(comp(txt('A7 | Dm7 | G7 | Cmaj7')), 0, 9)).toEqual([1, 4, 8, 10]);
    expect(rel(comp(txt('A7 | Dm7 | G7 | Cmaj7')), 8, 7)).toEqual([2, 4, 9, 10]);
    expect(rel(comp(txt('A13 | Dm7 | G7 | Cmaj7')), 0, 9)).toEqual([2, 4, 9, 10]);
    expect(rel(comp(txt('A7 | Dm7 | G7 | Cmaj7'), 'drop2'), 0, 9)).toEqual([0, 4, 7, 10]);
    expect(toMinor(vchord(9, [0, 4, 7, 10]), { prev: vchord(4, [0, 3, 6, 10]) })).toBe(true);
  });
});

describe('what counts', () => {
  const d = comp(txt('Dm7 | G7 | Cmaj7 | Cmaj7'));
  it('♭9 or ♯9 for the 9th, ♭13 for the 13th, the natural for the altered', () => {
    expect(rel(d, 4, 7)).toEqual([2, 4, 9, 10]);
    for (const to of [{}, { 2: 1 }, { 2: 3 }, { 9: 8 }, { 2: 1, 9: 8 }] as Record<number, number>[]) expect(read(d, play(d, 4, 7, to)), JSON.stringify(to)).toEqual(FINE);
    const m = comp(txt('Em7♭5 | A7 | Dm7 | Dm7'));
    for (const to of [{}, { 1: 2 }, { 8: 9 }, { 1: 2, 8: 9 }] as Record<number, number>[]) expect(read(m, play(m, 4, 9, to)), JSON.stringify(to)).toEqual(FINE);
  });
  it('a wrong 3rd or 7th is still wrong, a tension of its own symbol too, and so is a missing one', () => {
    for (const to of [{ 4: 3 }, { 10: 11 }, { 4: 5 }] as Record<number, number>[]) expect(read(d, play(d, 4, 7, to)).wrong + read(d, play(d, 4, 7, to)).missing, JSON.stringify(to)).toBeGreaterThan(0);
    const g13 = comp(txt('Dm7 | G13 | Cmaj7 | Cmaj7'));
    expect(read(g13, play(g13, 4, 7, { 9: 8 }))).not.toEqual(FINE);
    const left = play(d, 4, 7, {}).filter((_, i) => !(d.notes[i].beat === 4 && mod12(d.notes[i].pitch - 7) === 2));
    expect(read(d, left).missing).toBe(1);
    expect(sameTension(vchord(7, [0, 4, 7, 10]), 11, {})).toEqual([]);
    // a tension the set does not ask for (the level's colour limit took it out) has no other version either
    expect(heardSet({ required: [11, 5, 2], allowed: [7, 11, 2, 5], or: [[9, [8, 10]]] }, [59, 65, 68, 74]).allowed).not.toContain(8);
  });
});
