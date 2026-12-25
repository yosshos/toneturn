// SPEC-TRACKS v0.2 (owner 2026-12-15), tasks T2 + T3: the piano course record (one or two equal tracks, plus the jazz
// electives), which item counts in which track, and the one weighting system. Pure.
//
// API:
//   • `CourseTracks`, `tracksOf(settings, course)`: the course record. A stored record (`Settings.courseTracks`) wins;
//     until the T4 track picker writes one, it is read from the style focus (§6 migration): a classical main gives
//     ['classical'], a jazz / Latin / jazz-elective main ['jazz']; the other side present in "also" adds its track second;
//     soul and New Orleans picks are the jazz electives. `firstTrack` is the track every screen shows until T4.
//   • `itemTrackTag(exerciseId)`, `itemInTrack(exerciseId, track)`: which records and exercises a track level reads
//     (§3: the S sub-areas, the track's V cells — its own tags and `shared` — and its O sub-areas).
//   • The weights (§3 "time split", T3): `trackShares` (S shared; V and O split equally between two tracks; electives up to
//     ELECTIVE_SHARE of the jazz-styled content) and `trackStyleWeight` (the weight of a style's content on the piano).

import { catalog } from './drills/generate';
import { contentTier } from './contentTier';
import { isJazzForm, MOVED_TAGS, TRIMMED_TITLES, TRACK_COURSES, TRACK_OF_FAMILY, TRACK_OF_STYLE, styleOfFamily, styleOfLevel, trackOfLevel, trackOfTag, type StyleId, type TrackId, type TrackTag } from './styles';
import { areaInTrack, scopeOf, STEP_SUB, subInTrack, subOf, SUB_SCOPE, type SubId } from './subAreas';
import { tracksOf, type TrackSettings } from './trackRecord';

// the course record and the weights live in trackRecord.ts, re-exported here
/** The learner's tracks the progress stores carry (the course with tracks — today the piano only, TRACK_COURSES), main
 *  first. Data-driven, so the app shell holds no course literal for it. */
export const shownTracks = (s: TrackSettings): TrackId[] | undefined => (TRACK_COURSES.length ? tracksOf(s, TRACK_COURSES[0]).tracks : undefined);
export { TRACK_COURSES, hasTracks } from './styles';
export { ELECTIVE_SHARE, TRACK_IDS, firstTrack, mainTrack, migrateCourseTracks, normTracks, toggleTrack, withMainTrack, tagWeight, trackShares, trackStyleWeight, tracksFromFocus, tracksOf, type CourseTracks, type CourseTracksMap, type TrackSettings } from './trackRecord';

// ---------------------------------------------------------------- which item counts in which track (§3)

let STEP_TAG: Map<string, TrackTag> | null = null;
/** The track tag of a piano drill step (styles.ts trackOfLevel over the catalogue; undefined = not a piano step). */
export function stepTrackTag(levelId: string): TrackTag | undefined {
  if (!STEP_TAG) {
    STEP_TAG = new Map();
    for (const f of catalog()) for (const l of f.levels) {
      const t = trackOfLevel(l, f);
      if (t) STEP_TAG.set(l.id, t);
    }
  }
  return STEP_TAG.get(levelId);
}
/**
 * Is the step the core of its track, not one of its side styles: a sub-tag (`jazz:latin`, `jazz:soul`…), or a style that is no
 * track's own (pop, reggae: jazz material only as the on-ramp)? Four Latin montuno takes had set a jazz player's Comping at
 * Level 8, with no swing comping asked (owner 2026-12-24): a side style never sets a level alone in the level test.
 */
