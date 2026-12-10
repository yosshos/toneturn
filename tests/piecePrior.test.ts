// The piece start prior (owner 2026-12-09): a new piece starts near what the learner's profile says is comfortable —
// similar pieces, technique, reading; never under the musical floor nor over the target; a measured free pass wins.
import { describe, expect, it } from 'vitest';
import type { Piece } from '../src/engine/piece/score';
import { floorOf, initPlan } from '../src/engine/piece/coach';
import { freeStartBpm } from '../src/engine/piece/stages';
import type { LearnerProfile, CourseStats, PieceStat } from '../src/engine/takes/profile';
import { DEFAULT_SHARE, piecePrior, planWithPrior, priorLine } from '../src/engine/takes/piecePrior';

/** A 4/4 piece of `bars` bars, `per` notes a beat. */
function piece(bars: number, per = 2): Piece {
  const bs = Array.from({ length: bars }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4, sig: [4, 4] as [number, number], ...(i % 4 === 0 ? { boundary: true } : {}) }));
  const notes = bs.flatMap((b, i) => Array.from({ length: 4 * per }, (_, k) => ({ midi: 60 + (k % 5), start: b.start + k / per, dur: 1 / per, bar: i, hand: 'R' as const })));
  return { title: 'New', bars: bs, notes, fifths: 0, source: 'musicxml' };
}
const ps = (reached: number, level: number | null = 2, itemId = 'own:old'): PieceStat => ({ itemId, target: 100, level, npb: 2, reached, sessions: 4, lastSeen: '2026-12-01T08:00:00Z' });
function profile(c: Partial<CourseStats>): LearnerProfile {
  return { areas: {}, courses: { keys: { course: 'keys', readingLevel: null, techNps: { best: null, recent: null, estimated: false }, techBand: { best: null, recent: null }, pieces: [], sessions: 0, lastSeen: '', ...c } } };
}
const beginner = profile({ readingLevel: 0, techNps: { best: 2.2, recent: 2, estimated: false }, pieces: [ps(0.5, 0)] });
const strong = profile({ readingLevel: 5, techNps: { best: 7, recent: 6.5, estimated: false }, pieces: [ps(0.95, 3), ps(1, 4)] });
// a level-3 piece in eighths at ♩120: 4 notes a second at the target
const x = { course: 'keys' as const, target: 120, level: 3, npb: 2, floor: 60 };

describe('the prior', () => {
  it('fast technique and good reading start higher than a beginner; both inside floor..target', () => {
    const a = piecePrior(x, beginner)!;
    const b = piecePrior(x, strong)!;
    expect(b.bpm).toBeGreaterThan(a.bpm);
    for (const p of [a, b]) {
      expect(p.bpm).toBeGreaterThanOrEqual(x.floor);
      expect(p.bpm).toBeLessThanOrEqual(x.target);
    }
    expect(b.basis).toBe('both');
  });
  it('never below the musical floor: a slow learner on a dense piece starts at the floor', () => {
    const slow = profile({ techNps: { best: 1, recent: 1, estimated: false } });
    expect(piecePrior({ ...x, floor: 72 }, slow)).toMatchObject({ bpm: 72, basis: 'technique' });
  });
  it('never above the target', () => {
    const fast = profile({ techNps: { best: 20, recent: 20, estimated: false }, readingLevel: 8 });
    // an estimate keeps a ladder to climb: at most 85 % of the target (a measured free pass may start higher)
    expect(piecePrior(x, fast)!.bpm).toBe(Math.round(x.target * 0.85));
  });
  it('similar pieces only (level within 1.5), never the piece itself', () => {
    const far = profile({ pieces: [ps(1, 7)] });
    expect(piecePrior(x, far)).toBeNull();
    const self = profile({ pieces: [ps(1, 3, 'own:new')] });
    expect(piecePrior({ ...x, itemId: 'own:new' }, self)).toBeNull();
    expect(piecePrior(x, profile({ pieces: [ps(0.75, 3)] }))).toMatchObject({ basis: 'pieces', bpm: Math.round(120 * 0.8 * 0.75) });
  });
  it('reading above the piece moves the start up, below it down (85–110 %)', () => {
    const base = { pieces: [ps(0.75, 3)] };
    const lo = piecePrior(x, profile({ ...base, readingLevel: 0 }))!.bpm;
    const mid = piecePrior(x, profile({ ...base, readingLevel: 3 }))!.bpm;
    const hi = piecePrior(x, profile({ ...base, readingLevel: 5 }))!.bpm;
    expect(lo).toBeLessThan(mid);
    expect(hi).toBeGreaterThan(mid);
  });
  it('no evidence: no prior (the coach default stays)', () => {
    expect(piecePrior(x, profile({}))).toBeNull();
    expect(piecePrior({ ...x, course: 'guitar' }, strong)).toBeNull();
  });
});

