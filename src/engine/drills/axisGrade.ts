// Grading a multi-axis take (SPEC-VARIATIONS v2 §5.1, §6.3; SPEC-LEVELS-BY-COMBINATION §6A.1–§6A.5; owner 2026-12-14):
//   - ONE verdict per axis of the take's combination (`goal.expr`), each against its own threshold, relative to the
//     learner's calibrated velocity span (no absolute velocity is ever a target);
//   - the take is clean only when the notes, the tempo and every measured axis are met (conjunctive, R7): analyzeTouch
//     turns each missed axis into a factor over the clean limit;
//   - the feedback: one line per missed axis, worst first (shortfall ÷ the threshold's own width; ties by the larger
//     load), measured vs target, at most 2 shown; one green line for the met ones;
//   - the credit: each verdict to its own sub-area, weighted by the load the other axes added (load.ts verdictWeight);
//     a miss under load never writes to the axis's single-axis record (each combination is its own item);
//   - `weakestAxis(take)`: the seam the step-down (SPEC-VARIATION-STEPS, built separately) calls.
// The measures reuse touch.ts's primitives (fit, the span, the dynamic bands) and its thresholds. Pure.

import type { Drill, DrillCalibration, Dyn, ItemState, NoteResult } from './types';
import type { T2 } from './coachPhrases';
import type { PedalEvent } from './pedal';
import { dynBand, fit, velSpan } from './touch';
import { AXIS_INFO, SWING_RATIO, exprMark, exprName, type ExprAxis, type ExprCombo, type ExprValue } from './expr';
import { axisCost, rhoOthers, verdictWeight, type LoadIn } from './load';
import { PLACE_TARGET_MS, PLACE_WINDOW_MS, placeAim, placeKept, placeMeasure, placeRaws, TF } from './placement';
import { LRI, PDI, tempoMark } from './isoLatin';
import { countNoun } from '../plural';
import { MT_TOP_OUT, steadyShare } from '../../i18n/measureText';

/** The thresholds (one table; the tests read these). Values from touch.ts / MEASUREMENT-AUDIT unless marked guess. */
export const AXIS_THRESH = {
  /** A staccato note is held ≤ 60 % of the gap to the next note of its hand, on ≥ 80 % of the notes (touch.ts G1). */
  stacR: 0.6,
  share: 0.8,
  /** Portato 0.6 < r ≤ 0.9 (guess, VAR §2.4). */
  portatoR: 0.9,
  /** Legato: the note held to within 10 ms of the next (touch.ts slur check). */
  legatoMs: 10,
  /** A loudness shape: R² ≥ 0.6 and a change ≥ ½ the span (MEASUREMENT-AUDIT E1–E3); the start band on 3 notes (guess). */
  shapeR2: 0.6,
  shapeRange: 0.5,
  startNotes: 3,
  /** An even level: ≥ 85 % of the notes in the level's band (analyze E4). */
  levelShare: 0.85,
  /** An accent (or a louder hand / top note) stands ≥ max(8, 10 % of the span) over its neighbours (touch.ts G9). */
  accentMin: 8,
  accentSpan: 0.1,
  /** Balance on ≥ ¾ of the bars (guess). */
  balanceShare: 0.75,
  /** Swing: the value's target ± 0.05 (touch.ts swingBand's ratio form). */
  swingTol: 0.05,
  /** The click thinned: the tempo drift under 4 % (touch.ts drift line). */
  drift: 0.04,
} as const;

export interface AxisVerdict {
  axis: ExprAxis;
  value: string;
  from?: Dyn;
  /** Met on this take. */
  ok: boolean;
  /** 1 = measured on this input; 0 = not (the microphone): it neither blocks nor counts (§6A.2). */
  n: 0 | 1;
  /** The measured number in the axis's own unit (logged for calibration, §6A.1 C1–C5). */
  m?: number;
  /** Shortfall ÷ the threshold's width (0 when met): the feedback order (§6A.3). */
  sev: number;
  /** One short line naming measured vs target. */
  line: T2;
}

