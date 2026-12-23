// The shared achievement memory (owner 2026-12-05, "one engine, two axes"): what the learner has achieved on an exercise
// in a key — the tempo reached, the clean takes, the stage — is ONE record, the item states themselves (an item id carries
// its key). Every module writes it through the ladder (applyTake) and reads it only through this file: By key (the key
// session), By topic (the family coach), today's plan and timed assignments (the coach walking cells), list runs, the
// level test (its `test` tally) and the key session's stages. On 2026-12-05 the owner's tempo went back to the start when
// he switched from By key to By topic: the topic coach capped the A♭ scale at its level target (♩83 after ♩150 in the
// key session), started the run in C, and list runs started from the ladder's goal instead of the tempo reached.
//
// The reading rules (one place):
//  - the evidence for an exercise in a key is the item itself, then the same exercise kind and hands in the same key
//    (another octave count, contrary motion, another scale form: SPEC-KEY-SESSION-2 U6's comfort kind), then the same
//    kind in other keys (carried over at CARRY_KEYS: the tempo engine, tempo/start.ts);
//  - tempi are compared in notes per second, so a take recorded in eighths and one in quarters read alike;
//  - the start (tempo/firstTempo.ts startBpm, the one tempo engine) is a notch under the last clean tempo (RETURN_SHARE), never the ladder's goal, never capped at the level
//    target when the learner is already past it (the climb cap is the stretch: 10 % above the best);
//  - the keys of a by-topic run start where the learner left off: keys in progress first (newest first), then the key
//    practised last anywhere, then the rest in the player's order, closed keys last.
// Pure.

import { exprSuffix, isExprId, parseExpr } from './expr';
import { COURSE_DEFS, COURSE_IDS } from '../registry';
import type { Drill, DrillSettings, ItemState } from './types';
import type { LevelDef } from './generate';
import { notesPerBeat } from './analyze';
import { STRETCH } from '../tempo/start';
import { levelKeys, specDrills, targetBpmOf } from './plan';
import { itemStatusIn } from '../practice/passUnion';
import { comfortKey, comfortOfId, stageDrill, stagePassed, targetNps } from './stages';
import { cleanAt, reachedOf } from './reached';
import { areasOf } from '../areaMap';
import { localDayOf } from '../localDay';

type Order = DrillSettings['keyOrder'];


const mod12 = (n: number) => ((n % 12) + 12) % 12;
const keyOfId = (id: string): number => {
  const k = Number(id.split(':')[2]);
  return Number.isFinite(k) ? mod12(k) : -1;
};
/** The notes per beat an item was recorded at: `pb<n>` in its id, else the drill's own. */
const perOfId = (id: string, npb: number): number => {
  const pb = /:pb(\d)(:|$)/.exec(id);
  return pb ? Number(pb[1]) : npb;
};
/** The tempo reached on the item (♩ in its own note value; reached.ts, review B1): never pulled down by easier takes —
 *  the best ever (slowly decaying with time) or the last clean working take, whichever is higher; the level test's tally
 *  counts. Warm-up and lead-in takes are no evidence. 0 = never clean. */
export const lastCleanBpm = (s: ItemState | undefined, now?: number): number => reachedOf(s, now);
/** The item's best clean tempo (practice or the level test). 0 = never clean. */
export const bestCleanBpm = (s: ItemState | undefined): number => (s ? Math.max(s.cleanBpm || 0, s.test?.bestBpm ?? 0) : 0);
/** Played at all (practice, a stage, the level test). */
export const touched = (s: ItemState | undefined): boolean => !!s && (s.takes > 0 || !!s.stages?.length || (s.test?.n ?? 0) > 0);
const lastAt = (s: ItemState): string => (s.last || s.test?.at || '');
/**
 * Only items drilled through the keys steer where a run starts (review N4, round 2 N-a): every family of a course's
 * areas (areaMap.ts, the catalog's one area table) — key licks and phrases by ear are 12-key work too — but not
 * Reading (sight-reading pages) nor the graded classical pieces (a piece's key is the piece's, not the learner's), and
 * not the shared lick book (no course's family).
 */
let techFams: Set<string> | null = null;
function isTechId(id: string): boolean {
  if (!techFams) {
    techFams = new Set();
    for (const c of COURSE_IDS) if (COURSE_DEFS[c].drills) for (const a of areasOf(c)) if (a.id !== 'reading') for (const f of a.families) if (f !== 'k-classic') techFams.add(f);
  }
  return techFams.has(id.split(':')[0] ?? '');
}

