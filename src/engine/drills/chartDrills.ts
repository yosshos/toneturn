// Any progression as a piano drill (owner 2026-11-08): the improvisation levels, the chart templates, standards'
// changes or your own chart, played as voicings (shells, guide tones, rootless A / B, close 4-note, drop 2, drop 3,
// open, two-handed, quartal, upper structures, block chords) in a comping rhythm (whole, Charleston, reverse
// Charleston, Red Garland, anticipation, four to the bar) — or as a stride left hand (single, octave, tenths, broken
// tenths, walking). Mode "improv": only the left hand is written; the right hand improvises above it (not graded as
// notes — the screen checks it against the chord-scales). Mode "head" (SPEC-STANDARDS-LIBRARY §13.1, a tune's Solo-piano
// take): the left hand as in "improv", the right hand the standard's linked public-domain melody (its head, heads.ts),
// graded note for note. Pure: returns the events; generate.ts turns them into a Drill.
//
// The spec's kind encodes everything:  chart~<ref>~<voicing>~<rhythm>~<mode>[~form]
//   form: the whole form of a long standard (a Role take of a tune, §13.2: one run of the whole form); without it a
//         technique drill on a long form takes its first section.
//   ref: "lv:<id>" improvisation level · "std:<id>" standard · "tpl:<id>" template · "txt:<uri-encoded text>" own chart ·
//        "cad:<id>" a cadence of the cadence library (cadences.ts, written in C / C minor) ·
//        "set:<id>" a built-in practice chart that is not a cadence (CHART_SETS, with its own home key)

import { CHART_TEMPLATES, IMPROV_LEVELS, parseChart, type ChartChordEv, type ChartStyle } from '../charts';
import { pcsOfChord } from '../chordPcs';
import { allowedPcs, chordScales, vchord } from '../voicing';
import { MODE_STEPS } from '../modes';
import type { Hand } from './types';
import { lowIntervalsOk, motion as planMotion, pcOptimum, planAll } from './voicePlan';
import { moved, nameInKey, refHome, transposeSymIn, type Home } from '../stdKey';
import { cadenceById, cadencePlayText, cadenceTitle } from '../cadences';
import { standardById, chartText } from '../standardsLib';
import { headById, type Head } from '../../content/heads';
import { headIn } from '../heads';
// a standard's English title in a Hebrew drill title: its own isolate (a title first, or one ending in "?", turned the line)
import { flatPartHe, FSI, isoLatinRest, PDI } from './isoLatin';
import { writtenStartBpm } from '../tempo/start';
import { routeChart, type RouteForm } from './voicingRoutes';

export type ChartVoicing = 'shell' | 'guide' | 'rootless-a' | 'rootless-b' | 'rootless' | 'close4' | 'drop2' | 'drop3' | 'open' | 'two-hand' | 'quartal' | 'upper' | 'block' | 'stride-single' | 'stride-octave' | 'stride-tenth' | 'stride-broken' | 'stride-walk' | 'walk-lh' | 'sowhat1' | 'sowhat2' | 'barron' | 'root' | 'inv';
export type CompRhythm = 'whole' | 'charleston' | 'reverse' | 'garland' | 'anticip' | 'four' | 'stride';
export type ChartMode = 'comp' | 'improv' | 'head';

export const VOICINGS: ChartVoicing[] = ['shell', 'guide', 'rootless', 'rootless-a', 'rootless-b', 'close4', 'drop2', 'drop3', 'open', 'two-hand', 'quartal', 'upper', 'block'];
export const STRIDES: ChartVoicing[] = ['stride-single', 'stride-octave', 'stride-tenth', 'stride-broken', 'stride-walk'];
export const RHYTHMS: CompRhythm[] = ['whole', 'charleston', 'reverse', 'garland', 'anticip', 'four'];

type Bi = { en: string; he: string };
export const VOICING_NAME: Record<ChartVoicing, Bi> = {
  shell: { en: 'Shells (1-3-7 / 1-7-3)', he: 'שלדים (1-3-7 / 1-7-3)' },
  guide: { en: 'Guide tones (3 & 7)', he: 'צלילים מנחים (3 ו־7)' },
  rootless: { en: 'Rootless A/B (smoothest)', he: 'בלי שורש A/B (הכי חלק)' },
  'rootless-a': { en: 'Rootless, starting on A', he: 'בלי שורש, מתחילים ב־A' },
  'rootless-b': { en: 'Rootless, starting on B', he: 'בלי שורש, מתחילים ב־B' },
  close4: { en: 'Four-note close', he: 'ארבעה צלילים צמודים' },
  drop2: { en: 'Drop 2', he: 'דרופ 2' },
  drop3: { en: 'Drop 3', he: 'דרופ 3' },
  open: { en: 'Open / spread (LH 1-7 or 1-10, RH the rest)', he: 'פתוח (יד שמאל 1-7 או 1-10, ימין השאר)' },
  'two-hand': { en: 'Two-handed A / B', he: 'שתי ידיים A / B' },
  quartal: { en: 'Quartal (fourths)', he: 'קוורטלי (קוורטות)' },
  upper: { en: 'Upper-structure triads', he: 'משולשי Upper structure' },
  block: { en: 'Block chords (locked hands)', he: 'אקורדי בלוק (ידיים נעולות)' },
  'stride-single': { en: 'Stride: single bass', he: 'סטרייד: בס בודד' },
  'stride-octave': { en: 'Stride: octave bass', he: 'סטרייד: בס באוקטבות' },
  'stride-tenth': { en: 'Stride: tenths', he: 'סטרייד: דצימות' },
  'stride-broken': { en: 'Stride: broken tenths', he: 'סטרייד: דצימות שבורות' },
  'stride-walk': { en: 'Stride: walking bass on 3', he: 'סטרייד: בס הולך על 3' },
  'walk-lh': { en: 'Walking bass in the left hand', he: 'בס מהלך ביד שמאל' },
  sowhat1: { en: 'Quartal (So What), variation 1', he: 'קוורטלי (So What), גרסה 1' },
  sowhat2: { en: 'Quartal (So What), variation 2', he: 'קוורטלי (So What), גרסה 2' },
  barron: { en: 'Kenny Barron voicing', he: 'הווייסינג של קני בארון' },
  root: { en: 'Root position (LH root, RH the chord)', he: 'מצב יסודי (שורש ביד שמאל, האקורד בימין)' },
  inv: { en: 'Inversions, smooth voice leading (LH root)', he: 'היפוכים, הובלת קולות חלקה (שורש ביד שמאל)' },
};
export const RHYTHM_NAME: Record<CompRhythm, Bi> = {
  whole: { en: 'One per chord', he: 'אחד לכל אקורד' },
  charleston: { en: 'Charleston', he: 'צ׳רלסטון' },
  reverse: { en: 'Reverse Charleston', he: 'צ׳רלסטון הפוך' },
  garland: { en: 'Red Garland', he: 'רד גרלנד' },
  anticip: { en: 'Anticipation (and of 4)', he: 'הקדמה (ו־4)' },
  four: { en: 'Four to the bar', he: 'ארבע לתיבה' },
  stride: { en: 'Stride (1-2-3-4)', he: 'סטרייד (1-2-3-4)' },
};

export interface ChartRef {
  text: string;
  title: Bi;
  bpm: number;
  /** The chart's tonic as written (when the ref tables don't know it: the cadence library). */
  home?: Home;
  /** The chart's style when the source has one (a bossa chart is played straight, never swung). */
  style?: ChartStyle;
}

