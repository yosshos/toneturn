// THE rule of the key notes (docs/SPEC-FOCUS-NOTES.md, owner 2026-12-23): a take is clean only when the notes the exercise
// exists for are clean too, at the same 95 %. A key note is what separates what was asked from its plain version: the ♯4 of a
// Lydian, the ♯9 of a C7♯9, the first new note after a switch. One table says what each exercise type asks (keyTable.ts,
// data), shared detectors find the notes in every key and on every instrument (withKeyNotes, once, in generate()), one reader
// counts them in a take (keyFault) and one builder names what was missed. A missed key note alone gives "almost", never
// "not": it reaches the verdict only through verdictOf's `faults`. No other number. Pure.

import type { Drill, ExpNote, NoteResult } from '../drills/types';
import { FSI, PDI } from '../drills/isoLatin';
import { MODE_NAMES, MODE_STEPS, type ModeId } from '../modes';
import { pcsAbove } from '../chordPcs';
import { HARRIS_SCALE_IDS, HARRIS_SCALES, harrisInts, type HarrisScaleId } from '../harrisEngine';
import { vchord } from '../voicing/chord';
import { countNoun } from '../plural';
import { errorsAllowed } from './bar';
import { asksOf, isModalTask, type Ask } from './keyTable';

type T2 = { en: string; he: string };
const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;
const EPS = 1e-6;
const iso = (s: string): string => `${FSI}${s}${PDI}`;

/** What makes a written note a key note, and what it belongs to ("F major", "C7♯9"). */
export interface KeyTag {
  k: Exclude<Ask, 'improv'>;
  of?: T2;
  /** Its degree there ("♯9"). */
  deg?: string;
  /** The other kinds the same note is of: it counts in each (keyFault). */
  also?: KeyTag[];
}

// ───────────────────────────── the plain version ─────────────────────────────

/** Scales the app names that engine/modes.ts has no id for (Harris's two dominant scales, the bebop Dorian). */
type ScaleKey = ModeId | 'dom-dim' | 'dom5-dim' | 'bebop-dorian';
const STEPS: Record<ScaleKey, readonly number[]> = { ...MODE_STEPS, 'dom-dim': harrisInts('dom-dim'), 'dom5-dim': harrisInts('dom5-dim'), 'bebop-dorian': [0, 2, 3, 4, 5, 7, 9, 10] };
/** Compared with another plain scale than their family's: an added-note scale with the scale the note was added to, and a
 *  Locrian variant with Locrian. */
const PLAIN_OF: Partial<Record<ScaleKey, ScaleKey | readonly ScaleKey[]>> = {
  // Two scales stand beside a Harris one, and a drill does not know which: it tells what separates it from either (owner 2026-12-24: who
  // forgets the A♭ of C 6th-diminished did not play the exercise). The minor: from melodic minor the A♭, from harmonic minor the A.
  // The 7♭5: from Mixolydian the G♭, the A♭ and the B, from Lydian dominant the F too.
  'minor-sixth-dim': ['melodic-minor', 'harmonic-minor'], 'dom5-dim': ['mixolydian', 'lydian-dominant'], 'bebop-dorian': 'dorian', 'locrian-sharp2': 'locrian', 'locrian-nat6': 'locrian',
};
/** Asked for as they are: they have no telling note (the plain scales, a part of one, every key). */
const PLAIN: ReadonlySet<ScaleKey> = new Set<ScaleKey>(['ionian', 'aeolian', 'chromatic', 'major-pentatonic', 'minor-pentatonic', 'hirajoshi']);

/** The plain scales a mode is heard against: the parallel major or natural minor; a dominant mode, Mixolydian (owner). */
function plainsOf(m: ScaleKey): readonly ScaleKey[] {
  const own = PLAIN_OF[m];
  return own ? (typeof own === 'string' ? [own] : own) : [plainOf(m)];
}
function plainOf(m: ScaleKey): ScaleKey {
  const s = STEPS[m];
  const dominant = s.includes(4) && s.includes(10);
  if (m === 'mixolydian') return 'ionian';
  return dominant ? 'mixolydian' : s.includes(4) ? 'ionian' : 'aeolian';
}
const telling = new Map<ScaleKey, number[]>();
/** The telling notes of a mode, as intervals over its root: what it has and its plain version has not (Lydian: ♯4). */
export function tellingInts(m: ScaleKey): number[] {
  let t = telling.get(m);
  if (!t) {
    const plains = plainsOf(m).map((p) => new Set(STEPS[p].map(mod12)));
    t = PLAIN.has(m) ? [] : [...new Set(STEPS[m].map(mod12))].filter((x) => plains.some((p) => !p.has(x)));
    telling.set(m, t);
  }
  return t;
}
/** The plain notes a mode's telling notes stand instead of (Lydian: the natural 4), as intervals over its root. */
export const replacedInts = (m: ScaleKey): number[] => (tellingInts(m).length ? [...new Set(plainsOf(m).flatMap((p) => STEPS[p].map(mod12)))].filter((x) => !STEPS[m].map(mod12).includes(x)) : []);

