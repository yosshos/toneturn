// What a stopped take counts as (docs/SPEC-STOPPED-TAKES.md, owner 2026-12-23): Pause then Resume on a take going badly
// threw its notes away and nothing learned from it. Every take component hands a stopped take here and does what comes back;
// no module decides for itself. The part played is judged by the graders as they are (their errors: verdict/count.ts), on a
// drill cut at the last key played: a note not yet due is no missing note, nor is what was left of the last chord. Pure.

import type { Drill, PlayedNote, TakeMetrics } from './drills/types';
import { expTimeMs, isImprovised } from './drills/analyze';
import { lineOnly } from './drills/handsServed';
import { playedGroups } from './drills/rubato';
import { errorShare, type TakeErrors } from './verdict/count';
import { verdictOf } from './verdict/bar';
import { COLD_GAP_MS } from './measureSession';

/** Stops after errors in a row on one passage that count together as one take that was not clean.
 *  GUESS (owner 2026-12-23): to calibrate on the stops kept (storage/takeTraces.ts `stops`, the detail rows with `d.st`). */
export const STOPS_AS_ONE = 3;
/** Stops this far apart are not in a row: a new practice session (the app's one session gap, not a number of its own). */
export const STOPS_GAP_MS = COLD_GAP_MS;

/** Who ended the take: the player (`pause`, `stop`), the player through another control (`about`: the theory sheet, `leave`: the
 *  screen went away), or not the player at all (`lost`: the keyboard disconnected). */
export type StopWhy = 'pause' | 'stop' | 'about' | 'leave' | 'lost';
/** What a stop may count for, by the take's place (§3): practice (rules 3, 4), a check (`test`: the level test, a counted take
 *  of a promotion round; rule 5), or nothing (`free`: a warm-up, a phrase played back by ear). */
export type StopKind = 'practice' | 'test' | 'free';

/** The part of a take that was played, judged. */
export interface StoppedPart {
  /** The metrics of the part (perNote: its notes only), or null when the exercise writes no notes to judge it by. */
  m: TakeMetrics | null;
  played: PlayedNote[];
  /** The errors of the part, every one the one count counts (another key, a note left out or added, a note or chord at the wrong
   *  moment), and the written notes they are counted against (null: not judged). */
  errors: number | null;
  of: number;
  /** The written notes of the whole take. */
  total: number;
  /** Where it stopped: the last onset played (a beat of the take). */
  beat: number;
  /** The drill cut there. */
  drill: Drill;
}
/** The stops in a row on one passage so far (kept by storage/stopCounts.ts, so a reload keeps the count). */
export interface StopTally {
  n: number;
  err: number;
  of: number;
  at: number;
}
export interface StopOut {
  /** `none`: kept, nothing else (rule 2). `break`: a run of clean takes is broken, the tempo stays (rule 3). `take`: one take that
   *  was not clean, handed to the module as any take is (`m`; rules 4, 5). */
  effect: 'none' | 'break' | 'take';
  tally: StopTally | null;
  m?: TakeMetrics;
}

/** Is the take judged by its written notes? (An improvised line, own chords, free comping are not: stopping one is only kept.) */
export const judgedByNotes = (d: Drill): boolean => d.notes.length > 0 && !d.goal.stage && !isImprovised(d) && !d.goal.ct && !d.goal.freeComp && !d.goal.vl && !d.goal.rbr && !lineOnly(d);

const cut = (d: Drill, keep: (n: Drill['notes'][number], i: number) => boolean): Drill => ({ ...d, notes: d.notes.filter(keep) });
const keyOf = (n: { hand: string; beat: number; pitch: number }): string => `${n.hand}:${Math.round(n.beat * 1e4)}:${n.pitch}`;
const EPS = 1e-6;

/** The written notes a stopped take was judged on (any other take: the whole drill). */
export const partOf = (d: Drill, m: Pick<TakeMetrics, 'stopped' | 'perNote'>): Drill => {
  if (!m.stopped) return d;
  const reached = new Set(m.perNote.map((r) => keyOf(r.exp)));
  return cut(d, (n) => reached.has(keyOf(n)));
};

