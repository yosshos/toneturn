// Whole-progression voicing plans (voice-leading sweep, owner 2026-12-07: minimal motion by default). The generic form
// of chartDrills.voiceAll / cadenceLibrary.leadAll: every chord offers its candidate voicings (registers, forms), and the
// path through them is planned at once (Viterbi), so a greedy nearest choice never paints itself into a corner at the
// edge of a range (the octave jump at the top of a scale walk).

/** The cheapest path through per-chord candidates: `start` prices the first choice, `step` each move. */
export function planAll<T>(cands: T[][], step: (a: T, b: T) => number, start: (x: T) => number = () => 0): T[] {
  if (!cands.length) return [];
  let cost = cands[0].map(start);
  const back: number[][] = [];
  for (let i = 1; i < cands.length; i++) {
    const row = cands[i].map((v) => {
      let j = 0;
      let c = Infinity;
      cands[i - 1].forEach((p, q) => {
        const x = cost[q] + step(p, v);
        if (x < c) [c, j] = [x, q];
      });
      return { c, j };
    });
    back.push(row.map((r) => r.j));
    cost = row.map((r) => r.c);
  }
  let k = cost.indexOf(Math.min(...cost));
  const out: T[] = [];
  for (let i = cands.length - 1; i >= 0; i--) {
    out.unshift(cands[i][k]);
    if (i > 0) k = back[i - 1][k];
  }
  return out;
}

/**
 * The motion between two voicings of the same size, voice by voice in pitch order: the summed move, plus a heavy price
 * for any voice that moves a 4th or more (the sweep's leap) — so a plan takes a leap only where no path avoids it.
 */
export function motion(a: number[], b: number[], leapPrice = 40): number {
  if (a.length !== b.length) {
    let t = 0;
    for (const m of b) t += Math.min(...a.map((q) => Math.abs(q - m)));
    return t;
  }
  let t = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i]);
    t += d + (d >= 5 ? leapPrice : 0);
  }
  return t;
}

/**
 * The motion between two shapes of a forms drill (A then B, every inversion): the shape change itself makes some voice
 * move a 4th, so the squared moves are summed — the plan spreads a change over the voices (6-5-4-3 rather than 6-7-8-9),
 * which is the register a player would choose.
 */
export function formsMotion(a: number[], b: number[]): number {
  if (a.length !== b.length) return motion(a, b, 0);
  let t = 0;
  for (let i = 0; i < a.length; i++) t += (a[i] - b[i]) ** 2;
  return t;
}

/** The same voicing moved whole by octaves, every placement whose notes lie in [lo, hi]. */
export function octavePlacements(ps: number[], lo: number, hi: number): number[][] {
  const out: number[][] = [];
  const min = Math.min(...ps);
  const max = Math.max(...ps);
  for (let sh = -48; sh <= 48; sh += 12) if (min + sh >= lo && max + sh <= hi) out.push(ps.map((p) => p + sh));
  return out;
}
