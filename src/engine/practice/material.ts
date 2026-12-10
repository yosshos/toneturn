// Material identity (SPEC-PRACTICE-LOOP §5, P1): ONE definition of "the same music" for every module. Identical material is
// one unit of evidence and one opening status: a repeat sign, a literal copy printed again, the same lick in two modules.
//
//   - matKey: the canonical text of a span's notes, relative to its start. In: the bar lengths, and per note the hand (or
//     string set), pitch (MIDI), onset and written duration in 1/48 beat, grace notes as notes. Out: dynamics, hairpins,
//     accents, staccato, slurs (the music layer's own key), written fingering (a printed hint, never graded), the printed
//     bar number and the repeat sign. Absolute pitch is in the key: a transposition is never identical (memory all-12-keys).
//   - canonOf: per bar of a piece, the first bar with the same key (itself when none) — the one written-bar map the piece
//     coach learns on (bps BpsState.canon; repeats.ts firstCopies stays only for playing the piece without its repeats).
//   - pairCanonOf: per bar b (b + 1 inside the piece), the first position of the same pair (canon[b], canon[b + 1]) — a
//     seam is a copy only where its pair was already played (a copy bar in a new neighbourhood is a real seam).
//   - relatedKey: the same shape anywhere else (another key or octave): related, never identical (a start-tempo carry only).
// Pure; no piece types needed by callers that hold plain notes (drills: P7).

/** A note as identity reads it. `hand`: 'R' / 'L', or a string-set id. */
export interface MatNote {
  midi: number;
  /** Onset (beats). */
  start: number;
  /** Written length (beats). */
  dur: number;
  hand: string;
  graces?: readonly { pitch: number }[];
}

const Q = 48;
const tick = (x: number) => Math.round(x * Q);

/**
 * The canonical text of a span's notes: `lens` the span's bar lengths (beats), `t0` the span's start (beats). Two spans
 * with equal keys are the same material. A span with no notes keys as empty ('' notes): callers decide (a rest is no
 * material to learn).
 */
export function matKey(notes: readonly MatNote[], t0: number, lens: readonly number[]): string {
  const ns = notes.map((n) => {
    const g = n.graces?.length ? `g${n.graces.map((x) => x.pitch).join('.')}` : '';
    return `${n.hand}${n.midi}@${tick(n.start - t0)}:${tick(n.dur)}${g}`;
  });
  ns.sort();
  return `${lens.map(tick).join(',')}|${ns.join(' ')}`;
}

/** The transposition- and octave-free shape of a span (related material: a start-tempo carry, never shared evidence). */
export function relatedKey(notes: readonly MatNote[], t0: number, lens: readonly number[]): string {
  if (!notes.length) return matKey(notes, t0, lens);
  const lo = Math.min(...notes.map((n) => n.midi));
  return matKey(
    notes.map((n) => ({ ...n, midi: n.midi - lo, hand: '*', graces: n.graces?.map((g) => ({ pitch: g.pitch - lo })) })),
    t0,
    lens,
  );
}

/** A piece as identity reads it (piece/score.ts Piece fits). */
export interface MatPiece {
  bars: readonly { start: number; beats: number }[];
  notes: readonly (MatNote & { bar: number })[];
}

const keyCache = new WeakMap<object, string[]>();
/** Per bar, its matKey (cached per piece object). */
export function barKeys(p: MatPiece): string[] {
  const hit = keyCache.get(p);
  if (hit) return hit;
  const by: MatNote[][] = p.bars.map(() => []);
  for (const n of p.notes) if (by[n.bar]) by[n.bar].push(n);
  const out = p.bars.map((b, k) => matKey(by[k], b.start, [b.beats]));
  keyCache.set(p, out);
  return out;
}

/**
 * Per bar, the first bar with the same material (itself when none). A bar with no notes is its own (nothing to learn
 * there, and two rests are no shared skill). Pure.
 */
export function canonOf(p: MatPiece): number[] {
  const keys = barKeys(p);
  const first = new Map<string, number>();
  const has = p.bars.map(() => false);
  for (const n of p.notes) if (n.bar >= 0 && n.bar < has.length) has[n.bar] = true;
  return keys.map((k, b) => {
    if (!has[b]) return b;
    const at = first.get(k);
    if (at !== undefined) return at;
    first.set(k, b);
    return b;
  });
}

/**
 * Per bar b < n − 1: the first position b' of the pair (canon[b], canon[b + 1]) — b itself when the pair is new there. The
 * last bar (no pair) maps to itself. A seam b → b + 1 is a copy exactly when pairCanon[b] < b.
 */
export function pairCanonOf(canon: readonly number[]): number[] {
  const first = new Map<string, number>();
  return canon.map((c, b) => {
    if (b + 1 >= canon.length) return b;
    const k = `${c}>${canon[b + 1]}`;
    const at = first.get(k);
    if (at !== undefined) return at;
    first.set(k, b);
    return b;
  });
}

/** Bars from..to are all copies of earlier material, and so are their inner seams (an identical phrase). */
export function isCopySpan(canon: readonly number[], pairs: readonly number[], from: number, to: number): boolean {
  for (let b = from; b <= to; b++) if ((canon[b] ?? b) >= b) return false;
  for (let b = from; b < to; b++) if ((pairs[b] ?? b) >= b) return false;
  return true;
}
