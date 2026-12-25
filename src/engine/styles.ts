// SPEC-STYLE-FOCUS §1 (owner 2026-11-22): the styles of the app, in ONE place. Every other module (content tags, the
// focus model, the weights, the taster) imports StyleId from here.
//
// The tag: a technique family or level may say which style it belongs to.
//   - LevelDef.style?: StyleId        (a level of a mixed family: "b-styles-7" is bossa)
//   - FamilyDef.styleId?: StyleId     (the content agent's family tag, e.g. k-brazil, k-montuno, g-brazil, g-guajeo)
// For the families that existed before the tag, STYLE_OF_FAMILY / STYLE_OF_LEVEL below say it. (The old piano style
// field FamilyDef.style — 'classical' | 'jazz' | 'both', read by nothing since SPEC-STYLE-FOCUS — is gone: SPEC-TRACKS T1.)
// Read a level's style only through styleOfLevel(), and its track (SPEC-TRACKS, below) only through trackOfLevel().

import type { CourseId } from './courses';
import { COURSE_DEFS, COURSE_IDS as REGISTRY_COURSE_IDS, TRACK_DEFS, TRACK_IDS, type SubTagOf, type TrackDef, type TrackId } from './registry';
export { TRACK_IDS, type TrackId };

/** The styles (§1). The first eight can be a main style; the guitar add-ons only an "also" style on the guitar. */
export type StyleId =
  | 'jazz'
  | 'brazil'
  | 'afrocuban'
  | 'soul'
  | 'neworleans'
  | 'classical'
  | 'pop'
  | 'prog'
  // guitar add-ons ("also" only)
  | 'fingerstyle'
  | 'flamenco'
  | 'metal'
  | 'country'
  | 'reggae';

export const MAIN_STYLES: StyleId[] = ['jazz', 'brazil', 'afrocuban', 'soul', 'neworleans', 'classical', 'pop', 'prog'];
export const GUITAR_ADDON_STYLES: StyleId[] = ['fingerstyle', 'flamenco', 'metal', 'country', 'reggae'];
export const STYLE_IDS: StyleId[] = [...MAIN_STYLES, ...GUITAR_ADDON_STYLES];
export const isStyleId = (x: unknown): x is StyleId => typeof x === 'string' && (STYLE_IDS as string[]).includes(x);

const ALL: CourseId[] = [...REGISTRY_COURSE_IDS];
/** The courses each style is offered in (§1). Ear hears every main style (the recognition game). */
export const STYLE_COURSES: Record<StyleId, CourseId[]> = {
  jazz: ALL,
  brazil: ['ear', 'keys', 'guitar', 'bass', 'drums', 'voice'],
  afrocuban: ['ear', 'keys', 'guitar', 'bass', 'drums'],
  soul: ['ear', 'keys', 'guitar', 'bass', 'drums', 'voice'],
  neworleans: ['ear', 'keys', 'bass', 'drums'],
  classical: ['ear', 'keys', 'guitar', 'voice'],
  pop: ALL,
  prog: ['bass', 'drums', 'guitar'],
  fingerstyle: ['guitar'],
  flamenco: ['guitar'],
  metal: ['guitar'],
  country: ['guitar'],
  reggae: ['guitar'],
};

/** The styles a course offers, in display order; `main` = only those that can be a main style. */
export function stylesFor(course: CourseId, o: { main?: boolean } = {}): StyleId[] {
  return (o.main ? MAIN_STYLES : STYLE_IDS).filter((s) => STYLE_COURSES[s].includes(course));
}

