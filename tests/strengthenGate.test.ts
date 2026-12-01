// Spec review round 18: the classic workout's strengthen block (pathMastery.strengthenDrills) served every drill of a
// placed or tested step — a placed pianist could get k-cadlib-3 (the tritone sub) before the plain ii–V–I, the owner's
// original trigger. Now every pick goes through the offer gate in 'plan' mode; a closed item whose review is due passes.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { techLevel } from '../src/engine/ladderFacts';
import { strengthenDrills, type MasteryCtx } from '../src/engine/pathMastery';
import type { PathStep, PathView, UnitStep } from '../src/engine/path';
import type { ItemState } from '../src/engine/drills/types';

const order = 'fifths-up' as const;
const IDS = ['k-cadlib-27', 'k-cadlib-28', 'k-cadlib-29', 'k-cadlib-3'];
const step = (id: string): PathStep => ({ id: `tech-${id}`, kind: 'tech', domain: 'instrument', ladder: { family: 'k-cadlib', level: 1, ref: id, instrument: 'piano' } }) as unknown as PathStep;
// a pianist placed past the cadence steps: every one of them "tested" (opened by placement), none mastered
const view: PathView = {
  units: [{ id: 'u1', n: 1, no: 1, steps: IDS.map((id): UnitStep => ({ step: step(id), state: 'tested', stars: 1, mstars: 1 })), difficulty: 900, section: 'developing', areas: ['instrument'], status: 'past' }],
  history: [],
  current: null,
  progress: { done: 0, checked: 0, total: 0 },
  sections: { beginner: { known: 0, total: 0 }, developing: { known: 0, total: 0 }, solid: { known: 0, total: 0 }, advanced: { known: 0, total: 0 } },
  freeze: null,
} as unknown as PathView;
const close = (id: string, items: Record<string, ItemState>, key?: number) => {
  for (const d of levelDrills(techLevel(id)!, order)) if (key === undefined || d.spec.key === key) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
};
const k3 = (items: Record<string, ItemState>, now = '2026-12-01T12:00:00') => strengthenDrills(view, { items, order, now, facts: {} } as MasteryCtx, 500).filter((d) => techLevel('k-cadlib-3')!.id && levelDrills(techLevel('k-cadlib-3')!, order).some((x) => x.itemId === d.itemId));

describe('round 18: the classic strengthen block goes through the offer gate', () => {
  it('a placed pianist: never k-cadlib-3 before k-cadlib-29 is closed; the flow entry is served', () => {
    const q = strengthenDrills(view, { items: {}, order, now: '2026-12-01T12:00:00', facts: {} } as MasteryCtx, 500);
    expect(q.length).toBeGreaterThan(0);
    expect(k3({})).toHaveLength(0);
    const items: Record<string, ItemState> = {};
    close('k-cadlib-27', items, 0);
    close('k-cadlib-28', items, 0);
    expect(k3(items)).toHaveLength(0);
  });
  it('once 27–29 are closed in C, k-cadlib-3 opens in C (and only there)', () => {
    const items: Record<string, ItemState> = {};
    for (const id of ['k-cadlib-27', 'k-cadlib-28', 'k-cadlib-29']) close(id, items, 0);
    const got = k3(items);
    expect(got.length).toBeGreaterThan(0);
    expect(got.every((d) => d.spec.key === 0)).toBe(true);
  });
  it('a k-cadlib-3 item closed before its prerequisite still gets its due review', () => {
    const items: Record<string, ItemState> = {};
    close('k-cadlib-3', items, 0);
    expect(k3(items, '2027-03-01T12:00:00').some((d) => d.spec.key === 0)).toBe(true);
    // not due yet: still held back
    expect(k3(items, '2026-11-20T12:00:00')).toHaveLength(0);
  });
});

// 0.151.3: the gate checked every option on the major row, so closing the major plain ii–V–I let the minor ii–V–i
// shells of k-cadlib-1 through (the key session refuses them: their edge is the minor row's k-cadlib-29).
describe('0.151.3: each option is gated on its own row', () => {
  const view1 = { ...view, units: [{ ...view.units[0], steps: [...IDS, 'k-cadlib-1'].map((id): UnitStep => ({ step: step(id), state: 'tested', stars: 1, mstars: 1 })) }] } as unknown as PathView;
  const cad1 = levelDrills(techLevel('k-cadlib-1')!, order);
  const isMinor = (kind: string) => /(set:iivi-m-|cad:m-)/.test(kind);
  const k1 = (items: Record<string, ItemState>) => strengthenDrills(view1, { items, order, now: '2026-12-01T12:00:00', facts: {} } as MasteryCtx, 500).filter((d) => d.spec.key === 0 && cad1.some((x) => x.itemId === d.itemId));
  const closeRow = (id: string, items: Record<string, ItemState>, minor: boolean) => {
    for (const d of levelDrills(techLevel(id)!, order))
      if (d.spec.key === 0 && isMinor(String(d.spec.kind)) === minor) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
  };
  it('only the major plain ii–V–I closed: major k-cadlib-1 drills, no minor ones', () => {
    const items: Record<string, ItemState> = {};
    for (const id of ['k-cadlib-27', 'k-cadlib-28', 'k-cadlib-29']) closeRow(id, items, false);
    const got = k1(items);
    expect(got.length).toBeGreaterThan(0);
    expect(got.some((d) => isMinor(String(d.spec.kind)))).toBe(false);
  });
  it('the minor plain ii–V–i closed too: the minor k-cadlib-1 drills open', () => {
    const items: Record<string, ItemState> = {};
    for (const id of ['k-cadlib-27', 'k-cadlib-28', 'k-cadlib-29']) {
      closeRow(id, items, false);
      closeRow(id, items, true);
    }
    expect(k1(items).some((d) => isMinor(String(d.spec.kind)))).toBe(true);
  });
  it('only the minor flow closed: minor k-cadlib-1 drills, no major ones', () => {
    const items: Record<string, ItemState> = {};
    for (const id of ['k-cadlib-27', 'k-cadlib-28', 'k-cadlib-29']) closeRow(id, items, true);
    const got = k1(items);
    expect(got.length).toBeGreaterThan(0);
    expect(got.every((d) => isMinor(String(d.spec.kind)))).toBe(true);
  });
});
