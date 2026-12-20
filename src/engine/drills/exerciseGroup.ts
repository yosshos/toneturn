// Owner 2026-12-08, retention at the exercise level across keys: once an exercise (its item id without the key) passed
// by the normal rule in one key, a key of it in the same fingering group passes in one session of clean takes at target
// (ladder.ts itemPass, `retainFrom`). The groups come from the scale fingering tables (generate.ts): the major / minor
// row of the key, the white-key row (C G D A E; A E D G C minor), B's, F's; the black keys by their left-hand row (the
// flat keys B♭ E♭ A♭ D♭ share one); for families with no fingering table, the key's accidentals: 0–3 or 4+.
// Pure; the one take path (applyDrillTake: the drill list and coach, licks in every key, Encore's tempo takes) stamps
// `retainFrom` (TakeOpts.retainFrom) from retentionFor, so every reader of itemPass sees the same pass.

import type { Drill, DrillSettings, ItemState, TakeMetrics } from './types';
import { MAJOR_FINGERING, MINOR_FINGERING } from './generate';
import { applyTake, itemPass, type LadderResult, type TakeOpts } from './ladder';
import { practiceSoFar } from '../measureSession';
import { chalClose, chalCountStart, chalDue, chalEndEp, chalFollowLabel, chalGrade, chalLabel, chalOpen, chalOwnLog, chalSize, ownAfterLine, ownResolve, runClean, runCut, runNext, runVerdict, type ChalCount, type ChalEpisode, type OwnPlan, type PracticeRun } from '../challenge';
import { chalAreaOf, chalInstOf, chalTakeOf, drillChalSize, drillLambda, drillOwnEp } from './chalDrill';
import { PHRASES } from './coachPhrases';
import { rubatoStage, type RubatoStage } from './rubato';
import { measureBpm, measureDue } from './measure';
import { warmNext, warmOn, warmPlan, WARM_MAX, WARM_MAX_ROUND } from '../tempo/warm';
import { FRUSTRATION, MIN_BPM } from '../tempo/step';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
/** Accidentals of a major key (the fewer of the two spellings). */
const MAJOR_ACC = [0, 5, 2, 3, 4, 1, 6, 1, 4, 3, 2, 5];
const MINOR_TYPES = new Set(['harmonic', 'melodic', 'natural']);

/** Where the key sits in a keyed item id: generate.ts itemIdOf (family:kind:key:hands:…) at 2; a lick or an Encore
 *  phrase (licks.ts lickItemId, encore/phrase.ts phraseItemId: lick:id:instrument:key[:hand]) at 3. */
const keyAt = (p: readonly string[]): number => (p[0] === 'lick' ? 3 : 2);

/** The item id's parts when it is a keyed item in `key`; else null. */
function keyedParts(itemId: string, key: number): string[] | null {
  if (itemId.includes('~')) return null;
  const p = itemId.split(':');
  if (p.length < 4 || p[keyAt(p)] !== String(mod12(key))) return null;
  return p;
}

/** The exercise an item is a key of (its id without the key), or null for an item with no key in its id. */
export function exerciseOf(itemId: string, key: number): string | null {
  const p = keyedParts(itemId, key);
  if (!p) return null;
  const at = keyAt(p);
  return [...p.slice(0, at), '*', ...p.slice(at + 1)].join(':');
}

const rowSig = (r: { r: number[]; l: number[] }) => `${r.r.join('')}/${r.l.join('')}`;
const WHITE_SIG = rowSig(MAJOR_FINGERING[0]);
const B_SIG = rowSig(MAJOR_FINGERING[11]);
const F_SIG = rowSig(MAJOR_FINGERING[5]);

