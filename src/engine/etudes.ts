// Repertoire · Études on the piano's classical track (docs/SPEC-ETUDES.md v0.5 §14, owner decisions 2026-12-18 and
// 2026-12-19): a sub-area of Repertoire beside Pieces. Pure tables over the library; its records and rank are the one
// engine's (repertoireArea.etudeAreaInputs → progressView.etudesCores → axisRankStageA with the `parts` condition).
//
//   • The variety rule, the Repertoire way (owner 2026-12-19): Levels 0–2 ask one learned étude per level; from Level 3
//     two per level, of contrasting kind — one 'fingers' étude and one 'figures' étude (RCM: one étude at Levels 1–2, two
//     technically contrasting from Level 3). Credited at tier ≥ t, a clean run at target like a piece, no round.
//   • The kind is the étude's library `part` (hand-checked by the content pass; schema.ts requires it on every piano
//     étude). It is an internal tag for the contrast check only: it is never a sub-area, a row or a level of its own.
//   • The choice floor: ≥ ETUDE_CHOICE_MIN classical-track études for each kind a level asks (any kind at Levels 0–2).
//     Owner round 2 (2026-12-18, Q-D rejected): the area counts toward the course level only when EVERY level 0–8 holds
//     the floor (`etudesComplete`); until then it is shown, its progress counts, and its row says which level is being filled.

import type { EtudePart, LibraryItem } from './library/schema';
import { fullPieceOf, libraryFor, libraryItem } from '../content/classicalLibrary';
import { labelOf } from '../content/library/pieceLabels';
import { PIECE_FACTS } from '../content/library/pieceFacts';
import { DELTA } from './piece/repState';
import { PARTS_ANY } from './axisRank';

export type { EtudePart };
export const ETUDE_PARTS: readonly EtudePart[] = ['fingers', 'figures'];

/** The kind words of the contrast check ("one more étude of finger work"). Lower case: they sit inside a sentence. */
export const ETUDE_PART_NAME: Record<EtudePart, { en: string; he: string }> = {
  fingers: { en: 'finger work', he: 'עבודת אצבעות' },
  figures: { en: 'chords and moving between hands', he: 'אקורדים ומעבר בין הידיים' },
};

/** The kind of a library item (a piano étude only; null for a piece, a guitar étude or an étude with no family). */
export function etudePartOf(it: Pick<LibraryItem, 'type' | 'part' | 'etudeFamily'> | undefined): EtudePart | null {
  // a piano étude carries its keys technique family (schema.ts etudeFamilyOf: none for a guitar étude, §12.2 item 7)
  if (!it || it.type !== 'etude' || !it.etudeFamily) return null;
  return it.part === 'fingers' || it.part === 'figures' ? it.part : null;
}
/** §12.2 item 7: the piece instruments whose library études form Repertoire · Études (the piano; guitar once its études reach
 *  the floor). */
export const ETUDE_INSTRUMENTS: ReadonlySet<string> = new Set(['piano']);
/** The listed library record of an id (an engraved excerpt reads as its full piece: one record per music, §12.3 15 c). */
export const listedEtudeId = (libId: string): string => fullPieceOf(libId) ?? libId;
/** The kind of a stored library piece (by its library id), or null when it is not a piano étude. */
export const etudePartOfLib = (libId: string | undefined | null): EtudePart | null => (libId ? etudePartOf(libraryItem(listedEtudeId(libId)) ?? libraryItem(libId)) : null);
/** A stored library piece is a piano étude (Repertoire · Études', never a piece on the classical track). */
export const isEtudeLib = (libId: string | undefined | null): boolean => etudePartOfLib(libId) !== null;

/** The piano's études, as listed (the area's list, the floor). */
export const pianoEtudes = (): LibraryItem[] => libraryFor('piano').filter((x) => etudePartOf(x) !== null);

/** The first level that asks two études of contrasting kind (RCM "two technically contrasting etudes" from Level 3). */
export const ETUDE_CONTRAST_FROM = 3;
/** The requirement token "an étude of any kind" (axisRank partsMissing reads it). */
export const ANY_PART = PARTS_ANY;
/** What level t asks: one étude of any kind below ETUDE_CONTRAST_FROM, then one of each kind. */
export function etudeNeedAt(t: number): string[] {
  return t < ETUDE_CONTRAST_FROM ? [ANY_PART] : [...ETUDE_PARTS];
}

/** §3.3 the choice floor per required kind per level [J, owner-accepted]. */
export const ETUDE_CHOICE_MIN = 3;
/** §3.1 a counting étude is real music: at least this many bars and notes [guess]. */
export const ETUDE_MIN_BARS = 16;
export const ETUDE_MIN_NOTES = 150;

const clampTier = (x: number) => Math.max(0, Math.min(8, Math.round(x)));
/** An étude's tier in the area (its label: checked, else the hint less δ; the same rule as repertoireArea's libTier). */
export function etudeTier(it: Pick<LibraryItem, 'id' | 'level' | 'levelSource'>): number {
  const l = labelOf(it);
  return clampTier(l.level - (l.verified ? 0 : DELTA));
}
/** §3.1 "real": long enough to count (the bar count from the piece facts; unknown = not judged here). */
export const etudeLongEnough = (id: string): boolean => (PIECE_FACTS[id]?.b ?? ETUDE_MIN_BARS) >= ETUDE_MIN_BARS;

/** §3.3 the floor counts: per tier 0–8, the classical-track études of each kind (Joplin's jazz-roots exercises excluded). */
export function etudeFloorCounts(items: readonly LibraryItem[] = libraryFor('piano')): Record<EtudePart, number>[] {
  const out = Array.from({ length: 9 }, () => ({ fingers: 0, figures: 0 }) as Record<EtudePart, number>);
  for (const it of items) {
    const part = etudePartOf(it);
    if (!part || it.period === 'jazz-roots' || !etudeLongEnough(it.id)) continue;
    out[etudeTier(it)][part]++;
  }
  return out;
}
/** The floor holds at level t: ETUDE_CHOICE_MIN études of each kind the level asks (of any kind at Levels 0–2). */
const floorAt = (c: Record<EtudePart, number>, t: number): boolean => etudeNeedAt(t).every((p) => (p === ANY_PART ? c.fingers + c.figures : c[p as EtudePart]) >= ETUDE_CHOICE_MIN);
/** §3.3 the highest level L such that every level 0..L holds the floor (−1: not even Level 0). */
export function etudeOpenTop(items?: readonly LibraryItem[]): number {
  const c = etudeFloorCounts(items);
  let top = -1;
  for (let t = 0; t <= 8; t++) {
    if (!floorAt(c[t], t)) break;
    top = t;
  }
  return top;
}
let OPEN: number | null = null;
/** The catalogue's open top (a constant of the build: the library is bundled). */
export const ETUDE_OPEN_TOP = (): number => (OPEN ??= etudeOpenTop());
/** Owner round 2 (2026-12-18): the area counts toward the course level only when every level 0–8 holds the floor. */
export const etudesComplete = (): boolean => ETUDE_OPEN_TOP() >= 8;
