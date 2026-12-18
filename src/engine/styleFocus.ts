// SPEC-STYLE-FOCUS (owner 2026-11-22): one setting per course instead of six — a main style and up to two more — and
// every style open from the first day. Focus changes the WEIGHT, never the access. Pure: the model, the migration from
// the old settings (§6), the one weight function every place reads (styleWeight), the day's picks (workout style block,
// improvisation), the path's style units, and the exposure service (§9: the taster, its rotation, the quarterly
// guarantee, the 6-month look, the >20 % trigger).

import type { CourseId } from './courses';
import { courseExtraIds, courseTrackIds, defaultTrackOf, FIRST_DEFAULT_TRACK, GUITAR_ADDON_STYLES, hasTracks, MAIN_STYLES, STYLE_COURSES, TRACK_COURSES, TRACK_IDS, TRACK_OF_STYLE, trackImprov, trackOfStyleId, trackOfTag, isStyleId, stylesFor, type JazzElective, type StyleId, type TrackId, type TrackTag } from './styles';
import { COURSE_DEFS, TRACK_DEFS, type TrackDef } from './registry';
import { courseIdAlternation } from './registry/owner';
/** focus:<course>:<styles>: every course (§2.2.2). */
const FOCUS_REF_RE = new RegExp(`^focus:(${courseIdAlternation()}):([a-z+]+)$`);

export interface StyleFocus {
  main: StyleId;
  /** Up to 2 (§8.2). */
  also: StyleId[];
}
export type StyleFocusMap = Partial<Record<CourseId, StyleFocus>>;

export const MAX_ALSO = 2;
export const MAX_PICKS = 1 + MAX_ALSO;
/** The app is jazz first (§3): jazz is pre-selected as the main style. */
export const DEFAULT_FOCUS: StyleFocus = { main: 'jazz', also: [] };

/** The settings this module reads (a Settings subset, so the engine and tests need no storage import). */
export interface FocusSettings {
  styleFocus?: StyleFocusMap;
  /** Old (read-only for one version, §6). */
  jazzFocus?: CourseId[];
  drills?: { emphasis?: 'both' | 'classical' | 'jazz'; guitarAddOns?: string[]; bassTrack?: 'jazz' | 'prog' | 'both' } | null;
  styleTaste?: StyleTaste;
}

const canMain = (course: CourseId, s: StyleId) => MAIN_STYLES.includes(s) && STYLE_COURSES[s].includes(course);
const canHave = (course: CourseId, s: StyleId) => STYLE_COURSES[s].includes(course);

/** A focus made valid for a course: a main style the course offers, ≤ 2 others, no repeats. */
export function normFocus(course: CourseId, f: Partial<StyleFocus> | null | undefined): StyleFocus {
  const main = f?.main && isStyleId(f.main) && canMain(course, f.main) ? f.main : DEFAULT_FOCUS.main;
  const also = [...new Set((f?.also ?? []).filter((s) => isStyleId(s) && s !== main && canHave(course, s)))].slice(0, MAX_ALSO);
  return { main, also };
}

/** The picks in order (first = main). */
export const picksOf = (f: StyleFocus): StyleId[] => [f.main, ...f.also];

/** Chips → focus: the first pick that can be a main style is the main, the rest (≤ 2) "also". */
export function focusFromPicks(course: CourseId, picks: StyleId[]): StyleFocus {
  const ps = [...new Set(picks.filter((s) => isStyleId(s) && canHave(course, s)))];
  const main = ps.find((s) => canMain(course, s)) ?? DEFAULT_FOCUS.main;
  return normFocus(course, { main, also: ps.filter((s) => s !== main) });
}

/**
 * One tap on a chip: off → on (when fewer than 3 are picked), on → off. The first pick stays the main; removing the
 * main promotes the next. The last pick can't be removed (there is always a main style).
 */