/** What the learner has achieved on a drill (its exercise in its key), every tempo in the drill's own ♩. */
export interface Achieved {
  /** The item itself: its newest and best clean tempo. */
  ownLast: number;
  ownBest: number;
  /** The same kind and hands in this key, other items (octaves, motion, form): the newest clean and the best. */
  keyLast: number;
  keyBest: number;
  /** …what they say together (relatedSays), and when the newest was played clean ('' = never). */
  keyTop: number;
  keySlip: boolean;
  keyAt: string;
  /** The same kind and hands in other keys: what they say together (relatedSays), whether a miss at the written start or
   *  under it is still open in one of them, and the best. */
  otherTop: number;
  otherSlip: boolean;
  otherBest: number;
  /** Stage codes passed on the item or on its kind in this key (the key session's stages). */
  stages: string[];
  /** Any take on the item or its kind in this key. */
  played: boolean;
}

/** Have misses taken the learner under `start` (♩, the item's written start, in the record's own note value) on this item: a counted
 *  miss with no clean take since, or one at that start or under it with no clean take there since. Its clean tempo is then where
 *  they are; without a miss a clean tempo under the start is only a lower bound. */
export const slipped = (s: ItemState | undefined, start: number): boolean => !!s && (!!s.failsAt || s.fails > 0 || (s.missedAt !== undefined && s.missedAt <= start + 0.5));

interface Related {
  s: ItemState;
  /** Its tempo reached, in the reading drill's ♩, and that drill's written start in this record's. */
  bpm: number;
  start: number;
}
/**
 * What the related items (other keys, other forms) say about an item, ♩: the best of their reached tempos, each no higher than a
 * tempo missed there since. Never the newest one's: it had itself opened on a carry, and a carry of a carry fell from key to key
 * (60 51 46 39 35, clean every time; played run 2026-12-23). Only a learner with a miss still open in one of them is read where they
 * are now: the item played clean last, and the last one that was missed (a clean take opened on a carry from it is a lower bound).
 * `slip`: such a miss at the written start or under it, or one with no clean take since.
 */
function relatedSays(xs: Related[]): { bpm: number; slip: boolean } {
  const known = xs.filter((x) => x.bpm > 0);
  if (!known.length) return { bpm: 0, slip: false };
  const open = xs.filter((x) => slipped(x.s, Infinity));
  if (!open.length) return { bpm: Math.max(...known.map((x) => x.bpm)), slip: false };
  const newest = (ys: Related[]) => ys.filter((x) => x.bpm > 0).reduce<Related | null>((a, b) => (a && cleanAt(b.s) < cleanAt(a.s) ? a : b), null)?.bpm ?? 0;
  return { bpm: Math.max(newest(known), newest(open)), slip: xs.some((x) => slipped(x.s, x.start)) };
}

