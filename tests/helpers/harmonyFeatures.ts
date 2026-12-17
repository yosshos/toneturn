// The Harmony feature reader shared by LF8 (tests/lhFoundations.test.ts) and the Harmony order sweeps
// (tests/harmonyOrder.test.ts, SPEC-HARMONY-ORDER §2, §11): the steps with their level and rating, the generated item of a
// spec, the chord groups by hand, the voicing classes and the §14.1 features (voicing class, quality, extensions, comp
// rhythm) of an item. One reader: neither test keeps its own copy.
import { families } from '../../src/engine/drills/plan';
import { generate, itemIdOf, type LevelDef, type SpecTemplate } from '../../src/engine/drills/generate';
import type { Drill, DrillSpec } from '../../src/engine/drills/types';
import { contentTier } from '../../src/engine/contentTier';
import { stepCatalogue } from '../../src/engine/path';
import { STEP_SUB } from '../../src/engine/subAreas';
import { classifyVoicing, vchord, type VType } from '../../src/engine/voicing';
import { harmonyAt, type HarmonySpan } from '../../src/engine/drills/chordSymbols';
import { colourOf } from '../../src/engine/drills/colourLimit';
import { VOICING_CLASS } from '../../src/engine/needs';

export const SOLO = new Set(['bass', 'lhharmony', 'chordmelody']);
export const COMPING = new Set(['comping']);
export const HARMONY = new Set(['build', 'connect']);
/** W2: Harmonize has no LH-alone stage by design (the chords are a rule, not a fixed LH part). */
export const SKIP = new Set(['reharm']);

/** Voicing classes the rules name: the one map (needs.ts VOICING_CLASS, also read by harmonyStepFor). */
export const CLASS: Partial<Record<VType, string>> = VOICING_CLASS;

export type Step = { id: string; sub: string; tier: number; rating: number; level: LevelDef };
export const CAT = families('piano');
export const DIFF = new Map(stepCatalogue().map((s) => [s.id.replace(/^tech:/, ''), s.difficulty]));
export const STEPS: Step[] = CAT.flatMap((f) => f.levels)
  .filter((l) => STEP_SUB[l.id] !== undefined && DIFF.has(l.id))
  .map((l) => ({ id: l.id, sub: STEP_SUB[l.id]!, tier: contentTier(l.id) ?? 9, rating: DIFF.get(l.id)!, level: l }));
export const before = (a: { tier: number; rating: number }, b: { tier: number; rating: number }) => a.tier < b.tier || (a.tier === b.tier && a.rating < b.rating);

export const gen = new Map<string, Drill | null>();
export function item(sp: SpecTemplate): Drill | null {
  const spec = { ...sp, key: 0 } as DrillSpec;
  const k = itemIdOf(spec) + '|' + (sp.tempo ?? '');
  if (!gen.has(k)) {
    try {
      gen.set(k, generate(spec));
    } catch {
      gen.set(k, null);
    }
  }
  return gen.get(k)!;
}

/** The chords of one hand (or both together: 'B'), by onset. */
export function groups(d: Drill, hand: 'L' | 'R' | 'B'): { beat: number; ps: number[] }[] {
  const m = new Map<number, number[]>();
  for (const n of d.notes) if (hand === 'B' || n.hand === hand) m.set(n.beat, [...(m.get(n.beat) ?? []), n.pitch]);
  return [...m].sort((a, b) => a[0] - b[0]).map(([beat, ps]) => ({ beat, ps }));
}
/** Rooted readings: the lowest note as the root of a major 7th, dominant, minor 7th or half-diminished chord (a shell or a
 *  10th has its root at the bottom; the implied reader needs three distinct tones). */