/** Names (Latin names go inside <bdi dir="ltr"> in Hebrew, by the caller) and the short "what is it" line (§3). */
export const STYLE_TEXT: Record<StyleId, { en: string; he: string; hint: { en: string; he: string } }> = {
  jazz: { en: 'Jazz', he: 'ג׳אז', hint: { en: 'swing, standards, bebop', he: 'סווינג, סטנדרטים, ביבופ' } },
  brazil: { en: 'Brazilian', he: 'ברזילאי', hint: { en: 'bossa nova, samba, baião', he: 'בוסה נובה, סמבה, באיון' } },
  afrocuban: { en: 'Afro-Cuban', he: 'אפרו-קובני', hint: { en: 'clave, montuno, Latin jazz', he: 'קלאבה, מונטונו, ג׳אז לטיני' } },
  soul: { en: 'Soul & funk', he: 'סול ופאנק', hint: { en: 'soul-jazz, gospel, funk', he: 'סול-ג׳אז, גוספל, פאנק' } },
  neworleans: { en: 'New Orleans', he: 'ניו אורלינס', hint: { en: 'second line, stride, boogie', he: 'סקנד ליין, סטרייד, בוגי' } },
  classical: { en: 'Classical', he: 'קלאסי', hint: { en: 'repertoire, touch, reading', he: 'רפרטואר, מגע, קריאה' } },
  pop: { en: 'Pop & rock', he: 'פופ ורוק', hint: { en: 'songs, grooves, riffs', he: 'שירים, גרובים, ריפים' } },
  prog: { en: 'Prog', he: 'פרוג', hint: { en: 'odd meters, fusion', he: 'משקלים אי-זוגיים, פיוז׳ן' } },
  fingerstyle: { en: 'Fingerstyle', he: 'פינגרסטייל', hint: { en: 'Travis, classical guitar', he: 'טראוויס, גיטרה קלאסית' } },
  flamenco: { en: 'Flamenco', he: 'פלמנקו', hint: { en: 'rasgueado, compás', he: 'ראסגאדו, קומפאס' } },
  metal: { en: 'Metal', he: 'מטאל', hint: { en: 'palm mutes, gallops', he: 'השתקה בכף היד, גאלופ' } },
  country: { en: 'Country', he: 'קאנטרי', hint: { en: 'chicken picking, boom-chick', he: 'צ׳יקן פיקינג, בום-צ׳יק' } },
  reggae: { en: 'Reggae', he: 'רגאיי', hint: { en: 'skank, one drop', he: 'סקאנק, וואן דרופ' } },
};
export const styleName = (s: StyleId, lang: 'en' | 'he'): string => STYLE_TEXT[s][lang];

// ---------------------------------------------------------------- the tag on existing content

/**
 * Families that existed before the tag, by style — for the WEIGHTS only (SPEC-STYLE-FOCUS §8.3, until SPEC-TRACKS T3):
 * the old jazz core (shells, guide tones, Harris, bebop, walking…) is untagged here, so it is never weighted. It is no
 * longer core for everyone: its track (jazz) is in TRACK_OF_FAMILY below (SPEC-TRACKS §2). Jazz comping / grooves that
 * ARE style content are tagged 'jazz' (they feed the style block H like any style).
 */
export const STYLE_OF_FAMILY: Partial<Record<string, StyleId>> = {
  // piano
  'k-classic': 'classical',
  'k-organ': 'soul',
  'k-pop': 'pop',
  'k-comp': 'jazz',
  // guitar add-on families (GUITAR_DEEPENING §5)
  'g-fingerstyle': 'fingerstyle',
  'g-flamenco': 'flamenco',
  'g-prog': 'prog',
  // bass
  'b-latin': 'afrocuban',
  'b-prog': 'prog',
  'b-odd': 'prog',
  'b-poly': 'prog',
  'b-swing': 'jazz',
  // drums
  'd-latin': 'afrocuban',
  'd-funk': 'soul',
  'd-prog': 'prog',
  'd-jazz': 'jazz',
};

/** Levels of mixed families (a level's tag wins over its family's). */
export const STYLE_OF_LEVEL: Partial<Record<string, StyleId>> = {
  // piano accompaniment: the boogie left hand, the bossa / montuno level
  'accomp-5': 'neworleans',
  'accomp-6': 'brazil',
  // the bass style vocabulary (b-styles)
  'b-styles-1': 'pop',
  'b-styles-2': 'pop',
  'b-styles-3': 'soul',
  'b-styles-5': 'pop',
  'b-styles-6': 'reggae',
  'b-styles-7': 'brazil',
  'b-styles-8': 'brazil',
  'b-styles-9': 'afrocuban',
  'b-styles-10': 'soul',
  'b-styles-11': 'soul',
  'b-styles-14': 'soul',
  'b-styles-15': 'pop',
  'b-styles-16': 'soul',
  // the bass Latin family: partido alto and baião are Brazilian
  'b-latin-8': 'brazil',
  // drums Latin & Brazilian: bossa, samba, baião
  'd-latin-1': 'brazil',
  'd-latin-2': 'brazil',
  'd-latin-7': 'brazil',
  // drums: the brass-band second line's bass drum (SPEC-JAZZ-NEIGHBOURS §5)
  'd-funk-9': 'neworleans',
};

