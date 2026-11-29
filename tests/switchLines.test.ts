// SPEC-SCALE-SWITCHING §3.1–§3.2: the continuation rules. next (strictly beyond, a shared note never repeated, edge
// turns, the look-ahead turn and its edge flag, the longer run when both sides are short, 3-semitone steps, SW2's fixed
// directions) and nearest (p excluded, the bounds, the range clause, the tie).
import { describe, expect, it } from 'vitest';
import { genSwitch } from '../src/engine/drills/generate';
import { drawTable, inRange, majorPcs, nearest, next, run, switchLine, type Dir, type Seg } from '../src/engine/drills/switchLines';
import type { DrillSpec, FamilyId } from '../src/engine/drills/types';

const C = majorPcs(0);
const G = majorPcs(7);
const seg = (pcs: number[], notes: number, dir?: Dir): Seg => (dir ? { pcs, spell: {}, notes, dir } : { pcs, spell: {}, notes });

describe('next (§3.1)', () => {
  it('takes the next note of the new scale strictly beyond the last one', () => {
    // C major up to F4 (65); G major has no F: the next G-major pitch above is F♯4
    expect(next(65, 1, G, 60, 84)).toEqual({ q: 66, d: 1, edge: false });
    expect(next(77, -1, G, 60, 84)).toEqual({ q: 76, d: -1, edge: false });
    // going down from F4 only 3 G-major notes are left below: the look-ahead turns the line up
    expect(next(65, -1, G, 60, 84)).toEqual({ q: 66, d: 1, edge: true });
  });
  it('never repeats a note shared by both scales', () => {
    // G4 (67) is in C and in G: the line goes on to A4, never G4 again
    expect(next(67, 1, G, 60, 84).q).toBe(69);
    for (let p = 60; p <= 84; p++)
      if (C.includes(p % 12) && G.includes(p % 12)) {
        const r = next(p, 1, G, 60, 84);
        expect(r.q).not.toBe(p);
        expect(r.d === 1 ? r.q > p : r.q < p).toBe(true);
      }
  });
  it('the look-ahead turn: fewer than |S| notes left before the edge turns the line at the switch, and sets edge', () => {
    // from B5 (83) going up in [60, 84]: only C6 is left above, 13 G-major notes below
    expect(run(83, 1, G, 7, 60, 84)).toEqual([84]);
    expect(next(83, 1, G, 60, 84)).toEqual({ q: 81, d: -1, edge: true });
    expect(next(79, 1, C, 60, 84)).toEqual({ q: 77, d: -1, edge: true });
    // exactly |S| notes left: no turn
    expect(run(71, 1, C, 7, 60, 84).length).toBe(7);
    expect(next(71, 1, C, 60, 84)).toEqual({ q: 72, d: 1, edge: false });
  });
  it('when both sides are short (a small window), it goes toward the longer run', () => {
    // a window of 11 notes of C major, p in the middle: 5 notes above, 5 below → stays; 4 above, 6 below → turns
    const lo = 60;
    const hi = 77; // C4 … F5 = 11 notes
    expect(inRange(C, lo, hi).length).toBe(11);
    expect(next(67, 1, C, lo, hi)).toEqual({ q: 69, d: 1, edge: false }); // 6 above, 4 below
    expect(next(69, 1, C, lo, hi)).toEqual({ q: 71, d: 1, edge: false }); // 5 above, 5 below: a tie keeps the direction
    expect(next(71, 1, C, lo, hi)).toEqual({ q: 69, d: -1, edge: true }); // 4 above, 6 below: toward the longer run
    expect(next(65, -1, C, lo, hi)).toEqual({ q: 67, d: 1, edge: true }); // below: E D C = 3, above: 7 ≥ |S|
  });
  it('a 3-semitone step of the scale is a step (harmonic minor ♭6–7)', () => {
    const am = [9, 11, 0, 2, 4, 5, 8]; // A harmonic minor
    const line = switchLine([seg(am, 8)], { pitch: 65, dir: 1 }, () => [57, 81], 'next');
    expect(line.map((n) => n.pitch)).toEqual([65, 68, 69, 71, 72, 74, 76, 77]);
  });
  it('inside a segment the line turns at the edge, playing the edge note once', () => {
    const line = switchLine([seg(C, 6)], { pitch: 79, dir: 1 }, () => [60, 84], 'next');
    expect(line.map((n) => n.pitch)).toEqual([79, 81, 83, 84, 83, 81]);
    expect(line.map((n) => n.dir)).toEqual([1, 1, 1, 1, -1, -1]);
  });
  it('a switch line marks the bar note of each segment and the edge only where the line turned at the switch', () => {
    const line = switchLine([seg(C, 8), seg(G, 8)], { pitch: 72, dir: 1 }, () => [60, 84], 'next');
    // C D E F G A B C from C5 reaches C6 (84) and turns at the edge inside segment 0; the switch continues downward
    expect(line.slice(0, 8).map((n) => n.pitch)).toEqual([72, 74, 76, 77, 79, 81, 83, 84]);
    const bar = line[8];
    expect(bar.bar).toBe(true);
    expect(bar.edge).toBe(true);
    expect(bar.pitch).toBe(83);
    expect(line.filter((n) => n.bar).length).toBe(1);
  });
});

