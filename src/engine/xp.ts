// SPEC-XP v0.2 (owner approved 2026-12-19): ONE XP formula for every take in every module, and ONE bonus table. Pure.
//
//   XP(take) = max(5, round(5 × T × D × R)) × repeat        rounded once, at the end; never below 5 after real playing
//
//   T  time        creditable playing seconds ÷ 30, from ×0.5 to ×4 (§1.2; owner Q1: the half unit)
//   D  difficulty  the learner-relative band: comfort ×1, work ×1.5, stretch ×2 (§1.3)
//   R  result      clean ×1.5, almost ×1.2, not yet ×1 (§1.4); an aid takes one result step off
//   repeat         the take's place today on its repeat key: 1–6 full, 7–15 half, 16+ the floor of 5 (§1.5)
//
// Questions are sets of 5 answers and games are runs, each one take of the same formula (§2). A take is at most
// RATE_CAP × its wall seconds (§1.9, the only thing the floor yields to). Bonuses are one table with weekly limits and
// once-ever keys (§3.2).
//
// ROLLOUT (owner Q6): the formula runs in SHADOW first — computed and kept beside the old XP, never shown, never booked
// to a league — until the switch moment XP_V2_FROM, a Monday 00:00 UTC. While XP_V2_FROM is null the switch is OFF.

import type { Band } from './stretch';

// ───────────────────────────── the switch (§6, Q6) ─────────────────────────────

/**
 * The moment the new scale goes live: an ISO time that MUST be a Monday 00:00:00 UTC (no league week mixes two scales).
 * null = OFF: the new XP is computed in shadow only. Flip it in its own release, after the server migration
 * (supabase/migrations/20270117000000_toneturn_xp_v2.sql) and the shadow review.
 */
export const XP_V2_FROM: string | null = null;

/** Is `iso` exactly a Monday 00:00:00.000 UTC? */
export function isSwitchMoment(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return false;
  const d = new Date(t);
  return d.getUTCDay() === 1 && d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0;
}

/** Is the new XP scale live at `now`? Never before the switch, never when the switch is not a Monday 00:00 UTC. */
export function xpV2Live(now: Date = new Date(), from: string | null = XP_V2_FROM): boolean {
  if (!isSwitchMoment(from)) return false;
  return now.getTime() >= Date.parse(from!);
}

/** The scale tag a new server row carries (`xp_v`, §6): 2 once live, else none (old-scale rows stay untagged). */
export const xpScaleTag = (now: Date = new Date(), from: string | null = XP_V2_FROM): 2 | null => (xpV2Live(now, from) ? 2 : null);

// ───────────────────────────── constants (§9) ─────────────────────────────

export const XP_BASE = 5;
export const XP_FLOOR = 5;
/** Seconds per time unit. */
export const T_UNIT_S = 30;
export const T_MIN = 0.5;
export const T_MAX = 4;
export const D_OF_BAND: Readonly<Record<Band, number>> = { comfort: 1, work: 1.5, stretch: 2 };
export type Result = 'clean' | 'almost' | 'not';
export const R_OF_RESULT: Readonly<Record<Result, number>> = { clean: 1.5, almost: 1.2, not: 1 };
/** Under this share of notes right a real take earns the floor only (§1.1, F2). */
export const ACC_GATE = 0.5;
/** Real playing needs at least this many graded notes or hits. */
export const MIN_GRADED = 4;
/** …and at least this many creditable playing seconds. */
export const MIN_PLAY_S = 3;
/** The rubato / untimed stages: at most this many seconds per graded note count (§1.2). */
export const UNTIMED_S_PER_NOTE = 1.5;
/** The slow-tempo cap: the notes' length at this share of the working tempo (§1.2, F4). */
export const SLOW_CAP_SHARE = 0.5;
/** Repeat rule: full up to this take of the day, half up to REPEAT_HALF, then the floor. */
export const REPEAT_FULL = 6;
export const REPEAT_HALF = 15;
/** The rate ceiling (§1.9): XP per wall second, over at most RATE_WINDOW_S. */
export const RATE_CAP = 0.75;
export const RATE_WINDOW_S = 120;
/** The largest take: 5 × 4 × 2 × 1.5. */
export const MAX_TAKE_XP = XP_BASE * T_MAX * D_OF_BAND.stretch * R_OF_RESULT.clean;
/** Elo band thresholds for items without a tempo (§1.3; the old answer thresholds, moved here). */
export const ELO_COMFORT = 0.95;
export const ELO_STRETCH = 0.6;
/** A question set (§2.1). */
export const SET_SIZE = 5;
export const SET_MIN = 3;
export const SET_CLEAN = 0.9;
export const SET_ALMOST = 0.7;
/** A game run's "almost": this share of the tier's clear target (§2.2). */
export const RUN_ALMOST = 0.7;
/** The practice log pays nothing (owner 2026-12-01). */
export const LOG_XP = 0;

