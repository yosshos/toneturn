// SPEC-SCALE-SWITCHING §2.1, §3.1, §3.3, §3.6, §4.2 (P4): SW5 (`sw-par`, one root, the scale type changes every 2
// bars) and SW6 (`sw-cycle` / `sw-pair` at `perBeat: 4`, 16ths over 4 octaves, base pitchIn(anchor, 43), top ≤ 102,
// LH ≥ 31). Each segment in its scale, a tell in every segment, the §3.3 counts, the spelling one letter per degree with
// no double accidental, no key signature, the draw table N = 14, the comfort keys.
import { describe, expect, it } from 'vitest';
import { genSwitch, itemIdOf } from '../src/engine/drills/generate';
import { drawTable, parseName } from '../src/engine/drills/switchLines';
import { comfortKey, comfortOfId } from '../src/engine/drills/stages';
import type { Drill, DrillSpec, FamilyId } from '../src/engine/drills/types';

const FAM = 'k-switch' as FamilyId;
const sp = (kind: string, key: number, option: number, vary?: number, hands: DrillSpec['hands'] = 'R', more: Partial<DrillSpec> = {}): DrillSpec => ({ family: FAM, kind, key, option, hands, vary, ...more });
const mod = (x: number) => ((x % 12) + 12) % 12;
const KEYS = Array.from({ length: 12 }, (_, k) => k);
const MODE: Record<string, number[]> = {
  lydian: [0, 2, 4, 6, 7, 9, 11],
  ionian: [0, 2, 4, 5, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
};
const SEQ = [
  ['lydian', 'ionian', 'mixolydian'],
  ['ionian', 'mixolydian', 'dorian', 'harmonic'],
  ['dorian', 'aeolian', 'phrygian'],
];
const segOf = (d: Drill, beat: number) => {
  const sws = d.switches ?? [];
  let k = -1;
  for (let j = 0; j < sws.length; j++) if (beat >= sws[j].beat - 1e-9) k = j;
  return k < 0 ? sws[0].from : sws[k].to;
};
/** The share of switches whose tell is the bar note or the note after it (the §3.3 "differ within the first 2 notes"). */
const early = (ds: Drill[], pb: number) => {
  let n = 0;
  let e = 0;
  for (const d of ds)
    for (const s of d.switches!) {
      n++;
      if (s.tellBeat !== undefined && Math.round((s.tellBeat - s.beat) * pb) <= 1) e++;
    }
  return { n, e: Math.round((1000 * e) / n) / 10 };
};

describe('SW5: sw-par, one root, the scale type changes every 2 bars', () => {
  it('the draw table: degree 1–7 × direction = 14 lines per item, all distinct, outside the item id', () => {
    for (let op = 0; op < 3; op++) {
      expect(drawTable(sp('sw-par', 0, op))!.length).toBe(14);
      for (const key of KEYS) {
        const seen = new Set<string>();
        for (let v = 0; v < 14; v++) seen.add(genSwitch(sp('sw-par', key, op, v)).notes.map((n) => n.pitch).join(','));
        expect(seen.size).toBe(14);
        expect(genSwitch(sp('sw-par', key, op, 5)).itemId).toBe(itemIdOf(sp('sw-par', key, op)));
      }
    }
  });

  it('segments, switches and scales: op 0 / 2 six segments (5 switches), op 1 eight (7); every note in its segment\'s scale on the one root', () => {
    for (let op = 0; op < 3; op++)
      for (const key of KEYS)
        for (let v = 0; v < 14; v++) {
          const d = genSwitch(sp('sw-par', key, op, v));
          const seq = [...SEQ[op], ...SEQ[op]];
          expect(d.switches!.length).toBe(seq.length - 1);
          expect(d.beats).toBe(seq.length * 8);
          expect(d.keySig).toBe('C');
          d.switches!.forEach((s, j) => {
            expect(s.kind).toBe('switch');
            expect(s.tellBeat).toBeDefined();
            expect(s.to.tonic).toBe(key);
            expect(s.to.pcs).toEqual(MODE[seq[j + 1]].map((x) => mod(x + key)).sort((a, b) => a - b));
            expect(s.from.pcs).toEqual(MODE[seq[j]].map((x) => mod(x + key)).sort((a, b) => a - b));
          });
          for (const n of d.notes) expect(segOf(d, n.beat).pcs).toContain(mod(n.pitch));
          // the start: degree n of the first scale, the lowest such pitch ≥ lo going up
          const e = drawTable(d.spec)![v];
          expect(mod(d.notes[0].pitch - key)).toBe(MODE[SEQ[op][0]][e.deg! - 1]);
        }
  });

  it('§3.3: 840 / 1176 / 840 switches, none without a tell; the share that differs within the first 2 notes', () => {
    const want = [840, 1176, 840];
    const shares: number[] = [];
    for (let op = 0; op < 3; op++) {
      const ds = KEYS.flatMap((key) => Array.from({ length: 14 }, (_, v) => genSwitch(sp('sw-par', key, op, v))));
      const r = early(ds, 2);
      expect(r.n).toBe(want[op]);
      shares.push(r.e);
    }
    // the §3.3 table's 42.9 / 57.1 / 48.6 %, reproduced
    expect(shares).toEqual([42.9, 57.1, 48.6]);
  });

  it('spelling: one letter per degree from one root name, no double accidental, at most one accidental a note; titles', () => {
    const LET = 'CDEFGAB';
    for (let op = 0; op < 3; op++)
      for (const key of KEYS) {
        const d = genSwitch(sp('sw-par', key, op));
        const root = d.title.en.match(/: ([A-G][♯♭]?) /)![1];
        expect(parseName(root).pc).toBe(key);
        for (const n of d.notes) {
          expect(n.spell).toMatch(/^[A-G][♯♭]?$/);
          expect(parseName(n.spell!).pc).toBe(mod(n.pitch));
          const g = segOf(d, n.beat);
          const deg = [...g.pcs].map((x) => mod(x - key)).sort((a, b) => a - b).indexOf(mod(n.pitch - key));
          expect(n.spell![0]).toBe(LET[(LET.indexOf(root[0]) + deg) % 7]);
        }
      }
    expect(genSwitch(sp('sw-par', 0, 0)).title.en).toMatch(/^One root, the scale changes every 2 bars: C Lydian, C major, C Mixolydian/);
    expect(genSwitch(sp('sw-par', 0, 1)).title.en).toMatch(/C major, C Mixolydian, C Dorian, C harmonic minor/);
    expect(genSwitch(sp('sw-par', 0, 2)).title.en).toMatch(/C Dorian, C Aeolian, C Phrygian/);
    // the black-key roots take the name that spells the whole sequence without a double accidental
    expect(genSwitch(sp('sw-par', 1, 1)).title.en).toMatch(/C♯ major/);
    expect(genSwitch(sp('sw-par', 8, 1)).title.en).toMatch(/A♭ major/);
    expect(genSwitch(sp('sw-par', 8, 2)).title.en).toMatch(/G♯ Dorian/);
    expect(() => genSwitch(sp('sw-par', 0, 3))).toThrow();
  });

  it('hands: 2 octaves from rhBase; HT parallel, the LH an octave below; comfort keys per option', () => {
    for (const key of KEYS) {
      const r = genSwitch(sp('sw-par', key, 1, 3, 'R'));
      const ht = genSwitch(sp('sw-par', key, 1, 3, 'RL'));
      expect(ht.notes.filter((n) => n.hand === 'L').map((n) => n.pitch)).toEqual(r.notes.map((n) => n.pitch - 12));
    }
    const cks = new Set([0, 1, 2].map((op) => comfortKey(genSwitch(sp('sw-par', 0, op, 0, 'RL')))));
    expect(cks.size).toBe(3);
    for (let op = 0; op < 3; op++) {
      const d = genSwitch(sp('sw-par', 4, op, 2, 'RL'));
      expect(comfortOfId(d.itemId)).toBe(comfortKey(d));
    }
  });
});

describe('SW6: sw-cycle and sw-pair at perBeat 4, 16ths over 4 octaves', () => {
  const FORMS: { kind: string; option: number; segs: number }[] = [
    ...[0, 1, 2, 3].map((option) => ({ kind: 'sw-cycle', option, segs: 12 })),
    ...[0, 1, 2, 3].map((option) => ({ kind: 'sw-pair', option, segs: 8 })),
  ];
  it('range: base pitchIn(anchor, 43), 48 semitones; RH top ≤ 102, LH ≥ 31; 16ths; a tell in every segment', () => {
    for (const f of FORMS)
      for (const key of KEYS)
        for (const v of [0, 1, 5, 13]) {
          const d = genSwitch(sp(f.kind, key, f.option, v, 'RL', { perBeat: 4 }));
          const lo = 43 + mod(key - 43);
          const rh = d.notes.filter((n) => n.hand === 'R');
          const lh = d.notes.filter((n) => n.hand === 'L');
          for (const n of rh) {
            expect(n.pitch).toBeGreaterThanOrEqual(lo);
            expect(n.pitch).toBeLessThanOrEqual(lo + 48);
            expect(n.pitch).toBeLessThanOrEqual(102);
          }
          for (const n of lh) expect(n.pitch).toBeGreaterThanOrEqual(31);
          expect(lh.map((n) => n.pitch)).toEqual(rh.map((n) => n.pitch - 12));
          expect(rh.length).toBe(d.beats * 4);
          expect(d.switches!.length).toBe(f.segs - 1);
          for (const s of d.switches!) expect(s.tellBeat).toBeDefined();
          // LH alone sits where it sits hands together (inside the 88 keys)
          const l = genSwitch(sp(f.kind, key, f.option, v, 'L', { perBeat: 4 }));
          expect(l.notes.map((n) => n.pitch)).toEqual(lh.map((n) => n.pitch));
        }
  });

  it('§3.3: the 2-bar cycle of 4ths in 16ths has 1848 switches, none without a tell', () => {
    const ds = KEYS.flatMap((key) => Array.from({ length: 14 }, (_, v) => genSwitch(sp('sw-cycle', key, 0, v, 'RL', { perBeat: 4 }))));
    const r = early(ds, 4);
    expect(r.n).toBe(1848);
    // §3.3 lists 37.0 % from the round-2 probe (v2 rule); the v3+ look-ahead line gives 35.7 %
    expect(r.e).toBe(35.7);
    expect(ds.every((d) => d.switches!.every((s) => s.tellBeat !== undefined))).toBe(true);
  });

  it('its own comfort kind (`:pb4`, then the option); only the cycle and pair kinds take perBeat 4', () => {
    const a = genSwitch(sp('sw-cycle', 0, 0, 0, 'RL', { perBeat: 4 }));
    const b = genSwitch(sp('sw-cycle', 0, 0, 0, 'RL'));
    expect(comfortKey(a)).toBe('k-switch:sw-cycle:RL:pb4:op0');
    expect(comfortKey(b)).toBe('k-switch:sw-cycle:RL:op0');
    expect(comfortOfId(a.itemId)).toBe(comfortKey(a));
    expect(comfortOfId(b.itemId)).toBe(comfortKey(b));
    expect(() => genSwitch(sp('sw-degree', 0, 0, 0, 'RL', { perBeat: 4 }))).toThrow();
    expect(() => genSwitch(sp('sw-updown', 0, 0, 0, 'RL', { perBeat: 4 }))).toThrow();
    expect(() => genSwitch(sp('sw-par', 0, 0, 0, 'RL', { perBeat: 4 }))).toThrow();
  });
});