/** The guitar add-ons that are styles (the jazz add-on is the jazz core: unstyled). */
const ADDON_STYLE: Partial<Record<string, StyleId>> = { prog: 'prog', flamenco: 'flamenco', fingerstyle: 'fingerstyle' };

/**
 * The style of a technique level, or null for core content. Order: the level's own tag, the table of levels, the
 * guitar add-on / country marks, then the family's style (styleOfFamily).
 */
export function styleOfLevel(level: { id: string; style?: StyleId }, family: { id: string; styleId?: StyleId }): StyleId | null {
  if (level.style && isStyleId(level.style)) return level.style;
  const byLevel = STYLE_OF_LEVEL[level.id];
  if (byLevel) return byLevel;
  // guitar (GUITAR_DEEPENING §5): an add-on level inside a core family (prog picking, …) and the country levels
  const addOn = (level as { addOn?: string }).addOn;
  if (addOn && ADDON_STYLE[addOn]) return ADDON_STYLE[addOn]!;
  if ((level as { country?: boolean }).country) return 'country';
  return styleOfFamily(family);
}

/** The style of a whole family (null = core or mixed): the content's own tag (FamilyDef.styleId), then the table. */
export function styleOfFamily(family: { id: string; styleId?: StyleId }): StyleId | null {
  if (family.styleId && isStyleId(family.styleId)) return family.styleId;
  return STYLE_OF_FAMILY[family.id] ?? null;
}

// ---------------------------------------------------------------- the track tag (SPEC-TRACKS v0.2 §1, §2, §6; task T1)

/**
 * The jazz electives (SPEC-TRACKS §1): styles added inside the Jazz track as weights, never a track, never required.
 * soul = soul-jazz and organ comping; gospel = gospel piano; nola = New Orleans stride and boogie; blues = blues piano.
 */
export type JazzElective = (typeof TRACK_DEFS)['jazz']['electives'][number];
export const JAZZ_ELECTIVES: readonly JazzElective[] = TRACK_DEFS.jazz.electives;
/**
 * The ONE track tag of every piano drill step, library piece and standard (§6). Untagged is an error (tests/trackTags).
 * - `shared`: the shared core. Every step of an S sub-area (§2) is shared but the jazz scales (owner 2026-12-22, TRACK_OF_LEVEL). In a V sub-area, `shared` marks material that
 *   both tracks' columns of the §2 table name (plain triads and 7ths in Building, score reading in Sight-reading), so it
 *   counts for both tracks; the L0–2 pop on-ramp (§1) is shared too.
 * - `classical`, `jazz`: the material of one track (a V cell or an O sub-area).
 * - `jazz:latin`: Latin jazz (bossa, samba, Afro-Cuban), a required part of Jazz (§1, from the level of §9 Q1).
 * - `jazz:<elective>`: an elective inside Jazz.
 * T1 only tags: nothing reads the tag yet (gates, levels, weights and offers are T2 and T3).
 */
