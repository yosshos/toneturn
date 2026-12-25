// Played review 2026-12-24: "hit only the ands" was written as an eighth rest, a dotted 16th and a 32nd rest, because the drill asks for
// 0.4 of a beat and the page engraved that length to the letter. The page writes an eighth; the drill's own length is what is graded.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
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
});
