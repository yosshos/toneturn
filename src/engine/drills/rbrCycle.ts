// The three-engine cycle of a reharm rule (docs/SPEC-REHARM.md v2 §5–§6): rules × tempo × variation axes, per rule × key.
// Pure. This module owns only the stage step (S1 → S2 → S3 → S4) and the rubato spot-fix; the tempo ladder is the drill
// tempo engine on the plain item (`ItemState`, frozen pass rule) and the axes are the one variation engine (combo items).
//
//   S1  single note / short cell, untimed — 1 clean take opens S2 (note-scope rules of L0–L1: straight to S4)
//   S2  a 4-bar phrase, untimed, with spot-fix — the piece coach's frame (initPlan / recordRep / troubleOf / segment) on
//       the phrase as a Piece; a broken bar becomes a spot (the bar ± one neighbour, inside its segment) until clean,
//       then the phrase again — 1 clean phrase run opens S3 on a NEW tune
//   S3  the whole tune, the same — 1 clean whole run opens S4 (the plan is dropped)
//   S4  the plain item in tempo (the tempo ladder; its own first take untimed); the frozen item pass
//   S5  combination items (`k-rbr-N:x-…`) from the item pass on, one axis at a time (exprOpen, kCap): the variation engine
//
// State (no new store): `ItemState.rbrStage` and `ItemState.rbrPlan` (the rubato stage's PlanState, keyed by its tune;
// deleted at the stage's clean run). Untimed S1–S3 takes never reach the item's target tempo, so they never make an item
// pass and never cover a key (axisRank `counting` sees no record). Only the rule's FIRST key runs S1–S3; every later
// key of the rule enters at S4. Deviation from SPEC §6.2 (listed in the build report): the rubato PlanState lives on the
// ItemState record, not in the piece store, so no piece reader can ever see it (no `rbr:` filter needed).

import { initPlan, recordRep, segment, troubleOf, type PlanState, type RepResult, type Task } from '../piece/coach';
import type { Piece, PieceBar, PieceNote } from '../piece/score';
import { countNoun } from '../plural';
import { RBR_BY_ID } from '../reharmRules';
import { skipsRubatoStages, type RbMaterial, type RbStage } from './rbrDrills';

type T2 = { en: string; he: string };
const iso = (s: string): string => `⁨${s}⁩`;

/** What the cycle keeps on the plain item's ItemState (both optional; absent = a fresh item at S1). */
export interface RbCycleFields {
  rbrStage?: RbStage;
  rbrPlan?: { key: string; tune: string; stage: 2 | 3; plan: PlanState; spot?: [number, number] | null };
}

/** The stage a key of a rule starts at: S0 in the rule's first key (SOLO v0.6 §10.1, the scaffold before S1), S4 in every
 *  later key (SPEC §6.3 "per key"). */
export function entryStage(firstKeyDone: boolean): RbStage {
  return firstKeyDone ? 4 : 0;
}

/** The piece-coach plan key of a rubato stage (SPEC §6.2). */
export const rbPlanKey = (step: string, tune: string, key: number): string => `rbr:${step}:${tune}:${key}`;

/** The material as a Piece (the melody, its bars): the piece coach's frame reads it. */
export function rbPiece(mat: RbMaterial, title = 'reharm'): Piece {
  const nb = Math.max(1, Math.round(mat.beats / mat.meter));
  const bars: PieceBar[] = Array.from({ length: nb }, (_, i) => ({ number: String(i + 1), start: i * mat.meter, beats: mat.meter, sig: [mat.meter, 4] }));
  const notes: PieceNote[] = mat.melody.map((n) => ({ midi: n.midi, start: n.beat, dur: n.dur, bar: Math.min(nb - 1, Math.floor(n.beat / mat.meter + 1e-6)), hand: 'R' }) as PieceNote);
  return { title, bars, notes, fifths: 0, source: 'midi' };
}

/** One graded rubato take, as the piece coach reads it: the share of slots kept, untimed, the broken bars. */
export function repOf(take: { kept: number; of: number; trouble: number[] }): RepResult {
  const barErrors: Record<number, number> = {};
  for (const b of take.trouble) barErrors[b] = 2; // "2+ wrong notes" marks the bar failed (troubleOf)
  return { acc: take.of ? take.kept / take.of : 1, timingOk: true, errorBar: take.trouble[0] ?? null, ...(take.trouble.length ? { barErrors } : {}) };
}

/** The open trouble bars of a rubato plan: failed more often than passed since (troubleOf). */
export const openTrouble = (plan: PlanState): number[] =>
  Object.entries(troubleOf(plan))
    .filter(([, t]) => t.fails > t.clean)
    .map(([b]) => Number(b))
    .sort((a, b) => a - b);

/** The spot for a broken bar: the bar ± one neighbour, inside its segment (segment() gives the phrase boundaries). */
export function spotOf(p: Piece, bar: number): [number, number] {
  const seg = segment(p, 60, p.bars.length <= 8 ? 2 : 4).find((s) => bar >= s.from && bar <= s.to) ?? { from: 0, to: p.bars.length - 1 };
  const from = Math.max(seg.from, bar - 1);
  const to = Math.min(seg.to, bar + 1);
  return [from, Math.max(from, to)];
}

export interface RbCycleStep {
  /** The fields to store on the ItemState after the take. */
  fields: RbCycleFields;
  /** The next take: its stage, scope bars (null = the whole material) and the tune it must keep. */
  next: { stage: RbStage; spot: [number, number] | null; tune?: string };
  /** One line: measured vs target and the next step (memory never-bare-not-yet). */
  line: T2;
}

