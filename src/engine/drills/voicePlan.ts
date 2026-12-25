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

/**
 * Low interval limits: below these pitches an interval of that size sounds muddy (Berklee College of Music glossary, "low interval
 * limit": the lowest point of an interval, minor 2nd to major 10th, below which it starts to sound muddy; a guideline, not an
 * absolute; the chart itself, e.g. robin-hoffmann.com/dfsb/low-interval-limits, is an image). The published charts differ (one
 * Sweetwater copy puts the minor 3rd at C2-E♭2 and the minor 2nd at E2-F2, an octave under the values here), so the table below is
 * the stricter one the coordinator specified on 2026-12-17 and could NOT be checked against the printed chart: it is one table to change.
 * The lowest allowed pitch of the LOWER note, by the interval's size in semitones (a compound interval takes its simple interval's
 * limit; an octave has none): m2 E3, M2 E♭3, m3 C3, M3 B♭2, P4 B♭2, tritone B♭2, P5 B♭1, m6 / M6 F2, m7 / M7 F2.
 */
export const LOW_INTERVAL_LIMIT: Record<number, number> = { 1: 52, 2: 51, 3: 48, 4: 46, 5: 46, 6: 46, 7: 34, 8: 41, 9: 41, 10: 41, 11: 41 };
/**
 * Do the ADJACENT voices of a low voicing keep the limits? The one exception the jazz-piano literature documents is the shell idiom
 * (Bud Powell, the stride left hand: A1-G2, A1-C♯3): the 7th or the 10th directly above the root may sit as low as the root. A 3rd
 * directly above a low root is not allowed.
 */
export function lowIntervalsOk(v: number[], rootIdiom = true): boolean {
  for (let i = 0; i + 1 < v.length; i++) {
    const d = v[i + 1] - v[i];
    if (d <= 0 || d % 12 === 0) continue;
    if (i === 0 && rootIdiom && [10, 11, 15, 16].includes(d)) continue;
    if (v[i] < LOW_INTERVAL_LIMIT[d % 12]) return false;
  }
  return true;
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
  /** The left hand has no bass voice (rootless / guide-tone / drop voicings): every LH voice is led and measured. */
  noBass?: boolean;
  /** The left hand keeps the low interval limits between adjacent voices (lowIntervalsOk): the shells. */
  lowLimits?: boolean;
  /** The left hand may change register (a leap) on the onset at this beat: a phrase opens there (owner 2026-12-18); nowhere else. */
  openAt?: (beat: number) => boolean;
}

type LNote = { pitch: number; beat: number; hand?: string; /** The hand's top voice, or a written accent. */ accent?: boolean };

const OPT = new Map<number | string, number>();
const pcm = (n: number) => ((n % 12) + 12) % 12;
/** The smallest largest move reaching chord b's pitch classes from chord a (any assignment, any octave): the sweep's optimum. */
export function pcOptimum(a: number[], b: number[]): number {
  const m = pcm;
  // the memo's key: the two pitch-class lists as one number (digits of base 13, a pitch class + 1, so a length shows); built
  // without allocating (the sweep asks this of every pair of candidate voicings, 14 s of a build as strings)
  let k: number | string;
  if (a.length + b.length <= 13) {
    let n = 0;
    for (let i = 0; i < a.length; i++) n = n * 13 + m(a[i]) + 1;
    n *= 13;
    for (let i = 0; i < b.length; i++) n = n * 13 + m(b[i]) + 1;
    k = n;
  } else k = a.map(m).join() + '|' + b.map(m).join();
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
/** Does the change a -> b leap as the sweep measures it (a voice moves a 4th or more where a smaller move would do)? */
export function leaps(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const x = [...a].sort((p, q) => p - q);
  const y = [...b].sort((p, q) => p - q);
  const mx = Math.max(...x.map((p, i) => Math.abs(p - y[i])));
  return mx >= 5 && mx > pcOptimum(x, y);
}
/**
 * Is there a path through the per-chord candidates (each a full set of voices, the melody included) in which no change leaps?
 * The whole form is searched at once (reachability over the chords), so a greedy choice cannot hide a leap-free plan and a
 * form whose melody leaves one only through a leap is known before an item is built (the item then stays out).
 */
export function leapFreeExists(cands: number[][][]): boolean {
  if (!cands.length || cands.some((c) => !c.length)) return false;
  let reach = cands[0].map(() => true);
  for (let k = 1; k < cands.length; k++) {
    reach = cands[k].map((v) => cands[k - 1].some((u, j) => reach[j] && !leaps(u, v)));
    if (!reach.some(Boolean)) return false;
  }
  return reach.some(Boolean);
}
/**
 * The price of a voice re-placed away from where it was written, per semitone per chord: low enough that a passage
 * may sit an octave from its written register for a whole chorus rather than leap back (the register stall: at 0.15
 * a leap was cheaper than a dozen re-placed chords). The left hand only: the right hand, led first, keeps its written
 * register (0.15), so the comping under it is not squeezed.
 */
const DRIFT = 0.03;
/** The summed move, plus a heavy price when the change leaps as the sweep measures it (a 4th or more, where less would do). */
function leadCost(a: number[], b: number[], leapOk = false): number {
  let t = 0;
  let mx = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i]);
    t += d;
    mx = Math.max(mx, d);
  }
  // (two voicings of one size never need a move over a tritone: the best assignment's largest move is at most 6, so a voice
  // that moved 7 or more leaps without asking)
  return t + (!leapOk && mx >= 5 && (mx > 6 && a.length === b.length ? true : mx > pcOptimum(a, b)) ? 40 : 0);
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
 * The ballad shells alternate (owner 2026-12-08): a LH root + guide-tone grip takes the 7th (root–7th) or the 3rd as a
 * 10th (root–10th) chord by chord, whichever keeps the LH's top voice moving least over the progression (planned at
 * once) — with one shape on every chord over roots by 5ths the top would leap a 4th or 5th each change. When the LH
 * takes the guide tone the RH chord held, the RH's copy becomes the other guide tone (its nearest pitch), so the chord
 * stays complete and nothing doubles; a RH that plays a line (one note) is left alone. `chordAt` gives the chord's root
 * and intervals at a beat (the chart), else the guide tones are read from the onset's own notes. Mutates `notes`.
 */
