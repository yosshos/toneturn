// One tempo rule for every planner (owner 2026-12-05, "one engine, two axes"; SPEC-PRACTICE-INTELLIGENCE §6.1, accepted
// 2026-11-27): the weighted staircase. A clean take climbs by the graded step (stepCap × how clean it was: coach.ts
// climbFrom, keyCoach gradedUp); a miss drops by a small measured amount — one expected step at that speed, never more
// than 5 % — one metronome mark (owner 2026-12-06, SPEC-CLIMB-SYNC §9: −16 clicks after one take, ♩88 → ♩72, was far too much; it had been
// 4 expected steps, up to 15 %, then snapped down a further mark) — and nothing ever rises after a miss; "almost" holds the
// tempo, and so do a take whose only fault is 1–2 wrong notes and a take whose only fault is a whole-take octave
// displacement (noTempoPenalty). The same drop serves the family coach, the key session's stages, list runs and the
// ladder's goal (ladder.ts), so a miss means the same thing everywhere. The warm-up (when, how deep, its one redo) is
// tempo/warm.ts (SPEC-WARMUP), the one warm-up engine. SPEC-CLIMB-SYNC §9.2a (owner 2026-12-06): the size of
// the drop follows the size of the miss — missGrade (hold / one / two / reset) below; the single mark is "one". §9.2b: tempoStep
// is the one step, up and down, for every caller — the key session, the family coach, list runs and hands-free redos,
// the ladder's goal (ladder.ts ladderUp and its lower), the piece coach, "Slower" and the bar loop (slowerBpm); callers
// keep only their grid and clamps (tests/tempoRuleSweep.test.ts lists the games still out of scope). Pure.

import type { Drill, ItemState, TakeMetrics } from '../drills/types';
import { bandOfBpm, tempoBand, thresholds } from '../drills/analyze';
import { reachedOf } from '../drills/reached';
import { tempoMark } from '../drills/isoLatin';
import { arcShareAt } from './arc';
import { smallStepId } from '../handRisk';
import { rightShareOf } from '../verdict/take';

/** The traditional metronome (Maelzel) marks: the speed stage's tempi and the learner's own tempo (SPEC-PRACTICE-LOOP §3.7)
 *  sit on them (stages.ts re-exports it). */
export const MAELZEL = [40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 126, 132, 138, 144, 152, 160, 168, 176, 184, 192, 200, 208];

/**
 * The largest tempo step at this speed (owner 2026-11-27: "clean at 60 - up 20 %; clean at 100 - not straight 20 %"):
 * 20 % up to 2 notes a second, falling smoothly with the speed - about 12 % at 3, 7 % at 5, 4 % at 8 nps (never under 3.5 %).
 * A perfect take earns all of it; how clean the take was (stepQuality) scales it (keyCoach gradedUp). Defined here (stages.ts
 * re-exports it) so the ladder can read the miss grade without an import cycle. SPEC-TEMPO-ARC Phase 1: a thin call into
 * the one tempo arc (tempoArc.ts arcShareAt: D′ from the fast branch, κ = h = 1, ν₀ = 2) — the same share to the last bit.
 */
export function stepCap(nps: number): number {
  return arcShareAt(nps);
}

/** The staircase's ratio: a miss costs this many expected steps (PI §6.1; owner 2026-12-06: one, was 4). */
export const MISS_STEPS = 1;
/** …never more than this share of the tempo (owner 2026-12-06: 5 %, was 15 %). On the metronome marks the drop lands on
 *  the mark at or above the dropped tempo — one mark at least, never a further mark down (keyCoach missDrop). */
export const MISS_MAX = 0.05;
/** The expected climb per clean take: half the largest step at that speed (a typical take is not perfect). */
export const expectedStep = (nps: number, cap: (nps: number) => number = stepCap): number => cap(nps) / 2;
/** The share a miss takes off at this speed (notes per second): one expected step, capped at 5 %. */
export const missShare = (nps: number, cap: (nps: number) => number = stepCap): number => Math.min(MISS_MAX, MISS_STEPS * expectedStep(nps, cap));

/** The tempo after a miss (♩ at `npb` notes a beat): the measured drop, never below `floor`. Never higher than `bpm`. */
export function afterMiss(bpm: number, npb: number, floor = 30): number {
  const nps = (bpm * Math.max(0.25, npb)) / 60;
  return Math.max(Math.min(floor, bpm), Math.round(bpm * (1 - missShare(nps))));
}

/** Just under a tempo (♩): what follows a missed challenge is never at or over it, and nothing more is taken off. */
export const justUnder = (bpm: number): number => bpm - 1;

/** The tempo after an "almost": held (never up, never down). */
export const afterAlmost = (bpm: number): number => bpm;

/** SPEC-SPIRAL-PRACTICE §16.4 (owner 2026-12-06, the variation layer): a variation's first take (a dynamics lens, an
 *  approach lick) is played this far under the straight tempo, or at its own re-entry tempo when that is lower. */
export const VARY_SHARE = 0.85;
/** The speed (nps) of a variation's first take: min(VARY_SHARE x the straight take's speed, the re-entry speed). */
export const varyNps = (straight: number, reentry?: number): number => Math.min(straight * VARY_SHARE, reentry && reentry > 0 ? reentry : Infinity);


/**
 * Owner 2026-12-06 (SPEC-CLIMB-SYNC §9): a take that is not clean but earns no tempo penalty — the right notes in the wrong
 * octave as a whole (`octave.only`, analyze.ts), or only 1–2 wrong / missing notes with the rest within "almost" (`slip`),
 * or every note right but the take ran away from the click (`drift.only`, L-143: rushing is named, never cured by "slower").
 * Or a straight item was played swung, and nothing else was wrong (`swung.only`, owner 2026-12-25).
 * It counts as not clean; the coaches hold the tempo as after "almost" ("X wrong, again").
 * On a route whose timing was not calibrated, right notes whose time alone wavered (`timeAlone`): it counts by its notes.
 * An improvisation that filled its rest bars, or left its own empty (`playRestMiss`): slower is no cure for that.
 * An improvisation whose only fault was the shape of its line or the same line again (`lineOnly`): slower writes neither a singing line nor a new one.
 * L-134 (owner 2026-12-07): one hand played cleanly where both were asked (`oneHand`) is another exercise, not a miss: held.
 */
export const noTempoPenalty = (m: Partial<Pick<TakeMetrics, 'octave' | 'slip' | 'drift' | 'ratio' | 'swung' | 'oneHand' | 'timeAlone' | 'playRestMiss' | 'lineOnly'>> & Pick<TakeMetrics, 'verdict'>): boolean => m.verdict !== 'clean' && (!!m.octave?.only || !!m.slip || !!m.drift?.only || !!m.ratio?.only || !!m.swung?.only || !!m.oneHand || !!m.timeAlone || !!m.playRestMiss || !!m.lineOnly);

// ── SPEC-CLIMB-SYNC §9.2a (owner 2026-12-06): the size of the drop follows the size of the miss ───────────────────────────
// "2 right notes out of 17 is not the same miss as 16 out of 17", and a fast tempo deserves more forgiveness. One pure
// grade for every coach (the key session, the family coach, list runs, the ladder): hold / one / two / reset. §9.2's single
// mark is the middle grade ("one").

