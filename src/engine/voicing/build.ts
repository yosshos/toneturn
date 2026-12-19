// The voicing engine's builders (EAR-UNIFY-AUDIT item 2; SPEC-VOICING-ENGINE, one engine per concern): every piano
// voicing the app generates is built here, so a "drop 2" stimulus is the shape isDrop2 accepts and two modules asking for
// the same voicing get the same notes. Families: close / drop, rootless A / B, shells, guide tones, triads led in a
// window, the chart planner (buildChart.ts) and the classical cadence planner (buildCadence.ts). Voice leading by
// default: every led builder picks the placement with the least motion from the chord before. Pure.
// Guard: tests/voicing/oneBuilder.test.ts (no piano voicing-construction function outside src/engine/voicing/).

const pc = (m: number) => ((m % 12) + 12) % 12;
/** A chord given as root + intervals (a chart chord event, a lick chord): all the builders below need. */
export interface RootIv {
  root: number;
  iv: number[];
}

// ---------------------------------------------------------------- close and drop

/** Drop 2 / drop 3: the 2nd (3rd) voice from the top of a close voicing an octave down; ascending. */
export function dropVoicing(close: readonly number[], which: 2 | 3): number[] {
  const s = [...close].sort((a, b) => a - b);
  const i = s.length - which;
  return [s[i] - 12, ...s.slice(0, i), ...s.slice(i + 1)].sort((a, b) => a - b);
}

/** Close-position voicings of a set of pitch classes: one for every lowest note in [lo, hi], lowest first. */
export function closeVoicings(pcs: readonly number[], lo = 55, hi = lo + 11): number[][] {
  const set = [...new Set(pcs.map(pc))];
  const out: number[][] = [];
  for (let start = lo; start <= hi; start++) {
    if (!set.includes(pc(start))) continue;
    const v = [start];
    for (let k = 1; k < set.length; k++) {
      let m = v[k - 1] + 1;
      while (!set.includes(pc(m)) || v.some((x) => pc(x) === pc(m))) m++;
      v.push(m);
    }
    out.push(v);
  }
  return out;
}

/** Close triads / 7ths of a chord (root, 3rd, 5th, 7th; no tensions) in the middle register, the lowest note G3–F4, by
 *  inversion (root position first): pop, rock, funk and Latin comping (no rootless forms). */
export function closeVoicingsOf(c: RootIv): number[][] {
  const iv = Array.from(new Set(c.iv.map((x) => x % 12))).filter((x) => x !== 0);
  const third = iv.find((x) => x === 3 || x === 4 || x === 5 || x === 2) ?? 4;
  const fifth = iv.find((x) => x === 6 || x === 7 || x === 8) ?? 7;
  const sev = iv.find((x) => x === 9 || x === 10 || x === 11);
  const tones = [0, third, fifth, ...(sev !== undefined ? [sev] : [])];
  const inv = (v: number[]) => tones.indexOf(pc(v[0] - c.root));
  const out = closeVoicings(tones.map((x) => c.root + x), 55, 65).sort((a, b) => inv(a) - inv(b));
  return out.length ? out : [[60, 64, 67]];
}

// ---------------------------------------------------------------- rootless and guide tones (the band's comping)

/** Rootless voicing candidates for a chord: both forms (3-5-7-9 and 7-9-3-5, the 13th for the 5th where the symbol has
 *  it), in every octave placement inside D3–A4; a triad gets its three close inversions. */
