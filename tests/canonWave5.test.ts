// The piano canon, wave 5 (owner 2026-12-07, canon-approval §5; memory variation-layer-licks-dynamics): ONE variation-axis
// table (variationAxes.ts) the selection engine rotates by itself — the axis this learner used least first, counted over
// every key — with stacking from tier 4 (two axes) and tier 6 (three). Every built axis has a transform the engine offers;
// no axis is a chip only. Each variation take is its own item.

import type { ExprValue } from '../src/engine/drills/expr';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { chartKind } from '../src/engine/drills/chartDrills';
import { VARIATION_AXES, BUILT_AXES, CONSTRAINTS, axesFor, axisDrill, axisUse, type AxisVar } from '../src/engine/drills/variationAxes';
import { pickVariation, variationDrill, varyMark, axisOf, type VaryCtx } from '../src/engine/drills/variation';
import type { Drill, DrillSpec, ItemState, PlayedNote } from '../src/engine/drills/types';

const P = families('piano');
const lvl = (fam: string, id: string) => P.find((f) => f.id === fam)!.levels.find((l) => l.id === id)!;
const perfect = (d: Drill): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, d.startBpm), off: expTimeMs(d, n.beat + n.dur, d.startBpm) - 20, vel: 70 }));
const first = (fam: string, id: string, k = 0, key = 0): Drill => specDrills(lvl(fam, id), k, 'fifths-up').find((d) => d.spec.key === key)!;

describe('the table', () => {
  it('every axis has a class and a name; the held ones say why; the built ones are dynamics, touch, feel, register, rhythm, licks, colour', () => {
    expect(VARIATION_AXES.length).toBeGreaterThanOrEqual(28);
    expect(new Set(VARIATION_AXES.map((a) => a.id)).size).toBe(VARIATION_AXES.length);
    for (const a of VARIATION_AXES) expect(a.built || !!a.held, a.id).toBe(true);
    // B11: the improvisation constraint axes are built too (their transform is the constraint take)
    // SPEC-VARIATION-STEPS §9–§10: note pool, target, space, sequence, time feel (improvisation constraints)
    // owner 2026-12-17 late: the voicing route and its start voicing (voicingRoutes.ts)
    // SPEC-IMPROV-FOLD Appendix A.2: an axis whose every row is a studio challenge's rule is built, but served only when a
    // challenge asks: the engine never draws it by itself, so it is listed apart from the axes it rotates
    const challengeOnly = BUILT_AXES.filter((id) => {
      const rows = CONSTRAINTS.filter((c) => c.axis === id);
      return rows.length > 0 && rows.every((c) => c.challenge);
    });
    expect([...challengeOnly].sort()).toEqual(['left-hand', 'note-choice', 'phrase-shape', 'phrase-start', 'rhythm-grid']);
    expect(BUILT_AXES.filter((id) => !challengeOnly.includes(id)).sort()).toEqual(['colour', 'density-contrast', 'dynamics', 'feel', 'hand-split', 'interval-set', 'licks', 'note-pool', 'register', 'rhythm', 'route', 'sequence', 'skip-step', 'space', 'start', 'target', 'time-feel', 'touch']);
    for (const c of ['parameter', 'organisation', 'material', 'progression', 'memory', 'constraint']) expect(VARIATION_AXES.some((a) => a.cls === c), c).toBe(true);
  });
});

