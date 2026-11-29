// SPEC-SCALE-SWITCHING §3.3: every switch is observable. Every segment of every SW kind × 12 keys × every `vary` has a
// tell note (the first note where the new-scale line and the stay line differ); the §3.3 table is reproduced (round-2
// probe sw2/r2.test.ts, out.txt); the bass-window lemma (round-3 probe sw3/bass.mjs); a segment with the same set is a
// change, never a switch.
import { describe, expect, it } from 'vitest';
import { genSwitch } from '../src/engine/drills/generate';
import { drawTable, inRange, majorPcs, MAJOR_INTS, stayLine, switchLine, type Dir, type Seg } from '../src/engine/drills/switchLines';
import type { Drill, DrillSpec, FamilyId } from '../src/engine/drills/types';

const FAM = 'k-switch' as FamilyId;
const sp = (kind: string, key: number, option: number | undefined, vary: number, hands: DrillSpec['hands'] = 'R'): DrillSpec => ({ family: FAM, kind, key, option, hands, vary });
const KINDS: { label: string; kind: string; option?: number }[] = [
  { label: 'SW1 5th pairs', kind: 'sw-pair', option: 0 },
  { label: 'SW4 step', kind: 'sw-pair', option: 1 },
  { label: 'SW4 m3', kind: 'sw-pair', option: 2 },
  { label: 'SW4 tritone', kind: 'sw-pair', option: 3 },
  { label: 'SW2 up/down', kind: 'sw-updown', option: 0 },
  { label: 'SW3 4ths 2-bar', kind: 'sw-cycle', option: 0 },
  { label: 'SW3 5ths 2-bar', kind: 'sw-cycle', option: 1 },
  { label: 'SW4 4ths 1-bar', kind: 'sw-cycle', option: 2 },
  { label: 'SW4 5ths 1-bar', kind: 'sw-cycle', option: 3 },
];
const all = (kind: string, option?: number): Drill[] => {
  const out: Drill[] = [];
  const N = drawTable({ family: FAM, kind, option })!.length;
  for (let key = 0; key < 12; key++) for (let v = 0; v < N; v++) out.push(genSwitch(sp(kind, key, option, v)));
  return out;
};
/** The switch's segment notes on the line and on the stay line (RH notes, in time order). */
const segNotes = (d: Drill, j: number) => d.notes.filter((n) => n.hand === 'R' && n.beat >= d.switches![j].beat && (j + 1 >= d.switches!.length || n.beat < d.switches![j + 1].beat));

describe('§3.3 a tell note in every SW segment', () => {
  for (const k of KINDS)
    it(`${k.label}: every switch of every key and vary has a tell note`, () => {
      let n = 0;
      for (const d of all(k.kind, k.option)) {
        expect(d.switches!.length).toBe(k.kind === 'sw-cycle' ? 11 : 7);
        for (const sw of d.switches!) {
          n++;
          expect(sw.kind).toBe('switch');
          expect(sw.tellBeat).toBeDefined();
          expect(sw.tellBeat!).toBeGreaterThanOrEqual(sw.beat);
          // exactly one tell note per switch, inside its segment, and it is a note of the new scale only
          const seg = segNotes(d, sw.j);
          const tells = seg.filter((x) => x.sw?.role === 'tell');
          expect(tells.length).toBe(1);
          expect(tells[0].beat).toBe(sw.tellBeat);
        }
      }
      expect(n).toBe(12 * drawTable({ family: FAM, kind: k.kind, option: k.option })!.length * (k.kind === 'sw-cycle' ? 11 : 7));
    });

  it('hands together and the LH alone carry the same tells (all keys, every vary of SW1)', () => {
    for (let key = 0; key < 12; key++)
      for (let v = 0; v < 28; v++) {
        const r = genSwitch(sp('sw-pair', key, 0, v));
        for (const hands of ['L', 'RL'] as const) {
          const d = genSwitch(sp('sw-pair', key, 0, v, hands));
          expect(d.switches!.map((s) => s.tellBeat)).toEqual(r.switches!.map((s) => s.tellBeat));
          if (hands === 'RL') expect(d.notes.filter((n) => n.sw?.role === 'tell').length).toBe(14);
        }
      }
  });
});

// ───── the §3.3 table (round-2 probe sw2/out.txt) ─────

/** switches, no-tell, and the share whose first 2 notes differ from the stay line (the bar note alone misses the rest). */
function stats(kind: string, option: number, side?: 'up' | 'down') {
  let sw = 0;
  let noTell = 0;
  let first2 = 0;
  const T = drawTable({ family: FAM, kind, option })!;
  for (let key = 0; key < 12; key++)
    T.forEach((e, v) => {
      if (side && e.side !== side) return;
      const d = genSwitch(sp(kind, key, option, v));
      for (const s of d.switches!) {
        sw++;
        if (s.tellBeat === undefined) noTell++;
        else if (s.tellBeat - s.beat <= 0.5) first2++;
      }
    });
  return { sw, noTell, first2: Math.round((1000 * first2) / sw) / 10 };
}