export const ROOTED = [[0, 4, 7, 11], [0, 4, 7, 10], [0, 3, 7, 10], [0, 3, 6, 10]];
export const rootedClass = (ps: number[]): string | undefined => {
  const lo = Math.min(...ps);
  for (const iv of ROOTED) {
    const c = CLASS[classifyVoicing(ps, vchord(lo % 12, iv)).type];
    if (c) return c;
  }
  return undefined;
};
export const anyRootClasses = (ps: number[]): string[] => {
  const out: string[] = [];
  if (ps.length < 2) return out;
  for (let r = 0; r < 12; r++) for (const iv of ROOTED) { const c = CLASS[classifyVoicing(ps, vchord(r, iv)).type]; if (c) out.push(c); }
  return out;
};
export const classOf = (ps: number[]): string | undefined => (ps.length >= 2 ? (CLASS[classifyVoicing(ps).type] ?? rootedClass(ps)) : undefined);
export const classesWithAlt = (ps: number[]): string[] => {
  if (ps.length < 2) return [];
  const r = classifyVoicing(ps);
  const rooted = rootedClass(ps);
  return [...[r.type, ...(r.alternatives ?? []).map((a) => a.type)].map((t) => CLASS[t]), rooted].filter((x): x is string => !!x);
};

/** The rhythm class of the LH's onsets (§1.1). */
export function rhythmOf(d: Drill): string {
  const g = groups(d, 'L');
  if (!g.length) return 'none';
  const bars = Math.max(1, Math.ceil(d.beats / (d.meter || 4)));
  const singles = g.filter((x) => x.ps.length === 1).length;
  if (singles / g.length > 0.6 && g.length / bars >= 3) return 'line';
  if (g.some((x) => Math.abs(x.beat - Math.round(x.beat)) > 1e-6)) return 'comp-rhythm';
  const m = d.meter || 4;
  if (g.length / bars <= 1.01) return 'held';
  if (g.every((x) => [0, 2].includes(Math.round(x.beat) % m))) return 'in-2';
  return 'beats';
}

/** The LH roles of an item: (voicing class, rhythm class); a bass line is 'bass', a single-note line 'line'. */
export function lhRoles(d: Drill): Set<string> {
  const g = groups(d, 'L');
  const rh = rhythmOf(d);
  const out = new Set<string>();
  if (!g.length) return out;
  const count = new Map<string, number>();
  for (const x of g) {
    // (the two-note shell is a v0.2 LF8 feature; LF1's roles keep v0.1's classes, so it reads as a free chord here)
    const k = x.ps.length === 1 ? (rh === 'line' ? 'line' : 'bass') : (classOf(x.ps) ?? 'chord');
    const c = k === 'shell2' ? 'chord' : k;
    count.set(c, (count.get(c) ?? 0) + 1);
  }
  for (const [c, k] of count) if (k / g.length >= 0.25) out.add(`${c}×${rh}`);
  return out;
}
export const isAlone = (sp: SpecTemplate) => sp.hands === 'L' || sp.part === 'L';
export const isTogether = (sp: SpecTemplate, d: Drill) => sp.hands === 'RL' && !sp.part && d.notes.some((n) => n.hand === 'R') && d.notes.some((n) => n.hand === 'L');

/** The quality the group sounds (§14.1): a sus symbol with its 4th played and no 3rd → 'sus' (SPEC-HARMONY-ORDER §2.2); the
 *  symbol's 7th played → '7th'; a 6th chord's 6th played → '6th'; its 3rd → 'triad'. */
export const QUAL = (ps: number[], root: number, iv: number[]): string | undefined => {
  const has = new Set(ps.map((p) => (((p - root) % 12) + 12) % 12));
  if (iv.includes(5) && !iv.includes(3) && !iv.includes(4) && has.has(5) && !has.has(3) && !has.has(4)) return 'sus';
  const sev = iv.find((x) => x === 10 || x === 11);
  if (sev !== undefined && has.has(sev)) return '7th';
  if (sev === undefined && iv.includes(9) && has.has(9)) return '6th';
  return has.has(4) || has.has(3) ? 'triad' : undefined;
};
/** The extensions a group sounds: the one colour reader (drills/colourLimit.ts colourOf), the 6th of a 6th chord aside. */
export function extsOf(ps: number[], root: number, iv: number[]): string[] {
  const out = new Set<string>();
  for (const p of ps) {
    const c = colourOf((((p - root) % 12) + 12) % 12, iv);
    if (c && c.name !== 'six') out.add(c.name);
  }
  return [...out];
}
/** The symbol a group is read under: its own, or the next one when the group is struck in the last half beat before the
 *  change and its notes belong to the next chord and not to its own (an anticipation, SPEC-HARMONY-ORDER §18 R12). */
