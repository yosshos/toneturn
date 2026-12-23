// The piece coach on the Balanced Piece Spiral (piece/bps.ts; owner 2026-12-08). A plan with `bps` is scheduled by it: the
// coach becomes a candidate builder and an evidence adapter (balanced-piece-practice.md §3). This file maps between the
// plan (chunks, tasks, takes) and the scheduler (units, joins, zoom-outs, per-bar evidence):
//   - adoptBalanced: a plan opened on this device (new, or one the classic coach was running) gets its scheduler state —
//     the units are its base chunks, the bars seeded from the chunks' best tempos (isolated ×ρ, joins as played), its stored
//     takes replayed day by day, and the trouble memory. Nothing else in the plan changes (no id changes);
//   - balancedTask: what to play next (a pure peek: the scheduler runs on a copy; recordRep asks it again, the same answer);
//   - balancedRep: one take's evidence, per bar (the take's wrong notes per bar), into the scheduler; the chunks' best tempos
//     follow for the screens that read them;
//   - balancedDay: a new day (forgetting, the session's caps, the learner's pace);
//   - balancedFree / balancedSkipFree / balancedDefer: the untimed pass, its skip, and "after one run";
//   - balancedGate: what opens the next part or raises the run tempo (the take screen's one condition line, 2026-12-09).
// A learned (done) piece is the loop's review state (SPEC-PRACTICE-LOOP P5): its spaced review run is scheduled by `maint`
// and its evidence lands here (balancedReview). A backward-chaining plan runs on the same scheduler over the piece mirrored
// (BpsState.rev, SPEC-PRACTICE-LOOP P5): every bar crossing this file's boundary is mapped (mir / mspan), nothing else
// differs.

import type { Piece } from './score';
import { ornamentBars } from './ornTake';
import { canonOf } from '../practice/material';
import { windowParts, windowsOf } from './pieceDifficulty';
import { Bps, bpsStopBreak, BPS_TUNED, CANON_V, canonFor, WHOLE, cloneBps, newBpsState, reviveBps, writtenBar, type BpsGate, type BpsOutcome, type BpsState, type BpsTake, type BpsWhy } from './bps';
import { dayNumber, decayEst, EST_DEFAULT, gradeOf, observeEst } from '../mastery/tempoEstimate';
import { qualifies, sessionsOf } from '../measure/sessionsAdapter';
import { brokenIn, floorOf, LEGACY_CHUNK_KEYS, LEGACY_PLAN_KEYS, openBreaks, repClean, repVerdict, reviewDue, withFloors, type Chunk, type CoachEvent, type LegacyPlanFields, type PlanState, type RepResult, type Task } from './coach';
import { ownResolve, type OwnPlan } from '../challenge';
import { roleOfWhy, stateOfWhy, type LoopDecision, type LoopState } from '../practice/loop';
import { pieceSlowStartBpm } from '../tempo/start';

/** A session's length when the screen does not say (seconds): the visit and spot caps are shares of it. */
export const BALANCED_SESSION_SEC = 25 * 60;

const bases = (s: PlanState): Chunk[] => s.order.map((id) => s.chunks.find((c) => c.id === id)!).filter(Boolean).sort((a, b) => a.from - b.from);
const engineOf = (st: BpsState) => Bps.of(st, BPS_TUNED);
// ---- backward chaining (BpsState.rev): the scheduler's bars are the piece mirrored; these map a bar, a span, a per-bar
//      record and a per-bar array between the piece (the plan, the tasks, the screens) and the scheduler — both ways (an
//      involution). On a state without `rev` every one of them is the identity.
const mir = (st: Pick<BpsState, 'rev' | 'nBars'>, b: number): number => (st.rev ? st.nBars - 1 - b : b);
const mspan = (st: Pick<BpsState, 'rev' | 'nBars'>, a: number, b: number): [number, number] => (st.rev ? [st.nBars - 1 - b, st.nBars - 1 - a] : [a, b]);
const mrec = (st: Pick<BpsState, 'rev' | 'nBars'>, r: Record<number, number>): Record<number, number> => (st.rev ? Object.fromEntries(Object.entries(r).map(([k, v]) => [st.nBars - 1 - Number(k), v])) : r);
const marr = <T,>(st: Pick<BpsState, 'rev'>, a: T[]): T[] => (st.rev ? [...a].reverse() : a);
/** The scheduler's unit i is the plan's base chunk at this index (bar order). */
const unitBase = (st: Pick<BpsState, 'rev' | 'units'>, i: number): number => (st.rev ? st.units.length - 1 - i : i);
/** A scheduler take in the piece's bars (its span and its zoom-out's centre). */
function takeOut(st: Pick<BpsState, 'rev' | 'nBars'>, t: BpsTake): BpsTake {
  if (!st.rev) return t;
  const [from, to] = mspan(st, t.from, t.to);
  return { ...t, from, to, ...(t.around ? { around: mspan(st, t.around[0], t.around[1]) } : {}) };
}
/** The material map in the scheduler's bars (a mirrored piece: each bar's first copy in the mirrored order). */
function canonIn(p: Piece, rev: boolean): number[] {
  const c = canonOf(p);
  if (!rev) return c;
  const N = c.length - 1;
  const first = new Map<number, number>();
  return c.map((_, x) => {
    const k = c[N - x];
    if (!first.has(k)) first.set(k, x);
    return first.get(k)!;
  });
}
/** Section starts in the scheduler's bars (a mirrored section starts where the piece's one ends). */
function sectionsIn(secs: readonly number[], nBars: number, rev: boolean): number[] {
  if (!rev) return [...secs];
  const out = [0, ...secs.filter((x) => x > 0 && x < nBars).map((x) => nBars - x)];
  return [...new Set(out)].sort((a, b) => a - b);
}
/** The challenge's material windows in the scheduler's bars. */
function chalWinIn(st: Pick<BpsState, 'rev' | 'nBars'>, ws: [number, number, number, number][]): [number, number, number, number][] {
  if (!st.rev) return ws;
  return ws.map(([a, b, n, f]) => [...mspan(st, a, b), n, f] as [number, number, number, number]).reverse();
}
/** The take screen's condition line in the piece's bars. */
function gateOut(st: Pick<BpsState, 'rev' | 'nBars'>, g: BpsGate): BpsGate {
  if (!st.rev) return g;
  switch (g.k) {
    case 'bar':
      return { ...g, bar: mir(st, g.bar) };
    case 'level': {
      const [from, to] = mspan(st, g.from, g.to);
      return { ...g, from, to };
    }
    case 'earn': {
      const [from, to] = mspan(st, g.from, g.to);
      return { ...g, from, to, bar: g.bar === null ? null : mir(st, g.bar) };
    }
    case 'chalRun': {
      const [from, to] = mspan(st, g.from ?? 0, g.to);
      return { ...g, from, to };
    }
    default:
      return g;
  }
}
/** Per-bar written notes and beats (the plan's own copy, for a take that came without its per-bar counts). */
interface BarInfo {
  notes: number[];
  beats: number[];
}
type Stored = BpsState & Partial<BarInfo>;

/** The piece's 4-bar windows (hop 2) for the challenge's material jump (SPEC-PRACTICE-LOOP §3.6.3): per window its first and
 *  last bar, its onsets a beat (both hands merged, chords once) and its tempo-free points (pieceDifficulty windowParts —
 *  shape, read, poly, voice, hands — at full weight). */
