// MEASUREMENT-AUDIT (2026-11-17): the touch of one take, from what MIDI gives — velocity, note-off and CC64. Pure.
//
// One function per measure, each returning one line (few words) and, for a miss, a "Why?" line; analyzeTake turns the
// lines into factors (severity > 1 = misses the goal) and keeps the report for the review, the staff marks and the
// profile. What is measured:
//   G2 / E1–E3  crescendo and diminuendo as SEPARATE halves around the turning note (per hand, the worse one graded):
//               slope and R² each, the peak at the turn, no jump > 20 % of the calibrated span, range ≥ half the span;
//               hands together: the hands' velocity lines correlate (≥ 0.8) and stay within 10 of each other.
//   E3b / G1    written levels zone by zone (terraced scales, a piece's p / f), hairpins, staccato dots, slurs.
//   E4          an even level held without creeping louder through the take.
//   G3          per-finger velocity and timing inside the take (shaped notes left out), thumb accents after crossings.
//   G4          long notes held ≥ 80 % of their value, clean releases at rests (notes under the pedal not judged).
//   G5 / B2     tempo drift (local tempo of the first vs the last third) and the swing ratio (graded against the
//               phrase's own ratio, or accepted inside the tempo's stylistic band).
//   G6 / B5     pedal changes, kept per change; outside pedal drills a blurred harmony change is soft information.
//   B4 / G7     chords: the share rolled (one rolled chord no longer fails a take) and the share top-voiced.
//   balance L7–L8 (SPEC-LEVELS-BY-COMBINATION §4.3): a voicing goal whose leading notes carry a hairpin also grades that
//               line's crescendo / diminuendo with G2's own halves, and the hand that only accompanies, when its level is
//               written, is held to it with E4's band and creep. The same limits, no second grader.
// Microphone takes have no velocity or release: only the timing measures (drift, swing) run on them.

import { topLeads } from '../verdict/topVoice';
import type { Drill, DrillCalibration, Dyn, ExpNote, Hand, NoteResult, PlayedNote, TouchLine, TouchMark, TouchReport, VelDiag } from './types';
import { MT, barsLabel, changeAim, changedBy, handTag, ratioText, steadyShare, type L } from '../../i18n/measureText';
import { analyzePedal, transitions, type PedalEvent } from './pedal';
import { analyzeMicTouch, type EnvFrame } from './micTouch';
import { profileOf, specOnNeck } from '../registry/owner';
import { velPct } from './velMap';

export interface TouchFactor {
  sev: number;
  en: string;
  he: string;
  /** Owner 2026-12-11: what it should have been (few words, with its number). */
  aim?: { en: string; he: string };
}
export interface TouchOpts {
  mic?: boolean;
  /** Levels 0-3: a chord's notes may be this far apart (verdict/levelLimits.ts). */
  chordMs?: number;
  /** The take's CC64 events (any MIDI take). */
  pedal?: PedalEvent[];
  /** An untimed / free-time take: no tempo or swing measures. */
  rubato?: boolean;
  /** MEASUREMENT-AUDIT G13: the take's CC67 (soft pedal) events, when the keyboard sends them. */
  softPedal?: PedalEvent[];
  /** The piano by microphone: the take's energy frames (micTouch.ts grades the touch a phone can hear). */
  frames?: EnvFrame[];
  /** SPEC-REPERTOIRE-READING §2.8: the keyboard's velocity map (velMap.ts, 100 percentile points). With it, a score's
   *  written dynamics (`goal.marks`) are judged on percentiles (normalised units 0–100), by contrast only. */
  velMap?: readonly number[] | null;
}

const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const med = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const sdOf = (xs: number[]): number => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
};
/** Least squares y = a + b·x: slope, R² and the fitted change over the x range. */
export function fit(pts: [number, number][]): { slope: number; r2: number; range: number } | null {
  if (pts.length < 3) return null;
  const mx = mean(pts.map((p) => p[0]));
  const my = mean(pts.map((p) => p[1]));
  const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  const sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
  const syy = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0);
  if (sxx <= 0) return null;
  const slope = sxy / sxx;
  const xs = pts.map((p) => p[0]);
  return { slope, r2: syy > 0 ? (sxy * sxy) / (sxx * syy) : 0, range: slope * (Math.max(...xs) - Math.min(...xs)) };
}
const corr = (a: number[], b: number[]): number | null => {
  if (a.length < 3) return null;
  const ma = mean(a);
  const mb = mean(b);
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  a.forEach((x, i) => {
    sab += (x - ma) * (b[i] - mb);
    saa += (x - ma) ** 2;
    sbb += (b[i] - mb) ** 2;
  });
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : null;
};

/** The player's velocity span (calibrated, else the uncalibrated 20–100 a keyboard gives a light-to-firm player). */
export function velSpan(cal?: DrillCalibration): number {
  return cal && cal.velMax > cal.velMin + 10 ? cal.velMax - cal.velMin : 80;
}
const PCT: Record<Dyn, [number, number]> = { pp: [0.03, 0.25], p: [0.15, 0.4], mp: [0.3, 0.55], mf: [0.45, 0.7], f: [0.6, 0.85], ff: [0.75, 0.97] };
const DEF: Record<Dyn, [number, number]> = { pp: [18, 46], p: [34, 64], mp: [50, 80], mf: [64, 96], f: [84, 112], ff: [100, 127] };
/** The velocity band of a written level (calibrated shares of the span, else the notation-software defaults). */
export function dynBand(d: Dyn, cal?: DrillCalibration): [number, number] {
  if (!cal || !(cal.velMax > cal.velMin + 10)) return DEF[d];
  const [a, b] = PCT[d];
  const s = cal.velMax - cal.velMin;
  return [Math.round(cal.velMin + a * s), Math.round(cal.velMin + b * s)];
}
const LEVELS: Dyn[] = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
/** The written level a velocity is nearest to (the centre of its band). */
export function levelOfVel(v: number, cal?: DrillCalibration): Dyn {
  let best: Dyn = 'mf';
  let d = Infinity;
  for (const l of LEVELS) {
    const [a, b] = dynBand(l, cal);
    const x = Math.abs(v - (a + b) / 2);
    if (x < d) (d = x), (best = l);
  }
  return best;
}
const RANK: Record<Dyn, number> = { pp: 0, p: 1, mp: 2, mf: 3, f: 4, ff: 5 };

/** Piano touch (velocity, release) is measured only on a piano by MIDI; guitar / bass velocities come from the mic. */
export const pianoTouch = (drill: Drill, mic?: boolean): boolean => !mic && !specOnNeck(drill.spec) && !drill.sung;

// ───────────────────────────── onsets ─────────────────────────────

interface On {
  beat: number;
  idx: number[];
  /** The written pitch that leads the onset (the top note; the bottom for the LH). */
  pitch: number;
  /** The loudest played velocity of the onset (null = nothing played). */
  vel: number | null;
  on: number | null;
  dev: number | null;
}
function onsetsOf(drill: Drill, per: NoteResult[], hand: Hand): On[] {
  const map = new Map<number, On>();
  drill.notes.forEach((n, i) => {
    if (n.hand !== hand) return;
    const k = Math.round(n.beat * 1e4);
    const o = map.get(k) ?? { beat: n.beat, idx: [], pitch: n.pitch, vel: null, on: null, dev: null };
    o.idx.push(i);
    if (hand === 'R' ? n.pitch > o.pitch : n.pitch < o.pitch) o.pitch = n.pitch;
    const r = per[i];
    if (r?.played) {
      o.vel = Math.max(o.vel ?? 0, r.played.vel);
      o.on = o.on === null ? r.played.on : Math.min(o.on, r.played.on);
      if (r.dev !== null) o.dev = o.dev === null ? r.dev : Math.min(o.dev, r.dev);
    }
    map.set(k, o);
  });
  return [...map.values()].sort((a, b) => a.beat - b.beat);
}
/** A single note in its hand (a chordId also joins the two hands' notes on one beat: that is no chord). */
export const soloInHand = (notes: ExpNote[], n: ExpNote): boolean => !notes.some((o) => o !== n && o.hand === n.hand && Math.abs(o.beat - n.beat) < 1e-6);
const handsOf = (drill: Drill): Hand[] => (['R', 'L'] as Hand[]).filter((h) => drill.notes.some((n) => n.hand === h));

// ───────────────────────────── G2: the shape ─────────────────────────────

interface HalfResult {
  fit: { slope: number; r2: number; range: number } | null;
  line: TouchLine;
  sev: number;
  tag: string | null;
  mark: { i: number; mark: TouchMark } | null;
}

/**
 * One half of a shaped scale (the onsets from `a` to `b`, inclusive), `dir` +1 = louder, −1 = softer. The checks in
 * order of what a teacher would say first: no change at all, a jump, the turn reached early, the change bunched at one
 * end (a crescendo that flattened, a diminuendo that fell all at once), too small, uneven.
 */
