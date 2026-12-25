// Per-key state, key coverage for readiness, the promotion round's keys and the key lines (docs/SPEC-PRACTICE-BY-SUBAREA
// v2 §4.3–§4.6, chunk B7a; owner 2026-12-12 Q9, Q10, Q13). One module for every screen and for the one readiness path
// (progressView `instrumentRows` / `readingRow` call `keyGatedReady`; nothing else decides key coverage). Pure.
//
// Evidence is the area rank's own sticky pass records (`AxisPass`: exercise, content tier, key, time; cross-key retention
// and the margin are already inside them, ladder.ts `itemPass`), so a key counts the same from By key, By topic, the
// workout and the level test. A record is a pass of the sub-area in key K at level L when its exercise sits in the
// sub-area (STEP_SUB; a rung `<levelId>#r<t>` reads its level), its tier is ≥ L, its key is K and its exercise has K's
// mode (a step with major and minor items counts for both: the record keeps the pitch class only). Transfer records
// and records that do not count for rank never cover a key.
//
//   • `requiredKeys(sub, L)`: the keys of K_sub(L) that the sub-area's level-L content offers (a step offers its own key
//     list; a fixed-key tune offers its key). No level-L content = nothing required (SPEC Q15).
//   • `keyCoverage(area, L, passes)` (Q13): for every key-based sub-area of the area that gates at L and has content at L
//     (requiredKeys non-empty; SPEC Q15's empty cells offer none), one pass in every required key. D1 (owner 2026-12-15,
//     SPEC-REHARM v2 §3.1 / G-R14): a gating sub-area with NO pass at L blocks too — the old "takes part" exemption let an
//     area turn ready without one of its sub-areas; it is gone for every area. Adds a coverage condition only: no
//     threshold, check count or pass constant.
//     G-R19 (SPEC-REHARM v2 §11.2): a sub-area the learner's input cannot measure (Reharm on a microphone) is not required.
//   • `keyGatedReady(...)`: the ready tier capped to the highest tier whose coverage holds, and readyAt(t) moved to the
//     time the last required key was covered (the round still has to come, cold and random: owner 2026-12-20).
//   • `keyState(sub, key, learner, L)`: req-passed / req-not-yet / req-fading / opt-passed / opt-not-yet (§4.4).
//     Fading = passed, and its review is due (the existing FSRS review over the SESSIONS that held a pass of the key,
//     one "good" review per session; the forgetting interval itself is calendar time, the owner's forgetting
//     exception) or its last cold take (the first take of a session) was not clean.
//   • `roundKeys(...)` (§4.3, Q9): 2 keys when the set has ≤ 3, else 3, from the COVERED keys, stalest first;
//     `spreadKeys(n, keys)` spreads them over the round's unchanged item count; `roundKeyOk` is the round's filter.
//   • `keysLeftLine(...)`, `alreadyDoneNext(...)`: the display data for "what's left" and "already done for Level N+1"
//     (§4.5–§4.6). Only passes of level-(N+1) items count toward the second.
//
// Per hand (owner 2026-12-12, REQUIRED): a pass counts for the hand that played it (practice/passHand.ts: the record's
// `hand`, else the item / the step's declared hands / the instruction, else together). A key of a sub-area NEEDS EACH
// HAND when a step of the level's content that offers the key has items for the right and the left hand on their own
// (scales "each hand"); such a key is covered once both hands are (a hands-together pass covers each hand). Other keys
// read any hand, as before. `keyHandsLeft` / `keyMissingHand` name the hand a key still misses (gap line, bar cells).

