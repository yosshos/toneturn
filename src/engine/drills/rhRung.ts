// SPEC-LH-FOUNDATIONS v0.2 §12.2–§12.3: the right-hand ladder over an LH pattern. One writer for every rung (R1–R3), one
// spec field (`rung`), applied once in generate() after the source item's whole pipeline, beside the part filter: keep
// the source's LH notes, write the RH from the source's chord timeline (`Drill.chords`), hands together. The id gains
// `:r<n>` (itemIdOf), so a rung item never shares a pass with its source. Chord tones and guide tones only: rules over the
// chart, no composed melody (memory no-claude-composed-music).
// Owner 2026-12-18: the two hands never sound the same pitch class. The RH completes what the LH voicing lacks, in one
// order (`order`): 3rd, 7th, 9th, 5th, root, 13th — LH shell 1-7 → RH 3 + 9; LH 1-3 / a tenth → RH 7 + 9; rootless A
// (7-3-13) → RH 9 + 5; rootless B (3-7-9) → RH 5 + root; a four-note LH → one RH colour tone. LH + RH = 4 or 5 notes
// (a lone LH bass: the RH dyad, 3 notes). The 9th and the 13th come from the voicing engine's tensions table in context
// (tensions.ts: a dominant into a minor chord takes ♭9 / ♭13). A 6th chord: its 5th in the 7th's place, never the 6th
// (taught later in Harmony, LF8). A tension the LH already sounds keeps its slot (no 9 beside a ♭9).
//   R1  one tone a chord, held: the 3rd or the 7th (a triad: the 3rd or the 5th) the LH leaves free, each the nearest to
//       the last. Option 0 whole (a note a chord), option 1 struck again on 1 and 3.
//   R2  the dyad that completes the LH voicing (over a lone bass: 3 and 7) in the RH register. Option 0 halves,
//       1 quarters, 2 the Charleston.
//   R3  a short line. Option 0 the guide-tone line (its two first free tones in halves), option 1 the chord-tone
//       arpeggio up in quarters from the lowest tone the LH leaves (over a root: 3-5-7-9). (Chord melody's R3 is the
//       head's top line over the LH: the part filter's 'L+top', part.ts.)

import type { Drill, DrillSpec, ExpNote } from './types';
import type { HarmonySpan } from './chordSymbols';
import { itemIdOf } from './generate';
import { vchord } from '../voicing/chord';
import { fits, rolesByInterval } from '../voicing/tensions';

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
type T2 = { en: string; he: string };

export const RUNG_T: Record<1 | 2 | 3, T2> = {
  1: { en: 'RH: one guide tone a chord', he: 'יד ימין: צליל מנחה אחד לכל אקורד' },
  2: { en: 'RH: guide tones in rhythm', he: 'יד ימין: צלילים מנחים בקצב' },
  3: { en: 'RH: a short line', he: 'יד ימין: קו קצר' },
};

/**
 * The RH's tones for a chord, as intervals above the root, in the order it takes them (owner 2026-12-18): the 3rd, the 7th
 * (a 6th chord's 6th, a triad's 5th), the 9th, the 5th, the root, the 13th. The 9th and the 13th are the voicing engine's
 * (tensions.ts, in context: the written tension first, then the available one — a dominant into a minor chord: ♭9, ♭13);
 * a tension sits above the octave (14, 21) so an arpeggio climbs to it. `guides` are the chord-defining tones (3rd, 7th).
 * A 6th chord takes its 5th in the 7th's place and never the 6th (the added 6th is taught later in Harmony: LF8).
 */
