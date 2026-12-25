// The one selection function (owner 2026-12-06/07, docs/AUDIT-UNIFY-2026-12-06.md step "selection engine"): what a session
// offers, on either axis of the spiral (by key: the key's exercises; by topic: the keys of one exercise). One multi-axis
// score, the same in every course and context — only the candidates differ:
//   - the hierarchy is a gate: a candidate whose prerequisite has not partly passed is not offered (triads before 7th
//     chords, 7th chords before the licks into them); a partial pass is enough to start the next element;
//   - need = low mastery + time since last played + short of this week's visits; played in the last session = less need;
//   - the session's length sets how many slots it holds (a quarter of an hour never offers every element);
//   - at most one brand-new element a session (cognitive load), so a short session still reviews;
//   - `dueFirst` (the topic axis): a key due for its measuring take (at its target, not yet passed) comes before the rest —
//     a pass needs a measuring take on a later day, and rotating it out for a new key left it unpassed for days. The key
//     axis does not need it: the session's first rung (the scale) is always played, warm-up then its measuring take, and
//     the other rungs keep the +0.35 boost (a due scale taking a slot pushed the next element out).
// The chosen slots are returned in teaching order (easier first); the rest follow by need (they join when a slot leaves).

import { gapCarriers, gapVisitOpen, rankAxes, successPrior } from '../variation/rank';

export interface SelectCand {
  /** The slot id (a visit index on the key axis, a key on the topic axis). */
  id: string;
  /** The teaching order (smaller = earlier in the ladder). */
  order: number;
  /** 0..1: how far it is from mastered (1 - the clean tempo's share of the target); a closed item 0. */
  gap: number;
  /** The local day ('YYYY-MM-DD') it was last played, '' never. */
  last: string;
  /** Days this week it was played (the week coverage, SPEC-KEY-SESSION §3: 2 visits a week). */
  week: number;
  /** Its prerequisite partly passed (or it has none). */
  ready: boolean;
  /** Due for its measuring (cold) take near its target: one clean take today is pass evidence (+0.35). */
  due?: boolean;
  /** Must be in the set (a key's scale before it is known: everything else waits for it). */
  must?: boolean;
  /** Extra need the caller adds (a carried spot, the at-the-goal penalty, the key of the week). */
  bonus?: number;
  /** SPEC-PRACTICE-BY-SUBAREA §3.3 (5): the candidate's sub-area — no two from one group in the set while other groups
   *  can fill it (the free slots then go by need as before). Absent = no group. */
  group?: string;
  /** §3.4 the key round's coverage term: a sub-area the round still owes — its first visit in this key is not held back
   *  first among the free slots, before the review (the skill is the learner's level; only the key is new). */
  cover?: boolean;
  /** The level-gap term (variation/rank.ts gapShares, owner 2026-12-17 late): the extra session share of the candidate's
   *  sub-area, behind the learner's level in the other areas. At most a third of the set's slots carry it (gapCarriers);
   *  it adds GAP_NEED × the share to their need. Absent = 0. */
  levelGap?: number;
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: an unconfirmed step ("Not yet checked") — how many unconfirmed steps its clean take
   *  confirms (itself included; practice/unconfirmed.ts). The `cap` largest carry UNCONFIRMED_NEED (confirmCarriers); a
   *  carrier is a quick confirmation take, never counted as brand-new material. Absent = a known or learning step. */
  confirm?: number;
  /** Owner 2026-12-22: an item at its target that owes a check and is back for it (returns.ts checkBack). The longest-waiting
   *  ones come first, in at most CHECK_SHARE of the session (checkCarriers); past that share it is an ordinary candidate. */
  check?: boolean;
}

/**
 * The checks a session holds (owner 2026-12-22, a beginner passed nothing in a month): an item at its target that still owes
 * checks comes back every 2–3 sessions, before new work, in at most this share of the set or of the block's minutes, so new
 * material still enters every session (a guess, read off the beginner sim: tests/returnSpacing.sim.test.ts).
 */
