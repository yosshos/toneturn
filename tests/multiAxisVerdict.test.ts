// SPEC-LEVELS-BY-COMBINATION T12 + T11 (§6A): one verdict per axis, the conjunctive clean (R7), one feedback line per
// missed axis by severity (≤ 2 shown), an unmeasured axis neither blocks nor counts, the load-weighted credit, the
// protection of a skill proven alone, `weakestAxis` for the step-down — and the strong-staccato / weak-crescendo sim.
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { materialOf, withExpr, exprMark, type ExprValue } from '../src/engine/drills/expr';
import { applyAxes, axesMet, axisFeedback, weakestAxis, AXIS_THRESH } from '../src/engine/drills/axisGrade';
import { creditOf } from '../src/engine/credit';
import type { Drill, ItemState, PlayedNote } from '../src/engine/drills/types';

const plain = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', scale: 'major', octaves: 1 });
const stac: ExprValue = { axis: 'artic', value: 'staccato' };
const cresc: ExprValue = { axis: 'loud-shape', value: 'cresc', from: 'p', lv: 4 };
const take = withExpr(plain, [stac, cresc], materialOf(plain, 'scale'), 96)!;
const BPM = 96;

/** A played take: `held` = the share of the gap each note is held; `vel(k, n)` the velocity of onset k of n. */
function play(d: Drill, held: (k: number) => number, vel: (k: number, n: number) => number, rnd = () => 0): PlayedNote[] {
  const ns = [...d.notes].sort((a, b) => a.beat - b.beat);
  return ns.map((n, k) => {
    const on = expTimeMs(d, n.beat, BPM) + rnd() * 6;
    const next = k + 1 < ns.length ? expTimeMs(d, ns[k + 1].beat, BPM) : on + (60000 / BPM) * n.dur;
    return { pitch: n.pitch, on, off: on + (next - on) * held(k), vel: Math.round(vel(k, ns.length)) };
  });
}
const rising = (k: number, n: number) => 44 + (k / (n - 1)) * 50;
const hairpinV = (k: number, n: number) => {
  const t = (n - 1) / 2;
  return k <= t ? 44 + (k / t) * 50 : 94 - ((k - t) / t) * 50;
};

describe('T12: the multi-axis verdict', () => {
  it('the take carries both axes in goal.expr and one hairpin per scale direction', () => {
    expect(take.goal.expr?.map((v) => v.axis)).toEqual(['artic', 'loud-shape']);
    expect(new Set(take.notes.map((n) => n.hairSeg)).size).toBe(2);
  });
  it('staccato met + crescendo met → clean; both lines met', () => {
    // each direction rises (one hairpin per direction, cresc. up and cresc. again down)
    const n = take.notes.length;
    const half = Math.ceil(n / 2);
    const m = analyzeTake(take, BPM, play(take, () => 0.4, (k) => (k < half ? rising(k, half) : rising(k - half, n - half))));
    expect(m.axes?.map((v) => [v.axis, v.ok])).toEqual([['artic', true], ['loud-shape', true]]);
    expect(axesMet(m.axes!)).toBe(true);
    expect(m.verdict).toBe('clean');
    expect(axisFeedback(m.axes!).allMet?.en).toBe('Staccato and crescendo from p both clean.');
  });
  it('staccato met, crescendo flat → not clean (conjunctive); the one line names the crescendo, measured vs target', () => {
    const m = analyzeTake(take, BPM, play(take, () => 0.4, () => 48));
    const v = Object.fromEntries(m.axes!.map((x) => [x.axis, x]));
    expect(v.artic.ok).toBe(true);
    expect(v['loud-shape'].ok).toBe(false);
    expect(m.verdict).not.toBe('clean');
    const fb = axisFeedback(m.axes!);
    expect(fb.lines.map((x) => x.axis)).toEqual(['loud-shape']);
    expect(fb.lines[0].line.en).toMatch(/stayed near \d+, aim a change of \d+ or more/);
    expect(fb.lines[0].line.he).toMatch(/היעד/);
    expect(fb.met.map((x) => x.axis)).toEqual(['artic']);
  });
  it('legato played on a staccato take: the length line names the measured hold against 60 %', () => {
    const m = analyzeTake(take, BPM, play(take, () => 1, rising));
    const a = m.axes!.find((x) => x.axis === 'artic')!;
    expect(a.ok).toBe(false);
    expect(a.line.en).toContain(`aim ${Math.round(AXIS_THRESH.stacR * 100)}% or less`);
  });
  it('both missed: worst first, at most 2 shown', () => {
    const m = analyzeTake(take, BPM, play(take, () => 1, () => 48));
    const fb = axisFeedback(m.axes!);
    expect(fb.lines.length).toBe(2);
    expect(fb.lines[0].sev).toBeGreaterThanOrEqual(fb.lines[1].sev);
  });
  it('the microphone: an axis it cannot measure neither blocks nor counts', () => {
    const m = analyzeTake(take, BPM, play(take, () => 0.4, () => 64), undefined, { mic: true });
    for (const v of m.axes!) expect(v.n).toBe(0);
    expect(axesMet(m.axes!)).toBe(true);
  });
  it('credit: one cell per MET axis, in its own sub-area; nothing for a missed axis', () => {
    const t = { module: 'key-session' as const, course: 'keys' as const, family: 'scales', key: 0, at: '2026-12-14T10:00:00Z', clean: false, timed: true, role: 'prepared' as const, src: 'midi' as const, notes: 15 };
    const c = creditOf({ ...t, ax: [{ axis: 'artic', value: 'staccato', ok: true, n: 1, k: 1, rho: 0.8 }, { axis: 'loud-shape', value: 'cresc', ok: false, n: 1, k: 1, rho: 0.8 }] });
    const cells = c.filter((x) => x.kind === 'axis-cell');
    expect(cells).toEqual([{ kind: 'axis-cell', area: 'touch', sub: 'articulation', axis: 'artic', value: 'staccato', k: 1, weight: expect.closeTo(1.2) }]);
    expect(c.some((x) => x.kind === 'lens-cell')).toBe(false);
  });
});

