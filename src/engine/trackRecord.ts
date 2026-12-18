// SPEC-TRACKS (owner 2026-12-15) and SPEC-COURSE-ENTRY: the course's track record (one or two equal tracks, the extras,
// the jazz electives), the one weighting system every place reads (the track split on a course with tracks, the style
// focus's tiers on a course without), and the path's style rank. Split out of styleFocus.ts, which keeps the style focus
// itself: its model, the migration from the old settings (§6) and the taster's exposure service (§9). Pure.

import type { CourseId } from './courses';
import { courseExtraIds, courseTrackIds, defaultTrackOf, FIRST_DEFAULT_TRACK, hasTracks, TRACK_COURSES, TRACK_IDS, TRACK_OF_STYLE, trackImprov, trackOfStyleId, trackOfTag, isStyleId, stylesFor, type JazzElective, type StyleId, type TrackId, type TrackTag } from './styles';
import { COURSE_DEFS, TRACK_DEFS, type TrackDef } from './registry';
import { DEFAULT_FOCUS, drawStyle, focusOf, restFactor, seedOf, styleTier, tierShares, type FocusSettings, type StyleFocus } from './styleFocus';

// ---------------------------------------------------------------- SPEC-TRACKS (owner 2026-12-15): the piano course record (§6) and the weights (§3, T3)

export { TRACK_IDS };

export interface CourseTracks {
  /** One or more, in the learner's order (SPEC-MULTI-TRACK §2.0 rule 1, owner 2026-12-15): the first is the MAIN track,
   *  the rest are secondary in pick order. "Main" sets only the display order and which track opens the lead rotation
   *  (§3.1); the tracks stay equal in level rules, pass rules, the S cap, time and progress. Stored as
   *  `Settings.courseTracks` — never `Settings.track`, which is the intake path (Onboarding). [] = the empty record of a
   *  course without tracks (SPEC-COURSE-ENTRY §3.2: the one implicit track). */
  tracks: TrackId[];
  /** SPEC-COURSE-ENTRY §3.2: the course's optional extras that are on (weights only, never a level of their own). */
  extras?: TrackId[];
  /** The electives (§1): weights inside the track whose row lists them, never required. */
  electives: JazzElective[];
}
/** Keyed by course (SPEC-COURSE-ENTRY §3.4). */
export type CourseTracksMap = Partial<Record<CourseId, CourseTracks>>;
export interface TrackSettings extends FocusSettings {
  courseTracks?: CourseTracksMap;
}

const tdef = (t: TrackId): TrackDef => TRACK_DEFS[t] as TrackDef;
/** The elective a style is (the track rows' `electiveOfStyle`). */
const electiveOfStyle = (s: StyleId): JazzElective | undefined => {
  for (const t of TRACK_IDS) {
    const e = tdef(t).electiveOfStyle?.[s];
    if (e) return e as JazzElective;
  }
  return undefined;
};
const ALL_ELECTIVES: readonly string[] = TRACK_IDS.flatMap((t) => tdef(t).electives ?? []);
/** The tracks a course-less record may hold: the many-track courses' tracks (the piano's). */
const MANY_TRACKS: readonly TrackId[] = [...new Set(TRACK_COURSES.flatMap((c) => courseTrackIds(c)))];

/**
 * A record made valid. With a course: its tracks and extras only (each in its role, §3.1), one track on a pick-one course,
 * the row's defaults when none, and the empty record on a course without tracks. Without a course (legacy callers): the
 * many-track ids, at least one (the first default). Electives known, no repeats.
 */
export function normTracks(r: Partial<CourseTracks> | null | undefined, course?: CourseId): CourseTracks {
  const own: readonly TrackId[] = course ? courseTrackIds(course) : MANY_TRACKS;
  const ex: readonly TrackId[] = course ? courseExtraIds(course) : [];
  let tracks = [...new Set((r?.tracks ?? []).filter((t): t is TrackId => own.includes(t as TrackId)))];
  if (course && COURSE_DEFS[course].pick === 'one') tracks = tracks.slice(0, 1);
  if (!tracks.length && own.length) tracks = course ? [...COURSE_DEFS[course].defaultTracks] : [FIRST_DEFAULT_TRACK];
  const extras = [...new Set((r?.extras ?? []).filter((t): t is TrackId => ex.includes(t as TrackId)))];
  const electives = [...new Set((r?.electives ?? []).filter((e): e is JazzElective => ALL_ELECTIVES.includes(e)))];
  return { tracks, ...(extras.length ? { extras } : {}), electives };
}

