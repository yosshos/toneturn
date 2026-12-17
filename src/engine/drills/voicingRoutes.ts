// Voicing routes (owner decision 2026-12-17 late; docs/SPEC-HARMONY-ORDER.md last section; source: Peter Martin / Open
// Studio practice routines, theory checked): the order of roots INSIDE one take of a rootless voicing, as a variation axis
// `route` of the one variation engine (variationAxes.ts), with the start voicing as a second axis `start` on the
// alternating routes. ONE parametric table: every route states once its chords (written in C, the drill's key moves them),
// its voicing rule, its sub-area, its level, its practice procedure, its measure and its pass — every reader derives from
// it (the chart engine's `rte:` ref, the axis's offer, its name, its cell record's home). Pure, no imports beyond types.
//
// Theory (verified; chord forms only, no composed material):
//   - A / B alternation comes from root motion by a fourth or fifth (the rootless A form 3-5-7-9 on one chord leads to the
//     B form 7-9-3-5 a fourth up: the 7th falls to the next 3rd, the 3rd holds as the next 7th; Levine, The Jazz Piano
//     Book ch. 4; chartDrills.ts pickForm). A diatonic fourth that is a tritone (IV → vii in a major key, ♭VI → ii in
//     minor) alternates too: it is the same voice-leading step (the cycle's 7th still falls to the next 3rd).
//   - Stepwise and chromatic motion keep the type (planing: every voice moves by the same step).
//   - Diatonic 7th chords of a major key: Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7 (m7♭5 on vii).
//   - The diatonic cycle by fourths: I–IV–vii–iii–vi–ii–V–I; in minor (natural minor, V7 from harmonic minor; the "Autumn
//     Leaves" cycle): i7–iv7–♭VII7–♭IIImaj7–♭VImaj7–iiø7–V7–i.
//   - Secondary dominants: V7/x a perfect fifth above each diatonic target x (ii, iii, IV, V, vi), with the dominant colour
//     of the owner's rule 2026-12-08 (memory dominant-tensions): into a minor target ♭9 ♭13, into a major target 9 13 —
//     the same symbols as the canon wave-4 sets (chartDrills.ts wave4Sets). Secondary ii–Vs: the ii is iiø7 into a minor
//     target, iim7 into a major target (W-iiVI; OMT2-4.14), as wave 4.
//   - The minor tonic at the end of a minor route is im6 (the app's minor tonic, as the wave-4 minor rows).

import type { PianoSubId } from '../subAreas';

type T2 = { en: string; he: string };
const FSI = '⁨';
const PDI = '⁩';
const iso = (s: string) => `${FSI}${s}${PDI}`;

/** The voicing rule of a route: one form throughout (A–A or B–B), or A and B alternating by the root motion. */
export type RouteForm = 'A' | 'B' | 'alt';
/** The route's family (one row of the spec's table): its chords, sub-area, measure and level. */
export type RouteKind = 'chrom-up' | 'chrom-down' | 'cycle4' | 'cycle5' | 'key-step' | 'cycle4-alt' | 'diatonic-cycle' | 'sec-dom' | 'sec-iiv';
export type RouteId =
  | 'chrom-up-a' | 'chrom-up-b' | 'chrom-down-a' | 'chrom-down-b' | 'cycle4-a' | 'cycle4-b' | 'cycle5-a' | 'cycle5-b' | 'key-step-a' | 'key-step-b'
  | 'cycle4-alt' | 'diatonic-cycle' | 'sec-dom' | 'sec-iiv';