// ───────────────────────────── inputs ─────────────────────────────

/** A verdict as any module names it → the result (§1.4). Level test `near` is clean. */
export function resultOf(verdict: string | null | undefined): Result {
  if (verdict === 'clean' || verdict === 'near') return 'clean';
  if (verdict === 'almost') return 'almost';
  return 'not';
}
/** My song and transcription stars (0–3): 3 clean, 2 almost, 0–1 not yet. */
export const resultOfStars = (stars: number): Result => (stars >= 3 ? 'clean' : stars >= 2 ? 'almost' : 'not');
/** A take with an aid: one result step lower (clean → almost is today's exact ×0.8). */
export const stepDown = (r: Result): Result => (r === 'clean' ? 'almost' : 'not');

/** The band of an item without a tempo, from the Elo expected score (answers, games, transcription, Ear). */
export function eloBand(expected: number | null | undefined): Band {
  if (expected === null || expected === undefined || !Number.isFinite(expected)) return 'work';
  if (expected >= ELO_COMFORT) return 'comfort';
  if (expected < ELO_STRETCH) return 'stretch';
  return 'work';
}

/** The repeat step of the n-th take today on one key (n counts from 1). */
export type Repeat = 'full' | 'half' | 'floor';
export function repeatOf(n: number): Repeat {
  if (!(n > REPEAT_FULL)) return 'full';
  if (n <= REPEAT_HALF) return 'half';
  return 'floor';
}

/** The repeat key of a take (§1.5): one function for every module. */
export type RepeatKeyOf =
  | { kind: 'item'; itemId: string } // drills, licks, key session, workout, by-topic, Voice, improvisation, level test
  | { kind: 'piece'; pieceId: string; fromBar: number } // piece × passage, by the passage's first bar (Q2)
  | { kind: 'encore'; fingerprint: string }
  | { kind: 'song'; songId: string; section: string | number }
  | { kind: 'set'; lessonId: string; set: number }
  | { kind: 'game'; gameId: string; tier: number | string }
  | { kind: 'phrase'; phraseId: string };
export function repeatKey(k: RepeatKeyOf): string {
  switch (k.kind) {
    case 'item':
      return `i:${k.itemId}`;
    case 'piece':
      return `p:${k.pieceId}@${Math.max(0, Math.round(k.fromBar))}`;
    case 'encore':
      return `e:${k.fingerprint}`;
    case 'song':
      return `s:${k.songId}#${k.section}`;
    case 'set':
      return `q:${k.lessonId}#${k.set}`;
    case 'game':
      return `g:${k.gameId}#${k.tier}`;
    case 'phrase':
      return `t:${k.phraseId}`;
  }
}

/** One take, as every module books it through the one writer (§1.8). */
export interface XpTake {
  /** The play part of the take's active time (count-in, setup, loading and feedback excluded; idle gaps capped). */
  playMs: number;
  /** The module's verdict ('clean' | 'almost' | 'not' …; 'near' = clean). Empty = not graded. */
  verdict: string | null | undefined;
  /** Notes right ÷ graded (null = not measured: no gate). */
  acc?: number | null;
  /** Notes or hits graded. */
  graded: number;
  /** The take reached its end (not stopped, not "left before the end"). */
  ended: boolean;
  /** The material is trivial (Encore d.f.trivial; drills / songs under 4 notes). */
  trivial?: boolean;
  /** The difficulty band (takeBand for tempo items, eloBand for the rest; the level test passes 'work'). */
  band: Band;
  /** The take's place today on its repeat key (1 = first). */
  nth: number;
  /** The take used an aid (q.aid): one result step lower. */
  aid?: boolean;
  /** The most play time that counts: slowCapMs / untimedCapMs (absent = no cap). */
  capMs?: number;
  /** Wall ms from the end of the previous booked take (or the session's start) to the end of this one (absent = no rate cap). */
  wallMs?: number;
}

