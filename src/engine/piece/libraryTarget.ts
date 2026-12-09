// A library piece's target tempo (owner 2026-12-09: Behr "In May" got ♩60, "too low for this piece"). Pure.
//
// Where a target comes from, in order:
//   1. the record's own tempo (LibraryItem.tempo: a marking read from the edition, e.g. the engraved excerpts, Hanon ♩108);
//   2. the score's metronome marking — except ♩60 in a file converted from a Mutopia LilyPond source: LilyPond writes
//      ♩60 to its MIDI when the source has no \tempo (its documented default), and the converter (scripts/mutopia/build.py)
//      copied the MIDI's first tempo into the MusicXML. That 60 is no marking, and 57 library files carry it;
//   3. no marking: DERIVED, not sourced — from the passage's common note value and the piece's level. Teaching practice
//      (unverified, from memory) plays a first-year piece moving in quarters at an andante–moderato quarter of about
//      ♩90–100, i.e. about 1.6 notes a second, and each level up a little faster; so the target is the tempo at which the
//      piece's common note value (tempoRule passageNoteValue) moves at 1.6 × 1.25^level notes a second, kept between
//      ♩60 and ♩160. ("In May", level 0, in quarters: ♩96.) Replace with a sourced marking whenever one is found.

import { passageNoteValue } from '../drills/tempoRule';
import type { Piece } from './score';

/** LilyPond's MIDI tempo when the source gives none (quarter = 60). */
export const LILYPOND_DEFAULT_QPM = 60;
/** Notes a second at level 0, and the growth a level (derived, see above). */
export const DERIVED_NPS_L0 = 1.6;
export const DERIVED_NPS_STEP = 1.25;

export interface TargetItem {
  tempo?: number;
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

/** A library piece's target (♩): the record's tempo, else a real marking, else the derived one. */
export function libraryTarget(item: TargetItem, piece: Pick<Piece, 'tempo' | 'notes'>): number {
  if (item.tempo) return Math.round(item.tempo);
  if (piece.tempo && !isDefaultTempo(item, piece)) return Math.round(piece.tempo);
  return derivedTarget(piece, item.level);
}