/** Built-in practice charts that are not cadences (written from C; the drill's key moves them). */
export const CHART_SETS: Record<string, ChartRef> = {
  // every minor 7th chord, round the circle of fifths (C, F, B♭ …): the Kenny Barron voicing on each
  'm7-cycle': {
    text: 'Cm7 | Fm7 | Bbm7 | Ebm7 | Abm7 | Dbm7 | Gbm7 | Bm7 | Em7 | Am7 | Dm7 | Gm7',
    title: { en: 'Minor 7th chords round the circle of fifths', he: 'אקורדי m7 במעגל הקווינטות' },
    bpm: 100,
    home: { key: 0, minor: true },
  },
  // SPEC-JAZZ-NEIGHBOURS §4 (STYLE-SOUL §2.5, §6): the soul-jazz forms — the I7–IV7 vamp [C], the 12-bar blues with a
  // ii–V–I added in bars 4, 8, 10 and 12 ([V] Purcell; the bar-by-bar spelling [C]), the same with the ♭9 / ♯9 / ♭13 on
  // its dominants for drop 2 behind the organ ([V] Purcell), and the minor blues [C].
  // AUDIT-KEY-SESSION-FLOW #5 (owner 2026-11-29): the plain ii–V–I before any jazz voicing - triads, then the 7th chords
  'iivi-triads': { text: 'Dm G | C | Dm G | C', title: { en: 'ii–V–I with triads', he: 'ii–V–I במשולשים' }, bpm: 80, home: { key: 0 } },
  'iivi-sevenths': { text: 'Dm7 G7 | Cmaj7 | Dm7 G7 | Cmaj7', title: { en: 'ii7–V7–Imaj7', he: 'ii7–V7–Imaj7' }, bpm: 80, home: { key: 0 } },
  // the minor rows: ii°–V–i from harmonic minor (the V major), then iiø7–V7–im6 (the library's minor ii–V–i without its ♭9)
  'iivi-m-triads': { text: 'Ddim G | Cm | Ddim G | Cm', title: { en: 'Minor ii°–V–i with triads', he: 'ii°–V–i מינורי במשולשים' }, bpm: 80, home: { key: 0, minor: true } },
  'iivi-m-sevenths': { text: 'Dm7b5 G7 | Cm6 | Dm7b5 G7 | Cm6', title: { en: 'Minor iiø7–V7–im6', he: 'iiø7–V7–im6 מינורי' }, bpm: 80, home: { key: 0, minor: true } },
  'sj-vamp': { text: 'C7 | F7 | C7 | F7 | C7 | F7 | C7 | F7', title: { en: 'The I7–IV7 vamp', he: 'הוואמפ I7–IV7' }, bpm: 100, home: { key: 0 } },
  'sj-blues': { text: 'C7 | F7 | C7 | Gm7 C7 | F7 | F7 | C7 | Em7 A7 | Dm7 | G7 | C7 | Dm7 G7', title: { en: 'Soul-jazz blues (ii–V in bars 4, 8, 10, 12)', he: 'בלוז סול-ג׳אז (ii–V בתיבות 4, 8, 10, 12)' }, bpm: 100, home: { key: 0 } },
  'sj-blues-alt': { text: 'C7 | F7 | C7 | Gm7 C7b9 | F7 | F7 | C7 | Em7 A7#9 | Dm7 | G7b13 | C7 | Dm7 G7b9', title: { en: 'Soul-jazz blues, altered dominants', he: 'בלוז סול-ג׳אז, דומיננטים אלטרד' }, bpm: 100, home: { key: 0 } },
  'sj-minor': { text: 'Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7', title: { en: 'Minor blues', he: 'בלוז מינורי' }, bpm: 100, home: { key: 0, minor: true } },
  // SPEC-JAZZ-NEIGHBOURS §5 (STYLE-NEW-ORLEANS §1.2): stride progressions — P1 the chain of secondary dominants
  // I–VI7–II7–V7 ([C] Levine; the same chain is [V] in gospel, STYLE-SOUL §1.2) and P2 I–I7–IV–♯iv°7–I/5–V7–I ([C]
  // Levine; [V] PianoGroove, STYLE-SOUL §1.2).
  'nola-p1': { text: 'C | A7 | D7 | G7 | C | A7 | D7 | G7', title: { en: 'I–VI7–II7–V7', he: 'I–VI7–II7–V7' }, bpm: 100, home: { key: 0 } },
  'nola-p2': { text: 'C | C7 | F | F#dim7 | C/G | G7 | C | C', title: { en: 'I–I7–IV–♯iv°7–I/5–V7–I', he: 'I–I7–IV–♯iv°7–I/5–V7–I' }, bpm: 100, home: { key: 0 } },
  ...wave4Sets(),
};

/**
 * Canon wave 4 (owner decisions 2026-12-07, memory canon-piano-decisions; .claude/docs-src/pedagogy/canon-waves-3-4-sources.md
 * §4.1–4.2): harmony in the key — each approach to EVERY diatonic degree (vii° has none: no diminished key), each chart
 * I | approach | target | I in the key (C, moved by the drill's key):
 *  - `w4-v-<deg>`: the secondary dominant V7/x → x (V7 → I the plain case);
 *  - `w4-iiv-<deg>`: its ii–V, the ii a m7 into a major target and a m7♭5 into a minor one (W-iiVI; OMT2-4.14);
 *  - `w4-tt-<deg>`: the ii–V of the tritone substitute (♭vi–♭II7 of the target; into a minor target the ii is m7♭5);
 *  - `w4-bd-<deg>`: the backdoor iv7–♭VII7 of the target.
 * The dominant's default colour (owner 2026-12-08, memory dominant-tensions-2026-12-08): a secondary dominant into a MINOR
 * target takes ♭9 ♭13 (V7/ii, V7/iii, V7/vi; V7 → i; in minor V7/iv), into a MAJOR target 9 13 (V7/IV, V7/V, V7 → I; in
 * minor V7/III, V7/VI); the ♯9 is an optional colour on V7/iii and V7/vi only (the colour axis, `@s9`, never the default);
 * ♭II7 ♯11; the backdoor ♭VII7 into a major target the Lydian dominant 9 ♯11 13 (the ♯11 is the target's 3rd). Never a
 * natural 11 on a dominant. The backdoor into a minor target stays a plain ♭VII7 (its colour is not verified). The minor
 * rows (`w4m-*`, C minor) take the approaches to i, and the V7 to iv, III and VI.
 */
function wave4Sets(): Record<string, ChartRef> {
  // [id, numeral, target, V7 of it, its ii, the tritone ii–V, the backdoor]
  const DEG: [string, string, string, string, string, [string, string], [string, string]][] = [
    ['I', 'I', 'Cmaj7', 'G13', 'Dm7', ['Abm7', 'Db7#11'], ['Fm7', 'Bb13#11']],
    ['ii', 'ii', 'Dm7', 'A7b9b13', 'Em7b5', ['Bbm7b5', 'Eb7#11'], ['Gm7', 'C7']],
    ['iii', 'iii', 'Em7', 'B7b9b13', 'F#m7b5', ['Cm7b5', 'F7#11'], ['Am7', 'D7']],
    ['IV', 'IV', 'Fmaj7', 'C13', 'Gm7', ['Dbm7', 'Gb7#11'], ['Bbm7', 'Eb13#11']],
    ['V', 'V', 'G13', 'D13', 'Am7', ['Ebm7', 'Ab7#11'], ['Cm7', 'F13#11']],
    ['vi', 'vi', 'Am7', 'E7b9b13', 'Bm7b5', ['Fm7b5', 'Bb7#11'], ['Dm7', 'G7']],
  ];
  const out: Record<string, ChartRef> = {};
  const add = (id: string, tonic: string, appr: string, target: string, en: string, he: string, minor = false) => {
    out[id] = { text: `${tonic} | ${appr} | ${target} | ${tonic}`, title: { en, he }, bpm: 80, home: { key: 0, ...(minor ? { minor: true } : {}) } };
  };
  for (const [id, rn, x, v7, ii, [tii, tv], [biv, bvii]] of DEG) {
    const V = id === 'I' ? 'V7' : `V7/${rn}`;
    add(`w4-v-${id}`, 'Cmaj7', v7, x, `${V}–${rn}`, `${V}–${rn}`);
    add(`w4-iiv-${id}`, 'Cmaj7', `${ii} ${v7}`, x, `ii–${V}–${rn}`, `ii–${V}–${rn}`);
    add(`w4-tt-${id}`, 'Cmaj7', `${tii} ${tv}`, x, `The tritone ii–V into ${rn} (♭vi–♭II7 of ${rn})`, `ה־ii–V של תחליף הטריטון אל ${rn} (♭vi–♭II7 של ${rn})`);
    add(`w4-bd-${id}`, 'Cmaj7', `${biv} ${bvii}`, x, `The backdoor into ${rn} (iv7–♭VII7 of ${rn})`, `הדלת האחורית אל ${rn} (iv7–♭VII7 של ${rn})`);
  }
  add('w4m-v-i', 'Cm6', 'G7b9b13', 'Cm6', 'V7–i', 'V7–i', true);
  add('w4m-iiv-i', 'Cm6', 'Dm7b5 G7b9b13', 'Cm6', 'iiø7–V7–i', 'iiø7–V7–i', true);
  add('w4m-tt-i', 'Cm6', 'Abm7b5 Db7#11', 'Cm6', 'The tritone ii–V into i (♭viø7–♭II7)', 'ה־ii–V של תחליף הטריטון אל i (♭viø7–♭II7)', true);
  add('w4m-bd-i', 'Cm6', 'Fm7 Bb7', 'Cm6', 'The backdoor into i (iv7–♭VII7)', 'הדלת האחורית אל i (iv7–♭VII7)', true);
  // owner 2026-12-08: the secondary dominants of a minor key — V7/iv into a minor target ♭9 ♭13, V7/III and V7/VI into a
  // major target 9 13 (appended to the V7 levels' minor specs; WAVE4_MINOR_V)
  add('w4m-v-iv', 'Cm6', 'C7b9b13', 'Fm7', 'V7/iv–iv', 'V7/iv–iv', true);
  add('w4m-v-III', 'Cm6', 'Bb13', 'Ebmaj7', 'V7/III–III', 'V7/III–III', true);
  add('w4m-v-VI', 'Cm6', 'Eb13', 'Abmaj7', 'V7/VI–VI', 'V7/VI–VI', true);
  return out;
}
/** The minor rows' V7 sets beyond V7 → i (owner 2026-12-08): to iv, III and VI. */
export const WAVE4_MINOR_V = ['iv', 'III', 'VI'] as const;

/**
 * The dominant colour axis (canon wave 5, owner 2026-12-07/08): ONE chord-symbol transform applied before the voicing, so
 * no drill writes its own colour variants. `set:<id>@<colour>` resolves to the set with its dominants recoloured:
 *  - `s9`: the ♯9 added to a ♭9 ♭13 dominant (7b9b13 → 7b9#9b13) — only into iii and vi (V7/iii, V7/vi: the sources
 *    agree only there; never on V7/ii).
 * Returns null when the colour does not apply to the set (the axis then has nothing to vary).
 */
