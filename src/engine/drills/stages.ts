// The key session, round 2 (owner 2026-11-25, docs/SPEC-KEY-SESSION-2.md §2–§5): one exercise (a rung) is a ladder of

// stages, each adding one difficulty — another hand, both hands, more octaves, contrary motion, then speed. This module

// builds the stages of a key's session (the scale A-1…A-8, the harmonised scale B-1…B-6, guitar and bass positions),

// lays the session out in visits (the scale → the next harmonised rung → one rotating block → the other rungs → the

// closing return to the scale's speed stage), and holds the tempo rules in notes per second (comfort, subdivision, the

// tier benchmarks). The coach walks it (keyCoach.ts). Pure. B3 (SPEC-PRACTICE-BY-SUBAREA §3): the visits after the

// harmonised rungs are one candidate per sub-area (no block quotas, no day rotation: the key round's coverage term in

// the coach's set replaced SPEC-SCALE-SWITCHING §6.1's rotation stamps).



import type { Drill, DrillSpec, ItemState } from './types';

import type { FamilyDef, LevelDef, SpecTemplate } from './generate';

import { keyName } from './generate';

import { notesPerBeat } from './analyze';

import { hasQuarters } from './rubato';

import { itemTargetBpm, levelKeys, specDrills, targetBpmOf } from './plan';

import { newItem } from './ladder';

import { isEarCallRung, keyLadderPicks, rungNeed, stageKeyLevel, type KeyLadderOpts } from './keyIndex';
import { closerStage, type CloserKind } from '../improv/closer';
import { STAGES } from '../improv/stageLadder';
import { gateOf, isKeyBasedSub, subGapShares, subWindow } from '../practice/subGate';
import type { PianoSubId } from '../subAreas';
import { keyRoundState, roundKeyOf, sessionStartsOf, takeTimes } from '../practice/keyRound';

import { freshPick, type FreshKind } from '../practice/freshSlot';

import type { FacetGroup } from './keyFacet';

import type { PhraseId, T2 } from './coachPhrases';

import { drillInst, PIANO_DIPLOMA_NPS, PIANO_GRADE_NPS, type TierInst } from './tierBounds';

import { stretchSwitches } from './switchMeasure';

import { stageKnown } from './achievement';

import { cleanAt, reachedOf } from './reached';

import { MAELZEL, stepCap } from '../tempo/step';
import { levelProbeNps } from '../tempo/start';

import { BOUNDARY_DEFAULTS } from '../registry/owner';

import { aliasComfort, OPTION_COMFORT_FAMILIES, OPTION_COMFORT_KINDS, optionComfort, rawComfortOfId } from '../practice/materialAlias';



export type StageKind = 'coord' | 'speed';

export type RungWhat = 'scale' | 'thirds' | 'triads' | 'sevenths' | 'other';



/** One stage of a rung in the key session (on the stage's LevelDef). */

export interface StageInfo {

  /** The rung the stage belongs to ('scale', 'k-sharm-3', …): the strip shows the rung's stages together. */

  rung: string;

  /** The rung's name for its end line ("C major scale"). */

  title: T2;

  /** What the rung is, for "Next: thirds." */

  what: RungWhat;

  /** The session's visit the stage is played in (0 the scale, 1 the harmonised rung, …). */

  visit: number;

  /** 'A-3', 'B-6', 'G-2'; 'run' = a rung without stages (one climb to its target). */

  code: string;

  /** Coordination / range (played at the comfort tempo, 2 clean or 1 easy) or speed (the climb to the target). */

  kind: StageKind;

  /** The strip's chip (short). */

  name: T2;

  /** The stage in a sentence, lower case ("both hands, two octaves"): the end-of-rung line and "we pick up …". */

  long: T2;

  /** The stage opens only after this stage of the rung has passed (A-7 after A-6). */

  after?: string;

  /** A stage that only adds range (owner 2026-11-25): it starts at k × the tempo reached on this stage, in the same note value. */

  from?: { code: string; k: number };

  /** The brief's line (taskBrief): what this stage asks for. */

  brief: T2;

  /** The coach's phrases when the stage begins ("Both hands." "One octave."). */

  say: PhraseId[];

  /** The player's tier (the benchmarks). */

  tier: number;

  /** Speed: the target in notes per second (absent: the level's own target tempo). */

  target?: number;

  /** The rung's placement probe (§4.2): played first by a fresh player at `nps`; clean and easy marks `easy` passed,

   *  clean marks `clean` passed. */

  probe?: { nps: number; easy: string[]; clean: string[] };

  /** The visit's share of the session's minutes (its budget). */

  share: number;

  /** The closing visit (§5.4): the scale's speed stage again, ending on a climb. */

  closing?: boolean;

  /** Played in quarters below 2 notes a second (the nps subdivision rule); false = the item's own note values. */

  sub: boolean;

  /** B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): the visit's sub-area (piano; a block group `blk:<X>` elsewhere, `fresh` = the

   *  by-ear call, the fresh slot's hook for B3b). */

  area?: string;

  /** B3 §3.4: a key-based sub-area not yet visited in this key's round — the coach's set adds the coverage term. */

  roundDue?: true;

  /** B3b (§3.5): the session's fresh item — reading, play back or transposition in the key; the coach plays it once,

   *  after the set and before the closing, in sessions of FRESH_MIN_MINUTES or more. */

  fresh?: FreshKind;

  /** Build item 6 (AUDIT-IMPROV-FINAL §5, SPEC-PRACTICE-BY-SUBAREA §3.6): the session's improvisation closer — its kind
   *  (improv/closer.ts closerStage). The coach plays one closer, last before the closing, in sessions of
   *  CLOSER_MIN_MINUTES or more: the `lick` one when the set has a vocabulary slot, else the given / unseen one. */
  closer?: CloserKind;
  /** BYKEY-AUDIT P2/P3 (owner wish 2026-12-18), piano: where the visit's sub-area stands, read over ALL its gated rungs
   *  (the session's candidate rotates, the sub-area does not): `last` = the time (ms) of its latest take in THIS key
   *  (absent: never played here), `across` = its takes in all 12 keys. The coach's set weighs them (keyCoach keySelect). */
  last?: number;
  across?: number;
  /** The level-gap term of the visit's sub-area (practice/subGate.ts subGapShares over the session's gates): its extra
   *  session share while it lags the learner's other areas. The coach's set reads it (keyCoach keySelect, select.ts). */
  levelGap?: number;
  /** BYKEY-AUDIT P5: the visit is the Harmony step that opens a waiting Comping / Solo sub-area — the coach's set favours it. */
  unlock?: true;
  /** SPEC-LEVEL-TEST-ADAPTIVE §6.6: the rung is an unconfirmed step — how many unconfirmed steps its clean take confirms
   *  (the one selector's confirmation term, select.ts). */
  confirm?: number;
}



// ───────────────────────────── tempo in notes per second (§3) ─────────────────────────────



/** The tier benchmarks: Level N = ABRSM Grade N's scale speed (tierBounds.ts PIANO_GRADE_NPS, CALIBRATION-PIANO-GRADES

 *  §5.1): a comfort tempo never starts above its tier's. Piano. */

export const BENCH_NPS: number[] = [...PIANO_GRADE_NPS];
/** SPEC-LEVELS-BY-COMBINATION §1 / §2.3 [V-web]: Trinity Piano 2023 scale minimums (Initial ♩60 … Grade 8 ♩140, as nps),
 *  set with a dynamic and a touch on every scale. */
export const TRINITY_NPS: readonly number[] = [2.0, 2.33, 2.67, 3.0, 3.33, 3.67, 4.0, 4.33, 4.67];
/** §2.3 (owner Q3): the fast target F(L) of a combination take = the slower of ABRSM's guide (BENCH_NPS) and Trinity's
 *  minimum for that grade. */
export const COMBO_NPS: readonly number[] = BENCH_NPS.map((b, i) => Math.min(b, TRINITY_NPS[i]));
/** §2.3: r(L) = F ÷ the plain target (1 up to Level 4, then about 0.92 … 0.80). */
export const COMBO_R: readonly number[] = COMBO_NPS.map((f, i) => Math.round((f / BENCH_NPS[i]) * 100) / 100);

/** The speed stage's target: the next grade's exam speed (one level up; L8 the diploma speed, beyond Level 8). Piano. */

export const SPEED_NPS: number[] = [...PIANO_GRADE_NPS.slice(1), PIANO_DIPLOMA_NPS];

/** Guitar (RESEARCH-TOP-TIERS §2.2): ABRSM Guitar 2019 scale speeds in quavers; T0 and T2 blends and T8 (G8 × 1.2) are [E]. */

export const GUITAR_BENCH_NPS = [1.3, 1.6, 2.0, 2.67, 3.2, 3.73, 4.2, 4.8, 5.8];

