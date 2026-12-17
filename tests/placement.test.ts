// Find my level (docs/SPEC-PLACEMENT.md): the fast-converging rating after a placement and the re-calibration
// signals. The search itself runs on the one level-test engine (tests/levelTest/levelTestEar.test.ts).
import { describe, expect, it } from 'vitest';
import type { SkillId } from '../src/engine/lesson';
import {
  LADDERS, PLACEMENT_EVIDENCE, ratingDrift, recalibration, RECAL, rungDifficulty, skillForm,
} from '../src/engine/placement';
import { K_ESTABLISHED, K_PROVISIONAL, rate, type RatingEvent, type SkillRating } from '../src/engine/rating';

describe('the rating after a placement converges fast (rating.ts setN / fast, §5)', () => {
  const at = (i: number) => `2026-11-07T10:00:${String(i).padStart(2, '0')}Z`;
  it('the next `fast` answers use the provisional K, then the usual one', () => {
    let r: SkillRating = { r: 1000, n: 40, correct: 30, recent: [] };
    r = rate(r, { difficulty: 1100, correct: true, set: 1100, setN: PLACEMENT_EVIDENCE.anchor, fast: PLACEMENT_EVIDENCE.fast, at: at(0) });
    expect(r.r).toBe(1100);
    expect(r.n).toBe(40); // evidence is never lowered
    const ks: number[] = [];
    for (let i = 1; i <= 10; i++) {
      const before = r.r;
      r = rate(r, { difficulty: r.r, correct: true, at: at(i) });
      ks.push(Math.round((r.r - before) * 2)); // E = 0.5 → K = 2·Δ
    }
    expect(ks.slice(0, PLACEMENT_EVIDENCE.fast).every((k) => Math.abs(k - K_PROVISIONAL) <= 2)).toBe(true);
    expect(ks.slice(PLACEMENT_EVIDENCE.fast).every((k) => Math.abs(k - K_ESTABLISHED) <= 2)).toBe(true);
  });
  it('without the new fields a set behaves as before', () => {
    const r = rate(undefined, { difficulty: 1200, correct: true, set: 1200, at: at(0) });
    expect(r.n).toBe(6);
    expect(r.fast).toBeUndefined();
    expect(rate(undefined, { difficulty: 1200, correct: true, set: 1200, setN: 2, at: at(0) }).n).toBe(2);
  });
});

describe('re-calibration signals (§6)', () => {
  const ev = (i: number, skill: SkillId, d: number, correct: boolean, set?: number): RatingEvent => ({
    id: `e${i}`, skill, difficulty: d, correct, at: new Date(Date.UTC(2026, 10, 1, 0, i)).toISOString(), ...(set !== undefined ? { set, fast: 8 } : {}),
  });
  it('a player well above the placement is offered to test out, one below gets easier steps', () => {
    const up = [ev(0, 'chords', 1000, true, 1000), ...Array.from({ length: 8 }, (_, i) => ev(i + 1, 'chords', 1150, true))];
    const down = [ev(0, 'degrees', 1200, true, 1200), ...Array.from({ length: 8 }, (_, i) => ev(i + 1, 'degrees', 1100, i % 4 === 0))];
    const events = [...up, ...down];
    const fold = (k: SkillId) => events.filter((e) => e.skill === k).reduce<SkillRating | undefined>((r, e) => rate(r, e), undefined)!;
    const ratings = { chords: fold('chords'), degrees: fold('degrees') };
    const f = skillForm(events, 'chords');
    expect(f.placed).toBe(1000);
    expect(f.since).toBe(8);
    expect(f.gap).toBeGreaterThan(RECAL.promoteGap);
    const r = recalibration(events, ratings, new Date('2026-11-02T00:00:00Z'), ['chords', 'degrees']);
    expect(r.promote).toEqual(['chords']);
    expect(r.demote).toEqual(['degrees']);
    expect(r.drifted.map((x) => x.skill).sort()).toEqual(['chords', 'degrees']);
    expect(r.redrawProjected).toBe(true);
    expect(recalibration(events, ratings, new Date('2026-11-02T00:00:00Z'), ['chords', 'degrees'], ['chords']).promote).toEqual([]);
  });
  it('unit drift: only skills that moved at least the threshold', () => {
    const before = { chords: { r: 1000, n: 9, correct: 5, recent: [] }, degrees: { r: 1000, n: 9, correct: 5, recent: [] } };
    const now = { chords: { r: 1120, n: 15, correct: 9, recent: [] }, degrees: { r: 1040, n: 12, correct: 6, recent: [] } };
    expect(ratingDrift(before, now, ['chords', 'degrees'])).toEqual([{ skill: 'chords', from: 1000, to: 1120, drift: 120 }]);
  });
  it('rung difficulties have open ends', () => {
    expect(rungDifficulty('degrees', 0)).toBe(LADDERS.degrees![0].difficulty - 150);
    expect(rungDifficulty('degrees', 99)).toBe(LADDERS.degrees![LADDERS.degrees!.length - 1].difficulty + 150);
  });
});