export function rhOrder(c: Pick<HarmonySpan, 'root' | 'iv'>, next?: Pick<HarmonySpan, 'root' | 'iv'>): { ivs: number[]; guides: number[]; core: number[] } {
  const v = vchord(c.root, c.iv);
  const roles = rolesByInterval(v, next ? { next: vchord(next.root, next.iv) } : {});
  const pick = (xs: number[]) => xs.find((x) => v.written.includes(x)) ?? xs.find((x) => roles[x] === 'available') ?? xs.find((x) => fits(roles[x]));
  const third = v.ints.find((x) => x >= 2 && x <= 5);
  const fifth = v.ints.find((x) => x >= 6 && x <= 8);
  const sev = v.six ? fifth : v.ints.find((x) => x >= 9) ?? fifth;
  const nine = pick([2, 1, 3]);
  const thirteen = v.six ? undefined : pick([9, 8]);
  const up = (x: number | undefined) => (x === undefined || x === sev || x === third ? x : x + 12);
  const all = [third, sev, up(nine), fifth, 0, up(thirteen)].filter((x): x is number => x !== undefined);
  const ivs = all.filter((x, i) => all.findIndex((y) => mod12(y) === mod12(x)) === i);
  return { ivs, guides: [third, sev].filter((x): x is number => x !== undefined), core: v.ints };
}
/**
 * The one RH voice-leading step (D9): the pitch in [lo, hi] of one of `pcs` nearest `p` (the lower on a tie), never
 * `avoid` while another fits. The rungs, accomp-18's stride melody (genStrideMelody) and the form lines (genFormLine)
 * all choose their notes with it.
 */
export function nearestIn(pcs: number[], p: number, lo: number, hi: number, avoid?: number): number {
  let best = NaN;
  for (let q = lo; q <= hi; q++) {
    if (!pcs.includes(mod12(q))) continue;
    if (Number.isNaN(best)) best = q;
    const better = (q !== avoid && best === avoid) || ((q !== avoid || best === avoid) && Math.abs(q - p) < Math.abs(best - p));
    if (better) best = q;
  }
  return best;
}
const nearest = (pc: number, near: number, lo: number, hi: number): number => nearestIn([mod12(pc)], near, lo, hi);

/**
 * The LH a rung keeps. A block-chord source (Harmony's hm- kinds, Q2: the bass with the drop's dropped voice) follows a
 * melody the rung no longer plays, so its upper LH voice is set in the octave nearest the one before (the same pitch
 * class, voice-leading by default) and never repeats the bass's pitch class at that onset. Any other source's LH stays
 * as written (a stride's octave bass is the texture).
 */
function blockLH(src: Drill): ExpNote[] {
  const lh = src.notes.filter((n) => n.hand === 'L').map((n) => ({ ...n }));
  if (!src.spec.kind.startsWith('hm-')) return lh;
  const out: ExpNote[] = [];
  let up: number | null = null;
  let lastBass: number | null = null;
  const beats = [...new Set(lh.map((n) => Math.round(n.beat * 1000) / 1000))].sort((a, b) => a - b);
  for (const b of beats) {
    const g = lh.filter((n) => Math.abs(n.beat - b) < 1e-3).sort((x, y) => x.pitch - y.pitch);
    const bass = g[0];
    // the bass in the octave nearest the bass before (a block source jumps it with the melody's register)
    if (lastBass !== null) {
      const ref: number = lastBass;
      const bo = [-12, 0, 12].map((o) => bass.pitch + o).filter((p) => p >= 33 && p <= 52);
      if (bo.length) bass.pitch = bo.sort((x, y) => Math.abs(x - ref) - Math.abs(y - ref))[0];
    }
    lastBass = bass.pitch;
    out.push(bass);
    for (const n of g.slice(1)) {
      if (mod12(n.pitch) === mod12(bass.pitch)) continue;
      {
        // the first upper voice a 10th or so above the bass, then each the nearest to the one before
        const ref: number = up ?? bass.pitch + 9;
        const opts = [-24, -12, 0, 12, 24].map((o) => n.pitch + o).filter((p) => p > bass.pitch + 2 && p <= 67);
        if (opts.length) n.pitch = opts.sort((x, y) => Math.abs(x - ref) - Math.abs(y - ref))[0];
      }
      up = n.pitch;
      out.push(n);
    }
  }
  return out;
}

