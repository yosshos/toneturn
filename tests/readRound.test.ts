// SPEC-SIGHT-READING-LADDER R1 (stages a / b / c as items) and the promotion round of §3.4 (practice/freshRound.ts): stage
// items and their gating, only stage c counts, stored records load, the round samples 2–3 keys stalest first, one fresh
// take each judged by the frozen rule, and the interim "4 fresh takes in one sitting, ≥ 3 clean" rule is gone.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { familyById, itemTargetBpm } from '../src/engine/drills/plan';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { generate, itemIdOf } from '../src/engine/drills/generate';
import { defaultChannel } from '../src/engine/drills/channel';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { chalMemSet } from '../src/engine/challenge';
import { keySet } from '../src/engine/practice/keySets';
import { freshRoundDrills, freshRoundKeys, readingArea } from '../src/engine/progressView';
import { readingStage, servedReadingDrill, stageOfItemId } from '../src/engine/reading/stages';
import { freshRoundTries, roundCleanNeed, roundTierOfSalt, type RoundTakeIn } from '../src/engine/practice/freshRound';
import { readingPick } from '../src/engine/practice/freshSlot';
import * as promotion from '../src/engine/promotion';
import { sessionsOf } from '../src/engine/measure/sessionsAdapter';

beforeEach(() => chalMemSet(null));

const T0 = Date.parse('2026-12-01T09:00:00Z');
const DAY = 86_400_000;

function metrics(d: Drill, bpm: number, clean: boolean, salt?: string): TakeMetrics {
  const th = thresholds(bandOfBpm(d, bpm));
  return { verdict: clean ? 'clean' : 'almost', bpm, nps: 0, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0, ...(salt ? { salt } : {}) } as unknown as TakeMetrics;
}
/** One take of a drill (salted when the drill is), at `share` of its target. */
function take(items: Record<string, ItemState>, d: Drill, at: number, o: { share?: number; clean?: boolean } = {}) {
  const st = items[d.itemId] ?? newItem(d);
  const bpm = Math.round(itemTargetBpm(d) * (o.share ?? 1));
  items[d.itemId] = applyTake(st, metrics(d, bpm, o.clean ?? true, d.spec.salt), bpm, new Date(at).toISOString(), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d, items[d.itemId]), targetBpm: itemTargetBpm(d) }).state;
}
let seq = 0;
/** `n` salted takes of a spec, three a day from `day0` (10 minutes apart). */
function play(items: Record<string, ItemState>, spec: DrillSpec, n: number, o: { day0?: number; share?: number; clean?: boolean } = {}) {
  for (let i = 0; i < n; i++) {
    const d = generate({ ...spec, salt: `t${seq++}` });
    take(items, d, T0 + ((o.day0 ?? 0) + Math.floor(i / 3)) * DAY + (i % 3) * 600_000 + spec.key * 60_000, o);
  }
}
const specOf = (levelId: string, key: number, i = 0, o: Partial<DrillSpec> = {}): DrillSpec => {
  const lv = familyById(levelId.replace(/-\d+$/, '') as never)!.levels.find((l) => l.id === levelId)!;
  return { ...lv.specs[i], key, ...o } as DrillSpec;
};
const reading = (items: Record<string, ItemState>, now = T0 + 30 * DAY) => readingArea('keys', { items, now })!;