/** The grades, mildest first. */
export const GRADES = ['hold', 'one', 'two', 'reset'] as const;
export type MissGradeName = (typeof GRADES)[number];
/** "one": at least this share of the written notes right (a wrong key counts once). */
export const ONE_RIGHT = 0.75;
/** "two": at least this share right; under it, "reset". */
export const TWO_RIGHT = 0.5;
/** "hold" needs every other factor within "almost" (a multiple of its band threshold, analyze.ts). */
export const HOLD_WORST = 1.5;
/** Well under a mastered tempo: at or under this share of the item's reliable tempo the first miss is held. */
export const MASTERED_SHARE = 0.85;
/** Fatigue: after this many clean takes in the visit… */
export const FATIGUE_CLEANS = 3;
/** …this many misses in a row with a falling share right → a short-break suggestion, not a further drop. */
export const FATIGUE_MISSES = 3;

/** The free slips at this tempo band (analyze tempoBand: T1–T2 / T3–T4 / T5+) and length: max(1, round(n / 16 × k)). */
export function freeSlips(n: number, band: number): number {
  const k = band <= 2 ? 1 : band <= 4 ? 1.5 : 2;
  return Math.max(1, Math.round((Math.max(0, n) / 16) * k));
}

/**
 * The visit's memory a coach keeps per item (the item being played now): misses in a row, their shares right, the bars of
 * the last miss and the clean takes of the visit. A new item starts a new memory (nextMissRun).
 */
export interface MissRun {
  id: string;
  /** Misses in a row (not clean, not "almost"; the octave / drift / warm-up holds are no evidence and leave it). */
  run: number;
  /** The share right of those misses, oldest first (the last FATIGUE_MISSES). */
  rights: number[];
  /** The bars (0-based) of the last miss's wrong / missing notes; null = none known. */
  bars: number[] | null;
  /** Clean takes of the item in this visit. */
  cleans: number;
  /** The speed (nps) of the last counted miss, and the counted misses in a row at that speed: §9.2a's repeat escalation is
   *  "the second miss in a row at one step" — a miss after the tempo changed is a first miss there. */
  nps?: number;
  same?: number;
}

/** Two speeds are one step (the same tempo) within this share. */
const SAME_STEP = 0.005;
const sameStep = (a?: number, b?: number): boolean => a !== undefined && b !== undefined && a > 0 && b > 0 && Math.abs(a - b) / b <= SAME_STEP;

export interface MissCtx {
  /** The written notes of the take (default: perNote's length, else 16). */
  n?: number;
  /** The take's speed, notes a second (default m.nps). */
  nps?: number;
  /** The item's best clean speed (ever and today), nps. */
  best?: number;
  /** Today's last clean speed of this item, nps. */
  lastClean?: number;
  /** The item's reliable (reached) speed, nps. */
  reliable?: number;
  /** The visit's memory before this take (null: a new item). */
  run?: MissRun | null;
  /** The bars of this take's misses (missBars). */
  bars?: number[] | null;
  /** A cold first take or a warm-up: never a drop (PI §6.2א). */
  warm?: boolean;
  /** The start tempo of the item today (nps; the coach's start, the run's first take): a "reset" with no clean take today
   *  goes back to it (stepCtx's `start` spreads here). */
  start?: number;
}

export interface MissGrade {
  /** The grade after the context rules. */
  grade: MissGradeName;
  /** The grade from the take alone (its notes right, its other factors). */
  base: MissGradeName;
  /** Why the grade is what it is. */
  why: 'clean' | 'almost' | 'warm' | 'octave' | 'drift' | 'ratio' | 'hand' | 'time' | 'pattern' | 'line' | 'free' | 'size' | 'repeat' | 'mastered' | 'spot' | 'rest';
  /** The share of written notes played right. */
  right: number;
  /** The free slips this take was allowed. */
  free: number;
  /** No tempo below this (nps): today's last clean tempo (a "two", a "reset", any miss above the best clean). */
  floor?: number;
  /** "reset": back to today's last clean tempo of the item (nps); absent = the coach's start tempo. */
  to?: number;
  /** "reset": what `to` is: today's last clean tempo ('clean'), the item's start tempo ('start': no clean take today yet),
   *  or neither (absent: two drops from the take). The line (missGradeLine) names exactly this. */
  anchor?: 'clean' | 'start';
  /** "reset": the coach OFFERS "Show me" (one tap plays the demo; playing again skips it). Never played by itself. */
  showMe?: true;
  /** A reset at (or under) today's last clean tempo: the coach may offer hands separately or no click (never forces). */
  floorHelp?: true;
  /** The same bar missed twice, the rest clean: a spot fix on this bar (0-based) replaces the drop; the tempo holds. */
  spot?: number;
  /** Fatigue: a short-break suggestion, not a further drop. */
  rest?: true;
  /** Counted as a miss in a row (nextMissRun). */
  counts: boolean;
}

const gi = (g: MissGradeName): number => GRADES.indexOf(g);
const clampG = (i: number): MissGradeName => GRADES[Math.max(0, Math.min(GRADES.length - 1, i))];

/** The bars (0-based) of a take's wrong / missing written notes, in `barOf` (slice.ts barOfBeat on the drill played). */
export function missBars(m: Partial<Pick<TakeMetrics, 'perNote'>>, barOf: (beat: number) => number): number[] {
  const out = new Set<number>();
  for (const r of m.perNote ?? []) if (!r.ok) out.add(barOf(r.exp.beat));
  return [...out].sort((a, b) => a - b);
}

export type GradeMetrics = Pick<TakeMetrics, 'verdict' | 'accuracy' | 'wrong' | 'missing'> & Partial<Pick<TakeMetrics, 'hesitations' | 'nps' | 'octave' | 'slip' | 'drift' | 'ratio' | 'swung' | 'oneHand' | 'timeAlone' | 'playRestMiss' | 'lineOnly' | 'worst' | 'timingFail' | 'perNote'>>;

/**
 * SPEC-CLIMB-SYNC §9.2a: the grade of a take that was not clean. Pure.
 * - hold: wrong + missing (a wrong key once) ≤ the free slips, every other factor within "almost" — and the takes that
 *   earn no tempo penalty (the right notes in the wrong octave, a run-away from the click with every note right);
 * - one: ≥ 75 % of the written notes right; two: ≥ 50 %; reset: under 50 %.
 * Context (one step at most, in total): well under a mastered tempo the first miss is one step milder; the second miss in
 * a row one step harsher (never the first). The same bar twice (the rest clean) is a spot fix, fatigue a break — both hold.
 */