export function rootlessForms(c: RootIv): number[][] {
  const iv = c.iv.map((x) => x % 12);
  const has = (x: number) => iv.includes(x);
  const third = has(4) ? 4 : has(3) ? 3 : has(5) ? 5 : 4;
  const seventh = has(10) ? 10 : has(11) ? 11 : has(9) ? 9 : null;
  const fifth = has(7) ? 7 : has(6) ? 6 : has(8) ? 8 : 7;
  const ninth = c.iv.find((x) => x === 13 || x === 15) !== undefined ? c.iv.find((x) => x === 13 || x === 15)! % 12 : c.iv.includes(14) || seventh !== null ? 2 : null;
  const thirteenth = c.iv.includes(21) ? 9 : null;
  const upper = thirteenth ?? fifth;
  const forms: number[][] = seventh === null ? [[third, fifth, 0], [0, third, fifth], [fifth, 0, third]] : [[third, upper, seventh, ninth ?? 0], [seventh, ninth ?? 0, third, upper]];
  const out: number[][] = [];
  for (const f of forms) {
    for (let base = 50; base <= 62; base++) {
      if (pc(base) !== pc(c.root + f[0])) continue;
      const v = [base];
      for (const x of f.slice(1)) {
        let m = v[v.length - 1] + 1;
        while (pc(m) !== pc(c.root + x)) m++;
        v.push(m);
      }
      if (v[v.length - 1] <= 70) out.push(v);
    }
  }
  return out.length ? out : [[60, 64, 67]];
}

/** Guide tones (3 and 7, either on top) of a chord, every placement between D3 and about A4 ([V] Purcell, STYLE-SOUL §2.3). */
export function guideTonePairs(c: RootIv): number[][] {
  const iv = c.iv.map((x) => x % 12);
  const has = (x: number) => iv.includes(x);
  const third = has(4) ? 4 : has(3) ? 3 : has(5) ? 5 : 4;
  const sev = has(10) ? 10 : has(11) ? 11 : has(9) ? 9 : 10;
  const out: number[][] = [];
  for (let base = 50; base <= 64; base++) {
    if (pc(base) === pc(c.root + third)) out.push([base, base + pc(sev - third)]);
    if (pc(base) === pc(c.root + sev)) out.push([base, base + pc(third - sev)]);
  }
  return out.filter((v) => v[1] > v[0]);
}

/** The candidate nearest the previous voicing (least total movement, then the top voice nearest); with nothing before,
 *  the one whose bottom is nearest G3. */
export function voiceLead(cands: number[][], prev: number[] | null): number[] {
  if (!prev) return cands.sort((a, b) => Math.abs(a[0] - 55) - Math.abs(b[0] - 55))[0];
  const cost = (v: number[]) => {
    const a = [...v].sort((x, y) => x - y);
    const b = [...prev].sort((x, y) => x - y);
    let s = 0;
    for (let i = 0; i < Math.max(a.length, b.length); i++) s += Math.abs((a[Math.min(i, a.length - 1)] ?? 0) - (b[Math.min(i, b.length - 1)] ?? 0));
    return s + 0.5 * Math.abs(a[a.length - 1] - b[b.length - 1]);
  };
  return [...cands].sort((a, b) => cost(a) - cost(b))[0];
}

// ---------------------------------------------------------------- Latin comping (STYLE-BRAZIL)

/** Right-hand voicing kinds of the Latin comps (voice-led by voiceLead). */
export type LatinVoicingKind = 'shell' | 'rootless' | 'color' | 'close';
/** Every octave placement of a set of intervals (bottom to top, above the root) with its lowest note in [lo, hi]. */
function placements(c: RootIv, ivs: number[], lo: number, hi: number): number[][] {
  const out: number[][] = [];
  for (let base = lo; base <= hi; base++) {
    if (pc(base - c.root - ivs[0]) !== 0) continue;
    out.push(ivs.map((x) => base + x - ivs[0]));
  }
  return out;
}
/**
 * shell: 3 and 7 (6 on a 6th chord), either on top ([C] the shell); rootless: the 4-way close A / B forms (rootlessForms,
 * [C] Levine); color: 3–6–9 on a major chord (6/9), the stacks of 4ths from the chord-scale — m7 E A D G over D (9–5–1–11),
 * 7 F B E A over G (♭7–3–13–9) — STYLE-BRAZIL §1(b) [C] Levine, the table's own degrees; close: close triads / 7ths.
 * The lowest note at F3 or above (an octave up when no placement is).
 */
