// THE error count of a take with written notes (docs/SPEC-TAKE-VERDICT.md §1, owner 2026-12-23). One function, note by note,
// for every module: another key instead of the written note 1 (never 2), a note left out 1, a key added 1, the right note at
// the wrong moment 1, a wrong key corrected at once 1 in all, a very soft brush of a neighbour key beside a right note 0.
// Accuracy = 1 - errors / written notes. Sources for "a substitution is one error": Palmer & van de Sande 1993; soft added
// notes left out: Flossmann & Widmer 2011.
//
// Each module finds its right notes its own way (on the click, in order, on the player's own tempo, by ear); what it hands
// over is the same: every written note with the key that played it, and the keys that played nothing written. Pairing, kinds
// and places are decided here and nowhere else. Pure.

/** A written note and what was found for it. Beats are on the take's own clock. */
export interface CountNote {
  beat: number;
  pitch: number;
  hand?: string;
  /** The right key was played for it. */
  ok: boolean;
  /** The key found for it (with `ok` false: another key, already known to stand in its place). */
  played?: { pitch: number; on?: number; vel?: number } | null;
  /** The right key, but at the wrong moment: how far (ms, + = late). The limit is the exercise's own (data). */
  late?: number;
  /** The keys that may stand for it, in beats (default: half the gap to its neighbours in its hand). */
  win?: [number, number];
  /** How far its own key may have strayed and still be this note at the wrong moment (default: a beat, or its gap). */
  reach?: [number, number];
}
/** A key played that no written note took. */
export interface CountKey {
  beat: number;
  pitch: number;
  on?: number;
  vel?: number;
}
/** `replaced` another key instead, `missing` left out, `added` a key too many, `time` the right key at the wrong moment,
 *  `corrected` a wrong key put right at once (one error in all). */
export type ErrorKind = 'replaced' | 'missing' | 'added' | 'time' | 'corrected';
export interface TakeError {
  kind: ErrorKind;
  /** Its place: the written note's beat (an added key: where it was played). */
  beat: number;
  /** The written note (index into the notes given) and its pitch; absent for an added key. */
  i?: number;
  want?: number;
  /** The key played: its pitch and, when it was one of the free keys, its index there. */
  got?: number;
  j?: number;
  hand?: string;
  /** `time`: how far off (ms, + = late); absent when there is no clock to measure it by. */
  ms?: number;
}
export interface TakeErrors {
  /** The errors, and the written notes they are counted against. */
  n: number;
  of: number;
  /** Accuracy: 1 - n / of (1 when nothing is written). */
  share: number;
  /** Each error by kind and place, in the order of the music. */
  list: TakeError[];
  /** The free keys that were a soft brush (indexes): a remark, never an error. */
  brushes: number[];
  /** The errors in words, each by kind and place, and how many the bar allows (verdict/say.ts): set by the grader, which knows
   *  the spelling and the bars. */
  say?: { line: { en: string; he: string }; aim: { en: string; he: string }; /** The first error alone, and how many the bar allows (the result strip says them in their own places). */ first: { en: string; he: string }; most: number };
}

/** A brush: a neighbour key (up to a tone away) struck with a right note, this softly and this much under it. */
export const BRUSH_STEPS = 2;
export const BRUSH_MS = 90;
export const BRUSH_VEL = 25;
export const BRUSH_SHARE = 0.4;
const EPS = 1e-6;
const key48 = (beat: number): number => Math.round(beat * 48);

interface HandLine {
  beats: number[];
  pitches: number[][];
}
/** The index of the first beat not under `b`. */
function lower(xs: readonly number[], b: number): number {
  let lo = 0;
  let hi = xs.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] < b) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Accuracy: 1 - errors / written notes (1 when nothing is written). */
export const errorShare = (n: number, of: number): number => (of ? Math.max(0, 1 - n / of) : 1);