import { familyById, levelKeys } from '../drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId } from '../drills/types';
import { contentTier } from '../contentTier';
import { rungTiersOf } from '../techniqueAreas';
import { fsrsDue, fsrsInit, fsrsReview } from '../fsrs';
import { localDayOf } from '../localDay';
import { COLD_GAP_MS } from '../measure/sessionsAdapter';
import type { AxisRankCore } from '../axisRank';
import { courseOfSub, familySubs, firstLevelOf, isSole, STEP_SUB, SUB_AREA, SUB_COURSE, subAreasOf, subOf, trackIdOf, type SubId, type TrackLike } from '../subAreas';
import { itemInTrack, stepInTracks } from '../tracks';
import { areasOf } from '../areaMap';
import type { CourseId } from '../courses';
import { stepsOfSub } from '../subAreaLevels';
import { D4_EAR_FAMILIES, READ_FAMILIES } from '../drills/channel';
import { FORM_NEW_AT, keyId, keySet, keyRefs, roundKeyCount, type FormId, type KeyRef } from './keySets';
import { declaredHands, handCovers, passHands, type OneHand, type PassHand } from './passHand';

/** A pass record as the rank keeps it (`AxisPass` fits). */
export interface PassLike {
  exerciseId: string;
  tier: number;
  key: number | null;
  at: number;
  transfer?: true;
  countsForRank?: boolean;
  fullClick?: boolean;
  /** The hand that played it (absent on older records: passHand.ts `passHands`). */
  hand?: PassHand;
}

/** One played cell (an item's exercise in a key) for the review state: its passing takes and its cold takes. */
export interface KeyEvidence {
  exerciseId: string;
  tier: number;
  key: number;
  /** Times (ms) of the takes that passed at the target. */
  passAts: readonly number[];
  /** The cold takes (first take of a session), oldest first. */
  cold: readonly { at: number; clean: boolean }[];
}

export interface KeyLearner {
  passes: readonly PassLike[];
  evidence?: readonly KeyEvidence[];
  now: number;
  /** G-R19: the learner plays by microphone only (a sub-area it cannot measure is never required nor listed as left). */
  micOnly?: boolean;
  /** SPEC-TRACKS T2: the track the keys are read for (its required keys; `passes` already hold only its records). */
  track?: TrackLike;
  /** The course the records are of (absent: the sub-area screens' course, subAreas.ts SUB_COURSE). */
  course?: CourseId;
}

export type KeyState = 'req-passed' | 'req-not-yet' | 'req-fading' | 'opt-passed' | 'opt-not-yet';

/** Record prefixes of the fresh areas (By ear `ear:`, Sight-reading `read:`): the step id follows. */
const stripPrefix = (id: string): string => (id.startsWith('ear:') ? id.slice(4) : id.startsWith('read:') ? id.slice(5) : id);
const mod12 = (k: number): number => ((k % 12) + 12) % 12;

// ------------------------------------------------------------------------------------------------ steps

export interface StepInfo {
  /** The step (level id) whose items carry it (a rung: its level). */
  id: string;
  /** In `contentAt`: the exercise id at that level (the step, or its rung `<levelId>#r<t>`). */
  ex?: string;
  sub: SubId;
  tier: number;
  forms: FormId[];
  keys: number[];
  newAt?: 6 | 7 | 8;
  /** The step has items for each hand on its own (right and left): its keys need both hands (per-hand tracking). */
  eachHand?: true;
}
const STEP_INFO = new Map<string, StepInfo | null>();
const levelDefOf = (levelId: string) => familyById(levelId.replace(/-\d+$/, '') as FamilyId)?.levels.find((l) => l.id === levelId);

/** A step's (or rung's) sub-area, level, forms and offered keys; null when it is no piano drill step with a level. */
export function stepInfo(exerciseId: string): StepInfo | null {
  const id = stripPrefix(exerciseId);
  if (STEP_INFO.has(id)) return STEP_INFO.get(id)!;
  const r = id.indexOf('#r');
  const base = r < 0 ? id : id.slice(0, r);
  const sub = STEP_SUB[base];
  const lv = sub ? levelDefOf(base) : undefined;
  const home = contentTier(base);
  let out: StepInfo | null = null;
  if (sub && lv && home !== null) {
    const tier = r < 0 ? home : Number(id.slice(r + 2));
    const specs = lv.specs as { minor?: boolean }[];
    const minors = specs.filter((s) => s.minor).length;
    const forms: FormId[] = lv.keys === 'minor' || (specs.length > 0 && minors === specs.length) ? ['minor'] : minors > 0 ? ['major', 'minor'] : ['major'];
    const keys = [...new Set(levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder).map(mod12))];
    const dh = declaredHands(base);
    const eachHand = !!dh && dh.via === 'exercise' && dh.hands.includes('R') && dh.hands.includes('L');
    out = { id: base, sub, tier, forms, keys, ...(FORM_NEW_AT[base] ? { newAt: FORM_NEW_AT[base] } : {}), ...(eachHand ? { eachHand: true as const } : {}) };
  }
  STEP_INFO.set(id, out);
  return out;
}