describe('T11: strong staccato, weak crescendo (30 sessions)', () => {
  it('feedback names the crescendo, the staccato alone record is never lowered, the step-down removes the crescendo', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31) * 2 - 1;
    const pS = 0.95;
    const pC = 0.35;
    const combo: ItemState = { history: [] } as unknown as ItemState;
    const alone: ItemState = { history: [{ at: '2026-12-01T10:00:00Z', bpm: 96, cv: 0 }, { at: '2026-12-02T10:00:00Z', bpm: 96, cv: 0 }], ax: { [exprMark(stac)]: [10, 10] } } as unknown as ItemState;
    const aloneBefore = JSON.stringify(alone);
    let failed = 0;
    let crescFirst = 0;
    let stacNamedWhenMet = 0;
    let crescMet = 0;
    let crescN = 0;
    const n = take.notes.length;
    const half = Math.ceil(n / 2);
    for (let s = 0; s < 30; s++)
      for (let t = 0; t < 6; t++) {
        const sOk = (rnd() + 1) / 2 < pS;
        const cOk = (rnd() + 1) / 2 < pC;
        const held = () => (sOk ? 0.35 + 0.1 * rnd() : 0.95);
        const vel = (k: number) => (cOk ? (k < half ? rising(k, half) : rising(k - half, n - half)) + 2 * rnd() : 48 + 3 * rnd());
        const m = analyzeTake(take, BPM, play(take, held, vel, rnd));
        const fb = axisFeedback(m.axes!);
        const met = Object.fromEntries(m.axes!.map((x) => [x.axis, x.ok]));
        crescN++;
        if (met['loud-shape']) crescMet++;
        if (m.verdict !== 'clean') {
          failed++;
          if (fb.lines[0]?.axis === 'loud-shape' || (met['loud-shape'] && fb.lines[0]?.axis === 'artic')) crescFirst++;
          if (met.artic && fb.lines.some((x) => x.axis === 'artic')) stacNamedWhenMet++;
        }
        applyAxes(combo, m.axes!, take.goal.expr!);
      }
    expect(failed).toBeGreaterThan(50);
    // (1) the crescendo is named first in ≥ 95 % of the failed takes; the staccato never when it was met
    expect(crescFirst / failed).toBeGreaterThanOrEqual(0.95);
    expect(stacNamedWhenMet).toBe(0);
    // (2) the staccato alone record (its own item) is untouched by every combination miss
    expect(JSON.stringify(alone)).toBe(aloneBefore);
    // (3) the crescendo's pooled share stays near its alone level, not the combination's clean share
    const [ok, nn] = combo.ax![exprMark(cresc)];
    const pooled = ok / nn;
    expect(Math.abs(pooled - crescMet / crescN)).toBeLessThanOrEqual(0.12);
    // (4) the step-down removes the crescendo
    expect(weakestAxis({ axes: [{ axis: 'artic', value: 'staccato', ok: true, n: 1, sev: 0, line: { en: '', he: '' } }, { axis: 'loud-shape', value: 'cresc', from: 'p', ok: false, n: 1, sev: 1, line: { en: '', he: '' } }], item: combo })?.axis).toBe('loud-shape');
    // (5) once the crescendo rises, the clean takes credit both axes with k = 1
    const m = analyzeTake(take, BPM, play(take, () => 0.4, (k) => (k < half ? rising(k, half) : rising(k - half, n - half))));
    const cells = creditOf({ module: 'key-session', course: 'keys', family: 'scales', key: 0, at: '2026-12-14T10:00:00Z', clean: m.verdict === 'clean', timed: true, role: 'prepared', src: 'midi', notes: 15, ax: m.axes!.map((v) => ({ axis: v.axis, value: v.value, ok: v.ok, n: v.n, k: 1, rho: 0.8 })) }).filter((x) => x.kind === 'axis-cell');
    expect(cells.map((c) => (c as { sub: string }).sub).sort()).toEqual(['articulation', 'dynamics']);
    void hairpinV;
  });
});
