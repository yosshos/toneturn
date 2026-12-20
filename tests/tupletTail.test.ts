// Owner 2026-12-20 ("C major triad on every degree", k-sharm hl-ta): from the last beat the staff fell back to 16ths with
// rests, because the last triplet note rings a beat and a tuplet span would not hold a note that rings past it. A note that
// starts in a span's last part and rings on is now that part at the tuplet value, the ring a tie after the span (layout.ts).
// The sweep: no catalogue item at key C draws an onset off the 16th grid outside a tuplet — but for the causes listed here.
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { layoutPiece, type LayoutEv } from '../src/engine/piece/layout';
import type { Piece } from '../src/engine/piece/score';

const T = 1 / 3;
const bar4 = { number: '1', start: 0, beats: 4, sig: [4, 4] as [number, number] };
const piece = (notes: { midi: number; start: number; dur: number }[]): Piece => ({ title: '', source: 'midi', fifths: 0, bars: [bar4], notes: notes.map((n) => ({ ...n, bar: 0, hand: 'R' as const })) });
const evs = (p: Piece): LayoutEv[] => layoutPiece(p)[0].hands.R;

describe('a triplet whose last note rings past it: the note stays a triplet, the ring is a tie', () => {
  it('three 8th triplets, the last note held a beat: all three in the tuplet, tied into a quarter', () => {
    const e = evs(piece([{ midi: 60, start: 0, dur: T }, { midi: 64, start: T, dur: T }, { midi: 67, start: 2 * T, dur: 1 }]));
    const t = e.filter((x) => x.tup);
    expect(t.map((x) => x.midis[0])).toEqual([60, 64, 67]);
    expect(t.every((x) => x.dur === 0.5)).toBe(true);
    expect(t[2].tie).toBe(true);
    const after = e.find((x) => !x.tup && x.midis.includes(67))!;
    expect(after.at).toBe(1);
    expect(after.dur).toBe(1);
    expect(after.cont).toBe(true);
    // no 16th anywhere
    expect(e.some((x) => x.dur === 0.25 && x.midis.length)).toBe(false);
  });
  it('a note that merely ends where the next one starts is not a ring: a triplet 8th then a plain 8th stays as before', () => {
    const e = evs(piece([{ midi: 60, start: 0, dur: T }, { midi: 62, start: T, dur: T }, { midi: 64, start: 2 * T, dur: T }, { midi: 65, start: 1, dur: 0.5 }, { midi: 67, start: 1.5, dur: 0.5 }]));
    expect(e.filter((x) => x.tup).map((x) => x.midis[0])).toEqual([60, 62, 64]);
    expect(e.filter((x) => !x.tup && x.midis.length).map((x) => x.midis[0])).toEqual([65, 67]);
    expect(e.some((x) => x.cont)).toBe(false);
  });
  it('a note held in from the bar before and ending on a part of a quarter-note triplet is its first part', () => {
    const p: Piece = { title: '', source: 'midi', fifths: 0, bars: [bar4, { number: '2', start: 4, beats: 4, sig: [4, 4] }], notes: [{ midi: 72, start: 0, dur: 4 + 2 * T, bar: 0, hand: 'R' }, { midi: 71, start: 4 + 2 * T, dur: 2 * T, bar: 1, hand: 'R' }, { midi: 69, start: 4 + 4 * T, dur: 2 * T, bar: 1, hand: 'R' }, { midi: 67, start: 6, dur: 2, bar: 1, hand: 'R' }] };
    const e = layoutPiece(p)[1].hands.R;
    const t = e.filter((x) => x.tup);
    expect(t.length).toBe(3);
    expect(t[0].cont).toBe(true);
    expect(t[0].midis).toEqual([72]);
    expect(t.map((x) => x.midis[0])).toEqual([72, 71, 69]);
  });
});

describe('the catalogue at key C: nothing off the 16th grid is drawn outside a tuplet', () => {
  /** What the layout cannot write, by cause: 32nd notes (its grid is the 16th; an ornament's own notes are drawn as the sign),
   *  a held note under a triplet figure in the same hand (one voice), straight 8ths displaced by a triplet quarter. */
  const KNOWN = new Set([
    'k-tune:tn-melcomp:0:RL:op560', // a whole note held under a quarter-note triplet figure, one voice
    'k-tune:tn-rhmel:0:RL:op560',
    'k-tune:em-pivot:0:RL:op320', // 8ths starting a triplet quarter late (2/3 beat): no tuplet span holds them
  ]);
  const grid = (x: number, per: number) => Math.abs(x * per - Math.round(x * per)) < 1e-3;
  it('every item', () => {
    const seen = new Set<string>();
    const bad: string[] = [];
    for (const f of catalog())
      for (const l of f.levels)
        for (const s of l.specs) {
          let d;
          try {
            d = generate({ ...s, key: 0 } as never);
          } catch {
            continue;
          }
          if (seen.has(d.itemId)) continue;
          seen.add(d.itemId);
          const { piece: p } = drillPiece(d);
          const drawn = new Set<number>();
          layoutPiece(p).forEach((b) => {
            for (const hs of [b.hands.R, b.hands.L, ...(b.hands2 ? [b.hands2.R ?? [], b.hands2.L ?? []] : [])]) for (const e of hs) if (e.tup || e.orn) e.refs.forEach((r) => drawn.add(r));
          });
          // (a 32nd-grid onset is the layout's resolution, not a tuplet: those are written by the item as ornaments)
          if (p.notes.some((n, i) => !grid(n.start, 4) && !grid(n.start, 8) && !drawn.has(i))) bad.push(d.itemId);
        }
    expect(seen.size).toBeGreaterThan(1000);
    expect(bad.filter((x) => !KNOWN.has(x)), 'items drawn with an onset off the 16th grid outside a tuplet').toEqual([]);
    // the known list stays honest: each is still a known cause (it fails here until it is fixed, then leaves the list)
    for (const k of KNOWN) expect(bad, k).toContain(k);
  });
  it('the owner\'s item: C major triads on every degree, both hands, end in a tied triplet', () => {
    const d = generate({ family: 'k-sharm', kind: 'hl-ta', hands: 'RL', option: 0, key: 0 } as never);
    const { piece: p } = drillPiece(d);
    const bars = layoutPiece(p);
    for (const h of ['R', 'L'] as const) {
      const last = bars[bars.length - 1].hands[h];
      const t = last.filter((x) => x.tup);
      expect(t.length).toBe(3);
      expect(t[2].tie).toBe(true);
      expect(last.some((x) => x.dur < 0.5 && x.midis.length && !x.tup)).toBe(false);
    }
  });
});
