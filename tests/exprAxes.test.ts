// SPEC-VARIATIONS v2 X1 (exprFits / exprMinLength) + the hairpin span (owner 2026-12-14): the one table of expression and
// time axes — openings by the learner's level, slots and the pair matrix, the hairpin span table the generator respects,
// sorted ids, the one-line label (one <bdi> per Latin term), the note fields the staff draws.
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { keyFacet } from '../src/engine/drills/keyFacet';
import { hairNotation } from '../src/engine/perfMarks';
import { comboId, EXPR_ROWS, exprCandidates, exprLabel, exprLabelParts, exprOpen, fits, gradientsOk, hairpinSpan, hairSegments, HAIRPIN_SPAN, materialOf, OWNER_DEFAULTS, otherFits, parseExpr, plainOfExpr, startOk, SWING_BPM, SWING_FLOOR_BPM, withExpr, type ExprValue } from '../src/engine/drills/expr';
import type { Drill } from '../src/engine/drills/types';

const scale = (hands: 'R' | 'RL' = 'R', octaves: 1 | 2 | 3 | 4 = 2): Drill => generate({ family: 'scales', kind: 'scale', key: 0, hands, scale: 'major', octaves });
const role = (d: Drill) => keyFacet(d)?.role;
const V = (axis: ExprValue['axis'], value: string, from?: ExprValue['from']): ExprValue => ({ axis, value, ...(from ? { from } : {}) });

describe('the axis table', () => {
  it('every built value has an opening level 0–8 on some material, and every held row says why', () => {
    for (const r of EXPR_ROWS) if (!r.built) expect(r.held, `${r.axis}:${r.value}`).toBeTruthy();
    const d = scale('R');
    const m = materialOf(d, role(d));
    for (const r of EXPR_ROWS.filter((x) => x.built && x.axis !== 'click')) {
      const o = r.open(m);
      if (o !== null) expect(o).toBeGreaterThanOrEqual(0), expect(o).toBeLessThanOrEqual(8);
    }
  });
  it('VAR Q2 default: a whole-line crescendo opens at L2 with one hand, L7 hands together (one constant)', () => {
    const one = scale('R');
    const two = scale('RL');
    expect(exprOpen(V('loud-shape', 'cresc', 'p'), materialOf(one, role(one)))).toBe(OWNER_DEFAULTS.wholeLine.oneHand);
    expect(exprOpen(V('loud-shape', 'cresc', 'p'), materialOf(two, role(two)))).toBe(OWNER_DEFAULTS.wholeLine.together);
    expect(OWNER_DEFAULTS.wholeLine).toEqual({ oneHand: 2, together: 7 });
  });
  it('staccato opens at L4 on a one-hand scale, L6 hands together (VAR §2.10)', () => {
    const one = scale('R');
    const two = scale('RL');
    expect(exprOpen(V('artic', 'staccato'), materialOf(one, role(one)))).toBe(4);
    expect(exprOpen(V('artic', 'staccato'), materialOf(two, role(two)))).toBe(6);
  });
  it('candidates follow the learner level of the credited sub-area, not the item', () => {
    const d = scale('R');
    const low = exprCandidates(d, { W: () => 1, role: role(d) }).map((v) => `${v.axis}:${v.value}`);
    const high = exprCandidates(d, { W: (s) => (s === 'articulation' ? 6 : 1), role: role(d) }).map((v) => `${v.axis}:${v.value}`);
    expect(low).not.toContain('artic:staccato');
    expect(high).toContain('artic:staccato');
    // the mic hears no velocity: no loudness level, no accent
    const mic = exprCandidates(d, { W: () => 8, role: role(d), mic: true });
    expect(mic.some((v) => v.axis === 'loud' || v.axis === 'accent' || v.axis === 'balance')).toBe(false);
  });
});

