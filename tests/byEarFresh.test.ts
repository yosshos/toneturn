// AUDIT-BY-EAR bugs under the owner's principles (no memorisable items; difficulty rises with the learner):
// G1 every by-ear take hears a newly generated call under the same item id, and a reload inside the take replays it;
// G17 the key session's by-ear block follows the tier; G3 the hearings of a take are stored with it.

import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { generate, itemIdOf } from '../src/engine/drills/generate';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { keyLadderPicks, openKeyRungs } from '../src/engine/drills/keyIndex';
import { mergeItem } from '../src/storage/drillMerge';
import { consumeFreshCall, FRESH_TTL_MS, freshSaltFor, isFreshCall, newSalt, noteReplay, pendingCall, withFreshCall } from '../src/storage/freshCall';
import type { Drill, DrillSpec, TakeMetrics } from '../src/engine/drills/types';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};

const levelSpec = (fam: string, level: number, spec = 0): DrillSpec => {
  const l = families('piano').find((f) => f.id === fam)!.levels.find((x) => x.level === level)!;
  return { ...(l.specs[spec] as DrillSpec), key: 5 };
};
/** What the learner hears: the call's notes (beat, pitches). */
const callOf = (d: Drill): string => JSON.stringify((d.listen?.notes ?? []).map((n) => [n.beat, n.midi]));

describe('G1: a fresh call per take, the item id kept', () => {
  const specs: [string, DrillSpec][] = [
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n): [string, DrillSpec] => [`k-phrase-${n}`, levelSpec('k-phrase', n)]),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14, 15, 16].map((n): [string, DrillSpec] => [`k-ear-${n}`, levelSpec('k-ear', n)]),
  ];
  // k-ear-10 / 11 (ii–V–I as shells / rootless) are one fixed progression per key and option: the generator draws
  // nothing, so a salt cannot vary them (a harmonic vocabulary table is AUDIT-BY-EAR §4.5's later work)
  it.each([10, 11])('k-ear-%i: no draw in the generator — the salt leaves the call and the id as they are', (n) => {
    const sp = levelSpec('k-ear', n);
    expect(callOf(generate({ ...sp, salt: 'a' }))).toBe(callOf(generate(sp)));
    expect(generate({ ...sp, salt: 'a' }).itemId).toBe(generate(sp).itemId);
  });
  it.each(specs)('%s: two salts give two different calls, one salt the same call, one item id', (_id, sp) => {
    expect(isFreshCall(sp)).toBe(true);
    const plain = generate(sp);
    const a = generate({ ...sp, salt: 's1.0.a' });
    const a2 = generate({ ...sp, salt: 's1.0.a' });
    const b = generate({ ...sp, salt: 's1.1.b' });
    expect(a.itemId).toBe(plain.itemId);
    expect(b.itemId).toBe(plain.itemId);
    expect(itemIdOf({ ...sp, salt: 'x' })).toBe(itemIdOf(sp));
    expect(callOf(a)).toBe(callOf(a2));
    // over a few takes the call changes (one pair may coincide on a step with little room, never all of them)
    const calls = new Set(['t0', 't1', 't2', 't3', 't4', 't5'].map((s) => callOf(generate({ ...sp, salt: s }))));
    expect(calls.size).toBeGreaterThan(1);
    expect(callOf(a) !== callOf(b) || calls.size > 2).toBe(true);
  });

  it('no salt = the catalogue’s fixed call (goldens unchanged)', () => {
    const sp = levelSpec('k-phrase', 3);
    expect(callOf(generate(sp))).toBe(callOf(generate({ ...sp })));
    expect(generate(sp).spec.salt).toBeUndefined();
  });

  it('hear-and-continue items and other families are never salted', () => {
    expect(isFreshCall({ family: 'k-sharm', ear: 'continue' } as DrillSpec)).toBe(false);
    expect(isFreshCall({ family: 'k-phrase', ear: 'continue' } as DrillSpec)).toBe(false);
    expect(isFreshCall({ family: 'scales' } as DrillSpec)).toBe(false);
  });
});

describe('G1: the take’s call is kept until the take ends (a reload replays it)', () => {
  beforeEach(() => mem.clear());
  const T = Date.parse('2026-12-12T10:00:00');
  const sp = levelSpec('k-phrase', 2);
  const base = generate(sp);
  let n = 0;
  // fixed salts: newSalt carries a random part, and two random salts can map to the same call (seen once in CI)
  const make = () => `run.${n++}.fixed`;

  it('two takes of the same item hear different calls', () => {
    const t1 = withFreshCall(base, freshSaltFor(base.itemId, make, T), generate);
    expect(consumeFreshCall(base.itemId, T + 1000)).not.toBeNull();
    const t2 = withFreshCall(base, freshSaltFor(base.itemId, make, T + 2000), generate);
    expect(t1.itemId).toBe(base.itemId);
    expect(t2.itemId).toBe(base.itemId);
    expect(t1.spec.salt).not.toBe(t2.spec.salt);
    expect(callOf(t1)).not.toBe(callOf(t2));
  });

  it('a reload inside the take replays the same call (the salt is on the device until the take ends)', () => {
    const before = withFreshCall(base, freshSaltFor(base.itemId, make, T), generate);
    // a reload: a new run, a new session id — the pending call wins
    const after = withFreshCall(base, freshSaltFor(base.itemId, () => newSalt('other-run', 0), T + 60_000), generate);
    expect(after.spec.salt).toBe(before.spec.salt);
    expect(callOf(after)).toBe(callOf(before));
    expect(JSON.stringify(after.notes)).toBe(JSON.stringify(before.notes));
  });

  it('an unplayed call goes stale after the session gap', () => {
    const s1 = freshSaltFor(base.itemId, make, T);
    expect(freshSaltFor(base.itemId, make, T + FRESH_TTL_MS + 1)).not.toBe(s1);
  });

  it('what the host changed on the served drill is kept (the coach’s thinned click)', () => {
    const served: Drill = { ...base, click: '24' };
    const d = withFreshCall(served, 'abc', generate);
    expect(d.click).toBe('24');
    expect(callOf(d)).toBe(callOf(generate({ ...sp, salt: 'abc' })));
  });
});

