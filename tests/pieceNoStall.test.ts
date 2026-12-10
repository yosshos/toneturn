// The piece coach never stalls (owner 2026-12-10, after three days on the Minuet and Behr "In May": "Practisers must never
// experience what I experienced today: the tempo that doesn't rise, and the bar that keeps rising"). A principle sweep
// (memory principle-sweep-tests): simulated learners practise library pieces through the app's own entry points — initPlan
// → adoptBalanced → startDay (a session ≥ 2 h after the last take) → nextTask (balancedTask) → recordRep / recordSpotFree,
// the take screen's condition read from balancedGate and printed by gateLine — and five invariants are checked on every
// take:
//   I1  a clean take never moves a goal away: no gate number the learner sees gets harder right after it;
//   I2  progress: in any K = 6 consecutive clean timed takes of a session something moves (a passage is asked faster than
//       its last ask, new bars open, or the gate number gets closer), and never the same passage at the same tempo more
//       than 4 times in a row while clean;
//   I3  a clean player reaches the whole piece at the target within ⌈(U − 1) / newMax⌉ + 4 sessions;
//   I4  misses never raise the tempo; 2 misses in a row on a passage lower it, narrow it, or leave it;
//   I5  the condition line names what the engine decides on: its number is the engine's threshold, "now" is short of it,
//       "New bars: now" opens new bars on the next take, "the next run at ♩X" is the next whole run's tempo.
// The owner's three approved changes of 2026-12-10 (the 4th question, the estimate's climb rate, untouched):
//   I6  a part past the session's newMax is earned: it opens only after the line "More new bars today" whose proof held
//       (every open bar at the goal, the last 2 whole-open-part runs clean); the sweep earns some;
//   I7  the run step-down is carried: a session's first run of a block is never above an earlier session's missed run of it;
//   I8  a bar's need on the new-bars line never rises from one session to the next (until a part opens: a new goal).
// The challenge take (owner 2026-12-10, approved; the shared policy src/engine/challenge.ts):
//   I9  a missed challenge never lowers any later ask — the take after it is the very take the engine had planned before
//       the challenge was queued; after a clean challenge no later ask of that passage this session is under the ask it
//       rose from (until a miss there);
//   I10 a learner who would always pass gets at least one challenge in every session of 15+ minutes with learned material.
// In I2 a challenge is movement; a missed challenge is no miss for I4.
// K = 6: a visit ends on spotExit (3) clean takes, a zoom-out run follows (1), and the run ladder steps up after runStreak
// (2) clean runs in a row — 3 + 1 + 2 takes is the longest a clean player may go before one of them moves something.
// Same passage, same tempo: at most spotExit + 1 (the visit's cap grows by one take when the next would finish the streak).
import { describe, expect, it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import type { LibraryItem } from '../src/engine/library/schema';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import type { Piece } from '../src/engine/piece/score';
import { initPlan, nextTask, recordRep, recordSpotFree, repClean, startDay, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { adoptBalanced, balancedGate, isBalanced } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps, type BpsGate } from '../src/engine/piece/bps';
import { gateLine } from '../src/ui/Pieces';
import { mulberry32, type Rng } from '../src/engine/measure/sim/prng';

export type Profile = 'clean' | 'mostly' | 'ceiling' | 'returning';
const K = BPS_TUNED.spotExit + 1 + BPS_TUNED.runStreak;
const SAME_MAX = BPS_TUNED.spotExit + 1;

interface Ctx {
  piece: Piece;
  target: number;
  notes: number[];
  beats: number[];
  hard: number[];
  rng: Rng;
  profile: Profile;
  ceiling: number;
  /** returning: the highest clean tempo of the previous session, and the timed takes so far this session */
  prevBest: number;
  sessBest: number;
  sessTakes: number;
  session: number;
}

/** The learner's take: per-bar wrong notes. */
function play(c: Ctx, t: Task): RepResult {
  const barNotes: Record<number, number> = {};
  const barErrors: Record<number, number> = {};
  let n = 0;
  for (let b = t.from; b <= t.to; b++) {
    barNotes[b] = c.notes[b];
    n += c.notes[b];
  }
  const untimed = t.spot === 'free';
  const miss = (bars: number[]) => {
    for (const b of bars) if (b >= t.from && b <= t.to && c.notes[b] > 0) barErrors[b] = Math.max(2, Math.ceil(c.notes[b] * 0.6));
  };
  if (!untimed) {
    if (c.profile === 'mostly') {
      if (t.from <= c.hard[0] && c.hard[0] <= t.to && c.rng() < 0.3) miss([c.hard[0]]);
    } else if (c.profile === 'ceiling') {
      if (t.tempo > c.ceiling) miss(c.hard.slice(0, 2));
    } else if (c.profile === 'returning') {
      if (c.session > 0 && c.sessTakes < 3 && t.tempo > 0.9 * c.prevBest) miss(c.hard.slice(0, 1));
    }
  }
  let e = 0;
  for (const k of Object.keys(barErrors)) e += barErrors[+k];
  const acc = n ? 1 - e / n : 1;
  const wb = Object.keys(barErrors).map(Number).sort((a, b) => barErrors[b] - barErrors[a])[0];
  return { acc, timingOk: true, barErrors, barNotes, errorBar: wb ?? null };
}

export interface Violation {
  inv: string;
  piece: string;
  profile: Profile;
  session: number;
  take: number;
  msg: string;
}
export interface RunOut {
  violations: Violation[];
  sessions: number;
  reachedAt: number | null;
  takes: number;
  topRun: number;
  opened: number;
  units: number;
  /** Parts opened past the session's newMax (earned). */
  earned: number;
  /** First runs of a session checked against an earlier session's missed run of the same bars (I7). */
  carried: number;
  /** 'bar' lines checked against the same bar's need in an earlier session (I8). */
  needChecks: number;
  /** Challenge takes played, clean and missed (I9). */
  chalClean: number;
  chalMissed: number;
  /** Sessions with learned material and no challenge (I10: the 'clean' profile must have none). */
  noChal: number[];
  chalSessions: number;
}

const gNum = (g: BpsGate): string => JSON.stringify(g);
const dayStr = (d: number) => new Date(Date.UTC(2026, 11, 10 + d)).toISOString().slice(0, 10);

/** One learner on one piece, session by session, through the app's entry points. */
export function runLearner(id: string, piece: Piece, target: number, profile: Profile, seed: number, o: { sessions: number; stopAtReach?: boolean; minutes?: [number, number] }): RunOut {
  const rng = mulberry32(seed);
  const nB = piece.bars.length;
  const notes = Array.from({ length: nB }, (_, b) => piece.notes.filter((x) => x.bar === b).length);
  const beats = piece.bars.map((b) => b.beats);
  const hard = [...notes.keys()].sort((a, b) => notes[b] - notes[a] || a - b);
  let plan = adoptBalanced(initPlan(piece, { target }, dayStr(0)), piece, `piece:${id}`);
  const floorMax = Math.max(...(plan.barFloor ?? [30]));
  const c: Ctx = { piece, target, notes, beats, hard, rng, profile, ceiling: Math.max(Math.round(0.85 * target), floorMax + 3), prevBest: 0, sessBest: 0, sessTakes: 0, session: 0 };
  const V: Violation[] = [];
  const out: RunOut = { violations: V, sessions: 0, reachedAt: null, takes: 0, topRun: 0, opened: 0, units: plan.bps?.units.length ?? 0, earned: 0, carried: 0, needChecks: 0, chalClean: 0, chalMissed: 0, noChal: [], chalSessions: 0 };
  const bad = (inv: string, take: number, msg: string) => {
    if (V.filter((v) => v.inv === inv).length < 3) V.push({ inv, piece: id, profile, session: c.session, take, msg: `${msg} [seed ${seed}]` });
  };
  // I7 bookkeeping: per run block, its last run (tempo, clean, session) — kept across sessions
  const lastRun = new Map<string, { tempo: number; clean: boolean; session: number }>();
  // I8 bookkeeping: per bar, the lowest 'bar' need shown since the last opening (all of it, and up to the session before)
  let needOpened = -1;
  let needLow = new Map<number, number>();
  let needPrev = new Map<number, number>();
  const gaps = profile === 'returning' ? [0, 1, 3, 1, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2] : Array(60).fill(1);
  let day = 0;
  let clock = Date.UTC(2026, 11, 10, 8, 0, 0);
  const [m0, m1] = o.minutes ?? [15, 25];
  for (let si = 0; si < o.sessions; si++) {
    day += si === 0 ? 0 : gaps[Math.min(si, gaps.length - 1)];
    clock = Math.max(clock + 3 * 3600_000, Date.UTC(2026, 11, 10 + day, 8, 0, 0));
    plan = startDay(plan, dayStr(day), { now: new Date(clock) });
    if (!isBalanced(plan)) break;
    c.session = si;
    c.prevBest = Math.max(c.prevBest, c.sessBest);
    c.sessBest = 0;
    c.sessTakes = 0;
    const budget = (m0 + rng() * (m1 - m0)) * 60;
    let secs = 0;
    let take = 0;
    // I2 bookkeeping
    const lastAsk = new Map<string, number>();
    let sinceMove = 0;
    let same = { key: '', n: 0 };
    // I4 bookkeeping: per passage, the last missed tempo with no clean take since, and misses in a row
    const missAt = new Map<string, { tempo: number; bars: number[] }>();
    let missRun = { key: '', n: 0, tempo: 0 };
    let pendingOpenNow = false;
    let pendingTempoNext: number | null = null;
    const ranToday = new Set<string>();
    needPrev = new Map(needLow);
    // I9 / I10 bookkeeping: challenges this session, and per passage the ask a clean challenge rose from
    let chals = 0;
    const learnedAtStart = !!plan.bps && Object.values(plan.bps.segDays).some((ds) => ds.some((d) => d < plan.bps!.day));
    const chalFloor = new Map<string, number>();
    while (secs < budget) {
      if (!isBalanced(plan)) break;
      const g0 = balancedGate(plan)!;
      const t = nextTask(plan)!;
      const opened0 = plan.bps!.opened;
      const sessOpened0 = plan.bps!.sess.openedThisSession;
      const end0 = plan.bps!.units[opened0 - 1].to;
      const key = `${t.from}-${t.to}`;
      const untimed = t.spot === 'free';
      const chal = !!t.bps?.chal;
      /** The take plays bar b's written bar (its own index, or a later pass of it). */
      const cw = (b: number) => plan.bps!.canon?.[b] ?? b;
      const coversW = (b: number) => { for (let x = t.from; x <= t.to; x++) if (cw(x) === cw(b)) return true; return false; };
      // I9: the take the engine had planned before the challenge was queued (the challenge taken off the queue)
      let planned: Task | null = null;
      if (chal) {
        const st = cloneBps(plan.bps!);
        st.sess.queue.shift();
        planned = nextTask({ ...plan, bps: st });
        chals++;
      }
      const res = play(c, t);
      const clean = repClean(res);
      // I5: the line names the engine's own condition
      const line = gateLine(g0, piece, 'en');
      if (!line) bad('I5', take, `no condition line for ${gNum(g0)}`);
      checkGateMatches(plan, g0, (m) => bad('I5', take, m));
      // (a challenge in between: the line was about the next ordinary run, and a clean challenge may lift it)
      if (chal) pendingTempoNext = null;
      if (pendingTempoNext !== null && !untimed && t.bps?.zoom && t.from === 0 && t.to === plan.bps!.units[plan.bps!.units.length - 1].to) {
        if (t.tempo !== pendingTempoNext) bad('I5', take, `the line said the next run is at ♩${pendingTempoNext}, the run asked ♩${t.tempo}`);
        pendingTempoNext = null;
      }
      // I8: the 'bar' need never rises from one session to the next (until a part opens: a new goal)
      if (plan.bps!.opened !== needOpened) {
        needOpened = plan.bps!.opened;
        needLow = new Map();
        needPrev = new Map();
      }
      if (g0.k === 'bar') {
        const prev = needPrev.get(g0.bar);
        if (prev !== undefined) {
          out.needChecks++;
          if (g0.need > prev) bad('I8', take, `bar ${g0.bar + 1}: need ♩${prev} in an earlier session, ♩${g0.need} now`);
        }
        needLow.set(g0.bar, Math.min(needLow.get(g0.bar) ?? Infinity, g0.need));
      }
      // I7: the step-down is carried: a block's first run of a session is never above an earlier session's missed run of it
      if (!untimed && !chal && t.bps?.zoom && !ranToday.has(key)) {
        const lr = lastRun.get(key);
        if (lr && !lr.clean && lr.session < si) {
          out.carried++;
          if (t.tempo > lr.tempo) bad('I7', take, `bars ${key}: the last run (session ${lr.session + 1}) missed at ♩${lr.tempo}, the first run today asked ♩${t.tempo}`);
        }
      }
      if (!untimed && !chal && t.bps?.zoom) {
        ranToday.add(key);
        lastRun.set(key, { tempo: t.tempo, clean, session: si });
      }
      // I9: no later ask of a passage under the ask its clean challenge rose from (this session, until a miss there)
      if (!untimed && !chal) {
        const f = chalFloor.get(key);
        if (f !== undefined && t.tempo < f) bad('I9', take, `bars ${key}: a clean challenge rose from ♩${f}, asked at ♩${t.tempo} later`);
      }
      // I4: the ask after a miss on this passage
      if (!untimed && !chal) {
        const m = missAt.get(key);
        if (m !== undefined && t.tempo > m.tempo) bad('I4', take, `bars ${key} missed at ♩${m.tempo} (on bars ${m.bars.map((b) => b + 1).join(', ')}), asked again at ♩${t.tempo} with no clean take of those bars between`);
        // (one bar at its musical floor can be neither slower nor narrower: the untimed pass and the zoom-out are its moves)
        const atFloorBar = t.from === t.to && t.tempo <= (plan.barFloor?.[t.from] ?? 0);
        if (missRun.key === key && missRun.n >= 2 && t.tempo >= missRun.tempo && !atFloorBar) bad('I4', take, `bars ${key}: ${missRun.n} misses in a row at ♩${missRun.tempo}, asked again at ♩${t.tempo}`);
      }
      // play it
      const now = new Date(clock);
      let beatsN = 0;
      for (let b = t.from; b <= t.to; b++) beatsN += beats[b];
      const dur = (beatsN * 60) / (untimed ? 45 : t.tempo) + 8;
      clock += dur * 1000;
      secs += dur;
      take++;
      out.takes++;
      if (untimed) plan = recordSpotFree(plan, { acc: res.acc }).state;
      else plan = recordRep(plan, t, res, now).state;
      if (!untimed) {
        c.sessTakes++;
        if (clean) c.sessBest = Math.max(c.sessBest, t.tempo);
      }
      if (!isBalanced(plan)) break;
      if (chal) {
        if (clean) {
          out.chalClean++;
          chalFloor.set(key, Math.max(chalFloor.get(key) ?? 0, t.bps!.chal!.base));
        } else {
          out.chalMissed++;
          // I9: a missed challenge costs nothing — the next take is the one planned without it
          const after = nextTask(plan);
          if (planned && after && (after.from !== planned.from || after.to !== planned.to || after.tempo !== planned.tempo || after.spot !== planned.spot))
            bad('I9', take, `a missed challenge on bars ${key} at ♩${t.tempo}: planned ${planned.from}-${planned.to} ♩${planned.tempo}, asked ${after.from}-${after.to} ♩${after.tempo}`);
          if (planned && after && after.tempo < planned.tempo) bad('I9', take, `a missed challenge lowered the next ask ♩${planned.tempo} → ♩${after.tempo}`);
        }
      }
      const g1 = balancedGate(plan)!;
      if (TRACE === `${id}:${profile}:${si}:${seed}`) console.log(`${chal ? 'challenge ' : ''}t${take} ${key}${t.bps?.zoom ? ' run' : ''} ${untimed ? 'free' : `♩${t.tempo}`} ${clean ? 'clean' : `miss ${JSON.stringify(res.barErrors)}`} why=${t.bps?.why} → ${gNum(g1)} opened ${plan.bps?.opened} hard ${hard[0]}: ${(() => { const e = Bps.of(plan.bps!, BPS_TUNED).E(hard[0]); return `♩${Math.round(target * Math.exp(e.mu))} sd ${Math.sqrt(e.v).toFixed(3)}`; })()}`);
      const opened1 = plan.bps!.opened;
      // I6: a part past the session's newMax is earned — the line before it was "More new bars today", and its proof held:
      // every open bar at the need (or this clean take brought the last one there) and the last earnRuns whole runs clean
      if (opened1 > opened0 && sessOpened0 >= BPS_TUNED.newMax) {
        out.earned++;
        const whole = !!t.bps?.zoom && t.from === 0 && t.to === end0 && !untimed;
        if (g0.k !== 'earn') bad('I6', take, `a part past the session's ${BPS_TUNED.newMax} opened under the line ${gNum(g0)}`);
        else {
          const runs = g0.done + (whole && clean ? 1 : 0);
          if (runs < g0.runs) bad('I6', take, `a part was earned with ${runs} of ${g0.runs} clean whole runs`);
          // (a later pass of the written bar plays it too: written bars share one estimate)
          const covers = (b: number) => { for (let x = t.from; x <= t.to; x++) if ((plan.bps!.canon?.[x] ?? x) === b) return true; return false; };
          if (g0.bar !== null && !(clean && covers(g0.bar))) bad('I6', take, `a part was earned while bar ${g0.bar + 1} was short (${gNum(g0)}) and this take did not play it clean`);
          if (whole && !clean) bad('I6', take, 'a part was earned on a missed whole run');
        }
      }
      if (pendingOpenNow && !chal && opened1 === opened0) bad('I5', take, `"New bars: now" was shown, the take after it opened none`);
      if (!chal) pendingOpenNow = g1.k === 'openNow';
      if (g1.k === 'tempoNext') pendingTempoNext = g1.bpm;
      if (t.bps?.zoom && t.from === 0 && clean && !untimed) out.topRun = Math.max(out.topRun, t.to === plan.bps!.units[plan.bps!.units.length - 1].to && opened1 === plan.bps!.units.length ? t.tempo : 0);
      // I1: a clean take never moves a goal away (an opening is progress: the next goal is a new one)
      // (clean with no wrong note at all: a long run passes the verdict with a slip in it, and that slip is honest evidence
      // against its bar)
      const spotless = clean && !Object.keys(res.barErrors ?? {}).length;
      if (spotless && !untimed && opened1 === opened0) {
        const h = harder(g0, g1);
        if (h) bad('I1', take, `${h} after a clean take of bars ${key} at ♩${t.tempo}`);
      }
      // I2: progress within K clean takes (a challenge is movement; a missed one is no miss for I4)
      if (chal) {
        sinceMove = 0;
        same = { key: '', n: 0 };
        // (a clean challenge over the bars a passage broke on is new evidence for them, as any clean take is)
        if (clean) for (const [k, m] of [...missAt]) if (m.bars.every(coversW)) missAt.delete(k);
      } else if (!untimed) {
        if (clean) {
          const prev = lastAsk.get(key);
          // (a passage asked at the target has nothing faster to be asked)
          const moved = (prev !== undefined && t.tempo > prev) || t.tempo >= target || opened1 > opened0 || closer(g0, g1);
          sinceMove = moved ? 0 : sinceMove + 1;
          if (sinceMove >= K) bad('I2', take, `${K} clean takes in a row and nothing moved (last: bars ${key} at ♩${t.tempo}, gate ${gNum(g1)}${plan.bps?.sess.slump ? ', slump' : ''})`);
          same = same.key === `${key}@${t.tempo}` ? { key: same.key, n: same.n + 1 } : { key: `${key}@${t.tempo}`, n: 1 };
          if (same.n > SAME_MAX) bad('I2', take, `bars ${key} at ♩${t.tempo} ${same.n} times in a row, all clean`);
        } else {
          // (a miss ends the run of consecutive clean takes)
          sinceMove = 0;
          same = { key: '', n: 0 };
        }
        lastAsk.set(key, t.tempo);
        // I4 bookkeeping
        if (clean) {
          // a clean take over the bars a passage broke on is new evidence for it: its next ask may rise
          // (a later pass of a written bar plays it too: written bars share one estimate)
          for (const [k, m] of [...missAt]) if (m.bars.every(coversW)) missAt.delete(k);
          missRun = { key: '', n: 0, tempo: 0 };
        } else {
          // (a miss over a passage's bars is new evidence against them: its floor goes)
          const broke = Object.keys(res.barErrors ?? {}).map(Number);
          for (const k of [...chalFloor.keys()]) {
            const [a, z] = k.split('-').map(Number);
            if (k === key || broke.some((b) => b >= a && b <= z)) chalFloor.delete(k);
          }
          const was = missAt.get(key);
          missAt.set(key, { tempo: Math.min(was?.tempo ?? Infinity, t.tempo), bars: [...new Set([...(was?.bars ?? []), ...Object.keys(res.barErrors ?? {}).map(Number)])] });
          missRun = missRun.key === key ? { key, n: missRun.n + 1, tempo: Math.min(missRun.tempo, t.tempo) } : { key, n: 1, tempo: t.tempo };
        }
      }
    }
    if (chals) out.chalSessions++;
    // I10: a session played for 15+ minutes with learned material (a part played on an earlier day) — the clean player
    // gets one (a piece already learned has no session: the coach's review runs take over)
    if (learnedAtStart && secs >= 15 * 60 && !chals) out.noChal.push(si);
    out.sessions = si + 1;
    out.opened = plan.bps?.opened ?? out.units;
    if (out.reachedAt === null && (plan.done || (plan.bps && plan.bps.opened === plan.bps.units.length && out.topRun >= target))) out.reachedAt = si + 1;
    if (o.stopAtReach && out.reachedAt !== null) break;
  }
  return out;
}

/** The gate's number got harder (I1), or null. */
function harder(a: BpsGate, b: BpsGate): string | null {
  const rank: Record<BpsGate['k'], number> = { bar: 0, runs: 1, level: 2, openNow: 3, nextSession: 3, earn: 3, tempoRuns: 0, tempoNext: 1 };
  if (a.k === b.k) {
    // the same bar: its need never rises; another bar: the distance shown (need − now) never grows
    if (a.k === 'bar' && b.k === 'bar' && (a.bar === b.bar ? b.need > a.need : b.need - b.now > a.need - a.now + 1)) return `"bar ${a.bar + 1} ♩${a.need} (now ${a.now})" became "bar ${b.bar + 1} ♩${b.need} (now ${b.now})"`;
    if (a.k === 'runs' && b.k === 'runs' && b.done < a.done) return `clean runs ${a.done} → ${b.done}`;
    if (a.k === 'level' && b.k === 'level' && b.need > a.need) return `level need ♩${a.need} → ♩${b.need}`;
    if (a.k === 'tempoRuns' && b.k === 'tempoRuns' && b.done < a.done) return `tempo runs ${a.done} → ${b.done}`;
    if (a.k === 'earn' && b.k === 'earn') {
      if (b.done < a.done) return `earned part: clean whole runs ${a.done} → ${b.done}`;
      if (a.bar === null && b.bar !== null) return `earned part: every bar was there, now bar ${b.bar + 1} ♩${b.need} (now ${b.now})`;
      if (a.bar !== null && b.bar !== null && (a.bar === b.bar ? b.need > a.need : b.need - b.now > a.need - a.now + 1)) return `earned part: "bar ${a.bar + 1} ♩${a.need} (now ${a.now})" became "bar ${b.bar + 1} ♩${b.need} (now ${b.now})"`;
    }
    return null;
  }
  const opening = ['bar', 'runs', 'level', 'openNow', 'nextSession', 'earn'];
  if (opening.includes(a.k) && opening.includes(b.k) && rank[b.k] < rank[a.k]) return `"${a.k}" fell back to "${b.k}" (${gNum(b)})`;
  if (a.k === 'tempoNext' && b.k === 'tempoRuns') return `"tempo up next run" fell back to "${b.done} of ${b.need} runs"`;
  return null;
}
/** The gate's number got closer (I2). */
function closer(a: BpsGate, b: BpsGate): boolean {
  const rank: Record<BpsGate['k'], number> = { bar: 0, runs: 1, level: 2, openNow: 3, nextSession: 3, earn: 3, tempoRuns: 0, tempoNext: 1 };
  if (a.k !== b.k) return rank[b.k] > rank[a.k];
  if (a.k === 'bar' && b.k === 'bar') return b.need < a.need || b.now > a.now || b.bar !== a.bar;
  if (a.k === 'level' && b.k === 'level') return b.now > a.now;
  if (a.k === 'runs' && b.k === 'runs') return b.done > a.done;
  if (a.k === 'tempoRuns' && b.k === 'tempoRuns') return b.done > a.done;
  if (a.k === 'tempoNext' && b.k === 'tempoNext') return b.bpm > a.bpm;
  if (a.k === 'earn' && b.k === 'earn') return b.done > a.done || b.bar !== a.bar || (b.bar !== null && (b.need < a.need || b.now > a.now));
  return false;
}
/** I5: the gate's numbers are the engine's thresholds. */
function checkGateMatches(plan: PlanState, g: BpsGate, bad: (m: string) => void): void {
  const st = cloneBps(plan.bps!);
  const eng = Bps.of(st, BPS_TUNED);
  const bpmOf = (u: number) => Math.round(st.target * Math.exp(u));
  if (g.k === 'bar') {
    if (g.now >= g.need && bpmOf(eng.L(g.bar) + 1e-9) >= bpmOf(eng.level())) bad(`"bar ${g.bar + 1} hits ♩${g.need} (now ${g.now})": already there`);
    if (g.now > g.need) bad(`"bar ${g.bar + 1} hits ♩${g.need} (now ${g.now})": now is past the need`);
    // the number is the engine's: the bar's estimate at exactly ♩need meets the opening condition, half a ♩ under does not
    const ref = eng.gateRef();
    const lags = (bpm: number) => {
      const p = cloneBps(st);
      p.sess.balRef = ref;
      const e = Bps.of(p, BPS_TUNED);
      e.est[e.c(g.bar)].mu = Math.log(bpm / p.target);
      return e.laggingBars(e.gateRef(), true).includes(g.bar);
    };
    if (!eng.laggingBars(ref, true).includes(g.bar)) bad(`"bar ${g.bar + 1} hits ♩${g.need}": the engine does not wait on it`);
    if (lags(g.need)) bad(`"bar ${g.bar + 1} hits ♩${g.need}": at ♩${g.need} the engine still waits on it`);
    if (!lags(g.need - 0.5)) bad(`"bar ${g.bar + 1} hits ♩${g.need}": the engine has it there at ♩${g.need - 0.5}`);
  }
  if (g.k === 'earn') {
    if (g.from !== 0 || g.to !== eng.openEnd) bad(`"More new bars today": the runs named are of bars ${g.from + 1}–${g.to + 1}, the open part is 1–${eng.openEnd + 1}`);
    const lad = st.sess.ladder?.[`0-${eng.openEnd}`];
    if (Math.min(lad?.streak ?? 0, g.runs) !== g.done) bad(`"More new bars today": ${g.done} clean runs shown, the engine counts ${lad?.streak ?? 0}`);
    const short = eng.earnShort();
    if (g.bar === null && short.length) bad(`"More new bars today after runs": bars ${short.map((b) => b + 1).join(', ')} are still short`);
    if (g.bar !== null) {
      if (!short.includes(g.bar)) bad(`"More new bars today: bar ${g.bar + 1} at ♩${g.need}": the engine has it there`);
      if (g.now >= g.need) bad(`"More new bars today: bar ${g.bar + 1} at ♩${g.need} (now ${g.now})": now is past the need`);
      // the number is the engine's: the bar's estimate at exactly ♩need meets it, half a ♩ under does not
      const at = (bpm: number) => {
        const p = cloneBps(st);
        const e = Bps.of(p, BPS_TUNED);
        e.est[e.c(g.bar!)].mu = Math.log(bpm / p.target);
        return !e.earnShort().includes(g.bar!);
      };
      if (!at(g.need)) bad(`"More new bars today: bar ${g.bar + 1} at ♩${g.need}": at ♩${g.need} the engine still has it short`);
      if (at(g.need - 0.5)) bad(`"More new bars today: bar ${g.bar + 1} at ♩${g.need}": the engine has it there at ♩${g.need - 0.5}`);
    }
  }
  if (g.k === 'level' && g.now >= g.need) bad(`"bars hit ♩${g.need} (now ${g.now})": now is past the need`);
  if (g.k === 'tempoNext') {
    const lad = st.sess.ladder?.[`0-${eng.openEnd}`];
    if (lad && g.bpm <= lad.bpm && g.bpm < st.target) bad(`"Tempo up: the next run at ♩${g.bpm}" is not above the last run (♩${lad.bpm})`);
  }
}

// ------------------------------------------------------------------------------------------------ the sweep

const LIB = libraryFor('piano');
/** The sample: In May and the Minuet, then per level the first two pieces by id (≥ 12 pieces, every level). */
function sample(): LibraryItem[] {
  const out: LibraryItem[] = [];
  for (const id of ['behr-in-may', 'minuet-g-anh114']) out.push(LIB.find((x) => x.id === id)!);
  for (let lv = 0; lv <= 8; lv++) {
    const xs = LIB.filter((x) => x.level === lv && !out.includes(x) && x.type !== 'etude').sort((a, b) => a.id.localeCompare(b.id));
    out.push(...xs.slice(0, lv <= 3 ? 2 : 1));
  }
  return out;
}

const PRINT = !!process.env.NOSTALL_PRINT;
const TRACE = process.env.NOSTALL_TRACE ?? '';
const SEEDS = Number(process.env.NOSTALL_SEEDS ?? 1);
const PROFILES: Profile[] = ['clean', 'mostly', 'ceiling', 'returning'];

describe('the piece coach never stalls (principle sweep)', async () => {
  const items = sample();
  const pieces = await Promise.all(items.map(async (it) => ({ it, p: await loadLibraryPiece(it) })));
  it('samples at least 12 pieces, every level, In May and the Minuet', () => {
    expect(items.length).toBeGreaterThanOrEqual(12);
    expect(new Set(items.map((x) => x.level)).size).toBe(9);
  });
  const all: Violation[] = [];
  const reach: { id: string; units: number; bound: number; at: number | null }[] = [];
  let earned = 0;
  let carried = 0;
  let needChecks = 0;
  let chalClean = 0;
  let chalMissed = 0;
  const noChal: string[] = [];
  for (const { it: item, p } of pieces) {
    const target = libraryTarget(item, p);
    for (const prof of PROFILES) for (let k = 0; k < SEEDS; k++) {
      const r = runLearner(item.id, p, target, prof, 20261210 + item.id.length * 31 + PROFILES.indexOf(prof) + 7919 * k, { sessions: 5 });
      all.push(...r.violations);
      earned += r.earned;
      carried += r.carried;
      needChecks += r.needChecks;
      chalClean += r.chalClean;
      chalMissed += r.chalMissed;
      if (prof === 'clean' && r.noChal.length) noChal.push(`${item.id}: sessions ${r.noChal.map((x) => x + 1).join(', ')} had learned material and no challenge`);
      if (PRINT) console.log(`${item.id} L${item.level} ${prof} seed ${20261210 + item.id.length * 31 + PROFILES.indexOf(prof) + 7919 * k}: takes ${r.takes}, opened ${r.opened}/${r.units}, top run ♩${r.topRun}/${target}, violations ${r.violations.map((v) => v.inv).join(',')}`);
    }
    const plan0 = adoptBalanced(initPlan(p, { target }, '2026-12-10'), p, 'x');
    const eng = Bps.of(plan0.bps!, BPS_TUNED);
    const U = plan0.bps!.units.filter((_, i) => !eng.isCopyUnit(i)).length;
    const bound = Math.ceil((U - 1) / BPS_TUNED.newMax) + 4;
    const r = runLearner(item.id, p, target, 'clean', 7 + item.id.length, { sessions: bound + 6, stopAtReach: true });
    reach.push({ id: item.id, units: U, bound, at: r.reachedAt });
    earned += r.earned;
    if (PRINT) console.log(`I3 ${item.id}: bars ${p.bars.length} units ${U}, bound ${bound}, reached at ${r.reachedAt} (sessions ${r.sessions}, opened ${r.opened}/${r.units}, top run ♩${r.topRun}/${target}, takes ${r.takes})`);
  }
  if (PRINT) for (const v of all) console.log(`${v.inv} ${v.piece} ${v.profile} s${v.session} t${v.take}: ${v.msg}`);
  const of = (inv: string) => all.filter((v) => v.inv === inv).map((v) => `${v.piece} ${v.profile} session ${v.session + 1} take ${v.take}: ${v.msg}`);
  it('I1: a clean take never moves a goal away', () => expect(of('I1')).toEqual([]));
  it('I2: something moves within K clean takes; never the same take at one tempo more than 4 times in a row', () => expect(of('I2')).toEqual([]));
  it('I3: a clean player reaches the whole piece at the target within ⌈(U−1)/2⌉ + 4 sessions', () =>
    expect(reach.filter((r) => r.at === null || r.at > r.bound).map((r) => `${r.id}: ${r.units} units, bound ${r.bound}, reached ${r.at ?? 'never'}`)).toEqual([]));
  it('I4: misses never raise the tempo; a run of misses lowers it or narrows it', () => expect(of('I4')).toEqual([]));
  it('I5: the condition line is the engine’s own condition and number', () => expect(of('I5')).toEqual([]));
  it('I6: a part past the session’s 2 is earned (every open bar at the goal and 2 clean whole runs), and the sweep earns some', () => {
    expect(of('I6')).toEqual([]);
    if (PRINT) console.log(`earned parts in the sweep: ${earned}`);
    expect(earned).toBeGreaterThan(0);
  });
  it('I7: a session’s first run of a block is never above an earlier session’s missed run of it (the step-down is carried)', () => {
    expect(of('I7')).toEqual([]);
    if (PRINT) console.log(`first runs after a missed run the session before: ${carried}`);
    expect(carried).toBeGreaterThan(0);
  });
  it('I9: a missed challenge never lowers a later ask; a clean one never leaves a later ask under the one it rose from', () => {
    expect(of('I9')).toEqual([]);
    if (PRINT) console.log(`challenges: ${chalClean} clean, ${chalMissed} missed`);
    expect(chalClean).toBeGreaterThan(0);
    expect(chalMissed).toBeGreaterThan(0);
  });
  it('I10: a learner who always passes gets a challenge in every 15+ minute session with learned material', () => expect(noChal).toEqual([]));
  it('I8: a bar’s need on the new-bars line never rises from one session to the next', () => {
    expect(of('I8')).toEqual([]);
    if (PRINT) console.log(`'bar' lines after an earlier session's need for the same bar: ${needChecks}`);
    expect(needChecks).toBeGreaterThan(0);
  });
});

// The owner's "In May" morning, 2026-12-10 (target ♩96, musical floor ♩77 = the 80 % cap): 4 of its 8 parts open, 2 of
// them opened that session, then 24 takes over bars 1–12, almost all clean, every one at ♩77 — the tempo never rose, and
// the new-bars line asked one bar for ♩105, over the piece's own target. The plan as that session stood, the 24 takes
// replayed through the coach as they were played, then the fixed engine schedules on.
describe('replay: the owner’s In May morning (24 takes at ♩77)', async () => {
  const item = LIB.find((x) => x.id === 'behr-in-may')!;
  const p = await loadLibraryPiece(item);
  const target = libraryTarget(item, p);
  const order = [['c0', 0, 3], ['c0', 0, 3], ['c0', 0, 3], ['j0-11', 0, 11], ['c1', 4, 7], ['c1', 4, 7], ['c1', 4, 7], ['j0-11', 0, 11], ['c2', 8, 11], ['c2', 8, 11], ['c2', 8, 11], ['j0-11', 0, 11]] as const;
  /** The morning's takes: bars, and the bar that broke (two misses in 24). */
  const LOG = Array.from({ length: 24 }, (_, i) => {
    const [chunk, from, to] = order[i % order.length];
    return { chunk, from, to, miss: i === 5 ? 6 : i === 17 ? 9 : undefined };
  });
  const notes = (b: number) => p.notes.filter((n) => n.bar === b).length;
  function morning(): { plan: PlanState; clock: number } {
    let plan = adoptBalanced(initPlan(p, { target }, '2026-12-09'), p, 'piece:lib:behr-in-may');
    let clock = Date.UTC(2026, 11, 10, 7, 0, 0);
    plan = startDay(plan, '2026-12-10', { now: new Date(clock) });
    // the session as it stood: parts 1–4 open (two of them opened this session), bars 1–12 at about ♩77
    const st = cloneBps(plan.bps!);
    st.opened = 4;
    st.sess.openedThisSession = 2;
    for (let b = 0; b <= 11; b++) st.est[b] = { ...st.est[b], mu: Math.log(77 / target), v: 0.05 ** 2, t: st.day };
    plan = { ...plan, bps: st, chunks: plan.chunks.map((c, i) => (i < 4 ? { ...c, status: 'open' as const } : c)) };
    for (const x of LOG) {
      const barNotes: Record<number, number> = {};
      const barErrors: Record<number, number> = {};
      let n = 0;
      for (let b = x.from; b <= x.to; b++) n += barNotes[b] = notes(b);
      const e = x.miss !== undefined ? notes(x.miss) : 0;
      if (x.miss !== undefined) barErrors[x.miss] = e;
      const run = x.chunk.startsWith('j');
      const task: Task = { chunk: x.chunk, kind: run ? 'join' : 'chunk', from: x.from, to: x.to, tempo: 77, bps: { seg: 'U0', why: 'weakest', zoom: run, ctx: run } };
      plan = recordRep(plan, task, { acc: 1 - e / n, timingOk: true, barErrors, barNotes, errorBar: x.miss ?? null }, new Date(clock)).state;
      clock += 25_000;
    }
    return { plan, clock };
  }
  it('after the replayed morning the condition line asks nothing over the piece’s target', () => {
    const g = balancedGate(morning().plan)!;
    // the session's share of new parts is used: one more is earned (owner 2026-12-10) — every open bar near the target and
    // 2 clean whole runs; never a number over the piece's target (it was "bar … at ♩105")
    expect(g.k).toBe('earn');
    if (g.k === 'earn') expect(g.need).toBeLessThanOrEqual(target);
  });
  it('the fixed engine raises the tempo: within K clean takes a passage is asked over ♩77', () => {
    let { plan, clock } = morning();
    const asked: number[] = [];
    for (let i = 0; i < K; i++) {
      const t = nextTask(plan)!;
      asked.push(t.tempo);
      const barNotes: Record<number, number> = {};
      for (let b = t.from; b <= t.to; b++) barNotes[b] = notes(b);
      plan = t.spot === 'free' ? recordSpotFree(plan, { acc: 1 }).state : recordRep(plan, t, { acc: 1, timingOk: true, barErrors: {}, barNotes }, new Date(clock)).state;
      clock += 25_000;
    }
    if (PRINT) console.log(`In May after the morning: ${asked.map((x) => `♩${x}`).join(' ')}`);
    expect(Math.max(...asked)).toBeGreaterThan(77);
  });
});