export function latinVoicings(c: RootIv, kind: LatinVoicingKind): number[][] {
  const all = latinVoicings0(c, kind);
  const high = all.filter((v) => Math.min(...v) >= 53);
  return high.length ? high : all.map((v) => v.map((m) => m + 12));
}
function latinVoicings0(c: RootIv, kind: LatinVoicingKind): number[][] {
  const has = (x: number) => c.iv.some((y) => pc(y) === x);
  const third = has(4) ? 4 : 3;
  const sev = has(10) ? 10 : has(11) ? 11 : 9;
  if (kind === 'shell') return [...placements(c, [third, sev], 52, 64), ...placements(c, [sev, third + 12], 52, 64)];
  if (kind === 'close') return closeVoicingsOf(c);
  if (kind === 'color') {
    if (has(4) && !has(10)) return placements(c, [4, 9, 14], 52, 64);
    if (has(3) && has(10) && has(7)) return placements(c, [2, 7, 12, 17], 52, 64);
    if (has(4) && has(10) && has(7) && !c.iv.includes(13) && !c.iv.includes(18)) return placements(c, [10, 16, 21, 26], 50, 62);
  }
  return rootlessForms(c);
}

/** A close 4-note chord of `pcs` with its top voice the chord tone nearest `aim` (inside lo…hi): the Harris 6th /
 *  diminished drills' upper voices. */
export function closeTopNear(pcs: readonly number[], aim: number, lo = 67, hi = 79): number[] {
  let top = aim;
  for (let d = 0; d <= 12; d++) {
    if (aim - d >= lo && pcs.includes(pc(aim - d))) {
      top = aim - d;
      break;
    }
    if (aim + d <= hi && pcs.includes(pc(aim + d))) {
      top = aim + d;
      break;
    }
  }
  const v = [top];
  for (let p = top - 1; v.length < 4; p--) if (pcs.includes(pc(p))) v.push(p);
  return v.sort((a, b) => a - b);
}

// ---------------------------------------------------------------- stacked and led close chords

/** Pitch classes `root + offs` stacked upward in the given order: the first at or above `from`, each next above the last. */
export function stackUp(root: number, offs: readonly number[], from: number): number[] {
  const out: number[] = [];
  let at = from;
  for (const o of offs) {
    const p = at + pc(root + o - at);
    out.push(p);
    at = p + 1;
  }
  return out;
}
/** A chord's tones (root + ints, each pitch class once, in that order) stacked close from `low` up: the plain comping
 *  voicing of the ear games (the root from C3–B3 by default, the rest above it). */
export function chordStack(root: number, ints: readonly number[], low = 48): number[] {
  const pcs: number[] = [];
  for (const i of ints) if (!pcs.includes(pc(root + i))) pcs.push(pc(root + i));
  return stackUp(0, pcs, low);
}
/** A close voicing of a chord's colour tones (3rd, 7th / 6th, upper tones; a triad whole) around middle C: the chart
 *  backing's piano. */
export function colourClose(c: RootIv): number[] {
  const tones = c.iv.length >= 4 ? c.iv.slice(1) : c.iv;
  const out = tones.map((x) => 53 + pc(c.root + x - 53)).sort((a, b) => a - b);
  return [...new Set(out)].slice(0, 4);
}
/** Close triads (pitch-class sets, one per chord) inside a window, each as near as possible to the one before (smooth
 *  block chords); the first with its bottom nearest middle C. */
export function ledTriads(triads: readonly number[][], lo = 55, hi = 74): number[][] {
  const out: number[][] = [];
  let prev: number[] | null = null;
  for (const pcs of triads) {
    const cands: number[][] = [];
    for (let inv = 0; inv < 3; inv++)
      for (let oct = 36; oct <= 84; oct += 12) {
        const ord = [...pcs.slice(inv), ...pcs.slice(0, inv)];
        const v: number[] = [];
        let last = oct - 1;
        for (const x of ord) {
          let p = oct + pc(x - oct);
          while (p <= last) p += 12;
          v.push(p);
          last = p;
        }
        if (v[0] >= lo && v[2] <= hi) cands.push(v);
      }
    const cost = (v: number[]) => (prev ? v.reduce((a, p, i) => a + Math.abs(p - prev![i]), 0) : Math.abs(v[0] - 60));
    cands.sort((a, b) => cost(a) - cost(b) || a[0] - b[0]);
    prev = cands[0];
    out.push(prev);
  }
  return out;
}