/** The sub-area's content at exactly level L: its steps and the rungs of its steps (Technique) at tier L. With a track
 *  (SPEC-TRACKS §3), only the items that count in it (tracks.ts itemInTrack: a V cell's own tags and `shared`); for a
 *  learner's only track (subAreas.ts SoleTrack), only the steps they are offered (tracks.ts stepInTracks). */
const CONTENT = new Map<string, StepInfo[]>();
export function contentAt(sub: SubId, level: number, track?: TrackLike): StepInfo[] {
  const tag = `${sub}@${level}@${track ?? ''}`;
  let xs = CONTENT.get(tag);
  if (!xs) {
    xs = [];
    for (const id of stepsOfSub(sub)) {
      const s = stepInfo(id);
      if (!s) continue;
      if (s.tier === level) xs.push({ ...s, ex: id });
      if (rungTiersOf(courseOfSub(sub)!, id, s.tier).includes(level)) xs.push({ ...s, ex: `${id}#r${level}`, tier: level, newAt: undefined });
    }
    const t = trackIdOf(track);
    if (t) xs = xs.filter((s) => itemInTrack(s.ex!, t) && (!isSole(track) || stepInTracks(s.id, [t])));
    CONTENT.set(tag, xs);
  }
  return xs;
}

/** The keys of K_sub(L) that the sub-area's level-L content offers (SPEC §4.2 per form; Q15: no content = none). */
const REQUIRED = new Map<string, KeyRef[]>();
export function requiredKeys(sub: SubId, level: number, track?: TrackLike): KeyRef[] {
  const tag = `${sub}@${level}@${track ?? ''}`;
  let r = REQUIRED.get(tag);
  if (!r) REQUIRED.set(tag, (r = requiredKeysOf(sub, level, track)));
  return r;
}
function requiredKeysOf(sub: SubId, level: number, track?: TrackLike): KeyRef[] {
  const out = new Map<string, KeyRef>();
  // B3b: a fresh sub-area (reading, by ear) requires only keys its MEASURED content offers — the steps whose takes can be
  // fresh attempts (readingRow's families); a key no measured step offers is never required (Q15: no content = none)
  const feed = SUB_AREA[sub].fresh ? (SUB_AREA[sub].area === 'reading' ? READ_FAMILIES : D4_EAR_FAMILIES) : null;
  for (const s of contentAt(sub, level, track))
    for (const f of feed && !feed.has(s.id.replace(/-\d+$/, '')) ? [] : s.forms) {
      const set = new Set(keySet(sub, level, f, s.newAt === level ? s.newAt : undefined));
      for (const pc of s.keys) if (set.has(pc)) out.set(keyId({ pc, minor: f === 'minor' }), { pc, minor: f === 'minor' });
    }
  // in the set's order (majors then minors, ABRSM order)
  return keyRefs(sub, level).filter((k) => out.has(keyId(k)));
}

/** Per-hand tracking: the hands a key needs on their own at level L — ['L', 'R'] when a step of the level's content that
 *  offers the key (in its form) has items for each hand, else [] (any hand's pass covers the key). */