export function trackCore(levelId: string): boolean {
  if (stepTrackTag(levelId)?.includes(':')) return false;
  if (!STEP_STYLE) {
    STEP_STYLE = new Map();
    for (const f of catalog()) for (const l of f.levels) STEP_STYLE.set(l.id, styleOfLevel(l, f));
  }
  const st = STEP_STYLE.get(levelId);
  return !st || TRACK_OF_STYLE[st] !== undefined;
}
let STEP_STYLE: Map<string, StyleId | null> | null = null;
/** Which side style stands in first where the core has no exercise (owner 2026-12-25: pop before Latin): 0 pop, 1 the others, 2 Latin. */
export const sideRank = (levelId: string): number => {
  const sub = stepTrackTag(levelId)?.split(':')[1];
  return sub === undefined ? 0 : sub === 'latin' ? 2 : 1;
};
const familyTag = (fam: string): TrackTag | null => {
  const f = catalog().find((x) => x.id === fam);
  if (!f) return null;
  const st = styleOfFamily(f);
  return TRACK_OF_FAMILY[fam] ?? (st ? TRACK_OF_STYLE[st] ?? null : null);
};

const RUNG = /#r(\d+)$/;
const PREFIXES = ['read:', 'ear:'];

/**
 * The tag an exercise or pass record counts under, and the level its scope is read at. `cell:` records (a Touch or Time
 * measure of a combination take) are shared (§2: Touch's measures are S; the Time cells are measures, not material);
 * `blk:` records (unseen improvisation blocks) are Improvisation, O-jazz; an `xfer:` record takes its family's tag. `at`: when a pass was
 * earned; one from before its step changed track keeps the tag it had then (styles.ts MOVED_TAGS).
 */
export function itemTrackTag(exerciseId: string, at?: number): { tag: TrackTag; sub: SubId | undefined; level: number } | null {
  if (exerciseId.startsWith('cell:')) return { tag: 'shared', sub: undefined, level: 0 };
  if (exerciseId.startsWith('blk:')) return { tag: 'jazz', sub: 'lines', level: 0 };
  if (exerciseId.startsWith('xfer:')) {
    const [fam, tier] = exerciseId.slice(5).split(':');
    const tag = familyTag(fam);
    return tag ? { tag, sub: subOf(exerciseId), level: Number(tier) || 0 } : null;
  }
  let id = exerciseId;
  for (const p of PREFIXES) if (id.startsWith(p)) id = id.slice(p.length);
  const rung = RUNG.exec(id);
  const base = rung ? id.slice(0, rung.index) : id;
  const moved = MOVED_TAGS[base];
  const tag = moved && at !== undefined && at < moved.until ? moved.was : stepTrackTag(base);
  if (!tag) return null;
  return { tag, sub: subOf(base), level: rung ? Number(rung[1]) : (contentTier(base) ?? 0) };
}

/**
 * Does an exercise (or a pass record of it) count in a track's level? S sub-areas: always. O: only in its own track.
 * V: an item of the track's tags or `shared`. (A jazz scale is tagged jazz but sits in an S sub-area: a pass on it still
 * counts in both tracks — owner 2026-12-22, nobody loses a pass; what is offered follows the tag, `stepInTracks`.) Anything that is not a tagged piano item (other instruments, pieces, unknown
 * ids) counts as today. `at`: a pass record's time (itemTrackTag); an exercise, as supply, has none.
 */
export function itemInTrack(exerciseId: string, track: TrackId, at?: number): boolean {
  const it = itemTrackTag(exerciseId, at);
  if (!it) return true;
  if (it.sub) {
    const kind = scopeOf(it.sub, it.level);
    if (kind === 'S') return true;
    if (kind === 'O') return SUB_SCOPE[it.sub].track === track;
  }
  const t = trackOfTag(it.tag);
  return t === null || t === track;
}

/**
 * SPEC-TRACKS §2 (T2) the one track rule of a piece, for every list and level that splits pieces by track. Owner 2026-12-20:
 * the jazz track's Repertoire is STANDARDS ONLY — a standard (src 'std') counts in Jazz; every notated piece counts in
 * Classical: the classical library, its études, the written-out rags and stride of the jazz-roots shelf (notated piano
 * repertoire, on the RCM/ABRSM piano lists) and an own piece. No track (a course without tracks): every piece.
 */
