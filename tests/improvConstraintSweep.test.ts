// B11e (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §5.3, owner 2026-12-13, memory improv-constraint-variety): every
// improvisation round gets a slightly different rule set — a combination of the constraints open at the stage's level,
// drawn by the SAME selector as the Drills variety (pickVariation: least practised and weakest first). Per session:
// the rounds differ, no combination comes twice in a row, the least practised and the weakest axes are favoured, and a
// 30-minute session meets a density, a device duty and a texture or interval rule where the level opens them.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { STAGES } from '../src/engine/improv/stageLadder';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { CONSTRAINTS, CON_SESSION_SLOTS, axesFor, axisDrill, axisOfVar, conById, conFits, constraintsFor, sessionSlotOf, type AxisId, type AxisVar, type ConId } from '../src/engine/drills/variationAxes';
import { comboKey, pickVariation, variationDrill, varyMark, type Variation, type VaryCtx } from '../src/engine/drills/variation';
import { RULE_CARDS } from '../src/engine/ruleCards';
import { CONSTRAINT_LEGEND, constraintName, constraintShown, stageFactors, stageShadowRecord } from '../src/engine/improv/stageMeasure';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const stageDrill = (i: number, key = 0, salt?: string): Drill => {
  const st = STAGES[i];
  return generate({ family: 'k-istage', kind: 'is-stage', hands: st.lh === 'none' ? 'R' : 'RL', option: i, key, tempo: st.tempo[0], ...(st.mode === 'minor' ? { minor: true } : {}), ...(salt ? { salt } : {}) } as DrillSpec);
};
const isHarris = (i: number) => STAGES[i].cards.some((c) => c.split('|').includes('harris'));
const firstStage = (level: number, harris = false) => STAGES.findIndex((s, i) => s.level === level && s.sub === 'lines' && s.given && isHarris(i) === harris && s.form.kind !== 'quick');
const mainTake: VaryCtx['take'] = { kind: 'main', stage: null };
const cons = (v: Variation | null): ConId[] => (!v || v.kind !== 'axis' ? [] : [v.v, ...(v.plus ?? [])].flatMap((a) => (a.kind === 'con' ? [a.id] : [])));

interface Sim {
  rounds: string[];
  visits: number;
  varied: number;
  slots: Set<string>;
  firsts: ConId[];
}
/**
 * A 30-minute session over the stages of a level (round robin, a visit = one clean plain take, then the round's
 * constraint take when the selector draws one), with the learner's use and success fed back after every round.
 * `succ`: the share of constraint takes kept per axis (the learner's profile).
 */
function session(level: number, o: { harris?: boolean; use?: Partial<Record<AxisId, number>>; succ?: Partial<Record<AxisId, number>>; seed?: number } = {}): Sim {
  const idx = STAGES.map((_, i) => i).filter((i) => STAGES[i].level === level && STAGES[i].sub === 'lines' && (o.harris === undefined || isHarris(i) === o.harris));
  const use: Partial<Record<AxisId, number>> = { ...(o.use ?? {}) };
  const kept: Partial<Record<AxisId, [number, number]>> = {};
  const hist: Record<string, string[]> = {};
  const sim: Sim = { rounds: [], visits: 0, varied: 0, slots: new Set(), firsts: [] };
  let prevCombo: string | undefined;
  const hadSlots: Partial<Record<'density' | 'duty' | 'shape', number>> = {};
  let secs = 0;
  let k = 0;
  while (secs < 30 * 60) {
    const i = idx[k++ % idx.length];
    const d = stageDrill(i, 0, `s${k}`);
    const takeSecs = (d.beats * 60) / d.startBpm + 15;
    secs += takeSecs;
    const h = (hist[d.itemId] ??= []);
    h.push('straight');
    sim.visits++;
    const weak: Partial<Record<AxisId, number>> = {};
    for (const [a, [x, n]] of Object.entries(kept) as [AxisId, [number, number]][]) weak[a] = x / n;
    const v = pickVariation({ itemId: d.itemId, hist: h.slice(0, -1), had: { lens: 0, lick: 0 }, seed: o.seed ?? 7, lenses: [], lick: null, axes: axesFor(d, undefined, { acquired: true }), use, weak, tier: d.goal.stage!.level, take: mainTake, acquired: true, share: 'improv', level: d.goal.stage!.level, prevCombo, hadSlots });
    if (!v) continue;
    const built = variationDrill(d, v, { id: 'x', level: 1, title: d.title, specs: [] } as never, 0, h.length);
    expect(built, d.itemId).not.toBeNull();
    const mark = varyMark(v);
    h[h.length - 1] = mark;
    sim.varied++;
    sim.rounds.push(mark);
    if (sim.firsts.length === 0) sim.firsts.push(...cons(v));
    prevCombo = mark;
    secs += takeSecs;
    for (const id of cons(v)) {
      const c = conById(id);
      const a = axisOfVar({ kind: 'con', id });
      use[a] = (use[a] ?? 0) + 1;
      const s = sessionSlotOf(c);
      if (s) {
        sim.slots.add(s);
        hadSlots[s] = (hadSlots[s] ?? 0) + 1;
      }
      const p = o.succ?.[a] ?? 0.6;
      const r = (kept[a] ??= [0, 0]);
      r[0] += p;
      r[1] += 1;
    }
  }
  return sim;
}

