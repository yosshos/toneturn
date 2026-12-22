// The daily workout's Repertoire picker (docs/SPEC-WORKOUT-PICKER.md §3, §4): when the Repertoire block has nothing in
// progress, three suggestions at the learner's level from the ONE "what is still missing for the next level" engine
// (progressView `pieceShelf` → repLadder `shelfOf`, the library's own shelf). Pieces or études on a classical track,
// standards (and the jazz pieces of the jazz shelf) on a track with a tunes repertoire — read from the track record and
// the registry, never a course or track literal. No ranking, no rule, no strings of its own. Pure.

import type { CourseId } from './courses';
import { pieceShelf, repertoireArea, type PieceSub, type ProgressSources } from './progressView';
import { etudesOwnArea, pieceInstOfCourse } from './repertoireArea';
import { pieceNeedOf, type Fill, type PieceNeed, type Shelf } from './repLadder';
import { tunesTracks } from './tunes/tunesTrack';
import type { TrackId } from './styles';
import type { CharClass } from './piece/repState';

/** A tab of the picker: a piece-fed sub-area of Repertoire, or the tunes sub-area. */
export type PickSub = PieceSub | 'standards';

/** One suggestion: a library piece or étude (`libId`), or a tune (`tuneId`). */
export interface WorkoutPick {
  exId: string;
  ref: { kind: 'piece'; libId: string } | { kind: 'tune'; tuneId: string };
  tier: number;
  /** Its character class (a shelf pick's; a top-up reads the record's own). */
  cls?: CharClass;
  /** What it fills (empty: a top-up at the level, no "Fills it" line). */
  fills: Fill[];
}

export interface PickerView {
  sub: PickSub;
  tabs: PickSub[];
  /** The need line (null: nothing missing for the next level, the calm line). */
  need: PieceNeed | null;
  /** The level the shelf works toward (null: no shelf). */
  target: number | null;
  picks: WorkoutPick[];
}

export interface PickerCtx {
  course: CourseId;
  /** The progress sources (pieces, tunes, axis store, now); `track` is set per tab here. */
  src: ProgressSources;
  /** The learner's tracks for the course, lead first (empty: a course without tracks). */
  tracks: readonly TrackId[];
  /** The tab asked for (default: the sub-area that holds the level, §3.2). */
  sub?: PickSub;
  /** The library's order (style focus, the easier piece of a level, essential first). */
  order?: (exId: string) => number;
  /** The one offer gate (dailyPlan's `canOffer` for `piece:<id>`); a pick it refuses is not offered. */
  gate?: (pick: WorkoutPick) => boolean;
  /** At most this many rows (3). */
  limit?: number;
}

const tunesTrackOfCourse = (course: CourseId, track: TrackId) => tunesTracks().find((t) => t.course === course && t.track === track) ?? null;

/** The track each tab reads (the first of the learner's tracks that has it); a course without tracks reads Pieces only. */
export function pickerTracks(course: CourseId, tracks: readonly TrackId[]): Partial<Record<PickSub, TrackId | null>> {
  if (!pieceInstOfCourse(course)) return {};
  if (!tracks.length) return { pieces: null };
  const out: Partial<Record<PickSub, TrackId | null>> = {};
  for (const t of tracks) {
    if (tunesTrackOfCourse(course, t)) out.standards ??= t;
    if (etudesOwnArea(pieceInstOfCourse(course), t)) out.etudes ??= t;
  }
  // Pieces: a track whose Repertoire is not tunes first (the classical shelf), else the tunes track's own pieces shelf
  out.pieces = tracks.find((t) => !tunesTrackOfCourse(course, t)) ?? tracks[0];
  return out;
}

/** The tabs in the spec's order (Pieces, Études, Standards), only those the learner's tracks need (§2, Q1). */
export function pickerTabs(course: CourseId, tracks: readonly TrackId[]): PickSub[] {
  const tr = pickerTracks(course, tracks);
  return (['pieces', 'etudes', 'standards'] as const).filter((x) => x in tr);
}

const refOf = (sub: PickSub, exId: string): WorkoutPick['ref'] => {
  const tail = exId.replace(/^rep:/, '');
  if (sub === 'standards') return { kind: 'tune', tuneId: tail.slice(tail.indexOf(':') + 1) };
  return { kind: 'piece', libId: tail.startsWith('lib:') ? tail.slice(4) : tail };
};