export type DomColour = 's9';
export const DOM_COLOURS: DomColour[] = ['s9'];
export function colourSet(id: string, colour: DomColour): ChartRef | null {
  const base = CHART_SETS[id];
  if (!base || colour !== 's9' || !/^w4-(v|iiv)-(iii|vi)$/.test(id)) return null;
  const text = base.text.replace(/(^|\s)([A-G][b#]?)7b9b13(?=\s|$)/g, (_m, a: string, r: string) => `${a}${r}7b9#9b13`);
  return text === base.text ? null : { ...base, text, title: { en: `${base.title.en} · ♯9`, he: `${base.title.he} · ♯9` } };
}
/** The canon wave 4 approaches, in teaching order, and their chart-set ids per row. */
export const WAVE4_DEGREES = ['I', 'ii', 'iii', 'IV', 'V', 'vi'] as const;
export const WAVE4_KINDS = ['v', 'iiv', 'tt', 'bd'] as const;
export type Wave4Kind = (typeof WAVE4_KINDS)[number];

/** Resolve a chart reference. */
export function chartRef(ref: string, whole = false): ChartRef | null {
  const [k, ...rest] = ref.split(':');
  const id = rest.join(':');
  if (k === 'lv') {
    const l = IMPROV_LEVELS.find((x) => x.id === id);
    return l ? { text: l.text, title: l.title, bpm: l.bpm, style: l.style } : null;
  }
  if (k === 'std') {
    const s = standardById(id);
    // a technique drill on a long form takes its first section (the whole tune is for improvising)
    const bars = s ? chartText(s).split('|') : [];
    const text = bars.length > 16 && !whole ? bars.slice(0, 8).join('|') : (s ? chartText(s) : undefined);
    return s && text ? { text, title: { en: `${s.title.en} (${flatPartHe(s.part.en)})`, he: `${FSI}${s.title.en}${PDI} (${flatPartHe(s.part.he)})` }, bpm: s.bpm, style: s.style } : null;
  }
  if (k === 'tpl') {
    const t = CHART_TEMPLATES.find((x) => x.id === id);
    return t ? { text: t.text, title: t.title, bpm: t.bpm, style: t.style } : null;
  }
  if (k === 'cad') {
    const c = cadenceById(id);
    return c ? { text: cadencePlayText(c), title: cadenceTitle(c), bpm: c.bpm, home: { key: 0, ...(c.minor ? { minor: true } : {}) } } : null;
  }
  if (k === 'set') {
    const at = id.indexOf('@');
    return at < 0 ? (CHART_SETS[id] ?? null) : colourSet(id.slice(0, at), id.slice(at + 1) as DomColour);
  }
  if (k === 'rte') {
    // a voicing route (voicingRoutes.ts, owner 2026-12-17 late): its chart in C, moved by the drill's key
    const r = routeChart(id);
    return r ? { text: r.text, title: r.route.name, bpm: 72, home: { key: 0, ...(r.minor ? { minor: true } : {}) } } : null;
  }
  if (k === 'txt') {
    try {
      // "title⏎text" (the title is optional)
      const raw = decodeURIComponent(id);
      const nl = raw.indexOf('\n');
      const title = nl > 0 ? raw.slice(0, nl) : '';
      return { text: nl > 0 ? raw.slice(nl + 1) : raw, title: title ? { en: title, he: title } : { en: 'My chart', he: 'המהלך שלי' }, bpm: 100 };
    } catch {
      return null;
    }
  }
  return null;
}
export const chartKind = (ref: string, v: ChartVoicing, r: CompRhythm, m: ChartMode = 'comp') => `chart~${ref}~${v}~${r}~${m}`;
/** A chart drill on a bossa chart: straight 8ths, never swung (STYLE-BRAZIL §0.2). */
export function chartIsStraight(kind: string): boolean {
  const k = parseChartKind(kind);
  return !!k && chartRef(k.ref)?.style === 'bossa';
}

export function parseChartKind(kind: string): { ref: string; voicing: ChartVoicing; rhythm: CompRhythm; mode: ChartMode; form: boolean } | null {
  const p = kind.split('~');
  if (p[0] !== 'chart' || p.length < 5) return null;
  return { ref: p[1], voicing: p[2] as ChartVoicing, rhythm: p[3] as CompRhythm, mode: (p[4] as ChartMode) || 'comp', form: p[5] === 'form' };
}

// ---------------------------------------------------------------- chord roles

const mod = (n: number, m = 12) => ((n % m) + m) % m;
interface Roles {
  third: number;
  fifth: number;
  seventh: number;
  ninth: number;
  /** 5th, or the 13th on a dominant (rootless voicings). */
  color: number;
  dom: boolean;
  alt: boolean;
}
export function roles(c: { iv: number[] }): Roles {
  const iv = c.iv;
  const has = (x: number) => iv.includes(x);
  // an "11" chord (1-5-♭7-9-11, no 3rd) is a sus chord
  const third = has(3) ? 3 : has(4) ? 4 : has(5) || has(17) ? 5 : has(2) ? 2 : 4;
  const fifth = has(6) && !has(7) ? 6 : has(8) && !has(7) ? 8 : 7;
  const seventh = has(10) ? 10 : has(11) ? 11 : has(9) ? 9 : third === 3 ? 10 : 9; // triads become 6 / m7 sounds
  const dom = third === 4 && seventh === 10;
  // altered: a ♯9 or ♭13, or a ♭9 without the natural 13 (a 13♭9 keeps its 13)
  const alt = dom && (has(15) || has(20) || (has(13) && !has(21)));
  // a 7♭9♯9♭13 (the optional ♯9 colour on V7/iii, V7/vi: owner 2026-12-08) puts the ♯9 in the 9th's slot, so it sounds
  const ninth = has(13) ? (has(15) && has(7) ? 15 : 13) : has(15) ? 15 : third === 3 && fifth === 6 ? 12 /* m7♭5: the root */ : seventh === 9 && fifth === 6 ? 12 /* dim7 */ : 14;
  // The colour tone (rootless voicings' 5th slot): the chord's own 13 / ♭13 / ♯11 / 11 when the symbol has one; else
  // the 13th on a dominant (♭13 on an altered one) and the 5th on the rest.
  // (a 13♯11, the Lydian dominant, puts its ♯11 in the slot: it is the colour that names the chord, owner 2026-12-08)
  const color = dom
    ? has(18) && has(21) ? 6 : has(21) ? 9 : has(20) ? 8 : has(18) ? 6 : alt ? 8 : 9
    : has(21) && seventh !== 9 ? 9 : has(18) && fifth === 7 ? 6 : has(17) && third === 3 ? 5 : fifth;
  return { third, fifth, seventh, ninth, color, dom, alt };
}

/**
 * The four tones (offsets from the root, inside an octave, rising) of a chord's 4-note form — four-way close, drop 2,
 * drop 3, block: 1-3-5-7 with the symbol's own tensions in place, so none is dropped. A 9th of the symbol (♭9, 9, ♯9)
 * replaces the root (a 7♭9 is 3-5-♭7-♭9, the diminished 7th on its 3rd); a ♯11, ♭13, 13 (or a m11's 11) replaces a
 * perfect 5th (a 7alt is 3-♭13-♭7-♭9). A m7♭5's ♭5 and a dim7's ♭5 and 𝄫7 are chord tones and stay.
 */
export function fourTones(c: { iv: number[] }): number[] {
  const R = roles(c);
  const has = (x: number) => c.iv.includes(x);
  const low = has(13) || has(14) || has(15) ? R.ninth : 0;
  const five = R.fifth !== 7 ? R.fifth : has(20) ? 8 : has(18) ? 6 : has(21) && R.seventh !== 9 ? 9 : has(17) && R.third === 3 ? 5 : 7;
  return [...new Set([low, R.third, five, R.seventh].map((x) => mod(x)))].sort((a, b) => a - b);
}

/** The pitch classes (offsets from the root) a chord's symbol defines beyond its triad and 7th: its altered 9ths,
 * ♯11, ♭13, 13, a m7♭5's / dim7's ♭5 and a dim7's 𝄫7 — no voicing type may leave them out (the shell and guide tones,
 * 1-3-7 and 3-7 by definition, aside). Each entry is a set of alternatives: a 7alt names no particular altered 9th,
 * so its ♭9 or its ♯9 will do (and its ♭13). */
export function definingTones(c: { iv: number[] }): number[][] {
  const R = roles(c);
  const altChord = c.iv.includes(13) && c.iv.includes(15);
  const out: number[][] = c.iv.filter((x) => (x === 13 || x === 15 ? !altChord : x === 18 || x === 20 || x === 21)).map((x) => [mod(x)]);
  if (altChord) out.push([1, 3]);
  if (R.fifth !== 7) out.push([R.fifth]);
  if (R.seventh === 9 && R.fifth === 6) out.push([9]);
  return out;
}
/** Does a set of offsets from the root hold every tone the chord's symbol defines? */
export const keepsDefining = (c: { iv: number[] }, offs: number[]): boolean => definingTones(c).every((g) => g.some((d) => offs.some((x) => mod(x) === d)));

/** Lay pitch offsets (relative to the root pc) into a register: the lowest note lands in [lo, lo + 12). */
function place(root: number, offs: number[], lo: number): number[] {
  const base = offs.map((o) => root + o);
  const low = Math.min(...base);
  const shift = Math.ceil((lo - low) / 12) * 12;
  return base.map((m) => m + shift).sort((a, b) => a - b);
}
/**
 * How far a voicing moves from the previous one, plus half the bass's move. Same number of notes: voice by voice in
 * pitch order (the real voice leading: two voices cannot both settle on one held note — owner 2026-12-07, minimal
 * motion); otherwise each note's nearest move.
 */
const moveCost = (v: number[], prev: number[]): number => {
  const a = v.slice().sort((x, y) => x - y);
  const b = prev.slice().sort((x, y) => x - y);
  const voices = a.length === b.length ? a.reduce((s, m, i) => s + Math.abs(m - b[i]), 0) : v.reduce((s, m) => s + Math.min(...prev.map((p) => Math.abs(p - m))), 0);
  return voices + Math.abs(a[0] - b[0]) * 0.5;
};
/** Of several candidate voicings, the one closest to the previous (sum of nearest-note moves); first when none. */
function nearest(cands: number[][], prev: number[] | null): number[] {
  if (!cands.length) return [];
  if (!prev?.length) return cands[0];
  return cands.slice().sort((a, b) => moveCost(a, prev) - moveCost(b, prev))[0];
}
/**
 * The A / B voicings' register: of a form's placements, the one leading best from the previous chord (each note's move
 * plus twice the top voice's, so the melody on top moves by step); with nothing before, the one whose top is nearest
 * `topRef` (a central register, not the lowest that fits).
 */
function abPlace(cands: number[][], prev: number[] | null, topRef: number): number[] {
  const hi = (v: number[]) => Math.max(...v);
  const cost = (v: number[]) => (prev?.length ? moveCost(v, prev) + 2 * Math.abs(hi(v) - hi(prev)) : Math.abs(hi(v) - topRef));
  return cands.slice().sort((a, b) => cost(a) - cost(b))[0] ?? [];
}
/** Pitch classes `root + offs` stacked upward in the given order: the first at or above `from`, each next above the last. */
function stackUp(root: number, offs: number[], from: number): number[] {
  const out: number[] = [];
  let at = from;
  for (const o of offs) {
    const p = at + mod(root + o - at);
    out.push(p);
    at = p + 1;
  }
  return out;
}
/**
 * Which of a voicing's two forms (A / B) a chord takes (owner 2026-12-07): where the root moves by a 4th or a 5th (ii–V–I,
 * turnarounds, cycles) the forms ALTERNATE (ii = A, V = B, I = A, or the other way round), never the same form twice;
 * otherwise the smoother of the two. The first chord takes the start form when the voicing names one (rootless starting
 * on A / B), else the smoother (A when there is nothing to lead from).
 */
function pickForm(prev: Voiced | null, root: number, start: 'A' | 'B' | null, cost: (f: 'A' | 'B') => number): 'A' | 'B' {
  if (prev?.form && prev.root !== undefined && [5, 7].includes(mod(root - prev.root))) return prev.form === 'A' ? 'B' : 'A';
  if (!prev?.form && start) return start;
  return cost('A') <= cost('B') ? 'A' : 'B';
}
/** The same offsets one octave down / up as extra candidates (keeps a voicing in range while it moves smoothly). */
const octaves = (v: number[], lo: number, hi: number) => {
  const xs = [v, v.map((m) => m - 12), v.map((m) => m + 12)].filter((x) => x[0] >= lo - 2 && x[x.length - 1] <= hi + 2);
  return xs.length ? xs : [v];
};

/** A register window for planned rootless voicings: the bottom at `lo` or above, the top at `hi` or below, the first
 * chord's top nearest `ref`. */
export interface VoiceWindow {
  lo: number;
  hi: number;
  ref?: number;
  /** Shells under a melody: per chord, the top of the voicing stays below this pitch (the melody's lowest note over the chord). */
  caps?: number[];
  /** Shells: per chord, a register change (a leap) is allowed on arriving at it (the chord opens a phrase; owner 2026-12-18). */
  leapAt?: boolean[];
}

/**
 * Where the phrases of a form begin (owner 2026-12-18): every section's first bar and every 4th bar after it (a 4- or 8-bar
 * phrase), as bar numbers from the form's first bar. A register change may happen there and nowhere inside a phrase.
 */
export function phraseStartBars(sectionBars: number[]): Set<number> {
  const out = new Set<number>();
  let at = 0;
  for (const n of sectionBars) {
    for (let b = 0; b < n; b += 4) out.add(at + b);
    at += n;
  }
  return out;
}
/** The chords that open a phrase (the first chord of a phrase's first bar): a register change may land on them. */
export function leapAtOf(chords: ChartChordEv[], starts: Set<number> | null): boolean[] | undefined {
  return starts ? chords.map((c) => c.at === 0 && starts.has(c.bar)) : undefined;
}
/** The section lengths of a standard's record (its chart in `order`), null for a ref that is no standard. */
export function sectionBarsOfRef(ref: string): number[] | null {
  if (!ref.startsWith('std:')) return null;
  const r = standardById(ref.slice(4));
  if (!r || !('sections' in r)) return null;
  const secs = new Map(r.sections.map((x) => [x.label, x.text]));
  return r.order.map((l) => (secs.get(l) ?? '').split('|').length);
}

export interface Voiced {
  lh: number[];
  rh: number[];
  /** A / B voicings (rootless, two-handed): the form this chord took, and its root, so the next chord can alternate. */
  form?: 'A' | 'B';
  root?: number;
}

const isQ = (c: { iv: number[] }, q: number[]) => c.iv.length === q.length && q.every((x, i) => c.iv[i] === x);
const M7 = [0, 3, 7, 10];
const DOM7 = [0, 4, 7, 10];
const MAJ7 = [0, 4, 7, 11];
const M11 = [0, 3, 7, 10, 14, 17];

/**
 * The So What chord (Wikipedia "So What chord"; thejazzpianosite.com, So What chord lesson): bottom to top three perfect
 * 4ths and a major 3rd, two notes in the left hand and three in the right — on D: D-G / C-F-A, Dm11. In the major
 * ii–V–I (offsets from each chord's root, so it runs in every key):
 *  - variation 1: ii7 = the So What on its root; V7 = the same shape (on the V's 5th), read as V9sus; Imaj7 = the So
 *    What on its 3rd (E-A / D-G-B in C, Cmaj13) — both hands up a step;
 *  - variation 2: ii7 the same; V7 = the open V9 (5-1 / 3-♭7-9: D-G / B-F-A); Imaj7 = the So What on its 7th
 *    (B-E / A-D-F♯, Cmaj13♯11).
 * Only m7, 7 and maj7 have a stated mapping (null for the rest: no minor ii–V, m7♭5 or altered So What is invented).
 */
export function soWhatOffsets(c: { iv: number[] }, variation: 1 | 2): number[] | null {
  if (isQ(c, M7)) return [0, 5, 10, 15, 19];
  if (isQ(c, DOM7)) return variation === 1 ? [7, 12, 17, 22, 26] : [7, 12, 16, 22, 26];
  if (isQ(c, MAJ7)) return variation === 1 ? [4, 9, 14, 19, 23] : [11, 16, 21, 26, 30];
  return null;
}

/**
 * The Kenny Barron voicing (thejazzpianosite.com, jazztutorial.com, learnjazzpiano.com, pianowithjonny.com): a stack of
 * fifths in each hand, six notes — LH root, 5th, 9th; RH ♭3, ♭7, 11, starting a half step above the LH's top note
 * (Cm11: C-G-D / E♭-B♭-F), on m7 / m11 chords. The major variant keeps the LH and builds the RH from the major 3rd:
 * maj7♯11 (C-G-D / E-B-F♯), used here on a maj7. Null on any other chord (the sources cover no other).
 */
export function barronOffsets(c: { iv: number[] }): number[] | null {
  if (isQ(c, M7) || isQ(c, M11)) return [0, 7, 14, 15, 22, 29];
  if (isQ(c, MAJ7)) return [0, 7, 14, 16, 23, 30];
  return null;
}

/** One chord as a voicing (absolute MIDI), led smoothly from the previous one. */
export function voice(c: ChartChordEv, v: ChartVoicing, prev: Voiced | null): Voiced {
  const R = roles(c);
  const r = c.root;
  const { third: T, seventh: S, ninth: N, color: X, fifth: F } = R;
  const lhOnly = (cands: number[][]): Voiced => ({ lh: nearest(cands.flatMap((x) => octaves(x, 48, 67)), prev?.lh ?? null), rh: [] });
  switch (v) {
    case 'shell': {
      // 1-3-7 (A) / 1-7-3 (B), led from the previous chord (owner 2026-12-07, minimal motion); a whole progression is
      // planned at once by voiceAll (the 7th falls to the next 3rd, the 3rd holds as the next 7th through a ii–V–I)
      const pv = prev?.lh.length ? prev : null;
      return shellCands(c).sort((x, y) => shellStep(pv, x) - shellStep(pv, y))[0];
    }
    case 'guide':
      return lhOnly([place(r, [T, S], 52), place(r, [S, T + 12], 52)]);
    case 'rootless-a':
    case 'rootless-b':
    case 'rootless': {
      // A = 3-5-7-9, B = 7-9-3-5 (the colour tone in the 5th's slot); 'rootless-a' / '-b' start on that form, then
      // alternate on 4th / 5th root motion like 'rootless' (pickForm)
      // the first chord's top nearest F♯4, high in the range: the voices drift down through a cycle of 4ths
      const all = rootlessCands(c);
      const at = (f: 'A' | 'B') => abPlace(all.filter((x) => x.form === f).map((x) => x.lh), prev?.lh.length ? prev.lh : null, 66);
      const cost = (f: 'A' | 'B') => (prev?.lh.length ? moveCost(at(f), prev.lh) + 2 * Math.abs(Math.max(...at(f)) - Math.max(...prev.lh)) : 0);
      const form = pickForm(prev, r, v === 'rootless-a' ? 'A' : v === 'rootless-b' ? 'B' : null, cost);
      return { lh: at(form), rh: [], form, root: r };
    }
    case 'quartal': {
      // stacked fourths inside the chord-scale, from the first of 9, 3, 5, 1 (then the scale's other tones) that gives
      // perfect fourths holding every tone the symbol defines (a m7♭5's ♭5, a 7♭9's ♭9); else rootless A
      const scale = MODE_STEPS[chordScales(c.iv)[0]].map((x) => x % 12);
      for (const start of [...new Set([N % 12, T, F, 0, ...scale])]) {
        const notes = [start];
        let ok = true;
        for (let k = 0; k < 3 && ok; k++) {
          const next = notes[notes.length - 1] + 5;
          if (scale.includes(mod(next))) notes.push(next);
          else ok = false;
        }
        if (ok && keepsDefining(c, notes)) return lhOnly([place(r, notes, 50)]);
      }
      return lhOnly([place(r, [T, X, S, N], 50)]);
    }
    case 'close4': {
      const pcs = fourTones(c);
      const inv = [0, 1, 2, 3].map((k) => place(r, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], 57));
      return { lh: [], rh: nearest(inv.flatMap((x) => octaves(x, 55, 79)), prev?.rh ?? null) };
    }
    case 'drop2':
    case 'drop3': {
      const pcs = fourTones(c);
      const inv = [0, 1, 2, 3].map((k) => place(r, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], 60));
      const dropped = inv.map((cl) => {
        const top = cl.slice().sort((a, b) => b - a);
        const d = v === 'drop2' ? top[1] : top[2];
        return cl.map((m) => (m === d ? m - 12 : m)).sort((a, b) => a - b);
      });
      const pick = nearest(dropped.flatMap((x) => octaves(x, 48, 79)), prev ? [...prev.lh, ...prev.rh] : null);
      return { lh: [pick[0]], rh: pick.slice(1) };
    }
    case 'open': {
      const lh = nearest([place(r, [0, S], 40), place(r, [0, S], 40).map((m) => m + 12)].filter((x) => x[0] <= 52), prev?.lh ?? null);
      const rh = nearest(octaves(place(r, [T, X > 12 ? X - 12 : X, N], 60), 58, 79), prev?.rh ?? null);
      return { lh, rh };
    }
    case 'two-hand': {
      // The owner's two-handed pair (2026-12-07). maj7 / dominant: A = LH 3-7 / RH 9-5-1, B = LH 7-3 / RH 13-9-5 (a
      // dominant whose symbol names its colour - ♭13, ♯11, alt - takes it in the 5th's place: A = RH 9-♭13-1, B = RH 9-♭13).
      // m7 / m7♭5: A = LH 3-7-9 / RH 5-1, B = LH 7-3-5 / RH 1-11 (a ♭9 or a ø7's 9th: the 11; a ø7's 5 is its ♭5).
      // Any tone the symbol defines that a form leaves out goes on top of the right hand. A and B alternate on 4th motion.
      const cs = twoHandCands(c);
      const build = (f: 'A' | 'B'): Voiced => {
        const mine = cs.filter((x) => x.form === f);
        const pick = abPlace(mine.map((x) => [...x.lh, ...x.rh]), pv, 74);
        const nL = mine[0].lh.length;
        return { lh: pick.slice(0, nL), rh: pick.slice(nL) };
      };
      const pv = prev && prev.lh.length + prev.rh.length ? [...prev.lh, ...prev.rh] : null;
      const all = (x: Voiced) => [...x.lh, ...x.rh];
      const cost = (f: 'A' | 'B') => (pv ? moveCost(all(build(f)), pv) + 2 * Math.abs(Math.max(...all(build(f))) - Math.max(...pv)) : 0);
      const form = pickForm(prev, r, null, cost);
      return { ...build(form), form, root: r };
    }
    case 'upper': {
      // LH guide tones; RH a triad that colours the chord: II (9, ♯11, 13) on dominants, ♭VI (♭13, 1, ♯9) on altered,
      // II on maj7 (lydian), IV on m7 (dorian 11-13-1), ♭III on m7♭5; VI (13, ♭9, 3) on a 13♭9, ♭V (♯11, ♭7, ♭9) on a
      // 7♭9, the diminished triad on the ♭3 of a dim7. A chord whose tones these leave out is voiced two-handed.
      const u = upperParts(c);
      if (!u) return voice(c, 'two-hand', prev);
      return { lh: nearest(u.lh, prev?.lh ?? null), rh: nearest(u.rh, prev?.rh ?? null) };
    }
    case 'sowhat1':
    case 'sowhat2':
    case 'barron': {
      // a fixed two-handed shape (So What: 2 + 3 notes; Barron: 3 + 3), moved whole by octaves to lead smoothly
      const offs = v === 'barron' ? barronOffsets(c) : soWhatOffsets(c, v === 'sowhat1' ? 1 : 2);
      // a chord the shape has no stated form for: the dominant of a Barron ii–V–I in two hands (LH 3-7, RH 9-5-3)
      if (!offs) return voice(c, v === 'barron' ? 'two-hand' : 'rootless', prev);
      const nL = v === 'barron' ? 3 : 2;
      const base = place(r, offs, v === 'barron' ? 41 : 45);
      const cands = [base, base.map((m) => m - 12), base.map((m) => m + 12)].filter((x) => x[0] >= 40 && x[x.length - 1] <= 86);
      const pick = nearest(cands.length ? cands : [base], prev ? [...prev.lh, ...prev.rh] : null);
      return { lh: pick.slice(0, nL), rh: pick.slice(nL) };
    }
    case 'root':
    case 'inv': {
      // AUDIT-KEY-SESSION-FLOW #5: the plain forms - the chord's own tones (a triad stays a triad) close in the RH over its
      // root in the LH: in root position, or (inv) the inversion nearest the previous chord (smooth voice leading)
      const pcs = [...new Set(c.iv.filter((x) => x < 12))].sort((a, b) => a - b);
      const lh = nearest([place(r, [0], 40), place(r, [0], 40).map((m) => m + 12)].filter((x) => x[0] <= 52), prev?.lh ?? null);
      if (v === 'root') return { lh, rh: nearest(octaves(place(r, pcs, 57), 55, 79), prev?.rh ?? null) };
      const inv = pcs.map((_, k) => place(r, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], 57));
      return { lh, rh: nearest(inv.flatMap((x) => octaves(x, 55, 79)), prev?.rh ?? null) };
    }
    case 'block': {
      // locked hands: a close 4-note chord in the RH with its top note doubled an octave lower in the LH
      const pcs = fourTones(c);
      const inv = [0, 1, 2, 3].map((k) => place(r, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], 64));
      const rh = nearest(inv.flatMap((x) => octaves(x, 62, 84)), prev?.rh ?? null);
      return { lh: [rh[rh.length - 1] - 12], rh };
    }
    default:
      return lhOnly([place(r, [0, T, S], 40)]);
  }
}