/** SPEC-COURSE-ENTRY §3.1: built from the track rows — `shared`, a track id, or `<track>:<subTag>` (`jazz:latin`). */
export type TrackTag = 'shared' | TrackId | { [T in TrackId]: `${T}:${SubTagOf<T>}` }[TrackId];
export const TRACK_TAGS: readonly TrackTag[] = ['shared', ...TRACK_IDS.flatMap((t): TrackTag[] => [t, ...(TRACK_DEFS[t] as TrackDef).subTags.map((x) => `${t}:${x}` as TrackTag)])];
export const isTrackTag = (x: unknown): x is TrackTag => typeof x === 'string' && (TRACK_TAGS as readonly string[]).includes(x);
const rowOf = (c: CourseId) => COURSE_DEFS[c];
/** The courses whose learner picks 1..N tracks with a main one (registry `pick: 'many'`). */
export const TRACK_COURSES: readonly CourseId[] = REGISTRY_COURSE_IDS.filter((c) => rowOf(c).pick === 'many' && rowOf(c).tracks.length > 0);
/** A course's tracks in the one display order ([] = none: one implicit track). */
export const courseTrackIds = (course: CourseId): readonly TrackId[] => rowOf(course).tracks;
/** A course's optional extras (weights only). */
export const courseExtraIds = (course: CourseId): readonly TrackId[] => rowOf(course).extras;
/** The track preselected on the Tracks step (null: a course without tracks). */
export const defaultTrackOf = (course: CourseId): TrackId | null => rowOf(course).defaultTracks[0] ?? null;
/** The default track of the many-track courses: the course-less fallback of the track-keyed stores (axis rows). */
export const FIRST_DEFAULT_TRACK: TrackId = TRACK_COURSES.map(defaultTrackOf).find((t): t is TrackId => !!t) ?? TRACK_IDS[0];
/** A course whose learner picks 1..N tracks (pick 'many'). */
export const hasTracks = (course: CourseId | string | null | undefined): boolean => !!course && (TRACK_COURSES as readonly string[]).includes(course);
/** A course whose learner picks exactly one of its tracks (pick 'one', at least two to pick from). */
export const pickOne = (course: CourseId | string | null | undefined): boolean => !!course && (REGISTRY_COURSE_IDS as readonly string[]).includes(course) && rowOf(course as CourseId).pick === 'one' && rowOf(course as CourseId).tracks.length > 0;
/** The track a tag belongs to (null = shared: every track): the part before `:`. */
export const trackOfTag = (t: TrackTag): TrackId | null => (t === 'shared' ? null : (t.split(':')[0] as TrackId));
/** The improvisation mode of a track (its row). */
export const trackImprov = (t: TrackId): 'improv' | 'repertoire' => (TRACK_DEFS[t] as TrackDef).improv ?? 'improv';
/** The first track whose styles hold a style (null: none). */
export const trackOfStyleId = (style: string, among: readonly TrackId[] = TRACK_IDS): TrackId | null => among.find((t) => (TRACK_DEFS[t] as TrackDef).styles.includes(style)) ?? null;

/** A style's content → its track tag. No pop track (§1): pop content is tagged one item at a time (the L0–2 on-ramp is
 *  `shared`, the rest waits for the owner's re-check, T5). */
export const TRACK_OF_STYLE: Partial<Record<StyleId, TrackTag>> = {
  classical: 'classical',
  jazz: 'jazz',
  brazil: 'jazz:latin',
  afrocuban: 'jazz:latin',
  soul: 'jazz:soul',
  neworleans: 'jazz:nola',
};

const each = (fam: string, nums: number[], tag: TrackTag): [string, TrackTag][] => nums.map((n) => [`${fam}-${n}`, tag]);

/**
 * Piano families whose track the style does not give (untagged "core" content, AUD §4 fact 1, and two that differ from
 * their style: k-gospel is the gospel elective, k-odd sits in Time · odd meters, an S sub-area). A family whose style
 * gives its track (k-classic, k-comp, k-organ, k-brazil, k-montuno, k-souljazz, k-nola) is not listed.
 */