/** Guitar speed targets: the next bench; T8 × 1.1. */

export const GUITAR_SPEED_NPS = [1.6, 2.0, 2.67, 3.2, 3.73, 4.2, 4.8, 5.8, 6.4];

/** Bass (§2.3): RSL Bass 2018 tempo steps (T2 a blend of G2 / G3 [E]; T8 diploma ♩120 8ths [E]). */

export const BASS_BENCH_NPS = [1.17, 1.17, 1.4, 2.67, 2.67, 3.33, 3.33, 3.33, 4.0];

/** Bass speed targets: the next RSL step; T8 × 1.1. */

export const BASS_SPEED_NPS = [1.33, 1.5, 2.67, 3.33, 3.33, 4.0, 4.0, 4.0, 4.4];

const BENCH_BY: Record<TierInst, number[]> = { piano: BENCH_NPS, guitar: GUITAR_BENCH_NPS, bass: BASS_BENCH_NPS };

const SPEED_BY: Record<TierInst, number[]> = { piano: SPEED_NPS, guitar: GUITAR_SPEED_NPS, bass: BASS_SPEED_NPS };

/** A fresh player's pulse: quarters at ♩60. */

export const FRESH_NPS = 1.0;

/** The placement probe's pulse (§4.2) — a player who reported more experience is probed a little faster. */

export const PROBE_NPS = 1.5;

/** No take is more than this much faster (notes per second) than the one before (§3.3). */

export const MAX_JUMP = 1.1;



const clampTier = (t: number) => Math.max(0, Math.min(8, Math.round(t)));

export const benchNps = (tier: number, inst: TierInst = BOUNDARY_DEFAULTS.instrumentDefault) => BENCH_BY[inst][clampTier(tier)];

export const speedNps = (tier: number, inst: TierInst = BOUNDARY_DEFAULTS.instrumentDefault) => SPEED_BY[inst][clampTier(tier)];

export const probeNps = (tier: number, inst: TierInst = BOUNDARY_DEFAULTS.instrumentDefault) => levelProbeNps(benchNps(tier, inst), PROBE_NPS);

/**

 * §2.5: an nps rung's target at tier t = the instrument's bench at t × the material's factor (arpeggios: piano 0.78,

 * guitar 0.8, bass 1.0; blocked octaves: piano 0.63). Piano arpeggios: L3 2.11 … L8 4.6; octaves: L5 2.52 … L8 3.72.

 */

export const rungTargetNps = (tier: number, inst: TierInst = BOUNDARY_DEFAULTS.instrumentDefault, factor = 1): number => r2(benchNps(tier, inst) * factor);

const r2 = (x: number) => Math.round(x * 100) / 100;



/** The exercise kind ('scales:scale', 'k-sharm:hl-3b'): the probe runs once per kind, free time once per rung. */

export const kindOf = (d: Pick<Drill, 'spec'>): string => `${d.spec.family}:${d.spec.kind}`;

/**

 * The comfort tempo's kind (U6, owner 2026-11-25): the exercise kind, the hands and broken / together (the kind says

 * that: 3b broken, 3t double notes, tb blocks) — octaves and motion don't change it.

 */

// AUDIT-KEY-SESSION-FLOW #2: the sixteenths form (A-8, `pb4`) is its own comfort kind - its best (four octaves in

// sixteenths) had become the two-octave eighths' best, stretched A-6's target and the closing review to ♩208 eighths,

// and set the next key's first scale take at 0.9 × that

// SPEC-SCALE-SWITCHING §4.2 (P1): the switch families, `h16-chains` and `h24-m6chain` climb per option too (a 5th pair and

// a tritone pair, the 2-bar and the 1-bar cycle, each HS option): one fixed order, `:pb4` then `:op<n>` (absent = op0)

// (the sets live with the material identity, practice/materialAlias.ts)

export { OPTION_COMFORT_FAMILIES, OPTION_COMFORT_KINDS };

/** A kind's own comfort key (family, kind, hands, 16ths, option). */

export const rawComfortKey = (d: Pick<Drill, 'spec'>): string =>

  `${d.spec.family}:${d.spec.kind}:${d.spec.hands}${d.spec.perBeat === 4 ? ':pb4' : ''}${optionComfort(d.spec.family, d.spec.kind) ? `:op${d.spec.option ?? 0}` : ''}${d.spec.rung ? `:r${d.spec.rung}` : ''}`;

/** The comfort record a drill reads and writes: its kind's own, or that of the identical kind it shares one with

 *  (SPEC-PRACTICE-LOOP P7, practice/materialAlias.ts: identical material is one tempo memory in every module). */

export const comfortKey = (d: Pick<Drill, 'spec'>): string => aliasComfort(rawComfortKey(d));

const ofKind = (items: Record<string, ItemState>, kind: string) => Object.values(items).filter((x) => x.itemId.startsWith(`${kind}:`));

/** comfortKey's twin from an item id (itemIdOf: family, kind, key, hands, …, `pb<n>`, …, `op<n>`). */

export const comfortOfId = (id: string): string => aliasComfort(rawComfortOfId(id));

const ofComfort = (items: Record<string, ItemState>, key: string) => Object.values(items).filter((x) => comfortOfId(x.itemId) === key);

/** Played at all in any key (the probe runs once per kind). */

export const kindPlayed = (items: Record<string, ItemState>, kind: string): boolean => ofKind(items, kind).some((x) => x.takes > 0 || !!x.stages?.length);

/** Played clean at a pulse in any key. */

export const kindClean = (items: Record<string, ItemState>, kind: string): boolean => ofKind(items, kind).some((x) => x.cleanBpm > 0);

/** Played clean at a pulse in any key, by a hand that covers `hands`: the same hand, or both together (one hand's clean take is no evidence
 *  for the other: the owner's held notes, right hand known, left hand never played). An item with no hand tag counts for every hand. */
export const kindCleanInHand = (items: Record<string, ItemState>, kind: string, hands: 'R' | 'L' | 'RL'): boolean =>
  ofKind(items, kind).some((x) => x.cleanBpm > 0 && (!x.hands || x.hands === hands || x.hands === 'RL'));



/**

 * The last clean speed on this kind of exercise (notes per second), in any key: the most recent item's last clean tempo

 * (its history), at the item's own notes per beat (`pb4` in the id = 16ths), else `npb`. 0 = never clean.

 */

export function lastCleanNps(items: Record<string, ItemState>, key: string, npb: number, now?: number): number {

  // the item played clean last (review N3), read at its reached tempo (reached.ts, review B1: never pulled down by easier

  // takes; warm-ups and lead-ins are no evidence)

  const xs = ofComfort(items, key).filter((x) => x.cleanBpm > 0).sort((a, b) => cleanAt(b).localeCompare(cleanAt(a)));

  const x = xs[0];

  if (!x) return 0;

  const pb = /:pb(\d)/.exec(x.itemId);

  const per = pb ? Number(pb[1]) : npb;

  return (reachedOf(x, now) * per) / 60;

}



/** The item's own reached speed (notes per second; 0 = never clean), read as lastCleanNps reads an item. */

export function ownCleanNps(st: ItemState | undefined, npb: number, now?: number): number {

  if (!st || !(st.cleanBpm > 0)) return 0;

  const pb = /:pb(\d)/.exec(st.itemId);

  return (reachedOf(st, now) * (pb ? Number(pb[1]) : npb)) / 60;

}

/**

 * Owner 2026-12-05 ("the click started right away at a very high tempo", A♭ major): the comfort kind's last clean speed

 * is the most recent item of the kind in ANY key — a fluent key played last set the first take of a weaker key above

 * that key's own tempo. An item with its own clean history starts from the lower of the two (× 0.9 as before); the

 * session's clean takes climb from there.

 */

// Owner 2026-12-05 (one shared achievement memory, achievement.ts): the item's own last clean speed, from any module, is

// where it left off — a slower take of another key or another motion of the kind played since never pulls it down.

export const kindOrOwn = (kind: number, own: number): number => (own > 0 ? own : kind);



/**

 * Owner 2026-12-06 (B major thirds: the right hand started at ♩48 quarters, the left at ♩88, with no visible logic): the

 * comfort kind of a one-hand item reads BOTH hands' last clean speed on the kind (any key) and takes the higher. A clean

 * take is a lower bound on what the player can do, so the slower hand's newest clean take — often its first, slow

 * coordination take, passed at once and never climbed — never holds it under what the same exercise has shown; a hand

 * that is really weaker shows it by missing, and the misses lower it (the one tempo rule). Hands together read their own.

 */

export function handPeers(key: string): string[] {

  const p = key.split(':');

  if (p[2] !== 'R' && p[2] !== 'L') return [key];

  return [key, [p[0], p[1], p[2] === 'R' ? 'L' : 'R', ...p.slice(3)].join(':')];

}

