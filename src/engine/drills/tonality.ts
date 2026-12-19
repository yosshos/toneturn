// The tonality classifier of the key ladder's rows (docs/RESEARCH-TOP-TIERS.md §1.5): which row an option of a rung may
// sit on. Semantic data first, in this order (the first rule that answers wins): 1 declared neutral (key-neutral
// technique, chord-quality arpeggios, pivot / brothers, blues), 2 declared scale or mode data (tonic.minor, the spec's
// minor flag, H_SCALES / RULE_OPTS, the spec's scale id), 3 the human decisions below, 4 the tonic chord anywhere in the
// chart, 5 the title lexicon, 6 the key label confirmed by the pitch content, else `unresolved` (the guard fails and a
// person decides). Never the key signature, never "has a minor 3rd". Ported from scripts/top-tiers/tonality.ts (the
// plan's reference); memoised per spec, so a row filter generates each option at most once.
//
// Classes: major | minor | neutral (chord quality, technique, blues, dominant) | mode:<name> (a mode from the root, the
// major rows as a view) | pminor (a mode of melodic / harmonic minor: the minor rows) | unresolved.

import { generate } from './generate';
import { H_SCALES } from './harmLadder';
import { RULE_OPTS } from './harrisLineDrills';
import { ORDER_STEPS } from './harmonyOrderSteps';
import type { DrillSpec } from './types';

export type TonalityClass = string;

