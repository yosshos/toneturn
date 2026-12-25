// The coach over a key session of stages (SPEC-KEY-SESSION-2 §2–§5, §10, owner 2026-11-25): it climbs each rung stage
// by stage like a teacher — right notes, a steady pulse, coordination, range, then speed. Coordination and range stages
// are played at the player's comfort tempo and pass on two clean takes (or one easy one); only the speed stage climbs, in
// notes per second, by a step graded on how well the take went (smaller when fast or near the best), on the metronome
// marks, never more than 10 % a take, alternating eighths and triplet eighths, to the target or the player's limit. A
// step back that fails again is the limit for today. Evidence skips what is known (the probe, stages passed before in this
// key). The visits run on the spiral planner's key axis (spiral.ts, owner 2026-12-05: one engine, two axes) — coordination
// stages keep their minute budget, speed visits rotate in 3 takes, a return re-enters a notch under where it left — and
// the session closes on the scale. Its lines are fixed
// phrases (coachPhrases.ts), spoken one by one. Pure: coach.ts hands a staged ladder (stages.ts) to these functions.

import { handsServed } from './handsServed';
import { handShares, openingHand, turnOver, type OneHand } from '../practice/handTurn';
import { handOf, otherHand, practisedMs, twinOf } from './eachHand';
import { sharedSig, type ExerciseSig } from './exerciseSig';
import type { Drill, DrillSettings, ItemState, TakeMetrics } from './types';
import type { FamilyDef, LevelDef } from './generate';
import { notesPerBeat } from './analyze';
import { CHAL_CAP, CHAL_GAP, chalClose, chalDue, chalEnd, chalGrade, chalOpen, runClean, runCut, runMiss, runNext, runNotClean, runVerdict, owedKey, stepDue, STEP_RUN_MISSES, stepEasy, stepOpen, stepOwe, stepPay, type ChalEpisode, type OwedEntry, type PracticeRun, type StepOpen } from '../challenge';
import { chalAreaOf, chalInstOf, chalTakeOf, drillChalSize, drillLambda } from './chalDrill';
import { hasRubato } from './rubato';
import { drillInst } from './tierBounds';
import { itemPass, newItem, PASS_SHARE, wholeBpm } from './ladder';
import { endTempo, measureBpm, measureDue } from './measure';
import { checkBack, checkFirst } from './returns';
import { warmNext, warmOn, warmPlan, WARM_MAX } from '../tempo/warm';
import { itemTargetBpm } from './plan';
import { comfortStart, freshFloorNps, freshRunNps, learnerAt, ownStartNps, runComfortNps, type StartWhy } from '../tempo/firstTempo';
import { notchUnder } from '../tempo/start';
import { STRETCH, STRETCH_RUN, bestCleanNps, CLOSING_MIN, comfortKey, FRESH_NPS, handPeers, kindClean, kindCleanInHand, kindOf, kindOrOwn, kindPlayed, kindCleanNps, MAELZEL, ownCleanNps, markStage, markUp, passedElsewhere, playOf, SHARE, snapDown, snapNear, stageDrill, stagePassed, stretchTarget, subDrill, targetNps, upLimit, withStage, type StageInfo } from './stages';
import { fitLine, line, PHRASES, tempoText, type CoachLine, type FitPart, type LinePart, type PhraseId, type T2 } from './coachPhrases';
import type { CoachBackground, CoachNext, CoachState, CoachTake, FreeOk, ThinClick } from './coach';
import { easyTake, missLine, sessionStartOf } from './coach';
import { clickLadder, clickSay, clickThinnable, withClick } from './expr';
import { stepLine } from '../stepLine';
import { achieved, knownStages, reachedBpm } from './achievement';
import { reachedOf } from './reached';
import { drillKnobs } from '../mastery/learnerRate';
import { frustration, FRUSTRATION, isPreciseTake, missBars, missGrade, missGradeLine, missShare, nextMissRun, stepCtx, stepVerdict, takeQuality, tempoStep, upNps, type MissCtx, type MissGrade, type UpCtx } from '../tempo/step';
import { VERDICT_PROFILES } from '../verdict/bar';
import { barOfBeat } from './slice';
import { checkCarriers, CHECK_SHARE, confirmCap, leadRotate as rotateLead, needOf, pickSet, pickUnits, sessionSlots, type LeadWhy, type SelectCand, type UnitCand } from './select';
import { freeGap, KEY_ROUND_BONUS, ROUND_SHORT_MINUTES, roundQuota, roundWindow, sessionsSince } from '../practice/keyRound';
import { isFreeGroup } from '../practice/subGate';
import { isPianoSub, SUB_AREA } from '../subAreas';
import { COLD_GAP_MS } from '../measure/sessionsAdapter';
import { FRESH_MIN_MINUTES } from '../practice/freshSlot';
import { CLOSER_MIN_MINUTES, closerMs } from '../improv/closer';
import { spiralAcquire, spiralDone, spiralLeave, spiralStart, spiralTake, VISIT_TAKES, type SlotOk, type Spiral, type SpiralMove } from './spiral';

/**
 * The pulse (notes per second) after a miss at `nps`, played at note value `per`: the one tempo rule's measured drop
 * (tempoRule.ts: one expected step, at most 5 %), on the metronome mark at or above the dropped tempo — exactly one mark,
 * never a further mark below it (owner 2026-12-06: ♩88 → ♩72 after one take; snapping 15 % down to the mark below had
 * made it up to two marks). E.g. ♩88 → ♩84, ♩120 → ♩116, ♩60 → ♩58, ♩44 → ♩42.
 */
export function missDrop(nps: number, per = 1): number {
  const cur = (nps * 60) / per;
  const to = cur * (1 - missShare(nps));
  const mark = MAELZEL.find((m) => m >= to - 0.5 && m < cur - 0.5);
  return ((mark ?? gridBelow(cur)) * per) / 60;
}
import { CROSS_RHYTHM_BRIEF, CROSS_RHYTHM_FROM_TIER, hasTripletOnsets, hasUnevenOnsets, isCrossRhythm } from './crossRhythm';
import { profileOf } from '../registry/owner';

type Order = DrillSettings['keyOrder'];

/** The key session's default length (minutes) when the caller gives none (the screen passes the daily practice length). */
export const KS_MINUTES = 30;
/** "Almost" takes in a row at one tempo before it steps back one metronome mark (S4). */
export const ALMOSTS_BACK = 3;
/** Takes on one tempo step without passing before it counts as today's limit (review 3, #3). */
export const STEP_TAKES = FRUSTRATION.item.stepTakes;
/** Owner 2026-12-09: at most this many thinned-click takes after a stage's target (and its stretch climb), then on. */
export const THIN_TAKES = 3;
/** No ♩ below this (B2): the metronome's lowest mark. */
export const MIN_BPM = 40;

type Pulse = { nps: number; per: number; bpm: number };

/** The coach's state over a staged ladder (CoachState.ks). */
export interface KsState {
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: the visits whose quick confirmation take was played this session (once each). */
  confirmDone?: number[];
  /** Comfort per comfort kind (kind + hands) this session (nps); the scale's; the lowest per rung (a struggling hand). */
  comfort: Record<string, number>;
  scaleComfort: number;
  rungMin: Record<string, number>;
  /** The next pulsed take: notes per second, note value, ♩ (on the metronome marks). */
  nps: number;
  per: number;
  bpm: number;
  /** The last pulsed take of each exercise (kind and hands; each item of a rotating rung): the 10 % rule. */
  lastBy: Record<string, number>;
  /** The rung each `lastBy` take was on (a return reads only its own rung's). */
  lastRung?: Record<string, string>;
  /** Comfort kinds (an item's kind and hands) that reached eighths: they stay in eighths / triplets (U7, B2, S9). */
  eighths: string[];
  /** Rungs whose triplet feel has been explained once ("Triplets." after that); rungs whose limit was said today. */
  tripSaid: string[];
  limitSaid: string[];
  /** The next take is in free time / the rung's probe (the right hand's probe after a missed hands-together one); the
   *  scale's probe was missed (no probe on the next rung). */
  free: boolean;
  probe: boolean;
  probeRH: boolean;
  probeFailed: boolean;
  /** The rung whose probe was missed on timing alone and retaken once at the one graded drop (owner 2026-12-18): no second soft retake on it. */
  probeSoft?: string;
  /** The floor under the pulse after a gentle miss (first counted miss, right notes or most of them): while ksAfter runs, a
   *  new pulse for the same item never goes below it (setPulse) and keeps the note value the take was played in. Never stored. */
  guard?: { item: string; nps: number; per: number; bpm: number };
  /** In this stage item: clean / easy takes, misses in a row, "almost" in a row, takes on this tempo step, stepped back
   *  already (the next failure is the limit), misses at the lowest tempo. */
  clean: number;
  easy: number;
  bad: number;
  almost: number;
  stepTakes: number;
  stepped: boolean;
  /** The step-down's hands-separately takes still to play (SPEC-VARIATION-STEPS: right, then left, then together). */
  sep: ('R' | 'L')[];
  /** The step-down open on the stage (its easier takes and the return owed), and step-downs given per rung today. */
  step?: StepOpen | null;
  steps?: Record<string, number>;
  /** Free-time misses in a row on this item (three: let it be for today). */
  freeMiss: number;
  /** Speed: the last clean pulse in this item, its (lowered, U4) start, back at the last clean tempo after two misses. */
  good: Pulse | null;
  start: number;
  back: boolean;
  /** The speed target (nps) and the best clean nps on this item before the stage began (the step halves near it). */
  target: number;
  prior: number;
  /** Best clean nps on this item this visit; best per item this session; the session's best anywhere; the last clean pulse per item. */
  best: number;
  bestBy: Record<string, number>;
  sessionBest: number;
  lastGood: Record<string, Pulse>;
  /** A rotating rung (several items): each item's own pulse, and the items that reached their target (#6). */
  itemPulse: Record<string, Pulse>;
  itemDone: string[];
  /** Hand-split speed stages (practice/handTurn.ts): items at their target whose thinner click waits for the hand's next turn, at the
   *  pulse the target was reached at. */
  thinOwed?: Record<string, Pulse>;
  /** Rungs played clean this session (no more free time on them). */
  cleanRungs: string[];
  /** Stage level ids passed this session (closing clones by their base id); passed before it; at their limit today. */
  passed: string[];
  known: string[];
  limited: string[];
  /** The visit: when it began, its budget (ms), its takes, the stages passed in it (sentence names), the best clean pulse of each
   *  speed item in it (S3). */
  visitAt: number;
  visitBudget: number;
  visitTakes: number;
  visitPassed: T2[];
  visitBests: Record<string, Pulse & { target: number; hands: string; targetPer: number }>;
  /** Visits opened this session, and the ones finished today (a rung at its limit, a coordination stage given up: out of
   *  the rotation, #8). */
  visited: number[];
  finished: number[];
  /** Owner 2026-12-05 (one engine, two axes): the key axis of the spiral (spiral.ts) — the slots are this key's visits
   *  (scale, harmonised rung, rotating block …). Coordination stages are the blocked first exposure (their minute budget
   *  as before, SPEC-SPIRAL-PRACTICE §3); from the speed stage on, visits of 3 takes rotate over the set. */
  spiral?: Spiral;
  /** select.ts (owner 2026-12-07): the most distinct elements this session plays (its slots, + 1 from 30 minutes); the
   *  warm-up scale and the closing do not count. A finished element is not replaced past it. */
  cap?: number;

  /** Where each visit left off (its stage, item and pulse): a return re-enters a notch under it, without a warm-up. */
  left?: Record<string, { step: number; spec: number; nps: number; per: number }>;
  /** A warm-up / review: takes left, then the next open stage of the visit (or leave). */
  warmLeft: number;
  /** SPEC-SPIRAL-PRACTICE §3 (review B1): the known rung's first take is the cold check (the item is cold), in the
   *  warm-up's place — clean: the warm-up ends and the visit goes on; missed: the warm-up from its own pulse (this one). */
  /** Owner 2026-12-09 (stages.ts STRETCH): a clean review / measuring take at or above the goal climbs on — `left`
   *  takes, each a step faster, then the visit goes on as it would have (`then`: the next stage, -1 = leave, 'reach': the
   *  speed stage's target reached — the stage is done; `goal`: the pulse the target was reached at, where the thinned
   *  click runs after the climb, owner 2026-12-09). */
  stretchRun?: { left: number; then: number | 'reach'; goal?: Pulse } | null;
  /** The visit was just resumed (resumeVisit): its first climb step keeps the note value. */
  resumed?: boolean;
  coldCheck?: { /** missed: back to this pulse (0: the one tempo rule's drop from the take) */ nps: number; per?: number; /** Owner Q42: the take at last time's tempo when the item is not due — a working
   *  take, not a measuring one. */ plain?: boolean; /** Missed: this many review takes from `nps` (else warmLeft's). */ after?: number; /** An open stage: the take is judged as the stage's own (climb / the one tempo rule's drop). */ stay?: boolean } | null;
  /** Owner Q42 (warmUp.ts): the declared warm-up is running (80 % of the tempo reached); after it (its one repeat after a
   *  miss, `redo`) the take at last time's finishing tempo `bpm` (the item's ♩) — the measuring take when `meas`. */
  /** SPEC-VARIATION-STEPS §2.6: the line for an owed return just paid (said once, after the take that opened it). */
  owedSay?: { en: string; he: string } | null;
  warmTo?: { bpm: number; meas: boolean; redo?: boolean; /** an open stage: after the take at last time's tempo the stage goes on as usual */ stay?: boolean } | null;
  warmNext: number;
  /** The closing visit has begun; it is a review (at the target, or at the tempo of today's limit). */
  closing: boolean;
  /** Drills no-stall sweep (2026-12-10, I4 "a miss never raises the tempo"): per item, the speed (nps) of its last timed
   *  take when that take was not clean — no later ask of the item this session is faster until a clean take of it clears
   *  it (a visit return, the closing review or a re-entered stage read the tempo reached on earlier days and asked ♩138
   *  right after misses at ♩116). The measuring take at last time's tempo (owner Q42, measurePulse) is the one exception. */
  missAt?: Record<string, number>;
  review: boolean;
  reviewHere: boolean;
  /** A rung without stages with several items: how many were met at the comfort tempo before the rotating climb. */
  meet: number;
  /** Owner 2026-11-26: per rung, the next stage's lowest pulse (nps) — one metronome mark above the last clean take, so the
   *  challenge rises a little after every clean take and carries from stage to stage (absent in runs saved before it). */
  flow?: Record<string, number>;
  /** CALIBRATION-PIANO-GRADES §8.6: per flow key, the clean take (nps) the flow was last raised from. */
  flowFrom?: Record<string, number>;
  /** SPEC-CLIMB-SYNC §1: the first pulsed take of each rung today (nps): the climb slows once 25 % above it. */
  dayStart?: Record<string, number>;
  /** §9.2a: the first timed take of each item today (nps) — a "reset" with no clean take today goes back to it (per item,
   *  so a rotating session never sends one item to another's start). */
  dayStartBy?: Record<string, number>;
  /** SPEC-CLIMB-SYNC §1 (review 1): the best clean nps per comfort kind in any key as the session began (the "near best"
   *  factor: the take just played must not count as the best it is measured against). */
  bestAt?: Record<string, number>;
  /** SPEC-CLIMB-SYNC §2: the challenge takes — the take number of the last one, eligible takes counted, challenges had,
   *  missed ones per comfort kind, the tidy streak per rung, the pending one (the pulse to go back to), and this session's
   *  ceilings per comfort kind (the lowest missed challenge). */
  chal?: { seed: number; lastAt: number; eligible: number; had: number; fails: Record<string, number>; /** The one practice run per rung (../challenge.ts runNext; the challenge reads runClean, the step-down stepDue). */ run?: PracticeRun; pending: Pulse | null; ceil: Record<string, number>; /** SPEC-PRACTICE-LOOP §3.6: the hazard's clock, the session's last timed verdicts, the graded edge under each ceiling (nps), the episode in flight and a follow-up's number. */ lastMs?: number; recent?: boolean[]; edge?: Record<string, number>; ep?: ChalEpisode; follow?: number };
  /** Owner 2026-12-06: where each comfort kind's start this session came from (comfortStart), and the start of the stage
   *  item entered last — the brief's one line when a new exercise starts under the one just played. */
  why?: Record<string, StartWhy>;
  startWhy?: StartWhy | null;
  /** Lead rotation (owner 2026-12-12): the rung planned to lead this session (the first exercise after the scale) and
   *  why (keySelect leadRotate); the screen stores it as the key's last lead once it is played (DrillSettings.keyLead). */
  lead?: string;
  leadWhy?: LeadWhy;
  /** SPEC-PRACTICE-BY-SUBAREA §10.2 (the round's capacity): the visits played as SHORT VISITS this session — sub-areas the
   *  key round owes past the set's own, one visit each (keySelect roundShort), then out of the rotation. */
  short?: number[];
  /** BYKEY-AUDIT P3: the improvisation closer rests this session (lines were played last session; keyCoach linesRest). */
  closerRest?: boolean;
}

/** The best clean nps per comfort kind of the ladder's stages, in any key, now. */
function bestsAt(fam: FamilyDef, items: Record<string, ItemState>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of fam.levels) {
    if (!l.stage || l.stage.code === 'run') continue;
    for (let k = 0; k < l.specs.length; k++) {
      const d = stageDrill(l, k);
      const key = comfortKey(d);
      if (out[key] === undefined) out[key] = bestCleanNps(items, key, notesPerBeat(d));
    }
  }
  return out;
}

/**
 * How clean a clean take was, 0.15 ... 1 (owner 2026-11-27: the step is weighed by it, continuously): the timing spread,
 * the evenness and the hands against their limits - 1 at 40 % of the limit or better, down to 0.15 at the limit; the
 * weakest of them counts. 0 for a take that wasn't clean.
 */
export function stepQuality(m: TakeMetrics, drill: Drill): number {
  // SPEC-CLIMB-SYNC §9.2b: a thin wrapper — the one quality (timing, hands, evenness, volume, dynamics, length) is tempoRule's
  return takeQuality(m, drill);
}

const CEIL_MS = 30 * 86_400_000;
/** The ceiling known for this item: this session's for its comfort kind, or the item's own (30 days); 0 = none. */
function ceilOf(c: CoachState, d: Drill, items: Record<string, ItemState>, now: number): number {
  const s = c.ks!.chal?.ceil[comfortKey(d)] ?? 0;
  const it = items[d.itemId]?.ceil;
  const own = it && now - Date.parse(it.at) <= CEIL_MS ? it.nps : 0;
  return s && own ? Math.min(s, own) : s || own;
}

/**
 * The next pulse after a clean take (owner 2026-11-27; SPEC-CLIMB-SYNC §1): at x (1 + stepCap(at) x quality x near x
 * fresh) - the speed it started from and how clean it was, together - on the metronome marks at note value `per`: at
 * least one mark up, never more than stepCap(at), never past `target` (halved within 10 % of it, of the best or of a
 * ceiling; x 0.6 once today climbed 25 %).
 */
export function gradedUp(at: number, per: number, q: number, o: UpCtx): number {
  // SPEC-CLIMB-SYNC §9.2b: the step itself is tempoRule's (upNps: the quality, near the edge, today's climb, catch-up);
  // here only the grid — the metronome marks at note value `per`
  const want = upNps(at, q, o);
  if (o.target && want >= o.target - 1e-9) return o.target;
  const cur = (at * 60) / per;
  const top = (want * 60) / per;
  // never under one mark (upLimit): at fast tempi stepCap is smaller than a mark, and the off-grid pulse it gave was
  // snapped back to the same mark by setPulse - every clean take held (sixteenths from ♩120)
  const cap = (upLimit(at, per) * 60) / per;
  const under = MAELZEL.filter((g) => g > cur + 0.5 && g <= Math.min(top, cap) + 1e-9);
  let g = under.length ? under[under.length - 1] : MAELZEL.find((x) => x > cur + 0.5);
  // owner Q12 (2026-12-09): a precise take (L-150: every note right, the timing well inside its limit; tempoRule isPreciseTake) rounds UP to the next mark
  // when that stays within the step cap (and under a known ceiling): at mid tempi a precise and a sloppy-clean take no
  // longer land on the same mark. Every other take keeps the mark at or below the wanted pulse.
  if (isPreciseTake(q) && g !== undefined && g < top - 1e-9) {
    const upMark = MAELZEL.find((x) => x >= top - 1e-9);
    const ceilBpm = o.ceil && o.ceil > at ? (o.ceil * 60) / per : Infinity;
    if (upMark !== undefined && upMark <= cap + 1e-9 && upMark <= ceilBpm + 1e-9) g = upMark;
  }
  if (g === undefined || g > cap + 1e-9) g = Math.min(cap, cur * 1.03);
  const out = Math.round(((g * per) / 60) * 100) / 100;
  return o.target ? Math.min(o.target, out) : out;
}

// The challenge policy is shared app-wide (../challenge.ts; owner 2026-12-10): re-exported for the drills' callers.
export { chalDraw, chalTarget } from '../challenge';
/**
 * Owner 2026-11-29: the click thins at the target. Once a speed item's climb reaches its target with a clean take, the
 * next takes on that item hold the target and thin the click instead (coach.ts's ladders: all → 1&3 → 2&4 → 1 → a bar
 * on / a bar off; 2&4 first when jazz is the main style), one step per clean take; a miss steps back one level; another
 * item enters one level below the one reached; the teacher's "!" (exact) never thins; the probe, free time, hands apart,
 * warm-ups, reviews and the closing keep the full click; only `thinnable` drills thin. The ladder done (the bar-off take
 * clean), the item moves on as it did at its target. The count-in stays full (timeline.ts clickPlan).
 */
export const CLICK_PHRASE: Record<ThinClick, PhraseId> = { all: 'clickAll', '13': 'click13', '24': 'click24', one: 'clickOne', gap: 'clickGap', bar2: 'clickBar2', bar4: 'clickBar4' };
const CLICK_PHRASES: ReadonlySet<string> = new Set<string>(Object.values(CLICK_PHRASE));
/** The spoken click line, as the click axis says it (expr.ts clickSay), sentence-cased: the recorded phrase's text. */
export const clickLine = (k: ThinClick): T2 => {
  const s = clickSay(k);
  const cap = (x: string) => `${x[0].toUpperCase()}${x.slice(1)}.`;
  return { en: cap(s.en), he: `${s.he}.` };
};
/**
 * The owner's rule "every clean take raises the next one" (2026-11-26), extended 2026-11-29: a raise is the tempo up, OR
 * the click thinner at the target — the same tempo, a later step of the thin ladder (`jazz`: the jazz order).
 */
export function isRaise(a: { nps: number; thin?: ThinClick }, b: { nps: number; thin?: ThinClick }, jazz = false): boolean {
  if (b.nps > a.nps + 1e-9) return true;
  const lad = clickLadder({ jazz });
  return Math.abs(b.nps - a.nps) <= 1e-6 && lad.indexOf(b.thin ?? 'all') > lad.indexOf(a.thin ?? 'all');
}

export { CHAL_FAILS, CHAL_GAP, CHAL_TAIL_MIN, CHAL_TAU0, chalHazard, chalTau } from '../challenge';

const lv = (fam: FamilyDef, c: CoachState): LevelDef => fam.levels[c.step];
const inf = (l: LevelDef): StageInfo => l.stage!;
const baseId = (l: LevelDef) => l.id.replace(/~closing$/, '');
/**
 * Owner session 2026-12-13 (G♭, "the left hand was neglected"): a speed stage whose items are the same exercise in each
 * hand (B-6 "two octaves, each hand") climbed the first item (the right hand) on every visit — the left hand's item came
 * only after the right reached its target or its limit, i.e. never. Such a stage is entered and resumed on the hand the one balance
 * rule opens on (handSpec; owner 2026-12-24, practice/handTurn.ts: time, never a count of takes), each hand at its own tempo; when
 * one hand passes, meets its limit or has used its turn the other hand follows in the same visit. Inside a hand's turn the climb
 * is unchanged (the tempo build, the thinned click, the challenge), so the spiral's lead rotation and no-stall rules hold as before.
 */
export function handSplitSpeed(l: LevelDef): boolean {
  if (!l.stage || l.stage.kind !== 'speed' || l.specs.length < 2) return false;
  const hs = (l.specs as { hands?: string }[]).map((x) => x.hands);
  return hs.includes('R') && hs.includes('L');
}
/**
 * The item a hand-split stage plays now (`spec`: the ladder's own, or where the visit left): the hand the one balance rule opens on
 * (practice/handTurn.ts openingHand: the hand owed on this rung this session, the one that has rested, the one with less practice in
 * this key), and in it the first item not done this session — never one already done. Any other stage: `spec`.
 */
export function handSpec(l: LevelDef, spec: number, items: Record<string, ItemState>, c: Pick<CoachState, 'hand' | 'startedAt' | 'clockShift' | 'seed'>, done: readonly string[] = []): number {
  if (!handSplitSpeed(l)) return spec;
  const idx = l.specs.map((_, k) => k);
  const of = (h: OneHand) => idx.filter((k) => handOf(l, k) === h);
  const open = (h: OneHand) => of(h).filter((k) => !done.includes(stageDrill(l, k).itemId));
  const [R, L] = [open('R'), open('L')];
  if (!R.length || !L.length) return R.length || L.length ? (R.includes(spec) || L.includes(spec) ? spec : (R[0] ?? L[0])) : spec;
  const past = (h: OneHand) => of(h).reduce((a, k) => a + practisedMs(items[stageDrill(l, k).itemId], (stageDrill(l, k).beats * 60_000) / Math.max(1, stageDrill(l, k).startBpm)), 0);
  // (a rotating run stage has no coordination takes before it, its first visit is short: the left hand leads)
  const mine = handOf(l, spec);
  const dflt: OneHand = l.stage!.code === 'run' || mine === 'L' ? 'L' : 'R';
  const t = openingHand(c.hand, { ex: l.stage!.rung, shares: splitShares(l, items, R[0], L[0], sessionStartOf(c)), past: { R: past('R'), L: past('L') }, dflt });
  const its = t === 'R' ? R : L;
  return its.includes(spec) ? spec : its[0];
}
/** The two hands' shares of a hand-split stage, from the tempo each reached on the same item. */
function splitShares(l: LevelDef, items: Record<string, ItemState>, r: number, lh: number, now: number): { R: number; L: number } {
  if (twinOf(l, r) !== lh) return { R: 1, L: 1 };
  return handShares({ R: reachedOf(items[stageDrill(l, r).itemId], now), L: reachedOf(items[stageDrill(l, lh).itemId], now) });
}
/** The stage's items still open this session (not done, not marked with the stage). */
const splitOpen = (l: LevelDef, items: Record<string, ItemState>, done: readonly string[]): number[] =>
  l.specs.map((_, i) => i).filter((i) => !done.includes(stageDrill(l, i).itemId) && !(items[stageDrill(l, i).itemId]?.stages ?? []).includes(l.stage!.code));