export const TRACK_OF_FAMILY: Readonly<Record<string, TrackTag>> = {
  // S families (Technique, Touch, Time, By ear melodic / transposition) and the beginner's first steps
  'k-first': 'shared',
  scales: 'shared',
  arpeggios: 'shared',
  fingers: 'shared',
  control: 'shared',
  advanced: 'shared',
  'k-indep': 'shared',
  'k-keyx': 'shared',
  'k-modes': 'shared',
  'k-switch': 'shared',
  'k-pedal': 'shared',
  'k-rhythm': 'shared',
  // (its steps so far are odd metres as jazz comping, each tagged in TRACK_OF_LEVEL: owner 2026-12-25)
  'k-odd': 'shared',
  // call-and-response phrases over a comp: chord tones, approaches, enclosures, bebop, ii–V, altered, solo, form (PHRASE_KINDS) = jazz lines
  'k-phrase': 'jazz',
  'k-ear': 'shared',
  'k-read': 'shared',
  // Harmony · connecting is V: functional cadences are classical (§2: "a classical learner learns functional cadences
  // instead"); voice leading of triads and plain 7ths is both columns' material (jazz steps below)
  cadences: 'classical',
  'k-vl': 'shared',
  // jazz material (the former "jazz core"): Harmony V / O, Comping O, Solo V, Improvisation O; k-mmhm: the altered, lydian-
  // dominant, whole-tone and diminished scales (owner 2026-12-22)
  'k-mmhm': 'jazz',
  harris: 'jazz',
  'k-sixdim': 'jazz',
  voicings: 'jazz',
  'k-reharm': 'jazz',
  'k-theory': 'jazz',
  jazz: 'jazz',
  'k-bebop': 'jazz',
  accomp: 'jazz',
  'k-keys': 'jazz',
  'k-vocab': 'jazz',
  'k-sharm': 'jazz',
  'k-harm': 'jazz',
  'k-tune': 'jazz',
  'k-solo': 'jazz',
  'k-ctx': 'jazz',
  'k-harrisline': 'jazz',
  'k-hlfast': 'jazz',
  'k-ctone': 'jazz',
  'k-mediant': 'jazz',
  'k-rbr': 'jazz',
  'k-tpair': 'jazz',
  'k-dimcol': 'jazz',
  'k-keylick': 'jazz',
  'k-lh': 'jazz',
  'k-tex': 'jazz',
  'k-impro': 'jazz',
  'k-istage': 'jazz',
  'k-gig': 'jazz',
  'k-cadlib': 'jazz',
  // the gospel elective (its style tag, soul, says jazz:soul)
  'k-gospel': 'jazz:gospel',
};

/** Steps whose track differs from their family's (a level's own style tag, e.g. accomp-5 boogie, accomp-6 bossa, gives
 *  its track without a row here). */
