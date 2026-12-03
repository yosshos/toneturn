// SPEC-SUNG-TIME §4.1, §13.3, §15.2, §16.1–16.2, §17, §18.1, §19: the tempo ladder for reviews of fast sung runs.
//
// A review of a fast run (an `srun` tag at a run level of 3.3 notes a second or more) is sung at the level's rung of
// 60 %, 80 % or 100 % of its tempo. A slowed question never touches the rating, the review queue or the mistakes list
// (progress.resultFromSession filters it); only a 100 % question counts as usual. At the end of the session the rungs
// move: a first-try pass climbs a rung, two misses in a row at one rung (across sessions) step down, never below 60 %;
// a miss at 100 % goes back to 80 %. A pass only on the second try leaves the rung as it was. Pure.

import type { Question } from './lesson';
import { RUN_LEVELS } from './runs';
import type { QuestionRecord } from './session';

export type Rung = 0.6 | 0.8 | 1;
export const RUNGS: readonly Rung[] = [0.6, 0.8, 1];
/** A fresh device (or level) starts slow. */
export const FIRST_RUNG: Rung = 0.6;
/** A fast run: a run level of this many notes a second or more (RUN_LEVELS 3 and up). */
export const FAST_RUN_NPS = 3.3;

export interface RungState {
  rung: Rung;
  /** Misses in a row at this rung (two step down). */
  misses: 0 | 1;
}
/** By run level (stored on the device: toneturn.runRung.v1). */
export type RunRungs = Record<number, RungState>;

export type RungResult = 'pass' | 'miss' | 'none';
export interface RungOutcome {
  level: number;
  rung: Rung;
  result: RungResult;
}

const isRung = (x: unknown): x is Rung => x === 0.6 || x === 0.8 || x === 1;
const up = (r: Rung): Rung => RUNGS[Math.min(RUNGS.length - 1, RUNGS.indexOf(r) + 1)];
const down = (r: Rung): Rung => RUNGS[Math.max(0, RUNGS.indexOf(r) - 1)];

/** The rung a level's review is built at. */
export const rungFor = (stored: RunRungs | undefined, level: number): Rung => stored?.[level]?.rung ?? FIRST_RUNG;

/** The stored value, checked (anything malformed is dropped). */
export function parseRunRungs(raw: unknown): RunRungs {
  const out: RunRungs = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const level = Number(k);
    const s = v as Partial<RungState> | null;
    if (!Number.isInteger(level) || level < 1 || !s || !isRung(s.rung)) continue;
    out[level] = { rung: s.rung, misses: s.misses === 1 ? 1 : 0 };
  }
  return out;
}

/** One outcome per run question built with a rung (a review of a fast run), from the session's records (§17, §19). */
export function rungOutcomes(questions: readonly Question[], records: readonly Pick<QuestionRecord, 'outcome'>[]): RungOutcome[] {
  const out: RungOutcome[] = [];
  questions.forEach((q, i) => {
    if (q.kind !== 'sing-run' || !isRung(q.run.rung)) return;
    const o = records[i]?.outcome;
    out.push({ level: q.run.level, rung: q.run.rung, result: o === 'correct' ? 'pass' : o === 'revealed' ? 'miss' : 'none' });
  });
  return out;
}

/**
 * Review fix 2: the workshop once stored misses under the slowed speed (`srun:…:2.4:echo` at a 4 n/s level). Reviews
 * now rebuild a fast level at its own speed, so such a key would never be answered and stay due for ever. The key a
 * fast-level srun tag belongs to: the level's own speed in place of the stored one. Other tags unchanged.
 */
export function canonicalRunTag(key: string): string {
  if (!key.startsWith('srun:')) return key;
  const p = key.split(':');
  const def = RUN_LEVELS[Number(p[2]) - 1];
  if (p.length < 7 || !def || def.nps < FAST_RUN_NPS || Number(p[5]) === def.nps) return key;
  p[5] = String(def.nps);
  return p.join(':');
}

/** Review entries with every fast-level srun key at its canonical key; two entries of one key keep the earlier due.
 *  Pure and idempotent; entries of other tags pass through untouched and in order. */
export function mergeRunReviewKeys<T extends { key: string; addedAt: string; due?: string }>(items: readonly T[]): T[] {
  const out: T[] = [];
  const at = new Map<string, number>();
  for (const e of items) {
    if (!e.key.startsWith('srun:')) {
      out.push(e);
      continue;
    }
    const key = canonicalRunTag(e.key);
    const ne = key === e.key ? e : { ...e, key };
    const k = at.get(key);
    if (k === undefined) {
      at.set(key, out.length);
      out.push(ne);
    } else if ((ne.due ?? ne.addedAt) < (out[k].due ?? out[k].addedAt)) out[k] = ne;
  }
  return out;
}

const WORST: Record<RungResult, number> = { miss: 2, pass: 1, none: 0 };

/** The rungs after a session. Two questions at one level: the worse result wins. */
export function nextRungs(stored: RunRungs, outcomes: readonly RungOutcome[]): RunRungs {
  const byLevel = new Map<number, RungOutcome>();
  for (const o of outcomes) {
    const prev = byLevel.get(o.level);
    if (!prev || WORST[o.result] > WORST[prev.result]) byLevel.set(o.level, o);
  }
  const out: RunRungs = { ...stored };
  for (const [level, o] of byLevel) {
    if (o.result === 'none') continue;
    const misses = stored[level]?.misses ?? 0;
    if (o.rung === 1) out[level] = o.result === 'pass' ? { rung: 1, misses: 0 } : { rung: 0.8, misses: 0 };
    else if (o.result === 'pass') out[level] = { rung: up(o.rung), misses: 0 };
    else out[level] = misses >= 1 ? { rung: down(o.rung), misses: 0 } : { rung: o.rung, misses: 1 };
  }
  return out;
}