/** The errors of a part: the one count, or (drums and the untimed find, whose graders keep no list yet) what they found wrong or missing. */
const errorsOf = (m: TakeMetrics): number => m.errors?.n ?? Math.max(m.wrong, m.missing);

/**
 * The part of a take up to its stop. `grade` is the take component's own grader, called on the cut drill; `bpm` 0 = free time, then
 * `reach` is the beat of the last note asked; not given, the part is read as far as its keys went: as many written onsets as were
 * struck, or up to two more (notes skipped), whichever explains the keys with the fewest errors. `judge`: a module that counts on limits of its own (the piece coach).
 * Null when nothing was played (a stop in the count-in, or before the first note).
 *
 * The cut: the written notes up to half a beat past the last key (the graders' own match window: that key may be the next note,
 * early); then those still unplayed at or after the last onset leave: they were not due, or belong to the chord being struck.
 * The silence between the last key and the press on Pause is the stop itself, never missing notes.
 */
export function stoppedPart(x: { drill: Drill; bpm: number; played: readonly PlayedNote[]; grade: (d: Drill) => TakeMetrics | null; reach?: number; judge?: (m: TakeMetrics, d: Drill) => TakeErrors | null | undefined }): StoppedPart | null {
  const { drill, bpm } = x;
  if (!x.played.length) return null;
  if (!(bpm > 0) && x.reach === undefined && drill.notes.length) {
    const onsets = [...new Set(drill.notes.map((n) => n.beat))].sort((a, b) => a - b);
    const struck = playedGroups([...x.played]).length;
    let best: StoppedPart | null = null;
    for (const k of new Set([struck - 1, struck, struck + 1].map((i) => Math.min(onsets.length - 1, i)))) {
      const p = stoppedPart({ ...x, reach: onsets[k] });
      if (p && (!best || (p.errors ?? Infinity) < (best.errors ?? Infinity))) best = p;
    }
    return best;
  }
  const played = [...x.played].sort((a, b) => a.on - b.on);
  const lastOn = played[played.length - 1].on;
  const time = (beat: number): number => expTimeMs(drill, beat, bpm);
  const total = drill.notes.length;
  const dueBy = (beat: number): boolean => (bpm > 0 ? time(beat) <= lastOn + 30000 / bpm + EPS : beat <= (x.reach ?? drill.beats) + EPS);
  const near = cut(drill, (n) => dueBy(n.beat));
  const lastDue = near.notes.length ? Math.max(...near.notes.map((n) => n.beat)) : 0;
  const bare = { m: null, played, errors: null, of: 0, total, beat: lastDue, drill: near };
  if (!judgedByNotes(drill)) return bare;
  // (keys before the first note was due, and nothing written near them: hands finding the place)
  if (!near.notes.length) return bare;
  let m0: TakeMetrics | null = null;
  try {
    m0 = x.grade(near);
  } catch {
    return bare;
  }
  if (!m0) return bare;
  // the last onset played: a written note found or replaced, or a key too many where it fell
  const beats = [
    ...m0.perNote.filter((r) => r.played).map((r) => r.exp.beat),
    ...(m0.errors?.list ?? []).filter((e) => e.kind !== 'missing').map((e) => e.beat),
    ...(m0.errors ? [] : (m0.extras ?? []).map((e) => e.beat)),
  ];
  const beat = beats.length ? Math.max(...beats) : 0;
  const replaced = new Set((m0.errors?.list ?? []).flatMap((e) => (e.kind !== 'missing' && e.i !== undefined ? [e.i] : [])));
  const open = new Set(m0.perNote.filter((r, i) => !r.played && !replaced.has(i) && r.exp.beat >= beat - EPS).map((r) => keyOf(r.exp)));
  const part = open.size ? cut(near, (n) => !open.has(keyOf(n))) : near;
  let m: TakeMetrics | null = m0;
  if (open.size) {
    try {
      m = part.notes.length ? x.grade(part) : null;
    } catch {
      m = null;
    }
  }
  if (!m) return { ...bare, beat, drill: part };
  const own = x.judge?.(m, part);
  if (own) m = { ...m, errors: own, accuracy: own.share };
  return { m, played, errors: errorsOf(m), of: m.errors?.of ?? part.notes.length, total, beat, drill: part };
}

