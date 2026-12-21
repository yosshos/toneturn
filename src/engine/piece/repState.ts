// Repertoire: what a piece's log proves (docs/SPEC-REPERTOIRE-READING.md §1, §2.4–§2.7, §2.10, D1, D3, D7). ONE
// definition of "learned" for every course that has pieces; the area rank is the one engine's (progressView →
// axisRank.ts `axisRankStageA`), fed by the sticky records `repPassOf` builds here. Pure.
//
//   • `takeRole(t)`: the one take classifier — first-contact (Reading), prepared (Repertoire), memory. A
//     take has exactly one role; the judge runs once and the role decides where the result goes (§1).
//   • `isColdAt(log, i)`: §2.5 (b) cold = the first take of the piece that local day, ≥ 8 h after its last take.
//   • `runOk(e)`: §2.5.1 clean for a learned run — coach.ts's one predicate (clean at 95 %, no stop; owner 2026-12-14; wait mode is
//     never in the log).
//   • `learnedU(runs)`: §2.5 the credited run: ONE clean continuous run of the span at u (owner 2026-12-13, the
//     one-performance rule, as music exams pass a piece on one performance; it replaced "2 runs on 2 local days, one of
//     them cold" and D11's 120 % one-cold-run margin). A run is one take covering the span: sections played as separate
//     takes never make the whole piece's run.
//   • `repStateOf(plan, ctx)`: the state (learning / learned / kept / refresh), u, the credited tier and its
//     high-water, the learned sections and λ (§2.5 partial), the last clean cold run.
//   • `creditedTier(u, ctx, acc)`: §2.4 L_cred(u, acc) and the tier (clamp(round(·), 0, 8)); null below the lowest floor or when
//     accuracy × tempo share is under CREDIT_LESS (owner 2026-12-21, rule B: `creditShare`, `creditShortfall`).
//   • `withRep(plan, ctx)`: the plan with its cached `rep` (the log is the source of truth; the cache keeps the tier
//     high-water past the log's cap and across devices: `mergeRep`).
//   • `repPassOf(...)`: the sticky Repertoire record `{exerciseId: 'rep:' + pieceKey, tier: tierHW, key: tonic, …}`.

import { localDayOf } from '../localDay';
import { dayNumber } from '../mastery/tempoEstimate';
import { COLD_GAP_H, fullRunsOf, MAINT_DAYS, runOk, type PlanState, type RepLog } from './coach';
import type { AxisPass } from '../axisRank';

// ---------------------------------------------------------------------------------------------------------------------
// §1 the take classifier

export type TakeRole = 'first-contact' | 'prepared' | 'memory';

/** What the screen knows about a piece take. `fresh`: the passage was never heard, shown in a probe or taken before (a
 *  probe after a listen or a demo is not; absent = not fresh, the conservative default until "Read it first", P5). */
export interface TakeFacts {
  pre?: string | null;
  memory?: string | boolean | null;
  fresh?: boolean;
}

/** §1: exactly one role per take. */
export function takeRole(t: TakeFacts): TakeRole {
  if (t.memory) return 'memory';
  if (t.pre === 'probe' && t.fresh === true) return 'first-contact';
  return 'prepared';
}

// ---------------------------------------------------------------------------------------------------------------------
// §2.5 the run rule

export { COLD_GAP_H };
// (§2.5.1 owner 2026-12-14: a learned run is the coach's one predicate — coach.ts `runOk`: clean at the piece profile's 95 %
//  whatever the level, no stop, at most one restart. The level bands 96 / 97 % and the weakest-bar floors are gone.)
export { runOk };
/** §2.5 D11 (retired 2026-12-13 with the one-performance rule: one clean run counts at its own u; no reader left). */
export const COLD_MARGIN = 1.2;
/** §2.7 refresh: no clean cold run for this many days (or the maintenance gap, whichever is longer). */
export const REFRESH_DAYS = 56;
/** §2.7 refresh, the second trigger: the piece's modelled retention (bps per-bar, lower quartile) below this. */
export const REFRESH_R = 0.7;

/**
 * §2.7 the piece's modelled retention today: per played bar the Balanced Piece Spiral's FSRS-like retrievability
 * R = (1 + 19/81 · d / S)^−0.5 (mastery/tempoEstimate decayEst, d = days since the bar was last played, S its stability),
 * then the lower quartile over the bars. null = no per-bar model (a plan never on the spiral, or nothing played yet).
 */