/** The best of the one-hand peers' last clean speeds (handPeers), with the key it came from. */

export function relatedCleanNps(items: Record<string, ItemState>, key: string, npb: number, now?: number): { nps: number; key: string } {

  let out = { nps: 0, key };

  for (const k of handPeers(key)) {

    const v = lastCleanNps(items, k, npb, now);

    if (v > out.nps + 1e-9) out = { nps: v, key: k };

  }

  return out;

}



/**

 * Owner 2026-11-26: a stage passed in another key (any item of its comfort kind carries its code). A new key of a rung

 * known elsewhere opens with a check at the comfort tempo instead of every stage from the first one again.

 */

export function passedElsewhere(l: LevelDef, items: Record<string, ItemState>): boolean {

  const s = l.stage;

  if (!s) return false;

  const key = comfortKey(stageDrill(l, 0));

  return ofComfort(items, key).some((x) => !!x.stages?.includes(s.code));

}



/** The best clean speed on this comfort kind in any key (notes per second; 0 = never clean). */

export function bestCleanNps(items: Record<string, ItemState>, key: string, npb: number): number {

  let best = 0;

  for (const x of ofComfort(items, key)) {

    if (!(x.cleanBpm > 0)) continue;

    const pb = /:pb(\d)/.exec(x.itemId);

    best = Math.max(best, (x.cleanBpm * (pb ? Number(pb[1]) : npb)) / 60);

  }

  return best;

}



/** Owner 2026-11-26: the speed stage's target moves with the player — never under 10 % above their best clean speed on

 *  this kind in any key (the tier's target was reached on day one and the climb stopped there), up to the top tier's.

 *  Only once the stage's own target was reached clean on this kind (I1: a goal never moves away before it is reached): a

 *  best just under it moved the goal 10 % over it at the stage's next entry, and an expert clean up to 5 % over the stage's

 *  target, re-entering the stage after each switch of axis, chased a goal that rose by 10 % every time (owner 2026-12-10,

 *  axis-jump T3 arpeggios: the expert passed 14 stages to the always-clean learner's 20). */

export function stretchTarget(level: LevelDef, drill: Drill, items: Record<string, ItemState>): number {

  const own = targetNps(level, drill);

  const best = bestCleanNps(items, comfortKey(drill), notesPerBeat(drill));

  if (best < own - 1e-6) return own;

  const top = SPEED_BY[drillInst(drill)];

  return r2(Math.max(own, Math.min(top[top.length - 1], best * MAX_JUMP)));

}



/**

 * Owner 2026-12-09 (challenge-rises-without-rank): a clean take at the speed stage's target opens a stretch goal — the

 * next tier's speed for the kind when it is a modest step (STRETCH_STEP to STRETCH_MAX above), else STRETCH_STEP above —

 * so the item keeps climbing within the session while takes stay clean, never past the top tier's speed (the player's

 * limit and the plateau end it as before). `STRETCH.on`: the switch (owner 2026-12-09: on).

 */

export const STRETCH = { on: true };

/** The stretch climb after a clean review / measuring take at the goal (key session): takes, each a step faster. */

export const STRETCH_RUN = 3;
/** Owner 2026-12-22: STRETCH_RUN clean takes in a row past the target that end at this share of it or more = the material is too
 *  easy: the run goes to something harder (the family coach). The pass rule's own margin line; nothing is passed by it. */
export const TOO_EASY = 1.2;

export const STRETCH_STEP = 1.08;

export const STRETCH_MAX = 1.25;

export function nextStretch(target: number, drill: Drill): number {

  const tiers = SPEED_BY[drillInst(drill)];

  const top = tiers[tiers.length - 1];

  if (target >= top - 1e-6) return target;

  const up = tiers.find((x) => x >= target * STRETCH_STEP - 1e-6 && x <= target * STRETCH_MAX + 1e-6);

  return r2(Math.min(top, up ?? target * STRETCH_STEP));

}



/** One metronome mark up from a pulse (notes per second at note value `per`) (owner 2026-11-26: the challenge rises a

 *  little after every clean take, in every stage). Always a whole mark: at fast tempi stepCap is smaller than one mark

 *  (sixteenths from ♩120), and an off-grid pulse was snapped back down to the same mark - the climb stalled. Above the

 *  top mark: the top mark (the metronome's ceiling). */

export function markUp(nps: number, per: number): number {

  const next = markAbove((nps * 60) / per);

  return next === undefined ? r2((MAELZEL[MAELZEL.length - 1] * per) / 60) : r2((next * per) / 60);

}



/** The next metronome mark above a ♩ (undefined at or above the top mark: the metronome's ceiling). */

export function markAbove(bpm: number): number | undefined {

  return MAELZEL.find((m) => m > bpm + 0.5);

}



/**

 * The fastest pulse (notes per second) a clean take at `at` may lead to at note value `per`: stepCap(at) above it, but

 * never less than the next metronome mark (owner 2026-11-26: every clean take rises; at fast tempi one mark is more than

 * stepCap, and a cap under one mark held the take at the same tempo). Slow tempi keep stepCap (the marks are fine there).

 */

export function upLimit(at: number, per: number): number {

  const next = markAbove((at * 60) / per);

  return Math.max(at * (1 + stepCap(at)), next === undefined ? 0 : (next * per) / 60);

}



/**
 * Content whose note value IS the exercise ("16th cells", a strum's subdivision, a riff's pedal, "groups of 3 across the beat",
 * an accompaniment figure: the Alberti / broken-octave bass): playOf never re-counts it. By content kind, one rule.
 */

export const FIXED_RHYTHM: ReadonlySet<string> = new Set(['k-rhythm', 'g-meter', 'g-riff', 'k-tpair']);

export const fixedRhythm = (d: Pick<Drill, 'spec'>): boolean => FIXED_RHYTHM.has(String(d.spec.family)) || (d.spec.family === 'accomp' && String(d.spec.kind).startsWith('clh:'));



const pickPer = (cands: number[], nps: number): number => {

  const dist = (p: number) => {

    const b = (nps * 60) / p;

    return b < 59.5 ? 59.5 - b : b > 120.5 ? b - 120.5 : 0;

  };

  return cands.reduce((best, p) => (dist(p) < dist(best) - 1e-9 ? p : best), cands[0]);

};



/** The step's note value, decided at the item's target pulse (cached per item: a stage copy of a drill keeps its item id). */

const STEP_PER = new Map<string, number>();

function stepPer(drill: Drill, cands: number[]): number {

  const key = `${drill.itemId}|${cands.join(',')}|${drill.startBpm}|${drill.spec.target ?? ''}|${drill.untimed ? 1 : 0}`;

  let per = STEP_PER.get(key);

  if (per === undefined) STEP_PER.set(key, (per = pickPer(cands, (itemTargetBpm(drill) * notesPerBeat(drill)) / 60)));

  return per;

}



/**

 * §3.3/§3.5: how a pulse in notes per second is played — the note value and its ♩. Quarters below 2 notes a second

 * (eighths at ♩60 from there), the item's own value once its ♩ reaches 60; ties go to the item's own value. Without

 * `noQuarters` (U7: a rung that reached eighths stays in them; any step that is not a scale rung; the step card) never quarters:

 * a step names its own notes, 8ths or 16ths. THE one rule: the step card (levelTempo.ts) and every take on every path call it.

 *

 * One value per step (owner 2026-12-19: a card "♩96→120" while the take at target read "♩60" in 16ths): with `noQuarters` the note

 * value is decided once, at the item's TARGET pulse, and every take of the step (start, climb, target) counts in it; the speeds

 * are unchanged, only the counting unit (a 16ths step whose target ♩ would sit under 60 is counted in 8ths from its first take).

 * Fixed rhythm content (FIXED_RHYTHM: the cells, the meter, the riff, the triad pairs ARE a note value) is never re-counted.

 */



export function playOf(drill: Drill, nps: number, noQuarters = false): { per: number; bpm: number } {

  const own = Math.max(0.25, notesPerBeat(drill));

  const fixed = fixedRhythm(drill);

  const cands = hasQuarters(drill) && !fixed ? [own, ...[4, 2, 1].filter((p) => p < own - 0.01 && Math.abs(own / p - Math.round(own / p)) < 0.01 && !(noQuarters && p === 1))] : [own];

  const per = cands.length === 1 ? own : noQuarters ? stepPer(drill, cands) : pickPer(cands, nps);

  return { per, bpm: Math.max(20, Math.round((nps * 60) / per)) };

}





