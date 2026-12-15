// SPEC-SOLO-PIANO v0.4 §5.2 (owner 2026-12-15, Q6: SHADOW until the 2027-01-08 review): THE two-role independence check,
// the Solo signal. One grader for every take whose plan holds an LH part and an RH part (a Solo drill step, a harmonize
// take, an improvisation stage with an LH role, a lead-sheet head over the player's own LH): the analysis path (analyze.ts
// analyzeTake, rbrDrills.ts analyzeRbrTake) fills a RoleTake from the onsets it already has and calls independenceOf.
//
// §5.3 it never reads the notes' pitches (the melody, the chord choice, the RH rule, the LH pattern's own notes): only
// onsets, written places and the hands. Pure; no imports from the catalogue (analyze.ts imports this module).
//
// All limits are GUESSES run in shadow (SOLO_LIMITS): the take's verdict never reads them; the pass rules stay frozen.
import { FSI, LRI, PDI } from './isoLatin';
import { countNoun } from '../plural';
import type { NoteResult } from './types';

const EPS = 1e-6;

/** One expected LH onset (a chord once): its written beat, its written time and the played onset (null: nothing sounded). */
export interface LhOnset {
  beat: number;
  t: number;
  on: number | null;
}
/** One RH onset that sounded: its beat (the written place of a written note, the played place of a free one) and when. */
export interface RhOnset {
  beat: number;
  on: number;
  /** An RH onset written at the same beat as an LH onset (a shared onset): I4 reads those through handsAbs. */
  shared?: boolean;
}
export interface RoleTake {
  /** Beats per bar, the take's length in beats and the beat in ms. */
  meter: number;
  beats: number;
  beatMs: number;
  lh: LhOnset[];
  rh: RhOnset[];
  /** Built measures of the same take: hands together at shared onsets (mean |RH − LH|, ms) and the LH IOI CV. */
  handsAbs: number | null;
  cvL: number | null;
  /** The item's own timing windows (ms): the onset SD limit and the hands-together limit. */
  sdLim: number;
  handsLim: number;
}

/** §5.2 I1–I4 of one take, with the bars (1-based) each fault sat in. */
export interface Independence {
  /** Bars of the take that hold at least one LH onset. */
  bars: number;
  /** I1: expected LH onsets with nothing played, counted in RH-active beats (of: the LH onsets in RH-active beats). */
  i1: { dropped: number; of: number; bars: number[] };
  /** I2: the LH onset SD (ms) in RH-active beats and in RH-quiet beats, their ratio; the LH IOI CV (built). */
  i2: { loaded: number | null; quiet: number | null; ratio: number | null; cvL: number | null };
  /** I3: LH gaps (IOI ratio > 1.5 against the hand's median) landing within ⅛ beat of an RH onset. */
  i3: { count: number; bars: number[] };
  /** I4: hands together at shared onsets (built) and LH onsets pulled onto an RH off-beat at non-shared onsets. */
  i4: { handsAbs: number | null; pulled: number; bars: number[] };
  /** Bars with an LH onset and no I1 / I3 / I4 fault. */
  steadyBars: number;
  /** The item's own windows the take was read against (ms). */
  lim: { sdLim: number; handsLim: number };
}

/** The shadow limits (Q6 guesses, reviewed 2027-01-08). `perRun`: faults allowed per 32 bars of a whole run or chorus. */
export const SOLO_LIMITS = {
  /** I1 / I3 on a drill step: none. */
  drill: 0,
  /** I1 / I3 on a whole realisation run or chorus: this many per 32 bars (at least one). */
  perRun32: 1,
  /** I2: the loaded SD may be this multiple of the quiet SD (or within the item's own SD limit). */
  ratio: 1.5,
  /** I3: an LH IOI this many times the hand's median is a gap. */
  gap: 1.5,
} as const;

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0;
};
const sampleSd = (xs: number[]): number | null => {
  if (xs.length < 3) return null;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};
const beatIx = (b: number) => Math.floor(b + EPS);

