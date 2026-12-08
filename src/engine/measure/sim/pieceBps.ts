// Balanced Piece Spiral (BPS) — a PROTOTYPE of the scheduler proposed in .claude/docs-src/pedagogy/balanced-piece-practice.md
// §2, for the simulation in §4 only (scripts/measure-piece-balance.ts). Not wired into the app: the piece coach is
// src/engine/piece/coach.ts. Pure: no browser or node APIs; every random draw lives in the learner (pieceSim.ts).
//
// Per-bar mastery (§2.2): a Gaussian-logistic (Glicko-like) estimate of the in-context clean tempo μ_b (log units,
// u = ln(tempo / target)), its variance v_b, an FSRS-like stability S_b for the decay between days, and the lower
// bound L_b = μ_b − z√v_b. A segment is as good as its weakest bar. Selection (§2.3) by the one engine's need
// (select.ts needOf) + in-session spacing; visits of at most k takes / T_visit seconds; zoom-outs (§2.4) after a visit
// on a short segment; advance and balance (§2.5); frustration responses (§2.6). Config `zoom: false` is ablation C.

import { needOf } from '../../drills/select';

export interface BpsConfig {
  /** Logistic width (one tempo step, log units). */
  w: number;
  /** Lower-confidence multiplier. */
  z: number;
  /** Prior of ρ (in-context ÷ isolated clean tempo). */
  rho0: number;
  /** Forgetting depth and variance growth a day. */
  D: number;
  q: number;
  /** Process noise a covered take (variance): the skill moves while it is practised (not in the doc's §2.2 — the sim's
   *  first run showed the estimate freezing without it: v collapses to ~0.01/n and μ creeps 0.05·ln n). */
  qTake: number;
  /** Balance tolerance (log units). */
  delta: number;
  /** Open the next unit when the learned part's level reaches this (log units; ln 0.7). */
  eOpen: number;
  /** The level cap while units are locked: eOpen + capAbove (Infinity = no cap). */
  capAbove: number;
  /** Predicted success of a climb take / a zoom-out. */
  pClimb: number;
  pZoom: number;
  /** In-session spacing credit per take since the segment's last visit. */
  lambda: number;
  /** Visit cap: takes and seconds. */
  k: number;
  tVisit: number;
  /** Visits per segment per session, then parked. */
  rMax: number;
  /** Share of the session one segment may take, then parked. */
  spotShare: number;
  /** New units per session (SELECT_NEW_MAX); Infinity = whenever balanced. */
  newMax: number;
  /** Balancing cap: sessions unbalanced in a row and seconds since the last opening, then open anyway (carried). */
  balSessions: number;
  balSec: number;
  /** Zoom-outs on (false = ablation C). */
  zoom: boolean;
  /** A zoom-out after every n-th visit on a short segment (1 = every visit). */
  zoomEveryVisits: number;
  /** Every n-th zoom-out plays the learned prefix. */
  prefixEvery: number;
  /** A zoom-out when this many takes passed without a run (≥ 2 sections or the prefix). */
  zEvery: number;
  /** Joins count as in-context evidence (the doc's §2.2); false = isolated, as a 2-bar loop is. */
  joinCtx: boolean;
  /** Clean takes in a row at the visit goal that end a visit (SPOT_EXIT). */
  spotExit: number;
  /** Tempo floor (log units) for the gap. */
  uFloor: number;
  /** Entry tempo of a newly opened unit (share of target). */
  entry: number;
  /** New-material override (not in the doc's §2.5; added after the first run): open the next unit when fewer than two
   *  segments are left to rotate between (a lone unit was looped for a whole session, its tempo held down by reactive
   *  inhibition, and E_open was never reached), at most newMax a session. */
  openWhenAlone: boolean;
  /** The zoom-out tempo's reference bar: the block's weakest (the doc: a likely success) or a lower quantile of its bars
   *  (0.25: the weakest bars may miss, the rest of the block is played nearer its own tempo). */
  zoomQ: number;
  /** Learn ρ from the recent best clean in-context ÷ isolated tempo (the doc's §2.2). The sim showed it confounded: the
   *  zoom-outs are played safe on purpose, so their clean tempo says little about the ceiling and ρ fell to 0.75 (true
   *  ≈ 0.95), every isolated take then counting 25 % slower. false = ρ stays at its prior. */
  rhoLearn: boolean;
  /** A new unit's prior: never more than this below the learned part's level (Infinity = the fixed entry prior). The
   *  fixed 55 % prior kept every newly opened unit 'unbalanced' for sessions with a learner who sight-reads at 64 %. */
  entryBelowLevel: number;
}

