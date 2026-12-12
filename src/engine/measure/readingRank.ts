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
//   • `readingPassRecords(attempts, levelOf)`: per reading level, READING_PASS over that level's fresh attempts (≥ 8 on
//     ≥ 3 days, P(p ≥ 0.6) ≥ 0.95, checked after every attempt in order); a passed level gives one sticky record per
//     key read clean up to the passing attempt, `exerciseId` = the level id (the axis's existing exercise ids), the tier
//     = the level's content tier, `at` = the passing attempt.
//   • `freshCount(attempts)`: the "Reading new music: N so far" line's numbers (attempts and days).
//
// Build note (spec vs code, recorded in the P0 report): §3.3 sketches one exercise per family per tier; the axis's
// exercises are its reading levels (one per level, as on every axis, ids unchanged) because a one-family course (piano:
// k-read only) would have one exercise per tier, and fix 1 (≥ 2 distinct exercises) would then make every tier need the
// tier above.
//
// P5 (§3.3 the tempo factor): an attempt carries its credited reading tier R (readingTier.ts: the excerpt's tier less
// κ · log2 of how far below the tier's reference speed it was read; untimed − 2), written at the first take. A level
// passes at the highest tier t whose attempts with R ≥ t pass READING_PASS; the record's tier is t (an attempt from
// before P5 has no R: the level's tier stands in, as in P0). The secondary pool (library excerpts, a piece's first
// read, §3.1 sources 2–3) is one more exercise per tier (`<prefix>pool-<t>`): `pool: true` groups its attempts.

import { localDayOf } from '../localDay';
import { patternIdOf } from '../channelPlan';
import type { ItemState } from '../drills/types';
import type { AxisPass } from '../axisRank';
import { readingPassIndex, READING_PASS, type ReadingPassOpts } from './readingPass';
import { qualifies, sessionsIn, type PracticeTake } from './sessionsAdapter';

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
  /** §3.3 (P5): the credited reading tier of this first contact (absent before P5: the level's tier stands in). */
  R?: number;
}

const mod12 = (k: number) => ((k % 12) + 12) % 12;

/** The fresh first-contact channels: a reading excerpt read at sight, a phrase played back by ear (SPEC-AREA-MEASURE §3.4). */
export type FreshChannel = 'page-sight' | 'ear-fresh';

/** The item's first fresh take on `channel`: its time (the stored one, else the earliest the item knows), verdict and
 *  tempo. ladder.ts writes t0 / c0 / b0 for `page-sight` only; an `ear-fresh` item reads the legacy rule below (the
 *  earliest time, clean only when every fresh take was clean) until the writer covers it (§3.4 build note). */
function firstSight(st: ItemState, channel: FreshChannel = 'page-sight'): { at: string; clean: boolean; bpm: number; R?: number } | null {
  const ch = st.channels?.[channel];
  if (!ch || ch.n <= 0) return null;
  if (ch.t0) return { at: ch.t0, clean: !!ch.c0, bpm: ch.b0 ?? 0, ...(typeof ch.r0 === 'number' ? { R: ch.r0 } : {}) };
  // an item played before the first-take fields: the earliest moment the item records, and clean only when every sight
  // take was clean (the first one cannot be told apart)
  const times = [ch.at, st.history?.[0]?.at, st.passLog?.[0]?.at, st.firstClean?.at, st.last].filter((x): x is string => !!x);
  if (!times.length) return null;
  return { at: times.reduce((a, b) => (b < a ? b : a)), clean: ch.clean >= ch.n, bpm: ch.best };
}

/** §3.1: the fresh first-contact attempts of these families, oldest first; one per pattern (the earliest). */
export function freshReadingAttempts(items: Record<string, ItemState>, families: ReadonlySet<string>, channel: FreshChannel = 'page-sight'): ReadingAttempt[] {
  const byPattern = new Map<string, ReadingAttempt>();
  for (const st of Object.values(items)) {
    if (!st || !families.has(String(st.family))) continue;
    const f = firstSight(st, channel);
    if (!f) continue;
    const pattern = patternIdOf(st.itemId);
    const a: ReadingAttempt = { itemId: st.itemId, pattern, family: String(st.family), key: mod12(st.key ?? 0), at: f.at, day: localDayOf(f.at), clean: f.clean, bpm: f.bpm, ...(f.R !== undefined ? { R: f.R } : {}) };
    const cur = byPattern.get(pattern);
    if (!cur || a.at < cur.at) byPattern.set(pattern, a);
  }
  // B3b (owner 2026-12-12): every salted take met fresh is its own attempt (new material each time: the fresh slot)
  for (const st of Object.values(items)) {
    if (!st || !families.has(String(st.family)) || !st.takeLog) continue;
    const f0 = firstSight(st, channel)?.at;
    for (const x of st.takeLog) {
      if (x.fc === undefined || !x.sd || x.at === f0) continue;
      const pattern = `${patternIdOf(st.itemId)}~${mod12(st.key ?? 0)}~${x.sd}`;
      if (byPattern.has(pattern)) continue;
      byPattern.set(pattern, { itemId: st.itemId, pattern, family: String(st.family), key: mod12(st.key ?? 0), at: x.at, day: localDayOf(x.at), clean: x.fc === 1, bpm: x.fb ?? 0, ...(typeof x.fr === 'number' ? { R: x.fr } : {}) });
    }
  }
  return [...byPattern.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : x.itemId < y.itemId ? -1 : 1));
}