export function retentionOf(plan: Pick<PlanState, 'bps'>, nowDay: number): number | null {
  const est = plan.bps?.est;
  if (!est?.length || !Number.isFinite(nowDay)) return null;
  const rs: number[] = [];
  for (const e of est) {
    if (!(e.t >= 0) || !(e.S > 0)) continue;
    const d = Math.max(0, nowDay - e.t);
    rs.push((1 + ((19 / 81) * d) / e.S) ** -0.5);
  }
  if (!rs.length) return null;
  rs.sort((a, b) => a - b);
  return rs[Math.floor((rs.length - 1) / 4)];
}
/** §2.10: a model-only or hint-label level is discounted by half a level until verified or confirmed. */
export const DELTA = 0.5;
/** §2.2 the lowest tempo-free floor: below it, no credit (the piece shows "learning", never 0). */
export const LOWEST_FLOOR = 0.3;
/**
 * Owner 2026-12-21 (rule B, piece level credit): a clean run (coach.ts runOk: the 95 % gate, unchanged) is credited by its
 * score s = acc × u, where acc is the run's note accuracy (the measure the clean judge reads) and u = min(1, tempo / target):
 * a tempo above the target never makes up for wrong notes. s ≥ CREDIT_FULL: the full level; s ≥ CREDIT_LESS: one level less;
 * below that no credit (the piece stays "learning"). Both numbers are GUESSES anchored on exam criteria (ABRSM "suitable
 * tempo", RIAM "cautious tempo" still passes; no board states a tempo percentage), to be calibrated with the sims and the
 * calibration accounts; change them only on an owner decision (pass rules are frozen).
 */
export const CREDIT_FULL = 0.855;
export const CREDIT_LESS = 0.7;
/** The levels one step below full credit costs. */
export const CREDIT_STEP = 1;
/** §2.5 partial: a piece counts as one exercise from this learned share of its bars. */
export const PARTIAL_MIN = 0.5;

const DAY_MS = 86_400_000;
const t = (iso: string) => Date.parse(iso);

/** §2.5 (b): the first take of the piece that local day, ≥ 8 h after its last take (the stored flag, else from the log). */
export function isColdAt(log: readonly RepLog[], i: number): boolean {
  const e = log[i];
  if (e.cold !== undefined) return e.cold;
  if (i === 0) return true;
  const p = log[i - 1];
  return localDayOf(p.at) !== localDayOf(e.at) && t(e.at) - t(p.at) >= COLD_GAP_H * 3_600_000;
}

/** The bars a logged take covered: its stored span, else its chunk's. */
export function spanOf(plan: Pick<PlanState, 'chunks'>, e: RepLog): [number, number] | null {
  if (e.from !== undefined && e.to !== undefined) return [e.from, e.to];
  const c = plan.chunks.find((x) => x.id === e.chunk);
  return c ? [c.from, c.to] : null;
}

export interface Run {
  day: string;
  at: string;
  u: number;
  /** The run's note accuracy (the take's `acc`); absent = 1 (a run kept without one). */
  acc?: number;
  cold: boolean;
}

/** Rule B (see CREDIT_FULL): the score of a run, accuracy × the tempo share (capped at 1). */
export const creditShare = (u: number, acc = 1): number => Math.max(0, Math.min(1, acc)) * Math.max(0, Math.min(1, u));

/** Rule B: the levels a run's score takes off the credit: 0 (full), CREDIT_STEP (one less), or null (no credit). */
export function creditShortfall(u: number, acc = 1): number | null {
  const s = creditShare(u, acc);
  if (s >= CREDIT_FULL - 1e-9) return 0;
  if (s >= CREDIT_LESS - 1e-9) return CREDIT_STEP;
  return null;
}

/** §2.5 (owner 2026-12-13, the one-performance rule): the credited run — the best single qualifying run — and when it was
 *  first played at that credit, or null. Pure over the qualifying runs (each one take covering the span: repStateOf).
 *  `rank`: a run's worth (default its u; repStateOf ranks by the credited level, which rule B makes depend on accuracy too). */
export function learnedU(runs: readonly Run[], rank: (r: Run) => number = (r) => r.u): { u: number; acc: number; at: string } | null {
  let best: { u: number; acc: number; at: string; w: number } | null = null;
  for (const a of runs) {
    const w = rank(a);
    if (!best || w > best.w + 1e-9 || (Math.abs(w - best.w) <= 1e-9 && a.at < best.at)) best = { u: a.u, acc: a.acc ?? 1, at: a.at, w };
  }
  return best ? { u: best.u, acc: best.acc, at: best.at } : null;
}