export const BPS_DEFAULT: BpsConfig = {
  w: 0.04,
  z: 1,
  rho0: 0.92,
  D: 0.08,
  q: 0.002,
  qTake: 0.02 ** 2,
  delta: 0.04,
  eOpen: Math.log(0.7),
  capAbove: 0.1,
  pClimb: 0.8,
  pZoom: 0.9,
  lambda: 0.02,
  k: 5,
  tVisit: 120,
  rMax: 3,
  spotShare: 0.35,
  newMax: 1,
  balSessions: 2,
  balSec: 25 * 60,
  zoom: true,
  zoomEveryVisits: 1,
  prefixEvery: 3,
  zEvery: 8,
  joinCtx: true,
  spotExit: 3,
  uFloor: Math.log(0.4),
  entry: 0.55,
  openWhenAlone: false,
  zoomQ: 0,
  rhoLearn: true,
  entryBelowLevel: Infinity,
};

/** What the scheduler asks the learner to play. `bpm` null: an untimed pass. */
export interface BpsTake {
  from: number;
  to: number;
  bpm: number | null;
  /** Counted as in-context evidence by the estimator. */
  ctx: boolean;
  zoom: boolean;
  seg: string;
}
/** What came back: per-bar wrong and written notes (judge.ts barCounts), whole-take accuracy and the verdict. */
export interface BpsOutcome {
  barErrors: Record<number, number>;
  barNotes: Record<number, number>;
  acc: number;
  clean: boolean;
  dur: number;
}

interface BarEst {
  mu: number;
  v: number;
  S: number;
  /** Day index last played (−1 never). */
  t: number;
  /** Retrievability at today's start (for the cold take's stability update), and whether today's cold take is pending. */
  R: number;
  cold: boolean;
  /** Best clean isolated / in-context tempo (log units) and the day, for ρ. */
  iso: number;
  isoDay: number;
  ctxBest: number;
  ctxDay: number;
}
interface Seg {
  id: string;
  from: number;
  to: number;
  kind: 'unit' | 'join';
  /** The highest unit index it needs opened. */
  needs: number;
}
interface Visit {
  seg: Seg;
  from: number;
  to: number;
  takes: number;
  secs: number;
  streak: number;
  misses: number;
  narrowed: boolean;
  free: number;
  freeTakes: number;
  freeLeft: boolean;
}

const sig = (x: number) => 1 / (1 + Math.exp(-x));
const logit = (p: number) => Math.log(p / (1 - p));
const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const dayStr = (d: number) => {
  const t = new Date(Date.UTC(2026, 11, 1 + d));
  return t.toISOString().slice(0, 10);
};

export class Bps {
  readonly cfg: BpsConfig;
  readonly units: { from: number; to: number }[];
  readonly sections: number[];
  readonly target: number;
  readonly nBars: number;
  readonly segs: Seg[];
  opened = 1;
  est: BarEst[];
  rho: number;
  // per-segment memory
  private segLastDay = new Map<string, number>();
  private segDays = new Map<string, number[]>();
  private carried = new Set<string>();
  private parkedTomorrow = new Set<string>();
  // session state
  day = 0;
  private budget = 0;
  private elapsed = 0;
  private takeNo = 0;
  private lastVisitTake = new Map<string, number>();
  private visitsToday = new Map<string, number>();
  private secsToday = new Map<string, number>();
  private stallsToday = new Map<string, number>();
  private parked = new Set<string>();
  private narrowNext = new Set<string>();
  private visit: Visit | null = null;
  private prevSeg = '';
  private queue: BpsTake[] = [];
  private shortVisits = 0;
  private zooms = 0;
  private sinceRun = 0;
  private sinceZoom = 0;
  private openedThisSession = 0;
  private unbalancedSessions = 0;
  private secsSinceOpen = 0;
  private recent: boolean[] = [];
  private slump = false;
  /** Counters for the report. */
  stats = { zooms: 0, visits: 0, untimed: 0, parks: 0, forcedOpens: 0, opens: 0, refreshBefore: [] as boolean[], refreshAfter: [] as boolean[] };
  private lastSpotClean: boolean | null = null;
  private afterZoomSeg = '';