function half(os: On[], a: number, b: number, dir: 1 | -1, span: number, turnOff: number, hand: Hand | null): HalfResult {
  const id = dir > 0 ? 'cresc' : 'dim';
  const seg = os.slice(a, b + 1);
  const pts: [number, number][] = [];
  seg.forEach((o, k) => o.vel !== null && pts.push([k, o.vel]));
  const f = fit(pts);
  const tag = handTag(hand);
  const T = (x: L): L => ({ en: tag.en + x.en, he: tag.he + x.he });
  const need = 0.5 * span;
  // owner 2026-12-11: every shape line names what was measured (the change in velocity, its steadiness) and its aim
  const M = (x: L, en: string, he: string): L => ({ en: `${x.en}: ${en}`, he: `${x.he}: ${he}` });
  const needAim: L = changeAim(need, dir);
  if (!f) return { fit: null, line: { id, ok: false, text: T(dir > 0 ? MT.crescNone : MT.dimNone), why: dir > 0 ? MT.whySmall : MT.whyDimEarly, aim: needAim }, sev: 2, tag: `${id}-none`, mark: null };
  const signed = dir * f.range;
  const got = changedBy(signed, dir);
  // the biggest step between neighbours (a terraced "crescendo" climbs in jumps)
  let jump = 0;
  let jumpAt = -1;
  for (let k = 1; k < pts.length; k++) {
    const d = dir * (pts[k][1] - pts[k - 1][1]);
    if (Math.abs(d) > jump) (jump = Math.abs(d)), (jumpAt = pts[k][0]);
  }
  // where the change happened: the share of the total change in the first and the last quarter of the half
  const n = pts.length;
  const q = Math.max(1, Math.round(n / 4));
  const total = dir * (pts[n - 1][1] - pts[0][1]);
  const lastShare = total > 0 ? (dir * (pts[n - 1][1] - pts[n - 1 - q][1])) / total : 0;
  const firstShare = total > 0 ? (dir * (pts[q][1] - pts[0][1])) / total : 0;
  // a flattening: the second half of the half moves less than a third of the first half
  const mid = Math.floor(n / 2);
  const f1 = fit(pts.slice(0, mid + 1));
  const f2 = fit(pts.slice(mid));
  const flat = !!f1 && !!f2 && dir * f1.slope > 0 && dir * f2.slope < 0.35 * dir * f1.slope;
  const allowed = Math.max(1, Math.round(0.05 * os.length));
  const mk = (i: number, mark: TouchMark) => ({ i: seg[Math.max(0, Math.min(seg.length - 1, i))].idx[0], mark });
  const sevShape = Math.max((1 - f.r2) / 0.2, signed > 0 ? need / signed : 3, jump / (0.2 * span));
  // first half's peak (cresc) / trough (dim-cresc) turning early: only for the half that leads to the turn
  if (signed <= 0.15 * span && f.r2 < 0.5)
    return { fit: f, line: { id, ok: false, text: T(M(dir > 0 ? MT.crescNone : MT.dimNone, got.en, got.he)), why: dir > 0 ? MT.whySmall : MT.whyDimEarly, aim: needAim }, sev: Math.max(2, sevShape), tag: `${id}-none`, mark: null };
  if (jump > 0.2 * span)
    return { fit: f, line: { id, ok: false, text: T(M(dir > 0 ? MT.crescJump(a + jumpAt + 1) : MT.dimJump(a + jumpAt + 1), `step ${Math.round(jump)}`, `קפיצה ${Math.round(jump)}`)), why: MT.whyJump, aim: { en: `steps under ${Math.round(0.2 * span)}`, he: `קפיצות מתחת ל־${Math.round(0.2 * span)}` } }, sev: Math.max(1.2, sevShape), tag: `${id}-jump`, mark: mk(jumpAt, 'jump') };
  if (turnOff < -allowed)
    return { fit: f, line: { id, ok: false, text: T(dir > 0 ? MT.crescEarly(-turnOff) : MT.softEarly(-turnOff)), why: dir > 0 ? MT.whyPeak : MT.whySoftPeak, aim: { en: 'at the turning note', he: 'בצליל המפנה' } }, sev: Math.max(1.2, 1 + (-turnOff - allowed) / (2 * allowed), sevShape), tag: `${id}-early`, mark: mk(seg.length - 1 + turnOff, 'peak') };
  if (dir > 0 && flat && b > a + 4) return { fit: f, line: { id, ok: false, text: T(M(MT.crescFlat, `${Math.round(f2?.range ?? 0)} in the 2nd half`, `${Math.round(f2?.range ?? 0)} בחצי השני`)), why: MT.whyFlat, aim: { en: 'rising to the top', he: 'עולה עד השיא' } }, sev: Math.max(1.2, sevShape), tag: 'cresc-flat', mark: null };
  if (dir < 0 && lastShare > 0.5 && n >= 6) return { fit: f, line: { id, ok: false, text: T(M(MT.dimLate, `${Math.round(lastShare * 100)}% in the last quarter`, `${Math.round(lastShare * 100)}% ברבע האחרון`)), why: MT.whyDimLate, aim: { en: 'spread evenly', he: 'פרוס באופן שווה' } }, sev: Math.max(1.2, sevShape), tag: 'dim-late', mark: mk(n - 1 - q, 'jump') };
  if (dir < 0 && firstShare > 0.5 && n >= 6) return { fit: f, line: { id, ok: false, text: T(M(MT.dimEarly, `${Math.round(firstShare * 100)}% in the first quarter`, `${Math.round(firstShare * 100)}% ברבע הראשון`)), why: MT.whyDimEarly, aim: { en: 'spread evenly', he: 'פרוס באופן שווה' } }, sev: Math.max(1.2, sevShape), tag: 'dim-early', mark: null };
  if (signed < need) return { fit: f, line: { id, ok: false, text: T(M(dir > 0 ? MT.crescSmall : MT.dimSmall, got.en, got.he)), why: MT.whySmall, aim: needAim }, sev: Math.max(1.05, sevShape), tag: `${id}-small`, mark: null };
  if (f.r2 < 0.8) return { fit: f, line: { id, ok: false, text: T(M(dir > 0 ? MT.crescUneven : MT.dimUneven, `${steadyShare(f.r2)} steady`, `יציב ב־${steadyShare(f.r2)}`)), why: dir > 0 ? MT.whyUneven : MT.whyDimUneven, aim: { en: '80% steady or more', he: 'יציב ב־80% ומעלה' } }, sev: Math.max(1.05, sevShape), tag: `${id}-uneven`, mark: null };
  return { fit: f, line: { id, ok: true, text: T(dir > 0 ? MT.crescOk : MT.dimOk) }, sev: sevShape, tag: null, mark: null };
}

/** The turning onset: the one farthest in pitch from where the hand started (the top of a scale, the outer note of contrary motion). */
function turnOf(os: On[]): number {
  let t = 0;
  for (let k = 1; k < os.length; k++) if (Math.abs(os[k].pitch - os[0].pitch) > Math.abs(os[t].pitch - os[0].pitch)) t = k;
  return t;
}

function shapeOf(drill: Drill, per: NoteResult[], span: number, add: Adder): TouchReport['shape'] {
  const goal = drill.goal.dynamics;
  const loudTurn = goal === 'cresc';
  const hs = handsOf(drill);
  const both = hs.length === 2;
  let worst: { sev: number; h: Hand; up: HalfResult; down: HalfResult | null; off: number } | null = null;
  const series: Partial<Record<Hand, On[]>> = {};
  for (const h of hs) {
    const os = onsetsOf(drill, per, h);
    series[h] = os;
    if (os.length < 4) continue;
    const t = turnOf(os);
    // the played turn: the loudest (cresc) / softest (dim-cresc) point of the smoothed line
    const v = os.map((o) => o.vel);
    const sm = v.map((_, k) => {
      const w = [v[k - 1], v[k], v[k + 1]].filter((x): x is number => x !== null && x !== undefined);
      return w.length ? mean(w) : null;
    });
    let p = -1;
    sm.forEach((x, k) => x !== null && (p < 0 || (loudTurn ? x > sm[p]! : x < sm[p]!)) && (p = k));
    const off = p < 0 ? 0 : p - t;
    const up = half(os, 0, t, loudTurn ? 1 : -1, span, off, both ? h : null);
    const down = t < os.length - 2 ? half(os, t, os.length - 1, loudTurn ? -1 : 1, span, 0, both ? h : null) : null;
    const sev = Math.max(up.sev, down?.sev ?? 0);
    if (!worst || sev > worst.sev) worst = { sev, h, up, down, off };
  }
  if (!worst) return undefined;
  const shape: NonNullable<TouchReport['shape']> = { up: worst.up.fit, down: worst.down?.fit ?? null, peakOff: worst.off, jump: 0 };
  for (const r of [worst.up, worst.down]) {
    if (!r) continue;
    // hands together: which hand's shape was the weaker one (the profile's "crescendos weaker in the LH")
    add(r.line, r.sev, r.tag ? (both ? [r.tag, `shape-${worst.h}`] : r.tag) : null, r.mark ? [r.mark] : []);
  }
  // hands together: the two velocity lines at the shared onsets
  if (both && series.R && series.L) {
    const lb = new Map(series.L.map((o) => [Math.round(o.beat * 1e4), o]));
    const rv: number[] = [];
    const lv: number[] = [];
    for (const o of series.R) {
      const l = lb.get(Math.round(o.beat * 1e4));
      if (l && o.vel !== null && l.vel !== null) (rv.push(o.vel), lv.push(l.vel));
    }
    if (rv.length >= 4) {
      const c = corr(rv, lv);
      const diff = mean(rv.map((x, i) => x - lv[i]));
      const lim = Math.max(10, 0.12 * span);
      const sev = Math.max(c === null ? 0 : (1 - c) / 0.2, Math.abs(diff) / lim);
      const ok = sev <= 1;
      const text = ok ? MT.handsDynOk : c !== null && c < 0.8 ? MT.handsDynApart : MT.handsLouder(diff > 0 ? 'R' : 'L', Math.round(Math.abs(diff)));
      add({ id: 'hands-dyn', ok, text, ...(ok ? {} : { why: MT.whyHandsDyn }) }, sev, ok ? null : 'hands-dyn', []);
      shape.hands = { corr: c, diff };
    }
  }
  return shape;
}

// ───────────────────────────── E3b / G1: written levels ─────────────────────────────

const dynOf = (n: ExpNote): Dyn | undefined => n.dynMark;
function zonesOf(drill: Drill, per: NoteResult[], cal: DrillCalibration | undefined, span: number, add: Adder, soft: boolean) {
  // consecutive onsets (both hands, by time) with the same written level
  const byBeat = new Map<number, number[]>();
  drill.notes.forEach((n, i) => dynOf(n) && byBeat.set(Math.round(n.beat * 1e4), [...(byBeat.get(Math.round(n.beat * 1e4)) ?? []), i]));
  const beats = [...byBeat.keys()].sort((a, b) => a - b);
  const zones: { d: Dyn; idx: number[]; from: number; to: number }[] = [];
  for (const b of beats) {
    const idx = byBeat.get(b)!;
    const d = dynOf(drill.notes[idx[0]])!;
    const z = zones[zones.length - 1];
    if (z && z.d === d) (z.idx.push(...idx), (z.to = drill.notes[idx[0]].beat));
    else zones.push({ d, idx: [...idx], from: drill.notes[idx[0]].beat, to: drill.notes[idx[0]].beat });
  }
  if (!zones.length) return;
  const meter = drill.meter || 4;
  const base = drill.barBase ?? 1;
  const where = (z: (typeof zones)[number]): L | null => (drill.goal.dynamics === 'terraced' ? null : barsLabel(base + Math.floor(z.from / meter + 1e-6), base + Math.floor(z.to / meter + 1e-6)));
  const meds: (number | null)[] = [];
  let worst: { sev: number; line: TouchLine; marks: { i: number; mark: TouchMark }[]; span: [number, number] } | null = null;
  for (const z of zones) {
    const vs = z.idx.filter((i) => !drill.notes[i].accent && per[i]?.played).map((i) => per[i].played!.vel);
    if (vs.length < 2) {
      meds.push(null);
      continue;
    }
    const m = med(vs);
    meds.push(m);
    // SPEC-REPERTOIRE-READING §2.8: a score's written dynamics are compared by contrast between marked regions (the
    // steps below), never against an absolute band — a keyboard's curve and the room decide what "p" measures
    if (soft) continue;
    const [lo, hi] = dynBand(z.d, cal);
    const out = m < lo ? lo - m : m > hi ? m - hi : 0;
    const sev = out === 0 ? 0.5 : 1 + out / (0.1 * span);
    if (out > 0 && (!worst || sev > worst.sev)) worst = { sev, line: { id: 'zones', ok: false, text: MT.zoneMiss(where(z), z.d, levelOfVel(m, cal)), why: MT.whyZone, aim: { en: `${Math.round(lo)}–${Math.round(hi)}`, he: `${Math.round(lo)}–${Math.round(hi)}` } }, marks: [], span: [z.from, z.to] };
    // inside a zone: no crescendo of its own (terraced, not a ramp)
    if (drill.goal.dynamics === 'terraced' && vs.length >= 4) {
      const f = fit(vs.map((v, k) => [k, v] as [number, number]));
      if (f && Math.abs(f.range) > 0.25 * span) {
        const s = Math.abs(f.range) / (0.25 * span);
        if (!worst || s > worst.sev) worst = { sev: s, line: { id: 'zones', ok: false, text: { en: `${MT.zoneDrift.en}: ${Math.round(Math.abs(f.range))}`, he: `${MT.zoneDrift.he}: ${Math.round(Math.abs(f.range))}` }, why: MT.whyZone, aim: { en: `under ${Math.round(0.25 * span)}`, he: `מתחת ל־${Math.round(0.25 * span)}` } }, marks: [], span: [z.from, z.to] };
      }
    }
  }
  // a step between neighbouring zones, in the written direction (at least 10 % of the span)
  for (let k = 1; k < zones.length; k++) {
    const a = meds[k - 1];
    const b = meds[k];
    if (a === null || b === null || RANK[zones[k].d] === RANK[zones[k - 1].d]) continue;
    const want = Math.sign(RANK[zones[k].d] - RANK[zones[k - 1].d]);
    const step = want * (b - a);
    if (step < 0.1 * span) {
      const s = 1 + (0.1 * span - step) / (0.1 * span);
      // a piece (soft): where, and what against what ("Bar 5: the p was not softer than the f before it")
      const at = soft ? where(zones[k]) : null;
      const text0 = at ? MT.zoneStep(at, zones[k].d, zones[k - 1].d, want < 0) : MT.zoneFlat;
      const text = { en: `${text0.en} (step ${Math.round(step)})`, he: `${text0.he} (מדרגה ${Math.round(step)})` };
      if (!worst || s > worst.sev) worst = { sev: s, line: { id: 'zones', ok: false, text, why: MT.whyZone, aim: { en: `step ${Math.round(0.1 * span)}+`, he: `מדרגה ${Math.round(0.1 * span)}+` } }, marks: [{ i: zones[k].idx[0], mark: 'jump' }], span: [zones[k].from, zones[k].to] };
    }
  }
  if (worst) add(worst.line, soft ? Math.min(1.4, worst.sev) : worst.sev, 'zones', worst.marks, worst.span);
  else add({ id: 'zones', ok: true, text: MT.zonesOk([...new Set(zones.map((z) => z.d))].join(' → ')) }, 0.5, null, []);
}