// ---------------------------------------------------------------------------------------------------------------------
// §2.4 the credited level

/** What the piece model gives (piece/pieceDifficulty.ts v3): the credited drop in levels at u (D(1) − D(u)) / 90, and the
 *  model's own level at the target; null below the lowest floor. */
export interface PieceModelLike {
  /** Levels lost at u against u = 1 (≥ 0), or null when u is below every floor (no credit). */
  dropAt(u: number): number | null;
  /** (D(1) − 700) / 90: the model's level at the target. */
  levelAtTarget: number;
}

export interface RepCtx {
  /** The label L* (library level, teacher level), null = none (an upload: the model's estimate). */
  level: number | null;
  /** The label is verified (Henle / board / owner) or a teacher confirmed it: no δ. */
  verified?: boolean;
  model?: PieceModelLike | null;
  /** Today's local day and time (refresh). */
  now?: string;
}

const clampTier = (x: number) => Math.max(0, Math.min(8, Math.round(x)));

/**
 * §2.4: L_cred(u, acc) and its tier; null below the lowest floor, below rule B's CREDIT_LESS, or with no level source.
 * L = label − δ − the model's drop at u, less CREDIT_STEP when the run's score (acc × u) is under CREDIT_FULL. `acc` is the
 * run's note accuracy; 1 when there is no run to ask (a tempo the learner has not played, the target itself).
 */
export function creditedTier(u: number, ctx: Pick<RepCtx, 'level' | 'verified' | 'model'>, acc = 1): { l: number; tier: number } | null {
  if (!(u >= LOWEST_FLOOR - 1e-9)) return null;
  const short = creditShortfall(u, acc);
  if (short === null) return null;
  const drop = ctx.model ? ctx.model.dropAt(Math.min(1, u)) : 0;
  if (drop === null) return null;
  const delta = ctx.verified ? 0 : DELTA;
  const base = ctx.level ?? (ctx.model ? ctx.model.levelAtTarget : null);
  if (base === null) return null;
  const l = base - delta - drop - short;
  return { l, tier: clampTier(l) };
}

// ---------------------------------------------------------------------------------------------------------------------
// The piece's state

export type RepStateKind = 'learning' | 'learned' | 'kept' | 'refresh';

export interface RepCache {
  learned?: { u: number; tier: number; runs: string[]; at: string; /** The credited run's note accuracy (rule B); absent on older records. */ acc?: number };
  tierHW?: number;
  sections?: Record<string, { u: number; at: string }>;
  memoryAt?: string;
  /** §2.10 / §6.1 the teacher's marks on this piece (piece/teacherMarks.ts derives it from the server's log, every sync;
   *  an undone mark drops out). Never cached into `learned` or `tierHW`: an undo takes its effect away. `style` sets an
   *  upload's timing (strict / flexible, §2.8). */
  teacher?: TeacherMark;
  /** SPEC-AREA-MEASURE §3.12: the character class the learner or a teacher gave an untagged piece (logged: who, when). */
  cls?: { c: CharClass; by: 'learner' | 'teacher'; at: string };
}

/** The teacher's marks as the piece holds them: the latest live mark of each kind, the reason and the time of the latest. */
export interface TeacherMark {
  tier?: number;
  learned?: boolean;
  style?: 'strict' | 'flexible';
  reason: string;
  by: string;
  at: string;
}

export interface RepState {
  state: RepStateKind;
  /** The credited u of the whole piece (null while not learned). */
  u: number | null;
  /** The note accuracy of the credited run (rule B; null while not learned). */
  acc: number | null;
  /** The tier the evidence gives now, and the stored high-water (never falls, P1). */
  tier: number | null;
  tierHW: number | null;
  /** When the counted tier was first earned (the pass record's `at`). */
  at: string | null;
  /** The learned sections ("2 of 3 sections") and the learned share of the bars, λ. */
  sections: { from: number; to: number; u: number }[];
  sectionCount: number;
  lambda: number;
  /** The newest clean cold run of the whole piece. */
  lastCold: string | null;
  /** §2.7 the modelled retention today (lower quartile of the bars; null = no per-bar model). */
  R: number | null;
  /** The reached clean tempo share of the best clean continuous run so far (the "learning" line). */
  bestU: number;
  /** The high-water of the measured evidence alone (what `withRep` caches; the teacher's marks are never cached). */
  hwMeasured?: number | null;
  /** §2.10 the shown level or "learned" rests on a teacher's mark (not on the measured runs alone). */
  byTeacher?: boolean;
}