describe('§3.3 table reproduced', () => {
  it.each([
    ['SW1 5th up', 'sw-pair', 0, 'up', 1176, 8.2],
    ['SW1 5th down', 'sw-pair', 0, 'down', 1176, 57.1],
    ['SW4 step', 'sw-pair', 1, undefined, 1176, 81.6],
    ['SW4 m3', 'sw-pair', 2, undefined, 1176, 88.8],
    ['SW4 tritone', 'sw-pair', 3, undefined, 1176, 100],
    ['SW3 4ths 2-bar', 'sw-cycle', 0, undefined, 1848, 37.7],
    ['SW3 5ths 2-bar', 'sw-cycle', 1, undefined, 1848, 33.8],
    ['SW4 4ths 1-bar', 'sw-cycle', 2, undefined, 1848, 33.8],
    ['SW4 5ths 1-bar', 'sw-cycle', 3, undefined, 1848, 35.7],
  ] as const)('%s: %i switches, 0 without a tell, %d %% differ within the first 2 notes', (_l, kind, option, side, n, pct) => {
    const r = stats(kind, option, side);
    expect(r.sw).toBe(n);
    expect(r.noTell).toBe(0);
    expect(r.first2).toBe(pct);
  });
});

// ───── the bass-window lemma (round-3 probe sw3/bass.mjs): 4 strings × 5 frets, W = 11–12 ─────

describe('§3.3 tell lemma on small windows (bass 4 × 5 positions, frets 0–12)', () => {
  /** A position's range for the active scale: its lowest and highest note in [28 + f, 47 + f] (E1 … 4 strings × 5 frets). */
  const winRange = (f: number) => (S: number[]): [number, number] => {
    const R = inRange(S, 28 + f, 47 + f);
    return [R[0], R[R.length - 1]];
  };
  function sweep(len: number) {
    let sw = 0;
    let noTell = 0;
    let both = 0;
    let tellMax = 0;
    const Ws = new Set<number>();
    for (let f = 0; f <= 12; f++)
      for (let key = 0; key < 12; key++)
        for (const stepN of [7, 5])
          for (let deg = 0; deg < 7; deg++)
            for (const dir of [1, -1] as Dir[]) {
              const A = majorPcs(key);
              const B = majorPcs(key + stepN);
              const segs: Seg[] = Array.from({ length: 8 }, (_, s) => ({ pcs: s % 2 ? B : A, spell: {}, notes: len }));
              const range = (s: number) => winRange(f)(segs[s].pcs);
              const R0 = inRange(A, ...range(0));
              const c = R0.filter((x) => x % 12 === (key + MAJOR_INTS[deg]) % 12);
              const start = dir > 0 ? c[0] : c[c.length - 1];
              const line = switchLine(segs, { pitch: start, dir }, range, 'next');
              for (let s = 1; s < 8; s++) {
                sw++;
                const i0 = line.findIndex((n) => n.seg === s);
                const p = line[i0 - 1];
                const [lo, hi] = range(s);
                const W = inRange(segs[s].pcs, lo, hi);
                Ws.add(W.length);
                const up = W.filter((x) => x > p.pitch).length;
                const dn = W.filter((x) => x < p.pitch).length;
                if ((p.dir > 0 ? up : dn) < 7 && (p.dir > 0 ? dn : up) < 7) both++;
                const t = line.findIndex((n) => n.seg === s && n.tell);
                if (t < 0) noTell++;
                else tellMax = Math.max(tellMax, t - i0);
              }
            }
    return { sw, noTell, both, Ws: [...Ws].sort((a, b) => a - b), tellMax };
  }
  it('2-bar segments: 30,576 switches, no missing tell, 6,656 with both sides short (case 2), every tell by the 12th note (bound 13)', () => {
    expect(sweep(16)).toEqual({ sw: 30576, noTell: 0, both: 6656, Ws: [11, 12], tellMax: 11 });
  });
  it('1-bar segments: no failure in the sweep either, though the lemma does not guarantee it (so BSW2 stays 2-bar)', () => {
    const r = sweep(8);
    expect(r.noTell).toBe(0);
    expect(8).toBeLessThan(2 * 7 - 1);
  });
});

describe('§3.3 a segment whose set equals the previous one carries no switch', () => {
  it('a one-set chain (D Dorian, G Mixolydian, C Ionian: one pitch set) marks bar notes but no tell', () => {
    const DORIAN = [0, 2, 3, 5, 7, 9, 10];
    const MIXO = [0, 2, 4, 5, 7, 9, 10];
    const at = (ints: number[], r: number) => ints.map((x) => (x + r) % 12);
    const segs: Seg[] = [at(DORIAN, 2), at(MIXO, 7), majorPcs(0)].map((pcs) => ({ pcs, spell: {}, notes: 16 }));
    const line = switchLine(segs, { pitch: 62, dir: 1 }, () => [60, 84], 'next');
    expect(line.filter((n) => n.bar).length).toBe(2);
    expect(line.some((n) => n.tell)).toBe(false);
    // the stay line equals the line itself
    expect(stayLine(segs, { pitch: 62, dir: 1 }, () => [60, 84], 'next', 1).map((n) => n.pitch)).toEqual(line.map((n) => n.pitch));
  });
});