/** §6 migration: the record a piano style focus maps to (its tracks: the many-track courses' by default). */
export function tracksFromFocus(f: StyleFocus, among: readonly TrackId[] = MANY_TRACKS): CourseTracks {
  const side = (s: StyleId): TrackId | null => trackOfStyleId(s, among);
  const first = side(f.main) ?? FIRST_DEFAULT_TRACK;
  const tracks: TrackId[] = [first];
  for (const s of f.also) {
    const t = side(s);
    if (t && !tracks.includes(t)) tracks.push(t);
  }
  const electives = [f.main, ...f.also].map(electiveOfStyle).filter((e): e is JazzElective => !!e);
  return normTracks({ tracks, electives });
}

/** The course record: the stored one, else the style focus's mapping (§6); a course without tracks: the empty record
 *  with its stored extras. */
export function tracksOf(s: TrackSettings, course: CourseId): CourseTracks {
  const stored = s.courseTracks?.[course];
  const own = courseTrackIds(course);
  if (!own.length) return normTracks({ tracks: [], extras: stored?.extras ?? [], electives: [] }, course);
  // §6 migration: a course with no stored record reads what its old focus maps to (the one read of the focus here)
  const old = (): StyleFocus => focusOf(s, course);
  if (stored) return normTracks(stored, course);
  if (hasTracks(course)) return normTracks(tracksFromFocus(old(), own), course);
  return normTracks({ tracks: [rowOfStyle(old().main, course)], electives: [] }, course);
}
/** The pick-one track a style maps to (the track rows' styles), else the course's default. */
export function rowOfStyle(style: StyleId, course: CourseId): TrackId {
  return trackOfStyleId(style, courseTrackIds(course)) ?? defaultTrackOf(course) ?? courseTrackIds(course)[0];
}
/** The learner's main track (the first in the record, §2.0 rule 1); undefined on a course without tracks. */
export const firstTrack = (s: TrackSettings, course: CourseId): TrackId => tracksOf(s, course).tracks[0];
export const mainTrack = firstTrack;

/** §2.9 "Main track": make a chosen track the main one; the others keep their pick order. Nothing else changes. */
export function withMainTrack(r: CourseTracks, t: TrackId): CourseTracks {
  if (!r.tracks.includes(t)) return r;
  return { ...r, tracks: [t, ...r.tracks.filter((x) => x !== t)] };
}

/** §2.9 the picker's toggle: add a track at the end (pick order) or remove one; at least one stays (the last can't go). */
export function toggleTrack(r: CourseTracks, t: TrackId, course?: CourseId): CourseTracks {
  if (r.tracks.includes(t)) return r.tracks.length > 1 ? normTracks({ ...r, tracks: r.tracks.filter((x) => x !== t) }, course) : r;
  return normTracks({ ...r, tracks: [...r.tracks, t] }, course);
}
/** The "Also" row's toggle: an extra on or off (any number, none required). */
export function toggleExtra(r: CourseTracks, t: TrackId, course: CourseId): CourseTracks {
  const on = r.extras ?? [];
  return normTracks({ ...r, extras: on.includes(t) ? on.filter((x) => x !== t) : [...on, t] }, course);
}

/** SPEC-MULTI-TRACK §4.2: the courses with tracks whose record is still read from the style focus — the map to persist
 *  once as `Settings.courseTracks`, so the record stops depending on the focus (null: nothing to write). */
export function migrateCourseTracks(s: TrackSettings, courses: readonly CourseId[]): CourseTracksMap | null {
  const add: CourseTracksMap = {};
  for (const c of courses) if (hasTracks(c) && !s.courseTracks?.[c]) add[c] = tracksOf(s, c);
  return Object.keys(add).length ? { ...(s.courseTracks ?? {}), ...add } : null;
}