export function missGrade(m: GradeMetrics, ctx: MissCtx = {}): MissGrade {
  const right = Math.max(0, Math.min(1, Number.isFinite(m.accuracy) ? m.accuracy : 0));
  const n = ctx.n ?? (m.perNote?.length || 16);
  const nps = ctx.nps ?? m.nps ?? 0;
  const free = freeSlips(n, tempoBand(nps));
  const held = (why: MissGrade['why'], base: MissGradeName = 'hold', counts = false): MissGrade => ({ grade: 'hold', base, why, right, free, counts });
  if (m.verdict === 'clean') return held('clean');
  if (m.verdict === 'almost') return held('almost');
  if (ctx.warm) return held('warm');
  if (m.octave?.only) return held('octave');
  if (m.drift?.only) return held('drift');
  // owner 2026-12-20: a dotted item played at another ratio (2:1 for 3:1) and right otherwise: slowing down makes a ratio worse,
  // so the tempo holds and the model is on offer (Show me)
  // (and owner 2026-12-25: a straight item played swung, and right otherwise; with wrong notes or a loose time besides it is a miss as before)
  if (m.ratio?.only || m.swung?.only) return { ...held('ratio'), showMe: true };
  if (m.oneHand) return held('hand');
  if (m.timeAlone) return held('time');
  if (m.playRestMiss) return held('pattern');
  if (m.lineOnly) return held('line');
  const slips = Math.max(m.wrong ?? 0, m.missing ?? 0);
  // analyze.ts `worst`; absent on older / synthetic metrics, a "not" take is read as past "almost" unless analyze called it
  // a slip (the rule before §9.2a)
  const worst = m.worst ?? (m.slip ? 1 : HOLD_WORST + 0.5);
  // timing only (every note right): it drops only when a factor is past the miss threshold — drift alone holds (L-143)
  const base: MissGradeName =
    slips <= free && worst <= HOLD_WORST + 1e-9 && ((m.hesitations ?? 0) <= 1 || slips === 0) ? 'hold' : right >= ONE_RIGHT - 1e-9 ? 'one' : right >= TWO_RIGHT - 1e-9 ? 'two' : 'reset';
  const run = ctx.run ?? null;
  const prior = run?.run ?? 0;
  const bars = ctx.bars ?? null;
  // the same spot twice: one bar both times, the rest of the take clean — a spot fix on it replaces the drop
  if (base !== 'hold' && bars?.length === 1 && run?.bars?.length === 1 && run.bars[0] === bars[0] && prior >= 1 && worst <= 1 + 1e-9) return { ...held('spot', base, true), spot: bars[0] };
  // fatigue: ≥ 3 clean takes in the visit, then 3 misses in a row with a falling share right — a break, not a drop
  if (run && run.cleans >= FATIGUE_CLEANS && prior >= FATIGUE_MISSES - 1) {
    const rs = [...run.rights.slice(-(FATIGUE_MISSES - 1)), right];
    if (rs.length >= FATIGUE_MISSES && rs.every((x, i) => i === 0 || x < rs[i - 1] - 1e-9)) return { ...held('rest', base, true), rest: true };
  }
  const under = !!ctx.reliable && nps > 0 && nps <= MASTERED_SHARE * ctx.reliable + 1e-9;
  let delta = 0;
  let why: MissGrade['why'] = base === 'hold' ? 'free' : 'size';
  // the repeat: the second counted miss in a row at the same step (a run from before `nps` / `same` existed counts as one)
  const priorSame = !run ? 0 : run.nps === undefined ? prior : sameStep(run.nps, nps) ? (run.same ?? prior) : 0;
  if (under && prior === 0) delta = -1;
  else if (priorSame >= 1 && !under) delta = 1;
  const grade = clampG(gi(base) + delta);
  if (gi(grade) < gi(base)) why = 'mastered';
  else if (gi(grade) > gi(base)) why = 'repeat';
  const out: MissGrade = { grade, base, why, right, free, counts: true };
  const last = ctx.lastClean && ctx.lastClean > 0 ? ctx.lastClean : undefined;
  const above = !!ctx.best && nps > ctx.best + 1e-6;
  // (a last clean at or above the take's tempo leaves no room above it: the drop is not floored there)
  if (last !== undefined && last < nps - 1e-6 && (grade === 'two' || grade === 'reset' || (above && grade !== 'hold'))) out.floor = last;
  if (grade === 'reset') {
    out.showMe = true;
    if (last !== undefined) {
      out.to = Math.min(nps, last);
      out.anchor = 'clean';
      if (nps <= last + 1e-6) out.floorHelp = true;
    } else if (ctx.start && ctx.start > 0 && ctx.start < nps - 1e-6) {
      out.to = ctx.start;
      out.anchor = 'start';
    }
  }
  return out;
}

/**
 * The take's verdict as the tempo reads it (AUDIT-UNIFY §2): clean climbs, "almost" — and a miss graded hold (a slip, the
 * octave, one hand alone, a spot fix, a break) — holds, a counted miss drops. Every coach reads this, never a remap of its own.
 */
export function stepVerdict(m: Pick<TakeMetrics, 'verdict'> & Partial<Pick<TakeMetrics, 'octave' | 'slip' | 'drift' | 'ratio' | 'swung' | 'oneHand' | 'timeAlone' | 'playRestMiss' | 'lineOnly'>>, g: Pick<MissGrade, 'grade'> | null | undefined): 'clean' | 'almost' | 'miss' {
  if (m.verdict === 'clean') return 'clean';
  if (m.verdict === 'almost') return 'almost';
  return (g ? g.grade === 'hold' : noTempoPenalty(m)) ? 'almost' : 'miss';
}

/** The visit's memory after a take of `itemId` graded `g` (missGrade; null for a clean / "almost" take). Pure. */
export function nextMissRun(prev: MissRun | null | undefined, itemId: string, verdict: TakeMetrics['verdict'], g: MissGrade | null, bars: number[] | null = null, nps?: number): MissRun {
  const r: MissRun = prev && prev.id === itemId ? { ...prev, rights: [...prev.rights] } : { id: itemId, run: 0, rights: [], bars: null, cleans: 0 };
  const fresh = { run: 0, rights: [], bars: null, nps: undefined, same: 0 };
  if (verdict === 'clean') return { ...r, ...fresh, cleans: r.cleans + 1 };
  if (verdict === 'almost') return { ...r, ...fresh };
  if (!g || !g.counts) return r;
  // a break suggested: the count starts over; a spot fix given: that bar is being worked on (not "twice" again at once)
  if (g.rest) return { ...r, ...fresh };
  const same = sameStep(r.nps, nps) ? (r.same ?? 0) + 1 : 1;
  return { ...r, run: r.run + 1, rights: [...r.rights, g.right].slice(-FATIGUE_MISSES), bars: g.spot !== undefined ? null : bars, ...(nps !== undefined ? { nps, same } : {}) };
}

/**
 * A musical floor for a passage's tempo (owner 2026-12-09, Behr "In May" at level 0 opened at ♩32: "so slow it is harder,
 * not easier"; then: "it must follow the density of the notes in the given passage — 32nds may be practised at ♩30, In May
 * can't"). Slowing helps only while the line still moves: on the one rule's speed scale (stepCap) the slow regime is below
 * 2 notes a second, where a tempo step is already its largest (20 %); below that the notes stop being a line. So no
 * passage starts or drops below 2 notes a second of ITS OWN common note value (`beatsPerNote`: the shortest note value
 * common in the passage, in beats — passageNoteValue). There is no fixed ♩ floor: a quarter-note line floors at ♩120, a
 * 16th line at ♩30, 32nds at ♩15. Never above 80 % of the target: a floor at the target leaves no ladder and no step back
 * after a miss (simulated 2026-12-09 on "In May", quarters at its ♩96: a floor at ♩96 made every take the target — no
 * simulated learner reached it in 42 days, the longest miss run 127 takes); so a slow quarter-note piece keeps the
 * top fifth of its tempo to climb (In May: ♩77, 1.3 notes a second). Whole ♩.
 */
export const FLOOR_NPS = 2;
export const FLOOR_MAX_SHARE = 0.8;
export function musicalFloor(target: number, beatsPerNote: number): number {
  return Math.max(1, Math.min(Math.round(target * FLOOR_MAX_SHARE), Math.round(FLOOR_NPS * 60 * Math.max(1 / 64, beatsPerNote))));
}
/**
 * The passage's common note value in beats: the shortest gap between onsets that makes at least a quarter of its gaps
 * (a run of 16ths in a passage of quarters makes it a 16th passage only when the 16ths are common, not for one ornament);
 * the median gap when no value is that common; 1 beat for a passage with fewer than two onsets. Pure.
 */
