// Close voicings led from the chord before (moved from drills/generate.ts, SPEC-VOICING-ENGINE: one builder per concern):
// the voice-leading distance, the close position nearest a previous voicing (or with a given tone on top), the close
// position on a given bass, and the 6th-chord drops split over the hands. Re-exported by voicing/build.ts. Pure.

const mod = (n: number, m = 12) => ((n % m) + m) % m;

/** Voice-leading cost between two voicings (sorted pairing when equal sizes, else nearest-note sum / larger size). */
export function vlDistance(a: number[], b: number[]): number {
  if (!a.length || !b.length) return 0;
  const x = a.slice().sort((p, q) => p - q);
  const y = b.slice().sort((p, q) => p - q);
  if (x.length === y.length) return x.reduce((acc, p, i) => acc + Math.abs(p - y[i]), 0) / x.length;
  const [big, small] = x.length > y.length ? [x, y] : [y, x];
  return big.reduce((acc, p) => acc + Math.min(...small.map((q) => Math.abs(p - q))), 0) / big.length;
}
/** Close-position voicing of the pitch classes inside [lo, hi], nearest to prev (or with topPc on top near `aim`). */
export function voiceNear(pcs: number[], prev: number[] | null, lo: number, hi: number, topPc?: number, aim = (lo + hi) / 2): number[] {
  const uniq = [...new Set(pcs.map((p) => mod(p, 12)))].sort((a, b) => a - b);
  let best: number[] = [];
  let bestCost = Infinity;
  for (let r = 0; r < uniq.length; r++) {
    const ord = [...uniq.slice(r), ...uniq.slice(0, r)];
    for (let b = lo; b <= hi; b++) {
      if (mod(b, 12) !== ord[0]) continue;
      const v = [b];
      for (let i = 1; i < ord.length; i++) v.push(v[i - 1] + (mod(ord[i] - v[i - 1], 12) || 12));
      if (v[v.length - 1] > hi) continue;
      let cost: number;
      if (prev) cost = vlDistance(v, prev) * 10 + Math.abs((v[0] + v[v.length - 1]) / 2 - aim) * 0.01;
      else {
        if (topPc !== undefined && mod(v[v.length - 1], 12) !== mod(topPc, 12)) continue;
        cost = Math.abs(v[v.length - 1] - aim);
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = v;
      }
    }
  }
  return best;
}
/**
 * Harris's 6th chord over a LH root, from T3 (owner 2026-12-08, memory voice-leading-default; docs/BARRY-HARRIS-THEORY.md
 * §6.3 "then drop 2, drop 3 and drop 2&4"): spread over the hands with no doubled root. From a close position (four
 * voices, low to high): drop 2 takes the 2nd voice from the top down an octave into the LH (C6: LH G / RH C E A), drop 3
 * the 3rd from the top (LH E / RH C G A), drop 2&4 the 2nd and the 4th (LH C G / RH E A). At T0–T2 the doubled root
 * stays allowed (no k-sixdim item sits there: contentTier k-sixdim is T6 and up).
 */
export const SIX_DROPS = ['d2', 'd3', 'd24'] as const;
export type SixDrop = (typeof SIX_DROPS)[number];
export function sixDrop(close: number[], kind: SixDrop): { lh: number[]; rh: number[] } {
  const [a, b, c, d] = [...close].sort((x, y) => x - y);
  if (kind === 'd2') return { lh: [c - 12], rh: [a, b, d] };
  if (kind === 'd3') return { lh: [b - 12], rh: [a, c, d] };
  return { lh: [a - 12, c - 12], rh: [b, d] };
}
/** The close position of `pcs` (one of each, within an octave) on `low` and up. */
export function closeUp(pcs: number[], low: number): number[] {
  const out = [low];
  const order = [...new Set(pcs.map((p) => mod(p, 12)))].sort((x, y) => mod(x - low, 12) - mod(y - low, 12)).filter((p) => p !== mod(low, 12));
  for (const pc of order) {
    let p = out[out.length - 1] + 1;
    while (mod(p - pc, 12) !== 0) p++;
    out.push(p);
  }
  return out;
}

/** Of a chord's voicings (intervals above the root), in any octave between `lo` and `hi`, the one that moves least from `prev`
 *  (the first chord: its lowest note nearest `start`). */
export function rootlessNear(kinds: readonly number[][], root: number, prev: number[], lo: number, hi: number, start: number): number[] {
  const base = 48 + mod(root - 48);
  const cands = kinds.flatMap((v) => [-12, 0, 12, 24].map((o) => v.map((x) => base + x + o))).filter((v) => v[0] >= lo && v[v.length - 1] <= hi);
  const pool = cands.length ? cands : [kinds[0].map((x) => base + x)];
  return prev.length ? pool.reduce((a, b) => (vlDistance(b, prev) < vlDistance(a, prev) ? b : a)) : pool.reduce((a, b) => (Math.abs(b[0] - start) < Math.abs(a[0] - start) ? b : a));
}