// ---------------------------------------------------------------- the weights (§3 time split, §9 Q3; task T3)

/** §9 Q3 default (owner 2026-12-15): the electives take up to 20 % of the jazz-styled content. */
export const ELECTIVE_SHARE = 0.2;

/**
 * The share of the styled content each track gets (§3): every chosen track an equal part (one track: all; two: half each
 * — S content is shared and never weighted, `shared` = 1). Inside a track whose row lists electives, the chosen electives
 * share ELECTIVE_SHARE of it equally (none chosen: 0). An extra that is on draws like a chosen track's own content (the
 * largest track share: weight only, never a level). A track not chosen gets 0: its content stays open (§1, no locks).
 */
export function trackShares(r: CourseTracks): { shares: Partial<Record<TrackId, number>>; electives: Partial<Record<JazzElective, number>> } {
  const shares: Partial<Record<TrackId, number>> = {};
  const electives: Partial<Record<JazzElective, number>> = {};
  if (!r.tracks.length) return { shares, electives };
  const per = 1 / r.tracks.length;
  for (const t of r.tracks) {
    const el = r.electives.filter((e) => (tdef(t)?.electives ?? []).includes(e));
    const elShare = el.length ? per * ELECTIVE_SHARE : 0;
    shares[t] = per - elShare;
    for (const e of el) electives[e] = elShare / el.length;
  }
  const top = Math.max(...Object.values(shares).map((x) => x ?? 0));
  for (const x of r.extras ?? []) if (shares[x] === undefined) shares[x] = top;
  return { shares, electives };
}

/** The weight of a track tag's content (null = untagged / shared: 1, never weighted; the empty record: 1, one track). */
export function tagWeight(r: CourseTracks, tag: TrackTag | null): number {
  if (!tag || tag === 'shared' || !r.tracks.length) return 1;
  const sh = trackShares(r);
  const [t, sub] = tag.split(':') as [TrackId, string | undefined];
  if (sub && (tdef(t)?.electives ?? []).includes(sub)) return sh.electives[sub as JazzElective] ?? 0;
  return sh.shares[t] ?? 0;
}

/** The weight of a style's content on a course with tracks (the style's track tag). v0.3 (owner 2026-12-15): no pop
 *  track and no pop elective — pop and rock are low-level material in both tracks, so a style without a track tag (pop)
 *  draws like a chosen track's own content (the largest track share: never ahead of it in a draw, never starved); its
 *  Comping steps carry their own `jazz` tag, which decides what each track requires. */
export function trackStyleWeight(r: CourseTracks, style: StyleId | null): number {
  if (!style || !r.tracks.length) return 1;
  const tag = TRACK_OF_STYLE[style];
  if (tag) return tagWeight(r, tag);
  const sh = trackShares(r);
  return Math.max(...Object.values(sh.shares).map((x) => x ?? 0), ...Object.values(sh.electives).map((x) => x ?? 0));
}

/**
 * SPEC-WORKOUT-SUBAREA §8 (block H by track; SPEC-TRACKS §6: an elective is a track tag): a style's rank in the learner's
 * track record — 'main' for the first track itself, 'also' for a later track and a chosen elective (the plan's style
 * rungs); 'exposure' for a style inside a track the record does not name (Latin, the shared pop on-ramp: today's
 * drills draw it by the track split, SPEC-TRACKS T3, but the plan never picks it); null when the record gives it no
 * weight (open in Practice, never drawn).
 */
export type TrackRank = 'main' | 'also' | 'exposure';
export function trackRank(r: CourseTracks, style: StyleId): TrackRank | null {
  if (trackStyleWeight(r, style) <= 0) return null;
  if (style === r.tracks[0]) return 'main';
  if ((r.tracks as readonly string[]).includes(style)) return 'also';
  const e = electiveOfStyle(style);
  return e && r.electives.includes(e) ? 'also' : 'exposure';
}
/** The track record a planner reads (SPEC-WORKOUT-SUBAREA §2.1): the course's record; a course without a track table is
 *  one track, the default (Jazz) — its jazz style rungs are the plan's, its other styles today's drills' exposure (as the
 *  default learner's focus ranked them). */
