// The lead sheet of the scale rotation (BUILD-PLAN-2026-11 phase 5; docs/SPEC-RBI-ROTATION.md §3–§5, track A only):
// a chart → the harmony timeline → the T1–2 half-bar subs → the rotating scale per chord at the player's tier, laid out
// per bar for the screen, with the scale family (a colour AND a short tag, never colour alone), the "next" chip, and a
// take's grading (classifyNotes / rotationMetrics / updateModeStats) turned into one rated result. Pure.

import { parseChart, type ChartStyle, type ParsedChart } from './charts';
import { spansOfChart } from './ruleCards';
import { assignScales, avoidPcs, classifyNotes, colourNotes, harmonyOf, keyAreas, subRootName, qualityOf, rotationMetrics, soundingOf, spanColours, updateModeStats, type Fn, type HarmonySpan, type KeyCentre, type ModeStats, type PlayedNote, type RotationMetrics } from './rotation';
import { applyVariant, tierDevices, type VariantDensity } from './harmony/variant';
import { modeFault, modeSpans, type KeyFault } from './verdict/keyNotes';
import { MODE_FAMILY, MODE_NAMES, MODE_STEPS, type ModeId } from './modes';
import { pcsOfChord } from './chordPcs';
import type { RatingEvent } from './rating';

type L = { en: string; he: string };
const mod = (n: number) => ((n % 12) + 12) % 12;

// ---------------------------------------------------------------- the scale families (SPEC-RBI-ROTATION §4)

export type ScaleFam = 'major' | 'melodic' | 'harmonic' | 'sym' | 'penta';
export const SCALE_FAMS: ScaleFam[] = ['major', 'melodic', 'harmonic', 'sym', 'penta'];

/** The family a scale is shown in: its parent (the bebop scales are their parent plus one passing note). */
export function scaleFamily(m: ModeId): ScaleFam {
  if (m === 'major-pentatonic' || m === 'minor-pentatonic' || m === 'blues' || m === 'major-blues') return 'penta';
  if (m === 'diminished' || m === 'whole-half' || m === 'whole-tone' || m === 'augmented') return 'sym';
  // bebop dominant = Mixolydian + the major 7th; bebop major = Ionian + the ♯5; minor 6th-dim = melodic minor + the ♭6
  if (m === 'bebop-dominant' || m === 'bebop-major') return 'major';
  if (m === 'minor-sixth-dim') return 'melodic';
  const f = MODE_FAMILY[m];
  return f === 'other' ? 'major' : f;
}

/** The short tag beside the colour (the colour is never the only cue). */
export const FAM_TAG: Record<ScaleFam, L> = {
  major: { en: 'Maj', he: 'מז׳' },
  melodic: { en: 'Mel', he: 'מל׳' },
  harmonic: { en: 'Har', he: 'הר׳' },
  sym: { en: 'Sym', he: 'סימ׳' },
  penta: { en: 'Pen', he: 'פנ׳' },
};
/** The family's name in a few letters of room (the legend under the sheet: one line on a phone). */
export const FAM_SHORT: Record<ScaleFam, L> = {
  major: { en: 'Major', he: 'מז׳ור' },
  melodic: { en: 'Melodic minor', he: 'מינור מלודי' },
  harmonic: { en: 'Harmonic minor', he: 'מינור הרמוני' },
  sym: { en: 'Symmetric', he: 'סימטריים' },
  penta: { en: 'Pentatonic', he: 'פנטטוני' },
};
export const FAM_NAME: Record<ScaleFam, L> = {
  major: { en: 'Major and its modes', he: 'מז׳ור ומודוסיו' },
  melodic: { en: 'Melodic minor family', he: 'משפחת המינור המלודי' },
  harmonic: { en: 'Harmonic minor family', he: 'משפחת המינור ההרמוני' },
  sym: { en: 'Symmetric', he: 'סימטריים' },
  penta: { en: 'Pentatonic and blues', he: 'פנטטוני ובלוז' },
};