/** The slow-tempo cap (§1.2): the take's notes in beats at half the item's working tempo, in ms. */
export function slowCapMs(beats: number, workingBpm: number): number | undefined {
  if (!(beats > 0) || !(workingBpm > 0)) return undefined;
  return (beats * 60_000) / (workingBpm * SLOW_CAP_SHARE);
}
/** The rubato / untimed cap: 1.5 s per graded note, in ms. */
export const untimedCapMs = (graded: number): number => Math.max(0, graded) * UNTIMED_S_PER_NOTE * 1000;

/** What the take earned and why (the take line and its Why? read this). */
export interface XpResult {
  /** Real playing (§1.1): false = no XP, no repeat count, no XP part on the line. */
  real: boolean;
  xp: number;
  T: number;
  D: number;
  R: number;
  result: Result;
  band: Band;
  repeat: Repeat;
  /** The creditable seconds T was computed from. */
  seconds: number;
  /** Under half the notes right: the floor only. */
  gated: boolean;
  /** The rate ceiling cut this take. */
  rateCut: boolean;
}

const NOT_REAL = (band: Band): XpResult => ({ real: false, xp: 0, T: 0, D: 0, R: 0, result: 'not', band, repeat: 'full', seconds: 0, gated: false, rateCut: false });

/** The formula's core: max(5, round(5·T·D·R)) by the repeat step, then the rate ceiling. Exported for sets and runs. */
export function formulaXp(T: number, D: number, R: number, repeat: Repeat, wallMs?: number): { xp: number; rateCut: boolean } {
  const raw = XP_BASE * T * D * R;
  let xp = repeat === 'floor' ? XP_FLOOR : Math.max(XP_FLOOR, Math.round(repeat === 'half' ? raw / 2 : raw));
  xp = Math.min(xp, MAX_TAKE_XP);
  if (wallMs !== undefined && Number.isFinite(wallMs)) {
    const cap = Math.max(1, Math.floor(RATE_CAP * Math.min(RATE_WINDOW_S, Math.max(0, wallMs) / 1000)));
    if (xp > cap) return { xp: cap, rateCut: true };
  }
  return { xp, rateCut: false };
}

/** T from creditable seconds. */
export const timeFactor = (seconds: number): number => Math.min(T_MAX, Math.max(T_MIN, (Number.isFinite(seconds) ? seconds : 0) / T_UNIT_S));

/** Is the take real playing (§1.1)? */
export function isRealPlaying(x: Pick<XpTake, 'verdict' | 'ended' | 'graded' | 'trivial' | 'playMs' | 'capMs'>): boolean {
  if (!x.verdict || !x.ended || x.trivial) return false;
  if (!(x.graded >= MIN_GRADED)) return false;
  return creditableSeconds(x) >= MIN_PLAY_S;
}
const creditableSeconds = (x: Pick<XpTake, 'playMs' | 'capMs'>): number => Math.max(0, Math.min(x.playMs || 0, x.capMs ?? Infinity)) / 1000;

/** One take's XP (§1). */
export function takeXp(x: XpTake): XpResult {
  if (!isRealPlaying(x)) return NOT_REAL(x.band);
  const seconds = creditableSeconds(x);
  const repeat = repeatOf(x.nth);
  let result = resultOf(x.verdict);
  if (x.aid) result = stepDown(result);
  const gated = typeof x.acc === 'number' && Number.isFinite(x.acc) && x.acc < ACC_GATE;
  if (gated) {
    const f = formulaXp(0, 0, 0, 'floor', x.wallMs);
    return { real: true, xp: f.xp, T: 0, D: 0, R: R_OF_RESULT[result], result, band: x.band, repeat, seconds, gated: true, rateCut: f.rateCut };
  }
  const T = timeFactor(seconds);
  const D = D_OF_BAND[x.band];
  const R = R_OF_RESULT[result];
  const f = formulaXp(T, D, R, repeat, x.wallMs);
  return { real: true, xp: f.xp, T, D, R, result, band: x.band, repeat, seconds, gated: false, rateCut: f.rateCut };
}

// ───────────────────────────── questions: sets of 5 answers (§2.1) ─────────────────────────────

