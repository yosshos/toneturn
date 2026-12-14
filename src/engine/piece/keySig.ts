// The key signature in force on each bar of a piece (PieceBar.fifths marks a change; the piece's own `fifths` is the
// first). One place for every renderer: the staff draws the new signature where it changes, and a note's accidental,
// its spelling and a played key's sign follow the key of its own bar, not the opening key.
import type { Piece } from './score';

/** The key (fifths) in force on every bar: a bar's own mark holds until the next one. */
export function keyByBar(p: Pick<Piece, 'fifths' | 'bars'>): number[] {
  let cur = p.fifths;
  return p.bars.map((b) => {
    if (b.fifths !== undefined) cur = b.fifths;
    return cur;
  });
}

/** The key in force on bar `i` (the piece's own before any mark; an index past the end keeps the last key). */
export function keyAtBar(p: Pick<Piece, 'fifths' | 'bars'>, i: number): number {
  const k = keyByBar(p);
  return k[Math.max(0, Math.min(k.length - 1, i))] ?? p.fifths;
}

/** The change that starts at bar `i` (the key on the bar played before it, and its own), or null when the key holds. */
export function keyChangeAt(keys: readonly number[], i: number): { from: number; to: number } | null {
  return i > 0 && keys[i] !== undefined && keys[i - 1] !== undefined && keys[i] !== keys[i - 1] ? { from: keys[i - 1], to: keys[i] } : null;
}