export const planRecordOf = (s: TrackSettings, course: CourseId): CourseTracks => tracksOf(s, course);
/**
 * The styles the learner's track record holds, the first track first, then the chosen electives that are styles: what
 * the readers that label content by style open on (Licks, Repertoire, the groove game, the band, My styles). A course
 * without a track table reads the default record (tracksOf), as it read the default focus before.
 */
export function recordStyles(s: TrackSettings, course: CourseId): StyleId[] {
  const r = tracksOf(s, course);
  const el = TRACK_IDS.flatMap((t) => Object.entries(tdef(t).electiveOfStyle ?? {})).filter(([, e]) => r.electives.includes(e as JazzElective)).map(([st]) => st as StyleId);
  return [...(r.tracks as readonly string[] as StyleId[]).filter(isStyleId), ...el];
}
/** The improvisation share's content (SPEC-DAILY-WORKOUT §4, D2): repertoire when the record is classical only (a
 *  classical pianist, guitarist or singer), else improvisation (the jazz track, a pop row). */
export const improvModeOf = (r: CourseTracks): 'improv' | 'repertoire' => (r.tracks.length && r.tracks.every((t) => trackImprov(t) === 'repertoire') ? 'repertoire' : 'improv');
/** "Is the learner jazz?" asked of the track record (SPEC-WORKOUT-SUBAREA §8), never of a style focus. */
export const inJazz = (s: TrackSettings, course: CourseId): boolean => {
  const r = tracksOf(s, course);
  return [...r.tracks, ...(r.extras ?? [])].some((t) => tdef(t).styles.includes('jazz'));
};
/**
 * The day's style for the improvisation share (SPEC-TRACKS §3, T3): drawn over the styles a track holds by the track
 * split (trackStyleWeight: the chosen tracks equal, the chosen electives inside Jazz), seeded by the day.
 */
export function improvStyleOf(r: CourseTracks, course: CourseId, day: string): StyleId {
  const seed = seedOf(`${day}|improv|${course}`);
  if (hasTracks(course)) {
    const offered = stylesFor(course, { main: true }).filter((x) => !!TRACK_OF_STYLE[x]);
    return drawStyle(offered, (a) => trackStyleWeight(r, a), seed) ?? (r.tracks[0] as StyleId);
  }
  // a course without a track table is one track: its style leads as the default learner's focus led (60 % the track's
  // own style, the others share the rest), over every style the course offers
  const offered = stylesFor(course, { main: true });
  const main = (r.tracks.find((t) => isStyleId(t)) as StyleId | undefined) ?? DEFAULT_FOCUS.main;
  const w = offeredWeights({ styleFocus: { [course]: { main, also: [] } } }, course, offered, day);
  return drawStyle(offered, (a) => w[a] ?? 0, seed) ?? main;
}

// ---------------------------------------------------------------- THE weight of a style (§4, §9.2)

/**
 * A course without tracks weighs its styles by the style focus's tiers (the one read of the focus here): about 60 % the
 * main style, 30 % shared by the "also" styles, 10 % shared by the rest by taste (§9.2: tasted and liked x2, turned down
 * x0.4, never zero); an empty tier's share goes to the main style (tierShares). The one tier formula: `styleWeight` reads
 * the course's whole set, `offeredWeights` a place's subset, `weightedFocus` carries the focus with the weights.
 */
function focusTiers(s: FocusSettings, course: CourseId, set: StyleId[], today?: string): { f: StyleFocus; of: (x: StyleId) => number } {
  const f = focusOf(s, course);
  const sh = tierShares(f, set);
  const alsoN = Math.max(1, set.filter((x) => styleTier(f, x) === 'also').length);
  const restTot = set.filter((x) => styleTier(f, x) === 'rest').reduce((n, x) => n + restFactor(s.styleTaste, x, today), 0) || 1;
  const of = (x: StyleId): number => {
    const t = styleTier(f, x);
    return t === 'main' ? sh.main : t === 'also' ? sh.also / alsoN : (sh.rest * restFactor(s.styleTaste, x, today)) / restTot;
  };
  return { f, of };
}

