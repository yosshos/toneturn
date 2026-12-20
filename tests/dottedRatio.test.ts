// Owner 2026-12-20 (scales:scale:0:RL:dotted): he played about 2:1 (a swing) where the item asks 3:1, and as the tempo fell
// the app said "Bar 1 came a little early" and dropped 5 BPM a take — a drop that makes a ratio error worse. The pair ratio
// is measured (touch.ts measureDotted) like the swing ratio: the take stays "not" (the pass rules are frozen), the line
// names the ratio, takeSpots says it first, and the tempo holds with the model on offer.
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import { spotLine, takeSpots } from '../src/engine/drills/takeSpots';
import { missGrade, noTempoPenalty, stepVerdict } from '../src/engine/tempo/step';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { DEFAULT_DRILL_SETTINGS, type Drill, type PlayedNote } from '../src/engine/drills/types';

const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };
const dotted = (variant: 'dotted' | 'rev-dotted'): Drill => generate({ family: 'scales', kind: 'scale', key: 0, hands: 'RL', variant } as never);

/** The take: the long-short pairs with the second onset at `r` of the pair (0.75 written for dotted, 0.25 for rev-dotted), jitter in ms. */
function take(d: Drill, bpm: number, r: number, jitterMs: number): PlayedNote[] {
  const beatMs = 60000 / bpm;
  const written = d.spec.variant === 'dotted' ? 0.75 : 0.25;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  return d.notes.map((n) => {
    const f = n.beat - Math.floor(n.beat);
    const at = Math.abs(f - written) < 1e-6 ? r : f;
    const on = (Math.floor(n.beat) + at) * beatMs + rnd() * jitterMs;
    return { pitch: n.pitch, on, off: on + 150, vel: 70 };
  });
}

describe('dotted ratio: a pure ratio fault is named and holds the tempo', () => {
  for (const bpm of [100, 110, 120]) {
    it(`played about 2:1 at ♩${bpm}: still not, the line names the ratio, the tempo holds`, () => {
      const d = dotted('dotted');
      const played = take(d, bpm, 0.65, 8);
      const m = analyzeTake(d, bpm, played, CAL);
      expect(m.verdict).toBe('not');
      expect(m.ratio?.only).toBe(true);
      expect(m.ratio?.line.en).toMatch(/Long note too short.*about 2:1.*3:1/);
      expect(m.ratio?.line.he).toContain('3:1');
      // the coach's reason is the ratio, not the timing spread
      expect(m.why.en).toMatch(/2:1/);
      const ts = takeSpots(d, m, played, bpm);
      const line = spotLine(d, ts.spots, bpm)!;
      expect(line.en).toMatch(/Long note too short/);
      expect(line.en).not.toMatch(/Bar 1 came|came early/);
      const g = missGrade(m, { nps: (bpm * 2) / 60 });
      expect(g.grade).toBe('hold');
      expect(g.why).toBe('ratio');
      expect(g.showMe).toBe(true);
      expect(noTempoPenalty(m)).toBe(true);
      expect(stepVerdict(m, g)).toBe('almost');
    });
  }
  it('a take at 3:1 with ±10 ms of jitter stays clean, and with ±15 ms never reads as a ratio fault', () => {
    for (const bpm of [100, 110, 120]) {
      const d = dotted('dotted');
      const m = analyzeTake(d, bpm, take(d, bpm, 0.75, 10), CAL);
      expect(m.verdict, `♩${bpm}`).toBe('clean');
      expect(m.ratio).toBeUndefined();
      // (±15 ms is "almost" at ♩110 and up: the existing evenness limit, untouched)
      const j = analyzeTake(d, bpm, take(d, bpm, 0.75, 15), CAL);
      expect(j.verdict, `♩${bpm} ±15`).not.toBe('not');
      expect(j.ratio).toBeUndefined();
    }
  });
  it('the reversed figure: short-long played too long a short note is the same fault, the same hold', () => {
    const d = dotted('rev-dotted');
    const bpm = 100;
    const m = analyzeTake(d, bpm, take(d, bpm, 0.35, 8), CAL);
    expect(m.verdict).toBe('not');
    expect(m.ratio?.only).toBe(true);
    expect(m.ratio?.line.en).toMatch(/Long note too short.*about 2:1.*3:1/);
    expect(missGrade(m, { nps: 3.3 }).grade).toBe('hold');
  });
  it('the item ladder: four 2:1 takes in a row at ♩120 never lower the goal, and the line names the ratio', () => {
    const d = dotted('dotted');
    let st = newItem(d);
    st = { ...st, goalBpm: 120 };
    for (let k = 0; k < 4; k++) {
      const m = analyzeTake(d, 120, take(d, 120, 0.65, 8), CAL);
      const r = applyTake(st, m, 120, new Date(Date.UTC(2026, 11, 20, 9 + k)).toISOString(), DEFAULT_DRILL_SETTINGS);
      st = r.state;
      expect(r.state.goalBpm, `take ${k + 1}`).toBe(120);
      expect(r.next.bpm).toBe(120);
      expect(r.message.en).toMatch(/Long note too short/);
    }
  });
  it('a wrong note is not a ratio fault: the notes are named first and the drop stays', () => {
    const d = dotted('dotted');
    const bpm = 100;
    const played = take(d, bpm, 0.65, 8).map((p, i) => (i % 6 === 0 ? { ...p, pitch: p.pitch + 1 } : p));
    const m = analyzeTake(d, bpm, played, CAL);
    expect(m.ratio?.only).not.toBe(true);
  });
});
