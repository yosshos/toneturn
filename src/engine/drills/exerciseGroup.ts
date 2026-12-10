// Owner 2026-12-08, retention at the exercise level across keys: once an exercise (its item id without the key) passed
// by the normal rule in one key, a key of it in the same fingering group passes in one session of clean takes at target
// (ladder.ts itemPass, `retainFrom`). The groups come from the scale fingering tables (generate.ts): the major / minor
// row of the key, the white-key row (C G D A E; A E D G C minor), B's, F's; the black keys by their left-hand row (the
// flat keys B♭ E♭ A♭ D♭ share one); for families with no fingering table, the key's accidentals: 0–3 or 4+.
// Pure; the one take path (applyDrillTake: the drill list and coach, licks in every key, Encore's tempo takes) stamps
// `retainFrom` (TakeOpts.retainFrom) from retentionFor, so every reader of itemPass sees the same pass.

import type { DrillSettings, ItemState, TakeMetrics } from './types';
import { MAJOR_FINGERING, MINOR_FINGERING } from './generate';
import { applyTake, itemPass, type LadderResult, type TakeOpts } from './ladder';
import { practiceSoFar } from '../measureSession';
import { chalBpm, chalCeilAfterMiss, chalCountStart, chalDue, chalLabel, type ChalCount } from '../challenge';
import { PHRASES } from './coachPhrases';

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
 * coach (Drills), lick practice in every key (LickTrainer) and Encore's tempo takes apply a take here — the item's
 * `retainFrom` comes from retentionFor over `items` (every item the learner has, the run's own takes included), then
 * the ladder's applyTake. No screen calls applyTake or retentionFor itself (tests/retentionSweep).
 */
export function applyDrillTake(items: Record<string, ItemState | undefined>, state: ItemState, metrics: TakeMetrics, bpm: number, at: string, settings: DrillSettings, opts: Omit<TakeOpts, 'retainFrom' | 'practice'> & { challenge?: boolean } = {}): LadderResult {
  // owner 2026-12-10 (one challenge app-wide, ../challenge.ts): a missed challenge costs nothing — no ladder take, no miss
  if (opts.challenge && metrics.verdict !== 'clean') return { state, next: { bpm, action: 'again' }, message: { en: '', he: '' } };
  const { challenge: _c, ...rest } = opts;
  opts = rest;
  const retainFrom = opts.test ? undefined : retentionFor(items, state.itemId, state.key);
  // owner 2026-12-09: the practice session so far, over every item (a session counts toward a pass with ≥ 3 takes in it)
  const practice = practiceSoFar([...Object.values(items).filter((x) => x && x.itemId !== state.itemId).map((x) => x!.takeLog), state.takeLog], at);
  return applyTake(state, metrics, bpm, at, settings, { ...opts, practice, ...(retainFrom ? { retainFrom } : {}) });
}

/** The challenge takes of a list run (Licks, Encore's tempo stage; the shared policy ../challenge.ts): the session's
 *  counters, clean takes in a row, missed challenges and the lowest missed one per item, and the challenge waiting. */
export interface ListChal extends ChalCount {
  startedAt: number;
  takes: number;
  tidy: number;
  fails: Record<string, number>;
  ceil: Record<string, number>;
  /** The next take is a challenge on `itemId` at BPM `bpm`; `back`: the ladder's own next tempo (where a miss returns). */
  pending?: { itemId: string; bpm: number; back: number };
}
export const listChalStart = (now = Date.now()): ListChal => ({ ...chalCountStart(), startedAt: now, takes: 0, tidy: 0, fails: {}, ceil: {} });

/**
 * One take of a list run with the shared challenge (owner 2026-12-10: one challenge app-wide). The take goes through
 * applyDrillTake as ever, except a missed challenge, which costs nothing: no ladder take, no miss, the next tempo is the
 * ladder's own from before it; its tempo is noted as the item's ceiling (the next challenge's size only). After a tidy
 * clean take the next one may be a challenge (`next.challenge`). `o.cap`: a hard top (Encore's goal); `o.npb`: notes a beat.
 */
export function applyListTake(items: Record<string, ItemState | undefined>, state: ItemState, metrics: TakeMetrics, bpm: number, at: string, settings: DrillSettings, opts: Omit<TakeOpts, 'retainFrom' | 'practice'>, chal: ListChal, o: { npb: number; minutes: number; now: number; cap?: number }): { lad: LadderResult; chal: ListChal; next: { bpm: number; challenge: boolean } } {
  const ch: ListChal = { ...chal, fails: { ...chal.fails }, ceil: { ...chal.ceil } };
  const id = state.itemId;
  const P = ch.pending?.itemId === id && Math.abs(ch.pending.bpm - bpm) < 0.5 ? ch.pending : undefined;
  delete ch.pending;
  const clean = metrics.verdict === 'clean';
  if (P && !clean) {
    ch.fails[id] = (ch.fails[id] ?? 0) + 1;
    const c = chalCeilAfterMiss(ch.ceil[id], bpm, state.cleanBpm || 0);
    if (c !== undefined) ch.ceil[id] = c;
    const lad: LadderResult = { state, next: { bpm: P.back, action: 'again' }, message: { en: `Too fast for now — nothing lost. Back to ♩${P.back}.`, he: `מהיר מדי בינתיים — שום דבר לא ירד. חוזרים ל־♩${P.back}.` } };
    return { lad, chal: ch, next: { bpm: P.back, challenge: false } };
  }
  const lad = applyDrillTake(items, state, metrics, bpm, at, settings, opts);
  if (P) {
    // a clean challenge: evidence at its tempo (the ladder's own path above); the next take is the ladder's
    if (ch.ceil[id] && bpm >= ch.ceil[id]) delete ch.ceil[id];
    // "That's your level now": the next take stays at the challenge's tempo at least (never back under it)
    const at = Math.min(o.cap ?? Infinity, Math.max(lad.next.bpm, bpm));
    const message = { en: `Challenge passed — clean at ♩${at}. That's your level now.`, he: `האתגר עבר — ♩${at} נקי. זו הרמה שלכם עכשיו.` };
    return { lad: { ...lad, message, next: { ...lad.next, bpm: at } }, chal: ch, next: { bpm: at, challenge: false } };
  }
  ch.takes++;
  ch.tidy = clean ? ch.tidy + 1 : 0;
  const n = Math.max(0.25, o.npb);
  const want = clean ? chalBpm(Math.max(bpm, lad.state.cleanBpm || 0), n, ch.ceil[id] ? (ch.ceil[id] * n) / 60 : 0, o.cap) : 0;
  if (want > lad.next.bpm && chalDue(ch, { module: 'list', tidy: ch.tidy, takes: ch.takes, fails: ch.fails[id] ?? 0, seed: ch.startedAt, startedAt: ch.startedAt, now: o.now, minutes: o.minutes })) {
    ch.pending = { itemId: id, bpm: want, back: lad.next.bpm };
    // announced before its count-in (the drills' words and the tempo chip's)
    const msg = { en: `${PHRASES.challenge.en} ${chalLabel(want, 'en')}.`, he: `${PHRASES.challenge.he} ${chalLabel(want, 'he')}.` };
    return { lad: { ...lad, message: msg }, chal: ch, next: { bpm: want, challenge: true } };
  }
  return { lad, chal: ch, next: { bpm: lad.next.bpm, challenge: false } };
}