export function passageNoteValue(onsets: readonly number[]): number {
  const xs = [...new Set(onsets.map((x) => Math.round(x * 48)))].sort((a, b) => a - b);
  const gaps = xs.slice(1).map((x, i) => x - xs[i]).filter((g) => g > 0);
  if (!gaps.length) return 1;
  const sorted = [...gaps].sort((a, b) => a - b);
  for (const g of [...new Set(sorted)]) if (gaps.filter((x) => Math.abs(x - g) <= 1).length * 4 >= gaps.length) return g / 48;
  return sorted[sorted.length >> 1] / 48;
}

/** The lowest tempo any drop goes to (♩). */
export const MIN_BPM = 30;
/** The floor of a drop from `bpm`: the item's start tempo (♩; at least MIN_BPM), never above the take itself. */
export const floorBpm = (bpm: number, start?: number): number => Math.min(bpm, Math.max(MIN_BPM, start ?? MIN_BPM));

/** The speed (nps) after a graded miss at `at`: hold — the same; one / two — one / two of the one rule's drops, floored at
 *  `floor`; reset — `to` (today's last clean, else today's start), else two drops; never above `at`. Pure. */
export function dropNps(at: number, g: Pick<MissGrade, 'grade' | 'floor' | 'to'>, cap: (nps: number) => number = stepCap): number {
  if (g.grade === 'hold') return at;
  const one = at * (1 - missShare(at, cap));
  const two = one * (1 - missShare(one, cap));
  let nps = g.grade === 'one' ? one : two;
  if (g.grade === 'reset') nps = g.to ?? two;
  else if (g.floor !== undefined) nps = Math.max(nps, g.floor);
  return Math.min(at, nps);
}

/**
 * The whole-♩ tempo after a graded miss (the family coach, list runs): hold — the same; one — afterMiss (one mark's share);
 * two — twice that; reset — `to` (missGrade: today's last clean, else today's start from its ctx), else two drops; never
 * above the take. A one / two is floored at `floor` (today's last clean) and at ♩30. `npb` notes a beat.
 */
export function missBpm(bpm: number, npb: number, g: Pick<MissGrade, 'grade' | 'floor' | 'to'>): number {
  if (g.grade === 'hold') return bpm;
  const toBpm = (nps?: number) => (nps === undefined ? undefined : Math.round((nps * 60) / Math.max(0.25, npb)));
  const one = afterMiss(bpm, npb, MIN_BPM);
  const two = afterMiss(one, npb, MIN_BPM);
  let out = g.grade === 'one' ? one : two;
  if (g.grade === 'reset') out = toBpm(g.to) ?? two;
  const fl = toBpm(g.floor);
  if (fl !== undefined && g.grade !== 'reset') out = Math.max(out, fl);
  return Math.min(bpm, Math.max(Math.min(bpm, MIN_BPM), out));
}

/** "Slower" (a button, a loop of the bar, a hands-free redo after a miss): two of the one rule's drops (§9.2b) — about
 *  10 % at a slow tempo, less when fast — never under the item's start tempo `start` (floorBpm). `npb`: the drill's notes
 *  per beat (♩ × npb / 60 = nps). */
export const slowerBpm = (bpm: number, npb: number, start: number | undefined): number => Math.max(floorBpm(bpm, start), missBpm(bpm, npb, { grade: 'two' }));

/** Acceptance 2026-12-08: a "Slower" offer only when it is slower — at the item's start tempo (its floor) it would name
 *  the take's own tempo ("Try at ♩66?" after a take at ♩66). */
export const slowerOffer = (bpm: number, npb: number, start: number | undefined): number | null => {
  const s = slowerBpm(bpm, npb, start);
  return s < bpm ? s : null;
};

/** S-100 (owner 2026-12-08): what a missed take offers to go easier — a slower tempo, or at the item's start tempo (where
 *  nothing slower exists) one take in free time (untimed), when the item has a free-time stage (`freeOk`). */
export function easierOffer(bpm: number, npb: number, start: number | undefined, freeOk: boolean): { slower: number } | { free: true } | null {
  const s = slowerOffer(bpm, npb, start);
  if (s !== null) return { slower: s };
  return freeOk ? { free: true } : null;
}

// ── SPEC-PRACTICE-LOOP P8 (§1.2 spot, §2.2 "Stall guards"): ONE frustration ladder for every module ─────────────────────
// What a run of misses on one unit does — narrow → untimed → leave it (park / move on / today's limit) — is decided here,
// once, parameterised by the unit kind; each module only carries the decision out on its own state:
//   - 'segment' (the piece's visit, piece/bps.ts): far under "almost" (spot accuracy < 0.7) or a miss at the musical floor
//     → an untimed pass first; 2 misses in a row → narrow to the failing bar and its entry; 3 → a stall (a zoom run now):
//     the 2nd stall today narrows the segment's next visit, the 3rd parks it (tomorrow's first visit).
//     The step-down (SPEC-VARIATION-STEPS §2, owner 2026-12-14) replaces the old floor rescue: 2 not-clean takes in a row
//     AT the floor, or 3 misses in a row (challenge.ts stepDue), never a silent drop — one easier take (`ease`) first, then
//     the return (challenge.ts stepEasy); at most STEP_MAX a session, after that the unit is left (park).
//   - 'item' (the key session's stage, keyCoach.ts): STEP_TAKES takes on one step, or a step back that fails again → today's
//     limit; a step-down (stepDue) → one easier take (hands separately on a piano RL item, else free time), then the
//     return; after STEP_MAX step-downs → today's limit.
//   - 'lead' / 'key' (the family coach, coach.ts: a lead-in, a key of the step): MISSES_TO_PARK misses → leave it (parked
//     as a weak spot to revisit).
//   - 'list' (hands-free list runs: Drills, Licks, Encore; retryStep below): HOLDS_BACK holds at one tempo → one mark
//     back; MOVE_ON not-clean takes in a row → on to the next item.
// The counts are the modules' existing constants (none tuned); the tempo of each take stays the one tempo rule's (missBpm).