/** The level an attempt belongs to (its id and content tier) and whether that level is keyed; null = not on this axis.
 *  `pool`: the secondary pool (library excerpts, a piece's first read) — its record id is `<levelId>-<t>` per tier. */
export type ReadLevelOf = (a: ReadingAttempt) => { levelId: string; tier: number; keyed: boolean; pool?: boolean } | null;

/** §3.3 the tier an attempt counts at: its credited R, else (before P5) its level's tier. */
export const attemptTier = (a: Pick<ReadingAttempt, 'R'>, levelTier: number): number => (typeof a.R === 'number' ? a.R : levelTier);

/** §3.3: the sticky reading pass records (per level, READING_PASS on its fresh attempts with R ≥ t, at the highest such t). */
export function readingPassRecords(attempts: readonly ReadingAttempt[], levelOf: ReadLevelOf, o: ReadingPassOpts = READING_PASS, /** The course's other takes (the practice session each attempt lies in, `sessionsIn`). */ practice: readonly PracticeTake[] = []): AxisPass[] {
  const byLevel = new Map<string, { tier: number; keyed: boolean; pool: boolean; xs: ReadingAttempt[] }>();
  for (const a of attempts) {
    const lv = levelOf(a);
    if (!lv) continue;
    const g = byLevel.get(lv.levelId) ?? { tier: lv.tier, keyed: lv.keyed, pool: !!lv.pool, xs: [] };
    g.xs.push(a);
    byLevel.set(lv.levelId, g);
  }
  const out: AxisPass[] = [];
  // SPEC-AREA-MEASURE D0 / RT1: the spread counts qualifying practice sessions (>= 2 h apart, >= 3 attempts or >= 5 min),
  // never calendar days; an attempt in a tiny session joins the last qualifying one before it
  const spreadOf = spreadIndex(attempts, practice);
  for (const [levelId, g] of byLevel) {
    const rs = g.xs.map((a) => attemptTier(a, g.tier));
    const top = Math.floor(Math.max(...rs) + 1e-9);
    for (let t = top; t >= 0; t--) {
      const xs = g.xs.filter((_, i) => rs[i] >= t - 1e-9);
      const idx = readingPassIndex(xs.map((a) => ({ day: spreadOf(a.at), clean: a.clean })), o);
      if (idx < 0) continue;
      const upTo = xs.slice(0, idx + 1);
      const at = Date.parse(xs[idx].at);
      const keys = g.keyed ? [...new Set(upTo.filter((a) => a.clean).map((a) => a.key))] : [null];
      for (const key of keys) out.push({ exerciseId: g.pool ? `${levelId}-${t}` : levelId, tier: t, key, at });
      break;
    }
  }
  return out;
}

/** The spread unit of an attempt: the index of its qualifying session (sessionsAdapter.ts), derived on read. A session
 *  qualifies by the PRACTICE session it lies in (`sessionsIn` over the course's other takes, P8 2026-12-10): the daily
 *  sight dose is one fresh excerpt inside a session of other practice, and judged on the reads alone it never counted. */
function spreadIndex(attempts: readonly { at: string }[], practice: readonly PracticeTake[] = []): (at: string) => number {
  const ss = sessionsIn(attempts, practice);
  const unit: number[] = [];
  let last = -1;
  for (let i = 0; i < ss.length; i++) {
    if (qualifies(ss[i])) last = i;
    unit.push(last);
  }
  return (at) => {
    const t = Date.parse(at);
    let i = -1;
    for (let k = 0; k < ss.length && ss[k].start <= t; k++) i = k;
    return i < 0 ? -1 : unit[i];
  };
}

/** "Reading new music: N so far · the level shows after 8 in 3 sessions": the attempts and their distinct qualifying
 *  sessions (`days` keeps its name; it counts sessions since SPEC-AREA-MEASURE D0). */
export function freshCount(attempts: readonly ReadingAttempt[], practice: readonly PracticeTake[] = []): { n: number; days: number; need: number; needDays: number } {
  const unit = spreadIndex(attempts, practice);
  return { n: attempts.length, days: new Set(attempts.map((a) => unit(a.at)).filter((u) => u >= 0)).size, need: READING_PASS.minAttempts, needDays: READING_PASS.minDays };
}
