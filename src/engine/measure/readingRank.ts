// The Sight-reading evidence (docs/SPEC-REPERTOIRE-READING.md §3.1, §3.3, §3.5; fixes W1): ONLY fresh first-contact takes
// count, each once, and a reading level passes by the READING_PASS test (readingPass.ts) on them, never by a tempo ladder
// of a known item. The rank itself is the one engine's (axisRank.ts `axisRankStageA`), fed by the records built here;
// nothing in this file derives a level. Pure.
//
//   • `freshReadingAttempts(items, families)`: one attempt per never-seen pattern (the item id without its key,
//     channelPlan `patternIdOf`): the item's first `page-sight` take (ladder.ts writes its day, verdict and tempo as
//     `channels['page-sight'].t0 / c0 / b0`). A repeat is never an attempt (its later takes are `page-known`); a
//     transposed repeat (the same pattern in another key) is never an attempt (only the earliest of a pattern counts);
//     a take after a demo, Listen first, Show me or a void is `page-known` at the writer (channel.ts `defaultChannel`
//     reads the looked mark) and so is never an attempt either.
//   • `readingPassRecords(attempts, levelOf)`: per reading level, READING_PASS over that level's fresh attempts (≥ 8 in
//     ≥ 3 sessions — owner 2026-12-09: sessions ≥ COLD_GAP_H apart, measureSession.ts, not local days — P(p ≥ 0.6) ≥ 0.95,
//     checked after every attempt in order); a passed level gives one sticky record per
//     key read clean up to the passing attempt, `exerciseId` = the level id (the axis's existing exercise ids), the tier
//     = the level's content tier, `at` = the passing attempt.
//   • `freshCount(attempts)`: the "Reading new music: N so far" line's numbers (attempts and sessions).
//
// Build note (spec vs code, recorded in the P0 report): §3.3 sketches one exercise per family per tier; the axis's
// exercises are its reading levels (one per level, as on every axis, ids unchanged) because a one-family course (piano:
// k-read only) would have one exercise per tier, and fix 1 (≥ 2 distinct exercises) would then make every tier need the
// tier above. The §3.3 reading tier with its tempo factor (`readingTier`, R) replaces the level's tier in P5.

import { localDayOf } from '../localDay';
import { sessionCount, sessionIds } from '../measureSession';
import { patternIdOf } from '../channelPlan';
import type { ItemState } from '../drills/types';
import type { AxisPass } from '../axisRank';
import { readingPassIndex, READING_PASS, type ReadingPassOpts } from './readingPass';

export interface ReadingAttempt {
  itemId: string;
  /** The key-free pattern (one attempt per pattern, ever). */
  pattern: string;
  family: string;
  key: number;
  at: string;
  day: string;
  clean: boolean;
  bpm: number;
}

const mod12 = (k: number) => ((k % 12) + 12) % 12;

/** The item's first sight take: its time (the stored one, else the earliest the item knows), verdict and tempo. */
function firstSight(st: ItemState): { at: string; clean: boolean; bpm: number } | null {
  const ch = st.channels?.['page-sight'];
  if (!ch || ch.n <= 0) return null;
  if (ch.t0) return { at: ch.t0, clean: !!ch.c0, bpm: ch.b0 ?? 0 };
  // an item played before the first-take fields: the earliest moment the item records, and clean only when every sight
  // take was clean (the first one cannot be told apart)
  const times = [ch.at, st.history?.[0]?.at, st.passLog?.[0]?.at, st.firstClean?.at, st.last].filter((x): x is string => !!x);
  if (!times.length) return null;
  return { at: times.reduce((a, b) => (b < a ? b : a)), clean: ch.clean >= ch.n, bpm: ch.best };
}

/** §3.1: the fresh first-contact attempts of these families, oldest first; one per pattern (the earliest). */
export function freshReadingAttempts(items: Record<string, ItemState>, families: ReadonlySet<string>): ReadingAttempt[] {
  const byPattern = new Map<string, ReadingAttempt>();
  for (const st of Object.values(items)) {
    if (!st || !families.has(String(st.family))) continue;
    const f = firstSight(st);
    if (!f) continue;
    const pattern = patternIdOf(st.itemId);
    const a: ReadingAttempt = { itemId: st.itemId, pattern, family: String(st.family), key: mod12(st.key ?? 0), at: f.at, day: localDayOf(f.at), clean: f.clean, bpm: f.bpm };
    const cur = byPattern.get(pattern);
    if (!cur || a.at < cur.at) byPattern.set(pattern, a);
  }
  return [...byPattern.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : x.itemId < y.itemId ? -1 : 1));
}

/** The level an attempt belongs to (its id and content tier) and whether that level is keyed; null = not on this axis. */
export type ReadLevelOf = (a: ReadingAttempt) => { levelId: string; tier: number; keyed: boolean } | null;

/** §3.3: the sticky reading pass records (READING_PASS per level on its fresh attempts). */
export function readingPassRecords(attempts: readonly ReadingAttempt[], levelOf: ReadLevelOf, o: ReadingPassOpts = READING_PASS): AxisPass[] {
  const byLevel = new Map<string, { tier: number; keyed: boolean; xs: ReadingAttempt[] }>();
  for (const a of attempts) {
    const lv = levelOf(a);
    if (!lv) continue;
    const g = byLevel.get(lv.levelId) ?? { tier: lv.tier, keyed: lv.keyed, xs: [] };
    g.xs.push(a);
    byLevel.set(lv.levelId, g);
  }
  const out: AxisPass[] = [];
  for (const [levelId, g] of byLevel) {
    // the cluster readingPass calls a day is the session (owner 2026-12-09)
    const sid = sessionIds(g.xs);
    const num = new Map([...new Set(sid)].map((s, i) => [s, i] as const));
    const idx = readingPassIndex(g.xs.map((a, i) => ({ day: num.get(sid[i])!, clean: a.clean })), o);
    if (idx < 0) continue;
    const upTo = g.xs.slice(0, idx + 1);
    const at = Date.parse(g.xs[idx].at);
    const keys = g.keyed ? [...new Set(upTo.filter((a) => a.clean).map((a) => a.key))] : [null];
    for (const key of keys) out.push({ exerciseId: levelId, tier: g.tier, key, at });
  }
  return out;
}

/** "Reading new music: N so far · the level shows after 8 in 3 sessions": the attempts and their sessions (`days`). */
export function freshCount(attempts: readonly ReadingAttempt[]): { n: number; days: number; need: number; needDays: number } {
  return { n: attempts.length, days: sessionCount(attempts), need: READING_PASS.minAttempts, needDays: READING_PASS.minDays };
}
