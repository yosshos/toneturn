// SPEC-IMPROV-FOLD Q7 (owner 2026-12-20): the one-ladder merge must not lower any learner's shown improvisation level.
// This sim computes, on seeded improvLog shapes (the stored entry shape: level, key, tier, score, cardsPass, clean,
// fresh, novel, src, rid) and stage passes, every number the improvisation area level and its round read from the
// block evidence: the tiers of the 14 charts, the sticky blk: passes, the improvisation area rank, the round items of
// every tier and the studio / practice level. The "before" numbers were captured on the code before the merge
// (tests/fixtures/improvLadderBaseline.json, re-taken 2026-12-21 after the charts were placed at their stage's level);
// the test compares the current ladder's numbers with them.
import { IMPROV_LEVELS } from '../../src/engine/charts';
import { blockPasses, blockRoundItems, blockTierOf, heldOutKeys, studioLevelOf, type ImprovLogEntry } from '../../src/engine/improvEvidence';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../../src/engine/axisRank';
import { areasOf } from '../../src/engine/areaMap';
import { instrumentExercises } from '../../src/engine/progressView';

const H = 3600_000;
const T0 = Date.UTC(2026, 10, 1, 9);
/** A small seeded stream (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The one stored learner (DB read 2026-12-20, ids left out): 3 rotation takes on level 4 in C, none clean. */
export const STORED_LOG: ImprovLogEntry[] = [
  { takeId: 's1', at: 1797760243244, level: 4, key: 0, tier: 2, score: 0.35474069396263375, cardsPass: false, clean: false, fresh: true, novel: true, src: 'rotation', lineKey: '' },
  { takeId: 's2', at: 1797760411605, level: 4, key: 0, tier: 2, score: 0.5097688748435094, cardsPass: false, clean: false, fresh: false, novel: true, src: 'rotation', lineKey: '' },
  { takeId: 's3', at: 1797760439599, level: 4, key: 0, tier: 2, score: 0.3298493272678562, cardsPass: false, clean: false, fresh: false, novel: true, src: 'rotation', lineKey: '' },
];

/** A seeded learner: up to 60 block takes over up to 40 sessions, at levels around a home band, with a tier written at
 *  the time (the entry's own field: the merge never rewrites a stored entry). */
export function simLog(seed: number): ImprovLogEntry[] {
  const r = rng(seed);
  // half the learners are strong and steady (many fresh, clean takes: the blk: passes the rank reads), half mixed
  const strong = seed % 2 === 0;
  const n = strong ? 40 + Math.floor(r() * 81) : Math.floor(r() * 61);
  const band = 1 + Math.floor(r() * 14);
  const skill = strong ? 0.8 + r() * 0.2 : r();
  const out: ImprovLogEntry[] = [];
  let at = T0;
  for (let i = 0; i < n; i++) {
    at += r() < 0.35 ? 3 * H + Math.floor(r() * 40 * H) : Math.floor(r() * 20 * 60_000);
    const lv = Math.max(1, Math.min(14, band + Math.floor(r() * (strong ? 3 : 5)) - (strong ? 1 : 2)));
    const tier = blockTierOf(lv) ?? 1;
    const score = Math.min(1, Math.max(0, skill * 0.6 + r() * 0.5));
    const cardsPass = r() < (strong ? 0.97 : 0.4 + skill * 0.5);
    const key = Math.floor(r() * 12);
    const fresh = !out.some((e) => e.level === lv && e.key === key);
    const novel = r() < (strong ? 0.97 : 0.85);
    out.push({ takeId: `t${seed}:${i}`, at, level: lv, key, tier, score, cardsPass, clean: cardsPass && score >= (tier >= 6 ? 0.7 : tier >= 4 ? 0.65 : 0.6), fresh, novel, src: 'rotation', lineKey: '' });
  }
  return out;
}

/** Stage passes of the same learner (the k-istage steps): the improvisation exercises up to a seeded tier. */
function simStagePasses(seed: number, exs: readonly AxisExercise[]): AxisPass[] {
  const r = rng(seed * 7 + 3);
  const top = Math.floor(r() * 9);
  return exs.filter((e) => e.tier <= top && r() < 0.7).map((e, i) => ({ exerciseId: e.id, tier: e.tier, key: Math.floor(r() * 12), at: T0 + i * 3 * H }));
}

export interface LadderSnapshot {
  tiers: Record<string, number | null>;
  heldOut: Record<string, number[]>;
  studioLevel: number[];
  exercises: string[];
  rounds: Record<string, { level: number; key: number; tier: number }[]>;
  learners: { seed: number; entries: number; blk: string[]; rank: number | null; rankNoBlk: number | null }[];
  stored: { blk: string[]; rounds: Record<string, { level: number; key: number; tier: number }[]> };
}

export function ladderSnapshot(learners = 400): LadderSnapshot {
  const improv = areasOf('keys').find((a) => a.id === 'improv')!;
  const exs = instrumentExercises('keys', improv);
  const tiers: Record<string, number | null> = {};
  const heldOut: Record<string, number[]> = {};
  for (const l of IMPROV_LEVELS) {
    tiers[l.n] = blockTierOf(l.n);
    heldOut[l.n] = heldOutKeys(l.n);
  }
  const roundsOf = (log: readonly ImprovLogEntry[]) => Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((t) => [t, blockRoundItems(t, log, [], T0 + 400 * 24 * H)]));
  const out: LadderSnapshot['learners'] = [];
  for (let seed = 1; seed <= learners; seed++) {
    const log = simLog(seed);
    const blk = blockPasses('keys', log);
    const stage = simStagePasses(seed, exs);
    const rank = axisRankStageA({ exercises: exs, passes: [...stage, ...blk], rankHW: null, placedTier: null, courseTop: 8, started: true }).rank;
    const rankNoBlk = axisRankStageA({ exercises: exs, passes: stage, rankHW: null, placedTier: null, courseTop: 8, started: true }).rank;
    out.push({ seed, entries: log.length, blk: blk.map((p) => `${p.exerciseId}@${p.tier}`), rank, rankNoBlk });
  }
  return {
    tiers,
    heldOut,
    studioLevel: [null, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((x) => studioLevelOf(x)),
    exercises: exs.map((e) => `${e.id}@${e.tier}`).sort(),
    rounds: roundsOf([]),
    learners: out,
    stored: { blk: blockPasses('keys', STORED_LOG).map((p) => `${p.exerciseId}@${p.tier}`), rounds: roundsOf(STORED_LOG) },
  };
}