const lastBarOf = (plan: Pick<PlanState, 'chunks'>) => plan.chunks.reduce((m, c) => Math.max(m, c.to), 0);

/** The section bar ranges (score sections; one section = the whole piece). */
export function sectionsOf(plan: Pick<PlanState, 'chunks' | 'sections'>): [number, number][] {
  const end = lastBarOf(plan);
  const st = (plan.sections ?? [0]).filter((x) => x >= 0 && x <= end).sort((a, b) => a - b);
  const starts = st.length && st[0] === 0 ? st : [0, ...st];
  return starts.map((s, i) => [s, i + 1 < starts.length ? starts[i + 1] - 1 : end] as [number, number]);
}

/** §2.5 – §2.7: the piece's repertoire state from its log (and the cached high-water). */
export function repStateOf(plan: PlanState, ctx: RepCtx): RepState {
  const log = plan.log ?? [];
  const end = lastBarOf(plan);
  const target = plan.target || 1;
  const runsFor = (from: number, to: number): Run[] => {
    const out: Run[] = [];
    for (let i = 0; i < log.length; i++) {
      const e = log[i];
      const sp = spanOf(plan, e);
      if (!sp || sp[0] > from || sp[1] < to) continue;
      if (!runOk(e)) continue;
      const u = e.u ?? e.tempo / target;
      // rule B: a run scoring under CREDIT_LESS (acc × the tempo share) earns no credit, it is practice
      if (creditShortfall(u, e.acc) === null) continue;
      out.push({ day: localDayOf(e.at), at: e.at, u, acc: e.acc, cold: isColdAt(log, i) });
    }
    return out;
  };
  const whole = runsFor(0, end);
  // the best run is the one the credit ranks highest (rule B: accuracy counts, so not simply the fastest)
  const rankOf = (r: Run) => creditedTier(r.u, ctx, r.acc ?? 1)?.l ?? -9 + r.u;
  let full = learnedU(whole, rankOf);
  // §5 migration: a piece done before this keeps "learned at the target" (u = 1)
  // (SPEC-PRACTICE-LOOP P5: the full runs are derived from the log, fullRunsOf; a learned plan had two by construction —
  //  when the log no longer holds them, its last take dates it)
  if (!full && plan.done) {
    const fr = fullRunsOf(plan);
    // (an empty log — a plan learned before the log was kept — is dated by the plan's own day)
    const at = fr.length ? `${fr[Math.min(1, fr.length - 1)]}T12:00:00.000Z` : (plan.log[plan.log.length - 1]?.at ?? (plan.day ? `${plan.day}T12:00:00.000Z` : undefined));
    if (at) full = { u: 1, acc: 1, at };
  }
  const secs = sectionsOf(plan);
  const learnedSecs: { from: number; to: number; u: number; acc?: number }[] = [];
  if (full) for (const [a, b] of secs) learnedSecs.push({ from: a, to: b, u: full.u, acc: full.acc });
  else for (const [a, b] of secs) {
    const l = learnedU(runsFor(a, b), rankOf);
    if (l) learnedSecs.push({ from: a, to: b, u: l.u, acc: l.acc });
  }
  const bars = end + 1;
  const lambda = full ? 1 : learnedSecs.reduce((s, x) => s + (x.to - x.from + 1), 0) / Math.max(1, bars);
  // the tier the evidence gives now (§2.5 partial: λ ≥ 0.5 at round(L_cred(u) − (1 − λ)))
  let tier: number | null = null;
  let at: string | null = null;
  if (full) {
    const c = creditedTier(full.u, ctx, full.acc);
    if (c) (tier = c.tier), (at = full.at);
  } else if (learnedSecs.length && lambda >= PARTIAL_MIN) {
    // the weakest section's credit (rule B: its own tempo and accuracy)
    const cs = learnedSecs.map((x) => creditedTier(x.u, ctx, x.acc ?? 1));
    const c = cs.some((x) => !x) ? null : cs.reduce((m, x) => (x!.l < m!.l ? x : m), cs[0]);
    if (c) {
      tier = clampTier(c.l - (1 - lambda));
      at = log.length ? log[log.length - 1].at : null;
    }
  }
  const cached = plan.rep?.tierHW ?? null;
  const hwMeasured = tier === null ? cached : Math.max(cached ?? -1, tier);
  // §2.10 the teacher's marks: "Mark learned" credits the piece at the best clean tempo so far (the whole target when the
  // log holds none: the teacher heard it), "Confirm level" sets the level; neither is cached, so an undo takes it away
  const tm = plan.rep?.teacher;
  const bestU0 = log.reduce((m, e) => (e.clean ? Math.max(m, e.u ?? e.tempo / target) : m), 0);
  let byTeacher = false;
  if (tm?.learned && !full) {
    const u = bestU0 >= LOWEST_FLOOR ? bestU0 : 1;
    const c = creditedTier(u, ctx); // a teacher heard it: accuracy 1
    if (c && (tier === null || c.tier > tier)) (tier = c.tier), (at = tm.at);
    full = { u, acc: 1, at: tm.at };
    byTeacher = true;
  }
  if (tm?.tier !== undefined && (tier === null || tm.tier > tier)) {
    tier = tm.tier;
    at = at ?? tm.at;
    byTeacher = true;
  }
  const tierHW = tier === null ? cached : Math.max(cached ?? -1, tier);
  if (tier === null && cached !== null) at = plan.rep?.learned?.at ?? at;
  // §2.7 the state
  let lastCold: string | null = null;
  for (let i = 0; i < log.length; i++) if (isColdAt(log, i) && runOk(log[i]) && (spanOf(plan, log[i])?.[0] ?? 1) <= 0 && (spanOf(plan, log[i])?.[1] ?? -1) >= end) lastCold = log[i].at;
  const bestU = bestU0;
  const learnedEver = !!full || !!plan.rep?.learned;
  let state: RepStateKind = 'learning';
  let R: number | null = null;
  if (learnedEver) {
    const learnedAt = full?.at ?? plan.rep?.learned?.at ?? null;
    const step = plan.maint?.step ?? 0;
    const window = Math.max(REFRESH_DAYS, MAINT_DAYS[Math.min(step, MAINT_DAYS.length - 1)]) * DAY_MS;
    const now = ctx.now ? t(ctx.now) : Date.now();
    const ref = lastCold ?? learnedAt;
    R = retentionOf(plan, dayNumber(localDayOf(now)));
    if (ref && now - t(ref) > window) state = 'refresh';
    else if (R !== null && R < REFRESH_R) state = 'refresh';
    // P8 (the returner sim): "kept" counts from when the piece was FIRST learned at its tier (the cached record): the
    // run rule's own date moves to the newest of its two best runs, so the one clean cold run after a long gap became
    // "learned" again instead of "kept" (§2.7)
    else if (lastCold && (plan.rep?.learned?.at ?? learnedAt) && lastCold > (plan.rep?.learned?.at ?? learnedAt)!) state = 'kept';
    else state = 'learned';
  }
  return { state, u: full?.u ?? null, acc: full?.acc ?? null, tier, tierHW, at, sections: learnedSecs, sectionCount: secs.length, lambda, lastCold, R, bestU, hwMeasured, byTeacher };
}