export interface Answer {
  right: boolean;
  /** Right on the first try (no retry, no reveal). */
  firstTry: boolean;
  skipped?: boolean;
  /** Prompt-to-answer active ms. */
  ms: number;
  /** The Elo expected score of the item (null = unknown). */
  expected?: number | null;
}

/** A lesson's answers as sets: full sets of 5, and a last partial set when it has at least 3 answers. */
export function answerSets<T>(answers: readonly T[], lessonDone = true): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < answers.length; i += SET_SIZE) {
    const s = answers.slice(i, i + SET_SIZE);
    if (s.length === SET_SIZE || (lessonDone && s.length >= SET_MIN)) out.push(s);
  }
  return out;
}

/** The result of a set: ≥ 90 % right first try clean, ≥ 70 % right almost, else not yet. */
export function setResult(set: readonly Answer[]): Result {
  const n = set.length || 1;
  if (set.filter((a) => a.right && a.firstTry).length / n >= SET_CLEAN - 1e-9) return 'clean';
  if (set.filter((a) => a.right).length / n >= SET_ALMOST - 1e-9) return 'almost';
  return 'not';
}

/** One set's XP: a set is real when it has at least 3 answers and none skipped. */
export function setXp(set: readonly Answer[], nth: number, wallMs?: number): XpResult {
  const known = set.map((a) => a.expected).filter((p): p is number => typeof p === 'number' && Number.isFinite(p));
  const band = eloBand(known.length ? known.reduce((a, b) => a + b, 0) / known.length : null);
  if (set.length < SET_MIN || set.some((a) => a.skipped)) return NOT_REAL(band);
  const seconds = set.reduce((a, b) => a + Math.max(0, b.ms || 0), 0) / 1000;
  const result = setResult(set);
  const repeat = repeatOf(nth);
  const T = timeFactor(seconds);
  const D = D_OF_BAND[band];
  const R = R_OF_RESULT[result];
  const f = formulaXp(T, D, R, repeat, wallMs);
  return { real: true, xp: f.xp, T, D, R, result, band, repeat, seconds, gated: false, rateCut: f.rateCut };
}

// ───────────────────────────── games: a run is one take (§2.2) ─────────────────────────────

export interface GameRun {
  activeMs: number;
  /** The tier's clear rule met (clearsRun). */
  cleared: boolean;
  /** The share of the clear target reached (0..1). */
  share: number;
  /** The tier against the learner's game rating (expected score). */
  expected?: number | null;
  ended: boolean;
  nth: number;
  wallMs?: number;
}
export function runXp(r: GameRun): XpResult {
  const band = eloBand(r.expected);
  const seconds = Math.max(0, r.activeMs || 0) / 1000;
  if (!r.ended || seconds < MIN_PLAY_S) return NOT_REAL(band);
  const result: Result = r.cleared ? 'clean' : r.share >= RUN_ALMOST - 1e-9 ? 'almost' : 'not';
  const repeat = repeatOf(r.nth);
  const T = timeFactor(seconds);
  const D = D_OF_BAND[band];
  const R = R_OF_RESULT[result];
  const f = formulaXp(T, D, R, repeat, r.wallMs);
  return { real: true, xp: f.xp, T, D, R, result, band, repeat, seconds, gated: false, rateCut: f.rateCut };
}

// ───────────────────────────── the bonus table (§3.2) ─────────────────────────────

export type XpBonusKind =
  | 'keyPassed' // X1
  | 'allKeys' // X2
  | 'groupDone' // X3
  | 'subLevelUp' // X4
  | 'areaLevelUp' // X5
  | 'courseLevelUp' // X6
  | 'pieceLearned' // X7
  | 'pieceFull' // X7 (+100 with ornaments)
  | 'stay3' // X8
  | 'stay7'
  | 'stay14'
  | 'session' // X10
  | 'weekGoal' // X11
  | 'fourWeeks' // X12
  | 'levelTest' // X13
  | 'puzzle' // X14
  | 'sharer' // X15
  | 'dedication'; // X15

export interface BonusRule {
  code: string;
  xp: number;
  /** Paid per week at most this many of the rule's limit group (Infinity = no weekly limit). Overflow waits. */
  weekly: number;
  /** The key is paid once ever (kept in the unbounded `granted` map). */
  permanent: boolean;
  /** Kinds sharing one weekly limit (X8's 5 a week over its three rungs). */
  group?: string;
  /** Paid again only after this many days (X13: once in any 30 days per course). */
  cooldownDays?: number;
}