export function togglePick(course: CourseId, f: StyleFocus, s: StyleId): StyleFocus {
  const ps = picksOf(f);
  if (ps.includes(s)) {
    if (ps.length === 1) return f;
    return focusFromPicks(course, ps.filter((x) => x !== s));
  }
  if (ps.length >= MAX_PICKS) return f;
  return focusFromPicks(course, [...ps, s]);
}

// ---------------------------------------------------------------- the migration (§6)

/** The focus the six old settings imply for a course, or null when they say nothing. */
export function legacyFocus(s: FocusSettings, course: CourseId): StyleFocus | null {
  const d = s.drills ?? {};
  if (course === 'keys' && d.emphasis === 'classical') return normFocus(course, { main: 'classical', also: ['jazz'] });
  if (course === 'keys' && d.emphasis === 'both') return normFocus(course, { main: 'jazz', also: ['classical'] });
  if (course === 'bass' && d.bassTrack === 'prog') return normFocus(course, { main: 'prog', also: ['jazz'] });
  if (course === 'guitar' && d.guitarAddOns?.length) {
    const map: Record<string, StyleId> = { flamenco: 'flamenco', fingerstyle: 'fingerstyle', prog: 'prog' };
    const also = d.guitarAddOns.map((a) => map[a]).filter((x): x is StyleId => !!x);
    return normFocus(course, { main: 'jazz', also });
  }
  if (s.jazzFocus?.includes(course)) return { main: 'jazz', also: [] };
  if (course === 'keys' && d.emphasis === 'jazz') return { main: 'jazz', also: [] };
  return null;
}

/** §6 migration (read-only): did the old settings choose jazz on the instrument — the piano emphasis, the guitar's jazz
 *  add-on, the bass's jazz track? (jazzFold.jazzStartWhy's 'instrument': where a player starts in jazz harmony.) */
export function legacyJazzInstrument(s: FocusSettings, course: CourseId): boolean {
  const d = s.drills ?? {};
  return (course === 'keys' && d.emphasis === 'jazz') || (course === 'guitar' && !!d.guitarAddOns?.includes('jazz')) || (course === 'bass' && d.bassTrack === 'jazz');
}

/** The focus of a course: the stored one, else what the old settings imply, else jazz. */
export function focusOf(s: FocusSettings, course: CourseId): StyleFocus {
  const f = s.styleFocus?.[course];
  if (f) return normFocus(course, f);
  return legacyFocus(s, course) ?? DEFAULT_FOCUS;
}

/** The courses whose focus the old settings imply but which have no stored focus yet: the map to persist once. */
export function migrateStyleFocus(s: FocusSettings, courses: CourseId[]): StyleFocusMap | null {
  const add: StyleFocusMap = {};
  for (const c of courses) if (!s.styleFocus?.[c]) {
    const f = legacyFocus(s, c);
    if (f) add[c] = f;
  }
  return Object.keys(add).length ? { ...(s.styleFocus ?? {}), ...add } : null;
}

/** Set one course's focus. */
export const withFocus = (s: FocusSettings, course: CourseId, f: StyleFocus): StyleFocusMap => ({ ...(s.styleFocus ?? {}), [course]: normFocus(course, f) });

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
    const el = r.electives.filter((e) => (tdef(t).electives ?? []).includes(e));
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

// ---------------------------------------------------------------- the weights (§4)

export type StyleTier = 'main' | 'also' | 'rest';
/** §4: about 60 % from the main style, 30 % from the "also" styles, 10 % from the rest (exposure, never zero). */
export const STYLE_SHARES: Record<StyleTier, number> = { main: 0.6, also: 0.3, rest: 0.1 };

export const styleTier = (f: StyleFocus, s: StyleId): StyleTier => (s === f.main ? 'main' : f.also.includes(s) ? 'also' : 'rest');

/**
 * The shares of the three tiers for the styles present (e.g. only those with content): an empty tier's share goes to
 * the main style; the rest keeps its 10 % whenever any rest style is present (§9: never zero).
 */
