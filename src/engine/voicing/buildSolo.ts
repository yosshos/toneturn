// Solo jazz piano voicings after Jeremy Siskind (docs/research/SISKIND-SOLO-PIANO.md; moved from soloPiano.ts into the
// voicing engine, SPEC-VOICING-ENGINE: one builder per concern): the chord table, bass notes, the two-note "Bud Powell"
// and three-note Type A / B bass shells with their variants, 3 + 7 shells, rootless A / B, the stride chord, walking
// 10ths, and the shared-hands voicings with their four rules. soloPiano.ts keeps the patterns (stride, comping
// vocabulary, shuttle) and the free-comp grader. Re-exported by voicing/build.ts. Pure.
// Sources and `verify` marks: see soloPiano.ts and the research doc.

import { twoHandGrips } from './buildChart';

const mod12 = (n: number): number => ((n % 12) + 12) % 12;

export type SQ = 'maj7' | '7' | 'm7' | 'm7b5' | 'dim7' | '6' | 'm6';
/** Chord tones above the root (semitones): 3rd, 5th, 7th (the 6th of a 6 chord, the ♭♭7 of a °7), 9th. */
export const SQI: Record<SQ, { third: number; fifth: number; seventh: number; ninth: number; label: string }> = {
  maj7: { third: 4, fifth: 7, seventh: 11, ninth: 14, label: 'maj7' },
  '7': { third: 4, fifth: 7, seventh: 10, ninth: 14, label: '7' },
  m7: { third: 3, fifth: 7, seventh: 10, ninth: 14, label: 'm7' },
  m7b5: { third: 3, fifth: 6, seventh: 10, ninth: 14, label: 'm7♭5' },
  dim7: { third: 3, fifth: 6, seventh: 9, ninth: 14, label: '°7' },
  '6': { third: 4, fifth: 7, seventh: 9, ninth: 14, label: '6' },
  m6: { third: 3, fifth: 7, seventh: 9, ninth: 14, label: 'm6' },
};
export interface SChord {
  /** Root pitch class. */
  root: number;
  q: SQ;
}
/** A chord placed in time (beats from 0). */
export interface TChord extends SChord {
  beat: number;
  beats: number;
}
export const isDom = (q: SQ): boolean => q === '7';
export const isMinorish = (q: SQ): boolean => q === 'm7' || q === 'm6' || q === 'm7b5';
/** The pitch with pitch class `pc` inside [lo, lo + 11]. */
export const pitchIn = (pc: number, lo: number): number => lo + mod12(pc - lo);
/**
 * [PSJP-A] Bass: as low as possible (the bottom two octaves); chords: the essential definition between C3 and G4 —
 * below is muddy, above is pretty but does not define the harmony; melody: about the two octaves above middle C; the top
 * two octaves for special effects only.
 */
export const REG = { bassLo: 28, bassHi: 47, chordLo: 48, chordHi: 67, melodyLo: 60, melodyHi: 84 } as const;
/** Bass notes: a single root as low as practical, or root + 5th ("strong and open", his preferred harmonisation). */
export function bassNote(c: SChord, withFifth = false): number[] {
  const b = pitchIn(c.root, 33); // A1–G♯2: low, and above the rarely used lowest A, B♭, B
  return withFifth ? [b, b + SQI[c.q].fifth] : [b];
}
export type BPForm = '3' | '10' | '7';
/** Is a key black? (The 9th-under-the-thumb rule needs 9 and 10 the same colour.) */
export const isBlack = (pc: number): boolean => [1, 3, 6, 8, 10].includes(mod12(pc));
/** [PSJP-B] "Can't reach a 10th: add the 9th and take 9 and 10 with the thumb when both are white or both black." */
export const thumbNinthOk = (c: SChord): boolean => isBlack(c.root + SQI[c.q].ninth) === isBlack(c.root + SQI[c.q].third);
/**
 * [PSJP-B] Two-note bass shells, "Bud Powell voicings": the root plus one essential tone — the 3rd a 3rd above (C3+E3), a
 * 10th above (C2+E3: a lower, richer bass) or the 7th (C3+B3). The root sits in F2–E3 (D3+F3, G2+B2, C3+E3 as in his
 * ii–V–I), the 10th's root in G1–F♯2. `thumb9`: the 9th added under the 10th where 9 and 10 share a colour.
 */