/** A take whose notes are written nowhere in drill terms (a chart's comping, a game's round): the shape its stop is kept in.
 *  `errors` / `of`: what the module's own grader found in the part (its unit: a chord struck), or null = kept only. */
export function partOfOther(o: { id: string; fam: string; played: readonly PlayedNote[]; beat?: number; errors?: number | null; of?: number; total?: number }): StoppedPart {
  const drill = { itemId: o.id, spec: { family: o.fam }, notes: [], beats: 0, goal: {} } as unknown as Drill;
  const errors = o.errors ?? null;
  const of = o.of ?? 0;
  const m = errors === null || !of ? null : ({ bpm: 0, nps: 0, accuracy: errorShare(errors, of), wrong: errors, missing: 0, hesitations: 0, glitches: [], perNote: [], verdict: verdictOf({ right: errorShare(errors, of) }), why: { en: '', he: '' }, timingMean: null, timingSD: null, handsMean: null, handsAbs: null, chordSpread: null } as unknown as TakeMetrics);
  return { m, played: [...o.played], errors: m ? errors : null, of, total: o.total ?? of, beat: o.beat ?? 0, drill };
}

/** The tally while it still counts: nothing older than a session gap (§2 rule 4). */
export const liveTally = (t: StopTally | null | undefined, now: number): StopTally | null => (t && now - t.at < STOPS_GAP_MS && now >= t.at - 60_000 ? t : null);

/** What a take made of stops is called on the screen (missWhy.ts adds the last error; the games show it as it is). */
export const stoppedWords = (n: number): { en: string; he: string } => (n > 1 ? { en: `${n} stopped tries count as one take`, he: `${n} ניסיונות שנעצרו נספרים כטייק אחד` } : { en: 'Stopped try', he: 'ניסיון שנעצר' });

/** The stopped part as the take a module records: never clean (the verdict engine's own `stopped`), its errors those of every stop
 *  it stands for, over the notes played in them. What a part of a take cannot prove (an axis held, a left-hand part, both hands,
 *  an improvisation's measures) is left out, so nothing is credited from it. */
function asTake(p: StoppedPart & { m: TakeMetrics }, t: Pick<StopTally, 'n' | 'err' | 'of'>): TakeMetrics {
  const share = errorShare(t.err, t.of);
  const { axes: _a, parts: _p, both: _b, stage: _s, improv: _i, indep: _d, ...m } = p.m;
  const errors = m.errors ? { ...m.errors, n: t.err, of: t.of, share } : undefined;
  return { ...m, accuracy: share, why: stoppedWords(t.n), ...(errors ? { errors } : {}), verdict: verdictOf({ right: share, errors: { n: t.err, of: t.of }, stopped: true }), stopped: { n: t.n, beat: p.beat } };
}

/**
 * THE rule (§2). A stop with no error before it, one that was not the player's, one that cannot be judged: kept, nothing else.
 * In a check, a stop after errors is a try, leaving the screen included (roundRun.ts runLeave: leaving is no way out of a miss).
 * In practice it breaks a run of clean takes, and the STOPS_AS_ONE-th in a row on the passage is one take that was not clean;
 * leaving and the theory sheet end no practice take (the default: kept, no effect).
 */
export function stopOutcome(x: { kind: StopKind; why: StopWhy; part: StoppedPart | null; tally: StopTally | null; now: number }): StopOut {
  const tally = liveTally(x.tally, x.now);
  const p = x.part;
  if (!p || !p.m || !p.errors || x.why === 'lost' || x.kind === 'free') return { effect: 'none', tally };
  const part = p as StoppedPart & { m: TakeMetrics };
  if (x.kind === 'test') return { effect: 'take', tally: null, m: asTake(part, { n: 1, err: p.errors, of: p.of }) };
  if (x.why === 'leave' || x.why === 'about') return { effect: 'none', tally };
  const t: StopTally = { n: (tally?.n ?? 0) + 1, err: (tally?.err ?? 0) + p.errors, of: (tally?.of ?? 0) + p.of, at: x.now };
  if (t.n < STOPS_AS_ONE) return { effect: 'break', tally: t };
  return { effect: 'take', tally: null, m: asTake(part, t) };
}