describe('reading stages a / b / c as items (R1)', () => {
  it('ids: stage c keeps the stored id, stages a / b add a suffix; the item is stage x key', () => {
    const c = specOf('k-read-1', 7);
    expect(itemIdOf(c)).toBe('k-read:kr-five:7:R:op0');
    expect(itemIdOf({ ...c, stage: 'a' })).toBe('k-read:kr-five:7:R:op0:sta');
    expect(itemIdOf({ ...c, stage: 'b' })).toBe('k-read:kr-five:7:R:op0:stb');
    expect(stageOfItemId('k-read:kr-five:7:R:op0')).toBe('c');
    expect(stageOfItemId('k-read:kr-five:7:R:op0:stb')).toBe('b');
  });

  it('stages grow: a untimed and short, b on the click up to 75 % of the target, c the exam length at the target', () => {
    const c = generate(specOf('k-read-1', 0));
    const a = generate({ ...c.spec, stage: 'a' });
    const b = generate({ ...c.spec, stage: 'b' });
    expect(a.rubatoOnly).toBe(true);
    expect(itemTargetBpm(a)).toBe(a.startBpm);
    expect(b.rubatoOnly).toBeFalsy();
    expect(itemTargetBpm(b)).toBe(Math.round(0.75 * itemTargetBpm(c)));
    expect(b.startBpm).toBeLessThan(itemTargetBpm(b));
    // §5 L1: stages a / b 4 bars, stage c 6 bars
    expect(a.beats).toBe(16);
    expect(b.beats).toBe(16);
    expect(c.beats).toBe(24);
  });

  it('gating: a first; b once a passed in any key of the mode; c once b passed in the key; c in a new key by retention', () => {
    const items: Record<string, ItemState> = {};
    const C = specOf('k-read-1', 0);
    expect(readingStage(C, items)).toBe('a');
    play(items, { ...C, stage: 'a' }, 9);
    expect(readingStage(C, items)).toBe('b');
    // another key of the mode: b is open there too (a passed in C)
    expect(readingStage({ ...C, key: 7 }, items)).toBe('b');
    play(items, { ...C, stage: 'b' }, 9, { day0: 4 });
    expect(readingStage(C, items)).toBe('c');
    expect(readingStage({ ...C, key: 7 }, items)).toBe('b');
    play(items, C, 9, { day0: 8 });
    // c passed in C: every key of the mode opens at c (retention)
    expect(readingStage({ ...C, key: 5 }, items)).toBe('c');
  });

  it('only stage c counts: stage a / b passes give no level record', () => {
    const items: Record<string, ItemState> = {};
    const C = specOf('k-read-1', 0);
    play(items, { ...C, stage: 'a' }, 9);
    play(items, { ...C, stage: 'b' }, 9, { day0: 4 });
    expect(reading(items).persist!.passes).toEqual([]);
    play(items, C, 9, { day0: 8 });
    expect(reading(items).persist!.passes.map((p) => `${p.exerciseId}|${p.key}`)).toEqual(['read:k-read-1|0']);
  });

  it('old records load: a stored stage-c item counts and its key stays at stage c', () => {
    const items: Record<string, ItemState> = {};
    const G = specOf('k-read-1', 7);
    play(items, G, 9); // played before the stages existed: the same id
    expect(Object.keys(items)).toEqual(['k-read:kr-five:7:R:op0']);
    expect(reading(items).persist!.passes.map((p) => p.exerciseId)).toEqual(['read:k-read-1']);
    expect(readingStage(G, items)).toBe('c');
    // a key only begun at stage c (one take) is never sent back to stage a
    const items2: Record<string, ItemState> = {};
    play(items2, specOf('k-read-1', 5), 1);
    expect(readingStage(specOf('k-read-1', 5), items2)).toBe('c');
  });

  it('By topic serves the current stage; By key’s fresh slot picks it too', () => {
    const items: Record<string, ItemState> = {};
    const d = generate(specOf('k-read-1', 0));
    expect(stageOfItemId(servedReadingDrill(d, items).itemId)).toBe('a');
    play(items, { ...specOf('k-read-1', 0), stage: 'a' }, 9);
    expect(stageOfItemId(servedReadingDrill(d, items).itemId)).toBe('b');
    // a salted (round) take is served as it is
    const salted = generate({ ...specOf('k-read-1', 0), salt: 'rd1-r-2026-12-20-0' });
    expect(servedReadingDrill(salted, items)).toBe(salted);
    const pick = readingPick({ root: 0, minor: false, tier: 1, items: {} });
    expect(pick?.level.specs[0].family).toBe('k-read');
    expect(pick?.level.specs[0].stage).toBe('a');
  });
});