/**
 * Shell voicings (owner 2026-12-07, minimal motion): the root from E1 to E3 (a 1-7-3 on a low root, A1-G2-C♯3, is the classic
 * Bud Powell left hand) and the 3rd and 7th (from C2 up) each in every octave that keeps the hand's grip: the pair within an octave, the
 * lower one a minor 3rd to a 10th above the root, the whole shape inside SHELL_REACH, the top at `cap` or below.
 * A = the 3rd under the 7th (1-3-7), B = the 7th under the 3rd (1-7-3). A progression drifts about a semitone a chord down a
 * cycle of 4ths, so the planner needs the whole register to place a form that never has to reset (see planShells).
 */
const SHELL_TOP = 74;
/** The lowest root (E1, the bass's open string) and the lowest 3rd / 7th (C2) of a shell: the register a planned path may use. */
export const SHELL_ROOT_LO = 28;
const SHELL_PAIR_LO = 36;
/** The most a shell may span from its root to its top note: a 10th and an octave (the shared pass, voicePlan.leadNotes, allows the same). */
const SHELL_REACH = 28;
function shellCands(c: ChartChordEv, cap = SHELL_TOP, limits = true): Voiced[] {
  const R = roles(c);
  const out: Voiced[] = [];
  for (let r = SHELL_ROOT_LO; r <= 52; r++) {
    if (mod(r - c.root) !== 0) continue;
    const at = (off: number): number[] => [r + mod(off), r + mod(off) + 12, r + mod(off) + 24].filter((p) => p >= Math.max(r + 3, SHELL_PAIR_LO) && p <= Math.min(cap, SHELL_TOP) && p - r <= SHELL_REACH);
    for (const t of at(R.third)) for (const s of at(R.seventh)) {
      if (Math.abs(t - s) > 12) continue;
      // the low interval limits between adjacent voices (the root-7th / root-10th idiom may sit low, a 3rd right above a low root may not)
      if (limits && !lowIntervalsOk([r, Math.min(t, s), Math.max(t, s)])) continue;
      out.push({ lh: [r, Math.min(t, s), Math.max(t, s)], rh: [], form: t < s ? 'A' : 'B', root: c.root });
    }
  }
  // the nearest placements first: on a tie the plan keeps the register the voicing has always had (3rd / 7th within an octave of the root)
  return out.sort((x, y) => x.lh[2] - x.lh[0] - (y.lh[2] - y.lh[0]) || x.lh[0] - y.lh[0]);
}
/** The cost of one shell step: the upper voices' motion (a leap as the sweep measures it, a 4th or more where the chord's own
 * notes lie nearer, priced heavily), the root kept near B2 (both forms stay in reach), the forms alternating on 4th / 5th root motion. */