  constructor(units: { from: number; to: number }[], sections: number[], target: number, cfg: Partial<BpsConfig> = {}) {
    this.cfg = { ...BPS_DEFAULT, ...cfg };
    this.units = units;
    this.sections = sections.length ? sections : [0];
    this.target = target;
    this.nBars = Math.max(...units.map((u) => u.to)) + 1;
    this.rho = this.cfg.rho0;
    const entry = Math.log(this.cfg.entry);
    this.est = Array.from({ length: this.nBars }, () => ({ mu: entry, v: 0.15 ** 2, S: 1, t: -1, R: 1, cold: false, iso: -Infinity, isoDay: -99, ctxBest: -Infinity, ctxDay: -99 }));
    const segs: Seg[] = units.map((u, i) => ({ id: `U${i}`, from: u.from, to: u.to, kind: 'unit', needs: i }));
    for (let i = 0; i + 1 < units.length; i++) segs.push({ id: `J${i}`, from: units[i].to, to: units[i + 1].from, kind: 'join', needs: i + 1 });
    this.segs = segs;
  }

  // ------------------------------------------------------------ the estimate (§2.2)
  L(b: number): number {
    const e = this.est[b];
    return e.mu - this.cfg.z * Math.sqrt(e.v);
  }
  M(from: number, to: number): number {
    let m = Infinity;
    for (let b = from; b <= to; b++) m = Math.min(m, this.L(b));
    return m;
  }
  private muMin(from: number, to: number): number {
    let m = Infinity;
    for (let b = from; b <= to; b++) m = Math.min(m, this.est[b].mu);
    return m;
  }
  get openEnd(): number {
    return this.units[this.opened - 1].to;
  }
  private openSegs(): Seg[] {
    return this.segs.filter((s) => s.needs < this.opened);
  }
  /** The learned part's level ℓ: the median M of the open units. */
  level(): number {
    return median(this.units.slice(0, this.opened).map((u) => this.M(u.from, u.to)));
  }
  balanced(): boolean {
    const l = this.level();
    return this.openSegs().every((s) => this.M(s.from, s.to) >= l - this.cfg.delta);
  }
  /** The goal of the gap and of the visits: the level cap while units are locked, else the target. */
  goal(): number {
    return this.opened < this.units.length ? Math.min(0, this.cfg.eOpen + this.cfg.capAbove) : 0;
  }
  private isCtx(from: number, to: number, seg?: Seg): boolean {
    if (seg?.kind === 'join') return this.cfg.joinCtx;
    return to - from + 1 > 4;
  }

