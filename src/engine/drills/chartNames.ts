// The chords of a generated chart by the one naming (improv/spelling.ts chordRootOver): the letters of the key it is written in. Some
// generators name a root by a fixed list (F♯ for pitch class 6), so under six flats a ii–V–i read Fm7♭5 – A♯7♭9 – D♯m6 (2026-12-25).
// Names only: no note, grade, id or signature moves.

import type { Drill } from './types';
import { parseChord } from '../charts';
import { chordRootOver, keyPcOf, nameOf, noteOver, takeKeyOf } from '../improv/spelling';
import { pcsAbove } from '../chordPcs';
import { harmonyAt } from './chordSymbols';
import { chartChords } from '../chordSpots';
import { hasTimeline } from './timeline';
import { spellIn } from '../aids';
import { spellDegree } from '../verdict/keyNotes';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const TOKEN = /^([A-G][♯♭#b]?)([^/]*)(?:\/([A-G][♯♭#b]?))?$/u;
const isDim = (rest: string): boolean => /^(°|dim|ø|m7♭5|m7b5)/.test(rest);
const isMajor = (rest: string): boolean => /^(maj|6|add|$)/.test(rest);
const std = (n: string): string => n.replace(/#/g, '♯').replace(/b/g, '♭');
/** Is `v` a fifth above `i` as they are written (F♯7 → B, never G♭7 → B)? */
const leads = (v: string, i: string): boolean => spellDegree(i, 7, '5') === v;
/** A chart that goes round the keys (all twelve roots, each about once) has the letters of none of them. */
const goesRound = (pcs: readonly number[]): boolean => new Set(pcs).size === 12 && pcs.length < 24;

/**
 * The symbols of a chart in a key, by their names (the same count, the same qualities). What was written stands, but for
 *  1. a root of the key's own scale under another letter (D♯m6 in G♭: E♭m6), and
 *  2. a borrowed root written sharp (A♯7 in C: B♭7). Sharp by right: a diminished chord on a raised degree, a chord on its way by a
 *     fifth (F♯m7 → B7 in C), F♯, C♯ and G♯ minor.
 * Both only while the chart is in this key: a major chord on another degree than I, IV or V that is led to by a fifth is another key's
 * I, and it and what leads to it keep that key's letters (A♭7 → D♭maj7 in Giant Steps from A).
 */
export function namedChart(chart: readonly string[], key: ReturnType<typeof takeKeyOf>): string[] {
  const major = keyPcOf(key.fifths);
  const degree = (pc: number): number => mod12(pc - key.fifths * 7);
  const own = (pc: number): string | null => ([0, 2, 4, 5, 7, 9, 11].includes(degree(pc)) ? nameOf(spellIn(60 + pc, major)) : null);
  const bars = chart.map((b) => (b ?? '').split(/(\s+)/));
  const cs = bars.flatMap((b, i) =>
    b.flatMap((tok, j) => {
      const m = TOKEN.exec(tok);
      const p = m && parseChord(tok);
      return m && p ? [{ i, j, was: std(m[1]), rest: m[2], slash: !!m[3], wasBass: std(m[3] ?? ''), pc: mod12(p.root), bass: mod12(p.bass) }] : [];
    }),
  );
  if (goesRound(cs.map((c) => c.pc))) return [...chart];
  // (in the signs the chart is written in: ♯ ♭, or the lead sheets' # b)
  const ascii = bars.some((b) => b.some((x) => /^[A-G][#b]/.test(x)));
  const like = (n: string): string => (ascii ? n.replace('♯', '#').replace('♭', 'b') : n);
  // (from the end: a chord is read by where it goes)
  let next: string | null = cs.length ? (own(cs[0].pc) ?? cs[0].was) : null; // (a loop: the last chord goes to the first)
  for (let k = cs.length - 1; k >= 0; k--) {
    const c = cs[k];
    const mine = own(c.pc);
    const toFifth: boolean = next !== null && leads(c.was, next);
    // (a chord that stays for bars is led to where it starts)
    let from = k;
    while (from > 0 && cs[from - 1].was === c.was && isMajor(cs[from - 1].rest)) from--;
    const foreign: boolean = isMajor(c.rest) && ![0, 5, 7].includes(degree(c.pc)) && from > 0 && leads(cs[from - 1].was, c.was);
    const elsewhere: boolean = foreign || (toFifth && next !== own(mod12(c.pc + 5)));
    // (the ii of such a V, F♯, C♯ or G♯ minor, keeps the V sharp too)
    const minorSharp = (y: typeof c): boolean => /^m(?!aj)/.test(y.rest) && /^[FCG]♯$/.test(y.was);
    const sharpByRight = isDim(c.rest) || toFifth || minorSharp(c) || (k > 0 && minorSharp(cs[k - 1]) && leads(cs[k - 1].was, c.was));
    // (its V has another letter now: the ii goes with it)
    const after = cs[k + 1];
    const withV = after && next !== after.was && leads(c.was, after.was) && !mine ? spellDegree(next!, 7, '5') : null;
    const root: string = elsewhere ? c.was : withV && !/[𝄪𝄫]/u.test(withV) ? withV : (mine ?? (c.was.endsWith('♯') && !sharpByRight ? chordRootOver(c.pc, false, key) : c.was));
    next = root;
    if (root === c.was) continue;
    // (a slash bass that is a note of the chord keeps its place in it: F♯/A♯ is G♭/B♭)
    const x = mod12(c.bass - c.pc);
    const deg = ({ 2: '2', 3: '♭3', 4: '3', 5: '4', 7: '5', 9: '6', 10: '♭7', 11: '7' } as Record<number, string>)[x];
    const under = deg ? spellDegree(root, x, deg) : '';
    const bass = c.slash ? `/${like(under && !/[𝄪𝄫]/u.test(under) ? under : (own(c.bass) ?? c.wasBass))}` : '';
    bars[c.i][c.j] = `${like(root)}${c.rest}${bass}`;
  }
  return bars.map((b) => b.join(''));
}

/** A generated drill with its chart named, and the chords its title names with it. In place. */
export function nameChart(d: Drill): Drill {
  // (a drill that moves from key to key names each part in its own)
  if (!d.chart?.length || d.keyPath?.length) return d;
  const key = takeKeyOf(d);
  // (written with no signature though it is in no C or A minor: its names are its own)
  if (key.fifths === 0 && (![0, 9].includes(mod12(d.spec.key)) || (key.minor && d.chart.some((b) => /(^|\s)A(maj|6|7|\s|$)/.test(b ?? ''))))) return d;
  const chart = namedChart(d.chart, key);
  const pairs = new Map<string, string>();
  d.chart.forEach((was, i) => {
    const [a, b] = [was.split(/\s+/), chart[i].split(/\s+/)];
    a.forEach((x, k) => { if (x !== b[k]) pairs.set(std(x), std(b[k])); });
  });
  if (!pairs.size) return d;
  d.chart = chart;
  // the title's chords and roots with them (one old root has one new one in a drill)
  const roots = new Map<string, string>();
  for (const [x, y] of pairs) {
    const [o, n] = [TOKEN.exec(x)![1], TOKEN.exec(y)![1]];
    if (o !== n) roots.set(o, n);
  }
  // a root the title names beside them (the triads of C♯ + D♯m over Bmaj7♯11) by the key's own letter too, unless the chart writes it so
  const major = keyPcOf(key.fifths);
  const kept = new Set(chart.flatMap((b) => b.split(/\s+/).map((x) => std(TOKEN.exec(x)?.[1] ?? ''))));
  const own = (w: string): string => {
    const pc = parseChord(w)?.root;
    if (pc === undefined || kept.has(std(w)) || ![0, 2, 4, 5, 7, 9, 11].includes(mod12(pc - key.fifths * 7))) return w;
    return nameOf(spellIn(60 + mod12(pc), major));
  };
  // (a natural only with its quality, Bmaj7, never the letter of a form; the minor key at the end of a title is the key's name;
  // B♯ = ♯9 of A7 is a degree's)
  const words = (s: string): string =>
    s
      .replace(/(?<!\p{L})[A-G](?:maj|m|6|7|9|13|add|sus|ø|°)[^\s,:;·()–|]*/gu, (w) => pairs.get(std(w)) ?? w)
      .replace(/(?<!\p{L})[A-G][♯♭#b](?!m$| =)/gu, (w) => roots.get(std(w)) ?? own(w));
  d.title = { en: words(d.title.en), he: words(d.title.he) };
  return d;
}

/** The families whose notes carry the names of a score, or of their function (an augmented 6th sounds as a 7th chord and is not one). */
const SCORES = new Set(['k-classic', 'k-read', 'g-read', 'b-read']);
/** The cadences whose numerals name the chord's own root: the secondary dominants (V7/V in C is D F♯ A C). */
const NUMERAL = /^cadence-(vofv|v7v|secdom2?)$/;
/** A chord whose root cannot be heard in its notes (every inversion is the same chord): the key names it. */
const symmetric = (iv: readonly number[]): boolean => [3, 6, 9].every((y) => iv.some((z) => mod12(z) === y)) || (iv.some((z) => mod12(z) === 8) && !iv.some((z) => mod12(z) === 7 || mod12(z) === 10));
const TOLD = new Map<string, string>();

/**
 * The notes under a printed chord in thirds from its root's letter (C♯ in an A7, never D♭; G♯ and C♯ in an E6), wherever the key alone
 * would write them otherwise; in a voicing the tensions too (the 13th of A7 is F♯). Notes that are no part of the chord keep the key's name. Read
 * after the chords are known (chordSymbols.ts withHarmony). A new drill when a name changes.
 */
export function nameChordTones(d: Drill): Drill {
  if (!d.chords?.length || SCORES.has(d.spec.family)) return d;
  const numeral = NUMERAL.test(d.spec.kind);
  if (d.spec.family === 'cadences' && !numeral) return d;
  const key = takeKeyOf(d);
  const flat = keyPcOf(key.fifths);
  const per = d.meter || 4;
  const syms = d.chart?.length && !hasTimeline(d) ? chartChords(d.chart, (k) => k * per, () => per) : [];
  // (a drill written with no signature in a key that has one: its chords are the only thing that can name its notes)
  const unsigned = key.fifths === 0 && ![0, 9].includes(mod12(d.spec.key));
  const together = new Map<number, number[]>();
  for (const n of d.notes) (together.get(n.beat) ?? together.set(n.beat, []).get(n.beat)!).push(n.pitch);
  // the chord on a beat, once for all the notes struck on it: every drill of the catalogue passes here (2026-12-25: a quarter of the
  // time a key index takes, read note by note)
  interface Here { h: NonNullable<ReturnType<typeof harmonyAt>>; voicing: boolean; printed: string | null }
  const heard = new Map<number, Here | null>();
  const hereAt = (beat: number): Here | null => {
    const had = heard.get(beat);
    if (had !== undefined) return had;
    const h = harmonyAt(d.chords, beat);
    let out: Here | null = null;
    if (h && !symmetric(h.iv)) {
      // (a voicing of this chord: its 3rd and 7th sound; a passing block under a melody is another chord)
      const beside = together.get(beat) ?? [];
      const sounds = (...xs: number[]): boolean => beside.some((p) => xs.includes(mod12(p - h.root)));
      // the symbol of this chord: at its place, or in its bar (three chords of a bar may stand on its beats, not at its thirds)
      const isHere = (sym: string): boolean => {
        const c = parseChord(sym);
        return !!c && mod12(c.root) === h.root;
      };
      const at = syms.find((c) => beat >= c.q - 1e-6 && beat < c.end - 1e-6 && isHere(c.sym)) ?? syms.find((c) => Math.floor(c.q / per + 1e-6) === Math.floor(beat / per + 1e-6) && isHere(c.sym));
      out = { h, voicing: beside.length >= 3 && sounds(3, 4, 5) && sounds(9, 10, 11), printed: at ? std(at.sym) : null };
    }
    heard.set(beat, out);
    return out;
  };
  let changed = false;
  const notes = d.notes.map((n) => {
    if (n.spell) return n;
    const here = hereAt(n.beat);
    if (!here) return n;
    const { h, voicing, printed } = here;
    const x = mod12(n.pitch - h.root);
    const inChord = h.iv.some((y) => mod12(y) === x);
    if (!inChord && !voicing) return n;
    if (!printed && !unsigned && !numeral) return n;
    const sym = printed ?? (h.iv.some((y) => mod12(y) === 3) ? ({ 1: 'C♯', 6: 'F♯', 8: 'G♯' } as Record<number, string>)[h.root] : undefined) ?? chordRootOver(h.root, false, key);
    const k = `${key.fifths}|${key.minor}|${sym}|${h.iv.join(',')}|${inChord}|${x}`;
    let name = TOLD.get(k);
    if (name === undefined) TOLD.set(k, (name = noteOver(n.pitch, { root: h.root, cts: pcsAbove(h.root, h.iv), sym, mode: '' as never, ...(inChord ? {} : { pcs: [mod12(n.pitch)] }) }, key)));
    if (/[𝄪𝄫]/u.test(name) || name === nameOf(spellIn(n.pitch, flat, d.sharps))) return n;
    changed = true;
    return { ...n, spell: name };
  });
  return changed ? { ...d, notes } : d;
}