const SHELL_LEAP = 40;
function shellStep(prev: Voiced | null, x: Voiced, leapOk = false): number {
  const pull = Math.abs(x.lh[0] - 47) * 0.1;
  if (!prev?.lh.length) return pull;
  const same = prev.form && prev.root !== undefined && [5, 7].includes(mod((x.root ?? 0) - prev.root)) && x.form === prev.form ? 3 : 0;
  const a = prev.lh.slice(1);
  const b = x.lh.slice(1);
  const moves = b.map((m, i) => Math.abs(m - a[i]));
  const up = moves.reduce((t, d) => t + d, 0);
  const mx = Math.max(...moves);
  return up + (!leapOk && mx >= 5 && mx > pcOptimum(a, b) ? SHELL_LEAP : 0) + Math.abs(x.lh[0] - prev.lh[0]) * 0.3 + pull + same;
}
/** The leaps of a planned shell path as the voice-leading sweep measures them: an upper voice that moves a 4th or more where the chord's own notes lie nearer. */
export function shellLeaps(path: Voiced[], leapAt?: boolean[]): number {
  let n = 0;
  for (let i = 1; i < path.length; i++) {
    if (leapAt?.[i]) continue; // a phrase opens here: a register change is allowed
    const a = path[i - 1].lh.slice(1);
    const b = path[i].lh.slice(1);
    const mx = Math.max(...b.map((m, j) => Math.abs(m - a[j])));
    if (mx >= 5 && mx > pcOptimum(a, b)) n++;
  }
  return n;
}
const SHELL_PLANS = new Map<string, Voiced[]>();
/**
 * The shells of a whole progression (owner 2026-12-07, minimal motion): the cheapest path over every placement of every
 * chord, with the form's own loop priced in. The upper voices drift down a semitone a chord through a cycle of 4ths, so a
 * chord-by-chord pick (or a path that starts low) runs out of register and resets by an octave mid-form; the path is
 * planned from the first chord to the last AND back to the first (half price), so it starts where the whole form fits
 * and the loop to bar 1 is as smooth as the changes allow. `caps`: a melody over the chords keeps each chord's top below
 * the melody's lowest note there (a chord with no placement under its cap is planned without it).
 */