/**
 * THE weight of a style in a course (every place reads this): the share of style-specific content it gets. On a course
 * with tracks the one weighting system is the track split (SPEC-TRACKS §3, T3: trackShares); on a course without, the
 * style focus's tiers. Core content (style null: the jazz core, scales ...) is not weighted: 1 (§8.3).
 */
export function styleWeight(s: FocusSettings, course: CourseId, style: StyleId | null, today?: string): number {
  if (!style) return 1;
  if (hasTracks(course)) return trackStyleWeight(tracksOf(s, course), style);
  return focusTiers(s, course, stylesFor(course), today).of(style);
}

/**
 * styleWeight over a subset of styles (only those with content in a place): an empty tier's share goes to the main
 * style (tierShares), and within each tier the styles share as styleWeight shares them.
 */
export function offeredWeights(s: FocusSettings, course: CourseId, offered: StyleId[], today?: string): Partial<Record<StyleId, number>> {
  if (hasTracks(course)) {
    const r = tracksOf(s, course);
    return Object.fromEntries(offered.map((x) => [x, trackStyleWeight(r, x)]));
  }
  const { of } = focusTiers(s, course, offered, today);
  return Object.fromEntries(offered.map((x) => [x, of(x)]));
}

/** A focus that carries THE weights (styleWeight over every style of the course): the workout's style block (H) draws by them. */
export type WeightedFocus = StyleFocus & { w?: Partial<Record<StyleId, number>>; /** SPEC-TRACKS T3: the weights alone decide
 *  every slot (the track split; no main / also / rest tiers). */ byWeight?: true };
export function weightedFocus(s: FocusSettings, course: CourseId, today?: string): WeightedFocus {
  const all = stylesFor(course);
  // a course with tracks reads the track record (its weights alone decide; the tiers are not used), never the style focus
  if (hasTracks(course)) return { main: recordStyles(s, course)[0] ?? DEFAULT_FOCUS.main, also: [], w: offeredWeights(s, course, all, today), byWeight: true };
  const t = focusTiers(s, course, all, today);
  return { ...t.f, w: Object.fromEntries(all.map((x) => [x, t.of(x)])) };
}

/** The style a place should lead with among those it has content for: the heaviest by styleWeight (main first). */
export function heaviestStyle(s: FocusSettings, course: CourseId, available: StyleId[], today?: string): StyleId | null {
  if (!available.length) return null;
  const w = offeredWeights(s, course, available, today);
  // SPEC-TRACKS (T3): equal tracks tie — the learner's first track leads (the one every screen shows until T4), its
  // core style before its sub-styles
  const first = hasTracks(course) ? tracksOf(s, course).tracks[0] : null;
  const lead = (x: StyleId): number => (!first ? 0 : x === first ? 2 : TRACK_OF_STYLE[x] && trackOfTag(TRACK_OF_STYLE[x]!) === first ? 1 : 0);
  return [...available].sort((a, b) => (w[b] ?? 0) - (w[a] ?? 0) || lead(b) - lead(a))[0];
}

/**
 * Which styled ladder levels the path may push (§4): the main style's (in style units), then the "also" styles' (later,
 * once the main style has none ready); the rest stay open in Practice and are not pushed. The jazz core is never styled.
 */
export const pathStyleRank = (f: StyleFocus, s: StyleId | null, course?: CourseId): number => {
  // SPEC-TRACKS §1, §3 (T3): on a course with tracks a chosen track's content is core in that track (0, both tracks
  // equal), a chosen jazz elective comes in style units (2), anything with no weight is not pushed (−1)
  if (course && hasTracks(course)) {
    if (s === null) return 0;
    const r = tracksFromFocus(f);
    if (trackStyleWeight(r, s) <= 0) return -1;
    const tag = TRACK_OF_STYLE[s];
    const [t, sub] = (tag ?? 'shared').split(':') as [TrackId, string | undefined];
    return sub && (tdef(t)?.electives ?? []).includes(sub) ? 2 : 0;
  }
  return s === null || s === 'jazz' ? 0 : s === f.main ? 1 : f.also.includes(s) ? 2 : -1;
};