export function chalWindows(p: Piece, target: number): [number, number, number, number][] {
  const ws = windowsOf(p, target);
  return ws.map((w) => {
    let beats = 0;
    for (let b = w.from; b <= w.to; b++) beats += p.bars[b]?.beats ?? 4;
    const on = new Set(p.notes.filter((n) => n.bar >= w.from && n.bar <= w.to).map((n) => Math.round(n.start * 48))).size;
    const parts = windowParts(w);
    const free = Object.values(parts).reduce((a, x) => a + x, 0);
    return [w.from, w.to, Math.round((on / Math.max(1, beats)) * 1000) / 1000, Math.round(free * 10) / 10] as [number, number, number, number];
  });
}

/** The scheduler state of a plan, or null when the classic coach runs it (done, or not adopted). Backward chaining runs on
 *  it too (BpsState.rev). */
export const isBalanced = (s: PlanState): boolean => !!s.bps && !s.done;

/** A plan (or one of its chunks) still carrying a field of the classic coach (SPEC-PRACTICE-LOOP §7, deleted in P5). */
export const hasClassic = (s: PlanState): boolean => {
  const x = s as PlanState & LegacyPlanFields;
  return LEGACY_PLAN_KEYS.some((k) => x[k] !== undefined) || s.chunks.some((c) => LEGACY_CHUNK_KEYS.some((k) => k in c));
};
/**
 * The plan without the classic coach's fields (SPEC-PRACTICE-LOOP P5, the migration on read). The one thing they held
 * that the loop still needs is logged where it belongs: a stored full-run day (`fullRuns`) marks its run in the log
 * (RepLog.full — the last clean whole-piece take at the target of that day, or of the day before or after: the plan's
 * day is local, the log's UTC), so fullRunsOf derives it; the trouble memory is read by adoptBalanced before this (a
 * fresh adoption's estimates), then derived from the log (coach.troubleOf). History is otherwise untouched. Pure.
 */
export function dropClassic(s: PlanState): PlanState {
  const x = s as PlanState & LegacyPlanFields;
  const out = { ...s } as PlanState & LegacyPlanFields;
  for (const k of LEGACY_PLAN_KEYS) delete out[k];
  out.chunks = s.chunks.map((c) => {
    if (!LEGACY_CHUNK_KEYS.some((k) => k in c)) return c;
    const y = { ...c } as Chunk & Record<string, unknown>;
    for (const k of LEGACY_CHUNK_KEYS) delete y[k];
    return y;
  });
  const days = (x.fullRuns ?? []).filter((d) => !s.log.some((l) => l.full === d));
  if (days.length) {
    const end = Math.max(...s.chunks.filter((c) => c.kind === 'chunk' || c.kind === 'spot').map((c) => c.to));
    const log = [...s.log];
    const shift = (d: string, n: number) => {
      const t = Date.parse(`${d}T00:00:00Z`);
      return Number.isFinite(t) ? new Date(t + n * 86_400_000).toISOString().slice(0, 10) : d;
    };
    for (const d of days) {
      const near = [d, shift(d, -1), shift(d, 1)];
      for (let i = log.length - 1; i >= 0; i--) {
        const l = log[i];
        const from = l.from ?? s.chunks.find((c) => c.id === l.chunk)?.from;
        const to = l.to ?? s.chunks.find((c) => c.id === l.chunk)?.to;
        if (l.full || !l.clean || l.chal || l.own || from !== 0 || to !== end || l.tempo < s.target || !near.includes(l.at.slice(0, 10))) continue;
        log[i] = { ...l, full: d };
        break;
      }
    }
    out.log = log;
  }
  return out;
}

/**
 * Give a plan its scheduler (a no-op for a plan that has one; backward chaining: the piece mirrored). `item`: the learner-rate
 * element prefix (e.g. `piece:<id>`).
 */
export function adoptBalanced(s0: PlanState, p: Piece, item = 'piece'): PlanState {
  return withOrnBars(adoptBalanced0(s0, p, item), p);
}
/** Owner 2026-12-13 (ornaments: two marks): the scheduler knows the bars holding an ornament sign (its add-ornaments step,
 *  bps.ts BpsState.orn); the record of the ornaments played clean is kept. Idempotent. */