/** The shelf of one tab, read for the tab's own track (the same call the library makes). */
export function pickerShelf(ctx: PickerCtx, sub: PickSub): Shelf | null {
  const tr = pickerTracks(ctx.course, ctx.tracks);
  if (!(sub in tr)) return null;
  const track = tr[sub];
  return pieceShelf(ctx.course, { ...ctx.src, ...(track ? { track } : {}) }, sub, ctx.order, undefined, ctx.limit ?? 3);
}

/** §3.2: the sub-area that holds the level — a learner whose lead track is a tunes track opens Standards; else the rule
 *  the Repertoire row's need line uses (progressView repertoireRow): Études when it holds the level (`counts`) and is the
 *  lower of the two, else Pieces (a tie goes to Pieces). */
function holdingSub(ctx: PickerCtx, tabs: PickSub[]): PickSub {
  const lead = ctx.tracks[0];
  if (lead && tabs.includes('standards') && tunesTrackOfCourse(ctx.course, lead)) return 'standards';
  if (!tabs.includes('etudes')) return tabs[0] ?? 'pieces';
  const track = pickerTracks(ctx.course, ctx.tracks).etudes;
  const subs = repertoireArea(ctx.course, { ...ctx.src, ...(track ? { track } : {}) })?.row.pieceSubs;
  const p = subs?.find((x) => x.sub === 'pieces');
  const e = subs?.find((x) => x.sub === 'etudes');
  return e && p && e.counts && (e.level ?? -1) < (p.level ?? -1) ? 'etudes' : 'pieces';
}

/** The picker (§4.1): the tab, its need, up to three picks (the shelf's, then top-ups at the level), the tab list. */
export function pickerOf(ctx: PickerCtx): PickerView {
  const tabs = pickerTabs(ctx.course, ctx.tracks);
  const sub = ctx.sub && tabs.includes(ctx.sub) ? ctx.sub : holdingSub(ctx, tabs);
  const limit = ctx.limit ?? 3;
  const shelf = pickerShelf(ctx, sub);
  if (!shelf) return { sub, tabs, need: null, target: null, picks: [] };
  const ok = (p: WorkoutPick) => !ctx.gate || ctx.gate(p);
  const picks: WorkoutPick[] = shelf.picks.map((p) => ({ exId: p.exId, ref: refOf(sub, p.exId), tier: p.tier, ...(p.cls ? { cls: p.cls } : {}), fills: p.fills })).filter(ok);
  // §3.3 fewer than three: topped up with pieces at the level (nearest the target first, then the library's order)
  if (picks.length < limit) {
    const seen = new Set(picks.map((p) => p.exId));
    const level = Math.max(0, shelf.target - (pieceNeedOf(shelf) ? 0 : 1));
    const rest = shelf.near
      .filter((x) => !seen.has(x.exId) && x.tier <= shelf.target && x.tier >= (shelf.floor ?? 0))
      .sort((a, b) => Math.abs(a.tier - level) - Math.abs(b.tier - level) || (ctx.order ? ctx.order(a.exId) - ctx.order(b.exId) : 0) || (a.exId < b.exId ? -1 : 1));
    for (const x of rest) {
      if (picks.length >= limit) break;
      const p: WorkoutPick = { exId: x.exId, ref: refOf(sub, x.exId), tier: x.tier, fills: [] };
      if (ok(p)) picks.push(p);
    }
  }
  return { sub, tabs, need: pieceNeedOf(shelf), target: shelf.target, picks: picks.slice(0, limit) };
}

/** §3.4 / Q5: the Role preselected for a tune — the Role that closes the need (a direction only the realisation Role gives:
 *  an improvised right hand or the melody), else the track's first Role. Every Role stays choosable. */
export function preselectRole(need: Pick<PieceNeed, 'kind'> | null, roles: readonly { id: string; credit?: string }[]): { role: string | null; closes: boolean } {
  const real = roles.find((r) => r.credit === 'realisation')?.id ?? null;
  if (real && need && (need.kind === 'improv' || need.kind === 'rh' || need.kind === 'melody')) return { role: real, closes: true };
  return { role: roles[0]?.id ?? null, closes: false };
}