  /** One take's evidence: the logistic update per covered bar; the cold take's stability; ρ. */
  observe(t: Pick<BpsTake, 'from' | 'to' | 'bpm' | 'ctx'>, o: Pick<BpsOutcome, 'barErrors' | 'barNotes'>): void {
    if (t.bpm === null) return;
    const { w } = this.cfg;
    const u = Math.log(t.bpm / this.target);
    const ueff = t.ctx ? u : u + Math.log(this.rho);
    for (let b = t.from; b <= t.to; b++) {
      const e = this.est[b];
      const n = o.barNotes[b] ?? 0;
      const acc = n ? 1 - (o.barErrors[b] ?? 0) / n : 1;
      const y = Math.max(0, Math.min(1, (acc - 0.8) / 0.15));
      const p = sig((e.mu - ueff) / w);
      e.v += this.cfg.qTake;
      e.v = 1 / (1 / e.v + (p * (1 - p)) / (w * w));
      e.mu += (e.v * (y - p)) / w;
      if (e.cold) {
        e.cold = false;
        e.S = y >= 1 ? e.S * (1 + 1.5 * (1 - e.R) + 0.5) : Math.max(1, e.S / 2);
      }
      e.t = this.day;
      if (y >= 1) {
        if (t.ctx && u > e.ctxBest - (this.day - e.ctxDay > 3 ? 9 : 0)) {
          e.ctxBest = u;
          e.ctxDay = this.day;
        } else if (!t.ctx && u > e.iso - (this.day - e.isoDay > 3 ? 9 : 0)) {
          e.iso = u;
          e.isoDay = this.day;
        }
      }
    }
    // ρ: the median ratio of recent in-context to isolated clean tempo over bars with both, shrunk to the prior
    const rs: number[] = [];
    for (const e of this.est) if (this.day - e.ctxDay <= 3 && this.day - e.isoDay <= 3 && e.iso > -9 && e.ctxBest > -9) rs.push(Math.exp(e.ctxBest - e.iso));
    if (rs.length && this.cfg.rhoLearn) {
      const k = Math.min(1, rs.length / 8);
      this.rho = Math.max(0.75, Math.min(1, (1 - k) * this.cfg.rho0 + k * Math.min(1, median(rs))));
    }
  }

  // ------------------------------------------------------------ sessions
  startSession(day: number, budgetSec: number): void {
    if (day !== this.day || this.takeNo === 0) {
      // between days: the FSRS-like decay of every played bar (§2.2)
      for (const e of this.est) {
        if (e.t < 0) continue;
        const d = day - e.t;
        if (d <= 0) continue;
        const R = (1 + ((19 / 81) * d) / e.S) ** -0.5;
        e.mu -= this.cfg.D * (1 - R);
        e.v += this.cfg.q * d;
        e.R = R;
        e.cold = true;
      }
    }
    this.day = day;
    this.budget = budgetSec;
    this.elapsed = 0;
    this.visitsToday.clear();
    this.secsToday.clear();
    this.stallsToday.clear();
    this.parked.clear();
    this.narrowNext.clear();
    this.lastVisitTake.clear();
    this.visit = null;
    this.prevSeg = '';
    this.queue = [];
    this.sinceRun = 0;
    this.sinceZoom = 0;
    this.openedThisSession = 0;
    this.recent = [];
    this.slump = false;
    // the balancing cap (§2.5): unbalanced for balSessions sessions and balSec of practice since the last opening
    if (this.opened < this.units.length && this.unbalancedSessions >= this.cfg.balSessions && this.secsSinceOpen >= this.cfg.balSec) {
      const l = this.level();
      for (const s of this.openSegs()) if (this.M(s.from, s.to) < l - this.cfg.delta) this.carried.add(s.id);
      this.openUnit();
      this.stats.forcedOpens++;
    }
  }
  endSession(): void {
    this.unbalancedSessions = this.balanced() ? 0 : this.unbalancedSessions + 1;
    for (const id of this.parked) this.parkedTomorrow.add(id);
  }
  private openUnit(): void {
    if (this.opened >= this.units.length) return;
    const u = this.units[this.opened];
    // the entry tempo: the prior, never above the learned part's level
    const lvl = this.level();
    this.opened++;
    this.openedThisSession++;
    this.secsSinceOpen = 0;
    this.stats.opens++;
    const entry = Math.min(Math.max(Math.log(this.cfg.entry), lvl - this.cfg.entryBelowLevel), lvl);
    for (let b = u.from; b <= u.to; b++) if (this.est[b].t < 0) this.est[b].mu = Math.max(this.est[b].mu, entry);
  }
  private maybeOpen(): void {
    if (this.opened >= this.units.length || this.openedThisSession >= this.cfg.newMax) return;
    if (this.balanced() && this.level() >= this.cfg.eOpen) this.openUnit();
    else if (this.cfg.openWhenAlone && this.openSegs().filter((s) => !this.parked.has(s.id)).length < 2) this.openUnit();
  }