const med = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (x: number) => Math.round(x * 100);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface Ctx {
  drill: Drill;
  per: NoteResult[];
  cal?: DrillCalibration;
  span: number;
  pedal?: PedalEvent[];
  swing?: { ratio: number; sd: number } | null;
  drift?: { from: number; to: number } | null;
  bpm?: number;
}
type Hand = 'R' | 'L';
const handsOf = (d: Drill): Hand[] => (['R', 'L'] as Hand[]).filter((h) => d.notes.some((n) => n.hand === h));
/** A hand's onsets in order: the loudest played velocity, its first on / off, its note indexes. */
function onsets(c: Ctx, h: Hand): { idx: number[]; beat: number; vel: number | null; on: number | null; off: number | null; accent: boolean }[] {
  const m = new Map<number, { idx: number[]; beat: number; vel: number | null; on: number | null; off: number | null; accent: boolean }>();
  c.drill.notes.forEach((n, i) => {
    if (n.hand !== h) return;
    const k = Math.round(n.beat * 1e4);
    const o = m.get(k) ?? { idx: [], beat: n.beat, vel: null, on: null, off: null, accent: false };
    o.idx.push(i);
    if (n.accent) o.accent = true;
    const p = c.per[i]?.played;
    if (p) {
      o.vel = Math.max(o.vel ?? 0, p.vel);
      o.on = o.on === null ? p.on : Math.min(o.on, p.on);
      o.off = p.off === null ? o.off : Math.max(o.off ?? 0, p.off);
    }
    m.set(k, o);
  });
  return [...m.values()].sort((a, b) => a.beat - b.beat);
}
const need = (span: number) => Math.max(AXIS_THRESH.accentMin, AXIS_THRESH.accentSpan * span);
const pedalDown = (ev: PedalEvent[] | undefined, t: number): boolean => {
  let down = false;
  for (const e of ev ?? []) {
    if (e.at > t) break;
    down = e.down;
  }
  return down;
};

// ── the measures, one per axis ──

function gradeLoud(v: ExprValue, c: Ctx): AxisVerdict {
  const lvl = v.value as Dyn;
  const vs = c.per.filter((r) => r.played && !r.exp.accent).map((r) => r.played!.vel);
  const [lo, hi] = dynBand(lvl, c.cal);
  const base = { axis: v.axis, value: v.value } as const;
  if (vs.length < 4) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const share = vs.filter((x) => x >= lo && x <= hi).length / vs.length;
  const m = Math.round(med(vs));
  const ok = share >= AXIS_THRESH.levelShare;
  const sev = ok ? 0 : (AXIS_THRESH.levelShare - share) / AXIS_THRESH.levelShare;
  const line: T2 = ok
    ? { en: `${lvl}: average ${m}, in ${Math.round(lo)}–${Math.round(hi)}.`, he: `${lvl}: ממוצע ${m}, בתוך ${Math.round(lo)}–${Math.round(hi)}.` }
    : m > hi
      ? { en: `Too loud for ${lvl}: velocity ${m}, aim ${Math.round(lo)}–${Math.round(hi)}.`, he: `חזק מדי ל־${lvl}: עוצמה ${m}, היעד ${Math.round(lo)}–${Math.round(hi)}.` }
      : { en: `Too soft for ${lvl}: velocity ${m}, aim ${Math.round(lo)}–${Math.round(hi)}.`, he: `חלש מדי ל־${lvl}: עוצמה ${m}, היעד ${Math.round(lo)}–${Math.round(hi)}.` };
  return { ...base, ok, n: 1, m, sev, line };
}