export function pieceInTrack(x: { src?: string; period?: string | null }, track: TrackId | null | undefined): boolean {
  if (!track) return true;
  return x.src === 'std' ? track === 'jazz' : track === 'classical';
}

/**
 * Is an exercise offered to a track, as the supply a level is read against? As `itemInTrack`, but in an S sub-area a step
 * whose tag, its own row's or its family's, names the other track (Touch · balance and dynamics from Level 5 hold one classical and one jazz form a
 * level) is not: a classical learner is never asked for a step no list shows him. Its passes still count for everyone
 * (`itemInTrack`).
 */
export function offeredInTrack(exerciseId: string, track: TrackId): boolean {
  if (!itemInTrack(exerciseId, track)) return false;
  const it = itemTrackTag(exerciseId);
  const t = it ? trackOfTag(it.tag) : null;
  return t === null || t === track;
}

/** The track a V or O item belongs to (null: it counts for both — an S item or a `shared` one). The key session opens a
 *  V item at its own track's sub-area level (subGate.ts gateOf), the offer gate reads its track's area (offer/gate.ts). */
export function itemTrack(exerciseId: string): TrackId | null {
  const it = itemTrackTag(exerciseId);
  if (!it || !it.sub) return it ? trackOfTag(it.tag) : null;
  const kind = scopeOf(it.sub, it.level);
  if (kind === 'S') return null;
  if (kind === 'O') return SUB_SCOPE[it.sub].track ?? null;
  return trackOfTag(it.tag);
}

// ---------------------------------------------------------------- the Drills track filter (SPEC-ETUDES §8.2)

/** The Drills chip row: All · Classical · Jazz · Shared. */
export type TrackFilter = 'all' | 'classical' | 'jazz' | 'shared';
export const TRACK_FILTERS: readonly TrackFilter[] = ['all', 'classical', 'jazz', 'shared'];
/** The track a step's tag names (null: shared; 'pop' tags name no piano track: under "All" only). */
const tagTrack = (levelId: string): TrackId | null | undefined => {
  const tag = stepTrackTag(levelId);
  return tag === undefined ? undefined : trackOfTag(tag);
};
/** SPEC-ETUDES §8.2 the one filter, by the step's tag (`trackOfTag(stepTrackTag(id))`, never the learner's level):
 *  Classical = classical or shared, Jazz = jazz (with Latin and the electives) or shared, Shared = shared only, All =
 *  everything. A step with no tag shows under All only. It narrows what is offered; it never locks anything. */
export function trackFilterOf(levelId: string, f: TrackFilter): boolean {
  if (f === 'all') return true;
  const t = tagTrack(levelId);
  if (t === undefined) return false;
  if (f === 'shared') return t === null;
  return t === null || t === f;
}
/** The learner's own tracks as the one rule for what is shown (owner 2026-12-19): a step tagged with a track the learner
 *  did not pick (a classical-only learner's stride steps) is not listed; a shared or untagged step always is. The same tag
 *  read as `trackFilterOf`, over the learner's record instead of a chip. No tracks recorded = everything. `kept`: the
 *  steps a list keeps whatever their tag, because the learner passed them (practice/keptSteps.ts). */
export function stepInTracks(levelId: string, tracks: readonly TrackId[] | undefined, kept?: ReadonlySet<string>): boolean {
  if (!tracks?.length || kept?.has(levelId)) return true;
  const t = tagTrack(levelId);
  return t === undefined || t === null || tracks.includes(t);
}
type Formed = { specs?: readonly Parameters<typeof isJazzForm>[0][] };
/** Is a form of a step (one of its specs) left out for these tracks: a jazz form, for a classical-only player (styles.ts `isJazzForm`)? `all`: the
 *  step's forms; a step with no other form is whole, its tag alone decides. */