const NEEDS = new Map<string, readonly OneHand[]>();
const NO_HANDS: readonly OneHand[] = [];
const EACH: readonly OneHand[] = ['L', 'R'];
export function keyNeedsHands(sub: SubId, key: KeyRef, level: number, track?: TrackLike): readonly OneHand[] {
  const tag = `${sub}@${level}@${keyId(key)}@${track ?? ''}`;
  let r = NEEDS.get(tag);
  if (!r) {
    const f: FormId = key.minor ? 'minor' : 'major';
    const pc = mod12(key.pc);
    r = contentAt(sub, level, track).some((s) => s.eachHand && s.forms.includes(f) && s.keys.includes(pc) && keySet(sub, level, f, s.newAt === level ? s.newAt : undefined).includes(pc)) ? EACH : NO_HANDS;
    NEEDS.set(tag, r);
  }
  return r;
}

// ------------------------------------------------------------------------------------------------ passes

const counts = (p: PassLike): boolean => !p.transfer && p.countsForRank !== false && p.fullClick !== false && p.key !== null;

/** A counted record resolved once: its sub-area, pitch class and the modes its step has. */
interface Rec {
  tier: number;
  pc: number;
  major: boolean;
  minor: boolean;
  at: number;
  /** The hands it counts for (passHand.ts). */
  hands: readonly PassHand[];
}
/** The counted records by sub-area, built once per records array (the rows call the gate many times per view). */
const BY_SUB = new WeakMap<readonly PassLike[], Map<SubId, Rec[]>>();
function recsOf(passes: readonly PassLike[], sub: SubId): Rec[] {
  let m = BY_SUB.get(passes);
  if (!m) {
    m = new Map();
    for (const p of passes) {
      if (!counts(p)) continue;
      const s = stepInfo(p.exerciseId);
      const sb = s?.sub ?? subOf(stripPrefix(p.exerciseId));
      if (!sb) continue;
      // a record whose step is unknown here counts by sub-area only (both modes)
      const r: Rec = { tier: p.tier, pc: mod12(p.key!), major: s ? s.forms.includes('major') : true, minor: s ? s.forms.includes('minor') : true, at: p.at, hands: passHands(p).hands };
      (m.get(sb) ?? m.set(sb, []).get(sb)!).push(r);
    }
    BY_SUB.set(passes, m);
  }
  return m.get(sub) ?? [];
}
const recCovers = (r: Rec, key: KeyRef, level: number): boolean => r.tier >= level && r.pc === mod12(key.pc) && (key.minor ? r.minor : r.major);

const recHas = (r: Rec, need: OneHand): boolean => r.hands.some((h) => handCovers(h, need));

/** The earliest record covering this key at level ≥ L for any hand and for each hand on its own (ms; null = not yet). */
function keyHandAts(sub: SubId, key: KeyRef, level: number, passes: readonly PassLike[]): { any: number | null; L: number | null; R: number | null } {
  const o: { any: number | null; L: number | null; R: number | null } = { any: null, L: null, R: null };
  for (const r of recsOf(passes, sub)) {
    if (!recCovers(r, key, level)) continue;
    if (o.any === null || r.at < o.any) o.any = r.at;
    for (const h of EACH) if (recHas(r, h) && (o[h] === null || r.at < o[h]!)) o[h] = r.at;
  }
  return o;
}

/** When the sub-area was passed in this key at level ≥ L (ms), or null: the earliest record, or — for a key that needs
 *  each hand (`keyNeedsHands`) — when its second hand was covered. */
export function keyPassedAt(sub: SubId, key: KeyRef, level: number, passes: readonly PassLike[], track?: TrackLike): number | null {
  const a = keyHandAts(sub, key, level, passes);
  const need = keyNeedsHands(sub, key, level, track);
  if (!need.length) return a.any;
  let at = 0;
  for (const h of need) {
    if (a[h] === null) return null;
    at = Math.max(at, a[h]!);
  }
  return at;
}

/**
 * The hands a key still misses at level L (per-hand tracking): [] when it is passed or needs no hand on its own; the one
 * hand still missing (`['L']`) when the other is covered; both when the key needs each hand and neither is covered yet.
 */