describe('the pair matrix (VAR §3.3)', () => {
  it('refuses every ✗ pair and allows the ✓ ones', () => {
    const no: [ExprValue, ExprValue][] = [
      [V('loud', 'p'), V('balance', 'rh-over')],
      [V('accent', 'every-2'), V('balance', 'rh-over')],
      [V('artic', 'staccato'), V('pedal', 'legato')],
      [V('loud', 'p'), V('loud-shape', 'cresc', 'p')],
      [V('artic', 'staccato'), V('artic', 'portato')],
    ];
    for (const [a, b] of no) expect(fits(a, b, 8), `${a.value}+${b.value}`).toBe(false);
    const yes: [ExprValue, ExprValue][] = [
      [V('artic', 'staccato'), V('loud-shape', 'cresc', 'p')],
      [V('accent', 'every-3'), V('loud-shape', 'cresc', 'p')],
      [V('swing', 'triplet'), V('click', '24')],
      [V('loud', 'f'), V('artic', 'staccato')],
    ];
    for (const [a, b] of yes) expect(fits(a, b, 8), `${a.value}+${b.value}`).toBe(true);
    // ≥ T5 / T6 cells read the learner level
    expect(fits(V('loud-shape', 'cresc', 'p'), V('balance', 'rh-over'), 4)).toBe(false);
    expect(fits(V('loud-shape', 'cresc', 'p'), V('balance', 'rh-over'), 5)).toBe(true);
    expect(fits(V('swing', 'triplet'), V('accent', 'every-3'), 4)).toBe(false);
  });
  it('value rules: no crescendo from f, no diminuendo from p; other axes never with beat accents', () => {
    expect(startOk(V('loud-shape', 'cresc', 'f'))).toBe(false);
    expect(startOk(V('loud-shape', 'dim', 'p'))).toBe(false);
    expect(startOk(V('loud-shape', 'cresc', 'p'))).toBe(true);
    expect(otherFits('lick', V('accent', 'beats-24'))).toBe(false);
    expect(otherFits('lick', V('swing', 'triplet'))).toBe(false);
    expect(otherFits('split', V('balance', 'rh-over'))).toBe(false);
    expect(otherFits('reg', V('artic', 'staccato'))).toBe(true);
  });
  it('at most one gradient in a two-axis take', () => {
    const d = scale('R');
    expect(gradientsOk([V('loud-shape', 'cresc', 'p'), V('artic-shape', 'to-stac')], materialOf(d))).toBe(false);
  });
});

describe('the hairpin span (owner 2026-12-14; docs/RESEARCH-HAIRPIN-SPAN-2026-12-14.md)', () => {
  it('one table: every minimum (bars, notes, seconds) and the first cap reached (bars or seconds)', () => {
    expect(hairpinSpan(0)).toMatchObject({ minBars: 1, minNotes: 5, minSec: 2, hairMaxBars: 2, hairMaxSec: 8, wordsMaxBars: null, maxBars: 2, maxSec: 8 });
    expect(hairpinSpan(3)).toMatchObject({ minNotes: 6, hairMaxBars: 3, hairMaxSec: 10, wordsMaxBars: 4, wordsMaxSec: 12, maxBars: 4 });
    expect(hairpinSpan(6)).toMatchObject({ hairMaxBars: 4, hairMaxSec: 12, wordsMaxBars: 6, wordsMaxSec: 16 });
    expect(hairpinSpan(8)).toMatchObject({ wordsMaxBars: 8, wordsMaxSec: 24 });
    for (let lv = 0; lv < 8; lv++) expect(hairpinSpan(lv + 1).maxBars).toBeGreaterThanOrEqual(hairpinSpan(lv).maxBars);
    expect(HAIRPIN_SPAN.every((r) => r.minBars >= 1)).toBe(true);
  });
  it('the one notation rule: a hairpin ≤ 3 bars on one line, words for 4–6 bars or across a line, poco a poco above 6 (L7–8)', () => {
    expect(hairNotation(2, false)).toBe('hairpin');
    expect(hairNotation(3, false)).toBe('hairpin');
    expect(hairNotation(2, true)).toBe('words');
    expect(hairNotation(5, false)).toBe('words');
    expect(hairNotation(8, false, 7)).toBe('poco');
    expect(hairNotation(8, false, 5)).toBe('words');
  });
  it('a scale: one direction = one hairpin (up and down = two)', () => {
    const d = scale('R', 2);
    const segs = hairSegments(d, 'R', 3, role(d), 96)!;
    expect(segs).not.toBeNull();
    expect(segs.length).toBe(2);
  });
  it('the generator never writes a span past the first cap, nor under a minimum (bars, notes, seconds)', () => {
    const d = scale('R', 4);
    for (const lv of [2, 5, 8])
      for (const bpm of [60, 96, 132]) {
        const x = withExpr(d, [{ ...V('loud-shape', 'cresc', 'p'), lv }], materialOf(d, 'line'), bpm);
        if (!x) continue;
        const sp = hairpinSpan(lv);
        const meter = x.meter || 4;
        const runs = new Map<number, number[]>();
        for (const n of x.notes.filter((n) => n.hand === 'R')) runs.set(n.hairSeg!, [...(runs.get(n.hairSeg!) ?? []), n.beat]);
        for (const bs of runs.values()) {
          const beats = Math.max(...bs) - Math.min(...bs);
          expect(beats / meter, `L${lv} ♩${bpm}`).toBeLessThanOrEqual(sp.maxBars + 1e-6);
          expect((beats * 60) / bpm).toBeLessThanOrEqual(sp.maxSec + 1e-6);
          expect(bs.length).toBeGreaterThanOrEqual(sp.minNotes);
        }
      }
  });
  it('a line shorter than the minimum refuses the shape (half a bar is too short)', () => {
    const d = scale('R', 1);
    const short: Drill = { ...d, notes: d.notes.slice(0, 4) };
    expect(hairSegments(short, 'R', 3, 'line', 96)).toBeNull();
  });
});

