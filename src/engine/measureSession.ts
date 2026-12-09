// Owner 2026-12-09: measurement counts SESSIONS, not local days. A session starts after ≥ COLD_GAP_H hours without a take
// (in a course; for one item's or one exercise's takes, ≥ COLD_GAP_H after its own last take), so a learner can earn a
// second session on the same day after a 2-hour break, and a late-night run past midnight stays one session. Cold = the
// first take of an exercise in a session, ≥ COLD_GAP_H after that exercise's last take. Every measuring reader counts
// with these helpers (ladder.ts itemPass / passCold / coldTake / the retention session, warmUp.ts measureDue,
// exerciseGroup.ts, measure/readingRank.ts, fingering/cold.ts); the streak and the journal keep local days. Pure.

/** The break (hours) that starts a new session, and so makes the next take of an exercise cold. */
export const COLD_GAP_H = 2;
export const COLD_GAP_MS = COLD_GAP_H * 3_600_000;

const msOf = (at: string | number): number => (typeof at === 'number' ? at : Date.parse(at));

/** Is a take at `at` cold, its previous take (of the same exercise / item) at `lastAt` (none = cold)? */
export function isCold(lastAt: string | number | null | undefined, at: string | number): boolean {
  if (lastAt === null || lastAt === undefined || lastAt === '') return true;
  return msOf(at) - msOf(lastAt) >= COLD_GAP_MS - 1e-6;
}

/** Are two takes in one session (less than COLD_GAP_H apart, with nothing between them to say otherwise)? */
export const sameSession = (a: string | number, b: string | number): boolean => Math.abs(msOf(a) - msOf(b)) < COLD_GAP_MS - 1e-6;

/** The takes split into sessions, in time order: a gap of ≥ COLD_GAP_H between consecutive takes starts a new one. */
export function sessionsOf<T extends { at: string | number }>(takes: readonly T[]): T[][] {
  const xs = [...takes].sort((a, b) => msOf(a.at) - msOf(b.at));
  const out: T[][] = [];
  let prev: number | null = null;
  for (const x of xs) {
    const t = msOf(x.at);
    if (prev === null || isCold(prev, t)) out.push([x]);
    else out[out.length - 1].push(x);
    prev = t;
  }
  return out;
}

/** The session id of every take (its session's first take time, as given), in the input's order. */
export function sessionIds<T extends { at: string | number }>(takes: readonly T[]): (string | number)[] {
  const id = new Map<T, string | number>();
  for (const s of sessionsOf(takes)) for (const x of s) id.set(x, s[0].at);
  return takes.map((x) => id.get(x)!);
}

/**
 * A session counts toward a pass's spread ("≥ 2 sessions") only with ≥ SESSION_MIN_TAKES takes or ≥ SESSION_MIN_MS active
 * time in it (red team 2026-12-09: one take every 2 h would farm sessions). Sessions are always derived on read from the
 * merged take times (never stored), so a device merge recomputes them. The count is the PRACTICE session's — every item
 * played in it: a topic run meets a key once and moves on (tests/spiralSweep "topic run"). One item cannot see the others
 * on read, so each take is stamped when it is applied (exerciseGroup.ts applyDrillTake, over every item) with the
 * practice so far in its session (`r` takes, this one included; `rms` active ms) — a fact about that moment, not a session
 * id: the session itself is still derived on read. A session counts when the item's own takes in it, or any stamp, reach
 * the bar.
 */
export const SESSION_MIN_TAKES = 3;
export const SESSION_MIN_MS = 5 * 60_000;
/** One take's time and active ms, and the practice session so far when it was applied (see SESSION_MIN_TAKES). */
export interface TakeStamp {
  at: string;
  ms?: number;
  r?: number;
  rms?: number;
}
export const sessionCounts = (s: readonly { ms?: number; r?: number; rms?: number }[]): boolean =>
  s.length >= SESSION_MIN_TAKES || s.reduce((a, x) => a + (x.ms ?? 0), 0) >= SESSION_MIN_MS || s.some((x) => (x.r ?? 0) >= SESSION_MIN_TAKES || (x.rms ?? 0) >= SESSION_MIN_MS);

/**
 * The practice session so far at `at` over every item's take log: the takes before `at` chained back while each is less
 * than COLD_GAP_H from the next (the session `at` falls in), and their active ms.
 */
export function practiceSoFar(logs: Iterable<readonly { at: string; ms?: number }[] | undefined>, at: string | number): { takes: number; ms: number } {
  const t = msOf(at);
  const xs: { t: number; ms: number }[] = [];
  for (const log of logs)
    for (const x of log ?? []) {
      const u = msOf(x.at);
      if (u < t && t - u < 12 * COLD_GAP_MS) xs.push({ t: u, ms: x.ms ?? 0 });
    }
  xs.sort((a, b) => b.t - a.t);
  let takes = 0;
  let ms = 0;
  let next = t;
  for (const x of xs) {
    if (isCold(x.t, next)) break;
    takes += 1;
    ms += x.ms;
    next = x.t;
  }
  return { takes, ms };
}

/**
 * The quiet before the session `at` falls in (ms): from the take before that session's first take to it; null = no take
 * before. Stamped on a check when it is written (ladder.ts applyTake `cold` / `checks` `rest`), so trimming the take log
 * never changes it; the item pass applies its gap on read (ladder.ts independentChecks).
 */
export function quietBefore(takes: readonly { at: string | number }[], at: string | number): number | null {
  const t = msOf(at);
  const xs = takes.map((x) => msOf(x.at)).filter((u) => u <= t).sort((a, b) => b - a);
  let start = t;
  for (const u of xs) {
    if (u >= start) continue;
    if (isCold(u, start)) return start - u;
    start = u;
  }
  return null;
}

/**
 * An independent check (the item pass's 2-session path, ladder.ts independentChecks): its session began after ≥ quietH
 * hours without a take of the item (a rested start — an honest learner's first session of the day) and ≥ gapH hours after
 * the item's previous independent check (one day's form counts once, however many sessions share it). Decided when the
 * check is written and stored on it (`ind`), so neither the logs' caps nor later takes ever change it.
 * Gate 2026-12-09: 20 h (ladder.ts recordPairOk); 8 h quiet = the research harness's §1.6 "later day".
 */
export const INDEP = { quietH: 8, gapH: 20 } as const;
export function independentCheck(takes: readonly { at: string | number }[], at: string | number, prevIndAt: string | number | null | undefined): boolean {
  const q = quietBefore(takes, at);
  if (q !== null && q < INDEP.quietH * 3_600_000 - 1e-6) return false;
  return prevIndAt === null || prevIndAt === undefined || msOf(at) - msOf(prevIndAt) >= INDEP.gapH * 3_600_000 - 1e-6;
}

/** How many sessions the takes span. */
export const sessionCount = (takes: readonly { at: string | number }[]): number => sessionsOf(takes).length;