/** One direction of a shape over a run of onsets (accented notes left out of the fit, VAR §2.2). */
function shapeRun(os: { vel: number | null; accent: boolean }[], dir: 1 | -1, span: number): { rise: number; r2: number; ok: boolean; sev: number } {
  const pts: [number, number][] = [];
  os.forEach((o, k) => o.vel !== null && !o.accent && pts.push([k, o.vel]));
  const f = fit(pts);
  const needR = AXIS_THRESH.shapeRange * span;
  if (!f) return { rise: 0, r2: 0, ok: false, sev: 1 };
  const rise = dir * (pts[pts.length - 1][1] - pts[0][1]) > 0 ? dir * f.range : -Math.abs(f.range);
  const r2 = f.r2;
  const ok = dir * f.slope > 0 && r2 >= AXIS_THRESH.shapeR2 && rise >= needR;
  const sev = ok ? 0 : Math.max(Math.max(0, AXIS_THRESH.shapeR2 - r2) / AXIS_THRESH.shapeR2, Math.max(0, needR - rise) / needR);
  return { rise, r2, ok, sev };
}
function gradeShape(v: ExprValue, c: Ctx): AxisVerdict {
  const base = { axis: v.axis, value: v.value, ...(v.from ? { from: v.from } : {}) } as const;
  const from = v.from ?? 'p';
  const needR = Math.round(AXIS_THRESH.shapeRange * c.span);
  const name = exprName({ axis: 'loud-shape', value: v.value });
  let worst: { rise: number; r2: number; ok: boolean; sev: number; startOk: boolean; start: number } | null = null;
  for (const h of handsOf(c.drill)) {
    const os = onsets(c, h);
    if (os.filter((o) => o.vel !== null).length < 4) continue;
    let parts: { rise: number; r2: number; ok: boolean; sev: number }[] = [];
    // the hairpins as written (expr.ts withExpr: one run per hairpin within HAIRPIN_SPAN, `hairSeg` + `hair` on the notes)
    const starts: (typeof os)[] = [];
    if (v.value !== 'terraced') {
      const runs: { key: string; dir: 1 | -1; os: typeof os }[] = [];
      for (const o of os) {
        const n = c.drill.notes[o.idx[0]];
        if (!n.hair) continue;
        const key = `${n.hairSeg ?? 0}|${n.hair}`;
        const last = runs[runs.length - 1];
        if (last && last.key === key) last.os.push(o);
        else runs.push({ key, dir: n.hair === 'dim' ? -1 : 1, os: [o] });
      }
      parts = runs.map((r) => shapeRun(r.os, r.dir, c.span));
      // the start band: the first run of each hairpin (a hairpin's softer side starts at its peak, not at `from`)
      runs.forEach((r, k) => (v.value !== 'hairpin' || r.dir === 1) && (k === 0 || runs[k - 1].key.split('|')[0] !== r.key.split('|')[0]) && starts.push(r.os));
    } else if (v.value === 'terraced') {
      // the echo: each zone (bar) at its written level, a step between zones
      const meter = c.drill.meter || 4;
      const zones = new Map<number, number[]>();
      for (const o of os) if (o.vel !== null) zones.set(Math.floor(o.beat / meter + 1e-6), [...(zones.get(Math.floor(o.beat / meter + 1e-6)) ?? []), o.vel]);
      const meds = [...zones.entries()].sort((a, b) => a[0] - b[0]).map(([z, xs]) => ({ z, m: med(xs) }));
      let okN = 0;
      let minStep = Infinity;
      for (let k = 1; k < meds.length; k++) {
        const step = (meds[k - 1].z % 2 === 0 ? 1 : -1) * (meds[k - 1].m - meds[k].m);
        minStep = Math.min(minStep, step);
        if (step >= need(c.span)) okN++;
      }
      const bounds = Math.max(1, meds.length - 1);
      const share = okN / bounds;
      const ok = share >= AXIS_THRESH.balanceShare;
      parts = [{ rise: Number.isFinite(minStep) ? minStep : 0, r2: 1, ok, sev: ok ? 0 : (AXIS_THRESH.balanceShare - share) / AXIS_THRESH.balanceShare }];
    }
    if (!parts.length) continue;
    const [lo, hi] = dynBand(from, c.cal);
    // the worst start of the take's hairpins (each crescendo leaves from `from`)
    const startOf = (xs: typeof os) => Math.round(med(xs.filter((o) => o.vel !== null).slice(0, AXIS_THRESH.startNotes).map((o) => o.vel!)));
    const ss = (starts.length ? starts : [os]).map(startOf);
    const start = ss.reduce((a, b) => (Math.abs(b - (lo + hi) / 2) > Math.abs(a - (lo + hi) / 2) ? b : a));
    const startOk = v.value === 'terraced' || (start >= lo - 1e-9 && start <= hi + 1e-9);
    const p = parts.reduce((a, b) => (b.sev > a.sev ? b : a));
    const r = { ...p, ok: parts.every((x) => x.ok) && startOk, sev: Math.max(p.sev, startOk ? 0 : Math.min(2, Math.abs(start - (start > hi ? hi : lo)) / Math.max(1, hi - lo))), startOk, start };
    if (!worst || r.sev > worst.sev) worst = r;
  }
  if (!worst) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const rise = Math.round(worst.rise);
  const verb = v.value === 'dim' ? { en: 'fell by', he: 'ירד ב־' } : { en: 'rose by', he: 'עלה ב־' };
  let ln: T2;
  if (worst.ok) ln = { en: `${cap(name.en)}: met (${verb.en} ${rise}, aim ${needR} or more).`, he: `${name.he}: הושג (${verb.he}${rise}, היעד ${needR} לפחות).` };
  else if (!worst.startOk) ln = { en: `${cap(name.en)}: started at ${worst.start}, aim a ${from} start.`, he: `${name.he}: התחיל ב־${worst.start}, היעד התחלה ב־${from}.` };
  // nothing rose: name the level it stayed at (a measured value, never a bare zero)
  else if (rise <= 0) ln = { en: `${cap(name.en)}: stayed near ${worst.start}, aim a change of ${needR} or more.`, he: `${name.he}: נשאר סביב עוצמה ${worst.start}, היעד שינוי של ${needR} לפחות.` };
  else if (worst.r2 < AXIS_THRESH.shapeR2) ln = { en: `${cap(name.en)} uneven: ${steadyShare(worst.r2)} steady, aim ${steadyShare(AXIS_THRESH.shapeR2)} or more.`, he: `${name.he} לא אחיד: יציב ב־${steadyShare(worst.r2)}, היעד ${steadyShare(AXIS_THRESH.shapeR2)} לפחות.` };
  else ln = { en: `${cap(name.en)}: ${verb.en} ${rise}, aim ${needR} or more.`, he: `${name.he}: ${verb.he}${rise}, היעד ${needR} לפחות.` };
  return { ...base, ok: worst.ok, n: 1, m: rise, sev: worst.sev, line: ln };
}

