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
}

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
export function pickSet(cands: SelectCand[], slots: number, today: string, newMax = SELECT_NEW_MAX, dueFirst = false): SelectResult {
  const ready = cands.filter((c) => c.ready || c.must);
  const tier = (c: SelectCand): number => (c.must ? 2 : dueFirst && c.due ? 1 : 0);
  const ranked = ready.map((c) => ({ c, n: needOf(c, today) })).sort((a, b) => tier(b.c) - tier(a.c) || b.n - a.n || a.c.order - b.c.order);
  const set: SelectCand[] = [];
  let fresh = 0;
  for (const { c } of ranked) {
    if (set.length >= Math.max(1, slots)) break;
    const isNew = !c.last;
    if (isNew && !c.must && fresh >= newMax) continue;
    if (isNew) fresh++;
    set.push(c);
  }
  // slots still free: a played element first (review), a second new one only when nothing else is left
  for (const { c } of [...ranked.filter((x) => !!x.c.last), ...ranked.filter((x) => !x.c.last)]) {
    if (set.length >= Math.max(1, slots)) break;
    if (!set.includes(c)) set.push(c);
  }
  const inSet = new Set(set.map((c) => c.id));
  const chosen = [...set].sort((a, b) => a.order - b.order).map((c) => c.id);
  const rest = ranked.filter((x) => !inSet.has(x.c.id));
  return { set: chosen, order: [...chosen, ...rest.filter((x) => !!x.c.last).map((x) => x.c.id), ...rest.filter((x) => !x.c.last).map((x) => x.c.id)] };
}