export function tierShares(f: StyleFocus, present: StyleId[]): Record<StyleTier, number> {
  const has = { main: present.includes(f.main), also: f.also.some((s) => present.includes(s)), rest: present.some((s) => styleTier(f, s) === 'rest') };
  const out = { main: has.main ? STYLE_SHARES.main : 0, also: has.also ? STYLE_SHARES.also : 0, rest: has.rest ? STYLE_SHARES.rest : 0 };
  const sum = out.main + out.also + out.rest;
  if (!sum) return { main: 0, also: 0, rest: 0 };
  // whatever an empty tier leaves goes to main (or to also when main is empty), never taking the rest's 10 % away
  const spare = 1 - sum;
  if (has.main) out.main += spare;
  else if (has.also) out.also += spare;
  else out.rest = 1;
  return out;
}

/** §9.2: a style tasted and liked (not turned down) carries more of the exposure; a turned-down one less (never zero). */
const restFactor = (taste: StyleTaste | undefined, s: StyleId, today?: string): number => {
  const e = taste?.by?.[s];
  if (!e) return 1;
  if (e.answer === 'never' && (!today || !e.declinedUntil || e.declinedUntil > today)) return 0.4;
  if (e.tasted && e.answer !== 'never') return 2;
  return 1;
};

/**
 * THE weight of a style in a course (every place reads this): the share of style-specific content it gets — main ~0.6,
 * the "also" styles share ~0.3, the rest share ~0.1 (never zero). Core content (style null: the jazz core, scales …) is
 * not weighted: 1 (§8.3).
 */
export function styleWeight(s: FocusSettings, course: CourseId, style: StyleId | null, today?: string): number {
  if (!style) return 1;
  // SPEC-TRACKS §3 (T3): on a course with tracks the one weighting system is the track split (trackShares)
  if (hasTracks(course)) return trackStyleWeight(tracksOf(s, course), style);
  const f = focusOf(s, course);
  const all = stylesFor(course);
  const sh = tierShares(f, all);
  const tier = styleTier(f, style);
  if (tier === 'main') return sh.main;
  if (tier === 'also') return sh.also / Math.max(1, f.also.length);
  const rest = all.filter((x) => styleTier(f, x) === 'rest');
  const tot = rest.reduce((n, x) => n + restFactor(s.styleTaste, x, today), 0) || 1;
  return (sh.rest * restFactor(s.styleTaste, style, today)) / tot;
}

