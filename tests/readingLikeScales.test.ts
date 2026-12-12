// SPEC-SIGHT-READING-LADDER R1 / R2 / R8 (owner 2026-12-12: "reading and by-ear are measured LIKE SCALES"). The
// Sight-reading and By-ear rows read the frozen itemPass over the item (step × key, new content every take) at its
// target, over its measuring takes only, and a level is ready only with a pass in every key of its key set (K_R / K_E),
// as for scales. Stage a / b takes (below the target) never pass; a take on known content is practice.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { familyById, itemTargetBpm } from '../src/engine/drills/plan';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { generate } from '../src/engine/drills/generate';
import { defaultChannel } from '../src/engine/drills/channel';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { chalMemSet } from '../src/engine/challenge';
import { keySet } from '../src/engine/practice/keySets';
import { courseAreas, readingArea } from '../src/engine/progressView';
import { measuringItem, measuringTakes } from '../src/engine/measure/freshItemPass';

beforeEach(() => chalMemSet(null));

const T0 = Date.parse('2026-12-01T09:00:00Z');
const DAY = 86_400_000;

function metrics(d: Drill, bpm: number, clean = true, salt?: string, hearings?: number): TakeMetrics {
  const th = thresholds(bandOfBpm(d, bpm));
  return { verdict: clean ? 'clean' : 'almost', bpm, nps: 0, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0, ...(salt ? { salt } : {}), ...(hearings ? { hearings } : {}) } as unknown as TakeMetrics;
}

let seq = 0;
/** `n` salted takes of a level's step in `key`, three a day from `day0`, at `share` of the item's target. */
function play(items: Record<string, ItemState>, levelId: string, key: number, n: number, o: { day0?: number; share?: number; clean?: boolean; known?: boolean; hearings?: number; spec?: number } = {}) {
  const fam = levelId.replace(/-\d+$/, '');
  const lv = familyById(fam as never)!.levels.find((l) => l.id === levelId)!;
  const spec = { ...lv.specs[o.spec ?? 0], key } as DrillSpec;
  for (let i = 0; i < n; i++) {
    const salt = `t${seq++}`;
    const d = generate({ ...spec, salt });
    const st = items[d.itemId] ?? newItem(d);
    const ch = o.known ? (defaultChannel(d, st) === 'ear-fresh' ? 'ear-known' : 'page-known') : defaultChannel(d, items[d.itemId]);
    const bpm = Math.round(itemTargetBpm(d) * (o.share ?? 1));
    const at = new Date(T0 + ((o.day0 ?? 0) + Math.floor(i / 3)) * DAY + (i % 3) * 600_000 + key * 60_000).toISOString();
    items[d.itemId] = applyTake(st, metrics(d, bpm, o.clean ?? true, o.known ? undefined : salt, o.hearings), bpm, at, DEFAULT_DRILL_SETTINGS, { channel: ch, targetBpm: itemTargetBpm(d) }).state;
  }
}

const reading = (items: Record<string, ItemState>) => readingArea('keys', { items, now: T0 + 30 * DAY })!;
const byEar = (items: Record<string, ItemState>) => courseAreas('keys', { items, now: T0 + 30 * DAY }).find((a) => a.area === 'byear')!;
const readyAt = (r: { level: number | null; round?: { tier: number } }, t: number) => (r.level ?? -1) >= t || (r.round?.tier ?? -1) >= t;

describe('Sight-reading measured like scales', () => {
  it('a pass per key: the frozen rule at the target, over measuring takes', () => {
    const items: Record<string, ItemState> = {};
    play(items, 'k-read-1', 7, 9);
    const recs = reading(items).persist!.passes;
    expect(recs.map((p) => `${p.exerciseId}|${p.key}`)).toEqual(['read:k-read-1|7']);
  });

  it('stage a / b (below the target) never pass, however many clean fresh takes', () => {
    const items: Record<string, ItemState> = {};
    play(items, 'k-read-1', 0, 12, { share: 0.6 });
    expect(reading(items).persist!.passes).toEqual([]);
  });

  it('takes on known content (after Listen / Show me) are practice: no pass', () => {
    const items: Record<string, ItemState> = {};
    play(items, 'k-read-1', 0, 1);
    play(items, 'k-read-1', 0, 9, { day0: 1, known: true });
    expect(reading(items).persist!.passes).toEqual([]);
    const st = Object.values(items)[0];
    expect(measuringItem(st).passLog?.length ?? 0).toBeLessThanOrEqual(1);
  });

  it('the key set is required: ready only with a pass in every key of K_R(L)', () => {
    // (the one engine's breadth: 3 exercises at or above the tier, as for scales; reading steps 1-2 at L1, step 3 at L2)
    const STEPS = ['k-read-1', 'k-read-2', 'k-read-3'];
    const set = keySet('reading', 1);
    expect(set.length).toBeGreaterThan(1);
    const items: Record<string, ItemState> = {};
    // (each hand where the step has items for each hand: the key gate's per-hand tracking, as for scales)
    const each = (k: number) => {
      for (const lv of STEPS) familyById('k-read')!.levels.find((l) => l.id === lv)!.specs.forEach((_, i) => play(items, lv, k, 9, { spec: i }));
    };
    for (const k of set.slice(0, -1)) each(k);
    expect(readyAt(reading(items), 1)).toBe(false);
    each(set[set.length - 1]);
    expect(readyAt(reading(items), 1)).toBe(true);
  });

  it('stored read: records stay sticky (ids unchanged); plain-id records stay ignored', () => {
    const passes = [
      { exerciseId: 'read:k-read-1', tier: 1, key: 0, at: T0 },
      { exerciseId: 'k-read-2', tier: 1, key: 0, at: T0 },
    ];
    const axis = { rankHW: () => null, shownHW: () => null, placedTier: () => null, barHW: () => null, passes: () => passes } as never;
    const r = readingArea('keys', { items: {}, axis, now: T0 + DAY })!;
    expect(r.passed).toBe(1);
  });
});

describe('By ear measured like scales', () => {
  it('a pass per key; the key set K_E(L) is required', () => {
    const set = keySet('melodic', 1);
    const items: Record<string, ItemState> = {};
    for (const k of set.slice(0, -1)) play(items, 'k-ear-3', k, 9);
    const short = byEar(items);
    expect(new Set(short.persist!.passes.map((p) => p.key))).toEqual(new Set(set.slice(0, -1)));
    expect(short.persist!.passes.every((p) => p.exerciseId.startsWith('ear:'))).toBe(true);
    expect(readyAt(short, 1)).toBe(false);
    play(items, 'k-ear-3', set[set.length - 1], 9);
    expect(new Set(byEar(items).persist!.passes.map((p) => p.key))).toEqual(new Set(set));
  });

  it('a take over the hearings allowance is practice, not measuring', () => {
    const items: Record<string, ItemState> = {};
    play(items, 'k-ear-3', 0, 9, { hearings: 9 });
    expect(byEar(items).persist!.passes).toEqual([]);
    const st = Object.values(items)[0];
    expect(measuringTakes(st, 3)).toEqual([]);
  });
});
