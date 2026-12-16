// The items of one drawn staff line (notes, tied continuations, rests), each with where it really starts. Pure: the
// score (DrillStaff) draws them and the now-cue glides over their `at`s, so the guard tests can check — for any drill —
// that the item the cursor is on is the note due now (owner 2026-11-28: "the cursor must ALWAYS be on the note that
// should be playing now"). Moved out of DrillStaff unchanged.

import type { Drill, ExpNote } from './drills/types';
import { splitDur } from './piece/layout';

/** One drawn item. `at`: where it really starts (quarter notes); the now-cue follows `at`, never a sum of written values. */
export type StaffItem = { n: ExpNote | null; dur: number; at: number; /** A tied continuation's pitch (n null, not a rest). */ p?: number; extra?: number[]; tie?: boolean; orn?: string; /** Two voices: which one (2 = stems down). */ v?: 1 | 2; /** A triplet: the start (quarters) of its group — `dur` is the real length (⅓, ⅔, ⅙), written 3:2 under a "3". */ tup?: number; /** Another tuplet (5:4, 7:4, 5:3 — n equal notes in the time of m): [n, m]; none = 3:2. */ ratio?: [number, number] };

export interface LineItemsIn {
  /** The line's notes (first of each chord), in order. */
  xs: ExpNote[];
  /** Every shown note of the staff (first of each chord). */
  all: ExpNote[];
  /** Every note of the staff (chords: the extra heads). */
  ns: ExpNote[];
  lineStart: number;
  lineEnd: number;
  /** The end of the bar holding position q (quarter notes; a bar's own start gives that bar's end). */
  barEnd: (q: number) => number;
  /** Drill beats → quarter notes (eighth-note meters: ½). */
  qk: number;
  /** Written above the sound (bass: an octave). */
  shift: number;
  ornCode?: Map<ExpNote, string>;
}

export interface LineItemsOut {
  items: StaffItem[];
  /** Two voices: the items tied in from the line before. */
  tins: Set<number>;
  /** One voice: the note tied in from the line before. */
  carry: ExpNote | undefined;
  two: boolean;
}

