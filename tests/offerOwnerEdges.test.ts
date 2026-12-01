// Owner answers 2026-12-01 (docs/MORNING-QUESTIONS.md "Morning 2026-12-01" Q2): the owner-named drill edges
// (src/engine/offer/ownerEdges.ts) — scale before same-kind arpeggio, parent major before each mode (modes track only),
// natural minor before harmonic / melodic minor (never between those two), the blues scale before the blues licks and the
// blues improvisation level. Each from explicit catalogue ids.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keyLearner, openKeyRungs, rungReady } from '../src/engine/drills/keyIndex';
import { canOffer } from '../src/engine/offer/gate';
import { edgesInto } from '../src/engine/offer/graph';
import { BLUES_SCALE_SRC, MODE_LEVELS, MODE_VIEWS, TRIAD_ARPS } from '../src/engine/offer/ownerEdges';
import type { LevelDef } from '../src/engine/drills/generate';
import type { ItemState } from '../src/engine/drills/types';

const order = 'fifths-up' as const;
const P = families('piano');
const lvl = (id: string) => [...P, ...families('guitar'), ...families('bass')].find((f) => f.id === id.replace(/-\d+$/, ''))?.levels.find((l) => l.id === id);
const close = (l: LevelDef, items: Record<string, ItemState>, keys: number[]) =>
  l.specs.forEach((_, k) => {
    for (const d of specDrills(l, k, order)) if (keys.includes(d.spec.key)) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-11-20', passLog: ['2026-11-19', '2026-11-20', '2026-11-20'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
  });
const ctx = { selector: 'key.matrix', mode: 'plan' as const, course: 'keys' as const, day: '2026-12-01' };
const rung = (id: string, root: number, group: 'major' | 'minor', tier: number, items: Record<string, ItemState>, tag?: string) => {
  const b = openKeyRungs(P, root, group, tier, { items }).built.find((x) => x.rung.id === id && (tag === undefined || x.rung.tag === tag));
  return b ? rungReady(P, root, group, 'piano', b, items) : undefined;
};

describe('owner edges are explicit catalogue ids', () => {
  it('every listed level exists', () => {
    for (const id of [...TRIAD_ARPS.major, ...TRIAD_ARPS.minor, ...TRIAD_ARPS.both, ...MODE_LEVELS.map((m) => m.id), ...MODE_VIEWS.map((m) => m.id), ...BLUES_SCALE_SRC, 'g-scales-16', 'g-scales-17', 'g-scales-18', 'b-scale-7']) expect(lvl(id), id).toBeTruthy();
  });
  it('Q-OG-4b: no edge between melodic and harmonic minor; Harris levels carry no modes edge', () => {
    for (const n of ['tech:scales-5', 'tech:scales-35', 'tech:scales-36', 'tech:scales-13']) expect(edgesInto(n).filter((e) => e.source === 'owner'), n).toEqual([]);
    expect(edgesInto('tech:g-scales-17').map((e) => e.from[0].node)).toEqual(['tech:g-scales-16']);
    for (const id of ['harris-1', 'harris-16', 'k-sharm-11']) expect(edgesInto(`tech:${id}`, { tag: 'dorian' }).filter((e) => e.source === 'owner')).toEqual([]);
  });
});

describe('Q-OG-3: the triad arpeggio after the same-kind scale (this key or 2 other keys)', () => {
  it('arpeggios-3 waits on the major row for a major scale, on the minor row for a minor scale', () => {
    expect(rung('arpeggios-3', 0, 'major', 3, {})).toBeNull();
    const items: Record<string, ItemState> = {};
    close(lvl('scales-4')!, items, [0]);
    expect(rung('arpeggios-3', 0, 'major', 3, { ...items })).toBeTruthy();
    expect(rung('arpeggios-3', 5, 'major', 3, { ...items })).toBeNull();
    expect(rung('arpeggios-3', 0, 'minor', 3, { ...items })).toBeNull();
    close(lvl('scales-5')!, items, [0]);
    expect(rung('arpeggios-3', 0, 'minor', 3, { ...items })).toBeTruthy();
  });
});

describe('Q-OG-4a: each mode after its parent major scale (in the parent key)', () => {
  it('D dorian (the dorian view on D) waits for C major; the Aeolian view of C waits for C major', () => {
    expect(rung('scales-19', 2, 'major', 5, {}, 'dorian')).toBeNull();
    const items: Record<string, ItemState> = {};
    close(lvl('scales-4')!, items, [0]);
    expect(rung('scales-19', 2, 'major', 5, { ...items }, 'dorian')).toBeTruthy();
    expect(rung('scales-17', 0, 'major', 1, { ...items }, 'aeolian')).toBeTruthy();
    expect(rung('scales-17', 7, 'major', 1, { ...items }, 'aeolian')).toBeNull();
  });
});

describe('Q-OG-4c: the blues scale before the blues licks and the blues improvisation level', () => {
  it('blocked for a fresh pianist; open once scales-29 is closed in 2 keys', () => {
    const L0 = keyLearner(P, 'piano', {});
    expect(canOffer({ kind: 'improv', levelId: 'blues' }, L0, ctx).ok).toBe(false);
    expect(canOffer({ kind: 'lick', id: 'blues-grace' }, L0, ctx).ok).toBe(false);
    expect(canOffer({ kind: 'improv', levelId: 'two-five-one' }, L0, ctx).ok).toBe(true);
    const items: Record<string, ItemState> = {};
    close(lvl('scales-29')!, items, [0, 5]);
    const L = keyLearner(P, 'piano', items);
    expect(canOffer({ kind: 'improv', levelId: 'blues' }, L, ctx).ok).toBe(true);
    expect(canOffer({ kind: 'lick', id: 'blues-grace', key: 7 }, L, ctx).ok).toBe(true);
  });
});