/** The ladder's counts per unit kind (the modules' constants, re-exported under their old names). */
export const FRUSTRATION = {
  segment: { narrow: 2, stall: 3, narrowStall: 2, parkStall: 3, farAcc: 0.7 },
  item: { stepTakes: 6 },
  key: { park: 3 },
  list: { holdsBack: 3, moveOn: 3 },
  /** A fixed tempo grid (the voice's run rungs): misses in a row at one step before it steps down. */
  grid: { down: 2 },
  /** Takes at one tempo with no climb before the unit counts as on a plateau (the family coach saves the best and moves
   *  on; a list item's challenge hazard doubles: g_stuck) — one count for both. */
  plateau: 3,
} as const;
export type FrustUnit = Exclude<keyof typeof FRUSTRATION, 'plateau' | 'grid'>;
/** The step-down's easier take (SPEC-VARIATION-STEPS §2.3): ONE axis off, else the module's own easier step. */
export type Ease = { kind: 'axis'; axis: string; mark: string } | { kind: 'untimed' } | { kind: 'hands' } | { kind: 'narrow' } | { kind: 'lh' } | { kind: 'ornaments' };
/** Step-downs per unit (combination) per session; a third trigger leaves the unit (SPEC-VARIATION-STEPS §2.6, guess). */
export const STEP_MAX = 2;
/** Where a miss puts the unit on the ladder (several can hold at once on a piece visit: untimed and narrow). */
export interface FrustStep {
  /** The easier take owed before the next take of the unit (SPEC-VARIATION-STEPS: the step-down, or the piece's own far
   *  / narrow triggers); `step`: it is a step-down (stepDue fired), whose return is owed (challenge.ts stepEasy). */
  ease?: Ease;
  step?: 'floor' | 'run';
  /** Narrow the span to the failing part (the piece: the worst bar and its entry). */
  narrow?: true;
  /** One mark back at the same unit (a list's run of holds). */
  back?: true;
  /** Leave the unit: 'stall' (a zoom run now; the piece), 'narrowNext' (the 2nd stall: its next visit narrowed), 'park'
   *  (the 3rd stall, or the family coach's weak spot), 'next' (a list moves on), 'limit' (today's limit, key session). */
  leave?: 'stall' | 'narrowNext' | 'park' | 'next' | 'limit';
}
/** The counts a unit's misses are read from (each module passes what it keeps). */
export interface FrustIn {
  /** Misses (not-clean takes) in a row on the unit — on a visit, a key, a step or a list item. */
  misses: number;
  /** Holds at one tempo in a row (lists). */
  holds?: number;
  /** Stalls today on this segment, this one included (piece). */
  stalls?: number;
  /** The take was far under "almost" (piece: spot accuracy under FRUSTRATION.segment.farAcc). */
  far?: boolean;
  /** The take was at the unit's floor (the musical floor; the key session's lowest tempo). */
  atFloor?: boolean;
  /** An untimed pass was already given on this visit (piece: freeTakes > 0): the far trigger asks no second one. */
  helped?: boolean;
  /** The step-down due on this take (challenge.ts stepDue: 'floor' T1, 'run' T2), or none. */
  step?: 'floor' | 'run' | null;
  /** Step-downs already given to this unit this session (STEP_MAX: then the unit is left, no loop). */
  steps?: number;
  /** The easier step this unit has (SPEC-VARIATION-STEPS §2.3): the axis pickStepDown chose, else hands separately (a
   *  piano RL item), else free time (`freeOk` false: none). */
  axis?: { axis: string; mark: string } | null;
  hands?: boolean;
  freeOk?: boolean;
  /** Takes on this step (key session). */
  stepTakes?: number;
  /** A step back that failed again (key session). */
  backFailed?: boolean;
  /** The span can be narrowed (more than one bar) and was not yet (piece). */
  canNarrow?: boolean;
  /** The list stays on the item (the last one, not at its target: `stay`). */
  stay?: boolean;
}
/** The one frustration ladder (pure): the step a miss puts the unit on. */
export function frustration(unit: FrustUnit, c: FrustIn): FrustStep {
  const out: FrustStep = {};
  // the step-down's easier step (§2.3): one axis off, else the unit's own easier step
  const ease = (dflt: Ease): Ease | null => (c.axis ? { kind: 'axis', ...c.axis } : c.hands ? { kind: 'hands' } : c.freeOk === false ? null : dflt);
  switch (unit) {
    case 'segment': {
      const F = FRUSTRATION.segment;
      // the piece's own far trigger (owner 2026-12-08): far under "almost" → an untimed pass first
      if (c.far && !c.helped) out.ease = { kind: 'untimed' };
      if (c.misses === F.narrow && c.canNarrow) out.narrow = true;
      if (c.step) {
        // a step-down (2 at the floor, 3 in a row): never a silent drop — the easier take first (narrowed too when the
        // span can narrow); after STEP_MAX of them the unit is left for the session (no loop)
        if ((c.steps ?? 0) >= STEP_MAX) return c.canNarrow && out.narrow ? out : { leave: 'park' };
        const e = ease({ kind: 'untimed' });
        if (e) return { ...out, ease: e, step: c.step };
      }
      if (c.misses >= F.stall) {
        const n = c.stalls ?? 1;
        out.leave = n >= F.parkStall ? 'park' : n === F.narrowStall ? 'narrowNext' : 'stall';
      }
      return out;
    }
    case 'item': {
      const F = FRUSTRATION.item;
      if (c.step) {
        if ((c.steps ?? 0) >= STEP_MAX) return { leave: 'limit' };
        const e = ease({ kind: 'untimed' });
        if (e) return { ease: e, step: c.step };
        if (c.atFloor) return { leave: 'limit' };
      }
      if (c.backFailed || (c.stepTakes ?? 0) >= F.stepTakes) out.leave = 'limit';
      return out;
    }
    case 'key':
      if (c.misses >= FRUSTRATION.key.park) out.leave = 'park';
      return out;
    case 'list': {
      const F = FRUSTRATION.list;
      if (c.misses >= F.moveOn && !c.stay) return { leave: 'next' };
      if ((c.holds ?? 0) >= F.holdsBack) out.back = true;
      return out;
    }
  }
}

/**
 * The one ladder on a fixed tempo grid (SPEC-PRACTICE-LOOP P8, owner Q11: the voice's run rungs onto the shared rules; the
 * grid is the voice's profile, the rules are these). One result per step a session: a pass climbs one grid step (the
 * climb); a miss never climbs (I4) — at the grid's top it steps down at once (the top is the item's own tempo: a miss there
 * is not held), below it the FRUSTRATION.grid.down-th miss in a row at one step steps down one (the frustration ladder's
 * count); never under the grid's floor; 'none' leaves it. Pure.
 */
export function gridLadder<T extends number>(grid: readonly T[], at: T, result: 'pass' | 'miss' | 'none', misses: number): { at: T; misses: number } {
  const i = Math.max(0, grid.indexOf(at));
  if (result === 'none') return { at, misses };
  if (result === 'pass') return { at: grid[Math.min(grid.length - 1, i + 1)], misses: 0 };
  if (i === grid.length - 1) return { at: grid[Math.max(0, i - 1)], misses: 0 };
  return misses + 1 >= FRUSTRATION.grid.down ? { at: grid[Math.max(0, i - 1)], misses: 0 } : { at, misses: misses + 1 };
}

/** "Almost" / hold takes at one tempo before the run steps back one mark (keyCoach ALMOSTS_BACK): never the same take
 *  twice at one tempo indefinitely (owner). The one frustration ladder's count (FRUSTRATION.list). */
export const HOLDS_BACK = FRUSTRATION.list.holdsBack;
/** Takes in a row on one item that were not clean (holds included) before a list run moves on ("we'll come back to it"). */
export const MOVE_ON = FRUSTRATION.list.moveOn;
/** A list run's retry memory per item (hands-free in Drills, Licks, Encore): not-clean takes in a row, holds at one tempo. */
export interface RetryRun {
  id: string;
  /** Not-clean takes in a row (counted misses and holds alike): the move-on count. */
  misses: number;
  /** Holds ("almost", a hold grade) in a row at `bpm`. */
  holds: number;
  bpm: number;
}
/**
 * The one retry rule for list runs (§9.2a + owner "never the same take twice at one tempo indefinitely"): a clean take
 * clears it; a counted miss drops by its grade (missBpm); a hold plays again at the same tempo, and the HOLDS_BACK-th hold
 * at one tempo steps back one mark; the MOVE_ON-th not-clean take in a row moves on to the next item (unless `stay`). Every
 * drop floors at the item's start tempo (floorBpm): there a counted miss is played again at the same tempo (`again`), and the
 * line is said from this result (coachPhrases.ts retryLine). Pure.
 */