/** Where the RH's copy of the LH's new guide tone `pc` goes: the nearest `other` (a step to a tritone away) above the LH top `up`. */
function guideTo(rh: LNote[], pc: number, other: number, up: number): number | undefined {
  const pcOf = (p: number) => ((p % 12) + 12) % 12;
  const from = rh.find((n) => pcOf(n.pitch) === pc)?.pitch;
  if (from === undefined) return undefined;
  const taken = new Set(rh.map((n) => n.pitch));
  return [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6].map((x) => from + x).find((x) => pcOf(x) === other && !taken.has(x) && x > up);
}
export function guideShells<N extends LNote>(notes: N[], chordAt?: (beat: number) => { root: number; iv: number[] } | undefined): N[] {
  const pcOf = (p: number) => ((p % 12) + 12) % 12;
  const key = (b: number) => Math.round(b * 1000) / 1000;
  const byBeat = new Map<number, N[]>();
  for (const n of notes) (byBeat.get(key(n.beat)) ?? byBeat.set(key(n.beat), []).get(key(n.beat))!).push(n);
  const beats = [...byBeat.keys()].sort((a, b) => a - b);
  type Opt = { up: number; pc: number; other: number; orig: boolean };
  const evs: { beat: number; bass: N; upper: N; rh: N[]; opts: Opt[] }[] = [];
  for (const b of beats) {
    const ns = byBeat.get(b)!;
    const lh = ns.filter((n) => n.hand === 'L').sort((x, y) => x.pitch - y.pitch);
    if (lh.length !== 2 || new Set(lh.map((n) => n.pitch)).size !== 2) continue;
    const [bass, upper] = lh;
    const r = pcOf(bass.pitch);
    const rh = ns.filter((n) => n.hand !== 'L');
    const pcs = new Set(ns.map((n) => pcOf(n.pitch)));
    const c0 = chordAt?.(b);
    const ch = c0 && pcOf(c0.root) === r ? c0 : undefined;
    const has = (iv: number) => (ch ? ch.iv.some((x) => pcOf(x) === iv) : pcs.has(pcOf(r + iv)));
    const i3 = [4, 3].find(has);
    const i7 = [11, 10, 9].find(has);
    if (i3 === undefined || i7 === undefined) continue;
    const u = pcOf(upper.pitch - r);
    if (u !== i3 && u !== i7) continue;
    const line = new Set(rh.map((n) => n.pitch)).size <= 1;
    const rhPcs = new Set(rh.map((n) => pcOf(n.pitch)));
    const opts: Opt[] = [];
    for (const [iv, oth] of [[i7, i3], [i3, i7]] as const) {
      const up = bass.pitch + (iv === i3 ? 12 + i3 : i7);
      // below the RH (its copy of this guide tone moves to the other one, so it does not count)
      const rest = rh.filter((n) => pcOf(n.pitch) !== pcOf(r + iv)).map((n) => n.pitch);
      if (up >= Math.min(999, ...rest)) continue;
      // the chord stays complete: the RH holds the other guide tone, or holds this one (it becomes the other), or plays a line
      if (!line && !rhPcs.has(pcOf(r + oth)) && !rhPcs.has(pcOf(r + iv))) continue;
      // ... and the RH copy of this guide tone has a place for the other one above the LH (else it would double)
      if (up !== upper.pitch && !rhPcs.has(pcOf(r + oth)) && rh.some((n) => pcOf(n.pitch) === pcOf(r + iv)) && guideTo(rh, pcOf(r + iv), pcOf(r + oth), up) === undefined) continue;
      opts.push({ up, pc: pcOf(r + iv), other: pcOf(r + oth), orig: up === upper.pitch });
    }
    if (!opts.some((o) => o.orig)) opts.push({ up: upper.pitch, pc: pcOf(upper.pitch), other: -1, orig: true });
    evs.push({ beat: b, bass, upper, rh, opts });
  }
  if (evs.length < 2) return notes;
  const plan = planAll(
    evs.map((e) => e.opts),
    (a, b) => {
      const d = Math.abs(a.up - b.up);
      return d + (d >= 5 ? 40 : 0) + (b.orig ? 0 : 0.5);
    },
    (o) => (o.orig ? 0 : 0.5),
  );
  plan.forEach((o, i) => {
    const e = evs[i];
    if (o.orig) return;
    e.upper.pitch = o.up;
    // the RH's copy of the LH's new guide tone becomes the other guide tone, through the run of that RH chord
    const copies = e.rh.filter((n) => pcOf(n.pitch) === o.pc);
    if (!copies.length || o.other < 0 || e.rh.some((n) => pcOf(n.pitch) === o.other)) return;
    const from = copies[0].pitch;
    const to = guideTo(e.rh, o.pc, o.other, o.up);
    if (to === undefined) return;
    const set = e.rh.map((n) => n.pitch).sort((x, y) => x - y).join();
    const bi = beats.indexOf(e.beat);
    for (let j = bi; j < beats.length; j++) {
      const rhj = byBeat.get(beats[j])!.filter((n) => n.hand !== 'L');
      if (j > bi && (byBeat.get(beats[j])!.some((n) => n.hand === 'L') || rhj.map((n) => n.pitch).sort((x, y) => x - y).join() !== set)) break;
      for (const n of rhj) if (n.pitch === from) n.pitch = to;
    }
  });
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
    // (each note's hand, onset key and end are found once for the hand's pass: they were found again at every onset)
    const nHand = notes.map(handOf);
    const nKey = notes.map((n) => key(n.beat));
    const nEnd = notes.map((n) => n.beat + ((n as { dur?: number }).dur ?? 0));
    const others = (beat: number, own: number[]) => {
      const out: number[] = [];
      for (let q = 0; q < notes.length; q++) {
        const n = notes[q];
        if ((nHand[q] !== hand && nKey[q] === beat) || (nKey[q] < beat && nEnd[q] > beat + 1e-6 && !(nHand[q] === hand && own.includes(n.pitch)))) out.push(n.pitch);
      }
      return out;
    };
    // (`d`: the candidate's distance from the written chord, `x`: the voices measured; both read in every price of the plan,
    // so each is found once)
    type C = { v: number[]; m: number[]; i: number; d?: number; x?: number[] };
    // 'auto': the top is the melody when the hand also plays single notes (a line with chords under some of its notes)
    const all = [...byBeat.values()].map((ns) => new Set(ns.map((n) => pcOf(n.pitch))).size);
    const keepTop = o.keepTop === 'auto' ? all.filter((x) => x === 1).length >= 0.25 * all.length : !!o.keepTop;
    const info = evs.map((e, i) => {
      const ps = e.ps;
      const oth = others(e.beat, ps);
      const opp: number[] = [];
      for (let q = 0; q < notes.length; q++) if (nHand[q] !== hand && nKey[q] === e.beat) opp.push(notes[q].pitch);
      const lo = hand === 'L' ? (o.lhLo ?? 33) : Math.max(43, ...opp.map((p) => p + 1));
      const hi = hand === 'L' ? Math.min(o.lhHi ?? 74, ...opp.map((p) => p - 1)) : 88;
      const bassLed = hand === 'L' && !o.noBass && (ps.length >= 3 || ps[1] - ps[0] >= 7);
      const fixTop = hand === 'R' && keepTop;
      const span = ps[ps.length - 1] - ps[0];
      const out: C[] = [];
      const whole = o.wholeHands ? o.wholeHands.includes(hand) : o.whole;
      // (a chord the plan could not voice inside the limits without a leap keeps its written shape: the leap-free path comes first)
      const keepLow = hand === 'L' && !!o.lowLimits && lowIntervalsOk(ps);
      if (whole || ps.length > 6) {
        for (const sh of [-24, -12, 0, 12, 24]) {
          const v = ps.map((p) => p + sh);
          if (v[0] >= lo && v[v.length - 1] <= hi && !v.some((p) => oth.includes(p))) out.push({ v, m: v, i });
        }
      } else {
        const shifts = ps.map((_, j) => (fixTop && j === ps.length - 1 ? [0] : [-12, 0, 12]));
        const acc: number[] = [];
        const rec = (j: number) => {
          if (j === ps.length) {
            // (the checks that read only the lowest and the highest voice come before the sorted copy is made)
            let min = acc[0];
            let max = acc[0];
            for (let q = 1; q < acc.length; q++) {
              if (acc[q] < min) min = acc[q];
              if (acc[q] > max) max = acc[q];
            }
            if (bassLed && min !== acc[0]) return; // the bass stays the lowest note
            if (bassLed && acc.length === 2 && max - min < 7) return;
            if (fixTop && max !== acc[acc.length - 1]) return;
            // one hand's reach: a LH two-note grip (root–7th / root–10th) a 10th at most, unless it came wider
            if (max - min > (hand === 'L' && acc.length === 2 ? Math.max(span, 16) : Math.max(span, 12) + (bassLed ? 12 : 0))) return;
            const v = [...acc].sort((a, b) => a - b);
            if (new Set(v).size !== v.length) return;
            if (v[0] < lo || v[v.length - 1] > hi) return;
            if (v.some((p) => oth.includes(p))) return;
            if (hand === 'L' && o.lowLimits && keepLow && !lowIntervalsOk(v)) return;
            out.push({ v, m: [...acc], i });
            return;
          }
          for (const s of shifts[j]) {
            const p = ps[j] + s;
            // (no leaf below can pass: a voice outside the hand's range, on a pitch the other hand holds, or taken already)
            if (p < lo || p > hi || oth.includes(p)) continue;
            let taken = false;
            for (let q = 0; q < j; q++) if (acc[q] === p) taken = true;
            if (taken) continue;
            acc[j] = p;
            rec(j + 1);
          }
        };
        rec(0);
      }
      const dist = (c: C) => (c.d ??= c.m.reduce((t, p, j) => t + Math.abs(p - ps[j]), 0));
      const seen = new Set<string>();
      const list = out.filter((c) => {
        const k = c.v.join();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).sort((a, b) => dist(a) - dist(b)).slice(0, 20);
      return { list: list.length ? list : [{ v: ps, m: ps, i }], bassLed, dist };
    });
    // the measured voices: the bass is free when it leads (as the sweep measures), the melody on top is free
    const meas = (c: C) => {
      if (c.x) return c.x;
      let x = c.v;
      if (info[c.i].bassLed && !(o.wholeHands ? o.wholeHands.includes(hand) : o.whole)) x = x.slice(1);
      if (hand === 'R' && keepTop && x.length >= 2) x = x.slice(0, -1);
      return (c.x = x);
    };
    // (a phrase opening: asked once of each onset, not of each pair of candidates)
    const opens = evs.map((e) => hand === 'L' && !!o.openAt?.(e.beat));
    const plan = planAll<C>(
      info.map((x) => x.list),
      (a, b) => {
        const drift = (hand === 'L' ? DRIFT : 0.15) * info[b.i].dist(b);
        if (a.v.length !== b.v.length) return drift;
        const ma = meas(a);
        const mb = meas(b);
        const bass = info[b.i].bassLed ? 0.25 * Math.abs(a.v[0] - b.v[0]) : 0;
        // (one grip bass-led and the other not — a 5th, then a 4th: both measured above their lowest note)
        const ok = opens[b.i];
        return (ma.length === mb.length ? leadCost(ma, mb, ok) : leadCost(a.v.slice(1), b.v.slice(1), ok)) + bass + drift;
      },
      (c) => (hand === 'L' ? DRIFT : 0.15) * info[c.i].dist(c),
    );
    plan.forEach((c, i) => {
      const e = evs[i];
      const map = new Map(e.ps.map((p, j) => [p, c.m[j]]));
      // (the top voice's flag stays with the top: a note that was on top and moved inside the chord took it along, 2026-12-24)
      const led = e.ns.length > 1 && e.ns.every((n) => !!n.accent === (n.pitch === e.ps[e.ps.length - 1]));
      for (const n of e.ns) n.pitch = map.get(n.pitch) ?? n.pitch;
      if (led) {
        const top = Math.max(...e.ns.map((n) => n.pitch));
        for (const n of e.ns) if (n.pitch === top) n.accent = true;
        else delete n.accent;
      }
    });
  }
  return notes;
}