/** Read the shared memory for a drill (`now`: for the idle decay of the best, reached.ts). */
export function achieved(items: Record<string, ItemState>, d: Drill, now?: number): Achieved {
  const npb = Math.max(0.25, notesPerBeat(d));
  const kind = comfortKey(d);
  const key = mod12(d.spec.key);
  const own = items[d.itemId];
  const toOwn = (id: string, bpm: number) => (bpm * perOfId(id, npb)) / npb;
  const a: Achieved = { ownLast: lastCleanBpm(own, now), ownBest: bestCleanBpm(own), keyLast: 0, keyBest: 0, keyTop: 0, keySlip: false, keyAt: '', otherTop: 0, otherSlip: false, otherBest: 0, stages: [...(own?.stages ?? [])], played: touched(own) };
  const here: Related[] = [];
  const others: Related[] = [];
  // (the record's key is the item id: a record without its own itemId field still counts)
  for (const [id, s] of Object.entries(items)) {
    if (!s || s === own || id === d.itemId || comfortOfId(id) !== kind) continue;
    // a piece variant (SPEC-LEVELS-BY-COMBINATION §6.7, M14) is its own record: never a drill's evidence, never pooled
    if (id.startsWith('pv:') !== d.itemId.startsWith('pv:')) continue;
    // an expression combination keeps its own tempo record (SPEC-VARIATION-LOAD §5.4): never the plain item's evidence,
    // and a combination reads only the same combination (in other keys, octaves), never the plain item's climb
    if (isExprId(id) !== isExprId(d.itemId) || (isExprId(id) && exprSuffix(parseExpr(id)) !== exprSuffix(parseExpr(d.itemId)))) continue;
    const same = keyOfId(id) === key;
    const last = toOwn(id, lastCleanBpm(s, now));
    const best = toOwn(id, bestCleanBpm(s));
    const rel: Related = { s, bpm: Math.min(last, toOwn(id, Math.min(s.missedAt ?? Infinity, s.failsAt?.bpm ?? Infinity))), start: (d.startBpm * npb) / perOfId(id, npb) };
    if (same) {
      if (touched(s)) a.played = true;
      for (const c of s.stages ?? []) if (!a.stages.includes(c)) a.stages.push(c);
      a.keyBest = Math.max(a.keyBest, best);
      // review N3: the item played CLEAN last (a later miss on another octave does not make it the newest evidence)
      here.push(rel);
      if (last > 0 && cleanAt(s) >= a.keyAt) (a.keyLast = last), (a.keyAt = cleanAt(s));
    } else {
      a.otherBest = Math.max(a.otherBest, best);
      others.push(rel);
    }
  }
  a.keyLast = Math.round(a.keyLast);
  a.keyBest = Math.round(a.keyBest);
  const k = relatedSays(here);
  const o = relatedSays(others);
  a.keyTop = Math.round(k.bpm);
  a.keySlip = k.slip;
  a.otherTop = Math.round(o.bpm);
  a.otherSlip = o.slip;
  a.otherBest = Math.round(a.otherBest);
  return a;
}

/** The tempo the learner has reached on this exercise in this key (the item, else its kind in this key); 0 = none. */
export const reachedBpm = (a: Achieved): number => a.ownLast || a.keyLast;

/**
 * A miss never raises the tempo (the drills no-stall I4), across modules too: the item's last counted miss today with no
 * clean take since (ladder.ts failsAt, ♩ in the item's own note value) caps its next take in any module; Infinity = no cap.
 * CALIBRATION-PIANO-GRADES §8.6: a key session's quarter-note take of the 2-octave scale missed at ♩66 (1.1 n/s), then
 * By topic opened the same scale as its lead-in at the item's own start, ♩53 in eighths (1.8 n/s).
 */
export function missCap(st: ItemState | undefined, now: number): number {
  const f = st?.failsAt;
  return f && f.bpm > 0 && f.day === localDayOf(new Date(now).toISOString()) ? Math.max(30, f.bpm) : Infinity;
}

/** How high a climb may go on this exercise in this key: the level target, or 10 % above the best reached here. */
export function climbCap(items: Record<string, ItemState>, d: Drill, target: number): number {
  const a = achieved(items, d);
  return Math.round(Math.max(target, Math.max(a.ownBest, a.keyBest) * STRETCH));
}

/** The key of the newest technique take anywhere (the learner's current key), or undefined. */
export function currentKey(items: Record<string, ItemState>): number | undefined {
  let at = '';
  let key: number | undefined;
  for (const [id, s] of Object.entries(items)) {
    if (!touched(s) || !isTechId(id)) continue;
    const t = lastAt(s);
    const k = keyOfId(id);
    if (k >= 0 && t > at) (at = t), (key = k);
  }
  return key;
}

/**
 * A by-topic run's keys, where the learner left off (owner 2026-12-05: "A♭ comes first, don't restart from C"): keys in
 * progress on this level's exercises (played, not closed; newest first), then the key practised last anywhere, then the
 * rest in the player's order, closed keys last.
 */
