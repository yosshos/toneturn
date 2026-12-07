// AUDIT-UNIFY (owner 2026-12-06: "a split is a bug"): the SAME take gives the SAME verdict and the SAME tempo step in
// every context — a key session (keyCoach: gradedUp / missDrop on the metronome marks), a Drills list run (the ladder's
// climb, the hands-free redo), the daily workout (its blocks run the drill coach: coach.ts climbFrom / missBpm) and the
// piece coach (stepUpBpm / repVerdict). Each context keeps only its grid (marks, whole ♩) and its smallest step; the
// size of the step, the hold and the drop come from tempoRule tempoStep / missGrade, the verdict from analyze verdictOf.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { climbFrom } from '../src/engine/drills/coach';
import { gradedUp, missDrop } from '../src/engine/drills/keyCoach';
import { ladderStep, ladderUp } from '../src/engine/drills/ladder';
import { MAELZEL } from '../src/engine/drills/stages';
import { missBpm, missGrade, stepVerdict, takeQuality, tempoStep } from '../src/engine/drills/tempoRule';
import { verdictOf } from '../src/engine/drills/analyze';
import { repVerdict, stepUpBpm, type PlanState } from '../src/engine/piece/coach';
import { hfFresh, hfStep } from '../src/ui/handsFree';
import type { Drill, TakeMetrics } from '../src/engine/drills/types';

const P = families('piano');
const L = P.find((f) => f.id === 'scales')!.levels.find((l) => l.id === 'scales-3')!;
const D: Drill = specDrills(L, 0, 'fifths-up').find((d) => d.spec.key === 0)!;
const NPB = 2;
const BPM = 80; // ♩80 eighths = 2.67 notes a second
const NPS = (BPM * NPB) / 60;
const take = (sd: number, extra: Partial<TakeMetrics> = {}): TakeMetrics => ({ verdict: 'clean', bpm: BPM, nps: NPS, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0, ...extra }) as unknown as TakeMetrics;
const toBpm = (nps: number) => (nps * 60) / NPB;
const markGap = (bpm: number) => (MAELZEL.find((m) => m > bpm + 0.5) ?? bpm) - (MAELZEL.filter((m) => m <= bpm + 0.5).pop() ?? bpm);

describe('the same clean take climbs the same in every context (only the grid differs)', () => {
  for (const sd of [4, 15, 28]) {
    it(`timing SD ${sd} ms`, () => {
      const m = take(sd);
      const q = takeQuality(m, D);
      const ref = toBpm(tempoStep(m, { drill: D, nps: NPS }).nps);
      expect(ref).toBeGreaterThan(BPM);
      // the key session: the step on the metronome marks — at least one mark up, never more than one mark off the step
      const ks = toBpm(gradedUp(NPS, NPB, q, {}));
      expect(ks).toBeGreaterThan(BPM);
      expect(Math.abs(ks - ref)).toBeLessThanOrEqual(markGap(ref) + 1e-6);
      // the daily workout's coach and a Drills list run's ladder: whole ♩ (each with its own smallest step)
      expect(climbFrom(BPM, m, D, 999)).toBe(Math.max(BPM + 2, Math.round(ref)));
      expect(ladderUp(BPM, m, BPM)).toBe(Math.max(BPM + ladderStep(BPM), Math.round(toBpm(tempoStep(m, { nps: NPS }).nps))));
      // the piece coach: the margin is its quality factor — the same q gives the same step on whole ♩
      const s = { target: 300, npb: NPB } as unknown as PlanState;
      const margin = (q - 0.15) / 0.85;
      expect(stepUpBpm(s, BPM, margin)).toBe(Math.max(BPM + 1, Math.round(toBpm(tempoStep({ verdict: 'clean', accuracy: 1, wrong: 0, missing: 0 }, { nps: NPS, q }).nps))));
    });
  }
  it('a tighter take climbs more in every context', () => {
    const [a, b] = [take(4), take(28)];
    expect(climbFrom(BPM, a, D, 999)).toBeGreaterThanOrEqual(climbFrom(BPM, b, D, 999));
    expect(gradedUp(NPS, NPB, takeQuality(a, D), {})).toBeGreaterThanOrEqual(gradedUp(NPS, NPB, takeQuality(b, D), {}));
  });
});

describe('the same verdict, hold and drop in every context', () => {
  const cases: [string, Partial<TakeMetrics>, 'clean' | 'almost' | 'miss'][] = [
    ['clean', {}, 'clean'],
    ['almost', { verdict: 'almost', accuracy: 0.96, wrong: 1 }, 'almost'],
    ['two slips (free)', { verdict: 'not', accuracy: 15 / 16, wrong: 1, missing: 1, worst: 1, slip: true, perNote: Array(16).fill({ ok: true }) }, 'almost'],
    ['one hand alone', { verdict: 'not', accuracy: 0.5, missing: 8, worst: 0, oneHand: { hand: 'L', played: 'clean' }, perNote: Array(16).fill({ ok: true }) }, 'almost'],
    ['a "one" miss', { verdict: 'not', accuracy: 13 / 16, wrong: 3, worst: 1, perNote: Array(16).fill({ ok: true }) }, 'miss'],
  ];
  for (const [name, extra, want] of cases)
    it(name, () => {
      const m = take(15, extra);
      const g = m.verdict === 'not' ? missGrade(m, { nps: NPS }) : null;
      // the key session and the daily workout's coach read stepVerdict; a list run reads hfStep; the piece repVerdict
      expect(stepVerdict(m, g)).toBe(want);
      const hf = hfStep(m, { raise: null, mem: { current: hfFresh() }, itemId: 'x', bpm: BPM });
      expect(hf.clean).toBe(want === 'clean');
      expect(hf.step === 'slower').toBe(want === 'miss');
      if (want !== 'miss') expect(hf.bpm ?? BPM).toBe(BPM);
      else {
        // the drop: one step of the one rule, on each grid
        const ref = missBpm(BPM, NPB, g!);
        expect(hf.bpm).toBe(ref);
        expect(toBpm(missDrop(NPS, NPB))).toBeLessThan(BPM);
        expect(Math.abs(toBpm(missDrop(NPS, NPB)) - ref)).toBeLessThanOrEqual(markGap(BPM));
      }
      // the piece coach: the same share right and timing on its profile (clean / "almost" / miss)
      const pv = repVerdict({ acc: want === 'clean' ? 1 : want === 'almost' ? 0.92 : 0.8, timingOk: true });
      expect(pv === 'not' ? 'miss' : pv).toBe(want);
      // and the analyser's own decision rule is the same function
      expect(verdictOf({ right: 1, wrong: 0, n: 16 })).toBe('clean');
    });
});