/** After one hand's item of a hand-split stage passed or met its limit: the other hand's next open item (the same hand's next
 *  one only when the other has none), else null. */
function splitNext(l: LevelDef, from: number, items: Record<string, ItemState>, done: readonly string[]): number | null {
  if (!handSplitSpeed(l)) return null;
  const open = splitOpen(l, items, done).filter((i) => i !== from);
  return otherHand(l, from, open) ?? open[0] ?? null;
}
const visitSteps = (fam: FamilyDef, v: number): number[] => fam.levels.map((l, i) => (l.stage?.visit === v ? i : -1)).filter((i) => i >= 0);
const visits = (fam: FamilyDef): number => Math.max(...fam.levels.map((l) => l.stage?.visit ?? 0)) + 1;
const passedNow = (c: CoachState, l: LevelDef, items: Record<string, ItemState>) => c.ks!.passed.includes(baseId(l)) || c.ks!.known.includes(baseId(l)) || stagePassed({ ...l, stage: { ...inf(l), closing: false } }, items);
/** The flow's key (owner 2026-11-26: the next stage starts one mark above the last clean take): per rung and texture -
 *  AUDIT-KEY-SESSION-FLOW: double notes / block chords (B-5) climb on their own; the broken form's speed had put double
 *  thirds at ♩200 quarters. */
const flowKey = (fam: FamilyDef, s: StageInfo, d: Drill): string => {
  const first = fam.levels.find((l) => l.stage?.rung === s.rung && !l.stage.closing);
  return !first || kindOf(stageDrill(first, 0)) === kindOf(d) ? s.rung : `${s.rung}|${kindOf(d)}`;
};
/**
 * O5 (SPEC-PRACTICE-LOOP §3.7): a tempo stage not passed as itself whose item has been played and still owes its pass
 * at the target, its measuring take due now — owed, never "known": the session revisits it (for every learner).
 */
function owedStage(l: LevelDef | undefined, items: Record<string, ItemState>, now: number): boolean {
  const s = l?.stage;
  if (!l || !s || s.kind === 'coord' || s.code === 'run' || s.closing || stagePassed(l, items)) return false;
  return l.specs.some((_, k) => {
    const d = stageDrill(l, k);
    const st = items[d.itemId];
    return !!st && st.takes > 0 && !st.stages?.includes(s.code) && measureDue(st, now) && !itemPass(st, itemTargetBpm(d), itemTargetBpm(d)).target;
  });
}
/** A stage is open: not passed, and its gate (A-7 after A-6) passed. */
function isOpen(fam: FamilyDef, c: CoachState, l: LevelDef, items: Record<string, ItemState>): boolean {
  if (passedNow(c, l, items)) return false;
  const a = inf(l).after;
  if (!a) return true;
  const g = fam.levels.find((x) => x.stage?.rung === inf(l).rung && x.stage.code === a && !x.stage.closing);
  return !g || passedNow(c, g, items);
}
/** Open and not at its limit today (#8: a stage at its limit comes back only as a short review). */
const playable = (fam: FamilyDef, c: CoachState, l: LevelDef, items: Record<string, ItemState>) => isOpen(fam, c, l, items) && !c.ks!.limited.includes(baseId(l));
const rungKinds = (fam: FamilyDef, rung: string): string[] => [...new Set(fam.levels.filter((l) => l.stage?.rung === rung).map((l) => kindOf(stageDrill(l, 0))))];

/** A clean timed take this session on this rung by this hand (`cleanRungs`: `rung|hands`; a bare `rung` from a saved session
 *  counts for every hand). Both hands together cover each hand. */
const cleanHere = (ks: KsState, rung: string, hands: string): boolean => ks.cleanRungs.some((x) => x === rung || x === `${rung}|${hands}` || (hands !== 'RL' && x === `${rung}|RL`));

/** Owner rule "rubato then tempo" (2026-12-08, 12-21): an item's first take is untimed, one free take, unless the learner has
 *  played its kind clean already. A one-hand item of a rotating run stage reads that evidence by hand: the right hand clean
 *  says nothing of the left, so a never-played left hand of a known kind meets it untimed (before: any hand's clean take, in
 *  any key, opened it timed at the other hand's tempo - Held notes, left hand, ♩88). Every other stage, and a probe, keep
 *  the kind-wide rule. */
function firstMeeting(fam: FamilyDef, c: CoachState, s: StageInfo, d: Drill, items: Record<string, ItemState>): boolean {
  const ks = c.ks!;
  if (ks.probe || !hasRubato(d)) return false;
  const h = d.spec.hands;
  // (a rotating run stage: its items are the hands' own, met one after the other; the ladder's hand stages — A-1 right, A-2 left,
  // B-4 … — keep their stated order and tempi: SPEC-KEY-SESSION-2 §4.2 puts the left hand at min(1.0, 0.9 × the probe) after the right)
  const single = (h === 'R' || h === 'L') && s.code === 'run';
  if (single ? cleanHere(ks, s.rung, h) : ks.cleanRungs.some((x) => x === s.rung || x.startsWith(`${s.rung}|`))) return false;
  return !rungKinds(fam, s.rung).some((k) => (single ? kindCleanInHand(items, k, h) : kindClean(items, k)));
}
const minutesOf = (c: CoachState) => c.minutes ?? KS_MINUTES;
/** The key session's time budget is spent (SPEC-DIAGNOSTIC-FEEDBACK §5.3: a void then falls through to the summary). */
export const ksTimeUp = (c: CoachState, now: number): boolean => now - c.startedAt >= minutesOf(c) * 60_000;
const closingMs = (c: CoachState) => Math.min(CLOSING_MIN, minutesOf(c) * SHARE.closing) * 60_000;
/** B3b (§3.5): the fresh item's share of the session (its visit's budget, ≥ 2 minutes). */
const freshMs = (c: CoachState) => Math.max(2, minutesOf(c) * SHARE.other) * 60_000;
/** B3b: the ladder's fresh visit (stages.ts keySessionLadder), -1 when none. */
function freshVisitOf(fam: FamilyDef): number {
  const l = fam.levels.find((x) => x.stage?.fresh);
  return l?.stage ? l.stage.visit : -1;
}
const npsOf = (bpm: number, per: number) => (bpm * per) / 60;
const gridBelow = (bpm: number) => {
  const xs = MAELZEL.filter((m) => m < bpm - 1e-6);
  return xs.length ? xs[xs.length - 1] : Math.max(20, Math.floor(bpm - 1));
};
const closingVisitOf = (fam: FamilyDef) => fam.levels.find((l) => !!l.stage?.closing)?.stage!.visit ?? -1;
/** Build item 6 (AUDIT-IMPROV-FINAL §5, SPEC-PRACTICE-BY-SUBAREA §3.6): is visit v one of the ladder's closers? */
const isCloserV = (fam: FamilyDef, v: number): boolean => !!fam.levels[visitSteps(fam, v)[0]]?.stage?.closer;
/** The closer is on: a session of CLOSER_MIN_MINUTES or more whose ladder has one (under it lines is an ordinary slot). */
const closerOn = (fam: FamilyDef, c: CoachState): boolean => minutesOf(c) >= CLOSER_MIN_MINUTES && !c.ks?.closerRest && fam.levels.some((l) => !!l.stage?.closer);
/**
 * BYKEY-AUDIT P3 (owner wish 2026-12-18): lines rotate through the closer slot — the improvisation closer rests for a
 * session when Improvisation · lines was played in the key in the session before and the key round does not owe it; the
 * session then carries lines as an ordinary candidate (by need) and its closing room goes to the rotation. Decided once,
 * at the session's start (ks.closerRest), so it never flips mid-session.
 */
function linesRest(fam: FamilyDef): boolean {
  const cl = fam.levels.find((l) => !!l.stage?.closer);
  if (!cl?.stage || cl.stage.last === undefined || fam.keyRound?.due.includes('lines')) return false;
  return sessionsSince(fam.keySessions ?? [], cl.stage.last) === 0;
}
/**
 * The session's closer visit (-1 when off): the lick bridge when the visits `ids` (the set, the visits played) hold a
 * vocabulary slot, else the plain closer (the given or unseen stage). Always last before the closing; never a lead.
 */
function closerVisitFor(fam: FamilyDef, c: CoachState, ids: readonly (string | number)[]): number {
  if (!closerOn(fam, c)) return -1;
  const cl = fam.levels.filter((l) => !!l.stage?.closer);
  const lick = cl.find((l) => l.stage!.closer === 'lick');
  const plain = cl.find((l) => l.stage!.closer !== 'lick');
  const vocab = ids.some((id) => {
    const l = fam.levels[visitSteps(fam, Number(id))[0]];
    return !!l?.stage && !l.stage.closer && l.stage.area === 'vocabulary';
  });
  return ((vocab && lick) || plain)?.stage?.visit ?? -1;
}
const closerVisitOf = (fam: FamilyDef, c: CoachState): number => closerVisitFor(fam, c, [...(c.ks?.spiral?.set ?? []), ...(c.ks?.visited ?? [])]);
/** The 10 % rule's exercise: kind and hands (a rotating rung's items too: none jumps more than 10 % over the last take). */
const capKeyOf = (d: Drill, _s: StageInfo) => comfortKey(d);
const scaleLevel = (fam: FamilyDef, code: string) => fam.levels.find((l) => l.stage?.rung === 'scale' && l.stage.code === code && !l.stage.closing);
/** S10: the harmonised rungs wait until the scale has passed A-3 (piano). */
const harmGated = (fam: FamilyDef, c: CoachState, items: Record<string, ItemState>) => {
  const a3 = scaleLevel(fam, 'A-3');
  return !!a3 && !passedNow(c, a3, items);
};
const isHarm = (fam: FamilyDef, v: number) => {
  const s = inf(fam.levels[visitSteps(fam, v)[0]]);
  return s.code !== 'run' && s.rung !== 'scale';
};
/** The drill of the take now: the stage's item, or (at the lowest tempo, #5) one hand of a hands-together item. */
function takeDrill(fam: FamilyDef, c: CoachState): Drill {
  const l = lv(fam, c);
  const h = c.ks!.sep[0];
  return h ? stageDrill({ ...l, specs: [{ ...l.specs[c.spec], hands: h }] }, 0) : stageDrill(l, c.spec);
}

/** The click level of the take now (CLICK_PHRASE): the item's level while it holds its target, else 0 (every beat). */
function thinAt(c: CoachState, d: Drill): number {
  const ks = c.ks!;
  const t = c.thin;
  if (!t?.hold || t.id !== d.itemId || ks.probe || ks.free || ks.sep.length || ks.warmLeft > 0 || ks.closing || !clickThinnable(d)) return 0;
  return Math.max(0, Math.min(clickLadder(t).length - 1, t.lv));
}

/**
 * setPulse's ♩ for a pulse (notes per second) at note value `p`: on the metronome marks (the mark at or below it), no ♩
 * under MIN_BPM, and no faster than upLimit(last) - the step limit above the last take of the same exercise, never under
 * one mark (a limit under one mark pulled every rise back to the same mark at fast tempi). `noCap`: no step limit.
 */
/** The flow into another item above that item's own tempo reached is never more than this share above its source take. */
export const FLOW_JUMP = 0.1;
export function pulseBpm(nps: number, p: number, last: number, noCap = false): number {
  let bpm = Math.max(MIN_BPM, snapDown((nps * 60) / p + 0.5));
  if (last > 0 && !noCap) while (npsOf(bpm, p) > upLimit(last, p) + 1e-9 && gridBelow(bpm) >= MIN_BPM) bpm = gridBelow(bpm);
  return bpm;
}

/** Set the next take's pulse (U7, U11, B2): its note value — a hand that reached eighths stays in them, never quarters again,
 *  but no ♩ under 40 (quarters then); triplets only at ♩40 or more — its ♩ on the metronome marks, never more than 10 %
 *  (nps) above the last take of the same exercise. */
function setPulse(fam: FamilyDef, c: CoachState, nps: number, per?: number, noCap = false): void {
  const ks = c.ks!;
  const l = lv(fam, c);
  const s = inf(l);
  const d = stageDrill(l, c.spec);
  const key = comfortKey(d);
  let p = per ?? playOf(d, nps, !s.sub || ks.eighths.includes(key)).per;
  if (p === 3 && (nps * 60) / 3 < MIN_BPM - 0.5) p = 2;
  if (p > 1 && (nps * 60) / p < MIN_BPM - 0.5 && notesPerBeat(d) >= 1.99) p = (nps * 60) / 2 >= MIN_BPM - 0.5 || !s.sub ? 2 : 1;
  // owner 2026-12-06: a one-hand item's 10 % rule reads the last take of either hand on the kind (the right hand at ♩48
  // held its two-octave take to ♩56 right after the left hand's clean ♩88)
  const last = Math.max(0, ...handPeers(capKeyOf(d, s)).map((k) => ks.lastBy[k] ?? 0));
  let bpm = pulseBpm(nps, p, last, noCap);
  // never faster than the item's last take when it was missed (KsState.missAt), until a clean take of it clears that
  const miss = ks.missAt?.[d.itemId];
  if (miss !== undefined) while (npsOf(bpm, p) > miss + 1e-9 && gridBelow(bpm) >= MIN_BPM) bpm = gridBelow(bpm);
  // owner 2026-12-18 (D-flat scale: ♩78 eighths, "timing, again", then ♩60 quarters): the ONE floor under every pulse after a
  // gentle miss - the tempo rule's one drop (at most 5 %, on the mark at or above), in the note value the take was played in.
  // Whatever path asks for the next pulse (a warm-up redo, the cold check, the miss memory, a return, a start) lands here.
  const gd = ks.guard;
  if (gd && d.itemId === gd.item && npsOf(bpm, p) < gd.nps - 1e-6) {
    p = gd.per;
    bpm = gd.bpm;
  }
  if (bpm !== ks.bpm || p !== ks.per) ks.stepTakes = 0;
  ks.per = p;
  ks.bpm = bpm;
  ks.nps = npsOf(bpm, p);
  ks.almost = 0;
}

/** A comfort tempo; `struggle` (a step back, a missed probe) also caps the rung's fresh kinds (the struggling hand). */
const setComfort = (c: CoachState, rung: string, key: string, v: number, struggle = false) => {
  const ks = c.ks!;
  ks.comfort[key] = v;
  if (struggle) ks.rungMin[rung] = Math.min(ks.rungMin[rung] ?? Infinity, v);
};

/** The comfort tempo of the stage's item (§3.2, U6, S5): this session's for its comfort kind, else the last clean one × 0.9
 *  (capped by the tier benchmark and the item's target; a rung without stages by the session's best); a fresh kind starts at
 *  the scale's comfort and no faster than the rung's struggling hand. */
function comfortOf(c: CoachState, l: LevelDef, items: Record<string, ItemState>): number {
  const ks = c.ks!;
  const d = stageDrill(l, c.spec);
  const key = comfortKey(d);
  const s = inf(l);
  const npb = notesPerBeat(d);
  // S9: a hand that played clean in eighths before stays in eighths
  if (s.sub && npb >= 1.99 && !ks.eighths.includes(key) && kindCleanNps(items, key, npb, sessionStartOf(c)) >= 1.99) ks.eighths.push(key);
  if (ks.comfort[key] === undefined) {
    if (s.code === 'run') {
      const st = items[d.itemId];
      const last = kindOrOwn(kindCleanNps(items, key, npb, sessionStartOf(c)), ownCleanNps(st, npb, sessionStartOf(c)));
      const own0 = ((st?.goalBpm ?? d.startBpm) * npb) / 60;
      const own = last > 0 ? own0 : freshRunNps(st, d, own0, targetNps(l, d), learnerAt(c.subW, d), items, sessionStartOf(c));
      const cap = Math.min(targetNps(l, d), ks.sessionBest > 0 ? Math.max(ks.sessionBest, own) : Infinity);
      setComfort(c, s.rung, key, runComfortNps(last, own, cap));
    } else {
      let fresh = ks.scaleComfort > 0 ? ks.scaleComfort * (npb <= 1.01 ? 0.75 : 1) : FRESH_NPS;
      fresh = Math.min(fresh, ks.rungMin[s.rung] ?? Infinity);
      // the shared memory: the item's own last clean speed, else the same exercise in this key (another module's takes)
      const ownOf = (x: Drill) => ownCleanNps(items[x.itemId], npb, sessionStartOf(c)) || (reachedBpm(achieved(items, x, sessionStartOf(c))) * npb) / 60;
      const ownN = ownOf(d);
      // owner 2026-12-06 (B major thirds: right hand ♩48, left hand ♩88): a one-hand item reads the other hand's tempo on
      // the same exercise in this key too, and takes the higher (a clean take is a lower bound; the right hand's was its
      // slow first take); then the kind in any key, both hands; the player's level under it (comfortStart)
      const other = d.spec.hands === 'R' ? 'L' : d.spec.hands === 'L' ? 'R' : null;
      const ownP = other ? ownOf({ ...d, itemId: d.itemId.split(':').map((x, i) => (i === 3 ? other : x)).join(':'), spec: { ...d.spec, hands: other } }) : 0;
      const w = comfortStart(items, key, npb, s.tier, targetNps(l, d), fresh, drillInst(d), Math.max(ownN, ownP), ownP > ownN + 1e-9 ? (other as 'R' | 'L') : undefined, sessionStartOf(c));
      // a hand struggling this session (a missed probe, a step back) caps what the other hand or the level would set
      const cap = ks.rungMin[s.rung];
      const w1 = cap !== undefined && (w.src === 'hand' || w.src === 'level') && w.nps > cap ? { ...w, nps: cap } : w;
      // a fresh start reads the tempo arc's comfortable floor in notes per second (the tempo engine, tempo/firstTempo.ts comfortFloorBpm: density, not ♩)
      const tgtN = targetNps(l, d);
      // the learner's level in the sub-area (the engine's priority 2) only while this session has no evidence on the rung
      const w2 = freshFloorNps(w1, d, tgtN, npb, ks.scaleComfort > 0 || ks.rungMin[s.rung] !== undefined ? undefined : learnerAt(c.subW, d), items, sessionStartOf(c));
      ks.why = { ...(ks.why ?? {}), [key]: w2 };
      setComfort(c, s.rung, key, w2.nps);
    }
  }
  return ks.comfort[key];
}

/** Begin a stage (or the next item of one): its counters and pulse; free time only on a rung never played clean. */
function enter(fam: FamilyDef, c: CoachState, step: number, items: Record<string, ItemState>, spec0 = 0, at0?: { nps: number; per?: number; known?: boolean; /** the hand's turn is decided (practice/handTurn.ts) */ turn?: true }): void {
  const ks = c.ks!;
  // owner 2026-12-13: a hand-split speed stage plays the owed hand; switched to it, the tempo handed over (the other
  // hand's) is not its own — it starts from its own comfort
  const spec = at0?.turn ? spec0 : handSpec(fam.levels[step], spec0, items, c, ks.itemDone);
  const at = spec === spec0 ? at0 : undefined;
  c.step = step;
  c.spec = spec;
  // another stage or item: the click is full again (the level reached stays: the next item enters one below it)
  if (c.thin?.hold) c.thin = { ...c.thin, hold: false };
  const l = lv(fam, c);
  c.keys = [l.keys === 'major' || l.keys === 'minor' ? 0 : l.keys[0]];
  c.keyIdx = 0;
  ks.clean = 0;
  ks.easy = 0;
  ks.bad = 0;
  ks.stepped = false;
  ks.stepTakes = 0;
  ks.sep = [];
  ks.step = null;
  ks.freeMiss = 0;
  ks.good = null;
  ks.start = 0;
  ks.back = false;
  ks.review = false;
  const s = inf(l);
  const d = stageDrill(l, spec);
  ks.target = s.kind === 'speed' ? stretchTarget(l, d, items) : 0;
  const st = items[d.itemId];
  ks.prior = npsOf(reachedOf(st, sessionStartOf(c)), notesPerBeat(d));
  if (spec === 0) {
    ks.best = 0;
    ks.meet = 0;
  }
  // a stage that only adds range (A-7 after A-6, two octaves after one, both hands after each hand): at least k × the
  // tempo reached there, in its note value (the owner's flow, 2026-11-26, keeps every clean take rising: it may start higher)
  let fromPulse: { nps: number; per: number } | null = null;
  if (!at && s.from) {
    const src = fam.levels.find((x) => x.stage?.rung === s.rung && x.stage.code === s.from!.code && !x.stage.closing);
    if (src) {
      const sd = stageDrill(src, 0);
      const st0 = items[sd.itemId];
      const r0 = reachedOf(st0, sessionStartOf(c));
      const g = ks.lastGood[sd.itemId] ?? (r0 ? { nps: npsOf(r0, notesPerBeat(sd)), per: playOf(sd, npsOf(r0, notesPerBeat(sd)), !s.sub || ks.eighths.includes(comfortKey(sd))).per, bpm: 0 } : null);
      if (g) fromPulse = { nps: g.nps * s.from.k, per: g.per === 3 ? 2 : g.per };
    }
  }
  const cf = comfortOf(c, l, items);
  // owner 2026-12-05 (one shared achievement memory): the item's own tempo reached, in any module, opens it a notch under
  // there (achievement.ts RETURN_SHARE) — the session's comfort for the kind (set by a slower form: contrary motion) never
  // holds it below. Review B1: not capped at the stage's target either — a learner past it starts a notch under where
  // they are (capped, the start fell to the target every session and the take there was saved as the new tempo)
  const ownR = (achieved(items, d, sessionStartOf(c)).ownLast * Math.max(0.25, notesPerBeat(d))) / 60;
  const ownStart = ownStartNps(ownR);
  const comfort = Math.max(cf, (s.code !== 'run' && ks.flow?.[flowKey(fam, s, d)]) || 0, ownStart);
  // the brief's reason (owner 2026-12-06): the comfort tempo's evidence when it set the start, the item's own tempo when
  // that did; null when the flow (one mark above the last clean take of the rung) or a given pulse set it
  const cw = ks.why?.[comfortKey(d)];
  ks.startWhy = at ? null : ownStart >= comfort - 1e-9 && ownStart > 0 ? { nps: ownStart, known: ownR, src: 'own' } : cw && cf >= comfort - 1e-9 ? cw : null;
  // a review at a tempo already played (the target reached) is not a jump: no 10 % cap
  // (a tempo the item itself already reached is not a jump either: no 10 % cap from the slower form played before it)
  setPulse(fam, c, at?.nps ?? comfort, at?.per, !!at?.known || (!at && ownStart > 0 && comfort <= ownStart + 1e-9));
  // ("since this session began" = its seed, the first start: startedAt moves by the time away when a saved run resumes,
  // and items played before the save would then read as never played this session — coachRun.test resume)
  // CALIBRATION-PIANO-GRADES §8.6 (the shared memory): an item not played since this session began whose own tempo reached
  // (another module, an earlier session) is under the flow enters
  // no more than FLOW_JUMP above the clean take the flow came from — the flow's climb step is over 10 % under ~3.6 n/s, and
  // By topic's parallel scale left at ♩70 was opened at ♩80 after contrary motion clean at ♩72
  const fk0 = flowKey(fam, s, d);
  const flowSrc = !at && s.code !== 'run' ? ks.flowFrom?.[fk0] : undefined;
  if (flowSrc !== undefined && ownR > 0 && !!st?.last && Date.parse(st.last) < sessionStartOf(c) && (ks.flow?.[fk0] ?? 0) > ownR + 1e-9 && comfort > ownStart + 1e-9) {
    const top = Math.max(ownR, flowSrc * (1 + FLOW_JUMP));
    while (ks.nps > top + 1e-9 && gridBelow(ks.bpm) >= MIN_BPM) {
      ks.bpm = gridBelow(ks.bpm);
      ks.nps = npsOf(ks.bpm, ks.per);
    }
  }
  if (s.what === 'scale' && !at) ks.scaleComfort = ks.nps;
  if (fromPulse && fromPulse.nps > ks.nps) setPulse(fam, c, fromPulse.nps, fromPulse.per);
  ks.free = firstMeeting(fam, c, s, d, items);
  // SPEC-VARIATION-STEPS §2.6: a step-down return owed from an earlier session is paid when its item's speed stage opens:
  // the full take (timed, hands together) at the tempo it left, before anything new (never over a warm-up or a probe)
  if (s.kind === 'speed' && !ks.probe && !at) {
    const ow = payOwed(c, s.rung, d.itemId);
    if (ow) {
      const per = ow.per ?? ks.per;
      setPulse(fam, c, npsOf(ow.bpm!, per), per, true);
      ks.free = false;
    }
  }
}

/** SPEC-VARIATION-STEPS §2.6: the step-down return of this rung's item, if one is owed from an earlier session: taken off
 *  the record (paid), its line set to be said once after the next take. Null when none (a varied take's owed return is
 *  coach.ts varyArm's). */
function payOwed(c: CoachState, rung: string, itemId: string): OwedEntry | null {
  const key = owedKey(rung, itemId);
  const ow = c.owed?.[key];
  if (!ow || ow.v || ow.combo !== itemId || !ow.bpm) return null;
  const sp = stepPay(c.owed, key, true);
  c.owed = sp.owed;
  if (!sp.pay) return null;
  c.ks!.owedSay = stepLine({ k: 'owed', axis: ow.ease === 'hands' ? { en: 'hands together', he: 'שתי הידיים יחד' } : { en: 'in time', he: 'בקצב' } });
  return ow;
}