export interface VoicingRoute {
  id: RouteId;
  kind: RouteKind;
  form: RouteForm;
  /** The route's chart in C major and (where it has one) in C minor: bars split by `|`, two chords in a bar change on beat 3. */
  chart: { major: string; minor?: string };
  /** The piano sub-area its takes credit (the spec's "Harmony: knowing voicings" = Building chords, "Voice leading" and
   *  "Progressions" = Connecting chords: the sub-area table has no other Harmony rows). */
  sub: PianoSubId;
  /** The level it opens at in its sub-area (an axis value above the learner's level there is never offered): the content
   *  tier of the existing step that teaches what it needs — rootless A / B voicings-18 (L3); the rootless ii–V family
   *  k-cadlib-6 (L4); secondary dominants in rootless k-cadlib-31 (L5); secondary ii–Vs in rootless k-cadlib-34 (L6). */
  level: number;
  /** The step whose level it reads (its teacher; the axis is offered only on a rootless base). */
  after: string;
  name: T2;
  /** The practice procedure (owner rule: every new item states it). */
  procedure: T2;
  /** What is measured. */
  measure: T2;
}

/** The pass of every route item (existing rules only; pass rules are frozen): the variation item's own record — its own
 *  item id, the drill engine's take verdict (exact written notes, struck together, the change on time) — writes a cell
 *  in its sub-area by the existing variant-cell rule (levelReq.ts variantCells: ≥ CELL_TAKES clean counting takes in
 *  ≥ CELL_SESSIONS sessions, at the base's content tier). A route take never passes the plain item (variation.ts header). */
export const ROUTE_PASS: T2 = {
  en: 'Its own item; a cell in its sub-area after 3 clean takes in 2 sessions (the variant-cell rule). It never passes the plain item.',
  he: 'פריט משלו; תא בתת־התחום אחרי 3 ביצועים נקיים ב־2 מפגשים (כלל התאים של הווריאציות). לעולם לא מעביר את הפריט הרגיל.',
};

const TIME: T2 = { en: 'Rubato first (free time, notes only), then straight notes at a rising tempo, the chord changing on the beat.', he: 'קודם בקצב חופשי (רק התווים), אחר כך תווים ישרים בטמפו עולה, האקורד מתחלף על הפעמה.' };
const SHAPE: T2 = { en: 'Finding the shape from every root: the written voicing, struck together, on the beat.', he: 'מציאת הצורה מכל שורש: הווייסינג הכתוב, יחד, על הפעמה.' };
const QUALITY: T2 = { en: 'The right shape for each quality (maj7, m7, 7, m7♭5): the written voicing, struck together, on the beat.', he: `הצורה הנכונה לכל סוג אקורד (${iso('maj7')}, ${iso('m7')}, ${iso('7')}, ${iso('m7♭5')}): הווייסינג הכתוב, יחד, על הפעמה.` };
const SMOOTH: T2 = { en: 'Smooth motion: A and B alternating, the written voicing, struck together, on the beat.', he: `תנועה חלקה: ${iso('A')} ו־${iso('B')} לסירוגין, הווייסינג הכתוב, יחד, על הפעמה.` };
const PROG: T2 = { en: 'Progressions in a key: A and B alternating, the written voicing, struck together, on the beat.', he: `מהלכים בסולם: ${iso('A')} ו־${iso('B')} לסירוגין, הווייסינג הכתוב, יחד, על הפעמה.` };