export function countErrors(notes: readonly CountNote[], keys: readonly CountKey[]): TakeErrors {
  const of = notes.length;
  // each hand's onsets in order, with what is written there
  const hands = new Map<string, HandLine>();
  {
    const by = new Map<string, Map<number, { beat: number; ps: number[] }>>();
    for (const n of notes) {
      const h = by.get(n.hand ?? '') ?? new Map<number, { beat: number; ps: number[] }>();
      const o = h.get(key48(n.beat)) ?? { beat: n.beat, ps: [] };
      o.ps.push(n.pitch);
      h.set(key48(n.beat), o);
      by.set(n.hand ?? '', h);
    }
    for (const [h, m] of by) {
      const os = [...m.values()].sort((a, b) => a.beat - b.beat);
      hands.set(h, { beats: os.map((o) => o.beat), pitches: os.map((o) => o.ps) });
    }
  }
  const gaps = (n: CountNote): [number, number] => {
    const l = hands.get(n.hand ?? '')!;
    const k = lower(l.beats, n.beat - 1 / 96);
    const before = k > 0 ? n.beat - l.beats[k - 1] : null;
    const after = k + 1 < l.beats.length ? l.beats[k + 1] - n.beat : null;
    return [before ?? after ?? 2, after ?? before ?? 2];
  };
  const winOf = (n: CountNote): [number, number] => {
    if (n.win) return n.win;
    const [a, b] = gaps(n);
    return [n.beat - a / 2, n.beat + b / 2];
  };
  const reachOf = (n: CountNote): [number, number] => {
    if (n.reach) return n.reach;
    const [a, b] = gaps(n);
    return [n.beat - Math.max(1, a), n.beat + Math.max(1, b)];
  };
  /** How far a key lies from what a hand has written around it. */
  const farFrom = (h: string, k: CountKey): number => {
    const l = hands.get(h)!;
    const x = lower(l.beats, k.beat);
    let d = Infinity;
    for (const c of [x - 1, x]) if (c >= 0 && c < l.beats.length) for (const p of l.pitches[c]) d = Math.min(d, Math.abs(p - k.pitch));
    return d;
  };
  /** The key lies on the note's own hand's side. */
  const onSide = (n: CountNote, k: CountKey): boolean => {
    if (hands.size < 2) return true;
    const own = Math.min(farFrom(n.hand ?? '', k), Math.abs(n.pitch - k.pitch));
    for (const h of hands.keys()) if (h !== (n.hand ?? '') && farFrom(h, k) < own - EPS) return false;
    return true;
  };

  const list: TakeError[] = [];
  const free = new Set(keys.map((_, j) => j));
  const byBeat = keys.map((k, j) => ({ b: k.beat, j })).sort((x, y) => x.b - y.b || x.j - y.j);
  const beatsOf = byBeat.map((x) => x.b);
  /** The free keys inside [lo, hi]. */
  const within = (lo: number, hi: number): number[] => {
    const out: number[] = [];
    for (let x = lower(beatsOf, lo - EPS); x < byBeat.length && byBeat[x].b <= hi + EPS; x++) if (free.has(byBeat[x].j)) out.push(byBeat[x].j);
    return out;
  };
  const at = (n: CountNote, i: number) => ({ beat: n.beat, i, want: n.pitch, ...(n.hand ? { hand: n.hand } : {}) });

  // a soft brush of a neighbour key beside a right note leaves the take
  const brushes: number[] = [];
  {
    const right = notes.filter((n) => n.ok && n.played?.on !== undefined && n.played.vel !== undefined).map((n) => ({ on: n.played!.on!, vel: n.played!.vel!, pitch: n.played!.pitch })).sort((a, b) => a.on - b.on);
    const ons = right.map((r) => r.on);
    keys.forEach((k, j) => {
      if (k.vel === undefined || k.on === undefined || k.vel > BRUSH_VEL) return;
      for (let x = lower(ons, k.on - BRUSH_MS); x < right.length && right[x].on <= k.on + BRUSH_MS; x++) {
        const d = Math.abs(right[x].pitch - k.pitch);
        if (d > 0 && d <= BRUSH_STEPS && k.vel <= BRUSH_SHARE * right[x].vel) {
          brushes.push(j);
          free.delete(j);
          return;
        }
      }
    });
  }

  // a pitch both hands share at one beat is one key: one fault, whichever hand it is read in
  const seen = new Map<string, number>();
  const twin = (n: CountNote, i: number): boolean => {
    const k = `${key48(n.beat)}:${n.pitch}`;
    if (seen.has(k) && seen.get(k) !== i) return true;
    seen.set(k, i);
    return false;
  };
  const open: number[] = [];
  const late = new Map<number, { ms?: number; on?: number }>();
  notes.forEach((n, i) => {
    if (n.ok && n.late === undefined) return;
    if (twin(n, i)) return;
    if (n.ok) late.set(i, { ms: n.late, on: n.played?.on });
    else if (n.played) list.push({ kind: 'replaced', ...at(n, i), got: n.played.pitch });
    else open.push(i);
  });
  // the right key at the wrong moment, too far off to have been matched: the nearest first
  const moved: [number, number, number][] = [];
  for (const i of open) for (const j of within(...reachOf(notes[i]))) if (keys[j].pitch === notes[i].pitch) moved.push([Math.abs(keys[j].beat - notes[i].beat), i, j]);
  moved.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const closed = new Set<number>();
  for (const [, i, j] of moved) {
    if (closed.has(i) || !free.has(j)) continue;
    closed.add(i);
    free.delete(j);
    late.set(i, { on: keys[j].on });
  }
  // a wrong key put right at once: one error in all, the late right key included
  const before = (i: number, on: number | undefined): number | undefined => {
    const n = notes[i];
    const [lo, hi] = winOf(n);
    return within(lo, Math.max(hi, n.beat))
      .filter((j) => (on === undefined || keys[j].on === undefined ? keys[j].beat <= n.beat + EPS : keys[j].on! < on) && onSide(n, keys[j]))
      .sort((a, b) => Math.abs(keys[a].pitch - n.pitch) - Math.abs(keys[b].pitch - n.pitch) || keys[b].beat - keys[a].beat)[0];
  };
  for (const [i, l] of [...late].sort((a, b) => notes[a[0]].beat - notes[b[0]].beat)) {
    const j = before(i, l.on);
    if (j !== undefined) {
      free.delete(j);
      list.push({ kind: 'corrected', ...at(notes[i], i), got: keys[j].pitch, j });
    } else list.push({ kind: 'time', ...at(notes[i], i), ...(l.ms !== undefined && Number.isFinite(l.ms) ? { ms: Math.round(l.ms) } : {}) });
  }
  // each written note still open takes the nearest free key of its own hand's side inside its window
  const pairs: [number, number, number, number][] = [];
  for (const i of open) {
    if (closed.has(i)) continue;
    const n = notes[i];
    for (const j of within(...winOf(n))) if (onSide(n, keys[j])) pairs.push([Math.abs(keys[j].pitch - n.pitch), Math.abs(keys[j].beat - n.beat), i, j]);
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  for (const [, , i, j] of pairs) {
    if (closed.has(i) || !free.has(j)) continue;
    closed.add(i);
    free.delete(j);
    list.push({ kind: 'replaced', ...at(notes[i], i), got: keys[j].pitch, j });
  }
  for (const i of open) if (!closed.has(i)) list.push({ kind: 'missing', ...at(notes[i], i) });
  for (const j of [...free].sort((a, b) => keys[a].beat - keys[b].beat)) {
    const k = keys[j];
    // (on the side of the hand it lies nearest to)
    const hand = [...hands.keys()].map((h) => ({ h, d: farFrom(h, k) })).sort((a, b) => a.d - b.d)[0]?.h;
    list.push({ kind: 'added', beat: k.beat, got: k.pitch, j, ...(hand ? { hand } : {}) });
  }
  list.sort((a, b) => a.beat - b.beat);
  const n = list.length;
  return { n, of, share: errorShare(n, of), list, brushes };
}