describe('B11e: one table, one selector', () => {
  it('every constraint is a rule card with he / en names, a how line and a pass share; its axis is a row of the table', () => {
    for (const c of CONSTRAINTS) {
      const card = RULE_CARDS[c.card];
      expect(card, c.id).toBeDefined();
      expect(card.name.en.length > 0 && /[֐-׿]/.test(card.name.he) && /[֐-׿]/.test(card.how.he) && card.how.en.length > 0, c.id).toBe(true);
      expect(card.pass > 0 && card.pass <= 1, c.id).toBe(true);
    }
  });
  it('the shared selector favours the weakest axis too (Drills as well): equal use, the lower success wins', () => {
    const base = { itemId: 'x', hist: ['straight', 'straight'], had: { lens: 1, lick: 1 }, seed: 1, lenses: ['cresc' as const], lick: null, axes: [{ kind: 'feel' } as AxisVar], take: mainTake, acquired: true, since: 9 };
    // find a seed where the draw does not land on its straight third
    let seed = 1;
    while (!pickVariation({ ...base, seed })) seed++;
    const pick = (weak: Partial<Record<AxisId, number>>) => pickVariation({ ...base, seed, use: { dynamics: 3, feel: 3 }, weak });
    expect(pick({ dynamics: 0.2, feel: 0.9 })).toMatchObject({ kind: 'lens' });
    expect(pick({ dynamics: 0.9, feel: 0.2 })).toMatchObject({ kind: 'axis', v: { kind: 'feel' } });
    // no success evidence: the least used, as before
    expect(pickVariation({ ...base, seed, use: { dynamics: 5, feel: 1 } })).toMatchObject({ kind: 'axis', v: { kind: 'feel' } });
  });
  it('the stack grows with the level: 1 constraint, 2 from L4, 3 from L6', () => {
    for (const [L, n] of [[2, 1], [3, 1], [4, 2], [5, 2], [6, 3], [7, 3], [8, 3]] as const) {
      const s = session(L, { harris: false });
      const sizes = s.rounds.map((r) => r.split('+').length);
      expect(Math.max(...sizes), `L${L}`).toBe(n);
    }
  });
  it('stacked constraints always fit together (one per slot, no texture with a line rule or a duty)', () => {
    for (let L = 2; L <= 8; L++)
      for (const r of session(L).rounds) {
        const ids = r.split('+').map((m) => m.replace('con:', '') as ConId);
        for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) expect(conFits(conById(ids[a]), conById(ids[b])), r).toBe(true);
      }
  });
});