/**
 * A take of an item at its own ♩ `bpm` outside the key session's ladder (the plain coach, a Drills list run, the workout's
 * walk): the note value and ♩ it is played and shown in - playOf at the same notes a second, never quarters (its own
 * stages are free time and quarters) - or undefined when that is the item's own note value. THE one function the step card
 * (levelTempo.ts), the coach (coach.ts withPlay) and the list run (ui/Drills.tsx) share.
 */
export function takePlay(drill: Drill, bpm: number): { per: number; bpm: number } | undefined {
  const npb = Math.max(0.25, notesPerBeat(drill));
  const p = playOf(drill, (bpm * npb) / 60, true);
  return p.per === npb ? undefined : p;
}

/** The traditional metronome (Maelzel) marks: the speed stage's tempi sit on them. */

// (the list lives in tempoRule.ts, a leaf the shared challenge module reads too: SPEC-PRACTICE-LOOP §3.7's own-tempo marks)

export { MAELZEL };



/** A ♩ on the metronome marks (U11): the mark at or below it (below ♩40: itself, rounded). */

export function snapDown(bpm: number): number {

  let g = 0;

  for (const m of MAELZEL) if (m <= bpm + 1e-6) g = m;

  return g || Math.max(20, Math.round(bpm));

}

/** The nearest metronome mark (a tempo converted to another note value, for display). */

export function snapNear(bpm: number): number {

  if (bpm < MAELZEL[0] - 1) return Math.max(20, Math.round(bpm));

  return MAELZEL.reduce((b, m) => (Math.abs(m - bpm) < Math.abs(b - bpm) ? m : b), MAELZEL[0]);

}



/** The largest tempo step at this speed (defined in tempoRule.ts, which the ladder reads without a cycle). */

export { stepCap };



/** The same notes at another note value (eighths → quarters, 16ths → eighths, eighths → triplet eighths): every onset moved. */

export function subDrill(drill: Drill, per: number): Drill {

  // notesPerBeat reads onsets rounded to 1e-4: triplets came out 3.0003 a beat, and every onset of a key-session take moved

  // by 0.01 % more per beat (28.0028 for beat 28), off the click grid and off the score's beat lines (owner 2026-11-28)

  const raw = notesPerBeat(drill);

  const own = Math.abs(raw - Math.round(raw)) < 0.01 ? Math.round(raw) : raw;

  if (Math.abs(per - own) < 0.01) return drill;

  const k = own / per;

  const beats = Math.ceil(drill.beats * k);

  // SPEC-SCALE-SWITCHING §5.5: the switches and the windows move with the notes

  return { ...drill, notes: drill.notes.map((n) => ({ ...n, beat: n.beat * k, dur: n.dur * k })), beats, spec: { ...drill.spec, perBeat: per }, ...stretchSwitches(drill, k) };

}



/** A speed stage's target (notes per second): the stage's own, else the level's target tempo. */

export function targetNps(level: LevelDef, drill: Drill): number {

  const t = level.stage?.target;

  const own = (targetBpmOf(level, drill) * notesPerBeat(drill)) / 60;

  // A level with an exam speed (nps): the speed itself, whatever the note value — its whole-♩ target in 16ths can sit a

  // hair above it (3.3 n/s = ♩49.5 → ♩50 = 3.33 n/s, but ♩66 in triplets = 3.3), and the stage's goal moved when the

  // key session changed the note value (no-stall I1, CALIBRATION-PIANO-GRADES). Never above the item's own target tempo.

  const nps = level.nps && drill.spec.target === undefined && !drill.untimed && !(level as { tempo?: unknown }).tempo ? level.nps[1] : 0;

  return r2(t ? t : nps > 0 ? Math.min(nps, own) : own);

}



// ───────────────────────────── passed stages, per key (§4.3) ─────────────────────────────



const stageDrills = (l: LevelDef): Drill[] => l.specs.flatMap((_, k) => specDrills(l, k, 'fifths-up'));

/** The stage's drill for spec k (the stage's one key). */

export const stageDrill = (l: LevelDef, k: number): Drill => {

  const ds = specDrills(l, k, 'fifths-up');

  const key = levelKeys(l, 'fifths-up')[0];

  return ds.find((d) => d.spec.key === key) ?? ds[0];

};

/** A stage is passed in this key when every one of its items carries its code. 'run' never counts as passed. */

export function stagePassed(l: LevelDef, items: Record<string, ItemState>): boolean {

  const s = l.stage;

  if (!s || s.code === 'run' || s.closing) return false;

  return stageDrills(l).every((d) => !!items[d.itemId]?.stages?.includes(s.code));

}

/** The item with the stage's code added (saved like any item: it travels with the item, so it is per key). */

export function withStage(st: ItemState, code: string): ItemState {

  return st.stages?.includes(code) ? st : { ...st, stages: [...(st.stages ?? []), code] };

}

/** Every item of a stage marked passed (from the probe, or the stage just passed). */

export function markStage(l: LevelDef, items: Record<string, ItemState>): ItemState[] {

  const s = l.stage;

  if (!s) return [];

  return stageDrills(l).map((d) => withStage(items[d.itemId] ?? newItem(d), s.code));

}



// ───────────────────────────── the stages of a rung (§2) ─────────────────────────────



const T = (en: string, he: string): T2 => ({ en, he });

type StageDef = { code: string; specs: SpecTemplate[]; kind: StageKind; name: T2; long: T2; brief: T2; say: PhraseId[]; target?: number; probe?: StageInfo['probe']; after?: string; from?: StageInfo['from'] };

type Rung = { rung: string; title: T2; what: RungWhat; stages: StageDef[]; sub: boolean };



/** The piano scale (block A): right, left, both, two octaves, contrary, speed; 3–4 octaves once the speed stage passed, 16ths at T5+. */

function pianoScale(root: number, minor: boolean, tier: number): Rung {

  const base: Partial<SpecTemplate> = minor ? { minor: true, scale: 'harmonic' } : {};

  const sc = (o: Partial<SpecTemplate>): SpecTemplate => ({ family: 'scales', kind: 'scale', hands: 'R', ...base, ...o });

  const tonic = keyName(root, false);

  const name = keyName(root, minor);

  const title = minor ? T(`${name} harmonic minor scale`, `סולם ${name} מינור הרמוני`) : T(`${name} major scale`, `סולם ${name} מז׳ור`);

  const st: StageDef[] = [

    { code: 'A-1', specs: [sc({ hands: 'R', octaves: 1 })], kind: 'coord', name: T('Right', 'ימין'), long: T('right hand', 'יד ימין'), brief: T('Right hand, one octave.', 'יד ימין, אוקטבה אחת.'), say: ['right', 'oct1'] },

    { code: 'A-2', specs: [sc({ hands: 'L', octaves: 1 })], kind: 'coord', name: T('Left', 'שמאל'), long: T('left hand', 'יד שמאל'), brief: T('Left hand, one octave.', 'יד שמאל, אוקטבה אחת.'), say: ['left', 'oct1'] },

    { code: 'A-3', specs: [sc({ hands: 'RL', octaves: 1 })], kind: 'coord', name: T('Both', 'יחד'), long: T('both hands', 'שתי ידיים'), brief: T('Both hands in parallel, one octave; the hands an octave apart.', 'שתי ידיים בתנועה מקבילה, אוקטבה אחת; הידיים במרחק אוקטבה זו מזו.'), say: ['both', 'parallel', 'oct1'], probe: { nps: probeNps(tier), easy: ['A-1', 'A-2', 'A-3'], clean: ['A-1', 'A-2'] } },

    { code: 'A-4', specs: [sc({ hands: 'RL', octaves: 2 })], kind: 'coord', name: T('2 oct', '2 אוק׳'), long: T('two octaves', 'שתי אוקטבות'), brief: T('Both hands in parallel, two octaves.', 'שתי ידיים בתנועה מקבילה, שתי אוקטבות.'), say: ['both', 'parallel', 'oct2'] },

    { code: 'A-5', specs: [sc({ hands: 'RL', octaves: 1, motion: 'contrary' }), sc({ hands: 'RL', octaves: 2, motion: 'contrary' })], kind: 'coord', name: T('Contrary', 'נגדית'), long: T('contrary motion', 'תנועה נגדית'), brief: T(`Contrary: both thumbs on ${tonic}, move apart and back. One octave, then two.`, `תנועה נגדית: שני האגודלים על ${tonic}, מתרחקים וחוזרים. אוקטבה, ואז שתיים.`), say: ['contrary'] },

    { code: 'A-6', specs: [sc({ hands: 'RL', octaves: 2 })], kind: 'speed', name: T('Speed', 'מהירות'), long: T('the speed', 'המהירות'), brief: T('The speed: both hands in parallel, two octaves. The tempo climbs.', 'המהירות: שתי ידיים בתנועה מקבילה, שתי אוקטבות. הטמפו עולה.'), say: ['speed', 'parallel'], target: speedNps(tier) },

    // A-7 opens once A-6 has passed its target (U1)

    { code: 'A-7', specs: [sc({ hands: 'RL', octaves: 3 }), sc({ hands: 'RL', octaves: 4 })], kind: 'coord', name: T('3–4 oct', '3–4 אוק׳'), long: T('three and four octaves', 'שלוש וארבע אוקטבות'), brief: T('Both hands in parallel, three octaves, then four.', 'שתי ידיים בתנועה מקבילה, שלוש אוקטבות ואז ארבע.'), say: ['both', 'parallel', 'oct3'], after: 'A-6', from: { code: 'A-6', k: 0.75 } },

  ];

  if (tier >= 5) st.push({ code: 'A-8', specs: [sc({ hands: 'RL', octaves: 4, perBeat: 4 })], kind: 'speed', name: T('16ths', 'שש־עשריות'), long: T('four octaves in sixteenths', 'ארבע אוקטבות בשש־עשריות'), brief: T('Both hands in parallel, four octaves in sixteenths. The tempo climbs.', 'שתי ידיים בתנועה מקבילה, ארבע אוקטבות בשש־עשריות. הטמפו עולה.'), say: ['sixteenths', 'parallel', 'oct4'], target: speedNps(tier), after: 'A-7' });

  return { rung: 'scale', title, what: 'scale', stages: st, sub: true };

}



