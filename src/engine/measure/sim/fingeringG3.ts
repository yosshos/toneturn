// SPEC-FINGERING G3 (§9.2.3, §18; F10): R2 vs passes. Seeded learners over 28 days, fingering on and off, at clean
// rates p = 0.5 and 0.7 at 0.95–1.0 × target, for `preTop` and non-`preTop` cells, under the decided Q8 (a) rule, with
// the pass-evidence attempts placed as §9.2.3's attempts-only window (one window per session, at most 2 attempts,
// stopping at the first clean one), the real number of countable attempts per planner and tempo (the key session's
// marks in eighths and triplets, the old coach's integer ♩, with the day's capped plain takes blocking), realistic
// visit frequencies per planner, H2's 12-visit shelving (paused while the hold binds), and one withheld sibling item.
// Common random numbers: every draw is indexed by (learner, day, session, take ordinal, tag), the same in both arms.
// The item pass is H2's V1 (ItemPassTracker). Pure.

import { ItemPassTracker, type Take } from './itemPass';
import { quantile } from './stats';
import { attemptTempi, type AttemptGrid } from '../../fingering/fingerLadder';
import { bpmOf, npsOf } from '../../fingering/marks';
import { MAELZEL } from '../../drills/stages';

/** A uniform draw in [0, 1) from the indices (a stateless hash: the same in both arms). */
export function crn(...xs: number[]): number {
  let h = 0x811c9dc5;
  for (const x of xs) {
    h ^= x | 0;
    h = Math.imul(h, 0x01000193);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
}

export type Planner = 'key' | 'rotation' | 'coach';
export interface G3Options {
  learners: number;
  days: number;
  /** The clean rate at 0.95–1.0 × target once the learner's warm ability is in the band. */
  p: number;
  preTop: boolean;
  /** On a microphone E rises only with reports (§9.4); on MIDI by the no-answer ramp too. */
  mic?: boolean;
  /** The item's target (♩, eighths). */
  target?: number;
  /** The withheld sibling's catalogue target (♩). */
  sibTarget?: number;
  seed?: number;
}

const PER = 2;
const GRID: Record<Planner, AttemptGrid> = {
  key: { kind: 'marks', pers: [2, 3], itemPer: 2 },
  rotation: { kind: 'marks', pers: [2, 3], itemPer: 2 },
  coach: { kind: 'integer', itemPer: 2 },
};
/** Visit frequencies (per practice session): the key session most days, the rotation and the old coach on others. */
const PLANNER_MIX: [Planner, number][] = [['key', 0.5], ['rotation', 0.2], ['coach', 0.3]];
const PRACTICE_DAY = 0.8;
const SECOND_SESSION = 0.25;
const SHELVE_VISITS = 12;
const CHECK_PASS = 0.84; // §11.3: share of clean takes with an unchanged fingering that pass the check

const markUp = (bpm: number) => MAELZEL.find((m) => m >= bpm + 2 - 1e-9) ?? bpm;
const markDown = (bpm: number) => [...MAELZEL].reverse().find((m) => m <= bpm - 2 + 1e-9) ?? bpm;
const marksBelow = (bpm: number, k: number) => {
  let x = bpm;
  for (let i = 0; i < k; i++) x = markDown(x);
  return x;
};

export interface LearnerResult {
  passDay: number | null;
  /** Practice days until the pass (the delay is measured in practice days). */
  passPracticeDay: number | null;
  shelvedDay: number | null;
  heldDays: number;
  shelvedWhileHeld: boolean;
  guardMisses: number;
  pendingExpired: boolean;
  attempts: number;
  attemptK: number[];
  withheldDays: number;
  withheldExempt: number;
  /** Days on which the withheld sibling's cell had no staircase cold take (the threshold estimate's staleness). */
  sibStaleDays: number;
}

/** One learner, one arm. */
export function runLearner(o: G3Options, i: number, on: boolean): LearnerResult {
  const T = o.target ?? 120;
  const band = 0.95 * T;
  const sibT = o.sibTarget ?? 132;
  const seed = o.seed ?? 1;
  const r = (...xs: number[]) => crn(seed, i, ...xs);
  // warm ability (♩): preTop already in the band; else starting well below it, one mark a practice day
  let W = o.preTop ? marksBelow(markUp(band), 0) : marksBelow(markUp(band), 4);
  let cleanBpm = o.preTop ? Math.max(band, W) : marksBelow(W, 1);
  // the hold: E below the band (the slip region), cap = E + 1 mark. preTop: the spec's example, a cell capped at ♩96 with
  // target ♩120 (E = ♩92, scaled to the target); not preTop: one mark below the warm ability at the hold's start
  let E = o.preTop ? marksBelow(markUp(band), 6) : markDown(W);
  let held = on;
  let confirms = 0;
  let lastConfirmDay = -1;
  const tr = new ItemPassTracker();
  let practiceDays = 0;
  let visits = 0;
  let shelvedDay: number | null = null;
  let heldDays = 0;
  let shelvedWhileHeld = false;
  let attempts = 0;
  const attemptK: number[] = [];
  let withheldDays = 0;
  let sibStale = 0;
  let sibBest = marksBelow(markUp(sibT * 0.95), 1);
  let passPracticeDay: number | null = null;
  const pClean = (bpm: number, cold: boolean) => {
    if (bpm >= band - 1e-9) return W >= band - 1e-9 ? o.p - (cold ? 0.05 : 0) : 0.15;
    return bpm <= W ? 0.92 - (cold ? 0.05 : 0) : 0.25;
  };
  for (let day = 0; day < o.days; day++) {
    if (r(day, 0, 0, 1) >= PRACTICE_DAY) continue;
    practiceDays++;
    if (held) heldDays++;
    const cap = held ? markUp(E) : Infinity;
    // the withheld sibling (R21-3): cap < 0.95 × its target and its clean best ≥ cap − 1 mark
    const withheld = held && cap < 0.95 * sibT && sibBest >= markDown(cap);
    if (withheld) {
      withheldDays++;
      sibStale++; // a non-main item gets no exempt take of its own (R24-2)
    } else sibBest = Math.max(sibBest, Math.min(cap, marksBelow(markUp(sibT * 0.95), r(day, 0, 0, 9) < 0.5 ? 0 : 1)));
    const sessions = 1 + (r(day, 0, 0, 2) < SECOND_SESSION ? 1 : 0);
    const playedToday: number[] = []; // capped plain / recovery tempi (nps): they block attempts
    let coldDone = false;
    for (let s = 0; s < sessions; s++) {
      if (shelvedDay !== null || tr.passedAt !== null) break;
      const x = r(day, s, 0, 3);
      let acc = 0;
      let planner: Planner = 'key';
      for (const [pl, w] of PLANNER_MIX) if (x < (acc += w)) {
        planner = pl;
        break;
      }
      const at0 = day * 24 + 9 + s * 5;
      let k = 0;
      // 1. the cold check (exempt): at max(staircase, 0.95 × target) once cleanBpm ≥ 0.95 × target (H2 §1.9)
      if (!coldDone) {
        coldDone = true;
        const probe = cleanBpm >= band - 1e-9;
        const tempo = probe ? Math.max(band, cleanBpm) : Math.min(cleanBpm, W);
        const clean = r(day, s, k++, 4) < pClean(tempo, true);
        const t: Take = { at: at0, day, clean, cold: true, firstColdOfDay: true, atTarget: probe };
        tr.add(t);
        if (clean) cleanBpm = Math.max(cleanBpm, tempo);
        // a confirmation: a clean cold check at ≥ G reported OK and passing the check, on 2 distinct days → retired
        if (held && probe && clean && r(day, s, 0, 5) < CHECK_PASS && day !== lastConfirmDay) {
          confirms++;
          lastConfirmDay = day;
          if (confirms >= 2) held = false;
        }
      }
      // 2. the plain climb: from 3 marks below the session's start, one mark per clean take, up to the target (off) or
      //    the cap (on); a miss ends it; at most 3 takes in the band
      let tempo = marksBelow(Math.min(Math.max(cleanBpm, W), T), 2);
      let bandTakes = 0;
      const ceilingNow = Math.min(T, held ? cap : T);
      for (let n = 0; n < 8; n++) {
        if (tempo > ceilingNow + 1e-9) break;
        const clean = r(day, s, k++, 6) < pClean(tempo, false);
        const inBand = tempo >= band - 1e-9;
        playedToday.push(npsOf(tempo, PER));
        tr.add({ at: at0 + 0.1 * (n + 1), day, clean, cold: false, firstColdOfDay: false, atTarget: inBand });
        if (clean) cleanBpm = Math.max(cleanBpm, tempo);
        if (inBand) bandTakes++;
        if (!clean || bandTakes >= 3) break;
        if (tempo >= ceilingNow - 1e-9) break;
        tempo = markUp(tempo);
      }
      // 3. the attempts window (on, held, Q8 (a)): cap within 2 marks of the band, or preTop, or the estimate in the band
      if (on && held) {
        const allowed = o.preTop || cap >= marksBelow(markUp(band), 2) - 1e-9 || W >= band;
        if (allowed) {
          const tempi = attemptTempi(npsOf(T, PER), GRID[planner], playedToday);
          attemptK.push(tempi.length);
          for (const nps of tempi) {
            attempts++;
            const bpm = bpmOf(nps, PER);
            const clean = r(day, s, 100 + k++, 7) < pClean(bpm, false);
            tr.add({ at: at0 + 2, day, clean, cold: false, firstColdOfDay: false, atTarget: bpm >= band - 1e-9 });
            if (clean) {
              cleanBpm = Math.max(cleanBpm, bpm);
              break;
            }
          }
        }
        // the shelving count advances only when the cell could pass in this visit (§9.2.5 rule 1)
        if (allowed || cap >= band) visits++;
      } else visits++;
      if (tr.passedAt === null && visits >= SHELVE_VISITS) {
        shelvedDay = day;
        if (held) shelvedWhileHeld = true;
      }
    }
    if (tr.passedAt !== null && passPracticeDay === null) passPracticeDay = practiceDays;
    // across days: the warm ability grows one mark a practice day (to the target); E rises ≤ 1 mark a day on clean top
    // takes that pass the check (MIDI, no answer needed), on a microphone only with an answered OK
    if (W < T) W = Math.min(T, markUp(W));
    if (held) {
      const raise = o.mic ? r(day, 0, 0, 8) < 0.5 : r(day, 0, 0, 8) < CHECK_PASS;
      if (raise) E = Math.min(markDown(T), markUp(E));
    }
  }
  return {
    passDay: tr.passedAt === null ? null : Math.floor(tr.passedAt / 24),
    passPracticeDay,
    shelvedDay,
    heldDays,
    shelvedWhileHeld,
    guardMisses: tr.counting.filter((c) => !c).length,
    pendingExpired: false,
    attempts,
    attemptK,
    withheldDays,
    withheldExempt: 0,
    sibStaleDays: sibStale,
  };
}

export interface G3Summary {
  p: number;
  preTop: boolean;
  mic: boolean;
  /** P(pass by day N), N = 7, 14, 21, 28, off and on. */
  passBy: { day: number; off: number; on: number }[];
  /** Median pass delay in practice days (paired learners that passed in both arms), and the 90th percentile. */
  medianDelay: number | null;
  p90Delay: number | null;
  /** On passes that came earlier than off (the attempts' excess, reported for the owner, not bounded). */
  earlierShare: number;
  shelvedOff: number;
  shelvedOn: number;
  shelvedWhileHeld: number;
  /** P(a held cell still working past the off arm's shelving day). */
  workingPastOffShelf: number;
  guardMissesOff: number;
  guardMissesOn: number;
  pendingExpired: number;
  attemptsPerSession: number;
  kDist: Record<string, number>;
  withheldDaysMedian: number;
  withheldDaysP90: number;
  sibStaleMedian: number;
}

export function g3(o: G3Options): G3Summary {
  const off: LearnerResult[] = [];
  const onR: LearnerResult[] = [];
  for (let i = 0; i < o.learners; i++) {
    off.push(runLearner(o, i, false));
    onR.push(runLearner(o, i, true));
  }
  const by = (xs: LearnerResult[], d: number) => xs.filter((x) => x.passDay !== null && x.passDay < d).length / xs.length;
  const delays: number[] = [];
  let earlier = 0;
  for (let i = 0; i < o.learners; i++) {
    const a = off[i].passPracticeDay;
    const b = onR[i].passPracticeDay;
    if (a !== null && b !== null) {
      delays.push(b - a);
      if (b < a) earlier++;
    } else if (a !== null && b === null) delays.push(Infinity);
  }
  const k: Record<string, number> = {};
  let ks = 0;
  for (const x of onR) for (const n of x.attemptK) {
    k[n] = (k[n] ?? 0) + 1;
    ks++;
  }
  for (const key of Object.keys(k)) k[key] = Math.round((k[key] / Math.max(1, ks)) * 1000) / 1000;
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const sorted = [...delays].sort((a, b) => a - b);
  const med = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
  const p90 = sorted.length ? sorted[Math.floor(0.9 * (sorted.length - 1))] : null;
  const wd = onR.map((x) => x.withheldDays);
  // a held cell still working (neither shelved nor passed) on the day the off arm shelved the same learner's cell
  const past =
    onR.filter((x, i) => {
      const d = off[i].shelvedDay;
      return d !== null && x.heldDays > 0 && (x.shelvedDay === null || x.shelvedDay > d) && (x.passDay === null || x.passDay > d);
    }).length / o.learners;
  return {
    p: o.p,
    preTop: o.preTop,
    mic: !!o.mic,
    passBy: [7, 14, 21, 28].map((d) => ({ day: d, off: by(off, d), on: by(onR, d) })),
    medianDelay: med,
    p90Delay: p90,
    earlierShare: earlier / o.learners,
    shelvedOff: off.filter((x) => x.shelvedDay !== null).length / o.learners,
    shelvedOn: onR.filter((x) => x.shelvedDay !== null).length / o.learners,
    shelvedWhileHeld: onR.filter((x) => x.shelvedWhileHeld).length / o.learners,
    workingPastOffShelf: past,
    guardMissesOff: mean(off.map((x) => x.guardMisses)),
    guardMissesOn: mean(onR.map((x) => x.guardMisses)),
    pendingExpired: onR.filter((x) => x.pendingExpired).length / o.learners,
    attemptsPerSession: ks ? mean(onR.map((x) => x.attempts)) / Math.max(1, mean(onR.map((x) => x.attemptK.length))) : 0,
    kDist: k,
    withheldDaysMedian: quantile(wd, 0.5),
    withheldDaysP90: quantile(wd, 0.9),
    sibStaleMedian: quantile(onR.map((x) => x.sibStaleDays), 0.5),
  };
}

/** Every combination the owner sees: p 0.5 / 0.7 × preTop / not × MIDI / mic. */
export function g3All(learners = 2000, seed = 1): G3Summary[] {
  const out: G3Summary[] = [];
  for (const p of [0.5, 0.7]) for (const preTop of [true, false]) for (const mic of [false, true]) out.push(g3({ learners, days: 28, p, preTop, mic, seed }));
  return out;
}