function withOrnBars(s: PlanState, p: Piece): PlanState {
  if (!s.bps) return s;
  const st = s.bps;
  const bars = [...new Set(ornamentBars(p).filter((b) => b < st.nBars).map((b) => mir(st, b)))].sort((a, b) => a - b);
  const had = st.orn;
  if (!bars.length && !had) return s;
  if (had && had.bars.length === bars.length && had.bars.every((b, i) => b === bars[i])) return s;
  return { ...s, bps: { ...st, orn: { ...(had ?? { at: {} }), bars } } };
}
function adoptBalanced0(s0: PlanState, p: Piece, item = 'piece'): PlanState {
  // the classic coach's trouble memory of a plan stored before the loop (read once below, by a fresh adoption)
  const legacyTrouble = (s0 as PlanState & LegacyPlanFields).trouble;
  // the musical floor per bar (owner 2026-12-09): added on read to a plan stored without it, and the scheduler's copy
  let s = withFloors(s0, p);
  // a teacher's "no challenges" for this piece (SPEC-PRACTICE-LOOP §3.6.8, Q12) travels with the plan into the scheduler
  if (s.bps && !!s.bps.noChal !== !!s.noChal) s = { ...s, bps: { ...s.bps, noChal: !!s.noChal } };
  // SPEC-PRACTICE-LOOP P5 (§7, no two layers): a stored plan on the scheduler drops the classic coach's session fields it
  // may still carry (a warm-up queue, the trouble queue and memory, a loop, a burst, a focus, the spot, the step counters)
  if (s.bps && hasClassic(s)) s = dropClassic(s);
  // a plan born with the default learner-rate element takes the screen's (its first open)
  if (s.bps && item !== 'piece' && s.bps.rateItem === 'piece') s = { ...s, bps: { ...s.bps, rateItem: item } };
  if (s.bps) {
    const old0 = reviveBps(s.bps);
    const fl = s.barFloor ? marr(old0, [...s.barFloor]) : null;
    const old = fl && (!old0.floor || old0.floor.length !== fl.length || old0.floor.some((x, b) => x !== fl[b])) ? { ...old0, floor: fl } : old0;
    const bps0 = canonMigrate(old, p);
    // the challenge's material windows (SPEC-PRACTICE-LOOP §3.6.3), derived from the piece once
    const bps = bps0.chalWin ? bps0 : { ...bps0, chalWin: chalWindows(p, s.target) };
    // the units that opened with it are open on the screens too
    return bps === old0 ? (s === s0 ? s : { ...s, bps }) : bps === old ? { ...s, bps } : syncChunks({ ...s, bps, chunks: s.chunks.map((c) => ({ ...c })) });
  }
  // (a learned piece is adopted too — its review runs are evidence in the one scheduler state, SPEC-PRACTICE-LOOP P5; a
  //  backward-chaining plan too, over the piece mirrored: its opening order runs from the last unit — BpsState.rev)
  const base = bases(s);
  if (!base.length) return s;
  const rev = !!s.backward;
  const nBars = Math.max(...base.map((c) => c.to)) + 1;
  const m = { rev, nBars };
  const units = marr(m, base.map((c) => {
    const [from, to] = mspan(m, c.from, c.to);
    return { from, to };
  }));
  const st = newBpsState(units, sectionsIn(s.sections ?? [0], nBars, rev), s.target, BPS_TUNED, item, canonIn(p, rev), s.entry) as Stored;
  if (rev) st.rev = true;
  if (s.barFloor) st.floor = marr(st, [...s.barFloor]);
  if (s.noChal) st.noChal = true;
  // written bars (owner 2026-12-09): every piece of evidence lands on the written bar's first copy (a piece bar b: its
  // scheduler bar first)
  const cb = (b: number) => st.canon?.[mir(st, b)] ?? mir(st, b);
  st.notes = marr(st, Array.from({ length: nBars }, (_, b) => p.notes.filter((n) => n.bar === b).length));
  st.beats = marr(st, Array.from({ length: nBars }, (_, b) => p.bars[b]?.beats ?? 4));
  st.chalWin = chalWinIn(st, chalWindows(p, s.target));
  // opened: the base chunks the classic coach opened (in its order: from the end when backward)
  const lastOpen = rev ? base.reduce((a, c, i) => (c.status !== 'locked' ? Math.min(a, i) : a), base.length - 1) : base.reduce((a, c, i) => (c.status !== 'locked' ? i : a), 0);
  st.opened = Math.max(1, rev ? base.length - lastOpen : lastOpen + 1);
  const T = s.target;
  const rho = BPS_TUNED.rho0;
  // the day the seeded bests are dated (the first stored take's, else the plan's day)
  const firstDay = s.log.length ? dayNumber(s.log[0].at) : NaN;
  const planDay = dayNumber(s.day);
  const day0 = Number.isFinite(firstDay) ? firstDay : Number.isFinite(planDay) ? planDay : 0;
  st.day = day0;
  // the chunks' best tempos: isolated chunks count ×ρ, joins and seams as played (in context)
  let seeded = false;
  for (const c of s.chunks) {
    if (!(c.best > 0)) continue;
    const ctx = c.kind === 'join' || c.kind === 'seam' || c.to - c.from + 1 > 4;
    const u = Math.log(c.best / T) + (ctx ? 0 : Math.log(rho));
    for (let b = c.from; b <= c.to && b < nBars; b++) {
      const e = st.est[cb(b)];
      if (e.t < 0) {
        e.mu = u;
        e.v = 0.1 ** 2;
        e.t = day0;
      } else e.mu = Math.max(e.mu, u);
      seeded = true;
    }
  }
  // the stored takes, day by day (a burst at the target is a taste of it, never evidence)
  let day = day0;
  const byId = new Map(s.chunks.map((c) => [c.id, c] as const));
  const segs = engineOf(st).segs;
  for (const x of s.log) {
    const c = byId.get(x.chunk);
    if (!c || x.tempo >= T * 0.97) continue;
    const d = dayNumber(x.at);
    if (Number.isFinite(d) && d !== day) {
      for (const e of st.est) if (e.t >= 0) decayEst(e, d, EST_DEFAULT);
      day = d;
      st.day = d;
    }
    const ctx = c.kind === 'join' || c.kind === 'seam' || c.to - c.from + 1 > 4;
    const ueff = Math.log(x.tempo / T) + (ctx ? 0 : Math.log(rho));
    const notes = (b: number) => st.notes![mir(st, b)] || 1;
    // one observation per written bar a take covered (both passes of a bar in one take: their notes summed)
    const seen = new Map<number, { n: number; e: number }>();
    const add = (b: number, acc: number) => {
      const k = cb(b);
      const r = seen.get(k) ?? { n: 0, e: 0 };
      r.n += notes(b);
      r.e += (1 - acc) * notes(b);
      seen.set(k, r);
    };
    if (x.be) for (let b = c.from; b <= c.to; b++) add(b, 1 - (x.be[b] ?? 0) / notes(b));
    else if (x.clean) for (let b = c.from; b <= c.to; b++) add(b, 1);
    else if (x.bar !== null && x.bar !== undefined && x.bar >= c.from && x.bar <= c.to) add(x.bar, Math.min(x.acc, 0.8));
    else for (let b = c.from; b <= c.to; b++) add(b, x.acc);
    for (const [b, r] of seen) {
      const e = st.est[b];
      if (!e) continue;
      if (e.t < 0) e.t = st.day;
      observeEst(e, ueff, gradeOf(r.n ? 1 - r.e / r.n : 1), st.day, { ...EST_DEFAULT, w: BPS_TUNED.w, qTake: BPS_TUNED.qTake });
      seeded = true;
    }
    // the segments it touched were played that day
    if (Number.isFinite(d)) {
      const [cf, ct] = mspan(st, c.from, c.to);
      for (const sg of segs) if (sg.to >= cf && sg.from <= ct) {
        st.segLastDay[sg.id] = d;
        const ds = st.segDays[sg.id] ?? [];
        if (!ds.includes(d)) st.segDays[sg.id] = [...ds, d].slice(-30);
      }
    }
  }
  // the trouble memory: a bar that kept failing sits a little lower (its fails beyond its clean passes since; both passes
  // of a written bar: the worse one, once)
  const trouble = new Map<number, number>();
  for (const [k, t] of Object.entries(legacyTrouble ?? {})) trouble.set(cb(Number(k)), Math.max(trouble.get(cb(Number(k))) ?? 0, Math.min(3, t.fails - t.clean)));
  for (const [b, net] of trouble) {
    const e = st.est[b];
    if (!e || e.t < 0) continue;
    if (net > 0) e.mu -= 0.03 * net;
  }
  st.takeNo = s.log.length;
  if (!seeded) st.takeNo = 0;
  st.sess = { ...st.sess, budget: BALANCED_SESSION_SEC };
  // the classic coach's moves are left behind (the fixed warm-up, the spot machine, the focus)
  // (and the trouble memory, read once above into the estimates: on the scheduler it is derived from the log)
  const out: PlanState = dropClassic({ ...s, bps: st });
  // the first day: the session opens (the scheduler's startSession: forgetting since the last take; later passes of the
  // open bars open with them)
  const eng = engineOf(cloneBps(st) as Stored);
  eng.startSession(Number.isFinite(planDay) ? Math.max(planDay, st.day) : st.day, BALANCED_SESSION_SEC);
  out.bps = eng.st;
  return syncChunks(out);
}

/**
 * A stored scheduler state onto the one material map (SPEC-PRACTICE-LOOP §5.3; owner 2026-12-09, the Minuet: the coach
 * "opened new bars" that were the 2nd pass of bars he knew; 2026-12-10, In May: 20 of 32 bars are literal copies with no
 * repeat sign). Migrated on read, once per map version (BpsState.canonV), never by rewriting its history:
 *   - the map is practice/material.ts canonOf (identical notes), replacing the repeat-sign map (repeats.ts firstCopies);
 *   - estimates pool conservatively per class: the lowest μ of the bars that had their own evidence, the widest spread,
 *     the latest day — nothing is asked faster and nothing opens because of the load;
 *   - the kept needs (barNeed): per class the lowest (a need never rises);
 *   - a copy segment named in carried / parkedTomorrow / segDays / segLastDay is its canonical segments';
 *   - the session's planned takes (visit, queue) are planned again; the open part runs on through copies of open material.
 * Pure and idempotent: returns the same state when nothing changes.
 */