const HARM: Record<string, { what: RungWhat; together: string; name: T2; tog: T2; togLong: T2 }> = {

  'hl-3b': { what: 'thirds', together: 'hl-3t', name: T('3rds', 'טרצות'), togLong: T('double thirds', 'טרצות כפולות'), tog: T('Thirds together as double notes, one octave: right hand, then left.', 'טרצות יחד כצלילים כפולים, אוקטבה אחת: יד ימין, ואז שמאל.') },

  'hl-ta': { what: 'triads', together: 'hl-tb', name: T('Triads', 'משולשים'), togLong: T('block triads', 'משולשים בבלוק'), tog: T('Triads as chords, one octave: right hand, then left.', 'משולשים כאקורדים, אוקטבה אחת: יד ימין, ואז שמאל.') },

  'hl-7a': { what: 'sevenths', together: 'hl-7b', name: T('7th chords', 'ספטאקורדים'), togLong: T('block seventh chords', 'ספטאקורדים בבלוק'), tog: T('Seventh chords as blocks, one octave: right hand, then left.', 'ספטאקורדים בבלוק, אוקטבה אחת: יד ימין, ואז שמאל.') },

};



/** The harmonised scale (block B), piano: each hand broken over one octave, then two; together (double notes / blocks); speed. */

function pianoHarm(lvl: LevelDef, tier: number): Rung | null {

  const b = lvl.specs[0] as SpecTemplate;

  const h = b && HARM[b.kind];

  if (!h || lvl.specs.length !== 1) return null;

  const s = (o: Partial<SpecTemplate>): SpecTemplate => ({ ...b, ...o });

  const lvTarget = lvl.tempo ? lvl.tempo[1] : 0;

  const nm = h.name;

  return {

    rung: lvl.id.replace(/^key-\d+-/, ''),

    title: lvl.title,

    what: h.what,

    sub: true,

    stages: [

      { code: 'B-1', specs: [s({ hands: 'R', octaves: 1 })], kind: 'coord', name: T('Right', 'ימין'), long: T('right hand, one octave', 'יד ימין, אוקטבה אחת'), brief: T(`${nm.en}, broken: right hand, one octave.`, `${nm.he}, שבורות: יד ימין, אוקטבה אחת.`), say: ['right', 'oct1'] },

      { code: 'B-2', specs: [s({ hands: 'L', octaves: 1 })], kind: 'coord', name: T('Left', 'שמאל'), long: T('left hand, one octave', 'יד שמאל, אוקטבה אחת'), brief: T(`${nm.en}, broken: left hand, one octave.`, `${nm.he}, שבורות: יד שמאל, אוקטבה אחת.`), say: ['left', 'oct1'] },

      { code: 'B-3', specs: [s({ hands: 'R' })], kind: 'coord', name: T('2 oct', '2 אוק׳'), long: T('right hand, two octaves', 'יד ימין, שתי אוקטבות'), brief: T(`${nm.en}: right hand, two octaves.`, `${nm.he}: יד ימין, שתי אוקטבות.`), say: ['right', 'oct2'], probe: { nps: probeNps(tier), easy: ['B-1', 'B-2', 'B-3'], clean: ['B-1', 'B-2'] } , from: { code: 'B-1', k: 0.9 } },

      { code: 'B-4', specs: [s({ hands: 'L' })], kind: 'coord', name: T('Left 2', 'שמאל 2'), long: T('left hand, two octaves', 'יד שמאל, שתי אוקטבות'), brief: T(`${nm.en}: left hand, two octaves.`, `${nm.he}: יד שמאל, שתי אוקטבות.`), say: ['left', 'oct2'] , from: { code: 'B-2', k: 0.9 } },

      // AUDIT-KEY-SESSION-FLOW #1 (owner 2026-11-29: "thirds one note at a time, no hands-together step"): each hand alone,

      // then both together — the same order as the scale (A-1, A-2, A-3) — before the double notes / blocks and the speed

      { code: 'B-HT', specs: [s({ hands: 'RL' })], kind: 'coord', name: T('Both', 'יחד'), long: T('both hands, two octaves', 'שתי ידיים, שתי אוקטבות'), brief: T(`${nm.en}, broken: both hands together, two octaves apart.`, `${nm.he}, שבורות: שתי ידיים יחד, בהפרש שתי אוקטבות.`), say: ['both', 'oct2'], after: 'B-4', from: { code: 'B-4', k: 0.9 } },

      { code: 'B-5', specs: [s({ kind: h.together, hands: 'R', octaves: 1 }), s({ kind: h.together, hands: 'L', octaves: 1 })], kind: 'coord', name: h.what === 'thirds' ? T('Double 3rds', 'טרצות כפולות') : T('Blocks', 'בלוקים'), long: h.togLong, brief: h.tog, say: [h.what === 'thirds' ? 'doubleThirds' : 'blockChords'] },

      { code: 'B-6', specs: [s({ hands: 'R' }), s({ hands: 'L' })], kind: 'speed', name: T('Speed', 'מהירות'), long: T('the speed', 'המהירות'), brief: T('The speed: two octaves, each hand. The tempo climbs.', 'המהירות: שתי אוקטבות, כל יד. הטמפו עולה.'), say: ['speed'], target: lvTarget ? Math.min(speedNps(tier), (lvTarget * 2) / 60) : speedNps(tier) },

    ],

  };

}



/** Guitar / bass (§2.3): positions in place of hands — one position, two joined, 3 per string, the whole neck, speed. */

