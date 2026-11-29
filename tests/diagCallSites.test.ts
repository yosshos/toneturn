// SPEC-DIAGNOSTIC-FEEDBACK Phase 1a review fixes (coordinator M1–M6, L1, L6): the call-site rules the drill run applies,
// through the pure functions it calls (ui/diagPolicy.ts) and the engine.

import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec, TakeMetrics } from '../src/engine/drills/types';
import { askWorthy, ASKS_PER_SESSION, DIAG_VOID_LIVE, type DiagResult } from '../src/engine/diagnose';
import { detectable } from '../src/engine/diagnose/cases';
import { ASK_NEAR } from '../src/engine/diagnose/gate';
import { candidates } from '../src/engine/diagnose/notes';
import { labelAllowed, orderQuestions, poolable, rubatoOnlyDone, stampLate } from '../src/ui/diagPolicy';

const wv = { c: 'motion' as const, cls: 'void' as const, to: 'y', dI: 0.6, dC: 0.03, e: 0.6, conf: 0.9, shown: false, src: 'midi' as const };
const near = (short: number): DiagResult => ({ wvN: { c: 'key', to: 'z', dI: 0.4, dC: 0.2, e: 0.4, gate: 'G2' }, nearShort: short, nearLine: { en: 'You played D major. This one is A major.', he: 'x' }, ms: 1 });

describe('M3: void-class pooling is behind a phase flag, off in 1a', () => {
  it('a void-class trace still joins cTraces and the fingering evidence in Phase 1a', () => {
    expect(DIAG_VOID_LIVE).toBe(false);
    expect(poolable({ wv })).toBe(true);
    expect(poolable({ wv }, true)).toBe(false);
    expect(poolable({ wv: { ...wv, cls: 'graded' } }, true)).toBe(true);
    expect(poolable(null, true)).toBe(true);
  });
});

describe('M4: the rubato-only route', () => {
  it('done() gets no notes (refineCal / lastPlayed as before); the notes go to the diagnosis only', () => {
    const m = { verdict: 'not', bpm: 0 } as TakeMetrics;
    const p = [{ pitch: 60, on: 0, off: 100, vel: 64 }];
    const r = rubatoOnlyDone(m, 72, p);
    expect(r.played).toEqual([]);
    expect(r.diagPlayed).toBe(p);
    expect(r.m.bpm).toBe(72);
    expect(r.m.verdict).toBe('not');
  });
});

describe('M5: the label question', () => {
  const fire: DiagResult = { wv, ms: 1 };
  it('never in hands-free practice, never off a calibration account, at most 3 a session', () => {
    expect(labelAllowed({ calibOn: true, handsFree: false, asked: 0, r: fire })).toBe(true);
    expect(labelAllowed({ calibOn: true, handsFree: true, asked: 0, r: fire })).toBe(false);
    expect(labelAllowed({ calibOn: false, handsFree: false, asked: 0, r: fire })).toBe(false);
    expect(labelAllowed({ calibOn: true, handsFree: false, asked: ASKS_PER_SESSION, r: fire })).toBe(false);
    expect(ASKS_PER_SESSION).toBe(3);
  });
  it('fires, and near misses within ASK_NEAR of a distance gate only', () => {
    expect(askWorthy(fire)).toBe(true);
    expect(askWorthy(near(ASK_NEAR / 2))).toBe(true);
    expect(askWorthy(near(ASK_NEAR * 2))).toBe(false);
    expect(askWorthy(near(Infinity))).toBe(false);
    expect(askWorthy({ ms: 0 })).toBe(false);
  });
});

describe('M6: the fingering plan always runs; only its question waits', () => {
  it('a label first queues the fingering question; without a label the fingering question shows', () => {
    expect(orderQuestions('d', 'f')).toEqual({ show: 'diag', queued: 'f' });
    expect(orderQuestions('d', null)).toEqual({ show: 'diag', queued: null });
    expect(orderQuestions(null, 'f')).toEqual({ show: 'fg', queued: null });
    expect(orderQuestions(null, null)).toEqual({ show: null, queued: null });
  });
});

describe('M1: a late-recorded trace stays above the upload watermark', () => {
  it('re-stamps a trace at or before the watermark, leaves a newer one alone', () => {
    const t = { at: '2026-11-29T10:00:00.000Z', id: 'a' };
    expect(stampLate(t, '')).toBe(t);
    expect(stampLate(t, '2026-11-29T09:00:00.000Z')).toBe(t);
    const s = stampLate(t, '2026-11-29T10:00:05.000Z', '2026-11-29T10:00:09.000Z');
    expect(s.at > '2026-11-29T10:00:05.000Z').toBe(true);
    expect(s.id).toBe('a');
  });
});

describe('L1 / L6: the cap stops generation; HT on the mic', () => {
  it('candidate generation stops past the cap', () => {
    const I = { family: 'scales', kind: 'scale', key: 9, hands: 'RL', octaves: 2 } as DrillSpec;
    expect(candidates(I, generate(I), { playedPcs: [], late: () => true })).toEqual([]);
  });
  it('hands together on the mic: contrary and apart shadow only, every other case ✗ (parallel octaves)', () => {
    expect(detectable('motion', 'mic', true)).toEqual({ ok: true, shadowOnly: true });
    expect(detectable('apart', 'mic', true)).toEqual({ ok: true, shadowOnly: true });
    for (const c of ['key', 'octaves-more', 'kind', 'direction', 'previous-item'] as const) expect(detectable(c, 'mic', true).ok, c).toBe(false);
    expect(detectable('key', 'mic', false)).toEqual({ ok: true, shadowOnly: false });
  });
});
