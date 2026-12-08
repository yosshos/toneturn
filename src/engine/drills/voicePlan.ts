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

/** Options for leadNotes (the shared voice-leading pass). */
export interface LeadOpts {
  /** The right hand's top note is the melody: it stays where it is (the voicing hangs under it). */
  keepTop?: boolean | 'auto';
  /** Only whole-shape octave moves (the voicing type is the content: drop 2, rootless A / B, quartal). */
  whole?: boolean;
  /** Hands to lead (default both). */
  hands?: ('L' | 'R')[];
}

type LNote = { pitch: number; beat: number; hand?: string };

const OPT = new Map<string, number>();
/** The smallest largest move reaching chord b's pitch classes from chord a (any assignment, any octave): the sweep's optimum. */
function pcOptimum(a: number[], b: number[]): number {
  const m = (n: number) => ((n % 12) + 12) % 12;
  const k = a.map(m).join() + '|' + b.map(m).join();
  const hit = OPT.get(k);
  if (hit !== undefined) return hit;
  const cd = (x: number, y: number) => Math.min(m(x - y), m(y - x));
  const perms = (xs: number[]): number[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((q) => [x, ...q])));
  let best = 99;
  if (a.length <= 6) for (const q of perms(b)) best = Math.min(best, Math.max(...a.map((x, i) => cd(x, q[i]))));
  else best = 0;
  OPT.set(k, best);
  return best;
}
/** The summed move, plus a heavy price when the change leaps as the sweep measures it (a 4th or more, where less would do). */
function leadCost(a: number[], b: number[]): number {
  let t = 0;
  let mx = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i]);
    t += d;
    mx = Math.max(mx, d);
  }
  return t + (mx >= 5 && mx > pcOptimum(a, b) ? 40 : 0);
}

/**
 * The shared voice-leading pass (voice-leading sweep, owner 2026-12-07: minimal motion in every progression drill):
 * one hand's chord onsets are re-placed by octaves — each voice keeps its pitch class, the bass stays the lowest note
 * (an octave lower or higher at most), the melody on top stays put — and the path through the progression is planned
 * at once (planAll), so no upper voice moves a 4th or more where the chord's own notes lie nearer. Single notes, the
 * other hand and every rhythm are untouched; the hands never cross and no pitch is struck twice at one onset.
 * Mutates `notes` in place (and returns them).
 */
export function leadNotes<N extends LNote>(notes: N[], o: LeadOpts = {}): N[] {
  const handOf = (n: LNote) => (n.hand === 'L' ? 'L' : 'R');
  const key = (b: number) => Math.round(b * 1000) / 1000;
  const pcOf = (p: number) => ((p % 12) + 12) % 12;
  for (const hand of o.hands ?? (['R', 'L'] as const)) {
    const byBeat = new Map<number, N[]>();
    for (const n of notes) if (handOf(n) === hand) (byBeat.get(key(n.beat)) ?? byBeat.set(key(n.beat), []).get(key(n.beat))!).push(n);
    const evs = [...byBeat.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([beat, ns]) => ({ beat, ps: [...new Set(ns.map((n) => n.pitch))].sort((a, b) => a - b), ns }))
      .filter((e) => new Set(e.ps.map(pcOf)).size >= 2);
    if (evs.length < 2) continue;
    // the other hand at this onset, and every note still sounding from before it (a voice never lands on a held pitch)
    const others = (beat: number) =>
      notes
        .filter((n) => (handOf(n) !== hand && key(n.beat) === beat) || (key(n.beat) < beat && n.beat + ((n as { dur?: number }).dur ?? 0) > beat + 1e-6))
        .map((n) => n.pitch);
    type C = { v: number[]; m: number[]; i: number };
    // 'auto': the top is the melody when the hand also plays single notes (a line with chords under some of its notes)
    const all = [...byBeat.values()].map((ns) => new Set(ns.map((n) => pcOf(n.pitch))).size);
    const keepTop = o.keepTop === 'auto' ? all.filter((x) => x === 1).length >= 0.25 * all.length : !!o.keepTop;
    const info = evs.map((e, i) => {
      const ps = e.ps;
      const oth = others(e.beat);
      const opp = notes.filter((n) => handOf(n) !== hand && key(n.beat) === e.beat).map((n) => n.pitch);
      const lo = hand === 'L' ? 33 : Math.max(43, ...opp.map((p) => p + 1));
      const hi = hand === 'L' ? Math.min(74, ...opp.map((p) => p - 1)) : 88;
      const bassLed = hand === 'L' && (ps.length >= 3 || ps[1] - ps[0] >= 7);
      const fixTop = hand === 'R' && keepTop;
      const span = ps[ps.length - 1] - ps[0];
      const out: C[] = [];
      if (o.whole || ps.length > 6) {
        for (const sh of [-24, -12, 0, 12, 24]) {
          const v = ps.map((p) => p + sh);
          if (v[0] >= lo && v[v.length - 1] <= hi && !v.some((p) => oth.includes(p))) out.push({ v, m: v, i });
        }
      } else {
        const shifts = ps.map((_, j) => (fixTop && j === ps.length - 1 ? [0] : [-12, 0, 12]));
        const rec = (j: number, acc: number[]) => {
          if (j === ps.length) {
            const v = [...acc].sort((a, b) => a - b);
            if (new Set(v).size !== v.length) return;
            if (v[0] < lo || v[v.length - 1] > hi) return;
            if (bassLed && v[0] !== acc[0]) return; // the bass stays the lowest note
            if (bassLed && v.length === 2 && v[1] - v[0] < 7) return;
            if (fixTop && v[v.length - 1] !== acc[acc.length - 1]) return;
            if (v[v.length - 1] - v[0] > Math.max(span, 12) + (bassLed ? 12 : 0)) return;
            if (v.some((p) => oth.includes(p))) return;
            out.push({ v, m: [...acc], i });
            return;
          }
          for (const s of shifts[j]) rec(j + 1, [...acc, ps[j] + s]);
        };
        rec(0, []);
      }
      const dist = (c: C) => c.m.reduce((t, p, j) => t + Math.abs(p - ps[j]), 0);
      const seen = new Set<string>();
      const list = out.filter((c) => !seen.has(c.v.join()) && !!seen.add(c.v.join())).sort((a, b) => dist(a) - dist(b)).slice(0, 20);
      return { list: list.length ? list : [{ v: ps, m: ps, i }], bassLed, dist };
    });
    // the measured voices: the bass is free when it leads (as the sweep measures), the melody on top is free
    const meas = (c: C) => {
      let x = c.v;
      if (info[c.i].bassLed && !o.whole) x = x.slice(1);
      if (hand === 'R' && keepTop && x.length >= 2) x = x.slice(0, -1);
      return x;
    };
    const plan = planAll<C>(
      info.map((x) => x.list),
      (a, b) => {
        const drift = 0.15 * info[b.i].dist(b);
        if (a.v.length !== b.v.length) return drift;
        const ma = meas(a);
        const mb = meas(b);
        const bass = info[b.i].bassLed ? 0.25 * Math.abs(a.v[0] - b.v[0]) : 0;
        return (ma.length === mb.length ? leadCost(ma, mb) : 0) + bass + drift;
      },
      (c) => 0.15 * info[c.i].dist(c),
    );
    plan.forEach((c, i) => {
      const e = evs[i];
      const map = new Map(e.ps.map((p, j) => [p, c.m[j]]));
      for (const n of e.ns) n.pitch = map.get(n.pitch) ?? n.pitch;
    });
  }
  return notes;
}