function frettedScale(inst: 'guitar' | 'bass', fams: FamilyDef[], root: number, minor: boolean, tier: number): Rung | null {

  const spec = (fam: string, id: string, pick?: (sp: SpecTemplate) => boolean): SpecTemplate | null => {

    const l = fams.find((f) => f.id === fam)?.levels.find((x) => x.id === id);

    const sp = l ? (pick ? l.specs.find(pick) : l.specs[0]) : undefined;

    return sp ?? null;

  };

  const opt = (o: number) => (sp: SpecTemplate) => ((sp as { option?: number }).option ?? 0) === o;

  const name = keyName(root, minor);

  const title = minor ? T(`${name} harmonic minor scale`, `סולם ${name} מינור הרמוני`) : T(`${name} major scale`, `סולם ${name} מז׳ור`);

  const parts: [string, SpecTemplate | null, T2, T2, PhraseId[]][] =

    inst === 'guitar'

      ? minor

        ? [

            ['G-1', spec('g-scales', 'g-scales-13', opt(7)), T('Box', 'מצב'), T('One position: the box.', 'מצב אחד: התיבה.'), ['position']],

            ['G-2', spec('g-scales', 'g-scales-17'), T('Positions', 'מצבים'), T('The scale in all five positions.', 'הסולם בכל חמשת המצבים.'), ['positions']],

          ]

        : [

            ['G-1', spec('g-scales', 'g-scales-4'), T('Box', 'מצב'), T('One position: the box.', 'מצב אחד: התיבה.'), ['position']],

            ['G-2', spec('g-scales', 'g-scales-8'), T('Joined', 'מחוברים'), T('Positions joined: one scale across the shapes.', 'מצבים מחוברים: סולם אחד לאורך הצורות.'), ['positions']],

            ['G-3', spec('g-scales', 'g-scales-6'), T('3 per string', '3 במיתר'), T('Three notes per string.', 'שלושה צלילים במיתר.'), ['nps3']],

            ['G-4', spec('g-scales', 'g-scales-9'), T('Neck', 'צוואר'), T('Three notes per string across the whole neck.', 'שלושה צלילים במיתר לאורך כל הצוואר.'), ['neck']],

          ]

      : minor

        ? [

            ['G-1', spec('b-scale', 'b-scale-7', opt(6)), T('Position', 'מצב'), T('One position.', 'מצב אחד.'), ['position']],

            ['G-2', spec('b-scale', 'b-scale-12', opt(1)), T('2 oct', '2 אוק׳'), T('Two octaves, shifting position.', 'שתי אוקטבות, עם החלפת מצב.'), ['oct2']],

          ]

        : [

            ['G-1', spec('b-scale', 'b-scale-2'), T('Position', 'מצב'), T('One position.', 'מצב אחד.'), ['position']],

            ['G-2', spec('b-fret', 'b-fret-5'), T('2 oct', '2 אוק׳'), T('Two octaves, shifting position.', 'שתי אוקטבות, עם החלפת מצב.'), ['oct2']],

          ];

  const ok = parts.filter((p): p is [string, SpecTemplate, T2, T2, PhraseId[]] => !!p[1]);

  if (!ok.length) return null;

  // S12: the sentence names are the short stage names (no nested colons); the probe on the second position (§4.2)

  const LONG: Record<string, T2> = { position: T('one position', 'מצב אחד'), positions: T('positions joined', 'מצבים מחוברים'), nps3: T('three notes per string', 'שלושה צלילים במיתר'), neck: T('the whole neck', 'כל הצוואר'), oct2: T('two octaves', 'שתי אוקטבות') };

  const st: StageDef[] = ok.map(([code, sp, nm, brief, say], i) => ({ code, specs: [sp], kind: 'coord', name: nm, long: LONG[say[0]] ?? { en: nm.en.toLowerCase(), he: nm.he }, brief, say, ...(i === 1 ? { probe: { nps: probeNps(tier, inst), easy: [ok[0][0], code], clean: [ok[0][0]] } } : {}) }));

  st.push({ code: 'G-S', specs: [ok[0][1]], kind: 'speed', name: T('Speed', 'מהירות'), long: T('the speed', 'המהירות'), brief: T('The speed: one position. The tempo climbs.', 'המהירות: מצב אחד. הטמפו עולה.'), say: ['speed'], target: speedNps(tier, inst) });

  return { rung: 'scale', title, what: 'scale', stages: st, sub: true };

}



/** Guitar / bass harmonised rungs: broken in position over one octave (guitar 3rds and arpeggios), two, together, speed. */

function frettedHarm(inst: 'guitar' | 'bass', lvl: LevelDef, fams: FamilyDef[], tier: number): Rung | null {

  const b = lvl.specs[0] as SpecTemplate;

  if (!b || lvl.specs.length !== 1) return null;

  const s = (o: Partial<SpecTemplate>): SpecTemplate => ({ ...b, ...o });

  const h = HARM[b.kind];

  const what: RungWhat = h?.what ?? (/3rds|3/.test(lvl.title.en) ? 'thirds' : /7th/.test(lvl.title.en) ? 'sevenths' : 'other');

  const st: StageDef[] = [];

  if (inst === 'guitar' && h) {

    st.push({ code: 'B-1', specs: [s({ octaves: 1 })], kind: 'coord', name: T('1 oct', 'אוק׳'), long: T('one octave', 'אוקטבה אחת'), brief: T(`${h.name.en}, broken in position, one octave.`, `${h.name.he}, שבורות במצב, אוקטבה אחת.`), say: ['oct1'] });

    st.push({ code: 'B-3', specs: [s({})], kind: 'coord', name: T('2 oct', '2 אוק׳'), long: T('two octaves', 'שתי אוקטבות'), brief: T(`${h.name.en}, two octaves in position.`, `${h.name.he}, שתי אוקטבות במצב.`), say: ['oct2'] , from: { code: 'B-1', k: 0.9 } });

    if (b.kind === 'hl-3b' && fams.some((f) => f.id === 'g-harm' && f.levels.some((l) => l.specs.some((x) => x.kind === 'hl-3t'))))

      st.push({ code: 'B-5', specs: [s({ kind: 'hl-3t' })], kind: 'coord', name: T('Double stops', 'כפולים'), long: T('double stops', 'צלילים כפולים'), brief: T('Thirds as double stops.', 'טרצות כצלילים כפולים.'), say: ['doubleStops'] });

  } else st.push({ code: 'B-3', specs: [s({})], kind: 'coord', name: T('In position', 'במצב'), long: T('in position', 'במצב'), brief: T(`${lvl.title.en}.`, `${lvl.title.he}.`), say: ['position'] });

  st.push({ code: 'B-6', specs: [s({})], kind: 'speed', name: T('Speed', 'מהירות'), long: T('the speed', 'המהירות'), brief: T('The speed: the tempo climbs.', 'המהירות: הטמפו עולה.'), say: ['speed'], target: speedNps(tier, inst) });

  return { rung: lvl.id.replace(/^key-\d+-/, ''), title: lvl.title, what, stages: st, sub: true };

}



// ───────────────────────────── the session's layout (§5) ─────────────────────────────



/** Visit shares of the session (minutes): the scale, the harmonised rung, each sub-area's candidate, the closing. */

export const SHARE = { scale: 0.35, harm: 0.27, other: 0.12, closing: 0.1 } as const;

/** The closing visit's most minutes (§5.4). */

export const CLOSING_MIN = 3;



const levelOf = (root: number, rung: Rung, d: StageDef, visit: number, tier: number, share: number, closing = false, area?: string): LevelDef => ({

  id: `key-${root}-${rung.rung}~${d.code}${closing ? '~closing' : ''}`,

  level: 0,

  title: rung.title,

  specs: d.specs,

  keys: [((root % 12) + 12) % 12],

  stage: { rung: rung.rung, title: rung.title, what: rung.what, visit, code: d.code, kind: d.kind, name: d.name, long: d.long, brief: d.brief, say: d.say, tier, share, sub: rung.sub, ...(d.after ? { after: d.after } : {}), ...(d.from ? { from: d.from } : {}), ...(d.target ? { target: r2(d.target) } : {}), ...(d.probe && !closing ? { probe: d.probe } : {}), ...(closing ? { closing: true } : {}), ...(area ? { area } : {}) },

});



/** A rung without stages (licks, fingers, cadences …): one visit, one climb to its own target. */

function runLevel(l: LevelDef, visit: number, tier: number, share: number, minor = false, area?: string): LevelDef {

  const what: RungWhat = 'other';

  // one key, one mode: "…, each hand: major, harmonic minor" loses the other mode's name

  const cut = (x: string, maj: RegExp, min: RegExp) => x.replace(minor ? min : maj, '').replace(/[,:]\s*$/, '');

  const title = { en: cut(l.title.en, /:\s*major(,\s*harmonic minor)?$/, /:\s*(major,\s*)?harmonic minor$/), he: cut(l.title.he, /:\s*מז׳ור(,\s*מינור הרמוני)?$/, /:\s*(מז׳ור,\s*)?מינור הרמוני$/) };

  return { ...l, title, stage: { rung: l.id.replace(/^key-\d+-/, ''), title, what, visit, code: 'run', kind: 'speed', name: T('Speed', 'מהירות'), long: T('the speed', 'המהירות'), brief: T(`${title.en}.`, `${title.he}.`), say: [], tier, share, sub: false, ...(area ? { area } : {}) } };

}



/** A level's item ids in its key (every spec). */

const itemIdsOf = (l: LevelDef): string[] => l.specs.flatMap((_, k) => specDrills(l, k, 'fifths-up').map((d) => d.itemId));



/** The old rotation's day order (SPEC-SCALE-SWITCHING §6.1), now the key round slot's tie-break between never-played blocks. */

const ROT_DAY = ['C', 'D', 'E'];

/** The local day's number (days since 1970 by the local calendar date). */

const dayIndex = (now: number | string): number => {

  const d = new Date(typeof now === 'number' ? now : Date.parse(now));

  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);

};



/**

 * The key session as a coach ladder of stages (SPEC-KEY-SESSION-2 §5; SPEC-PRACTICE-BY-SUBAREA §3, chunk B3): visit 0

 * the scale's stages (the Scales visit), visit 1 the next harmonised rung (3rds → triads → 7ths, the first with a stage

 * still open in this key), visit 2 the key round's slot (the owed sub-area played longest ago in this key), the other

 * harmonised rungs, then the rest of the candidates — ONE per sub-area open at the learner's level in it (keyLadderPicks:

 * no block quotas) — and last the closing visit, the scale's speed stage. Every visit

 * names its sub-area (`stage.area`); a key-based sub-area not yet visited in this key's round is `roundDue` (the coach's

 * set adds the coverage term, keyCoach keySelect). The family carries the round (`keyRound`): the caller stores its

 * start when a new round begins. Falls back to null (no group / no scale).

 */