export function keyHandsLeft(sub: SubId, key: KeyRef, level: number, passes: readonly PassLike[], track?: TrackLike): OneHand[] {
  const need = keyNeedsHands(sub, key, level, track);
  if (!need.length) return [];
  const a = keyHandAts(sub, key, level, passes);
  return need.filter((h) => a[h] === null);
}

/** The one hand a key still misses (the other covered), or null: what the gap line and the bar's cell name. */
export function keyMissingHand(sub: SubId, key: KeyRef, level: number, passes: readonly PassLike[], track?: TrackLike): OneHand | null {
  const left = keyHandsLeft(sub, key, level, passes, track);
  return left.length === 1 ? left[0] : null;
}

/** The latest record in this key at level ≥ L (ms): the round's staleness (§4.3 `lastPass(key)`). */
function keyLastAt(sub: SubId, key: KeyRef, level: number, l: KeyLearner): number | null {
  let at: number | null = null;
  for (const r of recsOf(l.passes, sub)) if (recCovers(r, key, level) && (at === null || r.at > at)) at = r.at;
  for (const e of cellsOf(sub, key, level, l)) for (const x of e.passAts) if (at === null || x > at) at = x;
  return at;
}

/** G-R19 (SPEC-REHARM v2 §11.2): the sub-areas a microphone cannot measure (graded on MIDI only). One input-aware predicate
 *  inside the one gate, for every area: such a sub-area is "not measured" for a mic-only learner and never required. */
export const MIC_UNMEASURED: ReadonlySet<SubId> = new Set<SubId>(['reharm']);
export const subMeasurable = (sub: SubId, micOnly?: boolean): boolean => !(micOnly && MIC_UNMEASURED.has(sub));

/** The key-based sub-areas of an area that a promotion to L can need (gating, first level ≤ L). */
export const keySubsOf = (area: string, level: number, track?: TrackLike, course: CourseId = SUB_COURSE): SubId[] =>
  subAreasOf(course).filter((s) => s.area === area && s.keyKind === 'key' && (firstLevelOf(s.id, track) ?? 99) <= level).map((s) => s.id);

export interface SubCoverage {
  sub: SubId;
  required: KeyRef[];
  passed: KeyRef[];
  missing: KeyRef[];
  /** Per-hand tracking: the missing keys whose other hand is covered, by key id → the hand still missing. */
  hand?: Record<string, OneHand>;
  /** When the last required key was covered (ms); null while any is missing. */
  at: number | null;
}
export interface Coverage {
  ok: boolean;
  /** When coverage was complete (ms): the latest key cover over the sub-areas that need one; null when not ok or when no
   *  sub-area needs coverage. */
  at: number | null;
  subs: SubCoverage[];
}

/** Q13 + D1: one pass in every required key of every key-based gating sub-area of the area with content at L (that the
 *  learner's input can measure, G-R19). With a track (SPEC-TRACKS §3): that track's gating sub-areas and content; the
 *  caller passes the records that count in the track (progressView filters them once). */
export function keyCoverage(area: string, level: number, passes: readonly PassLike[], track?: TrackLike, o: { micOnly?: boolean; course?: CourseId } = {}): Coverage {
  const subs: SubCoverage[] = [];
  for (const sub of keySubsOf(area, level, track, o.course)) {
    if (!subMeasurable(sub, o.micOnly)) continue;
    const required = requiredKeys(sub, level, track);
    if (!required.length) continue;
    const passed: KeyRef[] = [];
    const missing: KeyRef[] = [];
    const hand: Record<string, OneHand> = {};
    let at = 0;
    for (const k of required) {
      const a = keyPassedAt(sub, k, level, passes, track);
      if (a === null) {
        missing.push(k);
        const h = keyMissingHand(sub, k, level, passes, track);
        if (h) hand[keyId(k)] = h;
      } else {
        passed.push(k);
        at = Math.max(at, a);
      }
    }
    subs.push({ sub, required, passed, missing, ...(Object.keys(hand).length ? { hand } : {}), at: missing.length ? null : at });
  }
  const ok = subs.every((s) => !s.missing.length);
  const at = ok && subs.length ? Math.max(...subs.map((s) => s.at!)) : null;
  return { ok, at, subs };
}