// the roots, C first: chromatic up, down, by fourths, by fifths (the sharps and flats as a chart reads them)
const CHROM_UP = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const CHROM_DOWN = ['C', 'B', 'Bb', 'A', 'Ab', 'G', 'Gb', 'F', 'E', 'Eb', 'D', 'Db'];
const FOURTHS = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'B', 'E', 'A', 'D', 'G'];
const FIFTHS = ['C', 'G', 'D', 'A', 'E', 'B', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
/** One quality on every root, a bar each: maj7 in a major key, m7 in a minor key. */
const oneQ = (roots: string[]) => ({ major: roots.map((r) => `${r}maj7`).join(' | '), minor: roots.map((r) => `${r}m7`).join(' | ') });

const formName = (f: 'A' | 'B'): T2 => ({ en: `${f} only`, he: `רק ${iso(f)}` });
const ALT: T2 = { en: 'A and B alternating', he: `${iso('A')} ו־${iso('B')} לסירוגין` };
const join = (a: T2, b: T2): T2 => ({ en: `${a.en}, ${b.en}`, he: `${a.he}, ${b.he}` });

const one = (kind: RouteKind, f: 'A' | 'B', chart: VoicingRoute['chart'], base: T2, measure: T2): VoicingRoute => ({
  id: `${kind}-${f.toLowerCase()}` as RouteId,
  kind,
  form: f,
  chart,
  sub: 'build',
  level: 3,
  after: 'voicings-18',
  name: join(base, formName(f)),
  procedure: { en: `Rootless ${f} on every chord, the same shape moved (parallel). ${TIME.en}`, he: `בלי שורש ${iso(f)} על כל אקורד, אותה צורה בתזוזה מקבילה. ${TIME.he}` },
  measure,
});

/** THE table (one parametric entry: the content registry's row for the routes). */
export const VOICING_ROUTES: readonly VoicingRoute[] = [
  ...(['A', 'B'] as const).flatMap((f) => [
    one('chrom-up', f, oneQ(CHROM_UP), { en: 'Chromatic up', he: 'כרומטית למעלה' }, SHAPE),
    one('chrom-down', f, oneQ(CHROM_DOWN), { en: 'Chromatic down', he: 'כרומטית למטה' }, SHAPE),
    one('cycle4', f, oneQ(FOURTHS), { en: 'Cycle of fourths', he: 'מעגל הקוורטות' }, SHAPE),
    one('cycle5', f, oneQ(FIFTHS), { en: 'Cycle of fifths', he: 'מעגל הקווינטות' }, SHAPE),
    // through a key stepwise: the diatonic 7th chords, the qualities changing (m7♭5 on vii); major keys
    one('key-step', f, { major: 'Cmaj7 | Dm7 | Em7 | Fmaj7 | G7 | Am7 | Bm7b5 | Cmaj7' }, { en: 'Through the key stepwise', he: 'דרך הסולם בצעדים' }, QUALITY),
  ]),
  {
    id: 'cycle4-alt',
    kind: 'cycle4-alt',
    form: 'alt',
    // every dominant round the cycle (each the V7 of the next)
    chart: { major: FOURTHS.map((r) => `${r}7`).join(' | '), minor: FOURTHS.map((r) => `${r}7`).join(' | ') },
    sub: 'connect',
    level: 4,
    after: 'k-cadlib-6',
    name: join({ en: 'Cycle of fourths', he: 'מעגל הקוורטות' }, ALT),
    procedure: { en: `Dominant 7ths round the cycle of fourths, rootless A and B alternating, the least motion; two passes, one starting on A, one on B. ${TIME.en}`, he: `ספטאקורדים דומיננטיים במעגל הקוורטות, בלי שורש ${iso('A')} ו־${iso('B')} לסירוגין, בתנועה הקטנה ביותר; שני מעברים, אחד מתחיל ב־${iso('A')} ואחד ב־${iso('B')}. ${TIME.he}` },
    measure: SMOOTH,
  },
  {
    id: 'diatonic-cycle',
    kind: 'diatonic-cycle',
    form: 'alt',
    chart: { major: 'Cmaj7 | Fmaj7 | Bm7b5 | Em7 | Am7 | Dm7 | G7 | Cmaj7', minor: 'Cm7 | Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Dm7b5 | G7b9b13 | Cm6' },
    sub: 'connect',
    level: 4,
    after: 'k-cadlib-6',
    name: { en: 'Diatonic cycle I–IV–vii–iii–vi–ii–V–I, A and B alternating', he: `המעגל הדיאטוני בסולם, ${ALT.he}` },
    procedure: { en: `The key's 7th chords by fourths, rootless A and B alternating; two passes, one starting on A, one on B. ${TIME.en}`, he: `ספטאקורדי הסולם בקוורטות, בלי שורש ${iso('A')} ו־${iso('B')} לסירוגין; שני מעברים, אחד מתחיל ב־${iso('A')} ואחד ב־${iso('B')}. ${TIME.he}` },
    measure: SMOOTH,
  },
  {
    id: 'sec-dom',
    kind: 'sec-dom',
    form: 'alt',
    // V7/ii → ii, V7/iii → iii, V7/IV → IV, V7/V → V, V7/vi → vi, then V7 → I
    chart: { major: 'Cmaj7 | A7b9b13 | Dm7 | B7b9b13 | Em7 | C13 | Fmaj7 | D13 | G13 | E7b9b13 | Am7 | G13 | Cmaj7' },
    sub: 'connect',
    level: 5,
    after: 'k-cadlib-31',
    name: { en: 'Secondary dominants through the key', he: 'דומיננטות משניות דרך הסולם' },
    procedure: { en: `Each degree preceded by its secondary dominant, rootless A and B alternating where the root moves by a fourth; two passes, one starting on A, one on B. ${TIME.en}`, he: `כל דרגה עם הדומיננטה המשנית שלה לפניה, בלי שורש ${iso('A')} ו־${iso('B')} לסירוגין כשהשורש זז בקוורטה; שני מעברים, אחד מתחיל ב־${iso('A')} ואחד ב־${iso('B')}. ${TIME.he}` },
    measure: PROG,
  },
  {
    id: 'sec-iiv',
    kind: 'sec-iiv',
    form: 'alt',
    // the ii–V of each degree (iiø7 into ii, iii, vi; iim7 into IV, V), then ii–V–I home; two chords a bar change on beat 3
    chart: { major: 'Cmaj7 | Em7b5 A7b9b13 | Dm7 | F#m7b5 B7b9b13 | Em7 | Gm7 C13 | Fmaj7 | Am7 D13 | G13 | Bm7b5 E7b9b13 | Am7 | Dm7 G13 | Cmaj7' },
    sub: 'connect',
    level: 6,
    after: 'k-cadlib-34',
    name: { en: 'Secondary ii–Vs through the key', he: `${iso('ii–V')} משניים דרך הסולם` },
    procedure: { en: `Each degree preceded by its own ii–V, rootless A and B alternating; two passes, one starting on A, one on B. ${TIME.en}`, he: `כל דרגה עם ה־${iso('ii–V')} שלה לפניה, בלי שורש ${iso('A')} ו־${iso('B')} לסירוגין; שני מעברים, אחד מתחיל ב־${iso('A')} ואחד ב־${iso('B')}. ${TIME.he}` },
    measure: PROG,
  },
];

export const ROUTE_IDS: readonly RouteId[] = VOICING_ROUTES.map((r) => r.id);
export const routeById = (id: string): VoicingRoute | undefined => VOICING_ROUTES.find((r) => r.id === id);
export const isRouteId = (id: string): id is RouteId => VOICING_ROUTES.some((r) => r.id === id);

/** The `start` axis's values (only on an alternating route): the first chord's form. */
export type RouteStart = 'A' | 'B';
export const ROUTE_STARTS: readonly RouteStart[] = ['A', 'B'];
export const startName = (s: RouteStart): T2 => ({ en: `starting on ${s}`, he: `מתחילים ב־${iso(s)}` });

/** The chart reference of a route (chartDrills.ts chartRef reads `rte:<id>`, `rte:<id>@m` in minor). */
export const routeRef = (id: RouteId, minor: boolean): string => `rte:${id}${minor ? '@m' : ''}`;
/** A route's chart in a mode, or null when it has none there (the key and secondary routes are major only). */
export function routeChart(ref: string): { route: VoicingRoute; minor: boolean; text: string } | null {
  const [id, m] = ref.split('@');
  const route = routeById(id);
  if (!route) return null;
  const minor = m === 'm';
  const text = minor ? route.chart.minor : route.chart.major;
  return text ? { route, minor, text } : null;
}