export const BONUS: Readonly<Record<XpBonusKind, BonusRule>> = {
  keyPassed: { code: 'X1', xp: 25, weekly: 10, permanent: true },
  allKeys: { code: 'X2', xp: 150, weekly: 2, permanent: true },
  groupDone: { code: 'X3', xp: 100, weekly: 4, permanent: true },
  subLevelUp: { code: 'X4', xp: 150, weekly: 3, permanent: true },
  areaLevelUp: { code: 'X5', xp: 250, weekly: 2, permanent: true },
  courseLevelUp: { code: 'X6', xp: 500, weekly: Infinity, permanent: true },
  pieceLearned: { code: 'X7', xp: 250, weekly: Infinity, permanent: true },
  pieceFull: { code: 'X7', xp: 100, weekly: Infinity, permanent: true },
  stay3: { code: 'X8', xp: 20, weekly: 5, permanent: true, group: 'stay' },
  stay7: { code: 'X8', xp: 50, weekly: 5, permanent: true, group: 'stay' },
  stay14: { code: 'X8', xp: 100, weekly: 5, permanent: true, group: 'stay' },
  session: { code: 'X10', xp: 25, weekly: 7, permanent: false },
  weekGoal: { code: 'X11', xp: 250, weekly: 1, permanent: false },
  fourWeeks: { code: 'X12', xp: 500, weekly: 1, permanent: false },
  levelTest: { code: 'X13', xp: 50, weekly: Infinity, permanent: false, cooldownDays: 30 },
  puzzle: { code: 'X14', xp: 50, weekly: 1, permanent: false },
  sharer: { code: 'X15', xp: 10, weekly: Infinity, permanent: false },
  dedication: { code: 'X15', xp: 50, weekly: Infinity, permanent: false },
};

/** X10 pays only for a plan of at least this many minutes; X11 / X12 only for a weekly goal of at least this many. */
export const SESSION_BONUS_MIN_PLAN = 15;
export const WEEK_BONUS_MIN_MINUTES = 60;
/** Non-permanent paid keys kept (the weekly counts and the recent keys); permanent keys are never pruned. */
export const KEEP_PAID_V2 = 800;

export interface BonusOffer {
  kind: XpBonusKind;
  /** The idempotency key, without the kind (e.g. `drill:abc@C`, `2026-12-21`, `keys`). */
  key: string;
}
export interface PaidV2 {
  kind: XpBonusKind;
  key: string;
  week: string;
  day: string;
  xp: number;
}
export interface BonusBook {
  /** Once-ever keys → the day paid. Unbounded on purpose (red team R8). */
  granted: Record<string, string>;
  /** Recent payments (weekly counts, non-permanent keys); the last KEEP_PAID_V2. */
  paid: PaidV2[];
  /** Offers over their weekly limit, paid in a later week (never dropped). */
  queue: BonusOffer[];
}
export const emptyBonusBook = (): BonusBook => ({ granted: {}, paid: [], queue: [] });

const fullKey = (o: BonusOffer): string => `${o.kind}:${o.key}`;
const daysBetween = (a: string, b: string): number => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** The X-rule offers for a level-up event (X4–X6): a placement-seeded level and a Level 0 rise pay nothing. */
export function levelUpOffer(scope: 'sub' | 'area' | 'course', id: string, level: number, seeded: boolean): BonusOffer | null {
  if (seeded || !(level >= 1)) return null;
  if (scope === 'sub') return { kind: 'subLevelUp', key: `${id}:${level}` };
  if (scope === 'area') return { kind: 'areaLevelUp', key: `levelup:${id}:${level}` };
  return { kind: 'courseLevelUp', key: `${id}:${level}` };
}
/** X10: only a plan of 15 minutes or more, finished at its length. */
export function sessionOffer(x: { day: string; course: string; plannedMin: number; activeMs: number; finished: boolean }): BonusOffer | null {
  if (!x.finished || x.plannedMin < SESSION_BONUS_MIN_PLAN || x.activeMs < x.plannedMin * 60_000) return null;
  return { kind: 'session', key: `${x.day}:${x.course}` };
}
/** X11: days and minutes met, and a weekly minutes goal of 60 or more. */
export function weekGoalOffer(week: string, x: { days: number; daysGoal: number; minutes: number; minutesGoal: number }): BonusOffer | null {
  if (x.minutesGoal < WEEK_BONUS_MIN_MINUTES) return null;
  return x.days >= x.daysGoal && x.minutes >= x.minutesGoal ? { kind: 'weekGoal', key: week } : null;
}
/** X8: the rung reached by a run of consecutive days on one element (3 / 7 / 14), keyed by the run's first day. */
export function stayOffer(element: string, runStartDay: string, runDays: number): BonusOffer | null {
  const kind: XpBonusKind | null = runDays === 14 ? 'stay14' : runDays === 7 ? 'stay7' : runDays === 3 ? 'stay3' : null;
  return kind ? { kind, key: `${element}:${runStartDay}:${runDays}` } : null;
}