/** Is the course one whose areas have sub-area key sets: its area families have steps in STEP_SUB (the piano today; SPEC
 *  §9: the other courses when their sub-area tables exist). Data, never a course id check. */
const HAS_KEY_SETS = new Map<string, boolean>();
export function hasKeySets(course: CourseId): boolean {
  let v = HAS_KEY_SETS.get(course);
  if (v === undefined) {
    v = areasOf(course).some((a) => a.families.some((f) => familySubs(f).length > 0));
    HAS_KEY_SETS.set(course, v);
  }
  return v;
}

/**
 * The one readiness gate (Q13), used by every instrument area row: the tier test's ready tier capped to the highest tier
 * above the stored high-water whose key coverage holds, and readyAt(t) moved to when coverage completed. A capped core
 * shows the key bar ("keys left": missing 'key'). The stored high-water never falls.
 */
export function keyGatedReady(o: { course: CourseId; area: string; ready: AxisRankCore; hw: number | null; readyAt(t: number): number | null; passes: readonly PassLike[]; track?: TrackLike; micOnly?: boolean }): { ready: AxisRankCore; readyAt(t: number): number | null; blocked: Coverage | null } {
  if (!hasKeySets(o.course) || o.ready.rank === null) return { ready: o.ready, readyAt: o.readyAt, blocked: null };
  const memo = new Map<number, Coverage>();
  const cov = (t: number): Coverage => memo.get(t) ?? memo.set(t, keyCoverage(o.area, t, o.passes, o.track, { micOnly: o.micOnly, course: o.course })).get(t)!;
  const readyAt = (t: number): number | null => {
    const r = o.readyAt(t);
    if (r === null || (o.hw !== null && t <= o.hw)) return r;
    const c = cov(t);
    if (!c.ok) return null;
    return c.at === null ? r : Math.max(r, c.at);
  };
  const hw = o.hw ?? -1;
  let rank: number | null = o.ready.rank;
  while (rank !== null && rank > hw && !cov(rank).ok) rank = rank - 1 > hw ? rank - 1 : o.hw;
  if (rank === o.ready.rank) return { ready: o.ready, readyAt, blocked: null };
  // the next tier is one the loop found uncovered: the bar names its keys
  const next = rank === null ? 0 : rank + 1;
  const b = cov(next);
  const need = b.subs.reduce((s, x) => s + x.required.length, 0);
  const have = b.subs.reduce((s, x) => s + x.passed.length, 0);
  const into = need ? Math.min(0.9, (0.9 * have) / need) : 0;
  const bar = { next, have, need, into, drawn: have ? into : null, barHW: { next, into }, missing: ['key' as const] };
  const status = rank === null && o.ready.status === 'ranked' ? 'started' : o.ready.status;
  return { ready: { ...o.ready, status, rank, shownRank: rank, rankHW: o.hw ?? rank, bar }, readyAt, blocked: b };
}

// ------------------------------------------------------------------------------------------------ key state

const EV_BY_SUB = new WeakMap<readonly KeyEvidence[], Map<SubId, KeyEvidence[]>>();
function cellsOf(sub: SubId, key: KeyRef, level: number, l: KeyLearner): KeyEvidence[] {
  const ev = l.evidence;
  if (!ev?.length) return [];
  let m = EV_BY_SUB.get(ev);
  if (!m) {
    m = new Map();
    for (const e of ev) {
      const s = stepInfo(e.exerciseId);
      if (s) (m.get(s.sub) ?? m.set(s.sub, []).get(s.sub)!).push(e);
    }
    EV_BY_SUB.set(ev, m);
  }
  return (m.get(sub) ?? []).filter((e) => e.tier >= level && mod12(e.key) === mod12(key.pc) && stepInfo(e.exerciseId)!.forms.includes(key.minor ? 'minor' : 'major'));
}