  private gapOf(s: Seg): number {
    const g = this.goal();
    return Math.max(0, Math.min(1, (g - this.M(s.from, s.to)) / (g - this.cfg.uFloor)));
  }
  private pick(): Seg | null {
    const today = dayStr(this.day);
    let best: Seg | null = null;
    let bestScore = -Infinity;
    for (const s of this.openSegs()) {
      if (s.id === this.prevSeg || this.parked.has(s.id)) continue;
      const days = this.segDays.get(s.id) ?? [];
      const last = this.segLastDay.get(s.id);
      const lastStr = last === undefined ? '' : last === this.day ? today : dayStr(last);
      const gap = this.gapOf(s);
      let score = needOf({ id: s.id, order: s.from, gap, last: lastStr, week: days.filter((d) => this.day - d < 7).length, ready: true }, today);
      if (last === this.day) score += 0.3; // needOf's "played recently" is about yesterday's session, not this one
      score += this.cfg.lambda * (this.takeNo - (this.lastVisitTake.get(s.id) ?? this.takeNo - 15));
      if (this.carried.has(s.id) || this.parkedTomorrow.has(s.id)) score += 1;
      if (gap <= 0 && !this.carried.has(s.id)) score -= 1; // at the goal: only when nothing else needs work
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    }
    return best;
  }

  /** The zoom-out block (§2.4): the spot's section (both sections across a boundary) within the learned part, the start
   *  rotating over the section starts before it; every prefixEvery-th zoom-out the learned prefix. */
  private zoomBlock(from: number, to: number): [number, number] | null {
    const end = this.openEnd;
    this.zooms++;
    // (a zoom-out is a run: wider than the visit and than one unit)
    if (end + 1 <= Math.max(4, to - from + 1)) return null;
    if (this.zooms % this.cfg.prefixEvery === 0) return [0, end];
    const secs = this.sections.filter((x) => x <= end);
    const startsBefore = secs.filter((x) => x <= from);
    const secStart = startsBefore[startsBefore.length - 1] ?? 0;
    const nextSec = secs.find((x) => x > to);
    let hi = Math.min(end, (nextSec ?? end + 1) - 1);
    const lo0 = Math.min(secStart, secs.filter((x) => x <= to).pop() ?? secStart);
    // rotate the entry: the spot's section start, or the one before it
    const prevStart = startsBefore.length >= 2 ? startsBefore[startsBefore.length - 2] : lo0;
    const lo = this.zooms % 2 === 0 ? prevStart : lo0;
    if (hi - lo + 1 < 8) hi = Math.min(end, Math.max(hi, lo + 7));
    if (hi - lo + 1 <= to - from + 1 || hi - lo + 1 < 5) return end + 1 > Math.max(4, to - from + 1) ? [0, end] : null;
    return [lo, hi];
  }
  private zoomTake(from: number, to: number, seg: string): BpsTake | null {
    const blk = this.zoomBlock(from, to);
    if (!blk) return null;
    const p = this.slump ? Math.min(0.97, this.cfg.pZoom + 0.05) : this.cfg.pZoom;
    const mus: number[] = [];
    for (let b = blk[0]; b <= blk[1]; b++) mus.push(this.est[b].mu);
    mus.sort((a, z) => a - z);
    const ref = mus[Math.floor(this.cfg.zoomQ * (mus.length - 1))];
    const u = Math.min(this.goal() + 0.02, ref - this.cfg.w * logit(p));
    return { from: blk[0], to: blk[1], bpm: this.bpm(u), ctx: true, zoom: true, seg };
  }
  private bpm(u: number): number {
    return Math.max(30, Math.min(this.target, Math.round(this.target * Math.exp(Math.max(this.cfg.uFloor, u)))));
  }

  /** The visit's goal (isolated terms for a unit / spot loop): the level of the rest of its section, capped by goal(). */
  private visitGoal(v: Visit, ctx: boolean): number {
    const secs = this.sections;
    const lo = secs.filter((x) => x <= v.from).pop() ?? 0;
    const hi = Math.min(this.openEnd, (secs.find((x) => x > v.to) ?? this.openEnd + 1) - 1);
    const others: number[] = [];
    for (let b = lo; b <= hi; b++) if (b < v.from || b > v.to) others.push(this.est[b].mu);
    const nb = others.length ? median(others) : this.goal();
    const g = Math.min(this.goal(), Math.max(nb, this.muMin(v.from, v.to) + 0.04));
    return ctx ? g : g - Math.log(this.rho);
  }

