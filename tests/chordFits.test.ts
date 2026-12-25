// What sounds is the chord printed over it (reviewer 3, 2026-12-25: "G7sus4" sounded G B♭ D F, a Gm7). Every generated drill with a
// chart: at each onset of three notes or more, a sus chord has its 4th and no minor 3rd, a major or minor chord has its own 3rd, and a 7th
// chord its own 7th. A chord pushed before its bar is read against the next one. ALLOWED: the families whose blocks are not their
// symbol's chord on purpose, each with its reason.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { cachedDrill, families, levelKeys } from '../src/engine/drills/plan';
import { chartChords } from '../src/engine/chordSpots';
import { parseChord } from '../src/engine/charts';
import { hasTimeline } from '../src/engine/drills/timeline';
import type { Drill } from '../src/engine/drills/types';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
/** What is wrong with these pitch classes under this symbol. */
function misfits(pcs: Iterable<number>, sym: string): string[] {
  const p = parseChord(sym);
  if (!p) return [];
  const x = new Set([...pcs].map((q) => mod12(q - p.root)));
  const iv = new Set(p.iv.map(mod12));
  const out: string[] = [];
  if (/sus/.test(sym)) {
    if (!x.has(5) && !(/sus2/.test(sym) && x.has(2))) out.push('no 4th in a sus');
    if (x.has(3)) out.push('a minor 3rd in a sus');
    if (x.has(4) && !x.has(5)) out.push('a major 3rd in a sus');
  } else {
    if (iv.has(4) && !iv.has(3) && x.has(3) && !x.has(4)) out.push('a minor 3rd for a major one');
    if (iv.has(3) && !iv.has(4) && x.has(4)) out.push('a major 3rd for a minor one');
  }
  if (iv.has(10) && x.has(11)) out.push('a major 7th for a minor one');
  if (iv.has(11) && x.has(10)) out.push('a minor 7th for a major one');
  return out;
}
const ALLOWED: [RegExp, string][] = [
  [/^k-sixdim:sd-form|^k-harm:hm-(sixdim|sixdrop2|borrow|peaks)|^g-cmel:cm-(dim|chorus|six|every|solo)|^g-cmarr:/, 'passing diminished blocks and borrowed notes under a melody, inside the bar of the main chord'],
  [/^k-dimcol:/, 'colours of one diminished chord: the symbol is the chord they come from'],
  [/^k-bebop:bb-compsolo|^k-tune:tn-(melcomp|rhmel)|^k-organ:org-inner/, 'a melody or an inner line passes over the chord'],
  [/^k-comp:cp-leadin|^k-brazil:bz-(ant|vary)/, 'the next chord, or a chord a half step above it, comes before its bar over the old bass'],
  [/^g-theory:tp-ust/, 'an altered triad over a dominant (♭9 ♯9 ♭13)'],
  [/^[kg]-ear:prog-|^g-gig:prog-ending/, 'progressions by ear: the chart lists the chords, not bar by bar'],
];