/** The review state of a passed key: due (FSRS over the sessions that held a pass) or its last cold take failed. */
export function keyFading(sub: SubId, key: KeyRef, level: number, l: KeyLearner): boolean {
  const cells = cellsOf(sub, key, level, l);
  if (!cells.length) return false;
  const cold = cells.flatMap((c) => c.cold).sort((a, b) => a.at - b.at);
  if (cold.length && !cold[cold.length - 1].clean) return true;
  // one "good" review per session that held a passing take (sessions ≥ 2 h apart, not calendar days)
  const ats = cells.flatMap((c) => c.passAts).sort((a, b) => a - b);
  if (!ats.length) return false;
  const sessionStarts: number[] = [];
  for (let i = 0; i < ats.length; i++) if (i === 0 || ats[i] - ats[i - 1] >= COLD_GAP_MS) sessionStarts.push(ats[i]);
  let c = fsrsInit(3, localDayOf(sessionStarts[0]));
  for (const s of sessionStarts.slice(1)) c = fsrsReview(c, 3, localDayOf(s));
  return fsrsDue(c) <= localDayOf(l.now);
}

/**
 * §4.4 the state of one key of a sub-area for a learner working towards Level L (the level whose set is "required").
 * Required = the key is in K_sub(L) and L's content offers it (requiredKeys). Passed = a pass of the sub-area's level-L
 * (or higher) items in that key, any route. A key-free sub-area has no required keys.
 */
export function keyState(sub: SubId, key: KeyRef, learner: KeyLearner, level: number): KeyState {
  const req = requiredKeys(sub, level, learner.track).some((k) => keyId(k) === keyId(key));
  const passed = keyPassedAt(sub, key, level, learner.passes, learner.track) !== null;
  if (!req) return passed ? 'opt-passed' : 'opt-not-yet';
  if (!passed) return 'req-not-yet';
  return keyFading(sub, key, level, learner) ? 'req-fading' : 'req-passed';
}

/** All 24 keys of a sub-area with their states (the key grid's data, chunk B8), majors then minors, C upward. */
export function keyGrid(sub: SubId, learner: KeyLearner, level: number): { key: KeyRef; state: KeyState }[] {
  const out: { key: KeyRef; state: KeyState }[] = [];
  for (const minor of [false, true]) for (let pc = 0; pc < 12; pc++) out.push({ key: { pc, minor }, state: keyState(sub, { pc, minor }, learner, level) });
  return out;
}

/** The weakest required sub-area state of a key across sub-areas (the key page header, §4.4). */
const REQ = new Set<KeyState>(['req-passed', 'req-not-yet', 'req-fading']);
export function keyStateOver(subs: readonly SubId[], key: KeyRef, learner: KeyLearner, level: number): KeyState {
  const order: KeyState[] = ['req-not-yet', 'req-fading', 'req-passed', 'opt-passed', 'opt-not-yet'];
  const xs = subs.map((s) => keyState(s, key, learner, level));
  const req = xs.filter((x) => REQ.has(x));
  if (req.length) return order.find((o) => req.includes(o))!;
  return xs.includes('opt-passed') ? 'opt-passed' : 'opt-not-yet';
}

// ------------------------------------------------------------------------------------------------ the round's keys

/**
 * §4.3 / Q9 the round's keys for a sub-area at Level L: 2 when its required set has ≤ 3 keys, else 3, drawn from the
 * COVERED required keys, stalest first (oldest last pass). With `rand` (0 ≤ x < 1) they are drawn without replacement
 * with weight 1 + days since the last pass (a forgetting signal); without it, deterministically by staleness.
 */
