// "Never slow a strong learner" (memory heart-of-the-app; owner 2026-12-14): the syllabus-first rule (library/syllabus.ts) may
// only break a tie between otherwise equivalent pieces, so the typical learner practises the same amount and ranks the same
// with it as without it. 12 typical learners run the 16-week repertoire sim twice: with the real rule and with the identity.
// (Before the strict tie, 12-14: the syllabus pieces were longer, fewer pieces got started, quarter-scale rho 0.93 -> 0.71.)
//   TZ=UTC npx vitest run tests/syllabusNeutral.test.ts
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { makeLearners, simulateRR, type RRResult } from '../src/engine/measure/sim/repReadSim';

const flag = vi.hoisted(() => ({ identity: false }));
vi.mock('../src/engine/library/syllabus', async (orig) => {
  const m = await orig<typeof import('../src/engine/library/syllabus')>();
  return { ...m, syllabusFirst: ((...a: Parameters<typeof m.syllabusFirst>) => (flag.identity ? [...a[0]] : m.syllabusFirst(...a))) as typeof m.syllabusFirst };
});

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
let withRule: RRResult[] = [];
let without: RRResult[] = [];

beforeAll(() => {
  const ls = makeLearners({ typical: 12, 'dose-only': 0, 'slow-careful': 0, 'fast-sloppy': 0, 'easy-agile': 0, memoriser: 0, reader: 0, returner: 0, 'upload-gamer': 0, teacher: 0 }, 20261210).filter((l) => l.profile === 'typical');
  flag.identity = false;
  withRule = ls.map((l) => simulateRR(l, { weeks: 16 }));
  flag.identity = true;
  without = ls.map((l) => simulateRR(l, { weeks: 16 }));
  flag.identity = false;
  const rank = (r: RRResult) => r.weekly[r.weekly.length - 1] ?? -1;
  console.log(`syllabus-neutral: started with ${mean(withRule.map((r) => r.starts.length)).toFixed(2)} / without ${mean(without.map((r) => r.starts.length)).toFixed(2)}; week-16 rank with ${mean(withRule.map(rank)).toFixed(2)} / without ${mean(without.map(rank)).toFixed(2)}`);
}, 300_000);

describe('syllabus-first is neutral for the typical learner', () => {
  it('12 typical learners', () => {
    expect(withRule).toHaveLength(12);
    expect(without).toHaveLength(12);
  });
  it('pieces started per learner differ by at most 5 %', () => {
    const a = mean(withRule.map((r) => r.starts.length));
    const b = mean(without.map((r) => r.starts.length));
    expect(Math.abs(a - b) / b).toBeLessThanOrEqual(0.05);
  });
  it('the mean week-16 rank differs by at most 0.15', () => {
    const rank = (r: RRResult) => r.weekly[r.weekly.length - 1] ?? -1;
    expect(Math.abs(mean(withRule.map(rank)) - mean(without.map(rank)))).toBeLessThanOrEqual(0.15);
  });
});
