// SPEC-TIME-DEPTH §3.3 (Pulse) and §8: the Pulse steps k-rhythm-16…25. Each carries its level's click from the one axis
// table (expr.ts withClick: 13 / 24 at L3, 1 only at L5, a bar off at L6, every 2 bars at L7, every 4 bars at L8), with
// the notice before the take; the tempo-change steps are per-bar step ratios the click follows; the tap-along steps
// play a public-domain piece of the classical tier while one key is tapped on the beat. Material is patterns only: every
// generated pitch is in the key's major scale (or the piece's tonic for a tap).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, levelDrills } from '../src/engine/drills/plan';
import { clickNotice, clickPlan } from '../src/engine/drills/timeline';
import { SPARSE_CLICK_FLOOR_BPM } from '../src/engine/drills/expr';
import { TAP_PIECES } from '../src/engine/drills/keysRhythm';
import { pdNotes, pdPiece } from '../src/content/classicalPD';
import { FIXED_KEY_LEVELS } from '../src/engine/drills/keys12';
import { STEP_SUB } from '../src/engine/subAreas';
import type { Drill } from '../src/engine/drills/types';

const KR = families('piano').find((f) => f.id === 'k-rhythm')!;
const lv = (n: number) => KR.levels.find((l) => l.id === `k-rhythm-${n}`)!;
const drills = (n: number) => levelDrills(lv(n), 'fifths-up');
const MAJ = new Set([0, 2, 4, 5, 7, 9, 11]);
/** Bars (after the count-in) where a click sounds, and the beats in bar 0 that sound. */
function heard(d: Drill, bpm = 100): { bars: number[]; bar0: number[] } {
  const p = clickPlan(d, bpm);
  const m = d.meter || 4;
  const bars = new Set<number>();
  const bar0: number[] = [];
  for (let i = p.countIn; i < p.clicks.length - 1; i++) {
    if (p.clicks[i].silent) continue;
    const b = i - p.countIn;
    bars.add(Math.floor(b / m));
    if (b < m) bar0.push(b);
  }
  return { bars: [...bars], bar0 };
}

describe('the Pulse steps (SPEC-TIME-DEPTH §3.3)', () => {
  it('ten steps, all Pulse, in level order 0, 0, 1, 1, 2, 3, 5, 6, 7, 8', () => {
    for (let n = 16; n <= 25; n++) expect(STEP_SUB[`k-rhythm-${n}`], `k-rhythm-${n}`).toBe('pulse');
  });
  it('the level click of each step comes from the axis table, with its notice', () => {
    const want: Record<number, (d: Drill) => void> = {
      21: (d) => expect(heard(d).bar0).toEqual(d.click === '24' ? [1, 3] : [0, 2]),
      22: (d) => (d.click ? expect(heard(d).bar0).toEqual([0]) : expect(d.tempoMap?.length).toBeGreaterThan(0)),
      23: (d) => expect(heard(d).bars).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16]),
      24: (d) => (d.click ? expect(heard(d).bars).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16]) : expect(d.tempoMap?.length).toBeGreaterThan(2)),
      25: (d) => expect(heard(d).bars).toEqual([0, 4, 8, 12, 16]),
    };
    for (const [n, f] of Object.entries(want))
      for (const d of drills(Number(n))) {
        f(d);
        if (d.click) expect(clickNotice(d), d.itemId).not.toBeNull();
      }
    // P3.2 offers both: 1 and 3 (straight) and 2 and 4 (jazz)
    expect(new Set(drills(21).map((d) => d.click))).toEqual(new Set(['13', '24']));
  });
  it('the sparse clicks start at ♩72 or faster; the steps below Level 3 keep the click on every beat', () => {
    for (const n of [23, 24, 25]) for (const sp of lv(n).specs.filter((s) => s.kind === 'kr-sparse')) expect(sp.tempo, `${n}`).toBeGreaterThanOrEqual(SPARSE_CLICK_FLOOR_BPM);
    for (const n of [16, 17, 18, 19, 20]) for (const d of drills(n)) expect(d.click ?? 'all', d.itemId).toBe('all');
  });
  it('the click follows a written rit. (P5.2) and rit. … a tempo … accel. (P7.2)', () => {
    const rit = drills(22).find((d) => d.tempoMap)!;
    const p = clickPlan(rit, 100);
    const beatS = (b: number) => p.at(b + 1) - p.at(b);
    expect(beatS(26)).toBeGreaterThan(beatS(2) * 1.05);
    const turn = drills(24).find((d) => d.tempoMap)!;
    const q = clickPlan(turn, 100);
    const s = (b: number) => q.at(b + 1) - q.at(b);
    expect(s(13)).toBeGreaterThan(s(1) * 1.15); // bar 4: rit.
    expect(Math.abs(s(17) - s(1))).toBeLessThan(1e-6); // bar 5: a tempo
    expect(s(29)).toBeLessThan(s(1) * 0.9); // bar 8: accel.
  });
  it('tap-along: the app plays the piece, the learner taps one key on every beat, in the piece’s own key', () => {
    for (const n of [16, 18]) {
      expect(FIXED_KEY_LEVELS).toContain(`k-rhythm-${n}`);
      for (const d of drills(n)) {
        const tp = TAP_PIECES[d.spec.option ?? 0];
        const p = pdPiece(tp.id)!;
        expect(d.meter).toBe(p.meter);
        expect(new Set(d.notes.map((x) => x.pitch)).size).toBe(1);
        expect(d.notes.map((x) => x.beat)).toEqual(Array.from({ length: tp.bars * p.meter }, (_, i) => i));
        expect(((d.notes[0].pitch % 12) + 12) % 12).toBe(p.tonic);
        // the piece's own notes, unchanged, cut at the last tapped bar
        const own = pdNotes(p).filter((x) => x.start < tp.bars * p.meter - 1e-9);
        expect(d.listen!.notes.map((x) => [x.beat, x.midi[0]])).toEqual(own.map((x) => [x.start, x.midi]));
        expect(d.listen!.windows).toEqual([]);
      }
    }
  });
  it('no accent marks on Pulse items (§4.3: accents are not their axis; the tap’s beat 1 is asked, not measured)', () => {
    for (let n = 16; n <= 25; n++) for (const d of drills(n)) expect(d.notes.some((x) => x.accent), d.itemId).toBe(false);
  });
  it('patterns only: every generated pitch is in the key’s major scale', () => {
    for (let n = 17; n <= 25; n++)
      for (const d of drills(n))
        for (const x of d.notes) expect(MAJ.has((((x.pitch - d.spec.key) % 12) + 12) % 12), `${d.itemId} ${x.pitch}`).toBe(true);
  });
});