const NEUTRAL_FAM = new Set(['fingers', 'advanced', 'g-fretting', 'g-picking', 'g-legato', 'b-fret', 'b-pluck', 'b-legato', 'g-speed', 'g-fusion']);
const NEUTRAL_KIND: Record<string, string[]> = {
  'b-chord': ['r5', 'r58', 'triad', 'inv', 'sev', 'arp2', 'arp7x2', 'arp9', 'arpalt', 'hichords'],
  'g-arps': ['triad', 'caged-arp', 'caged7', 'inversions', 'seventh', 'ext-arp', 'ust'],
  arpeggios: ['arp-dim7', 'arp-dom7', 'arp-hd7', 'arp-m7', 'arp-maj7', 'arp-triad', 'arp-hoh', 'broken', 'blocked', 'broken-alt', 'broken-7', 'blocked-7'],
  harris: ['h19-pivot', 'h20-pivotrot'],
  'g-harris': ['pivot-arp', 'brothers'],
  'b-barry': ['pivot-arp'],
};
const MODE_IDS = ['dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian', 'aeolian'];
function fromHScale(o: number): TonalityClass | null {
  const sc = H_SCALES[o];
  if (!sc) return null;
  if (sc.id === 'ionian' || sc.id === 'six-dim') return 'major';
  if (MODE_IDS.includes(sc.id)) return `mode:${sc.id}`;
  if (sc.id === 'harmonic' || sc.id === 'melodic' || sc.id === 'six-dim-m') return 'minor';
  if (sc.id === 'dom-dim' || sc.id === 'dom5-dim') return 'neutral';
  return null;
}
/** The generator's own names (title, spec.scale): longest phrases first. */
const LEX: [RegExp, TonalityClass][] = [
  [/minor blues/, 'minor'],
  [/blues/, 'neutral'],
  [/altered ♭♭7|diminished 7th|dim7/, 'neutral'],
  [/dorian ♭2|lydian augmented|mixolydian ♭6|locrian ♮2|locrian ♮6|ionian ♯5|dorian ♯4|lydian ♯2|melodic-minor modes|harmonic-minor modes/, 'pminor'],
  [/lydian dominant|phrygian dominant|bebop dominant|altered|whole-tone|diminished( scale)? \((half|whole)|diminished whole|dominant 7th-dim|7♭5-dim|brothers|family of dominants|dominant scale|dominant rule|dominant line/, 'neutral'],
  [/minor 6th-dim|m6-dim|natural minor|harmonic minor|melodic minor|minor pentatonic|\bminor\b/, 'minor'],
  [/aeolian/, 'mode:aeolian'], [/dorian/, 'mode:dorian'], [/phrygian/, 'mode:phrygian'], [/locrian/, 'mode:locrian'], [/mixolydian/, 'mode:mixolydian'], [/lydian/, 'mode:lydian'],
  [/6th-diminished|six-dim|\bmajor\b|ionian|major pentatonic/, 'major'],
];
const SCALE_NAME: Record<string, TonalityClass> = { chromatic: 'neutral', major: 'major', natural: 'minor', harmonic: 'minor', melodic: 'minor', 'six-dim': 'major', 'six-dim-m': 'minor', 'dom-dim': 'neutral', 'dom5-dim': 'neutral', 'bebop-dom': 'neutral', blues: 'neutral', pentatonic: 'major', dorian: 'mode:dorian', phrygian: 'mode:phrygian', lydian: 'mode:lydian', mixolydian: 'mode:mixolydian', locrian: 'mode:locrian', aeolian: 'mode:aeolian' };
const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pcOf = (s: string) => {
  const m = /^([A-G])([b#♭♯]?)/.exec(s);
  return m ? (NOTE[m[1]] + (/[b♭]/.test(m[2]) ? 11 : /[#♯]/.test(m[2]) ? 1 : 0)) % 12 : null;
};
function chordClass(sym: string): TonalityClass | null {
  const q = sym.replace(/^[A-G][b#♭♯]?/, '').split('/')[0];
  if (/^(m(?!aj)|min|-)/.test(q)) return 'minor';
  if (/^(ø|°|dim)/.test(q)) return null;
  if (/^(7|9|13|11|7sus|9sus|alt)/.test(q)) return 'neutral';
  if (q === '' || /^(6|maj|Δ|M7|add9|69)/.test(q)) return 'major';
  return null;
}
function tonicChords(chart: string[], title: string, tonic: number): Map<TonalityClass, number> {
  const out = new Map<TonalityClass, number>();
  const scan = (t: string, bareOk: boolean) => {
    for (const tok of t.split(/[\s|,:;()·→–-]+/)) {
      if (!/^[A-G][b#♭♯]?(m|maj|min|6|7|9|Δ|ø|°|dim|sus|add|$)/.test(tok)) continue;
      if (!bareOk && /^[A-G][b#♭♯]?$/.test(tok)) continue;
      if (pcOf(tok) !== tonic) continue;
      const c = chordClass(tok);
      if (c) out.set(c, (out.get(c) ?? 0) + 1);
    }
  };
  for (const c of chart) scan(c, true);
  scan(title, false);
  return out;
}

/** Decisions recorded by a person, for options with no semantic signal (each listed in RESEARCH-TOP-TIERS §1.5). */
export const TONALITY_DECIDED: Record<string, [TonalityClass, string]> = {
  'mv-next:0': ['major', 'Harris move between major 6 chords (E♭6 → C°7 → A♭6)'],
  'sf-borrow:1': ['neutral', 'borrowing inside the tritone brother (a dominant)'],
  'dc-lower:0': ['neutral', 'the four dominants from one diminished chord'],
  'hl-outline:5': ['minor', 'A Night in Tunisia is a minor-key tune'],
  'hl-outline:4': ['major', 'How High the Moon is a major-key tune (its minor bars are tonicisations)'],
  'standard:2': ['major', 'Tune Up is in D major'],
  'standard:13': ['major', 'Stella by Starlight is in B♭ major'],
  'standard:27': ['major', 'ii–V–I through the keys: major ii–V–Is'],
  'sight-impro': ['neutral', 'sight-read charts in either mode (it reads the chart it is given)'],
  'btp-slip:0': ['minor', 'side-slip over the tonic m7 (Cm7)'],
  'penta5:0': ['minor', 'the minor pentatonic through the five positions (SCALES.pentaMinor)'],
  'interval-shapes:1': ['neutral', 'perfect 4ths across the strings: interval technique with no 3rd'],
  'interval-shapes:2': ['neutral', 'perfect 5ths across the strings: interval technique with no 3rd'],
  'interval-shapes:4': ['neutral', 'octaves across the strings: interval technique with no 3rd'],
  'sf-borrow:0': ['neutral', 'borrowing inside the important minor over the V (a dominant function)'],
  'pivot-encl:0': ['major', 'pivot and enclosure down the C (major) bebop scale'],
  'pivot-encl:1': ['major', 'the same, from the 5th'],
  'h23-pivotencl:0': ['major', 'pivot and enclosure down the C (major) bebop scale'],
  'h23-pivotencl:1': ['major', 'the same, from the 5th'],
  'sixth5:0': ['major', 'the sixth on the fifth: G6 over C (a major-key colour)'],
  'sixth5:1': ['major', 'the same, drop 2'],
  'sf-comp:0': ['major', 'a C-major turnaround with the important / tritone minors'],
  'h6-approach:0': ['major', 'a half step below each note of C (major)'],
  // F1 (SPEC-SCALE-SWITCHING §10.1): its title no longer says "family of dominants", which was the lexicon's only hold
  'rh-chains:1': ['neutral', 'a chromatic dominant chain, no single tonic'],
  // SPEC-SCALE-SWITCHING §6.6 (P4): HS1 / HS2 resolve to I6 (a guard; the "→ C6" tonic chord already decides them)
  'h16-chains:2': ['major', 'the 12 dominants round the cycle of 4ths → I6'],
  'h16-chains:3': ['major', 'the same, a bar each → I6'],
  'h16-chains:4': ['major', 'the family of dominants descending → I6'],
  'h16-chains:5': ['major', 'the family of dominants ascending → I6'],
  // SPEC-SCALE-SWITCHING §6.6 (P2): the switch rungs are anchor-key material (major); sw-par op 2 (Dorian / Aeolian /
  // Phrygian) is minor; op 1 opens on Ionian (its harmonic-minor segment is a colour)
  'sw-degree:0': ['major', 'the key’s major scale from degree n'],
  'sw-pair:0': ['major', 'the anchor and a key a 5th away, both major'],
  'sw-pair:1': ['major', 'the anchor and the major key a step above'],
  'sw-pair:2': ['major', 'the anchor and the major key a minor 3rd above'],
  'sw-pair:3': ['major', 'the anchor and the major key a tritone above'],
  'sw-updown:0': ['major', 'up in the anchor, down in a key a 5th away, both major'],
  'sw-cycle:0': ['major', 'the 12 major scales round the cycle of 4ths from the anchor'],
  'sw-cycle:1': ['major', 'the 12 major scales round the cycle of 5ths from the anchor'],
  'sw-cycle:2': ['major', 'the same by 4ths, a bar each'],
  'sw-cycle:3': ['major', 'the same by 5ths, a bar each'],
  'sw-par:0': ['major', 'Lydian, Ionian, Mixolydian on one root (major modes)'],
  'sw-par:1': ['major', 'opens on Ionian; Mixolydian, Dorian, harmonic minor colour it'],
  'sw-par:2': ['minor', 'Dorian, Aeolian, Phrygian on one root (minor modes)'],
  // HS3 and the HS1 twin (h24-m6chain): the resolution decides (its specs carry no scale / minor; op 1 / 3 set tonic.minor)
  'h24-m6chain:0': ['major', 'the family of minor 6ths descending → I6'],
  'h24-m6chain:1': ['minor', 'the family of minor 6ths descending → i6 (Cm6)'],
  'h24-m6chain:2': ['major', 'the family of minor 6ths ascending → I6'],
  'h24-m6chain:3': ['minor', 'the family of minor 6ths ascending → i6 (Cm6)'],
  'h24-m6chain:4': ['major', 'the important minors round the cycle of 4ths → I6'],
  'h24-m6chain:5': ['major', 'the same, a bar each → I6'],
  // the standards ladder (b-std, STD_LADDER options): decided from the charts in standards.ts
  'tier:9': ['major', 'Fly Me to the Moon is in C major (its A section opens on vi)'],
  'tier:36': ['major', 'the bebop form on I–VI7–II7–V7 changes in F: Fmaj7 is home'],
  'tier:38': ['major', 'Giant Steps: B, G and E♭ major centres, home in B major'],
};

type SpecLike = Pick<DrillSpec, 'family' | 'kind'> & { option?: number; scale?: string; minor?: boolean } & Record<string, unknown>;
const memo = new Map<string, { cls: TonalityClass; title: string }>();
const sig = (fam: string, sp: SpecLike) => `${fam}|${sp.kind}|${sp.option ?? ''}|${sp.scale ?? ''}|${sp.minor ? 1 : 0}|${(sp as { hands?: string }).hands ?? ''}`;

/** The class of one option (memoised), with the generated title it was read from (empty when declared). */
export function classifyOption(fam: string, sp: SpecLike, useDecided = true): { cls: TonalityClass; title: string } {
  const k = `${sig(fam, sp)}|${useDecided ? 1 : 0}`;
  const hit = memo.get(k);
  if (hit) return hit;
  const r = classifyRaw(fam, sp, useDecided);
  memo.set(k, r);
  return r;
}

function classifyRaw(fam: string, sp: SpecLike, useDecided: boolean): { cls: TonalityClass; title: string } {
  const kind = String(sp.kind);
  const base = kind.replace(/^[a-z-]+>/, '');
  if (NEUTRAL_FAM.has(fam) || (NEUTRAL_KIND[fam] ?? []).includes(kind)) return { cls: 'neutral', title: '' };
  // the at-tempo families take the class of their source rows (the same option)
  if (fam === 'k-hlfast' || fam === 'b-hlfast' || fam === 'g-hlfast') {
    const src = kind.slice(0, kind.indexOf('>'));
    if (src) return classifyOption(src, { ...sp, family: src as DrillSpec['family'], kind: base }, useDecided);
  }
  const o = sp.option ?? 0;
  let d: ReturnType<typeof generate> & { chart?: string[] };
  try {
    d = generate({ ...(sp as unknown as DrillSpec), key: 0 });
  } catch {
    return { cls: 'unresolved', title: '' };
  }
  const title = String(d.title?.en ?? '');
  const tonic = d.tonic ? d.tonic.key : 0;
  if (d.tonic?.minor || sp.minor) return { cls: 'minor', title };
  // declared scale data: H_SCALES (the harmonised-scale ladders), RULE_OPTS (the Harris rules), the scale id
  // SPEC-HARMONY-ORDER §3.1: the new stage steps play the tonic's own chord, not a mode's scale (harmonyOrderSteps.ts
  // orderStepEvents: the dorian option is the tonic minor, Cm6 / Cm6/9 in C), so the minor option goes to the minor rows
  if (fam === 'k-sharm' && (ORDER_STEPS as readonly string[]).includes(base.replace(/^hl-/, ''))) return { cls: H_SCALES[o]?.minor ? 'minor' : 'major', title };
  if ((fam === 'k-sharm' || fam === 'g-harm') && /^hl-/.test(base)) {
    const c = fromHScale(o);
    if (c) return { cls: c, title };
  }
  if (base === 'hl-rules') {
    const r = RULE_OPTS[o];
    if (r) return { cls: r[0] === 'min' ? 'minor' : 'major', title };
  }
  if (sp.scale && SCALE_NAME[sp.scale]) return { cls: SCALE_NAME[sp.scale], title };
  const dk = `${base}:${o}`;
  if (useDecided && TONALITY_DECIDED[dk]) return { cls: TONALITY_DECIDED[dk][0], title };
  if (useDecided && TONALITY_DECIDED[base] && sp.option === undefined) return { cls: TONALITY_DECIDED[base][0], title };
  // declared: the canon wave 4 charts (chartDrills.ts wave4Sets) are written in C major (home { key: 0 }); a Cm7 / Cm7♭5
  // inside an approach (the backdoor's iv of V, the tritone ii of iii) is not the key (their minor forms are `w4m-`)
  if (/^chart~set:w4-/.test(kind)) return { cls: 'major', title };
  const tc = tonicChords(d.chart ?? [], title, tonic);
  const mi = tc.get('minor') ?? 0, ma = tc.get('major') ?? 0, ne = tc.get('neutral') ?? 0;
  if (mi && !ma) return { cls: 'minor', title };
  if (ma && !mi) return { cls: 'major', title };
  if (ne && !mi && !ma) return { cls: 'neutral', title };
  // Harris device names that are not the key: the important minor, the tritone's minor, the minor 6ths over the V
  const tl = title.toLowerCase().replace(/important minors?|tritone[’']s minors?|minor 6ths? on (their|its) 5ths?|the minor on 5/g, '');
  for (const [re, c] of LEX) if (re.test(tl)) return { cls: c, title };
  if (mi && ma) return { cls: 'unresolved', title };
  const NM = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'][tonic];
  const NM2 = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][tonic];
  for (const nm of [NM, NM2]) {
    const minRe = new RegExp('(·|\\bin)\\s+' + nm + '(m\\b|\\s+minor)');
    const majRe = new RegExp('(·|\\bin)\\s+' + nm + '(\\s|$|:|,|\\.)');
    if (minRe.test(title)) return { cls: 'minor', title };
    const pcs = new Set<number>((d.notes ?? []).map((n) => (((n.pitch - tonic) % 12) + 12) % 12));
    if (majRe.test(title + ' ')) return pcs.has(4) ? { cls: 'major', title } : { cls: 'unresolved', title };
    if (title.startsWith(nm + ':')) return { cls: 'major', title };
  }
  return { cls: 'unresolved', title };
}

/** The row an option class sits on: minor / pminor the minor rows, major and modes the major rows, neutral both. */
export const rowOfClass = (c: TonalityClass): 'major' | 'minor' | 'both' | 'unresolved' => (c === 'minor' || c === 'pminor' ? 'minor' : c === 'neutral' ? 'both' : c === 'major' || c.startsWith('mode:') ? 'major' : 'unresolved');

/** Does a row admit an option of this class? */
export const rowAdmits = (c: TonalityClass, group: 'major' | 'minor'): boolean => {
  const r = rowOfClass(c);
  return r === 'both' || r === group;
};