describe('the transforms of the built axes', () => {
  it('register and rhythm on a scale (swing is the expression table\'s time axis now); each its own item, a perfect take clean in 12 keys', () => {
    for (let key = 0; key < 12; key++) {
      const d = generate({ ...lvl('scales', 'scales-1').specs[0], key } as DrillSpec);
      const ax = axesFor(d);
      expect(ax.map((a) => a.kind).sort(), `key ${key}`).toEqual(['reg', 'rhy']);
      for (const a of ax) {
        const v = axisDrill(d, a)!;
        expect(v.itemId).not.toBe(d.itemId);
        expect(v.itemId.startsWith(d.itemId)).toBe(true);
        expect(analyzeTake(v, v.startBpm, perfect(v)).verdict, `${a.kind} key ${key}`).toBe('clean');
      }
    }
  });
  it('the dominant colour (♯9) only on V7/iii and V7/vi, rootless and two-hand, never shells or the default', () => {
    const at = (ref: string, v: 'shell' | 'rootless' | 'two-hand') => generate({ family: 'k-cadlib', kind: chartKind(ref, v, 'whole'), hands: 'L', key: 0, swing: true } as DrillSpec);
    for (const ref of ['set:w4-v-iii', 'set:w4-iiv-vi']) {
      for (const v of ['rootless', 'two-hand'] as const) {
        const d = at(ref, v);
        const c = axesFor(d).find((a) => a.kind === 'colour');
        expect(c, `${ref} ${v}`).toBeTruthy();
        const x = axisDrill(d, c as AxisVar)!;
        expect(x.itemId).toBe(`${d.itemId}:col-s9`);
        expect(x.notes.map((n) => n.pitch)).not.toEqual(d.notes.map((n) => n.pitch));
      }
      expect(axesFor(at(ref, 'shell')).some((a) => a.kind === 'colour')).toBe(false);
    }
    for (const ref of ['set:w4-v-ii', 'set:w4-v-I', 'set:w4-bd-I']) expect(axesFor(at(ref, 'rootless')).some((a) => a.kind === 'colour'), ref).toBe(false);
  });
  it('chords never take feel or register (one line at a time only)', () => {
    const d = first('k-sharm', 'k-sharm-13');
    expect(axesFor(d).filter((a) => a.kind === 'reg')).toEqual([]);
  });
});

describe('the engine rotates the axes by itself', () => {
  const d = generate({ ...lvl('scales', 'scales-1').specs[0], key: 0 } as DrillSpec);
  const base = (o: Partial<VaryCtx>): VaryCtx => ({
    itemId: d.itemId, hist: ['straight', 'straight'], had: { expr: 1, lick: 1 }, seed: 0, expr: [{ axis: 'loud-shape', value: 'hairpin', from: 'p' }, { axis: 'artic', value: 'staccato' }] as ExprValue[], lick: null,
    take: { kind: 'main', stage: null, stageInfo: { kind: 'speed' } }, acquired: true, axes: axesFor(d), ...o,
  });
  it('the least-used axis first: with dynamics, touch and rhythm used, register comes', () => {
    const use = { dynamics: 9, touch: 9, feel: 9, rhythm: 9 };
    const picks = Array.from({ length: 40 }, (_, s) => pickVariation(base({ seed: s, use }))).filter(Boolean);
    expect(picks.length).toBeGreaterThan(10);
    for (const v of picks) expect(axisOf(v!), varyMark(v)).toBe('register');
  });
  it('over many visits every built axis that fits comes up (no chip needed)', () => {
    const seen = new Set<string>();
    for (let s = 0; s < 200; s++) {
      const v = pickVariation(base({ seed: s }));
      if (v) seen.add(axisOf(v));
    }
    expect([...seen].sort()).toEqual(['dynamics', 'register', 'rhythm', 'touch']);
  });
  it('expression values stack while the load model has room (SPEC-VARIATION-LOAD); the drill is built through all', () => {
    const use = { touch: 9, feel: 9, register: 9, rhythm: 9 };
    const v1 = Array.from({ length: 40 }, (_, s) => pickVariation(base({ seed: s, use }))).find((v) => v && v.kind === 'expr');
    expect(v1?.kind === 'expr' && v1.c.length).toBe(1);
    const v6 = Array.from({ length: 40 }, (_, s) => pickVariation(base({ seed: s, use, exprRoom: (S) => S.length < 2, exprWOf: () => 6 }))).find((v) => v && v.kind === 'expr');
    expect(v6?.kind === 'expr' && v6.c.length).toBe(2);
    const lv = lvl('scales', 'scales-1');
    const built = variationDrill(d, v6!, lv, 0, 1)!;
    expect(built.drill.itemId.split(':').length).toBe(d.itemId.split(':').length + 2);
    // both values in the one take: the hairpin and the staccato written on the notes
    expect(built.drill.goal.expr?.length).toBe(2);
    expect(built.drill.notes.every((n) => n.stac && n.hair)).toBe(true);
  });
  it('the use is counted over every key from the variation items', () => {
    const items = { 'a:x-lshape-hairpin-p': { takes: 3 }, 'b:x-artic-staccato': { takes: 2 }, 'c:x-swing-triplet': { takes: 1 }, 'd:x-artic-staccato:x-loud-p': { takes: 5 }, 'k-keylick:x': { takes: 4 } } as unknown as Record<string, ItemState>;
    // a combination counts once for each of its axes
    expect(axisUse(items)).toEqual({ dynamics: 8, touch: 7, feel: 1, licks: 4 });
  });
});
