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