export function lineItems(o: LineItemsIn): LineItemsOut {
  const { xs, all, ns, lineStart, lineEnd, barEnd, qk, shift, ornCode } = o;
  const bq = (n: ExpNote) => n.beat * qk;
  const dq = (n: ExpNote) => n.dur * qk;
  const items: StaffItem[] = [];
  // Written values; a gap before the next note (or to the bar line at the end) becomes rests of standard values.
  // The written value is rounded to a standard one (a triplet is drawn as an eighth), so the now-cue follows `at`.
  // 0.98: a length in 16ths is written exactly — 16ths, dotted 8ths, a note over the bar line as tied values (a piece's
  // ties, Bach's 16ths); anything else (triplets) keeps the old rounding to 8ths.
  const std = (d: number) => [4, 3, 2, 1.5, 1, 0.5].find((v) => v <= d + 1e-6) ?? 0.5;
  // (the grid is the 32nd: a trill at 8 a beat was rounded to 8ths, its bar lines off; 16ths are written as before)
  const in16 = (d: number) => Math.abs(d * 8 - Math.round(d * 8)) < 1e-3;
  const VALS16 = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.375, 0.25, 0.125];
  /** A length in 16ths as standard written values, longest first (tied). */
  const split16 = (d: number): number[] => {
    const out: number[] = [];
    let g = d;
    while (g > 0.12) {
      const v = VALS16.find((x) => x <= g + 1e-6)!;
      out.push(v);
      g -= v;
    }
    return out;
  };
  /** Beats written as triplets by the per-beat fallback (this voice): every part inside them is a triplet value. */
  let tripBeats = new Set<number>();
  const inTrip = (q: number) => tripBeats.has(Math.floor(q + 1e-3));
  /** A length inside a triplet beat as written triplet values (3 in the time of 2), longest first: real lengths. */
  const splitTrip = (d: number): number[] => {
    const out: number[] = [];
    let w = Math.round(d * 1.5 * 1e6) / 1e6;
    while (w > 0.06) {
      const v = [1, 0.75, 0.5, 0.375, 0.25, 0.125].find((x) => x <= w + 1e-6) ?? 0.125;
      out.push(v / 1.5);
      w -= v;
    }
    return out;
  };
  /** [from, to) cut at beat lines (and bar lines): each piece as written values — triplet values in a triplet beat. */
  const pieces = (from: number, to: number): { at: number; dur: number; tup?: number }[] => {
    const out: { at: number; dur: number; tup?: number }[] = [];
    let a = from;
    for (let guard = 0; to - a > 0.06 && guard < 64; guard++) {
      const b0 = Math.floor(a + 1e-3);
      const be = Math.min(to, b0 + 1, barEndOf(a));
      // (a plain beat's part off the 32nd grid — a ⅓ / ⅙ remainder — is written in triplet values too: split16 dropped it)
      const trip = tripBeats.has(b0) || !in16(be - a);
      for (const w of trip ? splitTrip(be - a) : split16(be - a)) {
        out.push({ at: a, dur: w, ...(trip ? { tup: b0 } : {}) });
        a += w;
      }
      a = be;
    }
    return out;
  };
  const pushRest = (gap: number, from: number) => {
    const on12 = Math.abs(gap * 12 - Math.round(gap * 12)) < 1e-3;
    if (inTrip(from) || inTrip(from + gap - 0.01) || [...tripBeats].some((b) => b > from - 1e-3 && b < from + gap - 1e-3) || (!in16(gap) && on12)) {
      for (const pc of pieces(from, from + gap)) items.push({ n: null, dur: pc.dur, at: pc.at, ...(pc.tup !== undefined ? { tup: pc.tup } : {}) });
      return;
    }
    let g = gap;
    let at = from;
    const fine = in16(gap);
    while (g > (fine ? 0.12 : 0.49)) {
      const v = (fine ? [4, 2, 1, 0.5, 0.25, 0.125] : [4, 2, 1, 0.5]).find((x) => x <= g + 1e-6)!;
      items.push({ n: null, dur: v, at });
      g -= v;
      at += v;
    }
  };
  // (a step past q, so a bar's own start gives its end — never q itself; a guard keeps every loop moving)
  const barEndOf = (q: number) => Math.max(q + 0.1, barEnd(q + 1e-3));
  // Two voices on this staff (0.99): each voice laid out on its own (notes, rests, ties), then merged in time order;
  // NoteStaff draws voice 1 stems up and voice 2 stems down. One voice: exactly as before.
  const two = ns.some((n) => n.staffVoice === 2);
  // FIXES-FROM-PRACTICE 12: two voices, notes of ONE voice starting together without a chordId (two held fingers) are one
  // chord head group of that voice — not a column each (the held-notes drill's bars came out too long, off the screen)
  const sameOnset = new Map<ExpNote, number[]>();
  const dropped = new Set<ExpNote>();
  // A rolled chord (a piece's arpeggio sign: no chordId, its notes are judged one by one) is one head group too, in one
  // voice as in two, so the staff draws the chord with its roll line (NoteStaff `arps`).
  if (!two) {
    // One voice: notes starting together without a chordId (a held note under a graced one, a held note and a short one)
    // are one head group too — drawn as two columns, the first came out a stray 16th and overfilled the bar. The head is
    // the note with grace notes, else the longest; the group is written to the next onset, as a chord is.
    // (a chord with a graced note of its own at the same time — the gospel grace into the chord's middle — is one group:
    // the graced note is the head, the chord's notes its other heads)
    const byAt = new Map<number, ExpNote[]>();
    for (const n of all) byAt.set(Math.round(bq(n) * 1e4), [...(byAt.get(Math.round(bq(n) * 1e4)) ?? []), n]);
    const pitchesOf = (n: ExpNote) => (n.chordId === undefined ? [n.pitch + shift] : ns.filter((x) => x.chordId === n.chordId).map((x) => x.pitch + shift));
    for (const g of byAt.values()) {
      if (g.length < 2) continue;
      const head = g.find((n) => n.graces?.length) ?? g.find((n) => n.chordId !== undefined) ?? g.reduce((a, b) => (dq(b) > dq(a) + 1e-6 ? b : a));
      for (const n of g)
        if (n !== head) {
          sameOnset.set(head, [...(sameOnset.get(head) ?? []), ...pitchesOf(n)]);
          dropped.add(n);
        }
    }
  } else {
    const key = (n: ExpNote) => `${n.staffVoice === 2 ? 2 : 1}:${Math.round(bq(n) * 1e4)}`;
    const firstAt = new Map<string, ExpNote>();
    for (const n of all) {
      if (n.chordId !== undefined) continue;
      const k = key(n);
      const f = firstAt.get(k);
      if (!f) firstAt.set(k, n);
      else if (f.chordId === undefined && Math.abs(dq(f) - dq(n)) < 1e-6) {
        sameOnset.set(f, [...(sameOnset.get(f) ?? []), n.pitch + shift]);
        dropped.add(n);
      }
    }
  }
  const extraOf = (n: ExpNote): number[] | undefined => {
    const c = n.chordId === undefined ? [] : ns.filter((x) => x.chordId === n.chordId && x !== n).map((x) => x.pitch + shift);
    const o = sameOnset.get(n) ?? [];
    return c.length || o.length ? [...c, ...o] : undefined;
  };
  /** A length as written values: one voice, longest first (as before); two voices, never across a beat (layout.splitDur). */
  const splitIn = (at: number, d: number): number[] => (two ? splitDur(at, d) : split16(d));
  let carry: ExpNote | undefined;
  let tin0 = -1;
  const tins = new Set<number>();
  const build = (vxs: ExpNote[], vall: ExpNote[], v: 1 | 2) => {
    const k0 = items.length;
    // Triplets (owner 2026-12-05: the 3:2 polyrhythm's right hand was written as plain 8ths, a bar line mid-system). A
    // span on the triplet grid is written exactly — 3 in the time of 2, a "3" (or "6") over it — so both hands' bar lines
    // meet: a beat on the ⅓ / ⅙ grid, two beats of a quarter-note triplet (⅔ values, no onset on the middle beat), half a
    // beat of a 16th triplet (⅙ values). A beat may open with a triplet rest or with the tied-on end of the last beat's
    // triplet note. A beat with fewer than three parts (⅔ + ⅓, a swung "and") is a triplet only beside a triplet beat (a
    // triplet run's first or last beat); alone it stays 8ths, as swing is written. A last note held past its span is tied
    // on in plain values. Notation only: `at` (the cursor, the grading) is untouched.
    const trip = new Map<ExpNote, { d: number; g: number; end: number; rest?: number }>();
    /** A triplet beat opening with a rest (keyed by its first note) or with a tied-on part (keyed by the held note). */
    const restLead = new Map<ExpNote, { at: number; d: number; /** The beat of the triplet group (`at` moves up when a held note covers the start of the lead). */ g?: number }>();
    const tieLead = new Map<ExpNote, { at: number; d: number }>();
    const TRIP: Record<number, number[]> = { 0.5: [1 / 6, 1 / 3], 1: [1 / 6, 1 / 3, 2 / 3], 2: [1 / 3, 2 / 3, 4 / 3], 4: [2 / 3, 4 / 3, 8 / 3] };
    const on = (x: number, step: number) => Math.abs(x / step - Math.round(x / step)) < 1e-3;
    type Grp = { B: number; sp: number; ds: number[]; lead: number; kind: 'none' | 'rest' | 'tie' };
    /** The triplet span starting with vxs[i] (at B, or later in the beat after a rest / a held note), or null. */
    const groupAt = (i: number, sp: number, minParts: number): Grp | null => {
      const t0 = bq(vxs[i]);
      const B = sp === 0.5 ? t0 : Math.floor(t0 + 1e-3);
      if (!on(B, sp === 0.5 ? 0.5 : 1) || B + sp > Math.min(lineEnd, barEndOf(B)) + 1e-3) return null;
      const prev = vxs[i - 1];
      let kind: Grp['kind'] = 'none';
      const lead = t0 - B;
      if (lead > 1e-3) {
        if (sp !== 1) return null;
        const pt = prev && trip.get(prev);
        if (prev && bq(prev) + dq(prev) > B + 1e-3) {
          // held over the beat: only the last note of a triplet group, held up to this onset
          if (!pt || Math.abs(pt.end - B) > 1e-3 || bq(prev) + dq(prev) < t0 - 1e-3) return null;
          kind = 'tie';
        } else {
          if (prev && bq(prev) > B - 1e-3) return null;
          kind = 'rest';
        }
      }
      const ds: number[] = [];
      let k = i;
      while (k < vxs.length && bq(vxs[k]) < B + sp - 1e-3) {
        ds.push(Math.min(k + 1 < vxs.length ? bq(vxs[k + 1]) : Infinity, B + sp) - bq(vxs[k]));
        k++;
      }
      const parts = lead > 1e-3 ? [lead, ...ds] : ds;
      if (parts.length < minParts || Math.abs(parts.reduce((x, y) => x + y, 0) - sp) > 1e-3) return null;
      if (!parts.every((g) => TRIP[sp].some((v) => Math.abs(g - v) < 1e-3)) || parts.every(in16)) return null;
      if (sp >= 2 && vxs.slice(i, k).some((n) => on(bq(n) - B, 1) && bq(n) > B + 1e-3)) return null;
      return { B, sp, ds, lead, kind };
    };
    // Other tuplets (kr-cross 5:4, 5:3, 7:4): n equal notes over a span of whole beats (n not a power of two, not a
    // triplet's): written n in the time of m, in the value that puts n of them between one and two spans.
    const tupl = new Map<ExpNote, { d: number; g: number; ratio: [number, number] }>();
    for (let i = 0; i < vxs.length; ) {
      const B = bq(vxs[i]);
      let hit = 0;
      if (on(B, 1))
        for (let sp = 1; sp <= 8 && !hit; sp++) {
          if (B + sp > Math.min(lineEnd, barEndOf(B)) + 1e-3) break;
          let k = i;
          while (k < vxs.length && bq(vxs[k]) < B + sp - 1e-3) k++;
          const n = k - i;
          if (n < 5 || n % 3 === 0 || (n & (n - 1)) === 0) continue;
          const g = sp / n;
          if (in16(g) || !vxs.slice(i, k).every((x, m) => Math.abs(bq(x) - (B + m * g)) < 1e-3)) continue;
          const last = vxs[k - 1];
          if (k < vxs.length ? bq(vxs[k]) < B + sp - 1e-3 : bq(last) + dq(last) < B + sp - 1e-3) continue;
          const w = 2 ** Math.ceil(Math.log2(sp / n) - 1e-9);
          vxs.slice(i, k).forEach((x) => tupl.set(x, { d: g, g: B, ratio: [n, Math.round(sp / w)] }));
          hit = n;
        }
      i += hit || 1;
    }
    const take = (i: number, g: Grp) => {
      // a note shorter than its part (released early): the note in its own triplet value, then a triplet rest
      const isT = (x: number) => TRIP[g.sp].some((v) => Math.abs(x - v) < 1e-3);
      g.ds.forEach((d, m) => {
        const n = vxs[i + m];
        const short = dq(n) < d - 1e-3 && isT(dq(n)) && isT(d - dq(n));
        trip.set(n, short ? { d: dq(n), g: g.B, end: g.B + g.sp, rest: d - dq(n) } : { d, g: g.B, end: g.B + g.sp });
      });
      if (g.kind === 'rest') restLead.set(vxs[i], { at: g.B, d: g.lead });
      if (g.kind === 'tie') tieLead.set(vxs[i - 1], { at: g.B, d: g.lead });
    };
    for (let i = 0; i < vxs.length; ) {
      if (tupl.has(vxs[i])) {
        i++;
        continue;
      }
      const g = [1, 2, 4, 0.5].map((sp) => groupAt(i, sp, 3)).find(Boolean);
      if (!g) {
        i++;
        continue;
      }
      take(i, g);
      i += g.ds.length;
    }
    // beats of fewer parts beside a triplet beat (a run's first or last beat), outward until none is added
    const tripBeat = (b: number) => [...trip.values()].some((x) => Math.abs(x.g - b) < 1e-3 && Math.abs(x.end - x.g - 1) < 1e-3);
    for (let added = true; added; ) {
      added = false;
      for (let i = 0; i < vxs.length; i++) {
        if (trip.has(vxs[i]) || tupl.has(vxs[i])) continue;
        const g = groupAt(i, 1, 1);
        if (!g || (!tripBeat(g.B - 1) && !tripBeat(g.B + 1)) || g.ds.some((_, m) => trip.has(vxs[i + m]))) continue;
        take(i, g);
        added = true;
      }
    }
    // The per-beat fallback (any rhythm on the triplet grid the spans above did not take: a run of quarter triplets
    // ending on a long note, a held note of another voice, a figure stretched into triplets): a beat with a boundary — an
    // onset, or the end of a note before a rest — on the ⅓ / ⅙ / ⅟₁₂ grid but off the 32nd grid is written as a triplet
    // beat, every part (notes, rests, tied pieces) in triplet values, cut at the beat lines. A lone swung pair (an onset
    // on the beat and one at ⅔, nothing else) stays two 8ths.
    tripBeats = new Set<number>();
    {
      const covered = (b: number) => [...trip.values(), ...tupl.values()].some((x) => b >= x.g - 1e-3 && b < (('end' in x ? x.end : x.g + 1) as number) - 1e-3);
      const bounds = new Map<number, number[]>();
      vxs.forEach((n, i) => {
        if (trip.has(n) || tupl.has(n)) return;
        const nx = vxs[i + 1] ? bq(vxs[i + 1]) : Infinity;
        for (const b of [bq(n), Math.min(bq(n) + dq(n), nx, lineEnd)]) {
          if (b >= lineEnd - 1e-3) continue;
          const B = Math.floor(b + 1e-3);
          bounds.set(B, [...(bounds.get(B) ?? []), b - B]);
        }
      });
      // a note held in from the line before ends at a boundary too
      for (const n of vall)
        if (bq(n) < lineStart - 1e-6 && bq(n) + dq(n) > lineStart + 1e-3) {
          const b = Math.min(bq(n) + dq(n), vxs[0] ? bq(vxs[0]) : Infinity, lineEnd);
          if (b < lineEnd - 1e-3) bounds.set(Math.floor(b + 1e-3), [...(bounds.get(Math.floor(b + 1e-3)) ?? []), b - Math.floor(b + 1e-3)]);
        }
      const swung: number[] = [];
      for (const [B, bs] of bounds) {
        if (covered(B) || !bs.some((f) => !in16(f) && on(f, 1 / 12))) continue;
        if (bs.some((f) => !on(f, 1 / 12) && !in16(f))) continue;
        const fs = [...new Set(bs.map((f) => Math.round(f * 1e3)))].sort((x, y) => x - y);
        const inB = vxs.filter((n) => Math.floor(bq(n) + 1e-3) === B);
        // (the short note must end the beat: a long note after it would be written to the next onset, off the beats)
        const swungPair = fs.length === 2 && fs[0] === 0 && fs[1] === 667 && inB.length === 2 && Math.abs(Math.min(bq(inB[1]) + dq(inB[1]), vxs[vxs.indexOf(inB[1]) + 1] ? bq(vxs[vxs.indexOf(inB[1]) + 1]) : Infinity) - (B + 1)) < 1e-3;
        if (swungPair) swung.push(B);
        else tripBeats.add(B);
      }
      // a swung pair beside a triplet beat is part of the triplet run (as the spans above take it)
      const tripAt = (b: number) => tripBeats.has(b) || [...trip.values()].some((x) => b >= x.g - 1e-3 && b < x.end - 1e-3);
      for (let added = true; added; ) {
        added = false;
        for (const B of swung)
          if (!tripBeats.has(B) && (tripAt(B - 1) || tripAt(B + 1))) {
            tripBeats.add(B);
            added = true;
          }
      }
    }
    /** Where the item before note i must stop: the start of a triplet beat that opens with a rest. */
    const stopAt = (n: ExpNote | undefined) => (n && restLead.get(n)?.at) ?? (n ? bq(n) : undefined);
    tin0 = -1;
    // a note held over from the line before (a tie over the line's start): its rest of the length, tied in
    const held = vall.filter((n) => (in16(dq(n)) || on(bq(n) + dq(n), 1 / 12)) && bq(n) < lineStart - 1e-6 && bq(n) + dq(n) > lineStart + 0.12 && !vall.some((m) => bq(m) > bq(n) + 1e-6 && bq(m) < lineStart + 1e-6));
    carry = held[0];
    let from0 = lineStart;
    if (carry) {
      const end = Math.min(lineEnd, bq(carry) + dq(carry), vxs[0] ? bq(vxs[0]) : lineEnd);
      tin0 = items.length;
      let a = lineStart;
      const rl = vxs[0] && restLead.get(vxs[0]);
      if (rl && Math.abs(rl.at - lineStart) < 1e-3 && Math.abs(end - bq(vxs[0])) < 1e-3) {
        // the line's first triplet beat opens with the held note's end (not a rest)
        items.push({ n: null, p: carry.pitch + shift, extra: extraOf(carry), dur: rl.d, at: lineStart, tup: lineStart, tie: true });
        restLead.delete(vxs[0]);
        a = end;
      } else if (!in16(end - lineStart) || inTrip(lineStart) || inTrip(end - 0.01)) {
        for (const pc of pieces(lineStart, end)) items.push({ n: null, p: carry.pitch + shift, extra: extraOf(carry), dur: pc.dur, at: pc.at, tie: true, ...(pc.tup !== undefined ? { tup: pc.tup } : {}) });
        a = end;
        // held on into a triplet beat that opens with a lead (later than the line's start): the held note's pieces already
        // cover that lead, so it is no rest (a second, rest lead would add the length again)
        if (rl && rl.at > lineStart + 1e-3 && Math.abs(end - bq(vxs[0])) < 1e-3) restLead.delete(vxs[0]);
        // the held note ends inside the lead (a triplet beat: held part, rest, first note): the rest is what is left of the lead
        else if (rl && rl.at > lineStart - 1e-3 && end > rl.at + 1e-3 && end < rl.at + rl.d - 1e-3) restLead.set(vxs[0], { at: end, d: rl.at + rl.d - end, g: rl.g ?? rl.at });
      } else
        while (end - a > 0.12) {
          const be = Math.min(end, barEndOf(a));
          for (const w of splitIn(a, be - a)) {
            items.push({ n: null, p: carry.pitch + shift, extra: extraOf(carry), dur: w, at: a, tie: true });
            a += w;
          }
          a = be;
        }
      const last = items[items.length - 1];
      if (last && bq(carry) + dq(carry) <= lineEnd + 1e-6) last.tie = false;
      from0 = a;
    }
    if (vxs[0] && stopAt(vxs[0])! - from0 > 0.12) pushRest(stopAt(vxs[0])! - from0, from0);
    vxs.forEach((n, i) => {
      const nextAt = vxs[i + 1] ? stopAt(vxs[i + 1])! : Math.min(lineEnd, barEnd(bq(n) + dq(n) - 1e-6));
      const orn = ornCode?.get(n);
      const tu = tupl.get(n);
      if (tu) {
        items.push({ n, dur: tu.d, at: bq(n), extra: extraOf(n), tup: tu.g, ratio: tu.ratio, ...(orn ? { orn } : {}) });
        return;
      }
      const tr = trip.get(n);
      if (tr) {
        const rl = restLead.get(n);
        if (rl) items.push({ n: null, dur: rl.d, at: rl.at, tup: rl.g ?? rl.at });
        items.push({ n, dur: tr.d, at: bq(n), extra: extraOf(n), tup: tr.g, ...(orn ? { orn } : {}) });
        if (tr.rest) {
          items.push({ n: null, dur: tr.rest, at: bq(n) + tr.d, tup: tr.g });
          // the silence after the group, up to the next note (or the bar line), is written too
          if (nextAt - tr.end > 0.12) pushRest(nextAt - tr.end, tr.end);
          return;
        }
        const ld = tieLead.get(n);
        if (ld) {
          items[items.length - 1].tie = true;
          items.push({ n: null, p: n.pitch + shift, extra: extraOf(n), dur: ld.d, at: ld.at, tup: ld.at });
          return;
        }
        // the group's last note held past the span: the rest of its length tied on (plain values, split at bar lines)
        const end = Math.min(bq(n) + dq(n), nextAt, lineEnd);
        let a = tr.end;
        // held on to a point on the triplet grid inside a later beat that is otherwise silent: whole beats tied in plain
        // values, then that beat as a triplet — the held part, then a triplet rest
        const fr = end - a - Math.floor(end - a + 1e-3);
        const lastB = Math.floor(end + 1e-3);
        const tripEnd = end - a > 0.06 && Math.abs(bq(n) + tr.d - tr.end) < 1e-3 && !in16(end - a) && [1 / 3, 2 / 3].some((v) => Math.abs(fr - v) < 1e-3) && nextAt >= lastB + 1 - 1e-3 && lastB + 1 <= Math.min(lineEnd, barEndOf(lastB)) + 1e-3;
        if (tripEnd) {
          items[items.length - 1].tie = true;
          while (lastB - a > 0.12) {
            const be = Math.min(lastB, barEndOf(a));
            for (const w of splitIn(a, be - a)) {
              items.push({ n: null, p: n.pitch + shift, extra: extraOf(n), dur: w, at: a, tie: true });
              a += w;
            }
            a = be;
          }
          items.push({ n: null, p: n.pitch + shift, extra: extraOf(n), dur: fr, at: lastB, tup: lastB });
          items.push({ n: null, dur: 1 - fr, at: lastB + fr, tup: lastB });
          a = lastB + 1;
          if (nextAt - a > 0.12) pushRest(nextAt - a, a);
          return;
        }
        if (Math.abs(bq(n) + tr.d - tr.end) < 1e-3 && end - a > 0.12) {
          items[items.length - 1].tie = true;
          if (!in16(end - a) || inTrip(end - 0.01) || [...tripBeats].some((b) => b > a - 1e-3 && b < end - 1e-3)) {
            // held into a triplet beat (its onset there written in triplets): the tail in that beat's values too
            for (const pc of pieces(a, end)) items.push({ n: null, p: n.pitch + shift, extra: extraOf(n), dur: pc.dur, at: pc.at, tie: true, ...(pc.tup !== undefined ? { tup: pc.tup } : {}) });
            a = end;
          } else
            while (end - a > 0.12) {
              const be = Math.min(end, barEndOf(a));
              for (const w of splitIn(a, be - a)) {
                items.push({ n: null, p: n.pitch + shift, extra: extraOf(n), dur: w, at: a, tie: true });
                a += w;
              }
              a = be;
            }
          if (bq(n) + dq(n) <= lineEnd + 1e-6 || end < lineEnd - 1e-6) items[items.length - 1].tie = false;
        }
        if (Math.abs(bq(n) + tr.d - tr.end) < 1e-3 && nextAt - Math.max(a, tr.end) > 0.12) pushRest(nextAt - Math.max(a, tr.end), Math.max(a, tr.end));
        return;
      }
      {
        const end = Math.min(bq(n) + dq(n), nextAt, lineEnd);
        if (inTrip(bq(n)) || inTrip(end - 0.01) || [...tripBeats].some((b) => b > bq(n) + 1e-3 && b < end - 1e-3)) {
          const ps = pieces(bq(n), end);
          ps.forEach((pc, k) =>
            items.push(k === 0 ? { n, dur: pc.dur, at: pc.at, extra: extraOf(n), tie: ps.length > 1, ...(pc.tup !== undefined ? { tup: pc.tup } : {}), ...(orn ? { orn } : {}) } : { n: null, p: n.pitch + shift, extra: extraOf(n), dur: pc.dur, at: pc.at, tie: k < ps.length - 1, ...(pc.tup !== undefined ? { tup: pc.tup } : {}) }),
          );
          if (!ps.length) items.push({ n, dur: 0.125, at: bq(n), extra: extraOf(n), ...(orn ? { orn } : {}) });
          if (bq(n) + dq(n) > lineEnd + 1e-6 && end >= lineEnd - 1e-6) items[items.length - 1].tie = true;
          if (nextAt - end > 0.06) pushRest(nextAt - end, end);
          return;
        }
      }
      if (in16(dq(n)) && in16(bq(n))) {
        // exact: the written length up to the next note, split at each bar line into tied values
        const end = Math.min(bq(n) + dq(n), nextAt, lineEnd);
        let a = bq(n);
        let first = true;
        while (end - a > 0.12) {
          const be = Math.min(end, barEndOf(a));
          for (const w of splitIn(a, be - a)) {
            items.push(first ? { n, dur: w, at: a, extra: extraOf(n), tie: true, ...(orn ? { orn } : {}) } : { n: null, p: n.pitch + shift, extra: extraOf(n), dur: w, at: a, tie: true });
            first = false;
            a += w;
          }
          a = be;
        }
        if (first) items.push({ n, dur: 0.125, at: bq(n), extra: extraOf(n), ...(orn ? { orn } : {}) });
        // the last value is tied on only when the note goes on into the next line
        else if (bq(n) + dq(n) <= lineEnd + 1e-6 || end < lineEnd - 1e-6) items[items.length - 1].tie = false;
        if (nextAt - a > 0.12) pushRest(nextAt - a, a);
        return;
      }
      const d = std(Math.min(Math.max(0.5, dq(n)), Math.max(0.5, nextAt - bq(n))));
      items.push({ n, dur: d, at: bq(n), extra: extraOf(n), ...(orn ? { orn } : {}) });
      // a swung pair's second note (at ⅔, written as the beat's second 8th): it ends where its written 8th ends, so a rest
      // after it starts there (it started ⅙ early and lost the bar's last ⅙: 3½ beats written in a 4/4 bar)
      const B0 = Math.floor(bq(n) + 1e-3);
      const wEnd = Math.abs(bq(n) - B0 - 2 / 3) < 1e-3 && Math.abs(d - 0.5) < 1e-6 ? B0 + 1 : bq(n) + d;
      if (nextAt - wEnd > 0.49) pushRest(nextAt - wEnd, wEnd);
    });
    if (tin0 >= 0) tins.add(tin0);
    if (two) {
      // each voice fills the line (its own rests to the line's end), so both voices meet at every bar line
      const endAt = items.length > k0 ? items[items.length - 1].at + items[items.length - 1].dur : lineStart;
      if (lineEnd - endAt > 0.12) pushRest(lineEnd - endAt, endAt);
      for (let k = k0; k < items.length; k++) items[k].v = v;
    }
    return carry;
  };
  if (!two) carry = dropped.size ? build(xs.filter((n) => !dropped.has(n)), all.filter((n) => !dropped.has(n)), 1) : build(xs, all, 1);
  else {
    build(
      xs.filter((n) => n.staffVoice !== 2 && !dropped.has(n)),
      all.filter((n) => n.staffVoice !== 2 && !dropped.has(n)),
      1,
    );
    build(
      xs.filter((n) => n.staffVoice === 2 && !dropped.has(n)),
      all.filter((n) => n.staffVoice === 2 && !dropped.has(n)),
      2,
    );
    // merge the voices in time order (stable: voice 1 first at the same onset); tie-ins follow their items
    const order = items.map((_, k) => k).sort((p, q) => items[p].at - items[q].at || (items[p].v ?? 1) - (items[q].v ?? 1) || p - q);
    const merged = order.map((k) => items[k]);
    const tinNew = new Set(order.map((k, j) => (tins.has(k) ? j : -1)).filter((j) => j >= 0));
    items.splice(0, items.length, ...merged);
    tins.clear();
    for (const j of tinNew) tins.add(j);
    carry = undefined;
  }
  return { items, tins, carry, two };
}