/** The fingering group of a keyed item (within its exercise). */
export function fingeringGroupOf(itemId: string, key: number): string | null {
  const p = keyedParts(itemId, key);
  if (!p) return null;
  const k = mod12(key);
  // a lick's id names no mode nor scale: its key's accidentals
  const lick = p[0] === 'lick';
  const minor = !lick && (p.includes('m') || p.some((x) => MINOR_TYPES.has(x)));
  const scale = !lick && (p.includes('major') || p.some((x) => MINOR_TYPES.has(x)));
  if (scale) {
    const row = (minor ? MINOR_FINGERING : MAJOR_FINGERING)[k];
    if (row) {
      const sig = rowSig(row);
      if (sig === WHITE_SIG) return 'white';
      if (sig === B_SIG) return 'b-row';
      if (sig === F_SIG) return 'f-row';
      return `black:${row.l.join('')}`;
    }
  }
  const acc = MAJOR_ACC[minor ? mod12(k + 3) : k];
  return acc <= 3 ? 'acc:0-3' : 'acc:4+';
}

/**
 * When another key of the item's exercise in the same fingering group first passed by the normal rule (the earliest
 * such take time), or undefined. `targetOf`: the item's target tempo (default its stored targetBpm).
 */
export function retentionFor(items: Record<string, ItemState | undefined>, itemId: string, key: number, targetOf: (st: ItemState) => number = (st) => st.targetBpm ?? 0): string | undefined {
  const ex = exerciseOf(itemId, key);
  const grp = fingeringGroupOf(itemId, key);
  if (!ex || !grp) return undefined;
  let best: string | undefined;
  for (const st of Object.values(items)) {
    if (!st || st.itemId === itemId || exerciseOf(st.itemId, st.key) !== ex || fingeringGroupOf(st.itemId, st.key) !== grp) continue;
    const t = targetOf(st);
    if (!(t > 0)) continue;
    const when = normalPassAt(st, t);
    if (when && (!best || when < best)) best = when;
  }
  return best;
}

/**
 * When an item first passed by the normal rule (replaying its pass log and cold record up to each entry), or undefined.
 * Owner 2026-12-09: a time, not a local day — retention counts from that take (a sibling key can be retained in the
 * same session, by its own cold take).
 */
export function normalPassAt(st: ItemState, target: number): string | undefined {
  const p = itemPass(st, 0, target);
  if (!p.target || p.by !== 'normal') return undefined;
  const log = st.passLog ?? [];
  for (let k = 1; k <= log.length; k++) {
    const at = log[k - 1].at;
    const upTo = <T extends { at: string }>(xs: T[] | undefined): T[] | undefined => xs?.filter((x) => x.at <= at);
    const q = itemPass({ ...st, passLog: log.slice(0, k), cold: upTo(st.cold), checks: upTo(st.checks), takeLog: upTo(st.takeLog) }, 0, target);
    if (q.target && q.by === 'normal') return at;
  }
  return st.last || undefined;
}

/**
 * The one take path of a drill-family take (owner 2026-12-08, retention from every activity): the drill list and the
 * coach (Drills), lick practice in every key (Drills › Vocabulary) and Encore's tempo takes apply a take here — the item's
 * `retainFrom` comes from retentionFor over `items` (every item the learner has, the run's own takes included), then
 * the ladder's applyTake. No screen calls applyTake or retentionFor itself (tests/retentionSweep).
 */
export function applyDrillTake(items: Record<string, ItemState | undefined>, state: ItemState, metrics: TakeMetrics, bpm: number, at: string, settings: DrillSettings, opts: Omit<TakeOpts, 'retainFrom' | 'practice'> & { challenge?: boolean } = {}): LadderResult {
  // owner 2026-12-10 (one challenge app-wide, ../challenge.ts): a missed challenge costs nothing — no ladder take, no miss
  if (opts.challenge && metrics.verdict !== 'clean') return { state, next: { bpm, action: 'again' }, message: { en: '', he: '' } };
  const { challenge: _c, ...rest } = opts;
  opts = rest;
  // SPEC-PRACTICE-LOOP §3.7: an own slower take is practice only — never a cold, measuring or "Slower"-free pass take
  if (opts.own === 'slow') {
    const { coldOk: _co, measure: _me, kind: _k, ...r } = opts;
    opts = { ...r, slower: true };
  }
  const retainFrom = opts.test ? undefined : retentionFor(items, state.itemId, state.key);
  // owner 2026-12-09: the practice session so far, over every item (a session counts toward a pass with ≥ 3 takes in it)
  const practice = practiceSoFar([...Object.values(items).filter((x) => x && x.itemId !== state.itemId).map((x) => x!.takeLog), state.takeLog], at);
  return applyTake(state, metrics, bpm, at, settings, { ...opts, practice, ...(retainFrom ? { retainFrom } : {}) });
}

