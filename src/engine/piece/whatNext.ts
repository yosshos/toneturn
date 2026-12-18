// Owner 2026-12-13 (the one-performance rule): right after the run that learns a piece, the "what next" panel offers 2–3
// next pieces from the library. Nothing here is a new picker: the candidates are the library's own records, ranked first
// by the Repertoire ladder's shelf (engine/repLadder.ts shelfOf — the pieces that fill the learner's next level, already
// ranked there), then by what the learned piece trained (shared technique tags), the style focus's weight
// (trackRecord.ts styleWeight: focus weighs, never locks), the next step up in difficulty (owner 2026-12-13: the piece a
// little harder than the one just learned, engine/library/levelStep.ts), the canon's essential mark and the library's
// own order.
// Level fit: at the learner's level or one step up (the learned piece's level, or the ladder's when higher); widened by a
// step on each side only when fewer than 2 fit. A learned piece, the piece itself and its excerpt/full twin are never
// offered. Pure.

import type { LibraryItem, TechniqueTag } from '../library/schema';
import type { StyleId } from '../styles';
import { difficultyOf } from '../library/levelStep';
import { syllabusFirst } from '../library/syllabus';
import { PIECE_FACTS } from '../../content/library/pieceFacts';

/** Why a pick fits, as data (the screen words it): the technique the learned piece trained that it builds on, whether it
 *  is a step up, and the ladder conditions it fills (repLadder Fill ids). */
export interface NextWhy {
  shared: TechniqueTag[];
  /** −1 a step down (widened only), 0 the same level, 1 one step up, 2 two up (widened only). */
  step: number;
  fills: string[];
}

export interface NextPick {
  id: string;
  level: number;
  why: NextWhy;
}

export interface WhatNextIn {
  /** The learned piece (a library record; null for an upload). */
  just: Pick<LibraryItem, 'id' | 'level' | 'technique' | 'type' | 'composerKey'> & Partial<Pick<LibraryItem, 'instrument'>> | null;
  /** The upload's credited level, or the ladder's level (Repertoire area), when known. */
  level: number | null;
  /** The library on the piece's instrument. */
  library: readonly LibraryItem[];
  /** Library ids already learned (and the twins to skip: the caller's set). */
  learned: ReadonlySet<string>;
  /** The ladder shelf's picks (library ids, best first) and what each fills (repLadder ShelfPick.fills). */
  shelf?: readonly { id: string; fills: readonly string[] }[];
  /** The style focus's weight of a style (trackRecord.ts styleWeight for the course); absent = 1. */
  weight?: (s: StyleId) => number;
  /** Most picks (default 3). */
  max?: number;
}

/** 2–3 next pieces (fewer only when the library has fewer that fit). */
export function whatNextPieces(o: WhatNextIn): NextPick[] {
  const max = o.max ?? 3;
  const base = Math.max(o.just?.level ?? -1, o.level ?? -1, 0);
  const shelf = new Map((o.shelf ?? []).map((x, i) => [x.id, { i, fills: [...x.fills] }]));
  const trained = new Set(o.just?.technique ?? []);
  const kind = o.just?.type ?? 'piece';
  // owner 2026-12-13: the next step up — a quarter of a level above the learned piece's place (an upload: the bottom of
  // its level); a pick a full level away from that gets nothing from this part
  const from = o.just?.instrument ? difficultyOf({ id: o.just.id, level: o.just.level, instrument: o.just.instrument }) : base;
  const stepUp = (x: LibraryItem) => 8 * Math.max(0, 1 - Math.abs(difficultyOf(x) - from - 0.25));
  const pool = o.library.filter((x) => x.id !== o.just?.id && !o.learned.has(x.id) && (x.type === kind || shelf.has(x.id)));
  const pick = (lo: number, hi: number): NextPick[] => {
    const fit = pool.filter((x) => x.level >= base + lo && x.level <= base + hi);
    const scored = fit.map((x) => {
      const shared = x.technique.filter((t) => trained.has(t));
      const sh = shelf.get(x.id);
      const w = o.weight ? o.weight(x.style) : 1;
      // the ladder's shelf first (its own order), then what this piece trained, then focus, the canon, the level nearest
      const score = (sh ? 100 - sh.i : 0) + 4 * Math.min(3, shared.length) + 6 * w + stepUp(x) + (x.essential ? 2 : 0) - Math.abs(x.level - base - 0.5);
      return { x, shared, sh, score };
    });
    scored.sort((a, b) => b.score - a.score || a.x.level - b.x.level || (a.x.id < b.x.id ? -1 : 1));
    // owner 2026-12-14: among candidates that tie on level and key (and on being on the shelf), with the same fills and a similar length, a syllabus piece first
    // (library/syllabus.ts, the one rule; the shelf's own picks arrive already in that order)
    const ranked = syllabusFirst(scored, (s) => `${s.sh ? 0 : 1}|${s.x.level}|${PIECE_FACTS[s.x.id]?.t ?? '-'}`, (s) => s.x.id, (s) => s.sh?.fills ?? []);
    // one per composer while others are left (a varied shelf), then the rest in order
    const out: typeof scored = [];
    const seen = new Set<string>();
    for (const s of ranked) if (out.length < max && !seen.has(s.x.composerKey) && s.x.composerKey !== o.just?.composerKey) (out.push(s), seen.add(s.x.composerKey));
    for (const s of ranked) if (out.length < max && !out.includes(s)) out.push(s);
    return out.map((s) => ({ id: s.x.id, level: s.x.level, why: { shared: s.shared.slice(0, 2), step: s.x.level - base, fills: s.sh?.fills ?? [] } }));
  };
  const near = pick(0, 1);
  if (near.length >= 2) return near;
  const wide = pick(-1, 2);
  return wide.length > near.length ? wide : near;
}
