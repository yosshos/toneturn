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
  /** `whole` for these hands only (the RH's upper-structure triad moves whole, the LH shell under it voice by voice). */
  wholeHands?: ('L' | 'R')[];
  /** The left hand's top limit (improv mode: the comping stays below the free right hand's split, `freeAbove`). */
  lhHi?: number;
  /** The left hand's bottom limit (default A1, 33). */
  lhLo?: number;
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

/** Options for dedupeNotes (the shared no-doubling pass). */
export interface DedupeOpts {
  /** The hand whose shape is the content (a triad pair, an upper-structure triad, the LH root–10th): a doubled note
   *  leaves the other hand first. Default 'R'. */
  keep?: 'L' | 'R';
  /** The lowest note is a root / bass (kept). False: a rootless LH (a 3–7 shell under a triad), every note may go. */
  bass?: boolean;
  /** A comping right hand repeats one chord: a note it leaves out goes from the whole run of that chord (the voicing
   *  stays one shape through its bar, not a different one on the beats where the bass happens to double it). */
  sustain?: boolean;
  /** The top note is a melody / the voicing's lead and stays (default). False: a comping chord with no melody — its top
   *  may go too (only the bass is kept). */
  top?: boolean;
}

/**
 * The shared no-doubling pass (voice-leading sweep, owner 2026-12-07: no pitch class twice in one jazz voicing): at every
 * onset of 3+ pitch classes, a pitch class struck twice keeps one copy — never the bass (the lowest note) nor the top
 * (the melody / the voicing's lead) — the copy in the other hand than `keep` goes first. Nothing is added, no other note
 * moves; a doubling of the bass's pitch class by the top note (both kept) stays. Mutates `notes` (and returns them).
 */
export function dedupeNotes<N extends LNote>(notes: N[], o: DedupeOpts = {}): N[] {
  const keep = o.keep ?? 'R';
  const key = (b: number) => Math.round(b * 1000) / 1000;
  const pcOf = (p: number) => ((p % 12) + 12) % 12;
  const byBeat = new Map<number, N[]>();
  for (const n of notes) (byBeat.get(key(n.beat)) ?? byBeat.set(key(n.beat), []).get(key(n.beat))!).push(n);
  const drop = new Set<N>();
  const rhSet = (b: number) => [...new Set((byBeat.get(b) ?? []).filter((n) => n.hand !== 'L').map((n) => n.pitch))].sort((x, y) => x - y).join();
  const runs: { beat: number; pitch: number; set: string }[] = [];
  for (const [beat, ns] of byBeat) {
    if (new Set(ns.map((n) => pcOf(n.pitch))).size < 3) continue;
    const lo = Math.min(...ns.map((n) => n.pitch));
    const hi = Math.max(...ns.map((n) => n.pitch));
    const groups = new Map<number, N[]>();
    for (const n of ns) (groups.get(pcOf(n.pitch)) ?? groups.set(pcOf(n.pitch), []).get(pcOf(n.pitch))!).push(n);
    for (const g of groups.values()) {
      const pitches = [...new Set(g.map((n) => n.pitch))];
      if (pitches.length < 2) continue;
      const fixed = (p: number) => (o.top !== false && p === hi) || (o.bass !== false && p === lo);
      const hand = (p: number) => (g.find((n) => n.pitch === p)!.hand === 'L' ? 'L' : 'R');
      // the copies that may go: the other hand first, then the inner copy furthest from the kept one
      const free = pitches.filter((p) => !fixed(p)).sort((a, b) => (hand(a) === keep ? 1 : 0) - (hand(b) === keep ? 1 : 0));
      let need = pitches.length - 1;
      for (const p of free) {
        if (need <= 0) break;
        for (const n of g) if (n.pitch === p) drop.add(n);
        if (o.sustain && hand(p) === 'R') runs.push({ beat, pitch: p, set: rhSet(beat) });
        need--;
      }
    }
  }
  if (runs.length) {
    const beats = [...byBeat.keys()].filter((b) => rhSet(b) !== '').sort((x, y) => x - y);
    for (const r of runs) {
      const i0 = beats.indexOf(r.beat);
      for (const dir of [1, -1])
        for (let i = i0 + dir; i >= 0 && i < beats.length && rhSet(beats[i]) === r.set; i += dir)
          for (const n of byBeat.get(beats[i])!) if (n.hand !== 'L' && n.pitch === r.pitch) drop.add(n);
    }
  }
  if (drop.size) {
    const kept = notes.filter((n) => !drop.has(n));
    notes.length = 0;
    notes.push(...kept);
  }
  return notes;
}

/**
 * The pop / gospel tier rule as a shared pass (owner 2026-12-07; soulStyles.GOSPEL_DOUBLED_ROOT_KINDS is the same rule
 * inside k-gospel): above T2 a right-hand triad never repeats the left hand's bass — over its own root the RH's root
 * becomes the 9 (C: E–G–C → E–G–D), over its 3rd (a slash bass) the RH's 3rd becomes the 9, over its 5th the RH's 5th
 * becomes the 6 (C/G: C–E–A) — the nearest such pitch, a step away. The bass is the lowest LH note struck or still
 * sounding at the RH onset. `keepTop`: the RH top note is the melody and is never changed. Mutates `notes`.
 */
