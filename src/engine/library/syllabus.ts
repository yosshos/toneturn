// "In syllabus" (owner 2026-12-14, memory syllabus-tag-and-8plus point 1): a library piece whose checked label comes from
// an exam board's syllabus (ABRSM, Trinity, RCM; content/library/pieceLabels.ts) carries a small tag that names the source
// exactly as given ("ABRSM Grade 3 A14", "RCM Level 4", "Trinity Grade 4"). Henle is a publisher, not a syllabus: its
// rows count fully (labelOf) but get no tag; a hint gets none either.
//
// The one ranking rule: wherever the app suggests a library piece to complete a level (the "Toward Level N" shelf,
// repLadder.ts shelfOf, which the library, Repertoire and Pieces all show; and the what-next panel, piece/whatNext.ts), a
// syllabus piece comes first among the candidates that tie on level and key. `syllabusFirst` is that rule, and the only
// place it lives. It never changes a level, a band or a pass rule: it only reorders candidates inside a tie. Pure.

import { VERIFIED_LABELS } from '../../content/library/pieceLabels';
import type { LevelSource } from './schema';

export type Board = 'abrsm' | 'trinity' | 'rcm';
const BOARDS: readonly Board[] = ['abrsm', 'trinity', 'rcm'];
const BOARD_NAME: Record<Board, string> = { abrsm: 'ABRSM', trinity: 'Trinity', rcm: 'RCM' };

export interface SyllabusSource {
  board: Board;
  /** The source as the board gives it, board first: "ABRSM Grade 3 A14", "RCM Level 4", "Trinity Grade 4" (Latin; an LTR
   *  isolate inside Hebrew). */
  text: string;
}

const isBoard = (k: LevelSource['kind'] | undefined): k is Board => !!k && (BOARDS as readonly string[]).includes(k);

/** The syllabus source of a library piece (by its library id), or null (Henle, owner, a hint, not a library piece). A
 *  record's own levelSource counts only where pieceLabels has no row (the same order as labelOf). */
export function syllabusOf(id: string, own?: LevelSource): SyllabusSource | null {
  const v = VERIFIED_LABELS[id];
  if (v) return isBoard(v.kind) ? { board: v.kind, text: `${BOARD_NAME[v.kind]} ${v.given.replace(/\s*\(.*\)\s*$/, '')}` } : null;
  if (own && isBoard(own.kind)) return { board: own.kind, text: own.ref };
  return null;
}

/** True when a library piece is listed by an exam board's syllabus. */
export const inSyllabus = (id: string): boolean => syllabusOf(id) !== null;

/** A library id from a suggestion's id: a library id, a stored id ("lib:<id>") or a ladder exercise id ("rep:lib:<id>"). */
export const libIdOfAny = (id: string): string => id.replace(/^rep:/, '').replace(/^lib:/, '');

/**
 * The one ranking rule (owner 2026-12-14): in a list already ranked by its own site, the candidates that tie (the same
 * `tie` value: level and key, plus whatever the site ranks above them) keep their slots in the list, and inside those
 * slots the syllabus pieces come first, each side in its old order. Candidates that do not tie are never moved.
 */
export function syllabusFirst<T>(ranked: readonly T[], tie: (x: T) => string, libId: (x: T) => string | null): T[] {
  const groups = new Map<string, number[]>();
  ranked.forEach((x, i) => {
    const k = tie(x);
    const g = groups.get(k);
    if (g) g.push(i);
    else groups.set(k, [i]);
  });
  const out = [...ranked];
  for (const slots of groups.values()) {
    if (slots.length < 2) continue;
    const xs = slots.map((i) => ranked[i]);
    const syl = (x: T) => {
      const id = libId(x);
      return id !== null && inSyllabus(libIdOfAny(id));
    };
    const ordered = [...xs.filter(syl), ...xs.filter((x) => !syl(x))];
    slots.forEach((slot, j) => (out[slot] = ordered[j]));
  }
  return out;
}