// ───────────────────────────── what the task names ─────────────────────────────

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pcOf = (n: string): number => mod12(PC[n[0]] + (n.includes('♭') ? -1 : n.includes('♯') ? 1 : 0));
/** The scales by the names the exercises' titles give them (the longer name before the shorter one it holds). */
const SCALE_SAID: readonly [string, ScaleKey][] = [
  ['minor 6th-diminished', 'minor-sixth-dim'], ['m6 / diminished', 'minor-sixth-dim'], ['(?:major )?6th-diminished', 'sixth-dim'], ['6 / diminished', 'sixth-dim'], ['dominant 7th-diminished', 'dom-dim'], ['7♭5-diminished', 'dom5-dim'],
  ['lydian dominant', 'lydian-dominant'], ['lydian augmented', 'lydian-augmented'], ['lydian ♯2', 'lydian-sharp2'], ['phrygian dominant', 'phrygian-dominant'],
  ['mixolydian ♭6', 'mixolydian-b6'], ['dorian ♭2', 'dorian-b2'], ['dorian ♯4', 'dorian-sharp4'], ['locrian ♮2', 'locrian-sharp2'], ['locrian ♮6', 'locrian-nat6'], ['ionian ♯5', 'ionian-sharp5'],
  ['altered ♭♭7', 'ultralocrian'], ['bebop dominant', 'bebop-dominant'], ['bebop major', 'bebop-major'], ['bebop dorian', 'bebop-dorian'],
  ['diminished (?:scale )?\\(?half[-–]whole\\)?', 'diminished'], ['diminished (?:scale )?\\(?whole[-–]half\\)?', 'whole-half'], ['half-whole', 'diminished'], ['whole[- ]tone', 'whole-tone'],
  ['harmonic minor', 'harmonic-minor'], ['melodic minor', 'melodic-minor'], ['hungarian minor', 'hungarian-minor'], ['double harmonic', 'double-harmonic'], ['harmonic major', 'harmonic-major'],
  ['major blues', 'major-blues'], ['minor blues(?= ·)|blues scale', 'blues'],
  ['dorian', 'dorian'], ['phrygian', 'phrygian'], ['lydian', 'lydian'], ['mixolydian', 'mixolydian'], ['locrian', 'locrian'], ['(?<!(?:V|→) )altered(?! (?:dominant|triad|V|arpeggio))', 'altered'],
];
const SAID = SCALE_SAID.map(([re, m]) => [new RegExp(`(^|[^\\p{L}]|[A-G][♭♯]?(?=m?6))(${re})(?![\\p{L}])`, 'iu'), m] as const);
export interface NamedScale {
  root: number;
  mode: ScaleKey;
}
/** … over a stretch of the exercise (beats). */
export interface AskedScale extends NamedScale {
  from: number;
  to: number;
  /** The scale's notes stand on the beats; what is between them only leads into one (Barry's chromatic scale: the approach to A is an A♭
   *  too, and not the scale's). */
  beats?: true;
}
const HARRIS_KEY: Record<HarrisScaleId, ScaleKey> = { 'six-dim': 'sixth-dim', 'six-dim-m': 'minor-sixth-dim', 'dom-dim': 'dom-dim', 'dom5-dim': 'dom5-dim' };
/** One of the four Harris scales asked for over a stretch of an exercise (all of it: no beats given). */
export const harrisAsk = (root: number, id: HarrisScaleId, from = 0, to = 1e6): AskedScale => ({ root: mod12(root), mode: HARRIS_KEY[id], from, to });
/** The Harris scale each chord of an exercise moves on, by its chord and the diminished between (Dm6 and C♯°7: D minor 6th-diminished).
 *  A pair that makes none (G7 and A♭°7) asks for none. */