function gradeAccent(v: ExprValue, c: Ctx): AxisVerdict {
  const base = { axis: v.axis, value: v.value } as const;
  const nd = Math.round(need(c.span));
  const ups: number[] = [];
  let measured = false;
  for (const h of handsOf(c.drill)) {
    const os = onsets(c, h).filter((o) => o.vel !== null);
    const acc = os.filter((o) => o.accent);
    if (acc.length < 3 || os.length - acc.length < 3) continue;
    measured = true;
    os.forEach((o, k) => {
      if (!o.accent) return;
      const nb: number[] = [];
      for (let j = k - 1; j >= 0; j--) if (!os[j].accent) (nb.push(os[j].vel!), (j = -1));
      for (let j = k + 1; j < os.length; j++) if (!os[j].accent) (nb.push(os[j].vel!), (j = os.length));
      if (nb.length) ups.push(o.vel! - mean(nb));
    });
  }
  if (!measured || !ups.length) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const m = Math.round(med(ups));
  const share = ups.filter((u) => u >= nd).length / ups.length;
  const ok = share >= AXIS_THRESH.share;
  const sev = ok ? 0 : Math.max((AXIS_THRESH.share - share) / AXIS_THRESH.share, Math.max(0, nd - m) / nd);
  const line: T2 = ok
    ? { en: `Accents: met (${m} louder, aim ${nd}).`, he: `הטעמות: הושג (חזקות ב־${m}, היעד ${nd}).` }
    : m <= 0
      ? { en: `No accents heard yet; aim ${nd} louder.`, he: `עוד לא נשמעו הטעמות; היעד חזקות ב־${nd}.` }
      : { en: `Accents ${m} louder than their neighbors, aim ${nd}.`, he: `ההטעמות חזקות ב־${m} משכנותיהן, היעד ${nd}.` };
  return { ...base, ok, n: 1, m, sev, line };
}

function gradeBalance(v: ExprValue, c: Ctx): AxisVerdict {
  const base = { axis: v.axis, value: v.value } as const;
  const nd = need(c.span);
  const meter = c.drill.meter || 4;
  if (v.value === 'top') {
    // per chord (two or more notes struck together in one hand): the top note over the rest
    const groups = new Map<string, number[]>();
    c.drill.notes.forEach((n, i) => groups.set(`${n.hand}|${Math.round(n.beat * 1e4)}`, [...(groups.get(`${n.hand}|${Math.round(n.beat * 1e4)}`) ?? []), i]));
    let okN = 0;
    let tot = 0;
    for (const idx of groups.values()) {
      if (idx.length < 2 || idx.some((i) => !c.per[i]?.played)) continue;
      const top = idx.reduce((a, b) => (c.drill.notes[b].pitch > c.drill.notes[a].pitch ? b : a));
      const rest = idx.filter((i) => i !== top).map((i) => c.per[i].played!.vel);
      tot++;
      if (c.per[top].played!.vel - Math.max(...rest) >= nd) okN++;
    }
    if (tot < 3) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
    const share = okN / tot;
    const ok = share >= AXIS_THRESH.share;
    return { ...base, ok, n: 1, m: okN, sev: ok ? 0 : (AXIS_THRESH.share - share) / AXIS_THRESH.share, line: okN > 0 ? { en: `Top note louder in ${okN} of ${tot} chords, aim ${Math.ceil(AXIS_THRESH.share * tot)}.`, he: `הצליל העליון חזק יותר ב־${okN} מתוך ${tot} אקורדים, היעד ${Math.ceil(AXIS_THRESH.share * tot)}.` } : { en: `${MT_TOP_OUT.en}, aim ${Math.ceil(AXIS_THRESH.share * tot)} of ${tot} chords.`, he: `${MT_TOP_OUT.he}, היעד ${Math.ceil(AXIS_THRESH.share * tot)} מתוך ${tot} אקורדים.` } };
  }
  const loud: Hand = v.value === 'lh-over' ? 'L' : 'R';
  const soft: Hand = loud === 'R' ? 'L' : 'R';
  const bars = new Map<number, { a: number[]; b: number[] }>();
  c.drill.notes.forEach((n, i) => {
    const p = c.per[i]?.played;
    if (!p) return;
    const z = Math.floor(n.beat / meter + 1e-6);
    const e = bars.get(z) ?? { a: [], b: [] };
    if (n.hand === loud) e.a.push(p.vel);
    else if (n.hand === soft) e.b.push(p.vel);
    bars.set(z, e);
  });
  const full = [...bars.values()].filter((e) => e.a.length && e.b.length);
  if (full.length < 2) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const gaps = full.map((e) => med(e.a) - med(e.b));
  const okN = gaps.filter((g) => g >= nd).length;
  const share = okN / full.length;
  const ok = share >= AXIS_THRESH.balanceShare;
  const m = Math.round(med(gaps));
  const hand: T2 = loud === 'R' ? { en: 'Right hand', he: 'יד ימין' } : { en: 'Left hand', he: 'יד שמאל' };
  return { ...base, ok, n: 1, m, sev: ok ? 0 : (AXIS_THRESH.balanceShare - share) / AXIS_THRESH.balanceShare, line: ok ? { en: `${hand.en} louder: met (${m} louder).`, he: `${hand.he} חזקה יותר: הושג (חזקה ב־${m}).` } : { en: `${hand.en} louder in ${okN} of ${countNoun(full.length, 'bars', 'en')}, aim ${Math.ceil(AXIS_THRESH.balanceShare * full.length)}.`, he: `${hand.he} חזקה יותר ב־${okN} מתוך ${countNoun(full.length, 'תיבות', 'he')}, היעד ${Math.ceil(AXIS_THRESH.balanceShare * full.length)}.` } };
}