export function keySessionLadder(fams: FamilyDef[], root: number, group: FacetGroup, tier: number, items: Record<string, ItemState> = {}, opts: KeyLadderOpts = {}): FamilyDef | null {

  const p = keyLadderPicks(fams, root, group, tier, items, opts);

  if (!p) return null;

  const inst = opts.instrument ?? 'piano';

  const minor = group === 'minor';

  const t = Math.max(0, tier);

  const now = opts.now ?? Date.now();

  const scaleArea = inst === 'piano' ? 'scales' : 'blk:A';

  // the stage strip's tier: the Scales gate on the piano (the scale's speed stage is the learner's level in scales)

  const st = inst === 'piano' ? gateOf(opts.gates, 'scales', t) : t;

  const levels: LevelDef[] = [];

  let visit = 0;

  const push = (rung: Rung, share: number, area: string) => {

    for (const d of rung.stages) levels.push(levelOf(root, rung, d, visit, st, share, false, area));

    visit++;

  };

  // 0: the scale

  const scale = inst === 'piano' ? pianoScale(root, minor, st) : frettedScale(inst, fams, root, minor, st);

  if (scale) push(scale, SHARE.scale, scaleArea);

  else if (p.warm) levels.push(runLevel(p.warm, visit++, st, SHARE.scale, minor, scaleArea));

  const used = new Set<string>();

  // 1: the next harmonised rung (the spine, in teaching order): the first with a stage open in this key

  const spine = p.chosenR.filter((x) => x.rung.block === 'S' && !x.rung.mode);

  const harmOf = (lvl: LevelDef) => (inst === 'piano' ? pianoHarm(lvl, st) : frettedHarm(inst, lvl, fams, st));

  const staged = spine.map((x) => ({ x, r: harmOf(x.lvl) })).filter((y): y is { x: (typeof spine)[number]; r: Rung } => !!y.r);

  const open = staged.find(({ r }) => r.stages.some((d) => !stageKnown(levelOf(root, r, d, 0, st, 0), items)));

  const next = open ?? staged[0];

  // the sub-area candidates (B3 §3.3): one per sub-area — not the spine, not contrary motion (A-5 now), not the forms the

  // B stages already play (U6: 3rds together, block triads, block 7ths in one hand = B-5)

  const covered = (l: LevelDef) => l.specs.every((sp) => sp.family === 'k-sharm' && (sp.kind === 'hl-3t' || sp.kind === 'hl-tb' || (sp.kind === 'hl-7b' && sp.hands === 'R')));

  // B3b: the by-ear call in the key is the fresh slot's (one owner, nothing counts twice; keyIndex isEarCallRung); hear-and-continue stays a rung

  const others = p.chosenR.filter((x) => !(x.rung.block === 'S' || (x.rung.block === 'A' && x.rung.id === 'scales-4' && !x.rung.tag) || (!x.rung.mode && covered(x.lvl)) || isEarCallRung(x.rung)));

  // §3.4 the key round: the open key-based sub-areas of this key (every gated rung's items, and the session's spine

  // stages' items), which of them this round has visited; the ones still waiting carry the coverage term

  const ids = new Map<string, Set<string>>();

  const addIds = (sub: string | undefined, xs: string[]) => {

    if (!sub || !isKeyBasedSub(sub)) return;

    const s = ids.get(sub) ?? ids.set(sub, new Set()).get(sub)!;

    for (const x of xs) s.add(x);

  };

  // (SPEC-PRACTICE-BY-SUBAREA §10.2: every key-based sub-area is owed, melody with chords and the key-session sub-rungs

  // too — the coach's round quota and short visits serve the larger round: keyCoach keySelect, practice/keyRound.ts)

  for (const x of p.all) addIds(x.sub, itemIdsOf(x.lvl));

  for (const y of staged) for (const d of y.r.stages) addIds(y.x.sub, itemIdsOf(levelOf(root, y.r, d, 0, st, 0)));

  for (const x of others) addIds(x.sub, itemIdsOf(runLevel(x.lvl, 0, t, 0, minor, x.sub)));
  // (a sub-area the session cannot visit is not owed: its only rungs the harmonised spine with every stage known in this
  // key — the coach plays a staged rung only while a stage is open — so the round never waits on it; §10.2)
  const reach = new Set<string>([scaleArea, ...others.map((x) => x.sub)]);
  for (const y of staged) if (y.r.stages.some((d) => !stageKnown(levelOf(root, y.r, d, 0, st, 0), items))) reach.add(y.x.sub);
  // build item 6: the closer's items fill its sub-area's visit (the closer is the session's lines visit, §3.4); an
  // instrument with no Improvisation · lines rungs or no improvisation stage family has no closer (closerLevels: none)
  const cl = p.all.some((x) => x.sub === 'lines') ? closerLevels(fams, root, minor, t, items, opts, others) : null;
  const closers = cl?.levels ?? [];
  if (cl) addIds('lines', cl.ids);
  if (closers.length) reach.add('lines');
  for (const k of [...ids.keys()]) if (!reach.has(k)) ids.delete(k);
  const round = keyRoundState(opts.keyRound, roundKeyOf(inst, root, group), [...ids].map(([sub, s]) => ({ sub, itemIds: [...s] })), items, typeof now === 'number' ? now : Date.parse(now));

  // the round's slot (it folds in the day rotation and its stamps, SPEC-SCALE-SWITCHING §6.1): right after the next

  // harmonised rung, the sub-area this round still owes that was played longest ago in this key (never played = oldest);

  // ties in the rotation's old day order (C / D / E by the day number, then K, then the rest in teaching order), so the

  // stamps are the round's own takes now. The rest follow the other harmonised rungs.

  const lastIn = (x: (typeof others)[number]) => Math.max(-Infinity, ...itemIdsOf((x.base ?? x).lvl).map((id) => (items[id]?.last ? Date.parse(items[id].last!) : -Infinity)));

  const d0 = dayIndex(now) % ROT_DAY.length;

  const rotOrder = [...ROT_DAY.map((_, k) => ROT_DAY[(d0 + k) % ROT_DAY.length]), 'K'];

  const rotRank = (x: (typeof others)[number]) => (rotOrder.includes((x.base ?? x).rung.block) ? rotOrder.indexOf((x.base ?? x).rung.block) : rotOrder.length);

  const owed = others.filter((x) => round.due.includes(x.sub));

  const slot = [...owed].sort((x, y) => lastIn(x) - lastIn(y) || rotRank(x) - rotRank(y))[0];

  const pushOther = (x: (typeof others)[number]) => levels.push(runLevel(x.lvl, visit++, t, SHARE.other, minor, x.sub));

  if (next) {

    push(next.r, SHARE.harm, next.x.sub);

    used.add(next.x.lvl.id);

  }

  if (slot) pushOther(slot);

  // B1: a session longer than its plan goes on with the next harmonised rungs (triads after 3rds …)

  for (const y of staged) {

    if (used.has(y.x.lvl.id)) continue;

    push(y.r, SHARE.harm, y.x.sub);

    used.add(y.x.lvl.id);

  }

  for (const x of others) if (x !== slot && !used.has(x.lvl.id)) pushOther(x);

  // B1: a session longer than one visit per sub-area goes on with each sub-area's next candidate

  const moreV = new Set<number>();

  for (const x of p.more)

    if (others.some((o) => o.sub === x.sub) && !covered(x.lvl) && !(x.rung.block === 'A' && x.rung.id === 'scales-4' && !x.rung.tag) && !isEarCallRung(x.rung)) {

      moreV.add(visit);

      pushOther(x);

    }

  // B3b (§3.5): the fresh item — reading, play back or transposition in the key (the piano; the coach plays it once,

  // after the set, in a session of 20 minutes or more)

  const fresh = inst === 'piano' ? freshPick({ root, minor, tier: t, gates: opts.gates, items }) : null;

  if (fresh) {

    const fl = runLevel(fresh.level, visit++, t, SHARE.other, minor, fresh.sub);

    levels.push({ ...fl, stage: { ...fl.stage!, fresh: fresh.kind } });

  }

  // build item 6 (AUDIT-IMPROV-FINAL §5, §3.6): the improvisation closer — the plain one (the lowest given stage of the
  // Lines level not passed in this key; every third the level's unseen stage) and, when the session may have a
  // vocabulary slot, the lick bridge; the coach plays one of them last before the closing (sessions of 20 minutes or more)
  for (const c of closers) levels.push({ ...c, stage: { ...c.stage!, visit: visit++ } });
  // last: the closing visit (U1) — the scale's speed stage (resumed where it stopped, or a short review at the target),

  // or 3–4 octaves once the speed stage has passed

  if (scale) {

    const cl = scale.stages.filter((d) => d.code === 'A-6' || d.code === 'G-S' || d.code === 'A-7');

    for (const d of cl) levels.push(levelOf(root, scale, d, visit, st, SHARE.closing, true, scaleArea));

    if (cl.length) visit++;

  }

  levels.forEach((l, k) => (l.level = k + 1));

  if (levels.length < 2) return null;

  // (a sub-area's second candidate is no coverage: never `roundDue`)

  for (const l of levels) if (l.stage?.area && round.due.includes(l.stage.area) && !l.stage.closing && !moreV.has(l.stage.visit)) l.stage = { ...l.stage, roundDue: true };
  const unlocks = new Set(p.chosenR.filter((x) => x.unlock).map((x) => x.lvl.id));
  if (unlocks.size) for (const l of levels) if (unlocks.has(l.id)) l.stage = { ...l.stage!, unlock: true };
  // §6.6: an unconfirmed rung's visits carry its confirmation weight (the set's cap: select.ts confirmCarriers)
  if (opts.unconfirmed?.size) for (const l of levels) if (l.stage && !l.stage.closing && !l.stage.fresh && !l.stage.closer && opts.unconfirmed.has(l.stage.rung)) l.stage = { ...l.stage, confirm: opts.unconfirmed.get(l.stage.rung)! };
  // BYKEY-AUDIT P2/P3: each sub-area's standing over all its gated rungs, for the coach's balance terms
  let keySessions: number[] | undefined;
  if (scaleArea === 'scales') {
    // (the piano's area map: scaleArea is 'scales' there, the fretted blocks' 'blk:A' elsewhere)
    const stat = subStanding(p.all, items, cl?.ids ?? []);
    keySessions = sessionStartsOf([...stat.values()].flatMap((s) => s.times));
    for (const l of levels) {
      const s = l.stage?.area ? stat.get(l.stage.area) : undefined;
      if (s && !l.stage!.fresh) l.stage = { ...l.stage!, ...(s.last !== undefined ? { last: s.last } : {}), across: s.across };
    }
    // the level-gap term (owner 2026-12-17 late): each visit carries its sub-area's share (the set caps it)
    const gaps = subGapShares(opts.gates);
    for (const l of levels) {
      const g = l.stage?.area && !l.stage.fresh && !l.stage.closer && !l.stage.closing ? gaps[l.stage.area as PianoSubId] : undefined;
      if (g) l.stage = { ...l.stage!, levelGap: g };
    }
  }

  return { id: 'scales' as FamilyDef['id'], title: { en: 'Practice in the key', he: 'תרגול בסולם' }, levels, keyRound: round, ...(keySessions ? { keySessions } : {}), ...(opts.keyLead?.[round.key] ? { lastLead: opts.keyLead[round.key] } : {}) };

}