/** A player who simply stops: this many bars in a row with written notes due and no key played, and no less than this long. GUESS
 *  (coordinator 2026-12-24), to calibrate on the stops kept. */
export const QUIET_BARS = 2;
export const QUIET_MIN_MS = 4000;
/**
 * Has the player stopped by himself (no Pause pressed)? `lastOn`: the last key's onset, `now`: both ms from beat 0; null: nothing played yet
 * (a take with no input at all is another matter: silentTake). Only the time from the first note he let pass counts, and only bars that
 * have notes due: a written rest, and the bars of a call he listens to, are no silence of his. The take then ends as his own stop does.
 */
export function playerStopped(d: Drill, bpm: number, lastOn: number | null, now: number): boolean {
  if (lastOn === null || !(bpm > 0) || d.untimed || !judgedByNotes(d)) return false;
  const half = 30000 / bpm;
  const due = d.notes.map((n) => ({ beat: n.beat, t: expTimeMs(d, n.beat, bpm) })).filter((x) => x.t > lastOn + half / 2 && x.t <= now - half);
  if (!due.length) return false;
  const meter = d.meter || 4;
  const from = Math.min(...due.map((x) => x.t));
  return new Set(due.map((x) => Math.floor(x.beat / meter + EPS))).size >= QUIET_BARS && now - from >= Math.max(QUIET_MIN_MS, QUIET_BARS * meter * 2 * half);
}

/** What a tally belongs to: the item, the passage shown under it (a fresh one is another passage) and its length (a loop on a few
 *  bars is not the whole item); its tempo is no part of it. `step` (♩): an exercise that never shows a passage twice, reading at
 *  sight: its stops are counted on the exercise at that tempo, or they would never be three in a row. */
export const passageOf = (d: Pick<Drill, 'itemId' | 'notes' | 'spec' | 'beats'>, step?: number): string => (step !== undefined ? `${d.itemId}@${Math.round(step)}` : `${d.itemId}|${d.spec.salt ?? ''}|${d.notes.length}|${Math.round(d.beats * 100)}`);

/** The stop's mark on a trace or a detail row: whatever carries it is no full take. */
export interface StopMark {
  why: StopWhy;
  /** The last beat played, of `total` written notes `of` were reached, with `err` errors (null: not judged). */
  beat: number;
  of: number;
  total: number;
  err: number | null;
}
export const stopMark = (p: StoppedPart, why: StopWhy): StopMark => ({ why, beat: Math.round(p.beat * 1000) / 1000, of: p.of, total: p.total, err: p.errors });

/** A stopped take as it is kept on this device (rule 1): its notes and what was wrong before the stop. */
export interface StopRecord extends StopMark {
  v: 1;
  id: string;
  fam: string;
  at: string;
  bpm: number;
  src: 'midi' | 'mic';
  kind: StopKind;
  /** What came of it (StopOut.effect). */
  effect: StopOut['effect'];
  /** The errors by kind and place: [kind, beat, written, played]. */
  e: [string, number, number | null, number | null][];
  /** The notes played: [ms from beat 0, pitch, velocity, ms held (null: never let go)]. */
  notes: [number, number, number, number | null][];
}
/** Notes kept per stopped take. */
export const STOP_NOTES_MAX = 400;
export function stopRecord(p: StoppedPart, o: { drill: Pick<Drill, 'itemId' | 'spec'>; why: StopWhy; kind: StopKind; effect: StopOut['effect']; at: string; bpm: number; src: 'midi' | 'mic' }): StopRecord {
  return {
    v: 1,
    id: o.drill.itemId,
    fam: String(o.drill.spec.family),
    at: o.at,
    bpm: Math.round(o.bpm * 10) / 10,
    src: o.src,
    kind: o.kind,
    effect: o.effect,
    ...stopMark(p, o.why),
    e: (p.m?.errors?.list ?? []).slice(0, 60).map((x) => [x.kind, Math.round(x.beat * 1000) / 1000, x.want ?? null, x.got ?? null]),
    notes: p.played.slice(-STOP_NOTES_MAX).map((n) => [Math.round(n.on), n.pitch, n.vel, n.off === null ? null : Math.max(0, Math.round(n.off - n.on))]),
  };
}
