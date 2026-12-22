// Owner 2026-12-22 (piano level test, Melody by ear): the key was played once, then excerpt after excerpt, bar after bar.
// The rule, over every by-ear call of the pianist's ear (the one generator of the drills, the workout and the level test):
// every excerpt (every listening window) opens with its own lead-in (keyLeadIn) — ii–V–I in the key up to Level 6, one
// tonic chord from Level 7 — and the lead-in's level is the step's own level in the registry.
import { describe, expect, it } from 'vitest';
import { catalog, generate, keyLeadIn, leadBeats, LEAD_TONIC_FROM, SCALE_INTERVALS } from '../src/engine/drills/generate';
import { testUnits } from '../src/engine/testUnits';

const mod = (n: number, m: number) => ((n % m) + m) % m;
const kEar = catalog().find((f) => f.id === 'k-ear')!;
const stepLevel = new Map(testUnits('keys').flatMap((u) => u.steps.map((s) => [s.id, s.level] as const)));
const bassPc = (midi: number[]) => mod(Math.min(...midi), 12);

describe('keyLeadIn: ii–V–I up to Level 6, the tonic chord from Level 7', () => {
  it('the cadence: ii, V, then I held to the end of the lead-in; minor: ii° V i', () => {
    for (const [ints, third] of [[SCALE_INTERVALS.major, 4], [SCALE_INTERVALS.harmonic, 3]] as const) {
      const n = keyLeadIn(62, ints, 8);
      expect(n.map((x) => x.beat)).toEqual([8, 9, 10]);
      expect(n.map((x) => bassPc(x.midi))).toEqual([4, 9, 2]);
      expect(n[2].beat + n[2].dur).toBeCloseTo(12 - 0.1);
      expect(n[2].midi.map((p) => mod(p - 2, 12))).toContain(third);
    }
    expect(keyLeadIn(60, SCALE_INTERVALS.major, 0, { beats: 3 }).map((x) => x.beat + x.dur).at(-1)).toBeCloseTo(2.9);
  });
  it('from LEAD_TONIC_FROM: one tonic chord over the whole lead-in', () => {
    const n = keyLeadIn(60, SCALE_INTERVALS.major, 4, { level: LEAD_TONIC_FROM, beats: 3 });
    expect(n).toHaveLength(1);
    expect(bassPc(n[0].midi)).toBe(0);
    expect(n[0].beat + n[0].dur).toBeCloseTo(6.9);
  });
  it('a lead-in is one bar of 3 or 4, two bars of 2', () => {
    expect([2, 3, 4, 6].map(leadBeats)).toEqual([4, 3, 4, 6]);
  });
});

describe('every by-ear excerpt has its own lead-in', () => {
  const rows = kEar.levels.flatMap((lv) => lv.specs.map((sp) => ({ lv, sp })));
  it('each listening window of each call opens on the lead-in of its step level, in every key', () => {
    const bad: string[] = [];
    let windows = 0;
    for (const { lv, sp } of rows) {
      if (sp.kind.startsWith('prog-')) continue;
      const L = stepLevel.get(lv.id);
      for (const key of [0, 3, 7, 10])
        for (const salt of ['a', 'b']) {
          const d = generate({ ...sp, key, salt });
          const tonicKey = sp.kind === 'transpose-k' ? null : key;
          for (const [a] of d.listen!.windows) {
            windows++;
            const at = (b: number) => d.listen!.notes.filter((x) => Math.abs(x.beat - b) < 1e-6 && x.midi.length >= 3);
            const first = at(a);
            if (first.length !== 1) {
              bad.push(`${lv.id} ${sp.kind} ${key}: no lead-in chord at ${a}`);
              continue;
            }
            const k0 = tonicKey ?? mod(bassPc(first[0].midi) - (at(a + 1).length ? 2 : 0), 12);
            const tonicOnly = L !== undefined && L >= LEAD_TONIC_FROM;
            if (tonicOnly) {
              if (bassPc(first[0].midi) !== k0 || at(a + 1).length) bad.push(`${lv.id}@L${L} ${sp.kind} ${key}: not one tonic chord`);
            } else if (bassPc(first[0].midi) !== mod(k0 + 2, 12) || bassPc(at(a + 1)[0]?.midi ?? [99]) !== mod(k0 + 7, 12) || bassPc(at(a + 2)[0]?.midi ?? [99]) !== k0) bad.push(`${lv.id}@L${L} ${sp.kind} ${key}: not ii–V–I at ${a}`);
          }
        }
    }
    expect(windows).toBeGreaterThan(400);
    expect(bad).toEqual([]);
  });
  it('no excerpt follows an answer without a lead-in: the rounds of a call are lead-in, call, answer — never two calls in a row', () => {
    for (const kind of ['echo-note', 'echo-motif', 'echo-melody', 'echo-tones', 'intervals', 'chords', 'two-part']) {
      const d = generate({ family: 'k-ear', kind, hands: 'R', key: 0, tempo: 72 });
      const w = d.listen!.windows;
      expect(w.length, kind).toBeGreaterThan(1);
      for (let r = 1; r < w.length; r++) {
        // an answer lies between two windows
        expect(d.notes.some((n) => n.beat >= w[r - 1][1] - 1e-6 && n.beat < w[r][0] - 1e-6), `${kind} round ${r}`).toBe(true);
      }
    }
  });
  it('a progression item that opens off the tonic hears the tonic chord only (a ii–V–I lead-in would play its answer)', () => {
    for (const kind of ['prog-iivi', 'prog-rootless']) {
      const d = generate({ family: 'k-ear', kind, hands: 'RL', key: 5, tempo: 72 });
      const lead = d.listen!.notes.filter((x) => x.beat < d.listen!.windows.at(-1)![0] - 1e-6);
      expect(lead).toHaveLength(1);
      expect(bassPc(lead[0].midi)).toBe(5);
    }
  });
});
