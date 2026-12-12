// Repertoire: what a piece's log proves (docs/SPEC-REPERTOIRE-READING.md §1, §2.4–§2.7, §2.10, D1, D3, D7). ONE
// definition of "learned" for every course that has pieces; the area rank is the one engine's (progressView →
// axisRank.ts `axisRankStageA`), fed by the sticky records `repPassOf` builds here. Pure.
//
//   • `takeRole(t)`: the one take classifier — first-contact (Reading), prepared (Repertoire), memory, performance. A
//     take has exactly one role; the judge runs once and the role decides where the result goes (§1).
//   • `isColdAt(log, i)`: §2.5 (b) cold = the first take of the piece that local day, ≥ 8 h after its last take.
//   • `runOk(e, level)`: §2.5.1 clean for a learned run, by the piece's level (notes right ≥ 95 / 96 / 97 %, no bar under
//     85 / 90 % from Level 4 when the bar counts are known, 0 stops; wait mode is never in the log).
//   • `learnedU(runs)`: §2.5 the credited u: 2 runs on 2 local days, one of them cold, u = the lower tempo; or one cold
//     run at ≥ 1.2 · u (D11's 120 % margin, both days for the lower tier only).
//   • `repStateOf(plan, ctx)`: the state (learning / learned / kept / refresh), u, the credited tier and its
//     high-water, the learned sections and λ (§2.5 partial), the last clean cold run.
//   • `creditedTier(u, ctx)`: §2.4 L_cred(u) and the tier (clamp(round(·), 0, 8)); null below the lowest floor.
//   • `withRep(plan, ctx)`: the plan with its cached `rep` (the log is the source of truth; the cache keeps the tier
//     high-water past the log's cap and across devices: `mergeRep`).
//   • `repPassOf(...)`: the sticky Repertoire record `{exerciseId: 'rep:' + pieceKey, tier: tierHW, key: tonic, …}`.

import { localDayOf } from '../localDay';
import { dayNumber } from '../mastery/tempoEstimate';
import { COLD_GAP_H, fullRunsOf, MAINT_DAYS, type PlanState, type RepLog } from './coach';
import type { AxisPass } from '../axisRank';

// ---------------------------------------------------------------------------------------------------------------------
// §1 the take classifier

export type TakeRole = 'first-contact' | 'prepared' | 'memory' | 'performance';

/** What the screen knows about a piece take. `fresh`: the passage was never heard, shown in a probe or taken before (a
 *  probe after a listen or a demo is not; absent = not fresh, the conservative default until "Read it first", P5). */
export interface TakeFacts {
  pre?: string | null;
  memory?: string | boolean | null;
  perf?: boolean;
  fresh?: boolean;
}

/** §1: exactly one role per take. */
export function takeRole(t: TakeFacts): TakeRole {
  if (t.memory) return 'memory';
  if (t.perf) return 'performance';
  if (t.pre === 'probe' && t.fresh === true) return 'first-contact';
  return 'prepared';
}

// ---------------------------------------------------------------------------------------------------------------------
// §2.5 the run rule

export { COLD_GAP_H };
/** §2.5.1 notes right for a learned run, by the piece's level (0–3 / 4–5 / 6–8). */
export const RUN_ACC = [0.95, 0.96, 0.97] as const;
/** §2.5.1 the weakest bar's accuracy from Level 4 / Level 6 (when the bar counts are known). */
export const RUN_BAR_ACC = [0, 0.85, 0.9] as const;
/** §2.5 D11: a cold run clean at ≥ this × u counts as both days for the tier of u. */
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
/** §2.5 partial: a piece counts as one exercise from this learned share of its bars. */
export const PARTIAL_MIN = 0.5;

const band = (level: number | null | undefined): 0 | 1 | 2 => (level === null || level === undefined || level < 4 ? 0 : level < 6 ? 1 : 2);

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

/** §2.5.1: a logged take is clean for a learned run at this piece level. `barNotes`: written notes per bar (optional). */
export function runOk(e: RepLog, level: number | null | undefined, barNotes?: Record<number, number>): boolean {
  if (!e.clean || (e.stops ?? 0) > 0 || (e.restarts ?? 0) > 1) return false;
  const b = band(level);
  if (e.acc < RUN_ACC[b]) return false;
  if (b > 0 && barNotes && e.be) for (const [bar, n] of Object.entries(e.be)) {
    const w = barNotes[Number(bar)] ?? 0;
    if (w > 0 && 1 - n / w < RUN_BAR_ACC[b]) return false;
  }
  return true;
}

export interface Run {
  day: string;
  at: string;
  u: number;
  cold: boolean;
}

/** §2.5: the credited u and when it was earned (the later of the two runs), or null. Pure over the qualifying runs. */
export function learnedU(runs: readonly Run[]): { u: number; at: string } | null {
  let best: { u: number; at: string } | null = null;
  const consider = (u: number, at: string) => {
    if (!best || u > best.u + 1e-9 || (Math.abs(u - best.u) <= 1e-9 && at < best.at)) best = { u, at };
  };
  for (let i = 0; i < runs.length; i++) {
    const a = runs[i];
    // D11: one cold run at ≥ 1.2 u counts as both days for u (never for the tier it was played at)
    if (a.cold) consider(a.u / COLD_MARGIN, a.at);
    for (let j = i + 1; j < runs.length; j++) {
      const b = runs[j];
      if (a.day === b.day || !(a.cold || b.cold)) continue;
      consider(Math.min(a.u, b.u), a.at > b.at ? a.at : b.at);
    }
  }
  return best;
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
  /** Written notes per bar (for the "no bar under X %" columns). */
  barNotes?: Record<number, number>;
  /** Today's local day and time (refresh). */
  now?: string;
}