/** A scale's short name on the sheet (no parenthesised alias; the two diminished scales by their step order). */
export function scaleShort(m: ModeId, lang: 'en' | 'he'): string {
  if (m === 'diminished') return lang === 'he' ? 'חצי–שלם' : 'Half-whole';
  if (m === 'whole-half') return lang === 'he' ? 'שלם–חצי' : 'Whole-half';
  if (m === 'ionian') return lang === 'he' ? 'יוני' : 'Ionian';
  return MODE_NAMES[m][lang].replace(/\s*\(.*\)\s*/, '');
}

// ---------------------------------------------------------------- the tier (T1–5, SPEC-RBI-ROTATION §2, §3)

/** The rotation tiers. T4: scales every 2 bars and half-whole over V7 → minor (§1 item 2); T5: a scale per chord. */
export type RbiTier = 1 | 2 | 3 | 4 | 5;
/** T4/T5 open now that their substitution content exists (applyVariant: the T4 related ii, ♭VI7, tritone turnaround and
 *  minor-key subs, the T5 Coltrane cycle, under the density cap; REVIEW-IMPROV-LADDER B8, AUDIT-IMPROV-FINAL item 4). */
export const RBI_SUBS_T45 = true;
export const RBI_TOP: RbiTier = RBI_SUBS_T45 ? 5 : 3;
export const RBI_TIERS: readonly RbiTier[] = ([1, 2, 3, 4, 5] as const).filter((t) => t <= RBI_TOP);
/** The tier mapping kept for when T4/T5 open: the player's choice, else from the technique tier (≤1 → T1, 2 → T2,
 *  3 → T3, 4–5 → T4, 6+ → T5). */
export function rbiTierMapped(techTier: number | undefined, chosen?: number | null): RbiTier {
  if (chosen === 1 || chosen === 2 || chosen === 3 || chosen === 4 || chosen === 5) return chosen;
  const t = techTier ?? 1;
  return t <= 1 ? 1 : t === 2 ? 2 : t === 3 ? 3 : t <= 5 ? 4 : 5;
}
/** The rotation tier in use: the mapping, capped at the top tier whose content exists. */
export function rbiTier(techTier: number | undefined, chosen?: number | null): RbiTier {
  return Math.min(rbiTierMapped(techTier, chosen), RBI_TOP) as RbiTier;
}

// ---------------------------------------------------------------- spelling