  private startVisit(s: Seg): Visit {
    let from = s.from;
    let to = s.to;
    if (this.narrowNext.has(s.id) && to > from) {
      // the 2nd stall today: doable-ize further — the weaker half of the bars
      const mid = (from + to) >> 1;
      if (this.M(from, mid) <= this.M(mid + 1, to)) to = mid;
      else from = mid + 1;
      this.narrowNext.delete(s.id);
    }
    this.stats.visits++;
    this.visitsToday.set(s.id, (this.visitsToday.get(s.id) ?? 0) + 1);
    this.segLastDay.set(s.id, this.day);
    const days = this.segDays.get(s.id) ?? [];
    if (!days.includes(this.day)) this.segDays.set(s.id, [...days, this.day]);
    this.parkedTomorrow.delete(s.id);
    return { seg: s, from, to, takes: 0, secs: 0, streak: 0, misses: 0, narrowed: false, free: 0, freeTakes: 0, freeLeft: false };
  }

  /** The next take. `remaining`: seconds left in the session. */
  next(remaining: number): BpsTake {
    if (this.queue.length) return this.queue[0];
    // every session ends on a likely success: a zoom-out when time is short and none was played lately
    if (this.cfg.zoom && remaining < 60 && this.sinceZoom >= 5 && !this.visit) {
      const s = this.prevSeg ? this.segs.find((x) => x.id === this.prevSeg)! : this.segs[0];
      const z = this.zoomTake(s.from, s.to, s.id);
      if (z) {
        this.queue.push(z);
        return z;
      }
    }
    if (!this.visit) {
      this.maybeOpen();
      let s = this.pick();
      // nothing to visit (one unit open and it was just played; everything parked): play it again
      if (!s) {
        this.prevSeg = '';
        s = this.pick();
      }
      if (!s) {
        this.parked.clear();
        s = this.pick();
      }
      this.visit = this.startVisit(s ?? this.segs[0]);
    }
    const v = this.visit;
    if (v.freeLeft) return { from: v.from, to: v.to, bpm: null, ctx: false, zoom: false, seg: v.seg.id };
    const ctx = this.isCtx(v.from, v.to, v.seg);
    const pAim = this.slump ? Math.min(0.95, this.cfg.pClimb + 0.05) : this.cfg.pClimb;
    let u = this.muMin(v.from, v.to) - this.cfg.w * logit(pAim);
    if (!ctx) u -= Math.log(this.rho);
    u = Math.min(u, this.visitGoal(v, ctx));
    return { from: v.from, to: v.to, bpm: this.bpm(u), ctx, zoom: false, seg: v.seg.id };
  }