/**
 * Pay bonuses (§3.2): each key once (permanent keys ever; X13 after its cooldown), each limit group up to its weekly
 * limit; an offer over the limit waits in the queue for a later week. The queue is tried first. Pure.
 */
export function payXpBonuses(book: BonusBook | undefined, offered: readonly (BonusOffer | null | undefined)[], week: string, day: string): { book: BonusBook; now: PaidV2[]; xp: number } {
  const b: BonusBook = { granted: { ...(book?.granted ?? {}) }, paid: [...(book?.paid ?? [])], queue: [] };
  const now: PaidV2[] = [];
  const recent = new Set(b.paid.map((p) => fullKey(p)));
  const groupOf = (k: XpBonusKind) => BONUS[k].group ?? k;
  const used = (k: XpBonusKind) => b.paid.filter((p) => p.week === week && groupOf(p.kind) === groupOf(k)).length;
  const seen = new Set<string>();
  for (const o of [...(book?.queue ?? []), ...offered]) {
    if (!o) continue;
    const rule = BONUS[o.kind];
    const fk = fullKey(o);
    if (seen.has(fk)) continue;
    seen.add(fk);
    if (rule.permanent && b.granted[fk]) continue;
    if (!rule.permanent && rule.cooldownDays === undefined && recent.has(fk)) continue;
    if (rule.cooldownDays !== undefined) {
      const last = b.paid.filter((p) => fullKey(p) === fk).reduce<string | null>((a, p) => (a && a > p.day ? a : p.day), null) ?? b.granted[fk] ?? null;
      if (last && daysBetween(last, day) < rule.cooldownDays) continue;
    }
    if (used(o.kind) >= rule.weekly) {
      b.queue.push(o);
      continue;
    }
    const p: PaidV2 = { kind: o.kind, key: o.key, week, day, xp: rule.xp };
    b.paid.push(p);
    recent.add(fk);
    if (rule.permanent || rule.cooldownDays !== undefined) b.granted[fk] = day;
    now.push(p);
  }
  b.paid = b.paid.slice(-KEEP_PAID_V2);
  return { book: b, now, xp: now.reduce((a, p) => a + p.xp, 0) };
}

/** Two devices' bonus books: granted keys union (earliest day), paid union by key and week, queues union. */
export function mergeBonusBooks(a: BonusBook | undefined, c: BonusBook | undefined): BonusBook {
  const granted: Record<string, string> = { ...(a?.granted ?? {}) };
  for (const [k, d] of Object.entries(c?.granted ?? {})) if (!granted[k] || d < granted[k]) granted[k] = d;
  const pm = new Map<string, PaidV2>();
  for (const p of [...(a?.paid ?? []), ...(c?.paid ?? [])]) pm.set(`${fullKey(p)}|${p.week}`, p);
  const paid = [...pm.values()].sort((x, y) => x.day.localeCompare(y.day)).slice(-KEEP_PAID_V2);
  const qm = new Map<string, BonusOffer>();
  for (const o of [...(a?.queue ?? []), ...(c?.queue ?? [])]) if (!granted[fullKey(o)]) qm.set(fullKey(o), o);
  return { granted, paid, queue: [...qm.values()] };
}

// ───────────────────────────── the repeat counter (§1.5) ─────────────────────────────

