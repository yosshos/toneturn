// SPEC-REPERTOIRE-READING §2.8 (P6), device noise: every keyboard has its own velocity curve, so a written p / f is
// never judged on raw velocity. Per MIDI device, the learner's last VEL_MAP_N notes give 100 percentile points; a played
// velocity becomes its percentile (0–100, "normalised units"), and the written dynamics are judged by contrast on that
// scale (touch.ts). Pure; the store is storage/velMap.ts (this device only).

export const VEL_MAP_POINTS = 100;
/** The notes a map stands for (the newest ones). */
export const VEL_MAP_N = 2000;
/** Below this many notes on a device the map is not used yet (raw velocities, as before). */
export const VEL_MAP_MIN = 200;

export interface VelMap {
  /** VEL_MAP_POINTS velocities at the percentiles 0.5, 1.5 … 99.5. */
  p: number[];
  /** How many notes it stands for (≤ VEL_MAP_N). */
  n: number;
}

/** Weighted percentiles of (value, weight) samples at VEL_MAP_POINTS points. */
function points(samples: [number, number][]): number[] {
  const s = samples.filter(([, w]) => w > 0).sort((a, b) => a[0] - b[0]);
  const total = s.reduce((a, [, w]) => a + w, 0);
  if (!s.length || total <= 0) return [];
  const out: number[] = [];
  let acc = 0;
  let k = 0;
  for (let i = 0; i < VEL_MAP_POINTS; i++) {
    const q = ((i + 0.5) / VEL_MAP_POINTS) * total;
    while (k < s.length - 1 && acc + s[k][1] < q) acc += s[k++][1];
    out.push(s[k][0]);
  }
  return out;
}

/** The map after a take's velocities: the old map weighs as the notes it stands for, capped so the newest N count. */
export function mergeVelMap(prev: VelMap | null | undefined, vels: readonly number[]): VelMap | null {
  const fresh = vels.filter((v) => Number.isFinite(v) && v > 0 && v <= 127);
  if (!fresh.length) return prev ?? null;
  const keep = prev && prev.p.length === VEL_MAP_POINTS ? Math.max(0, Math.min(prev.n, VEL_MAP_N - fresh.length)) : 0;
  const samples: [number, number][] = [...fresh.slice(-VEL_MAP_N).map((v): [number, number] => [v, 1]), ...(keep && prev ? prev.p.map((v): [number, number] => [v, keep / VEL_MAP_POINTS]) : [])];
  return { p: points(samples), n: Math.min(VEL_MAP_N, keep + Math.min(fresh.length, VEL_MAP_N)) };
}

/** The map, when it is ready to use (enough notes), else null. */
export const usableVelMap = (m: VelMap | null | undefined): number[] | null => (m && m.n >= VEL_MAP_MIN && m.p.length === VEL_MAP_POINTS ? m.p : null);

/** A velocity as its percentile on the device's map (0–100; interpolated between the points). */
export function velPct(p: readonly number[], v: number): number {
  if (!p.length) return v;
  if (v <= p[0]) return v < p[0] ? 0 : 0.5;
  if (v >= p[p.length - 1]) return v > p[p.length - 1] ? 100 : 99.5;
  // the share of points below v, plus half of the ones equal to it (ties sit in the middle)
  let below = 0;
  let equal = 0;
  for (const x of p) {
    if (x < v) below++;
    else if (x === v) equal++;
  }
  if (equal) return ((below + equal / 2) / p.length) * 100;
  // between two points: linear
  const i = below - 1;
  const a = p[i];
  const b = p[i + 1];
  return ((i + 0.5 + (v - a) / Math.max(1e-9, b - a)) / p.length) * 100;
}