/** G1: hairpins — the velocity of the top line through each hairpin moves the written way. */
function hairpinsOf(drill: Drill, per: NoteResult[], span: number, add: Adder): void {
  const runs: { dir: 'cresc' | 'dim'; vs: number[]; from: number; to: number }[] = [];
  const os = [...onsetsOf(drill, per, 'R'), ...onsetsOf(drill, per, 'L')].filter((o) => drill.notes[o.idx[0]].hair).sort((a, b) => a.beat - b.beat);
  for (const o of os) {
    const d = drill.notes[o.idx[0]].hair!;
    const r = runs[runs.length - 1];
    if (r && r.dir === d && o.beat - r.to <= (drill.meter || 4)) {
      if (o.vel !== null) r.vs.push(o.vel);
      r.to = o.beat;
    } else runs.push({ dir: d, vs: o.vel !== null ? [o.vel] : [], from: o.beat, to: o.beat });
  }
  const meter = drill.meter || 4;
  const base = drill.barBase ?? 1;
  let bad: { r: (typeof runs)[number]; sev: number } | null = null;
  let judged = 0;
  for (const r of runs) {
    if (r.vs.length < 4) continue;
    judged++;
    const q = Math.max(1, Math.round(r.vs.length / 4));
    const rise = (mean(r.vs.slice(-q)) - mean(r.vs.slice(0, q))) * (r.dir === 'cresc' ? 1 : -1);
    const need = Math.max(6, 0.08 * span);
    if (rise < need) {
      const sev = 1 + (need - rise) / need;
      if (!bad || sev > bad.sev) bad = { r, sev };
    }
  }
  if (!judged) return;
  if (bad) add({ id: 'hair', ok: false, text: MT.hairMiss(barsLabel(base + Math.floor(bad.r.from / meter + 1e-6), base + Math.floor(bad.r.to / meter + 1e-6)), bad.r.dir === 'cresc'), why: MT.whyHair, aim: { en: 'the written way', he: 'בכיוון הכתוב' } }, Math.min(1.4, bad.sev), 'hair', [], [bad.r.from, bad.r.to]);
  else add({ id: 'hair', ok: true, text: MT.hairOk }, 0.5, null, []);
}

/** E4: an even level — the band, which way it missed, and no creeping louder through the take. */
function levelOf(drill: Drill, per: NoteResult[], cal: DrillCalibration | undefined, span: number, add: Adder) {
  // (the share of the notes in the band is analyzeTake's own factor on an even take: the level line only says which way)
  evenLevel(per.filter((r) => r.played && !r.exp.accent).map((r) => r.played!.vel), drill.goal.dynamics!.slice(5) as Dyn, cal, span, add, null);
}
/** The notes' level against the band of `lvl`, and the creep. `hand`: one hand's level inside a voicing take, where the
 *  share in the band (≥ 85 %, analyze.ts E4) is graded here. */
function evenLevel(vs: number[], lvl: Dyn, cal: DrillCalibration | undefined, span: number, add: Adder, hand: Hand | null) {
  if (vs.length < 4) return;
  const [lo, hi] = dynBand(lvl, cal);
  const m = med(vs);
  // the take's own trend (velocity over the notes in order)
  const f = fit(vs.map((v, k) => [k, v] as [number, number]));
  const rise = f ? f.range : 0;
  if (rise >= 0.15 * span && f && f.r2 >= 0.25) add({ id: 'creep', ok: false, text: MT.creep(Math.round(rise)), why: MT.whyCreep, aim: { en: `under ${Math.round(0.15 * span)}`, he: `מתחת ל־${Math.round(0.15 * span)}` } }, rise / (0.15 * span), 'creep', []);
  // owner 2026-12-11: the measured velocity (the take's median) and the band it should sit in
  const band: L = { en: `${Math.round(lo)}–${Math.round(hi)}`, he: `${Math.round(lo)}–${Math.round(hi)}` };
  const tag = handTag(hand);
  const at = (x: L): L => ({ en: `${tag.en}${x.en}: velocity ${Math.round(m)}`, he: `${tag.he}${x.he}: עוצמה ${Math.round(m)}` });
  if (hand) {
    const sev = (1 - vs.filter((v) => v >= lo && v <= hi).length / vs.length) / 0.15;
    const over = vs.filter((v) => v > hi).length >= vs.filter((v) => v < lo).length;
    if (sev > 1) add({ id: 'level', ok: false, text: at(over ? MT.tooLoud(lvl) : MT.tooSoft(lvl)), why: MT.whySoftHand(lvl), aim: band }, sev, over ? 'level-loud' : 'level-soft', []);
    else add({ id: 'level', ok: true, text: { en: tag.en + MT.levelOk(lvl).en, he: tag.he + MT.levelOk(lvl).he } }, sev, null, []);
    return;
  }
  if (m > hi) add({ id: 'level', ok: false, text: at(MT.tooLoud(lvl)), why: MT.whyLevel(lvl), aim: band }, 0, 'level-loud', []);
  else if (m < lo) add({ id: 'level', ok: false, text: at(MT.tooSoft(lvl)), why: MT.whyLevel(lvl), aim: band }, 0, 'level-soft', []);
  else add({ id: 'level', ok: true, text: MT.levelOk(lvl) }, 0, null, []);
}

/**
 * Balance L7–L8: the shape of the leading line inside a voicing take. The leading notes (`accent`: the top note of each
 * chord, or the hand that sings) under a written hairpin are graded run by run with the scale's own halves (`half`); the
 * accompanying notes never hide or lend a shape. No hairpin on the leading notes: nothing to grade.
 */
function leadShapeOf(drill: Drill, per: NoteResult[], span: number, add: Adder): TouchReport['shape'] {
  const out: { dir: 1 | -1; r: HalfResult }[] = [];
  for (const h of handsOf(drill)) {
    const runs: { key: string; dir: 1 | -1; os: On[] }[] = [];
    drill.notes
      .map((n, i) => ({ n, i }))
      .filter((x) => x.n.hand === h && x.n.accent)
      .sort((a, b) => a.n.beat - b.n.beat)
      .forEach(({ n, i }) => {
        const key = n.hair ? `${n.hair}|${n.hairSeg ?? 0}` : '';
        const p = per[i]?.played;
        const o: On = { beat: n.beat, idx: [i], pitch: n.pitch, vel: p ? p.vel : null, on: p ? p.on : null, dev: per[i]?.dev ?? null };
        const last = runs[runs.length - 1];
        if (last && last.key === key) last.os.push(o);
        // (a hairpin that turns starts its second half on the turning note, as the scale's halves do)
        else runs.push({ key, dir: n.hair === 'dim' ? -1 : 1, os: key && last?.key ? [last.os[last.os.length - 1], o] : [o] });
      });
    for (const r of runs) if (r.key && r.os.length >= 4) out.push({ dir: r.dir, r: half(r.os, 0, r.os.length - 1, r.dir, span, 0, null) });
  }
  if (!out.length) return undefined;
  // one line per direction: the worst run of each
  const worst = (d: 1 | -1) => out.filter((x) => x.dir === d).reduce<HalfResult | null>((a, x) => (!a || x.r.sev > a.sev ? x.r : a), null);
  const up = worst(1);
  const down = worst(-1);
  for (const r of [up, down]) if (r) add(r.line, r.sev, r.tag, r.mark ? [r.mark] : []);
  return { up: up?.fit ?? null, down: down?.fit ?? null, peakOff: 0, jump: 0 };
}
/** Balance L8: the hand with no leading note, its level written (`dynMark` on every note), held at that level (E4). */
function softHandOf(drill: Drill, per: NoteResult[], cal: DrillCalibration | undefined, span: number, add: Adder): void {
  for (const h of handsOf(drill)) {
    const idx = drill.notes.map((n, i) => ({ n, i })).filter((x) => x.n.hand === h);
    const lvl = idx[0]?.n.dynMark;
    if (!lvl || idx.some((x) => x.n.accent || x.n.dynMark !== lvl)) continue;
    evenLevel(idx.filter((x) => per[x.i]?.played).map((x) => per[x.i].played!.vel), lvl, cal, span, add, h);
  }
}

// ───────────────────────────── G3: notes and positions ─────────────────────────────
// Owner 2026-11-17: the written fingering is only a suggestion (a jazz player often uses their own), so a take reports
// what is OBSERVED, tied to notes and places: a note that is soft / loud / late every time it comes, a bump or a late
// note right after the crossing points. Which finger may cause it is a long-term hypothesis (model.ts fingerHypotheses).

const SHAPED = new Set(['cresc', 'dim-cresc', 'terraced', 'voicing', 'accent3', 'accent4']);
const PC_NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const PC_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
/** A pitch class named as the drill's key spells it (sharp keys sharp). */
export const pcName = (pc: number, key: number): string => ([7, 2, 9, 4, 11, 6].includes(((key % 12) + 12) % 12) ? PC_SHARP : PC_NAME)[((pc % 12) + 12) % 12];
/** Is this note right after a crossing point (the suggested thumb under / over, in the run's direction)? */
export function afterCrossing(prev: ExpNote, n: ExpNote): boolean {
  if (prev.finger === undefined || n.finger === undefined) return false;
  const up = n.pitch > prev.pitch;
  const goingOut = n.hand === 'R' ? up : !up;
  // thumb under after 3 / 4 going out; a 3 / 4 crossing over the thumb coming back
  return (n.finger === 1 && (prev.finger === 3 || prev.finger === 4) && goingOut) || (prev.finger === 1 && (n.finger === 3 || n.finger === 4) && !goingOut);
}
/** Late after the crossings (2026-12-25): a pattern, not chance. How much later than the note before it each note after a crossing comes
 *  (`cross`), against the same step everywhere else (`rest`: the player's own unsteadiness): on average LATE_CROSS_MS more, and two
 *  and a half standard errors out. (Two steps of 20 ms, as before, came by chance in 4 to 43 % of the takes of a player of 8 to 20 ms.) */