export function canonMigrate(st0: BpsState, p: Piece): BpsState {
  // the whole open part's run ladder stored under its bar range (before SPEC-PRACTICE-LOOP §3.5) is the whole ladder `W`
  const end0 = st0.units[st0.opened - 1]?.to;
  const ranged = st0.sess.ladder?.[`0-${end0}`];
  const relad = !!ranged && !st0.sess.ladder?.[WHOLE];
  const fresh = (st0.canonV ?? 1) < CANON_V || relad;
  const st = fresh ? cloneBps(st0) : st0;
  if (relad) {
    const lad = { ...st.sess.ladder };
    delete lad[`0-${end0}`];
    lad[WHOLE] = { ...ranged!, earn: ranged!.streak, to: end0 };
    st.sess = { ...st.sess, ladder: lad };
  }
  if ((st0.canonV ?? 1) < CANON_V) {
    const n = st.nBars;
    const oldC = (b: number) => st0.canon?.[b] ?? b;
    const fit = canonIn(p, !!st0.rev);
    // (a score that no longer fits the stored bars keeps its stored map)
    const canon = fit.length === n ? canonFor(fit, n) : st0.canon;
    const newC = (b: number) => canon?.[b] ?? b;
    if (canon) st.canon = canon;
    else delete st.canon;
    st.canonV = CANON_V;
    // the estimates: per class, its bars that held their own evidence (old canonical bars that were played)
    const cls = new Map<number, number[]>();
    for (let b = 0; b < n; b++) if (oldC(b) === b && st0.est[b] && st0.est[b].t >= 0) cls.set(newC(b), [...(cls.get(newC(b)) ?? []), b]);
    for (const [k, ms] of cls) {
      if (ms.length === 1 && ms[0] === k) continue;
      const lo = ms.reduce((a, b) => (st0.est[b].mu < st0.est[a].mu ? b : a), ms[0]);
      st.est[k] = { ...st0.est[lo], v: Math.max(...ms.map((b) => st0.est[b].v)), t: Math.max(...ms.map((b) => st0.est[b].t)), S: Math.min(...ms.map((b) => st0.est[b].S)) };
    }
    if (st0.barNeed) {
      const need: Record<number, number> = {};
      for (const [b, v] of Object.entries(st0.barNeed)) {
        const k = newC(oldC(Number(b)));
        need[k] = Math.min(need[k] ?? Infinity, v);
      }
      st.barNeed = need;
    }
    st.sess = { ...st.sess, visit: null, queue: [] };
    delete st.sess.vMin;
    // the segments: a copy's lists are its canonical segments'
    const eng = engineOf(st);
    const canonSegs = (id: string): string[] => {
      const sg = eng.segs.find((x) => x.id === id);
      if (!sg || !sg.copy) return [id];
      const out: string[] = [];
      for (let b = sg.from; b <= sg.to; b++) {
        const w = eng.c(b);
        const u = eng.segs.find((x) => x.kind === 'unit' && !x.copy && x.from <= w && w <= x.to);
        if (u && !out.includes(u.id)) out.push(u.id);
      }
      return out;
    };
    const remap = (ids: string[]) => [...new Set(ids.flatMap(canonSegs))];
    st.carried = remap(st.carried);
    st.parkedTomorrow = remap(st.parkedTomorrow);
    const days: Record<string, number[]> = {};
    for (const [id, ds] of Object.entries(st.segDays)) for (const to of canonSegs(id)) days[to] = [...new Set([...(days[to] ?? []), ...ds])].sort((a, b) => a - b).slice(-30);
    st.segDays = days;
    const last: Record<string, number> = {};
    for (const [id, d] of Object.entries(st.segLastDay)) for (const to of canonSegs(id)) last[to] = Math.max(last[to] ?? -Infinity, d);
    st.segLastDay = last;
  }
  // the open part runs on through copies of open material (idempotent; nothing new to learn there)
  const before = st.opened;
  const probe = fresh ? st : cloneBps(st);
  engineOf(probe).syncRepeats();
  if (!fresh && probe.opened === before) return st0;
  // a run queued for the old open part is planned again over the new one
  if (probe.opened !== before) probe.sess = { ...probe.sess, queue: [] };
  return probe;
}

/** The take's duration estimate (seconds): its beats at the tempo plus a breath (untimed: about ♩45). */
function durOf(st: Stored, from: number, to: number, bpm: number | null): number {
  let beats = 0;
  for (let b = from; b <= to; b++) beats += st.beats?.[b] ?? 4;
  return (beats * 60) / (bpm ?? 45) + 6;
}

/** The chunk a scheduler take (`t`; `out`: the same take in the piece's bars) is shown as: a unit's base chunk, a join's
 *  seam, a zoom-out's block (made when missing). */
function chunkFor(s: PlanState, t: BpsTake, out: BpsTake): { id: string; kind: Task['kind'] } {
  // (the bars that broke: a part of a unit, or over its edge, with a record of their own)
  if (t.fix) return { id: `j${out.from}-${out.to}`, kind: 'trouble' };
  const base = bases(s);
  const st = s.bps!;
  if (!t.zoom && t.seg.startsWith('U')) {
    const c = base[unitBase(st, Number(t.seg.slice(1)))];
    if (c) return { id: c.id, kind: c.kind === 'spot' ? 'spot' : 'chunk' };
  }
  if (!t.zoom && t.seg.startsWith('J')) {
    const i = Number(t.seg.slice(1));
    const [x, y] = st.rev ? [unitBase(st, i + 1), unitBase(st, i)] : [i, i + 1];
    const a = base[x];
    const b = base[y];
    if (a && b) return { id: `s${a.id}-${b.id}`, kind: 'seam' };
  }
  return { id: `j${out.from}-${out.to}`, kind: 'join' };
}
/** Make sure the chunk a task names exists (a seam or a zoom-out block the plan has not had yet). */
function ensureChunk(s: PlanState, id: string, kind: Task['kind'], from: number, to: number, tempo: number) {
  if (s.chunks.some((c) => c.id === id)) return;
  const k = kind === 'seam' ? 'seam' : 'join';
  s.chunks.push({ id, kind: k, from, to, tempo, status: 'open', best: 0 });
}

/**
 * SPEC-PRACTICE-LOOP §5.3: the bars a take plays are all a copy of earlier material (a repeat's later pass, a written-out
 * copy): the originals (`from-to`, contiguous), the first time this session only — the reason line names them once
 * ("(same as bars 17–18)"). Null otherwise.
 */
export function copyOfSpan(st: Pick<BpsState, 'canon' | 'sess'>, from: number, to: number): [number, number] | null {
  // (in the scheduler's bars: taskOf maps a mirrored state's in and out)
  const cn = st.canon;
  if (!cn) return null;
  for (let b = from; b <= to; b++) if (cn[b] === undefined || cn[b] === b) return null;
  // the first earlier passage with the same material bar by bar (In May: bars 9–12 are bars 1–4, whose own bars 3–4 are
  // bars 1–2 again — one canonical class per bar, so the bars are compared class by class)
  const n = to - from;
  for (let a = 0; a + n < from; a++) {
    let same = true;
    for (let k = 0; k <= n && same; k++) same = (cn[a + k] ?? a + k) === cn[from + k];
    if (!same) continue;
    return st.sess.copyNoted?.includes(`${a}-${a + n}`) ? null : [a, a + n];
  }
  return null;
}

