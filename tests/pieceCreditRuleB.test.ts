// Owner 2026-12-21, rule B (memory piece-credit-rule-b; SPEC-REPERTOIRE-READING 2.4): a clean whole run (runOk, the 95 % gate) is
// credited by s = acc x u, u = min(1, tempo / target): s >= CREDIT_FULL the full level, s >= CREDIT_LESS one less, under it the
// piece stays learning. The owner's case: Clementi Op. 36 No. 1 (target 120), clean runs at 101 and 107. The numbers come from
// the constants, never literals.
import { describe, expect, it } from 'vitest';
import { CREDIT_FULL, CREDIT_LESS, CREDIT_STEP, creditedTier, creditShare, creditShortfall, repStateOf } from '../src/engine/piece/repState';
import { repCtxOf } from '../src/engine/repertoireArea';
import { libraryItem } from '../src/content/classicalLibrary';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { modelOfTable } from '../src/engine/piece/pieceDifficulty';
import type { PlanState, RepLog } from '../src/engine/piece/coach';

const TARGET = 120;
const END = 75;
const run = (tempo: number, acc: number): RepLog => ({ at: '2026-12-21T16:02:35Z', chunk: 'w', tempo, acc, clean: acc >= 0.95, from: 0, to: END, u: tempo / TARGET }) as RepLog;
const plan = (log: RepLog[]): PlanState =>
  ({ target: TARGET, chunks: [{ id: 'w', kind: 'chunk', from: 0, to: END, tempo: TARGET, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['w'], cursor: 'w', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-12-21', fullRuns: [], done: false, log }) as unknown as PlanState;
const sp = { id: 'lib:clementi-36-1-i', libId: 'clementi-36-1-i', instrument: 'piano' as const };
const tierOf = (tempo: number, acc: number) => {
  const p = plan([run(tempo, acc)]);
  return repStateOf(p, repCtxOf({ ...sp, plan: p }, '2026-12-21T17:00:00Z'));
};

describe('rule B constants', () => {
  it('the score is accuracy x the tempo share, the tempo capped at the target', () => {
    expect(creditShare(0.9, 0.95)).toBeCloseTo(0.855);
    expect(creditShare(1.4, 0.96)).toBeCloseTo(0.96); // above the target never makes up for wrong notes
    expect(creditShare(1.4, 0.8)).toBeCloseTo(0.8);
  });
  it('full at CREDIT_FULL, one level less at CREDIT_LESS, nothing under it', () => {
    expect(creditShortfall(CREDIT_FULL, 1)).toBe(0);
    expect(creditShortfall(CREDIT_FULL - 0.01, 1)).toBe(CREDIT_STEP);
    expect(creditShortfall(CREDIT_LESS, 1)).toBe(CREDIT_STEP);
    expect(creditShortfall(CREDIT_LESS - 0.01, 1)).toBeNull();
    expect(CREDIT_FULL).toBeGreaterThan(CREDIT_LESS);
  });
  it('a perfect tempo never rescues wrong notes: u = 1 with accuracy under CREDIT_LESS has no credit', () => {
    expect(creditedTier(1, { level: 3, verified: true }, CREDIT_LESS - 0.01)).toBeNull();
  });
});

describe('the stored difficulty table is of the editorial target 120 (not the typesetter\'s 156)', () => {
  it('the Clementi item targets 120 and its table credits the target as the label says', () => {
    expect(libraryItem('clementi-36-1-i')?.tempo).toBe(TARGET);
    const m = modelOfTable(PIECE_FACTS['clementi-36-1-i'].d);
    expect(m.levelAtTarget).toBeGreaterThan(2.5);
  });
});

describe('the owner case: Clementi at target 120', () => {
  const full = tierOf(TARGET, 1).tier!; // the piece's own level
  it('the whole piece at the target is the full level', () => expect(full).toBeGreaterThanOrEqual(2));

  it('at 101 (u = 0.84): one level less at every clean accuracy', () => {
    for (const acc of [0.95, 0.97, 1]) {
      const st = tierOf(101, acc);
      expect(creditShare(101 / TARGET, acc)).toBeLessThan(CREDIT_FULL);
      expect(st.tier, `acc ${acc}`).toBe(full - CREDIT_STEP);
      expect(st.state).not.toBe('learning');
    }
  });
  it('at 107 (u = 0.89): the full level only when acc x u reaches CREDIT_FULL, otherwise one less', () => {
    for (const acc of [0.95, 0.97, 1]) {
      const st = tierOf(107, acc);
      const ok = creditShare(107 / TARGET, acc) >= CREDIT_FULL - 1e-9;
      expect(st.tier, `acc ${acc}`).toBe(ok ? full : full - CREDIT_STEP);
    }
    expect(creditShare(107 / TARGET, 0.95)).toBeLessThan(CREDIT_FULL);
    expect(creditShare(107 / TARGET, 0.97)).toBeGreaterThanOrEqual(CREDIT_FULL);
  });
  it('a run under CREDIT_LESS of the tempo (the old 101 of 156) earns nothing: the piece stays learning', () => {
    const st = tierOf(Math.round(CREDIT_LESS * TARGET) - 3, 1);
    expect(st.state).toBe('learning');
    expect(st.tier).toBeNull();
  });
  it('the best run counts: a slower accurate run does not outrank a faster one that scores higher', () => {
    const p = plan([run(101, 1), run(107, 1)]);
    const st = repStateOf(p, repCtxOf({ ...sp, plan: p }, '2026-12-21T17:00:00Z'));
    expect(st.u).toBeCloseTo(107 / TARGET);
    expect(st.acc).toBe(1);
  });
});