/** Length ratios r of a hand's notes (off − on) ÷ (next on − on), CC64 up only (VAR §2.4). */
function ratiosOf(c: Ctx, h: Hand): { r: number[]; legato: boolean[] } {
  const os = onsets(c, h);
  const r: number[] = [];
  const legato: boolean[] = [];
  for (let k = 0; k + 1 < os.length; k++) {
    const a = os[k];
    const b = os[k + 1];
    if (a.on === null || a.off === null || b.on === null || b.on <= a.on || pedalDown(c.pedal, a.off)) continue;
    r.push((a.off - a.on) / (b.on - a.on));
    legato.push(a.off - b.on >= -AXIS_THRESH.legatoMs);
  }
  return { r, legato };
}
function gradeArtic(v: ExprValue, c: Ctx): AxisVerdict {
  const base = { axis: v.axis, value: v.value } as const;
  const T = AXIS_THRESH;
  const want = (h: Hand): 'staccato' | 'legato' | 'portato' => (v.value === 'split' ? (h === 'R' ? 'legato' : 'staccato') : (v.value as 'staccato' | 'portato'));
  let worst: { share: number; m: number; kind: string } | null = null;
  for (const h of handsOf(c.drill)) {
    const { r, legato } = ratiosOf(c, h);
    if (r.length < 3) continue;
    const kind = want(h);
    const okN = kind === 'legato' ? legato.filter(Boolean).length : kind === 'staccato' ? r.filter((x) => x <= T.stacR).length : r.filter((x) => x > T.stacR && x <= T.portatoR).length;
    const share = okN / r.length;
    const m = pct(med(r));
    if (!worst || share < worst.share) worst = { share, m, kind };
  }
  if (!worst) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const ok = worst.share >= T.share;
  const sev = ok ? 0 : (T.share - worst.share) / T.share;
  const nm = exprName(v);
  const line: T2 =
    worst.kind === 'staccato'
      ? { en: `${cap(nm.en)}: notes held ${worst.m}% of the gap, aim ${pct(T.stacR)}% or less.`, he: `${nm.he}: הצלילים נמשכו ${worst.m}% מהמרווח, היעד ${pct(T.stacR)}% או פחות.` }
      : worst.kind === 'portato'
        ? { en: `Portato: notes held ${worst.m}% of the gap, aim ${pct(T.stacR)}–${pct(T.portatoR)}%.`, he: `פורטטו: הצלילים נמשכו ${worst.m}% מהמרווח, היעד ${pct(T.stacR)}–${pct(T.portatoR)}%.` }
        : { en: `Legato: ${pct(worst.share)}% of the notes joined, aim ${pct(T.share)}%.`, he: `לגטו: ${pct(worst.share)}% מהצלילים מחוברים, היעד ${pct(T.share)}%.` };
  return { ...base, ok, n: 1, m: worst.m, sev, line: ok ? { en: `${cap(nm.en)}: met (${line.en.split(': ')[1].replace(/\.$/, '')}).`, he: `${nm.he}: הושג (${line.he.split(': ')[1].replace(/\.$/, '')}).` } : line };
}

