// "In syllabus" (owner 2026-12-14, memory syllabus-tag-and-8plus point 1): a library piece whose checked label comes from
// an exam board's syllabus (ABRSM, Trinity, RCM; content/library/pieceLabels.ts) carries a small tag that names the source
// exactly as given ("ABRSM Grade 3 A14", "RCM Level 4", "Trinity Grade 4"). Henle is a publisher, not a syllabus: its
// rows count fully (labelOf) but get no tag; a hint gets none either.
//
// The one ranking rule: wherever the app suggests a library piece to complete a level (the "Toward Level N" shelf,
// repLadder.ts shelfOf, which the library, Repertoire and Pieces all show; and the what-next panel, piece/whatNext.ts), a
// syllabus piece comes first among the candidates that are otherwise equivalent for the learner (the same level, key and
// fills, a similar length). `syllabusFirst` is that rule, and the only place it lives. It never changes a level, a band or a
// pass rule: it only reorders candidates inside such a tie. Pure.

import { VERIFIED_LABELS } from '../../content/library/pieceLabels';
import { PIECE_FACTS } from '../../content/library/pieceFacts';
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

/** Two pieces are of a similar length when their bar counts are within 25 % (the longer at most 1.25 times the shorter): a
 *  piece twice as long takes several more practice days, so it is not an equal choice. A count that is unknown on one side
 *  only is no match; unknown on both sides is (nothing to tell them apart by). */
export const SIMILAR_LENGTH = 1.25;
export function similarLength(a: string, b: string): boolean {
  const x = PIECE_FACTS[a]?.b;
  const y = PIECE_FACTS[b]?.b;
  if (x === undefined || y === undefined) return x === y;
  return Math.max(x, y) <= SIMILAR_LENGTH * Math.min(x, y);
}

/**
 * The one ranking rule (owner 2026-12-14, strict 12-14 evening): a syllabus piece goes ahead of another candidate ONLY when
 * the two are otherwise equivalent for the learner: the same `tie` value (level and key, plus whatever the site ranks above
 * them), the SAME set of fills (`fills`, compared sorted, not by count), and a similar length (`similarLength`). Everything
 * else keeps its slot: candidates that do not tie are never moved, and a syllabus piece never jumps over a candidate that
 * fills something else or is much shorter or longer (never slow a strong learner: a longer piece takes more practice days,
 * so fewer pieces get started). Inside a tie each side keeps its old order. Never changes a level, a band or a pass rule.
 */
export function syllabusFirst<T>(ranked: readonly T[], tie: (x: T) => string, libId: (x: T) => string | null, fills: (x: T) => readonly string[]): T[] {
  const groups = new Map<string, number[]>();
  ranked.forEach((x, i) => {
    const k = `${tie(x)}#${[...fills(x)].sort().join(',')}`;
    const g = groups.get(k);
    if (g) g.push(i);
    else groups.set(k, [i]);
  });
  const out = [...ranked];
  const idOf = (x: T) => {
    const id = libId(x);
    return id === null ? null : libIdOfAny(id);
  };
  for (const slots of groups.values()) {
    if (slots.length < 2) continue;
    const xs = slots.map((i) => ranked[i]);
    const syl = (x: T) => {
      const id = idOf(x);
      return id !== null && inSyllabus(id);
    };
    // each syllabus piece moves up past the non-syllabus candidates just ahead of it that it is equivalent to, and stops at
    // the first one it is not (a syllabus piece ahead of it keeps its place too)
    for (let k = 1; k < xs.length; k++) {
      if (!syl(xs[k])) continue;
      const mine = idOf(xs[k])!;
      let j = k;
      while (j > 0 && !syl(xs[j - 1])) {
        const other = idOf(xs[j - 1]);
        if (other === null || !similarLength(mine, other)) break;
        [xs[j - 1], xs[j]] = [xs[j], xs[j - 1]];
        j--;
      }
    }
    slots.forEach((slot, j) => (out[slot] = xs[j]));
  }
  return out;
}