/** Switch to another item of a rotating rung at that item's own pulse (#6). */
function switchSpec(fam: FamilyDef, c: CoachState, spec: number, items: Record<string, ItemState>): void {
  const ks = c.ks!;
  c.spec = spec;
  if (c.thin?.hold) c.thin = { ...c.thin, hold: false };
  const l = lv(fam, c);
  const d = stageDrill(l, spec);
  ks.target = targetNps(l, d);
  ks.bad = 0;
  ks.back = false;
  ks.clean = 0;
  ks.stepped = false;
  ks.good = ks.lastGood[d.itemId] ?? null;
  ks.prior = ks.bestBy[d.itemId] ?? 0;
  const own = ks.itemPulse[d.itemId];
  // (an item's own raised tempo is no jump, as in resumeVisit: a slower sibling played in between never caps it under where it left)
  setPulse(fam, c, own?.nps ?? comfortOf(c, l, items), own?.per, !!own);
  // a hand never played clean on this rung meets its item untimed when the run stage rotates to it, as the stage's entry did for
  // its first item (the other hand's clean take, this session or before, is no evidence for it)
  const h = d.spec.hands;
  if (inf(l).code === 'run' && (h === 'R' || h === 'L')) ks.free = !own && firstMeeting(fam, c, inf(l), d, items);
}

/** One take of the next pulse, in milliseconds (the count-in and the line included): what a stage needs to be worth opening (S2). */
function takeMs(fam: FamilyDef, c: CoachState): number {
  const ks = c.ks!;
  const d = stageDrill(lv(fam, c), c.spec);
  if (ks.free) return (d.notes.length * 1.1 + 8) * 1000;
  const p = subDrill(d, ks.per);
  return (((p.beats + 4) * 60) / Math.max(20, ks.bpm) + 8) * 1000;
}

/** Owner Q44/Q46 (warmUp.ts): the pulse of the take at last time's finishing tempo — exactly the item's ♩ `bpm` in the
 *  stage's note value (off the metronome marks if need be: a measuring take must be at that tempo, never a mark under it). */
function measurePulse(fam: FamilyDef, c: CoachState, bpm: number): void {
  const ks = c.ks!;
  const npb = notesPerBeat(stageDrill(lv(fam, c), c.spec));
  const nps = npsOf(bpm, npb);
  setPulse(fam, c, nps, undefined, true);
  ks.bpm = Math.max(MIN_BPM, Math.round((nps * 60) / ks.per));
  ks.nps = npsOf(ks.bpm, ks.per);
  ks.stepTakes = 0;
}

/** Open a visit: the probe on a fresh rung, else its first playable stage; a known rung warms up first (U1); the closing (U1, #4). */
function openVisit(fam: FamilyDef, c: CoachState, v: number, items: Record<string, ItemState>, now: number): void {
  const ks = c.ks!;
  const idx = visitSteps(fam, v);
  ks.visitAt = now;
  ks.visitTakes = 0;
  ks.visitPassed = [];
  ks.visitBests = {};
  ks.warmLeft = 0;
  ks.warmNext = -1;
  ks.coldCheck = null;
  ks.stretchRun = null;
  ks.warmTo = null;
  ks.probe = false;
  ks.probeRH = false;
  if (!ks.visited.includes(v)) ks.visited.push(v);
  const s0 = inf(fam.levels[idx[0]]);
  ks.visitBudget = budgetOf(fam, c, v, now);
  if (s0.closing) {
    // #4: the scale's first open stage; A-6 below its target resumes where it stopped; passed → 3–4 octaves; else (or at
    // today's limit) two takes of review (U1, #7, #8)
    ks.closing = true;
    c.demo = false;
    const sv = fam.levels.findIndex((l) => l.stage?.rung === 'scale' && !l.stage.closing);
    const scaleIdx = sv >= 0 ? visitSteps(fam, inf(fam.levels[sv]).visit) : [];
    const first = scaleIdx.find((i) => isOpen(fam, c, fam.levels[i], items));
    const a6 = idx.find((i) => inf(fam.levels[i]).kind === 'speed')!;
    const a7 = idx.find((i) => inf(fam.levels[i]).kind === 'coord');
    const review = (step: number, at: { nps: number; per?: number; known?: boolean }, here: boolean) => {
      enter(fam, c, step, items, 0, at);
      ks.free = false;
      // (SPEC-WARMUP: one take, its redo only after a miss — tempo/warm.ts WARM_MAX)
      ks.warmLeft = WARM_MAX;
      ks.review = true;
      ks.reviewHere = here;
    };
    if (first !== undefined && inf(fam.levels[first]).kind === 'coord' && inf(fam.levels[first]).code !== 'A-7') {
      const lim = ks.limited.includes(baseId(fam.levels[first]));
      if (lim) review(first, { nps: ks.comfort[comfortKey(stageDrill(fam.levels[first], 0))] ?? FRESH_NPS }, true);
      else {
        enter(fam, c, first, items);
        ks.free = false;
      }
      return;
    }
    const d6 = stageDrill(fam.levels[a6], 0);
    const g = ks.lastGood[d6.itemId];
    if (!passedNow(c, fam.levels[a6], items)) {
      if (ks.limited.includes(baseId(fam.levels[a6])) && g) review(a6, { nps: g.nps, per: g.per === 3 ? 2 : g.per }, true);
      else {
        enter(fam, c, a6, items, 0, g ? { nps: g.nps, per: g.per === 3 ? 2 : g.per } : undefined);
        ks.free = false;
      }
      return;
    }
    if (a7 !== undefined && playable(fam, c, fam.levels[a7], items)) {
      enter(fam, c, a7, items);
      ks.free = false;
      return;
    }
    // AUDIT-KEY-SESSION-FLOW #2: a review is at a tempo already played on this item (today's last clean take, else its
    // best clean one), never above the stretched target - "a short review at the target" had been 10 % above the best
    const st6 = items[d6.itemId];
    const played6 = g?.nps ?? npsOf(reachedOf(st6, now), notesPerBeat(d6));
    const revNps = Math.min(stretchTarget(fam.levels[a6], d6, items), played6 || targetNps(fam.levels[a6], d6));
    review(a6, { nps: revNps, ...(g && g.nps === revNps ? { per: g.per === 3 ? 2 : g.per } : {}), known: true }, false);
    // held under the target by the 10 % rule (a slower take just before): then it is a review at this tempo
    if (ks.nps < targetNps(fam.levels[a6], d6) - 0.01) ks.reviewHere = true;
    return;
  }
  const open = idx.filter((i) => playable(fam, c, fam.levels[i], items));
  const played = rungKinds(fam, s0.rung).some((k) => kindPlayed(items, k));
  c.demo = !played;
  const sp = idx.find((i) => inf(fam.levels[i]).kind === 'speed');
  if (!open.length || (sp !== undefined && open[0] > sp)) {
    // U1: the rung is known up to its speed stage — a take there at 0.9 × the best (once more after a miss), then the
    // next open stage (or on)
    const at = sp ?? idx[idx.length - 1];
    const d = stageDrill(fam.levels[at], 0);
    const st = items[d.itemId];
    const best = npsOf(reachedOf(st, now), notesPerBeat(d));
    const g = ks.lastGood[d.itemId];
    c.demo = false;
    // SPEC-WARMUP (tempo/warm.ts, the one warm-up engine): the rung's first take in a new session (its last take
    // ≥ COLD_GAP_H ago) is the declared warm-up at 80 % of the tempo reached, then the take at last time's finishing
    // tempo (the measuring take when due); an in-session return gets the review (a take at 0.9 × the best).
    const npbD = notesPerBeat(d);
    const due = !g && !!st && measureDue(st, now);
    const endB = !g && st ? (due ? measureBpm(st, now, itemTargetBpm(d)) : endTempo(st, now)?.bpm ?? 0) : 0;
    // (owner 2026-12-22: at its target and owing checks, the item opens on the check itself: returns.ts checkFirst)
    const wp = !g && best && !c.warmDone?.includes(d.itemId) && !(due && checkFirst(items, d.itemId, itemTargetBpm(d), now, c.takes)) ? warmPlan({ st, next: endB, now }) : null;
    if (warmOn(wp)) {
      c.warmDone = [...(c.warmDone ?? []), d.itemId];
      enter(fam, c, at, items, 0, { nps: npsOf(wp.bpm, npbD) });
      ks.free = false;
      ks.warmLeft = 1;
      ks.warmTo = endB ? { bpm: endB, meas: due } : null;
      ks.warmNext = open.length ? open[0] : -1;
      ks.review = false;
      ks.reviewHere = false;
      return;
    }
    enter(fam, c, at, items, 0, g ? { nps: g.nps, per: g.per === 3 ? 2 : g.per } : best ? { nps: notchUnder(best) } : undefined);
    ks.free = false;
    ks.warmLeft = WARM_MAX;
    ks.coldCheck = null;
    ks.stretchRun = null;
    if (due && endB) {
      ks.coldCheck = { nps: notchUnder(best) };
      measurePulse(fam, c, endB);
    }
    ks.warmNext = open.length ? open[0] : -1;
    ks.review = !!g;
    ks.reviewHere = !!g;
    return;
  }
  const pr = idx.find((i) => !!inf(fam.levels[i]).probe);
  // §4.2: the probe once per kind on a fresh rung; after a missed scale probe the next rung starts at its first stage (S8)
  // owner 2026-11-26: a rung whose probe stage passed in another key opens with the same check at the comfort tempo (a new
  // key is not a new start: right hand, left hand, … again every day was the complaint)
  const fresh = idx.every((i) => !passedNow(c, fam.levels[i], items));
  const transfer = pr !== undefined && played && fresh && passedElsewhere(fam.levels[pr], items);
  // 2026-12-08 owner rule "rubato then tempo" overrides the timed check for a learner with no evidence (no take on the
  // rung's kinds, no self-report, tier 0 — the tier is set by measured takes, the self-report or the level test): a new
  // item starts in free time at its first stage, the timed ladder after the free-time pass (enter() sets ks.free)
  const noEvidence = !played && !c.skilled && s0.tier === 0;
  if (pr !== undefined && fresh && ((!played && !noEvidence && !(ks.probeFailed && s0.what !== 'scale')) || transfer)) {
    ks.probe = true;
    c.demo = false;
    enter(fam, c, pr, items, 0, transfer ? undefined : { nps: inf(fam.levels[pr]).probe!.nps });
    return;
  }
  // a speed stage reopened in this session resumes at its last clean pulse (never a second climb from scratch)
  const g = inf(fam.levels[open[0]]).kind === 'speed' ? ks.lastGood[stageDrill(fam.levels[open[0]], 0).itemId] : undefined;
  enter(fam, c, open[0], items, 0, g ? { nps: g.nps, per: g.per === 3 ? 2 : g.per } : undefined);
  if (g) ks.free = false;
  // SPEC-WARMUP (tempo/warm.ts): a speed stage already played, its first take in a new session — the declared warm-up on
  // it at 80 % of the tempo reached, then the take at last time's finishing tempo (the measuring take when due), then the
  // stage as usual
  if (!g && inf(fam.levels[open[0]]).kind === 'speed') {
    // (the drill the stage plays now: a hand-split speed stage opens on the owed hand, enter() → c.spec — its own tempo)
    const d0 = stageDrill(fam.levels[open[0]], c.spec);
    const st0 = items[d0.itemId];
    const r0 = reachedOf(st0, now);
    const e0 = endTempo(st0, now);
    // (an owed step-down return takes the place of "last time's tempo": the take after the warm-up is the full combination
    // at the tempo it left)
    const owedBpm = r0 > 0 ? payOwed(c, inf(fam.levels[open[0]]).rung, d0.itemId)?.bpm : undefined;
    const wp = r0 > 0 && (e0 || owedBpm) && !c.warmDone?.includes(d0.itemId) ? warmPlan({ st: st0, ref: r0, next: owedBpm ?? e0!.bpm, now }) : null;
    if (warmOn(wp)) {
      c.warmDone = [...(c.warmDone ?? []), d0.itemId];
      setPulse(fam, c, npsOf(wp.bpm, notesPerBeat(d0)));
      ks.free = false;
      ks.warmLeft = 1;
      const meas0 = measureDue(st0, now);
      ks.warmTo = owedBpm ? { bpm: owedBpm, meas: false, stay: true } : { bpm: meas0 ? measureBpm(st0, now, itemTargetBpm(d0)) : e0!.bpm, meas: meas0, stay: true };
    }
  }
}

/**
 * The key axis's slots that may be played now (§5, S10): not the closing, not a harmonised rung before the scale passed
 * A-3, not a rung finished today, and a staged rung only while it has an open stage.
 */
function slotOk(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>): SlotOk {
  const ks = c.ks!;
  const closingV = closingVisitOf(fam);
  const gated = harmGated(fam, c, items);
  return (id) => {
    const v = Number(id);
    if (v === closingV || ks.finished.includes(v) || (gated && isHarm(fam, v)) || isCloserV(fam, v)) return false;
    // the session's element cap: a new element only while fewer than the cap were played
    // (SPEC-KEY-SESSION-2 B1: once every element played is finished or done in the spiral, the session fills its length
    // with the next one)
    const played = ks.visited.filter((x) => x !== closingV);
    if (ks.cap !== undefined && !ks.visited.includes(v) && played.length >= ks.cap && played.some((x) => !ks.finished.includes(x) && !ks.spiral?.slots.find((y) => y.id === String(x))?.done)) return false;
    const idx = visitSteps(fam, v);
    if (!idx.length) return false;
    // B3b (§3.5): no fresh item under FRESH_MIN_MINUTES (By topic and the workout carry them)
    if (inf(fam.levels[idx[0]]).fresh && minutesOf(c) < FRESH_MIN_MINUTES) return false;
    return inf(fam.levels[idx[0]]).code === 'run' || idx.some((i) => playable(fam, c, fam.levels[i], items));
  };
}

/** The key axis over the ladder's visits in their planned order (scale, harmonised rung, rotating block, then the rest);
 *  a rung played on an earlier day is acquired from the start; the set by the session's minutes (beginners 2). */
function keySpiral(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>): Spiral {
  const closingV = closingVisitOf(fam);
  const fv = freshVisitOf(fam);
  const ids = [...Array(visits(fam)).keys()].filter((v) => v !== closingV && v !== fv && visitSteps(fam, v).length && !isCloserV(fam, v)).map(String);
  const known = (id: string) => {
    const idx = visitSteps(fam, Number(id));
    return rungKinds(fam, inf(fam.levels[idx[0]]).rung).some((k) => kindPlayed(items, k));
  };
  const sel = keySelect(fam, c, items, ids);
  const sp = spiralStart('key', [...sel.order, ...ids.filter((id) => !sel.order.includes(id))], known, sel.set.length, drillKnobs(c.pace));
  sp.set = sel.set;
  // (§10.2 the short visits ride in the set for their one visit: the rotation's size counts them until they leave)
  sp.size = Math.max(sp.size, sp.set.length);
  if (sel.short.length) c.ks!.short = sel.short.map(Number);
  c.ks!.cap = sp.set.length + (minutesOf(c) >= 30 ? 1 : 0);
  sp.cur = sp.set[0] ?? sp.cur;
  return sp;
}

/** A rung's shape for the hierarchy (SPEC-KEY-SESSION §B/§C): scale degrees, 3rds, triads, 7th chords; licks into them. */
type Shape = '1' | '3' | 't' | '7';
const shapeOfTitle = (en: string): Shape | null => (/7th chord/i.test(en) ? '7' : /triad/i.test(en) ? 't' : /\b3rds\b/i.test(en) ? '3' : /scale degree/i.test(en) ? '1' : null);
/** A lick rung's lick (1–3) and the shape it goes into, read from its items' kind (`kl-<lick>-<shape>-<dir>`, keyLicks.ts);
 *  null when the rung is not one lick into one shape (hands-together rows mix shapes). */
const lickOf = (l: LevelDef): { lick: number; shape: Shape } | null => {
  const ks = l.specs.map((sp) => /^kl-(\d)[a-z]*-([13t7])-/.exec(String((sp as { kind?: string }).kind ?? '')));
  if (!ks.length || ks.some((m) => !m)) return null;
  const [lick, shape] = [ks[0]![1], ks[0]![2]];
  return ks.every((m) => m![1] === lick && m![2] === shape) ? { lick: Number(lick), shape: shape as Shape } : null;
};
const localDayOf = (now: number) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** BYKEY-AUDIT P5: the need a Harmony step adds when it opens a waiting Comping / Solo sub-area (above the round's coverage term). */
export const UNLOCK_BONUS = 0.4;
/** BYKEY-AUDIT P3: the need an area not played in this key for two sessions adds … */
export const AREA_BALANCE_BONUS = 0.1;
/** … and the most a sub-area gains from being the least practised across all keys. */
export const LEAST_PRACTISED_BONUS = 0.08;
/** The piano area of a visit's group: a sub-area's area, a key-free group (touch, time) its own name. */
const pianoAreaOf = (g: string): string => (isPianoSub(g) ? SUB_AREA[g].area : g);

/**
 * The key axis's set by the one selection function (select.ts, owner 2026-12-07): every visit but the closing is a
 * candidate; the hierarchy gates it (7th chords wait for the triads, a lick for the shape it goes into and for the lick
 * before it; the harmonised rungs keep slotOk's wait for the scale's A-3); need = mastery gap + time since played + this
 * week's days; the session's minutes set the slots. The scale leads while it is a must (its coordination stages open),
 * else it is a candidate like the rest (SPEC-WARMUP Q6: no fixed scale opener; the warm-up is each item's own,
 * tempo/warm.ts).
 */
function keySelect(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, ids: string[]): { set: string[]; order: string[]; short: string[] } {
  if (c.ks!.closerRest === undefined) c.ks!.closerRest = linesRest(fam);
  const start = sessionStartOf(c);
  const today = localDayOf(start);
  const weekAgo = start - 7 * 86_400_000;
  const drillsOf = (v: number) => visitSteps(fam, v).flatMap((i) => fam.levels[i].specs.map((_, k) => stageDrill(fam.levels[i], k)));
  const speedOf = (v: number) => {
    const idx = visitSteps(fam, v);
    return idx.find((i) => inf(fam.levels[i]).kind === 'speed') ?? idx[idx.length - 1];
  };
  const gapOf = (v: number): number => {
    const l = fam.levels[speedOf(v)];
    if (passedNow(c, l, items)) return 0;
    const shares = l.specs.map((_, k) => {
      const d = stageDrill(l, k);
      return (items[d.itemId]?.cleanBpm ?? 0) / Math.max(1, itemTargetBpm(d));
    });
    return Math.max(0, 1 - Math.min(1, ...shares));
  };
  // a partial pass is enough to start the next element: the coordination stages passed, or half the target tempo clean
  const partial = (v: number): boolean => {
    const idx = visitSteps(fam, v);
    const sp = speedOf(v);
    const coordDone = idx.filter((i) => i < sp).every((i) => passedNow(c, fam.levels[i], items));
    return (idx.length > 1 && coordDone) || gapOf(v) <= drillKnobs(c.pace).gateGap;
  };
  const info = ids.map((id) => {
    const v = Number(id);
    const l0 = fam.levels[visitSteps(fam, v)[0]];
    const sts = drillsOf(v).map((d) => items[d.itemId]).filter((x): x is ItemState => !!x && x.takes > 0);
    const last = sts.map((x) => (x.last ?? '').slice(0, 10)).sort().pop() ?? '';
    const days = new Set(sts.flatMap((x) => (x.history ?? []).filter((h) => Date.parse(h.at) >= weekAgo).map((h) => h.at.slice(0, 10))));
    return { id, v, lk: lickOf(l0), title: l0.title.en, last, week: days.size, scale: inf(l0).rung === 'scale' };
  });
  const byShape = (sh: Shape) => info.find((x) => !x.lk && !x.scale && shapeOfTitle(x.title) === sh);
  const byLick = (lick: number, sh: Shape) => info.find((x) => x.lk?.lick === lick && x.lk?.shape === sh);
  const scale = info.find((x) => x.scale);
  const ready = (x: (typeof info)[number]): boolean => {
    const lk = x.lk;
    if (lk) {
      const base = lk.shape === '1' ? scale : byShape(lk.shape);
      const prev = lk.lick > 1 ? byLick(lk.lick - 1, lk.shape) : undefined;
      return (!base || partial(base.v)) && (!prev || partial(prev.v));
    }
    if (shapeOfTitle(x.title) === '7') {
      const tri = byShape('t');
      return !tri || partial(tri.v);
    }
    return true;
  };
  const scaleMust = !!scale && !partial(scale.v);
  // due for its measuring take near its target (an earlier day's play, cold now): finishing it beats starting anew
  const dueOf = (v: number): boolean => {
    const l = fam.levels[speedOf(v)];
    return l.specs.some((_, k) => {
      const d = stageDrill(l, k);
      const st = items[d.itemId];
      return !!st && st.takes > 0 && (st.cleanBpm ?? 0) >= PASS_SHARE * itemTargetBpm(d) - 1e-9 && measureDue(st, sessionStartOf(c)) && !itemPass(st, itemTargetBpm(d), itemTargetBpm(d)).target;
    });
  };
  // owner 2026-12-22: at its target, owing a check and back for it (returns.ts): it comes before new work (select.ts checkCarriers)
  const backOf = (v: number): boolean => {
    const l = fam.levels[speedOf(v)];
    return l.specs.some((_, k) => {
      const d = stageDrill(l, k);
      return checkBack(items, d.itemId, itemTargetBpm(d), start);
    });
  };
  // SPEC-VARIATION-STEPS §2.6: a step-down return owed from an earlier session is paid in the next one: the unit of its rung
  // is always among the session's units (pickUnits, SPEC-WORKOUT-SUBAREA §4.10, would rotate a sub-area visited yesterday out)
  const owedKeys = Object.keys(c.owed ?? {});
  const owedOf = (v: number): boolean => owedKeys.length > 0 && owedKeys.some((k) => k.split('|')[0] === inf(fam.levels[visitSteps(fam, v)[0]]).rung);
  // a rung with no open stage or finished today is not offered (slotOk); one waiting for the scale's A-3 is (S10: it joins
  // once A-3 passes — slotOk keeps it out until then)
  const ok = (id: string): boolean => {
    const v = Number(id);
    const idx = visitSteps(fam, v);
    if (!idx.length || c.ks!.finished.includes(v)) return false;
    return inf(fam.levels[idx[0]]).code === 'run' || idx.some((i) => playable(fam, c, fam.levels[i], items));
  };
  // SPEC-PRACTICE-BY-SUBAREA §3.3 (B3): the key round's coverage term (a key-based sub-area not yet visited in this
  // key's round) and one slot per sub-area while others can fill the set; the harmonised spine stays outside the groups
  const areaOf = (v: number) => {
    const s = inf(fam.levels[visitSteps(fam, v)[0]]);
    return { area: s.what === 'thirds' || s.what === 'triads' || s.what === 'sevenths' ? undefined : s.area, due: !!s.roundDue };
  };
  // B3b (§3.5): the fresh item is no candidate — the coach plays it once, before the closing (freshVisitOf)
  const freshV = info.filter((x) => !!inf(fam.levels[visitSteps(fam, x.v)[0]]).fresh || isCloserV(fam, x.v));
  // BYKEY-AUDIT P3 (owner wish 2026-12-18): two balance terms over the whole piano — the AREA (technique, touch, time,
  // harmony, comping, solo, improvisation) not played in this key in the last two sessions, and the sub-area least
  // practised across ALL keys (its takes against the most practised candidate's). They sit under the round's coverage
  // term and the unlock, so a round still closes and a waiting sub-area still opens; every candidate carries them but
  // the warm-up scale — the harmonised spine too, so the teaching order (3rds, triads, 7ths) keeps its place. A sub-area
  // the round still owes carries only its coverage term for the "rested" part (the round closes in its window).
  const starts = fam.keySessions ?? [];
  const areaLast = new Map<string, number>();
  // (the area's last visit: its sub-areas' own, the closer-driven lines and the fresh slot's kinds left out — they play
  // every session and would keep their area always "recent")
  for (const l of fam.levels) if (l.stage?.area && l.stage.last !== undefined && !l.stage.closer && !l.stage.fresh && l.stage.area !== 'lines') areaLast.set(pianoAreaOf(l.stage.area), Math.max(areaLast.get(pianoAreaOf(l.stage.area)) ?? -Infinity, l.stage.last));
  const maxAcross = Math.max(0, ...info.map((x) => inf(fam.levels[visitSteps(fam, x.v)[0]]).across ?? 0));
  const balanceBonus = (s: StageInfo, owed: boolean): number => {
    if (!s.area || s.fresh || s.closer || s.closing) return 0;
    const idle = (t: number | undefined | null) => starts.length >= 2 && sessionsSince(starts, t ?? null) >= 2;
    // the sub-area itself not played in this key for two sessions, and (a little more) its whole area
    const rested = owed ? 0 : (idle(s.last) ? AREA_BALANCE_BONUS : 0) + (idle(areaLast.get(pianoAreaOf(s.area))) ? AREA_BALANCE_BONUS / 2 : 0);
    const least = !owed && idle(s.last) && maxAcross > 0 && s.across !== undefined ? LEAST_PRACTISED_BONUS * (1 - Math.min(1, s.across / maxAcross)) : 0;
    return rested + least;
  };
  // build item 6 (§3.6 "no double lines"): with the closer on, lines is not a slot of the same session
  const noLines = closerOn(fam, c);
  const cands: SelectCand[] = info.filter((x) => !freshV.includes(x)).map((x) => {
    const a = areaOf(x.v);
    // (a beginner's set of 2 is the scale and the harmonised spine: the steering needs a free slot)
    const unlock = !!inf(fam.levels[visitSteps(fam, x.v)[0]]).unlock && sessionSlots(minutesOf(c), !c.skilled) >= 3;
    const bonus = (a.due ? KEY_ROUND_BONUS : 0) + (unlock ? UNLOCK_BONUS : 0) + (!x.scale ? balanceBonus(inf(fam.levels[visitSteps(fam, x.v)[0]]), a.due) : 0);
    // the level-gap term (owner 2026-12-17 late): the sub-area's share, capped by the set (select.ts gapCarriers)
    const lg = a.area ? inf(fam.levels[visitSteps(fam, x.v)[0]]).levelGap : undefined;
    // SPEC-LEVEL-TEST-ADAPTIVE §6.6: an unconfirmed rung (never played) is a confirmation candidate, capped by the set
    const cf = !x.last ? inf(fam.levels[visitSteps(fam, x.v)[0]]).confirm : undefined;
    return { id: x.id, order: x.v, gap: gapOf(x.v), last: x.last, week: x.week, ready: ok(x.id) && ready(x) && !(noLines && a.area === 'lines'), ...(dueOf(x.v) ? { due: true } : {}), ...(backOf(x.v) ? { check: true } : {}), ...(x.scale && scaleMust ? { must: true } : {}), ...(bonus ? { bonus } : {}), ...(a.due ? { cover: true } : {}), ...(a.area ? { group: a.area } : {}), ...(lg ? { levelGap: lg } : {}), ...(cf ? { confirm: cf } : {}) };
  });
  // SPEC-WORKOUT-SUBAREA §4.10: the one selector picks the session's planning units first (pickUnits over the key's
  // sub-areas: by need, a block of minutes each), then the set inside them (pickSet); a must stays whatever its unit
  const dayN = (d: string) => Math.floor(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) / 86_400_000);
  const byUnit = new Map<string, SelectCand[]>();
  for (const x of cands) if (x.group && (x.ready || x.must)) (byUnit.get(x.group) ?? byUnit.set(x.group, []).get(x.group)!).push(x);
  const units: UnitCand[] = [...byUnit].map(([id, xs]) => {
    const last = xs.map((x) => x.last.slice(0, 10)).filter(Boolean).sort().pop();
    const since = last ? dayN(today) - dayN(last) : undefined;
    return { id, visits: Math.max(0, ...xs.map((x) => x.week)), ...(xs.some((x) => x.due) ? { due: true } : {}), ...(since !== undefined && since <= 1 ? { recent: true } : {}), ...(since !== undefined ? { since } : {}) };
  });
  const chosen = units.length > 1 ? new Set(pickUnits(units, minutesOf(c)).map((u) => u.id)) : null;
  // (a unit holding an owed return is always among them: the return is one take, paid in the next session)
  if (chosen) for (const [id, xs] of byUnit) if (xs.some((x) => owedOf(x.order))) chosen.add(id);
  const slots = sessionSlots(minutesOf(c), !c.skilled);
  // (a unit holding one of today's checks is always among them)
  if (chosen) for (const x of checkCarriers(cands.filter((y) => y.ready || y.must), Math.floor(CHECK_SHARE * slots))) if (x.group) chosen.add(x.group);
  const rAll = pickSet(cands, slots, today, drillKnobs(c.pace).newMax, false, confirmCap(minutesOf(c)));
  const rIn = chosen ? pickSet(cands.filter((x) => !x.group || x.must || chosen.has(x.group)), slots, today, drillKnobs(c.pace).newMax, false, confirmCap(minutesOf(c))) : rAll;
  // (the set from the chosen units; every other offered id stays in the order, by need, for the session's later fills)
  const r = { set: rIn.set, order: [...rIn.set, ...rAll.order.filter((id) => !rIn.set.includes(id))] };
  // SPEC-WARMUP Q6 (owner 2026-12-18): no fixed scale opener — the scale leads only as a prerequisite (`must`: a key's
  // scale before anything in a key not yet known); else it is a candidate like the rest and the lead rotates over all
  const lead0 = scale && scaleMust && r.set.includes(scale.id) ? scale.id : null;
  let set = lead0 ? [lead0, ...r.set.filter((id) => id !== lead0)] : r.set;
  // lead rotation (owner 2026-12-12): the first exercise (after a must scale) changes from session to session
  set = rotateKeyLead(fam, c, set, r.order, lead0, gapOf, (v) => {
    const l = fam.levels[speedOf(v)];
    return l.specs.some((_, k) => (items[stageDrill(l, k).itemId]?.cleanBpm ?? 0) > 0);
  });
  // the set's least needed element: never the scale, the lead, a must or a short visit
  const leastNeeded = (keep: readonly string[]): string | undefined =>
    set
      .filter((id) => id !== lead0 && !keep.includes(id) && inf(fam.levels[visitSteps(fam, Number(id))[0]]).rung !== c.ks!.lead && !cands.find((x) => x.id === id)?.must)
      .map((id) => ({ id, n: needOf(cands.find((x) => x.id === id)!, today) + (cands.find((x) => x.id === id)!.bonus ?? 0) }))
      .sort((a, b) => a.n - b.n)[0]?.id;
  // (a lead rotated in from outside the set takes a place in it: a 15-minute session had held a third element, 2026-12-25)
  if (set.length > Math.max(slots, r.set.length)) {
    const out = leastNeeded([]);
    if (out) set = set.filter((id) => id !== out);
  }
  // §10.2 the round's quota: owed sub-areas past the set's own come in as short visits, right after the lead
  const short = roundShort(fam, c, set, cands, today);
  // BYKEY-AUDIT G2: the key-free groups (Touch, Time) are owed a light visit per round window: one short visit at most
  const light = freeShort(fam, c, set, short, cands);
  short.push(...light);
  // (the light visit takes the place of the set's least needed element — never the scale, the lead or a must — so the
  // session keeps its length and the round's own short visits keep theirs)
  if (light.length && set.length > 2) {
    const out = leastNeeded(short);
    if (out) set = set.filter((id) => id !== out);
  }
  if (short.length) {
    const at = Math.min(set.length, (lead0 && set[0] === lead0 ? 1 : 0) + 1);
    set = [...set.slice(0, at), ...short, ...set.slice(at)];
  }
  return { set, order: [...set, ...r.order.filter((id) => !set.includes(id))], short };
}