export function rungOf(src: Drill, spec: DrillSpec): Drill {
  const rung = spec.rung!;
  const harm = (src.chords ?? []).filter((c) => c.beat < src.beats - 1e-6);
  if (!harm.length) throw new Error(`rung ${rung}: ${src.itemId} has no chord timeline (Drill.chords)`);
  const op = spec.rungOp ?? 0;
  const lh = blockLH(src);
  const lhTop = lh.length ? Math.max(...lh.map((n) => n.pitch)) : 55;
  const lo = Math.max(60, lhTop + 1);
  const hi = lo + 16;
  const end = src.beats;
  const meter = src.meter || 4;
  const spanEnd = (c: HarmonySpan) => Math.min(end, c.beat + c.beats);
  const at = (b: number) => harm.find((c) => b >= c.beat - 1e-6 && b < spanEnd(c) - 1e-6);
  const rh: ExpNote[] = [];
  let cid = Math.max(0, ...src.notes.map((n) => n.chordId ?? 0)) + 1000;
  const sets: NonNullable<Drill['goal']['chordSets']> = [];
  let last = lo + 7;
  let prev: number[] | null = null;
  // the pitch classes the LH sounds while an RH note lasts (struck or held): the RH never sounds one of them (owner
  // 2026-12-18: no pitch class in both hands)
  const lhOver = (beat: number, dur: number) => new Set(lh.filter((n) => n.beat < beat + dur - 1e-6 && n.beat + n.dur > beat + 1e-6).map((n) => mod12(n.pitch)));
  const nextOf = (c: HarmonySpan) => harm[harm.indexOf(c) + 1];
  /** The chord's tones the LH leaves free over [beat, beat + dur), in the RH's order (`rhOrder`), as intervals; `need`:
   *  the guide tones among them (the RH must sound them); `lhN`: how many pitch classes the LH sounds. */
  const rhFree = (c: HarmonySpan, beat: number, dur: number) => {
    const { ivs, guides: g, core } = rhOrder(c, nextOf(c));
    const busy = lhOver(beat, dur);
    // a tension the LH already sounds keeps its slot: no second 9th (9 over ♭9) or 13th beside it
    const lhTen = [...busy].map((p) => mod12(p - c.root)).filter((r) => !core.includes(r));
    const slot = (r: number) => (r <= 3 ? 9 : r === 8 || r === 9 ? 13 : 0);
    const taken = new Set(lhTen.map(slot));
    const free = ivs.filter((x) => !busy.has(mod12(c.root + x)) && !(x > 12 && taken.has(slot(mod12(x)))));
    return { free: free.length ? free : ivs, need: g.filter((x) => free.includes(x)), lhN: busy.size };
  };
  /** A single-tone rung's tones (R1, R3): the chord's own tones the LH leaves free first, a tension only after them. */
  const chordFirst = (xs: number[]) => [...xs.filter((x) => x < 12), ...xs.filter((x) => x >= 12)];
  const rhPcs = (c: HarmonySpan, beat: number, dur: number): number[] => chordFirst(rhFree(c, beat, dur).free).map((x) => mod12(c.root + x));
  const one = (beat: number, dur: number, c: HarmonySpan, which?: 0 | 1) => {
    const ps = rhPcs(c, beat, dur);
    // the guide-tone line alternates its first two free tones (3rd and 7th unless the LH strikes one)
    // (the second half moves to a tone other than the first half's, so the line moves inside the chord)
    const want = which === undefined ? ps.slice(0, 2) : which === 0 ? [ps[0]] : [ps.find((x) => x !== mod12(last)) ?? ps[0]];
    const p = want.map((pc) => nearest(pc, last, lo, hi)).sort((a, z) => Math.abs(a - last) - Math.abs(z - last))[0];
    last = p;
    prev = null;
    rh.push({ pitch: p, beat, dur, hand: 'R' });
  };
  /** The tones that complete the LH voicing (owner 2026-12-18): two (one over a four-note LH: the missing guide tone,
   *  else a colour tone), each voice the smallest move from the dyad before (D9 for two voices), inside the RH register. */
  const dyad = (beat: number, dur: number, c: HarmonySpan) => {
    const { free: fi, need, lhN } = rhFree(c, beat, dur);
    const free = fi.map((x) => mod12(c.root + x));
    const needPc = need.map((x) => mod12(c.root + x));
    let ps: number[];
    if (lhN >= 4 || free.length < 2) {
      // a four-note LH: one RH tone — a guide tone the LH lacks, else the first colour tone (9th, 13th), else the order
      const colour = fi.filter((x) => x > 12).map((x) => mod12(c.root + x));
      ps = [nearest(needPc[0] ?? colour[0] ?? free[0], last, lo, hi)];
    } else {
      // the register: above the LH, from a 3rd under middle C up to a 10th above the RH's own octave
      // (above the LH notes sounding at this onset, not the LH's highest note anywhere)
      const sounding = lh.filter((n) => n.beat < beat + 1e-6 && n.beat + n.dur > beat + 1e-6).map((n) => n.pitch);
      const dlo = Math.max(57, sounding.length ? Math.max(...sounding) + 1 : 57);
      const at = (pc: number) => Array.from({ length: hi + 3 - dlo + 1 }, (_, i) => dlo + i).filter((q) => mod12(q) === pc);
      const mid = prev ? (prev[0] + prev[1]) / 2 : last;
      let best: number[] = [];
      let cost = Infinity;
      // the first two free tones first; another pair of the first four only where they would leap (a 4th+), and only a
      // pair that keeps every guide tone the LH lacks (the RH completes the voicing)
      const f4 = free.slice(0, 4);
      const pairs = f4.flatMap((x, i) => f4.slice(i + 1).map((y) => [x, y] as const)).filter(([x, y]) => needPc.every((q) => q === x || q === y));
      pairs.forEach(([p0, p1], pi) => {
        for (const a of at(p0))
          for (const z of at(p1)) {
            if (Math.abs(a - z) > 12) continue;
            const pair = [Math.min(a, z), Math.max(a, z)];
            const move = prev ? Math.max(Math.abs(pair[0] - prev[0]), Math.abs(pair[1] - prev[1])) : 0;
            const k = (pi && move < 5 ? move + 3 : pi ? 99 : move) * 100 + Math.abs((pair[0] + pair[1]) / 2 - mid);
            if (k < cost) [cost, best] = [k, pair];
          }
      });
      ps = best;
      // the LH sounding high (a lead-in voicing) leaves no near place for both: the RH plays the one tone that stays near
      if (prev && Math.floor(cost / 100) >= 5) {
        const pv: number[] = prev;
        ps = [best.slice().sort((x, y) => Math.min(...pv.map((v) => Math.abs(v - x))) - Math.min(...pv.map((v) => Math.abs(v - y))))[0]];
      }
    }
    last = ps[0];
    // (a single tone keeps the dyad before as the voice-leading reference: the next dyad moves from it)
    if (ps.length === 2) prev = ps;
    const id = ps.length > 1 ? ++cid : undefined;
    for (const p of ps) rh.push({ pitch: p, beat, dur, hand: 'R', ...(id !== undefined ? { chordId: id } : {}) });
    if (id !== undefined) sets.push({ chordId: id, required: ps.map(mod12).sort((x, y) => x - y), allowed: ps.map(mod12).sort((x, y) => x - y) });
  };
  /** Onsets inside a span on a grid (`step` beats), each lasting to the next onset or the span's end. */
  const grid = (c: HarmonySpan, step: number): [number, number][] => {
    const out: [number, number][] = [];
    const e = spanEnd(c);
    for (let b = Math.ceil((c.beat - 1e-6) / step) * step; b < e - 1e-6; b += step) out.push([b, Math.min(step, e - b)]);
    if (!out.length || out[0][0] > c.beat + 1e-6) out.unshift([c.beat, Math.min(step, e - c.beat)]);
    return out;
  };
  if (rung === 1) {
    for (const c of harm) {
      // struck again on 1 and 3: the tone chosen at the chord's start, the same key each time (one tone a chord)
      if (op === 1)
        grid(c, 2).forEach(([b, d], i) => {
          // (the tone chosen free of the LH over the whole chord, as it sounds again)
          if (i === 0) {
            one(b, spanEnd(c) - c.beat, c);
            rh[rh.length - 1].dur = d;
          } else rh.push({ pitch: last, beat: b, dur: d, hand: 'R' });
        });
      else one(c.beat, spanEnd(c) - c.beat, c);
    }
  } else if (rung === 2) {
    if (op === 2) {
      // the Charleston: on 1 (a dotted quarter) and the "and" of 2, every bar, the chord sounding at each hit
      for (let bar = 0; bar * meter < end - 1e-6; bar++)
        for (const [h, d] of [[0, 1.5], [1.5, 0.5]] as const) {
          const b = bar * meter + h;
          const c = at(b);
          if (c && b < end - 1e-6) dyad(b, Math.min(d, end - b), c);
        }
    } else for (const c of harm) for (const [b, d] of grid(c, op === 1 ? 1 : 2)) dyad(b, d, c);
  } else {
    for (const c of harm) {
      if (op === 1) {
        // the chord's tones the LH leaves free over the whole chord, up from the lowest (over a root: 3-5-7-9)
        const up = chordFirst(rhFree(c, c.beat, spanEnd(c) - c.beat).free).slice(0, 4).sort((a, z) => a - z);
        const ts = up.map((x) => x - up[0]);
        for (let i = 0; ts.length < 4; i++) ts.push(ts[i] + 12);
        // its first tone in the octave above the LH, so the arpeggio stays near [lo, lo + 23]
        let base = nearest(c.root + up[0], last, lo, lo + 11);
        grid(c, 1).forEach(([b, d], i) => {
          if (i % 4 === 0 && i) base = nearest(c.root + up[0], last - 7, lo, lo + 11);
          const p = base + ts[i % 4];
          last = p;
          rh.push({ pitch: p, beat: b, dur: d, hand: 'R' });
        });
      } else grid(c, 2).forEach(([b, d], i) => one(b, d, c, (i % 2) as 0 | 1));
    }
  }
  // the source's LH as it is (its chord groups and sets), the RH written here
  const lhIds = new Set(lh.map((n) => n.chordId).filter((x): x is number => x !== undefined));
  const lhSets = (src.goal.chordSets ?? []).filter((c) => lhIds.has(c.chordId)).map((c) => {
    const held = [...new Set(lh.filter((n) => n.chordId === c.chordId).map((n) => mod12(n.pitch)))].sort((a, b) => a - b);
    return { ...c, required: held, allowed: held };
  });
  const goal = { ...src.goal, hands: true };
  for (const k of ['improv', 'phrase', 'playRest', 'rbr', 'ct', 'chordTonesOnBeats', 'free', 'freeComp', 'vl', 'pairVoicing'] as const) delete goal[k];
  // one chord group an onset: an RH note struck with an LH chord group joins that group (its pitch class in the set), so
  // the grader's chord window (analyze.ts align: one group per onset) reads both hands as the one voicing they sound
  const lhGroupAt = new Map<number, number>();
  for (const n of lh) if (n.chordId !== undefined && lhSets.some((c) => c.chordId === n.chordId)) lhGroupAt.set(Math.round(n.beat * 1000), n.chordId);
  const merged = new Set<number>();
  for (const n of rh) {
    const g = lhGroupAt.get(Math.round(n.beat * 1000));
    if (g === undefined) continue;
    if (n.chordId !== undefined) merged.add(n.chordId);
    n.chordId = g;
    const set = lhSets.find((c) => c.chordId === g)!;
    const pcs = [...new Set([...set.required, mod12(n.pitch)])].sort((a, z) => a - z);
    set.required = pcs;
    set.allowed = [...new Set([...set.allowed, ...pcs])].sort((a, z) => a - z);
  }
  const rhSets = sets.filter((c) => !merged.has(c.chordId));
  // and an LH note with no chord set (a bass, a tenth graded note by note) struck with an RH dyad joins the dyad's group
  const keep = lh.map((n) => ({ ...n }));
  for (const set of rhSets) {
    const at = rh.find((n) => n.chordId === set.chordId)!.beat;
    for (const n of keep)
      if ((n.chordId === undefined || !lhSets.some((c) => c.chordId === n.chordId)) && Math.abs(n.beat - at) < 1e-6) {
        n.chordId = set.chordId;
        set.required = [...new Set([...set.required, mod12(n.pitch)])].sort((a, z) => a - z);
        set.allowed = [...new Set([...set.allowed, mod12(n.pitch)])].sort((a, z) => a - z);
      }
  }
  const allSets = [...lhSets, ...rhSets];
  if (allSets.length) goal.chordSets = allSets;
  else delete goal.chordSets;
  const out: Drill = {
    ...src,
    spec: { ...src.spec, hands: 'RL', rung, ...(spec.rungOp ? { rungOp: spec.rungOp } : {}) },
    itemId: itemIdOf({ ...spec, hands: 'RL' }),
    title: { en: `${src.title.en} · ${RUNG_T[rung].en}`, he: `${src.title.he} · ${RUNG_T[rung].he}` },
    notes: [...keep, ...rh].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch),
    goal,
  };
  delete out.along;
  delete out.freeAbove;
  return out;
}
