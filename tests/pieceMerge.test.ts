// SPEC-PIECE-TOUCH v0.2 §8, §9 T7: the migration of existing learned pieces when the touch layer arrives (coach.ts
// withTouchLayer, once: the first read that gives the plan its touch layer) and the merge that never loses the mark.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, layersOpen, withTouchLayer, type PlanState } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { initFlow, type FlowState } from '../src/engine/piece/stages';
import { mergeStoredPiece } from '../src/engine/piece/pieceMerge';
import type { StoredPiece } from '../src/storage/pieceStore';

const cz = parseMusicXml(readFileSync('src/content/library/czerny-599-21.musicxml', 'utf-8'));
const bach = parseMusicXml(readFileSync('src/content/library/bach-applicatio-994.musicxml', 'utf-8'));
const RUN_AT = '2026-12-12T09:00:00.000Z';
/** A plan learned before the touch layer existed: its whole run at the target logged, no `touch`. */
const learnedOld = (p: typeof cz): PlanState => {
  const s = adoptBalanced(initPlan(p, { target: 96 }, '2026-12-12'), p, 'piece:m');
  return { ...s, done: true, log: [{ at: RUN_AT, chunk: 'w', tempo: 96, acc: 1, clean: true, from: 0, to: p.bars.length - 1, full: '2026-12-12' }] };
};
const flowWith = (p: typeof cz, plan: PlanState, done: (i: number) => boolean): FlowState => {
  const f = initFlow(p, plan, 'strict', true);
  return { ...f, chunks: Object.fromEntries(f.marked.map((id, i) => [id, { music: { streak: 2, done: done(i) } }])) };
};

describe('T7 migration and merge', () => {
  it('a plan already fully learned (the ornaments) keeps its mark, as v1', () => {
    const s0 = { ...learnedOld(bach), full: { at: RUN_AT, tempo: 72 } };
    const s = withTouchLayer(s0, bach, { level: 1, voicing: false, flow: null });
    expect(s.full).toEqual({ at: RUN_AT, tempo: 72, v: 1 });
    expect(layersOpen(s)).toBe(false);
  });
  it('a learned plan with every marked chunk past its music stage and no ornaments gets the mark, migrated', () => {
    const s0 = learnedOld(cz);
    const s = withTouchLayer(s0, cz, { level: 1, voicing: false, flow: flowWith(cz, s0, () => true) });
    expect(s.touch?.bars.length).toBeGreaterThan(0);
    expect(s.full).toEqual({ at: RUN_AT, tempo: 96, v: 2, migrated: true });
  });
  it('a learned plan with a marked chunk not done gets no mark: the step is offered', () => {
    const s0 = learnedOld(cz);
    const s = withTouchLayer(s0, cz, { level: 1, voicing: false, flow: flowWith(cz, s0, (i) => i > 0) });
    expect(s.full).toBeUndefined();
    expect(layersOpen(s)).toBe(true);
  });
  it('only once: a plan that already has its touch layer is never migrated later (a piece learned under the new rule)', () => {
    const s0 = withTouchLayer({ ...learnedOld(cz), done: false }, cz, { level: 1, voicing: false, flow: null });
    const later = withTouchLayer({ ...s0, done: true }, cz, { level: 1, voicing: false, flow: flowWith(cz, s0, () => true) });
    expect(later.full).toBeUndefined();
    // and idempotent: the same layer, the same plan object
    expect(withTouchLayer(later, cz, { level: 1, voicing: false })).toBe(later);
  });
  it('the merge keeps the earlier mark of the two copies, with its version', () => {
    const base = { id: 'm', title: 't', piece: cz, addedAt: '2026-12-01' } as unknown as StoredPiece;
    const a = { ...base, plan: { ...learnedOld(cz), full: { at: '2026-12-13T10:00:00.000Z', tempo: 96, v: 2 as const, migrated: true as const } } };
    const b = { ...base, plan: learnedOld(cz) };
    expect(mergeStoredPiece(a, b).plan.full).toEqual(a.plan.full);
    expect(mergeStoredPiece(b, a).plan.full).toEqual(a.plan.full);
  });
});
