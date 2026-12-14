// Owner 2026-12-14 (axis independence): an axis opens by the learner's level in the axis's OWN sub-area — never by the
// course level, never by the material's area. The "count follows the weakest area" rule limits how many axes stack in a
// take; it never decides which are open.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { AXIS_INFO, exprCandidates, exprOpen, materialOf, type ExprValue } from '../src/engine/drills/expr';
import { comboRoom, kCap, loadIn } from '../src/engine/drills/load';
import { generate } from '../src/engine/drills/generate';
import type { PianoSubId } from '../src/engine/subAreas';

const TIME: PianoSubId[] = ['pulse', 'subdivision'];
const TOUCH: PianoSubId[] = ['dynamics', 'articulation', 'balance', 'pedal'];
/** Course Level 1 (few pieces, little Solo or Harmony), Time at L4, Touch at L0. */
const learner: Partial<Record<PianoSubId, number>> = { pulse: 4, subdivision: 4, dynamics: 0, articulation: 0, balance: 0, pedal: 0, hands: 0, scales: 1, lines: 0 };
const W = (s: PianoSubId) => learner[s] ?? 1;
// an L1 scale in 8ths (the material that is easy for the Time axes)
const scale = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', octaves: 2 } as never);

describe('sim: course L1, Time L4, Touch L0', () => {
  const xs = exprCandidates(scale, { W, role: 'scale', bpm: 100, sub: 'scales', placeBase: true, clickLv: 3 });
  const timeOf = (v: ExprValue) => TIME.includes(AXIS_INFO[v.axis].sub);
  const touchOf = (v: ExprValue) => TOUCH.includes(AXIS_INFO[v.axis].sub);
  it('place and the Time axes are offered on the L1 scale', () => {
    const axes = new Set(xs.filter(timeOf).map((v) => v.axis));
    expect(axes.has('place')).toBe(true);
    expect(axes.has('click')).toBe(true);
    // every Time value the material opens at or below L4 is offered (the course level never holds one back)
    const m = materialOf(scale, 'scale');
    for (const v of xs.filter(timeOf)) expect(exprOpen(v, m)!, `${v.axis}:${v.value}`).toBeLessThanOrEqual(4);
  });
  it('the Touch axes are not, beyond what Touch L0 itself opens', () => {
    const m = materialOf(scale, 'scale');
    for (const v of xs.filter(touchOf)) expect(exprOpen(v, m), `${v.axis}:${v.value}`).toBe(0);
    expect(xs.some((v) => v.axis === 'loud-shape' || v.axis === 'artic-shape' || v.axis === 'balance' || v.axis === 'pedal')).toBe(false);
  });
  it('raising the course level (every other sub-area) changes nothing while Time and Touch stay put', () => {
    const W2 = (s: PianoSubId) => (TIME.includes(s) || TOUCH.includes(s) ? learner[s]! : 8);
    const ys = exprCandidates(scale, { W: W2, role: 'scale', bpm: 100, sub: 'scales', placeBase: true, clickLv: 3 });
    expect(ys.map((v) => `${v.axis}:${v.value}`).sort()).toEqual(xs.map((v) => `${v.axis}:${v.value}`).sort());
  });
  it('each axis reads only its own sub-area: lowering Touch never closes a Time axis, and the reverse', () => {
    const only = (sub: PianoSubId, lv: number) => exprCandidates(scale, { W: (s) => (s === sub ? lv : 0), role: 'scale', bpm: 100, sub: 'scales', placeBase: true, clickLv: 3 });
    for (const v of only('pulse', 4)) expect(['pulse', 'dynamics', 'articulation', 'balance', 'pedal', 'subdivision'].includes(AXIS_INFO[v.axis].sub) && (AXIS_INFO[v.axis].sub === 'pulse' || exprOpen(v, materialOf(scale, 'scale')) === 0)).toBe(true);
    expect(only('pulse', 4).some((v) => v.axis === 'place')).toBe(true);
    expect(only('dynamics', 8).some((v) => v.axis === 'place')).toBe(false);
  });
  it('the weakest-area rule limits HOW MANY stack, never WHICH are open', () => {
    // K follows the weakest credited area of the take: a Touch L0 value in the take holds the count to 1
    const li = loadIn(scale, { W: learner, mastered: new Set(), cleanNps: 4, targetNps: 4, role: 'scale' });
    const place = xs.find((v) => v.axis === 'place')!;
    const loud = xs.find((v) => v.axis === 'loud');
    expect(kCap(0)).toBe(1);
    if (loud) expect(comboRoom([loud], place, li)).toBe(false);
    // yet both stay offered one at a time
    expect(xs).toContainEqual(place);
    if (loud) expect(xs).toContainEqual(loud);
  });
  it('the hand split opens by the learner’s Hands level, not the item’s tier (coach wiring)', () => {
    const src = readFileSync('src/engine/drills/coach.ts', 'utf8');
    expect(src).toMatch(/axesFor\(pd, c0\.subW\?\.hands \?\? ctier/);
    // and the expression values by each axis's own sub-area (subW), the item tier only where no level is known
    expect(src).toMatch(/const subW = \(sub: PianoSubId\) => c0\.subW\?\.\[sub\] \?\? tierW;/);
  });
});