export function retryStep(prev: RetryRun | null | undefined, itemId: string, bpm: number, verdict: TakeMetrics['verdict'], g: MissGrade | null, o: { npb: number; start?: number; stay?: boolean }): { run: RetryRun | null; step: 'clean' | 'again' | 'slower' | 'back' | 'next'; bpm: number } {
  if (verdict === 'clean') return { run: null, step: 'clean', bpm };
  const r: RetryRun = prev && prev.id === itemId ? { ...prev } : { id: itemId, misses: 0, holds: 0, bpm };
  r.misses += 1;
  if (frustration('list', { misses: r.misses, stay: o.stay }).leave === 'next') return { run: null, step: 'next', bpm };
  const hold = verdict === 'almost' || !g || g.grade === 'hold';
  if (hold) {
    r.holds = Math.abs(r.bpm - bpm) < 0.5 ? r.holds + 1 : 1;
    r.bpm = bpm;
    if (!frustration('list', { misses: r.misses, holds: r.holds, stay: true }).back) return { run: r, step: 'again', bpm };
    const to = Math.max(floorBpm(bpm, o.start), missBpm(bpm, o.npb, { grade: 'one' }));
    return { run: { ...r, holds: 0, bpm: to }, step: to < bpm ? 'back' : 'again', bpm: to };
  }
  const to = Math.max(floorBpm(bpm, o.start), missBpm(bpm, o.npb, g));
  return { run: { ...r, holds: 0, bpm: to }, step: to < bpm ? 'slower' : 'again', bpm: to };
}

/**
 * The line of a graded miss that holds for a reason of its own (a spot fix, a break) or resets, EN / HE; null otherwise.
 * The one builder for every coach (drills, licks, pieces). A reset names what it really goes back to (owner rule never-bare-
 * not-yet: the measured value + the next step): today's last clean tempo when there is one, else the start tempo and what
 * comes next (then a step up), else the two-drop step. `bpm` = the tempo it goes back to (♩). `short`: the compact forms for a
 * result line that has no room for the full one (the coach picks them by the words left, coach.ts).
 */
export function missGradeLine(g: MissGrade, bpm?: number, short = false): { en: string; he: string } | null {
  if (g.spot !== undefined) return { en: `Bar ${g.spot + 1} alone, then again`, he: `תיבה ${g.spot + 1} לבד, ואז שוב` };
  if (g.rest) return { en: 'A short break? Resume when ready', he: 'הפסקה קצרה? ממשיכים כשמוכנים' };
  if (g.grade !== 'reset') return null;
  const at = bpm !== undefined && Number.isFinite(bpm) && bpm > 0 ? bpm : undefined;
  // the short forms (L-127: one short line; the coach says the tempo itself in the same line, so no number and no "then a step up"):
  // the same three anchors, in at most five words
  if (short) {
    return g.anchor === 'clean'
      ? { en: 'Back to last clean tempo', he: 'חוזרים לטמפו הנקי האחרון' }
      : g.anchor === 'start'
        ? { en: 'Back to start tempo', he: 'חוזרים לטמפו ההתחלה' }
        : { en: 'Two steps slower', he: 'שני צעדים לאט יותר' };
  }
  if (g.anchor === 'clean') {
    return at !== undefined
      ? { en: `Back to your last clean tempo, ${tempoMark(at, 'en')}`, he: `חוזרים לטמפו הנקי האחרון, ${tempoMark(at, 'he')}` }
      : { en: 'Back to your last clean tempo', he: 'חוזרים לטמפו הנקי האחרון' };
  }
  if (g.anchor === 'start') {
    return at !== undefined
      ? { en: `Back to the start tempo, ${tempoMark(at, 'en')}, then a step up`, he: `חוזרים לטמפו ההתחלה, ${tempoMark(at, 'he')}, ואז עולים צעד` }
      : { en: 'Back to the start tempo, then a step up', he: 'חוזרים לטמפו ההתחלה, ואז עולים צעד' };
  }
  return at !== undefined
    ? { en: `Two steps slower, ${tempoMark(at, 'en')}, then a step up`, he: `שני צעדים לאט יותר, ${tempoMark(at, 'he')}, ואז עולים צעד` }
    : { en: 'Two steps slower, then a step up', he: 'שני צעדים לאט יותר, ואז עולים צעד' };
}

// ── SPEC-CLIMB-SYNC §9.2b (owner 2026-12-06): one tempo step, up and down, for every coach ───────────────────────────────
// "The climb must follow how perfect the take was, the same way the drop follows how bad it was." tempoStep is the one
// function: a clean take climbs by its quality (takeQuality × stepCap, the context factors in upNps), a miss drops by its
// grade (missGrade). Each caller keeps only its own grid (keyCoach the metronome marks, the coach and the piece whole ♩).

/** The stepQuality curve: 1 at ≤ 40 % of the band threshold, falling linearly to 0.15 at the threshold. */
const qScore = (x: number | null | undefined, lim: number): number | null => (x === null || x === undefined || !Number.isFinite(x) || !(lim > 0) ? null : Math.max(0.15, Math.min(1, 1 - ((x / lim - 0.4) / 0.6) * 0.85)));
/** q = the worst factor × WORST_W + the mean of the factors × (1 − WORST_W): the worst one leads. */
export const WORST_W = 0.6;
/** A hesitation inside a clean take caps q here. */
export const Q_CAP_STOP = 0.2;
/** SPEC-TAKE-VERDICT §3.1 (owner 2026-12-23): the notes' quality falls evenly from 1 with every note right to Q_MIN at this share. */
export const NOTES_JUST_CLEAN = 0.95;
export const Q_MIN = 0.15;
/** The share of a take's notes that broke their touch line: up to the first perfect, at the second Q_MIN (about 1 note in 25, 1 in 10;
 *  the owner's own takes: 1 in 27 on average, `docs/SPEC-CLIMB-SYNC.md` §9.2b). */
export const TOUCH_OUT_OK = 0.04;
export const TOUCH_OUT_MAX = 0.1;

export type QualityMetrics = Partial<Pick<TakeMetrics, 'verdict' | 'bpm' | 'nps' | 'timingSD' | 'handsAbs' | 'cvR' | 'cvL' | 'ioiCv' | 'velSD' | 'vsdGraded' | 'touchLine' | 'src' | 'bandHit' | 'r2' | 'kdr' | 'hesitations' | 'accuracy' | 'errors'>> & { perNote?: readonly unknown[] };

/**
 * The share of a take's written notes without an error: the ONE place the quality reads errors, from the take's own count
 * (verdict/take.ts rightShareOf: every error once, a wrong key, a note left out, a key added and a note at the wrong moment alike).
 * A take stored without its count reads its accuracy. Null when the take has no written notes.
 */
export const rightShare = (m: Pick<QualityMetrics, 'accuracy' | 'errors'>): number | null => rightShareOf(m);
/** The notes' own quality (SPEC-TAKE-VERDICT §3.1). */
export const notesQuality = (share: number): number => Q_MIN + (1 - Q_MIN) * Math.max(0, Math.min(1, (share - NOTES_JUST_CLEAN) / (1 - NOTES_JUST_CLEAN)));

/**
 * SPEC-TAKE-VERDICT §3, §9.2b: how clean a clean take was, 0.15…1 (0 for a take that wasn't clean), one function for every module.
 * The notes come first: every note right 1, just clean (95 %) 0.15, and no other measure lifts the take above them. Then what the
 * take measured, each against its band threshold (analyze.ts `thresholds`): the timing spread, the hands together, the evenness
 * of the fingers (IOI CV), of touch (touchLine.ts, MIDI; the plain velocity spread where a level is asked and no line was read),
 * the dynamics goal (in band, the crescendo's fit) and the note lengths against the articulation asked. What was not measured
 * is left out.
 */
