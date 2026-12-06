// SPEC-SCALE-SWITCHING §3, §4 (P0): the line core of the switch rungs. Pure, no imports from the generator.
// - next (§3.1): keep the direction, take the next note of the new scale strictly beyond the last one; at a switch the
//   line turns when fewer than |S| notes of the new scale are left before the edge (the look-ahead turn), toward the
//   longer run when both sides are short.
// - nearest (§3.2, chord-tone rungs only): the chord tone nearest the last note, the last note itself excluded.
// - the tell note (§3.3): the first note of a segment where the new-scale line and the stay line differ.
// - the partner spelling (§3.6): by letter, with the minor 3rd as an augmented 2nd and the tritone as a diminished 5th
//   where the plain letter would need a double accidental.
// - vary (§4.2): an index into the kind's ordered draw table; a per-item permutation for the draw.

import type { DrillSpec } from './types';
import { familyNeckStored } from '../registry/owner';

export type Dir = 1 | -1;
export type Rule = 'next' | 'nearest';
/** The range [lo, hi] (MIDI, inclusive) of segment `seg`. */
export type RangeOf = (seg: number) => [number, number];

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
/** Major-scale intervals (the switch rungs of P0 are major keys). */
export const MAJOR_INTS = [0, 2, 4, 5, 7, 9, 11];
export const majorPcs = (tonic: number): number[] => MAJOR_INTS.map((x) => mod12(tonic + x));

/** One segment of a switch line: its pitch-class set, its spelling, its length in notes, an optional fixed direction. */
export interface Seg {
  pcs: number[];
  /** pitch class → written name ("F♯", "C♭"); passed through to the notes by the generator. */
  spell: Record<number, string>;
  notes: number;
  /** A fixed direction for the whole segment (SW2, CH4 op 1): the segment starts on the next pitch that way. */
  dir?: Dir;
  /** The restart sibling (§4.4): the segment's first note is this tonic pitch class instead of the continuation. */
  restart?: number;
}
export interface LineNote {
  pitch: number;
  seg: number;
  /** The direction the line moves in from this note on. */
  dir: Dir;
  /** The first note of segment ≥ 1 (the bar note). */
  bar?: true;
  /** The first note of the segment where the line and the stay line differ. */
  tell?: true;
  /** The line turned at this switch (look-ahead or range edge). Never set by a segment's fixed direction. */
  edge?: true;
}