const LATE_CROSS_MS = 20;
/** A thumb late only going out (under) or only coming back (over): each kind alone is half the data, so it must stand further out. */
const LATE_CROSS_Z_ONE = 3.2;
export function lateAfterCrossing(cross: readonly number[], rest: readonly number[], z = 2.5): boolean {
  if (cross.length < 2 || rest.length < 6) return false;
  const more = mean([...cross]) - mean([...rest]);
  const sd = Math.sqrt(rest.reduce((s, x) => s + (x - mean([...rest])) ** 2, 0) / (rest.length - 1));
  return more >= LATE_CROSS_MS && more >= z * sd * Math.sqrt(1 / cross.length + 1 / rest.length);
}
function fingersOf(drill: Drill, per: NoteResult[], span: number, add: Adder): TouchReport['fingers'] {
  // an expression combination (expr.ts): a level asked is an even take; a shape, an accent or a balance is shaped
  const xs = drill.goal.expr;
  const xShaped = !!xs?.some((v) => v.axis === 'loud-shape' || v.axis === 'accent' || v.axis === 'balance');
  const shaped = SHAPED.has(drill.goal.dynamics ?? '') || (xs?.length ? xShaped : drill.notes.some((n) => n.dynMark || n.hair));
  const even = !!drill.goal.dynamics?.startsWith('even-') || (!!xs?.some((v) => v.axis === 'loud') && !xShaped);
  const hs = handsOf(drill);
  const both = hs.length === 2;
  const key = drill.tonic?.key ?? drill.spec.key;
  const out: NonNullable<TouchReport['fingers']> = [];
  let soft: { h: Hand; pc: number; pct: number; sev: number; loud: boolean } | null = null;
  let late: { h: Hand; pc: number; ms: number } | null = null;
  const bumps: number[] = [];
  const lateCross: number[] = [];
  const [stepUnder, stepOver, stepRest]: [number[], number[], number[]] = [[], [], []];
  for (const h of hs) {
    const plain = drill.notes.map((n, i) => ({ n, i, r: per[i] })).filter((x) => x.n.hand === h && soloInHand(drill.notes, x.n) && !x.n.accent && x.r?.played && x.r.ok);
    if (plain.length < 8) continue;
    const handVel = med(plain.map((x) => x.r.played!.vel));
    const handDev = mean(plain.filter((x) => x.r.dev !== null).map((x) => x.r.dev!));
    const pcs = [...new Set(plain.map((x) => ((x.n.pitch % 12) + 12) % 12))];
    if (pcs.length < 3) continue;
    for (const pc of pcs) {
      const xs = plain.filter((x) => ((x.n.pitch % 12) + 12) % 12 === pc);
      if (xs.length < 3) continue;
      const vs = xs.map((x) => x.r.played!.vel / Math.max(1, handVel));
      const vel = med(vs);
      // "every time": the note sits on the same side of the hand's level on (nearly) every appearance
      const sameSide = vs.filter((v) => Math.sign(v - 1) === Math.sign(vel - 1)).length / vs.length;
      const lt = mean(xs.filter((x) => x.r.dev !== null).map((x) => x.r.dev!)) - handDev;
      out.push({ key: `${h}:${pc}`, vel, late: lt, n: xs.length });
      if (!shaped && sameSide >= 0.75) {
        const d = Math.abs(vel - 1);
        if (d >= 0.12 && d * handVel >= Math.max(6, 0.06 * span)) {
          const sev = even ? d / 0.12 : 0.9;
          if (!soft || d * 100 > soft.pct) soft = { h, pc, pct: Math.round(d * 100), sev, loud: vel > 1 };
        }
      }
      if (lt >= 15 && (!late || lt > late.ms)) late = { h, pc, ms: Math.round(lt) };
    }
    // right after the crossing points: a bump (louder than both neighbours) or a late note
    plain.forEach((x, k) => {
      if (k === 0) return;
      const pd = plain[k - 1].r.dev;
      const step = x.r.dev !== null && pd !== null ? x.r.dev - pd : null;
      const crossed = afterCrossing(plain[k - 1].n, x.n);
      // (the step right after a late one only comes back: it says nothing of the player's own unsteadiness)
      if (step !== null && (crossed || k < 2 || !afterCrossing(plain[k - 2].n, plain[k - 1].n))) (crossed ? (x.n.finger === 1 ? stepUnder : stepOver) : stepRest).push(step);
      if (k === plain.length - 1 || !crossed) return;
      const nb = (plain[k - 1].r.played!.vel + plain[k + 1].r.played!.vel) / 2;
      if (!shaped && x.r.played!.vel >= 1.12 * nb && x.r.played!.vel - nb >= 6) bumps.push(x.i);
      if (step !== null && step >= LATE_CROSS_MS) lateCross.push(x.i);
    });
  }
  if (soft) {
    const nm = pcName(soft.pc, key);
    const text = soft.loud ? MT.noteLoud(both ? soft.h : null, nm, soft.pct) : MT.noteSoft(both ? soft.h : null, nm, soft.pct);
    const marks = drill.notes.map((n, i) => ({ n, i })).filter((x) => x.n.hand === soft!.h && ((x.n.pitch % 12) + 12) % 12 === soft!.pc && per[x.i]?.played).map((x) => ({ i: x.i, mark: 'soft' as TouchMark }));
    add({ id: 'finger', ok: false, text, why: soft.loud ? MT.whyNoteLoud : MT.whyNoteSoft, aim: { en: 'within 12%', he: 'עד 12%' } }, soft.sev, soft.loud ? `loud-note:${soft.h}${soft.pc}` : `soft-note:${soft.h}${soft.pc}`, marks);
  } else if (out.length && !shaped) add({ id: 'finger', ok: true, text: MT.notesEven }, 0, null, []);
  if (late) add({ id: 'late-finger', ok: false, text: MT.noteLate(both ? late.h : null, pcName(late.pc, key), late.ms), why: MT.whyLate, aim: { en: 'under 15 ms', he: 'מתחת ל־15 ms' } }, 0.9, `late-note:${late.h}${late.pc}`, []);
  if (bumps.length >= 2) add({ id: 'thumb', ok: false, text: MT.crossBump(bumps.length), why: MT.whyThumb, aim: { en: 'at most 1', he: 'לכל היותר 1' } }, even ? 1.2 : 0.9, 'thumb', bumps.map((i) => ({ i, mark: 'thumb' as TouchMark })));
  if (lateCross.length >= 2 && (lateAfterCrossing([...stepUnder, ...stepOver], stepRest) || lateAfterCrossing(stepUnder, stepRest, LATE_CROSS_Z_ONE) || lateAfterCrossing(stepOver, stepRest, LATE_CROSS_Z_ONE))) add({ id: 'late-finger', ok: false, text: MT.crossLate(lateCross.length), why: MT.whyThumb, aim: { en: 'at most 1', he: 'לכל היותר 1' } }, 0.9, 'cross-late', lateCross.map((i) => ({ i, mark: 'thumb' as TouchMark })));
  return out.length ? out : undefined;
}

// ───────────────────────────── G4: lengths ─────────────────────────────

const pedalDownAt = (ev: PedalEvent[], t: number): boolean => {
  let d = false;
  for (const e of ev) {
    if (e.at > t) break;
    d = e.down;
  }
  return d;
};
function lengthsOf(drill: Drill, bpm: number, per: NoteResult[], pedal: PedalEvent[], soft: boolean, add: Adder, expMs: (b: number) => number): TouchReport['lengths'] {
  const ev = transitions(pedal).sort((a, b) => a.at - b.at);
  const beatMs = 60000 / bpm;
  let long = 0;
  let held = 0;
  let rests = 0;
  let rel = 0;
  const marks: { i: number; mark: TouchMark }[] = [];
  const ringBy: Record<Hand, number> = { R: 0, L: 0 };
  drill.notes.forEach((n, i) => {
    const r = per[i];
    if (!r?.played || r.played.off === null || n.stac || n.hold) return;
    const L = expMs(n.beat + n.dur) - expMs(n.beat);
    const E = r.played.on + L;
    // under the sustain pedal the release is not heard: not judged
    if (pedalDownAt(ev, E - 20)) return;
    const next = drill.notes.filter((m) => m.hand === n.hand && m.beat > n.beat + 1e-6).reduce<number | null>((a, m) => (a === null || m.beat < a ? m.beat : a), null);
    if (next === null) return;
    const len = r.played.off - r.played.on;
    if (n.dur >= 1 - 1e-6) {
      long++;
      if (len >= 0.8 * L) held++;
      else marks.push({ i, mark: 'short' });
    }
    if (next - (n.beat + n.dur) >= 0.24) {
      rests++;
      if (r.played.off <= E + Math.max(80, 0.3 * beatMs)) rel++;
      else {
        marks.push({ i, mark: 'long' });
        ringBy[n.hand]++;
      }
    }
  });
  if (long >= 2) {
    const share = held / long;
    const sev = (1 - share) / 0.15;
    add(share >= 1 - 1e-9 ? { id: 'lengths', ok: true, text: MT.lengthsOk } : { id: 'lengths', ok: false, text: MT.lengthsShort(long - held), why: MT.whyLengths, aim: { en: `all ${long} held`, he: `כל ה־${long} מוחזקים` } }, soft ? Math.min(1.4, sev) : sev, share < 1 ? 'lengths' : null, marks.filter((m) => m.mark === 'short'));
  }
  if (rests >= 1) {
    const share = rel / rests;
    const sev = (1 - share) / 0.15;
    const h: Hand | null = ringBy.R && ringBy.L ? null : ringBy.L ? 'L' : ringBy.R ? 'R' : null;
    const both = handsOf(drill).length === 2;
    add(share >= 1 - 1e-9 ? { id: 'release', ok: true, text: MT.releaseOk } : { id: 'release', ok: false, text: MT.releaseLong(both ? h : null, rests - rel), why: MT.whyRelease, aim: { en: `all ${rests} clean`, he: `כל ה־${rests} נקיות` } }, soft ? Math.min(1.4, sev) : sev, share < 1 ? 'release' : null, marks.filter((m) => m.mark === 'long'));
  }
  return long + rests ? { held, long, rel, rests } : undefined;
}

/** SPEC-PIECE-TOUCH §7 (SHADOW, owner Q3): a dot also counts short when its gap to the hand's next onset is under this
 *  (ms) and the silence before that onset is at least STAC_FLOOR_SILENCE_MS. Logged only (TouchReport.stacFloor). */
export const STAC_FLOOR_GAP_MS = 250;
export const STAC_FLOOR_SILENCE_MS = 35;
/** G1: staccato dots and slurs as written. */
function articulationOf(drill: Drill, per: NoteResult[], add: Adder, cap = 1.4): TouchReport['stacFloor'] {
  const nextOn = (n: ExpNote): number | null => {
    const b = drill.notes.filter((m) => m.hand === n.hand && m.beat > n.beat + 1e-6).reduce<number | null>((a, m) => (a === null || m.beat < a ? m.beat : a), null);
    if (b === null) return null;
    const i = drill.notes.findIndex((m) => m.hand === n.hand && Math.abs(m.beat - b) < 1e-6 && per[drill.notes.indexOf(m)]?.played);
    return i >= 0 ? per[i].played!.on : null;
  };
  let sN = 0;
  let sOk = 0;
  let sFloor = 0;
  const sMarks: { i: number; mark: TouchMark }[] = [];
  let lN = 0;
  let lOk = 0;
  const lMarks: { i: number; mark: TouchMark }[] = [];
  drill.notes.forEach((n, i) => {
    const r = per[i];
    if (!r?.played || r.played.off === null) return;
    const nx = nextOn(n);
    if (nx === null || nx <= r.played.on) return;
    const gap = nx - r.played.on;
    if (n.stac) {
      sN++;
      const live = (r.played.off - r.played.on) / gap <= 0.6;
      if (live) sOk++;
      else sMarks.push({ i, mark: 'long' });
      // §7 the short-gap floor, in shadow: the live verdict above never reads it
      if (live || (gap < STAC_FLOOR_GAP_MS && nx - r.played.off >= STAC_FLOOR_SILENCE_MS)) sFloor++;
    }
    if (n.slur !== undefined) {
      const nxt = drill.notes.find((m) => m.hand === n.hand && m.slur === n.slur && m.beat > n.beat + 1e-6);
      if (!nxt) return;
      lN++;
      if (r.played.off - nx >= -10) lOk++;
      else lMarks.push({ i, mark: 'short' });
    }
  });
  if (sN >= 2) {
    const sh = sOk / sN;
    add(sh >= 0.8 ? { id: 'stac', ok: true, text: MT.stacOk, n: { ok: sOk, of: sN } } : { id: 'stac', ok: false, text: MT.stacLong(sOk, sN), why: MT.whyStac, aim: MT.stacAim(sOk, sN), n: { ok: sOk, of: sN } }, Math.min(cap, (1 - sh) / 0.2), sh >= 0.8 ? null : 'stac', sMarks);
  }
  if (lN >= 2) {
    const sh = lOk / lN;
    add(sh >= 0.8 ? { id: 'slur', ok: true, text: MT.slurOk, n: { ok: lOk, of: lN } } : { id: 'slur', ok: false, text: MT.slurGap(lOk, lN), why: MT.whySlur, aim: MT.slurAim(lOk, lN), n: { ok: lOk, of: lN } }, Math.min(cap, (1 - sh) / 0.2), sh >= 0.8 ? null : 'slur', lMarks);
  }
  return sN >= 2 ? { n: sN, live: sOk, floor: sFloor } : undefined;
}

