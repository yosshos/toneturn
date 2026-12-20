// SPEC-LEVEL-TEST-ADAPTIVE §6.6 (owner 2026-12-18): unconfirmed steps. Every placed step the level test did not play is
// "Not yet checked" until a clean take confirms it — its own, one that uses the feature it teaches (at or above its
// level), or one of a step that builds on it (hard prerequisite edges, transitively). A miss makes it an ordinary
// learning step and never lowers a placed level; nothing leaves the pool. The one selector (select.ts) offers the
// unconfirmed steps as quick confirmation takes: at most CONFIRM_PER_SESSION a session within CONFIRM_SHARE of its
// takes, the step that confirms the most first, every one within CONFIRM_WINDOW sessions when the set fits.
// Runs on the shared fake registry (tests/levelTest/fakeCatalogue.ts) and on the real catalogue.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { fakeCatalogue } from './levelTest/fakeCatalogue';
import { confirmOutcome, unconfirmedSteps, type UnconfirmedInput } from '../src/engine/practice/unconfirmed';
import { cleanAtTarget, confirmEdges, unconfirmedOf } from '../src/engine/practice/unconfirmedOf';
import { CONFIRM_PER_SESSION, CONFIRM_SHARE, CONFIRM_WINDOW, confirmCap, confirmCarriers, confirmWindow, pickBudget, pickSet, TAKES_PER_MINUTE, type SelectCand } from '../src/engine/drills/select';
import { families, specDrills, itemTargetBpm } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { testedLevelIds, techDifficulty } from '../src/engine/ladderFacts';
import type { ItemState } from '../src/engine/drills/types';

const DAY = '2026-12-18';

/** The fake registry's steps placed at `L` in every unit (the steps at or below L). */
function fakeInput(L: number, o: Partial<UnconfirmedInput> = {}): UnconfirmedInput {
  const { units, edges } = fakeCatalogue();
  const steps = units.flatMap((u) => u.steps);
  const lv = new Map(steps.map((s) => [s.id, s.level]));
  return {
    placed: new Map(steps.filter((s) => s.level <= L).map((s) => [s.id, s.level])),
    levelOf: (s) => lv.get(s) ?? null,
    clean: new Set(),
    played: new Set(),
    edges,
    ...o,
  };
}

describe('§6.6 the placed steps\' states (fake registry)', () => {
  it('nothing played: every placed step is Not yet checked; none is dropped, none is learning', () => {
    const inp = fakeInput(4);
    const r = unconfirmedSteps(inp);
    expect(r.state.size).toBe(inp.placed.size);
    for (const v of r.state.values()) expect(v).toBe('unconfirmed');
    expect(r.learning.size).toBe(0);
    expect(r.order.length).toBe(inp.placed.size);
  });
  it('confirm by the harder step (owner 2026-12-20): `confirms(step)` lists the unconfirmed steps a clean take of it confirms, never itself', () => {
    const inp = fakeInput(4);
    const r = unconfirmedSteps(inp);
    const carrierOf = r.order[0];
    const got = r.confirms(carrierOf);
    expect(got).not.toContain(carrierOf);
    expect(got.length).toBe((r.covers.get(carrierOf) ?? 1) - 1);
    for (const x of got) expect(r.state.get(x)).toBe('unconfirmed');
  });
  it('one clean take confirms the step itself', () => {
    const r = unconfirmedSteps(fakeInput(4, { clean: new Set(['scales-a-2']) }));
    expect(r.state.get('scales-a-2')).toBe('confirmed');
    expect(r.state.get('scales-a-3')).toBe('unconfirmed');
  });
  it('along prerequisites: a clean comping step confirms the chord step it builds on (and nothing unrelated)', () => {
    const r = unconfirmedSteps(fakeInput(4, { clean: new Set(['comping-a-3']), played: new Set(['comping-a-3']) }));
    expect(r.state.get('chords-a-3')).toBe('confirmed');
    expect(r.state.get('chords-b-3')).toBe('unconfirmed');
    expect(r.state.get('chords-a-2')).toBe('unconfirmed');
    // the played step itself is shown by its own ladder (not in `state`), and it is not a learning step
    expect(r.state.has('comping-a-3')).toBe(false);
    expect(r.learning.has('comping-a-3')).toBe(false);
  });
  it('transitively: A → B → C, a clean C confirms A and B', () => {
    const edges = [{ to: 'x-2', from: ['x-1'] }, { to: 'x-3', from: ['x-2'] }];
    const r = unconfirmedSteps({ placed: new Map([['x-1', 1], ['x-2', 2]]), levelOf: (s) => Number(s.slice(2)), clean: new Set(['x-3']), played: new Set(['x-3']), edges });
    expect(r.state.get('x-1')).toBe('confirmed');
    expect(r.state.get('x-2')).toBe('confirmed');
  });
  it('an OR edge (several sources) confirms none of them', () => {
    const r = unconfirmedSteps({ placed: new Map([['p', 1], ['q', 1]]), levelOf: () => 1, clean: new Set(['z']), played: new Set(['z']), edges: [{ to: 'z', from: ['p', 'q'] }] });
    expect(r.state.get('p')).toBe('unconfirmed');
    expect(r.state.get('q')).toBe('unconfirmed');
  });
  it('by feature: a clean step that uses F at or above the teacher\'s level confirms the teacher; below it does not', () => {
    const teacherOf = { 'feat:x': 'chords-b-2' };
    const usesOf = (s: string) => (s.startsWith('arps-a-') ? ['feat:x'] : []);
    const hi = unconfirmedSteps(fakeInput(4, { clean: new Set(['arps-a-4']), played: new Set(['arps-a-4']), teacherOf, usesOf }));
    expect(hi.state.get('chords-b-2')).toBe('confirmed');
    const lo = unconfirmedSteps(fakeInput(4, { clean: new Set(['arps-a-1']), played: new Set(['arps-a-1']), teacherOf, usesOf }));
    expect(lo.state.get('chords-b-2')).toBe('unconfirmed');
  });
  it('a miss: an ordinary learning step; no other step and no placed level changes (never lowered)', () => {
    const inp = fakeInput(4, { played: new Set(['scales-a-3']) });
    const before = new Map(inp.placed);
    const r = unconfirmedSteps(inp);
    expect(r.learning.has('scales-a-3')).toBe(true);
    expect(r.state.has('scales-a-3')).toBe(false);
    expect(confirmOutcome(false)).toBe('learning');
    expect(confirmOutcome(true)).toBe('confirmed');
    expect(inp.placed).toEqual(before);
    for (const [k, v] of r.state) if (k !== 'scales-a-3') expect(v).toBe('unconfirmed');
  });
  it('the order: the step whose clean take confirms the most comes first (the higher step of each chain)', () => {
    const r = unconfirmedSteps(fakeInput(4));
    expect(r.covers.get('comping-a-4')).toBe(2);
    expect(r.covers.get('chords-a-4')).toBe(1);
    expect(r.order.indexOf('comping-a-4')).toBeLessThan(r.order.indexOf('chords-a-4'));
    expect(r.covers.get(r.order[0])).toBe(Math.max(...r.covers.values()));
  });
});