/**
 * SPEC-PRACTICE-BY-SUBAREA §10.2 (the round's capacity, 2026-12-13): the short visits of this session — the key round's
 * quota (practice/keyRound.ts roundQuota over roundWindow of the session's minutes) less the owed sub-areas the set
 * already visits (the warm-up scale and the harmonised spine count: their visits fill the round too); the neediest owed
 * candidate of each other owed sub-area, one per sub-area, ready ones only (the hierarchy gate holds), in need order.
 */
function roundShort(fam: FamilyDef, c: CoachState, set: readonly string[], cands: readonly SelectCand[], today: string): string[] {
  const round = fam.keyRound;
  // (the first round in a key plays its first session's set as before — the scale, the lead and its tempo build, every
  // rung new — and its quota starts with the second session; so does a short session's round (its window of 6 has the
  // room); a later round's first session from ROUND_SHORT_MINUTES carries its share: with 11–12 owed sub-areas from
  // Level 3 on, a window of 4 cannot spare a session)
  if (!round?.due.length || (round.fresh && (!round.known || minutesOf(c) < ROUND_SHORT_MINUTES))) return [];
  const q = roundQuota(round, roundWindow(minutesOf(c)));
  const owedOf = (id: string): string | undefined => {
    const s = inf(fam.levels[visitSteps(fam, Number(id))[0]]);
    return s.roundDue && s.area && round.due.includes(s.area) ? s.area : undefined;
  };
  // (build item 6: the closer is the session's visit of its sub-area — §3.4 "the closer as the lines visit")
  const cv = closerVisitFor(fam, c, set);
  const covered = new Set([...set, ...(cv >= 0 ? [String(cv)] : [])].map(owedOf).filter((a): a is string => !!a));
  let n = q - covered.size;
  if (n <= 0) return [];
  const out: string[] = [];
  // (due-ness first: an owed sub-area begun in this round but cut short by a session's end is finished before new ones)
  const begun = (x: SelectCand) => (round.begun?.includes(owedOf(x.id)!) ? 1 : 0);
  const ranked = cands.filter((x) => x.ready && !set.includes(x.id) && owedOf(x.id)).sort((a, b) => begun(b) - begun(a) || needOf(b, today) + (b.bonus ?? 0) - (needOf(a, today) + (a.bonus ?? 0)) || a.order - b.order);
  for (const x of ranked) {
    if (n <= 0) break;
    const a = owedOf(x.id)!;
    if (covered.has(a)) continue;
    covered.add(a);
    out.push(x.id);
    n--;
  }
  return out;
}

/**
 * BYKEY-AUDIT G2 (owner wish 2026-12-18; P2): Touch and Time are key-free, so the key round never owes them and the
 * rotation left them out (one session in ten). Each is owed a light visit: once `freeGap` sessions in this key passed
 * without a take of the group, ONE short visit of the neediest owed group (never two a session), ready ones only, not
 * already in the set. The sessions are counted over the takes of every candidate in the key (one clock for all groups).
 */
function freeShort(fam: FamilyDef, c: CoachState, set: readonly string[], short: readonly string[], cands: readonly SelectCand[]): string[] {
  const groups = cands.filter((x) => x.ready && isFreeGroup(x.group) && !set.includes(x.id) && !short.includes(x.id));
  if (!groups.length || set.some((id) => isFreeGroup(cands.find((x) => x.id === id)?.group))) return [];
  const starts = fam.keySessions ?? [];
  const gap = freeGap(roundWindow(minutesOf(c)));
  const owed = groups
    .map((x) => ({ x, n: sessionsSince(starts, inf(fam.levels[visitSteps(fam, Number(x.id))[0]]).last ?? null) }))
    .filter((y) => y.n >= gap)
    .sort((a, b) => b.n - a.n || a.x.order - b.x.order);
  return owed.length ? [owed[0].x.id] : [];
}

/** §10.2 the time a short visit of the key round is given (its VISIT_TAKES takes and the brief between). */
export const SHORT_VISIT_MS = 2 * 60_000;

/** Lead rotation's tempo-build window: the last lead may lead again while its speed stage is started and within this
 *  share of its target (one visit's climb finishes it: the one tempo rule climbs at most 10 % a take). */
export const LEAD_TEMPO_GAP = 0.1;
/** Why the session's lead is what it is (select.ts LeadWhy: the one lead rule). */
export type { LeadWhy };

/**
 * Lead rotation (owner 2026-12-12, memory lead-rotation-rule) through the one selector (select.ts leadRotate,
 * SPEC-WORKOUT-SUBAREA §4.5): the session's lead — the first exercise after a must scale — is not of the last session's
 * lead's unit in this key (BYKEY-AUDIT P4: by sub-area; the rung when the area is unknown). Exceptions: (1) the tempo
 * build — the last lead's own rung, its speed stage part-way and within LEAD_TEMPO_GAP of its target; (2) the hierarchy
 * gate — nothing else useful is open. Records `ks.lead` (the rung) and `ks.leadWhy`.
 */
function rotateKeyLead(fam: FamilyDef, c: CoachState, set0: string[], order: string[], scaleId: string | null, gapOf: (v: number) => number, started: (v: number) => boolean): string[] {
  const ks = c.ks!;
  const rungOf = (id: string) => inf(fam.levels[visitSteps(fam, Number(id))[0]]).rung;
  const areaOfV = (id: string): string | undefined => inf(fam.levels[visitSteps(fam, Number(id))[0]]).area;
  const last = fam.lastLead;
  const lastArea = last?.a ?? fam.levels.find((l) => l.stage?.rung === last?.r && !l.stage?.closing)?.stage?.area;
  const sameAsLast = (id: string): boolean => (lastArea !== undefined && areaOfV(id) !== undefined ? areaOfV(id) === lastArea : rungOf(id) === last?.r);
  const r = rotateLead(set0, order, {
    head: scaleId ? [scaleId] : [],
    // no last lead in this key, or it led this same session (started over within the cold gap): nothing to rotate
    first: !last || last.at > sessionStartOf(c) - COLD_GAP_MS,
    sameAsLast,
    // (the tempo build is one rung's climb: only the last lead's own rung may lead again)
    tempoBuild: (id) => {
      const v = Number(id);
      const gap = gapOf(v);
      return rungOf(id) === last?.r && gap > 0 && gap <= LEAD_TEMPO_GAP + 1e-9 && started(v);
    },
  });
  if (r.lead !== null) {
    ks.lead = rungOf(r.lead);
    ks.leadWhy = r.why;
  }
  return r.set;
}

/** The visit's minute budget (coordination stages only: SPEC-SPIRAL-PRACTICE §3; speed visits end by the spiral's takes). */
function budgetOf(fam: FamilyDef, c: CoachState, v: number, now: number): number {
  const s0 = inf(fam.levels[visitSteps(fam, v)[0]]);
  const remaining = minutesOf(c) * 60_000 - (now - c.startedAt);
  return s0.closing ? remaining : Math.min(s0.share * minutesOf(c) * 60_000, Math.max(0, remaining - closingMs(c)));
}

/**
 * A return to a visit this session (SPEC-SPIRAL-PRACTICE §2.5 / §3 re-entry): the stage and item it left on (else its first
 * open stage), one metronome mark under where it left (owner 2026-12-06; the spiral's own notch `_atNps` is not used) — it replaces the warm-up, the tempo is never
 * eased twice. A coordination stage re-enters at its comfort tempo. (No miss grace: the one tempo rule, owner 2026-12-05,
 * drops after every miss.)
 */
function resumeVisit(fam: FamilyDef, c: CoachState, v: number, items: Record<string, ItemState>, now: number, _atNps?: number): void {
  const ks = c.ks!;
  const L = ks.left?.[String(v)];
  const idx = visitSteps(fam, v);
  const step = L && idx.includes(L.step) && playable(fam, c, fam.levels[L.step], items) ? L.step : idx.find((i) => playable(fam, c, fam.levels[i], items));
  if (step === undefined || !L) return openVisit(fam, c, v, items, now);
  ks.visitAt = now;
  ks.visitTakes = 0;
  ks.visitPassed = [];
  ks.visitBests = {};
  ks.warmLeft = 0;
  ks.warmTo = null;
  ks.warmNext = -1;
  ks.coldCheck = null;
  ks.stretchRun = null;
  ks.probe = false;
  ks.probeRH = false;
  ks.visitBudget = budgetOf(fam, c, v, now);
  c.demo = false;
  let spec = step === L.step ? L.spec : 0;
  // owner 2026-12-13: a hand-split speed stage resumes on the owed hand — the other hand at one mark under its own last
  // tempo this session (tempo never resets on switching), else its own comfort
  let handNps: number | null = null;
  if (step === L.step && handSplitSpeed(fam.levels[step])) {
    const o = handSpec(fam.levels[step], spec, items, c, ks.itemDone);
    if (o !== spec) {
      spec = o;
      handNps = ks.lastBy[capKeyOf(stageDrill(fam.levels[step], o), inf(fam.levels[step]))] || 0;
      if (!handNps) {
        enter(fam, c, step, items, spec);
        ks.free = false;
        return;
      }
    }
  }
  if (inf(fam.levels[step]).kind === 'coord' || step !== L.step) {
    enter(fam, c, step, items, spec);
    ks.free = false;
    return;
  }
  // owner 2026-12-06 (tempo never resets on switching): one metronome mark under where it left — the lower of the pulse it
  // left at and the item's last take — at its note value. The expected-step notch (the spiral's `atNps`, returnBpm) plus
  // the snap to the mark below lost two to three marks, and a 3-take visit climbing one mark a take came back to the same
  // ♩40 → ♩44 every round.
  // owner 2026-12-10 (drills no-stall rec 2): a rotating rung (cadence voicings, broken-chord patterns) gives each item one
  // take a round — its own raised tempo (#6, itemPulse) is where it comes back, with no notch: the notch is for a visit
  // that climbs one item (with it the voicing walked down a mark every visit, ♩60 → 58 → 56)
  const rl = fam.levels[step];
  const own = inf(rl).code === 'run' && rl.specs.length > 1 ? ks.itemPulse[stageDrill(rl, spec).itemId] : undefined;
  if (own) {
    enter(fam, c, step, items, spec, { nps: own.nps, per: own.per, known: true });
    // (its items were met on the first visit: every clean take now raises its own item's tempo)
    ks.meet = Math.max(ks.meet, rl.specs.length - 1);
    ks.free = false;
    return;
  }
  const per = L.per === 3 ? 2 : L.per;
  // (only this rung's own takes: another rung of the same kind, the scale in thirds after the plain scale, left at its own
  // tempo, and the plain scale's return fell two marks to it: practiceNoStall rec 1, 2026-12-22)
  const ck = capKeyOf(stageDrill(fam.levels[step], spec), inf(fam.levels[step]));
  const played = ((ks.lastRung?.[ck] ?? inf(fam.levels[step]).rung) === inf(fam.levels[step]).rung && ks.lastBy[ck]) || L.nps;
  // (left in triplets: their ♩ in eighths falls between marks — the mark under it is already the step back)
  const eq = ((handNps ?? Math.min(L.nps, played)) * 60) / per;
  // (a return never starts above the take it left: the eighths mark that a triplet take rounds to — 103.5 → 104 — can be
  // over it, then the mark under)
  const mk = L.per === 3 ? snapDown(eq + 0.5) : gridBelow(snapNear(eq));
  const nps = ((mk * per) / 60 > (handNps ?? Math.min(L.nps, played)) + 1e-6 ? (gridBelow(mk) * per) / 60 : (mk * per) / 60);
  enter(fam, c, step, items, spec, { nps, per, known: true });
  ks.free = false;
  // (its first step goes up in the same note value: a triplet step there cost the mark the return took, and a 3-take
  // visit came back to the same ♩96 → ♩100 every round — 2026-12-09, the stretch's day 3)
  ks.resumed = true;
}

/** The coach's start over a staged ladder: the scale's visit (§5), the session's minutes (the caller's, else 30). */
export function ksStart(fam: FamilyDef, items: Record<string, ItemState>, now: number, bg: CoachBackground = {}): CoachState {
  const c: CoachState = {
    family: fam.id,
    steps: fam.levels.map((l) => l.id),
    step: 0,
    keys: [0],
    keyIdx: 0,
    spec: 0,
    passed: [],
    passedNow: 0,
    misses: 0,
    slower: 0,
    weak: [],
    side: null,
    demo: false,
    takes: 0,
    clean: 0,
    promoted: 0,
    sinceReview: 0,
    startedAt: now,
    seed: now,
    skilled: !!bg.skilled,
    up: 0,
    run: 0,
    almost: 0,
    easy: 0,
    carry: 0,
    probe: null,
    minutes: bg.minutes && bg.minutes > 0 ? bg.minutes : KS_MINUTES,
    // the learner's pace in this skill area (learnerRate, 2026-12-08): structure only, never a standard; a teacher's "!" ignores it
    ...(!bg.exact && bg.pace && bg.pace > 1 ? { pace: bg.pace } : {}),
    // owner 2026-11-29: the click thins at the target (CLICK_PHRASE); a teacher's "!" (exact) keeps the full click
    ...(bg.exact ? {} : { thin: { lv: 0, run: 0, ...(bg.jazz ? { jazz: true } : {}), ...(bg.subW?.pulse !== undefined ? { pulse: bg.subW.pulse } : {}) } }),
    ks: {
      comfort: {},
      scaleComfort: 0,
      rungMin: {},
      nps: 1,
      per: 1,
      bpm: 60,
      lastBy: {},
      eighths: [],
      tripSaid: [],
      limitSaid: [],
      free: false,
      probe: false,
      probeRH: false,
      probeFailed: false,
      clean: 0,
      easy: 0,
      bad: 0,
      almost: 0,
      stepTakes: 0,
      stepped: false,
      sep: [],
      freeMiss: 0,
      good: null,
      start: 0,
      back: false,
      target: 0,
      prior: 0,
      best: 0,
      bestBy: {},
      sessionBest: 0,
      lastGood: {},
      itemPulse: {},
      itemDone: [],
      cleanRungs: [],
      passed: [],
      // owner 2026-12-05 (one shared achievement memory): a stage played in another module the way it asks counts
      // (O5, owner "never hold back an advanced player"): a tempo stage known only by its tempo — reached clean on other
      // takes, never passed as itself — whose item still owes its measuring take stays open: the visit choice offers it
      // again (keySelect ok/playable) and its cold take passes it; otherwise a learner who climbed fast never closes it
      known: knownStages(fam.levels, items).filter((id) => !owedStage(fam.levels.find((l) => l.id === id), items, now)),
      limited: [],
      visitAt: now,
      visitBudget: 0,
      visitTakes: 0,
      visitPassed: [],
      visitBests: {},
      visited: [],
      finished: [],
      left: {},
      warmLeft: 0,
      warmNext: -1,
      closing: false,
      review: false,
      reviewHere: false,
      meet: 0,
      flow: {},
      chal: { seed: now, lastAt: -CHAL_GAP, eligible: 0, had: 0, fails: {}, run: {}, pending: null, ceil: {} },
      bestAt: bestsAt(fam, items),
    },
  };
  if (bg.owed) c.owed = bg.owed;
  c.ks!.spiral = keySpiral(fam, c, items);
  openVisit(fam, c, Number(c.ks!.spiral.cur) || 0, items, now);
  return c;
}

/** One row of the key session's plan (the ENTRY, SPEC-PRACTICE-BY-SUBAREA §3.8, mockup p4). */
export interface KsPlanRow {
  /** The visit (stages.ts StageInfo.visit). */
  v: number;
  /** set: the session's rotation; short: a key round's short visit; fresh: the fresh item (reading / play back /
   *  transposition in the key); closing: the scale again, at the end. */
  kind: 'set' | 'short' | 'fresh' | 'closer' | 'closing';
  /** The rung's name (the scale, a harmonised rung, the exercise level). */
  title: T2;
  /** The visit's sub-area (stage.area). */
  area?: string;
  /** Its minutes in the plan: the engine's own budgets (closing, fresh, a short visit, the warm-up), the rest of the
   *  session shared over the set by its visits' shares. */
  minutes: number;
  /** Never played (no take on any of its items). */
  isNew: boolean;
  fresh?: StageInfo['fresh'];
  /** What its takes share, in glyphs (drills/exerciseSig.ts). */
  sig?: ExerciseSig;
}

/**
 * The key session's plan as the coach starts it (ksStart's state: the spiral's set, the warm-up, the short visits, the
 * fresh item and the closing) — what the ENTRY lists before Start. Pure; reads the state, changes nothing. The order is
 * the coach's: the warm-up (or the scale leading the set), the set with the short visits after the lead, the fresh item
 * (sessions of FRESH_MIN_MINUTES or more), the closing.
 */
export function ksPlan(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>): KsPlanRow[] {
  const ks = c.ks;
  if (!ks?.spiral) return [];
  const minutes = minutesOf(c);
  const first = (v: number): LevelDef | undefined => fam.levels[visitSteps(fam, v)[0]];
  const isNew = (v: number) => visitSteps(fam, v).every((i) => fam.levels[i].specs.every((_, k) => !(items[stageDrill(fam.levels[i], k).itemId]?.takes ?? 0)));
  const shortMin = SHORT_VISIT_MS / 60_000;
  const rows: KsPlanRow[] = [];
  const add = (v: number, kind: KsPlanRow['kind'], min: number) => {
    const l = first(v);
    if (!l?.stage) return;
    const sig = sharedSig(l.specs.map((_, k) => stageDrill(l, k).sig));
    rows.push({ v, kind, title: l.stage.title, ...(sig ? { sig } : {}), ...(l.stage.area ? { area: l.stage.area } : {}), minutes: min, isNew: isNew(v), ...(l.stage.fresh ? { fresh: l.stage.fresh } : {}) });
  };
  const short = new Set(ks.short ?? []);
  const set = ks.spiral.set.map(Number);
  const fv = freshVisitOf(fam);
  const cv = closingVisitOf(fam);
  const withFresh = fv >= 0 && minutes >= FRESH_MIN_MINUTES;
  const clv = closerVisitFor(fam, c, ks.spiral.set);
  const fixed = short.size * shortMin + (withFresh ? freshMs(c) / 60_000 : 0) + (clv >= 0 ? closerMs(minutes) / 60_000 : 0) + (cv >= 0 ? closingMs(c) / 60_000 : 0);
  const shareOf = (v: number) => first(v)?.stage?.share ?? SHARE.other;
  const open = set.filter((v) => !short.has(v));
  const shares = open.reduce((s, v) => s + shareOf(v), 0);
  const left = Math.max(open.length, minutes - fixed);
  for (const v of set) add(v, short.has(v) ? 'short' : 'set', short.has(v) ? shortMin : shares > 0 ? (left * shareOf(v)) / shares : left / Math.max(1, open.length));
  if (withFresh) add(fv, 'fresh', freshMs(c) / 60_000);
  if (clv >= 0) add(clv, 'closer', closerMs(minutes) / 60_000);
  if (cv >= 0) add(cv, 'closing', closingMs(c) / 60_000);
  // whole minutes that add up to the session (largest remainder), at least 1 each
  const floor = rows.map((r) => Math.max(1, Math.floor(r.minutes)));
  let rest = Math.round(minutes) - floor.reduce((s, x) => s + x, 0);
  const byFrac = rows.map((r, i) => ({ i, f: r.minutes - Math.floor(r.minutes) })).sort((a, b) => b.f - a.f);
  for (let k = 0; rest > 0 && byFrac.length; k = (k + 1) % byFrac.length, rest--) floor[byFrac[k].i]++;
  return rows.map((r, i) => ({ ...r, minutes: floor[i] }));
}

/** The take the coach asks for now: free time, or the pulse at its note value and ♩ (§3). */
export function ksTake(fam: FamilyDef, c: CoachState, _items: Record<string, ItemState>, _order: Order, freeOk: FreeOk = () => true): CoachTake {
  const ks = c.ks!;
  const level = lv(fam, c);
  const s = inf(level);
  const drill0 = takeDrill(fam, c);
  // owner 2026-11-29: at the target, the click level reached on this item (none on the probe, free time, hands apart)
  const tl = thinAt(c, drill0);
  const k = tl > 0 ? clickLadder(c.thin)[tl] : null;
  const drill = k ? withClick(drill0, k) : drill0;
  // review round 2 S-a: a known rung's warm-up and a review (warmLeft, under the best) are saved as warm takes (takeKindOf):
  // no evidence of the tempo reached, never in the pass log
  const base = { drill, level, demo: c.demo && c.spec === 0, kind: 'main' as const, spec: c.spec, stageInfo: itemStageInfo(s, level, drill0), ...(ks.probe ? { probe: true } : {}), ...(ks.chal?.pending ? { challenge: true, ...(ks.chal.follow ? { follow: ks.chal.follow } : {}) } : {}), ...(ks.stretchRun ? { stretch: true } : {}), ...(k ? { thin: k, held: true } : {}), ...(ks.coldCheck ? (ks.coldCheck.plain ? {} : { coldCheck: true }) : ks.warmLeft > 0 ? { warm: true, ...(ks.warmTo ? { declared: true } : {}) } : {}) };
  // §6.6: an unconfirmed rung's first take is its quick confirmation take — one take at its target (no free time, no
  // warm-up, no climb), as in the workout's walk (coach.ts); the visit ends after it, clean or not
  if (s.confirm && !ks.confirmDone?.includes(s.visit) && !s.closing && !s.fresh && !s.closer) {
    const tb = itemTargetBpm(drill0);
    const npb = notesPerBeat(drill0);
    return { drill: drill0, level, demo: false, kind: 'main', spec: c.spec, stageInfo: itemStageInfo(s, level, drill0), stage: null, bpm: tb, play: playOf(drill0, (tb * npb) / 60, !s.sub || ks.eighths.includes(comfortKey(drill0))), nps: (tb * npb) / 60, confirm: true };
  }
  if (ks.free && freeOk(drill) && hasRubato(drill)) return { ...base, stage: 'free', bpm: drill.startBpm };
  const nps = npsOf(ks.bpm, ks.per);
  // the item's own ♩ (what the ladder logs): whole, but never rounded out of the pass band (wholeBpm)
  return { ...base, stage: null, bpm: Math.max(20, wholeBpm((nps * 60) / notesPerBeat(drill), itemTargetBpm(drill))), play: { per: ks.per, bpm: ks.bpm }, nps };
}