export function takeQuality(m: QualityMetrics, drill?: Pick<Drill, 'startBpm' | 'goal' | 'notes' | 'beats'> | null): number {
  if (m.verdict !== undefined && m.verdict !== 'clean') return 0;
  const band = drill ? bandOfBpm(drill as Drill, m.bpm || drill.startBpm) : tempoBand(m.nps ?? 0);
  const th = thresholds(band);
  const goal = drill?.goal;
  const midi = m.src !== 'mic';
  const cv = Math.max(m.cvR ?? 0, m.cvL ?? 0, m.ioiCv ?? 0);
  const share = rightShare(m);
  const notes = share === null ? null : notesQuality(share);
  const line = midi ? m.touchLine : undefined;
  // (the notes are a ceiling, not one more voice in the mean: with every note right they would lift an uneven take)
  const fs = [
    qScore(m.timingSD, th.sd),
    qScore(m.handsAbs, th.hands),
    cv > 0 ? qScore(cv, th.cv) : null,
    line ? Math.min(qScore(line.dev, th.vsd) ?? 1, Math.max(Q_MIN, Math.min(1, 1 - ((line.out / line.n - TOUCH_OUT_OK) / (TOUCH_OUT_MAX - TOUCH_OUT_OK)) * (1 - Q_MIN)))) : m.vsdGraded && midi ? qScore(m.velSD, th.vsd) : null,
    m.bandHit !== null && m.bandHit !== undefined ? qScore(1 - m.bandHit, 0.15) : null,
    goal && (goal.dynamics === 'cresc' || goal.dynamics === 'dim-cresc') && m.r2 !== null && m.r2 !== undefined ? qScore(1 - m.r2, 0.2) : null,
    midi && m.kdr !== null && m.kdr !== undefined && goal?.articulation === 'staccato' ? qScore(m.kdr, 0.5) : null,
    midi && m.kdr !== null && m.kdr !== undefined && goal?.articulation === 'portato' ? qScore(m.kdr < 0.6 ? 0.6 - m.kdr : m.kdr > 0.8 ? m.kdr - 0.8 : 0, 0.1) : null,
  ].filter((x): x is number => x !== null);
  let q = fs.length ? WORST_W * Math.min(...fs) + (1 - WORST_W) * (fs.reduce((a, b) => a + b, 0) / fs.length) : (notes ?? 1);
  if (notes !== null) q = Math.min(q, notes);
  if ((m.hesitations ?? 0) > 0) q = Math.min(q, Q_CAP_STOP);
  return Math.round(q * 100) / 100;
}

/** The context of a climb, in notes a second: the item's best, a ceiling, the target, today's start, its reliable tempo. */
export interface UpCtx {
  best?: number;
  /** The item's own best clean (nps): a step from under it, halved near the best, still wins it back. */
  own?: number;
  ceil?: number;
  target?: number;
  /** Where today started on this item / rung: once today has climbed 25 % the step is × 0.6. */
  start?: number;
  /** The item's reliable (reached) tempo: at ≤ 85 % of it the cap doubles, up to it (catch-up). */
  reliable?: number;
  /** The learner's pace on the climb (learnerRate drillKnobs.stepMul): 1 (absent) – 1.15. */
  stepMul?: number;
  /** Octaves, tremolo, held fingers (handRisk.ts, owner 2026-12-24): the step is × SMALL_STEP. */
  small?: true;
  /** The largest step share at a speed (default stepCap). SPEC-TEMPO-ARC Phase 2: only the arc's shadow passes another
   *  (tempoArc.ts arcShare on the take's material), to log what the arc would choose; no live caller sets it (Q1). */
  cap?: (nps: number) => number;
}
/** Owner 2026-12-23: the quality scales the step AROUND the ordinary one. A clean take of quality Q_PLAIN_FROM…Q_PLAIN_TO is an ordinary
 *  clean take… */
export const Q_PLAIN_FROM = 0.3;
export const Q_PLAIN_TO = 0.5;
/** …and one that was only just clean (Q_MIN) earns this share of the ordinary step. */
export const Q_JUST_SHARE = 0.5;
/**
 * The step up (a share of the tempo) after a clean take of quality `q`, the one scale of every module: an ordinary clean take keeps
 * `plain` (its module's ordinary step: a drill's expectedStep, a piece's run step), a cleaner one gets more, up to `cap` (the largest
 * step at that speed, stepCap) for a perfect take, one that was only just clean gets less. (The first version, cap x q, cut every take
 * under perfect: near a learner's edge an ordinary clean take shrank, and the piece took longer to learn at every level.)
 */
export function gradedShare(plain: number, cap: number, q: number): number {
  if (q >= Q_PLAIN_TO) return plain + Math.max(0, cap - plain) * Math.min(1, (q - Q_PLAIN_TO) / (1 - Q_PLAIN_TO));
  if (q >= Q_PLAIN_FROM) return plain;
  return plain * (Q_JUST_SHARE + (1 - Q_JUST_SHARE) * Math.max(0, (q - Q_MIN) / (Q_PLAIN_FROM - Q_MIN)));
}
/** The step up of the figures that load a hand most (octaves, tremolo, held fingers): this share of the step any other exercise takes
 *  from the same tempo and the same take. A GUESS (docs/SPEC-HAND-LOAD.md §5.2: "halved", from the research's Tension row, a
 *  judgement); to be set again from the silent load log. The way back to a tempo already played clean, and the grid's least step
 *  (2 ♩, or one metronome mark), stay: a clean take always climbs. */
export const SMALL_STEP = 0.5;
/** Within this share of the best, a ceiling or the target the step is halved (near the edge). */
export const NEAR_EDGE = 0.1;
/** …by this factor (each edge it is near: the best, a ceiling, the target). */
export const NEAR_DAMP = 0.5;
/** Today's climb past this share of the day's start: the step × TODAY_DAMP. */
export const TODAY_CLIMB = 1.25;
export const TODAY_DAMP = 0.6;
/** Catch-up: at or under this share of the reliable tempo the cap doubles, up to the reliable tempo. */
export const CATCH_UP = 0.85;
/** L-150 (2026-12-08): precision eases the brakes. From this quality up a take counts as precise (every note right, the
 *  timing spread well inside its limit)… */
export const PRECISE_FROM = 0.6;
/** …fully precise at this quality… */
export const PRECISE_FULL = 0.95;
/** …and a fully precise take feels each brake (near an edge, today's climb) only to this power: 0.5 → ×0.71 for ×0.5. */
export const PRECISE_EASE = 0.5;
/** How precise a clean take was, 0..1 (0 at or under PRECISE_FROM, 1 at PRECISE_FULL and above). */
export const precisionOf = (q: number): number => Math.max(0, Math.min(1, (q - PRECISE_FROM) / (PRECISE_FULL - PRECISE_FROM)));
/** Owner Q12 (2026-12-09, default accepted): on the metronome marks a precise drill take — L-150's definition: its quality is
 *  PRECISE_FROM or above — rounds UP to the next mark within
 *  the step cap; every other take rounds down (keyCoach gradedUp). (The question was worded "quality ≥ 0.95": with no
 *  brake a take at 0.95–1 already wants about the whole step cap, so the mark above lies past the cap at almost every
 *  tempo and that threshold changed next to nothing — 14 of 296 mark × note-value cases in tests/preciseRoundUp.) */
export const isPreciseTake = (q: number): boolean => q >= PRECISE_FROM - 1e-9;

/** An item's own ceiling estimate counts this long (SPEC-CLIMB-SYNC §2.4; the coach's and the key session's 30 days). */
export const CEIL_FRESH_MS = 30 * 86_400_000;