describe('the promotion round (§3.4)', () => {
  /** Ready at tier t in every key of the set: steps 1–3 (every spec) passed at stage c in each required key. */
  function ready(items: Record<string, ItemState>) {
    for (const k of keySet('reading', 1)) for (const lv of ['k-read-1', 'k-read-2', 'k-read-3']) familyById('k-read')!.levels.find((l) => l.id === lv)!.specs.forEach((_, i) => play(items, specOf(lv, k, i), 9));
  }

  it('samples 2–3 keys of the level set, stalest first', () => {
    const t = 1;
    const set = keySet('reading', t);
    const passes = set.map((pc, i) => ({ exerciseId: 'read:k-read-1', tier: 1, key: pc, at: T0 + (set.length - i) * DAY }));
    const keys = freshRoundKeys('keys', 'reading', t, passes, {}, T0 + 30 * DAY);
    expect(keys.length).toBe(set.length <= 3 ? 2 : 3);
    // the oldest last pass first: the set's last key was passed earliest
    expect(keys[0].pc).toBe(set[set.length - 1]);
    for (const k of keys) expect(set).toContain(k.pc);
    const ds = freshRoundDrills('keys', 'reading', t, keys, '2026-12-20');
    expect(ds.map((d) => d.spec.key)).toEqual(keys.map((k) => k.pc));
    for (const d of ds) {
      expect(roundTierOfSalt(d.spec.salt)).toBe(t);
      expect(d.spec.stage).toBeUndefined(); // stage c
    }
  });

  it('frozen rule per take: clean at >= 95 % of the target; 2 keys need both, 3 keys need 2', () => {
    expect([roundCleanNeed(2), roundCleanNeed(3)]).toEqual([2, 2]);
    const at = (m: number) => new Date(T0 + m * 60_000).toISOString();
    const x = (m: number, key: number, o: Partial<RoundTakeIn> = {}): RoundTakeIn => ({ at: at(m), clean: true, bpm: 84, target: 84, tier: 1, key, rd: 1, exerciseId: 'read:k-read-1', ...o });
    const sessions = sessionsOf([0, 1, 2, 4].map((m) => ({ at: at(m) })));
    const tries = (xs: RoundTakeIn[], n: number) => freshRoundTries(xs, 1, -Infinity, { sessions, keyCount: n });
    expect(tries([x(0, 0), x(2, 7)], 2)[0].pass).toBe(true);
    expect(tries([x(0, 0), x(2, 7, { bpm: 76 })], 2)[0].pass).toBe(false); // 90 % of the target: not the rule's take
    expect(tries([x(0, 0), x(2, 7, { clean: false })], 2)[0].pass).toBe(false);
    expect(tries([x(0, 0), x(2, 7, { clean: false }), x(4, 5)], 3)[0].pass).toBe(true);
    // one take per key (a second take in a key is not the round's); a round left before its last key is no try
    expect(tries([x(0, 0), x(1, 0)], 2)).toEqual([]);
    // a practice take (no round salt) never makes a round
    expect(tries([x(0, 0, { rd: null }), x(2, 7, { rd: null })], 2)).toEqual([]);
  });

  it('end to end: ready, then one fresh take per sampled key in a later session promotes; a slow key fails with its measures', () => {
    const items: Record<string, ItemState> = {};
    ready(items);
    const r = reading(items);
    expect(r.round?.kind).toBe('fresh-items');
    const t = r.round!.tier;
    const keys = r.round!.keys!;
    expect(keys.length).toBeGreaterThanOrEqual(2);
    const day = '2026-12-20';
    const ds = freshRoundDrills('keys', 'reading', t, keys, day);
    const failed: Record<string, ItemState> = structuredClone(items);
    ds.forEach((d, i) => take(items, d, T0 + 19 * DAY + i * 120_000));
    const after = reading(items);
    expect(after.level).toBeGreaterThanOrEqual(t);
    expect(after.roundLast?.pass).toBe(true);
    ds.forEach((d, i) => take(failed, d, T0 + 19 * DAY + i * 120_000, { share: i === 0 ? 0.8 : 1 }));
    const f = reading(failed);
    expect(f.level ?? -1).toBeLessThan(t);
    expect(f.roundLast?.pass).toBe(false);
    const slow = f.roundLast!.takes[0];
    expect(slow.clean).toBe(false);
    expect(slow.bpm).toBeLessThan(slow.target);
    expect(f.round?.retryIn).toBeGreaterThan(0);
  });

  it('the interim rule is gone: 4 at-tempo fresh practice takes in one sitting (all clean) do not promote', () => {
    expect('readingTries' in promotion).toBe(false);
    expect('READ_ROUND_PASS' in promotion).toBe(false);
    const items: Record<string, ItemState> = {};
    ready(items);
    const r = reading(items);
    const t = r.round!.tier;
    const lv = familyById('k-read')!.levels.find((l) => l.id === 'k-read-1')!;
    for (let i = 0; i < 4; i++) take(items, generate({ ...lv.specs[i % lv.specs.length], key: keySet('reading', 1)[i % 3], salt: `p${i}` } as DrillSpec), T0 + 19 * DAY + i * 120_000);
    expect(reading(items).level ?? -1).toBeLessThan(t);
  });
});