/** The speed stage alternates eighths and triplet eighths (owner 2026-11-25): items in eighths, once played in eighths. */
/** AUDIT-KEY-SESSION-FLOW #4: never a grouping conflict (pairs / 4-note groups in triplets, a mixed line with its own
 *  triplets) below CROSS_RHYTHM_FROM_TIER; from there it is the named cross-rhythm variant (crossTrip). Even 8ths only:
 *  a dotted or reverse-dotted figure keeps its own rhythm stages (hasUnevenOnsets). */
export const canTrip = (d: Drill, s: StageInfo): boolean => s.kind === 'speed' && s.sub && Math.abs(notesPerBeat(d) - 2) < 0.01 && !d.spec.swing && !hasTripletOnsets(d) && !hasUnevenOnsets(d) &&(!isCrossRhythm(d, 3) || s.tier >= CROSS_RHYTHM_FROM_TIER);
/** The triplet take of this item is the named cross-rhythm variant (it gets its own brief line). */
export const crossTrip = (d: Drill, s: StageInfo): boolean => canTrip(d, s) && isCrossRhythm(d, 3);

/** A new exercise whose first take is under this share of the last take's notes a second says so ('newSlower'). */
export const SLOWER_SAY = 0.8;
const NEXT_OF: Record<StageInfo['what'], PhraseId> ={ scale: 'nextScale', thirds: 'nextThirds', triads: 'nextTriads', sevenths: 'nextSevenths', other: 'nextOther' };
/** A rung's short name in the session's last line ("Next time: broken thirds, the speed."). */
const SHORT: Record<StageInfo['what'], T2 | null> = {
  scale: null,
  thirds: { en: 'broken thirds', he: 'טרצות שבורות' },
  triads: { en: 'broken triads', he: 'משולשים שבורים' },
  sevenths: { en: 'broken seventh chords', he: 'ספטאקורדים שבורים' },
  other: null,
};
const PRAISE: PhraseId[] = ['clean', 'nice', 'great'];
const PER_PHRASE: Record<number, PhraseId> = { 1: 'quarters', 2: 'eighths', 3: 'triplets', 4: 'sixteenths' };
const HAND_PHRASE: Record<string, PhraseId> = { R: 'right', L: 'left', RL: 'both' };
const HAND_NAME: Record<string, T2> = { R: { en: 'right hand', he: 'יד ימין' }, L: { en: 'left hand', he: 'יד שמאל' }, RL: { en: 'both hands', he: 'שתי ידיים' } };
const OCT_PHRASE: Record<number, PhraseId> = { 1: 'oct1', 2: 'oct2', 3: 'oct3', 4: 'oct4' };
/** A diagnosis in place of the verdict word: shown, said in English, Hebrew shown only (SPEC-DIAGNOSTIC-FEEDBACK §6.1). */
const diagPart = (d: T2): CoachLine => {
  const dot = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
  return { en: dot(d.en), he: dot(d.he), say: [dot(d.en)], sayHe: [], quietHe: true };
};
const join = (...ls: (CoachLine | null | undefined)[]): CoachLine => {
  const xs = ls.filter((x): x is CoachLine => !!x && !!(x.en || x.he));
  return { en: xs.map((x) => x.en).join(' '), he: xs.map((x) => x.he).join(' '), say: xs.flatMap((x) => x.say ?? []), sayHe: xs.flatMap((x) => x.sayHe ?? []) };
};

/** What changes from one item of a stage to the next (S7, S11): the hand, the octaves, the motion, double notes / blocks — or the next one. */
export function itemSwitch(l: Pick<LevelDef, 'specs'>, from: number, to: number): LinePart[] {
  const ph = specSwitch(l.specs[from] as SwitchSpec, l.specs[to] as SwitchSpec);
  // FIXES-FROM-PRACTICE 11 (owner 2026-12-02): the LH ostinato changed (1-5-8-5 → 1-5-10 → back) and the coach only said
  // "Next one." — when the material itself changes (another exercise or pattern of the rung), the new one is named
  const now = materialSwitch(l, from, to);
  return now ? [...ph.filter((p) => p !== 'nextOne'), now] : ph;
}

/** The exercise / pattern of an item, `kind` and `option` (the axes the hands / motion / octave phrases don't cover). */
const materialOf = (s: { kind?: string; option?: number }): string => `${s.kind ?? ''}#${(s.option ?? 0) % 100}`;

/** A rung whose items differ in their material (two ostinatos, two held-note patterns), not only in hands or octaves. */
export function rotatesMaterial(l: Pick<LevelDef, 'specs'>): boolean {
  return new Set(l.specs.map((s) => materialOf(s as { kind?: string; option?: number }))).size > 1;
}

/** What an item plays, from its title ("A♭ major: the scale over a LH 3-note ostinato across the bar" → "the scale over
 *  a LH 3-note ostinato across the bar"; "Held notes: hold 1 and 3, fingers 2-4-5 move · C · RH" → "hold 1 and 3, …"). */
export function itemWhat(d: Pick<Drill, 'title'>): T2 | null {
  const cut = (x: string): string | null => {
    const k = x.indexOf(': ');
    const tail = (k >= 0 ? x.slice(k + 2) : '').split(' · ')[0].trim();
    return tail || null;
  };
  const en = cut(d.title.en);
  const he = cut(d.title.he);
  return en && he ? { en, he } : null;
}

/** The coach's line when the next item plays other material: "Now: the scale over a LH 1-5-10 ostinato." (said in English). */
export function materialSwitch(l: Pick<LevelDef, 'specs'> & Partial<LevelDef>, from: number, to: number): CoachLine | null {
  const a = l.specs[from] as { kind?: string; option?: number } | undefined;
  const b = l.specs[to] as { kind?: string; option?: number } | undefined;
  if (!a || !b || materialOf(a) === materialOf(b) || !('id' in l) || !l.id) return null;
  let w: T2 | null = null;
  try {
    w = itemWhat(stageDrill(l as LevelDef, to));
  } catch {
    w = null;
  }
  if (!w) return null;
  const en = `Now: ${w.en}.`;
  return { en, he: `עכשיו: ${w.he}.`, say: [en], sayHe: [] };
}

/** SPEC-KEY-SESSION-2 §6 + FIXES-FROM-PRACTICE 11: a rung that rotates material briefs each item by what it plays (the
 *  rung's title alone named both ostinatos alike, so the brief never showed which one was due). */
export function itemStageInfo(s: StageInfo, l: Pick<LevelDef, 'specs'>, d: Pick<Drill, 'title'>): StageInfo {
  if (!rotatesMaterial(l)) return s;
  const w = itemWhat(d);
  if (!w) return s;
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  return { ...s, brief: { en: `${cap(w.en)}.`, he: `${w.he}.` } };
}
type SwitchSpec = { hands?: string; octaves?: number; motion?: string; family?: string; kind?: string; perBeat?: number; swing?: boolean; scale?: string; minor?: boolean; variant?: string };
const MOTION_PHRASE: Record<string, PhraseId> = { parallel: 'parallel', contrary: 'contrary', third: 'apart3', sixth: 'apart6', tenth: 'apart10', formula: 'formula' };
const SCALE_PHRASE: Record<string, PhraseId> = { major: 'major', harmonic: 'harmonic', melodic: 'melodic', natural: 'natural' };
/** The phrases of a variant axis (motion, scale type, swing, rhythm): a stage's entry adds them when they changed. */
const VARIANT_PHRASES: ReadonlySet<PhraseId> = new Set<PhraseId>([...Object.values(MOTION_PHRASE), ...Object.values(SCALE_PHRASE), 'otherScale', 'swing', 'straight', 'even', 'rhythm']);
/** L-127: the phrases that change how the next take is played (the motion, the scale, the note value, the click, free
 *  time, a challenge, hands apart) always stay in the one short line; the rest only while it has room. */
const HOW_PHRASES: ReadonlySet<PhraseId> = new Set<PhraseId>([...VARIANT_PHRASES, ...Object.values(PER_PHRASE), ...Object.values(CLICK_PHRASE), 'sameTempo', 'free', 'challenge', 'pulse', 'handsSep', 'tripletsAgain']);
const scaleOf = (s: SwitchSpec): string => s.scale ?? (s.minor ? 'harmonic' : 'major');
/** SPEC-DIAGNOSTIC-FEEDBACK B3 (rule B1): every axis that changes is said, the default too — back to parallel motion,
 *  straight eighths, even notes, another scale type, another note value. */
export function specSwitch(a: SwitchSpec, b: SwitchSpec): PhraseId[] {
  const out: PhraseId[] = [];
  if (a.hands !== b.hands && b.hands) out.push(HAND_PHRASE[b.hands]);
  if ((a.octaves ?? 2) !== (b.octaves ?? 2)) out.push(OCT_PHRASE[b.octaves ?? 2] ?? 'nextOne');
  // the motion only means something hands together (one hand alone has none)
  const motion = (s: SwitchSpec) => (s.hands === 'RL' ? (s.motion ?? 'parallel') : '');
  if (b.hands === 'RL' && motion(a) !== motion(b) && (a.hands === 'RL' || motion(b) !== 'parallel')) out.push(MOTION_PHRASE[motion(b)] ?? 'nextOne');
  if (/scale/.test(a.kind ?? '') && a.kind === b.kind && scaleOf(a) !== scaleOf(b)) out.push(SCALE_PHRASE[scaleOf(b)] ?? 'otherScale');
  if ((a.perBeat ?? 2) !== (b.perBeat ?? 2)) out.push(PER_PHRASE[b.perBeat ?? 2] ?? 'nextOne');
  if (!!a.swing !== !!b.swing) out.push(b.swing ? 'swing' : 'straight');
  if ((a.variant ?? 'even') !== (b.variant ?? 'even')) out.push((b.variant ?? 'even') === 'even' ? 'even' : 'rhythm');
  if (a.kind !== b.kind && b.kind === 'hl-3t') out.push('doubleThirds');
  else if (a.kind !== b.kind && /^hl-(tb|7b)$/.test(b.kind ?? '')) out.push('blockChords');
  if (!out.length) out.push(/cad/.test(b.family ?? '') ? 'nextVoicing' : 'nextOne');
  return out;
}

const OCT_EN = ['', 'one', 'two', 'three', 'four'];
const OCT_HE = ['', 'אחת', 'שתיים', 'שלוש', 'ארבע'];
/**
 * AUDIT-KEY-SESSION-FLOW #3 (owner 2026-11-29: "1 to 2 octaves very quickly — fine if intended"): the reason when the
 * next take of the same rung spans more octaves - the range grows once the smaller range passed (one clean take at the
 * comfort tempo, owner 2026-11-26). Null when the range does not grow.
 */
export function rangeWhy(from: Drill, to: Drill, sameRung: boolean): T2 | null {
  if (!sameRung || from.spec.kind !== to.spec.kind) return null;
  const a = (from.spec as { octaves?: number }).octaves ?? 2;
  const b = (to.spec as { octaves?: number }).octaves ?? 2;
  if (!(b > a) || a < 1 || b > 4) return null;
  const en = `${OCT_EN[a][0].toUpperCase()}${OCT_EN[a].slice(1)} ${a === 1 ? 'octave is' : 'octaves are'} steady, so ${OCT_EN[b]} now.`;
  const he = a === 1 ? `אוקטבה אחת כבר יציבה, אז עכשיו ${OCT_HE[b]}.` : `${a === 2 ? 'שתי' : OCT_HE[a]} אוקטבות כבר יציבות, אז עכשיו ${OCT_HE[b]}.`;
  return { en, he };
}

/** The note value a tempo is shown in (#9): the one it would be played in — eighths above ♩120 quarters, eighths over triplets. */
function unitAt(d: Drill, s: StageInfo, nps: number, eighthsLocked: boolean): number {
  const p = playOf(d, nps, !s.sub || eighthsLocked).per;
  return p === 3 ? 2 : p;
}

/** The end of a rung's visit (§6, S2, S3, S10): "C major scale: both hands, two octaves, contrary motion. ♩84 of ♩96
 *  eighths." — each hand's best in its own note value — then, when time stopped it and this session won't come back to it,
 *  the stage it resumes at next time. */
function visitLine(fam: FamilyDef, c: CoachState, done: boolean, now: number): CoachLine {
  const ks = c.ks!;
  const l = lv(fam, c);
  const s = inf(l);
  const names = ks.visitPassed;
  const parts: LinePart[] = [];
  const sep = names.some((x) => x.en.includes(',')) ? '; ' : ', ';
  parts.push(names.length ? { en: `${s.title.en}: ${names.map((x) => x.en).join(sep)}.`, he: `${s.title.he}: ${names.map((x) => x.he).join(sep)}.` } : { en: `${s.title.en}.`, he: `${s.title.he}.` });
  // the best of each hand: one per hand, the faster item of a hand; eighths rather than triplets (#9)
  const byHand = new Map<string, Pulse & { target: number; hands: string; targetPer: number }>();
  for (const b of Object.values(ks.visitBests)) {
    const cur = byHand.get(b.hands);
    if (!cur || b.nps > cur.nps) byHand.set(b.hands, b);
  }
  const bs = [...byHand.values()];
  const txt = (b: Pulse & { target: number; targetPer: number }, lang: 'en' | 'he') => {
    const per = b.per === 3 ? 2 : b.per;
    const bb = b.per === 3 ? snapNear(b.nps * 30) : b.bpm;
    const t = snapDown((b.target * 60) / b.targetPer + 0.5);
    const best = per === b.targetPer ? tempoText(bb, undefined, lang) : tempoText(bb, per, lang);
    return lang === 'en' ? `${best} of ${tempoText(t, b.targetPer, 'en')}` : `${best} מתוך ${tempoText(t, b.targetPer, 'he')}`;
  };
  if (bs.length === 1) parts.push({ en: `${txt(bs[0], 'en')}.`, he: `${txt(bs[0], 'he')}.` });
  else if (bs.length > 1) parts.push({ en: `${bs.map((b) => `${HAND_NAME[b.hands]?.en ?? ''} ${txt(b, 'en')}`.trim()).join('; ').replace(/^./, (x) => x.toUpperCase())}.`, he: `${bs.map((b) => `${HAND_NAME[b.hands]?.he ?? ''} ${txt(b, 'he')}`.trim()).join('; ')}.` });
  const out = line(...parts);
  if (done || s.closing || ks.limited.includes(baseId(l))) return out;
  // S2: no "Next time" for a stage this session comes back to (the closing returns to the scale; spare time reopens rungs)
  if (s.rung === 'scale' && closingVisitOf(fam) >= 0) return out;
  // the spiral brings an open rung back while time remains: "Next time" only when none is left
  const left = minutesOf(c) * 60_000 - (now - c.startedAt) - closingMs(c);
  if (s.code === 'run' || left > 90_000) return out;
  const pick = line('pickUp');
  const said: PhraseId[] = s.kind === 'speed' ? ['theSpeed'] : s.say;
  return join(out, { en: `${pick.en} ${s.long.en}.`, he: `${pick.he} ${s.long.he}.`, say: [...(pick.say ?? []), ...said.map((p) => PHRASES[p].en)], sayHe: [...(pick.sayHe ?? []), ...said.map((p) => PHRASES[p].he)] });
}

const HAND_OF: Record<'R' | 'L', T2> = { R: { en: "right hand's", he: 'של יד ימין' }, L: { en: "left hand's", he: 'של יד שמאל' } };
/**
 * Owner 2026-12-06: why a new exercise starts under the one just played, from the player's own data, in one short line —
 * the evidence shown in the note value the start is played in ("Your last clean on it: ♩98 eighths — a notch under.").
 * Null without evidence (the fixed 'newSlower' phrase then).
 */
export function startLine(w: StartWhy | null | undefined, per: number): CoachLine | null {
  if (!w || w.src === 'fresh' || !(w.known > 0)) return null;
  const b = snapNear((w.known * 60) / per);
  const at = snapNear((w.nps * 60) / per);
  const en = w.src === 'level' ? `Your level puts it at ${tempoText(at, per, 'en')}.` : `${w.src === 'hand' && w.hand ? `Your ${HAND_OF[w.hand].en}` : 'Your'} last clean on it: ${tempoText(b, per, 'en')} — a notch under.`;
  const he = w.src === 'level' ? `הרמה שלך שמה אותו על ${tempoText(at, per, 'he')}.` : `הנקי האחרון ${w.src === 'hand' && w.hand ? `${HAND_OF[w.hand].he} ` : 'שלך '}בתרגיל: ${tempoText(b, per, 'he')} — מעט מתחת.`;
  return { en, he, say: [en], sayHe: [] };
}

/** After a take: the next stage, tempo or visit, and the line (SPEC-KEY-SESSION-2 §3, §5, §6, §10). The gentle-miss floor
 *  (KsState.guard) lives only while the take is read. */
export function ksAfter(fam: FamilyDef, c0: CoachState, take: CoachTake, m: TakeMetrics, items0: Record<string, ItemState>, order: Order, now: number, freeOk: FreeOk = () => true): CoachNext {
  const r = ksAfterCore(fam, c0, take, m, items0, order, now, freeOk);
  if (!r.state.ks?.guard) return r;
  const { guard: _gone, ...ks } = r.state.ks;
  return { ...r, state: { ...r.state, ks } };
}