describe('§6.6 the confirmation cap and window (the one selector)', () => {
  it('the cap: CONFIRM_PER_SESSION, never more than CONFIRM_SHARE of the session\'s takes', () => {
    for (const min of [0, 2, 3, 5, 10, 15, 20, 30, 60, 120]) {
      const cap = confirmCap(min);
      expect(cap).toBeLessThanOrEqual(CONFIRM_PER_SESSION);
      expect(cap).toBeLessThanOrEqual(CONFIRM_SHARE * Math.round(min * TAKES_PER_MINUTE) + 1e-9);
    }
    expect(confirmCap(15)).toBe(2);
    expect(confirmCap(3)).toBe(0);
  });
  it('the window: a set that fits is offered within CONFIRM_WINDOW sessions; a larger one says it stretches', () => {
    expect(confirmWindow(CONFIRM_WINDOW * 2, 2)).toEqual({ sessions: CONFIRM_WINDOW, stretch: false });
    expect(confirmWindow(CONFIRM_WINDOW * 2 + 1, 2).stretch).toBe(true);
    expect(confirmWindow(0, 2)).toEqual({ sessions: 0, stretch: false });
  });
  it('carriers: the cap\'s largest `confirm`, then the higher step', () => {
    const c = (id: string, confirm: number, order: number) => ({ id, confirm, order });
    expect([...confirmCarriers([c('a', 1, 1), c('b', 3, 0), c('c', 1, 5), c('d', 2, 2)], 2)]).toEqual(['b', 'd']);
    expect(confirmCarriers([c('a', 1, 1)], 0).size).toBe(0);
  });
  it('pickBudget (the workout) and pickSet (the key session) hold at most the cap; the rest wait; the known steps stay in the pool', () => {
    const known: SelectCand[] = Array.from({ length: 6 }, (_, i) => ({ id: `k${i}`, order: i, gap: 0.4, last: '2026-12-15', week: 1, ready: true }));
    const unc: SelectCand[] = Array.from({ length: 6 }, (_, i) => ({ id: `u${i}`, order: 10 + i, gap: 0, last: '', week: 0, ready: true, confirm: 1 + (i % 3) }));
    const budget = pickBudget([...known, ...unc].map((x) => ({ ...x, group: x.id, minutes: 2 })), 20, DAY, 1, 2);
    expect(budget.filter((id) => id.startsWith('u')).length).toBeLessThanOrEqual(2);
    expect(budget.some((id) => id.startsWith('k'))).toBe(true);
    const none = pickBudget([...known, ...unc].map((x) => ({ ...x, group: x.id, minutes: 2 })), 20, DAY, 1, 0);
    expect(none.some((id) => id.startsWith('u'))).toBe(false);
    const set = pickSet([...known, ...unc], 4, DAY, 1, false, 2);
    expect(set.set.filter((id) => id.startsWith('u')).length).toBeLessThanOrEqual(2);
    expect(set.set.filter((id) => id.startsWith('u')).length).toBeGreaterThan(0);
  });
  it('sim: 20 unconfirmed steps, 15-minute sessions — each offered within CONFIRM_WINDOW sessions; no session over the cap', () => {
    const known: SelectCand[] = Array.from({ length: 8 }, (_, i) => ({ id: `k${i}`, order: i, gap: 0.3, last: '2026-12-10', week: 1, ready: true }));
    let open: SelectCand[] = Array.from({ length: 20 }, (_, i) => ({ id: `u${i}`, order: 10 + i, gap: 0, last: '', week: 0, ready: true, confirm: 1 }));
    const cap = confirmCap(15);
    const offeredAt = new Map<string, number>();
    for (let s = 1; s <= CONFIRM_WINDOW && open.length; s++) {
      const picked = pickBudget([...known, ...open].map((x) => ({ ...x, group: x.id, minutes: x.confirm ? 1 : 3 })), 15, DAY, 1, cap);
      const conf = picked.filter((id) => id.startsWith('u'));
      expect(conf.length, `session ${s}`).toBeLessThanOrEqual(cap);
      for (const id of conf) offeredAt.set(id, s);
      open = open.filter((x) => !conf.includes(x.id));
    }
    expect(open.map((x) => x.id)).toEqual([]);
    expect(offeredAt.size).toBe(20);
  });
});