/** §5.2 I1–I4 of one take. Pure; never reads a pitch. */
export function independenceOf(r: RoleTake): Independence {
  const meter = Math.max(1, r.meter);
  const barOf = (b: number) => Math.floor((b + EPS) / meter) + 1;
  const active = new Set(r.rh.map((o) => beatIx(o.beat)));
  const lh = [...r.lh].sort((a, b) => a.beat - b.beat);
  const lhBars = new Set(lh.map((o) => barOf(o.beat)));
  const faultBars = new Set<number>();

  // I1: an expected LH onset with nothing played, in a beat where the RH played
  const i1Bars: number[] = [];
  let dropped = 0;
  let of = 0;
  for (const o of lh) {
    if (!active.has(beatIx(o.beat))) continue;
    of++;
    if (o.on === null) {
      dropped++;
      i1Bars.push(barOf(o.beat));
    }
  }

  // I2: the LH onset spread under the RH against its spread when the RH rests (the pooled SD split by hand and window)
  const devs = (load: boolean) => lh.filter((o) => o.on !== null && active.has(beatIx(o.beat)) === load).map((o) => o.on! - o.t);
  const loaded = sampleSd(devs(true));
  const quiet = sampleSd(devs(false));
  const ratio = loaded !== null && quiet !== null && quiet > EPS ? loaded / quiet : null;

  // I3: an LH gap (IOI played ÷ written, against the hand's median) whose late onset sits within ⅛ beat of an RH onset
  const pairs: { r: number; o: LhOnset }[] = [];
  for (let k = 1; k < lh.length; k++) {
    const a = lh[k - 1];
    const b = lh[k];
    if (a.on === null || b.on === null || b.t - a.t <= EPS) continue;
    pairs.push({ r: (b.on - a.on) / (b.t - a.t), o: b });
  }
  const med = pairs.length >= 2 ? median(pairs.map((p) => p.r)) : 0;
  const i3Bars: number[] = [];
  if (med > EPS)
    for (const p of pairs)
      if (p.r / med > SOLO_LIMITS.gap && r.rh.some((x) => Math.abs(x.beat - p.o.beat) <= 1 / 8 + EPS)) i3Bars.push(barOf(p.o.beat));

  // I4: at non-shared LH onsets, an LH onset that left its written place by more than the hands window and landed within
  // ⅛ beat of an RH onset that is not written there (an RH syncopation dragged the LH onto it)
  const eighth = r.beatMs / 8;
  const rhBeats = new Set(r.rh.map((x) => Math.round(x.beat * 1e4)));
  const i4Bars: number[] = [];
  for (const o of lh) {
    if (o.on === null || rhBeats.has(Math.round(o.beat * 1e4))) continue;
    if (Math.abs(o.on - o.t) <= r.handsLim + EPS) continue;
    const onto = r.rh.some((x) => !x.shared && Math.abs(x.on - o.on!) <= eighth + EPS && Math.abs(x.beat - o.beat) > 1 / 8 + EPS);
    if (onto) i4Bars.push(barOf(o.beat));
  }

  for (const b of [...i1Bars, ...i3Bars, ...i4Bars]) faultBars.add(b);
  const uniq = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);
  return {
    bars: lhBars.size,
    i1: { dropped, of, bars: uniq(i1Bars) },
    i2: { loaded: round1(loaded), quiet: round1(quiet), ratio: ratio === null ? null : Math.round(ratio * 100) / 100, cvL: r.cvL },
    i3: { count: i3Bars.length, bars: uniq(i3Bars) },
    i4: { handsAbs: r.handsAbs === null ? null : Math.round(r.handsAbs), pulled: i4Bars.length, bars: uniq(i4Bars) },
    steadyBars: [...lhBars].filter((b) => !faultBars.has(b)).length,
    lim: { sdLim: Math.round(r.sdLim), handsLim: Math.round(r.handsLim) },
  };
}
const round1 = (x: number | null) => (x === null ? null : Math.round(x * 10) / 10);

/**
 * The RoleTake of a graded take, from the notes the grader already matched (`perNote`): the LH onsets (a chord once, at its
 * played notes' mean; nothing played → null) and the RH onsets that sounded. `lhSlots` replaces the LH from the notes (a
 * harmonize take: the player's chords at their slots); `freeRh` adds the free right hand of an improvisation take (played
 * notes above the split, at their played place). Null when the take does not hold both roles or was played untimed.
 */