describe('the notes fit the symbol over them', () => {
  it('a sus chord has its 4th and no 3rd; a chord has its own 3rd and 7th', () => {
    expect(misfits([7, 10, 2, 5], 'G7sus4')).toEqual(['no 4th in a sus', 'a minor 3rd in a sus']);
    expect(misfits([7, 0, 2, 5], 'G7sus4')).toEqual([]);
    expect(misfits([9, 1, 7, 0], 'A7♯9')).toEqual([]);
    expect([misfits([0, 4, 10], 'Cmaj7'), misfits([0, 3, 10], 'Cm7'), misfits([0, 3, 10], 'C7')]).toEqual([['a minor 7th for a major one'], [], ['a minor 3rd for a major one']]);
  });
  it('the last chord of the common-tone phrase is a G7sus4', () => {
    const lv = families('piano').flatMap((f) => f.levels).find((l) => l.id === 'k-ctone-5')!;
    const d = cachedDrill({ ...lv.specs.find((s) => s.kind === 'ct-phrase' && !s.option)!, key: 0 } as never);
    expect(d.chart!.at(-1)).toBe('G7sus4');
    const last = d.notes.filter((n) => n.beat === 12);
    expect(misfits(last.map((n) => n.pitch), 'G7sus4')).toEqual([]);
    expect(Math.max(...last.map((n) => n.pitch)) % 12, 'the held note stays on top').toBe(5);
  });
  it('the common-tone phrase on the guitar: each chord whole, the held note on one string and fret, one hand position, in every key', () => {
    const lv = families('guitar').flatMap((f) => f.levels).find((l) => l.id === 'g-ctone-5')!;
    expect(lv.specs.map((s) => s.option ?? 0)).toEqual([0, 1, 2]);
    for (const s of lv.specs)
      for (let key = 0; key < 12; key++) {
        const d = cachedDrill({ ...s, key } as never);
        const tops = d.chart!.map((sym, i) => {
          const ns = d.notes.filter((n) => n.beat === i * 4).sort((a, b) => a.pitch - b.pitch);
          const p = parseChord(sym)!;
          const has = new Set(ns.map((n) => mod12(n.pitch - p.root)));
          const at = `${s.option ?? 0} key ${key} ${sym}: ${[...has]}`;
          expect(misfits(ns.map((n) => n.pitch), sym), at).toEqual([]);
          // the tones that name it: its 3rd (or 4th) and its 7th (or 6th); nothing foreign
          for (const deg of [[3, 4, 5], [9, 10, 11]]) expect(deg.filter((x) => p.iv.map(mod12).includes(x)).some((x) => has.has(x)), at).toBe(true);
          expect([...has].filter((x) => !p.iv.map(mod12).includes(x) && ![2, 9].includes(x) && !(/sus/.test(sym) && x === 2)), at).toEqual([]);
          const f = ns.map((n) => n.fret!).filter((x) => x > 0);
          expect(Math.max(...f) - Math.min(...f), at).toBeLessThanOrEqual(4);
          expect(new Set(ns.map((n) => n.string)).size, at).toBe(4);
          const top = ns[ns.length - 1];
          return `${top.pitch} ${top.string}/${top.fret}`;
        });
        expect(new Set(tops).size, `the held note stays: ${tops}`).toBe(1);
      }
  });
  it('every generated drill with a chart', () => {
    const bad = new Map<string, string>();
    for (const inst of ['piano', 'guitar', 'bass'] as const)
      for (const f of families(inst)) for (const l of f.levels) for (const s of l.specs) for (const key of levelKeys(l, 'fifths-up').slice(0, 2)) {
        let d: Drill;
        try { d = cachedDrill({ ...s, key } as never); } catch { continue; }
        if (!d.chart?.length || hasTimeline(d) || ALLOWED.some(([re]) => re.test(d.itemId))) continue;
        const per = d.meter || 4;
        const cs = chartChords(d.chart, (k) => k * per, () => per);
        const at = new Map<number, Set<number>>();
        for (const n of d.notes) (at.get(n.beat) ?? at.set(n.beat, new Set()).get(n.beat)!).add(mod12(n.pitch));
        for (const [b, pcs] of at) {
          if (pcs.size < 3) continue;
          const i = cs.findIndex((c) => b >= c.q - 1e-6 && b < c.end - 1e-6);
          if (i < 0) continue;
          const why = misfits(pcs, cs[i].sym);
          const next = cs[i + 1];
          if (!why.length || (next && next.q - b <= 1.01 && !misfits(pcs, next.sym).length)) continue;
          bad.set(`${l.id} ${s.kind}`, `${d.itemId} beat ${b}: ${cs[i].sym} sounds ${[...pcs].join(' ')} (${why.join(', ')})`);
        }
      }
    expect([...bad.values()]).toEqual([]);
  }, 600_000);
});