export function chordOfGroup(harm: readonly HarmonySpan[], g: { beat: number; ps: number[] }): HarmonySpan | undefined {
  const c = harmonyAt(harm, g.beat);
  if (!c) return c;
  const nx = harm.find((h) => h.beat > g.beat + 1e-6);
  if (!nx || nx.beat - g.beat > 0.5 + 1e-6) return c;
  const fits = (h: HarmonySpan) => g.ps.every((p) => h.iv.includes((((p - h.root) % 12) + 12) % 12));
  return fits(nx) && !fits(c) ? nx : c;
}
/** How often each §14.1 feature sounds in one item, per hand ('L', 'R', 'B' = both together), with the hand's number of
 *  named chord groups; the comp rhythm as the count of chords struck off the beat (under 'B'). */
export function featureCounts(d: Drill): Record<'L' | 'R' | 'B', { groups: number; count: Map<string, number> }> {
  const out = { L: { groups: 0, count: new Map<string, number>() }, R: { groups: 0, count: new Map<string, number>() }, B: { groups: 0, count: new Map<string, number>() } };
  const harm = d.chords;
  if (!harm?.length) return out;
  const at = (b: number) => harmonyAt(harm, b);
  for (const h of ['L', 'R', 'B'] as const) {
    const gs = groups(d, h).filter((g) => g.ps.length >= 2 && at(g.beat));
    const count = out[h].count;
    out[h].groups = gs.length;
    const add = (f: string) => count.set(f, (count.get(f) ?? 0) + 1);
    for (const g of gs) {
      const c = chordOfGroup(harm, g)!;
      const v = CLASS[classifyVoicing(g.ps, vchord(c.root, c.iv)).type];
      if (v) add(`voicing:${v}`);
      if (h === 'B') {
        const q = QUAL(g.ps, c.root, c.iv);
        if (q) add(`quality:${q}`);
        if (g.ps.length >= 3) for (const e of extsOf(g.ps, c.root, c.iv)) add(`ext:${e}`);
      }
    }
  }
  // the comp rhythm: chords (2+ notes) struck off the beat
  const off = groups(d, 'B').filter((g) => g.ps.length >= 2 && Math.abs(g.beat - Math.round(g.beat)) > 1e-6).length;
  if (off) out.B.count.set('rhythm:comp', off);
  return out;
}
/** The user threshold (LH-FOUNDATIONS §14.1): a feature sounds when it is at least 3 chord groups, or at least 2 and a
 *  quarter of the hand's groups (the comp rhythm: twice). */
export const sounds = (f: string, k: number, groupsN: number): boolean => (f === 'rhythm:comp' ? k >= 2 : k >= 2 && (k >= 3 || k / Math.max(1, groupsN) >= 0.25));
/** The §14.1 features of one item: a user's (the threshold above) or a teacher's (`teach`: once is enough). */
export function featuresOf(d: Drill, teach: boolean): Set<string> {
  const out = new Set<string>();
  for (const { groups: n, count } of Object.values(featureCounts(d))) for (const [f, k] of count) if (teach ? k >= 1 : sounds(f, k, n)) out.add(f);
  return out;
}
/** A step's dedicated features (SPEC-HARMONY-ORDER §2.1, HO2): the user threshold over the step's items together, per
 *  hand (a ii–V–i item holds one V; the step's minor items together hold it as its subject). */
export function dedicatedOf(level: LevelDef): Set<string> {
  const agg = { L: { groups: 0, count: new Map<string, number>() }, R: { groups: 0, count: new Map<string, number>() }, B: { groups: 0, count: new Map<string, number>() } };
  for (const sp of level.specs) {
    const d = item(sp);
    if (!d) continue;
    const c = featureCounts(d);
    for (const h of ['L', 'R', 'B'] as const) {
      agg[h].groups += c[h].groups;
      for (const [f, k] of c[h].count) agg[h].count.set(f, (agg[h].count.get(f) ?? 0) + k);
    }
  }
  const out = new Set<string>();
  for (const { groups: n, count } of Object.values(agg)) for (const [f, k] of count) if (sounds(f, k, n)) out.add(f);
  return out;
}
