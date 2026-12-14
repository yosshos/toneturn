// Time feel (docs/SPEC-VARIATION-STEPS.md §10, owner 2026-12-14): ahead of / behind / on the beat, measured on MIDI against
// the learner's own on-the-beat placement in a short baseline take played at the start of the session. Both the baseline
// and the take are read before the route's stored delay is subtracted (the delay added back), on raw beat positions (never
// the swing-straightened ones), so a constant calibration error and the learner's habitual rush or drag both cancel.
// The measure and the baseline are the shared engine's (drills/placement.ts, owner 2026-12-14: one implementation; the
// Drills `place` axis reads the same). In shadow like every constraint: it never changes a verdict.
// Pure.

import { FSI, LRI, PDI } from '../drills/isoLatin';
import { placeMeasure, TF, tfH, type TfBaseline } from '../drills/placement';

export { onBeatOffsets, TF, tfBaseline, tfH, tfMean, tfOffered, type TfBaseline } from '../drills/placement';

type T2 = { en: string; he: string };

export type TfRule = 'behind' | 'ahead' | 'centre';
/** The session's time-feel state (VaryCtx.tf): no baseline yet, the baseline is due now, valid, or unsteady this session. */
export type TfState = 'none' | 'due' | 'ok' | 'off';

export interface TfTake {
  /** Δ = the take's mean on-beat offset − the baseline's (ms, + = later than the learner's own beat). */
  delta: number;
  sd: number;
  n: number;
  /** Scored: n ≥ 12 on-beat notes and a tempo the rule is offered at (unscored is neutral, never a zero). */
  scored: boolean;
  kept: boolean;
}
/** A time-feel take against the baseline `b` (§10.3): the tight selection is ±(H + 45) ms around b. */
export function tfTake(raws: readonly number[], bpm: number, b: number, rule: TfRule): TfTake {
  // the one shared measure (drills/placement.ts); improvisation keeps its own window (§10.3: 20 ms to H, centre ±15)
  const H = tfH(bpm);
  const { delta, sd, n, scored, steady } = placeMeasure(raws, bpm, b);
  if (!scored) return { delta, sd, n, scored: false, kept: false };
  const kept =
    steady &&
    (rule === 'behind' ? delta >= TF.EDGE_MS - 1e-9 && delta <= H + 1e-9 : rule === 'ahead' ? -delta >= TF.EDGE_MS - 1e-9 && -delta <= H + 1e-9 : Math.abs(delta) <= TF.CENTRE_MS + 1e-9);
  return { delta, sd, n, scored: true, kept };
}

/** A new baseline is needed before the next time-feel take: its tempo is more than 15 % off, or the output route changed. */
export const tfRebaseline = (base: { bpm: number; route: string }, next: { bpm: number; route: string }): boolean =>
  base.route !== next.route || Math.abs(next.bpm - base.bpm) / Math.max(1, base.bpm) > TF.RETEMPO + 1e-9;

// ───────────────────────────── the lines (en / he; figures in their own isolates, no list inside one) ─────────────────────────────

const iso = (x: string | number): string => `${FSI}${x}${PDI}`;
const ltr = (x: string): string => `${LRI}${x}${PDI}`;
const r0 = (x: number): number => Math.round(Math.abs(x));

/** The baseline's ask. */
export const TF_BASELINE_ASK: T2 = { en: 'Improvise as usual, right on the beat.', he: 'אלתרו כרגיל, בדיוק על הפעמה.' };

/** The one line after an unsteady baseline (no ahead / behind rule this session); null for a valid one. */
export function tfUnsteadyLine(base: TfBaseline): T2 | null {
  if (base.valid) return null;
  const tail = { en: 'so no ahead / behind rule this session.', he: 'אז בסשן הזה בלי כלל ״לפני / אחרי הפעמה״.' };
  if (base.why === 'few')
    return base.n > 0
      ? { en: `Only ${base.n} notes landed on the beat (${TF.MIN_BASE} are needed to measure), ${tail.en}`, he: `רק ${iso(base.n)} צלילים נפלו על הפעמה (צריך ${iso(TF.MIN_BASE)} כדי למדוד), ${tail.he}` }
      : { en: `${TF.MIN_BASE} notes on the beat are needed to measure, ${tail.en}`, he: `צריך ${iso(TF.MIN_BASE)} צלילים על הפעמה כדי למדוד, ${tail.he}` };
  if (base.why === 'far') return { en: `Your on-the-beat take sat far from your usual, ${tail.en}`, he: `הנגינה על הפעמה הייתה רחוקה מהרגיל שלכם, ${tail.he}` };
  if (base.why === 'beat') return { en: `Your on-the-beat take sat a whole beat off the click, ${tail.en}`, he: `הנגינה על הפעמה זזה בפעמה שלמה מהקליק, ${tail.he}` };
  return { en: `Your on-the-beat take spread ±${r0(base.sd)} ms (steady is ±${TF.SD}), ${tail.en}`, he: `הנגינה על הפעמה התפזרה ב־${ltr(`±${r0(base.sd)} ms`)} (יציב זה ${ltr(`±${TF.SD}`)}), ${tail.he}` };
}

/**
 * The chip of a scored time-feel take: the measured shift and the aim ("Behind by 34 ms (aim 20–60)"). A spread past the
 * limit is named first. Never a bare "0 ms": a shift under 1 ms reads "right on your beat". Null when unscored (the chip
 * says nothing then).
 */
export function tfChip(t: TfTake, rule: TfRule, bpm: number): T2 | null {
  if (!t.scored) return null;
  const H = Math.round(tfH(bpm));
  const aim: T2 = rule === 'centre' ? { en: `aim ±${TF.CENTRE_MS}`, he: `היעד ${ltr(`±${TF.CENTRE_MS}`)}` } : { en: `aim ${TF.EDGE_MS}–${H}`, he: `היעד ${ltr(`${TF.EDGE_MS}–${H}`)}` };
  if (t.sd > TF.SD) return { en: `Spread ±${r0(t.sd)} ms (steady is ±${TF.SD})`, he: `פיזור ${ltr(`±${r0(t.sd)} ms`)} (יציב זה ${ltr(`±${TF.SD}`)})` };
  const d = r0(t.delta);
  if (d < 1) return { en: `Right on your beat (${aim.en})`, he: `בדיוק על הפעמה שלכם (${aim.he})` };
  return t.delta > 0
    ? { en: `Behind by ${d} ms (${aim.en})`, he: `מאחורי הפעמה ב־${ltr(`${d} ms`)} (${aim.he})` }
    : { en: `Ahead by ${d} ms (${aim.en})`, he: `לפני הפעמה ב־${ltr(`${d} ms`)} (${aim.he})` };
}

/** The information line (§10.4), once per session after the first time-feel take, on a route calibrated within 30 days:
 *  the absolute placement (b with the stored delay subtracted). Null under HABIT_MS (10 ms). Never gates or grades. */
export function tfInfoLine(absMs: number, habitMs = 10): T2 | null {
  const d = r0(absMs);
  if (d < habitMs) return null;
  return absMs < 0
    ? { en: `On the beat you sit ${d} ms early on average.`, he: `על הפעמה אתם בממוצע ${ltr(`${d} ms`)} מוקדם.` }
    : { en: `On the beat you sit ${d} ms late on average.`, he: `על הפעמה אתם בממוצע ${ltr(`${d} ms`)} מאוחר.` };
}
