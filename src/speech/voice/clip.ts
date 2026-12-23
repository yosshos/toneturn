// A recording made ready to be played at once and joined to the next (2026-12-23). The recordings carry silence around the
// words (about 0.3 s before and up to 0.8 s after, "Clean." is a 1.4 s file): played as they are, every line began late and
// two phrases in a row had a hole between them. The silence is cut here, and the Slow / Fast speeds are made here too with
// the voice's pitch kept, so every line plays through one output, the piano's. Pure.

/** Quieter than this is silence. */
const FLOOR = 0.006;
/** Kept before the first sound and after the last (s). */
const PRE_S = 0.015;
const POST_S = 0.07;

/** Where the voice is, in samples: [from, to). The whole clip when nothing in it is louder than the floor. */
export function voiced(x: Float32Array, sr: number): [number, number] {
  let a = 0;
  while (a < x.length && Math.abs(x[a]) < FLOOR) a++;
  if (a === x.length) return [0, x.length];
  let b = x.length;
  while (b > a && Math.abs(x[b - 1]) < FLOOR) b--;
  return [Math.max(0, a - Math.round(PRE_S * sr)), Math.min(x.length, b + Math.round(POST_S * sr))];
}

/** The same speech at another speed, its pitch kept (overlap-add, each piece laid where it fits the last best). */
export function atSpeed(x: Float32Array, sr: number, rate: number): Float32Array {
  if (Math.abs(rate - 1) < 0.01 || !(rate > 0)) return x;
  const hop = Math.round(0.012 * sr);
  const win = hop * 2;
  const reach = Math.round(0.007 * sr);
  if (x.length < win * 3) return x;
  const out = new Float32Array(Math.floor(x.length / rate) + win);
  out.set(x.subarray(0, win));
  let prev = 0; // where the last piece was taken from
  let o = hop;
  for (; ; o += hop) {
    const want = Math.round(o * rate);
    if (want + win + reach >= x.length || o + win >= out.length) break;
    // the piece that continues the last one (what followed it in the recording)
    const next = prev + hop;
    const fit = (d: number, step: number) => {
      let s = 0;
      const at = want + d;
      for (let i = 0; i < hop; i += step) s += x[at + i] * x[next + i];
      return s;
    };
    let best = 0;
    let top = -Infinity;
    const lo = Math.max(-reach, -want);
    for (let d = lo; d <= reach; d += 8) {
      const s = fit(d, 4);
      if (s > top) (top = s), (best = d);
    }
    const around = best;
    top = -Infinity;
    for (let d = Math.max(lo, around - 7); d <= Math.min(reach, around + 7); d++) {
      const s = fit(d, 4);
      if (s > top) (top = s), (best = d);
    }
    const at = want + best;
    for (let i = 0; i < hop; i++) {
      const k = i / hop;
      out[o + i] = out[o + i] * (1 - k) + x[at + i] * k;
      out[o + hop + i] = x[at + hop + i];
    }
    prev = at;
  }
  return out.subarray(0, o + hop);
}
