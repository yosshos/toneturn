// Evenness of touch (owner 2026-12-23: "some arc of dynamics, and no notes that suddenly break in a way that looks unintended, not
// an artistic choice"; docs/SPEC-TAKE-VERDICT.md §3.3). Each note's loudness against the smooth line of its neighbours in its
// hand and voice. What moves with the line, or comes back at the same place in the bar, is intention: an arc, a crescendo, a
// melody over its accompaniment, a step to another written level, a marked accent, an accent every bar. A single note that
// drops out or sticks out is not. It sizes the next step (step.ts takeQuality), never a verdict; MIDI only. Pure.

/** One written note as played (`vel` null: not played). */
export interface TouchNote {
  beat: number;
  pitch: number;
  hand: 'R' | 'L';
  vel: number | null;
  /** Louder on purpose: an accent, sf, a voiced top note. */
  marked?: boolean;
  /** The written level in force (pp … ff): a line never crosses a change of it. */
  zone?: string;
}
export interface TouchLineOut {
  /** Notes with a line to be read against. */
  n: number;
  /** Their spread around it (velocity, RMS). */
  dev: number;
  /** The notes that break it (indexes into the notes given): past TOUCH_BREAK. */
  out: number[];
}
/** The neighbours a side the line is drawn through. */
const REACH = 3;
/** A voice shorter than this has no line. */
const MIN_NOTES = 8;
/** An offset is the bar's own pattern when it comes back at the same place at least this often, this alike. */
const PATTERN_MIN = 3;
const PATTERN_ALIKE = 0.75;
/** A note this far from its line (velocity) breaks it. */
export const TOUCH_BREAK = 15;

const med = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
interface Pt {
  i: number[];
  v: number;
  at: number;
  zone: string;
  marked: boolean;
}
/** Each point against the median of the middles of its neighbours two by two (one before, one after, 1 to REACH away): exact on any
 *  straight rise or fall, untouched by one bad neighbour. Null at the ends and beside a change of level. */
function offLine(ps: readonly Pt[], v: readonly number[]): (number | null)[] {
  return ps.map((p, k) => {
    const mids: number[] = [];
    for (let s = 1; s <= REACH; s++) {
      const a = ps[k - s];
      const b = ps[k + s];
      if (!a || !b || a.zone !== p.zone || b.zone !== p.zone) break;
      mids.push((v[k - s] + v[k + s]) / 2);
    }
    return mids.length ? v[k] - med(mids) : null;
  });
}
/** The evenness of touch of one take; null when no voice is long enough to have a line. `meter`: beats a bar. */
export function touchLine(notes: readonly TouchNote[], meter = 4): TouchLineOut | null {
  let n = 0;
  let sum = 0;
  const out: number[] = [];
  for (const hand of ['R', 'L'] as const) {
    // the hand's onsets: its outer voice (the right hand's top note, the left hand's lowest), and what sounds under it
    const at = new Map<number, number[]>();
    notes.forEach((x, i) => {
      if (x.hand !== hand || x.vel === null) return;
      const k = Math.round(x.beat * 48);
      at.set(k, [...(at.get(k) ?? []), i]);
    });
    const outer: Pt[] = [];
    const inner: Pt[] = [];
    for (const [k, is] of [...at].sort((a, b) => a[0] - b[0])) {
      const top = is.reduce((a, i) => ((hand === 'R' ? notes[i].pitch > notes[a].pitch : notes[i].pitch < notes[a].pitch) ? i : a));
      const rest = is.filter((i) => i !== top);
      const pt = (xs: number[]): Pt => ({ i: xs, v: xs.reduce((a, i) => a + notes[i].vel!, 0) / xs.length, at: k % Math.round(meter * 48), zone: notes[xs[0]].zone ?? '', marked: xs.some((i) => !!notes[i].marked) });
      outer.push(pt([top]));
      if (rest.length) inner.push(pt(rest));
    }
    for (const ps of [outer, inner]) {
      if (ps.length < MIN_NOTES) continue;
      const v = ps.map((p) => p.v);
      // what comes back at one place of the bar is the pattern, taken off by halves while the line is drawn again (a strong place
      // makes its neighbours look weak: taken off whole, two places that alternate only changed roles)
      for (let round = 0; round < 6; round++) {
        const r = offLine(ps, v);
        const by = new Map<number, number[]>();
        r.forEach((x, k) => {
          if (x !== null && !ps[k].marked) by.set(ps[k].at, [...(by.get(ps[k].at) ?? []), x]);
        });
        for (const [place, xs] of by) {
          const m = med(xs);
          if (xs.length < PATTERN_MIN || xs.filter((x) => Math.sign(x) === Math.sign(m)).length < PATTERN_ALIKE * xs.length) continue;
          ps.forEach((p, k) => {
            if (p.at === place) v[k] -= m / 2;
          });
        }
      }
      offLine(ps, v).forEach((x, k) => {
        if (x === null || ps[k].marked) return;
        n++;
        sum += x * x;
        if (Math.abs(x) > TOUCH_BREAK) out.push(...ps[k].i);
      });
    }
  }
  return n >= MIN_NOTES - 2 ? { n, dev: Math.sqrt(sum / n), out: out.sort((a, b) => a - b) } : null;
}
