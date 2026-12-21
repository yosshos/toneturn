// The promotion round of Sight-reading and By ear (docs/SPEC-SIGHT-READING-LADDER.md §3.4, §8; AUDIT-BY-EAR §4.8, §4.9;
// SPEC-PRACTICE-BY-SUBAREA §4.3; owner 2026-12-12: reading and by-ear are measured like scales). Pure.
//
// It replaces the interim rule (4 at-tempo fresh takes in one sitting, ≥ 3 clean). The one round of every key-based
// sub-area (promotion.ts `promote` decides when it counts: after the tier became ready, the same session too since owner 2026-12-20, the growing retry wait):
//   • keys: `roundKeyCount` keys (2 when the level's set has ≤ 3, else 3) from the level's key set — the COVERED keys,
//     stalest first (keyState.ts `roundKeys`, the same draw as every key-based sub-area); a course without key sets
//     samples the round step's own keys, the one played longest ago first;
//   • one fresh stage-c take per sampled key (a new passage / call, at the target, count-in + click + now-cue), salted
//     `rd<tier>-…` (roundSalt) so the take log says it was a round take; nothing else is stored;
//   • the frozen pass rule decides each take: clean at ≥ PASS_SHARE of the item's target (the measuring take of
//     `itemPass`); the round passes with every take so when it has 2 keys, all but one when it has 3 (the cold-takes
//     round's 2 of 3). A round left before its last key is no try (never a loss).

import { PASS_SHARE } from '../drills/ladder';
import { sessionIndex, type Session } from '../measure/sessionsAdapter';
import type { RoundTry } from '../promotion';
import { keyId, roundKeyCount, type KeyRef } from './keySets';

export type FreshRoundArea = 'reading' | 'byear';

const SALT_RE = /^rd(\d+)-/;
/** The salt of a round take: the tier asked, the area, the day and the key (a reload the same day shows the same passage). */
export const roundSalt = (area: FreshRoundArea, tier: number, key: KeyRef, day: string): string => `rd${tier}-${area === 'byear' ? 'e' : 'r'}-${day}-${keyId(key)}`;
/** The tier a take's salt asked for, when it was a round take (null: a practice take). */
export const roundTierOfSalt = (sd: string | null | undefined): number | null => {
  const m = sd ? SALT_RE.exec(sd) : null;
  return m ? Number(m[1]) : null;
};

/** The keys a round at a set of `setSize` keys samples (SPEC-PRACTICE-BY-SUBAREA Q9). */
export const freshRoundKeyCount = (setSize: number): number => Math.max(1, Math.min(setSize, roundKeyCount(setSize)));
/** The clean takes a round of `n` keys needs: all of 2, all but one of 3. */
export const roundCleanNeed = (n: number): number => (n <= 2 ? n : n - 1);

/** A measuring take as round evidence. */
export interface RoundTakeIn {
  at: string;
  clean: boolean;
  bpm: number;
  /** The item's target (stage c). */
  target: number;
  /** The step's content tier. */
  tier: number;
  key: number;
  minor?: boolean;
  /** The tier its round salt asked (null: not a round take). */
  rd: number | null;
  exerciseId: string;
}

/** One take of a round as the result line reads it. */
export interface RoundTakeOut {
  key: number;
  minor: boolean;
  clean: boolean;
  bpm: number;
  target: number;
  exerciseId: string;
}

export interface FreshRoundTry extends RoundTry {
  t: number;
  /** The clean takes it needed. */
  need: number;
  takes: RoundTakeOut[];
}

/** The frozen rule on one take: clean at ≥ PASS_SHARE of the item's target. */
export const roundTakeOk = (x: Pick<RoundTakeIn, 'clean' | 'bpm' | 'target'>): boolean => x.clean && x.target > 0 && x.bpm >= PASS_SHARE * x.target - 1e-9;

/**
 * The tier-t rounds after `after`: per session, the round takes asked at ≥ t on steps at ≥ t (in a key of the step's set
 * for t: `keyOk`), the first take of each key; the first `keyCount` keys make one try.
 */
export function freshRoundTries(takes: readonly RoundTakeIn[], t: number, after: number, o: { sessions: readonly Session[]; keyCount: number; keyOk?: (x: RoundTakeIn, t: number) => boolean }): FreshRoundTry[] {
  const bySess = new Map<number, RoundTakeIn[]>();
  for (const x of takes) {
    const at = Date.parse(x.at);
    if (x.rd === null || x.rd < t || x.tier < t || !(at > after)) continue;
    if (o.keyOk && !o.keyOk(x, t)) continue;
    const s = sessionIndex(o.sessions, at);
    (bySess.get(s) ?? bySess.set(s, []).get(s)!).push(x);
  }
  const n = Math.max(1, o.keyCount);
  const need = roundCleanNeed(n);
  const out: FreshRoundTry[] = [];
  for (const [, xs] of [...bySess].sort((a, b) => a[0] - b[0])) {
    const seen = new Set<string>();
    const pick: RoundTakeIn[] = [];
    for (const x of xs.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))) {
      const k = `${x.key}${x.minor ? 'm' : ''}`;
      if (seen.has(k)) continue; // one take per key: the first
      seen.add(k);
      pick.push(x);
      if (pick.length === n) break;
    }
    if (pick.length < n) continue;
    const ok = pick.filter(roundTakeOk).length;
    out.push({ at: Date.parse(pick[n - 1].at), pass: ok >= need, t, need, takes: pick.map((x) => ({ key: x.key, minor: !!x.minor, clean: roundTakeOk(x), bpm: x.bpm, target: x.target, exerciseId: x.exerciseId })) });
  }
  return out;
}

/** Stalest first: the keys ordered by their last time (never = first), then as given. */
export function stalestKeys(keys: readonly KeyRef[], lastAt: (k: KeyRef) => number | null): KeyRef[] {
  return keys
    .map((k, i) => ({ k, i, t: lastAt(k) ?? -Infinity }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map((x) => x.k);
}