/** The challenge takes of a list run (Licks, Encore's tempo stage; the shared adaptive policy ../challenge.ts,
 *  SPEC-PRACTICE-LOOP §3.6): the session's counters, clean takes in a row, big misses per item, the lowest missed challenge
 *  and its graded edge per item, the session's last verdicts (the hazard's clean rate), the tempo the item sat at (a
 *  plateau), and the challenge waiting. */
export interface ListChal extends ChalCount {
  startedAt: number;
  takes: number;
  /** The one practice run per item (../challenge.ts runNext; the challenge reads runClean). */
  run?: PracticeRun;
  fails: Record<string, number>;
  ceil: Record<string, number>;
  /** The graded edge (♩) under each ceiling (absent = the base). */
  edge?: Record<string, number>;
  /** The last timed takes' verdicts (newest last, at most 10). */
  recent?: boolean[];
  /** The tempo the item was last asked at and how many takes in a row (a plateau: PLATEAU_TAKES at one tempo). */
  same?: { bpm: number; n: number };
  /** The next take is a challenge on `itemId` at BPM `bpm`; `back`: the ladder's own next tempo (where a miss returns);
   *  `ep`: the episode in flight; `follow`: a follow-up's number (§3.6.4). */
  pending?: { itemId: string; bpm: number; back: number; ep?: ChalEpisode; follow?: number };
  /** SPEC-PRACTICE-LOOP P8 (Q7): per item, this run's declared warm-up (done, or its one redo's tempo) and whether its
   *  measuring take was played. */
  warm?: Record<string, { done: boolean; redo?: number }>;
  measured?: string[];
}
export const listChalStart = (now = Date.now()): ListChal => ({ ...chalCountStart(), startedAt: now, takes: 0, run: {}, fails: {}, ceil: {}, edge: {}, recent: [] });
/** Takes at one tempo before a list item counts as on a plateau (the hazard's g_stuck; drills/coach.ts PLATEAU_TAKES). */
const LIST_PLATEAU = FRUSTRATION.plateau;

/** The take a list run opens an item with (SPEC-PRACTICE-LOOP P8, owner Q7): 'meet' — untimed first (rubato.ts);
 *  'warm' — the declared warm-up, then `then`, the measuring take; 'measure' — the measuring take; 'work' — the ladder. */
export type ListOpen = { kind: 'meet'; stage: RubatoStage } | { kind: 'warm'; bpm: number; then: number } | { kind: 'measure'; bpm: number } | { kind: 'work'; bpm: number };

/**
 * The next take of an item in a list run (Licks, Encore's tempo stage) — the same rules as the coaches (one engine,
 * SPEC-PRACTICE-LOOP §2.1 "meet" and "cold / measuring take"; owner Q7): an item never played clean starts untimed
 * (rubato.ts rubatoStage; `meet: false` where the module has its own meet stage, Encore's keyStage); a known item's first
 * take in a later session is the declared warm-up (tempo/warm.ts warmPlan / warmNext: 80 % of the tempo reached, under the
 * take after it, a missed one once more a notch lower; none on an in-session return) and then the measuring take at last
 * time's finishing tempo (measure.ts measureDue / measureBpm); otherwise the ladder's ask `ask`. Pure.
 */
export function listOpen(ch: ListChal, st: ItemState | undefined, drill: Drill, o: { now: number; ask: number; meet?: boolean }): ListOpen {
  if (o.meet !== false) {
    const stage = rubatoStage(st, drill);
    if (stage) return { kind: 'meet', stage };
  }
  const id = drill.itemId;
  if (st && measureDue(st, o.now) && !(ch.measured ?? []).includes(id)) {
    const mb = Math.max(MIN_BPM, measureBpm(st, o.now));
    const w = ch.warm?.[id];
    // the one warm-up engine (tempo/warm.ts): its redo, else its plan (none on an in-session return)
    const p = w?.redo !== undefined ? { bpm: w.redo, max: WARM_MAX } : w?.done ? null : warmPlan({ st, next: mb, now: o.now });
    if (warmOn(p)) return { kind: 'warm', bpm: p.bpm, then: mb };
    return { kind: 'measure', bpm: mb };
  }
  return { kind: 'work', bpm: o.ask };
}