describe('the plan', () => {
  const p = piece(8);
  it('the prior sets the chunks\' start (each over its own floor) and is kept on the plan', () => {
    const plan = planWithPrior(p, { target: 120 }, '2026-12-09', strong, 'keys');
    // (the made-up piece's estimated level decides which of the strong learner's pieces count as similar)
    expect(plan.prior).toBeDefined();
    for (const c of plan.chunks) {
      expect(c.tempo).toBeGreaterThanOrEqual(floorOf(plan, c));
      expect(c.tempo).toBeLessThanOrEqual(120);
    }
    const plain = initPlan(p, { target: 120 }, '2026-12-09');
    // (SPEC-PRACTICE-LOOP P5: every plan is on the loop from its first take — an open unit's working tempo shows the
    //  scheduler's estimate, so the prior's start is the timed start of a passage with no clean free pass, freeStartBpm)
    expect(plan.prior!.share).toBeGreaterThan(DEFAULT_SHARE);
    const c = plan.chunks[0];
    expect(freeStartBpm(plan, c, null, false)).toBeGreaterThan(freeStartBpm(plain, c, null, false));
  });
  it('no profile or no evidence: exactly the coach\'s plan', () => {
    expect(planWithPrior(p, { target: 120 }, '2026-12-09', null, 'keys')).toEqual(initPlan(p, { target: 120 }, '2026-12-09'));
    expect(planWithPrior(p, { target: 120 }, '2026-12-09', profile({}), 'keys')).toEqual(initPlan(p, { target: 120 }, '2026-12-09'));
  });
  it('a measured clean free pass wins over the prior; without one the start falls back to the prior', () => {
    const plan = planWithPrior(p, { target: 120 }, '2026-12-09', strong, 'keys');
    const plain = initPlan(p, { target: 120 }, '2026-12-09');
    const c = plan.chunks[0];
    expect(freeStartBpm(plan, c, 80, true)).toBe(freeStartBpm(plain, c, 80, true));
    expect(freeStartBpm(plan, c, null, false)).toBe(Math.max(floorOf(plan, c), Math.round(120 * plan.prior!.share)));
    expect(freeStartBpm(plain, c, null, false)).toBe(Math.max(floorOf(plain, c), Math.round(120 * DEFAULT_SHARE)));
  });
});

describe('the line', () => {
  it('one line, he + en, the tempo isolated in Hebrew', () => {
    expect(priorLine({ bpm: 84, basis: 'pieces' }, 'en')).toBe('Start near ♩84, like your pieces');
    expect(priorLine({ bpm: 84, basis: 'technique' }, 'en')).toBe('Start near ♩84, from your drills');
    expect(priorLine({ bpm: 84, basis: 'both' }, 'he')).toContain('⁦♩84⁩');
    // one line on a 320 px phone (the e2e measures the drills form): every form as short as it, ♩ three digits
    for (const lang of ['en', 'he'] as const) for (const basis of ['pieces', 'technique', 'both'] as const) expect(priorLine({ bpm: 132, basis }, lang).replace(/[⁦⁩]/g, '').length, `${lang} ${basis}`).toBeLessThanOrEqual(lang === 'he' ? 31 : 34);
  });
});
