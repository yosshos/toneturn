// A library piece's target tempo (owner 2026-12-09: Behr "In May" got ♩60, "too low for this piece"). Pure.
//
// Where a target comes from, in order:
//   1. the record's own tempo (LibraryItem.tempo: a marking read from the edition, e.g. the engraved excerpts);
//   1b. the edition's printed tempo WORDS (LibraryItem.tempoMark, the jazz roots shelf: Joplin prints no metronome mark,
//      only "Not fast", "Slow March Tempo" …). MARK_TEMPO turns the words into a tempo: the ♩ at which a piece whose
//      common note value is `at` is usually played under those words (ragtime performance practice, from memory,
//      UNVERIFIED: a hint like the derived target), scaled to the piece's own common note value. The Mutopia files'
//      MIDI tempos (♩72, ♩100, ♩150 …) were set by their typesetters, not printed in the edition, so the words win;
//   2. the score's metronome marking — except ♩60 in a file converted from a Mutopia LilyPond source: LilyPond writes
//      ♩60 to its MIDI when the source has no \tempo (its documented default), and the converter (scripts/mutopia/build.py)
//      copied the MIDI's first tempo into the MusicXML. That 60 is no marking, and 57 library files carry it;
//   3. no marking: DERIVED, not sourced — from the passage's common note value and the piece's level. Teaching practice
//      (unverified, from memory) plays a first-year piece moving in quarters at an andante–moderato quarter of about
//      ♩90–100, i.e. about 1.6 notes a second, and each level up a little faster; so the target is the tempo at which the
//      piece's common note value (tempoRule passageNoteValue) moves at 1.6 × 1.25^level notes a second, kept between
//      ♩60 and ♩160. ("In May", level 0, in quarters: ♩96.) Replace with a sourced marking whenever one is found.

import { passageNoteValue } from '../tempo/step';
import type { Piece } from './score';
import { retarget, type PlanState } from './coach';

/** LilyPond's MIDI tempo when the source gives none (quarter = 60). */
export const LILYPOND_DEFAULT_QPM = 60;
/** Notes a second at level 0, and the growth a level (derived, see above). */
export const DERIVED_NPS_L0 = 1.6;
export const DERIVED_NPS_STEP = 1.25;

export interface TargetItem {
  tempo?: number;
  tempoMark?: string;
  level?: number;
  sourceEdition?: string;
}

/** True when the score's tempo is a converter default, not a marking. */
export const isDefaultTempo = (item: TargetItem, piece: Pick<Piece, 'tempo'>): boolean =>
  !item.tempo && piece.tempo === LILYPOND_DEFAULT_QPM && /mutopia/i.test(item.sourceEdition ?? '');

/** The derived target (no marking): the common note value at the level's note rate, ♩60–160. */
export function derivedTarget(piece: Pick<Piece, 'notes'>, level: number | undefined): number {
  const v = passageNoteValue(piece.notes.map((n) => n.start));
  const nps = DERIVED_NPS_L0 * DERIVED_NPS_STEP ** Math.max(0, Math.min(8, level ?? 0));
  return Math.max(60, Math.min(160, Math.round(nps * 60 * v)));
}

/** Printed tempo words → (♩, the common note value it is meant for, in quarters). Lower-case, without the final dot. */
export const MARK_TEMPO: Readonly<Record<string, { qpm: number; at: number }>> = {
  // 2/4 rags moving in sixteenths (Joplin's own warning: "It is never right to play Ragtime fast")
  'very slow march time': { qpm: 66, at: 0.25 },
  'slow march tempo': { qpm: 76, at: 0.25 },
  'not fast': { qpm: 84, at: 0.25 },
  'not too fast': { qpm: 88, at: 0.25 },
  'tempo di rag': { qpm: 84, at: 0.25 },
  'allegretto ma non troppo': { qpm: 88, at: 0.25 },
  allegretto: { qpm: 96, at: 0.25 },
  'tempo di marcia': { qpm: 92, at: 0.25 },
  // a ragtime concert waltz moving in eighths (Bethena)
  'a concert waltz': { qpm: 126, at: 0.5 },
  // a 4/4 novelty piece moving in eighths (Confrey, Dizzy Fingers, 1923): a learning target below the ♩220+ of
  // performances (from memory, unverified, a hint like the rest)
  presto: { qpm: 184, at: 0.5 },
  // Harlem stride in cut time moving in eighths (Johnson's Carolina Shout; his own recordings run near half = 100+,
  // so ♩168 is a study target below them)
  'allegro moderato': { qpm: 168, at: 0.5 },
};

/** The target the printed words give (♩), or null when the words are not in MARK_TEMPO. */
export function markTarget(mark: string | undefined, piece: Pick<Piece, 'notes'>): number | null {
  const m = mark ? MARK_TEMPO[mark.trim().toLowerCase().replace(/\.$/, '')] : undefined;
  if (!m) return null;
  const v = passageNoteValue(piece.notes.map((n) => n.start));
  return Math.max(40, Math.min(200, Math.round((m.qpm * v) / m.at)));
}

/** A library piece's target (♩): the record's tempo, else the printed words, else a real marking, else the derived one. */
export function libraryTarget(item: TargetItem, piece: Pick<Piece, 'tempo' | 'notes'>): number {
  if (item.tempo) return Math.round(item.tempo);
  const byMark = markTarget(item.tempoMark, piece);
  if (byMark) return byMark;
  if (piece.tempo && !isDefaultTempo(item, piece)) return Math.round(piece.tempo);
  return derivedTarget(piece, item.level);
}

/**
 * Owner 2026-12-22 (Clementi op. 36 no. 1 i: the library target became ♩120, his stored plan still said ♩156): a stored
 * LIBRARY piece's plan on the library's current target, on read — the one path every surface reads through
 * (storage/pieceStore.ts loadPieces): the piece screen, the lists, the repertoire credit, a synced copy. coach.ts retarget
 * moves the plan (its logged runs are re-read against the new target; a learned plan stays learned). A piece with no
 * library record here, an upload and a teacher's assigned section (the teacher's target) are left as they are; no learner
 * control sets a library piece's target by hand. Same plan object when nothing moves. Pure.
 */
export function onLibraryTarget(sp: { plan: PlanState; piece: Pick<Piece, 'tempo' | 'notes'>; libId?: string; assigned?: unknown }, item: TargetItem | undefined): PlanState {
  // (a stored row with no notes, e.g. an old test fixture: nothing to derive a target from)
  if (!sp.libId || sp.assigned || !item || !Array.isArray(sp.piece?.notes)) return sp.plan;
  return retarget(sp.plan, libraryTarget(item, sp.piece));
}