function planShells(chords: ChartChordEv[], prev0: Voiced | null, caps?: number[], limits = true, leapAt?: boolean[]): Voiced[] {
  const key = prev0 ? '' : chords.map((c, i) => `${c.root}:${c.iv.join(',')}:${caps?.[i] ?? ''}${leapAt?.[i] ? '^' : ''}`).join('|') + (limits ? '' : '|free');
  const hit = key ? SHELL_PLANS.get(key) : undefined;
  if (hit) return hit.map((v) => ({ ...v, lh: [...v.lh], rh: [...v.rh] }));
  const cands = chords.map((c, i) => {
    const under = caps?.[i] !== undefined ? shellCands(c, caps[i], limits) : [];
    return under.length ? under : shellCands(c, SHELL_TOP, limits);
  });
  // (each step's price is the same in every one of the solves below, which differ only in their first row and the loop's
  // closing step: a price is found once, by chord, previous placement and placement)
  const prices: (Float64Array | undefined)[] = [];
  const priceOf = (i: number, q: number, k: number): number => {
    const n = cands[i].length;
    const t = (prices[i] ??= new Float64Array(cands[i - 1].length * n).fill(NaN));
    let v = t[q * n + k];
    if (Number.isNaN(v)) t[q * n + k] = v = shellStep(cands[i - 1][q], cands[i][k], !!leapAt?.[i]);
    return v;
  };
  const solve = (only: number | null): { cost: number; path: number[] } => {
    let cost = cands[0].map((x, k) => (only !== null && k !== only ? Infinity : shellStep(prev0?.lh.length ? prev0 : null, x, !!leapAt?.[0])));
    const back: number[][] = [];
    for (let i = 1; i < chords.length; i++) {
      const step = cands[i].map((_x, k) => {
        let c = Infinity;
        let j = 0;
        cands[i - 1].forEach((_p, q) => {
          const t = cost[q] + priceOf(i, q, k);
          if (t < c) [c, j] = [t, q];
        });
        return { c, j };
      });
      back.push(step.map((x) => x.j));
      cost = step.map((x) => x.c);
    }
    let best = Infinity;
    let k = 0;
    cost.forEach((c, q) => {
      const t = c + (only !== null ? 0.5 * (shellStep(cands[chords.length - 1][q], cands[0][only], !!leapAt?.[0]) - Math.abs(cands[0][only].lh[0] - 47) * 0.1) : 0);
      if (t < best) [best, k] = [t, q];
    });
    const path: number[] = [];
    for (let i = chords.length - 1; i >= 0; i--) {
      path.unshift(k);
      if (i > 0) k = back[i - 1][k];
    }
    return { cost: best, path };
  };
  let pick = solve(null);
  // a form that loops (planned from nothing, two chords or more): the best start for the whole round
  if (!prev0 && chords.length > 1) {
    let best = Infinity;
    for (let k = 0; k < cands[0].length; k++) {
      const r = solve(k);
      if (r.cost < best - 1e-9) [best, pick] = [r.cost, r];
    }
  }
  const out = pick.path.map((k, i) => cands[i][k]);
  if (key) SHELL_PLANS.set(key, out.map((v) => ({ ...v, lh: [...v.lh], rh: [...v.rh] })));
  return out;
}
/** Rootless A (3-5-7-9) and B (7-9-3-5): every octave placement with the bottom at A2 or above and the top at C5 or
 * below (two for every form: room to lead; the V's B keeps the ii's A bottom note, so its wider top needs C5). A caller
 * may narrow the window (`win`: an improvisation stage keeps the voicings under its soloing right hand). */
function rootlessCands(c: ChartChordEv, win?: VoiceWindow): Voiced[] {
  const { third: T, seventh: S, ninth: N, color: X } = roles(c);
  const r = c.root;
  const shape = { A: place(r, [T, X, S, N], 50), B: place(r, [S, N, T + 12, X + 12], 50) };
  const fits = (x: number[]) => [-24, -12, 0, 12, 24].map((d) => x.map((m) => m + d)).filter((y) => y[0] >= (win?.lo ?? 45) && y[y.length - 1] <= (win?.hi ?? 72));
  return (['A', 'B'] as const).flatMap((form) => fits(shape[form]).map((lh) => ({ lh, rh: [], form, root: r })));
}
/** The two-hand A / B grips of a chord given as root + intervals (SPEC-LH-FOUNDATIONS §4.3 C1: k-comp's comp rhythms use
 *  the grip Harmony writes, not a second copy of its rules). */
export function twoHandGrips(root: number, iv: number[]): { lh: number[]; rh: number[] }[] {
  return twoHandCands({ root, iv, bass: root, sym: '', beats: 4, bar: 0, at: 0 }).map((v) => ({ lh: v.lh, rh: v.rh }));
}
/** The two-handed pair's placements (see voice 'two-hand'): the LH bottom >= E2, LH top <= A4, the RH stacked above. */
function twoHandCands(c: ChartChordEv): Voiced[] {
  const R = roles(c);
  const r = c.root;
  const { third: T, seventh: S, ninth: N, color: X, fifth: F } = R;
  const minor = T === 3 && S === 10;
  const named = R.dom && X !== 9;
  // the Lydian dominant (13♯11, the backdoor ♭VII7; owner 2026-12-08): A = LH 3-7 / RH 9-♯11-13, B = LH 7-3 / RH 13-9-♯11
  const lyd = R.dom && c.iv.includes(18) && c.iv.includes(21);
  const forms: Record<'A' | 'B', [number[], number[]]> = minor
    ? { A: [[T, S, N === 13 || N === 12 ? 17 : N], [F, 12]], B: [[S, T, F], [0, 17]] }
    : lyd
    ? { A: [[T, S], [N, 18, 21]], B: [[S, T], [21, N, 18]] }
    : {
        A: [[T, S], named ? [N, X, 12] : [N, R.dom ? F : X, 12]],
        B: [[S, T], named ? [N, X] : [R.dom ? X : X !== F ? X : 9, N, F]],
      };
  return (['A', 'B'] as const).flatMap((form) => {
    const [lo, hiRaw] = forms[form];
    const hi = [...hiRaw];
    for (const g of definingTones(c)) if (!g.some((d) => [...lo, ...hi].some((x) => mod(x) === d))) hi.push(g[0]);
    // no pitch class twice (owner 2026-12-07): a right-hand tone the left hand already holds is left out
    const hiPcs = hi.filter((x, i) => hi.findIndex((y) => mod(y) === mod(x)) === i && !lo.some((y) => mod(y) === mod(x)));
    const lhs = [41, 47, 53].map((from) => stackUp(r, lo, from)).filter((x) => x[0] >= 40 && x[x.length - 1] <= 69);
    return (lhs.length ? lhs : [stackUp(r, lo, 47)]).map((lh) => ({ lh, rh: stackUp(r, hiPcs, lh[lh.length - 1] + 1), form, root: r }));
  });
}
/** Upper-structure placements (see voice 'upper'), null when the triad leaves out a tone the symbol defines. The ♭V
 * triad of a 7♭9 holds the ♭7, so its LH plays the 3rd alone (no pitch class twice, owner 2026-12-07). */
