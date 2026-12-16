// SPEC-VARIATION-LOAD §18 (owner-approved 2026-12-14): the piano compatibility matrix is the engine's ONE pair table.
// The generated table equals docs/piano-depth/matrix.json (no drift), every pair rule reads it, and the ten code
// differences of §18.7 are closed.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { axesShare, pairCell, pairCells, subAxisFrom, MATRIX_PRIORS, MATRIX_NAMED_PRIORS, type MatrixAxis } from '../src/engine/drills/pairMatrix';
import { EXPR_AXES, exprCandidates, fits, otherFits, PAIR_ONLY, SWING_BPM, SWING_FLOOR_BPM, type ExprValue } from '../src/engine/drills/expr';
import { GAMMA_PRIOR, RHO_FLOOR, RHO_MASTERED, RHO_PRIOR } from '../src/engine/drills/load';
import { axesFor, splitFrom, splitsFor, conById, type AxisVar } from '../src/engine/drills/variationAxes';
import { pickVariation, type VaryCtx } from '../src/engine/drills/variation';
import { generate } from '../src/engine/drills/generate';

const json = JSON.parse(readFileSync('docs/piano-depth/matrix.json', 'utf8')) as {
  priors: Record<string, unknown>;
  namedPriors: { id: string; pair: string[]; level: number; rho: number; c: number }[];
  cells: { a: string; b: string; v: string; from?: number; credit?: string; rule?: string; watch?: boolean; load?: string }[];
};
const V = (axis: ExprValue['axis'], value: string, from?: ExprValue['from']): ExprValue => ({ axis, value, ...(from ? { from } : {}) });

describe('the code table equals docs/piano-depth/matrix.json (no drift)', () => {
  it('every cell, in order, with its value, level, credit, rule, watch flag and load', () => {
    const code = pairCells();
    expect(code.length).toBe(json.cells.length);
    json.cells.forEach((c, i) => {
      const k = code[i];
      expect({ a: k.a, b: k.b, v: k.v, from: k.from, credit: k.credit, rule: k.rule, watch: !!k.watch, load: k.load }, `${c.a} × ${c.b}`).toEqual({ a: c.a, b: c.b, v: c.v, from: c.from, credit: c.credit, rule: c.rule, watch: !!c.watch, load: c.load ?? 'none' });
    });
  });
  it('the priors and the named priors are the JSON’s, and the load model uses the same numbers', () => {
    const { status: _s, ...pri } = json.priors;
    expect(MATRIX_PRIORS).toEqual(pri);
    expect(MATRIX_NAMED_PRIORS.map((p) => p.id)).toEqual(json.namedPriors.map((p) => p.id));
    // "prior" cells cost VL §3.2's gap priors: load.ts's ρ priors are the same costs (rounded to 2 places in the JSON)
    const gap = MATRIX_PRIORS.gapCost as Record<string, number>;
    RHO_PRIOR.forEach((r, g) => expect(-Math.log(r)).toBeCloseTo(gap[g === 3 ? '3+' : String(g)], 1));
    expect(-Math.log(RHO_MASTERED)).toBeCloseTo(MATRIX_PRIORS.masteredCost, 1);
    expect(GAMMA_PRIOR).toBe(MATRIX_PRIORS.gamma);
    expect(-Math.log(RHO_FLOOR)).toBeCloseTo(MATRIX_PRIORS.budget, 1);
  });
  it('lookups are unordered', () => {
    expect(pairCell('axis:swing', 'axis:pedal')).toBe(pairCell('axis:pedal', 'axis:swing'));
    expect(pairCell('axis:loud', 'axis:balance')?.v).toBe('no');
  });
});