/** The plan with its `rep` cache refreshed from the log (call after every logged take). */
export function withRep(plan: PlanState, ctx: RepCtx): PlanState {
  // the measured evidence only: a teacher's mark is read live from `rep.teacher`, never cached (an undo removes it)
  const r = repStateOf(plan.rep?.teacher ? { ...plan, rep: { ...plan.rep, teacher: undefined } } : plan, ctx);
  const prev = plan.rep ?? {};
  const rep: RepCache = { ...prev };
  if (r.tierHW !== null) rep.tierHW = r.tierHW;
  if (r.u !== null && r.tier !== null && r.at) {
    const keep = prev.learned && prev.learned.tier >= r.tier;
    if (!keep) rep.learned = { u: Math.round(r.u * 1000) / 1000, tier: r.tier, runs: [], at: r.at, ...(r.acc !== null ? { acc: Math.round(r.acc * 1000) / 1000 } : {}) };
  }
  if (r.sections.length && r.u === null) rep.sections = Object.fromEntries(r.sections.map((s) => [`${s.from}-${s.to}`, { u: Math.round(s.u * 1000) / 1000, at: plan.log[plan.log.length - 1]?.at ?? '' }]));
  return JSON.stringify(rep) === JSON.stringify(prev) ? plan : { ...plan, rep };
}