/** A score longer than 8 bars (DrillStaff pages it: every note drawn, never only the first 8 bars). */
export const longerThan8Bars = (d: Pick<Drill, 'notes' | 'meter'>): boolean => d.notes.some((n) => n.beat >= (d.meter || 4) * 8 - 1e-6);

/**
 * The written notes one drawn item stands for (its heads), as lineItems draws them — so each head is marked with its own
 * note. Two voices: a chord (chordId), or the notes of one voice starting together with one length. One voice: every
 * note of the hand starting at the item's onset, a chord's and loose ones alike (lineItems draws them as one head group:
 * a graced note over a chord, a held note beside a short one). Owner 2026-12-13: a gospel grace into a chord's middle
 * marked only one head of the chord.
 */
export function itemGroup(n: ExpNote, ns: readonly ExpNote[]): ExpNote[] {
  const two = ns.some((x) => x.staffVoice === 2);
  if (!two) return ns.filter((x) => x === n || (n.chordId !== undefined && x.chordId === n.chordId) || (x.hand === n.hand && Math.abs(x.beat - n.beat) < 1e-6));
  if (n.chordId !== undefined) return ns.filter((x) => x.chordId === n.chordId);
  return ns.filter((x) => x === n || (x.chordId === undefined && x.hand === n.hand && (x.staffVoice ?? 1) === (n.staffVoice ?? 1) && Math.abs(x.beat - n.beat) < 1e-6 && Math.abs(x.dur - n.dur) < 1e-6));
}