/** What a caller knows of the item and the session for stepCtx; ♩ values in the item's own note value. */
export interface StepCtxIn {
  /** ♩ × npb / 60 = nps (the drill's notes per beat). */
  npb: number;
  now: number;
  /** The level's target ♩ (none above it: the climb past the target has no target edge). */
  targetBpm?: number;
  /** Where today started on this item (♩), for the +25 % today factor. */
  startBpm?: number;
  /** Session-side knowledge in nps that is sharper than the item record (the key session's rung best, a challenge
   *  ceiling): the larger best and the lower ceiling win. */
  bestNps?: number;
  ceilNps?: number;
  startNps?: number;
  targetNps?: number;
  /** The slowest counted miss on the item this session (nps): the catch-up never aims at a tempo missed today — once the
   *  learner missed at or under the reliable tempo today, it isn't reliable today (no catch-up). */
  missedNps?: number;
}

/**
 * §9.2b, the ONE way a caller builds the climb's context (owner 2026-12-06: every caller the same context): the item's
 * best clean (cleanBpm), its fresh ceiling estimate (`ceil`, ≤ 30 days), the target, where today started and the
 * reliable tempo (reached.ts) — all in nps. A piece passes a chunk as `{ cleanBpm }` only.
 */
/** Off since 2026-12-10: a challenge ceiling is never part of the climb (missed costs nothing). */
const SHARED_CHAL_CEIL_IN_CLIMB = false;
export function stepCtx(item: Partial<Pick<ItemState, 'itemId' | 'cleanBpm' | 'ceil' | 'history' | 'test' | 'last'>> | undefined, o: StepCtxIn): UpCtx {
  const k = Math.max(0.25, o.npb) / 60;
  const pos = (x?: number) => (x !== undefined && Number.isFinite(x) && x > 0 ? x : undefined);
  const own = pos(item?.cleanBpm ? item.cleanBpm * k : undefined);
  const best = own && o.bestNps ? Math.max(own, o.bestNps) : own ?? pos(o.bestNps);
  // owner 2026-12-10 (one challenge app-wide, src/engine/challenge.ts): a missed challenge's ceiling sizes only the next
  // challenge — it no longer damps the climb (the item's `ceil` and a session's ceilNps stay out of the context)
  const ceil = SHARED_CHAL_CEIL_IN_CLIMB ? (item?.ceil && o.now - Date.parse(item.ceil.at) <= CEIL_FRESH_MS ? pos(item.ceil.nps) : undefined) ?? pos(o.ceilNps) : undefined;
  const target = pos(o.targetNps) ?? pos(o.targetBpm ? o.targetBpm * k : undefined);
  const start = pos(o.startNps) ?? pos(o.startBpm ? o.startBpm * k : undefined);
  const rel = item && 'history' in item ? pos(reachedOf(item as ItemState, o.now) * k) : undefined;
  const reliable = rel && pos(o.missedNps) && o.missedNps! <= rel + 1e-9 ? undefined : rel;
  return { ...(best ? { best } : {}), ...(own ? { own } : {}), ...(ceil ? { ceil } : {}), ...(target ? { target } : {}), ...(start ? { start } : {}), ...(reliable ? { reliable } : {}), ...(smallStepId(item?.itemId) ? { small: true as const } : {}) };
}

/**
 * §9.2b: the next speed (nps, off any grid) after a clean take at `at` of quality `q`: the ordinary step scaled by it (gradedShare), halved near the
 * best (never short of the item's own best it starts under) / a ceiling / the target, × 0.6 once today climbed 25 %, doubled (up to the reliable tempo) when catching up from
 * ≤ 85 % of it; never past the target. The caller snaps it to its grid (at least one mark up).
 * A target the take already played clean at (or past) is behind the learner: neither an edge nor a cap. (Owner 2026-12-22,
 * ♩63 clean over a ♩54 target: the step answered ♩54, and every caller then climbed its smallest step, 2 ♩ at a time.)
 */
export function upNps(at: number, q: number, o: UpCtx = {}): number {
  // the learner's pace (learnerRate drillKnobs.stepMul, 1–1.15; 2026-12-08) scales the clean climb a little — never the
  // misses, the guards below, the target or the grid
  // (+22 % stays the hard ceiling of one step: stepCap's own top is 20 %)
  const cap = (o.cap ?? stepCap)(at);
  const p0 = Math.min(0.22, gradedShare(expectedStep(at, o.cap), cap, q) * Math.max(1, Math.min(1.15, o.stepMul ?? 1))) * (o.small ? SMALL_STEP : 1);
  let p = p0;
  const raw = at * (1 + p0);
  // L-150: at the same speed a precise take climbs more than a sloppy-clean one — the brakes below (near an edge, today's
  // climb) are eased by its precision; a sloppy-clean take feels them in full. Never above p0 (stepCap × q).
  const ease = 1 - PRECISE_EASE * precisionOf(q);
  const nearDamp = NEAR_DAMP ** ease;
  const todayDamp = TODAY_DAMP ** ease;
  const target = o.target && at < o.target - 1e-9 ? o.target : undefined;
  const near = (ref?: number) => !!ref && ref > 0 && Math.abs(raw - ref) / ref <= NEAR_EDGE + 1e-9;
  if (near(o.ceil)) p *= nearDamp;
  if (near(target)) p *= nearDamp;
  if (o.start && at >= o.start * TODAY_CLIMB) p *= todayDamp;
  // near the best the step is halved, but a step from under the item's OWN best clean still wins it back: a tempo this
  // item already played clean (a return a notch under, a drop) is not the edge — halved short of it, a spiral visit
  // stalled on the same three takes (2026-12-07). Another item's best (a key session's rung best) is still the edge.
  if (near(o.best)) p *= nearDamp;
  // (the undamped step decides: a target or ceiling right above the best must not halve the way back either)
  if (o.own && at < o.own && raw >= o.own) p = Math.max(p, o.own / at - 1);
  if (o.reliable && at <= CATCH_UP * o.reliable + 1e-9) p = Math.max(p, Math.min(2 * p0, o.reliable / at - 1));
  const want = at * (1 + p);
  return target && want >= target - 1e-9 ? target : want;
}

/** The climb of a typical clean take (quality 0.5: one expected step) with no context — a start set from a read-through,
 *  the wave just above a limit. Callers snap it to their grid. */
export const typicalUpNps = (at: number): number => upNps(at, 0.5);

export interface StepCtx extends MissCtx, UpCtx {
  /** The quality, when the caller has it already (else takeQuality(m, drill)). */
  q?: number;
  drill?: Pick<Drill, 'startBpm' | 'goal' | 'notes' | 'beats'> | null;
}
export interface TempoStep {
  /** The next speed, nps, off any grid (the caller snaps it). */
  nps: number;
  up: boolean;
  /** The clean take's quality (0 after a miss). */
  q: number;
  /** A miss's grade (§9.2a); null after a clean / "almost" take. */
  grade: MissGrade | null;
}

/**
 * §9.2b: THE tempo step — up after a clean take by its quality, held after "almost", down after a miss by its grade.
 * Pure. Speeds in notes a second (`ctx.nps`, default m.nps).
 */
export function tempoStep(m: GradeMetrics & QualityMetrics, ctx: StepCtx = {}): TempoStep {
  const at = ctx.nps ?? m.nps ?? 0;
  if (m.verdict === 'clean') {
    const q = ctx.q ?? takeQuality(m, ctx.drill);
    return { nps: upNps(at, q, ctx), up: true, q, grade: null };
  }
  if (m.verdict === 'almost') return { nps: at, up: false, q: 0, grade: null };
  const g = missGrade(m, { ...ctx, nps: at });
  return { nps: dropNps(at, g, ctx.cap), up: false, q: 0, grade: g };
}
