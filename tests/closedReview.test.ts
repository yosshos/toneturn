// Spec review round 17: a due review of a cell the learner has CLOSED is always served, whatever its edges — the take
// that closed it proved it. Edges keep blocking only items that aren't closed (new ones, practice still in progress).
// Here: k-cadlib-3 (the tritone sub) closed in C before its prerequisite (the plain ii–V–I) — its review still comes.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { openKeyRungs } from '../src/engine/drills/keyIndex';
import { canOffer, type OfferCtx, type OfferItem, type OfferLearner } from '../src/engine/offer/gate';
import type { LevelDef } from '../src/engine/drills/generate';
import type { ItemState } from '../src/engine/drills/types';

const fams = families('piano');
const LATER = '2027-03-01';
const lvl = (id: string): LevelDef => openKeyRungs(fams, 0, 'major', 5, { jazz: true }).built.find((b) => b.rung.id === id)!.lvl;
const play = (l: LevelDef, items: Record<string, ItemState>, closed: boolean) =>
  l.specs.forEach((_, k) => {
    for (const d of specDrills(l, k, 'fifths-up'))
      items[d.itemId] = closed
        ? { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) }
        : { ...newItem(d), takes: 3, cleanBpm: d.startBpm, last: '2026-11-20' };
  });
const k3C = (cells: ReturnType<typeof keyMatrix>) => cells.find((c) => c.root === 0 && c.group === 'major' && c.rung === 'k-cadlib-3');

describe('round 17: a closed cell’s due review is served whatever its edges', () => {
  it('the key matrix: k-cadlib-3 closed in C before the plain ii–V–I — its due review is in the matrix, the whole level', () => {
    const items: Record<string, ItemState> = {};
    play(lvl('k-cadlib-3'), items, true);
    const c = k3C(keyMatrix(fams, 5, items, { jazz: true, day: LATER }));
    expect(c, 'the closed k-cadlib-3 cell').toBeTruthy();
    expect(c!.need.s).toBe(2);
    expect(c!.need.due! <= LATER).toBe(true);
    expect(c!.level.specs.length).toBe(lvl('k-cadlib-3').specs.length);
  });
  it('not closed (practice in progress) or not due yet: the edge still holds it back', () => {
    const items: Record<string, ItemState> = {};
    play(lvl('k-cadlib-3'), items, false);
    expect(k3C(keyMatrix(fams, 5, items, { jazz: true, day: LATER }))).toBeUndefined();
    // C21: a cell closed on its full drills is never removed by the edges: not due, it stays a listed, closed cell
    // (never offered: closed cells sort last and fill no minutes)
    const closed: Record<string, ItemState> = {};
    play(lvl('k-cadlib-3'), closed, true);
    const c = k3C(keyMatrix(fams, 5, closed, { jazz: true, day: '2026-11-20' }));
    expect(c?.need.s).toBe(2);
    expect(c!.need.due! > '2026-11-20').toBe(true);
  });
  it("the gate: 'retained' + e4 due-closed passes the unmet explicit edge; 'retained' entered still blocks it", () => {
    const L: OfferLearner = { course: 'keys', areas: {}, items: {}, ticked: new Set(), available: () => true, memo: new Map(), tierOf: () => 0, areaOf: () => '', closedIn: () => false, touched: () => false } as unknown as OfferLearner;
    const k3: OfferItem = { kind: 'rung', inst: 'piano', fam: 'k-cadlib', levelId: 'k-cadlib-3', root: 0, group: 'major' };
    const ctx: OfferCtx = { selector: 'da.coverage', mode: 'retained', course: 'keys', day: LATER };
    expect(() => canOffer(k3, L, ctx)).toThrow();
    expect(canOffer(k3, L, { ...ctx, e4: 'entered' }).ok).toBe(false);
    expect(canOffer(k3, L, { ...ctx, e4: 'due-closed' })).toMatchObject({ ok: true, exception: 'retained-due' });
    expect(canOffer(k3, L, { ...ctx, mode: 'plan', e4: 'due-closed' }).ok).toBe(false);
  });
});