const T = (en: string, he: string): T2 => ({ en, he });
const bars = (xs: number[]): T2 => {
  const n = xs.map((b) => String(b + 1));
  const en = n.length === 1 ? `bar ${n[0]}` : `bars ${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
  const he = n.length === 1 ? `תיבה ${n[0]}` : `תיבות ${n.slice(0, -1).join(', ')} ו־${n[n.length - 1]}`;
  return T(en, he);
};

/**
 * One take of the cycle. `take` = the graded take (analyzeRbrTake's `rbr`), `clean` its verdict, `mat` its material,
 * `scope` = the bars it covered (null = all). Returns the new stage fields and the next take. S4 and later: the cycle
 * only reports the stage (the tempo engine decides the take).
 */
export function cycleStep(o: {
  rule: string;
  step: string;
  key: number;
  fields: RbCycleFields;
  mat: RbMaterial;
  take: { kept: number; of: number; trouble: number[] };
  clean: boolean;
  scope: [number, number] | null;
  now: Date;
  /** The next tempo (♩), for the clean whole run's line. */
  tempo?: number;
}): RbCycleStep {
  const rule = RBR_BY_ID.get(o.rule)!;
  const stage = o.fields.rbrStage ?? 1;
  // S0 (SOLO v0.6 §10.1): the app plays the melody, the learner only the chords, untimed. One clean take opens S1; the
  // take never passes the item, never covers a key and never writes an also-record (untimed, and no LH part is read)
  if (stage === 0)
    return o.clean
      ? { fields: { rbrStage: 1 }, next: { stage: 1, spot: null }, line: T('The chords hold. Next: you play the melody too, no click.', 'האקורדים נשמרים. הבא: גם המנגינה אצלכם, בלי קליק.') }
      : { fields: { rbrStage: 0 }, next: { stage: 0, spot: null }, line: T('Again: the app plays the melody, you play the chords.', 'שוב: האפליקציה מנגנת את המנגינה, ואתם את האקורדים.') };
  if (stage >= 4) return { fields: { rbrStage: 4 }, next: { stage: 4, spot: null }, line: T('In tempo.', 'בטמפו.') };
  if (stage === 1) {
    if (!o.clean) return { fields: { rbrStage: 1 }, next: { stage: 1, spot: null }, line: T('Again, no click: a fresh note.', 'שוב, בלי קליק: צליל חדש.') };
    if (skipsRubatoStages(rule)) return { fields: { rbrStage: 4 }, next: { stage: 4, spot: null }, line: T('The rule holds. Next: the same rule in tempo.', 'הכלל נשמר. הבא: אותו כלל בטמפו.') };
    return { fields: { rbrStage: 2 }, next: { stage: 2, spot: null }, line: T('The rule holds. Next: a 4-bar phrase, no click.', 'הכלל נשמר. הבא: משפט של 4 תיבות, בלי קליק.') };
  }
  // S2 / S3: the piece coach's frame on this tune
  const tune = o.mat.tune?.id ?? o.mat.id;
  const pkey = rbPlanKey(o.step, tune, o.key);
  const p = rbPiece(o.mat, pkey);
  const day = o.now.toISOString().slice(0, 10);
  const held = o.fields.rbrPlan && o.fields.rbrPlan.key === pkey ? o.fields.rbrPlan.plan : initPlan(p, { target: 60 }, day, pkey);
  const [from, to] = o.scope ?? [0, p.bars.length - 1];
  const task: Task = { chunk: held.chunks[0]?.id ?? 'c0', kind: o.scope ? 'trouble' : 'chunk', from, to, tempo: 0, spot: 'free' };
  const { state } = recordRep(held, task, repOf(o.take), o.now);
  const whole = !o.scope || (from === 0 && to === p.bars.length - 1);
  const n = p.bars.length;
  if (o.clean && whole) {
    // the clean run: the plan is dropped; S2 → S3 (a new tune), S3 → S4
    const nx = (stage + 1) as RbStage;
    const kept: T2 = n === 1 ? { en: 'The bar keeps the rule.', he: 'התיבה שומרת על הכלל.' } : { en: `All ${countNoun(n, 'bars', 'en')} keep the rule.`, he: `כל ${n} התיבות שומרות על הכלל.` };
    return {
      fields: { rbrStage: nx },
      next: { stage: nx, spot: null },
      line:
        nx === 4
          ? T(`${kept.en} Next: the same rule${o.tempo ? ` at ♩${o.tempo}` : ' in tempo'}.`, `${kept.he} הבא: אותו כלל${o.tempo ? ` ב־${iso(`♩${o.tempo}`)}` : ' בטמפו'}.`)
          : T(`${kept.en} Next: a whole tune, no click.`, `${kept.he} הבא: שיר שלם, בלי קליק.`),
    };
  }
  const open = openTrouble(state).filter((b) => b < n);
  const spot = open.length ? spotOf(p, open[0]) : null;
  const fields: RbCycleFields = { rbrStage: stage, rbrPlan: { key: pkey, tune, stage: stage as 2 | 3, plan: state, spot } };
  const keptBars = n - new Set(o.take.trouble).size;
  const line = spot
    ? T(`${keptBars} of ${countNoun(n, 'bars', 'en')} keep the rule; ${bars(open).en} next, no click.`, `${keptBars} מתוך ${countNoun(n, 'תיבות', 'he')} שומרות על הכלל; עכשיו ${bars(open).he}, בלי קליק.`)
    : T(`The spot is clean. Next: the whole ${stage === 2 ? 'phrase' : 'tune'} again, no click.`, `המקום נקי. הבא: ${stage === 2 ? 'כל המשפט' : 'כל השיר'} שוב, בלי קליק.`);
  return { fields, next: { stage, spot, tune }, line };
}