describe('§6.6 on the real catalogue (piano)', () => {
  const fams = families('piano');
  it('the confirmation edges are single-source tech edges between real steps', () => {
    const ids = new Set(fams.flatMap((f) => f.levels.map((l) => l.id)));
    const es = confirmEdges();
    expect(es.length).toBeGreaterThan(0);
    for (const e of es) {
      expect(e.from.length).toBeGreaterThan(0);
      expect(e.to.startsWith('tech:')).toBe(false);
    }
    // most edges name catalogue steps (a few name steps of other instruments)
    expect(es.filter((e) => ids.has(e.to)).length).toBeGreaterThan(0);
  });
  it('a placed learner with no takes: every placed step is Not yet checked; the test\'s clean steps are Placed', () => {
    const f = fams.find((x) => x.levels.length >= 4)!;
    const start = f.levels[3].level;
    const starts = { [f.id]: start };
    const below = testedLevelIds(f.levels, start, techDifficulty);
    expect(below.size).toBeGreaterThan(0);
    const r = unconfirmedOf({ inst: 'piano', starts, items: {}, order: 'fifths-up' });
    for (const id of below) expect(r.state.get(id), id).toBe('unconfirmed');
    const one = [...below][0];
    const r2 = unconfirmedOf({ inst: 'piano', starts, items: {}, order: 'fifths-up', testClean: [`tech:${one}`] });
    expect(r2.state.get(one)).toBe('confirmed');
  });
  it('a clean take at the target in practice confirms the step; a miss makes it a learning step', () => {
    const f = fams.find((x) => x.levels.length >= 4)!;
    const starts = { [f.id]: f.levels[3].level };
    const l = f.levels[0];
    const d = specDrills(l, 0, 'fifths-up')[0];
    const cleanItems: Record<string, ItemState> = { [d.itemId]: { ...newItem(d), takes: 2, cleanBpm: itemTargetBpm(d), targetBpm: itemTargetBpm(d), passLog: [{ at: DAY, bpm: itemTargetBpm(d) }] } };
    expect(cleanAtTarget(cleanItems[d.itemId])).toBe(true);
    const r = unconfirmedOf({ inst: 'piano', starts, items: cleanItems, order: 'fifths-up' });
    expect(r.state.has(l.id)).toBe(false);
    expect(r.learning.has(l.id)).toBe(false);
    const missItems: Record<string, ItemState> = { [d.itemId]: { ...newItem(d), takes: 1, cleanBpm: 0 } };
    const m = unconfirmedOf({ inst: 'piano', starts, items: missItems, order: 'fifths-up' });
    expect(m.learning.has(l.id)).toBe(true);
  });
});

describe('§6.6 a step the input cannot measure (mic-blind on a microphone)', () => {
  it('stays Not yet checked and is never offered', () => {
    const r = unconfirmedSteps(fakeInput(4, { blind: (s) => s.startsWith('fingers-') }));
    expect(r.state.get('fingers-a-2')).toBe('unconfirmed');
    expect(r.order.some((s) => s.startsWith('fingers-'))).toBe(false);
    expect(r.covers.has('fingers-a-2')).toBe(false);
  });
});