export const TRACK_OF_LEVEL: Readonly<Record<string, TrackTag>> = Object.fromEntries([
  // S sub-areas inside jazz families: scales, pulse (§2: an S sub-area's material is shared)
  // Owner 2026-12-22 (piano audit #17): the jazz scales are jazz — the Barry Harris 6th-diminished and dominant-diminished
  // scales (harris-1, 25, 26 and jazz-3, 5 by their family's row; the scales-family copies below), blues, bebop, the chord
  // scales and the altered / lydian-dominant / symmetric family (k-mmhm). The sub-area itself stays shared: a pass on one
  // counts in both tracks as before (tracks.ts itemInTrack), only what is OFFERED follows the tag.
  ...each('scales', [12, 29, 30, 31, 34, 38, 39, 40], 'jazz'),
  ...each('k-modes', [3, 4], 'jazz'),
  // Owner 2026-12-25 (his answer to the shared-steps table): these steps are jazz whole — the swung time steps, the two gospel scales,
  // odd metres as comping, a line over a walking bass, the shells and tenths of the left hand, the 6th chords with their shells, the 9 and
  // 13. Every mode and the sus step (k-sharm-73) stay everyone's; the maj7, m7 and m7♭5 arpeggios are jazz (arpeggios-7 here, their forms of
  // arpeggios-12: isJazzForm; owner 2026-12-25, after a second research: ABRSM, RCM and Trinity ask only for the dominant and diminished 7th). A pass earned on one of them
  // counts as before: their sub-areas are shared at these levels. (k-vocab-1 and -10, k-sharm-65, 66, 71, 72 and 74 and voicings-3 are
  // jazz by their family's row)
  ...each('k-odd', [1, 2, 3, 4, 5, 6, 7], 'jazz'),
  ...each('arpeggios', [7], 'jazz'),
  ...each('k-indep', [13], 'jazz'),
  ...each('k-sharm', [1, 2, 3, 4, 5, 6, 45, 46], 'shared'),
  // Owner 2026-12-23: the two Level 0 cadences (I–IV–V–I, major and minor) are everyone's first connected chords; from Level 2 the
  // functional cadences stay classical (the family's row)
  ...each('cadences', [1, 11], 'shared'),
  ...each('k-gospel', [12], 'jazz'),
  // Harmony · building is S to L2 (§2): the 7th chords in root position are both tracks'; the shells ii–V–I are jazz (the family's row)
  // (owner 2026-12-25: voicings-18, rootless, is jazz too. It is Level 3, where Building is per track, so what a classical player earned
  // on it before the change is frozen: MOVED_TAGS)
  ...each('voicings', [2], 'shared'),
  // SPEC-HARMONY-ORDER §3.1: the sus step (k-sharm-73) is in it; tenths, shells, 6th chords and the 9 / 13 are jazz (owner 2026-12-25)
  ...each('k-sharm', [7, 8, 73], 'shared'),
  // Harmony · building from L3: plain triads and 7ths (major, the modes, harmonic and melodic minor) are both columns'
  // material; the Harris-scale, drop, shell, quartal, rootless and 9th steps stay jazz
  ...each('k-sharm', [9, 11, 13, 43, 44, 49, 51, 53], 'shared'),
  // Harmony · connecting: I–IV–V voiced smoothly is shared; guide tones, drop 2 and spread voicings are jazz
  ...each('voicings', [1], 'shared'),
  ...each('k-vl', [3, 6, 7], 'jazz'),
  // By ear · harmonic is V: functional progressions are classical, ii–V and blues jazz (§2)
  ...each('k-ear', [5, 6, 7, 12], 'classical'),
  ...each('k-ear', [10, 11, 13, 14, 15, 16], 'jazz'),
  // By ear · melodic from Level 4: the k-phrase lines are jazz, so the classical melodies are excerpts of library scores (content/earExcerpts.ts)
  ...each('k-ear', [30, 31, 32, 33], 'classical'),
  // Touch · balance and dynamics from L5 (owner 2026-12-22): one classical and one jazz form a level; the scale with one hand
  // shaped (control-25) and the ff / pp scale (control-24) belong to both tracks (the family's `shared`)
  ...each('control', [35, 37, 39], 'classical'),
  ...each('control', [36, 38, 40, 41, 42], 'jazz'),
  // Sight-reading from L4 is V: score reading is shared, the lead sheet is jazz
  ...each('k-read', [14], 'jazz'),
  // Solo · left hand is V: the Alberti bass is classical, and so is the classical left hand over the cadences (bass
  // figures accomp-21…29, left-hand harmony accomp-30…37: owner decision 7, 2026-12-18)
  ...each('accomp', [1, ...Array.from({ length: 17 }, (_, i) => 21 + i)], 'classical'),
  // the Latin form in the improvisation ladder (stage 5c, feel 'latin')
  ...each('k-istage', [29], 'jazz:latin'),
  // Pop (§1: not offered by default in either track, no pop track): all of it is jazz material, the on-ramp too (owner walk
  // 2026-12-19: a classical learner's Drills listed "Pop accompaniment"; k-pop-7 sits in Solo · bass, a sub-area both tracks read).
  // k-first-11 is the pop accompaniment step of the first-steps family; the steps above the on-ramp wait for the owner's
  // re-check (POP_REVIEW)
  ...each('k-first', [11], 'jazz'),
  ...each('k-pop', [1, 2, 3, 4, 5, 6, 7], 'jazz'),
  // Harmony · harmonize / reharm is V (SPEC-HARMONIZE v0.3 §7, owner 2026-12-15): k-rbr is jazz by its family row; the
  // shared base (L0–L4, with the inversions shared in v0.3) and the classical ladder are tagged by step
  ...each('k-rbr', [1, 2, 3, 4, 5, 6, 7, 10, 14, 20, 23, 44], 'shared'),
  // (k-rbr-43, the chorale, is classical too: it waits for G-R8 and has no step yet, so it gets its row when it is served)
  ...each('k-rbr', [18, 24, 27, 28, 38, 45, 46, 47, 48, 49, 50, 51], 'classical'),
  // the given form of rb-135 (k-rbr-5) is in the shared base too
  ...each('k-ctone', [1], 'shared'),
]);

/**
 * The jazz FORMS of steps whose tag is `shared` or `classical` (owner 2026-12-25: what is truly shared reaches a classical-only player, a
 * jazz exercise never does). A step holds several forms, the same skill on several scales or chords; where only some of them are
 * jazz, the step stays shared and these forms are left out of a classical-only player's plan (tracks.ts `formsInTracks`). Told by the form itself,
 * so a new step that takes one of them is covered. A step ALL of whose forms are here is not touched: its tag says where it belongs.
 * The jazz variations of a take (the swing feel, the approach licks, the altered colour of a dominant) are coach.ts `noJazz`.
 */