/** Takes per repeat key today (local day). */
export interface RepeatCounts {
  day: string;
  n: Record<string, number>;
}
/** Count one real take on a key: the new counts and this take's place today. */
export function bumpRepeat(c: RepeatCounts | undefined, day: string, key: string): [RepeatCounts, number] {
  const n = c && c.day === day ? { ...c.n } : {};
  n[key] = (n[key] ?? 0) + 1;
  return [{ day, n }, n[key]];
}
/** Two devices' counts merge by the larger count per key (today's), so a second device never resets the rule. */
export function mergeRepeat(a: RepeatCounts | undefined, b: RepeatCounts | undefined): RepeatCounts | undefined {
  if (!a) return b;
  if (!b) return a;
  if (a.day !== b.day) return a.day > b.day ? a : b;
  const n: Record<string, number> = { ...a.n };
  for (const [k, v] of Object.entries(b.n)) n[k] = Math.max(n[k] ?? 0, v);
  return { day: a.day, n };
}

// ───────────────────────────── the league (§6) ─────────────────────────────

/** The weekly XP a tier asks to promote, on the new scale (old 500 / 900 → 2,500 / 5,000; guess, re-checked 2027-01-08). */
export const LEAGUE_MIN_XP_V2: Readonly<Record<number, number>> = { 5: 2500, 6: 5000 };

// ───────────────────────────── the take line (§10) ─────────────────────────────

export type T2 = { he: string; en: string };
const LRI = '⁦';
const PDI = '⁩';
const iso = (s: string) => `${LRI}${s}${PDI}`;
const BAND_WORD: Record<Band, T2> = { stretch: { he: 'מתיחה', en: 'Stretch' }, work: { he: 'עבודה', en: 'Work' }, comfort: { he: 'אזור נוחות', en: 'Comfort zone' } };
const RESULT_WORD: Record<Result, T2> = { clean: { he: 'נקי', en: 'Clean' }, almost: { he: 'כמעט', en: 'Almost' }, not: { he: 'עוד לא', en: 'Not yet' } };
const fmt = (x: number) => String(Math.round(x * 100) / 100);

/**
 * The line after a take on the new scale (§10): "+15 XP · Stretch"; comfort keeps its stretch hint. null when the take
 * earned nothing (not real playing): the take's own line stands alone, so there is never a "0 XP".
 */
export function xpTakeLine(r: XpResult, tryBpm?: number): T2 | null {
  if (!r.real || !(r.xp > 0)) return null;
  const xp = `+${r.xp} XP`;
  if (r.gated) return { he: iso(xp), en: xp };
  const w = BAND_WORD[r.band];
  if (r.band === 'comfort') return { he: `${iso(xp)} · ${w.he}${tryBpm ? `: נסו ${iso(`♩${tryBpm}`)}` : ''}`, en: `${xp} · ${w.en}${tryBpm ? `: try ♩${tryBpm}` : ''}` };
  return { he: `${iso(xp)} · ${w.he}`, en: `${xp} · ${w.en}` };
}

/** The Why? rows (§10): one word and one value per factor; each isolate holds one value, never a list. */
export function xpWhy(r: XpResult): T2[] {
  if (!r.real) return [];
  if (r.gated) return [{ he: 'פחות מחצי מהצלילים נכונים: המינימום', en: 'Under half the notes right: the minimum' }];
  const rows: T2[] = [
    { he: `זמן ${iso(`${Math.round(r.seconds)} s`)} ${iso(`×${fmt(r.T)}`)}`, en: `Time ${Math.round(r.seconds)} s ×${fmt(r.T)}` },
    { he: `${BAND_WORD[r.band].he} ${iso(`×${fmt(r.D)}`)}`, en: `${BAND_WORD[r.band].en} ×${fmt(r.D)}` },
    { he: `${RESULT_WORD[r.result].he} ${iso(`×${fmt(r.R)}`)}`, en: `${RESULT_WORD[r.result].en} ×${fmt(r.R)}` },
  ];
  if (r.repeat === 'half') rows.push({ he: 'חזרה רבה היום: חצי', en: 'Many takes today: half' });
  if (r.repeat === 'floor') rows.push({ he: 'חזרה רבה היום: המינימום', en: 'Many takes today: the minimum' });
  if (r.rateCut) rows.push({ he: 'טייקים קצרים מאוד ברצף: תקרה', en: 'Very short takes in a row: the ceiling' });
  return rows;
}

/** A bonus row on the session end (§10): "+150 XP · Level 3 · Scales". The name is the caller's (English area names
 *  arrive already in their own isolate). */
export function bonusLine(xp: number, name: T2): T2 {
  return { he: `${iso(`+${xp} XP`)} · ${name.he}`, en: `+${xp} XP · ${name.en}` };
}