export const formOutOfTracks = (sp: Parameters<typeof isJazzForm>[0], all: readonly Parameters<typeof isJazzForm>[0][], tracks: readonly TrackId[] | undefined): boolean =>
  !!tracks?.length && tracks.every((t) => t === 'classical') && isJazzForm(sp) && !all.every(isJazzForm);
const TRIMMED = new WeakMap<object, object>();
/** A step as the learner's tracks see it: without the forms that are another track's, under the title of what is left (styles.ts
 *  TRIMMED_TITLES; the step itself when nothing goes). One object a step. */
export function formsInTracks<L extends object>(level: L, tracks: readonly TrackId[] | undefined): L {
  const specs = (level as Formed).specs;
  if (!specs?.some((sp) => formOutOfTracks(sp, specs, tracks))) return level;
  let t = TRIMMED.get(level);
  const title = TRIMMED_TITLES[(level as { id?: string }).id ?? ''];
  if (!t) TRIMMED.set(level, (t = { ...level, specs: specs.filter((sp) => !formOutOfTracks(sp, specs, tracks)), ...(title && 'title' in level ? { title } : {}) }));
  return t as L;
}
/** A family's steps in the learner's tracks, each with the forms that are theirs (a family with none left is not listed by its callers). */
export function levelsInTracks<L extends { id: string }>(levels: readonly L[], tracks: readonly TrackId[] | undefined, kept?: ReadonlySet<string>): L[] {
  return tracks?.length ? levels.filter((l) => stepInTracks(l.id, tracks, kept)).map((l) => formsInTracks(l, tracks)) : [...levels];
}
/** The one track a single-track learner follows (the track the course's own text, games and lists lean on); null = none
 *  recorded or two or more (the course's default preset). */
export const soleTrack = (tracks: readonly TrackId[] | undefined): TrackId | null => (tracks?.length === 1 ? tracks[0] : null);
/** The sub-area as the learner's tracks see it (SPEC-TRACKS §3): an O sub-area of a track the learner did not pick is not
 *  theirs (Comping and Improvisation for a classical-only learner, the Études parts for a jazz-only one). No tracks
 *  recorded = every sub-area. The sub-area counterpart of `stepInTracks`: one rule, every list asks it. */
export const subInTracks = (sub: SubId, tracks: readonly TrackId[] | undefined): boolean => !tracks?.length || tracks.some((t) => subInTrack(sub, t));
/** The area counterpart (an area counts if one of the learner's tracks counts it, subAreas.ts areaInTrack). */
export const areaInTracks = (area: string, tracks: readonly TrackId[] | undefined): boolean => !tracks?.length || tracks.some((t) => areaInTrack(area, t));
let SUB_STEPS: Map<string, string[]> | null = null;
/** Does the sub-area have anything to practise for the learner's tracks? A sub-area made of drill steps none of which is
 *  tagged for the learner's tracks (Chord melody, for a classical-only learner) has nothing: no list names it. A sub-area
 *  with no drill step at all (pieces, standards, memory: other content) is not judged here. */
export function subHasStepsIn(sub: SubId, tracks: readonly TrackId[] | undefined): boolean {
  if (!tracks?.length) return true;
  if (!SUB_STEPS) {
    SUB_STEPS = new Map();
    for (const [id, s] of Object.entries(STEP_SUB)) (SUB_STEPS.get(s) ?? SUB_STEPS.set(s, []).get(s)!).push(id);
  }
  const ids = SUB_STEPS.get(sub);
  return !ids?.length || ids.some((id) => stepInTracks(id, tracks));
}
/** A step's track mark in Drills (§8.2 item 4): 'classical' or 'jazz' for a track-specific step, null for a shared one. */
export function stepTrackMark(levelId: string): 'classical' | 'jazz' | null {
  const t = tagTrack(levelId);
  return t === 'classical' || t === 'jazz' ? t : null;
}
