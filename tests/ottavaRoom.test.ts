// Owner 2026-12-20 (Czerny Op. 599 No. 89, bars 10 and 13): the 8va line was cut off at the drawing's top in the first
// system and floated between two systems in the next, so the written notes did not tell what to play. Every octave-shift
// line now gets the room it needs, per system: above its notes it clears the system before (or the drawing's top), below
// them the next system (or the drawing's bottom). The same layout for every piece with a line (ScoreView, ottRoomOf).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ottRoomOf } from '../src/ui/ScoreView';
import { layoutPiece } from '../src/engine/piece/layout';
import { libraryItem, loadLibraryPiece } from '../src/content/classicalLibrary';

const SYS = 230; // a grand-staff system's step (its staves end 200 below its top)
const topOf = (li: number) => 10 + li * SYS;

describe('ottRoomOf: the room an octave-shift line needs', () => {
  it('a line that fits where it is drawn needs no room', () => {
    expect(ottRoomOf([{ li: 0, top: 4, bottom: 30 }], 2, true, topOf, 2 * SYS + 20)).toBeNull();
    // the second system's line sits in the gap under the first system's bass staff (ends 210 + 8)
    expect(ottRoomOf([{ li: 1, top: topOf(1) - 12, bottom: topOf(1) + 6 }], 2, true, topOf, 2 * SYS + 20)).toBeNull();
  });
  it('a line cut off at the drawing top: the first system gets the missing room', () => {
    const r = ottRoomOf([{ li: 0, top: -9.4, bottom: 18 }], 2, true, topOf, 2 * SYS + 20)!;
    expect(r.above[0]).toBe(12); // up to the 2 units of margin
    expect(r.above[1]).toBe(0);
    expect(r.below).toBe(0);
  });
  it('a line laid over the system before: the system it belongs to moves down by the overlap', () => {
    // system 1 starts at 240, the system before ends its bass staff at 210 + 8 = 218; the line reaches up to 205
    const r = ottRoomOf([{ li: 1, top: 205, bottom: 230 }], 2, true, topOf, 2 * SYS + 20)!;
    expect(r.above).toEqual([0, 13]);
  });
  it('a line under its notes (8vb): clear of the next system, or of the drawing bottom for the last one', () => {
    const mid = ottRoomOf([{ li: 0, top: 150, bottom: topOf(1) - 2 }], 2, true, topOf, 2 * SYS + 20)!;
    expect(mid.above).toEqual([0, 4]); // the next system must start 4 lower
    const last = ottRoomOf([{ li: 1, top: 300, bottom: 2 * SYS + 30 }], 2, true, topOf, 2 * SYS + 20)!;
    expect(last.below).toBe(12);
  });
  it('one staff (no grand staff): the system before ends 100 below its top', () => {
    const one = (li: number) => 10 + li * 130;
    expect(ottRoomOf([{ li: 1, top: 100, bottom: 120 }], 2, false, one, 2 * 130 + 20)!.above[1]).toBe(Math.ceil(one(0) + 100 + 8 - 100));
  });
});

describe('ScoreView draws the lines with their room', () => {
  const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
  it('measures the lines on a first drawing and draws again with the room; no fixed headroom is left beside it', () => {
    expect(sv).toContain('ottRoomOf(ottDrawn,');
    expect(sv).toContain('ottRoom: need');
    expect(sv).not.toContain('ottTop');
  });
  it('a line that goes on into the next system is cut there and written "(8va)" where it goes on; one that ends keeps its hook', () => {
    expect(sv).toContain('goesOn(h, r.ott)');
    expect(sv).toContain("runsOn ? (big ? '(15' : '(8')");
    expect(sv).toContain('!r.cut, runsOn');
  });
  it('the follow scroll keeps the line in view (it reaches over its system like an ornament sign)', () => {
    expect(sv).toContain('placeSigns(svg, ornSigns, geo, ottDrawn.map(');
  });
});

describe('Czerny Op. 599 No. 89 (the edition IMSLP 856415): the lines of bars 10-12 and 13-16', () => {
  const sounding = (bar: Array<{ midis: number[]; ott?: number }>) => bar.filter((e) => e.midis.length);
  it('bar 9 is plain; the 8va starts at bar 10, runs on through bar 13 (the next system) and stops after the last note of bar 16', async () => {
    const p = await loadLibraryPiece(libraryItem('czerny-599-89')!);
    const bars = layoutPiece(p);
    // the played order is bars 1-8, 1-8, 9-16, 9-16: the printed bar n of the second strain is index 8 + n - 1 + 8
    const at = (n: number) => bars[15 + n]; // first pass of the second strain
    expect(at(9).number).toBe('9'); // sanity: the printed bar 9
    expect(sounding(at(9).hands.R).every((e) => !e.ott)).toBe(true);
    for (const n of [10, 11, 12, 13, 14, 15]) expect(sounding(at(n).hands.R).every((e) => e.ott === 12), `bar ${n}`).toBe(true);
    expect(sounding(at(16).hands.R).every((e) => e.ott === 12)).toBe(true);
    // the left hand has no line
    for (let n = 9; n <= 16; n++) expect(sounding(at(n).hands.L).every((e) => !e.ott)).toBe(true);
  });
  it('bar 10 sounds E6..D7 and is written an octave lower; bar 13 sounds D5..D6 and is written D4..D5 under the continued line', async () => {
    const p = await loadLibraryPiece(libraryItem('czerny-599-89')!);
    const bars = layoutPiece(p);
    const written = (n: number) => sounding(bars[15 + n].hands.R).map((e) => e.midis[0] - (e.ott ?? 0));
    const sound = (n: number) => sounding(bars[15 + n].hands.R).map((e) => e.midis[0]);
    expect(sound(10)).toEqual([88, 90, 91, 93, 95, 96, 98, 95]); // E6 F#6 G6 A6 B6 C7 D7 B6
    expect(written(10)).toEqual([76, 78, 79, 81, 83, 84, 86, 83]); // E5 F#5 G5 A5 B5 C6 D6 B5
    expect(sound(13)).toEqual([74, 76, 78, 79, 81, 83, 84, 86]); // D5 .. D6, as bar 9
    expect(sound(13)).toEqual(sound(9));
    expect(written(13)).toEqual([62, 64, 66, 67, 69, 71, 72, 74]); // D4 .. D5, printed under "(8)"
  });
  it('the shared layout carries the line to the drawn event of every library piece that has one (10 files)', async () => {
    const ids = ['burgmuller-100-21', 'czerny-599-29', 'czerny-599-89', 'czerny-599-91', 'czerny-599-94', 'czerny-599-96', 'czerny-849-08', 'czerny-849-14', 'czerny-849-16', 'czerny-849-21'];
    const withLine = readFileSync('src/content/library/czerny-599-89.musicxml', 'utf8').includes('octave-shift');
    expect(withLine).toBe(true);
    for (const id of ids) {
      const p = await loadLibraryPiece(libraryItem(id)!);
      expect(p.notes.some((n) => n.ott), id).toBe(true);
      const bars = layoutPiece(p);
      expect(bars.some((b) => [...b.hands.R, ...b.hands.L].some((e) => e.ott)), id).toBe(true);
    }
  });
});