/**
 * FIXES-FROM-PRACTICE 12 (owner 2026-12-02): a hand whose notes overlap — a note held while others of the same hand start
 * under it (a held finger, a held bass, a sustained top) — is two voices on its staff: the held notes one voice, the rest
 * the other (the higher group stems up). Written as one voice, each held head took a column of its own and the bar ran
 * past its fitted width, off the screen. Hands already written in two voices, and hands without overlaps (chords
 * included), are returned as they are (the same objects). Display only.
 */
export function inferVoices(notes: readonly ExpNote[]): ExpNote[] {
  const out = notes.slice();
  for (const h of ['R', 'L'] as const) {
    const hs = out.map((n, i) => ({ n, i })).filter((x) => x.n.hand === h);
    if (hs.length < 3 || hs.some((x) => x.n.staffVoice === 2)) continue;
    // a note is held when another note of the hand STARTS strictly inside it (a chord's notes start together: no overlap)
    const held = new Set(hs.filter((x) => hs.some((y) => y.n.beat > x.n.beat + 1e-3 && y.n.beat < x.n.beat + x.n.dur - 1e-3)).map((x) => x.i));
    // (a let-ring line, where nearly every note rings into the next, stays one voice: held notes are the few)
    if (!held.size || held.size > 0.6 * hs.length) continue;
    // a chord with a held member: the whole chord is held (one head group)
    for (const x of hs) if (x.n.chordId !== undefined && hs.some((y) => held.has(y.i) && y.n.chordId === x.n.chordId)) held.add(x.i);
    const avg = (xs: { n: ExpNote }[]) => xs.reduce((a, x) => a + x.n.pitch, 0) / Math.max(1, xs.length);
    const up = avg(hs.filter((x) => held.has(x.i))) > avg(hs.filter((x) => !held.has(x.i)));
    for (const x of hs) out[x.i] = { ...x.n, staffVoice: held.has(x.i) === up ? 1 : 2 };
  }
  return out;
}

/**
 * The columns each bar of one staff draws (NoteStaff: one voice → every item and grace; two voices → every onset of
 * either voice, and the graces): what the wide-screen fit counts, so a fitted line is drawn at the width it was fitted to.
 * `ns`: one hand's notes as drawn (inferVoices applied); positions in quarter notes through `qk`.
 */
export function drawnBarColumns(ns: readonly ExpNote[], bounds: readonly (readonly [number, number])[], qk = 1): number[] {
  const all = ns.filter((n, i) => n.chordId === undefined || ns.findIndex((m) => m.chordId === n.chordId) === i);
  const sorted = [...all].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch);
  return bounds.map(([a, z]) => {
    const xs = sorted.filter((n) => n.beat * qk >= a - 1e-6 && n.beat * qk < z - 1e-6);
    const r = lineItems({ xs, all: sorted, ns: [...ns], lineStart: a, lineEnd: z, barEnd: () => z, qk, shift: 0 });
    const graces = r.items.reduce((s, x) => s + (x.n?.graces?.length ?? 0), 0);
    return Math.max(1, (r.two ? new Set(r.items.map((x) => Math.round(x.at * 1e4))).size : r.items.length) + graces);
  });
}
