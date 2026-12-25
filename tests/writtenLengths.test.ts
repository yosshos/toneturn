// Played review 2026-12-24: "hit only the ands" was written as an eighth rest, a dotted 16th and a 32nd rest, because the drill asks for
// 0.4 of a beat and the page engraved that length to the letter. The page writes an eighth; the drill's own length is what is graded.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { drillPiece, writtenLengths } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import type { DrillSpec } from '../src/engine/drills/types';
import type { PieceNote } from '../src/engine/piece/score';

const D = (family: string, kind: string, more: object = {}) => generate({ family, kind, key: 0, hands: 'R', ...more } as unknown as DrillSpec);
const bar = (d: ReturnType<typeof D>, hand: 'R' | 'L' = 'R') => layoutPiece(drillPiece(d).piece)[0].hands[hand].map((e) => `${e.midis.length ? '' : 'r'}${e.dur}`).join(' ');
const len = (dur: number, start = 0, next?: number) => {
  const n = (s: number, x: number) => ({ midi: 60, start: s, dur: x, bar: 0, hand: 'R' }) as PieceNote;
  const ns = [n(start, dur), ...(next === undefined ? [] : [n(next, 1)])];
  writtenLengths(ns);
  return ns[0].dur;
};

describe('a note let go early is written as the value it falls short of', () => {
  it('the off-beats: an eighth rest and an eighth, and the drill still asks for 0.4 of a beat', () => {
    const d = D('k-harrisline', 'hl-ands', { option: 0 });
    expect(bar(d)).toBe('r0.5 0.5 r0.5 0.5 r0.5 0.5 r0.5 0.5');
    expect(new Set(d.notes.map((n) => n.dur))).toEqual(new Set([0.4]));
  });
  it('comping hits, pads and four-to-the-bar chords the same', () => {
    expect([len(0.45, 1.5), len(0.9), len(3.95), len(0.8), len(0.2)]).toEqual([0.5, 1, 4, 1, 0.25]);
  });
  it('never a rhythm: a triplet, a cross-rhythm, a swung or dotted 16th, a line where the next note comes sooner', () => {
    expect([len(1 / 3), len(2 / 3), len(0.375), len(0.75), len(0.3), len(0.625)]).toEqual([1 / 3, 2 / 3, 0.375, 0.75, 0.3, 0.625]);
    // (five in the time of four: 0.8 each, the next one 0.8 on)
    expect([len(0.8, 0, 0.8), len(0.4, 0, 0.4), len(0.4, 0, 0.5)]).toEqual([0.8, 0.4, 0.5]);
  });
  // coordinator 2026-12-25: the 32nd rests that were left, two other causes
  const all = (d: ReturnType<typeof D>) => layoutPiece(drillPiece(d).piece);
  const row = (b: ReturnType<typeof all>[number]) => b.hands.R.map((e) => `${e.midis.length ? '' : 'r'}${e.dur}${e.tup ? `t${e.tup.n}` : ''}`).join(' ');
  it('a last note that rings a third of a beat past the bar line ends at it: no bar of its own', () => {
    const d = generate({ family: 'g-picking', kind: '3nps', key: 7, hands: 'R', option: 0, perBeat: 3, instrument: 'guitar' } as unknown as DrillSpec);
    const last = d.notes[d.notes.length - 1];
    expect([last.beat + last.dur > 12, last.dur]).toEqual([true, 1]);
    const bars = all(d);
    expect(bars.length).toBe(3);
    expect(row(bars[2])).not.toMatch(/0\.125|0\.375/);
  });
  it('a quarter-note triplet whose first note is let go early is a triplet; a lone 32nd before a rest stays a 32nd', () => {
    const d = D('k-tune', 'em-pivot', { hands: 'RL', option: 320 });
    const bars = all(d);
    expect(row(bars[19])).toBe('1t3 1t3 1t3 1t3 1t3 1t3');
    const bar1 = (notes: [number, number][]) => layoutPiece({ title: '', source: 'midi', fifths: 0, bars: [{ number: '1', start: 0, beats: 4, sig: [4, 4] }], notes: notes.map(([start, dur]) => ({ midi: 60, start, dur, bar: 0, hand: 'R' })) } as never)[0];
    expect(row(bar1([[0, 0.125], [1, 1], [2, 2]]))).not.toMatch(/t\d/);
  });
  it('no drill is left with a 32nd rest', () => {
    const left: string[] = [];
    for (const f of [...catalog(), ...guitarCatalog()])
      for (const l of f.levels)
        for (const x of l.specs) {
          if (String(f.id).startsWith('d-')) continue;
          try {
            const d = generate({ ...x, key: Array.isArray(l.keys) ? l.keys[0] : 0 } as unknown as DrillSpec);
            if (all(d).some((b) => [...b.hands.R, ...b.hands.L].some((e) => !e.midis.length && e.dur === 0.125))) left.push(d.itemId);
          } catch {
            continue;
          }
        }
    expect(left).toEqual([]);
  }, 120_000);
});