describe('B11e: the per-session sweep', () => {
  for (let L = 2; L <= 8; L++) {
    it(`L${L}: rounds differ, never the same combination back to back, and the session meets every open slot`, () => {
      const s = session(L);
      expect(s.rounds.length, `L${L} rounds`).toBeGreaterThanOrEqual(4);
      expect(new Set(s.rounds.map(comboKey)).size, `L${L} distinct`).toBeGreaterThanOrEqual(Math.min(3, s.rounds.length));
      for (let i = 1; i < s.rounds.length; i++) expect(comboKey(s.rounds[i]), `L${L} round ${i}`).not.toBe(comboKey(s.rounds[i - 1]));
      // the slots the level opens (on some stage of the level) are each met in the session
      const open = new Set(STAGES.map((st, i) => (st.level === L && st.sub === 'lines' ? i : -1)).filter((i) => i >= 0).flatMap((i) => constraintsFor(stageDrill(i).goal.stage!, { harris: isHarris(i), acquired: true }).map((c) => sessionSlotOf(c)).filter(Boolean)));
      for (const slot of CON_SESSION_SLOTS) if (open.has(slot)) expect(s.slots.has(slot), `L${L} ${slot}`).toBe(true);
    });
  }
  it('from L3 two visits in three are constrained', () => {
    for (let L = 3; L <= 8; L++) {
      const s = session(L);
      expect(s.varied / s.visits, `L${L}`).toBeGreaterThanOrEqual(2 / 3 - 0.05);
    }
  });
  it('the least practised axis is favoured', () => {
    // L5: a learner who has played the interval set and density a lot gets something else first
    const s = session(5, { harris: false, use: { 'interval-set': 40, 'density-contrast': 40, 'skip-step': 40 } });
    expect(s.firsts.map((id) => conById(id).axis)).not.toContain('interval-set');
  });
  it('the weakest axis is favoured', () => {
    // equal use; the learner keeps the duty least: it leads the first round (density and shape met later)
    // (every axis open at L3 equally used, SPEC-VARIATION-STEPS §9's axes included)
    const axes = [...new Set(CONSTRAINTS.map((c) => c.axis))];
    const use = Object.fromEntries(axes.map((x) => [x, 5])) as Partial<Record<AxisId, number>>;
    const a = session(3, { harris: false, use, succ: {} });
    const weakDuty = (s: Sim) => s.rounds.filter((r) => r.includes('duty')).length;
    const b = session(3, { harris: false, use, succ: { ...(Object.fromEntries(axes.map((x) => [x, 0.95])) as Partial<Record<AxisId, number>>), approach: 0.05 } });
    expect(weakDuty(b)).toBeGreaterThan(weakDuty(a));
  });
  it('a Harris stage never stacks a mode constraint', () => {
    for (let L = 6; L <= 8; L++) {
      const i = firstStage(L, true);
      if (i < 0) continue;
      expect(axesFor(stageDrill(i), undefined, { acquired: true }).some((a) => a.kind === 'con' && conById(a.id).slot === 'mode'), STAGES[i].code).toBe(false);
      for (const r of session(L, { harris: true }).rounds) expect(r.includes('con:colour'), r).toBe(false);
    }
  });
});