describe('G3: the hearings of a take are counted and stored with it', () => {
  beforeEach(() => mem.clear());
  const T = Date.parse('2026-12-12T10:00:00');
  const d = generate(levelSpec('k-phrase', 1));

  it('replays before the take count, survive a reload and end with the take', () => {
    freshSaltFor(d.itemId, () => 'r.0.x', T);
    noteReplay(d.itemId, T + 1);
    noteReplay(d.itemId, T + 2);
    expect(pendingCall(d.itemId, T + 3)?.replays).toBe(2);
    const c = consumeFreshCall(d.itemId, T + 4);
    expect(c).toEqual({ salt: 'r.0.x', hearings: 3 });
    expect(pendingCall(d.itemId, T + 5)).toBeNull();
    // nothing pending (not a fresh item): a replay records nothing
    noteReplay('scales:x', T + 6);
    expect(pendingCall('scales:x', T + 7)).toBeNull();
  });

  it('applyTake keeps the hearings and the salt on the take log; the pass rule is untouched', () => {
    const m = { verdict: 'clean', bpm: 80, accuracy: 1, timingSD: 10, handsAbs: null, velSD: null } as unknown as TakeMetrics;
    const at = '2026-12-12T10:00:00.000Z';
    const plain = applyTake(newItem(d), m, 80, at).state;
    const ear = applyTake(newItem(d), { ...m, hearings: 3, salt: 'r.0.x' }, 80, at).state;
    expect(ear.takeLog?.at(-1)).toMatchObject({ at, h: 3, sd: 'r.0.x' });
    expect(plain.takeLog?.at(-1)?.h).toBeUndefined();
    // the same verdict on everything else
    const strip = (s: typeof ear) => JSON.stringify({ ...s, takeLog: s.takeLog?.map(({ at: a, ms, r, rms }) => ({ a, ms, r, rms })) });
    expect(strip(ear)).toBe(strip(plain));
    // a merge from another device keeps them
    const merged = mergeItem(ear, plain);
    expect(merged.takeLog?.find((x) => x.at === at)).toBeDefined();
  });
});

describe('G17: the key session’s by-ear block follows the tier', () => {
  const pianoFams = families('piano');
  const phraseIds = (g: 'major' | 'minor', tier: number) => openKeyRungs(pianoFams, 0, g, tier, {}).built.filter((b) => b.rung.fam === 'k-phrase').map((b) => b.rung.id);
  it.each([
    [0, ['k-phrase-1']],
    [3, ['k-phrase-1']],
    [4, ['k-phrase-1']],
    [5, ['k-phrase-2']],
    [6, ['k-phrase-3']],
    [7, ['k-phrase-4']],
    [8, ['k-phrase-5', 'k-phrase-6']],
  ] as const)('major row, tier %i → %j', (tier, ids) => {
    expect(phraseIds('major', tier)).toEqual(ids);
  });
  it('minor row: the minor chord-tone bar, then the minor ii–V–i line at T8 (minor options only)', () => {
    expect(phraseIds('minor', 2)).toEqual(['k-phrase-1']);
    expect(phraseIds('minor', 7)).toEqual(['k-phrase-1']);
    expect(phraseIds('minor', 8)).toEqual(['k-phrase-5']);
    const r = openKeyRungs(pianoFams, 9, 'minor', 8, {}).built.find((b) => b.rung.id === 'k-phrase-5')!;
    expect(r.lvl.specs.every((s) => ((s as DrillSpec).option ?? 0) % 2 === 1)).toBe(true);
  });
  it('the session’s gated rungs serve the tier’s step (never the L4 bar to an L6 learner)', () => {
    const p6 = keyLadderPicks(pianoFams, 0, 'major', 6, {})!;
    const ids6 = p6.all.filter((b) => b.rung.fam === 'k-phrase').map((b) => b.rung.id);
    expect(ids6).toEqual(['k-phrase-3']);
    const p2 = keyLadderPicks(pianoFams, 0, 'major', 2, {})!;
    expect(p2.all.filter((b) => b.rung.fam === 'k-phrase').map((b) => b.rung.id)).toEqual(['k-phrase-1']);
  });
  it('guitar and bass keep their first phrase step (unchanged)', () => {
    const g = openKeyRungs(families('guitar'), 0, 'major', 6, { instrument: 'guitar' }).built.filter((b) => b.rung.block === 'R' && b.rung.fam === 'g-phrase');
    expect(g.map((b) => b.rung.id)).toEqual(['g-phrase-1']);
  });
});