export function nineForDoubled<N extends LNote & { dur?: number }>(notes: N[], o: { keepTop?: boolean } = {}): N[] {
  const pcOf = (p: number) => ((p % 12) + 12) % 12;
  const key = (b: number) => Math.round(b * 1000) / 1000;
  const rh = new Map<number, N[]>();
  for (const n of notes) if (n.hand !== 'L') (rh.get(key(n.beat)) ?? rh.set(key(n.beat), []).get(key(n.beat))!).push(n);
  const beats = [...rh.keys()].sort((a, b) => a - b);
  const near = (b: number | undefined, p: number) => (b === undefined ? 0 : Math.min(...rh.get(b)!.map((n) => Math.abs(n.pitch - p))));
  for (const [beat, ns] of rh) {
    const ps = [...new Set(ns.map((n) => n.pitch))].sort((a, b) => a - b);
    const pcs = [...new Set(ps.map(pcOf))];
    if (ps.length !== 3 || pcs.length !== 3) continue;
    // the triad's root: the pitch class with a 5th above it and a major or minor 3rd
    const root = pcs.find((r) => pcs.includes(pcOf(r + 7)) && (pcs.includes(pcOf(r + 4)) || pcs.includes(pcOf(r + 3))));
    if (root === undefined) continue;
    const lh = notes.filter((n) => n.hand === 'L' && (key(n.beat) === beat || (n.beat < beat - 1e-6 && n.beat + (n.dur ?? 0) > beat + 1e-6)));
    if (!lh.length) continue;
    const bassPc = pcOf(Math.min(...lh.map((n) => n.pitch)));
    if (!pcs.includes(bassPc)) continue;
    const role = pcOf(bassPc - root);
    const toPc = role === 7 ? pcOf(root + 9) : pcOf(root + 2);
    const from = ps.find((p) => pcOf(p) === bassPc)!;
    if (o.keepTop && from === ps[2]) continue;
    const to0 = role === 0 ? from + 2 : [from - 2, from - 1, from + 1, from + 2].find((x) => pcOf(x) === toPc);
    if (to0 === undefined) continue;
    // the new tone a step away, or an octave from there when that sits nearer the RH chords before and after it
    const bi = beats.indexOf(beat);
    const cost = (x: number) => near(beats[bi - 1], x) + near(beats[bi + 1], x) + Math.abs(x - to0) / 12;
    const to = [to0, to0 - 12, to0 + 12]
      .filter((x) => !ps.includes(x) && x >= ps[0] - 12 && x <= ps[2] + 12 && !(o.keepTop && x > ps[2]))
      .sort((a, b) => cost(a) - cost(b))[0];
    if (to === undefined) continue;
    for (const n of ns) if (n.pitch === from) n.pitch = to;
  }
  return notes;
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
    // (the hand's own held notes that it strikes again as written are no obstacle: a re-struck common tone)
    const others = (beat: number, own: number[]) =>
      notes
        .filter((n) => (handOf(n) !== hand && key(n.beat) === beat) || (key(n.beat) < beat && n.beat + ((n as { dur?: number }).dur ?? 0) > beat + 1e-6 && !(handOf(n) === hand && own.includes(n.pitch))))
        .map((n) => n.pitch);
    type C = { v: number[]; m: number[]; i: number };
    // 'auto': the top is the melody when the hand also plays single notes (a line with chords under some of its notes)
    const all = [...byBeat.values()].map((ns) => new Set(ns.map((n) => pcOf(n.pitch))).size);
    const keepTop = o.keepTop === 'auto' ? all.filter((x) => x === 1).length >= 0.25 * all.length : !!o.keepTop;
    const info = evs.map((e, i) => {
      const ps = e.ps;
      const oth = others(e.beat, ps);
      const opp = notes.filter((n) => handOf(n) !== hand && key(n.beat) === e.beat).map((n) => n.pitch);
      const lo = hand === 'L' ? (o.lhLo ?? 33) : Math.max(43, ...opp.map((p) => p + 1));
      const hi = hand === 'L' ? Math.min(o.lhHi ?? 74, ...opp.map((p) => p - 1)) : 88;
      const bassLed = hand === 'L' && (ps.length >= 3 || ps[1] - ps[0] >= 7);
      const fixTop = hand === 'R' && keepTop;
      const span = ps[ps.length - 1] - ps[0];
      const out: C[] = [];
      const whole = o.wholeHands ? o.wholeHands.includes(hand) : o.whole;
      if (whole || ps.length > 6) {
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
            // one hand's reach: a LH two-note grip (root–7th / root–10th) a 10th at most, unless it came wider
            if (v[v.length - 1] - v[0] > (hand === 'L' && v.length === 2 ? Math.max(span, 16) : Math.max(span, 12) + (bassLed ? 12 : 0))) return;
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
      if (info[c.i].bassLed && !(o.wholeHands ? o.wholeHands.includes(hand) : o.whole)) x = x.slice(1);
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