// ───────────────────────────── G5: drift, swing ─────────────────────────────

/** Local tempo of the first and the last third of the take, from the played onsets against the written times. */
export function tempoDrift(pts: { t: number; on: number }[], bpm: number): { from: number; to: number } | null {
  if (pts.length < 9) return null;
  const s = [...pts].sort((a, b) => a.t - b.t);
  const k = Math.floor(s.length / 3);
  const a = fit(s.slice(0, k + 1).map((p) => [p.t, p.on]));
  const b = fit(s.slice(s.length - k - 1).map((p) => [p.t, p.on]));
  // each third must last long enough for a tempo to mean something (a short fast run's jitter is not a drift)
  if (s[k].t - s[0].t < 1500 || s[s.length - 1].t - s[s.length - 1 - k].t < 1500) return null;
  if (!a || !b || a.slope <= 0 || b.slope <= 0) return null;
  return { from: bpm / a.slope, to: bpm / b.slope };
}

/** The stylistic swing band at a tempo: about a triplet (0.67) up to ♩140, leaning straighter to ~0.58 at ♩250. */
export function swingBand(bpm: number, ratio?: number): { target: number; lo: number; hi: number } {
  if (ratio !== undefined) return { target: ratio, lo: ratio - 0.05, hi: ratio + 0.05 };
  const target = Math.max(0.58, Math.min(2 / 3, 2 / 3 - Math.max(0, bpm - 140) * 0.0008));
  return { target, lo: target - 0.08, hi: target + 0.06 };
}

/**
 * The swing ratio of a take: per beat with a played on-beat note, its off-beat 8th and the next beat (same hand), the
 * long note's share of the beat. Median and spread; null with fewer than three such beats.
 */
export function measureSwing(drill: Drill, onOf: (i: number) => number | null): { ratio: number; sd: number; n: number } | null {
  const rs: number[] = [];
  for (const h of handsOf(drill)) {
    const at = new Map<number, number>();
    drill.notes.forEach((n, i) => {
      if (n.hand !== h) return;
      const on = onOf(i);
      if (on === null) return;
      const k = Math.round(n.beat * 2);
      if (Math.abs(n.beat * 2 - k) > 1e-4) return;
      at.set(k, Math.min(at.get(k) ?? Infinity, on));
    });
    for (const [k, a] of at) {
      if (k % 2) continue;
      const m = at.get(k + 1);
      const b = at.get(k + 2);
      if (m === undefined || b === undefined || b <= a) continue;
      rs.push((m - a) / (b - a));
    }
  }
  if (rs.length < 3) return null;
  return { ratio: med(rs), sd: sdOf(rs), n: rs.length };
}

/**
 * The pair ratio of a dotted / reverse-dotted figure (owner 2026-12-20: "3:1 played as 2:1"). Per hand, the written onsets
 * go two by two (long-short, or short-long) and the next pair starts one pair on: the second onset's share of the pair is
 * 0.75 (dotted) or 0.25 (reverse-dotted). Measured as swing is — the median over the take's pairs and their spread; the
 * written columns decide which pairs count (a pair not written at that share is left out). Null: not a dotted item, a
 * swung or mapped one, or fewer than three pairs played.
 */
export interface PairRatio {
  /** The played second onset's share of the pair (median). */
  ratio: number;
  /** The written share: 0.75 / 0.25. */
  target: number;
  sd: number;
  n: number;
}
export const dottedTarget = (drill: Drill): number | null => (drill.spec.swing || drill.swingRatio !== undefined ? null : drill.spec.variant === 'dotted' ? 0.75 : drill.spec.variant === 'rev-dotted' ? 0.25 : null);
/** Per hand, the written pairs: the note indices of the first onset, the second and the next pair's first (the last pair has no next). */
function dottedPairs(drill: Drill): { a: number[]; m: number[]; b: number[] | null; beatM: number; beatA: number }[] {
  const target = dottedTarget(drill);
  if (target === null) return [];
  const out: { a: number[]; m: number[]; b: number[] | null; beatM: number; beatA: number }[] = [];
  for (const h of handsOf(drill)) {
    const cols = new Map<number, number[]>();
    drill.notes.forEach((n, i) => {
      if (n.hand !== h) return;
      const k = Math.round(n.beat * 1e4);
      cols.set(k, [...(cols.get(k) ?? []), i]);
    });
    const ks = [...cols.keys()].sort((x, y) => x - y);
    for (let j = 0; j + 1 < ks.length; j += 2) {
      const a = ks[j] / 1e4;
      const m = ks[j + 1] / 1e4;
      const next = ks[j + 2];
      // the share written: the next pair's first onset when there is one, else the figure's own length (m − a) / target
      const span = next !== undefined ? next / 1e4 - a : (m - a) / target;
      if (Math.abs((m - a) / span - target) > 1e-3) continue;
      out.push({ a: cols.get(ks[j])!, m: cols.get(ks[j + 1])!, b: next !== undefined ? cols.get(next)! : null, beatM: m, beatA: a });
    }
  }
  return out;
}
export function measureDotted(drill: Drill, onOf: (i: number) => number | null): PairRatio | null {
  const target = dottedTarget(drill);
  if (target === null) return null;
  const first = (is: number[]): number | null => {
    const ons = is.map(onOf).filter((x): x is number => x !== null);
    return ons.length ? Math.min(...ons) : null;
  };
  const rs: number[] = [];
  for (const p of dottedPairs(drill)) {
    if (!p.b) continue;
    const a = first(p.a);
    const m = first(p.m);
    const b = first(p.b);
    if (a === null || m === null || b === null || b <= a) continue;
    rs.push((m - a) / (b - a));
  }
  if (rs.length < 3) return null;
  return { ratio: med(rs), sd: sdOf(rs), n: rs.length, target };
}
/** The beats (×1e4, rounded) of the second onsets of the written pairs: the notes a ratio error moves. */
export function pairSecondKeys(drill: Drill): Set<number> {
  return new Set(dottedPairs(drill).map((p) => Math.round(p.beatM * 1e4)));
}
/** The written beat map of a take played at `ratio`: each pair's second onset moved to that share of the pair. */
export function retimeDotted(drill: Drill, ratio: number): (beat: number) => number {
  const target = dottedTarget(drill);
  const to = new Map<number, number>();
  if (target !== null) for (const p of dottedPairs(drill)) to.set(Math.round(p.beatM * 1e4), p.beatA + ((p.beatM - p.beatA) / target) * ratio);
  return (b) => to.get(Math.round(b * 1e4)) ?? b;
}
/** A pair ratio this far off the written one (share of the pair) is a fault of its own; 2:1 against 3:1 is 0.083. */
export const RATIO_TOL = 0.05;
/** …when the pairs agree: a spread above this is an uneven take, not a ratio. */
export const RATIO_SD = 0.07;

// ───────────────────────────── G6: pedal ─────────────────────────────

/** Where the harmony changes: the chart's bars, else a new lowest left-hand pitch class (pieces). */
function harmonyChanges(drill: Drill): number[] {
  const meter = drill.meter || 4;
  if (drill.chart?.length) return drill.chart.map((c, i) => (i > 0 && c && c !== drill.chart![i - 1] ? i * meter : -1)).filter((b) => b > 0);
  const lh = drill.notes.filter((n) => n.hand === 'L');
  if (lh.length < 4) return [];
  const byBeat = new Map<number, number>();
  for (const n of lh) byBeat.set(Math.round(n.beat * 1e4), Math.min(byBeat.get(Math.round(n.beat * 1e4)) ?? 999, n.pitch));
  const out: number[] = [];
  let last: number | null = null;
  for (const [k, p] of [...byBeat.entries()].sort((a, b) => a[0] - b[0])) {
    const pc = ((p % 12) + 12) % 12;
    if (last !== null && pc !== last && Math.abs(k / 1e4 - Math.round(k / 1e4)) < 1e-4) out.push(k / 1e4);
    last = pc;
  }
  return out;
}
function pedalOf(drill: Drill, bpm: number, events: PedalEvent[], add: Adder, expMs: (b: number) => number): TouchReport['pedal'] {
  const g = drill.goal.pedal;
  const markAt = (beat: number) => {
    const i = drill.notes.reduce((b, n, k) => (Math.abs(n.beat - beat) < 1e-6 && (b < 0 || n.pitch < drill.notes[b].pitch) ? k : b), -1);
    return i >= 0 ? [{ i, mark: 'blur' as TouchMark }] : [];
  };
  if (g) {
    const pr = analyzePedal(g, events, bpm);
    const per = pr.perChange.map((c) => ({ beat: c.beat, ok: c.ok, ...(c.why ? { why: c.why } : {}) }));
    const sev = pr.total ? (pr.pass ? 0.5 : 1.3 + (0.8 - pr.ok / pr.total) * 2) : 0;
    add(pr.pass ? { id: 'pedal', ok: true, text: MT.pedalOk(pr.ok, pr.total) } : { id: 'pedal', ok: false, text: pr.why, why: MT.whyBlur, aim: { en: '80% of the changes', he: '80% מההחלפות' } }, sev, pr.pass ? null : 'pedal', per.filter((c) => !c.ok).flatMap((c) => markAt(c.beat)));
    return per;
  }
  // soft information: the pedal held down through a harmony change
  const ev = transitions(events).sort((a, b) => a.at - b.at);
  if (!ev.some((e) => e.down)) return undefined;
  const changes = harmonyChanges(drill);
  const blurred = changes.filter((b) => {
    const T = expMs(b);
    return pedalDownAt(ev, T - 150) && !ev.some((e) => !e.down && e.at >= T - 150 && e.at <= T + 250);
  });
  if (!changes.length) return undefined;
  if (blurred.length) add({ id: 'blur', ok: false, text: MT.pedalBlur(blurred.length), why: MT.whyBlur, aim: { en: 'none', he: 'אף אחד' } }, 0.9, 'blur', blurred.flatMap(markAt));
  return changes.map((b) => ({ beat: b, ok: !blurred.includes(b), ...(blurred.includes(b) ? { why: 'blur' } : {}) }));
}

// ───────────────────────────── B4 / G7: chords ─────────────────────────────