function upperParts(c: ChartChordEv): { lh: number[][]; rh: number[][] } | null {
  const R = roles(c);
  const r = c.root;
  const { third: T, seventh: S, fifth: F } = R;
  const has = (x: number) => c.iv.includes(x);
  const tri =
    R.dom && has(13) && has(21) ? [9, 13, 16]
    : R.dom && has(13) && !has(15) && !has(20) ? [6, 10, 13]
    : R.alt ? [8, 12, 15] : R.dom ? [2, 6, 9] : T === 4 ? [2, 6, 9] : F === 6 && S === 9 ? [3, 6, 9] : F === 6 ? [3, 6, 10] : [5, 9, 12];
  if (!keepsDefining(c, [T, S, ...tri])) return null;
  const triHolds = (x: number) => tri.some((y) => mod(y) === mod(x));
  // the guide tones in every octave from about C3 to G4 (room to lead without a jump)
  const lh = (triHolds(S) ? [place(r, [T], 50)] : [place(r, [T, S], 50), place(r, [S, T + 12], 50)]).flatMap((x) => [-12, 0, 12].map((d) => x.map((m) => m + d))).filter((x) => x[0] >= 46 && x[x.length - 1] <= 67);
  // the triad in any inversion (Levine, The Jazz Piano Book: upper structures are voiced in whichever inversion leads
  // best), every octave from about C4 to B♭5
  const invs = [0, 1, 2].map((k) => place(r, [...tri.slice(k), ...tri.slice(0, k).map((x) => x + 12)], 60));
  const rh = invs.flatMap((x) => [-12, 0, 12].map((d) => x.map((m) => m + d))).filter((x) => x[0] >= 60 && x[2] <= 82);
  return { lh, rh };
}
/** Every placement a voicing offers for a chord, for planning a progression at once; null = voiced chord by chord. */
function voiceCands(c: ChartChordEv, v: ChartVoicing, win?: VoiceWindow): Voiced[] | null {
  if (v === 'rootless' || v === 'rootless-a' || v === 'rootless-b') return rootlessCands(c, win);
  if (v === 'two-hand') return twoHandCands(c);
  if (v === 'close4' || v === 'drop2' || v === 'drop3') {
    // the four inversions of the chord's own four tones, in every octave that fits: planned over the progression like the other
    // voicings (a chord-by-chord pick of the nearest inversion boxes the next chord in and leaves a leap)
    const pcs = fourTones(c);
    const inv = [0, 1, 2, 3].map((k) => place(c.root, [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)], v === 'close4' ? 57 : 60));
    if (v === 'close4') return inv.flatMap((x) => octaves(x, 55, 79)).map((rh) => ({ lh: [], rh }));
    const dropped = inv.map((cl) => {
      const top = cl.slice().sort((x, y) => y - x);
      const d = v === 'drop2' ? top[1] : top[2];
      return cl.map((m) => (m === d ? m - 12 : m)).sort((x, y) => x - y);
    });
    return dropped.flatMap((x) => octaves(x, 48, 79)).map((pick) => ({ lh: [pick[0]], rh: pick.slice(1) }));
  }
  if (v === 'upper') {
    const u = upperParts(c);
    if (!u) return twoHandCands(c);
    return u.lh.flatMap((lh) => u.rh.filter((rh) => rh[0] > lh[lh.length - 1]).map((rh) => ({ lh, rh })));
  }
  if (v === 'open') {
    const { third: T, seventh: S, ninth: N, color: X } = roles(c);
    const r = c.root;
    // the root from E2 to G3 (a root moving by a 4th, not a 5th down), the RH above the LH
    const lhs = [place(r, [0, S], 40), place(r, [0, S], 40).map((m) => m + 12)].filter((x) => x[0] <= 55);
    const rhs = octaves(place(r, [T, X > 12 ? X - 12 : X, N], 60), 58, 79);
    return lhs.flatMap((lh) => rhs.filter((rh) => rh[0] > lh[lh.length - 1]).map((rh) => ({ lh, rh })));
  }
  return null;
}
/** One planned step: each hand's motion (a voice leaping a 4th or more priced heavily), the top voice twice, and the A / B
 * forms never the same twice on 4th / 5th root motion. */
function plannedStep(a: Voiced, b: Voiced, rule?: RouteForm): number {
  // a voicing route (voicingRoutes.ts): one form throughout never alternates; an alternating route alternates on every
  // diatonic 4th, the tritone one (IV–vii) included — the same step (the 7th falls to the next 3rd)
  const alt = rule === 'alt' ? [5, 6, 7] : rule ? [] : [5, 7];
  if (a.form && b.form && a.root !== undefined && b.root !== undefined && alt.includes(mod(b.root - a.root)) && a.form === b.form) return 1e6;
  const hand = (x: number[], y: number[]) => (x.length && y.length ? planMotion(x, y) : 0);
  const top = (x: Voiced) => Math.max(...x.lh, ...x.rh);
  return hand(a.lh, b.lh) + hand(a.rh, b.rh) + 2 * Math.abs(top(a) - top(b));
}
/**
 * A whole progression voiced at once: shells, rootless, two-handed, open and upper-structure voicings planned over the
 * progression (the smoothest path through every placement and form, so no chord boxes the next one in at the edge of
 * the range); every other voicing chord by chord, each led from the one before.
 */
export function voiceAll(chords: ChartChordEv[], v: ChartVoicing, prev0: Voiced | null = null, win?: VoiceWindow, rule?: RouteForm): Voiced[] {
  // a one-form route (A only / B only): that form's placements alone
  const planned = chords.map((c) => voiceCands(c, v, win)?.filter((x) => rule !== 'A' && rule !== 'B' ? true : x.form === rule) ?? null);
  if (v !== 'shell' && chords.length && planned.every((x) => !!x && x.length > 0)) {
    const p0 = prev0 && prev0.lh.length + prev0.rh.length ? prev0 : null;
    const startForm = v === 'rootless-a' ? 'A' : v === 'rootless-b' ? 'B' : null;
    const ref = win?.ref ?? (v === 'two-hand' ? 74 : 66);
    const first = (planned as Voiced[][])[0][0];
    return planAll(planned as Voiced[][], (a, b) => plannedStep(a, b, rule), (x) => {
      if (p0) return plannedStep(p0, x, rule);
      if (startForm && x.form !== startForm) return 1e6;
      const top = Math.max(...x.lh, ...x.rh);
      return x.form ? Math.abs(top - ref) : Math.abs(top - Math.max(...first.lh, ...first.rh));
    });
  }
  if (v !== 'shell' || !chords.length) {
    let prev = prev0;
    return chords.map((c) => (prev = voice(c, v, prev)));
  }
  // The low interval limits (voicePlan.LOW_INTERVAL_LIMIT) are a hard constraint of the plan; where no path keeps them AND avoids a leap
  // (a long cycle of 4ths in a narrow register), the leap-free path wins: the sweep's rule comes first, the limits wherever a path allows.
  const kept = planShells(chords, prev0, win?.caps, true, win?.leapAt);
  if (!shellLeaps(kept, win?.leapAt)) return kept;
  const free = planShells(chords, prev0, win?.caps, false, win?.leapAt);
  return shellLeaps(free, win?.leapAt) < shellLeaps(kept, win?.leapAt) ? free : kept;
}

// ---------------------------------------------------------------- the drill events

export interface ChartEv {
  beat: number;
  dur: number;
  notes: { pitch: number; hand: Hand; accent?: boolean }[];
  required: number[];
  allowed: number[];
  /** The chord symbol's root and intervals: the voicing engine judges contradictions against it (Q6). */
  chord?: { root: number; iv: number[] };
}
export interface ChartDrillData {
  title: Bi;
  evs: ChartEv[];
  meter: number;
  startBpm: number;
  /** Notes at or above this pitch are the free right hand (improv mode): not graded as notes. */
  freeAbove?: number;
  /** The chart in the drill's key (for the right-hand check and the chart line). */
  text: string;
  /** The key the drill is in (the chart's home moved by the drill's key offset). */
  tonic: Home;
}

/** The comping rhythms' hit positions in a 4/4 bar (beats): the chart drills and the improvisation stages' LH pool share them. */
export const COMP_HITS: Record<Exclude<CompRhythm, 'stride' | 'whole'>, number[]> = { charleston: [0, 1.5], reverse: [0.5, 2], garland: [1.5, 3.5], anticip: [0, 3.5], four: [0, 1, 2, 3] };

/** The linked PD head of a standard ref (`std:<id>`, its record's `melody.headId`), when it has a melody and its chart has
 *  the record's bars (a head reads its chords from the record: the same form). Null otherwise. */
export function headOfRef(ref: string): Head | null {
  if (!ref.startsWith('std:')) return null;
  const r = standardById(ref.slice(4));
  const id = r && 'melody' in r && r.melody ? r.melody.headId : null;
  const h = id ? headById(id) : undefined;
  return h?.melody && h.chords.split('|').length === chartText(r!).split('|').length ? h : null;
}

/**
 * Mode "head": the head's melody (headIn: moved to the drill's tonic, in the piano's register) added as right-hand notes;
 * a left-hand event that would reach the melody sounding over it moves down an octave (never under A1), as the solo
 * textures keep the LH under the melody. False when the ref has no usable head.
 */
function withHead(evs: ChartEv[], ref: string, tonic: Home, bars: number, meter: number, allowOf: (c: ChartChordEv) => number[], chordAt: (beat: number) => ChartChordEv): boolean {
  const h = headOfRef(ref);
  if (!h || meter !== 4) return false;
  const mel = headIn(h, tonic.key, 'piano').notes.filter((n) => n.beat < bars * meter - 1e-6);
  if (!mel.length) return false;
  for (const e of evs) {
    const over = mel.filter((m) => m.beat < e.beat + e.dur - 1e-6 && m.beat + m.dur > e.beat + 1e-6).map((m) => m.pitch);
    if (!over.length) continue;
    const ceiling = Math.min(...over);
    while (Math.max(...e.notes.map((n) => n.pitch)) >= ceiling && Math.min(...e.notes.map((n) => n.pitch)) - 12 >= 33) for (const n of e.notes) n.pitch -= 12;
  }
  // a melody note on a LH hit joins its chord (as the stride melody drills write it: the shared chord grader reads the
  // chord whole); between hits it is its own event
  for (const m of mel) {
    const at = evs.find((e) => Math.abs(e.beat - m.beat) < 1e-6);
    if (at) {
      at.notes.push({ pitch: m.pitch, hand: 'R', accent: true });
      at.required = [...new Set([...at.required, mod(m.pitch)])];
      at.allowed = [...new Set([...at.allowed, mod(m.pitch)])];
    } else evs.push({ beat: m.beat, dur: m.dur, notes: [{ pitch: m.pitch, hand: 'R', accent: true }], required: [mod(m.pitch)], allowed: [...new Set([...allowOf(chordAt(m.beat)), mod(m.pitch)])] });
  }
  evs.sort((a, b) => a.beat - b.beat);
  return true;
}