export function keysInProgress(level: LevelDef, items: Record<string, ItemState>, order: Order): number[] {
  const all = levelKeys(level, order);
  // one pass over the items: the newest take per exercise kind and key, and the current key
  const kinds = new Set(level.specs.flatMap((_, i) => specDrills(level, i, order).slice(0, 1).map((d) => comfortKey(d))));
  const newest = new Map<string, string>();
  let cur: number | undefined;
  let curAt = '';
  for (const [id, x] of Object.entries(items)) {
    if (!touched(x) || !isTechId(id)) continue;
    const k = keyOfId(id);
    const t = lastAt(x);
    if (k >= 0 && t > curAt) (curAt = t), (cur = k);
    const kind = comfortOfId(id);
    if (!kinds.has(kind)) continue;
    const tag = `${kind}|${k}`;
    if (!newest.has(tag) || t > newest.get(tag)!) newest.set(tag, t);
  }
  const info = all.map((k) => {
    let at = '';
    let played = false;
    let closed = true;
    level.specs.forEach((_, i) => {
      const d = specDrills(level, i, order).find((x) => mod12(x.spec.key) === mod12(k));
      if (!d) return;
      const s = items[d.itemId];
      if (itemStatusIn(items, d.itemId, d.startBpm, targetBpmOf(level, d)) !== 'closed') closed = false;
      // the item, or its kind in this key (another octave count, motion …)
      const t = newest.get(`${comfortKey(d)}|${mod12(k)}`);
      if (t !== undefined || touched(s)) played = true;
      for (const x of [t ?? '', s && touched(s) ? lastAt(s) : '']) if (x > at) at = x;
    });
    return { k, at, played, closed };
  });
  const prog = info.filter((x) => x.played && !x.closed).sort((a, b) => b.at.localeCompare(a.at)).map((x) => x.k);
  const rest = info.filter((x) => !x.played && !x.closed).map((x) => x.k);
  if (cur !== undefined) {
    const j = rest.indexOf(cur);
    if (j > 0) rest.unshift(...rest.splice(j, 1));
  }
  const closed = info.filter((x) => x.closed).map((x) => x.k);
  // where the learner left off leads even when that key just closed (CALIBRATION-PIANO-GRADES §8.6: with a level's own speed
  // as its target, a key session at a higher level closes the key by the margin rule in one session; By topic opened right
  // after it then started in C — the owner's 2026-12-05 "A♭ comes first, don't restart from C"): the newest technique take
  // anywhere was this exercise in this key
  const left = info.find((x) => x.closed && cur !== undefined && mod12(x.k) === mod12(cur) && x.at !== '' && x.at >= curAt);
  if (left) return [left.k, ...prog, ...rest, ...closed.filter((k) => k !== left.k)];
  return [...prog, ...rest, ...closed];
}

/**
 * A key-session stage the learner already has (the shared memory): its items carry the stage's code, or every item of the
 * stage was played by another module in the way the stage asks — a coordination stage passes on one clean take at a pulse
 * (SPEC-KEY-SESSION-2 D2), so any clean take on its item counts; a speed stage needs its target reached (notes per second).
 * Read at the session's start (the stages it skips), never inside a stage. The closing visit and 'run' never count.
 */
export function stageKnown(l: LevelDef, items: Record<string, ItemState>): boolean {
  const s = l.stage;
  if (!s || s.code === 'run' || s.closing) return false;
  if (stagePassed(l, items)) return true;
  return l.specs.every((_, k) => {
    const d = stageDrill(l, k);
    const st = items[d.itemId];
    if (st?.stages?.includes(s.code)) return true;
    const best = bestCleanBpm(st);
    if (!(best > 0)) return false;
    if (s.kind === 'coord') return true;
    return (best * Math.max(0.25, notesPerBeat(d))) / 60 >= targetNps(l, d) - 1e-6;
  });
}

/**
 * The key session's stages already had at its start (level ids): stageKnown, and every parallel-motion coordination stage
 * of a rung below a known stage played with both hands (both hands in two octaves clean in By topic means the right hand,
 * the left hand and one octave are had too — not contrary motion, which is its own skill).
 */
export function knownStages(levels: LevelDef[], items: Record<string, ItemState>): string[] {
  const out = new Set<string>();
  const both = (l: LevelDef) => l.specs.every((_, k) => stageDrill(l, k).spec.hands === 'RL');
  const parallel = (l: LevelDef) => l.specs.every((_, k) => (stageDrill(l, k).spec.motion ?? 'parallel') === 'parallel');
  levels.forEach((l, i) => {
    if (l.stage?.closing || !stageKnown(l, items)) return;
    out.add(l.id);
    if (!both(l)) return;
    for (let j = i - 1; j >= 0; j--) {
      const b = levels[j];
      if (b.stage?.rung !== l.stage?.rung) continue;
      if (b.stage?.kind === 'coord' && !b.stage.closing && parallel(b)) out.add(b.id);
    }
  });
  return levels.filter((l) => out.has(l.id)).map((l) => l.id);
}
