// Time feel (docs/SPEC-VARIATION-STEPS.md §10, owner 2026-12-14): ahead of / behind / on the beat, measured on MIDI against
// the learner's own on-the-beat placement in a short baseline take played at the start of the session. Both the baseline
// and the take are read before the route's stored delay is subtracted (the delay added back), on raw beat positions (never
// the swing-straightened ones), so a constant calibration error and the learner's habitual rush or drag both cancel.
// Improvisation only until the 2027-01-08 review (owner Q4); in shadow like every constraint: it never changes a verdict.
// Pure.

import { FSI, LRI, PDI } from '../drills/isoLatin';

type T2 = { en: string; he: string };

/** §10 constants. [A] owner: the 20–60 ms window, the ±30 ms steadiness limit (Q3). The rest are guesses calibrated in
 *  shadow until the 2027-01-08 review (§15 item 17). */
export const TF = {
  /** Steadiness limit for the baseline and the take (ms, SD): latency.ts STEADY.SD_MAX, owner Q3. */
  SD: 30,
  /** Coarse on-beat selection (beats either side of a whole beat). */
  COARSE: 0.25,
  /** Tight selection around the baseline's own median (ms): drops anticipations and 16ths. */
  TIGHT_MS: 45,
  /** On-beat notes a baseline needs. */
  MIN_BASE: 8,
  /** On-beat notes a take needs (fewer: unscored, never failed). */
  MIN_TAKE: 12,
  /** A baseline further than this share of a beat from the click is a beat offset, not a placement. */
  MAX_BEAT: 0.45,
  /** With GUARD_N or more valid baselines on the route, a new one further than this from their median is refused. */
  GUARD_MS: 40,
  GUARD_N: 3,
  /** Not offered above this tempo: the window is too narrow to aim at. */
  MAX_BPM: 220,
  /** The centre rule: |Δ| within this. */
  CENTRE_MS: 15,
  /** The near edge of the ahead / behind window. */
  EDGE_MS: 20,
  /** The far edge: min(HMAX, HSHARE × the beat). */
  HMAX: 60,
  HSHARE: 0.15,
  /** A take this much faster or slower than the baseline needs a new baseline. */
  RETEMPO: 0.15,
  /** The baseline's length in bars. */
  BASE_BARS: 4,
  /** The information line's calibration age limit (days). */
  INFO_DAYS: 30,
} as const;

export type TfRule = 'behind' | 'ahead' | 'centre';
/** The session's time-feel state (VaryCtx.tf): no baseline yet, the baseline is due now, valid, or unsteady this session. */
export type TfState = 'none' | 'due' | 'ok' | 'off';

const beatMsOf = (bpm: number): number => 60000 / Math.max(1, bpm);
/** The window's far edge H (ms): 60 ms up to ♩150, scaled down above. */
export const tfH = (bpm: number): number => Math.min(TF.HMAX, TF.HSHARE * beatMsOf(bpm));
/** Time-feel rules are offered at this tempo. */
export const tfOffered = (bpm: number): boolean => bpm > 0 && bpm <= TF.MAX_BPM;

/**
 * The on-beat offsets (ms, + = late) of raw beat positions: the coarse selection, within ±0.25 beat of a whole beat moved
 * by `centerMs` — the baseline's centre is the route's stored delay (the raw onsets carry it; the selection still sits on
 * the calibrated click even when the calibration is off by a large share of a beat), a take's centre is its baseline b.
 */
export function onBeatOffsets(raws: readonly number[], bpm: number, centerMs = 0): number[] {
  const bm = beatMsOf(bpm);
  const c = centerMs / bm;
  return raws.filter((r) => Math.abs(r - c - Math.round(r - c)) <= TF.COARSE + 1e-9).map((r) => (r - Math.round(r - c)) * bm);
}
const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};
function stats(ds: readonly number[]): { m: number; s: number; n: number } {
  const n = ds.length;
  if (!n) return { m: 0, s: 0, n: 0 };
  const m = ds.reduce((a, d) => a + d, 0) / n;
  return { m, s: Math.sqrt(ds.reduce((a, d) => a + (d - m) ** 2, 0) / n), n };
}

/**
 * The baseline's coarse centre (ms): the placement that holds the most onsets within ±45 ms, searched within 0.3 beat of
 * the stored delay (a route mis-set by up to 0.3 beat — 150 ms at ♩120 — still finds the on-beat notes; ties: nearest the
 * stored delay). On-the-beat notes cluster; the off-beat 8ths sit at least a third of a beat away.
 */