const JAZZ_SCALES = new Set(['blues', 'bebop', 'bebop-dom', 'six-dim', 'six-dim-m', 'dom-dim', 'dom5-dim']);
export function isJazzForm(sp: { family?: string; kind: string; option?: number; scale?: string; swing?: boolean }): boolean {
  if (sp.swing) return true;
  // the scales families: blues, bebop and the Barry Harris scales
  if (sp.kind === 'scale') return !!sp.scale && JAZZ_SCALES.has(sp.scale);
  // the bebop dominant among the piano's modes (its mode table: modeScales.ts MODES; the guitar's has another, where 7 is harmonic minor)
  if (sp.kind === 'mode') return (sp.family === 'k-modes' || sp.family === 'k-mmhm') && sp.option === 7;
  // maj7, m7 and m7♭5 arpeggios (the dominant and the diminished 7th are both tracks')
  if (sp.kind === 'arp-maj7' || sp.kind === 'arp-m7' || sp.kind === 'arp-hd7') return true;
  // the four Barry Harris diminished scales harmonized (harmLadder H_SCALES 9–12)
  if (sp.family === 'k-sharm' && sp.kind.startsWith('hl-')) return ((sp.option ?? 0) % 100) >= 9;
  // the stride left hand beside the waltz bass; a walking bass under a melody by ear; ii–Vs down by whole steps
  if (sp.kind === 'kx-stride') return true;
  if (sp.kind === 'two-part') return sp.option === 1;
  return sp.kind === 'vl-cycle' && sp.option === 2;
}

/**
 * Owner 2026-12-25: a title never names a form the player is not given. The title of a step as `formsInTracks` (tracks.ts) gives it when
 * it leaves the jazz forms out — read there only. A step whose own title names none of the forms left out has no row.
 */
export const TRIMMED_TITLES: Readonly<Record<string, { en: string; he: string }>> = {
  'scales-33': { en: '4 octaves hands together: natural and melodic minor, pentatonic', he: '4 אוקטבות בידיים יחד: מינור טבעי ומלודי, פנטטוני' },
  'arpeggios-12': { en: '3 octaves, hands together', he: '3 אוקטבות, בידיים יחד' },
  'k-sharm-2': { en: 'Note by note: harmonic and melodic minor', he: 'צליל אחר צליל: מינור הרמוני ומלודי' },
  'k-sharm-4': { en: 'Diatonic 3rds, broken: harmonic and melodic minor', he: 'טרצות דיאטוניות, שבורות: מינור הרמוני ומלודי' },
  'k-sharm-6': { en: '3rds together: harmonic and melodic minor', he: 'טרצות יחד: מינור הרמוני ומלודי' },
  'k-sharm-8': { en: 'Triads arpeggiated: harmonic and melodic minor', he: 'משולשים בארפג׳יו: מינור הרמוני ומלודי' },
  'k-keyx-4': { en: 'Bass leaps in the key: waltz I–IV–V7–I', he: 'קפיצות בס בסולם: ואלס I–IV–V7–I' },
  'k-modes-11': { en: 'Aeolian, 4 octaves hands together', he: 'אאולי, 4 אוקטבות בידיים יחד' },
};

/**
 * Pop material above the L0–2 on-ramp (§1, §8 T5): tagged by the §2 table for now (Comping and Solo · left hand are jazz),
 * each waiting for the owner's re-check — the first rungs of jazz Comping, or on-ramp material (`shared`).
 */
export const POP_REVIEW: readonly string[] = ['k-pop-3', 'k-pop-4', 'k-pop-5', 'k-pop-6', 'accomp-7', 'accomp-10'];

/**
 * THE track tag of a drill step (piano; null = untagged, an error the test catches). Order: the step's own row; the
 * step's own style when it differs from its family's (a level of a mixed family: accomp-5 boogie, accomp-6 bossa); the
 * family's row; then the style.
 */