// ---------------------------------------------------------------- shells

/** A 1-7-3 shell (root, 7th, the 3rd an octave up), the root in [lo, lo + 11]: the bebop time items' comping. */
export function shell173(root: number, third: number, seventh: number, lo: number): number[] {
  const r = lo + pc(root - lo);
  return [r, r + seventh, r + 12 + third];
}
/** Two-note shells under a line, one per chord: the root (C2–B2) and the guide tone (offsets `guide`) nearest the last
 *  one's (starting near E3). */
export function rootGuideShells(chords: readonly { root: number; guide: readonly number[]; beats: number }[]): { beat: number; dur: number; v: number[] }[] {
  const out: { beat: number; dur: number; v: number[] }[] = [];
  let beat = 0;
  let prevTop = 52;
  for (const c of chords) {
    const root = 36 + pc(c.root - 36);
    const g = c.guide.map((x) => root + x);
    const top = g.reduce((a, b) => (Math.abs(b - prevTop) < Math.abs(a - prevTop) ? b : a));
    out.push({ beat, dur: c.beats, v: [root, top] });
    prevTop = top;
    beat += c.beats;
  }
  return out;
}
export type ShellForm = '1-3-7' | '1-7-3' | '1-3';
/**
 * Held shells for a chart, one per chord (Encore's "LH plays the shell voicings"): the root E2–E♭3, then 1-3-7 or 1-7-3
 * (the 3rd an octave up), whichever moves the upper notes least from the chord before (the first: the top nearest G3,
 * kept below about E4); a chord without a 7th gets root and 3rd only.
 */
export function ledShells(chords: readonly { root: number; third: number; seventh: number | null; beats: number }[]): { beat: number; dur: number; pitches: number[]; voicing: ShellForm }[] {
  const out: { beat: number; dur: number; pitches: number[]; voicing: ShellForm }[] = [];
  let beat = 0;
  let prevUpper: number[] | null = null;
  for (const c of chords) {
    const root = 40 + pc(c.root - 4);
    if (c.seventh === null) {
      out.push({ beat, dur: c.beats, pitches: [root, root + c.third], voicing: '1-3' });
      prevUpper = [root + c.third];
    } else {
      const a = [root + c.third, root + c.seventh]; // 1-3-7
      const b = [root + c.seventh, root + c.third + 12]; // 1-7-3
      const move = (u: number[]) => (prevUpper ? Math.abs(u[0] - prevUpper[0]) + Math.abs(u[u.length - 1] - prevUpper[prevUpper.length - 1]) : 0);
      const score = (u: number[]) => (prevUpper ? move(u) : Math.abs(u[u.length - 1] - 55)) + Math.max(0, u[u.length - 1] - 64) * 2;
      const pick = score(b) < score(a) ? b : a;
      out.push({ beat, dur: c.beats, pitches: [root, ...pick], voicing: pick === a ? '1-3-7' : '1-7-3' });
      prevUpper = pick;
    }
    beat += c.beats;
  }
  return out;
}

/** A dominant's 7♭9 without its root (3, 5, ♭7, ♭9), pitch classes: one diminished 7th, shared by the four brothers. */
export const rootless7b9 = (root: number): number[] => [4, 7, 10, 1].map((x) => pc(root + x));
/** The rootless 7♭9 (dim) voicing in the left hand: its four inversions from D3 up, the one nearest the last (voice by
 *  voice); the first inversion with nothing before. */
export function ledRootless7b9(root: number, prev: number[] | null): number[] {
  const pcs = rootless7b9(root);
  const cands = [0, 1, 2, 3].map((k) => {
    const base = 50 + pc(pcs[k] - 50);
    const out: number[] = [];
    for (let q = base; out.length < 4; q++) if (pcs.includes(pc(q))) out.push(q);
    return out;
  });
  if (!prev) return cands[0];
  const cost = (v: number[]) => v.reduce((a, m, i) => a + Math.abs(m - prev[Math.min(i, prev.length - 1)]), 0);
  return cands.reduce((a, b) => (cost(b) < cost(a) ? b : a));
}
