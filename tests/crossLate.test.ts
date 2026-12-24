// "Late after the crossing" is said of a pattern, not of chance (reviewer 3, 2026-12-25): it asked for two jumps of 20 ms, which plain
// random timing gave in 4, 17 and 43 % of the takes of a player of 8, 12 and 20 ms. Simulated players: random timing alone, and the same players with the thumb really late.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { analyzeTake } from '../src/engine/drills/analyze';
import { cachedDrill } from '../src/engine/drills/plan';
import type { Drill, PlayedNote } from '../src/engine/drills/types';

const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const afterCross = (d: Drill, i: number): boolean => {
  const n = d.notes[i];
  const p = d.notes.slice(0, i).reverse().find((x) => x.hand === n.hand);
  if (!p || !n.finger || !p.finger) return false;
  const out = n.hand === 'R' ? n.pitch > p.pitch : n.pitch < p.pitch;
  return (n.finger === 1 && (p.finger === 3 || p.finger === 4) && out) || (p.finger === 1 && (n.finger === 3 || n.finger === 4) && !out);
};
const SCALES = [{ hands: 'R', octaves: 2 }, { hands: 'RL', octaves: 2 }, { hands: 'L', octaves: 1 }].map((x) => cachedDrill({ family: 'scales', kind: 'scale', key: 0, ...x } as never));
/** The share of takes that say it, for a player with `sd` ms of random timing whose notes after a crossing are `late` ms late. */
const rate = (sd: number, late: number, takes = 200): number => {
  let said = 0;
  for (let k = 0; k < takes; k++) {
    const d = SCALES[k % SCALES.length];
    const r = rng(7919 * k + sd * 131 + late);
    const bpm = 80;
    const played: PlayedNote[] = d.notes.map((n, i) => {
      const on = (n.beat * 60000) / bpm + sd * gauss(r) + (afterCross(d, i) ? late : 0);
      return { pitch: n.pitch, on, off: on + ((n.dur * 60000) / bpm) * 0.95, vel: 70 };
    });
    if (/Late after the crossing|cross-late/.test(JSON.stringify(analyzeTake(d, bpm, played)))) said++;
  }
  return said / takes;
};

describe('late after the crossing', () => {
  it('random timing alone of 8, 12 or 20 ms is almost never called late', () => {
    const chance = [8, 12, 20].map((sd) => rate(sd, 0));
    console.log(`said by chance at 8, 12, 20 ms: ${chance.map((x) => `${(100 * x).toFixed(1)} %`).join(', ')}`);
    for (const x of chance) expect(x).toBeLessThanOrEqual(0.02);
  });
  it('a thumb that is really late is still found', () => {
    const real = [[8, 30], [12, 40], [20, 60]].map(([sd, late]) => rate(sd, late));
    console.log(`found when real (30 at 8, 40 at 12, 60 at 20 ms): ${real.map((x) => `${(100 * x).toFixed(1)} %`).join(', ')}`);
    for (const x of real) expect(x).toBeGreaterThanOrEqual(0.7);
  });
});