const clampTier = (x: number) => Math.max(0, Math.min(8, Math.round(x)));

/** §2.4: L_cred(u) and its tier; null below the lowest floor or with no level source. */
export function creditedTier(u: number, ctx: Pick<RepCtx, 'level' | 'verified' | 'model'>): { l: number; tier: number } | null {
  if (!(u >= LOWEST_FLOOR - 1e-9)) return null;
  const drop = ctx.model ? ctx.model.dropAt(Math.min(1, u)) : 0;
  if (drop === null) return null;
  const delta = ctx.verified ? 0 : DELTA;
  const base = ctx.level ?? (ctx.model ? ctx.model.levelAtTarget : null);
  if (base === null) return null;
  const l = base - delta - drop;
  return { l, tier: clampTier(l) };
}

// ---------------------------------------------------------------------------------------------------------------------
// The piece's state

export type RepStateKind = 'learning' | 'learned' | 'kept' | 'refresh';

export interface RepCache {
  learned?: { u: number; tier: number; runs: string[]; at: string };
  tierHW?: number;
  sections?: Record<string, { u: number; at: string }>;
  perf?: { at: string; u: number }[];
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
      if (!runOk(e, ctx.level, ctx.barNotes)) continue;
      out.push({ day: localDayOf(e.at), at: e.at, u: e.u ?? e.tempo / target, cold: isColdAt(log, i) });
    }
    return out;
  };
  const whole = runsFor(0, end);
  let full = learnedU(whole);
  // §5 migration: a piece done before this keeps "learned at the target" (u = 1)
  // (SPEC-PRACTICE-LOOP P5: the full runs are derived from the log, fullRunsOf; a learned plan had two by construction —
  //  when the log no longer holds them, its last take dates it)
  if (!full && plan.done) {
    const fr = fullRunsOf(plan);
    // (an empty log — a plan learned before the log was kept — is dated by the plan's own day)
    const at = fr.length ? `${fr[Math.min(1, fr.length - 1)]}T12:00:00.000Z` : (plan.log[plan.log.length - 1]?.at ?? (plan.day ? `${plan.day}T12:00:00.000Z` : undefined));
    if (at) full = { u: 1, at };
  }
  const secs = sectionsOf(plan);
  const learnedSecs: { from: number; to: number; u: number }[] = [];
  if (full) for (const [a, b] of secs) learnedSecs.push({ from: a, to: b, u: full.u });
  else for (const [a, b] of secs) {
    const l = learnedU(runsFor(a, b));
    if (l) learnedSecs.push({ from: a, to: b, u: l.u });
  }
  const bars = end + 1;
  const lambda = full ? 1 : learnedSecs.reduce((s, x) => s + (x.to - x.from + 1), 0) / Math.max(1, bars);
  // the tier the evidence gives now (§2.5 partial: λ ≥ 0.5 at round(L_cred(u) − (1 − λ)))
  let tier: number | null = null;
  let at: string | null = null;
  if (full) {
    const c = creditedTier(full.u, ctx);
    if (c) (tier = c.tier), (at = full.at);
  } else if (learnedSecs.length && lambda >= PARTIAL_MIN) {
    const u = Math.min(...learnedSecs.map((x) => x.u));
    const c = creditedTier(u, ctx);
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
    const c = creditedTier(u, ctx);
    if (c && (tier === null || c.tier > tier)) (tier = c.tier), (at = tm.at);
    full = { u, at: tm.at };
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
  for (let i = 0; i < log.length; i++) if (isColdAt(log, i) && runOk(log[i], ctx.level, ctx.barNotes) && (spanOf(plan, log[i])?.[0] ?? 1) <= 0 && (spanOf(plan, log[i])?.[1] ?? -1) >= end) lastCold = log[i].at;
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
  return { state, u: full?.u ?? null, tier, tierHW, at, sections: learnedSecs, sectionCount: secs.length, lambda, lastCold, R, bestU, hwMeasured, byTeacher };
}

/**
 * §2.5 / §4.2 the performance runs of a piece (the Repertoire promotion round's evidence): every cold take of the whole
 * piece. It passes when it is the performance-run rule: no stop, no restart, clean at the level's bar, at ≥ the piece's
 * credited u (`u`, 1 when unknown). A failing take counts as a failed round only when it was taken AS one (`perf`).
 */
export function performanceRuns(plan: PlanState, ctx: Pick<RepCtx, 'level' | 'barNotes'>, u: number | null): { at: string; pass: boolean }[] {
  const log = plan.log ?? [];
  const end = lastBarOf(plan);
  const target = plan.target || 1;
  const out: { at: string; pass: boolean }[] = [];
  for (let i = 0; i < log.length; i++) {
    const e = log[i];
    const sp = spanOf(plan, e);
    if (!sp || sp[0] > 0 || sp[1] < end || !isColdAt(log, i)) continue;
    const pass = runOk(e, ctx.level, ctx.barNotes) && (e.restarts ?? 0) === 0 && (e.u ?? e.tempo / target) >= (u ?? 1) - 1e-9;
    if (pass || e.perf) out.push({ at: e.at, pass });
  }
  return out;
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
    if (!keep) rep.learned = { u: Math.round(r.u * 1000) / 1000, tier: r.tier, runs: [], at: r.at };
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