function taskOf(s: PlanState, t0: BpsTake): Task {
  const st = s.bps!;
  const t = takeOut(st, t0);
  const c = chunkFor(s, t0, t);
  const tempo = t.bpm ?? pieceSlowStartBpm(s.target, floorOf(s, t));
  const ce = copyOfSpan(st, t0.from, t0.to);
  const copy = ce ? mspan(st, ce[0], ce[1]) : null;
  const bps = { seg: t.seg, why: (t.why ?? 'weakest') as BpsWhy, zoom: t.zoom, ctx: t.ctx, ...(t.around ? { around: t.around } : {}), ...(t.chal ? { chal: { base: t.chal.base, ...(t.chal.follow ? { follow: t.chal.follow } : {}) } } : {}), ...(copy ? { copyOf: copy } : {}), ...(t.warmTo ? { warmTo: t.warmTo } : {}), ...(t.ownFrom ? { ownFrom: t.ownFrom } : {}), ...(t.orn ? { orn: true as const } : {}), ...(t.fix ? { fix: true as const } : {}), ...(t.big ? { big: true as const } : {}) };
  if (t.bpm === null) return { chunk: c.id, kind: 'trouble', from: t.from, to: t.to, tempo, spot: 'free', bps };
  return { chunk: c.id, kind: c.kind, from: t.from, to: t.to, tempo, bps };
}

const remaining = (st: BpsState) => Math.max(0, st.sess.budget - st.sess.elapsed);

/**
 * SPEC-PRACTICE-LOOP §3.7: the task at the learner's own tempo — `steps` metronome marks above (+) or below (−) the
 * scheduler's ask (the one resolver, ../challenge.ts ownResolve), capped at 120 % of the piece's target. Only a plain
 * timed take of a balanced plan (never an untimed pass, a review run, a challenge or its follow-up);
 * while the session's first visit (the cold take) is due the scheduler's tempo is used (`plan.kind` 'measure'). Pure.
 */
export function pieceOwnTask(s: PlanState, task: Task, steps: number): { task: Task; plan: OwnPlan } {
  const plain = !!s.bps && !!task.bps && task.spot !== 'free' && !task.bps?.chal && task.kind !== 'review';
  const hold = task.spot === 'free' ? ('untimed' as const) : task.bps?.chal ? ('challenge' as const) : ('review' as const);
  const plan = ownResolve({ coach: task.tempo, steps, target: s.target, plain, measuring: !!s.bps && !s.bps.sess.firstVisitDone, hold });
  if (!s.bps || !task.bps || (plan.kind !== 'fast' && plan.kind !== 'slow')) return { task, plan };
  const [ef, et] = mspan(s.bps, task.from, task.to);
  const ep = plan.kind === 'fast' ? engineOf(cloneBps(s.bps)).ownEp({ from: ef, to: et, bpm: task.tempo, ctx: task.bps.ctx, zoom: task.bps.zoom, seg: task.bps.seg }, plan.bpm) : undefined;
  return { task: { ...task, tempo: plan.bpm, bps: { ...task.bps, own: { kind: plan.kind, ask: task.tempo, ...(ep ? { ep } : {}) } } }, plan };
}

/** What to play next on a balanced plan (pure: the scheduler runs on a copy). */
export function balancedTask(s: PlanState): Task {
  const eng = engineOf(cloneBps(s.bps!));
  const t = taskOf(s, eng.next(remaining(eng.st)));
  // SPEC-PRACTICE-LOOP P6: the branch of §1.4 that decided it (a label)
  return { ...t, bps: { ...t.bps!, branch: eng.branch } };
}

/** SPEC-PRACTICE-LOOP §1.2: the state a piece's session is in — a pure function of the stored plan and its queue (never a
 *  stored field): a learned piece is in review on its spaced day and done between; a plan on the scheduler is the state of
 *  its next take; a backward-chaining plan (the classic coach) is the even climb. */
export function loopStateOf(s: PlanState): LoopState {
  if (s.done) return reviewDue(s, s.day) ? 'review' : 'done';
  if (!isBalanced(s)) return 'even';
  return pieceDecision(balancedTask(s), s).state;
}

/**
 * SPEC-PRACTICE-LOOP P6 (§1.2, §2.2): a piece task named in the loop's words — the state it puts the session in, the take's
 * role, the branch that decided it, the bars and the tempo. A learned piece's review run is the review state; a task off
 * the scheduler (backward chaining) is the even climb. Pure; labels only.
 */
export function pieceDecision(task: Task, s?: Pick<PlanState, 'chunks'>): LoopDecision {
  const b = task.bps;
  const untimed = task.spot === 'free';
  const zoom = !!b?.zoom;
  const whole = zoom && task.from === 0 && !!s && task.to === Math.max(...s.chunks.map((c) => c.to));
  const why = b?.chal ? 'challenge' : b?.why;
  return {
    state: task.kind === 'review' ? 'review' : stateOfWhy(why, { untimed, zoom, join: task.kind === 'seam' }),
    role: roleOfWhy(why, { untimed, zoom, whole }),
    branch: b?.branch ?? (task.kind === 'review' ? 'N6' : 'N5'),
    span: [task.from, task.to],
    bpm: untimed ? null : task.tempo,
  };
}

/** The take's per-bar outcome (the take's own per-bar counts; else its worst bar carries the wrong notes). */
function outcomeOf(st: Stored, task: Task, res: RepResult, clean: boolean, dur: number): BpsOutcome {
  let barNotes = res.barNotes;
  let barErrors = res.barErrors;
  if (!barNotes || !barErrors) {
    barNotes = {};
    barErrors = {};
    let n = 0;
    for (let b = task.from; b <= task.to; b++) {
      barNotes[b] = st.notes?.[mir(st, b)] ?? 4;
      n += barNotes[b];
    }
    const wrong = Math.round((1 - res.acc) * n);
    if (wrong > 0) {
      const wb = res.errorBar ?? null;
      if (wb !== null && wb >= task.from && wb <= task.to) barErrors[wb] = Math.min(barNotes[wb], wrong);
      else for (let b = task.from; b <= task.to; b++) barErrors[b] = Math.round((1 - res.acc) * barNotes[b]);
    }
  }
  // (in the scheduler's bars)
  return { barErrors: mrec(st, barErrors), barNotes: mrec(st, barNotes), acc: res.acc, clean, dur, timingOk: res.timingOk, ...(res.part ? { part: true as const } : {}), ...(task.bps?.orn ? { ornTried: !!res.orn?.some((g) => g.mark !== 'skip') } : {}), ...(res.q !== undefined ? { q: res.q } : {}), ...(res.stopped ? { stopped: true } : {}), ...(res.stopBars?.length ? { stopBars: res.stopBars.map((b) => mir(st, b)) } : {}), ...(res.mic ? { mic: true } : {}), ...(res.notesOnly ? { notesOnly: true } : {}), ...(!clean && (res.verdict ?? repVerdict(res)) === 'almost' ? { almost: true } : {}) };
}

/** The chunks follow the scheduler: opened units are open; a unit's working tempo shows its estimate (the screens read it). */
function syncChunks(s: PlanState): PlanState {
  const st = s.bps!;
  const base = bases(s);
  const eng = engineOf(st);
  base.forEach((c, j) => {
    const i = unitBase(st, j);
    if (i < st.opened && c.status === 'locked') c.status = 'open';
    if (i < st.opened && c.status !== 'done') {
      let mu = Infinity;
      for (let b = c.from; b <= c.to; b++) mu = Math.min(mu, eng.E(mir(st, b)).mu);
      c.tempo = Math.max(floorOf(s, c), Math.min(s.target, Math.round(s.target * Math.exp(mu - Math.log(eng.rho)))));
    }
  });
  return s;
}