export function roleTakeOf(
  per: readonly NoteResult[],
  o: Omit<RoleTake, 'lh' | 'rh'> & { lhSlots?: LhOnset[]; freeRh?: RhOnset[] },
): RoleTake | null {
  const group = (hand: 'L' | 'R') => {
    const by = new Map<number, { beat: number; on: number[]; t: number[] }>();
    for (const r of per) {
      if (r.exp.hand !== hand) continue;
      const k = Math.round(r.exp.beat * 1e4);
      const e = by.get(k) ?? { beat: r.exp.beat, on: [], t: [] };
      if (r.played && r.dev !== null) {
        e.on.push(r.played.on);
        e.t.push(r.played.on - r.dev);
      }
      by.set(k, e);
    }
    return [...by.values()].sort((a, b) => a.beat - b.beat);
  };
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const lh: LhOnset[] = o.lhSlots ?? group('L').map((e) => (e.on.length ? { beat: e.beat, t: avg(e.t), on: avg(e.on) } : { beat: e.beat, t: e.beat * o.beatMs, on: null }));
  const lhBeats = new Set(lh.map((x) => Math.round(x.beat * 1e4)));
  const rh: RhOnset[] = [
    ...group('R')
      .filter((e) => e.on.length)
      .map((e) => ({ beat: e.beat, on: avg(e.on), ...(lhBeats.has(Math.round(e.beat * 1e4)) ? { shared: true as const } : {}) })),
    ...(o.freeRh ?? []),
  ];
  if (!lh.length || (!rh.length && !per.some((r) => r.exp.hand === 'R') && !o.freeRh)) return null;
  const { lhSlots: _s, freeRh: _f, ...rest } = o;
  return { ...rest, lh, rh };
}

/** A drill step (none allowed) or a whole realisation run / chorus (a small count per 32 bars). */
export type SoloTakeKind = 'drill' | 'run';

/** §5.2 Solo-clean per measure, on the shadow limits. `aimSd`: the I2 aim in ms (shown in the line). */
export interface SoloShadow {
  i1: boolean;
  i2: boolean;
  i3: boolean;
  i4: boolean;
  clean: boolean;
  allow: number;
  aimSd: number | null;
  /** The I4 hands-together window (ms), shown in the line. */
  handsLim: number;
}
export function soloShadowOf(ind: Independence, kind: SoloTakeKind, lim: { sdLim: number; handsLim: number }): SoloShadow {
  const allow = kind === 'drill' ? SOLO_LIMITS.drill : Math.max(1, Math.round((SOLO_LIMITS.perRun32 * ind.bars) / 32));
  const { loaded, quiet } = ind.i2;
  const aimSd = quiet === null ? null : Math.round(Math.max(lim.sdLim, SOLO_LIMITS.ratio * quiet));
  const i1 = ind.i1.dropped <= allow;
  const i2 = loaded === null || aimSd === null || loaded <= aimSd + EPS;
  const i3 = ind.i3.count <= allow;
  const i4 = ind.i4.pulled === 0 && (ind.i4.handsAbs === null || ind.i4.handsAbs <= lim.handsLim + EPS);
  return { i1, i2, i3, i4, clean: i1 && i2 && i3 && i4, allow, aimSd, handsLim: Math.round(lim.handsLim) };
}

// ───────────────────────────── §5.5 the feedback line ─────────────────────────────

type T2 = { en: string; he: string };
/** A figure in its own isolate in Hebrew (the plain-text <bdi>); a signed figure left to right. */
const bdi = (x: string | number) => `${FSI}${x}${PDI}`;
const ltr = (s: string) => `${LRI}${s}${PDI}`;

/** "bar 5" / "bars 5 and 7" / "bars 2, 5 and 7"; more than three: "4 bars, from bar 2". Each number its own isolate in
 *  Hebrew (no isolate holds a list). */
export function barsText(bars: readonly number[]): T2 {
  const b = [...bars];
  if (b.length === 1) return { en: `bar ${b[0]}`, he: `בתיבה ${bdi(b[0])}` };
  if (b.length <= 3) {
    const head = b.slice(0, -1);
    const last = b[b.length - 1];
    return { en: `bars ${head.join(', ')} and ${last}`, he: `בתיבות ${head.map(bdi).join(', ')} ו־${bdi(last)}` };
  }
  return { en: `${countNoun(b.length, 'bars', 'en')}, from bar ${b[0]}`, he: `${countNoun(b.length, 'תיבות', 'he', 'ב')}, מתיבה ${bdi(b[0])}` };
}