describe('ids, label, marks', () => {
  it('sorted suffixes: the same combination in any order is the same item; parse round-trips', () => {
    const a = [V('artic', 'staccato'), V('loud-shape', 'cresc', 'p')];
    const b = [...a].reverse();
    expect(comboId('scale-C', a)).toBe(comboId('scale-C', b));
    expect(comboId('scale-C', a)).toMatch(/^scale-C(:x-[a-z0-9-]+)+$/);
    expect(parseExpr(comboId('scale-C', a)).map((v) => `${v.axis}:${v.value}:${v.from ?? ''}`).sort()).toEqual(['artic:staccato:', 'loud-shape:cresc:p']);
    expect(plainOfExpr(comboId('scale-C', a))).toBe('scale-C');
  });
  it('the one-line label, with each Latin dynamic in its own part (never a list in one isolate)', () => {
    const c = [V('artic', 'staccato'), V('loud-shape', 'cresc', 'p')];
    expect(exprLabel(c).en).toBe('Staccato · crescendo from p');
    expect(exprLabel(c).he).toBe('סטקטו · קרשנדו מ־p');
    const parts = exprLabelParts(c, 'he');
    expect(parts[1].latin).toBe('p');
    expect(parts.every((p) => !p.text.includes(' · '))).toBe(true);
  });
  it('withExpr writes the note fields the staff draws and goal.expr, never goal.dynamics', () => {
    const d = scale('R', 1);
    const x = withExpr(d, [V('artic', 'staccato'), { ...V('loud-shape', 'cresc', 'p'), lv: 4 }], materialOf(d, role(d)))!;
    expect(x.notes.every((n) => n.stac)).toBe(true);
    expect(x.notes.every((n) => n.hair && n.dynMark === 'p')).toBe(true);
    expect(x.goal.expr?.length).toBe(2);
    expect(x.goal.dynamics).toBeUndefined();
    expect(x.itemId).toContain(':x-artic-staccato');
  });
});

describe('the swing floor (owner, LBC Q4: VAR §2.8, VL §18)', () => {
  it('every swing value opens from ♩60, never from ♩90', () => {
    expect(SWING_FLOOR_BPM).toBe(60);
    for (const [lo] of Object.values(SWING_BPM)) expect(lo).toBe(60);
  });
});