/** Two devices' caches joined: the tier high-water max, the learned record of the higher tier (earlier on a tie). */
export function mergeRep(a: RepCache | undefined, b: RepCache | undefined): RepCache | undefined {
  if (!a) return b;
  if (!b) return a;
  const out: RepCache = { ...b, ...a };
  const hw = Math.max(a.tierHW ?? -1, b.tierHW ?? -1);
  if (hw >= 0) out.tierHW = hw;
  const la = a.learned;
  const lb = b.learned;
  if (la && lb) out.learned = la.tier !== lb.tier ? (la.tier > lb.tier ? la : lb) : la.at <= lb.at ? la : lb;
  else if (la || lb) out.learned = la ?? lb;
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// The sticky Repertoire record (§2.6, §5)

export type CharClass = 'A' | 'B' | 'C';
/** §2.6 class A (agile) and B (lyrical) tags. */
export const AGILE_TAGS = ['velocity', 'scales', 'arpeggios', 'repeated-notes', 'trills'] as const;
export const LYRICAL_TAGS = ['legato', 'voicing', 'rubato'] as const;
/** The lyrical tags that name a singing line on their own; 'voicing' and flexible timing only hint at one. */
const SINGING_TAGS = ['legato', 'rubato'] as const;

/** §2.6 / §5: a piece's character class — the record's own, else from its tags (agile → A; lyrical or flexible timing →
 *  B; other tags → C, "other"); a piece with no character and no tags has NO class (SPEC-AREA-MEASURE §3.12: it fills
 *  no class of the character condition until someone tags it). A staccato piece is lyrical only on a singing tag
 *  (legato, rubato): voicing or flexible timing beside a detached touch is a march or a dance (Soldiers' March, The Wild
 *  Horseman, March of the Dwarfs: review 2026-12-10), so it stays C, which a card names by its period. */
export function charClassOf(m: { character?: CharClass; technique?: readonly string[]; timing?: string }): CharClass | undefined {
  if (m.character) return m.character;
  const tags = new Set(m.technique ?? []);
  if (AGILE_TAGS.some((x) => tags.has(x))) return 'A';
  if (SINGING_TAGS.some((x) => tags.has(x))) return 'B';
  if (!tags.has('staccato') && (tags.has('voicing') || m.timing === 'flexible')) return 'B';
  return tags.size || m.timing ? 'C' : undefined;
}

export interface RepPassIn {
  pieceKey: string;
  tierHW: number | null;
  tonic: number | null;
  at: string | null;
  cls?: CharClass;
  period?: string;
  src?: 'piece' | 'teacher' | 'std';
  /** Owner 2026-12-12 per-hand tracking: the hand(s) the piece's parts play (repertoireArea `piecePartsHand`); default
   *  'RL' (a piece is played hands together). */
  hand?: 'R' | 'L' | 'RL';
}

/** The sticky record of a learned (or ≥ half learned) piece; null while nothing counts. */
export function repPassOf(i: RepPassIn): AxisPass | null {
  if (i.tierHW === null || !i.at) return null;
  return { exerciseId: REP_PREFIX + i.pieceKey, tier: i.tierHW, key: i.tonic, at: t(i.at), ...(i.cls ? { cls: i.cls } : {}), ...(i.period ? { period: i.period } : {}), src: i.src ?? 'piece', hand: i.hand ?? 'RL' };
}

/** The Repertoire record / exercise prefix. */
export const REP_PREFIX = 'rep:';

/** The tonic pitch class of a piece from its key signature and its last bass note (minor when the lowest final note is
 *  the relative minor's tonic); null with no notes. */
export function tonicOf(p: { fifths: number; notes: readonly { midi: number; start?: number; at?: number; beat?: number }[] }): number | null {
  if (!p.notes.length) return null;
  const major = (((p.fifths * 7) % 12) + 12) % 12;
  const minor = (major + 9) % 12;
  const startOf = (n: { start?: number; at?: number; beat?: number }) => n.start ?? n.at ?? n.beat ?? 0;
  const lastStart = Math.max(...p.notes.map(startOf));
  const finals = p.notes.filter((n) => startOf(n) >= lastStart - 1e-6);
  const low = Math.min(...finals.map((n) => n.midi)) % 12;
  return low === minor ? minor : major;
}
