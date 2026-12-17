// The key round (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §3.4, chunk B3; owner Q3): consecutive By key sessions in one key
// until every open KEY-BASED sub-area has had one visit there, over about 3–4 sessions. Pure.
//
//   • Stored: only `keyRound[<inst>:<key>] = startedAt` (DrillSettings.keyRound, synced with the drills settings), so a
//     reload or another device never loses the round. Everything else is derived from the items' take logs.
//   • A visit = VISIT_TAKES takes of the sub-area's items in the key since the round started, or an acquisition
//     (ACQUIRE_CLEAN clean takes of one item); a single take fills nothing.
//   • The round closes when every open key-based sub-area has a visit, or after ROUND_MAX_SESSIONS sessions in the key
//     (the missing sub-areas are dropped and named: a content gap to log). A stale round (ROUND_STALE_MS without a
//     session in the key: a forgetting signal, so days are allowed) restarts. A closed or stale round restarts at the
//     next session in the key: `fresh` tells the caller to store `start`.
//   • The session's set (keyCoach keySelect) adds KEY_ROUND_BONUS to a sub-area not yet visited in this round (below the
//     +0.35 of a take due for its measuring take, select.ts needOf).
//   • Fresh items (reading, play back, transposition: B3b) keep their own rotation and never hold a round open.

import type { ItemState } from '../drills/types';
import { ACQUIRE_CLEAN, VISIT_TAKES } from '../drills/spiral';
import { COLD_GAP_MS } from '../measure/sessionsAdapter';
import { keyId, type KeyRef } from './keySets';
import type { KeysLeft } from './keyState';

/** `<inst>:<pc>` (major) / `<inst>:<pc>m` (minor) → the round's start (ms). */
export type KeyRoundMap = Record<string, number>;

/** §3.3 the coverage term: a sub-area not yet visited in this key in this round. */
export const KEY_ROUND_BONUS = 0.25;
/** §3.4 a round with no session in its key for this long restarts. */
export const ROUND_STALE_MS = 14 * 86_400_000;
/** §3.4 a round that cannot close in this many sessions drops the missing sub-areas. */
export const ROUND_MAX_SESSIONS = 6;

// §10.2 the round's capacity (2026-12-13). With B10's content and B3b's fresh slot a Level 3 round holds ~10 key-based
// sub-areas (melody with chords and the arpeggios each hand L0–L2 included), while the session's set rotates only 2–4
// of them. The round now has a WINDOW (sessions) and each session a QUOTA of owed sub-areas:
//   quota = ⌈ owed sub-areas left ÷ sessions left in the window but its last (slack) ⌉;
// the set's own owed sub-areas count toward it (the warm-up scale and the harmonised spine too), and the rest of the
// quota are SHORT VISITS — one visit each (VISIT_TAKES takes, or a new element's coordination budget), right after the
// session's lead, then out of the rotation. The set keeps its rotation (the tempo build, the challenge rising); a short
// visit opens where the exercise left off like any return (tempo never resets on switching).

/** §10.2 the window for a skilled learner's session of ROUND_SHORT_MINUTES or more (owner Q3: 3–4 sessions). */
export const ROUND_WINDOW = 4;
/** §10.2 the window for a shorter session (the harness's L0 bound). */
export const ROUND_WINDOW_LONG = 6;
/** Sessions under this many minutes get the longer window. */
export const ROUND_SHORT_MINUTES = 20;

/** §10.2 the sessions a key round should take at this session length (never past ROUND_MAX_SESSIONS). */
export const roundWindow = (minutes: number): number => (minutes < ROUND_SHORT_MINUTES ? ROUND_WINDOW_LONG : ROUND_WINDOW);

/** §10.2 the owed sub-areas this session should visit: the owed ones left spread over the window's sessions left but
 *  its last (that one is slack: a long first exposure or a short session that falls behind catches up there), at least
 *  one a session while any is owed; all of them once only the last session is left. */
export function roundQuota(r: Pick<KeyRoundState, 'due' | 'sessions'>, window: number): number {
  if (!r.due.length) return 0;
  return Math.ceil(r.due.length / Math.max(1, Math.min(window, ROUND_MAX_SESSIONS) - 1 - r.sessions));
}

const mod12 = (k: number) => ((k % 12) + 12) % 12;
/** The round's key in the map. */
export const roundKeyOf = (inst: string, root: number, group: string): string => `${inst}:${mod12(root)}${group === 'minor' ? 'm' : ''}`;

/** One open key-based sub-area of the key and the items (in this key) whose takes visit it. */
export interface RoundSub {
  sub: string;
  itemIds: readonly string[];
}