/** ms a chord's notes may spread before it counts as rolled. */
export const ROLL_MS = 30;
function chordsOf(drill: Drill, per: NoteResult[], span: number, add: Adder, velOk: boolean, chordMs = 0): { report: TouchReport['chords']; median: number | null; sevRoll: number | null } {
  const groups = new Map<string, number[]>();
  drill.notes.forEach((n, i) => {
    if (n.chordId === undefined || !per[i]?.played) return;
    const k = `${n.chordId}:${n.hand}`;
    groups.set(k, [...(groups.get(k) ?? []), i]);
  });
  const gs = [...groups.values()].filter((g) => g.length >= 2);
  if (!gs.length) return { report: undefined, median: null, sevRoll: null };
  const spreads = gs.map((g) => {
    const ons = g.map((i) => per[i].played!.on);
    return Math.max(...ons) - Math.min(...ons);
  });
  const rolledIdx = gs.filter((_, k) => spreads[k] > Math.max(ROLL_MS, chordMs));
  const md = med(spreads);
  const share = rolledIdx.length / gs.length;
  const sevRoll = Math.max(md / Math.max(25, chordMs), share / 0.2);
  const marks = rolledIdx.map((g) => ({ i: Math.min(...g), mark: 'roll' as TouchMark }));
  // G11: octaves (two notes an octave apart in one hand) are named as octaves — the outer fingers down as one
  const octave = (g: number[]) => g.length === 2 && Math.abs(drill.notes[g[0]].pitch - drill.notes[g[1]].pitch) === 12;
  const oct = gs.filter(octave).length >= Math.max(3, gs.length / 2);
  if (oct) add(rolledIdx.length ? { id: 'roll', ok: false, text: MT.octavesApart(rolledIdx.length, gs.length), why: MT.whyOctaves } : { id: 'roll', ok: true, text: MT.chordsOk }, 0, rolledIdx.length ? 'octaves' : null, marks);
  else add(rolledIdx.length ? { id: 'roll', ok: false, text: MT.rolled(rolledIdx.length, gs.length), why: MT.whyRoll } : { id: 'roll', ok: true, text: MT.chordsOk }, 0, rolledIdx.length ? 'roll' : null, marks);
  // G7: voicing per chord — the top note above the mean of the others by 10 % of the span (≥ 8)
  let voiced: number | undefined;
  if (velOk && (drill.goal.dynamics === 'voicing' || gs.some((g) => g.some((i) => drill.notes[i].accent)))) {
    const vg = gs.filter((g) => g.some((i) => drill.notes[i].accent));
    if (vg.length) {
      const vm: { i: number; mark: TouchMark }[] = [];
      voiced = 0;
      for (const g of vg) {
        const acc = g.filter((i) => drill.notes[i].accent).map((i) => per[i].played!.vel);
        const rest = g.filter((i) => !drill.notes[i].accent).map((i) => per[i].played!.vel);
        if (!rest.length) continue;
        const ok = mean(acc) - mean(rest) >= Math.max(8, 0.1 * span);
        if (ok) voiced++;
        vm.push({ i: g.find((i) => drill.notes[i].accent)!, mark: ok ? 'voiced' : 'flat' });
      }
      const share2 = voiced / vg.length;
      const sev = share2 >= 0.8 ? 0.5 + (1 - share2) : 1 + (0.8 - share2) / 0.2;
      add({ id: 'voicing', ok: share2 >= 0.8, text: MT.voiced(voiced, vg.length), ...(share2 >= 0.8 ? {} : { why: MT.whyVoiced }) }, drill.goal.dynamics === 'voicing' ? sev : Math.min(0.9, sev), share2 >= 0.8 ? null : 'voicing', vm);
    }
  }
  return { report: { rolled: rolledIdx.length, total: gs.length, ...(voiced !== undefined ? { voiced } : {}) }, median: md, sevRoll };
}

// ───────────────────────────── second round: G9–G14 and the melody ─────────────────────────────

/** The single notes of a hand in time order (chords left out), with their results. */
function lineOf(drill: Drill, per: NoteResult[], h: Hand): { n: ExpNote; i: number; r: NoteResult }[] {
  return drill.notes
    .map((n, i) => ({ n, i, r: per[i] }))
    .filter((x) => x.n.hand === h && soloInHand(drill.notes, x.n))
    .sort((a, b) => a.n.beat - b.n.beat);
}
const barOf = (drill: Drill, beat: number): number => (drill.barBase ?? 1) + Math.floor(beat / (drill.meter || 4) + 1e-6);

/**
 * G9 / B11: accents on their notes, and the other notes NOT accented (the drums' accentPos, for the piano). Each note is
 * compared with its nearest unaccented neighbours: an accent must stand ≥ 10 % of the span (≥ 8) above them; an
 * unmarked note that stands that far above its own neighbours, at about the accents' level, is an accent where none is
 * written. Graded on the accent levels and variants (accent3/4, groups of 3/4, the moving accent); soft elsewhere.
 */
function accentsOf(drill: Drill, per: NoteResult[], span: number, add: Adder, dynMarks: boolean): TouchReport['accents'] {
  const graded = drill.goal.dynamics === 'accent3' || drill.goal.dynamics === 'accent4' || ['groups3', 'groups4', 'accent-shift'].includes(drill.spec.variant ?? '');
  const need = Math.max(8, 0.1 * span);
  let ok = 0;
  let total = 0;
  let extra = 0;
  let plainN = 0;
  const missMarks: { i: number; mark: TouchMark }[] = [];
  const extraMarks: { i: number; mark: TouchMark }[] = [];
  for (const h of handsOf(drill)) {
    const xs = lineOf(drill, per, h).filter((x) => x.r?.played);
    const acc = xs.filter((x) => x.n.accent);
    if (acc.length < 3 || xs.length - acc.length < 3) continue;
    const accMed = med(acc.map((x) => x.r.played!.vel));
    xs.forEach((x, k) => {
      const nb: number[] = [];
      for (let j = k - 1; j >= 0; j--)
        if (!xs[j].n.accent) {
          nb.push(xs[j].r.played!.vel);
          break;
        }
      for (let j = k + 1; j < xs.length; j++)
        if (!xs[j].n.accent) {
          nb.push(xs[j].r.played!.vel);
          break;
        }
      if (!nb.length) return;
      const v = x.r.played!.vel;
      const up = v - mean(nb);
      if (x.n.accent) {
        total++;
        if (up >= need) ok++;
        else missMarks.push({ i: x.i, mark: 'flat' });
      } else {
        plainN++;
        if (up >= need && v >= accMed - need / 2) {
          extra++;
          extraMarks.push({ i: x.i, mark: 'extra' });
        }
      }
    });
  }
  if (!total) return undefined;
  const cap = (s: number) => (graded ? s : Math.min(dynMarks ? 1.4 : 0.9, s));
  const share = ok / total;
  const allowed = Math.max(1, Math.round(0.1 * plainN));
  if (share < 0.8) add({ id: 'accents', ok: false, text: MT.accentsMissed(total - ok, total), why: MT.whyAccents, aim: { en: `80% of ${total}`, he: `80% מתוך ${total}` } }, cap(1 + (0.8 - share) / 0.2), 'accent-miss', missMarks);
  if (extra > allowed) add({ id: 'accents', ok: false, text: MT.accentsExtra(extra), why: MT.whyAccents, aim: { en: `at most ${allowed}`, he: `לכל היותר ${allowed}` } }, cap(1 + (extra - allowed) / Math.max(1, allowed)), 'accent-extra', extraMarks);
  if (share >= 0.8 && extra <= allowed) add({ id: 'accents', ok: true, text: MT.accentsOk(ok, total) }, 0.5 * (1 - share) + 0.3, null, []);
  return { ok, total, extra };
}

/**
 * G10: trills and repeated notes — the speed reached (notes a second), the last third slower than the first (IOI ≥ +12 %),
 * fading (velocity down ≥ 12 % of the span), and for a trill one of its two notes softer (≥ 12 % of the hand's level).
 * Slowing is graded (the evenness goal); fading and the softer note are soft information (no dynamics goal).
 */
function trillOf(drill: Drill, per: NoteResult[], span: number, add: Adder, velOk: boolean): TouchReport['trill'] {
  const kind = drill.spec.kind;
  if (kind !== 'trill' && kind !== 'repeated') return undefined;
  let out: NonNullable<TouchReport['trill']> | null = null;
  const key = drill.tonic?.key ?? drill.spec.key;
  for (const h of handsOf(drill)) {
    const xs = lineOf(drill, per, h).filter((x) => x.r?.played);
    if (xs.length < 9) continue;
    const ons = xs.map((x) => x.r.played!.on);
    const dur = ons[ons.length - 1] - ons[0];
    if (dur <= 0) continue;
    const nps = ((xs.length - 1) / dur) * 1000;
    const iois = ons.slice(1).map((o, k) => o - ons[k]);
    const k3 = Math.max(2, Math.floor(iois.length / 3));
    const slow = med(iois.slice(-k3)) / Math.max(1, med(iois.slice(0, k3)));
    const vs = xs.map((x) => x.r.played!.vel);
    const v3 = Math.max(2, Math.floor(vs.length / 3));
    const fade = velOk ? med(vs.slice(0, v3)) - med(vs.slice(-v3)) : null;
    if (!out || slow > out.slow) out = { nps: Math.round(nps * 10) / 10, slow: Math.round(slow * 100) / 100, fade: fade === null ? null : Math.round(fade) };
    // a trill's two notes: one of them softer every time (the note, never the finger: fingering is a suggestion)
    if (velOk && kind === 'trill') {
      const pcs = [...new Set(xs.map((x) => ((x.n.pitch % 12) + 12) % 12))];
      if (pcs.length === 2) {
        const hv = med(vs);
        const m = pcs.map((pc) => med(xs.filter((x) => ((x.n.pitch % 12) + 12) % 12 === pc).map((x) => x.r.played!.vel)));
        const w = m[0] < m[1] ? 0 : 1;
        const d = m[1 - w] - m[w];
        if (d / Math.max(1, hv) >= 0.12 && d >= Math.max(6, 0.06 * span))
          add(
            { id: 'trill', ok: false, text: { ...MT.trillPair(pcName(pcs[w], key), pcName(pcs[1 - w], key), Math.round((d / Math.max(1, m[1 - w])) * 100)) }, why: MT.whyTrillPair, aim: { en: 'within 12%', he: 'עד 12%' } },
            0.9,
            'trill-pair',
            xs.filter((x) => ((x.n.pitch % 12) + 12) % 12 === pcs[w]).map((x) => ({ i: x.i, mark: 'soft' as TouchMark })),
          );
      }
    }
  }
  if (!out) return undefined;
  add({ id: 'trill', ok: true, text: MT.trillSpeed(out.nps) }, 0, null, []);
  if (out.slow >= 1.12) add({ id: 'trill', ok: false, text: { en: `${MT.trillSlowed.en} (${Math.round((out.slow - 1) * 100)}%)`, he: `${MT.trillSlowed.he} (${Math.round((out.slow - 1) * 100)}%)` }, why: MT.whyTrill, aim: { en: 'under 12%', he: 'מתחת ל־12%' } }, drill.goal.evenness ? (out.slow - 1) / 0.12 : 0.9, 'trill-slow', []);
  if (out.fade !== null && out.fade >= Math.max(8, 0.12 * span)) add({ id: 'trill', ok: false, text: MT.trillFaded, why: MT.whyTrill, aim: { en: 'one level', he: 'רמה אחת' } }, 0.9, 'trill-fade', []);
  return out;
}

/**
 * G11: leaps of a minor 6th or more (single notes, same hand) — the landing's offset against the hand's own steady
 * offset (the median of its other notes), so a player who is always a little late is not "late after leaps".
 */
export const LEAP_MIN = 8;
function leapsOf(drill: Drill, per: NoteResult[], add: Adder): TouchReport['leaps'] {
  const ds: number[] = [];
  const late: number[] = [];
  for (const h of handsOf(drill)) {
    const xs = lineOf(drill, per, h);
    const land = new Set<number>();
    for (let k = 1; k < xs.length; k++) if (Math.abs(xs[k].n.pitch - xs[k - 1].n.pitch) >= LEAP_MIN) land.add(k);
    if (!land.size) continue;
    const others = xs.filter((x, k) => !land.has(k) && x.r?.played && x.r.dev !== null).map((x) => x.r.dev!);
    if (others.length < 3) continue;
    const base = med(others);
    for (const k of land) {
      const b = xs[k];
      if (!b.r?.played || b.r.dev === null) continue;
      const d = b.r.dev - base;
      ds.push(d);
      if (d >= 25) late.push(b.i);
    }
  }
  if (ds.length < 3) return undefined;
  const md = med(ds);
  const graded = drill.spec.kind === 'leaps';
  if (md >= 25) add({ id: 'leaps', ok: false, text: MT.leapsLate(Math.round(md), late.length), why: MT.whyLeaps, aim: { en: 'under 25 ms', he: 'מתחת ל־25 ms' } }, graded ? md / 25 : 0.9, 'leap-late', late.map((i) => ({ i, mark: 'land' as TouchMark })));
  else add({ id: 'leaps', ok: true, text: MT.leapsOk }, graded ? Math.max(0, md) / 25 : 0, null, []);
  return { late: late.length, n: ds.length, median: Math.round(md) };
}

/**
 * G12: sudden marks from the score — sf / sfz / fz must stand ≥ 15 % of the span (≥ 10) above the notes just before it in
 * that hand; fp / sfp must drop that much to the notes right after it. Per passage (pieces), soft like the other marks.
 */
