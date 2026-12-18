// THE chord pitch-class reader (owner rule "one shared engine per concern"; memories unified-engines, one-source-derived).
// A chord is a root and its intervals above it; its pitch classes are the root's plus each interval, mod 12. Every
// chord-shaped struct in the app (a chart chord, a harmony span, a grid chord, a key-move chord, a six-diminished bar …)
// keeps only its own way of naming the intervals (its quality table) and asks this one function for the pitch classes.
// Pure leaf (no imports), so any engine file may use it. A chord SYMBOL is read by charts.ts `parseChord` (root + intervals)
// and then through here: `pcsAbove(c.root, c.iv)`.

const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;

/** The pitch classes of a chord: `root` (any pitch or pitch class) plus each interval, mod 12, in interval order, the
 *  first of any repeated pitch class only (a chord has each tone once). */
export function pcsAbove(root: number, ints: readonly number[]): number[] {
  const out: number[] = [];
  for (const i of ints) {
    const p = mod12(root + i);
    if (!out.includes(p)) out.push(p);
  }
  return out;
}

/** The pitch classes of a set of sounded pitches (MIDI notes or pitch classes), each once, ascending. */
export function pcsOfPitches(pitches: readonly number[]): number[] {
  return [...new Set(pitches.map(mod12))].sort((a, b) => a - b);
}

/** A chord struct with a root and its intervals (a chart chord, a harmony span, a substitution, a parsed symbol) as pitch classes. */
export const pcsOfChord = (c: { root: number; iv: readonly number[] }): number[] => pcsAbove(c.root, c.iv);