const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
/** A chart symbol as shown: ♭ and ♯ for b and #. */
export const prettySym = (sym: string): string => sym.replace(/^([A-G])b/, '$1♭').replace(/^([A-G])#/, '$1♯').replace(/\/([A-G])b/, '/$1♭').replace(/\/([A-G])#/, '/$1♯');
const rootOfSym = (sym: string): string | null => prettySym(sym).match(/^[A-G][♭♯]?/)?.[0] ?? null;

/**
 * The key of a chart from its key areas (rotation.keyAreas) and its first and last chords: a tune that starts and
 * ends in the same area is in that key (Blue Bossa, Solar: a last-bar turnaround resolves into the first bar, so the
 * tune is minor); else the area of the last chord when the tune ends on its tonic (Autumn Leaves ends on Gm); else the
 * area of the first chord. A chart with no cadence (a modal vamp, a blues of dominants): its first chord when the last
 * chord has the same root, else its last major or minor-tonic chord, else its first chord.
 */
export function keyOfChart(p: ParsedChart): KeyCentre {
  const cs = p.chords;
  if (!cs.length) return { tonic: 0, minor: false };
  const minorQ = (iv: number[]) => ['m7', 'mtonic', 'hd7'].includes(qualityOf(iv));
  const areas = keyAreas(cs);
  const first = areas[0], last = areas[cs.length - 1], lc = cs[cs.length - 1];
  if (first && last) {
    if (first.tonic === last.tonic && first.minor === last.minor) return first;
    if (lc.root === last.tonic) return last;
    return first;
  }
  if (cs[0].root === lc.root) return { tonic: lc.root, minor: minorQ(lc.iv) };
  for (let i = cs.length - 1; i >= 0; i--) {
    const q = qualityOf(cs[i].iv);
    if (q === 'maj' || q === 'mtonic') return { tonic: cs[i].root, minor: q === 'mtonic' };
  }
  return { tonic: cs[0].root, minor: minorQ(cs[0].iv) };
}

/** The tonic of a chart (keyOfChart). */
export const tonicOfChart = (p: ParsedChart): number => keyOfChart(p).tonic;

/** The meter the rotation lays a chart out in: a waltz in 3/4, the rest in 4/4 (as the backing plays it). */
export const rotationMeter = (style: ChartStyle): number => (style === 'waltz' ? 3 : 4);

// ---------------------------------------------------------------- the sheet

export interface SheetCell {
  /** Beat from the start of the take (over all choruses). */
  at: number;
  beats: number;
  chorus: number;
  /** Bar inside the chorus. */
  bar: number;
  /** The chart's chord as written. */
  sym: string;
  /** A substitution shown above the original (a smaller line). */
  sub?: { sym: string; label: L };
  fn: Fn;
  mode: ModeId;
  /** The scale's root (the substitution's when there is one) and its spelling. */
  root: number;
  rootName: string;
  fam: ScaleFam;
  /** The rotation window this scale belongs to. */
  window: number;
  /** A tritone sub over Lydian dominant: the same notes as the original V's altered scale (SPEC-RBI-ROTATION §2). */
  same?: { rootName: string; mode: ModeId };
}

export interface RotationSheet {
  tonic: number;
  /** The chart's key is minor (keyOfChart). */
  minor: boolean;
  tier: number;
  meter: number;
  /** Bars per chorus. */
  bars: number;
  choruses: number;
  /** The modes are the exercise (a modal vamp or tune): their telling notes are played, not only kept. */
  modal?: true;
  plan: { span: HarmonySpan; mode: ModeId; window: number }[];
  cells: SheetCell[];
}

/**
 * The sheet for a chart at a tier: one window of rotation per chorus at T1–2, every 4 bars at T3 (assignScales); the
 * subs a tier opens (applyVariant with the tier's device set). `choruses` defaults to enough for 8 bars (at least 2, so the rotation is heard) and
 * 1 for a long form.
 */
export function buildRotationSheet(chart: string | ParsedChart, o: { tier: number; stats?: ModeStats; seed?: number; tonic?: number; choruses?: number; meter?: number; /** A modal vamp or tune (verdict/keyTable.ts isModalTask). */ modal?: boolean }): RotationSheet | null {
  const meter = o.meter ?? 4;
  const p = typeof chart === 'string' ? parseChart(chart, meter) : chart;
  if (!p.chords.length || p.bars < 1) return null;
  const key = keyOfChart(p);
  const tonic = o.tonic ?? key.tonic;
  const minor = o.tonic === undefined || o.tonic === key.tonic ? key.minor : false;
  const bars = p.bars;
  const choruses = o.choruses ?? (bars >= 16 ? 1 : Math.max(2, Math.ceil(8 / bars)));
  const spans = spansOfChart(p, meter, bars);
  const h = applyVariant(harmonyOf(spans, tonic, meter), tierDevices(o.tier), `T${o.tier}` as VariantDensity, tonic, meter);
  const plan = assignScales(h, o.tier, meter, bars, choruses, o.stats ?? {}, o.seed ?? 1);
  const symAt = (beat: number): string => {
    const b = beat % (bars * meter);
    let cur = p.chords[0];
    for (const c of p.chords) if (c.bar * meter + c.at <= b + 1e-6) cur = c;
    return cur.sym;
  };
  const sharpChart = p.chords.some((c) => /^[A-G](#|♯)/.test(c.sym));
  /** A pitch class as the chart spells it (a chord on that root), else by the chart's side (sharps or flats). */
  const chartName = (pc: number): string => {
    const c = p.chords.find((x) => mod(x.root) === mod(pc));
    return (c && rootOfSym(c.sym)) || (sharpChart ? SHARP : FLAT)[mod(pc)];
  };
  const cells: SheetCell[] = plan.map((x) => {
    const s = x.span;
    const inChorus = s.at % (bars * meter);
    const sym = symAt(inChorus);
    let sub: SheetCell['sub'];
    let rootName = rootOfSym(sym) ?? FLAT[mod(s.root)];
    let same: SheetCell['same'];
    if (s.sub) {
      // a sub's root by its letter from the chord it leads to (the sub's SubSpell: the passing ♯I°7 raised, the
      // tritone sub a ♭II, the backdoor's ♭VII7), that chord spelled as the chart spells it
      const name = mod(s.sub.root) === mod(s.root) ? rootName : subRootName(s.sub, chartName);
      sub = { sym: `${name}${subSuffix(s.sub.iv)}`, label: s.sub.label };
      if (s.fn === 'V-sub' && x.mode === 'lydian-dominant' && mod(s.sub.root - s.root) === 6) same = { rootName, mode: 'altered' };
      rootName = name;
    }
    return { at: s.at, beats: s.beats, chorus: Math.floor(s.at / (bars * meter) + 1e-6), bar: Math.floor(inChorus / meter + 1e-6), sym: prettySym(sym), sub, fn: s.fn, mode: x.mode, root: s.sub ? s.sub.root : s.root, rootName, fam: scaleFamily(x.mode), window: x.window, ...(same ? { same } : {}) };
  });
  return { tonic, minor, tier: o.tier, meter, bars, choruses, ...(o.modal ? { modal: true as const } : {}), plan, cells };
}

/** A sub chord's suffix from its intervals. */
function subSuffix(iv: number[]): string {
  const k = iv.join();
  return k === '0,3,6,9' ? '°7' : k === '0,3,6,10' ? 'm7♭5' : k === '0,3,7,10' ? 'm7' : k === '0,3,7,9' ? 'm6' : k === '0,5,7,10' ? '7sus4' : k === '0,4,7,11' ? 'maj7' : '7';
}

/** The cell sounding at a beat (null before the first beat / after the end). */
export function cellAt(sheet: RotationSheet, beat: number): number {
  if (beat < 0) return -1;
  for (let i = sheet.cells.length - 1; i >= 0; i--) if (beat >= sheet.cells[i].at - 1e-6) return beat < sheet.cells[i].at + sheet.cells[i].beats ? i : -1;
  return -1;
}

/**
 * The "next" chip: the upcoming chord and its scale. `changed` when the rotation gives that function a new scale there
 * (announced ahead, SPEC-RBI-ROTATION §3 — never a change mid-phrase without a warning).
 */
export function nextCell(sheet: RotationSheet, beat: number): { cell: SheetCell; changed: boolean; inBeats: number } | null {
  const i = sheet.cells.findIndex((c) => c.at > beat + 1e-6);
  if (i < 0) return null;
  const cell = sheet.cells[i];
  const prev = [...sheet.cells.slice(0, i)].reverse().find((c) => c.fn === cell.fn);
  return { cell, changed: !!prev && prev.mode !== cell.mode, inBeats: cell.at - beat };
}

/**
 * The "new scale" warning ahead of time (SPEC-RBI-ROTATION §3, research §5.2): the next cell whose function gets a
 * new scale, once it is within 2 bars at T1–2 and 1 bar at T3+. Null when no change is that close.
 */
export function nextChange(sheet: RotationSheet, beat: number): { cell: SheetCell; inBeats: number; bars: number } | null {
  const horizon = (sheet.tier <= 2 ? 2 : 1) * sheet.meter;
  for (let i = 0; i < sheet.cells.length; i++) {
    const cell = sheet.cells[i];
    if (cell.at <= beat + 1e-6) continue;
    const inBeats = cell.at - beat;
    if (inBeats > horizon + 1e-6) return null;
    const prev = sheet.cells.slice(0, i).reverse().find((c) => c.fn === cell.fn);
    if (prev && prev.mode !== cell.mode) return { cell, inBeats, bars: Math.max(1, Math.ceil(inBeats / sheet.meter - 1e-6)) };
  }
  return null;
}

/** The scale notes of a cell for the keyboard: in the scale, the colour notes (what the rotation tests), and the
 *  avoid notes (outlined). */
export function cellNotes(c: SheetCell, sheet: RotationSheet): { pcs: number[]; colour: number[]; avoid: number[] } {
  const p = sheet.plan.find((x) => Math.abs(x.span.at - c.at) < 1e-6);
  const span = p?.span;
  const pcs = [...new Set(scaleOf(c.mode, c.root))];
  return { pcs, colour: span ? colourNotes(span.fn, c.mode, c.root) : [], avoid: span ? avoidPcs(span, c.mode) : [] };
}
const scaleOf = (m: ModeId, root: number) => MODE_STEPS[m].map((x) => mod(root + x));

// ---------------------------------------------------------------- a take

export interface RotationGrade {
  m: RotationMetrics;
  /** Per cell: a colour note was played (true), not (false), or nothing to judge (no notes, under 2 beats, or the
   *  function's default scale, which adds no colour notes) (null). */
  hits: (boolean | null)[];
  stats: ModeStats;
  /** The mode the sheet shows over each chord, heard or not (docs/SPEC-FOCUS-NOTES.md): a miss keeps the take from clean. */
  key: KeyFault;
  /** 0..1: in the set, colour coverage, chord tones on strong beats. */
  score: number;
}

/** Grade a take against the sheet and fold its colour coverage into the player's mode × function stats. */
export function gradeRotation(sheet: RotationSheet, notes: PlayedNote[], stats: ModeStats, at: string): RotationGrade {
  const end = sheet.bars * sheet.meter * sheet.choruses;
  const inTake = notes.filter((n) => n.beat >= -0.5 && n.beat < end);
  const m = rotationMetrics(inTake, sheet.plan, sheet.meter);
  const cls = classifyNotes(inTake, sheet.plan);
  const hits = sheet.cells.map((c, i) => {
    if (c.beats < 2 || !spanColours(sheet.plan[i]).length) return null;
    const idx = inTake.map((n, i) => (n.beat >= c.at - 1e-6 && n.beat < c.at + c.beats - 1e-6 ? i : -1)).filter((i) => i >= 0);
    return idx.length ? idx.some((i) => cls[i] === 'colour') : null;
  });
  const score = inTake.length ? Math.max(0, Math.min(1, 0.4 * m.inSet + 0.4 * m.colour + 0.2 * m.strongCt)) : 0;
  const root = (p: (typeof sheet.plan)[number]) => (p.span.sub ? p.span.sub.root : p.span.root);
  const spans = modeSpans(sheet.plan.map((p, i) => ({ at: p.span.at, beats: p.span.beats, root: root(p), mode: p.mode, cts: pcsOfChord(soundingOf(p.span)), sym: sheet.cells[i]?.rootName ?? '' })), { meter: sheet.meter, modal: !!sheet.modal });
  return { m, hits, key: modeFault(inTake, spans, sheet.meter), stats: updateModeStats(stats, sheet.plan, inTake, at), score };
}

// ---------------------------------------------------------------- one rated result per take (everything connects)

export type ImprovTakeKind = 'rotation' | 'phrasing' | 'vary' | 'trade' | 'harris';
export interface ImprovTake {
  kind: ImprovTakeKind;
  lessonId: string;
  event: RatingEvent;
  xp: number;
  /** The mode × function stats after the take (absent when the take had no harmony: Vary). */
  stats?: ModeStats;
  /** SPEC-SKILLS-FIX §3.1: the take as the block writer reads it (improvEvidence.ts); absent = XP and rating only. */
  block?: import('./improvEvidence').BlockTakeIn;
}

const SUB: Record<ImprovTakeKind, string> = { rotation: 'improv/play', phrasing: 'improv/play', vary: 'improv/answer', trade: 'improv/answer', harris: 'improv/play' };
/**
 * A take of Improvise as one rated result: a rating event in improv (its sub-skill by mode), XP by the score (a take
 * with almost no notes earns 1), and the lesson id the XP, league and course share are booked under.
 */
export function improvTake(kind: ImprovTakeKind, o: { score: number; notes: number; tier?: number; bpm?: number; stats?: ModeStats; at?: string }): ImprovTake {
  const at = o.at ?? new Date().toISOString();
  const score = Math.max(0, Math.min(1, o.score));
  const difficulty = Math.round(950 + (o.tier ?? 1) * 80 + Math.max(0, (o.bpm ?? 96) - 90) * 2);
  const event: RatingEvent = { id: `improv:${kind}:${Date.parse(at).toString(36)}`, skill: 'improv', difficulty, correct: score >= 0.6, score, tags: [{ skill: 'improv', sub: SUB[kind], w: 1 }], at };
  const xp = o.notes < 4 ? 1 : Math.max(2, Math.round(2 + score * 10));
  return { kind, lessonId: `improv-${kind}`, event, xp, ...(o.stats ? { stats: o.stats } : {}) };
}

/** Each function in words (the skill map's "weakest" line; Hebrew with no Latin, so it reads in one direction). */
export const FN_NAME: Record<Fn, L> = {
  I: { en: 'I', he: 'טוניקה מז׳ורית' },
  IV: { en: 'IV', he: 'הדרגה הרביעית' },
  ii: { en: 'ii', he: 'הדרגה השנייה' },
  iii: { en: 'iii', he: 'הדרגה השלישית' },
  vi: { en: 'vi', he: 'הדרגה השישית' },
  i: { en: 'the minor tonic (m6)', he: 'טוניקה מינורית עם סקסטה' },
  'i-nat': { en: 'the minor tonic (natural minor)', he: 'טוניקה מינורית, מינור טבעי' },
  iM7: { en: 'the minor tonic (mMaj7)', he: 'טוניקה מינורית עם ספטימה גדולה' },
  i7: { en: 'the minor tonic (m7)', he: 'טוניקה מינורית עם ספטימה קטנה' },
  iv: { en: 'the minor iv', he: 'רביעית מינורית שאולה' },
  iv7: { en: 'the minor iv (m7)', he: 'רביעית מינורית עם ספטימה קטנה' },
  iiø: { en: 'iiø', he: 'שנייה חצי־מוקטנת' },
  v: { en: 'the minor v', he: 'חמישית מינורית' },
  'V-triad': { en: 'a V triad', he: 'הדרגה החמישית, משולש' },
  'V-triad-min': { en: 'a V triad in minor', he: 'הדרגה החמישית במינור, משולש' },
  'sus-min': { en: 'sus in minor', he: 'אקורד מושהה במינור' },
  'V-maj': { en: 'V→major', he: 'דומיננטה שנפתרת למז׳ור' },
  'V-min': { en: 'V→minor', he: 'דומיננטה שנפתרת למינור' },
  'V-sec': { en: 'a secondary V→V', he: 'דומיננטה משנית לדומיננטה' },
  'V-free': { en: 'a non-resolving V', he: 'דומיננטה שאינה נפתרת' },
  'V-sub': { en: 'a substitute V', he: 'דומיננטה מחליפה' },
  dim: { en: 'a passing dim', he: 'מוקטן עובר' },
  sus: { en: 'sus', he: 'אקורד מושהה' },
  I7: { en: 'a dominant tonic (I7)', he: 'טוניקה דומיננטית' },
  IV7: { en: 'a dominant IV (IV7)', he: 'רביעית דומיננטית' },
  V7: { en: 'the blues V7', he: 'דומיננטה של בלוז' },
};

/** The skill map's line from the mode × function map: the weakest scale with colour notes still to cover, or null. */
export function weakestLine(stats: ModeStats, lang: 'en' | 'he'): string | null {
  const w = weakModes(stats, 9).find((x) => x.takes > 0 && x.cov < 1 && FN_NAME[x.fn] && MODE_NAMES[x.mode]);
  if (!w) return null;
  const pct = Math.round(w.cov * 100);
  return lang === 'he' ? `הכי חלש: ${scaleShort(w.mode, 'he')} מעל ${FN_NAME[w.fn].he} (${pct}%)` : `Weakest: ${scaleShort(w.mode, 'en')} over ${FN_NAME[w.fn].en} (${pct}%)`;
}

/** The weakest scales from the stats (the profile's mode × function map, "Lydian dominant on V-free: 62 %"). */
export function weakModes(stats: ModeStats, n = 3): { fn: Fn; mode: ModeId; cov: number; takes: number }[] {
  return Object.entries(stats)
    .map(([k, v]) => ({ fn: k.split('|')[0] as Fn, mode: k.split('|')[1] as ModeId, cov: v.cov, takes: v.n }))
    .sort((a, b) => a.cov - b.cov || b.takes - a.takes)
    .slice(0, n);
}