  /** Record the outcome of the take `next` returned. */
  record(t: BpsTake, o: BpsOutcome): void {
    this.takeNo++;
    this.elapsed += o.dur;
    this.secsSinceOpen += o.dur;
    this.observe(t, o);
    if (t.bpm !== null) {
      this.recent = [...this.recent, o.clean].slice(-10);
      const rate = this.recent.filter(Boolean).length / this.recent.length;
      if (this.recent.length >= 10 && rate < 0.6) this.slump = true;
      else if (this.slump && rate >= 0.75) this.slump = false;
    }
    const isRun = t.to - t.from + 1 >= 16 || (t.from === 0 && t.to === this.openEnd && t.to - t.from >= 7);
    this.sinceRun = isRun ? 0 : this.sinceRun + 1;
    if (this.queue.length && this.queue[0] === t) {
      // a zoom-out
      this.queue.shift();
      this.stats.zooms++;
      this.sinceZoom = 0;
      if (this.lastSpotClean !== null) this.afterZoomSeg = t.seg;
      this.maybeOpen();
      return;
    }
    this.sinceZoom++;
    const v = this.visit;
    if (!v) return;
    v.takes++;
    v.secs += o.dur;
    this.secsToday.set(v.seg.id, (this.secsToday.get(v.seg.id) ?? 0) + o.dur);
    this.lastVisitTake.set(v.seg.id, this.takeNo);
    if (t.bpm === null) {
      // an untimed pass (rule 2): 2 clean or 4 takes, then the timed loop
      v.freeTakes++;
      this.stats.untimed++;
      if (o.acc >= 0.95) v.free++;
      if (v.free >= 2 || v.freeTakes >= 4) v.freeLeft = false;
      return;
    }
    // the refresh effect (§1.2 item 12): the first take of a segment after a zoom-out vs the last before it
    const short = v.to - v.from + 1 <= 4;
    if (short && this.afterZoomSeg === v.seg.id && this.lastSpotClean !== null) {
      this.stats.refreshBefore.push(this.lastSpotClean);
      this.stats.refreshAfter.push(o.clean);
      this.afterZoomSeg = '';
    }
    if (short) this.lastSpotClean = o.clean;
    let spotAcc = o.acc;
    if (short) {
      let n = 0;
      let e = 0;
      for (let b = t.from; b <= t.to; b++) {
        n += o.barNotes[b] ?? 0;
        e += o.barErrors[b] ?? 0;
      }
      spotAcc = n ? 1 - e / n : o.acc;
    }
    const goal = this.visitGoal(v, t.ctx);
    const atGoal = Math.log((t.bpm ?? 0) / this.target) >= goal - 0.005;
    let end = false;
    let zoomNow = false;
    if (o.clean) {
      v.misses = 0;
      v.streak = atGoal ? v.streak + 1 : 0;
      if (v.streak >= this.cfg.spotExit) end = true;
    } else {
      v.streak = 0;
      v.misses++;
      // F2: far under "almost" → an untimed pass first (once per visit)
      if (short && spotAcc < 0.7 && v.freeTakes === 0) {
        v.freeLeft = true;
        v.free = 0;
      }
      // F1: 2 misses in a row → narrow to the failing bar and its entry bar (once per visit)
      if (v.misses === 2 && !v.narrowed && v.to > v.from) {
        let wb = v.from;
        for (let b = v.from; b <= v.to; b++) if ((o.barErrors[b] ?? 0) > (o.barErrors[wb] ?? 0)) wb = b;
        v.from = Math.max(v.from, wb - 1);
        v.to = Math.max(v.from, wb);
        v.narrowed = true;
      }
      // F3: 3 misses in a row → zoom out now; the 2nd stall today narrows, the 3rd parks the segment
      if (v.misses >= 3) {
        const n = (this.stallsToday.get(v.seg.id) ?? 0) + 1;
        this.stallsToday.set(v.seg.id, n);
        if (n >= 3) {
          this.parked.add(v.seg.id);
          this.stats.parks++;
        } else if (n === 2) this.narrowNext.add(v.seg.id);
        end = true;
        zoomNow = true;
      }
    }
    // the visit cap: k takes or T_visit seconds; +1 when the next clean take would finish the streak
    const finishing = v.streak === this.cfg.spotExit - 1;
    if (v.takes >= this.cfg.k + (finishing ? 1 : 0) || v.secs >= this.cfg.tVisit) end = true;
    if (!end) return;
    // the visit is over
    this.visit = null;
    this.prevSeg = v.seg.id;
    if ((this.visitsToday.get(v.seg.id) ?? 0) >= this.cfg.rMax || (this.secsToday.get(v.seg.id) ?? 0) > this.cfg.spotShare * this.budget) {
      if (!this.parked.has(v.seg.id)) this.stats.parks++;
      this.parked.add(v.seg.id);
    }
    if (this.carried.has(v.seg.id) && this.M(v.seg.from, v.seg.to) >= this.level() - this.cfg.delta) this.carried.delete(v.seg.id);
    if (this.cfg.zoom) {
      const narrow = v.seg.to - v.seg.from + 1 <= 4;
      if (narrow) this.shortVisits++;
      if (zoomNow || (narrow && this.shortVisits % this.cfg.zoomEveryVisits === 0) || this.sinceRun >= this.cfg.zEvery) {
        const z = this.zoomTake(v.from, v.to, v.seg.id);
        if (z) this.queue.push(z);
      }
    }
    this.maybeOpen();
  }
}