function subitoOf(drill: Drill, per: NoteResult[], span: number, add: Adder): void {
  const need = Math.max(10, 0.15 * span);
  let n = 0;
  let bad: { i: number; kind: 'sf' | 'fp'; beat: number } | null = null;
  const marks: { i: number; mark: TouchMark }[] = [];
  for (const h of handsOf(drill)) {
    const os = onsetsOf(drill, per, h);
    os.forEach((o, k) => {
      const sub = o.idx.map((i) => drill.notes[i].sub).find(Boolean);
      if (!sub || o.vel === null) return;
      const plain = (x: On) => x.vel !== null && !x.idx.some((i) => drill.notes[i].sub || drill.notes[i].accent);
      const before = os.slice(Math.max(0, k - 3), k).filter(plain).map((x) => x.vel!);
      const after = os.slice(k + 1, k + 3).filter(plain).map((x) => x.vel!);
      const ref = sub === 'sf' ? before : after;
      if (!ref.length) return;
      n++;
      if (o.vel - med(ref) >= need) return;
      marks.push({ i: o.idx[0], mark: 'flat' });
      if (!bad) bad = { i: o.idx[0], kind: sub, beat: o.beat };
    });
  }
  if (!n) return;
  if (bad) {
    const b = bad as { i: number; kind: 'sf' | 'fp'; beat: number };
    const where = barsLabel(barOf(drill, b.beat), barOf(drill, b.beat));
    add({ id: 'subito', ok: false, text: b.kind === 'sf' ? MT.sfMiss(where) : MT.fpMiss(where), why: b.kind === 'sf' ? MT.whySf : MT.whyFp, aim: b.kind === 'sf' ? { en: 'louder than its neighbors', he: 'חזק משכניו' } : { en: 'loud, then soft at once', he: 'חזק ואז מיד חלש' } }, Math.min(1.4, 1 + marks.length / n), 'subito', marks);
  } else add({ id: 'subito', ok: true, text: MT.subitoOk(n) }, 0.5, null, []);
}

/**
 * G13: the soft pedal (CC67) where the score writes una corda, up again at tre corde. Soft information only, and no claim
 * at all when the keyboard sent no CC67 in the take (most keyboards have no soft pedal).
 */
function unaCordaOf(drill: Drill, per: NoteResult[], soft: PedalEvent[] | undefined, add: Adder): void {
  if (!drill.notes.some((n) => n.uc) || !soft?.length) return;
  const ev = transitions(soft).sort((a, b) => a.at - b.at);
  if (!ev.some((e) => e.down)) return;
  const firstUc = Math.min(...drill.notes.filter((n) => n.uc).map((n) => n.beat));
  let ucN = 0;
  let ucDown = 0;
  let afterN = 0;
  let afterDown = 0;
  drill.notes.forEach((n, i) => {
    const p = per[i]?.played;
    if (!p) return;
    const d = pedalDownAt(ev, p.on + 5);
    if (n.uc) {
      ucN++;
      if (d) ucDown++;
    } else if (n.beat > firstUc) {
      afterN++;
      if (d) afterDown++;
    }
  });
  if (ucN < 2) return;
  if (ucDown / ucN < 0.8) add({ id: 'una-corda', ok: false, text: MT.ucMissing(ucN - ucDown, ucN), why: MT.whyUc, aim: { en: `80% of ${ucN}`, he: `80% מתוך ${ucN}` } }, 0.9, 'una-corda', []);
  else if (afterN >= 2 && afterDown / afterN > 0.2) add({ id: 'una-corda', ok: false, text: MT.ucLeft, why: MT.whyUc, aim: { en: 'off after the passage', he: 'מורם אחרי הקטע' } }, 0.9, 'una-corda', []);
  else add({ id: 'una-corda', ok: true, text: MT.ucOk }, 0, null, []);
}

/**
 * G14: an Encore phrase made from a recorded take keeps the model's velocities. The take is compared by SHAPE, never by
 * level (another keyboard, or an audio take, has another scale): the correlation of the two velocity lines (≥ 0.5), and
 * the model's leaning notes (≥ 1.2 SD above their neighbours) leaning in the take too. No claim when the model is even
 * (SD < 4) or has fewer than five notes in a hand. Soft information: imitation is guidance, the notes and time pass a take.
 */
function modelOf(drill: Drill, per: NoteResult[], span: number, add: Adder): void {
  let judged = false;
  let worst: { c: number } | null = null;
  let missed: { i: number; beat: number } | null = null;
  const marks: { i: number; mark: TouchMark }[] = [];
  for (const h of handsOf(drill)) {
    const xs = lineOf(drill, per, h).filter((x) => x.n.modelVel !== undefined && x.r?.played);
    if (xs.length < 5) continue;
    const m = xs.map((x) => x.n.modelVel!);
    const p = xs.map((x) => x.r.played!.vel);
    const sdM = sdOf(m);
    if (sdM < 4) continue;
    judged = true;
    const c = corr(p, m) ?? 0;
    if (!worst || c < worst.c) worst = { c };
    const nbMean = (a: number[], k: number) => mean([a[k - 1], a[k + 1]].filter((x): x is number => x !== undefined));
    xs.forEach((x, k) => {
      const lean = m[k] - nbMean(m, k);
      const isPeak = (k === 0 || m[k] > m[k - 1]) && (k === m.length - 1 || m[k] > m[k + 1]);
      if (!isPeak || lean < Math.max(8, 1.2 * sdM)) return;
      if (p[k] - nbMean(p, k) >= Math.max(5, 0.06 * span)) return;
      marks.push({ i: x.i, mark: 'flat' });
      if (!missed || x.n.beat < missed.beat) missed = { i: x.i, beat: x.n.beat };
    });
  }
  if (!judged || !worst) return;
  const w = worst as { c: number };
  if (w.c < 0.5) add({ id: 'model', ok: false, text: MT.modelApart, why: MT.whyModel, aim: { en: 'the model take', he: 'טייק הדוגמה' } }, 0.9, 'model-dyn', []);
  if (missed) {
    const ms = missed as { i: number; beat: number };
    const meter = drill.meter || 4;
    add({ id: 'model', ok: false, text: MT.modelAccent(barOf(drill, ms.beat), Math.floor(ms.beat - Math.floor(ms.beat / meter + 1e-6) * meter + 1e-6) + 1), why: MT.whyModel, aim: { en: 'the model take', he: 'טייק הדוגמה' } }, 0.9, 'model-acc', marks);
  }
  if (w.c >= 0.5 && !missed) add({ id: 'model', ok: true, text: MT.modelOk }, 0, null, []);
}

/**
 * Melody over accompaniment (pieces, owner's item 2): the melody (the right hand's top line; its upper voice when the
 * staff has two) against the accompaniment (the left hand, and the right hand's lower voice) — per bar, the melody's
 * median velocity ≥ the accompaniment's + 8 % of the span (≥ 6). Two equal single lines (counterpoint: an invention) are
 * not melody and accompaniment and are left out. Reported per passage ("in 6 of 8 bars") and as a long-term pattern.
 */
export function melodyTexture(drill: Drill): { mel: number[]; acc: number[] } | null {
  const rh = drill.notes.map((n, i) => ({ n, i })).filter((x) => x.n.hand === 'R');
  const rhV2 = rh.some((x) => x.n.staffVoice === 2);
  const top = new Map<number, number>();
  for (const x of rh) {
    if (x.n.staffVoice === 2) continue;
    const k = Math.round(x.n.beat * 1e4);
    const cur = top.get(k);
    if (cur === undefined || x.n.pitch > drill.notes[cur].pitch) top.set(k, x.i);
  }
  const mel = [...top.values()];
  const acc = drill.notes.map((n, i) => ({ n, i })).filter((x) => x.n.hand === 'L' || (x.n.hand === 'R' && x.n.staffVoice === 2)).map((x) => x.i);
  if (mel.length < 4 || acc.length < 2) return null;
  if (!rhV2) {
    const lhOn = new Map<number, number>();
    for (const i of acc) lhOn.set(Math.round(drill.notes[i].beat * 1e4), (lhOn.get(Math.round(drill.notes[i].beat * 1e4)) ?? 0) + 1);
    const chordShare = [...lhOn.values()].filter((c) => c >= 2).length / Math.max(1, lhOn.size);
    const ratio = lhOn.size / mel.length;
    if (chordShare < 0.3 && ratio >= 0.67 && ratio <= 1.5) return null;
  }
  return { mel, acc };
}
function melodyOf(drill: Drill, per: NoteResult[], span: number, add: Adder): TouchReport['melody'] {
  const tx = melodyTexture(drill);
  if (!tx) return undefined;
  const meter = drill.meter || 4;
  const bars = new Map<number, { m: number[]; a: number[]; first: number }>();
  const put = (i: number, which: 'm' | 'a') => {
    const r = per[i];
    if (!r?.played) return;
    const b = Math.floor(drill.notes[i].beat / meter + 1e-6);
    const g = bars.get(b) ?? { m: [], a: [], first: -1 };
    g[which].push(r.played.vel);
    if (which === 'm' && (g.first < 0 || drill.notes[i].beat < drill.notes[g.first].beat)) g.first = i;
    bars.set(b, g);
  };
  for (const i of tx.mel) put(i, 'm');
  for (const i of tx.acc) put(i, 'a');
  const need = Math.max(6, 0.08 * span);
  let ok = 0;
  let of = 0;
  const marks: { i: number; mark: TouchMark }[] = [];
  const flat: number[] = [];
  for (const [b, g] of bars) {
    if (!g.m.length || !g.a.length) continue;
    of++;
    if (med(g.m) - med(g.a) >= need) ok++;
    else {
      flat.push(b);
      if (g.first >= 0) marks.push({ i: g.first, mark: 'flat' });
    }
  }
  if (of < 2) return undefined;
  const share = ok / of;
  const good = share >= 0.75 - 1e-9;
  // FIXES 2026-12-02 item 2: name the bars where the melody sank, not "0 of 4" (bars as printed, drill.barBase)
  const base = drill.barBase ?? 1;
  const where = flat.length ? barsLabel(base + Math.min(...flat), base + Math.max(...flat)) : null;
  add({ id: 'melody', ok: good, text: good || !where ? MT.melodyAbove(ok, of) : MT.melodyUnder(where), n: { ok, of }, ...(good ? {} : { why: MT.whyMelody }) }, good ? 0.5 : Math.min(1.4, 1 + (0.75 - share) / 0.25), good ? null : 'melody', marks);
  return { bars: ok, of };
}

// ───────────────────────────── the report ─────────────────────────────

type Adder = (line: TouchLine, sev: number, tag: string | string[] | null, marks: { i: number; mark: TouchMark }[], span?: [number, number]) => void;

/** The lines that grade a written mark (R5: the sight verdict reads the worst of them). */
const MARK_LINES: ReadonlySet<string> = new Set(['stac', 'slur', 'zones', 'hair', 'accents', 'melody', 'subito']);
/** The lines whose miss the bar strip shows (REP / owner 2026-12-15): the written marks above, and the lengths, releases, pedal
 *  and voicing a score or a drill writes. A failed one names the beats it missed (its note marks, or a span of beats). */
const STRIP_LINES: ReadonlySet<string> = new Set([...MARK_LINES, 'lengths', 'release', 'pedal', 'voicing']);
export interface TouchResult {
  report: TouchReport;
  factors: TouchFactor[];
  /** R5: the worst graded written mark (severity), when the drill grades its marks. */
  marksSev?: number;
  /** Chord spread: median (ms) and its severity (B4), null without chords. */
  chordMedian: number | null;
  /** Owner 2026-12-11: the velocities for the graph under the staff (loudness goals, MIDI). */
  vel?: VelDiag;
}

/**
 * The touch of one take. `per` = analyzeTake's per-note results (dev already against the measured swing), `expMs` the
 * drill's beat → ms map. `swing` = the measured swing and its band (analyzeTake measures it before the timing stats).
 */