export function trackOfLevel(level: { id: string; style?: StyleId }, family: { id: string; styleId?: StyleId }): TrackTag | null {
  const own = TRACK_OF_LEVEL[level.id];
  if (own) return own;
  const lvStyle = (level.style && isStyleId(level.style) ? level.style : null) ?? STYLE_OF_LEVEL[level.id] ?? null;
  const famStyle = styleOfFamily(family);
  if (lvStyle && lvStyle !== famStyle && TRACK_OF_STYLE[lvStyle]) return TRACK_OF_STYLE[lvStyle]!;
  const fam = TRACK_OF_FAMILY[family.id];
  if (fam) return fam;
  const st = lvStyle ?? famStyle;
  return (st && TRACK_OF_STYLE[st]) || null;
}

/** A library piece's track: its style (the classical shelves are classical; the jazz roots shelf — rags, stride — is jazz). */
export const trackOfPiece = (item: { style: StyleId }): TrackTag | null => TRACK_OF_STYLE[item.style] ?? null;

/** A standard's track (STANDARDS §12): the Latin group (bossa, Latin tunes) is Latin jazz, every other standard jazz. */
export const trackOfStandard = (e: { group: string; feel?: string }): TrackTag => (e.group === 'latin' || e.feel === 'bossa' || e.feel === 'latin' ? 'jazz:latin' : 'jazz');

/**
 * A real-music chart's track (content/realMusic.ts): the pop starter and the first folk songs (tab 1, Foundations) are the
 * L0–2 on-ramp, shared (§1); the PD songs from tab 2 on are served as jazz charts (swing, ballad), a bossa as Latin jazz.
 */
export const trackOfRealTune = (t: { group: 'pd' | 'pop'; tab: number; style: string }): TrackTag | null =>
  t.tab === 1 ? 'shared' : t.group === 'pop' ? null : t.style === 'bossa' ? 'jazz:latin' : 'jazz';

/**
 * The band that plays a style today, for Improvise's default band, the workout's improvisation share and the taster's
 * 8 bars (styleBand.ts styledBacking plays both kinds): the chart band's styles (swing / pop / rock / bossa / ballad /
 * waltz) and the band engine's Brazilian and Afro-Cuban styles (band.ts: samba, baião, cha-cha, mambo, bolero, songo,
 * 6/8) and its soul and New Orleans styles (SPEC-JAZZ-NEIGHBOURS §4–5: soul-jazz, gospel 12/8, funk-jazz, trad, the
 * second line).
 */
export const STYLE_CHART: Partial<Record<StyleId, 'swing' | 'pop' | 'rock' | 'bossa' | 'ballad' | 'waltz' | 'samba' | 'baiao' | 'chacha' | 'mambo' | 'bolero' | 'songo' | 'afro68' | 'souljazz' | 'gospel68' | 'funkjazz' | 'trad' | 'secondline'>> = {
  brazil: 'bossa',
  afrocuban: 'mambo',
  soul: 'souljazz',
  neworleans: 'trad',
  pop: 'pop',
  prog: 'rock',
  classical: 'ballad',
  metal: 'rock',
  country: 'pop',
  reggae: 'pop',
  fingerstyle: 'ballad',
  flamenco: 'waltz',
};
/**
 * Owner 2026-12-25 (as MOVED_LEVELS is for an area, areaMap.ts): the steps whose track changed where that decides what counts, with the tag
 * they had (`was`) and until when. A pass earned before the change counts in the tracks of the old tag too; a later one by the new tag only.
 */
export const MOVED_TAGS: Readonly<Record<string, { was: TrackTag; until: number }>> = {
  'voicings-18': { was: 'shared', until: Date.parse('2026-12-28T12:00:00Z') },
};

/** The band styles (band.ts BandStyle ids) of each style, for Improvise's default band and the taster's 8 bars. */
export const STYLE_BANDS: Partial<Record<StyleId, string[]>> = {
  jazz: ['swing', 'ballad', 'waltz'],
  brazil: ['bossa', 'samba', 'baiao'],
  afrocuban: ['mambo', 'chacha', 'songo', 'bolero', 'afro68', 'latin'],
  soul: ['souljazz', 'gospel68', 'funkjazz', 'funk', 'shuffle'],
  neworleans: ['trad', 'secondline', 'shuffle'],
  pop: ['pop', 'rock'],
  reggae: ['reggae'],
  metal: ['rock'],
  country: ['pop'],
};