/** The area's name as the line says it (English inside its own isolate in Hebrew). */
const SOLO_NAME = 'Solo piano';

/**
 * §5.5: one diagnostic line for the take — the first measure that missed, with what was measured, the aim and what to do
 * (never a bare not-yet); or the clean line. `counts`: the take credits Solo (off while the check is in shadow: a trial
 * line never claims credit). Null when the take gave nothing to read (no LH onset in an RH-active beat, no bar).
 */
export function soloLine(ind: Independence, sh: SoloShadow, opts: { counts?: boolean } = {}): (T2 & { id: 'i1' | 'i2' | 'i3' | 'i4' | 'clean' }) | null {
  if (!ind.bars) return null;
  if (!sh.i1 && ind.i1.bars.length) {
    const w = barsText(ind.i1.bars);
    return {
      id: 'i1',
      en: `The left hand stopped under the right hand in ${w.en} (aim: no gaps). Slow down and keep the bass going.`,
      he: `יד שמאל נעצרה מתחת ליד ימין ${w.he} (יעד: בלי הפסקות). האטו והמשיכו את הבס.`,
    };
  }
  if (!sh.i2 && ind.i2.loaded !== null && ind.i2.quiet !== null && sh.aimSd !== null) {
    const L = Math.round(ind.i2.loaded);
    const Q = Math.round(ind.i2.quiet);
    return {
      id: 'i2',
      en: `The left hand wavers when the right hand moves: ±${L} ms against ±${Q} when it rests (aim ±${sh.aimSd}). Practise the left hand alone, then add the right.`,
      he: `יד שמאל מתנדנדת כשיד ימין זזה: ${ltr(`±${L}`)} מ״ש לעומת ${ltr(`±${Q}`)} כשהיא נחה (יעד ${ltr(`±${sh.aimSd}`)}). תרגלו יד שמאל לבד, ואז הוסיפו את ימין.`,
    };
  }
  if (!sh.i3 && ind.i3.bars.length) {
    const w = barsText(ind.i3.bars);
    return {
      id: 'i3',
      en: `The left hand waited for the right hand in ${w.en} (aim: no waits). Keep the left hand's pulse through the right hand's notes.`,
      he: `יד שמאל חיכתה ליד ימין ${w.he} (יעד: בלי המתנות). שמרו על הדופק של יד שמאל גם כשיד ימין מנגנת.`,
    };
  }
  if (!sh.i4) {
    if (ind.i4.bars.length) {
      const b = ind.i4.bars[0];
      return {
        id: 'i4',
        en: `Bar ${b}: the left hand moved onto the right hand's off-beat (aim: on the beat).`,
        he: `תיבה ${bdi(b)}: יד שמאל עברה לאוף־ביט של יד ימין (יעד: על הפעמה).`,
      };
    }
    if (ind.i4.handsAbs !== null) {
      return {
        id: 'i4',
        en: `Where the hands play together they land ${ind.i4.handsAbs} ms apart (aim ${sh.handsLim}). Play those notes together, slowly first.`,
        he: `כשהידיים מנגנות יחד הן נוחתות בהפרש של ${bdi(ind.i4.handsAbs)} מ״ש (יעד ${bdi(sh.handsLim)}). נגנו את הצלילים האלה יחד, קודם לאט.`,
      };
    }
  }
  if (!sh.clean) return null;
  const tail = opts.counts ? { en: ` Counts for ${SOLO_NAME}.`, he: ` נספר עבור ${bdi(SOLO_NAME)}.` } : { en: '', he: '' };
  return {
    id: 'clean',
    en: `Both hands independent in ${ind.steadyBars} of ${countNoun(ind.bars, 'bars', 'en')}.${tail.en}`,
    he: `הידיים עצמאיות ב־${bdi(ind.steadyBars)} מתוך ${countNoun(ind.bars, 'תיבות', 'he')}.${tail.he}`,
  };
}
