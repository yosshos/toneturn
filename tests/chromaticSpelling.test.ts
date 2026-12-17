// Owner 2026-12-18: the chromatic scale is written with sharps going up and flats coming down (each hand by its own
// direction; contrary motion spells each hand its own way).
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import type { Drill } from '../src/engine/drills/types';

const chrom = (o: Partial<Drill['spec']>) => generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', scale: 'chromatic', octaves: 1, ...o } as Drill['spec']);
const BLACK = new Set([1, 3, 6, 8, 10]);

function check(d: Drill) {
  for (const h of ['R', 'L'] as const) {
    const xs = d.notes.filter((n) => n.hand === h).sort((a, b) => a.beat - b.beat);
    xs.forEach((n, i) => {
      if (!BLACK.has(((n.pitch % 12) + 12) % 12)) return;
      const up = i > 0 ? n.pitch > xs[i - 1].pitch : xs[i + 1].pitch > n.pitch;
      expect(n.spell, `${h} ${i} ${n.pitch}`).toMatch(up ? /♯$/ : /♭$/);
    });
  }
}

describe('chromatic scale spelling', () => {
  it('right hand: sharps up, flats down', () => {
    const d = chrom({});
    check(d);
    expect(d.notes.some((n) => n.spell?.endsWith('♯'))).toBe(true);
    expect(d.notes.some((n) => n.spell?.endsWith('♭'))).toBe(true);
  });
  it('left hand and hands together in contrary motion: each hand by its own direction', () => {
    check(chrom({ hands: 'L' }));
    check(chrom({ hands: 'RL', motion: 'contrary', octaves: 2 }));
  });
});
