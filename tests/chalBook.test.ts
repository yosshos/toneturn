// SPEC-PRACTICE-LOOP P3: β and the episode log persist in the synced learner-rate book (mastery/chalBook.ts), and two
// devices' copies join safely.
import { describe, expect, it } from 'vitest';
import { CHAL_BETA_MAX, CHAL_BETA_STEP, type ChalLogEntry } from '../src/engine/challenge';
import { bookWithChal, chalOfBook, mergeChalStored, RATE_CHAL, type ChalStored } from '../src/engine/mastery/chalBook';
import { globalRateOf, inheritedPace, mergeRateBooks, resetRateBook, type RateBook } from '../src/engine/mastery/learnerRate';

const ep = (at: number, y: number, pc = 0.45, area = 'keys', mat = 'm1'): ChalLogEntry => ({ at, mod: 'keySession', mat, area, base: 100, bpm: 112, pc, nu: 1, lam: 0, s0: 0.2, dE: 0.05, dM: 0.06, probes: [], out: y >= 1 ? 'clean' : 'big', y });
/** The memory after a run of episodes from `from` (β moved as chalClose moves it). */
function play(from: ChalStored, eps: ChalLogEntry[]): ChalStored {
  const beta = { ...from.beta };
  for (const e of eps) {
    const cur = beta[e.area] ?? { b: 0, n: 0 };
    beta[e.area] = { b: Math.min(CHAL_BETA_MAX, Math.max(-CHAL_BETA_MAX, cur.b + CHAL_BETA_STEP * (e.y - e.pc))), n: cur.n + 1 };
  }
  return { beta, gap: { ...from.gap, ...Object.fromEntries(eps.map((e) => [e.mat, { at: e.at, mod: e.mod }])) }, log: [...from.log, ...eps] };
}
const base = play({ beta: {}, gap: {}, log: [] }, [ep(1, 1), ep(2, 0)]);

describe('the challenge memory in the learner-rate book', () => {
  it('round-trips through the book, as one reserved record that no pace reads', () => {
    const book = bookWithChal({}, base);
    expect(chalOfBook(book)).toEqual(base);
    expect(Object.keys(book)).toEqual([RATE_CHAL]);
    expect(globalRateOf(book, '2026-12-10')).toBe(0);
    expect(inheritedPace(book, 'drill:keys', '2026-12-10')).toBe(1);
    // writing the same memory again is the same book (no sync churn)
    expect(bookWithChal(book, base)).toBe(book);
  });
  it('two devices from one copy: the join has both devices’ episodes, β moved by both, the later gap', () => {
    const a = play(base, [ep(10, 1, 0.45, 'keys', 'x')]);
    const b = play(base, [ep(11, 0, 0.45, 'keys', 'y'), ep(12, 1, 0.45, 'guitar', 'z')]);
    const j = mergeChalStored(a, b)!;
    const both = play(base, [ep(10, 1, 0.45, 'keys', 'x'), ep(11, 0, 0.45, 'keys', 'y'), ep(12, 1, 0.45, 'guitar', 'z')]);
    expect(j.log.map((e) => e.at)).toEqual([1, 2, 10, 11, 12]);
    expect(j.beta.keys.n).toBe(4);
    expect(j.beta.keys.b).toBeCloseTo(both.beta.keys.b, 10);
    expect(j.beta.guitar).toEqual(both.beta.guitar);
    expect(Object.keys(j.gap).sort()).toEqual(['m1', 'x', 'y', 'z']);
    // either order, the same join
    expect(mergeChalStored(b, a)).toEqual(j);
  });
  it('joining a copy with itself, or with one that adds nothing, changes nothing', () => {
    expect(mergeChalStored(base, base)).toEqual(base);
    const a = play(base, [ep(10, 1)]);
    expect(mergeChalStored(a, base)).toEqual(a);
    expect(mergeChalStored(base, a)).toEqual(a);
    expect(mergeChalStored(null, a)).toEqual(a);
  });
  it('mergeRateBooks joins the record by that rule; "Reset my pace" keeps it (β sizes challenges, it is not the pace)', () => {
    const a: RateBook = bookWithChal({}, play(base, [ep(10, 1)]));
    const b: RateBook = bookWithChal({}, play(base, [ep(11, 0)]));
    expect(chalOfBook(mergeRateBooks(a, b))!.log.map((e) => e.at)).toEqual([1, 2, 10, 11]);
    expect(chalOfBook(resetRateBook(a, '2026-12-10'))).toEqual(chalOfBook(a));
    expect(chalOfBook(mergeRateBooks(resetRateBook(a, '2026-12-10'), b))!.log).toHaveLength(4);
  });
});