describe('B11e: a constraint take is its own item, measured in shadow', () => {
  it('suffixed id, the constraints in the goal, the plain verdict factors unchanged', () => {
    const i = firstStage(4);
    const d = stageDrill(i);
    const v: AxisVar = { kind: 'con', id: 'steps' };
    const c = axisDrill(d, v)!;
    expect(c.itemId).toBe(`${d.itemId}:con-steps`);
    expect(c.goal.stage!.constraints).toEqual([{ id: 'steps', card: 'steps' }]);
    const c2 = axisDrill(c, { kind: 'con', id: 'density' })!;
    expect(c2.itemId).toBe(`${d.itemId}:con-steps:con-density`);
    expect(c2.goal.stage!.constraints![1]).toMatchObject({ id: 'density', density: { block: 1, dense: 4 } });
    // a scale-step line in the right hand: the same stage factors on the plain take and the constraint take
    const g = d.goal.stage!;
    const bpm = d.startBpm;
    const top = (g.split ?? 60) + 12;
    const played: PlayedNote[] = [];
    for (let b = 0; b < d.beats - 0.5; b += 0.5) {
      const p = top + [0, 2, 4, 5, 7, 5, 4, 2][Math.round(b * 2) % 8];
      played.push({ pitch: p, on: expTimeMs(d, b, bpm), off: expTimeMs(d, b + 0.45, bpm), vel: 70 });
    }
    const mPlain = analyzeTake(d, bpm, played);
    const mCon = analyzeTake(c2, bpm, played);
    expect(mCon.stage!.constraints!.map((x) => x.id)).toEqual(['steps', 'density']);
    expect(mCon.stage!.constraints![0].kept).toBe(true);
    expect(mCon.stage!.constraints![1].kept).toBe(false);
    expect(stageFactors(mCon.stage!, c2.goal.stage!, bpm)).toEqual(stageFactors(mPlain.stage!, g, bpm));
    expect(mCon.verdict).toBe(mPlain.verdict);
  });
  it('the duty N falls with the level: 8 at L4–5, 4 at L6, 2 at L7, every chord at L8', () => {
    const at = (L: number) => axisDrill(stageDrill(firstStage(L)), { kind: 'con', id: L >= 5 ? 'duty-enc' : 'duty-chrom' })!.goal.stage!.constraints![0].every;
    expect([at(4), at(5), at(6), at(7), at(8)]).toEqual([8, 8, 4, 2, 'chord']);
  });
});


describe('B11f: the names and the debrief', () => {
  it('every constraint has an en and a he name; a duty names its N, Hebrew uses רמה never דרגה', () => {
    for (const c of CONSTRAINTS)
      for (const L of [2, 4, 6, 7, 8]) {
        const n = constraintName({ id: c.id, card: c.card, ...(c.slot === 'duty' ? { every: L >= 8 ? ('chord' as const) : L >= 7 ? 2 : L >= 6 ? 4 : 8 } : {}) });
        expect(n.en.length > 2 && /[\u0590-\u05ff]/.test(n.he), c.id).toBe(true);
        expect(n.he.includes('דרגה'), c.id).toBe(false);
      }
    expect(constraintName({ id: 'duty-enc', card: 'enclose-any', every: 4 }).en).toMatch(/every 4 bars$/);
    expect(constraintName({ id: 'duty-enc', card: 'enclose-any', every: 'chord' }).he).toMatch(/בכל אקורד$/);
    expect(CONSTRAINT_LEGEND.he).toContain('לא משפיע');
  });
  it('the debrief line: kept with its count, a miss with measured and target, never a zero', () => {
    const g = { constraints: [{ id: 'steps', card: 'steps' }, { id: 'density', card: 'density-contrast', density: { block: 2, dense: 5 } }, { id: 'duty-enc', card: 'enclose-any', every: 8 }] } as never;
    const m = { constraints: [ { id: 'steps', card: 'steps', ok: 18, total: 20, kept: true }, { id: 'density', card: 'density-contrast', ok: 3, total: 8, kept: false }, { id: 'duty-enc', card: 'enclose-any', ok: 0, total: 2, kept: false } ] } as never;
    const lines = constraintShown(m, g);
    expect(lines.map((l) => l.en)).toEqual(['Steps only: kept, 18 of 20', 'Dense bars, sparse bars, two and two: 3 of 8, aim 75%', 'Enclose a chord tone, every 8 bars: aim 75%']);
    for (const l of lines) {
      expect(/(^|\D)0 of|\b0\b/.test(l.en), l.en).toBe(false);
      expect(l.he).not.toMatch(/(^|[^\d])0([^\d%]|$)/);
    }
    // the shadow log keeps the round's results beside the stage measures
    expect(stageShadowRecord({ shadow: [], constraints: (m as { constraints: unknown[] }).constraints } as never, { code: '6u', level: 6, feel: 'swing' } as never, 110, 'miss', 'x')?.con).toHaveLength(3);
  });
});
