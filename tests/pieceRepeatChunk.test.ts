// Owner 2026-12-04 (Minuet in G, MIDI): "after about bar 16 the coach suddenly sent me back to the first 4 bars, no
// tempo". The repeat is played out in performance order: bars 17–20 are bars 1–4 again, a chunk of their own with no
// flow yet — so it started over at the untimed stages. A repeat of music already past its untimed stages goes straight
// to the ladder; it is named as the repeat.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, type PlanState } from '../src/engine/piece/coach';
import { flowTask, initFlow, preStageOf, repeatOf, type FlowState } from '../src/engine/piece/stages';

const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
const minuet = parseMusicXml(src('src/content/library/minuet-g-anh114.musicxml'));

describe('a repeat is not new material', () => {
  const plan0 = initPlan(minuet, { target: 100 }, '2026-12-04');
  const reps = plan0.order.map((id) => ({ id, first: repeatOf(plan0, minuet, id) })).filter((x) => x.first);
  it('the Minuet’s played-out repeat has chunks that repeat earlier ones, bar for bar', () => {
    expect(reps.length).toBeGreaterThan(0);
    for (const r of reps) {
      const c = plan0.chunks.find((x) => x.id === r.id)!;
      expect(minuet.bars[c.from].number).toBe(minuet.bars[r.first!.from].number);
    }
    // the first time through is no repeat
    expect(repeatOf(plan0, minuet, plan0.order[0])).toBeNull();
  });

  it('reaching the repeat after the first time is learned: the ladder, not the untimed stages again', () => {
    const r = reps[0];
    const first = r.first!;
    const plan: PlanState = {
      ...plan0,
      chunks: plan0.chunks.map((c) => (c.id === first.id ? { ...c, status: 'done', best: 100, tempo: 100 } : c.id === r.id ? { ...c, status: 'open', best: 0, tempo: 60 } : c.from < (plan0.chunks.find((x) => x.id === r.id)!.from) ? { ...c, status: 'done', best: 100 } : c)),
      cursor: r.id,
    };
    const flow: FlowState = { ...initFlow(minuet, plan, 'strict', true), chunks: { [first.id]: { probe: 0.97, hands: false, R: 0, L: 0, rubato: 1 } } };
    expect(preStageOf(plan, flow, minuet, r.id)).toBeNull();
    const ft = flowTask(plan, flow, minuet);
    expect(ft.task?.chunk).toBe(r.id);
    expect(ft.pre).toBeUndefined();
    expect(ft.stage).toBe('ladder');
  });

  it('"start from the end": a repeat met before its (locked) first time goes through the untimed stages (review B1)', () => {
    const plan = initPlan(minuet, { target: 100, backward: true }, '2026-12-04');
    const first = plan.order[0];
    expect(repeatOf(plan, minuet, first)?.status).toBe('locked');
    const flow = initFlow(minuet, plan, 'strict', true);
    expect(preStageOf(plan, flow, minuet, first)).toBe('probe');
    expect(flowTask(plan, flow, minuet).stage).toBe('probe');
    // every repeat opened while its first time is still locked
    for (const id of plan.order.filter((x) => repeatOf(plan, minuet, x))) {
      const pl: PlanState = { ...plan, chunks: plan.chunks.map((c) => (c.id === id ? { ...c, status: 'open' } : c.status === 'open' ? { ...c, status: 'locked' } : c)), cursor: id };
      expect(preStageOf(pl, initFlow(minuet, pl, 'strict', true), minuet, id), id).toBe('probe');
    }
  });

  it('"start from the end", the mirror: the earlier copy opens after the later copy is learned — the ladder (review 2 S2)', () => {
    const plan0b = initPlan(minuet, { target: 100, backward: true }, '2026-12-04');
    const pairs = plan0b.order.map((id) => ({ id, first: repeatOf(plan0b, minuet, id) })).filter((x) => x.first);
    expect(pairs.length).toBeGreaterThan(0);
    for (const r of pairs) {
      const plan: PlanState = { ...plan0b, chunks: plan0b.chunks.map((c) => (c.id === r.id ? { ...c, status: 'done', best: 100 } : c.id === r.first!.id ? { ...c, status: 'open' } : c.status === 'open' ? { ...c, status: 'locked' } : c)), cursor: r.first!.id };
      expect(preStageOf(plan, initFlow(minuet, plan, 'strict', true), minuet, r.first!.id), `${r.first!.id} after ${r.id}`).toBeNull();
    }
    // a later copy still open and itself past its untimed stages counts too
    const r = pairs[0];
    const plan: PlanState = { ...plan0b, chunks: plan0b.chunks.map((c) => (c.id === r.id || c.id === r.first!.id ? { ...c, status: 'open', best: 0 } : c)), cursor: r.first!.id };
    const fl = initFlow(minuet, plan, 'strict', true);
    expect(preStageOf(plan, fl, minuet, r.first!.id)).toBe('probe'); // both copies new: no endless back-and-forth
    const past: FlowState = { ...fl, chunks: { [r.id]: { probe: 0.97, hands: false, R: 0, L: 0, rubato: 1 } } };
    expect(preStageOf(plan, past, minuet, r.first!.id)).toBeNull();
  });

  it('a new section (not a repeat) still starts with the read-through', () => {
    const fresh = plan0.order.find((id) => id !== plan0.order[0] && !repeatOf(plan0, minuet, id))!;
    const plan: PlanState = { ...plan0, chunks: plan0.chunks.map((c) => (c.id === fresh ? { ...c, status: 'open' } : c)), cursor: fresh };
    expect(preStageOf(plan, initFlow(minuet, plan, 'strict', true), minuet, fresh)).toBe('probe');
  });
});