describe('SW2 fixed directions (§3.1 SW2 row)', () => {
  const FAM = 'k-switch' as FamilyId;
  it('every segment is monotonic in its written direction, for every allowed start (12 keys × 16 draws × R / L / HT)', () => {
    for (let key = 0; key < 12; key++)
      for (let v = 0; v < 16; v++)
        for (const hands of ['R', 'L', 'RL'] as const) {
          const d = genSwitch({ family: FAM, kind: 'sw-updown', key, hands, vary: v } as DrillSpec);
          const e = drawTable(d.spec)![v];
          for (const h of hands === 'RL' ? (['R', 'L'] as const) : ([hands] as const)) {
            const ps = d.notes.filter((n) => n.hand === h).map((n) => n.pitch);
            expect(ps.length).toBe(64);
            for (let s = 0; s < 8; s++) {
              const dir = s % 2 ? -e.dir : e.dir;
              const xs = ps.slice(s * 8, s * 8 + 8);
              for (let i = 1; i < 8; i++) expect(Math.sign(xs[i] - xs[i - 1])).toBe(dir);
              // the new segment starts on the next pitch of the new key beyond the last note, in the written direction
              if (s > 0) expect(Math.sign(xs[0] - ps[s * 8 - 1])).toBe(dir);
            }
          }
          // a written turn at the bar line is not an edge switch
          expect(d.switches!.some((s) => s.edge)).toBe(false);
        }
  });
  it('dir −1 starts down in the anchor from the mirrored window (degree 3 down from E5 in C)', () => {
    const d = genSwitch({ family: FAM, kind: 'sw-updown', key: 0, hands: 'R', vary: 2 } as DrillSpec);
    expect(drawTable(d.spec)![2]).toEqual({ deg: 3, dir: -1, side: 'up' });
    expect(d.notes.slice(0, 8).map((n) => n.pitch)).toEqual([76, 74, 72, 71, 69, 67, 65, 64]);
    // then up in G major from the next G-major pitch above E4: F♯4
    expect(d.notes[8].pitch).toBe(66);
  });
});

describe('nearest (§3.2, chord-tone rungs)', () => {
  const Q: Record<string, number[]> = {
    maj7: [0, 4, 7, 11],
    m7: [0, 3, 7, 10],
    '7': [0, 4, 7, 10],
    m7b5: [0, 3, 6, 10],
    dim7: [0, 3, 6, 9],
    triad: [0, 4, 7],
    minor: [0, 3, 7],
    '7#5': [0, 4, 8, 10],
    'maj7#5': [0, 4, 8, 11],
    mMaj7: [0, 3, 7, 11],
  };
  const bound = (q: string) => (['maj7', 'm7', '7', 'm7b5', 'dim7'].includes(q) ? 3 : 4);
  it('excludes p itself, and moves at most 3 semitones (7th chords) or 4 (triads, 7♯5, maj7♯5, mMaj7), every root', () => {
    for (const [q, ints] of Object.entries(Q))
      for (let r = 0; r < 12; r++) {
        const S = ints.map((x) => (x + r) % 12);
        // interior p: at least an octave of range on each side
        for (let p = 60; p < 72; p++)
          for (const d of [1, -1] as Dir[]) {
            const n = nearest(p, d, S, 48, 84);
            expect(n.q).not.toBe(p);
            expect(Math.abs(n.q - p)).toBeLessThanOrEqual(bound(q));
            expect(n.d).toBe(n.q > p ? 1 : -1);
          }
      }
  });
  it('Dm7 → G7 from D: D is in G7, so the entry is B or F, a tie at 3 taken in the direction of travel', () => {
    const G7 = [7, 11, 2, 5];
    expect(nearest(62, 1, G7, 48, 84)).toEqual({ q: 65, d: 1 });
    expect(nearest(62, -1, G7, 48, 84)).toEqual({ q: 59, d: -1 });
  });
  it('takes the nearest tone inside the range when the nearest one lies outside it', () => {
    // from C5 (72) with range top 72: E5 would be nearest-up, but only tones ≤ 72 count
    expect(nearest(72, 1, [0, 4, 7], 48, 72)).toEqual({ q: 67, d: -1 });
    expect(nearest(60, -1, [0, 4, 7], 60, 84)).toEqual({ q: 64, d: 1 });
  });
  it('after the entry the line goes on through the chord tones in the entry direction', () => {
    const line = switchLine([seg([0, 4, 7, 11], 4), seg([7, 11, 2, 5], 4)], { pitch: 60, dir: 1 }, () => [48, 84], 'nearest');
    expect(line.map((n) => n.pitch)).toEqual([60, 64, 67, 71, 74, 77, 79, 83]);
    expect(line[4].bar).toBe(true);
  });
});