export interface KeyRoundState {
  key: string;
  /** The round's start: the stored one, or `now` when a new round starts (`fresh`). */
  start: number;
  /** A new round starts with this session (none stored, the last one closed, or stale): store `start`. */
  fresh: boolean;
  /** The open key-based sub-areas, in the order given. */
  open: string[];
  /** Those visited in this round. */
  visited: string[];
  /** Those still waiting (the coverage term's sub-areas). */
  due: string[];
  /** Sessions played in the key since the round started. */
  sessions: number;
  /** Sub-areas dropped from the round that ran out of sessions (content gaps to log). */
  dropped: string[];
  /** §10.2 due-ness: owed sub-areas with takes in this round but no visit yet (cut short by a session's end): the next
   *  session finishes them first. */
  begun: string[];
  /** The key was played before this round started (any take of the round's items before `start`): a round that is not
   *  the learner's first in the key carries its quota from its first session. */
  known: boolean;
}

export const takeTimes = (st: ItemState | undefined): number[] => {
  if (!st) return [];
  // (every take of the visit: the ladder's takes and the rubato stage takes — free time, quarters — as the coach counts
  // the visit's takes; a first exposure's free-time take is one of its VISIT_TAKES)
  const log = [...(st.takeLog ?? []), ...(st.stageLog ?? [])].map((x) => Date.parse(x.at)).filter((t) => Number.isFinite(t));
  if (log.length) return log;
  const l = st.last ? Date.parse(st.last) : NaN;
  return Number.isFinite(l) ? [l] : [];
};
const cleanTimes = (st: ItemState | undefined): number[] => (st ? [...(st.passLog ?? []).map((x) => x.at), ...(st.cold ?? []).filter((x) => x.clean).map((x) => x.at)].map((a) => Date.parse(a)).filter((t) => Number.isFinite(t)) : []);
/** The start (ms) of each session among take times (a gap of COLD_GAP_MS or more starts a new one), ascending. */
export const sessionStartsOf = (ts: readonly number[]): number[] => {
  const s = [...ts].sort((a, b) => a - b);
  return s.filter((t, i) => i === 0 || t - s[i - 1] >= COLD_GAP_MS);
};
/** Sessions among take times. */
const sessionCount = (ts: number[]): number => sessionStartsOf(ts).length;
/** How many sessions began after a take (all of them when it is null: never played). */
export const sessionsSince = (starts: readonly number[], lastTake: number | null): number => (lastTake === null ? starts.length : starts.filter((s) => s > lastTake).length);

/** BYKEY-AUDIT G2 (owner wish 2026-12-18): a key-free group (Touch, Time) is owed one visit per round window: it joins the
 *  session as one short visit once this many sessions in the key passed without it (the key round's own quota is for the
 *  key-based sub-areas; this one is lighter — one a session at most — so Touch and Time cannot starve behind them). */
export const freeGap = (window: number): number => window;

function stateSince(start: number, subs: readonly RoundSub[], items: Record<string, ItemState>, now = Infinity) {
  const visited: string[] = [];
  const begun: string[] = [];
  const all: number[] = [];
  let known = false;
  for (const s of subs) {
    let takes = 0;
    let clean = 0;
    for (const id of new Set(s.itemIds)) {
      const tt = takeTimes(items[id]);
      if (tt.some((t) => t < start)) known = true;
      // (a take stamped after now — another device's clock — is not counted: it would hold a closed round open)
      const ts = tt.filter((t) => t >= start && t <= now);
      takes += ts.length;
      all.push(...ts);
      // an acquisition is one item's (ACQUIRE_CLEAN clean takes of the same exercise, spiral.ts): two single passes on
      // two items (licks met once as a variation on another visit) are no visit (§3.4: a single take fills nothing)
      clean = Math.max(clean, cleanTimes(items[id]).filter((t) => t >= start && t <= now).length);
    }
    if (takes >= VISIT_TAKES || clean >= ACQUIRE_CLEAN) visited.push(s.sub);
    else if (takes > 0) begun.push(s.sub);
  }
  return { visited, begun, known, sessions: sessionCount(all), last: all.length ? Math.max(...all) : null };
}