export function analyzeTouch(drill: Drill, bpm: number, per: NoteResult[], cal: DrillCalibration | undefined, opts: TouchOpts, expMs: (b: number) => number, swing: { ratio: number; sd: number; band: { target: number; lo: number; hi: number } } | null): TouchResult {
  const lines: TouchLine[] = [];
  const marks: TouchReport['marks'] = [];
  const factors: TouchFactor[] = [];
  const tags: string[] = [];
  const control: number[] = [];
  let marksSev = 0;
  const spans: [number, number][] = [];
  const add: Adder = (line0, sev, tag, ms, span) => {
    // SPEC-PIECE-TOUCH §6.2: a missed line keeps where it missed (the beats of its notes) and the hand, when only one
    const miss = !line0.ok ? ms.map((m) => drill.notes[m.i]).filter((n): n is ExpNote => !!n) : [];
    const hs = [...new Set(miss.map((n) => n.hand))];
    const line = miss.length ? { ...line0, at: miss.slice(0, 16).map((n) => n.beat), ...(hs.length === 1 ? { hand: hs[0] } : {}) } : line0;
    lines.push(line);
    if (!line.ok && STRIP_LINES.has(line.id)) {
      for (const m of ms) if (drill.notes[m.i]) spans.push([drill.notes[m.i].beat, drill.notes[m.i].beat]);
      if (span) spans.push(span);
    }
    if (MARK_LINES.has(line.id)) marksSev = Math.max(marksSev, sev);
    marks.push(...ms);
    if (tag) tags.push(...(Array.isArray(tag) ? tag : [tag]));
    if (sev > 0) factors.push({ sev, en: line.text.en, he: line.text.he, ...(line.aim ? { aim: line.aim } : {}) });
    if (['cresc', 'dim', 'hands-dyn', 'zones', 'hair', 'level', 'creep', 'lengths', 'release', 'stac', 'slur', 'pedal', 'voicing', 'accents', 'subito', 'una-corda', 'melody', 'legato'].includes(line.id)) control.push(line.ok ? 1 : Math.max(0, 1 - Math.max(0, sev - 0.5) / 1.5));
  };
  const report: TouchReport = { lines, marks, spans };
  const span = velSpan(cal);
  const velOk = pianoTouch(drill, opts.mic) && per.some((r) => r.played && r.played.vel !== 64);
  const releaseOk = pianoTouch(drill, opts.mic) && per.some((r) => r.played?.off !== null && r.played?.off !== undefined);
  const g = drill.goal;
  // SPEC-LEVELS-BY-COMBINATION R5: which written marks this take grades — every one (`true`, pieces), articulation only
  // (`'artic'`, reading at Level 3), or articulation plus the dynamics on a calibrated velocity map only (`'calibrated'`,
  // reading from Level 4: REP §2.8, a raw velocity is not a dynamic until the keyboard's map is known)
  const dynMarks = g.marks === true || (g.marks === 'calibrated' && !!opts.velMap?.length);
  if (velOk) {
    // §2.8: a score's marks (pieces) on the keyboard's own percentile scale when its velocity map is ready
    const norm = dynMarks && opts.velMap && opts.velMap.length ? opts.velMap : null;
    const perM = norm ? per.map((r) => (r.played ? { ...r, played: { ...r.played, vel: velPct(norm, r.played.vel) } } : r)) : per;
    const spanM = norm ? 100 : span;
    if (g.dynamics === 'cresc' || g.dynamics === 'dim-cresc') report.shape = shapeOf(drill, per, span, add);
    if (g.dynamics === 'terraced' || (dynMarks && drill.notes.some((n) => n.dynMark))) zonesOf(drill, g.dynamics === 'terraced' ? per : perM, cal, g.dynamics === 'terraced' ? span : spanM, add, g.dynamics !== 'terraced');
    if (dynMarks && drill.notes.some((n) => n.hair)) hairpinsOf(drill, perM, spanM, add);
    if (g.dynamics?.startsWith('even-')) levelOf(drill, per, cal, span, add);
    if (g.dynamics === 'voicing') {
      const s = leadShapeOf(drill, per, span, add);
      if (s) report.shape = s;
      softHandOf(drill, per, cal, span, add);
    }
    report.fingers = fingersOf(drill, per, span, add);
    // second round: accents in place (G9), sudden marks (G12), the model take (G14), melody over accompaniment
    // (a variation take's accents are its `accent` axis, graded once by axisGrade.ts)
    // (nor a drill whose flags say which voice leads: verdict/topVoice.ts)
    if (g.dynamics !== 'voicing' && !g.expr?.length && !topLeads(drill)) {
      const a = accentsOf(drill, perM, spanM, add, dynMarks);
      if (a) report.accents = a;
    }
    if (drill.notes.some((n) => n.sub)) subitoOf(drill, perM, spanM, add);
    if (g.model) modelOf(drill, per, span, add);
    if (dynMarks) {
      const m = melodyOf(drill, perM, spanM, add);
      if (m) report.melody = m;
    }
  }
  // G10 (trills, repeated notes) and G11 (leaps): timing by any input, velocity parts by MIDI only
  if (pianoTouch(drill, opts.mic) || (opts.mic && !drill.sung && !profileOf(drill.spec.instrument).neck)) {
    const t = trillOf(drill, per, span, add, velOk);
    if (t) report.trill = t;
    const lp = leapsOf(drill, per, add);
    if (lp) report.leaps = lp;
  }
  if (pianoTouch(drill, opts.mic)) unaCordaOf(drill, per, opts.softPedal, add);
  // the piano by microphone: relative steps, shapes and legato / staccato from the sound's energy (micTouch.ts)
  if (opts.mic && opts.frames) {
    const mt = analyzeMicTouch(drill, per, opts.frames);
    if (mt) {
      for (const l of mt.lines) add(l.line, l.sev, l.tag, l.marks);
      report.mic = mt.report;
    }
  }
  const ch = pianoTouch(drill, opts.mic) ? chordsOf(drill, per, span, add, velOk, opts.chordMs) : { report: undefined, median: null, sevRoll: null };
  if (ch.report) report.chords = ch.report;
  if (ch.sevRoll !== null) factors.push({ sev: ch.sevRoll, en: lines.find((l) => l.id === 'roll')!.text.en, he: lines.find((l) => l.id === 'roll')!.text.he });
  if (releaseOk) {
    if (g.lengths) report.lengths = lengthsOf(drill, bpm, per, opts.pedal ?? [], !!g.marks, add, expMs);
    if (g.marks || g.model) {
      const sf = articulationOf(drill, per, add, g.marks ? 1.4 : 0.9);
      if (sf) report.stacFloor = sf;
    }
  }
  if (opts.pedal && pianoTouch(drill, opts.mic) && (g.pedal || opts.pedal.length)) {
    const p = pedalOf(drill, bpm, opts.pedal, add, expMs);
    if (p) report.pedal = p;
  }
  // G5: drift — the onsets of the busier hand (a chord counts once), timed takes only
  if (!opts.rubato && !g.free && !g.improv && !(g.timingTolerance && g.timingTolerance > 1) && drill.freeAbove === undefined) {
    const pts: { t: number; on: number }[] = [];
    const seen = new Set<number>();
    per.forEach((r) => {
      if (!r.played || r.dev === null) return;
      const k = Math.round(r.exp.beat * 1e4);
      if (seen.has(k)) return;
      seen.add(k);
      pts.push({ t: r.played.on - r.dev, on: r.played.on });
    });
    const d = tempoDrift(pts, bpm);
    if (d) {
      const rel = d.to / d.from - 1;
      report.drift = { from: Math.round(d.from), to: Math.round(d.to) };
      const sev = Math.abs(rel) / 0.05;
      if (Math.abs(rel) >= 0.04) add({ id: 'drift', ok: false, text: rel > 0 ? MT.rushed(report.drift.from, report.drift.to) : MT.dragged(report.drift.from, report.drift.to), why: MT.whyRush, aim: { en: `♩${report.drift.from} throughout`, he: `♩${report.drift.from} לאורך כל הדרך` } }, sev, rel > 0 ? 'rush' : 'drag', []);
      else add({ id: 'drift', ok: true, text: MT.driftOk }, sev, null, []);
    }
  }
  // (a variation take's swing is its `swing` axis with its own band, graded once by axisGrade.ts)
  if (swing && !opts.rubato && !g.expr?.some((v) => v.axis === 'swing')) {
    const { ratio, sd, band } = swing;
    report.swing = { ratio, target: band.target, lo: band.lo, hi: band.hi };
    const out = ratio < band.lo ? band.lo - ratio : ratio > band.hi ? ratio - band.hi : 0;
    if (out > 0) add({ id: 'swing', ok: false, text: ratio < band.lo ? MT.swingStraight(ratioText(ratio)) : MT.swingHeavy(ratioText(ratio)), why: MT.whySwing(ratioText(band.target)), aim: { en: `${ratioText(band.lo)}–${ratioText(band.hi)}`, he: `${ratioText(band.lo)}–${ratioText(band.hi)}` } }, 1 + out / 0.05, ratio < band.lo ? 'swing-straight' : 'swing-heavy', []);
    else if (sd > 0.06) add({ id: 'swing', ok: false, text: MT.swingUneven, why: MT.whySwingUneven, aim: { en: 'the same long and short in every pair', he: 'אותו ארוך וקצר בכל זוג' } }, sd / 0.06, 'swing-uneven', []);
    else add({ id: 'swing', ok: true, text: MT.swingOk(ratioText(ratio)) }, 0, null, []);
  }
  if (control.length) report.control = mean(control);
  if (tags.length) report.tags = tags;
  if (!spans.length) delete report.spans;
  return { report, factors, chordMedian: ch.median, ...(velOk ? velDiagOf(drill, per, cal, marks) : {}), ...(g.marks ? { marksSev } : {}) };
}

/**
 * Owner 2026-12-11 (a "not yet" on a dynamics scale named nothing): the take's velocities for the graph under the
 * staff — every played note in onset order, the band an even level asks for (dynBand: calibrated shares of the player's
 * span, else the notation defaults: p 34–64, f 84–112 …), the notes outside it, and the notes the diagnosis names (a note
 * that bumps every time, a bump after a crossing, a jump in a shape). Loudness goals only (not the voicing goal). Pure.
 */
export function velDiagOf(drill: Drill, per: NoteResult[], cal: DrillCalibration | undefined, marks: TouchReport['marks']): { vel?: VelDiag } {
  // an expression combination (expr.ts): a level asked reads as the even level; a shape has no band
  const xs = drill.goal.expr;
  const xl = xs?.find((v) => v.axis === 'loud');
  const g = drill.goal.dynamics ?? (xl && !xs!.some((v) => v.axis === 'loud-shape') ? `even-${xl.value}` : xs?.some((v) => v.axis === 'loud-shape' || v.axis === 'accent' || v.axis === 'balance') ? 'expr' : undefined);
  if (!g || g === 'voicing') return {};
  const lvl = g.startsWith('even-') ? (g.slice(5) as Dyn) : null;
  const band = lvl ? dynBand(lvl, cal) : null;
  const flagged = new Set(marks.filter((m) => m.mark === 'soft' || m.mark === 'thumb' || m.mark === 'jump' || m.mark === 'peak').map((m) => m.i));
  const notes: VelDiag['notes'] = [];
  per.forEach((r, i) => {
    if (!r.played) return;
    const v = r.played.vel;
    const off: -1 | 0 | 1 = band ? (v < band[0] ? -1 : v > band[1] ? 1 : 0) : 0;
    notes.push({ i, hand: r.exp.hand === 'L' ? 'L' : 'R', vel: v, off, ...(flagged.has(i) ? { flag: true as const } : {}) });
  });
  notes.sort((a, b) => per[a.i].exp.beat - per[b.i].exp.beat || (a.hand === b.hand ? 0 : a.hand === 'R' ? -1 : 1));
  return notes.length >= 2 ? { vel: { band: band ? [Math.round(band[0]), Math.round(band[1])] : null, notes, goal: g } } : {};
}

/** A note's played length (ms), for the views. */
export const heldMs = (p: PlayedNote): number | null => (p.off === null ? null : p.off - p.on);