export const CHECK_SHARE = 0.5;
/** The candidates whose check comes first today: the longest-waiting ones (then the teaching order), within `room` (`size`:
 *  what each takes of it, 1 = a slot); at least one when any is back. */
export function checkCarriers<T extends { id: string; last: string; order: number; check?: boolean }>(cands: readonly T[], room: number, size: (c: T) => number = () => 1): T[] {
  const xs = cands.filter((c) => c.check).sort((a, b) => a.last.localeCompare(b.last) || a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const out: T[] = [];
  let used = 0;
  for (const c of xs) {
    if (out.length && used + size(c) > room + 1e-9) continue;
    out.push(c);
    used += size(c);
  }
  return out;
}

/** A session's whole need range, the need units a gap share is read in (the full cap on one sub-area ≈ +0.4). */
export const GAP_NEED = 1.2;

/** SPEC-KEY-SESSION §3: every open element at least twice a week. */
export const SELECT_WEEK = 2;
/** A brand-new element at most once a session. */
export const SELECT_NEW_MAX = 1;

/** The session's slots by its minutes: under 20 → 2, under 40 → 3, else 4; a beginner at most 2. */
export function sessionSlots(minutes: number, beginner = false): number {
  const n = minutes < 20 ? 2 : minutes < 40 ? 3 : 4;
  return beginner ? Math.min(2, n) : n;
}

const dayNum = (d: string): number => {
  const t = Date.parse(`${d}T12:00:00Z`);
  return Number.isFinite(t) ? Math.round(t / 86_400_000) : NaN;
};

/** Days between two local days ('' = never: a large number). */
export function daysSince(last: string, today: string): number {
  if (!last) return 99;
  const a = dayNum(last.slice(0, 10));
  const b = dayNum(today.slice(0, 10));
  return Number.isFinite(a) && Number.isFinite(b) ? Math.max(0, b - a) : 99;
}

/**
 * The need of a candidate, 0..~1.2: mastery gap 0.45, staleness 0.35 (a week = full), week coverage 0.20; played today
 * or yesterday (the last session) loses 0.30; due for its measuring take near the target gains 0.35 (finishing what is
 * almost passed beats starting something new). A brand-new element counts gap 1 and staleness 1.
 */
export function needOf(c: SelectCand, today: string): number {
  const d = daysSince(c.last, today);
  const stale = Math.min(1, d / 7);
  const short = Math.max(0, SELECT_WEEK - c.week) / SELECT_WEEK;
  const recent = c.last && d <= 1 ? 0.3 : 0;
  return 0.45 * Math.max(0, Math.min(1, c.gap)) + 0.35 * stale + 0.2 * short - recent + (c.due ? 0.35 : 0);
}

export interface SelectResult {
  /** The session's set, in teaching order. */
  set: string[];
  /** Every offered id: the set first, then the rest by need (they join when a slot leaves). Not-ready ids are left out. */
  order: string[];
}

/** Pick a session's set from its candidates (see the file head). Ties: earlier in teaching order first. */
export function pickSet(cands: SelectCand[], slots: number, today: string, newMax = SELECT_NEW_MAX, dueFirst = false, confirmMax = CONFIRM_PER_SESSION): SelectResult {
  const ready = cands.filter((c) => c.ready || c.must);
  // §6.6: the quick confirmation takes (at most `confirmMax`, the caller's confirmCap of the session; at most half the set)
  const confirms = confirmCarriers(ready, Math.min(confirmMax, Math.max(1, Math.floor(slots / 2))));
  const checks = new Set(checkCarriers(ready, Math.floor(CHECK_SHARE * slots)).map((c) => c.id));
  const tier = (c: SelectCand): number => (c.must ? 3 : checks.has(c.id) ? 2 : dueFirst && c.due ? 1 : 0);
  // the level-gap term, capped: only a third of the slots' candidates carry it (rank.ts gapCarriers)
  const carriers = gapCarriers(ready, slots);
  const gapOf = (c: SelectCand): number => (carriers.has(c.id) ? GAP_NEED * (c.levelGap ?? 0) : 0);
  const ranked = ready.map((c) => ({ c, n: needOf(c, today) + (c.bonus ?? 0) + gapOf(c) + (confirms.has(c.id) ? UNCONFIRMED_NEED : 0) })).sort((a, b) => tier(b.c) - tier(a.c) || b.n - a.n || a.c.order - b.c.order);
  const set: SelectCand[] = [];
  let fresh = 0;
  // §3.4: once the key has review material, a sub-area the round owes may be the set's second new element
  // (a set of 3 or more: a beginner's 2-element set keeps its one new element)
  const played = slots >= 3 && ranked.some((x) => !!x.c.last);
  for (const { c } of ranked) {
    if (set.length >= Math.max(1, slots)) break;
    // (§6.6: a confirmation take is not new material; an unconfirmed step past the cap waits for a later session)
    if ((c.confirm ?? 0) > 0 && !confirms.has(c.id)) continue;
    const isNew = !c.last && !confirms.has(c.id);
    if (isNew && !c.must && fresh >= newMax + (c.cover && played ? 1 : 0)) continue;
    if (c.group && !c.must && set.some((x) => x.group === c.group)) continue;
    if (isNew) fresh++;
    set.push(c);
  }
  // slots still free: a played element first (review), a second new one only when nothing else is left (another group
  // first, then any)
  const others = (xs: typeof ranked) => [...xs.filter((x) => !x.c.group || !set.some((y) => y.group === x.c.group)), ...xs.filter((x) => x.c.group && set.some((y) => y.group === x.c.group))];
  // (§3.4: a sub-area the key round still owes comes before the review — its first visit in this key; a fresh set is
  // all new anyway)
  for (const { c } of [...ranked.filter((x) => !x.c.last && x.c.cover), ...others(ranked.filter((x) => !!x.c.last)), ...ranked.filter((x) => !x.c.last && !x.c.cover)]) {
    if (set.length >= Math.max(1, slots)) break;
    if ((c.confirm ?? 0) > 0 && !confirms.has(c.id)) continue;
    if (!set.includes(c)) set.push(c);
  }
  const inSet = new Set(set.map((c) => c.id));
  const chosen = [...set].sort((a, b) => a.order - b.order).map((c) => c.id);
  const rest = ranked.filter((x) => !inSet.has(x.c.id));
  return { set: chosen, order: [...chosen, ...rest.filter((x) => !!x.c.last).map((x) => x.c.id), ...rest.filter((x) => !x.c.last).map((x) => x.c.id)] };
}

// ------------------------------------------------------------------ the reverse drill link (SPEC-REPERTOIRE-READING
// §2.9 c, P4): a piece in progress makes the drills of its own figures likely picks. Its links (piece/drillLink.ts) add
// need to the candidates of the figure's family in the passage's key: PIECE_LINK_BONUS while the piece is learned ("used
// in your piece"), PIECE_TROUBLE_BONUS when the passage keeps slipping in the piece. The same tonic in the other mode gets
// half. Never a `must`: the candidate is offered through the usual gate in mode 'plan', the learner may skip it.
// The stage (P4 follow-up): a link with `stages` (the figure's line at or below the passage's stage, closest first) adds
// need only to a candidate whose level is one of them — over a set of candidates (pieceLinkBonuses), only to the
// closest stage present, the same choice the piece page's link makes over the levels the gate offers. Never to a level
// above the passage's stage, nor to another figure's level of the same family.

/** A piece link as the engine reads it (piece/drillLink.ts PieceLink). */
export interface PieceLinkLike {
  family: string;
  key: number;
  minor: boolean;
  trouble: boolean;
  /** The figure's line at or below the passage's stage, closest first; absent = any level of the family. */
  stages?: readonly string[];
}
export const PIECE_LINK_BONUS = 0.15;
export const PIECE_TROUBLE_BONUS = 0.35;

const pc12 = (k: number) => ((k % 12) + 12) % 12;
const linkBase = (l: PieceLinkLike, minor: boolean) => (l.trouble ? PIECE_TROUBLE_BONUS : PIECE_LINK_BONUS) * (l.minor === minor ? 1 : 0.5);
/** Does the link speak for a level (no stages, or no level known: the family; else one of its stages)? */
const linkLevelOk = (l: PieceLinkLike, level: string | undefined) => !l.stages || level === undefined || l.stages.includes(level);

/** The extra need of a candidate of `family` in `root` (`minor` rows; its `level` when known) from the learner's piece
 *  links: the strongest. */
export function pieceLinkBonus(links: readonly PieceLinkLike[] | undefined, family: string | undefined, root: number, minor: boolean, level?: string): number {
  if (!links?.length || !family || root < 0) return 0;
  let best = 0;
  for (const l of links) {
    if (l.family !== family || pc12(l.key) !== pc12(root) || !linkLevelOk(l, level)) continue;
    const b = linkBase(l, minor);
    if (b > best) best = b;
  }
  return best;
}

/** A candidate as the set-wide bonus reads it. */
export interface PieceLinkCand {
  id: string;
  fam?: string;
  root: number;
  minor: boolean;
  level?: string;
}
/**
 * The piece links' extra need over a set of candidates (id → bonus, the strongest per candidate): each link speaks for
 * its family's candidates in its key; with `stages`, only for those of the closest stage present in the set (the stage
 * choice of the piece page's link).
 */
export function pieceLinkBonuses(links: readonly PieceLinkLike[] | undefined, cands: readonly PieceLinkCand[]): Map<string, number> {
  const out = new Map<string, number>();
  if (!links?.length) return out;
  for (const l of links) {
    let mine = cands.filter((c) => c.fam === l.family && c.root >= 0 && pc12(c.root) === pc12(l.key) && linkLevelOk(l, c.level));
    if (l.stages) {
      const rank = (c: PieceLinkCand) => (c.level === undefined ? -1 : l.stages!.indexOf(c.level));
      const staged = mine.filter((c) => rank(c) >= 0);
      if (staged.length) {
        const best = Math.min(...staged.map(rank));
        mine = mine.filter((c) => rank(c) === best || rank(c) < 0);
      }
    }
    for (const c of mine) {
      const b = linkBase(l, c.minor);
      if (b > (out.get(c.id) ?? 0)) out.set(c.id, b);
    }
  }
  return out;
}

// ------------------------------------------------------------------ a minutes budget (the daily workout's blocks, owner
// 2026-12-08: the workout composes blocks and asks this engine what goes in them). The same need and tiers as pickSet; a
// block holds minutes, not slots, so it fills its budget instead: one candidate per group (an exercise) a round — the
// groups in the order of their neediest candidate, inside a group the neediest first — so a block spreads over exercises
// before it takes a second key of one. At most `newMax` never-played candidates while others are left; free minutes go
// to the rest by need, and a further new one only when nothing played is left.

export interface BudgetCand extends SelectCand {
  /** The group a round takes one of (an exercise: its keys are the members). */
  group: string;
  /** The minutes it is expected to take now. */
  minutes: number;
  /** Its key's place in the order of the key ladder: equal candidates of one exercise go in that order (never by the id's text). */
  keyRank?: number;
  /** The sub-area the level-gap term groups by (one carrier per sub-area); absent: the group. */
  gapGroup?: string;
}

/** The candidates a block of `minutes` holds, in pick order (the neediest first). Ties: earlier in teaching order. */
export function pickBudget(cands: readonly BudgetCand[], minutes: number, today: string, newMax = SELECT_NEW_MAX, confirmMax = CONFIRM_PER_SESSION): string[] {
  const tier = (c: SelectCand): number => (c.must ? 2 : c.due ? 1 : 0);
  // §6.6: the quick confirmation takes (at most `confirmMax`, the caller's share of the session's cap); an unconfirmed
  // step past the cap waits for a later session
  const confirms = confirmCarriers(cands.filter((c) => c.ready || c.must), confirmMax);
  // the level-gap term, capped as in pickSet: the carriers' minutes within a third of the budget (rank.ts gapCarriers)
  const open = cands.filter((c) => (c.ready || c.must) && (!(c.confirm ?? 0) || confirms.has(c.id)));
  const carriers = gapCarriers(open.map((c) => ({ id: c.id, levelGap: c.levelGap, group: c.gapGroup ?? c.group, minutes: c.minutes })), 0, { size: (c) => Math.max(0.5, c.minutes), budget: minutes });
  const ranked = open
    .map((c) => ({ c, n: needOf(c, today) + (c.bonus ?? 0) + (carriers.has(c.id) ? GAP_NEED * (c.levelGap ?? 0) : 0) + (confirms.has(c.id) ? UNCONFIRMED_NEED : 0) }))
    .sort((a, b) => tier(b.c) - tier(a.c) || b.n - a.n || a.c.order - b.c.order || (a.c.keyRank ?? 0) - (b.c.keyRank ?? 0) || (a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0))
    .map((x) => x.c);
  const groups = new Map<string, BudgetCand[]>();
  for (const c of ranked) (groups.get(c.group) ?? groups.set(c.group, []).get(c.group)!).push(c);
  const out: BudgetCand[] = [];
  const later: BudgetCand[] = [];
  let used = 0;
  let fresh = 0;
  const take = (c: BudgetCand) => {
    out.push(c);
    used += Math.max(0.5, c.minutes);
  };
  for (let round = 0; used < minutes; round++) {
    let any = false;
    for (const q of groups.values()) {
      const c = q[round];
      if (!c) continue;
      any = true;
      if (used >= minutes) break;
      const isNew = !c.last && !confirms.has(c.id);
      if (isNew && !c.must && fresh >= newMax) {
        later.push(c);
        continue;
      }
      if (isNew) fresh++;
      take(c);
    }
    if (!any) break;
  }
  for (const c of later) {
    if (used >= minutes) break;
    take(c);
  }
  return out.map((c) => c.id);
}

// ------------------------------------------------------------------ the within-session re-pick (balanced-piece-practice
// §3, owner 2026-12-08): ONE function for every axis — by key, by topic and by piece (the segments of a piece). After a
// visit ends, the next one is the candidate with the most need plus in-session spacing credit; never the one just left
// unless it is mid-streak (its next clean take would finish it); parked ones wait (for tomorrow's opening); `must` first.

/** Spacing credit per take since a candidate's last visit (one visit's worth of need after ~15 takes). */
export const VISIT_LAMBDA = 0.02;

export interface VisitCand extends SelectCand {
  /** Takes in this session since it was last visited (absent: never visited this session — counted as 15). */
  since?: number;
  /** Played earlier in this same session (needOf's "recent" is about the last session, so a session visit adds +0.3 back). */
  today?: boolean;
  /** Mid-streak: it may follow itself. */
  midStreak?: boolean;
  /** Parked for today (it opens tomorrow's session). */
  parked?: boolean;
}

/** The next visit's id, or null when every candidate is parked or is the previous visit. Ties: earlier in teaching order.
 *  `gap`: the session's visits so far and how many went to a level-gap carrier — the term (the largest share of the open
 *  candidates, one carrier) applies while the carried visits stay within a third (rank.ts gapVisitOpen). */
export function nextVisit(cands: readonly VisitCand[], prev: string, today: string, lambda = VISIT_LAMBDA, gap?: { visits: number; carried: number }): string | null {
  let best: VisitCand | null = null;
  let bestScore = -Infinity;
  const tierOf = (c: VisitCand) => (c.must ? 1 : 0);
  const open = cands.filter((c) => !c.parked && (c.ready || c.must) && (c.id !== prev || c.midStreak));
  const carriers = gap && gapVisitOpen(gap) ? gapCarriers(open, 1) : new Set<string>();
  for (const c of cands) {
    if (c.parked || !(c.ready || c.must)) continue;
    if (c.id === prev && !c.midStreak) continue;
    const score = needOf(c, today) + (c.today ? 0.3 : 0) + lambda * (c.since ?? 15) + (c.bonus ?? 0) + (carriers.has(c.id) ? GAP_NEED * (c.levelGap ?? 0) : 0);
    const better = !best || tierOf(c) > tierOf(best) || (tierOf(c) === tierOf(best) && (score > bestScore + 1e-12 || (Math.abs(score - bestScore) <= 1e-12 && c.order < best.order)));
    if (better) {
      best = c;
      bestScore = score;
    }
  }
  return best?.id ?? null;
}

// ------------------------------------------------------------------ unconfirmed steps (SPEC-LEVEL-TEST-ADAPTIVE §6.6,
// owner 2026-12-18): a step at or below its unit's placed level that no take has played yet ("Not yet checked"). The one
// selector offers it as a quick confirmation take: UNCONFIRMED_NEED on top of its need, at most CONFIRM_PER_SESSION a
// session and never more than CONFIRM_SHARE of the session's takes, the step whose clean take confirms the most first
// (the highest of each prerequisite chain: SelectCand.confirm, practice/unconfirmed.ts confirmOrder). With the cap every
// unconfirmed step is offered within CONFIRM_WINDOW sessions when the set fits (confirmWindow); else the window stretches
// and the plan says so (`stretch`). All four constants are guesses (spec §7 item 7), calibrated on the take log.

/** The need a quick confirmation take adds (guess). */
export const UNCONFIRMED_NEED = 0.5;
/** At most this many confirmation takes a session (guess). */
export const CONFIRM_PER_SESSION = 2;
/** …and never more than this share of the session's takes (guess). */
export const CONFIRM_SHARE = 0.15;
/** Every unconfirmed step is offered within this many sessions of its course (guess; sessions, not days). */
export const CONFIRM_WINDOW = 10;
/** Takes a minute of practice holds, for the share cap (a take with its count-in and line ≈ 40 s; guess). */
export const TAKES_PER_MINUTE = 1.5;

/** The confirmation takes a session of `minutes` may hold: CONFIRM_PER_SESSION, within CONFIRM_SHARE of its takes. */
export function confirmCap(minutes: number): number {
  const takes = Math.round(Math.max(0, minutes) * TAKES_PER_MINUTE);
  return Math.max(0, Math.min(CONFIRM_PER_SESSION, Math.floor(CONFIRM_SHARE * takes + 1e-9)));
}

/** Does a set of `n` unconfirmed steps fit the window at `cap` a session? `sessions`: the sessions it needs. */
export function confirmWindow(n: number, cap: number): { sessions: number; stretch: boolean } {
  if (n <= 0) return { sessions: 0, stretch: false };
  const sessions = cap > 0 ? Math.ceil(n / cap) : Infinity;
  return { sessions, stretch: sessions > CONFIRM_WINDOW };
}

/** The candidates that carry the confirmation term: the `cap` with the largest `confirm` (the steps their clean take
 *  confirms), then the higher teaching order (a higher step first), then the id. */
export function confirmCarriers<T extends { id: string; confirm?: number; order: number }>(cands: readonly T[], cap: number): Set<string> {
  if (cap <= 0) return new Set();
  const xs = cands.filter((c) => (c.confirm ?? 0) > 0).sort((a, b) => (b.confirm ?? 0) - (a.confirm ?? 0) || b.order - a.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return new Set(xs.slice(0, cap).map((c) => c.id));
}

// ------------------------------------------------------------------ the unit selector (SPEC-WORKOUT-SUBAREA §4.1, §4.2,
// §4.10): the workout and the key session choose PLANNING UNITS (sub-area × track) first, then items inside each unit
// (pickBudget / pickSet). One score:
//   need(u) = W_WEAK·weak + W_PROMO·promo + W_OWED·owed + W_DUE·due + unlock − W_RECENT·recent
// weak = how far the unit is below what its area needs next (+ half its measured miss share, the rankAxes prior when
// unmeasured), promo = the share of its next level's evidence met, owed = visits still owed in the window of sessions,
// due = a cold check or a spaced review is due, unlock = it holds the teacher step of a closed O/V unit, recent = played
// in the last session. All weights are guesses (§6.2 calibrates them). Ties: rankAxes (least used, then weakest).

export const W_WEAK = 0.35;
export const W_PROMO = 0.25;
export const W_OWED = 0.25;
export const W_DUE = 0.25;
export const W_RECENT = 0.3;
export const WEAK_SPAN = 3;
export const UNIT_UNLOCK_BONUS = 0.2;
/** A unit's smallest block of minutes (owner §9 Q4: 4). */
export const SUB_MIN_BLOCK = 4;

export interface UnitCand {
  /** The unit id (`<sub>` or `<sub>@<track>`). */
  id: string;
  /** Credit-only units score half on `weak` (§4.1). Default true. */
  gates?: boolean;
  /** The unit's level L_u and its area's next level next_a (per track); null = unknown (no level term). */
  level?: number | null;
  next?: number | null;
  /** Measured clean share over its last takes (absent: the prior). */
  clean?: number | null;
  /** 0..1: the next level's evidence already met (1 = ready: the round serves it, the term is 0). */
  promo?: number;
  /** Visits in the window of sessions. */
  visits: number;
  /** Visits owed per window (default 1; a weak gating unit 2). */
  quota?: number;
  due?: boolean;
  unlock?: boolean;
  /** Played in the last session (sessions, never days). */
  recent?: boolean;
  /** Sessions since its last visit (absent: never visited). Ties of need go to the longest-waiting unit first, so units
   *  beyond a short pace's capacity rotate in (§4.2 items 4 and 6). */
  since?: number;
  /** Its own smallest block (registry `minBlock`); default SUB_MIN_BLOCK. */
  minBlock?: number;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** The weak term of a unit (0..1.5). `prior`: the learner's mean clean share (rank.ts successPrior). */
export function unitWeak(u: UnitCand, prior = 0.5): number {
  const lv = typeof u.level === 'number' && typeof u.next === 'number' ? clamp01((u.next - u.level) / WEAK_SPAN) : 0;
  const lvl = u.gates === false ? lv / 2 : lv;
  return lvl + (1 - clamp01(u.clean ?? prior)) * 0.5;
}
/** The visits a unit is owed per window: 1, a weak gating unit 2. */
export const unitQuota = (u: UnitCand, prior = 0.5): number => u.quota ?? (u.gates !== false && unitWeak(u, prior) >= 0.67 ? 2 : 1);

/** §4.1 the unit's need. */
export function unitNeed(u: UnitCand, prior = 0.5): number {
  const q = unitQuota(u, prior);
  const owed = Math.max(0, q - u.visits) / q;
  const promo = (u.promo ?? 0) >= 1 ? 0 : clamp01(u.promo ?? 0);
  return W_WEAK * unitWeak(u, prior) + W_PROMO * promo + W_OWED * owed + W_DUE * (u.due ? 1 : 0) + (u.unlock ? UNIT_UNLOCK_BONUS : 0) - W_RECENT * (u.recent ? 1 : 0);
}

/**
 * §4.2 an area's minutes over its units: by need (ties: the longest-waiting unit, then rankAxes over the units — least
 * visited, then weakest), each
 * chosen unit its smallest block while the minutes allow; the leftover to the top unit (deeper work on the neediest),
 * never a second visit while an owed unit fits. Fewer minutes than one block: the top unit takes them all (the rest stay
 * owed and rotate in later sessions, §4.2 item 4). Returns the chosen units with their minutes, in need order.
 */
export function pickUnits(units: readonly UnitCand[], minutes: number, o: { prior?: number } = {}): { id: string; minutes: number }[] {
  if (!units.length || minutes <= 0) return [];
  const prior = o.prior ?? successPrior(Object.fromEntries(units.filter((u) => typeof u.clean === 'number').map((u) => [u.id, u.clean!])));
  const ranked = rankAxes(units, { use: Object.fromEntries(units.map((u) => [u.id, u.visits])), weak: Object.fromEntries(units.filter((u) => typeof u.clean === 'number').map((u) => [u.id, u.clean!])) }, { axisOf: (u) => u.id });
  const at = new Map(ranked.map((r, i) => [r.c.id, i]));
  const wait = (u: UnitCand) => u.since ?? Infinity;
  const byNeed = [...units].map((u) => ({ u, n: unitNeed(u, prior) })).sort((a, b) => (Math.abs(b.n - a.n) > 1e-9 ? b.n - a.n : 0) || (wait(a.u) === wait(b.u) ? 0 : wait(b.u) > wait(a.u) ? 1 : -1) || at.get(a.u.id)! - at.get(b.u.id)!);
  const out: { id: string; minutes: number }[] = [];
  let left = minutes;
  for (const { u } of byNeed) {
    const b = u.minBlock ?? SUB_MIN_BLOCK;
    if (out.length && left < b) continue;
    if (!out.length && left < b) {
      out.push({ id: u.id, minutes: left });
      left = 0;
      break;
    }
    out.push({ id: u.id, minutes: b });
    left -= b;
  }
  if (left > 0 && out.length) out[0] = { ...out[0], minutes: out[0].minutes + left };
  return out;
}

// ------------------------------------------------------------------ lead rotation (owner 2026-12-12, memory
// lead-rotation-rule; SPEC-WORKOUT-SUBAREA §4.5, BYKEY P4): the session's first item is not of the unit that led the
// last session, unless (1) a tempo build is mid-way on the last lead (leading again finishes it) or (2) the hierarchy
// gate leaves nothing else open. Shared by the key session and the workout. Pure: the caller says which ids share the
// last lead's unit and which one is mid-way through its tempo build.

/** Why the session's lead is what it is: rotated away from the last lead; the last lead again for its tempo build or
 *  because nothing else is open (the hierarchy gate); no last lead (the first session); another unit anyway. */
export type LeadWhy = 'rotated' | 'tempo' | 'gate' | 'first' | 'other';

export interface LeadRotateOpts {
  /** Ids that stay ahead of the lead (a must, e.g. a key's scale before it is known); never the lead. */
  head?: readonly string[];
  /** No last lead to rotate from (the first session, or the same session started over). */
  first?: boolean;
  /** Is this id of the last lead's unit? */
  sameAsLast: (id: string) => boolean;
  /** May this id lead again for its tempo build (the last lead's own item, part-way and close to its target)? */
  tempoBuild?: (id: string) => boolean;
}

/** The set with its lead (after `head`) rotated; `order` = every offered id by need (an alternative outside the set). */
export function leadRotate(set: readonly string[], order: readonly string[], o: LeadRotateOpts): { set: string[]; lead: string | null; why: LeadWhy } {
  const head = set.filter((id) => o.head?.includes(id));
  const rest = set.filter((id) => !o.head?.includes(id));
  if (!rest.length) return { set: [...set], lead: null, why: 'first' };
  if (o.first) return { set: [...set], lead: rest[0], why: 'first' };
  if (!o.sameAsLast(rest[0])) return { set: [...set], lead: rest[0], why: 'other' };
  if (o.tempoBuild?.(rest[0])) return { set: [...set], lead: rest[0], why: 'tempo' };
  const alt = rest.slice(1).find((id) => !o.sameAsLast(id)) ?? order.find((id) => !o.head?.includes(id) && !set.includes(id) && !o.sameAsLast(id));
  if (alt === undefined) return { set: [...set], lead: rest[0], why: 'gate' };
  return { set: [...head, alt, ...rest.filter((id) => id !== alt)], lead: alt, why: 'rotated' };
}