/** The key's round now (§3.4): derived from the stored start and the items' takes. */
export function keyRoundState(map: KeyRoundMap | undefined, key: string, subs: readonly RoundSub[], items: Record<string, ItemState>, now: number): KeyRoundState {
  const open = subs.map((s) => s.sub);
  const stored = map?.[key];
  const fresh = (): KeyRoundState => ({ key, start: now, fresh: true, open, visited: [], due: [...open], sessions: 0, dropped: [], begun: [], known: stateSince(now, subs, items, now).known });
  if (stored === undefined || !Number.isFinite(stored) || stored > now) return fresh();
  const st = stateSince(stored, subs, items, now);
  // stale: no session in the key for ROUND_STALE_MS (or none since a start that long ago)
  if (now - (st.last ?? stored) >= ROUND_STALE_MS) return fresh();
  const rest = { begun: st.begun, known: st.known };
  const due = open.filter((s) => !st.visited.includes(s));
  // closed: every open sub-area visited, or out of sessions — the next session starts a new round
  if (!due.length || st.sessions >= ROUND_MAX_SESSIONS) {
    // a session still running (its last take within COLD_GAP_MS) keeps the round it closed; the next one starts anew
    if (st.last !== null && now - st.last < COLD_GAP_MS) return { key, start: stored, fresh: false, open, visited: st.visited, due: [], sessions: st.sessions, dropped: due, ...rest, begun: [] };
    return fresh();
  }
  return { key, start: stored, fresh: false, open, visited: st.visited, due, sessions: st.sessions, dropped: [], ...rest };
}

// ------------------------------------------------------------------------------------------------ the session lead

/**
 * Lead rotation (owner 2026-12-12, memory lead-rotation-rule): the exercise that led the last session in a key (its rung
 * id: stable across sessions, unlike a visit index) and when that session began (ms). Stored like the round's start
 * (`DrillSettings.keyLead[<inst>:<key>]`, synced), so a reload or another device never loses it. The coach (keyCoach
 * keySelect) starts the next session in the key with a different open exercise unless the last lead is mid-way through a
 * tempo build that leading again would finish, or nothing else useful is open (the hierarchy gate).
 */
export interface KeyLead {
  /** The rung id of the exercise that led (the first exercise after the scale). */
  r: string;
  /** When its lead take was played (ms): a session that starts a cold gap (2 h) after it is a new one and rotates the lead. */
  at: number;
  /** BYKEY-AUDIT P4 (owner 2026-12-18): the sub-area of the lead — two consecutive leads never share one (absent in a lead
   *  stored before: read from the rung in the ladder). */
  a?: string;
}
export type KeyLeadMap = Record<string, KeyLead>;

/** The map with a session's lead stored (a newer stored lead is kept: a resumed older run never moves it back). */
export function withKeyLead(map: KeyLeadMap | undefined, key: string, lead: KeyLead): KeyLeadMap {
  const cur = map?.[key];
  if (cur && (cur.at > lead.at || (cur.at === lead.at && cur.r === lead.r))) return map ?? {};
  return { ...(map ?? {}), [key]: lead };
}

/** The map with this round's start stored (unchanged when the round is not fresh). */
export function withKeyRound(map: KeyRoundMap | undefined, s: Pick<KeyRoundState, 'key' | 'start' | 'fresh'>): KeyRoundMap {
  if (!s.fresh && map?.[s.key] === s.start) return map ?? {};
  return { ...(map ?? {}), [s.key]: s.start };
}

// ------------------------------------------------------------------------------------------------ the key suggestion

/**
 * §3.4 / §4.4 (B3) the key suggestion's order over B7a's key states: the keys the next level still REQUIRES and the
 * learner has not passed first (the key missing in the most sub-areas first), then the required keys FADING (due for
 * review), then the rest (optional / extra keys, required keys held). Lower rank first; equal ranks keep the caller's
 * order (the key order, then need). `lefts` = the area rows' key lines (progressView AreaRow.keys.left).
 */
export function keySuggestRank(lefts: readonly KeysLeft[]): (key: KeyRef) => number {
  const miss = new Map<string, number>();
  const fade = new Map<string, number>();
  for (const l of lefts)
    for (const s of l.subs) {
      for (const k of s.left) miss.set(keyId(k), (miss.get(keyId(k)) ?? 0) + 1);
      for (const k of s.fading) fade.set(keyId(k), (fade.get(keyId(k)) ?? 0) + 1);
    }
  return (key) => {
    const m = miss.get(keyId(key)) ?? 0;
    if (m) return -m;
    const f = fade.get(keyId(key)) ?? 0;
    return f ? 100 - f : 200;
  };
}

/** The keys in suggestion order (keySuggestRank; a stable sort, so ties keep the given order). */
export const suggestKeys = (keys: readonly KeyRef[], lefts: readonly KeysLeft[]): KeyRef[] => {
  const rank = keySuggestRank(lefts);
  return keys.map((k, i) => ({ k, i, r: rank(k) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.k);
};