/** F1 (owner 2026-12-12): the next take is a run (`nx0`, scheduler bars; `nt` the task) more than 10 % slower than the
 *  passage just played clean — the passage, the bars that set the run's tempo (Bps.runWeak, piece bars) and whether the run
 *  is the whole piece, for the switch line; else nothing (the plain "Now a run" line; a warm-up run says so itself). */
function switchWhy(s: PlanState, st: Stored, eng: Bps, task: Task, clean: boolean, nx0: BpsTake, nt: Task): { prev?: { from: number; to: number; tempo: number }; weak?: [number, number]; whole?: boolean } {
  if (!clean || task.spot === 'free' || task.bps?.zoom || task.bps?.chal || task.kind === 'review' || nx0.bpm === null || nx0.warmTo || nt.tempo >= 0.9 * task.tempo) return {};
  const w = eng.runWeak(nx0.from, nx0.to);
  if (!w) return {};
  const [wf, wt] = mspan(st, w[0], w[1]);
  // (the passage itself among the bars that set the run: the slower run is its own tempo, nothing to explain)
  if (wf <= task.to && wt >= task.from) return {};
  const end = Math.max(...bases(s).map((c) => c.to));
  return { prev: { from: task.from, to: task.to, tempo: task.tempo }, weak: [wf, wt], whole: nt.from === 0 && nt.to === end };
}

/** BpsState.trouble: the written bars that broke at least twice and are not closed (scheduler bars). */
function syncTrouble(st: Stored, open: Record<number, number>): void {
  const bars = Object.entries(open).filter(([, n]) => n >= 2).map(([b]) => st.canon?.[mir(st, Number(b))] ?? mir(st, Number(b)));
  if (bars.length) st.trouble = [...new Set(bars)].sort((a, b) => a - b);
  else delete st.trouble;
}

/**
 * One take on a balanced plan (mutates `s`, a clone of the plan). The scheduler is asked for its take again (the same as
 * the task, unless the task came from elsewhere — then the take is evidence only).
 */
export function balancedRep(s: PlanState, task: Task, res: RepResult, clean: boolean, ev: CoachEvent[]): void {
  const st = cloneBps(s.bps!) as Stored;
  s.bps = st;
  const eng = engineOf(st);
  const openedBefore = st.opened;
  const t = eng.next(remaining(st));
  const untimed = task.spot === 'free';
  // (the task in the scheduler's bars: a mirrored state's, BpsState.rev)
  const [ef, et] = mspan(st, task.from, task.to);
  // (a challenge is recorded only as the challenge the scheduler queued: a stale one is evidence only — and missed, none)
  const same = t.from === ef && t.to === et && (t.bpm === null) === untimed && !!t.chal === !!task.bps?.chal;
  const dur = durOf(st, ef, et, untimed ? null : task.tempo);
  const o = outcomeOf(st, task, res, clean, dur);
  // the one trouble memory (coach.ts, from the log: this take is in it): the bars that broke now, and those still open
  const open = openBreaks(s);
  const last = s.log[s.log.length - 1];
  if (!clean && !untimed && last) o.broke = Object.fromEntries(brokenIn(last).map((b) => [mir(st, b), open[writtenBar(st, b)] ?? 1]));
  syncTrouble(st, open);
  // SPEC-PRACTICE-LOOP §3.7: a take at the learner's own tempo carries its kind (and a faster one its episode)
  const own = untimed ? undefined : task.bps?.own;
  if (same) eng.record({ ...t, bpm: untimed ? null : task.tempo, ...(own ? { own } : {}) }, o);
  else if (!untimed && !task.bps?.orn && !(task.bps?.chal && !clean) && !(own && (own.kind === 'slow' || !clean))) eng.observe({ from: ef, to: et, bpm: task.tempo, ctx: task.to - task.from + 1 > 4 || task.kind === 'seam' || task.kind === 'join' }, o);
  // a copy's originals were named on the reason line: once a session (§5.3)
  const cp = task.bps?.copyOf ? mspan(st, task.bps.copyOf[0], task.bps.copyOf[1]) : undefined;
  if (cp && !st.sess.copyNoted?.includes(`${cp[0]}-${cp[1]}`)) st.sess = { ...st.sess, copyNoted: [...(st.sess.copyNoted ?? []), `${cp[0]}-${cp[1]}`] };
  // owner 2026-12-13 (ornaments: two marks): a clean timed take that played every ornament of a span clean is that span's
  // ornament tempo — whoever plays them from the start never needs the add-ornaments step
  if (!task.bps?.orn && !untimed && clean && own?.kind !== 'slow' && res.orn?.length && st.orn) {
    const canonOfBar = (b: number) => {
      const x = mir(st, b);
      return st.canon?.[x] ?? x;
    };
    for (const sp of eng.ornSpans()) {
      const gs = res.orn.filter((g) => canonOfBar(g.bar) >= sp.from && canonOfBar(g.bar) <= sp.to);
      if (!gs.length || !gs.every((g) => g.mark === 'clean')) continue;
      const got = new Set(gs.map((g) => canonOfBar(g.bar)));
      let all = true;
      for (let b = sp.from; b <= sp.to; b++) if (!got.has(b)) all = false;
      if (all) st.orn.at[sp.key] = Math.max(st.orn.at[sp.key] ?? 0, task.tempo);
    }
  }
  // the chunks' records (the screens, the summary, the progress views)
  const base = bases(s);
  if (clean && !untimed && own?.kind !== 'slow') {
    for (const c of base) if (c.from >= task.from && c.to <= task.to) c.best = Math.max(c.best, task.tempo);
    const own = s.chunks.find((c) => c.id === task.chunk);
    if (own) own.best = Math.max(own.best, task.tempo);
  }
  syncChunks(s);
  // (a unit of later passes is not new material: it opens with its originals, no "next part" line)
  // owner 2026-12-13 (Melody in F: "adding the next part, bars 17–20" while the next take marked other bars): the opening
  // is said only when the next take is that part (announced = marked = graded); else its first visit says "New material"
  const nxs = engineOf(cloneBps(st)).next(remaining(st));
  const [nf0, nt0] = mspan(st, nxs.from, nxs.to);
  for (let i = openedBefore; i < st.opened; i++) {
    const c = base[unitBase(st, i)];
    if (c && !eng.isCopyUnit(i) && c.from === nf0 && c.to === nt0 && !(c.from === task.from && c.to === task.to)) ev.push({ k: 'newChunk', chunk: c.id });
  }
  // ...and a part opened earlier is announced when its first visit comes (the take it names is the next one)
  if (nxs.why === 'new' && nxs.bpm !== null && !ev.some((e) => e.k === 'newChunk')) {
    const c = base.find((x) => x.from === nf0 && x.to === nt0);
    if (c && !(c.from === task.from && c.to === task.to)) ev.push({ k: 'newChunk', chunk: c.id });
  }
  // what comes next, in one line (the screen's coach line)
  const nx0 = engineOf(cloneBps(st)).next(remaining(st));
  const nt = taskOf(s, nx0);
  // F3 (owner 2026-12-12): the last part is in — said once a piece (kept on the plan: a plan already in this phase hears it
  // after its next take). Owner 2026-12-21 ("from now the whole piece to 156", then bars 36–38 at 112): the line promises
  // the whole piece, so it is said only when the take it comes with IS the whole piece, at the tempo that take asks —
  // announced = served, from the one plan object; until then it waits (allOpenSaid stays unset).
  if (st.opened >= st.units.length && st.units.length >= 2 && !st.allOpenSaid && nt.from === 0 && nt.to === Math.max(...bases(s).map((c) => c.to))) {
    st.allOpenSaid = true;
    ev.push({ k: 'allOpen', target: s.target, tempo: nt.tempo });
  }
  // (its bars as the piece has them; the segment and the reasons are the scheduler's)
  const nx = takeOut(st, nx0);
  const tp = takeOut(st, t);
  // owner 2026-12-13: the add-ornaments step opens with the next take (announced = marked = graded); a challenge's or an
  // own take's outcome is said beside it
  if (nx0.orn && !nx0.zoom && !task.bps?.orn) {
    ensureChunk(s, nt.chunk, nt.kind, nt.from, nt.to, nt.tempo);
    ev.push({ k: 'ornStep', from: nx.from, to: nx.to });
    if (!own && !task.bps?.chal) return;
  }
  // owner 2026-12-10: a challenge take — announced before it, its outcome after it (never "slower" after a missed one)
  if (nx.chal) {
    ensureChunk(s, nt.chunk, nt.kind, nt.from, nt.to, nt.tempo);
    ev.push({ k: 'challenge', tempo: nt.tempo, ...(nx.chal.follow ? { follow: nx.chal.follow } : {}) });
    return;
  }
  if (own) {
    // §3.7: the own take's line (never "slower" after it: the planned take resumes at the coach's ask)
    ensureChunk(s, nt.chunk, nt.kind, nt.from, nt.to, nt.tempo);
    ev.push({ k: 'own', kind: own.kind, clean, tempo: task.tempo, back: nt.tempo, ask: own.ask, ...(clean && own.kind === 'fast' ? { reached: true } : {}), ...(nt.from === task.from && nt.to === task.to ? { same: true } : {}) });
    if (nx.zoom) ev.push({ k: 'zoomOut', from: nx.from, to: nx.to, tempo: nt.tempo, ...(nx0.warmTo ? { warmTo: nx0.warmTo } : {}) });
    return;
  }
  if (task.bps?.chal) {
    ensureChunk(s, nt.chunk, nt.kind, nt.from, nt.to, nt.tempo);
    ev.push({ k: 'chalDone', clean, tempo: task.tempo, back: nt.tempo, ...(!clean && nx.why === 'spot' ? { spot: [nx.from, nx.to] as [number, number] } : {}) });
    if (nx.zoom) ev.push({ k: 'zoomOut', from: nx.from, to: nx.to, tempo: nt.tempo, ...(nx0.warmTo ? { warmTo: nx0.warmTo } : {}) });
    return;
  }
  if (nx.zoom || nt.chunk !== task.chunk || nt.from !== task.from || nt.to !== task.to) {
    const c = nt.chunk;
    ensureChunk(s, c, nt.kind, nt.from, nt.to, nt.tempo);
    if (nx.zoom) ev.push({ k: 'zoomOut', from: nx.from, to: nx.to, tempo: nt.tempo, ...(nx0.warmTo ? { warmTo: nx0.warmTo } : {}), ...switchWhy(s, st, eng, task, clean, nx0, nt) });
    else if (nx.bpm === null) ev.push({ k: 'spotFree', from: nx.from, to: nx.to, acc: Math.round(res.acc * 100) / 100 });
    else if (nx.fix) ev.push({ k: 'fix', from: nx.from, to: nx.to, tempo: nt.tempo });
    else if ((st.sess.parked.length && st.sess.parked.includes(t.seg)) || nx.why === 'narrow') ev.push({ k: 'park', from: tp.from, to: tp.to, nextFrom: nx.from, nextTo: nx.to });
    else ev.push({ k: 'rotate', chunk: c });
  } else if (nx.bpm === null) ev.push({ k: 'spotFree', from: nx.from, to: nx.to, acc: Math.round(res.acc * 100) / 100 });
  // SPEC-WARMUP §2.7: the passage's warm-up take played clean — the hand-back to the visit's own ask says so
  else if (nt.tempo > task.tempo && task.bps?.warmTo && !task.bps.zoom && clean) ev.push({ k: 'warmDone', tempo: nt.tempo });
  // (owner 2026-12-23: a step past what a typical clean take earns, because this one was very even, says so)
  else if (nt.tempo > task.tempo) ev.push({ k: 'stepUp', chunk: nt.chunk, tempo: nt.tempo, ...(nt.bps?.big ? { big: true } : {}) });
  else if (nt.tempo < task.tempo) ev.push({ k: 'slower', chunk: nt.chunk, tempo: nt.tempo });
  else if (!clean) ev.push({ k: 'hold', chunk: nt.chunk, tempo: nt.tempo });
}