function ksAfterCore(fam: FamilyDef, c0: CoachState, take: CoachTake, m: TakeMetrics, items0: Record<string, ItemState>, order: Order, now: number, freeOk: FreeOk = () => true): CoachNext {
  // owner 2026-12-06 (SPEC-CLIMB-SYNC §9.2a, tempoRule missGrade): the size of the drop follows the size of the miss — the
  // take graded once (hold / one / two / reset) in the speed it was played at, against the item's best, today's last clean
  // pulse, its reached tempo and the visit's memory (misses in a row, the bars). A "hold" (right notes in the wrong octave,
  // slips within the free ones, the same bar twice → its spot fix, fatigue → a break) is held like "almost"
  const gid = take.drill.itemId;
  const gPlay = take.play ? subDrill(take.drill, take.play.per) : take.drill;
  const gTimed = take.stage === null;
  const gBars = gTimed && m.verdict === 'not' && m.perNote?.length ? missBars(m, (b) => barOfBeat(gPlay, b)) : null;
  const gIt = items0[gid];
  const gNpb = notesPerBeat(take.drill);
  // the item's reliable (reached) speed: a miss well under it is forgiven once (§9.2a), a climb from under it catches up (§9.2b)
  const gRel = gIt ? (reachedOf(gIt, now) * gNpb) / 60 || undefined : undefined;
  // (a challenge take is no miss evidence — src/engine/challenge.ts: a missed one costs nothing, no miss run, no grade)
  const mgCtx: MissCtx | null = gTimed && m.verdict === 'not' && !take.challenge
    ? {
        nps: take.nps ?? m.nps,
        best: Math.max(c0.ks!.bestBy[gid] ?? 0, gIt?.cleanBpm ? (gIt.cleanBpm * gNpb) / 60 : 0) || undefined,
        lastClean: c0.ks!.lastGood[gid]?.nps,
        reliable: gRel,
        run: c0.miss?.id === gid ? c0.miss : null,
        bars: gBars,
        warm: c0.ks!.warmLeft > 0 || (!!c0.ks!.coldCheck && !c0.ks!.coldCheck.stay) || !!take.warm,
        start: c0.ks!.dayStartBy?.[gid],
      }
    : null;
  const mg: MissGrade | null = mgCtx ? missGrade(m, mgCtx) : null;
  // the one verdict as the tempo reads it (tempoRule stepVerdict): a miss graded hold is held like "almost"
  const verdict = stepVerdict(m, mg);
  const noPen = m.verdict === 'not' && verdict === 'almost';
  // an octave-only take and one hand alone where both were asked (L-134) are no evidence about the tempo
  const octOnly = noPen && (!!m.octave?.only || !!m.oneHand);
  const clean = verdict === 'clean';
  const ks0 = c0.ks!;
  const ks: KsState = { ...ks0, comfort: { ...ks0.comfort }, rungMin: { ...ks0.rungMin }, lastBy: { ...ks0.lastBy }, bestBy: { ...ks0.bestBy }, lastGood: { ...ks0.lastGood }, itemPulse: { ...ks0.itemPulse }, itemDone: [...ks0.itemDone], eighths: [...ks0.eighths], tripSaid: [...ks0.tripSaid], limitSaid: [...ks0.limitSaid], cleanRungs: [...ks0.cleanRungs], passed: [...ks0.passed], limited: [...ks0.limited], visitPassed: [...ks0.visitPassed], visitBests: { ...ks0.visitBests }, visited: [...ks0.visited], finished: [...ks0.finished], left: { ...(ks0.left ?? {}) }, sep: [...ks0.sep], ...(ks0.dayStart ? { dayStart: { ...ks0.dayStart } } : {}), ...(ks0.chal ? { chal: { ...ks0.chal, fails: { ...ks0.chal.fails }, run: { ...(ks0.chal.run ?? {}) }, ceil: { ...ks0.chal.ceil }, edge: { ...(ks0.chal.edge ?? {}) }, recent: [...(ks0.chal.recent ?? [])] } } : {}) };
  // (SPEC-PRACTICE-LOOP I18: the variation takes since the last plain take count in the challenge's slump; their run is
  // the rung's one run already — coach.ts varyAfter feeds it take by take, the step-down included)
  for (const v of c0.vary?.chal ?? []) if (ks.chal) ks.chal.recent = [...(ks.chal.recent ?? []), v.clean].slice(-10);
  const c: CoachState = { ...c0, ks, takes: c0.takes + 1, ...(c0.vary?.chal ? { vary: { ...c0.vary, chal: undefined } } : {}), clean: c0.clean + (clean ? 1 : 0), demo: false, ...(gTimed && !take.challenge ? { miss: nextMissRun(c0.miss, gid, m.verdict, mg, gBars, take.nps ?? m.nps) } : {}) };
  // the item's miss memory (KsState.missAt): a timed take not clean holds every later ask of the item at or under it; a
  // clean take clears it (the raw verdict: a held "almost" or a held miss is not clean either)
  if (gTimed && (take.nps ?? m.nps) > 0 && !take.challenge) {
    const mAt = { ...(ks0.missAt ?? {}) };
    if (m.verdict === 'clean') delete mAt[gid];
    else mAt[gid] = Math.min(mAt[gid] ?? Infinity, take.nps ?? m.nps);
    ks.missAt = mAt;
  }
  // owner 2026-12-18 (the one floor): a gentle miss - the first counted miss in a row, right notes or most of them (graded hold
  // or one; a warm-up or cold-check miss is read as it would be on a plain take) - leaves the item's next pulse no lower than
  // the tempo rule's one drop, in the note value it was played in (setPulse). A wrong-notes miss (two / reset) and the second
  // miss in a row keep their own, bigger drop.
  if (mgCtx && mg && (take.nps ?? m.nps) > 0) {
    const gg = mg.why === 'warm' ? missGrade(m, { ...mgCtx, warm: false }) : mg;
    if ((gg.grade === 'hold' || gg.grade === 'one') && gg.why !== 'repeat') {
      const at0 = take.nps ?? m.nps;
      const per0 = take.play?.per ?? ks.per;
      const to = missDrop(at0, per0);
      // (I25, never hold back an advanced player: two cases of a take above the stage's own target keep their own rules, the floor
      // is never laid over them - the second miss in a row there is the step back to the target, and a miss in the stretch climb
      // returns to the goal tempo, not to a notch under the stretched one. The first plain miss above the target is a gentle one.)
      const own = take.stage === null ? targetNps(lv(fam, c0), take.drill) : 0;
      if (to < at0 - 1e-9 && !(own > 0 && to > own + 1e-6 && (c0.ks!.bad >= 1 || !!c0.ks!.stretchRun))) ks.guard = { item: gid, nps: to, per: per0, bpm: Math.max(MIN_BPM, Math.round((to * 60) / per0)) };
    }
  }
  if (gTimed && !take.warm && ks.dayStartBy?.[gid] === undefined && (take.nps ?? m.nps) > 0) ks.dayStartBy = { ...(ks.dayStartBy ?? {}), [gid]: take.nps ?? m.nps };
  // §9.2b: the slowest counted miss on the item this session (stepCtx: no catch-up toward a tempo missed today)
  if (mg && mg.counts && mg.grade !== 'hold') c.missLow = { ...(c0.missLow ?? {}), [gid]: Math.min(c0.missLow?.[gid] ?? Infinity, take.nps ?? m.nps) };
  /** §9.2b: the climb's context — the one helper (tempoRule stepCtx): the item's best / ceiling / reliable with the
   *  session's sharper rung best, challenge ceiling, today's start and target. */
  const stepMul = drillKnobs(c0.pace).stepMul;
  const ctxOf = (o: { best?: number; start?: number; target?: number }, d: Drill): UpCtx => ({
    ...stepCtx(items[gid] ?? gIt, { npb: gNpb, now, bestNps: o.best, ceilNps: c.ks!.chal?.ceil[comfortKey(d)] || undefined, startNps: o.start, targetNps: o.target, missedNps: c.missLow?.[gid] }),
    ...(stepMul > 1 ? { stepMul } : {}),
  });
  const items: Record<string, ItemState> = { ...items0 };
  const marks: ItemState[] = [];
  const saveMark = (st: ItemState) => {
    items[st.itemId] = st;
    const k = marks.findIndex((x) => x.itemId === st.itemId);
    if (k >= 0) marks[k] = st;
    else marks.push(st);
  };
  const level = lv(fam, c);
  const s = inf(level);
  const d = take.drill;
  const easy = clean && take.stage === null && easyTake(m, d);
  const split = handSplitSpeed(level);
  const rotating = s.code === 'run' && level.specs.length > 1;
  /** A rotating rung's next item (`dflt`: the ladder's own next): the other hand's when the rung has one for each; after hands
   *  together, the hand that opens (a visit that ends early has served each hand alone too, owner 2026-12-13). */
  const nextRound = (rest: readonly number[], dflt: number): number => {
    if (!split || rest.length < 2) return dflt;
    const one = handOf(level, c.spec) === 'RL' ? rest.filter((k) => handOf(level, k) !== 'RL') : [];
    if (!one.length) return otherHand(level, c.spec, rest) ?? dflt;
    const k = handSpec(level, one[0], items, c, ks.itemDone);
    return one.includes(k) ? k : one[0];
  };
  const sepTake = ks.sep.length > 0;
  /** Practice/handTurn.ts in a hand-split speed stage: the other hand's open item, once this hand has used its turn; else null. */
  const turnTo = (): number | null => {
    if (!split || rotating || s.kind !== 'speed' || s.closing || c.exact) return null;
    const nk = otherHand(level, take.spec, splitOpen(level, items, [...ks.itemDone, d.itemId]));
    if (nk === null) return null;
    const h = handOf(level, take.spec) as OneHand;
    const slots = (ks.spiral?.set ?? []).filter((x) => !ks.spiral!.slots.find((y) => y.id === x)?.done).length;
    const shares = h === 'R' ? splitShares(level, items, take.spec, nk, now) : splitShares(level, items, nk, take.spec, now);
    return turnOver(c.hand, { ex: s.rung, h, shares, left: (minutesOf(c) * 60_000 - (now - c.startedAt)) / Math.max(1, slots), ok: clean }) ? nk : null;
  };
  ks.visitTakes++;
  let ceiling: CoachNext['ceiling'];
  // the line: the verdict, then what comes next — a directive, or the next stage's phrases; the tempo once, at the end
  const head: PhraseId = clean ? PRAISE[c.takes % PRAISE.length] : m.verdict === 'almost' ? 'almost' : 'notYet';
  let dir: LinePart[] = [];
  let tempo = false;
  let leave: 'done' | 'budget' | 'visit' | null = null;
  // §6.6: a quick confirmation take answers once; clean or not the visit is over (a miss leaves an ordinary learning step,
  // nothing lowered) and the set moves on
  if (take.confirm) {
    ks.confirmDone = [...(ks0.confirmDone ?? []), s.visit];
    leave = 'done';
    if (!ks.finished.includes(s.visit)) ks.finished.push(s.visit);
  }
  let headX: PhraseId | null = null;
  let limitLine: CoachLine | null = null;
  let extra: PhraseId | null = null;
  /** The step-down's one line (SPEC-VARIATION-STEPS §6), in place of the miss line when a step-down opens. */
  let stepSay: T2 | null = null;
  let newStage = false;

  const enterAnnounce = (step: number, spec = 0, at?: { nps: number; per?: number; known?: boolean; turn?: true }, say?: LinePart[]) => {
    enter(fam, c, step, items, spec, at);
    dir = [...(say ?? inf(lv(fam, c)).say)];
    // SPEC-DIAGNOSTIC-FEEDBACK F2 / rule B1: a new stage says its fixed phrases, plus every variant axis on which it differs
    // from the item just played (back to parallel after contrary, straight after swing) — compared at run time
    if (!say) for (const p of specSwitch(d.spec, lv(fam, c).specs[c.spec] as SwitchSpec)) if (VARIANT_PHRASES.has(p) && !dir.includes(p)) dir.push(p);
    // owner 2026-12-13: a hand-split speed stage names the hand it starts on (the owed one)
    if (handSplitSpeed(lv(fam, c))) {
      const hp: PhraseId = (lv(fam, c).specs[c.spec] as { hands?: string }).hands === 'L' ? 'left' : 'right';
      if (!dir.includes(hp)) dir.push(hp);
    }
    tempo = true;
    if (fam.levels[step] !== take.level) newStage = true;
    // AUDIT-KEY-SESSION-FLOW #3: more octaves on the same rung is intended (the range stage after a passed one) - the coach
    // says why. Shown, not spoken: the recorded phrase list has no such line yet
    const why = rangeWhy(take.drill, stageDrill(lv(fam, c), c.spec), take.level.stage?.rung === inf(lv(fam, c)).rung);
    if (why) dir.push(why);
  };
  const nextStage = (): void => {
    if (s.closing) {
      leave = 'done';
      return;
    }
    const idx = visitSteps(fam, s.visit).filter((i) => i > c.step && playable(fam, c, fam.levels[i], items));
    if (!idx.length) {
      leave = 'done';
      return;
    }
    enterAnnounce(idx[0]);
  };
  const specPassed = (): void => {
    // the stage item passed: its code on the item (per key); the next item of the stage, or the stage is passed
    if (s.code !== 'run') saveMark(withStage(items[d.itemId] ?? newItem(d), s.code));
    if (split) {
      // owner 2026-12-13: the other hand next (it may have been the first one: the owed hand leads)
      ks.itemDone.push(d.itemId);
      const nk = splitNext(level, c.spec, items, ks.itemDone);
      if (nk !== null) {
        const from = c.spec;
        enterAnnounce(c.step, nk, undefined, itemSwitch(level, from, nk));
        return;
      }
      // both hands are at the target: the thinner click a turn put off, in that hand's own next turn
      const ow = level.specs.findIndex((_, k) => k !== c.spec && !!ks.thinOwed?.[stageDrill(level, k).itemId]);
      if (ow >= 0 && c.thin) {
        const from = c.spec;
        const id = stageDrill(level, ow).itemId;
        const { [id]: p, ...rest } = ks.thinOwed!;
        ks.thinOwed = rest;
        const lad = clickLadder(c.thin);
        const lv0 = Math.max(1, Math.min(lad.length - 1, c.thin.id === id ? c.thin.lv : c.thin.lv - 1));
        enterAnnounce(c.step, ow, { nps: p.nps, per: p.per, known: true, turn: true }, itemSwitch(level, from, ow));
        ks.free = false;
        c.thin = { ...c.thin, id, lv: lv0, run: 0, n: 0, hold: true };
        dir = [...dir, CLICK_PHRASE[lad[lv0]]];
        return;
      }
    } else if (c.spec + 1 < level.specs.length) {
      const from = c.spec;
      enterAnnounce(c.step, c.spec + 1, undefined, itemSwitch(level, from, c.spec + 1));
      return;
    }
    if (s.code !== 'run' && !ks.passed.includes(baseId(level))) ks.passed.push(baseId(level));
    ks.visitPassed.push(s.long);
    nextStage();
  };
  /** A speed item at its target (after its thin ladder, when the click thinned): the next item / stage, as before. */
  const reachDone = (sayTarget: boolean): void => {
    const tgt: LinePart[] = sayTarget ? ['target'] : [];
    if (rotating) {
      ks.itemDone.push(d.itemId);
      const rest = level.specs.map((_, k) => k).filter((k) => !ks.itemDone.includes(stageDrill(level, k).itemId));
      if (!rest.length) {
        dir = tgt;
        ks.visitPassed.push(s.long);
        nextStage();
      } else {
        const from = c.spec;
        switchSpec(fam, c, nextRound(rest, rest.find((k) => k > c.spec) ?? rest[0]), items);
        dir = [...tgt, ...itemSwitch(level, from, c.spec)];
        tempo = true;
      }
      return;
    }
    dir = tgt;
    specPassed();
    if (sayTarget && !leave && dir[0] !== 'target') dir = ['target', ...dir];
  };
  /**
   * Owner 2026-11-29 (CLICK_PHRASE): the target reached with a clean take — the item stays at this tempo with the click
   * one level thinner (another item enters one below the level reached); false: it moves on as before (no thinning here,
   * a drill that can't thin, a teacher's "!", the closing, a review, a probe, or the takes on this tempo used up).
   */
  const thinStart = (goal?: Pulse): boolean => {
    const t = c.thin;
    if (!t || s.closing || ks.closing || ks.review || ks.warmLeft > 0 || take.probe || (!goal && ks.stepTakes >= STEP_TAKES) || !clickThinnable(stageDrill(level, c.spec)) || !clickThinnable(d)) return false;
    // (this hand's turn is used and the other one still waits for its own target: the thinner click comes in this hand's next turn)
    if (turnTo() !== null) {
      const at = goal ?? { nps: ks.nps, per: ks.per, bpm: ks.bpm };
      ks.thinOwed = { ...(ks.thinOwed ?? {}), [d.itemId]: at };
      return false;
    }
    const lad = clickLadder(t);
    const ent = Math.max(1, Math.min(lad.length - 1, t.id === d.itemId ? t.lv : t.lv - 1));
    c.thin = { ...t, id: d.itemId, lv: ent, run: 0, n: 0, hold: true };
    // the stage is reached: saved on the item now (the thin takes are extra; a visit that ends meanwhile keeps the pass)
    if (s.code !== 'run') saveMark(withStage(items[d.itemId] ?? newItem(d), s.code));
    // (O5: and counted as this session's pass once every item of the stage holds it — a visit ended during the thin
    // takes kept the mark but not the pass, so the session's passes missed a stage the learner had reached)
    if (s.code !== 'run' && stagePassed(level, items) && !ks.passed.includes(baseId(level))) ks.passed.push(baseId(level));
    if (goal) {
      // owner 2026-12-09: after the stretch climb — back to the goal tempo (not the stretched one), the click thinner;
      // one phrase for the change (the tempo shows on screen)
      setPulse(fam, c, goal.nps, goal.per);
      tempo = true;
      dir = [CLICK_PHRASE[lad[ent]]];
    } else dir = ['target', 'sameTempo', CLICK_PHRASE[lad[ent]]];
    return true;
  };
  /** A take at the target with the click thinned: clean → one level thinner (the raise), a miss → one level back (not
   *  tempo), "almost" holds; the ladder done, THIN_TAKES thinned takes (owner 2026-12-09), a miss at the full click, or the
   *  takes on this tempo used up → on, as at the target. */
  const thinTake = (at: number, here: Pulse): void => {
    const t0 = c.thin!;
    const t = { ...t0, n: (t0.n ?? 0) + 1 };
    c.thin = t;
    const lad = clickLadder(t);
    const out = ks.stepTakes >= STEP_TAKES || t.n >= THIN_TAKES;
    const done = () => {
      c.thin = { ...t, hold: false };
      reachDone(false);
      // the click comes back on every beat: said (a thinned take just ended)
      if (t.lv > 0 && !c.thin?.hold && !dir.includes('clickAll')) dir = ['clickAll', ...dir];
    };
    if (clean) {
      ks.bad = 0;
      ks.almost = 0;
      ks.good = here;
      ks.best = Math.max(ks.best, at);
      if (t.lv + 1 < lad.length && !out) {
        c.thin = { ...t, lv: t.lv + 1, run: 0 };
        dir = ['sameTempo', CLICK_PHRASE[lad[t.lv + 1]]];
      } else done();
      return;
    }
    if (out || (verdict === 'miss' && t.lv === 0)) return done();
    if (verdict === 'almost') {
      dir = ['hold'];
      return;
    }
    c.thin = { ...t, lv: t.lv - 1, run: 0 };
    dir = [CLICK_PHRASE[lad[t.lv - 1]]];
  };
  /** Today's limit on this stage (§3.8, #3): the stage stays open (it resumes next session); the visit moves on. */
  const limit = (bpm: number | null) => {
    if (bpm !== null) ceiling = { itemId: d.itemId, bpm };
    if (!ks.finished.includes(s.visit) && (s.kind === 'coord' || rotating || bpm === null)) ks.finished.push(s.visit);
    // said once per rung and visit (a rotating rung's other items move on quietly)
    if (!ks.limitSaid.includes(s.rung) && bpm !== null) limitLine = line('limit');
    ks.limitSaid.push(s.rung);
    if (!ks.limited.includes(baseId(level))) ks.limited.push(baseId(level));
    // a free-time give-up leaves the whole rung for today; a tempo limit leaves only this item of a rotating rung
    if (rotating && bpm !== null) {
      ks.itemDone.push(d.itemId);
      const rest = level.specs.map((_, k) => k).filter((k) => !ks.itemDone.includes(stageDrill(level, k).itemId));
      if (rest.length) {
        const from = c.spec;
        switchSpec(fam, c, nextRound(rest, rest[0]), items);
        dir = itemSwitch(level, from, c.spec);
        tempo = true;
        ks.limited = ks.limited.filter((x) => x !== baseId(level));
        return;
      }
    }
    const nk = split && bpm !== null ? (ks.itemDone.push(d.itemId), splitNext(level, c.spec, items, ks.itemDone)) : null;
    if (bpm === null && s.code === 'run') leave = 'done';
    else if (nk !== null) {
      // owner 2026-12-13: one hand's limit for today — the other hand of the stage next
      ks.limited = ks.limited.filter((x) => x !== baseId(level));
      enterAnnounce(c.step, nk, undefined, itemSwitch(level, c.spec, nk));
    } else if (split && s.kind === 'speed') nextStage();
    else if (s.kind === 'speed' && c.spec + 1 < level.specs.length && !rotating) {
      ks.limited = ks.limited.filter((x) => x !== baseId(level));
      enterAnnounce(c.step, c.spec + 1, undefined, itemSwitch(level, c.spec, c.spec + 1));
    } else if (s.kind === 'speed') nextStage();
    else leave = 'budget';
  };
  /** A step back (10 % or one mark); at the lowest tempo there is none (#5): the floor's help instead. */
  /** A measured drop after a miss (tempoRule.ts): slower, without the step back that makes the next miss the limit. */
  const dropTo = (to: number, per: number): boolean => {
    const was = ks.bpm;
    setPulse(fam, c, to, per);
    if (ks.bpm < was) {
      dir = ['slower'];
      tempo = true;
      return true;
    }
    return false;
  };
  const stepBack = (to: number, per: number): boolean => {
    const was = ks.bpm;
    setPulse(fam, c, to, per);
    if (ks.bpm < was) {
      ks.stepped = true;
      dir = ['slower'];
      tempo = true;
      return true;
    }
    return false;
  };
  /**
   * §9.2a: the pulse after a graded miss at `x` (nps) played at `p` — "one": one mark (missDrop, §9.2); "two": two marks,
   * never under today's last clean pulse; "reset": back to today's last clean pulse of the item (else the day's start on
   * the rung), no gradual descent — at (or under) it the tempo holds (the screen offers Show me). Any drop above the best
   * clean tempo stops at today's last clean pulse.
   */
  // the key session's own second-miss step back (ks.bad ≥ 2) is its repeat rule: §9.2a's repeat escalation is not stacked on
  // it (the take's own grade, `base`, sizes the drop); a reset goes to mg.to (today's last clean, else the item's start)
  const gGrade = mg ? (mg.why === 'repeat' ? mg.base : mg.grade) : undefined;
  const gradeDrop = (x: number, p: number): number => {
    const one = missDrop(x, p);
    const fl = mg?.floor !== undefined ? Math.min(x, mg.floor) : 0;
    if (!mg || gGrade === 'one' || gGrade === 'hold') return Math.max(one, fl);
    const two = Math.max(missDrop(one, p), fl);
    if (gGrade === 'two') return two;
    return mg.to !== undefined ? Math.min(x, mg.to) : two;
  };
  /** At the lowest tempo (#5), the step-down (SPEC-VARIATION-STEPS §2, owner Q1): after STEP_FLOOR_MISSES not-clean takes
   *  in a row at the floor (the shared run, challenge.ts stepDue), one easier take — hands separately on a piano RL item,
   *  else free time — then the return; after STEP_MAX step-downs on the rung, the coach lets it be for today. */
  const floorMiss = (t2 = false): boolean => {
    if (ks.bpm > MIN_BPM && !t2) return false;
    const run = ks.chal?.run;
    const due = stepDue(run, s.rung, { module: 'keySession', atFloor: ks.bpm <= MIN_BPM, open: !!ks.step, never: take.coldCheck ? 'cold' : take.warm ? 'warm' : null, rest: !!mg?.rest, mat: d.itemId });
    const hands = handsServed(d) === 'RL' && profileOf(d.spec.instrument).hands === 2;
    const fr = frustration('item', { misses: runNotClean(run, s.rung), atFloor: true, step: due, steps: ks.steps?.[s.rung] ?? 0, hands });
    if (!fr.ease && !fr.leave) {
      // (T2 above the floor, not due: the tempo rule's own drop goes on)
      if (t2) return false;
      dir = [runNotClean(run, s.rung) % 2 ? 'noRush' : 'again'];
      return true;
    }
    if (fr.ease && due) {
      ks.steps = { ...(ks.steps ?? {}), [s.rung]: (ks.steps?.[s.rung] ?? 0) + 1 };
      ks.step = stepOpen(s.rung, d.itemId, fr.ease, due, mg?.base, ks.bpm);
      stepSay = stepLine({ k: fr.ease.kind === 'hands' ? 'hands' : 'untimed', bpm: ks.bpm, a: (Number.isFinite(m.accuracy) ? m.accuracy : 0) * 100, goal: Math.round(VERDICT_PROFILES.take.clean * 100), need: ks.step.need });
      // (after a step-down the run starts again: no second one before the return, no challenge before 2 clean takes)
      if (ks.chal) ks.chal.run = { ...(ks.chal.run ?? {}), [s.rung]: { n: 0, notClean: 0, floor: 0 } };
      if (fr.ease.kind === 'hands') {
        ks.sep = ['R', 'L'];
        dir = ['handsSep', 'right'];
      } else {
        ks.free = true;
        dir = ['free'];
      }
      return true;
    }
    if (t2) return false;
    extra = 'leaveIt';
    limit(ks.bpm);
    return true;
  };
  /** T2 (SPEC-VARIATION-STEPS §2.2): STEP_RUN_MISSES counted misses in a row on the rung, above the floor too — the same
   *  step-down as at the floor (one easier take, then the return), never a further tempo drop. */
  const runStep = (): boolean => ks.bpm > MIN_BPM && runMiss(ks.chal?.run, s.rung) >= STEP_RUN_MISSES && floorMiss(true);

  // (I18: a hands-separately or probe take is a timed take of the session too — the challenge's streak and slump read it)
  if ((sepTake || ks.probe) && take.stage !== 'free' && ks.chal && !ks.chal.pending) {
    ks.chal.recent = [...(ks.chal.recent ?? []), clean].slice(-10);
    if (!clean) ks.chal.run = runCut(ks.chal.run, s.rung);
  }
  if (sepTake) {
    // hands separately at the lowest tempo: right, then left, then together again
    ks.sep.shift();
    dir = ks.sep.length ? ['left'] : ['both'];
    // (both hands played alone: the return — hands together at the tempo it left)
    if (!ks.sep.length) ks.step = null;
    tempo = true;
  } else if (take.stage === 'free') {
    // the step-down's easier take in free time (challenge.ts stepEasy): RETURN_CLEAN clean → back in time at the tempo it
    // left; STEP_MAX_EASY without the return → let it be for today, the return owed
    // (a free-time stage that is not a step-down: one clean take back to the pulse, as the stage's own rule)
    const st0 = ks.step ?? stepOpen(s.rung, d.itemId, { kind: 'untimed' }, 'floor', 'one', ks.bpm);
    const e = stepEasy(st0, clean ? 'clean' : 'miss');
    ks.freeMiss = clean ? 0 : ks.freeMiss + 1;
    if (e.step === 'return') {
      ks.free = false;
      ks.freeMiss = 0;
      ks.step = null;
      dir = ['pulse'];
      tempo = true;
    } else if (e.step === 'leave') {
      // (the stage at its limit, not reopened today; the return is owed: c.owed)
      extra = 'leaveIt';
      ks.free = false;
      ks.step = null;
      c.owed = stepOwe(c.owed, { ...e.s, unit: owedKey(s.rung, d.itemId) }, now, { item: d.itemId, per: ks.per });
      limit(null);
    } else {
      if (ks.step) ks.step = e.s;
      dir = clean ? ['free'] : ['noRush', 'free'];
    }
  } else if (ks.probe) {
    // §4.2 (U2, S1): clean and easy skips to the stage after the probe; clean skips the stages before it and stays at the
    // probe's tempo; a miss: the right hand alone once (a strong right hand isn't held at ♩60), then the first stage at
    // min(1.0, 0.9 × the scale's comfort, 0.9 × the probe) (#2), in free time; the next rung is not probed (S8)
    ks.probe = false;
    ks.lastBy[capKeyOf(d, s)] = take.nps ?? 0;
    const probeNps = take.nps ?? 1;
    // owner 2026-12-18 (D-flat scale: the probe missed on timing, then the right hand alone, then ♩60 quarters - 62 % down):
    // a probe missed on timing alone (every note right, ks.guard) is retaken once, the same probe at the one graded drop, before any
    // restart. A restart after it starts a notch under the take just played - never the fresh start (FRESH_NPS).
    // (a wrong or missing note is evidence the notes are not known: the probe's own placement stands)
    const soft = !clean && !!ks.guard && ks.guard.item === d.itemId && !m.wrong && !m.missing;
    if (soft && ks.probeSoft !== s.rung) {
      ks.probeSoft = s.rung;
      ks.probe = true;
      setPulse(fam, c, ks.guard!.nps, ks.guard!.per);
      dir = ['slower'];
      tempo = true;
    } else if (ks.probeRH) {
      ks.probeRH = false;
      if (clean) {
        ks.cleanRungs.push(`${s.rung}|${d.spec.hands}`);
        setComfort(c, s.rung, comfortKey(d), probeNps);
        ks.lastGood[d.itemId] = { nps: probeNps, per: take.play?.per ?? ks.per, bpm: take.play?.bpm ?? ks.bpm };
        for (const st of markStage(level, items)) saveMark(st);
        if (!ks.passed.includes(baseId(level))) ks.passed.push(baseId(level));
        nextStage();
      } else {
        setComfort(c, s.rung, comfortKey(d), soft ? notchUnder(probeNps) : Math.min(FRESH_NPS, notchUnder(probeNps)), true);
        enterAnnounce(c.step);
      }
    } else {
      const pr = s.probe!;
      if (clean) {
        ks.cleanRungs.push(`${s.rung}|${d.spec.hands}`);
        setComfort(c, s.rung, comfortKey(d), probeNps);
        if (s.what === 'scale') ks.scaleComfort = probeNps;
        ks.sessionBest = Math.max(ks.sessionBest, probeNps);
        ks.lastGood[d.itemId] = { nps: probeNps, per: take.play?.per ?? ks.per, bpm: take.play?.bpm ?? ks.bpm };
        if ((take.play?.per ?? 1) >= 2 && s.sub && !ks.eighths.includes(comfortKey(d))) ks.eighths.push(comfortKey(d));
        // owner 2026-11-26: one clean take passes the probe's own stage too (no "again" at the same tempo)
        const codes = new Set([...(easy ? pr.easy : pr.clean), s.code]);
        for (const i of visitSteps(fam, s.visit)) {
          const x = fam.levels[i];
          if (!codes.has(inf(x).code)) continue;
          for (const st of markStage(x, items)) saveMark(st);
          if (!ks.passed.includes(baseId(x))) ks.passed.push(baseId(x));
        }
        ks.flow = { ...(ks.flow ?? {}), [flowKey(fam, s, d)]: markUp(probeNps, take.play?.per ?? ks.per) };
        if (easy) {
          headX = 'easy';
          dir = ['known'];
        }
        nextStage();
      } else {
        if (s.what === 'scale') ks.probeFailed = true;
        const firstIdx = visitSteps(fam, s.visit)[0];
        const first = fam.levels[firstIdx];
        const fd = stageDrill(first, 0);
        const start = soft ? notchUnder(probeNps) : Math.min(FRESH_NPS, ks.scaleComfort > 0 && s.what !== 'scale' ? notchUnder(ks.scaleComfort) : Infinity, notchUnder(probeNps));
        setComfort(c, s.rung, comfortKey(fd), start, true);
        if (s.what === 'scale' && (fd.spec.hands === 'R') && profileOf(fd.spec.instrument).hands === 2) {
          // the right hand alone once, at the probe's tempo
          enter(fam, c, firstIdx, items, 0, { nps: probeNps });
          ks.probe = true;
          ks.probeRH = true;
          ks.free = false;
          dir = [...inf(first).say];
          tempo = true;
          newStage = true;
        } else enterAnnounce(firstIdx);
      }
    }
  } else {
    // a take at a pulse
    const ck = capKeyOf(d, s);
    // (a variation take, a lens on its own item at its own tempo, is not where the climb stands: a return never drops to it)
    if (!take.variation) {
      ks.lastBy[ck] = take.nps ?? 0;
      ks.lastRung = { ...(ks.lastRung ?? {}), [ck]: s.rung };
    }
    ks.stepTakes++;
    const per = take.play?.per ?? ks.per;
    if (per >= 2 && s.sub && !ks.eighths.includes(comfortKey(d))) ks.eighths.push(comfortKey(d));
    const at = take.nps ?? 0;
    const here: Pulse = { nps: at, per, bpm: take.play?.bpm ?? take.bpm };
    // §9.2b: the one tempo step's quality of this take (0 when not clean)
    const q = tempoStep(m, { drill: d, nps: take.nps ?? m.nps }).q;
    const ckey = comfortKey(d);
    ks.dayStart = { ...(ks.dayStart ?? {}) };
    if (ks.dayStart[s.rung] === undefined) ks.dayStart[s.rung] = at;
    const chal = (ks.chal ??= { seed: sessionStartOf(c), lastAt: -CHAL_GAP, eligible: 0, had: 0, fails: {}, run: {}, pending: null, ceil: {} });
    const pend = chal.pending;
    chal.pending = null;
    const follow0 = chal.follow ?? 0;
    delete chal.follow;
    if (!pend) {
      chal.run = runNext(chal.run, s.rung, runVerdict(m, mg, q >= 0.6), here.bpm <= MIN_BPM);
      chal.recent = [...(chal.recent ?? []), clean].slice(-10);
    }
    /** SPEC-CLIMB-SYNC §1: the graded next pulse after a clean take at `at`. */
    const upFrom = (x: number, p: number) => gradedUp(x, p, q, ctxOf({ best: ks.bestAt?.[ckey], start: ks.dayStart![s.rung] }, d));
    // §2.4 (review 1): any clean take at or above a ceiling clears it (the session's and the item's)
    if (clean) {
      if ((chal.ceil[ckey] ?? Infinity) <= at + 1e-6) delete chal.ceil[ckey];
      const it0 = items[d.itemId];
      if (it0?.ceil && it0.ceil.nps <= at + 1e-6) {
        const { ceil: _gone, ...rest } = it0;
        saveMark(rest as ItemState);
      }
    }
    pulse: {
    if (pend) {
      // the episode's grade (SPEC-PRACTICE-LOOP §3.6.4), in the drill's own ♩ (nps × 60 / notes a beat)
      const npbD = Math.max(0.25, notesPerBeat(d));
      const tgt = (ksTargetNps(c, level, d) * 60) / npbD || (at * 60) / npbD;
      const ep0 = chal.ep ?? chalOpen({ bpm: Math.round((at * 60) / npbD), u: Math.log((at * 60) / npbD / tgt), dE: 0, dM: 0, d: 0, pc: 0.45, nuEff: 3 }, { module: 'keySession', mat: d.itemId, area: chalAreaOf(chalInstOf(d)), base: (pend.nps * 60) / npbD, target: tgt, lam: 0 });
      const g = chalGrade({ ...ep0, uc: Math.log((at * 60) / npbD / ep0.target) }, chalTakeOf(m, d.meter));
      delete chal.ep;
      if (!clean && !g.done && g.next) {
        // a near miss: a follow-up strictly between the base and this try, at once (the same episode)
        chal.ep = g.ep;
        chal.follow = follow0 + 1;
        chal.pending = pend;
        setPulse(fam, c, (g.next * npbD) / 60, pend.per === 3 ? 2 : pend.per, true);
        // (the marks: never at or over the try just missed, never at or under the pulse it rose from)
        if (ks.nps >= at - 1e-6 || ks.nps <= pend.nps + 1e-6) {
          chal.pending = null;
          delete chal.ep;
          delete chal.follow;
        } else {
          // (the tempo chip says "Again a little slower: ♩N", chalFollowLabel)
          dir = ['chalFollow'];
          tempo = true;
          break pulse;
        }
      }
      if (chal.pending === null) {
        chalEnd(chal, c.takes, now, d.itemId, 'keySession');
        chalClose(g.ep, g, now);
      }
      if (clean) {
        // §2.4: clean — this is the level now; a ceiling at or under it goes
        headX = 'newLevel';
      } else {
        // missed — back to the pulse before it, nothing counted; a big miss counts toward the day's limit; the ceiling
        // (the lowest missed try and its graded edge) is noted (session and item)
        if (g.big) chal.fails[ckey] = (chal.fails[ckey] ?? 0) + 1;
        const npb = notesPerBeat(d);
        const cm = g.ceil ? (g.ceil.m * npb) / 60 : at;
        const ce = g.ceil ? (g.ceil.e * npb) / 60 : pend.nps;
        if (g.ceil) {
          chal.ceil[ckey] = Math.min(chal.ceil[ckey] ?? Infinity, cm);
          chal.edge = { ...(chal.edge ?? {}), [ckey]: ce };
        }
        const it = items[d.itemId] ?? newItem(d);
        // a ceiling the clean tempo already passed is replaced (review 1)
        const passed = !!it.ceil && (it.cleanBpm * npb) / 60 >= it.ceil.nps - 1e-6;
        // a miss under the item's own best is today's ceiling only (review 3): the item keeps ceilings above its best
        const underBest = (it.cleanBpm * npb) / 60 >= 0.98 * cm;
        if (g.ceil && !underBest && (!it.ceil || passed || cm < it.ceil.nps || now - Date.parse(it.ceil.at) > CEIL_MS)) saveMark({ ...it, ceil: { nps: Math.round(cm * 100) / 100, at: new Date(now).toISOString(), npb, e: Math.round(ce * 100) / 100 } });
        ks.lastBy[ck] = pend.nps;
        ks.stepTakes = Math.max(0, ks.stepTakes - 1);
        setPulse(fam, c, pend.nps, pend.per === 3 ? 2 : pend.per, true);
        // a localized miss (§3.6.4): the bars that broke are marked before the way back
        dir = g.g === 'local' ? ['chalSpot', 'backTo'] : ['backTo'];
        tempo = true;
        break pulse;
      }
    }
    if (clean) {
      if (!cleanHere(ks, s.rung, d.spec.hands)) ks.cleanRungs.push(`${s.rung}|${d.spec.hands}`);
      if (s.code !== 'run') {
        const fk = flowKey(fam, s, d);
        const up = upFrom(at, per);
        if (up > (ks.flow?.[fk] ?? 0)) ks.flowFrom = { ...(ks.flowFrom ?? {}), [fk]: at };
        ks.flow = { ...(ks.flow ?? {}), [fk]: Math.max(ks.flow?.[fk] ?? 0, up) };
      }
      ks.bestBy[d.itemId] = Math.max(ks.bestBy[d.itemId] ?? 0, at);
      ks.sessionBest = Math.max(ks.sessionBest, at);
      ks.lastGood[d.itemId] = here;
    }
    // owner 2026-12-09 (challenge-rises-without-rank): a clean review / measuring take at or above the item's goal starts
    // a stretch climb of STRETCH_RUN takes (each a step faster) before the visit moves on to the next form
    const stretchFrom = (then: number | 'reach'): boolean => {
      if (!STRETCH.on || !clean || s.closing || ks.closing || take.probe || take.challenge) return false;
      // a free-time take (a reading stage a: rubatoOnly, its target = its start) has no tempo to stretch
      if (d.rubatoOnly || d.untimed) return false;
      if (!(take.bpm >= itemTargetBpm(d) - 0.5 || at >= targetNps(level, d) - 1e-6)) return false;
      const up = upFrom(at, per);
      if (up <= at + 1e-9) return false;
      ks.stretchRun = { left: STRETCH_RUN, then, ...(then === 'reach' ? { goal: here } : {}) };
      setPulse(fam, c, up, per);
      dir = ['faster'];
      tempo = true;
      return true;
    };
    // owner Q42: the take at last time's tempo on an open stage is judged as the stage's own take
    if (ks.coldCheck?.stay) ks.coldCheck = null;
    if (c.thin?.hold && c.thin.id === d.itemId && s.kind === 'speed' && ks.warmLeft === 0 && !ks.closing) {
      // owner 2026-11-29: the item holds its target, the click thins
      thinTake(at, here);
    } else if (ks.stretchRun) {
      // owner 2026-12-09: the stretch climb after a clean take at the goal — a step faster while clean, then on
      const r = ks.stretchRun;
      if (clean) ks.best = Math.max(ks.best, at);
      if (clean && r.left > 1 && !(r.then === 'reach' && turnTo() !== null)) {
        ks.stretchRun = { ...r, left: r.left - 1 };
        setPulse(fam, c, upFrom(at, per), per);
        dir = ks.nps > at + 1e-9 ? ['faster'] : ['again'];
        tempo = true;
      } else {
        ks.stretchRun = null;
        // owner 2026-12-09: the climb done — the thinned click at the goal tempo, one rung per clean take, then on
        if (r.then === 'reach') {
          // (no thinning here — a 3/4 drill, a teacher's "!": the stage is done at its target, said so; the stretch now
          // starts at the stage's exact goal, so this is where "Target reached" is met — CALIBRATION-PIANO-GRADES)
          if (!(r.goal && thinStart(r.goal))) reachDone(true);
        } else if (r.then >= 0) enterAnnounce(r.then);
        else leave = 'done';
      }
    } else if (ks.coldCheck && !ks.coldCheck.stay) {
      // §3 the cold check: clean — no warm-up needed, the visit goes on from it; missed — counted toward nothing, the
      // warm-up follows from its own pulse
      const back = ks.coldCheck;
      ks.coldCheck = null;
      if (clean && stretchFrom(ks.warmNext)) {
        ks.best = Math.max(ks.best, at);
        ks.warmLeft = 0;
      } else if (clean) {
        ks.best = Math.max(ks.best, at);
        ks.warmLeft = 0;
        if (ks.warmNext >= 0) enterAnnounce(ks.warmNext);
        else leave = 'done';
      } else {
        if (back.after !== undefined) ks.warmLeft = back.after;
        // (nps 0: the one graded drop from the missed take — tempo/warm.ts warmNext's)
        const dropTo = warmNext({ bpm: take.bpm, max: WARM_MAX }, 1, m, { npb: notesPerBeat(d) });
        setPulse(fam, c, back.nps || npsOf(dropTo === 'handBack' ? take.bpm : dropTo.bpm, notesPerBeat(d)), back.per);
        tempo = true;
        dir = ['noRush'];
      }
    } else if (ks.warmLeft > 0 && ks.warmTo) {
      // owner Q42 (warmUp.ts): the declared warm-up — counted toward nothing; missed, once more a notch lower (the one
      // tempo rule's drop); then the take at last time's finishing tempo whatever it did (the measurement never moves
      // with the warm-up), the measuring take when due
      const w = ks.warmTo;
      const npbW = notesPerBeat(d);
      // (the take's own verdict, as the drill coach reads it — warmUp.ts warmMissed: the one tempo rule holds every warm-up
      // miss ("warm": never a drop), so the graded verdict is never a miss here and the redo never came — the measuring take
      // followed a missed warm-up at once, faster than it; drills no-stall sweep 2026-12-10)
      const nx = warmNext({ bpm: take.bpm, max: WARM_MAX }, w.redo ? 2 : 1, m, { npb: npbW });
      if (nx !== 'handBack') {
        ks.warmTo = { ...w, redo: true };
        setPulse(fam, c, npsOf(nx.bpm, npbW), per);
        tempo = true;
        dir = ['warmAgain'];
      } else {
        if (clean) ks.best = Math.max(ks.best, at);
        ks.warmTo = null;
        ks.warmLeft = 0;
        // (missed: one review take a notch under it — nps 0: the one tempo rule's drop from that take — then on)
        ks.coldCheck = { nps: 0, ...(w.stay ? { stay: true } : { after: 1 }), ...(w.meas ? {} : { plain: true }) };
        measurePulse(fam, c, w.bpm);
        tempo = true;
        dir = ['lastTempo'];
      }
    } else if (ks.warmLeft > 0) {
      // a known rung's review (saved as a warm take): one take, once more after a miss at the one graded drop
      // (tempo/warm.ts warmNext, WARM_MAX in all), then the next open stage (or on)
      const nx = warmNext({ bpm: take.bpm, max: WARM_MAX }, WARM_MAX - ks.warmLeft + 1, m, { npb: notesPerBeat(d) });
      ks.warmLeft = nx === 'handBack' ? 0 : ks.warmLeft - 1;
      if (clean) ks.best = Math.max(ks.best, at);
      if (ks.warmLeft === 0 && clean && stretchFrom(ks.warmNext)) {
        // (the stretch climb, then the next stage)
      } else if (ks.warmLeft === 0) {
        if (ks.warmNext >= 0) enterAnnounce(ks.warmNext);
        else leave = 'done';
      } else if (nx !== 'handBack') {
        setPulse(fam, c, npsOf(nx.bpm, notesPerBeat(d)), per);
        tempo = true;
        dir = ['noRush'];
      }
    } else if (noPen) {
      // owner 2026-12-06: no tempo penalty — the same tempo again; an octave-only take is no evidence about the tempo (not
      // counted on this step), 1–2 wrong notes are (STEP_TAKES on one step without passing is still today's limit)
      if (octOnly) ks.stepTakes = Math.max(0, ks.stepTakes - 1);
      const gl = mg ? missGradeLine(mg) : null;
      if (frustration('item', { misses: 1, stepTakes: ks.stepTakes }).leave) limit(s.kind === 'coord' ? here.bpm : (ks.good?.bpm ?? take.bpm));
      else dir = gl ? [gl] : m.oneHand ? ['both', 'again'] : ['again'];
    } else if (s.kind === 'coord') {
      // §3.6: coordination and range at the comfort tempo — two clean takes, or one easy one; no climbing. "Almost" holds
      // (three in a row: one mark back); two misses: 10 % slower; failing again after a step back = today's limit (#3)
      if (clean) {
        ks.clean++;
        ks.almost = 0;
        if (easy) ks.easy++;
        ks.bad = 0;
        // owner 2026-11-26: one clean take passes (two at the same tempo was the same exercise twice)
        specPassed();
      } else if (frustration('item', { misses: 1, backFailed: ks.stepped, stepTakes: ks.stepTakes }).leave) {
        if (!floorMiss()) limit(here.bpm);
      } else if (verdict === 'almost') {
        ks.almost++;
        if (ks.almost >= ALMOSTS_BACK && stepBack(npsOf(gridBelow(ks.bpm), ks.per), ks.per)) setComfort(c, s.rung, comfortKey(d), ks.nps, true);
        else if (!(ks.bpm <= MIN_BPM && floorMiss())) dir = ['again'];
      } else if (runStep()) {
        ks.bad = 0;
      } else {
        ks.bad++;
        ks.almost = 0;
        // one tempo rule (tempoRule.ts): every miss drops by the measured amount; the second one is the step back
        if (ks.bad >= 2) {
          ks.bad = 0;
          // I25: a range / coordination stage entered at a comfort tempo above its own target, nothing clean on it yet,
          // steps back to that target (four octaves entered at ♩144 for a ♩90 target: limited at ♩132 otherwise)
          const own = targetNps(level, d);
          const drop = Math.max(0.5, gradeDrop(ks.nps, ks.per));
          if (stepBack(ks.clean === 0 && drop > own + 1e-6 ? own : drop, ks.per)) setComfort(c, s.rung, comfortKey(d), ks.nps, true);
          else if (!floorMiss()) dir = ['noRush'];
        } else if (!(ks.bpm <= MIN_BPM && floorMiss()) && !dropTo(Math.max(0.5, gradeDrop(ks.nps, ks.per)), ks.per)) dir = ['again'];
      }
    } else {
      // §3.7–§3.8: the speed stage climbs to its target by the graded step (U3); "almost" holds; two misses at a new step go
      // back to the last clean pulse and a clean take there is the limit; missing the start lowers it 10 % (U4); failing
      // again after a step back is the limit (#3)
      const tp = unitAt(d, s, ks.target, ks.eighths.includes(comfortKey(d)));
      const targetBpm = snapDown((ks.target * 60) / per + 0.5);
      if (clean) {
        ks.bad = 0;
        ks.almost = 0;
        ks.good = here;
        ks.best = Math.max(ks.best, at);
        const vb = ks.visitBests[d.itemId];
        if (!vb || at > vb.nps) ks.visitBests[d.itemId] = { ...here, target: ks.target, hands: d.spec.hands, targetPer: tp };
        if (!ks.start) ks.start = at;
        if (ks.back) {
          ks.back = false;
          limit(take.bpm);
        } else if (rotating && !ks.itemPulse[d.itemId] && level.specs.some((_, k) => k !== c.spec && !ks.itemPulse[stageDrill(level, k).itemId] && !ks.itemDone.includes(stageDrill(level, k).itemId))) {
          // meet every item once at its own comfort before the climb — per item (owner 2026-12-10: an item ahead keeps
          // climbing on its own and never waits for its sibling): an item met already this session (its own pulse,
          // itemPulse) climbs on every clean take. (The rung-wide count `meet` was reset by any other stage's entry, so a
          // rung resumed after another rung met its items again — kl-1-1 held at ♩60 three visits in a row.)
          const from = c.spec;
          ks.meet++;
          ks.itemPulse[d.itemId] = here;
          const unmet = level.specs.map((_, k) => k).filter((k) => k !== from && !ks.itemPulse[stageDrill(level, k).itemId] && !ks.itemDone.includes(stageDrill(level, k).itemId));
          switchSpec(fam, c, nextRound(unmet, (c.spec + 1) % level.specs.length), items);
          dir = itemSwitch(level, from, c.spec);
          tempo = true;
        } else if ((here.bpm >= targetBpm || at >= ks.target - 1e-6) && !rotating && stretchFrom('reach')) {
          // owner 2026-12-09: the target reached clean — the stretch climb (STRETCH_RUN takes up), then the stage is done
        } else if ((here.bpm >= targetBpm || at >= ks.target - 1e-6) && thinStart()) {
          // owner 2026-11-29: the target holds, the click thins (the raise is the thinner click)
        } else if (here.bpm >= targetBpm || at >= ks.target - 1e-6) {
          reachDone(true);
        } else {
          // owner 2026-11-27 (SPEC-CLIMB-SYNC §1): one graded step for every stage - how clean, from what speed, near the
          // best / a ceiling / the target, after today's climb
          const guess = upNps(at, q, ctxOf({}, d));
          // U7, B2: triplets only after an eighths take and at ♩40 or more
          let nextPer = !ks.resumed && canTrip(d, s) && (per === 2 || per === 3) ? (per === 2 ? 3 : 2) : ks.resumed && (per === 2 || per === 3) ? per : playOf(d, guess, !s.sub || ks.eighths.includes(comfortKey(d))).per;
          ks.resumed = false;
          if (nextPer === 3 && (guess * 60) / 3 < MIN_BPM - 0.5) nextPer = 2;
          const nps = gradedUp(at, nextPer, q, ctxOf({ best: Math.max(ks.prior, ks.bestAt?.[ckey] ?? 0) || undefined, start: ks.dayStart?.[s.rung], target: ks.target }, d));
          const from = c.spec;
          if (rotating) {
            // #6: this item's own tempo rises one step; the next item plays at its own
            setPulse(fam, c, nps, nextPer);
            ks.itemPulse[d.itemId] = { nps: ks.nps, per: ks.per, bpm: ks.bpm };
            const rest = level.specs.map((_, k) => k).filter((k) => !ks.itemDone.includes(stageDrill(level, k).itemId));
            const nk = nextRound(rest, rest.find((k) => k > c.spec) ?? rest[0]);
            if (nk !== c.spec) switchSpec(fam, c, nk, items);
            // the raise is this item's (heard next round); the next item plays at its own tempo
            dir = c.spec !== from ? itemSwitch(level, from, c.spec) : ['faster'];
          } else {
            setPulse(fam, c, nps, nextPer);
            if (ks.nps <= at + 1e-9 && ks.per === per) dir = ['hold'];
            else {
              const perPhrase: LinePart[] = [];
              if (ks.per !== per) {
                if (ks.per === 3) {
                  perPhrase.push(ks.tripSaid.includes(s.rung) ? 'tripletsAgain' : 'triplets');
                  // the named cross-rhythm variant (T7+ only, canTrip): its own brief the first time on the rung
                  if (!ks.tripSaid.includes(s.rung) && crossTrip(d, s)) perPhrase.push(CROSS_RHYTHM_BRIEF);
                  if (!ks.tripSaid.includes(s.rung)) ks.tripSaid.push(s.rung);
                } else perPhrase.push(PER_PHRASE[ks.per]);
              }
              dir = ['faster', ...perPhrase];
            }
          }
          tempo = true;
        }
      } else if (frustration('item', { misses: 1, backFailed: ks.stepped && !ks.back, stepTakes: ks.stepTakes }).leave) {
        // a step back that fails again, or too many takes on one step: today's limit, at this tempo (#3)
        if (!floorMiss()) limit(ks.good?.bpm ?? take.bpm);
      } else if (verdict === 'almost') {
        ks.almost++;
        if (ks.almost >= ALMOSTS_BACK) {
          if (!stepBack(npsOf(gridBelow(ks.bpm), ks.per), ks.per) && !floorMiss()) dir = ['hold'];
        } else dir = ['hold'];
      } else if (runStep()) {
        ks.bad = 0;
      } else {
        ks.bad++;
        ks.almost = 0;
        const g = ks.good;
        if (ks.back && g) {
          // not clean at the last clean pulse either: 10 % below it, and the start lowers with it
          ks.back = false;
          ks.good = null;
          ks.bad = 0;
          if (stepBack(gradeDrop(g.nps, g.per === 3 ? 2 : g.per), g.per === 3 ? 2 : g.per)) ks.start = Math.min(ks.start || ks.nps, ks.nps);
          else if (!floorMiss()) dir = ['noRush'];
        } else if (g && at > g.nps + 1e-6) {
          // one tempo rule (tempoRule.ts): a miss drops by the measured amount; a drop that reaches the last clean pulse
          // goes back to it (a clean take there is the limit), at once — not after a second miss at the same tempo
          if (ks.bad >= 2 || gradeDrop(at, per === 3 ? 2 : per) <= g.nps + 1e-6) {
            ks.back = true;
            ks.bad = 0;
            ks.per = g.per === 3 ? 2 : g.per;
            ks.bpm = g.per === 3 ? snapNear(g.nps * 30) : g.bpm;
            ks.nps = npsOf(ks.bpm, ks.per);
            ks.stepTakes = 0;
            dir = ['backTempo'];
            tempo = true;
          } else if (!dropTo(gradeDrop(at, per === 3 ? 2 : per), per === 3 ? 2 : per)) dir = ['again'];
        } else if (ks.bad >= 2) {
          ks.bad = 0;
          // I25 (never hold back an advanced player): a stage entered above its own target (the other hand's tempo, the
          // item's own tempo elsewhere) and missed twice there with nothing clean on it yet steps back to its target, not
          // one notch — two notches more and the limit came above the tempo the stage asks for (an expert's left hand,
          // entered at ♩96 for a ♩75 target, left "your best for now" at ♩88 without one take at the target)
          const own = targetNps(level, d);
          const drop = gradeDrop(at, per === 3 ? 2 : per);
          if (stepBack(!g && drop > own + 1e-6 ? own : drop, per === 3 ? 2 : per)) ks.start = ks.nps;
          else if (!floorMiss()) dir = ['noRush'];
        } else if (!(ks.bpm <= MIN_BPM && floorMiss()) && !dropTo(gradeDrop(at, per === 3 ? 2 : per), per === 3 ? 2 : per)) dir = ['again'];
      }
    }
    }
  }

  /** SPEC-CLIMB-SYNC §2: after a tidy clean take, now and then (⅓, the 4th eligible one for sure) the next take is a
   *  challenge well above the climb — never on a new stage, the probe, free time, hands apart, a review or the closing. */
  function maybeChallenge(): void {
    const ch = ks.chal;
    // nor while an item holds its target with the click thinning (owner 2026-11-29: no climb past the target)
    if (!ch || take.stage !== null || !clean || ks.probe || ks.free || ks.sep.length || ks.warmLeft > 0 || ks.review || ks.closing || newStage || c.thin?.hold) return;
    const l = lv(fam, c);
    const s1 = inf(l);
    if (l !== take.level || take.probe || ch.pending) return;
    // owner 2026-12-22 (levels 6–8 had no challenge from the third session on: once the scale and the harmonised rungs are
    // known, every rung left is a rotating one, and those were shut out here since 0.140): SPEC-PRACTICE-LOOP §3.6.6, the item
    // in its key, any rung. A rotating rung has already moved on to its next item: the challenge is on the item just played,
    // above its own raised pulse, then the rotation goes on. Never on an item only just met, nor on one done for today.
    const moved = c.spec !== take.spec;
    const run1 = s1.code === 'run';
    const d1 = stageDrill(l, take.spec);
    if (moved && !run1) return;
    if (run1 && ((items[d1.itemId]?.takes ?? 0) < 2 || ks.itemDone.includes(d1.itemId) || (moved && !ks.itemPulse[d1.itemId]))) return;
    const k1 = comfortKey(d1);
    // (never on a variation's first take, nor before the item's measuring take of the day)
    if (take.variation || ks.coldCheck) return;
    const at = take.nps ?? ks.nps;
    const per0 = take.play?.per ?? ks.per;
    // the size (SPEC-PRACTICE-LOOP §3.6.3) in the drill's own ♩: the item's evidence (its stored takes through the shared
    // estimator, plus today's clean take) and the material (notes a second, λ, the instrument)
    const npb1 = Math.max(0.25, notesPerBeat(d1));
    const base = (at * 60) / npb1;
    // ONE target (ksTargetNps): the one the strip shows is the one the size aims under and the 120 % cap reads — never the
    // item's own level target, which sits above the stage's on a hand-alone speed stage (B-6: ♩92 over a strip's ♩76)
    const tgt = ((moved ? targetNps(l, d1) : ksTargetNps(c, l, d1)) * 60) / npb1 || base;
    const cn = ceilOf(c, d1, items, now);
    const ce = ch.edge?.[k1] ?? items[d1.itemId]?.ceil?.e;
    const sz = drillChalSize(d1, { base, target: tgt, st: items[d1.itemId], now, extra: [{ bpm: base, clean: true, at: now }], ceil: cn > 0 ? { m: (cn * 60) / npb1, e: ce ? (ce * 60) / npb1 : base } : null, pace: c.pace });
    if (!sz.bpm) return;
    // I24: the marks a challenge must clear (two above the take, one above the climb's next pulse) fit under 120 % of the
    // target — else no room for one here (the screenshot of 2026-12-10: ♩92 over a ♩76 target, the grid's next mark)
    const capNps = (CHAL_CAP * tgt * npb1) / 60 + 1e-6;
    const from: Pulse = moved ? { ...ks.itemPulse[d1.itemId] } : { nps: ks.nps, per: ks.per, bpm: ks.bpm };
    if (Math.max(markUp(markUp(at, per0), per0), markUp(from.nps, from.per)) > capNps + (0.5 * npb1) / 60) return;
    // the one hazard (../challenge.ts chalDue): counts the eligible take and, on yes, the episode
    if (!chalDue(ch, { module: 'keySession', tidy: runClean(ch.run, s1.rung), takes: c.takes, fails: ch.fails[k1] ?? 0, seed: ch.seed, startedAt: c.startedAt, now, minutes: minutesOf(c), recent: ch.recent, pace: c.pace, stuck: (ks.stepTakes ?? 0) >= 3, mat: d1.itemId })) return;
    if (moved) switchSpec(fam, c, take.spec, items);
    setPulse(fam, c, (sz.bpm * npb1) / 60, undefined, true);
    // at least two marks above the take just played
    const two = markUp(markUp(at, per0), per0);
    if (ks.nps < two - 1e-6) setPulse(fam, c, two, per0, true);
    // and above the pulse the climb was going to ask next (the one a miss returns to): a challenge the size of the next step
    // was no challenge, and its miss went "back" to the tempo just missed
    if (ks.nps <= from.nps + 1e-6) setPulse(fam, c, markUp(from.nps, from.per), from.per, true);
    // (the grid's next mark may overshoot the cap: back down by marks, never to or under the climb's next pulse)
    for (let g = 0; g < 4 && ks.nps > capNps + (0.5 * npb1) / 60 && gridBelow(ks.bpm) >= MIN_BPM && npsOf(gridBelow(ks.bpm), ks.per) > markUp(from.nps, from.per) - 1e-6 && npsOf(gridBelow(ks.bpm), ks.per) >= Math.min(two, capNps) - 1e-6; g++) setPulse(fam, c, npsOf(gridBelow(ks.bpm), ks.per), ks.per, true);
    ch.ep = chalOpen({ ...sz, bpm: Math.round((ks.nps * 60) / npb1) }, { module: 'keySession', mat: d1.itemId, area: chalAreaOf(chalInstOf(d1)), base, target: tgt, lam: drillLambda(d1), ...(m.src ? { src: m.src } : {}) });
    ch.pending = from;
    dir = ['challenge'];
    tempo = true;
  }

  const elapsed = now - c.startedAt;
  const total = minutesOf(c) * 60_000;
  const closingV = closingVisitOf(fam);
  const stopped = lv(fam, c);
  // §5 / SPEC-SPIRAL-PRACTICE §3: coordination stages (the probe, free time, hands apart) are the rung's blocked first
  // exposure and keep their minute budget — it stops at this stage and resumes there; a new coordination stage that can't
  // get two takes in the time left isn't opened (S2). S10: the scale's budget stretches to half the session while A-3 is
  // open. From the speed stage on, the spiral's 3-take visits end the visit (below).
  const blocked = inf(stopped).kind === 'coord' || ks.free || ks.probe || ks.sep.length > 0;
  if (!leave && !ks.closing && blocked && now - ks.visitAt >= ks.visitBudget) {
    const a3 = scaleLevel(fam, 'A-3');
    const half = c.startedAt + total / 2;
    if (inf(stopped).rung === 'scale' && a3 && !passedNow(c, a3, items) && !ks.limited.includes(baseId(a3)) && now < half - 60_000) ks.visitBudget = half - ks.visitAt;
    else leave = 'budget';
  }
  if (!leave && !ks.closing && newStage && blocked && now + 2 * takeMs(fam, c) > ks.visitAt + ks.visitBudget) leave = 'budget';
  // §10.2 the round's owed visits keep their time: a visit of the set that has had its takes gives way once the time left
  // before the fresh item and the closing is all that the owed visits not yet opened this session need (the short visits
  // and the set's own owed sub-areas; it resumes after them, a notch under where it left)
  const owedLeft = (ks.spiral?.set ?? []).map(Number).filter((v) => v !== s.visit && !ks.visited.includes(v) && !ks.finished.includes(v) && !!inf(fam.levels[visitSteps(fam, v)[0]] ?? fam.levels[0]).roundDue).length;
  if (ks.short?.length && !leave && !ks.closing && !s.closing && !s.fresh && owedLeft && s.rung !== 'scale' && ks.visitTakes >= VISIT_TAKES && total - elapsed - closingMs(c) - (minutesOf(c) >= FRESH_MIN_MINUTES ? freshMs(c) : 0) - (closerVisitOf(fam, c) >= 0 ? closerMs(minutesOf(c)) : 0) <= owedLeft * SHORT_VISIT_MS) leave = 'budget';
  if ((leave === 'done' || ks.limited.includes(baseId(level))) && s.code === 'run' && !ks.finished.includes(s.visit)) ks.finished.push(s.visit);
  // Owner 2026-12-05 (one engine, two axes): the key axis of the spiral — every working take at a pulse past the
  // coordination stages counts in the visit (warm-ups, probes, free time and hands apart never do); 3 takes (up to 5 to
  // end on a clean one; a missed challenge is no miss) and the visit moves to the next rung of the set; a rung finished
  // or out for today leaves the set and the next one joins.
  let mv: SpiralMove | null = null;
  // B3b (§3.5): the fresh visit is outside the spiral — over when its item is done or its budget used up, once a session
  if ((s.fresh || s.closer) && leave && !ks.finished.includes(s.visit)) ks.finished.push(s.visit);
  if (!ks.closing && !s.closing && !s.fresh && !s.closer) {
    const ok = slotOk(fam, c, items);
    const id = String(s.visit);
    let sp = ks.spiral ?? keySpiral(fam, c, items);
    if (sp.cur !== id) sp = { ...sp, cur: id, visitTakes: 0, visitClean: 0 };
    // (a stretch climb's takes, owner 2026-12-09, finish before the visit moves, as the thinning click's do)
    // (a challenge is never counted against the visit; an item holding its target while the click thins finishes its
    // ladder first — those takes are the raise, not the climb)
    if (take.stage === null && !take.probe && !sepTake && !take.warm && s.kind !== 'coord' && !take.challenge && !take.held && !c.thin?.hold && !c0.ks?.stretchRun && !c.ks?.stretchRun) {
      sp = spiralAcquire(sp, id);
      // where the visit leaves off: the take (a clean one's next tempo is not reached yet), after a miss the drop; a stage
      // passed in the take leaves at the next stage's entry
      const same = c.step === c0.step && c.spec === c0.spec;
      const leftNps = same ? Math.min(take.nps ?? ks.nps, ks.nps) : ks.nps;
      // (the note value of what it left at: the take's own when that is the lower)
      const leftPer = same && take.nps !== undefined && take.nps <= ks.nps ? (take.play?.per ?? ks.per) : ks.per;
      ks.left = { ...(ks.left ?? {}), [id]: { step: c.step, spec: c.spec, nps: leftNps, per: leftPer } };
      const r = spiralTake(sp, clean, true, leftNps * 60, 1, c.spec, ok);
      sp = r.s;
      if (r.move) mv = r;
    } else if (take.challenge && clean && (take.nps ?? 0) > (ks.left?.[id]?.nps ?? 0)) {
      // (drills no-stall rec 1, as on the other two axes: a clean challenge is where the rung left off — its return is a mark
      // under it, never under the take before it)
      ks.left = { ...(ks.left ?? {}), [id]: { step: c0.step, spec: take.spec, nps: take.nps!, per: take.play?.per ?? ks.per } };
    }
    // §10.2 a short visit is one visit: over (its takes, or its coordination budget), it leaves the rotation for today
    if (ks.short?.includes(s.visit) && (mv || leave === 'budget') && !ks.finished.includes(s.visit)) ks.finished.push(s.visit);
    // (a warm-up-only visit — the scale known, not in today's set — keeps its declared warm-up's measuring take: it leaves
    // after it, not after the warm-up)
    if (leave === 'done' || (!ok(id) && !c.thin?.hold && !ks.warmTo && !ks.stretchRun && !(ks.coldCheck && !ks.coldCheck.stay))) {
      // (a visit the take already ended keeps its move: the rung leaves the set behind it)
      const d = spiralDone(sp, id, ok);
      sp = d.s;
      if (d.move) mv = d;
    } else if (leave === 'budget' && !mv) {
      const d = spiralLeave(sp, ok);
      sp = d.s;
      mv = d.move ? d : null;
    }
    ks.spiral = sp;
    if (!leave && mv) leave = 'visit';
  }
  // §9.2a: the grade and what the screen offers (Show me after a reset, a break, the spot fix's bar)
  const gx = mg ? { grade: mg.grade, ...(mg.showMe ? { showMe: true as const } : {}), ...(mg.rest ? { rest: true as const } : {}), ...(mg.spot !== undefined ? { spot: mg.spot } : {}) } : {};
  const closingDue = closingV >= 0 && !ks.closing && total - elapsed <= closingMs(c);
  // B3b (§3.5): the fresh item comes after the slots, before the closing — once its share of the session is all that is
  // left before the closing (a session of FRESH_MIN_MINUTES or more; once)
  // build item 6 (§3.6): the closer is the last slot — after the fresh item, before the closing; once
  const closerV = closerVisitOf(fam, c);
  const closerLeft = closerV >= 0 && !ks.closing && !s.closer && !ks.finished.includes(closerV) && !ks.visited.includes(closerV);
  const closerDue = closerLeft && total - elapsed - closingMs(c) <= closerMs(minutesOf(c));
  const freshV = freshVisitOf(fam);
  const freshDue = freshV >= 0 && !ks.closing && !s.fresh && !s.closer && !ks.finished.includes(freshV) && !ks.visited.includes(freshV) && minutesOf(c) >= FRESH_MIN_MINUTES && total - elapsed - closingMs(c) - (closerLeft ? closerMs(minutesOf(c)) : 0) <= freshMs(c);
  const timeUp = elapsed >= total;
  // L-127 (owner 2026-12-06): a take that was not clean says the single most useful diagnosis in place of the verdict word —
  // ran away from the click (its only fault), the octave (FIXES-FROM-PRACTICE 13), the first fault the staff marks (the
  // screen's takeSpots line, `m.mistake`), else a run-away with other faults; shown, said in English (Hebrew shown only)
  // Owner rule 2026-12-11 (a dynamics take said "Not yet." with nothing named): every take that is not clean says the one
  // diagnosis (engine/diagnose/missWhy.ts — what was measured and what it should have been), whatever its fault
  const owedSay = ks.owedSay ?? null;
  ks.owedSay = null;
  const diag = stepSay ?? (clean ? owedSay : missLine(m));
  const plainHead = line(headX ?? head);
  const verdictLine = diag ? diagPart(diag) : plainHead;
  // its shorter form when a new stage's name and tempo need the room: a clean take's praise only — a miss's diagnosis
  // never gives way to a bare "Not yet." (the next task's words give way instead)
  const verdictAlt = diag ? undefined : headX ? line(clean ? PRAISE[c.takes % PRAISE.length] : head) : undefined;
  // a missed take's verdict (or its diagnosis) always stays; a clean take's praise gives way to what comes next
  // ("That's your best for now." already says the take missed: the bare "Not yet." before it gives way too)
  const vPart: FitPart = (clean || (limitLine && !m.drift?.only)) && !(owedSay && diag === owedSay) ? { l: verdictLine, pri: 0.5, alt: verdictAlt } : { l: verdictLine, must: true, alt: verdictAlt };
  const lim = limitLine ? join(limitLine, extra ? line(extra) : null) : extra ? line(extra) : null;
  // B3: leaving a rung never says "faster" / "again" first — only the verdict, the limit, the target
  const keptDir = dir.filter((p) => p === 'target' || p === 'known' || p === 'clickAll');

  // the closing ends the session (B1): its stage passed, at today's limit, its review done, or the time is up
  if (timeUp || (ks.closing && leave)) {
    const fin = ks.closing ? null : visitLine(fam, c, leave === 'done', now);
    return { state: c, line: ksSummary(fam, c, join(verdictLine, lim, line(...keptDir), fin)), end: true, items: marks, ...(ceiling ? { ceiling } : {}), ...gx };
  }
  if (leave || closingDue || freshDue || closerDue) {
    // (the visit's sum-up is the end screen's; in the one line after a take only when there is room)
    const fin = visitLine(fam, c, leave === 'done', now);
    // the next visit is the spiral's; nothing else open: the same rung goes on (a coordination budget used up) or the
    // closing; under 90 s before the closing: the closing
    const spare = total - elapsed - closingMs(c);
    const nv0 = closingDue || spare < 90_000 ? closingV : mv?.move ? Number(mv.move) : leave !== 'done' && slotOk(fam, c, items)(String(s.visit)) ? s.visit : closingV;
    // (the fresh item before the closing: when due, or when nothing else is open before it)
    const freshOpen = freshV >= 0 && !s.fresh && !s.closer && !ks.finished.includes(freshV) && !ks.visited.includes(freshV) && minutesOf(c) >= FRESH_MIN_MINUTES && spare > 60_000;
    // (the closer after it: when due, or when nothing else is open before the closing; it never gives way to the fresh item)
    const closerOpen = closerLeft && spare > 60_000;
    const nv = closerOpen && closerDue ? closerV : freshOpen && (freshDue || nv0 === closingV) ? freshV : closerOpen && nv0 === closingV ? closerV : nv0;
    if (nv < 0) return { state: c, line: ksSummary(fam, c, join(verdictLine, lim, line(...keptDir), fin)), end: true, items: marks, ...(ceiling ? { ceiling } : {}), ...gx };
    const again = ks.visited.includes(nv);
    // a return re-enters a notch under where it left (no warm-up again); a first visit opens as before
    if (again && nv !== closingV) resumeVisit(fam, c, nv, items, now, mv?.at !== undefined ? mv.at / 60 : undefined);
    else openVisit(fam, c, nv, items, now);
    const ns = inf(lv(fam, c));
    const t = ksTake(fam, c, items, order, freeOk);
    // Owner 2026-12-05 (the scale at ♩150 eighths, then thirds at ♩54 quarters): each exercise starts from its own last
    // clean tempo (the comfort tempo of its kind, §3.2), so a new one can start far below the one just played - said once,
    // before its tempo, so the drop reads as intended. (Notes a second: the tempi compare whatever their note values.)
    const slower = !ks.closing && !again && t.stage !== 'free' && !t.probe && !!t.nps && !!take.nps && t.nps < take.nps * SLOWER_SAY;
    // owner 2026-12-06: the reason is the player's own data in one short line ("Your left hand's last clean on it: ♩98
    // eighths — a notch under."); the fixed phrase only when there is none yet
    const why = slower && t.play ? startLine(ks.startWhy, t.play.per) : null;
    // L-127: one short line — the verdict, what comes next and its tempo always; the rest (the check, the review, the
    // stage's own phrases, why it starts slower, the limit, the visit's sum-up) while the line has room
    const extraIntro = ks.review && !ks.coldCheck ? (ks.reviewHere ? 'reviewHere' : 'review') : ks.warmLeft > 0 && !ks.coldCheck ? (ks.warmTo ? 'warmUp80' : 'warm') : ks.coldCheck && !ks.coldCheck.plain ? 'lastTempo' : null;
    const out = fitLine([
      vPart,
      { l: lim, must: true },
      { l: keptDir.length ? line(...keptDir) : null, pri: 3 },
      { l: fin, pri: 7 },
      { l: line(ks.closing ? 'backScale' : again ? 'resume' : NEXT_OF[ns.what]), must: true },
      // owner 2026-12-13: a hand-split speed stage names the hand it plays now (the owed one)
      { l: handSplitSpeed(lv(fam, c)) && !ks.closing ? line(t.drill.spec.hands === 'L' ? 'left' : 'right') : null, must: true },
      { l: t.probe ? line('check') : null, pri: 1 },
      { l: extraIntro ? line(extraIntro) : null, pri: 1 },
      ...ns.say.map((p, k) => ({ l: line(p), ...(HOW_PHRASES.has(p) ? { must: true } : { pri: 2 + k / 100 }) })),
      { l: why ?? (slower ? line('newSlower') : null), pri: 6 },
      { l: line(t.stage === 'free' ? 'free' : { bpm: t.play?.bpm ?? t.bpm, per: t.play?.per }), must: true },
    ]);
    // the reason a new exercise starts slower is shown on its brief (TaskBrief `why`); with no room in the shown line it
    // is still said, before the tempo (owner 2026-12-05: "a new exercise that starts slower says so")
    if (why && !out.en.includes(why.en) && why.say?.length) {
      const say = out.say ?? [];
      out.say = [...say.slice(0, Math.max(0, say.length - 1)), ...why.say, ...say.slice(Math.max(0, say.length - 1))];
    }
    return { state: c, line: out, end: false, items: marks, ...(ceiling ? { ceiling } : {}), ...gx };
  }
  // owner 2026-12-24 (practice/handTurn.ts): the visit goes on with nothing else to rotate to, and this hand has used its turn: the
  // other hand's form of the exercise, where it was left this session (else its own start)
  if (!ks.closing && !newStage && c.step === c0.step && c.spec === take.spec && take.stage === null && !take.challenge && !ks.free && !ks.probe && !ks.sep.length && !ks.step && !ks.coldCheck && !ks.warmTo && !ks.warmLeft && !ks.stretchRun && !ks.review && !c.thin?.hold) {
    const nk = turnTo();
    if (nk !== null) {
      const from = c.spec;
      const kept = c.hand!.place[stageDrill(level, nk).itemId];
      c.hand = { ...c.hand!, place: { ...c.hand!.place, [d.itemId]: { nps: ks.nps, per: ks.per } } };
      enterAnnounce(c.step, nk, kept?.nps ? { nps: kept.nps, per: kept.per, known: true, turn: true } : undefined, itemSwitch(level, from, nk));
      if (kept?.nps) ks.free = false;
    }
  }
  maybeChallenge();
  const t = ksTake(fam, c, items, order, freeOk);
  const tail: LinePart[] = [...dir];
  let tempoPart: LinePart = null;
  if (t.stage === 'free' && take.stage !== 'free' && !tail.includes('free')) tail.push('free');
  // the tempo once, with its note value — unless "Now in eighths." / "Triplets." just said it
  // (after a miss, a click change says how the next take is played; its tempo shows on screen — the diagnosis leads, the
  // line kept to one short line, L-127; met once Level 4 sessions reached their grade target, CALIBRATION-PIANO-GRADES)
  else if (t.stage === null && (clean || !tail.some((p) => typeof p === 'string' && CLICK_PHRASES.has(p))) && (tempo || (t.play && take.play && t.play.bpm !== take.play.bpm)))
    tempoPart = { bpm: t.play?.bpm ?? t.bpm, per: tail.some((p) => typeof p === 'string' && ([...Object.values(PER_PHRASE), 'tripletsAgain'] as string[]).includes(p)) ? undefined : t.play?.per };
  // L-127: one short line — the verdict (or the diagnosis) and the tempo always; what to do next while there is room
  // (free time, a challenge and "back to the tempo before" first: they change how the next take is played — owner rule
  // 2026-12-11: with the measured diagnosis now always leading a miss, "back to" must not be the part that gives way)
  // ("Target reached." is the take's result: before the praise word)
  const pri = (p: LinePart, k: number): number => (p === 'free' || p === 'challenge' || p === 'pulse' || p === 'target' || p === 'backTo' ? 0 : 1 + k / 100);
  const out = fitLine([vPart, { l: lim, must: true }, ...tail.map((p, k) => ({ l: line(p), ...(typeof p === 'string' && (HOW_PHRASES.has(p as PhraseId) || p === 'backTo' || (split && (p === 'left' || p === 'right'))) ? { must: true } : { pri: pri(p, k) }) })), { l: tempoPart ? line(tempoPart) : null, must: true }]);
  return { state: c, line: out, end: false, items: marks, ...(ceiling ? { ceiling } : {}), ...gx };
}