/** A stable number in [0, 1) from a string (the day plus a salt): the day's picks are deterministic. */
export function seedOf(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Draw a style from weighted candidates with a seed in [0, 1). */
export function drawStyle(cands: StyleId[], weight: (s: StyleId) => number, seed: number): StyleId | null {
  const ws = cands.map((s) => Math.max(0, weight(s)));
  const tot = ws.reduce((a, b) => a + b, 0);
  if (!tot) return cands[0] ?? null;
  let x = seed * tot;
  for (let i = 0; i < cands.length; i++) {
    x -= ws[i];
    if (x < 0) return cands[i];
  }
  return cands[cands.length - 1] ?? null;
}

/**
 * How many of `n` style-block slots go to each tier today: the expected counts are n × the shares; the fractions are
 * rounded by the day's seed, so over the weeks every tier gets its share — the rest's 10 % included (never zero).
 */
export function allocateSlots(n: number, shares: Record<StyleTier, number>, seed: number): Record<StyleTier, number> {
  // systematic sampling: the cumulative expected counts, shifted by the seed — each tier gets n × share on average
  // (unbiased, so the rest's 10 % is never starved) and the counts always add up to n.
  const tiers: StyleTier[] = ['main', 'also', 'rest'];
  const sum = tiers.reduce((a, t) => a + Math.max(0, shares[t]), 0) || 1;
  const out = { main: 0, also: 0, rest: 0 };
  const u = Math.min(0.999999, Math.max(0, seed));
  let cum = 0;
  let prev = 0;
  for (const t of tiers) {
    cum += (n * Math.max(0, shares[t])) / sum;
    const c = Math.floor(cum + u + 1e-9);
    out[t] = c - prev;
    prev = c;
  }
  if (prev < n) out[tiers.filter((k) => shares[k] > 0).sort((a, b) => shares[b] - shares[a])[0] ?? 'main'] += n - prev;
  return out;
}

/**
 * styleWeight over a subset of styles (only those with content in a place): an empty tier's share goes to the main
 * style (tierShares), and within each tier the styles share as styleWeight shares them — "also" evenly, the rest by
 * taste (§9.2: tasted and liked ×2, turned down ×0.4, never zero).
 */
export function offeredWeights(s: FocusSettings, course: CourseId, offered: StyleId[], today?: string): Partial<Record<StyleId, number>> {
  if (hasTracks(course)) {
    const r = tracksOf(s, course);
    return Object.fromEntries(offered.map((x) => [x, trackStyleWeight(r, x)]));
  }
  const f = focusOf(s, course);
  const sh = tierShares(f, offered);
  const out: Partial<Record<StyleId, number>> = {};
  const also = offered.filter((x) => styleTier(f, x) === 'also');
  const rest = offered.filter((x) => styleTier(f, x) === 'rest');
  const restTot = rest.reduce((n, x) => n + restFactor(s.styleTaste, x, today), 0) || 1;
  for (const x of offered) {
    const t = styleTier(f, x);
    out[x] = t === 'main' ? sh.main : t === 'also' ? sh.also / Math.max(1, also.length) : (sh.rest * restFactor(s.styleTaste, x, today)) / restTot;
  }
  return out;
}

/** A focus that carries THE weights (styleWeight over every style of the course): the workout's style block (H) draws by them. */
export type WeightedFocus = StyleFocus & { w?: Partial<Record<StyleId, number>>; /** SPEC-TRACKS T3: the weights alone decide
 *  every slot (the track split; no main / also / rest tiers). */ byWeight?: true };
export function weightedFocus(s: FocusSettings, course: CourseId, today?: string): WeightedFocus {
  const f = focusOf(s, course);
  return { ...f, w: Object.fromEntries(stylesFor(course).map((x) => [x, styleWeight(s, course, x, today)])), ...(hasTracks(course) ? { byWeight: true as const } : {}) };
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

// ---------------------------------------------------------------- the path (§4: style units)

/** The main style's units come every 3rd unit: two core units, then a style unit (§4 "every 2–3 core units"). */
export const STYLE_UNIT_EVERY = 3;
export const isStyleUnit = (n: number, every = STYLE_UNIT_EVERY): boolean => n > 0 && n % every === 0;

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

// ---------------------------------------------------------------- exposure (§9)

export interface StyleTasteEntry {
  /** Last taste (YYYY-MM-DD). */
  tasted?: string;
  /** The answer to "add it?" last time. */
  answer?: 'add' | 'later' | 'never';
  /** "Don't offer this style": until this day. */
  declinedUntil?: string;
}
export interface StyleTaste {
  /** The first day the service ran (the quarter is counted from it for styles never tasted). */
  since?: string;
  /** Last taster card shown (YYYY-MM-DD). */
  lastOffer?: string;
  /** Last time the add question was asked (≤ 1 every two weeks). */
  lastAsk?: string;
  by?: Partial<Record<StyleId, StyleTasteEntry>>;
  /** The 6-month look at the preferences: last shown. */
  prefsSeen?: string;
  /** The >20 % trigger: last asked per style (once a month at most). */
  heavyAsked?: Partial<Record<StyleId, string>>;
  /** The taste in progress (its parts done), so leaving for a part and coming back resumes it (never-lose-progress). */
  cur?: { style: StyleId; course: CourseId; started: string; done: string[] };
  /** §9.2 (phase 8): the weekly coach suggested this style (with a data reason) and the player asked to see it — the
   *  taster card offers it on Today within the week, ahead of the two-week rhythm. */
  coach?: { style: StyleId; course: CourseId; day: string };
}

export const TASTER_EVERY_DAYS = 14;
export const QUARTER_DAYS = 91;
export const DECLINE_DAYS = 182;
export const PREFS_EVERY_DAYS = 182;
export const HEAVY_SHARE = 0.2;
export const HEAVY_WINDOW_DAYS = 30;

const dayNum = (d: string) => Math.floor(Date.parse(`${d}T12:00:00Z`) / 86400000);
export const daysBetween = (a: string, b: string) => dayNum(b) - dayNum(a);
export const addDays = (d: string, n: number) => new Date((dayNum(d) + n) * 86400000 + 43200000).toISOString().slice(0, 10);

/** §9.3: the recommended neighbours of each main style, most relevant first. */
export const RELEVANCE: Record<StyleId, StyleId[]> = {
  jazz: ['soul', 'afrocuban', 'brazil', 'neworleans', 'classical', 'pop'],
  brazil: ['jazz', 'afrocuban', 'soul', 'classical', 'neworleans', 'pop'],
  afrocuban: ['jazz', 'brazil', 'soul', 'neworleans', 'classical', 'pop'],
  soul: ['jazz', 'afrocuban', 'neworleans', 'brazil', 'pop', 'classical'],
  neworleans: ['jazz', 'soul', 'afrocuban', 'brazil', 'classical', 'pop'],
  classical: ['jazz', 'brazil', 'soul', 'afrocuban', 'neworleans', 'pop'],
  pop: ['soul', 'jazz', 'brazil', 'afrocuban', 'neworleans', 'classical'],
  prog: ['jazz', 'afrocuban', 'soul', 'brazil', 'pop', 'neworleans'],
  fingerstyle: ['jazz', 'brazil', 'classical'],
  flamenco: ['afrocuban', 'brazil', 'jazz'],
  metal: ['prog', 'soul', 'jazz'],
  country: ['soul', 'jazz', 'pop'],
  reggae: ['soul', 'afrocuban', 'jazz'],
};

/** §9.2: the player's weak area, from the ratings (null when nothing stands out). */
export type WeakArea = 'timing' | 'voicings' | 'melody' | null;
export const WEAK_STYLES: Record<Exclude<WeakArea, null>, StyleId[]> = { timing: ['afrocuban', 'soul'], voicings: ['soul'], melody: ['brazil'] };
export function weakAreaOf(r: Partial<Record<string, { r: number; n?: number } | undefined>>): WeakArea {
  const avg = (ks: string[]) => {
    const xs = ks.map((k) => r[k]).filter((x): x is { r: number; n?: number } => !!x && (x.n ?? 1) > 0).map((x) => x.r);
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  };
  const areas: [Exclude<WeakArea, null>, number | null][] = [['timing', avg(['rhythm', 'timing'])], ['voicings', avg(['chords'])], ['melody', avg(['degrees', 'dictation', 'sequences'])]];
  const known = areas.filter((a): a is [Exclude<WeakArea, null>, number] => a[1] !== null);
  if (known.length < 2) return null;
  known.sort((a, b) => a[1] - b[1]);
  return known[1][1] - known[0][1] >= 50 ? known[0][0] : null;
}

/** §9.3: the one sentence over a taste — what this player gains from the style, relative to their main style. */
const GAIN: Partial<Record<StyleId, Partial<Record<StyleId, { en: string; he: string }>>>> = {
  jazz: {
    soul: { en: 'From gospel and soul: the IV–I motion, moving inner voices and the blues feel — straight into your ballads.', he: 'מגוספל וסול: המעבר מ־IV ל־I, קולות פנימיים שזזים ותחושת הבלוז — ישר לבלדות שלכם.' },
    afrocuban: { en: 'From Afro-Cuban: the clave and syncopation, and the montuno as rhythmic comping.', he: 'מהאפרו-קובני: הקלאבה והסינקופה, והמונטונו כליווי ריתמי.' },
    brazil: { en: 'From Brazil: bossa harmony and comping, and long lines over moving harmony.', he: 'מברזיל: ההרמוניה והליווי של הבוסה, וקווים ארוכים מעל הרמוניה שזזה.' },
    neworleans: { en: 'From New Orleans: stride and the roots of jazz piano, the 2-feel and the second line.', he: 'מניו אורלינס: סטרייד ושורשי פסנתר הג׳אז, התחושה בשתיים והסקנד ליין.' },
    classical: { en: 'From classical: voice leading, touch and dynamics, and reading.', he: 'מהקלאסי: הובלת קולות, מגע ודינמיקה, וקריאה.' },
  },
  brazil: { jazz: { en: 'From jazz: the ii–V–I, guide tones and improvising over changes.', he: 'מהג׳אז: ii–V–I, צלילים מנחים ואלתור על מהלכים.' } },
  afrocuban: { jazz: { en: 'From jazz: the ii–V–I, guide tones and improvising over changes.', he: 'מהג׳אז: ii–V–I, צלילים מנחים ואלתור על מהלכים.' } },
  soul: {
    jazz: { en: 'From jazz: richer harmony for your grooves.', he: 'מהג׳אז: הרמוניה עשירה יותר לגרובים שלכם.' },
    afrocuban: { en: 'From Afro-Cuban: syncopation and groove.', he: 'מהאפרו-קובני: סינקופה וגרוב.' },
  },
  classical: {
    jazz: { en: 'From jazz: improvising, and comping from chord symbols.', he: 'מהג׳אז: אלתור, וליווי מסימני אקורדים.' },
    brazil: { en: 'From Brazil: rhythmic freedom and comping from chord symbols.', he: 'מברזיל: חופש ריתמי וליווי מסימני אקורדים.' },
  },
  pop: {
    soul: { en: 'From soul: a richer groove.', he: 'מהסול: גרוב עשיר יותר.' },
    jazz: { en: 'From jazz: 7th chords and voicings, and a first step into improvising.', he: 'מהג׳אז: ספטאקורדים וקולות, וצעד ראשון לאלתור.' },
    brazil: { en: 'From Brazil: a richer groove and new chord colours.', he: 'מברזיל: גרוב עשיר יותר וצבעי אקורדים חדשים.' },
  },
};
export function tasterSentence(main: StyleId, style: StyleId): { en: string; he: string } {
  return GAIN[main]?.[style] ?? GAIN.jazz?.[style] ?? { en: 'A new groove and new language, close to what you already play.', he: 'גרוב חדש ושפה חדשה, קרובים למה שאתם כבר מנגנים.' };
}

/** Styles a player didn't choose in a course (main styles the course offers; the guitar add-ons too on the guitar). */
export function unchosen(s: FocusSettings, course: CourseId): StyleId[] {
  const f = focusOf(s, course);
  const pool = course === 'guitar' ? [...stylesFor(course, { main: true }), ...GUITAR_ADDON_STYLES] : stylesFor(course, { main: true });
  return pool.filter((x) => !picksOf(f).includes(x));
}

/** Days since a style was last tasted (never: since the service started). */
const sinceTaste = (t: StyleTaste | undefined, s: StyleId, today: string): number => {
  const d = t?.by?.[s]?.tasted ?? t?.since;
  return d ? daysBetween(d, today) : QUARTER_DAYS;
};

/** A style the add question may not be asked about now ("don't offer" for 6 months). */
export const declined = (t: StyleTaste | undefined, s: StyleId, today: string): boolean => {
  const u = t?.by?.[s]?.declinedUntil;
  return !!u && u > today;
};

/**
 * §9.2: the rotation's order over the unchosen styles — overdue for the quarter first (the guarantee), then relevance
 * to the main style, the player's weak area, and the longest since a taste.
 */
export function tasterRotation(s: FocusSettings, course: CourseId, today: string, weak: WeakArea = null): StyleId[] {
  const f = focusOf(s, course);
  const t = s.styleTaste;
  const rel = RELEVANCE[f.main] ?? RELEVANCE.jazz;
  const weakFor = weak ? WEAK_STYLES[weak] : [];
  const cands = unchosen(s, course);
  // a rotation: a style tasted within the current round waits for the others (a round = one taste per style)
  const round = Math.max(TASTER_EVERY_DAYS, (cands.length - 1) * TASTER_EVERY_DAYS);
  const score = (x: StyleId) => {
    const since = sinceTaste(t, x, today);
    const overdue = since >= QUARTER_DAYS ? 1 : 0;
    const recent = t?.by?.[x]?.tasted && since < round ? 1 : 0;
    const r = rel.indexOf(x);
    return overdue * 1000 - recent * 500 + (r < 0 ? 0 : (rel.length - r) * 10) + (weakFor.includes(x) ? 25 : 0) + Math.min(since, 365) / 40;
  };
  return cands.sort((a, b) => score(b) - score(a));
}

export interface TasterOffer {
  style: StyleId;
  /** The one sentence (§9.3). */
  gain: { en: string; he: string };
  /** The add question may be asked (not turned down, ≤ 1 every two weeks). */
  ask: boolean;
}

/**
 * §9.1: the taster card for today, or null. About once every two weeks (sooner when a style is overdue for its quarter);
 * a style turned down is not offered as a card for 6 months (its taste in the workout's 10 % goes on).
 */
export function tasterFor(s: FocusSettings, course: CourseId, today: string, weak: WeakArea = null): TasterOffer | null {
  const t = s.styleTaste;
  const last = t?.lastOffer;
  const order = tasterRotation(s, course, today, weak).filter((x) => !declined(t, x, today));
  if (!order.length) return null;
  // the weekly coach's suggestion the player asked to see (phase 8): offered within its week, once (until tasted)
  const c = t?.coach;
  if (c && c.course === course && order.includes(c.style) && daysBetween(c.day, today) < 7 && !(t?.by?.[c.style]?.tasted && t.by[c.style]!.tasted! >= c.day)) {
    const ask = !t?.lastAsk || daysBetween(t.lastAsk, today) >= TASTER_EVERY_DAYS;
    return { style: c.style, gain: tasterSentence(focusOf(s, course).main, c.style), ask };
  }
  const since = last ? daysBetween(last, today) : TASTER_EVERY_DAYS;
  const overdue = sinceTaste(t, order[0], today) >= QUARTER_DAYS;
  if (since < TASTER_EVERY_DAYS && !(overdue && since >= 7)) return null;
  const style = order[0];
  const ask = !t?.lastAsk || daysBetween(t.lastAsk, today) >= TASTER_EVERY_DAYS;
  return { style, gain: tasterSentence(focusOf(s, course).main, style), ask };
}

/** The card was shown (counts for the two-week rhythm even when not played). */
export const offerShown = (t: StyleTaste | undefined, today: string): StyleTaste => ({ since: t?.since ?? today, ...t, lastOffer: today, coach: undefined });

/** The taste was played (the quarter's clock for that style restarts). */
export function tasted(t: StyleTaste | undefined, style: StyleId, today: string): StyleTaste {
  const by = { ...(t?.by ?? {}) };
  by[style] = { ...(by[style] ?? {}), tasted: today };
  return { since: t?.since ?? today, ...t, lastOffer: today, by, coach: undefined };
}

/** The answer to "add it to your styles?": add / not now / don't offer for 6 months. */
export function answerTaste(t: StyleTaste | undefined, style: StyleId, answer: 'add' | 'later' | 'never', today: string): StyleTaste {
  const by = { ...(t?.by ?? {}) };
  by[style] = { ...(by[style] ?? {}), answer, ...(answer === 'never' ? { declinedUntil: addDays(today, DECLINE_DAYS) } : { declinedUntil: undefined }) };
  return { since: t?.since ?? today, ...t, lastAsk: today, by };
}

/** "Add" with 3 picks already: the player chooses one to swap out (null = no swap needed). */
export function addStyle(course: CourseId, f: StyleFocus, style: StyleId, swapOut?: StyleId): StyleFocus | null {
  const ps = picksOf(f);
  if (ps.includes(style)) return f;
  if (ps.length < MAX_PICKS) return focusFromPicks(course, [...ps, style]);
  if (!swapOut || !ps.includes(swapOut)) return null;
  return focusFromPicks(course, ps.map((x) => (x === swapOut ? style : x)));
}

// ---- time per style (§9.4)

/** A day's minutes in a style (improvisation and repertoire time, and the tastes). */
export interface StyleMinutes {
  d: string;
  c: CourseId;
  s: StyleId;
  m: number;
  /** Where the time went. */
  w?: 'improv' | 'rep' | 'taste';
}
/** Add minutes to the log (kept for 200 days). */
export function logStyleMinutes(log: StyleMinutes[] | undefined, e: StyleMinutes): StyleMinutes[] {
  const keepFrom = addDays(e.d, -200);
  const out = (log ?? []).filter((x) => x.d >= keepFrom);
  const hit = out.find((x) => x.d === e.d && x.c === e.c && x.s === e.s && (x.w ?? '') === (e.w ?? ''));
  if (hit) hit.m = Math.round((hit.m + e.m) * 10) / 10;
  else out.push({ ...e, m: Math.round(e.m * 10) / 10 });
  return out;
}
/** Minutes per style in a course since a day. */
export function minutesByStyle(log: StyleMinutes[] | undefined, course: CourseId, from: string, where?: ('improv' | 'rep' | 'taste')[]): Partial<Record<StyleId, number>> {
  const out: Partial<Record<StyleId, number>> = {};
  for (const x of log ?? []) if (x.c === course && x.d >= from && (!where || where.includes(x.w ?? 'improv'))) out[x.s] = (out[x.s] ?? 0) + x.m;
  return out;
}

/** §9.4: the 6-month look — due when 6 months passed since it was last shown (or since the service started). */
export function prefsDue(t: StyleTaste | undefined, today: string): boolean {
  const ref = t?.prefsSeen ?? t?.since;
  return !!ref && daysBetween(ref, today) >= PREFS_EVERY_DAYS;
}

/**
 * §9.4: a style outside the focus with more than 20 % of the improvisation or repertoire time over the last month gets
 * "add it to your styles?" right away (once a month at most per style; never one turned down).
 */
export function heavyStyle(s: FocusSettings & { styleMinutes?: StyleMinutes[] }, course: CourseId, today: string): StyleId | null {
  const by = minutesByStyle(s.styleMinutes, course, addDays(today, -HEAVY_WINDOW_DAYS), ['improv', 'rep']);
  const tot = Object.values(by).reduce((a, b) => a + (b ?? 0), 0);
  if (tot < 30) return null;
  const f = focusOf(s, course);
  const t = s.styleTaste;
  const cands = (Object.entries(by) as [StyleId, number][])
    .filter(([x, m]) => !picksOf(f).includes(x) && canHave(course, x) && m / tot > HEAVY_SHARE && !declined(t, x, today))
    .filter(([x]) => !t?.heavyAsked?.[x] || daysBetween(t.heavyAsked[x]!, today) >= HEAVY_WINDOW_DAYS)
    .sort((a, b) => b[1] - a[1]);
  return cands[0]?.[0] ?? null;
}
export const heavyAsked = (t: StyleTaste | undefined, style: StyleId, today: string): StyleTaste => ({ since: t?.since ?? today, ...t, heavyAsked: { ...(t?.heavyAsked ?? {}), [style]: today } });

/** Teacher's suggestion (§3): "focus: Latin jazz" travels as an assignment ref; the student approves. */
export const FOCUS_REF_PREFIX = 'focus:';
export const focusRef = (course: CourseId, f: StyleFocus): string => `${FOCUS_REF_PREFIX}${course}:${picksOf(f).join('+')}`;
export function parseFocusRef(ref: string | null | undefined): { course: CourseId; focus: StyleFocus } | null {
  const m = FOCUS_REF_RE.exec(ref ?? '');
  if (!m) return null;
  const course = m[1] as CourseId;
  const picks = m[2].split('+').filter(isStyleId);
  if (!picks.length) return null;
  return { course, focus: focusFromPicks(course, picks) };
}
