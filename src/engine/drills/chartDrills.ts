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
import { allowedPcs, colouredIv, sameTension, vchord, type VCtx } from '../voicing';
import { roles, SHELL_ROOT_LO, strideChord, voiceAll, type Voiced } from '../voicing/build';
import type { Hand } from './types';
import { moved, nameInKey, refHome, transposeSymIn, type Home } from '../stdKey';
import { cadenceById, cadencePlayText, cadenceTitle } from '../cadences';
import { standardById, chartText } from '../standardsLib';
import { headById, type Head } from '../../content/heads';
import { headIn } from '../heads';
// a standard's English title in a Hebrew drill title: its own isolate (a title first, or one ending in "?", turned the line)
import { flatPartHe, FSI, isoLatinRest, PDI } from './isoLatin';
import { writtenStartBpm } from '../tempo/start';
import { routeChart } from './voicingRoutes';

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

const mod = (n: number, m = 12) => ((n % m) + m) % m;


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

// ---------------------------------------------------------------- the drill events

export interface ChartEv {
  beat: number;
  dur: number;
  notes: { pitch: number; hand: Hand; accent?: boolean }[];
  required: number[];
  allowed: number[];
  /** The chord symbol's root and intervals: the voicing engine judges contradictions against it (Q6). */
  chord?: { root: number; iv: number[] };
  /** A written tension (pc) and the other versions of it that count as it (voicing/tensions.ts sameTension). */
  or?: [number, number[]][];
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

/** The voicings that add tensions the symbol does not write (voicing/buildChart.ts: the 9th and 13th slots). */
const COLOURED: ReadonlySet<ChartVoicing> = new Set(['rootless', 'rootless-a', 'rootless-b', 'open', 'two-hand', 'quartal', 'upper', 'barron']);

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
  const ctxOf = (c: ChartChordEv): VCtx => {
    const i = chords.indexOf(c);
    const [pv, nx] = [chords[i - 1], chords[i + 1]];
    return { ...(pv ? { prev: vOf(pv) } : {}), ...(nx ? { next: vOf(nx) } : {}), key: { tonic: tonic.key, minor: !!tonic.minor }, style: 'jazz' };
  };
  const carried = (c: ChartChordEv) => [...new Set([...pcsOfChord(c), ...allowedPcs(vOf(c), ctxOf(c))])];
  const push = (beat: number, dur: number, c: ChartChordEv, pitches: { pitch: number; hand: Hand }[], req?: number[], or?: [number, number[]][]) => {
    if (!pitches.length) return;
    evs.push({ beat, dur, notes: pitches.map((p, i) => ({ ...p, accent: i === pitches.length - 1 })), required: req ?? [...new Set(pitches.map((p) => mod(p.pitch)))], allowed: [...new Set([...carried(c), ...pitches.map((p) => mod(p.pitch))])], chord: { root: c.root, iv: c.iv }, ...(or?.length ? { or } : {}) });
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
        const chord = strideChord(c);
        push(b, 1, c, chord.map((p) => ({ pitch: p, hand: 'L' as Hand })));
      }
    }
  } else {
    // Comping: hits per bar in the rhythm; every chord gets at least one hit; an anticipation sounds the next chord.
    const voiced = new Map<ChartChordEv, Voiced>();
    const rule = k.ref.startsWith('rte:') ? routeChart(k.ref.slice(4))?.route.form : undefined;
    // a voicing that adds tensions adds the ones of its place: ♭9 and ♭13 on a dominant on its way to a minor chord
    const toVoice = COLOURED.has(k.voicing) ? chords.map((c) => ({ ...c, iv: colouredIv(vOf(c), ctxOf(c)) })) : chords;
    voiceAll(toVoice, k.voicing, prev, k.voicing === 'shell' ? { lo: SHELL_ROOT_LO, hi: 74, leapAt: leapAtOf(chords, ((s) => (s ? phraseStartBars(s) : null))(sectionBarsOfRef(k.ref))) } : undefined, rule).forEach((v, i) => voiced.set(chords[i], v));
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
      const or = [...new Set(pitches.map((p) => mod(p.pitch)))].flatMap((p): [number, number[]][] => { const xs = sameTension(vOf(h.c), p, ctxOf(h.c)); return xs.length ? [[p, xs]] : []; });
      push(h.beat, Math.max(0.5, Math.min(next - h.beat, k.rhythm === 'four' ? 0.9 : 4)), h.c, pitches, undefined, or);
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