/**
 * A run resumed after something else was practised (a jump to another axis, a saved run): a challenge still waiting is let go —
 * it was armed on a clean streak that is over (SPEC-PRACTICE-LOOP I18) — and the run asks the take it would have asked.
 */
export function dropPendingChallenge(c: CoachState): CoachState {
  const ch = c.ks?.chal;
  if (!c.ks || !ch?.pending) return c;
  const { ep: _e, follow: _f, ...rest } = ch;
  const p = ch.pending;
  return { ...c, ks: { ...c.ks, nps: p.nps, per: p.per, bpm: p.bpm, chal: { ...rest, had: Math.max(0, ch.had - 1), pending: null } } };
}

/** The strip above the music (§6): the rung's stages — passed, now, to come — and the speed stage's tempo bar, every tempo
 *  in the note value it is played in (U9, #9). */
export interface StageView {
  stages: { code: string; name: T2; state: 'done' | 'now' | 'todo' }[];
  tempo: { now: number; target: number; best: number; nowNps: number; targetNps: number; bestNps: number; startNps: number; per: number; targetPer: number } | null;
  title: T2;
  closing: boolean;
  /** SPEC-CLIMB-SYNC §2.4: the take is a challenge (the tempo bar says so). */
  challenge?: boolean;
}

export function stageView(fam: FamilyDef, c: CoachState, items: Record<string, ItemState>, take?: CoachTake | null): StageView | null {
  if (!c.ks) return null;
  const l = lv(fam, c);
  const s = inf(l);
  // the closing visit shows the scale's own stages
  const v = s.closing ? (fam.levels.find((x) => x.stage?.rung === s.rung && !x.stage.closing)?.stage!.visit ?? s.visit) : s.visit;
  const idx = visitSteps(fam, v);
  const stages = idx.map((i) => {
    const x = fam.levels[i];
    const now = baseId(x) === baseId(l);
    // a variation take (variation.ts) shows on the stage it varies: "Speed · Cresc.", "Speed · Lick 1"
    const vn = now && take?.variation ? take.variation.name : null;
    return { code: x.stage!.code, name: vn ? { en: `${x.stage!.name.en} · ${vn.en}`, he: `${x.stage!.name.he} · ${vn.he}` } : x.stage!.name, state: (now ? 'now' : passedNow(c, x, items) ? 'done' : 'todo') as 'done' | 'now' | 'todo' };
  });
  let tempo: StageView['tempo'] = null;
  // (a variation take is on its own item: the plain stage's tempo bar is not its own)
  if (s.kind === 'speed' && take?.play && take.nps && !take.variation) {
    const per = take.play.per;
    const d = stageDrill(l, c.spec);
    const tn = ksTargetNps(c, l, d);
    const tp = unitAt(d, s, tn, c.ks.eighths.includes(comfortKey(d)));
    const best = c.ks.bestBy[take.drill.itemId] ?? 0;
    tempo = { now: take.play.bpm, target: snapDown((tn * 60) / tp + 0.5), best: best > 0 ? Math.max(MIN_BPM, snapNear((best * 60) / per)) : 0, nowNps: take.nps, targetNps: tn, bestNps: best, startNps: c.ks.start || take.nps, per, targetPer: tp };
  }
  return { stages, tempo, title: s.title, closing: !!s.closing, challenge: !!take?.challenge };
}