export function bpShell(c: SChord, form: BPForm, thumb9 = false): number[] {
  const Q = SQI[c.q];
  if (form === '10') {
    const b = pitchIn(c.root, 31);
    return thumb9 && thumbNinthOk(c) ? [b, b + Q.ninth, b + 12 + Q.third] : [b, b + 12 + Q.third];
  }
  const b = pitchIn(c.root, 41);
  return [b, b + (form === '3' ? Q.third : Q.seventh)];
}
/**
 * [PSJP-B] ii–V–I in two-note shells, alternating 3rd and 7th for the voice leading: starting with the 3rd D3+F3 → G2+F3
 * → C3+E3; starting with the 7th D3+C4 → G2+B2 → C3+B3 (the second is the doc's own voicing — verify against Ex. B.3).
 */
export function bpAlternate(cs: SChord[], start: '3' | '7'): number[][] {
  return cs.map((c, i) => bpShell(c, (i % 2 === 0) === (start === '3') ? '3' : '7'));
}
/** [PSJP-B] Three-note Type A bass shell 1-3-7 (fits any hand; the bass sits fairly high): Dm7 D3-F3-C4, G7 G2-B2-F3, Cmaj7 C3-E3-B3. */
export function shellA(c: SChord): number[] {
  const b = pitchIn(c.root, 41);
  return [b, b + SQI[c.q].third, b + SQI[c.q].seventh];
}
/**
 * [PSJP-B] Three-note Type B bass shell 1-7-10 (needs a big hand): Dm7 D2-C3-F3, G7 G2-F3-B3, Cmaj7 C2-B2-E3. `thumb9`:
 * the 9th under the 10th for the thumb (where 9 and 10 share a colour) — the 9th-under-the-thumb rule applied to the
 * Type B shell is the doc's reading (verify).
 */
export function shellB(c: SChord, thumb9 = false): number[] {
  const Q = SQI[c.q];
  const b = pitchIn(c.root, 36);
  return thumb9 && thumbNinthOk(c) ? [b, b + Q.seventh, b + Q.ninth, b + 12 + Q.third] : [b, b + Q.seventh, b + 12 + Q.third];
}
/** [PSJP-B] The 5th replacing the root under a shell: a lower reach in Type A, no stretch in Type B (C: G2-E3-B3, G2-B2-E3). */
export function withFifthBass(v: number[], c: SChord): number[] {
  const top = v.slice(1);
  let f = pitchIn(c.root + SQI[c.q].fifth, Math.min(...top) - 12);
  if (f >= Math.min(...top)) f -= 12;
  return [f, ...top];
}
/** [PSJP-B] The tritone replacing the root on a dominant (a built-in tritone sub): G7 → D♭2-F3-B3. */
export function withTritoneBass(c: SChord): number[] {
  const Q = SQI[c.q];
  const b = pitchIn(c.root + 6, 36);
  const sev = pitchIn(c.root + Q.seventh, 48);
  return [b, sev, sev + mod12(Q.third - Q.seventh)];
}
/**
 * [PSJP-B] Shells: just the 3rd and the 7th, Type A (3rd below) or Type B (7th below), chosen for the smoothest voice
 * leading, kept between C3 and G4 (Cmaj7 A = E3+B3, B = B2+E3 — the B form only where its 7th stays at C3 or above).
 */
export function guideShell(c: SChord, prev: number[] | null): number[] {
  const Q = SQI[c.q];
  const t = mod12(c.root + Q.third);
  const s = mod12(c.root + Q.seventh);
  const cands: number[][] = [];
  for (let x = REG.chordLo; x <= 60; x++) {
    if (mod12(x) === t) cands.push([x, x + mod12(s - t)]);
    if (mod12(x) === s) cands.push([x, x + mod12(t - s)]);
  }
  const fit = cands.filter((v) => v[1] <= REG.chordHi);
  return nearestTo(fit.length ? fit : cands, prev, 55);
}
/** The candidate nearest the previous voicing (summed nearest moves), else nearest a centre pitch. */
export function nearestTo(cands: number[][], prev: number[] | null, centre: number): number[] {
  const cost = (v: number[]) => (prev?.length ? v.reduce((a, m) => a + Math.min(...prev.map((p) => Math.abs(p - m))), 0) : Math.abs(v.reduce((a, b) => a + b, 0) / v.length - centre));
  return cands.slice().sort((a, b) => cost(a) - cost(b))[0];
}
/**
 * [PSJP-B] Rootless voicings around middle C: Type A 3-(5)-7-9, Type B 7-9-3-(5). "Avoid stacks of thirds": on major and
 * dominant chords the 13th replaces the 5th (G7 A = B3-E4-F4-A4); on m7 the stack is accepted.
 */