function gradeSwing(v: ExprValue, c: Ctx): AxisVerdict {
  const base = { axis: v.axis, value: v.value } as const;
  if (!c.swing) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const t = SWING_RATIO[v.value] ?? 2 / 3;
  const lo = t - AXIS_THRESH.swingTol;
  const hi = t + AXIS_THRESH.swingTol;
  const x = c.swing.ratio;
  const out = x < lo ? lo - x : x > hi ? x - hi : 0;
  const ok = out === 0;
  // the long 8th's share of the beat, in per cent (mockup docs/mock-piece-variants.html: "long 8ths at 64% of the beat
  // (aim 62–72%)"); each number and range in its own LTR isolate in Hebrew
  const f = (n: number) => `${Math.round(n * 100)}%`;
  const band = `${Math.round(lo * 100)}\u2060–\u2060${Math.round(hi * 100)}%`; // word joiners: the range never breaks at its dash
  const iso = (t: string) => `${LRI}${t}${PDI}`;
  const line: T2 = ok
    ? { en: `Swing held: long 8ths at ${f(x)} of the beat (aim ${band}).`, he: `הסווינג נשמר: השמינית הארוכה ${iso(f(x))} מהפעמה (יעד ${iso(band)}).` }
    : x < lo
      ? { en: `8ths almost even: the long one ${f(x)} of the beat, aim ${band}.`, he: `השמיניות כמעט שוות: הארוכה ${iso(f(x))} מהפעמה, היעד ${iso(band)}.` }
      : { en: `Swing too heavy: the long 8th ${f(x)} of the beat, aim ${band}.`, he: `סווינג כבד מדי: השמינית הארוכה ${iso(f(x))} מהפעמה, היעד ${iso(band)}.` };
  return { ...base, ok, n: 1, m: Math.round(x * 100) / 100, sev: out / AXIS_THRESH.swingTol, line };
}

function gradeClick(v: ExprValue, c: Ctx): AxisVerdict {
  const base = { axis: v.axis, value: v.value } as const;
  if (!c.drift) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const rel = c.drift.to / c.drift.from - 1;
  const ok = Math.abs(rel) < AXIS_THRESH.drift;
  const line: T2 = ok
    ? { en: `Steady with less click (♩${c.drift.from}).`, he: `יציב עם פחות קליק (${tempoMark(c.drift.from, 'he')}).` }
    : rel > 0
      ? { en: `Rushed between the clicks: ♩${c.drift.from} to ♩${c.drift.to}.`, he: `האצת בין הקליקים: מ־${tempoMark(c.drift.from, 'he')} ל־${tempoMark(c.drift.to, 'he')}.` }
      : { en: `Slowed between the clicks: ♩${c.drift.from} to ♩${c.drift.to}.`, he: `האטת בין הקליקים: מ־${tempoMark(c.drift.from, 'he')} ל־${tempoMark(c.drift.to, 'he')}.` };
  return { ...base, ok, n: 1, m: Math.round(rel * 1000) / 10, sev: ok ? 0 : (Math.abs(rel) - AXIS_THRESH.drift) / AXIS_THRESH.drift + 0.01, line };
}

/**
 * Time feel (`place`): the take's on-beat placement against the session's baseline (drill.goal.placeBase), through the one
 * shared measure (placement.ts). A device or Bluetooth delay the calibration missed sits in both and cancels. Kept within
 * ±30 ms of the target (owner 2026-12-14). No baseline or too few beat notes: not measured, never a zero.
 */