describe('one pair table: the expression pair rules read it', () => {
  it('every ◇ cell between two expression axes has its predicate (PAIR_ONLY), and no predicate names a pair that is not ◇', () => {
    for (let i = 0; i < EXPR_AXES.length; i++)
      for (let j = i + 1; j < EXPR_AXES.length; j++) {
        const [a, b] = [EXPR_AXES[i], EXPR_AXES[j]].sort();
        const c = pairCell(`axis:${a}`, `axis:${b}`);
        if (c?.v === 'only') expect(PAIR_ONLY[`${a}|${b}`], `${a} × ${b}`).toBeTypeOf('function');
      }
    for (const k of Object.keys(PAIR_ONLY)) {
      const [a, b] = k.split('|');
      expect(pairCell(`axis:${a}`, `axis:${b}`)?.v, k).toBe('only');
    }
  });
  it('fits follows the cells: ✗ never, △n from Level n, ◇ by its condition', () => {
    // ✗
    expect(fits(V('loud', 'p'), V('balance', 'rh-over'), 8)).toBe(false);
    expect(fits(V('swing', 'triplet'), V('pedal', 'legato'), 8)).toBe(false);
    expect(fits(V('accent', 'beat-1'), V('balance', 'rh-over'), 8)).toBe(false);
    // △ loud-shape × artic-shape is L7 in the matrix (the code had L6), on ≥ 16 notes a direction
    const long = { line: true, perHand: 20, hands: 'R' as const, beats: 16, bars: 4, cell: 1, triplets: false, eighthPairs: true, thinnable: true, chords: false, ownMarks: false };
    expect(fits(V('loud-shape', 'cresc', 'p'), V('artic-shape', 'to-stac'), 6, long)).toBe(false);
    expect(fits(V('loud-shape', 'cresc', 'p'), V('artic-shape', 'to-stac'), 7, long)).toBe(true);
    expect(fits(V('loud-shape', 'cresc', 'p'), V('artic-shape', 'to-stac'), 7, { ...long, perHand: 12 })).toBe(false);
    // ◇ accent × swing: off-beats and 2 & 4 natural, the two-layer accents from L5, the rest never
    expect(fits(V('accent', 'offbeats'), V('swing', 'triplet'), 1)).toBe(true);
    expect(fits(V('accent', 'every-3'), V('swing', 'triplet'), 4)).toBe(false);
    expect(fits(V('accent', 'every-3'), V('swing', 'triplet'), 5)).toBe(true);
    expect(fits(V('accent', 'beat-1'), V('swing', 'triplet'), 8)).toBe(false);
    // ◇ the slow axis: swing only at the swing floor, the click ≤ 3 s apart and never on 1 alone at ♩40
    expect(fits(V('slow', '56'), V('swing', 'triplet'), 8)).toBe(false);
    expect(fits(V('slow', String(SWING_FLOOR_BPM)), V('swing', 'triplet'), 8)).toBe(true);
    expect(fits(V('slow', '40'), V('click', '24'), 8)).toBe(true);
    expect(fits(V('slow', '40'), V('click', 'one'), 8)).toBe(false);
    expect(fits(V('slow', '72'), V('click', 'gap'), 8)).toBe(false);
    // a level with its shape is one value
    expect(fits(V('loud', 'p'), V('loud-shape', 'cresc', 'p'), 8)).toBe(false);
  });
  it('expr.ts holds no second pair list (the old `has(…) && has(…)` rules are gone)', () => {
    const src = readFileSync('src/engine/drills/expr.ts', 'utf8');
    expect(src).not.toMatch(/has\('[a-z-]+'\) && has\('/);
    expect(src).not.toMatch(/slotOf\(a\) === slotOf\(b\)/);
  });
  it('otherFits reads the axis × other-axis cells', () => {
    expect(otherFits('lick', V('accent', 'group-first'))).toBe(true);
    expect(otherFits('lick', V('accent', 'offbeats'))).toBe(false);
    expect(otherFits('lick', V('artic', 'staccato'), 3)).toBe(false);
    expect(otherFits('lick', V('artic', 'staccato'), 4)).toBe(true);
    expect(otherFits('lick', V('swing', 'triplet'), 8, { lickFeel: false })).toBe(true);
    expect(otherFits('rhy', V('swing', 'triplet'))).toBe(false);
    expect(otherFits('reg', V('swing', 'triplet'))).toBe(true);
    expect(otherFits('split', V('artic', 'split'))).toBe(false);
    expect(otherFits('split', V('artic', 'staccato'))).toBe(true);
    expect(otherFits('con', V('slow', '50'))).toBe(false);
  });
  it('axesShare refuses a ◇ cell with no condition given (the stricter reading)', () => {
    expect(axesShare('accent' as MatrixAxis, 'swing' as MatrixAxis, 8)).toBe(false);
    expect(axesShare('loud', 'accent', 0)).toBe(true);
  });
});

describe('§18.7: the code differences closed', () => {
  it('C1 / C2: candidates read the base sub-area × axis cells (by the learner’s levels), never the item tier', () => {
    const d = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', octaves: 2 } as never);
    const at = (W: number, sub?: string) => exprCandidates(d, { W: () => W, role: 'scale', ...(sub ? { sub } : {}) }).map((v) => `${v.axis}:${v.value}`);
    // scales × pedal ✗; a by-ear or a reading item is never varied (✗ / b cells)
    expect(at(8, 'scales').some((x) => x.startsWith('pedal:'))).toBe(false);
    expect(at(8, 'melodic')).toEqual([]);
    expect(at(8, 'reading')).toEqual([]);
    // scales × loud-shape △1: never at Level 0 whatever the material opens
    expect(at(0, 'scales').some((x) => x.startsWith('loud-shape:'))).toBe(false);
    expect(subAxisFrom('scales', 'artic-shape')).toBe(5);
    expect(subAxisFrom('pulse', 'accent')).toBeNull();
  });
  it('C3: the hand split by the base’s sub-area — written comping from L7, build / connect from L3, never on scales', () => {
    expect(splitFrom('comping')).toBe(7);
    expect(splitFrom('build')).toBe(3);
    expect(splitFrom('connect')).toBe(3);
    expect(splitFrom('arpeggios')).toBe(8);
    for (const s of ['scales', 'fingers', 'hands', 'bass', 'lhharmony', 'chordmelody']) expect(splitFrom(s), s).toBeNull();
  });
  it('C5: swing from ♩60 (the owner’s floor), never under it', () => {
    for (const [lo] of Object.values(SWING_BPM)) expect(lo).toBe(SWING_FLOOR_BPM);
    expect(SWING_FLOOR_BPM).toBe(60);
  });
  it('C8: a round’s constraints stack by the learner’s Improvisation · lines level (the rule alone at L0–2, +1 from L3, +2 from L6)', () => {
    const cons = (['steps', 'density', 'duty-chrom', 'reg-top', 'space-rest', 'target-3'] as const).map((id) => ({ kind: 'con', id }) as AxisVar);
    const ctx = (linesW: number, seed: number): VaryCtx => ({
      itemId: 'st', hist: ['straight', 'straight'], had: { expr: 1, lick: 1 }, seed, expr: [], lick: null, axes: cons, share: 'improv', level: 8, linesW,
      take: { kind: 'main', stage: null, stageInfo: { kind: 'speed' } }, acquired: true,
    });
    const most = (w: number) => Math.max(...Array.from({ length: 30 }, (_, s) => pickVariation(ctx(w, s))).map((v) => (v ? 1 + (v.plus?.length ?? 0) : 0)));
    expect(most(2)).toBe(1);
    expect(most(3)).toBe(2);
    expect(most(6)).toBe(3);
    // (the stage's own level 8 never widens it)
    expect(conById('steps').from).toBe(1);
  });
  it('C4 (stricter in code, allowed by the matrix): the hand split takes no stacked expression value yet', () => {
    expect(pairCell('axis:hand-split', 'axis:loud')?.v).toBe('yes');
    const d = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R' } as never);
    expect(splitsFor(d)).toEqual([]);
    expect(axesFor(d, 8, { sub: 'scales' }).some((a) => a.kind === 'split')).toBe(false);
  });
});