/**
 * The review state's run on a learned piece (SPEC-PRACTICE-LOOP §1.2 review, P5): its evidence lands in the one scheduler
 * state (in context, every bar of the run), and the session's clock runs. The schedule (`maint`) is the caller's. Mutates
 * `s` (a clone).
 */
export function balancedReview(s: PlanState, task: Task, res: RepResult, clean: boolean): void {
  if (!s.bps) return;
  const st = cloneBps(s.bps) as Stored;
  const [ef, et] = mspan(st, task.from, task.to);
  const dur = durOf(st, ef, et, task.tempo);
  engineOf(st).observe({ from: ef, to: et, bpm: task.tempo, ctx: true }, outcomeOf(st, task, res, clean, dur));
  st.sess = { ...st.sess, elapsed: st.sess.elapsed + dur };
  s.bps = st;
}

/**
 * A new session on a balanced plan (mutates `s`, a clone): the last session closes, forgetting, the new session's caps and
 * pace. `roll` (owner 2026-12-09, sessions not days): the calendar day changed inside one session (no 2 h gap) — forgetting
 * only, the session goes on. The closing session counts toward the balancing wait only when it qualifies (sessionsAdapter).
 */
export function balancedDay(s: PlanState, day: string, o: { pace?: number; sessionSec?: number; roll?: boolean } = {}): void {
  const st = cloneBps(s.bps!) as Stored;
  s.bps = st;
  const eng = engineOf(st);
  const d = dayNumber(day);
  if (o.pace !== undefined && !o.roll) st.pace = o.pace;
  if (o.roll) {
    eng.rollDay(Number.isFinite(d) ? d : st.day + 1);
    return;
  }
  eng.endSession(closingQualifies(s));
  syncTrouble(st, openBreaks(s));
  eng.startSession(Number.isFinite(d) ? d : st.day + 1, o.sessionSec ?? BALANCED_SESSION_SEC);
  syncChunks(s);
}

/** The scheduler's current session qualifies (≥ 3 takes or ≥ 5 minutes): it played something, and the log's last session —
 *  derived from the takes, never stored — is a qualifying one. */
function closingQualifies(s: PlanState): boolean {
  if (!Object.keys(s.bps!.sess.visitsToday).length) return false;
  const last = sessionsOf(s.log).pop();
  return !!last && qualifies(last);
}