/** The key session's ONE target (notes a second) for the stage drill `d` of level `l`: the speed stage's (raised by the
 *  stretch) once the session set it, else the stage's own. The strip's tempo bar shows it and the challenge's size and
 *  120 % cap (SPEC-PRACTICE-LOOP §3.6, I24) read it — one number for both. */
export function ksTargetNps(c: CoachState, l: LevelDef, d: Drill): number {
  return c.ks?.target || targetNps(l, d);
}

/** The session's closing line over a staged ladder (S2, S11, #10): once, always naming the next stage of the key — the scale's
 *  first open stage, else a harmonised rung's, else the next rung's speed ("Next time: broken thirds, the speed."). */
export function ksSummary(fam: FamilyDef, c: CoachState, last: T2 & Partial<CoachLine>): CoachLine {
  if (/That's the session/.test(last.en)) return last as CoachLine;
  const ks = c.ks!;
  const n = ks.passed.length;
  const items: Record<string, ItemState> = {};
  let next: StageInfo | null = null;
  const order = [...Array(visits(fam)).keys()].filter((v) => v !== closingVisitOf(fam));
  for (const v of order) {
    const i = visitSteps(fam, v).find((k) => inf(fam.levels[k]).code !== 'run' && isOpen(fam, c, fam.levels[k], items));
    if (i !== undefined) {
      next = inf(fam.levels[i]);
      break;
    }
  }
  if (!next) {
    const r = fam.levels.find((l) => l.stage?.code === 'run');
    if (r) next = inf(r);
  }
  const name = next ? (SHORT[next.what] ?? next.title) : null;
  const nx = next && name ? { en: ` Next time: ${name.en}, ${next.long.en}.`, he: ` בפעם הבאה: ${name.he}, ${next.long.he}.` } : { en: '', he: '' };
  const done = line('done');
  const en = `${last.en ? `${last.en} ` : ''}${done.en.replace(/\.$/, ':')} ${c.clean} clean of ${c.takes}.${n ? ` ${n} ${n === 1 ? 'stage' : 'stages'} passed.` : ''}${nx.en}`;
  const he = `${last.he ? `${last.he} ` : ''}${done.he.replace(/\.$/, ':')} ${c.clean} נקיים מתוך ${c.takes}.${n ? ` ${n === 1 ? 'שלב אחד עבר' : `${n} שלבים עברו`}.` : ''}${nx.he}`;
  // read / spoken phrase by phrase: the session phrase, the count, and the next stage (its fixed phrases in English)
  const nextSay: string[] = next ? [PHRASES.pickUp.en, ...(next.kind === 'speed' ? [PHRASES.theSpeed.en] : next.say.map((p) => PHRASES[p].en))] : [];
  const countHe = `${c.clean} נקיים מתוך ${c.takes}.${n ? ` ${n === 1 ? 'שלב אחד עבר' : `${n} שלבים עברו`}.` : ''}`;
  return { en, he, say: [...(last.say ?? []), PHRASES.done.en, ...nextSay], sayHe: [...(last.sayHe ?? []), PHRASES.done.he, countHe, ...(nx.he ? [nx.he.trim()] : [])] };
}

/**
 * SPEC-PRACTICE-LOOP §3.7 (coordinator 2026-12-10): practice at the learner's slower tempo follows the session's own
 * rotation — after the coach's normal visit length on one item the visit leaves for the spiral's next slot, with no
 * credit (no stage passed, no best, no climb). Null: nothing else can be played now (the closing, one slot).
 */
export function ksMoveOn(fam: FamilyDef, c0: CoachState, items: Record<string, ItemState>, now: number): CoachState | null {
  if (!c0.ks || c0.ks.closing) return null;
  const c = structuredClone(c0);
  const ks = c.ks!;
  const s = inf(lv(fam, c));
  if (s.closing) return null;
  const ok = slotOk(fam, c, items);
  const id = String(s.visit);
  let sp = ks.spiral ?? keySpiral(fam, c, items);
  if (sp.cur !== id) sp = { ...sp, cur: id, visitTakes: 0, visitClean: 0 };
  const mv = spiralLeave(sp, ok);
  if (!mv.move || Number(mv.move) === s.visit) return null;
  ks.spiral = mv.s;
  const nv = Number(mv.move);
  if (ks.visited.includes(nv)) resumeVisit(fam, c, nv, items, now);
  else openVisit(fam, c, nv, items, now);
  return c;
}
