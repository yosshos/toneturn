// SPEC-VOICING-ENGINE S1: the adversarial learner against the most tolerant role (free comping, Q2–Q5). Random notes
// never pass; all twelve pcs, a drone, colour spam, approach farming and one chord late throughout fail; a genuine
// comper (rootless A / B, altered dominants, re-voicings, approach chords) passes ≥ 95 %.
import { describe, expect, it } from 'vitest';
import { freeCompCheck } from '../../src/engine/soloPiano';
import { rootless, type SQ, type TChord } from '../../src/engine/voicing/build';

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const chart = (xs: [number, SQ, number][]): TChord[] => {
  let b = 0;
  return xs.map(([root, q, beats]) => {
    const c = { root, q, beat: b, beats };
    b += beats;
    return c;
  });
};
const CHARTS: { name: string; cs: TChord[]; bars: number }[] = [
  { name: 'ii–V–I', cs: chart([[2, 'm7', 4], [7, '7', 4], [0, 'maj7', 4], [9, '7', 4]]), bars: 4 },
  { name: 'minor ii–V–i', cs: chart([[2, 'm7b5', 4], [7, '7', 4], [0, 'm6', 8]]), bars: 4 },
  { name: 'blues', cs: chart([[0, '7', 4], [5, '7', 4], [0, '7', 8], [5, '7', 8], [0, '7', 8], [2, 'm7', 4], [7, '7', 4], [0, '7', 4], [7, '7', 4]]), bars: 12 },
  { name: 'rhythm changes A', cs: chart([[10, '6', 2], [7, '7', 2], [0, 'm7', 2], [5, '7', 2], [2, 'm7', 2], [7, '7', 2], [0, 'm7', 2], [5, '7', 2]]), bars: 4 },
];
const chordAt = (cs: TChord[], beat: number) => [...cs].reverse().find((c) => c.beat <= beat + 1e-6) ?? cs[0];

describe('S1 adversarial takes in free comping', () => {
  it('10,000 random 3–5-note clusters at random times: 0 passes', () => {
    const r = rng(7);
    let passes = 0;
    for (let t = 0; t < 10_000; t++) {
      const ch = CHARTS[t % CHARTS.length];
      const hits: { beat: number; pcs: number[] }[] = [];
      for (let bar = 0; bar < ch.bars; bar++) {
        const n = 1 + Math.floor(r() * 4);
        const beats = [...new Set(Array.from({ length: n }, () => Math.floor(r() * 8) / 2))].sort((a, b) => a - b);
        for (const b of beats) hits.push({ beat: bar * 4 + b, pcs: Array.from({ length: 3 + Math.floor(r() * 3) }, () => 48 + Math.floor(r() * 24)) });
      }
      if (freeCompCheck(hits, ch.cs, ch.bars).ok) passes++;
    }
    expect(passes).toBe(0);
  });
  it('all twelve pcs at once never passes; a drone never passes a chart with a functional dominant', () => {
    for (const ch of CHARTS) {
      const all = Array.from({ length: ch.bars }, (_, bar) => [0, 1.5].map((b) => ({ beat: bar * 4 + b + (bar % 3) * 0.5, pcs: Array.from({ length: 12 }, (_, i) => 60 + i) }))).flat();
      expect(freeCompCheck(all, ch.cs, ch.bars).ok, ch.name).toBe(false);
      const v = rootless(ch.cs[0], 'A');
      const drone = Array.from({ length: ch.bars }, (_, bar) => ({ beat: bar * 4 + (bar % 3), pcs: v }));
      expect(freeCompCheck(drone, ch.cs, ch.bars).ok, ch.name).toBe(false);
    }
  });
  it('colour spam (every pc but the avoid notes, on every beat) fails', () => {
    for (const ch of CHARTS) {
      const hits = Array.from({ length: ch.bars * 4 }, (_, b) => {
        const c = chordAt(ch.cs, b);
        const avoid = c.q === '7' || c.q === 'maj7' || c.q === '6' ? [5] : c.q === 'm7' || c.q === 'm7b5' ? [1] : [8];
        return { beat: b, pcs: Array.from({ length: 12 }, (_, i) => 60 + i).filter((p) => !avoid.includes((p - c.root + 120) % 12)) };
      });
      expect(freeCompCheck(hits, ch.cs, ch.bars).ok, ch.name).toBe(false);
    }
  });
  it('approach farming (a chromatic approach on every beat) fails; one chord late throughout fails', () => {
    for (const ch of CHARTS) {
      const farm = Array.from({ length: ch.bars * 4 }, (_, b) => {
        const next = chordAt(ch.cs, b + 1);
        return { beat: b, pcs: rootless(next, 'A').map((p) => p + 1) };
      });
      expect(freeCompCheck(farm, ch.cs, ch.bars).ok, ch.name).toBe(false);
      const late = ch.cs.flatMap((c, i) => {
        const prev = ch.cs[i - 1] ?? c;
        return [{ beat: c.beat + 0.5 * (i % 2), pcs: rootless(prev, 'A') }, { beat: c.beat + 1.5 + 0.5 * (i % 3 === 0 ? 1 : 0), pcs: rootless(prev, 'B') }];
      });
      expect(freeCompCheck(late, ch.cs, ch.bars).ok, ch.name).toBe(false);
    }
  });
  it('a genuine comper passes ≥ 95 %', () => {
    const r = rng(11);
    let pass = 0;
    const N = 400;
    for (let t = 0; t < N; t++) {
      const ch = CHARTS[t % CHARTS.length];
      const hits: { beat: number; pcs: number[] }[] = [];
      // the frozen rhythm rules: varied bars (the patterns in a shuffled order), anticipations sound the next chord
      const pats = [[0, 1.5], [0.5, 2], [1, 2.5], [0, 2], [0, 1.5, 3]].sort(() => r() - 0.5);
      for (let bar = 0; bar < ch.bars; bar++) {
        const pat = pats[bar % pats.length];
        for (const b of pat) {
          const beat = bar * 4 + b;
          const change = ch.cs.find((x) => x.beat > beat && x.beat - beat <= 0.6);
          const c = change && beat % 1 >= 0.4 ? change : chordAt(ch.cs, beat);
          let v = rootless(c, r() < 0.5 ? 'A' : 'B');
          // altered colour on a dominant resolving down a 5th: the 9th and 13th become ♭9 and ♭13
          const nx = ch.cs[ch.cs.indexOf(c) + 1];
          if (c.q === '7' && nx && (c.root - nx.root + 12) % 12 === 7 && r() < 0.5) v = v.map((p) => ((p - c.root + 120) % 12 === 2 || (p - c.root + 120) % 12 === 9 ? p - 1 : p));
          hits.push({ beat, pcs: v });
        }
        // every chord change inside the bar gets its own hit
        for (const c of ch.cs.filter((x) => x.beat > bar * 4 && x.beat < bar * 4 + 4)) if (!hits.some((h) => chordAt(ch.cs, h.beat) === c)) hits.push({ beat: c.beat, pcs: rootless(c, 'A') });
      }
      hits.sort((a, b) => a.beat - b.beat);
      if (freeCompCheck(hits, ch.cs, ch.bars).ok) pass++;
    }
    expect(pass / N).toBeGreaterThanOrEqual(0.95);
  });
});
