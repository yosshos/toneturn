// The Études area of the piano's classical track (docs/SPEC-ETUDES.md v0.3 + owner rounds 2026-12-18): its two parts, the
// one étude → part table, the catalogue floor and the counting gate. Pure tables over the library; the area's records and
// rank are the one engine's (repertoireArea.etudeAreaInputs → progressView.etudesRow → axisRankStageA with `parts`).
//
//   • A part per étude: the explicit `part` of its library record (hand-checked by the content pass), else the default of
//     its family (`ETUDE_SUB`, one table; no second classifier).
//   • Level t asks one learned étude per required part (Finger work from Level 0, Chords & hands from Level 3: the
//     sub-areas' `first`, subAreas.ts), credited at tier ≥ t (RCM: one étude at Levels 1–2, two technically contrasting
//     from Level 3).
//   • The choice floor: ≥ ETUDE_CHOICE_MIN classical-track études per required part at every level. Owner round 2
//     (2026-12-18, Q-D rejected): the area counts toward the course level only when EVERY level 0–8 holds the floor
//     (`etudesComplete`); until then it is shown, its progress counts, and its row says which level is being filled.

import type { FamilyId } from './drills/types';
import type { EtudePart, LibraryItem } from './library/schema';
import { fullPieceOf, libraryFor, libraryItem } from '../content/classicalLibrary';
import { labelOf } from '../content/library/pieceLabels';
import { PIECE_FACTS } from '../content/library/pieceFacts';
import { DELTA } from './piece/repState';
import { SUB_AREAS } from './subAreas';

export type EtudeSub = 'etfingers' | 'etfigures';
export const ETUDE_SUBS: readonly EtudeSub[] = ['etfingers', 'etfigures'];
export const isEtudeSub = (s: unknown): s is EtudeSub => s === 'etfingers' || s === 'etfigures';

/** §2.2 the default part of an étude by its technique family (the content pass sets `part` per étude; this only proposes
 *  it). `control` (cantabile, voicing) and `accomp` (Alberti, LH patterns) are listed for the content pass's families. */
export const ETUDE_SUB: Readonly<Partial<Record<FamilyId, EtudeSub>>> = {
  fingers: 'etfingers',
  scales: 'etfingers',
  // leaps, octaves, double notes: one family, so one part (§12.4 item 17)
  advanced: 'etfingers',
  arpeggios: 'etfigures',
  'k-indep': 'etfigures',
  control: 'etfigures',
  accomp: 'etfigures',
};
const PART_SUB: Record<EtudePart, EtudeSub> = { fingers: 'etfingers', figures: 'etfigures' };

/** The Études part of a library item (a piano étude only; null for a piece, a guitar étude or an étude with no family). */
export function etudeSubOf(it: Pick<LibraryItem, 'type' | 'part' | 'etudeFamily'> | undefined): EtudeSub | null {
  // a piano étude carries its keys technique family (schema.ts etudeFamilyOf: none for a guitar étude, §12.2 item 7)
  if (!it || it.type !== 'etude' || !it.etudeFamily) return null;
  return it.part ? (PART_SUB[it.part] ?? null) : (ETUDE_SUB[it.etudeFamily] ?? null);
}
/** §12.2 item 7: the piece instruments whose library études form an Études area (the piano; guitar once its études reach
 *  the floor). */
export const ETUDE_INSTRUMENTS: ReadonlySet<string> = new Set(['piano']);
/** The listed library record of an id (an engraved excerpt reads as its full piece: one record per music, §12.3 15 c). */
export const listedEtudeId = (libId: string): string => fullPieceOf(libId) ?? libId;
/** The part of a stored library piece (by its library id), or null when it is not a piano étude. */
export const etudeSubOfLib = (libId: string | undefined | null): EtudeSub | null => (libId ? etudeSubOf(libraryItem(listedEtudeId(libId)) ?? libraryItem(libId)) : null);

/** The part's piano études, as listed (the étude list, the floor). */
export const etudesOfSub = (sub: EtudeSub): LibraryItem[] => libraryFor('piano').filter((x) => etudeSubOf(x) === sub);

/** §3.1 the parts level t requires (the sub-areas' first levels): Finger work from 0, Chords & hands from 3. */
export function etudeRequiredAt(t: number): EtudeSub[] {
  return SUB_AREAS.filter((s) => s.area === 'etudes' && s.first !== null && s.first <= t).map((s) => s.id as EtudeSub);
}

/** §3.3 the choice floor per required part per level [J, owner-accepted]. */
export const ETUDE_CHOICE_MIN = 3;
/** §3.1 a counting étude is real music: at least this many bars and notes [guess]. */
export const ETUDE_MIN_BARS = 16;
export const ETUDE_MIN_NOTES = 150;
/** §9.1 the release of the Études area: an étude learned before it, at or below the learner's Repertoire level, was paid
 *  out in Repertoire and counts in Études after one new clean whole run at target (no double lift). */
export const ETUDES_FROM = Date.parse('2026-12-19T00:00:00.000Z');

const clampTier = (x: number) => Math.max(0, Math.min(8, Math.round(x)));
/** An étude's tier in the area (its label: checked, else the hint less δ; the same rule as repertoireArea's libTier). */
export function etudeTier(it: Pick<LibraryItem, 'id' | 'level' | 'levelSource'>): number {
  const l = labelOf(it);
  return clampTier(l.level - (l.verified ? 0 : DELTA));
}
/** §3.1 "real": long enough to count (the bar count from the piece facts; unknown = not judged here). */
export const etudeLongEnough = (id: string): boolean => (PIECE_FACTS[id]?.b ?? ETUDE_MIN_BARS) >= ETUDE_MIN_BARS;

/** §3.3 the floor counts: per tier 0–8, the classical-track études of each part (Joplin's jazz-roots exercises excluded). */
export function etudeFloorCounts(items: readonly LibraryItem[] = libraryFor('piano')): Record<EtudeSub, number>[] {
  const out = Array.from({ length: 9 }, () => ({ etfingers: 0, etfigures: 0 }) as Record<EtudeSub, number>);
  for (const it of items) {
    const sub = etudeSubOf(it);
    if (!sub || it.period === 'jazz-roots' || !etudeLongEnough(it.id)) continue;
    out[etudeTier(it)][sub]++;
  }
  return out;
}
/** §3.3 the highest level L such that every level 0..L holds the floor in each part it requires (−1: not even Level 0). */
export function etudeOpenTop(items?: readonly LibraryItem[]): number {
  const c = etudeFloorCounts(items);
  let top = -1;
  for (let t = 0; t <= 8; t++) {
    if (etudeRequiredAt(t).some((s) => c[t][s] < ETUDE_CHOICE_MIN)) break;
    top = t;
  }
  return top;
}
let OPEN: number | null = null;
/** The catalogue's open top (a constant of the build: the library is bundled). */
export const ETUDE_OPEN_TOP = (): number => (OPEN ??= etudeOpenTop());
/** Owner round 2 (2026-12-18): the area counts toward the course level only when every level 0–8 holds the floor. */
export const etudesComplete = (): boolean => ETUDE_OPEN_TOP() >= 8;