function baseCentre(raws: readonly number[], bpm: number, storedMs: number): number {
  const bm = beatMsOf(bpm);
  let best = { c: storedMs, k: -1 };
  for (let c = storedMs - 0.3 * bm; c <= storedMs + 0.3 * bm + 1e-9; c += 5) {
    const k = raws.filter((r) => {
      const x = (r - c / bm - Math.round(r - c / bm)) * bm;
      return Math.abs(x) <= TF.TIGHT_MS;
    }).length;
    if (k > best.k || (k === best.k && Math.abs(c - storedMs) < Math.abs(best.c - storedMs))) best = { c, k };
  }
  return best.c;
}
export interface TfBaseline {
  /** Mean on-beat offset (ms, + = late), the stored delay added back. */
  b: number;
  /** Its SD (ms) and the on-beat notes kept. */
  sd: number;
  n: number;
  bpm: number;
  valid: boolean;
  /** Why not valid: the spread, too few on-beat notes, a beat offset, far from the learner's usual. */
  why?: 'spread' | 'few' | 'beat' | 'far';
}
/**
 * The baseline take's measure (§10.2): coarse selection, then the notes within ±45 ms of their own median; valid with
 * n ≥ 8, SD ≤ 30 ms, |b| ≤ 0.45 beat; with 3 or more valid baselines on the route (`prior`: their b), one further than
 * 40 ms from their median is refused (the gaming guard). `raws`: the line's raw beat positions with the delay added back;
 * `storedMs`: that stored delay (the coarse selection's centre only, never the measure).
 */
export function tfBaseline(raws: readonly number[], bpm: number, prior: readonly number[] = [], storedMs = 0): TfBaseline {
  const ds = onBeatOffsets(raws, bpm, baseCentre(raws, bpm, storedMs));
  const med = median(ds);
  const { m, s, n } = stats(ds.filter((d) => Math.abs(d - med) <= TF.TIGHT_MS));
  const r = (x: number) => Math.round(x * 10) / 10;
  const out: TfBaseline = { b: r(m), sd: r(s), n, bpm, valid: false };
  if (n < TF.MIN_BASE) return { ...out, why: 'few' };
  if (s > TF.SD + 1e-9) return { ...out, why: 'spread' };
  if (Math.abs(m) > TF.MAX_BEAT * beatMsOf(bpm)) return { ...out, why: 'beat' };
  if (prior.length >= TF.GUARD_N && Math.abs(m - median(prior)) > TF.GUARD_MS) return { ...out, why: 'far' };
  return { ...out, valid: true };
}

export interface TfTake {
  /** Δ = the take's mean on-beat offset − the baseline's (ms, + = later than the learner's own beat). */
  delta: number;
  sd: number;
  n: number;
  /** Scored: n ≥ 12 on-beat notes and a tempo the rule is offered at (unscored is neutral, never a zero). */
  scored: boolean;
  kept: boolean;
}
/** The line's own on-beat placement (ms, + = late): the tight-selection mean about the median, for grading a time-feel
 *  take with its placement removed (§10.5 guard 2). 0 under 4 on-beat notes. */
export function tfMean(raws: readonly number[], bpm: number): number {
  const ds = onBeatOffsets(raws, bpm);
  const med = median(ds);
  const { m, n } = stats(ds.filter((d) => Math.abs(d - med) <= TF.TIGHT_MS));
  return n >= 4 ? Math.round(m * 10) / 10 : 0;
}
/** A time-feel take against the baseline `b` (§10.3): the tight selection is ±(H + 45) ms around b. */
export function tfTake(raws: readonly number[], bpm: number, b: number, rule: TfRule): TfTake {
  const H = tfH(bpm);
  const ds = onBeatOffsets(raws, bpm, b).filter((d) => Math.abs(d - b) <= H + TF.TIGHT_MS);
  const { m, s, n } = stats(ds);
  const delta = Math.round((m - b) * 10) / 10;
  const sd = Math.round(s * 10) / 10;
  if (n < TF.MIN_TAKE || !tfOffered(bpm)) return { delta, sd, n, scored: false, kept: false };
  const steady = s <= TF.SD + 1e-9;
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