export function harrisAsks(bars: readonly { home: readonly number[]; dim: readonly number[]; from: number; to: number }[]): AskedScale[] {
  const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x) => b.includes(x));
  return bars.flatMap((b) => {
    for (const id of HARRIS_SCALE_IDS) for (let r = 0; r < 12; r++) if (same(pcsAbove(r, HARRIS_SCALES[id].chord), b.home) && same(pcsAbove(r, HARRIS_SCALES[id].dim), b.dim)) return [harrisAsk(r, id, b.from, b.to)];
    return [];
  });
}
/** The one scale or mode a task names, on the root it names (else the exercise's own key); null: none, or more than one. */
export function scaleNamed(title: string, key: number): NamedScale | null {
  let rest = title;
  let got: NamedScale | null = null;
  for (const [re, mode] of SAID) {
    const m = re.exec(rest);
    if (!m) continue;
    if (got) {
      if (got.mode === mode) continue;
      return null;
    }
    const before = rest.slice(0, m.index + m[1].length);
    const root = /([A-G][♭♯]?)(?: (?:jazz |dominant )?\(?)?$/u.exec(before)?.[1] ?? /over (?:an? )?([A-G][♭♯]?)/u.exec(before)?.[1];
    got = { root: root ? pcOf(root) : mod12(key), mode };
    rest = rest.slice(0, m.index) + rest.slice(m.index).replace(m[2], '');
  }
  return got;
}

/** The colours by their interval over the root, as a chord symbol writes them. */
const DEG: Record<number, string> = { 1: '♭9', 2: '9', 3: '♯9', 5: '11', 6: '♯11', 8: '♭13', 9: '13' };
const pretty = (s: string): string => s.replace(/([A-G])b/g, '$1♭').replace(/([A-G])#/g, '$1♯').replace(/b(\d)/g, '♭$1').replace(/#(\d)/g, '♯$1');
const EXT: Record<string, number> = { 9: 2, 11: 5, 13: 9 };
/** The colours and extensions a chord symbol names, as written (none in a plain one: a G7 asks for no colour; a G13 names the
 *  13 alone; an alt, the four altered ones). */
export function coloursOfSym(sym: string): { root: number; ints: number[]; name: string } | null {
  const m = /^([A-G](?:[♭b]{1,2}|[♯#]{1,2})?)(.*)$/u.exec(sym);
  if (!m) return null;
  const root = mod12(PC[m[1][0]] + [...m[1].slice(1)].reduce((x, c) => x + (c === '♭' || c === 'b' ? -1 : 1), 0));
  const q = m[2].split('/').map((x, i) => (i && !/^9/.test(x) ? '' : x)).join('/');
  const ints = [...q.matchAll(/([♭b♯#])?(9|11|13)/gu)].map((x) => mod12(EXT[x[2]] + (!x[1] ? 0 : x[1] === '♭' || x[1] === 'b' ? -1 : 1)));
  return { root, ints: [...new Set([...ints, ...(/alt/.test(q) ? [1, 3, 6, 8] : [])])].filter((x) => DEG[x]), name: pretty(sym) };
}
interface ColourSpan {
  from: number;
  to: number;
  root: number;
  ints: number[];
  name: string;
}
/** The chords of an exercise that name a colour, over the time they sound: its chart's symbols, else the ones its title
 *  names (on the chord timeline; an arpeggio of one chord: the whole of it). */
export function colourSpans(d: Pick<Drill, 'chart' | 'chords' | 'meter' | 'beats' | 'title' | 'spec' | 'listen'>): ColourSpan[] {
  const m = d.meter || 4;
  // (by ear: the chart is the answer's, after the call)
  const t0 = d.listen && d.chart ? Math.max(0, d.beats - d.chart.length * m) : 0;
  const out: ColourSpan[] = [];
  let last: ReturnType<typeof coloursOfSym> = null;
  (d.chart ?? []).forEach((bar, i) => {
    const toks = (bar ?? '').split(/\s+/).filter(Boolean);
    toks.forEach((sym, k) => {
      const to = t0 + i * m + ((k + 1) * m) / toks.length;
      // ("/" holds the chord before it for its share of the bar)
      if (sym === '/' && k > 0) {
        if (last?.ints.length) out[out.length - 1].to = to;
        return;
      }
      if (sym !== '%' && sym !== '/') last = coloursOfSym(sym);
      if (last?.ints.length) out.push({ from: t0 + i * m + (k * m) / toks.length, to, ...last });
    });
  });
  if (d.chart?.length) return out;
  // the title's symbols: with a root ("G7♯9♭13"), a quality alone ("7♭9", "m6/9"), or the extension alone ("9th chords")
  const title = d.title.en;
  const said = [...title.matchAll(/(?<![\p{L}\d♭♯])([A-G][♭♯]?)?((?:maj|m|ø|V)?(?:7|6|13)?(?:[♭♯](?:9|11|13))+|(?:maj|m|ø)?(?:9|11|13)|(?:m|maj)?6\/9|m\(maj9\))(?= arpeggio|sus|[\s,:;.·)=]|$)/gu)].flatMap((x) => {
    const q = x[2].replace(/^V/, '').replace(/^(?=[♭♯])/, '7');
    const ints = coloursOfSym(`C${q}`)?.ints ?? [];
    return ints.length ? [{ root: x[1] ? pcOf(x[1]) : null, q, ints, third: /^(m(?!aj)|ø)/.test(q) ? 3 : 4, seventh: /^(7|13|9|11)/.test(q) }] : [];
  });
  const ord = [...title.matchAll(/(?<![\p{L}\d])(9|11|13)th(?!\p{L})/gu)].map((x) => x[1]);
  if (!said.length && !ord.length) return out;
  if (!d.chords?.length) {
    // one chord throughout: its symbol, or the tensions the title lists over it ("(♭13, R, ♯9) over C7")
    const root = said.find((x) => x.root !== null)?.root ?? mod12(d.spec.key);
    return said.length ? [{ from: -Infinity, to: Infinity, root, ints: [...new Set(said.flatMap((x) => x.ints))], name: `${noteOf(root)}${said.length === 1 ? said[0].q : '7'}` }] : out;
  }
  for (const c of d.chords) {
    const v = vchord(c.root, c.iv);
    const root = mod12(c.root);
    const hit = said.find((x) => (x.root === null ? x.ints.every((i) => v.written.includes(i)) : x.root === root) && (x.q === '6/9' || v.ints.includes(x.third)) && x.seventh === (v.family === 'dom'));
    // (an extension named by its number is the chord's own: 9 or ♭9, 13 or ♭13)
    const ints = hit ? hit.ints : ord.flatMap((o) => (o === '9' ? [1, 2] : o === '11' ? [5, 6] : v.family === 'dom' ? [8, 9] : [])).filter((i) => !v.ints.includes(i));
    if (ints.length) out.push({ from: c.beat, to: c.beat + c.beats, root, ints, name: `${noteOf(root)}${hit ? hit.q : v.family === 'dom' ? '7' : v.ints.includes(3) ? 'm7' : v.ints.includes(11) ? 'maj7' : ''}` });
  }
  return out;
}
const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const noteOf = (pc: number): string => FLATS[mod12(pc)];

const NAMES: Partial<Record<ScaleKey, T2>> = {
  'dom-dim': { en: 'dominant 7th-diminished', he: 'דומיננט שביעית־מוקטן' }, 'dom5-dim': { en: '7♭5-diminished', he: 'שביעית♭5־מוקטן' },
  'sixth-dim': { en: '6th-diminished', he: 'שישית־מוקטן' }, 'minor-sixth-dim': { en: 'minor 6th-diminished', he: 'מינור שישית־מוקטן' },
  'bebop-dorian': { en: 'bebop dorian', he: 'ביבופ דורי' },
};
/** A mode's own name, without its alias in brackets ("Lydian"). */
export const scaleNameOf = (m: ScaleKey): T2 => {
  const n = NAMES[m] ?? MODE_NAMES[m as ModeId];
  const cut = (s: string) => s.replace(/\s*\(.*\)\s*/, '');
  // (the modes' Greek names keep their capital; a described scale is lower case inside a sentence)
  const en = cut(n.en);
  return { en: /^(?:Ionian|Dorian|Phrygian|Lydian|Mixolydian|Aeolian|Locrian|Hungarian)/.test(en) ? en : en[0].toLowerCase() + en.slice(1), he: cut(n.he) };
};
const scaleOf = (root: string, m: ScaleKey): T2 => ({ en: `${root} ${scaleNameOf(m).en}`, he: `${iso(root)} ${iso(scaleNameOf(m).he)}` });
/** A key's or a scale's written name with its note in an isolate of its own (Hebrew). */
const nameHe = (s: string): string => s.replace(/^([A-G][♭♯]?m?)(?=\s|$)\s*(.*)$/u, (_, a: string, b: string) => (b ? `${iso(a)} ${iso(b)}` : iso(a)));

// ───────────────────────────── the detectors ─────────────────────────────

const keyPcs = (k: { key: number; minor?: boolean }): Set<number> => new Set(pcsAbove(k.key, k.minor ? [...STEPS['harmonic-minor'], 10] : STEPS.ionian));

type Detector = (d: Drill, tag: (i: number, t: KeyTag) => void) => void;
const DETECT: Record<Exclude<Ask, 'improv'>, Detector> = {
  // a scale switch: the tell, the first note where the new scale and the old one part
  switch: (d, tag) => d.notes.forEach((n, i) => {
    if (n.sw?.role !== 'tell') return;
    const to = d.switches?.find((s) => s.j === n.sw!.j)?.to.name;
    tag(i, { k: 'switch', ...(to ? { of: { en: to.en, he: nameHe(to.he) } } : {}) });
  }),
  // a named mode or scale: the notes its plain version has not
  scale: (d, tag) => {
    const one = d.asks?.length ? null : scaleNamed(d.title.en, d.spec.key);
    for (const a of d.asks ?? (one ? [{ from: -Infinity, to: Infinity, ...one }] : [])) {
      const pcs = new Set(pcsAbove(a.root, tellingInts(a.mode)));
      if (!pcs.size) continue;
      const root = d.notes.find((n) => n.beat >= a.from - EPS && n.beat < a.to - EPS && mod12(n.pitch) === mod12(a.root) && n.spell)?.spell ?? titleRoot(d.title.en, a.root);
      const of = scaleOf(root, a.mode);
      d.notes.forEach((n, i) => n.beat >= a.from - EPS && n.beat < a.to - EPS && pcs.has(mod12(n.pitch)) && (!a.beats || Math.abs(n.beat - Math.round(n.beat)) < EPS) && tag(i, { k: 'scale', of }));
    }
  },
  // a key change: the new key's notes the old one has not, from the change on
  newKey: (d, tag) => (d.keyPath ?? []).forEach((k, j, all) => {
    if (!j) return;
    const old = keyPcs(all[j - 1]);
    const now = keyPcs(k);
    const to = all[j + 1]?.at ?? Infinity;
    const of = { en: `${noteOf(k.key)} ${k.minor ? 'minor' : 'major'}`, he: `${iso(noteOf(k.key))} ${iso(k.minor ? 'מינור' : 'מז׳ור')}` };
    d.notes.forEach((n, i) => n.beat >= k.at - EPS && n.beat < to - EPS && now.has(mod12(n.pitch)) && !old.has(mod12(n.pitch)) && tag(i, { k: 'newKey', of }));
  }),
  // a borrowed voice and its return
  borrowed: (d, tag) => d.notes.forEach((n, i) => n.vox !== undefined && (n.chordId === undefined || n.ret !== undefined) && tag(i, { k: 'borrowed', of: n.ret ? VOICE_BACK[n.vox] : VOICE_OUT[n.vox] })),
  // the colours the chord symbol names, where they are part of a chord (three notes or more together)
  colour: (d, tag) => colours(d, tag, (n, at) => (at.get(Math.round(n.beat * 1e3)) ?? 0) >= 3),
  // … and in a line that spells the chord out (an arpeggio, a triad pair)
  colourLine: (d, tag) => colours(d, tag, () => true),
  // a triad pair's voicing: the named triad on top (one key note a chord: its highest)
  pair: (d, tag) => {
    for (const v of d.goal.pairVoicing ?? []) {
      const top = d.notes.reduce((a, n, i) => (n.chordId === v.chordId && (a < 0 || n.pitch > d.notes[a].pitch) ? i : a), -1);
      if (top >= 0) tag(top, { k: 'pair' });
    }
  },
  // an exercise about grace notes: each note that has them
  grace: (d, tag) => {
    if (d.goal.graces === 'strict') d.notes.forEach((n, i) => n.graces?.length && tag(i, { k: 'grace' }));
  },
};
function colours(d: Drill, tag: (i: number, t: KeyTag) => void, inChord: (n: ExpNote, at: Map<number, number>) => boolean): void {
  const spans = colourSpans(d);
  if (!spans.length && !d.chart?.length && !d.chords?.length && /(?<![\p{L}\d])9th/u.test(d.title.en)) {
    // 9th chords arpeggiated with no symbols: five notes in thirds, the top one is the 9th
    for (let i = 0; i + 5 <= d.notes.length; i += 5) {
      const ps = d.notes.slice(i, i + 5).map((n) => n.pitch);
      const lo = Math.min(...ps);
      const hi = Math.max(...ps);
      if (hi - lo !== 13 && hi - lo !== 14) continue;
      const name = `${d.notes[i + ps.indexOf(lo)].spell ?? noteOf(lo)}${ps.some((p) => p - lo === 3) ? 'm' : ''}`;
      tag(i + ps.indexOf(hi), { k: 'colour', of: { en: name, he: iso(name) }, deg: DEG[hi - lo - 12] });
    }
    return;
  }
  if (!spans.length) return;
  const at = new Map<number, number>();
  for (const n of d.notes) at.set(Math.round(n.beat * 1e3), (at.get(Math.round(n.beat * 1e3)) ?? 0) + 1);
  d.notes.forEach((n, i) => {
    if (n.land || !inChord(n, at)) return;
    const s = spans.find((x) => n.beat >= x.from - EPS && n.beat < x.to - EPS);
    const deg = s?.ints.find((x) => mod12(s.root + x) === mod12(n.pitch));
    if (s && deg !== undefined) tag(i, { k: 'colour', of: { en: s.name, he: iso(s.name) }, deg: DEG[deg] });
  });
}
const titleRoot = (title: string, pc: number): string => [...title.matchAll(/(?<!\p{L})([A-G][♭♯]?)(?!\p{L})/gu)].map((x) => x[1]).find((x) => pcOf(x) === mod12(pc)) ?? noteOf(pc);
const VOICE_OUT: T2[] = [
  { en: 'the soprano’s borrowed note', he: 'הצליל המושאל של הסופרן' }, { en: 'the alto’s borrowed note', he: 'הצליל המושאל של האלט' },
  { en: 'the tenor’s borrowed note', he: 'הצליל המושאל של הטנור' }, { en: 'the bass’s borrowed note', he: 'הצליל המושאל של הבס' },
];
const VOICE_BACK: T2[] = [
  { en: 'the soprano’s return', he: 'החזרה של הסופרן' }, { en: 'the alto’s return', he: 'החזרה של האלט' }, { en: 'the tenor’s return', he: 'החזרה של הטנור' }, { en: 'the bass’s return', he: 'החזרה של הבס' },
];

/** The exercise with its key notes marked (generate(), once): what its type asks, found by the shared detectors. */
export function withKeyNotes(d: Drill): Drill {
  const asks = asksOf(d.spec.family, d.spec.kind).filter((a): a is Exclude<Ask, 'improv'> => a !== 'improv');
  const tags = new Map<number, KeyTag>();
  // (a note's first kind names it; another kind it is of too stands beside it)
  for (const a of asks)
    DETECT[a](d, (i, t) => {
      const was = tags.get(i);
      if (!was) tags.set(i, t);
      else if (was.k !== t.k && !was.also?.some((x) => x.k === t.k)) tags.set(i, { ...was, also: [...(was.also ?? []), t] });
    });
  if (!tags.size && !d.notes.some((n) => n.keyNote)) return d;
  return { ...d, notes: d.notes.map((n, i) => {
    const { keyNote: _old, ...rest } = n;
    void _old;
    const t = tags.get(i);
    return t ? { ...rest, keyNote: t } : rest;
  }) };
}

// ───────────────────────────── the one reader and the one line ─────────────────────────────

/** The key notes of a take: how many, how many were missed, and what they do to the verdict. */
export interface KeyFault {
  of: number;
  missed: number;
  /** For verdictOf: 1 when more of one kind were missed than the same 95 % of that kind allows. */
  faults: 0 | 1;
  /** What was missed and where (present with a fault). */
  line?: T2;
  /** The missed notes (indexes), or the bars of an improvisation (from 1). */
  at?: number[];
  /** An improvisation: what to do about it (one sentence). */
  todo?: T2;
  /** Free comping: the chord of the first one, as its chart writes it. */
  sym?: string;
}
const NO_KEY: KeyFault = { of: 0, missed: 0, faults: 0 };
/** Missed key notes against how many there are, at THE bar. */
const keyBar = (of: number, missed: number): 0 | 1 => (missed > errorsAllowed(of) ? 1 : 0);

export interface KeySay {
  /** A pitch as the staff names it. */
  name: (midi: number) => string;
  where: (beat: number) => T2;
}
export interface KeyRead extends KeySay {
  /** Main notes whose grace note was left out (grace.ts `missed`). */
  graces?: readonly number[];
  /** The chords (chordId) whose voicing has the wrong triad on top. */
  pairs?: readonly number[];
}

/** A triad-pair chord with its notes there and the wrong triad on top. */
const upside = (n: Pick<ExpNote, 'keyNote' | 'chordId'>, o: Pick<KeyRead, 'pairs'>): boolean => n.keyNote?.k === 'pair' && !!o.pairs?.includes(n.chordId ?? NaN);
/** THE reader: the key notes of a graded take (its written notes as found, each with its error). */
export function keyFault(per: readonly Pick<NoteResult, 'exp' | 'played' | 'ok' | 'err'>[], o: KeyRead): KeyFault {
  const mine = per.flatMap((r, i) => (r.exp.keyNote ? [i] : []));
  if (!mine.length) return NO_KEY;
  const isLost = (i: number, t: KeyTag): boolean => {
    const r = per[i];
    if (t.k === 'grace') return !!o.graces?.includes(i);
    if (t.k === 'pair' && upside(r.exp, o)) return true;
    // (another octave is right wherever the exercise takes it as right; a tone the voicing may leave out is still missed here; the
    // right note at the wrong moment is an error of the take and of its time, not a missed note)
    return r.err === 'corrected' || !r.played || mod12(r.played.pitch) !== mod12(r.exp.pitch);
  };
  // owner 2026-12-24: each kind of key note is judged by itself (a missed borrowed voice never uses what the scale's own notes allow); a
  // note of two kinds counts in both. The kind missed first is the one named
  const kinds = new Map<KeyTag['k'], { of: number; lost: { i: number; t: KeyTag }[] }>();
  for (const i of mine)
    for (const t of [per[i].exp.keyNote!, ...(per[i].exp.keyNote!.also ?? [])]) {
      const g = kinds.get(t.k) ?? { of: 0, lost: [] };
      kinds.set(t.k, g);
      g.of++;
      if (isLost(i, t)) g.lost.push({ i, t });
    }
  const over = [...kinds.values()].filter((g) => keyBar(g.of, g.lost.length)).sort((a, b) => a.lost[0].i - b.lost[0].i);
  const missed = new Set([...kinds.values()].flatMap((g) => g.lost.map((x) => x.i))).size;
  if (!over.length) return { of: mine.length, missed, faults: 0 };
  const { i: first, t } = over[0].lost[0];
  return {
    of: mine.length, missed, faults: 1,
    line: keyLine({ ...per[first].exp, keyNote: t }, over[0].lost.length, over[0].of, o, per[first].err === 'corrected'),
    at: [...new Set(over.flatMap((g) => g.lost.map((x) => x.i)))].sort((a, b) => a - b),
  };
}
/** THE words: the first key note missed, whose it is and where ("B♭ of F major missed, bar 3"; more than one: "2 of 7"). */
export function keyLine(n: Pick<ExpNote, 'pitch' | 'beat' | 'keyNote' | 'spell' | 'chordId'>, missed: number, of: number, o: KeyRead, corrected = false): T2 {
  const t = n.keyNote!;
  // (as the staff writes it: a mode's notes one letter a degree)
  const w = n.spell ?? o.name(n.pitch);
  const at = o.where(n.beat);
  const more = missed > 1 ? { en: ` (${missed} of ${of})`, he: ` (${iso(`${missed}`)} מתוך ${iso(`${of}`)})` } : { en: '', he: '' };
  const put = (en: string, he: string): T2 => ({ en: `${en}, ${at.en}${more.en}`, he: `${he}, ${at.he}${more.he}` });
  const whose = t.of && t.k !== 'borrowed' ? { en: ` of ${t.of.en}`, he: ` של ${t.of.he}` } : { en: '', he: '' };
  if (corrected) return put(`${t.deg ?? w}${whose.en} only after a wrong key`, `${iso(t.deg ?? w)}${whose.he} רק אחרי צליל שגוי`);
  if (t.k === 'grace') return put(`The grace note before ${w} was left out`, `צליל החן לפני ${iso(w)} חסר`);
  if (upside(n, o)) return put('The wrong triad on top', 'המשולש הלא נכון למעלה');
  if (t.k === 'colour') return put(`${t.deg}${whose.en} missing`, `${iso(t.deg!)}${whose.he} חסר`);
  if (t.k === 'borrowed') return put(`${t.of!.en[0].toUpperCase()}${t.of!.en.slice(1)} (${w}) missed`, `חסר: ${t.of!.he} (${iso(w)})`); // (the voice is the lesson: it leads)
  return put(`${w}${whose.en} missed`, `${iso(w)}${whose.he} חסר`);
}

/** Free comping, where nobody wrote the notes: each chord that names colours, and what sounded over it (null: the chord was
 *  not played, an error of its own). A named colour that never sounds is a missed key note. */
export function colourFault(chords: readonly { sym: string; bar: number; pcs: ReadonlySet<number> | null }[]): KeyFault {
  let of = 0;
  const lost: { deg: string; sym: string; chart: string; bar: number }[] = [];
  for (const c of chords) {
    const x = coloursOfSym(c.sym);
    if (!x?.ints.length || !c.pcs) continue;
    of += x.ints.length;
    for (const i of x.ints) if (!c.pcs.has(mod12(x.root + i))) lost.push({ deg: DEG[i], sym: x.name, chart: c.sym, bar: c.bar });
  }
  const faults = keyBar(of, lost.length);
  if (!faults) return { of, missed: lost.length, faults };
  const f = lost[0];
  const tag = { pitch: 0, beat: 0, keyNote: { k: 'colour' as const, of: { en: f.sym, he: iso(f.sym) }, deg: f.deg } };
  return { of, missed: lost.length, faults, sym: f.chart, at: [...new Set(lost.map((x) => x.bar))], line: keyLine(tag, lost.length, of, { name: () => '', where: () => ({ en: `bar ${f.bar}`, he: `תיבה ${f.bar}` }) }) };
}

// ───────────────────────────── improvisation: the mode over a span ─────────────────────────────

/** A chord of the sheet: where it sounds and its own tones (pitch classes). */
interface ChordPart {
  at: number;
  beats: number;
  cts: readonly number[];
}
/** A mode asked or shown over a stretch of an improvisation. */
export interface ModeSpan extends ChordPart {
  root: number;
  mode: ModeId;
  /** The chord as the sheet names it (its root's spelling). */
  sym?: string;
  /** A modal task (keyTable.ts MODAL_TASKS: one mode over a held chord, a vamp or a modal tune): the telling note is played. Else
   *  the mode only colours a chord of a progression: the note that contradicts it is not. */
  modal?: boolean;
  /** The chords under it, where it lasts over more than one. */
  parts?: readonly ChordPart[];
}
/** The modes an improvisation asks for: its stage's, else the one its task names, over the whole of it. */
export function modesNamed(d: Drill): ModeSpan[] {
  if (d.goal.stage) return d.goal.stage.modes ?? [];
  if (!d.goal.improv || !asksOf(d.spec.family, d.spec.kind).includes('improv')) return [];
  const m = scaleNamed(d.title.en, d.spec.key);
  if (!m || !(m.mode in MODE_STEPS)) return [];
  const cts = d.goal.improv.spans[0] ? pcsAbove(d.goal.improv.spans[0].root, d.goal.improv.spans[0].iv) : [];
  return modeSpans([{ at: 0, beats: d.beats, root: m.root, mode: m.mode as ModeId, cts }], { meter: d.meter || 4, modal: isModalTask(d.spec.kind) });
}
/** What tells a mode in an improvisation, where one of its telling notes is enough: only against the first plain scale beside it. The A of
 *  C minor 6th-diminished is told in a written exercise, but it is Cm6's own note: here the A♭ is what must sound. */
const heardInts = (m: ModeId): number[] => {
  const plain = new Set(STEPS[plainsOf(m)[0]].map(mod12));
  return tellingInts(m).filter((x) => !plain.has(x));
};
/** The telling pitch classes of a mode on a root, in an improvisation. */
export const tellingPcs = (mode: ModeId, root: number): number[] => pcsAbove(root, heardInts(mode));

/** Owner 2026-12-23: over one long chord the telling note is asked once in every 8 bars; what is left over is asked for on its own
 *  from 4 bars, and joins the 8 before it under that. */
const ASK_BARS = 8;
const REST_BARS = 4;
/**
 * The sheet's chords as the stretches that are judged: a chord held under one mode is one stretch (in a modal task, so is a vamp
 * whose chords share one scale: Dm7 G7 is D Dorian), then cut into 8 bars.
 */
export function modeSpans(xs: readonly ModeSpan[], o: { meter: number; modal: boolean }): ModeSpan[] {
  const scale = (x: ModeSpan) => pcsAbove(x.root, STEPS[x.mode]).sort((a, b) => a - b).join();
  const held: (ModeSpan & { parts: ChordPart[] })[] = [];
  for (const x of xs) {
    const last = held[held.length - 1];
    const joins = last && Math.abs(last.at + last.beats - x.at) < 1e-4 && (o.modal ? scale(last) === scale(x) : last.mode === x.mode && last.root === x.root && last.sym === x.sym);
    const part = { at: x.at, beats: x.beats, cts: x.cts };
    if (joins) ((last.beats += x.beats), last.parts.push(part));
    else held.push({ ...x, ...(o.modal ? { modal: true } : {}), parts: [part] });
  }
  const ask = ASK_BARS * o.meter;
  return held.flatMap((h) => {
    const full = Math.floor(h.beats / ask + 1e-4);
    const rest = h.beats - full * ask;
    const n = Math.max(1, full + (rest >= REST_BARS * o.meter - 1e-4 ? 1 : 0));
    return Array.from({ length: n }, (_, k) => ({ ...h, at: h.at + k * ask, beats: k < n - 1 ? ask : h.beats - k * ask }));
  });
}

type LineNote = { beat: number; dur: number; midi: number };
/** A note leads on when the next one comes within a beat (the "half step into the next note" of the in-scale measure). */
const LEADS = 1.05;
/**
 * Does a note only lead into a note of the chord (or into the mode's own telling note)? A half step into it within a beat (B♭ A
 * over Dm7), or the first half of an enclosure: the next note lies on its other side, both within a whole step of it, and it
 * follows (B♭ G♯ A).
 */
function leadsIn(notes: readonly LineNote[], i: number, home: (n: LineNote) => boolean): boolean {
  const next = (k: number): number => notes.findIndex((x, j) => j > k && x.beat > notes[k].beat + 1e-3);
  const n = notes[i];
  const j = next(i);
  const a = notes[j];
  if (!a || a.beat - n.beat > LEADS) return false;
  if (Math.abs(a.midi - n.midi) === 1 && home(a)) return true;
  const b = notes[next(j)];
  if (!b || b.beat - a.beat > LEADS || !home(b)) return false;
  const [x, y] = [n.midi - b.midi, a.midi - b.midi];
  return x * y < 0 && Math.abs(x) <= 2 && Math.abs(y) <= 2;
}
/**
 * A mode over a stretch of the line (owner 2026-12-23). In a modal task one of its telling notes sounds. In both, the plain note it
 * replaces is not played in its place (B♭ in D Dorian): `plain`, the ones that were, unless the note is the chord's own, the next
 * chord's come early (an eighth), or only leads into a note of the chord. Null: the mode asks nothing beyond its chord (all its
 * telling notes are the chord's own; an added-note scale over a progression replaces nothing), or the line is silent there.
 */
export function modeHeard(notes: readonly LineNote[], s: ModeSpan, chords: readonly ChordPart[] = s.parts ?? [s]): { ok: boolean; plain: { int: number; beat: number }[] } | null {
  const tell = tellingPcs(s.mode, s.root);
  const plain = pcsAbove(s.root, replacedInts(s.mode));
  if (tell.every((p) => s.cts.includes(p)) || (!s.modal && !plain.length)) return null;
  const chordAt = (b: number) => chords.find((c) => b >= c.at - EPS && b < c.at + c.beats - EPS);
  const own = (b: number, midi: number): boolean => !!chordAt(b)?.cts.includes(mod12(midi));
  const home = (n: LineNote): boolean => own(n.beat, n.midi) || own(n.beat + 0.5, n.midi) || tell.includes(mod12(n.midi));
  let any = false;
  let told = false;
  const against: { int: number; beat: number }[] = [];
  notes.forEach((n, i) => {
    if (n.beat < s.at - EPS || n.beat >= s.at + s.beats - EPS) return;
    any = true;
    if (tell.includes(mod12(n.midi))) told = true;
    if (plain.includes(mod12(n.midi)) && !home(n) && !leadsIn(notes, i, home)) against.push({ int: mod12(n.midi - s.root), beat: n.beat });
  });
  return any ? { ok: !against.length && (told || !s.modal), plain: against } : null;
}
/** The share of the stretches that must keep their mode (the measure that was shown and not judged until 2026-12-23). */
export const MODE_SHARE = 0.75;
/** The modes of an improvised take. */
export function modeFault(notes: readonly LineNote[], spans: readonly ModeSpan[], meter: number): KeyFault {
  const chords = spans.flatMap((s) => s.parts ?? [s]);
  const seen = spans.flatMap((s) => {
    const h = modeHeard(notes, s, chords);
    return h ? [{ s, h }] : [];
  });
  if (!seen.length) return NO_KEY;
  const lost = seen.filter((x) => !x.h.ok);
  const base = { of: seen.length, missed: lost.length };
  if ((seen.length - lost.length) / seen.length >= MODE_SHARE - EPS) return { ...base, faults: 0 };
  // one mode is named, the first one missed, with every bar it was missed in
  const { s: f, h } = lost[0];
  const rootName = /^[A-G][♭♯]?/u.exec(f.sym ?? '')?.[0] ?? noteOf(f.root);
  const said = (x: number, deg: string) => ({ deg, n: degreeName(rootName, x, deg) });
  const same = lost.filter((x) => x.s.mode === f.mode && x.s.root === f.root);
  const barOf = (b: number) => Math.floor(b / meter + EPS) + 1;
  const sorted = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);
  // the plain note played in its place: which, and the bars it was played in
  if (h.plain.length) {
    const int = h.plain[0].int;
    const near = tellingInts(f.mode).reduce((x, y) => (Math.abs(y - int) < Math.abs(x - int) ? y : x));
    const [p, its] = [said(int, PLAIN_DEG[int] ?? ''), said(near, modeDeg(f.mode, near))];
    const at = sorted(same.flatMap((x) => x.h.plain.filter((y) => y.int === int).map((y) => barOf(y.beat))));
    const [b, of] = [barList(at), scaleOf(rootName, f.mode)];
    return {
      ...base, faults: 1, at,
      line: { en: `${of.en}: ${p.deg} (${p.n}) instead of ${its.deg} (${its.n}) in ${b.en}`, he: `${of.he}: ${iso(p.deg)} (${iso(p.n)}) במקום ${iso(its.deg)} (${iso(its.n)}) ב${b.he}` },
      todo: { en: `Play ${its.n} there, or lead ${p.n} by a half step into a note of the chord`, he: `נגנו שם ${iso(its.n)}, או הובילו את ${iso(p.n)} בחצי טון לצליל של האקורד` },
    };
  }
  // the telling note never sounded: the bars it was asked in
  const mine = same.filter((x) => !x.h.plain.length).map((x) => x.s);
  const at = sorted(mine.flatMap((x) => Array.from({ length: Math.max(1, barOf(x.at + x.beats - 1e-3) - barOf(x.at) + 1) }, (_, k) => barOf(x.at) + k)));
  const t = heardInts(f.mode).slice(0, 2).map((x) => said(x, modeDeg(f.mode, x)));
  const [m, b] = [scaleNameOf(f.mode), barList(at)];
  const long = f.beats > REST_BARS * meter + EPS;
  return {
    ...base, faults: 1, at,
    line: {
      en: `${m.en[0].toUpperCase()}${m.en.slice(1)} asked: ${t.map((x) => `${x.deg} (${x.n})`).join(' or ')} not heard in ${b.en}`,
      he: `מודוס ${iso(m.he)}: ${t.map((x) => `${iso(x.deg)} (${iso(x.n)})`).join(' או ')} לא נשמע ב${b.he}`,
    },
    todo: long ? { en: `Play it at least once in every ${countNoun(ASK_BARS, 'bars', 'en')}`, he: `נגנו אותו לפחות פעם אחת בכל ${countNoun(ASK_BARS, 'תיבות', 'he')}` } : { en: 'Play it at least once over each of these chords', he: 'נגנו אותו לפחות פעם אחת מעל כל אחד מהאקורדים האלה' },
  };
}
/** The rounds of one trade together. */
export function pooledModes(xs: readonly KeyFault[]): KeyFault {
  const of = xs.reduce((n, x) => n + x.of, 0);
  const missed = xs.reduce((n, x) => n + x.missed, 0);
  const line = xs.find((x) => x.line)?.line;
  const faults = of && (of - missed) / of < MODE_SHARE - EPS ? 1 : 0;
  return { of, missed, faults, ...(faults && line ? { line } : {}) };
}
/** A mode's telling degree as the learner says it (Lydian's ♯4, Dorian's natural 6). */
/** A mode whose 5th is lowered (Locrian, altered, blues: ♭5), against one whose 4th is raised (Lydian: ♯4). */
const FLAT5 = /^(locrian|altered|ultralocrian|blues)/;
export const modeDeg = (m: ScaleKey, x: number): string => (x === 6 && FLAT5.test(m) ? '♭5' : (MODE_DEG[x] ?? ''));
const MODE_DEG: Record<number, string> = { 1: '♭2', 2: '2', 3: '♯9', 5: '4', 6: '♯4', 8: '♭6', 9: '6', 10: '♭7', 11: '7' };
/** The plain degrees those stand in place of. */
const PLAIN_DEG: Record<number, string> = { 1: '♭2', 2: '2', 3: '♭3', 4: '3', 5: '4', 7: '5', 8: '♭6', 9: '6', 10: '♭7', 11: '7' };
/** A degree over a root by name, on its own letter (the 3rd of D♯: F𝄪; `x`: its semitones). */
export function spellDegree(root: string, x: number, deg: string): string {
  const L = 'CDEFGAB';
  const step = Number(deg.replace(/\D/g, '')) - 1;
  const letter = L[(L.indexOf(root[0]) + step) % 7];
  const pc = mod12(pcOf(root) + x);
  const acc = ((pc - PC[letter] + 18) % 12) - 6;
  return Math.abs(acc) <= 2 ? `${letter}${['𝄫', '♭', '', '♯', '𝄪'][acc + 2]}` : noteOf(pc);
}
/** A telling note by name, on its own letter (the ♯4 of F: B, of E♭: A); never with a double sign in a line of words. */
const degreeName = (root: string, x: number, deg: string): string => {
  const n = spellDegree(root, x, deg);
  return /[𝄪𝄫]/u.test(n) ? noteOf(pcOf(root) + x) : n;
};
/** "bars 3–4 and 7" (three runs or more: the first two and "more"). */
function barList(bars: readonly number[]): T2 {
  const runs: [number, number][] = [];
  for (const b of bars) {
    const l = runs[runs.length - 1];
    if (l && b === l[1] + 1) l[1] = b;
    else runs.push([b, b]);
  }
  const xs = runs.slice(0, 2).map(([a, z]) => (a === z ? `${a}` : `${a}–${z}`));
  const more = runs.length > 2;
  const one = bars.length === 1;
  return { en: `${one ? 'bar' : 'bars'} ${xs.join(more ? ', ' : ' and ')}${more ? ' and more' : ''}`, he: `${one ? 'תיבה' : 'תיבות'} ${xs.map(iso).join(more ? ', ' : ' ו־')}${more ? ' ועוד' : ''}` };
}

// ───────────────────────────── the voice ─────────────────────────────

/** A sung scale or run: the notes that tell its named scale, each sung right or not (its place is the note's number). */
export function sungKeyFault(scales: readonly { from: number; to: number; root: number; mode: ModeId; tonic?: string }[], targets: readonly number[], ok: readonly boolean[]): KeyFault {
  const per = targets.map((pitch, i) => {
    const s = scales.find((x) => i >= x.from && i < x.to);
    const int = s ? tellingInts(s.mode).find((x) => mod12(s.root + x) === mod12(pitch)) : undefined;
    const tonic = s ? (s.tonic && pcOf(s.tonic) === s.root ? s.tonic : noteOf(s.root)) : '';
    return {
      exp: { pitch, beat: i, dur: 1, hand: 'R' as const, ...(s && int !== undefined ? { spell: degreeName(tonic, int, modeDeg(s.mode, int)), keyNote: { k: 'scale' as const, of: scaleOf(tonic, s.mode) } } : {}) },
      played: ok[i] ? { pitch, on: 0, off: null, vel: 64 } : null,
      ok: ok[i],
    };
  });
  return keyFault(per, { name: noteOf, where: (b) => ({ en: `note ${b + 1}`, he: `צליל ${b + 1}` }) });
}