export function roundKeys(sub: SubId, level: number, learner: KeyLearner, rand?: () => number): KeyRef[] {
  const req = requiredKeys(sub, level, learner.track);
  const n = roundKeyCount(req.length);
  const covered = req.map((k) => ({ k, last: keyLastAt(sub, k, level, learner) })).filter((x) => x.last !== null) as { k: KeyRef; last: number }[];
  covered.sort((a, b) => a.last - b.last || a.k.pc - b.k.pc || Number(a.k.minor) - Number(b.k.minor));
  if (!rand) return covered.slice(0, n).map((x) => x.k);
  const pool = covered.map((x) => ({ k: x.k, w: 1 + Math.max(0, (learner.now - x.last) / 86_400_000) }));
  const out: KeyRef[] = [];
  while (out.length < n && pool.length) {
    const sum = pool.reduce((s, x) => s + x.w, 0);
    let r = rand() * sum;
    let i = 0;
    while (i < pool.length - 1 && r >= pool[i].w) r -= pool[i++].w;
    out.push(pool.splice(i, 1)[0].k);
  }
  return out;
}

/** §4.3 the keys spread over the round's item count (unchanged): item i plays keys[i mod n]; no keys → nulls. */
export const spreadKeys = <K>(items: number, keys: readonly K[]): (K | null)[] => Array.from({ length: items }, (_, i) => (keys.length ? keys[i % keys.length] : null));

/**
 * §4.3 the round's filter on a take: a key-based sub-area's take counts toward the Level-L round only in a key of its
 * set for L (the step's form). A take whose sub-area is key-free or unknown, or with no key, is not filtered.
 */
export function roundKeyOk(exerciseId: string, level: number, key: number | null): boolean {
  if (key === null) return true;
  const s = stepInfo(exerciseId);
  if (!s || SUB_AREA[s.sub].keyKind !== 'key') return true;
  return s.forms.some((f) => keySet(s.sub, level, f, s.newAt === level ? s.newAt : undefined).includes(mod12(key)));
}

// ------------------------------------------------------------------------------------------------ the key lines

export interface KeysLeft {
  /** The level the lines are about (the learner's next level). */
  level: number;
  /** `hand`: the left keys whose other hand is covered, by key id → the hand still missing (per-hand tracking). */
  subs: { sub: SubId; left: KeyRef[]; fading: KeyRef[]; hand?: Record<string, OneHand> }[];
  /** Total required keys left and fading over the sub-areas. */
  left: number;
  fading: number;
}

/** §4.5 "Level N ready: 2 required keys left in scales (F♯, A♭), 1 fading in lines (E♭)" — the data, for the sub-areas
 *  of the area the readiness gate reads at N (D1: every gating sub-area with content at N). */
export function keysLeft(area: string, level: number, learner: KeyLearner, track?: TrackLike): KeysLeft {
  const cov = keyCoverage(area, level, learner.passes, track, { micOnly: learner.micOnly, course: learner.course });
  const subs = cov.subs
    .map((s) => ({ sub: s.sub, left: s.missing, fading: s.passed.filter((k) => keyFading(s.sub, k, level, learner)), ...(s.hand ? { hand: s.hand } : {}) }))
    .filter((s) => s.left.length || s.fading.length);
  return { level, subs, left: subs.reduce((n, s) => n + s.left.length, 0), fading: subs.reduce((n, s) => n + s.fading.length, 0) };
}

/** §4.5–§4.6 "Already done for Level N+1: E major, D♭ major": the keys of K_sub(N+1) with a pass of a level-(N+1) (or
 *  higher) item, per key-based sub-area of the area; `extra` = the key is not required for Level N. Level-N items never
 *  count here (their content differs). */
export function alreadyDoneNext(area: string, level: number, passes: readonly PassLike[], track?: TrackLike, course?: CourseId): { sub: SubId; keys: { key: KeyRef; extra: boolean }[] }[] {
  const next = level + 1;
  const out: { sub: SubId; keys: { key: KeyRef; extra: boolean }[] }[] = [];
  for (const sub of keySubsOf(area, next, track, course)) {
    const now = new Set(requiredKeys(sub, level, track).map(keyId));
    const keys = requiredKeys(sub, next, track)
      .filter((k) => keyPassedAt(sub, k, next, passes, track) !== null)
      .map((k) => ({ key: k, extra: !now.has(keyId(k)) }));
    if (keys.length) out.push({ sub, keys });
  }
  return out;
}