function gradePlace(v: ExprValue, c: Ctx): AxisVerdict {
  const base = { axis: v.axis, value: v.value } as const;
  const b = c.drill.goal.placeBase;
  if (b === undefined || !c.bpm) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const t = placeMeasure(placeRaws(c.per, c.bpm), c.bpm, b);
  if (!t.scored) return { ...base, ok: false, n: 0, sev: 0, line: NOT_ENOUGH };
  const target = PLACE_TARGET_MS[v.value] ?? 0;
  const ok = placeKept(t, v.value);
  const a = placeAim(v.value);
  const aim: T2 = a.centre ? { en: `aim ±${a.hi}`, he: `היעד ${LRI}±${a.hi}${PDI}` } : v.value === 'behind' ? { en: `aim ${a.lo}–${a.hi} behind`, he: `היעד ${LRI}${a.lo}–${a.hi}${PDI} אחרי` } : { en: `aim ${a.lo}–${a.hi} ahead`, he: `היעד ${LRI}${a.lo}–${a.hi}${PDI} לפני` };
  const d = Math.round(Math.abs(t.delta));
  const ms = (x: number) => `${LRI}${x} ms${PDI}`;
  const line: T2 = !t.steady
    ? { en: `Spread ±${Math.round(t.sd)} ms (steady is ±${TF.SD}); ${aim.en}.`, he: `פיזור ${LRI}±${Math.round(t.sd)} ms${PDI} (יציב זה ${LRI}±${TF.SD}${PDI}); ${aim.he}.` }
    : d < 1
      ? { en: `Right on your beat; ${aim.en}.`, he: `בדיוק על הפעמה שלכם; ${aim.he}.` }
      : t.delta > 0
        ? { en: `Behind by ${d} ms; ${aim.en}.`, he: `מאחורי הפעמה ב־${ms(d)}; ${aim.he}.` }
        : { en: `Ahead by ${d} ms; ${aim.en}.`, he: `לפני הפעמה ב־${ms(d)}; ${aim.he}.` };
  const miss = Math.abs(t.delta - target) - PLACE_WINDOW_MS;
  return { ...base, ok, n: 1, m: t.delta, sev: ok ? 0 : Math.max(0.01, (t.steady ? miss : t.sd - TF.SD) / PLACE_WINDOW_MS), line };
}

const NOT_ENOUGH: T2 = { en: 'Not enough notes to measure this.', he: 'אין מספיק צלילים כדי למדוד את זה.' };
export const NOT_MIC: T2 = { en: 'Not measured with the microphone.', he: 'לא נמדד במיקרופון.' };

/**
 * The verdict of every axis of the take's combination (`drill.goal.expr`), in combination order. `mic`: an axis the
 * microphone cannot hear is not measured (n = 0, "Not measured with the microphone"); every velocity / length axis is
 * also not measured on the mic in v1 (the frame-based measures stay the written-marks path).
 */
export function gradeAxes(drill: Drill, per: NoteResult[], cal: DrillCalibration | undefined, o: { bpm?: number; mic?: boolean; pedal?: PedalEvent[]; swing?: { ratio: number; sd: number } | null; drift?: { from: number; to: number } | null } = {}): AxisVerdict[] {
  const combo = drill.goal.expr ?? [];
  const c: Ctx = { drill, per, cal, span: velSpan(cal), pedal: o.pedal, swing: o.swing ?? null, drift: o.drift ?? null, ...(o.bpm ? { bpm: o.bpm } : {}) };
  return combo.map((v) => {
    const timeAxis = v.axis === 'swing' || v.axis === 'click' || v.axis === 'slow';
    if (o.mic && !timeAxis) return { axis: v.axis, value: v.value, ...(v.from ? { from: v.from } : {}), ok: false, n: 0 as const, sev: 0, line: NOT_MIC };
    switch (v.axis) {
      case 'loud':
        return gradeLoud(v, c);
      case 'loud-shape':
        return gradeShape(v, c);
      case 'accent':
        return gradeAccent(v, c);
      case 'balance':
        return gradeBalance(v, c);
      case 'artic':
        return gradeArtic(v, c);
      case 'swing':
        return gradeSwing(v, c);
      case 'click':
        return gradeClick(v, c);
      case 'place':
        return gradePlace(v, c);
      default:
        return { axis: v.axis, value: v.value, ok: false, n: 0 as const, sev: 0, line: NOT_ENOUGH };
    }
  });
}

/** R7 (conjunctive): every measured axis met. (Notes and tempo are the take's own verdict; analyzeTouch makes each
 *  missed axis a factor over the clean limit, so `verdict === 'clean'` already holds all three.) */
/** A verdict line split into what was measured and its target (the coach's one line, missWhy: "got; aim …"). */
export function lineAim(l: T2): { got: T2; aim?: T2 } {
  const e = /^(.*?)[,;] aim (.+?)\.?$/.exec(l.en);
  const h = /^(.*?)[,;] היעד (.+?)\.?\)?$/.exec(l.he);
  return e && h ? { got: { en: e[1], he: h[1] }, aim: { en: e[2], he: h[2] } } : { got: l };
}
export const axesMet = (vs: readonly AxisVerdict[]): boolean => vs.every((v) => v.n === 0 || v.ok);
/** The axes `gradeAxes` measures (the rest are read elsewhere or not yet: they never block a take). */
export const GRADED_AXES: ReadonlySet<AxisVerdict['axis']> = new Set<AxisVerdict['axis']>(['loud', 'loud-shape', 'accent', 'balance', 'artic', 'swing', 'click', 'place']);
/** SPEC-VARIATIONS §5.1 A-VAR-B-2 (SPEC-BADGES §12.1): a take is fully measured when every graded axis of its combination
 *  was measured (n = 1). A mic take that leaves a Touch axis unmeasured writes the per-axis credit and no set-once date. */
