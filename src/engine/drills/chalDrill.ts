// The drills' side of the one adaptive challenge (SPEC-PRACTICE-LOOP §3.6.1, §3.6.6): what the shared policy
// (../challenge.ts) reads from a drill item — the evidence (the shared tempo estimator replayed over the item's stored
// takes, not a second scorer), the material (notes a beat, λ from difficultyOf(…).D0, the instrument's speed scale), a
// take's graded measures (wrong notes per bar of the item's notation, the input path) — and one helper every drill
// module calls to size a challenge. Pure.

import { CHAL_W, chalAreaOfInst, chalBeta, chalInstOfId, chalEvidenceOf, chalLambda, chalOwnOpen, chalSize, type ChalEpisode, type ChalHistTake, type ChalInst, type ChalModule, type ChalSize, type ChalTakeIn } from '../challenge';
import { difficultyOf, drillInput } from '../encore/difficulty';
import { notesPerBeat } from './analyze';
import type { Drill, ItemState, TakeMetrics } from './types';

/** The drill's instrument as the challenge's speed scale (drums and voice never reach it: no challenge there). */
export function chalInstOf(d: Pick<Drill, 'spec'>): ChalInst {
  return chalInstOfId((d.spec as { instrument?: string }).instrument);
}
/** The course area of β (per learner and course area, shared with the piece coach). */
export const chalAreaOf = (inst: ChalInst): string => chalAreaOfInst(inst);

const lamMemo = new Map<string, number>();
/** λ of a drill: its tempo-free D (encore/difficulty.ts difficultyOf(drillInput(d), null).D0) in levels, memoized per item. */
export function drillLambda(d: Drill): number {
  const k = d.itemId;
  const m = lamMemo.get(k);
  if (m !== undefined) return m;
  let lam = 0;
  try {
    lam = chalLambda(difficultyOf(drillInput(d), null, chalInstOf(d)).D0);
  } catch {
    lam = 0;
  }
  if (lamMemo.size > 2000) lamMemo.clear();
  lamMemo.set(k, lam);
  return lam;
}

/** The item's stored takes for the evidence adapter: its clean tempo history (working and warm-up points), its cold and
 *  check takes with their verdicts, and the missed challenge it keeps as a ceiling. */
export function itemTakes(st: ItemState | undefined): ChalHistTake[] {
  if (!st) return [];
  const t = (at: string) => Date.parse(at) || 0;
  const out: ChalHistTake[] = [];
  for (const h of st.history ?? []) if (h.bpm > 0) out.push({ bpm: h.bpm, clean: true, at: t(h.at) });
  for (const c of st.cold ?? []) if (c.bpm > 0) out.push({ bpm: c.bpm, clean: c.clean, at: t(c.at) });
  for (const c of st.checks ?? []) if (c.bpm > 0) out.push({ bpm: c.bpm, clean: c.clean, at: t(c.at) });
  return out;
}

/** μ and σ of an item (log units of `target`): the shared estimator replayed over its stored takes plus this session's
 *  takes (`extra`, newest last). */
export function drillEvidence(st: ItemState | undefined, target: number, now: number, extra: readonly ChalHistTake[] = []): { mu: number; sigma: number } {
  const e = chalEvidenceOf([...itemTakes(st), ...extra], target, now);
  return { mu: e.mu, sigma: e.sigma };
}

/** The challenge's size for a drill item at the base ♩ (§3.6.3): the evidence jump and the material jump, softly the
 *  smaller, under the ceiling's bisection, the 120 % cap (or the module's cap). */
export function drillChalSize(d: Drill, o: { base: number; target: number; st?: ItemState; now: number; extra?: readonly ChalHistTake[]; ceil?: { m: number; e: number } | null; cap?: number; pace?: number; /** the take at the base was clean (a tidy streak; default true) */ cleanAtBase?: boolean }): ChalSize {
  const inst = chalInstOf(d);
  const ev = drillEvidence(o.st, o.target, o.now, o.extra);
  const npb = Math.max(0.25, notesPerBeat(d));
  // The drills' ladder climbs on its own rule (tempoRule), faster than the replayed estimate follows it: with the shared
  // estimator's steady-state variance a clean learner's μ settles ~13 % under the ladder's tempo, and Δ_E would be
  // negative for exactly the learner who should be challenged. A tidy clean streak at the base is evidence that the base
  // is at least the climb point (p ≥ pClimb 0.7, the piece scheduler's own ask, and its floor lift): μ ≥ u_b + w·logit(0.7).
  const ub = Math.log(o.base / o.target);
  const mu = o.cleanAtBase === false ? ev.mu : Math.max(ev.mu, ub + CHAL_W * Math.log(0.7 / 0.3));
  return chalSize({ base: o.base, target: o.target, mu, sigma: ev.sigma, nps: (npb * o.base) / 60, lam: drillLambda(d), inst, pace: o.pace, beta: chalBeta(chalAreaOf(inst)), ceil: o.ceil ?? null, ...(o.cap ? { cap: o.cap } : {}), st: Math.log(1.04) });
}

/** §3.7: the self-announced challenge of a drill item — the learner's own tempo `bpm` (♩) over the coach's ask `base` —
 *  with the item's evidence (the same adapter as drillChalSize) and its material. */
export function drillOwnEp(d: Drill, o: { module: ChalModule; base: number; bpm: number; target: number; st?: ItemState; now: number; extra?: readonly ChalHistTake[]; pace?: number; src?: 'midi' | 'mic' }): ChalEpisode {
  const inst = chalInstOf(d);
  const ev = drillEvidence(o.st, o.target, o.now, o.extra);
  const npb = Math.max(0.25, notesPerBeat(d));
  return chalOwnOpen({ module: o.module, mat: d.itemId, area: chalAreaOf(inst), base: o.base, bpm: o.bpm, target: o.target, mu: ev.mu, sigma: ev.sigma, nps: (npb * o.base) / 60, lam: drillLambda(d), inst, pace: o.pace, beta: chalBeta(chalAreaOf(inst)), st: Math.log(1.04), ...(o.src ? { src: o.src } : {}) });
}

/** A drill take as the grader reads it (§3.6.4): wrong notes per bar of the item's notation (localization), the input
 *  path (a microphone's false wrong notes subtracted), notes only on an uncalibrated output route. */
export function chalTakeOf(m: TakeMetrics, meter: number): ChalTakeIn {
  const unitErrors: Record<number, number> = {};
  const unitNotes: Record<number, number> = {};
  for (const r of m.perNote ?? []) {
    const bar = Math.floor((r.exp?.beat ?? 0) / Math.max(1, meter || 4));
    unitNotes[bar] = (unitNotes[bar] ?? 0) + 1;
    if (!r.ok) unitErrors[bar] = (unitErrors[bar] ?? 0) + 1;
  }
  const has = Object.keys(unitNotes).length > 0;
  // (every key right: the time alone broke, whatever it cost in the count)
  const timingBad = m.verdict !== 'clean' && m.wrong + m.missing === 0;
  return {
    clean: m.verdict === 'clean',
    acc: timingBad ? 1 : m.accuracy,
    timingOk: !timingBad,
    ...(has ? { unitErrors, unitNotes } : {}),
    ...(m.src === 'mic' ? { mic: true } : {}),
    ...(m.latUncal ? { notesOnly: true } : {}),
  };
}