/**
 * One take of a list run with the shared challenge (SPEC-PRACTICE-LOOP §3.6). The take goes through applyDrillTake as
 * ever, except a missed challenge, which costs nothing: no ladder take, no miss, the next tempo is the ladder's own from
 * before it. A missed one is graded: a near miss gets a follow-up strictly between the base and the challenge (at most
 * two), a localized one marks its bars and the planned take resumes, a big one notes the ceiling. After a tidy clean take
 * the next one may be a challenge (`next.challenge`; `next.follow` on a follow-up). `o.cap`: a hard top (Encore's goal);
 * `o.npb`: notes a beat; `o.drill`: the item's drill (the challenge's material and instrument); `o.pace`: the learner's pace.
 */
export function applyListTake(items: Record<string, ItemState | undefined>, state: ItemState, metrics: TakeMetrics, bpm: number, at: string, settings: DrillSettings, opts: Omit<TakeOpts, 'retainFrom' | 'practice'>, chal: ListChal, o: { npb: number; minutes: number; now: number; cap?: number; drill?: Drill; pace?: number; /** §3.7: the coach's ask an own slower take was chosen against (♩). */ ask?: number; /** P8: what this take was (listOpen); absent = a working take. */ open?: ListOpen }): { lad: LadderResult; chal: ListChal; next: { bpm: number; challenge: boolean; follow?: number; spot?: [number, number] } } {
  const ch: ListChal = { ...chal, fails: { ...chal.fails }, ceil: { ...chal.ceil }, edge: { ...(chal.edge ?? {}) }, recent: [...(chal.recent ?? [])], warm: { ...(chal.warm ?? {}) }, measured: [...(chal.measured ?? [])] };
  const id = state.itemId;
  // P8 (Q7): the declared warm-up — no evidence (ladder kind 'warm'); missed, once more a notch lower; then the measuring
  // take at last time's finishing tempo, whatever the warm-up did
  if (o.open?.kind === 'warm') {
    const lad0 = applyDrillTake(items, state, metrics, bpm, at, settings, { ...opts, kind: 'warm' });
    // (tempo/warm.ts warmNext: one redo after a miss; a round item's warm-up never, SKILLS-FIX §1.4 WARM_MAX_ROUND)
    const played = ch.warm![id]?.redo === undefined ? 1 : 2;
    const nx = warmNext({ bpm, max: opts.round ? WARM_MAX_ROUND : WARM_MAX }, played, metrics, { npb: o.npb });
    const redo = nx === 'handBack' ? undefined : nx.bpm;
    ch.warm![id] = redo !== undefined ? { done: false, redo } : { done: true };
    const nb = redo ?? o.open.then;
    const message = redo !== undefined ? { en: `Warm-up once more: ♩${nb}.`, he: `חימום עוד פעם: ⁦♩${nb}⁩.` } : { en: `Now the measuring take: ♩${nb}, last time's tempo.`, he: `עכשיו טייק המדידה: ⁦♩${nb}⁩, הטמפו של הפעם הקודמת.` };
    return { lad: { ...lad0, message, next: { bpm: nb, action: 'again' } }, chal: ch, next: { bpm: nb, challenge: false } };
  }
  if (o.open?.kind === 'measure') {
    opts = { ...opts, measure: true, coldOk: true };
    ch.measured!.push(id);
  }
  const P = ch.pending?.itemId === id && Math.abs(ch.pending.bpm - bpm) < 0.5 ? ch.pending : undefined;
  delete ch.pending;
  const clean = metrics.verdict === 'clean';
  const target = opts.targetBpm || state.goalBpm || bpm;
  const meter = o.drill?.meter ?? 4;
  if (P) {
    // the episode's grade (§3.6.4)
    const ep0 = P.ep ?? chalOpen({ bpm, u: Math.log(bpm / target), dE: 0, dM: 0, d: 0, pc: 0.45, nuEff: 3 }, { module: 'list', mat: id, area: 'keys', base: P.back, target, lam: 0 });
    const g = chalGrade({ ...ep0, uc: Math.log(bpm / target) }, chalTakeOf(metrics, meter));
    if (!clean) {
      if (g.big) ch.fails[id] = (ch.fails[id] ?? 0) + 1;
      if (g.ceil && (!ch.ceil[id] || g.ceil.m <= ch.ceil[id]) && g.ceil.m > (state.cleanBpm || 0)) {
        ch.ceil[id] = g.ceil.m;
        ch.edge![id] = g.ceil.e;
      }
      if (!g.done && g.next) {
        // a follow-up strictly between the base and this try, at once (the same episode)
        ch.pending = { itemId: id, bpm: g.next, back: P.back, ep: g.ep, follow: g.ep.follow };
        const lad: LadderResult = { state, next: { bpm: g.next, action: 'again' }, message: { en: `Close. ${chalFollowLabel(g.next, 'en')}.`, he: `קרוב. ${chalFollowLabel(g.next, 'he')}.` } };
        return { lad, chal: ch, next: { bpm: g.next, challenge: true, follow: g.ep.follow } };
      }
      chalEndEp(g.ep, ch, ch.takes, o.now, id, 'list');
      chalClose(g.ep, g, o.now);
      if (g.ep.own) chalOwnLog({ at: o.now, mod: 'list', mat: id, ask: P.back, bpm, k: 'fast', clean: false });
      const spot = g.g === 'local' && g.win ? (g.win as [number, number]) : undefined;
      const lad: LadderResult = { state, next: { bpm: P.back, action: 'again' }, message: g.ep.own ? { en: ownAfterLine(false, bpm, P.back, 'en'), he: ownAfterLine(false, bpm, P.back, 'he') } : spot ? { en: `Bars ${spot[0] + 1}–${spot[1] + 1} broke, the rest held — nothing lost. Back to ♩${P.back}.`, he: `תיבות ${spot[0] + 1}–${spot[1] + 1} נשברו, השאר החזיק — שום דבר לא ירד. חוזרים ל־⁦♩${P.back}⁩.` } : { en: `Too fast for now — nothing lost. Back to ♩${P.back}.`, he: `מהיר מדי בינתיים — שום דבר לא ירד. חוזרים ל־⁦♩${P.back}⁩.` } };
      return { lad, chal: ch, next: { bpm: P.back, challenge: false, ...(spot ? { spot } : {}) } };
    }
    chalEndEp(g.ep, ch, ch.takes, o.now, id, 'list');
    chalClose(g.ep, g, o.now);
    if (g.ep.own) chalOwnLog({ at: o.now, mod: 'list', mat: id, ask: P.back, bpm, k: 'fast', clean: true });
  }
  const lad = applyDrillTake(items, state, metrics, bpm, at, settings, opts);
  if (P) {
    // a clean challenge: evidence at its tempo (the ladder's own path above); the next take is the ladder's
    if (ch.ceil[id] && bpm >= ch.ceil[id]) {
      delete ch.ceil[id];
      delete ch.edge![id];
    }
    // "That's your level now": the next take stays at the challenge's tempo at least (never back under it)
    const at = Math.min(o.cap ?? Infinity, Math.max(lad.next.bpm, bpm));
    const message = P.ep?.own ? { en: ownAfterLine(true, bpm, at, 'en'), he: ownAfterLine(true, bpm, at, 'he') } : { en: `Challenge passed — clean at ♩${at}. That's your level now.`, he: `האתגר עבר — ⁦♩${at}⁩ נקי. זו הרמה שלכם עכשיו.` };
    return { lad: { ...lad, message, next: { ...lad.next, bpm: at } }, chal: ch, next: { bpm: at, challenge: false } };
  }
  ch.takes++;
  // §3.7: an own slower take is practice — logged, no tidy streak, no challenge after it (the learner asked for less)
  if (opts.own === 'slow') {
    chalOwnLog({ at: o.now, mod: 'list', mat: id, ask: o.ask ?? lad.next.bpm, bpm, k: 'slow', clean });
    ch.run = runCut(ch.run, id);
    return { lad, chal: ch, next: { bpm: lad.next.bpm, challenge: false } };
  }
  ch.run = runNext(ch.run, id, clean ? 'clean' : runVerdict(metrics, null), false);
  ch.recent = [...ch.recent!, clean].slice(-10);
  ch.same = ch.same && ch.same.bpm === bpm ? { bpm, n: ch.same.n + 1 } : { bpm, n: 1 };
  if (!clean) return { lad, chal: ch, next: { bpm: lad.next.bpm, challenge: false } };
  const n = Math.max(0.25, o.npb);
  const base = Math.max(bpm, lad.state.cleanBpm || 0);
  // the size (§3.6.3): the item's evidence (its stored takes through the shared estimator) and the material
  const ceil = ch.ceil[id] ? { m: ch.ceil[id], e: ch.edge?.[id] ?? base } : null;
  const sz = o.drill
    ? drillChalSize(o.drill, { base, target, st: lad.state, now: o.now, ceil, ...(o.cap ? { cap: o.cap } : {}), pace: o.pace })
    : chalSize({ base, target, mu: Math.log(base / target) + 0.1, sigma: 0.1, nps: (n * base) / 60, lam: 0, pace: o.pace, ceil, ...(o.cap ? { cap: o.cap } : {}) });
  const want = sz.bpm;
  // (never before the item's measuring take this session: I24)
  const coldPending = measureDue(lad.state, o.now) && !ch.measured!.includes(id);
  if (want > lad.next.bpm && chalDue(ch, { module: 'list', tidy: runClean(ch.run, id), takes: ch.takes, fails: ch.fails[id] ?? 0, seed: ch.startedAt, startedAt: ch.startedAt, now: o.now, minutes: o.minutes, recent: ch.recent, pace: o.pace, stuck: (ch.same?.n ?? 0) >= LIST_PLATEAU, mat: id, coldPending })) {
    const ep = chalOpen(sz, { module: 'list', mat: id, area: o.drill ? chalAreaOf(chalInstOf(o.drill)) : 'keys', base, target, lam: o.drill ? drillLambda(o.drill) : 0, ...(metrics.src ? { src: metrics.src } : {}) });
    ch.pending = { itemId: id, bpm: want, back: lad.next.bpm, ep };
    // announced before its count-in (the drills' words and the tempo chip's)
    const msg = { en: `${PHRASES.challenge.en} ${chalLabel(want, 'en')}.`, he: `${PHRASES.challenge.he} ${chalLabel(want, 'he')}.` };
    return { lad: { ...lad, message: msg }, chal: ch, next: { bpm: want, challenge: true } };
  }
  return { lad, chal: ch, next: { bpm: lad.next.bpm, challenge: false } };
}