/** English stage names start lower-case after "Improvise:" (not a name: Barry Harris, Bird, Latin, a numeral). */
const lowerFirst = (s: string): string => (/^(Barry|Bird|Latin)\b/.test(s) || !/^[A-Z][a-z]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

/**
 * Build item 6 (AUDIT-IMPROV-FINAL §5, SPEC-PRACTICE-BY-SUBAREA §3.6): the closer's levels in the key — the plain closer
 * (improv/closer.ts closerStage: the lowest given stage of the Lines level not passed in this key, the unseen stage every
 * third closer) and, when the session has a vocabulary candidate, the lick bridge (the same stage, its brief naming the
 * session's lick). Each a one-climb visit (runLevel) in Improvisation · lines. `ids`: every lines stage of the gate
 * window in this key — the round's lines visit counts on any of them (the frontier rotates, the closer moves on).
 */
function closerLevels(fams: FamilyDef[], root: number, minor: boolean, t: number, items: Record<string, ItemState>, opts: KeyLadderOpts, others: { sub: string; lvl: LevelDef }[]): { levels: LevelDef[]; ids: string[] } {
  const linesLevel = gateOf(opts.gates, 'lines', t);
  const passed = (i: number): boolean => {
    const l = stageKeyLevel(fams, i, root, minor);
    return !!l && rungNeed(l, items).s === 2;
  };
  const n = opts.closerN ?? 0;
  const out: LevelDef[] = [];
  const mk = (i: number, kind: CloserKind, lick?: T2): LevelDef | null => {
    const l = stageKeyLevel(fams, i, root, minor);
    if (!l) return null;
    const name = STAGES[i].name;
    const title: T2 = lick ? { en: `Improvise: ${lowerFirst(name.en)}, use today's lick`, he: `לאלתר: ${name.he}, עם הליק של היום` } : { en: `Improvise: ${lowerFirst(name.en)}`, he: `לאלתר: ${name.he}` };
    const fresh: T2 = kind === 'unseen' ? T(' A new chart each take.', ' מהלך חדש בכל ניסיון.') : T('', '');
    const use: T2 = lick ? T(` Use the lick you played today: ${lick.en}.`, ` להשתמש בליק שניגנתם היום: ${lick.he}.`) : T('', '');
    const r = runLevel({ ...l, title }, 0, t, SHARE.other, minor, 'lines');
    return { ...r, stage: { ...r.stage!, brief: { en: `To close, improvise: ${lowerFirst(name.en)}.${fresh.en}${use.en}`, he: `לסיום, לאלתר: ${name.he}.${fresh.he}${use.he}` }, closer: kind } };
  };
  const plain = closerStage({ linesLevel, minor, passed, n });
  const pl = plain ? mk(plain.i, plain.kind) : null;
  if (pl) out.push(pl);
  const vocab = others.find((x) => x.sub === 'vocabulary');
  if (vocab && plain && plain.kind === 'given') {
    const ll = mk(plain.i, 'lick', vocab.lvl.title);
    if (ll) out.push(ll);
  }
  const w = subWindow('lines', linesLevel, opts.tracks?.tracks);
  const ids: string[] = [];
  if (w)
    STAGES.forEach((st, i) => {
      if (st.sub !== 'lines' || st.level < w.lo || st.level > w.hi) return;
      const l = stageKeyLevel(fams, i, root, minor);
      if (l) ids.push(...itemIdsOf(l));
    });
  for (const l of out) ids.push(...itemIdsOf(l));
  return { levels: out, ids };
}

/** A sub-area's standing: its latest take in this key over every gated rung (`last`, absent = never played here) and its
 *  takes in all 12 keys (`across`), by the items' ids (the key is the id's third part). */
function subStanding(all: readonly { sub: string; lvl: LevelDef }[], items: Record<string, ItemState>, linesIds: readonly string[] = []): Map<string, { last?: number; across: number; times: number[] }> {
  const out = new Map<string, { last?: number; across: number; times: number[] }>();
  const seen = new Set<string>();
  const keyed = (id: string, k: number): string => {
    const p = id.split(':');
    if (p.length < 4 || !/^\d+$/.test(p[2])) return id;
    p[2] = String(k);
    return p.join(':');
  };
  for (const x of all) {
    const s = out.get(x.sub) ?? out.set(x.sub, { across: 0, times: [] }).get(x.sub)!;
    for (const id of itemIdsOf(x.lvl)) {
      if (seen.has(`${x.sub}|${id}`)) continue;
      seen.add(`${x.sub}|${id}`);
      for (const t of takeTimes(items[id])) {
        s.last = Math.max(s.last ?? -Infinity, t);
        s.times.push(t);
      }
      for (let k = 0; k < 12; k++) s.across += items[keyed(id, k)]?.takes ?? 0;
    }
  }
  // (the closer's lines stages count as the sub-area's takes too: the closer is its visit, whichever stage it played)
  if (linesIds.length) {
    const s = out.get('lines') ?? out.set('lines', { across: 0, times: [] }).get('lines')!;
    for (const id of linesIds) {
      if (seen.has(`lines|${id}`)) continue;
      seen.add(`lines|${id}`);
      for (const t of takeTimes(items[id])) {
        s.last = Math.max(s.last ?? -Infinity, t);
        s.times.push(t);
      }
      for (let k = 0; k < 12; k++) s.across += items[keyed(id, k)]?.takes ?? 0;
    }
  }
  return out;
}

/** The family is a key session of stages (the coach walks it with keyCoach.ts). */

export const isStaged = (fam: Pick<FamilyDef, 'levels'>): boolean => fam.levels.length > 0 && fam.levels.every((l) => !!l.stage);



/** The spec of a stage's item, with its key (tests and the trace). */

export const stageSpec = (l: LevelDef, k = 0): DrillSpec => ({ ...(l.specs[k] as SpecTemplate), key: levelKeys(l, 'fifths-up')[0] }) as DrillSpec;