export function rootless(c: SChord, type: 'A' | 'B'): number[] {
  const Q = SQI[c.q];
  const colour = c.q === 'maj7' || isDom(c.q) ? 9 : Q.fifth;
  const pcs = type === 'A' ? [Q.third, colour, Q.seventh, Q.ninth] : [Q.seventh, Q.ninth, Q.third + 12, colour + 12];
  const lo = type === 'A' ? 50 : 46;
  const base = pitchIn(c.root + pcs[0], lo);
  return pcs.map((x) => base + (x - pcs[0]));
}
/** [PSJP-B Ex. B.16] The same chord in every register: bass alone → two-note shell → Type A bass shell → Type B bass shell → Type A rootless → Type B rootless. */
export function sixPlaces(c: SChord): number[][] {
  return [bassNote(c), bpShell(c, '3'), shellA(c), shellB(c), rootless(c, 'A'), rootless(c, 'B')];
}
/** The stride chord on 2 and 4: 3-5-7 close in the middle register (G3–E4), or the shell (3 + 7) for shell stride. */
export function strideHandChord(c: SChord, shell: boolean, prev: number[] | null): number[] {
  if (shell) return guideShell(c, prev);
  const Q = SQI[c.q];
  const cands = [0, 1, 2].map((k) => {
    const pcs = [Q.third, Q.fifth, Q.seventh];
    const ord = [...pcs.slice(k), ...pcs.slice(0, k).map((x) => x + 12)];
    const b = pitchIn(c.root + ord[0], 52);
    return ord.map((x) => b + (x - ord[0]));
  });
  return nearestTo(cands, prev, 60);
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
/**
 * Walking 10ths [7SS #2; "Learn to Love Tenths"]: every beat a 10th — the bass plus a diatonic 10th above — moving by
 * step into the next chord. C example: C2+E3 → D2+F3 → E2+G3 → F2+A3 (C6 to F). Teddy Wilson / Hank Jones style (the
 * scalewise procedure is the doc's reading — verify). `degrees` are major-scale degrees (0 = the key's 1) per beat;
 * `chrom` maps a beat to a chromatic bass (a passing diminished) with the 10th above it a minor 10th.
 */
export function walkingTenths(key: number, degrees: number[], chrom: Record<number, number> = {}, thumb9 = false): number[][] {
  const lo = pitchIn(key, 33);
  const deg = (d: number): number => lo + 12 * Math.floor(d / 7) + MAJOR[((d % 7) + 7) % 7];
  return degrees.map((d, i) => {
    if (chrom[i] !== undefined) {
      const b = lo + chrom[i];
      return thumb9 && isBlack(b + 14) === isBlack(b + 15) ? [b, b + 14, b + 15] : [b, b + 15];
    }
    const b = deg(d);
    const ten = deg(d + 2) + 12;
    const nine = deg(d + 1) + 12;
    return thumb9 && isBlack(nine) === isBlack(ten) ? [b, nine, ten] : [b, ten];
  });
}
/**
 * [SHV] Roles: the RH holds the melody (pinky, ring, middle), the LH the bass (pinky, ring, middle), and the thumbs and
 * index fingers of both hands share the chord in the middle. His four guidelines: (1) include the 3rd and 7th; (2) don't
 * double; (3) space the notes fairly evenly; (4) avoid minor 9ths (a note a ♭9 above a lower one). Thresholds for "fairly
 * evenly" are ours (verify the spacing taste): every gap between the shared notes at most a major 6th, the largest at
 * most 7 semitones more than the smallest, the melody at most an octave above the top shared note, and the bass to the
 * first shared note at most a 12th.
 */
export interface SharedCheck {
  has37: boolean;
  noDouble: boolean;
  even: boolean;
  noMinor9: boolean;
  ok: boolean;
}
/** The bass part of a voicing: the lowest note, and the 5th right above it when present (root + 5th). */
export function splitShared(v: number[]): { bass: number[]; inner: number[] } {
  const s = [...v].sort((a, b) => a - b);
  const two = s.length > 2 && s[1] - s[0] === 7;
  return { bass: two ? s.slice(0, 2) : s.slice(0, 1), inner: s.slice(two ? 2 : 1) };
}
/** Check the four rules on a whole shared-hands voicing (bass part, shared notes, melody on top). */
export function sharedRules(v: number[], c: SChord): SharedCheck {
  const s = [...v].sort((a, b) => a - b);
  const Q = SQI[c.q];
  const pcs = s.map(mod12);
  const has37 = pcs.includes(mod12(c.root + Q.third)) && pcs.includes(mod12(c.root + Q.seventh));
  const noDouble = new Set(pcs).size === pcs.length;
  const { bass, inner } = splitShared(s);
  // the shared notes (all but the top note, the melody): even among themselves; the melody at most an octave above them
  const shared = inner.slice(0, -1);
  const gaps = shared.slice(1).map((x, i) => x - shared[i]);
  const top = inner[inner.length - 1] - (shared[shared.length - 1] ?? inner[0]);
  const even = shared.length >= 2 && gaps.every((g) => g >= 1 && g <= 9) && Math.max(...gaps) - Math.min(...gaps) <= 7 && top >= 1 && top <= 12 && shared[0] - bass[bass.length - 1] <= 19;
  let noMinor9 = true;
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (s[j] - s[i] >= 13 && (s[j] - s[i]) % 12 === 1) noMinor9 = false;
  return { has37, noDouble, even, noMinor9, ok: has37 && noDouble && even && noMinor9 };
}
/** The tones a shared voicing may use above the bass: 3, 5, 7, 9; the 13th on major and dominant, the 11th on minor [PSJP-B colour-tone rules]. */
export function sharedPalette(c: SChord): number[] {
  const Q = SQI[c.q];
  const xs = [Q.third, Q.fifth, Q.seventh, 14];
  if (c.q === 'maj7' || isDom(c.q)) xs.push(9);
  if (isMinorish(c.q) && c.q !== 'm7b5') xs.push(5);
  return [...new Set(xs.map((x) => mod12(x)))];
}
/**
 * Every shared-hands voicing of a chord under a melody note (full voicings: bass part, shared notes; the melody is not
 * included — it sounds on top). The bass is the root in C2–B2, alone or with its 5th; three or four shared notes with
 * the 3rd and 7th, from the palette, none doubling the melody or the bass; hand spans: LH (bass + the two lowest shared
 * notes) within a 10th, RH (the upper shared notes + the melody) within an 11th, as in the doc's Cmaj7 example (our reading of the finger
 * roles [SHV] — verify); and the four rules.
 */
export function sharedCandidates(c: SChord, melody: number): number[][] {
  const key = `${c.root}|${c.q}|${melody}`;
  const hit = SH_CACHE.get(key);
  if (hit) return hit;
  const Q = SQI[c.q];
  const third = mod12(c.root + Q.third);
  const sev = mod12(c.root + Q.seventh);
  const mpc = mod12(melody);
  const out: number[][] = [];
  if (mpc === mod12(c.root)) {
    SH_CACHE.set(key, out);
    return out;
  }
  for (let b = 36; b <= 47; b++) {
    if (mod12(b) !== mod12(c.root)) continue;
    for (const withFifth of [false, true]) {
      if (withFifth && (Q.fifth !== 7 || mpc === mod12(c.root + 7))) continue;
      const bass = withFifth ? [b, b + 7] : [b];
      const used = new Set([...bass.map(mod12), mpc]);
      // rule 1: the 3rd and 7th — the melody may be one of them (then the shared notes need not double it)
      const req = [third, sev].filter((p) => !used.has(p));
      const pool = sharedPalette(c).map((x) => mod12(c.root + x)).filter((p) => !used.has(p) && !req.includes(p));
      const sets: number[][] = [];
      const extras = (k: number): number[][] => (k === 0 ? [[]] : pool.flatMap((x, i) => extras(k - 1).filter((r) => r.every((y) => pool.indexOf(y) > i)).map((r) => [x, ...r])));
      for (const size of [3, 4]) if (size - req.length >= 0) for (const ex of extras(size - req.length)) sets.push([...req, ...ex]);
      for (const set of sets)
        for (const ord of perms(set)) {
          for (let first = bass[bass.length - 1] + 1; first <= bass[bass.length - 1] + 19; first++) {
            if (mod12(first) !== ord[0]) continue;
            const v = [first];
            for (let k = 1; k < ord.length; k++) v.push(v[k - 1] + (mod12(ord[k] - v[k - 1]) || 12));
            if (v[v.length - 1] >= melody) continue;
            const full = [...bass, ...v];
            if (!sharedHands(full, melody)) continue;
            if (v[0] < 45 || v[v.length - 1] > 79) continue;
            if (!sharedRules([...full, melody], c).ok) continue;
            out.push(full);
          }
        }
    }
  }
  SH_CACHE.set(key, out);
  return out;
}
const SH_CACHE = new Map<string, number[][]>();
/**
 * Which hand plays what in a shared voicing: the LH the bass part and one or two shared notes (thumb and index, the
 * thumb may take two — the corner thumb), the RH the rest and the melody; LH within a 10th, RH within an 11th. The two
 * splits (2 LH + rest RH, then 1 LH) follow his inner-voice hand splits (3 + 2 / 2 + 3) — our reading, verify.
 */
export function sharedHands(full: number[], melody: number): { lh: number[]; rh: number[] } | null {
  const { bass, inner } = splitShared(full);
  for (const k of [2, 1, 3]) {
    if (k > inner.length) continue;
    const lh = [...bass, ...inner.slice(0, k)];
    const rh = [...inner.slice(k), melody];
    if (lh[lh.length - 1] - lh[0] <= 16 && rh[rh.length - 1] - rh[0] <= 17) return { lh, rh };
  }
  return null;
}
function perms(xs: number[]): number[][] {
  if (xs.length <= 1) return [xs.slice()];
  return xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}
/**
 * The leaps between two shared voicings hand by hand (owner 2026-12-07, minimal motion): with Siskind's hand split the
 * same shared note can change hands, so a path that is smooth over all the shared notes may still make one hand jump.
 * Counts, in each hand (the LH without its bass part), the voices that move a 4th or more, voice by voice in pitch order
 * (nearest note when the hand's size changes).
 */
export function sharedHandLeaps(a: number[], ma: number, b: number[], mb: number): number {
  const ha = sharedHands(a, ma);
  const hb = sharedHands(b, mb);
  if (!ha || !hb) return 0;
  const ba = splitShared(a).bass.length;
  const bb = splitShared(b).bass.length;
  const one = (x: number[], y: number[]): number => {
    if (!x.length || !y.length) return 0;
    if (x.length === y.length) return y.filter((p, i) => Math.abs(p - x[i]) >= 5).length;
    return y.filter((p) => Math.min(...x.map((q) => Math.abs(q - p))) >= 5).length;
  };
  return one(ha.lh.slice(ba), hb.lh.slice(bb)) + one(ha.rh, hb.rh);
}
/** One shared voicing: the candidate nearest the previous one (shared notes), no hand leaping where another avoids it;
 * else the most even one near the middle. */
export function sharedVoicing(c: SChord, melody: number, prev: number[] | null, prevMelody?: number): number[] | null {
  const cands = sharedCandidates(c, melody);
  if (!cands.length) return null;
  const inner = (v: number[]) => splitShared(v).inner;
  const cost = (v: number[]) => {
    const iv = inner(v);
    if (prev) {
      const pv = inner(prev);
      return iv.reduce((a, m) => a + Math.min(...pv.map((p) => Math.abs(p - m))), 0) + Math.abs(v[0] - prev[0]) * 0.2 + (prevMelody !== undefined ? 40 * sharedHandLeaps(prev, prevMelody, v, melody) : 0);
    }
    const gaps = [...iv, melody].slice(1).map((x, i) => x - [...iv, melody][i]);
    return Math.max(...gaps) - Math.min(...gaps) + Math.abs(iv[0] - 52) * 0.3 + (iv.length === 4 ? 0 : 1);
  };
  return cands.slice().sort((a, b) => cost(a) - cost(b))[0];
}

/** The chord table's qualities as intervals above the root. */
export const QIV: Record<SQ, number[]> = { maj7: [0, 4, 7, 11], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9] };
/** The comping voicing types (SPEC-LH-FOUNDATIONS §8 build item 2: one function, a type parameter). */
export type CompVType = 'rootless' | 'shell' | 'two-hand';
/**
 * The comping voicing, led smoothly: rootless A / B in the middle register (C3–G4) [PSJP-B]; the three-note shells 1-3-7
 * and 1-7-3 (soloPiano shellA / shellB, the grips of k-sharm-57); the two-hand A / B (the grip of k-sharm-61, chartDrills
 * twoHandGrips): `L` the left hand's notes, `R` the right hand's (empty for the one-hand types).
 */
export function compVoicings(cs: TChord[], type: CompVType = 'rootless'): Map<TChord, { L: number[]; R: number[] }> {
  const m = new Map<TChord, { L: number[]; R: number[] }>();
  let prev: number[] | null = null;
  for (const c of cs) {
    if (type === 'two-hand') {
      const gs = twoHandGrips(c.root, QIV[c.q]);
      const all = gs.map((g) => [...g.lh, ...g.rh]);
      const v: number[] = nearestTo(all, prev, 60);
      const g = gs[all.indexOf(v)] ?? gs[0];
      prev = v;
      m.set(c, { L: g.lh, R: g.rh });
      continue;
    }
    const v: number[] = type === 'shell' ? nearestTo([shellA(c), shellB(c)], prev, 48) : nearestTo([rootless(c, 'A'), rootless(c, 'B')], prev, 57);
    prev = v;
    m.set(c, { L: v, R: [] });
  }
  return m;
}
