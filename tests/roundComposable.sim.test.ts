// Owner 2026-12-15 (follow-up of SPEC-LEVELS-BY-COMBINATION R6): the principle "no learner state makes a required round
// un-composable without an offer". A Touch or Time cell passes on 3 clean takes in 2 sessions and counts toward "Level t
// ready", but the round drew only MASTERED combination items (R6), one candidate per item. A learner ready on cells that
// were not mastered yet (or on two cells held by one item) had fewer than 3 candidates: the round was never served and the
// row read "Level t ready" for good. Now, when the mastered items do not make a valid round, the combination items whose
// cell holds the tier are offered (roundComboCands `fallback`, flagged), each further cell of an item as its own one-value
// combination; and the composer's candidate cut no longer drops the exercises at exactly t. The pass rules (cell pass,
// mastery, the round's pass) are unchanged. The one remaining gap is the sparse-area
// rule (fewer than 3 exercises passed at the tier: SKILLS-FIX §1.2 supply), documented and not caused by combinations.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { areasOf } from '../src/engine/areaMap';
import { composeColdRound, type ColdCand } from '../src/engine/areaRound';
import { comboId } from '../src/engine/drills/expr';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';
import { courseAreas, instrumentExercises, type AreaRow } from '../src/engine/progressView';
import { ROUND_TAKES } from '../src/engine/promotion';
import { SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
import { stepsOfSub } from '../src/engine/subAreaLevels';
import { familyOfLevel } from '../src/engine/testPlacement';
import { levelIdx, passItems } from './pmFixtures';

const H = 3600_000;
const now = Date.UTC(2026, 11, 14, 12);
const iso = (ms: number) => new Date(ms).toISOString();
const touchEx = instrumentExercises('keys', areasOf('keys').find((a) => a.id === 'touch')!);
const timeEx = instrumentExercises('keys', areasOf('keys').find((a) => a.id === 'time')!);

function plainPass(id: string): Record<string, ItemState> {
  const fam = id.replace(/-\d+$/, '');
  return passItems(fam, familyById(fam as FamilyId)!.levels.findIndex((l) => l.id === id), 12);
}
/** Owner 2026-12-20 (area-level-min-rule): an area reaches a level only when every sub-area required by then holds it too, so a
 *  learner "ready" on an area's cells must have earned its sub-areas first. Each gating sub-area of `area` is earned here by
 *  plain passes (12 keys) of its steps at Level `from` and above (a sub-area level is credited down from higher passes), and of
 *  its steps on other areas' rows at any level. No step of the area's own pool is passed below `from`, so the pool gains no
 *  plain exercise at the low tiers and the edge under test (the only tier-t candidates are combination cells) is kept. */
function subsEarned(area: string, own: readonly { id: string }[], from = 4): Record<string, ItemState> {
  const inPool = new Set(own.map((e) => e.id));
  let out: Record<string, ItemState> = {};
  for (const s of SUB_AREAS) {
    if (s.area !== area || !s.gates) continue;
    for (let t = 0; t <= 8; t++) {
      for (const id of stepsOfSub(s.id as PianoSubId, t)) {
        if (t < from && inPool.has(id)) continue;
        const fam = familyOfLevel(id);
        const i = fam ? levelIdx(fam, id) : -1;
        if (fam && i >= 0) out = { ...out, ...passItems(fam, i, 12) };
      }
    }
  }
  return out;
}
const touchSubs = subsEarned('touch', touchEx);
const timeSubs = subsEarned('time', timeEx);
/** A combination item of a base level: `n` clean takes at `ratio` × the base target, spread over `sessions` sessions. */
function combo(fam: string, lvN: number, suffix: string, ratio: number, sessions: number, n: number): Record<string, ItemState> {
  const d = levelDrills(familyById(fam as FamilyId)!.levels[lvN], DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  const t = itemTargetBpm(d);
  const id = `${d.itemId}${suffix}`;
  const h = Array.from({ length: n }, (_, k) => ({ at: iso(now - (20 - Math.floor((k * sessions) / n) * 5) * 24 * H + k * 600_000), bpm: Math.round(t * ratio), cv: 0 }));
  return { [id]: { itemId: id, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, takes: n + 2, cleanBpm: h[0].bpm, goalBpm: t, targetBpm: t, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last: h[n - 1].at, history: h, passLog: h.map(({ at, bpm }) => ({ at, bpm })) } as unknown as ItemState };
}
/** The row's served pool composes exactly as the planner composes it (roundPlan.roundItems), transient session filters aside. */
function composes(row: AreaRow): boolean | null {
  const r = row.round;
  if (!r?.pool) return null;
  const passed = new Map<string, number>();
  for (const c of r.pool.cands) passed.set(c.exerciseId, Math.max(passed.get(c.exerciseId) ?? -1, c.tier));
  return composeColdRound(r.pool.cands, r.serveTier ?? r.tier, { passed, keyed: r.pool.keyed }) !== null;
}

describe('the cell stall: ready on cells, no composable round', () => {
  // two Touch values on one scale item, plus a third unit: three cells, two combination items, one plain pass at the tier
  const cells = { ...combo('scales', 4, ':x-artic-portato:x-loud-mp', 1, 2, 4), ...combo('scales', 5, ':x-loud-f', 0.9, 2, 4) };
  const learner = { ...passItems('scales', 4, 3), ...passItems('scales', 5, 3), ...plainPass('control-17'), ...plainPass('control-18'), ...cells, ...touchSubs };
  it('reproduced: before the fallback the mastered items alone leave fewer than 3 candidates', () => {
    const row = courseAreas('keys', { items: learner, now }).find((a) => a.area === 'touch')!;
    expect(row.round?.pool).toBeDefined();
    expect(composes(row)).toBe(true);
    // the offered items are flagged, and only the ones the mastered items could not supply
    const fb = row.round!.pool!.cands.filter((c) => c.fallback);
    expect(fb.length).toBeGreaterThan(0);
    for (const c of fb) expect(c.exerciseId.startsWith("cell:")).toBe(true);
  });
  it('mastered items are never flagged, and a learner whose mastered items compose gets no fallback', () => {
    const plain = { ...passItems('scales', 4, 3), ...plainPass('control-17'), ...plainPass('control-18'), ...plainPass('control-6'), ...plainPass('control-7') };
    const row = courseAreas('keys', { items: plain, now }).find((a) => a.area === 'touch')!;
    expect((row.round?.pool?.cands ?? []).some((c) => c.fallback)).toBe(false);
  });
});

describe('principle: no learner state makes a required Touch or Time round un-composable without an offer', () => {
  let seed = 20261215;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)];
  const BASES: [string, number][] = [['scales', 3], ['scales', 4], ['scales', 5], ['scales', 6], ['arpeggios', 4], ['arpeggios', 6], ['scales', 7]];
  const ONE = [':x-artic-staccato', ':x-loud-p', ':x-loud-f', ':x-accent-beat-1', ':x-loud-mp', ':x-artic-portato', ':x-swing-triplet'];
  const TWO = [':x-loud-p', ':x-accent-beat-1', ':x-loud-mp'];
  it('300 generated learners (plain passes, mastered and unmastered combinations, one- and two-value items): every served round composes whenever 3 exercises are passed at its tier', () => {
    let served = 0;
    let atEdge = 0;
    const bad: string[] = [];
    for (let n = 0; n < 300; n++) {
      let items: Record<string, ItemState> = { ...touchSubs, ...timeSubs };
      const P = Math.min(1, rnd() * 1.3);
      for (const e of [...touchEx, ...timeEx]) if (rnd() < P * (e.tier <= 3 ? 1 : 0.85)) items = { ...items, ...plainPass(e.id) };
      for (const [f, l] of BASES) if (rnd() < 0.8) items = { ...items, ...passItems(f, l, 3) };
      for (let m = Math.floor(rnd() * 12); m > 0; m--) {
        const [f, l] = pick(BASES);
        items = { ...items, ...combo(f, l, pick(ONE) + (rnd() < 0.6 ? pick(TWO) : ''), pick([0.85, 0.9, 1, 1.05, 1.2]), pick([1, 2, 3]), 3 + Math.floor(rnd() * 3)) };
      }
      for (const row of courseAreas('keys', { items, now })) {
        if (row.area !== 'touch' && row.area !== 'time') continue;
        const ok = composes(row);
        if (ok === null) continue;
        served++;
        const t = row.round!.serveTier ?? row.round!.tier;
        const passedAt = new Set((row.persist?.passes ?? []).filter((p) => p.tier >= t).map((p) => p.exerciseId)).size;
        if (row.round!.pool!.cands.some((c) => c.fallback)) atEdge++;
        // the sparse-area rule (fewer than ROUND_TAKES exercises passed at the tier) is the documented supply gap, not this one
        const exact = (row.persist?.passes ?? []).some((p) => p.tier === t);
        // (a lower tier served for a failed higher round with no pass at exactly it, K6, is the same kind of pre-existing supply rule)
        if (!ok && passedAt >= ROUND_TAKES && exact) bad.push(`#${n} ${row.area} t=${t}`);
      }
    }
    expect(served).toBeGreaterThan(400);
    expect(atEdge).toBeGreaterThan(0); // the sim really reaches the edge
    expect(bad).toEqual([]);
  }, 120_000);
  it('the offer is a real drill of the base, on its own item, clean conjunctive over its values', () => {
    const learner = { ...touchSubs, ...passItems('scales', 4, 3), ...plainPass('control-17'), ...plainPass('control-18'), ...combo('scales', 4, ':x-artic-portato:x-loud-mp', 1, 2, 4), ...combo('scales', 5, ':x-loud-f', 0.9, 2, 4) };
    const row = courseAreas('keys', { items: learner, now }).find((a) => a.area === 'touch')!;
    for (const c of (row.round?.pool?.cands ?? []).filter((x) => x.exerciseId.startsWith('cell:'))) {
      expect(c.drill.goal.expr?.length).toBeGreaterThan(0);
      expect(c.drill.itemId).toContain(':x-');
      expect(comboId(c.drill.itemId.split(':x-')[0], c.drill.goal.expr!)).toBe(c.drill.itemId);
    }
  });
});

describe('composeColdRound: the candidate cut keeps an exercise at exactly t', () => {
  it('many rested passes above t never push the only tier-t exercise out of the pool', () => {
    const cands: ColdCand[] = [];
    for (let e = 0; e < 14; e++) for (let k = 0; k < 4; k++) cands.push({ exerciseId: `hi-${e}`, tier: 6, key: k, last: 1000 + e });
    cands.push({ exerciseId: 'only-at-t', tier: 2, key: 0, last: Date.now() });
    const passed = new Map(cands.map((c) => [c.exerciseId, c.tier] as [string, number]));
    const got = composeColdRound(cands, 2, { passed, keyed: true });
    expect(got).not.toBeNull();
    expect(got!.items.some((c) => c.exerciseId === 'only-at-t')).toBe(true);
  });
});