/** Build the events for a chart drill in key offset `key` (semitones from the chart as written). */
export function chartDrillData(kind: string, key: number): ChartDrillData | null {
  const k = parseChartKind(kind);
  if (!k) return null;
  const ref = chartRef(k.ref, k.form);
  if (!ref) return null;
  const meter = 4;
  const parsed0 = parseChart(ref.text, meter);
  if (!parsed0.chords.length) return null;
  const tonic = moved(ref.home ?? refHome(k.ref, ref.text), key);
  const chords = parsed0.chords.map((c) => ({ ...c, root: mod(c.root + key), bass: mod(c.bass + key) }));
  const bars = parsed0.bars;
  const stride = k.voicing.startsWith('stride');
  const evs: ChartEv[] = [];
  let prev: Voiced | null = null;
  const chordAt = (beat: number) => {
    let cur = chords[0];
    for (const c of chords) if (c.bar * meter + c.at <= beat + 1e-6) cur = c;
    return cur;
  };
  // SPEC-VOICING-ENGINE §11.1 (Q1, Q2 approved 2026-12-17): what a chord carries is the voicing engine's table in its
  // context (the next chord, the key) — chord tones and tensions, never the avoid note the whole chord-scale held
  const vOf = (c: ChartChordEv) => vchord(c.root, c.iv, c.bass);
  const carried = (c: ChartChordEv) => {
    const nx = chords[chords.indexOf(c) + 1];
    return [...new Set([...pcsOfChord(c), ...allowedPcs(vOf(c), { ...(nx ? { next: vOf(nx) } : {}), key: { tonic: tonic.key, minor: !!tonic.minor }, style: 'jazz' })])];
  };
  const push = (beat: number, dur: number, c: ChartChordEv, pitches: { pitch: number; hand: Hand }[], req?: number[]) => {
    if (!pitches.length) return;
    evs.push({ beat, dur, notes: pitches.map((p, i) => ({ ...p, accent: i === pitches.length - 1 })), required: req ?? [...new Set(pitches.map((p) => mod(p.pitch)))], allowed: [...new Set([...carried(c), ...pitches.map((p) => mod(p.pitch))])], chord: { root: c.root, iv: c.iv } });
  };
  const lowRoot = (pc: number, lo = 36) => lo + mod(pc - lo);

  if (k.voicing === 'walk-lh') {
    // Walking bass in the left hand, a note a beat: each chord's root (its slash bass) on its first beat, then its 3rd
    // and 5th, and on the beat before the next chord a half step from that chord's root (from the side the line is on).
    let last = 0;
    for (let b = 0; b < bars * meter; b++) {
      const c = chordAt(b);
      const nx = chordAt(b + 1);
      const R = roles(c);
      const root = lowRoot(c.bass);
      const pos = b - (c.bar * meter + c.at);
      let p: number;
      if (pos < 1e-6) p = root;
      else if (nx !== c && b + 1 < bars * meter) {
        const tgt = lowRoot(nx.bass);
        p = last > tgt ? tgt + 1 : tgt - 1;
      } else p = root + ([R.third, R.fifth, R.third][Math.min(2, Math.round(pos) - 1)] ?? R.third);
      last = p;
      push(b, 1, c, [{ pitch: p, hand: 'L' }], [mod(p)]);
    }
  } else if (stride) {
    // Stride: bass on 1 and 3, a chord in the middle register on 2 and 4.
    for (let b = 0; b < bars * meter; b++) {
      const c = chordAt(b);
      const nx = chordAt(b + 1);
      const pos = b % meter;
      const R = roles(c);
      if (pos % 2 === 0) {
        // tenths need a low root so the 10th stays under middle C
        const root = lowRoot(c.bass, k.voicing === 'stride-tenth' || k.voicing === 'stride-broken' ? 33 : 36);
        let bass: number[];
        const fifthBelow = lowRoot(mod(c.root + R.fifth), 31);
        const onThree = pos === 2;
        switch (k.voicing) {
          case 'stride-octave':
            bass = onThree ? [fifthBelow, fifthBelow + 12] : [root - 12 >= 28 ? root - 12 : root, root - 12 >= 28 ? root : root + 12];
            break;
          case 'stride-tenth':
            bass = onThree ? [fifthBelow, fifthBelow + mod(R.third - R.fifth)] : [root, root + 12 + R.third];
            break;
          case 'stride-broken': {
            const ten = onThree ? [fifthBelow] : [root, root + 12 + R.third];
            push(b, 0.5, c, [{ pitch: ten[0], hand: 'L' }], [mod(ten[0])]);
            if (ten[1]) push(b + 0.5, 0.5, c, [{ pitch: ten[1], hand: 'L' }], [mod(ten[1])]);
            continue;
          }
          case 'stride-walk':
            bass = onThree ? [lowRoot(mod(nx.root + (nx === c ? 7 : -1)), 31)] : [root];
            break;
          default:
            bass = onThree ? [fifthBelow] : [root];
        }
        push(b, 1, c, bass.map((p) => ({ pitch: p, hand: 'L' as Hand })), [...new Set(bass.map((p) => mod(p)))]);
      } else {
        // the stride chord: 3-5-7 between G3 and E4, close — with the symbol's tensions in place (fourTones less the
        // root): a 9th pushes the 5th out (a 7♭9 is 3-♭7-♭9), a ♭13 / ♯11 replaces it
        const ft = fourTones(c).filter((x) => x !== 0);
        const chord = place(c.root, ft.length > 3 && ft.includes(7) ? ft.filter((x) => x !== 7) : ft, 52);
        push(b, 1, c, chord.map((p) => ({ pitch: p, hand: 'L' as Hand })));
      }
    }
  } else {
    // Comping: hits per bar in the rhythm; every chord gets at least one hit; an anticipation sounds the next chord.
    const voiced = new Map<ChartChordEv, Voiced>();
    const rule = k.ref.startsWith('rte:') ? routeChart(k.ref.slice(4))?.route.form : undefined;
    voiceAll(chords, k.voicing, prev, k.voicing === 'shell' ? { lo: SHELL_ROOT_LO, hi: 74, leapAt: leapAtOf(chords, ((s) => (s ? phraseStartBars(s) : null))(sectionBarsOfRef(k.ref))) } : undefined, rule).forEach((v, i) => voiced.set(chords[i], v));
    const hits: { beat: number; c: ChartChordEv }[] = [];
    for (let bar = 0; bar < bars; bar++) {
      const inBar = chords.filter((c) => c.bar === bar);
      if (k.rhythm === 'whole') for (const c of inBar) hits.push({ beat: bar * meter + c.at, c });
      else {
        for (const h of COMP_HITS[k.rhythm as keyof typeof COMP_HITS]) {
          const beat = bar * meter + h;
          const ant = k.rhythm === 'anticip' && h === 3.5 && bar < bars - 1;
          hits.push({ beat, c: ant ? chordAt((bar + 1) * meter) : chordAt(beat) });
        }
        for (const c of inBar) if (!hits.some((x) => x.c === c)) hits.push({ beat: bar * meter + c.at, c });
      }
    }
    hits.sort((a, b) => a.beat - b.beat);
    hits.forEach((h, i) => {
      const next = hits[i + 1]?.beat ?? bars * meter;
      const v = voiced.get(h.c)!;
      const pitches = [...v.lh.map((p) => ({ pitch: p, hand: 'L' as Hand })), ...(k.mode !== 'comp' ? [] : v.rh.map((p) => ({ pitch: p, hand: 'R' as Hand })))];
      push(h.beat, Math.max(0.5, Math.min(next - h.beat, k.rhythm === 'four' ? 0.9 : 4)), h.c, pitches);
    });
  }
  if (k.mode === 'head' && !withHead(evs, k.ref, tonic, bars, meter, carried, chordAt)) return null;
  const text = chords
    .reduce<string[][]>((acc, c) => {
      (acc[c.bar] ??= []).push(transposeSymIn(c.sym, key, tonic));
      return acc;
    }, [])
    .map((b) => (b ?? []).join(' '))
    .join(' | ');
  const vt = VOICING_NAME[k.voicing];
  const rt = stride ? RHYTHM_NAME.stride : RHYTHM_NAME[k.rhythm];
  const nm = nameInKey(ref.title, tonic);
  return {
    tonic,
    title: { en: `${nm.en} · ${vt.en} · ${rt.en}${k.mode === 'improv' ? ' · RH improvises' : k.mode === 'head' ? ' · RH melody' : ''}`, he: isoLatinRest(`${nm.he} · ${vt.he} · ${rt.he}${k.mode === 'improv' ? ' · יד ימין מאלתרת' : k.mode === 'head' ? ' · מנגינה ביד ימין' : ''}`) },
    evs,
    meter,
    startBpm: Math.max(50, writtenStartBpm(ref.bpm, 0.55)),
    // the right hand starts just above the left hand's highest note (never below middle C)
    ...(k.mode === 'improv' ? { freeAbove: Math.max(60, ...evs.flatMap((e) => e.notes.map((n) => n.pitch + 1))) } : {}),
    text,
  };
}
