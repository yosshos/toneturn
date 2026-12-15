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

import type { CourseId } from './courses';
import { catalog } from './drills/generate';
import { contentTier } from './contentTier';
import { focusOf, type FocusSettings, type StyleFocus } from './styleFocus';
import { JAZZ_ELECTIVES, TRACK_OF_FAMILY, TRACK_OF_STYLE, styleOfFamily, trackOfLevel, trackOfTag, type JazzElective, type StyleId, type TrackId, type TrackTag } from './styles';
import { scopeOf, subOf, SUB_SCOPE, DEFAULT_TRACK, type PianoSubId } from './subAreas';

// ---------------------------------------------------------------- the course record (§6)

/** The courses with tracks (§7: each other course gets its own table, approved before it is built). */
export const TRACK_COURSES: readonly CourseId[] = ['keys'];
export const hasTracks = (course: CourseId | string | null | undefined): boolean => !!course && (TRACK_COURSES as readonly string[]).includes(course);
export const TRACK_IDS: readonly TrackId[] = ['classical', 'jazz'];

export interface CourseTracks {
  /** One or two, in the learner's order (the first is shown until T4). Both are equal (§1): no main track. */
  tracks: TrackId[];
  /** The jazz electives (§1): weights inside Jazz, never required. */
  electives: JazzElective[];
}
export type CourseTracksMap = Partial<Record<CourseId, CourseTracks>>;
export interface TrackSettings extends FocusSettings {
  courseTracks?: CourseTracksMap;
}

const JAZZ_SIDE: readonly StyleId[] = ['jazz', 'brazil', 'afrocuban', 'soul', 'neworleans'];
const ELECTIVE_OF_STYLE: Partial<Record<StyleId, JazzElective>> = { soul: 'soul', neworleans: 'nola' };

/** A record made valid: known tracks, no repeats, at least one (the default jazz); electives known, no repeats. */
export function normTracks(r: Partial<CourseTracks> | null | undefined): CourseTracks {
  const tracks = [...new Set((r?.tracks ?? []).filter((t): t is TrackId => (TRACK_IDS as readonly string[]).includes(t)))];
  const electives = [...new Set((r?.electives ?? []).filter((e): e is JazzElective => (JAZZ_ELECTIVES as readonly string[]).includes(e)))];
  return { tracks: tracks.length ? tracks : [DEFAULT_TRACK], electives };
}

/** §6 migration: the record a piano style focus maps to. */
export function tracksFromFocus(f: StyleFocus): CourseTracks {
  const side = (s: StyleId): TrackId | null => (s === 'classical' ? 'classical' : JAZZ_SIDE.includes(s) ? 'jazz' : null);
  const first = side(f.main) ?? DEFAULT_TRACK;
  const tracks: TrackId[] = [first];
  for (const s of f.also) {
    const t = side(s);
    if (t && !tracks.includes(t)) tracks.push(t);
  }
  const electives = [f.main, ...f.also].map((s) => ELECTIVE_OF_STYLE[s]).filter((e): e is JazzElective => !!e);
  return normTracks({ tracks, electives });
}

/** The course record: the stored one, else the style focus's mapping (§6). Courses without tracks get the default. */
export function tracksOf(s: TrackSettings, course: CourseId): CourseTracks {
  const stored = s.courseTracks?.[course];
  if (stored) return normTracks(stored);
  if (!hasTracks(course)) return normTracks(null);
  return tracksFromFocus(focusOf(s, course));
}
/** The track every screen shows until T4 (the learner's first). */
export const firstTrack = (s: TrackSettings, course: CourseId): TrackId => tracksOf(s, course).tracks[0];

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
 * `blk:` records (unseen improvisation blocks) are Improvisation, O-jazz; an `xfer:` record takes its family's tag.
 */
export function itemTrackTag(exerciseId: string): { tag: TrackTag; sub: PianoSubId | undefined; level: number } | null {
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
  const tag = stepTrackTag(base);
  if (!tag) return null;
  return { tag, sub: subOf(base), level: rung ? Number(rung[1]) : (contentTier(base) ?? 0) };
}

/**
 * Does an exercise (or a pass record of it) count in a track's level? S sub-areas: always. O: only in its own track.
 * V: an item of the track's tags or `shared`. Anything that is not a tagged piano item (other instruments, pieces, unknown
 * ids) counts as today.
 */
export function itemInTrack(exerciseId: string, track: TrackId): boolean {
  const it = itemTrackTag(exerciseId);
  if (!it) return true;
  if (it.sub) {
    const kind = scopeOf(it.sub, it.level);
    if (kind === 'S') return true;
    if (kind === 'O') return SUB_SCOPE[it.sub].track === track;
  }
  const t = trackOfTag(it.tag);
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

// ---------------------------------------------------------------- the weights (§3 time split, §9 Q3; task T3)

/** §9 Q3 default (owner 2026-12-15): the electives take up to 20 % of the jazz-styled content. */
export const ELECTIVE_SHARE = 0.2;

/**
 * The share of the styled content each track tag gets on the piano (§3): every chosen track an equal part (one track:
 * all; two: half each — S content is shared and never weighted, `shared` = 1). Inside Jazz the chosen electives share
 * ELECTIVE_SHARE equally (none chosen: 0) and the rest is jazz (Latin jazz is a required part of Jazz, so it is jazz
 * content). A track not chosen gets 0: its content stays open (§1, no locks) and the taster brings it (§5).
 */
export function trackShares(r: CourseTracks): { classical: number; jazz: number; electives: Partial<Record<JazzElective, number>> } {
  const per = 1 / r.tracks.length;
  const jazzPart = r.tracks.includes('jazz') ? per : 0;
  const el = r.tracks.includes('jazz') ? r.electives : [];
  const elShare = el.length ? jazzPart * ELECTIVE_SHARE : 0;
  return {
    classical: r.tracks.includes('classical') ? per : 0,
    jazz: jazzPart - elShare,
    electives: Object.fromEntries(el.map((e) => [e, elShare / el.length])),
  };
}

/** The weight of a track tag's content (null = untagged / shared: 1, never weighted). */
export function tagWeight(r: CourseTracks, tag: TrackTag | null): number {
  if (!tag || tag === 'shared') return 1;
  const sh = trackShares(r);
  if (tag === 'classical') return sh.classical;
  if (tag === 'jazz' || tag === 'jazz:latin') return sh.jazz;
  return sh.electives[tag.slice(5) as JazzElective] ?? 0;
}

/** The weight of a style's content on a course with tracks (the style's track tag; pop and other untracked styles are
 *  the shared on-ramp: 1). */
export const trackStyleWeight = (r: CourseTracks, style: StyleId | null): number => tagWeight(r, style ? (TRACK_OF_STYLE[style] ?? null) : null);