/** The untimed pass of the current visit (pure). */
export function balancedFree(s0: PlanState, acc: number, stopped = false, ornOk = true, orn?: import('./ornTake').OrnGrade[]): { state: PlanState; events: CoachEvent[] } {
  const s: PlanState = { ...s0, chunks: s0.chunks.map((c) => ({ ...c })) };
  const ev: CoachEvent[] = [];
  const t = balancedTask(s0);
  // (an add-ornaments visit's untimed pass: clean only with its ornaments clean — `ornOk`)
  balancedRep(s, t, { acc, timingOk: true, stopped, ...(orn ? { orn } : {}) }, repClean({ acc, timingOk: true, stopped }) && ornOk, ev);
  if (!(s.bps!.sess.visit?.freeLeft ?? false)) {
    const nt = balancedTask(s);
    ev.push({ k: 'spotTimed', tempo: nt.tempo });
  }
  return { state: s, events: ev };
}
/** The untimed offer skipped (one tap): the timed visit at once (pure). */
export function balancedSkipFree(s0: PlanState): { state: PlanState; events: CoachEvent[] } {
  const st = cloneBps(s0.bps!);
  const eng = engineOf(st);
  eng.next(remaining(st));
  eng.skipFree();
  const s = { ...s0, bps: st };
  return { state: s, events: [{ k: 'spotTimed', tempo: balancedTask(s).tempo }] };
}
/** "After one run": a run around the coming visit first, then the visit (pure; false when there is nothing to defer). */
export function balancedDefer(s0: PlanState): { state: PlanState; ok: boolean } {
  const st = cloneBps(s0.bps!);
  const eng = engineOf(st);
  eng.next(remaining(st));
  if (!eng.defer()) return { state: s0, ok: false };
  const s: PlanState = { ...s0, bps: st, chunks: s0.chunks.map((c) => ({ ...c })) };
  const t = balancedTask(s);
  ensureChunk(s, t.chunk, t.kind, t.from, t.to, t.tempo);
  return { state: s, ok: true };
}

/**
 * The timed start of a passage from its clean free pass (owner 2026-12-09): the bars of from..to that have no timed evidence
 * yet start at ♩`bpm` (their estimate set there; a bar with takes keeps its own). Pure; other plans as they are.
 */
export function balancedStartAt(s: PlanState, from: number, to: number, bpm: number): PlanState {
  if (!isBalanced(s) || !(bpm > 0)) return s;
  const st = cloneBps(s.bps!);
  const eng = engineOf(st);
  const u = Math.log(Math.min(st.target, bpm) / st.target);
  let moved = false;
  const [ef, et] = mspan(st, from, to);
  for (const b of eng.writtenIn(ef, et)) {
    const e = st.est[b];
    if (e && e.t < 0) {
      e.mu = u;
      moved = true;
    }
  }
  if (!moved) return s;
  // A whole run queued when a part opened (the visit's end, §1.4 N1) was asked from the estimates as they were; the bars
  // just seeded lower make that ask too high. Re-ask each queued timed run from the estimates now, only ever downward
  // (a seed never raises an ask already given; a challenge keeps the base it was queued at).
  st.sess.queue = st.sess.queue.map((q) => {
    if (!q.zoom || q.chal || q.bpm === null || q.bpm === undefined) return q;
    const now = eng.runBpm(q.from, q.to);
    return now < q.bpm ? { ...q, bpm: now } : q;
  });
  return { ...s, bps: st };
}

/** Learner-rate events the plan holds, taken out (the caller adds them to the device's rate record). */
export function drainRateEvents(s: PlanState): { state: PlanState; events: BpsState['rateEvents'] } {
  if (!s.bps?.rateEvents.length) return { state: s, events: [] };
  return { state: { ...s, bps: { ...s.bps, rateEvents: [] } }, events: s.bps.rateEvents };
}

/** The piece screen's map: per bar its share of the target (lower bound) and whether it is open; the weakest segment. */
export function balancedView(s: PlanState): { heat: { share: number; open: boolean }[]; weakest: { from: number; to: number } | null } | null {
  if (!isBalanced(s)) return null;
  const eng = engineOf(s.bps!);
  const w = eng.weakest();
  const ws = w ? mspan(s.bps!, w.from, w.to) : null;
  return { heat: marr(s.bps!, eng.heat()), weakest: ws ? { from: ws[0], to: ws[1] } : null };
}

/** What opens the next part, or (all open) what raises the run tempo — the take screen's condition line; null off it. */
export function balancedGate(s: PlanState): BpsGate | null {
  if (!isBalanced(s)) return null;
  return gateOut(s.bps!, engineOf(cloneBps(s.bps!)).gate());
}

/**
 * "Practise these bars" (the learner's choice) on a balanced plan — SPEC-PRACTICE-LOOP P5: the scheduler visits exactly
 * those spans next, one visit each, in order (Bps.choose: a spot the learner chose, at the bars' own climb ask; its takes
 * are evidence in the same scheduler state). `untimed`: bars that go without the click first. Pure; a plan off the
 * scheduler, or nothing open among the spans, is returned as it is.
 *
 * (Before P5 the units holding the bars were flagged "parked yesterday": the whole 4-bar unit came, under the line "first,
 * as planned — sleep helps", and a bar in a repeat's later pass or a written-out copy — half the Minuet's played bars — was
 * no open segment at all, so the choice was dropped and the session went on with its own pick.)
 */
export function balancedChoose(s0: PlanState, spans: readonly [number, number][], untimed: readonly number[] = []): PlanState {
  if (!isBalanced(s0) || !spans.length) return s0;
  const st = cloneBps(s0.bps!);
  const eng = engineOf(st);
  // (in the scheduler's bars; a mirrored span keeps the learner's order of spans)
  if (!eng.choose(spans.map(([a, b]) => mspan(st, a, b)), untimed.map((b) => mir(st, b)))) return s0;
  // the first chosen visit starts now (stored): its untimed pass is the visit's own (recordSpotFree reads it)
  eng.next(remaining(st));
  return { ...s0, bps: st };
}
/** The summary's weak bars as spans: each bar with its entry bar before it (one beat of lead-in, as a spot plays). */
export const chosenSpans = (bars: readonly number[]): [number, number][] => bars.map((b) => [Math.max(0, b - 1), b] as [number, number]);
/** "Practise these bars" from the summary's weak bars (each with its entry bar). */
export const balancedFirst = (s0: PlanState, bars: number[], untimed: readonly number[] = []): PlanState => balancedChoose(s0, chosenSpans(bars), untimed);

/** SPEC-STOPPED-TAKES rule 3 on a piece: a take of bars `from`–`to` was stopped after errors: the runs of clean takes over them start
 *  again (bpsStopBreak; a broken bar's own count, coach.troubleOf). The next take is the one that was stopped, at its tempo. Pure. */
export function planStopBreak(s: PlanState, from: number, to: number, at: string): PlanState {
  if (!s.bps) return s;
  const [a, b] = mspan(s.bps, from, to);
  return { ...s, bps: bpsStopBreak(s.bps, a, b), stops: [...(s.stops ?? []), { at, from, to }].slice(-STOPS_KEPT) };
}
/** Stopped passages a plan remembers. */
const STOPS_KEPT = 20;

/** The learner's pace on a balanced plan (pure; other plans as they are). A session keeps the pace it began with: the pace moves
 *  every ask, so a piece reopened mid-session would come at another tempo than the one just announced ("Clean, up to ♩34", then
 *  ♩33; owner 2026-12-23). A new session (startDay) takes the new pace. */
export function withPace(s: PlanState, pace: number): PlanState {
  if (!isBalanced(s) || s.bps!.pace === pace || Object.keys(s.bps!.sess.visitsToday).length > 0) return s;
  return { ...s, bps: { ...s.bps!, pace } };
}