const uniq = (xs: readonly number[]): number[] => [...new Set(xs.map(mod12))].sort((a, b) => a - b);
export const sameSet = (a: readonly number[], b: readonly number[]): boolean => {
  const x = uniq(a);
  const y = uniq(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

/** inRange(S): the pitches lo…hi whose pitch class is in S, ascending. */
export function inRange(S: readonly number[], lo: number, hi: number): number[] {
  const set = new Set(S.map(mod12));
  const out: number[] = [];
  for (let x = lo; x <= hi; x++) if (set.has(mod12(x))) out.push(x);
  return out;
}

/** run(p, d, S, k): the k pitches of inRange(S) strictly beyond p in direction d, in order (fewer if the edge comes first). */
export function run(p: number, d: Dir, S: readonly number[] | ReadonlySet<number>, k: number, lo: number, hi: number): number[] {
  const set = S instanceof Set ? S : new Set((S as readonly number[]).map(mod12));
  const out: number[] = [];
  for (let x = Math.max(lo, Math.min(hi, p + d)); out.length < k && x >= lo && x <= hi; x += d) if ((d > 0 ? x > p : x < p) && set.has(mod12(x))) out.push(x);
  return out;
}

/** §3.1 next, at a switch: the look-ahead turn, then the first pitch of S strictly beyond p. */
export function next(p: number, d: Dir, S: readonly number[] | ReadonlySet<number>, lo: number, hi: number): { q: number; d: Dir; edge: boolean } {
  const k = S instanceof Set ? S.size : uniq(S as readonly number[]).length;
  const a = run(p, d, S, k, lo, hi).length;
  const b = run(p, -d as Dir, S, k, lo, hi).length;
  let nd = d;
  if (a < k && (b >= k || b > a)) nd = -d as Dir;
  const q = run(p, nd, S, 1, lo, hi)[0];
  if (q === undefined) throw new Error(`next: no pitch of the scale beyond ${p} in [${lo}, ${hi}]`);
  return { q, d: nd, edge: nd !== d };
}

/**
 * §3.2 nearest (chord-tone rungs): the tone of S nearest p inside the range, p itself excluded (the line moves on every
 * note); a tie goes in the direction of travel. The new direction is that of the entry move.
 */
export function nearest(p: number, d: Dir, S: readonly number[], lo: number, hi: number): { q: number; d: Dir } {
  const c = inRange(S, lo, hi).filter((x) => x !== p);
  if (!c.length) throw new Error(`nearest: no chord tone in [${lo}, ${hi}]`);
  let best = c[0];
  for (const x of c) {
    const dx = Math.abs(x - p);
    const db = Math.abs(best - p);
    if (dx < db || (dx === db && Math.sign(x - p) === d)) best = x;
  }
  return { q: best, d: best > p ? 1 : -1 };
}

/** Inside a segment: the next pitch of S in direction d; at the edge the line turns (the edge note once). */
function step(p: number, d: Dir, S: ReadonlySet<number>, lo: number, hi: number): { q: number; d: Dir } {
  let q = run(p, d, S, 1, lo, hi)[0];
  if (q !== undefined) return { q, d };
  const nd = -d as Dir;
  q = run(p, nd, S, 1, lo, hi)[0];
  if (q === undefined) throw new Error(`step: a range with one note of the scale ([${lo}, ${hi}])`);
  return { q, d: nd };
}

/** The restart sibling's entry: the tonic pitch nearest p (p excluded, a tie in the direction of travel), then the look-ahead. */
function restartAt(p: number, d: Dir, tonic: number, S: ReadonlySet<number>, lo: number, hi: number, fixed?: Dir): { q: number; d: Dir } {
  const { q } = nearest(p, d, [tonic], lo, hi);
  if (fixed) return { q, d: fixed };
  const k = S.size;
  const a = run(q, d, S, k, lo, hi).length;
  const b = run(q, -d as Dir, S, k, lo, hi).length;
  return { q, d: a < k && (b >= k || b > a) ? (-d as Dir) : d };
}

function walk(segs: readonly Seg[], start: { pitch: number; dir: Dir }, range: RangeOf, rule: Rule): LineNote[] {
  const out: LineNote[] = [];
  let p = start.pitch;
  let d: Dir = segs[0]?.dir ?? start.dir;
  segs.forEach((g, s) => {
    const [lo, hi] = range(s);
    const S = new Set(uniq(g.pcs));
    for (let i = 0; i < g.notes; i++) {
      if (s === 0 && i === 0) {
        if (!S.has(mod12(p)) || p < lo || p > hi) throw new Error(`switchLine: the start ${p} is not in segment 0's scale and range`);
        out.push({ pitch: p, seg: 0, dir: d });
        continue;
      }
      if (i === 0) {
        let q: number;
        let edge = false;
        if (g.restart !== undefined) ({ q, d } = restartAt(p, d, g.restart, S, lo, hi, g.dir));
        else if (g.dir) ({ q, d } = step(p, g.dir, S, lo, hi));
        else if (rule === 'next') ({ q, d, edge } = next(p, d, S, lo, hi));
        else ({ q, d } = nearest(p, d, [...S], lo, hi));
        out.push(edge ? { pitch: q, seg: s, dir: d, bar: true, edge: true } : { pitch: q, seg: s, dir: d, bar: true });
        p = q;
        continue;
      }
      const r = step(p, d, S, lo, hi);
      d = r.d;
      p = r.q;
      out.push({ pitch: p, seg: s, dir: d });
    }
  });
  return out;
}

/**
 * The stay line from switch `from` on (§3.3, §4.1): the same line with every segment from `from` on in segment
 * from − 1's scale and range (the same rule and look-ahead). Used for the tell and the stay sibling.
 */
export function stayLine(segs: readonly Seg[], start: { pitch: number; dir: Dir }, range: RangeOf, rule: Rule, from: number): LineNote[] {
  const st = segs.map((g, t) => (t >= from ? { ...g, pcs: segs[from - 1].pcs, restart: undefined } : g));
  return walk(st, start, (t) => range(t >= from ? from - 1 : t), rule);
}

/**
 * §4.1 switchLine: the written line through the segments, with the bar notes, the edge turns and the tell notes. A
 * segment whose set equals the previous one is a change, never a switch, and gets no tell. `tells: false` skips the
 * stay lines (the siblings).
 */
export function switchLine(segs: readonly Seg[], start: { pitch: number; dir: Dir }, range: RangeOf, rule: Rule, opts: { tells?: boolean } = {}): LineNote[] {
  const line = walk(segs, start, range, rule);
  if (opts.tells === false) return line;
  for (let s = 1; s < segs.length; s++) {
    if (sameSet(segs[s].pcs, segs[s - 1].pcs)) continue;
    const stay = stayLine(segs, start, range, rule, s);
    const i0 = line.findIndex((n) => n.seg === s);
    for (let i = i0; i < line.length && line[i].seg === s; i++)
      if (line[i].pitch !== stay[i].pitch) {
        line[i].tell = true;
        break;
      }
  }
  return line;
}

// ───────────────────────────── spelling (§3.6) ─────────────────────────────

const LETTERS = 'CDEFGAB';
const NAT = [0, 2, 4, 5, 7, 9, 11];
const ACC: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };
/** Major keys by pitch class, flat-side names (generate.ts MAJOR_NAMES: the only flat / sharp junction is G♭ | B). */
export const MAJOR_KEY_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

/** A note name as letter index + accidental (♭ −1, ♯ +1, 𝄫 −2, 𝄪 +2). */
export function parseName(name: string): { letter: number; acc: number; pc: number } {
  const letter = LETTERS.indexOf(name[0]);
  if (letter < 0) throw new Error(`parseName: ${name}`);
  let acc = 0;
  for (const c of name.slice(1)) acc += c === '♭' ? -1 : c === '♯' ? 1 : c === '𝄫' ? -2 : c === '𝄪' ? 2 : 0;
  return { letter, acc, pc: mod12(NAT[letter] + acc) };
}
const nameOf = (letter: number, acc: number): string => LETTERS[letter] + (ACC[acc] ?? `?${acc}`);
/** The note `semis` above `name`, `letters` letters up ("G♭" + 5 semitones, 3 letters = "C♭"). */
export function spellUp(name: string, semis: number, letters: number): string {
  const a = parseName(name);
  const L = (a.letter + letters) % 7;
  const pc = mod12(a.pc + semis);
  const acc = mod12(pc - NAT[L] + 6) - 6;
  return nameOf(L, acc);
}
/** One letter per degree of the major scale on `name`: pitch class → written name. Double accidentals stay visible. */
export function majorSpell(name: string): Record<number, string> {
  const out: Record<number, string> = {};
  MAJOR_INTS.forEach((x, i) => {
    out[mod12(parseName(name).pc + x)] = spellUp(name, x, i);
  });
  return out;
}
/** The number of altered notes in the major scale on `name` (its key signature's size). */
export const accidentalsOf = (name: string): number => Object.values(majorSpell(name)).filter((n) => n.length > 1).length;
/** A major key name a signature can carry: one accidental at most in the name, none doubled in the scale, ≤ 7. */
export function legalMajor(name: string): boolean {
  if (/𝄫|𝄪/.test(name) || name.length > 2) return false;
  const sp = Object.values(majorSpell(name));
  return sp.every((n) => !/𝄫|𝄪|\?/.test(n)) && sp.filter((n) => n.length > 1).length <= 7;
}

export type PartnerKind = 'fifth-up' | 'fifth-down' | 'step' | 'm3' | 'tritone';
/** semitones and letters above the anchor; the alternative letter count where the plain one would need a double accidental. */
const PARTNER: Record<PartnerKind, { semis: number; letters: number; alt?: number }> = {
  'fifth-up': { semis: 7, letters: 4 },
  'fifth-down': { semis: 5, letters: 3 },
  step: { semis: 2, letters: 1 },
  // a minor 3rd (letter + 2), else an augmented 2nd (letter + 1): D♭ → E, G♭ → A
  m3: { semis: 3, letters: 2, alt: 1 },
  // an augmented 4th (letter + 3), else a diminished 5th (letter + 4): D → A♭, E → B♭, A → E♭, B → F
  tritone: { semis: 6, letters: 3, alt: 4 },
};
/** §3.6: the partner key of the anchor `anchorPc` (named by MAJOR_KEY_NAMES), spelled by letter. */
export function partnerOf(anchorPc: number, kind: PartnerKind): { pc: number; name: string } {
  const an = MAJOR_KEY_NAMES[mod12(anchorPc)];
  const r = PARTNER[kind];
  let name = spellUp(an, r.semis, r.letters);
  if (!legalMajor(name) && r.alt !== undefined) name = spellUp(an, r.semis, r.alt);
  if (!legalMajor(name)) throw new Error(`partnerOf: no legal spelling for ${kind} from ${an}`);
  return { pc: mod12(anchorPc + r.semis), name };
}

// ───────────────────────────── vary: the draw tables (§4.2) ─────────────────────────────

/**
 * One entry of a draw table. `deg` = the start degree 1–7 (scale rungs); `tone` = the first chord's start tone 0–3
 * (root, 3rd, 5th, 7th; chord rungs); `side` = the partner side (5th up / 5th down) where the item has two.
 */
export interface VaryEntry {
  deg?: number;
  tone?: number;
  dir: Dir;
  side?: 'up' | 'down';
}
const DIRS: Dir[] = [1, -1];
const SIDES = ['up', 'down'] as const;
const degTable = (degs: number[], sides: boolean): VaryEntry[] =>
  degs.flatMap((deg) => DIRS.flatMap((dir) => (sides ? SIDES.map((side) => ({ deg, dir, side })) : [{ deg, dir }])));
const D17 = [1, 2, 3, 4, 5, 6, 7];

const instOf = (s: Pick<DrillSpec, 'family' | 'instrument'>): 'piano' | 'guitar' | 'bass' | 'drums' =>
  s.instrument ?? (familyNeckStored(s.family) || 'piano'); // b- bass, g- guitar ('g-bass' too), else piano

/**
 * §4.2 hasDrawTable: the kind (and option) has an ordered draw table. `sw-pair` has one on every option, `ch-vamp` only
 * on op 0; `ch-tones`, `ch-outline`, `ch-shapes`, `ch-penta`, the free rule rungs, GP / BP and the HS rungs have none.
 */
export function hasDrawTable(s: Pick<DrillSpec, 'kind' | 'option'>): boolean {
  switch (s.kind) {
    case 'sw-degree':
    case 'sw-cycle':
    case 'sw-par':
    case 'sw-pair':
    case 'sw-updown':
    case 'ch-river':
    case 'ch-arps':
      return true;
    case 'ch-vamp':
      return (s.option ?? 0) === 0;
    default:
      return false;
  }
}

/**
 * §4.2 the kind's ordered draw table (null without one). Order: degree (or start tone), then direction (up first), then
 * side (5th up first). Entry 0 is the default (`vary` absent): degree 1 up (5th up for `sw-pair` op 0); SW2 degree 3 up.
 */
export function drawTable(s: Pick<DrillSpec, 'kind' | 'option' | 'family' | 'instrument'>): VaryEntry[] | null {
  if (!hasDrawTable(s)) return null;
  switch (s.kind) {
    case 'sw-pair':
      return degTable(D17, (s.option ?? 0) === 0);
    case 'sw-updown':
      // guitar / bass: the window's legal starts by simulation (GSW2, P6); not built yet
      if (instOf(s) !== 'piano') throw new Error('drawTable: sw-updown on guitar / bass is built per window in P6');
      return degTable([3, 4, 5, 6], true);
    case 'ch-river':
    case 'ch-arps':
      return [0, 1, 2, 3].flatMap((tone) => DIRS.map((dir) => ({ tone, dir })));
    default:
      // sw-degree, sw-cycle, sw-par, ch-vamp op 0
      return degTable(D17, false);
  }
}

/** The entry a spec plays: `vary` absent = 0 (the first entry); an index past the table wraps (a stale trace). */
export function varyEntry(s: Pick<DrillSpec, 'kind' | 'option' | 'family' | 'instrument' | 'vary'>): VaryEntry {
  const T = drawTable(s);
  if (!T) throw new Error(`varyEntry: ${s.kind} has no draw table`);
  return T[(((s.vary ?? 0) % T.length) + T.length) % T.length];
}

/**
 * The index of the root-start sibling (§7): degree 1, the same direction and side as `vary`'s entry; undefined where the
 * table has no degree 1 (SW2 starts on degrees 3–6) or no table at all.
 */
export function rootStartVary(s: Pick<DrillSpec, 'kind' | 'option' | 'family' | 'instrument' | 'vary'>): number | undefined {
  const T = drawTable(s);
  if (!T) return undefined;
  const e = varyEntry(s);
  const i = T.findIndex((x) => x.deg === 1 && x.dir === e.dir && x.side === e.side);
  return i < 0 ? undefined : i;
}

/** FNV-1a over a string (the per-item seed). */
function fnv(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A permutation of 0 … n − 1 seeded by the item id (the same for one item on every device). */
export function permuteDraws(itemId: string, n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  const rnd = mulberry(fnv(itemId));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * §4.2 the draw, given the item id: element vyN mod N of the item's permutation, after dropping the partner sides whose
 * gate is closed (`open` absent = every side open; if no side is open, both count as open). Returns the `vary` index.
 */
export function drawVaryFor(itemId: string, table: readonly VaryEntry[], vyN: number, open?: readonly ('up' | 'down')[]): number {
  const perm = permuteDraws(itemId, table.length);
  let ok = open ? perm.filter((i) => !table[i].side || open.includes(table[i].side!)) : perm;
  if (!ok.length) ok = perm;
  const n = Math.max(0, Math.floor(vyN));
  return ok[n % ok.length];
}