/**
 * SPEC-PRACTICE-LOOP §3.7, the learner's own tempo on a list run (Licks, Encore's tempo stage): the coach's ask `ask` and
 * the learner's marks give the take (ownResolve, the one resolver). Faster arms a self-announced challenge on the item —
 * graded by applyListTake exactly as a challenge (no follow-up, a miss costs nothing); slower is practice (pass
 * `own: 'slow'` to applyListTake). A coach's challenge or follow-up waiting is played as it is. Pure: the screen arms a
 * copy for the take it starts.
 */
export function ownListTake(chal: ListChal, o: { drill: Drill; ask: number; steps: number; target: number; cap?: number; st?: ItemState; now: number; pace?: number; measuring?: boolean }): { chal: ListChal; plan: OwnPlan } {
  const coachChal = !!chal.pending && chal.pending.itemId === o.drill.itemId;
  const plan = ownResolve({ coach: o.ask, steps: o.steps, target: o.target, cap: o.cap, plain: !coachChal, measuring: o.measuring, hold: 'challenge' });
  if (plan.kind !== 'fast') return { chal, plan };
  const ep = drillOwnEp(o.drill, { module: 'list', base: o.ask, bpm: plan.bpm, target: o.target, st: o.st, now: o.now, pace: o.pace });
  return { chal: { ...chal, pending: { itemId: o.drill.itemId, bpm: plan.bpm, back: o.ask, ep } }, plan };
}