export const fullyMeasured = (vs: readonly AxisVerdict[] | undefined): boolean => (vs ?? []).every((v) => v.n === 1 || !GRADED_AXES.has(v.axis));

/**
 * §6A.3: the feedback lines — one per missed, measured axis, worst first (severity; ties by the larger load cost), at
 * most `shown` (2 on a phone) with the rest behind "Why?"; when every measured axis was met, one line naming them all.
 * `met`: the lines of the met axes (one short green line under the misses).
 */
export function axisFeedback(vs: readonly AxisVerdict[], o: { shown?: number; load?: LoadIn } = {}): { lines: AxisVerdict[]; more: AxisVerdict[]; met: AxisVerdict[]; allMet: T2 | null; notMeasured: AxisVerdict[] } {
  const cost = (v: AxisVerdict) => (o.load ? axisCost({ axis: v.axis, value: v.value, ...(v.from ? { from: v.from } : {}) }, o.load) : 0);
  const missed = vs.filter((v) => v.n === 1 && !v.ok).sort((a, b) => b.sev - a.sev || cost(b) - cost(a));
  const met = vs.filter((v) => v.n === 1 && v.ok);
  const shown = o.shown ?? 2;
  let allMet: T2 | null = null;
  if (!missed.length && met.length) {
    const names = met.map((v) => exprName(v));
    allMet =
      names.length === 1
        ? { en: `${cap(names[0].en)}: clean.`, he: `${names[0].he}: נקי.` }
        : { en: `${cap(names.slice(0, -1).map((n) => n.en).join(', '))} and ${names[names.length - 1].en} both clean.`, he: `${names.slice(0, -1).map((n) => n.he).join(', ')} ו${names[names.length - 1].he} נקיים.` };
  }
  return { lines: missed.slice(0, shown), more: missed.slice(shown), met, allMet, notMeasured: vs.filter((v) => v.n === 0) };
}

/**
 * The seam for the step-down (SPEC-VARIATION-STEPS §2.3, built separately — it calls this and never the reverse): the
 * take's weakest measured axis — the lowest measured success on this combination (the item's `ax` shares), ties by the
 * larger load cost (VL §8.2), then the larger shortfall on this take. Null when no axis was measured.
 */
export function weakestAxis(take: { axes?: readonly AxisVerdict[]; item?: ItemState; load?: LoadIn }): ExprValue | null {
  const vs = (take.axes ?? []).filter((v) => v.n === 1);
  if (!vs.length) return null;
  const share = (v: AxisVerdict) => {
    const a = take.item?.ax?.[exprMark(v)];
    return a && a[1] > 0 ? a[0] / a[1] : v.ok ? 1 : 0;
  };
  const cost = (v: AxisVerdict) => (take.load ? axisCost(v, take.load) : 0);
  const w = [...vs].sort((a, b) => share(a) - share(b) || cost(b) - cost(a) || b.sev - a.sev)[0];
  return { axis: w.axis, value: w.value, ...(w.from ? { from: w.from } : {}) };
}

/**
 * §6A.4: a take's axis verdicts into its combination item's per-axis marks (`ItemState.ax[mark] = [ok, n]` weighted, the
 * selector's pooled share; `axRes` the interaction residual). Each combination is its own item, so a miss under load
 * never touches the axis's single-axis item (its tempo record, mastered flag, alone share): §6A.4's protection rule.
 */
export function applyAxes(st: ItemState, vs: readonly AxisVerdict[], combo: ExprCombo, load?: LoadIn): void {
  const k = combo.length - 1;
  const ax = { ...(st.ax ?? {}) };
  let res = st.axRes ?? 0;
  for (const v of vs) {
    if (v.n === 0) continue;
    const val: ExprValue = { axis: v.axis, value: v.value, ...(v.from ? { from: v.from } : {}) };
    const rho = load ? rhoOthers(combo, val, load) : Math.pow(0.8, k);
    const w = verdictWeight(v.ok, k, rho);
    const [ok, n] = ax[exprMark(val)] ?? [0, 0];
    ax[exprMark(val)] = [Math.round((ok + w.ok) * 1000) / 1000, Math.round((n + w.n) * 1000) / 1000];
    res += w.residual;
  }
  st.ax = ax;
  if (res > 0) st.axRes = Math.round(res * 1000) / 1000;
}

/** The axis an AxisVerdict belongs to (for the credit route): its sub-area (expr.ts AXIS_INFO). */
export const subOfVerdict = (v: Pick<AxisVerdict, 'axis'>) => AXIS_INFO[v.axis].sub;
