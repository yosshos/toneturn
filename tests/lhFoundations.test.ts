// SPEC-LH-FOUNDATIONS §8: the principle sweeps LF1 (prep rule) and LF2 (written-first rule), and the build checks
// LF3 (append only), LF4 (timing and keys), LF5 (shared ids), LF6 (the part filter). Generated items only (no take):
// `classifyVoicing` reads each chord of each item in C. Each allow-list holds today's exceptions with a reason and
// can only shrink: an entry that passes fails the test until it is removed.
import { describe, expect, it } from 'vitest';
import { families } from '../src/engine/drills/plan';
import { generate, itemIdOf, LF2_BUILT, type LevelDef, type SpecTemplate } from '../src/engine/drills/generate';
import type { Drill, DrillSpec, ItemState } from '../src/engine/drills/types';
import { contentTier } from '../src/engine/contentTier';
import { stepCatalogue } from '../src/engine/path';
import { STEP_SUB } from '../src/engine/subAreas';
import { allowedPcs, classifyVoicing, vchord, type VType } from '../src/engine/voicing';
import { harmonyAt, harmonyCoverage } from '../src/engine/drills/chordSymbols';
import { closedBy, harmonyStepFor, needsOf, VOICING_CLASS } from '../src/engine/needs';
import { harmonyNeedsOf } from '../src/engine/offer/needsEdges';
import { edgesInto, isRows13 } from '../src/engine/offer/graph';
import { readFileSync, writeFileSync } from 'node:fs';

const SOLO = new Set(['bass', 'lhharmony', 'chordmelody']);
const COMPING = new Set(['comping']);
const HARMONY = new Set(['build', 'connect']);
/** W2: Harmonize has no LH-alone stage by design (the chords are a rule, not a fixed LH part). */
const SKIP = new Set(['reharm']);

/** Voicing classes the rules name: the one map (needs.ts VOICING_CLASS, also read by harmonyStepFor). */
const CLASS: Partial<Record<VType, string>> = VOICING_CLASS;

type Step = { id: string; sub: string; tier: number; rating: number; level: LevelDef };
const CAT = families('piano');
const DIFF = new Map(stepCatalogue().map((s) => [s.id.replace(/^tech:/, ''), s.difficulty]));
const STEPS: Step[] = CAT.flatMap((f) => f.levels)
  .filter((l) => STEP_SUB[l.id] !== undefined && DIFF.has(l.id))
  .map((l) => ({ id: l.id, sub: STEP_SUB[l.id]!, tier: contentTier(l.id) ?? 9, rating: DIFF.get(l.id)!, level: l }));
const before = (a: { tier: number; rating: number }, b: { tier: number; rating: number }) => a.tier < b.tier || (a.tier === b.tier && a.rating < b.rating);

const gen = new Map<string, Drill | null>();
function item(sp: SpecTemplate): Drill | null {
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
function groups(d: Drill, hand: 'L' | 'R' | 'B'): { beat: number; ps: number[] }[] {
  const m = new Map<number, number[]>();
  for (const n of d.notes) if (hand === 'B' || n.hand === hand) m.set(n.beat, [...(m.get(n.beat) ?? []), n.pitch]);
  return [...m].sort((a, b) => a[0] - b[0]).map(([beat, ps]) => ({ beat, ps }));
}
/** Rooted readings: the lowest note as the root of a major 7th, dominant, minor 7th or half-diminished chord (a shell or a
 *  10th has its root at the bottom; the implied reader needs three distinct tones). */
const ROOTED = [[0, 4, 7, 11], [0, 4, 7, 10], [0, 3, 7, 10], [0, 3, 6, 10]];
const rootedClass = (ps: number[]): string | undefined => {
  const lo = Math.min(...ps);
  for (const iv of ROOTED) {
    const c = CLASS[classifyVoicing(ps, vchord(lo % 12, iv)).type];
    if (c) return c;
  }
  return undefined;
};
const anyRootClasses = (ps: number[]): string[] => {
  const out: string[] = [];
  if (ps.length < 2) return out;
  for (let r = 0; r < 12; r++) for (const iv of ROOTED) { const c = CLASS[classifyVoicing(ps, vchord(r, iv)).type]; if (c) out.push(c); }
  return out;
};
const classOf = (ps: number[]): string | undefined => (ps.length >= 2 ? (CLASS[classifyVoicing(ps).type] ?? rootedClass(ps)) : undefined);
const classesWithAlt = (ps: number[]): string[] => {
  if (ps.length < 2) return [];
  const r = classifyVoicing(ps);
  const rooted = rootedClass(ps);
  return [...[r.type, ...(r.alternatives ?? []).map((a) => a.type)].map((t) => CLASS[t]), rooted].filter((x): x is string => !!x);
};

/** The rhythm class of the LH's onsets (§1.1). */
function rhythmOf(d: Drill): string {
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
function lhRoles(d: Drill): Set<string> {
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
const isAlone = (sp: SpecTemplate) => sp.hands === 'L' || sp.part === 'L';
const isTogether = (sp: SpecTemplate, d: Drill) => sp.hands === 'RL' && !sp.part && d.notes.some((n) => n.hand === 'R') && d.notes.some((n) => n.hand === 'L');

/** LF1 known exceptions (§4.3 †, §8 [check]): step → reason. Only shrinks. */
const HELD = '[check] a held root under the RH (one bass note a bar): no LH-alone step holds it; not in §4 (owner question)';
const LF1_ALLOW: Record<string, string> = {
  'k-brazil-3': 'SPEC-LH-FOUNDATIONS §4.3 †: the RH is the bossa figure; RH-alone prep is not part of the owner model',
  'k-first-11': HELD,
  'k-pop-1': HELD,
  'k-gospel-1': HELD,
  'k-gospel-4': HELD,
  'k-gospel-6': HELD,
  'k-gospel-8': HELD,
  'k-tex-8': '[check] its LH plays 3-note fourths in 2 under the filled octaves; k-tex-24 (So What, LH alone) holds 2 of them',
};
/** LF2 known exceptions: step → reason. Only shrinks. */
const LF2_ALLOW: Record<string, string> = {};

describe('SPEC-LH-FOUNDATIONS sweeps', () => {
  it('LF1 prep rule: every LH role of a hands-together Solo / Comping item is practised LH alone first', () => {
    const alone: { role: string; tier: number; rating: number }[] = [];
    for (const s of STEPS)
      for (const sp of s.level.specs) {
        if (!isAlone(sp)) continue;
        const d = item(sp);
        if (d) for (const r of lhRoles(d)) alone.push({ role: r, tier: s.tier, rating: s.rating, id: s.id } as never);
      }
    if (process.env.LF1_DEBUG) console.log('LF1', JSON.stringify(alone.filter((a) => process.env.LF1_DEBUG!.split(',').includes(a.role))));
    const fails: Record<string, string[]> = {};
    for (const s of STEPS) {
      if (!(SOLO.has(s.sub) || COMPING.has(s.sub)) || SKIP.has(s.sub)) continue;
      for (const sp of s.level.specs) {
        const d = item(sp);
        if (!d || !isTogether(sp, d)) continue;
        for (const r of lhRoles(d)) {
          // a role with no named voicing class (a free chord, an untyped cluster) has no alone stage to require
          if (r.startsWith('chord×') || r.endsWith('×none')) continue;
          if (!alone.some((a) => a.role === r && (before(a, s) || (a.tier <= s.tier && a.rating <= s.rating)))) (fails[s.id] ??= []).push(r);
        }
      }
    }
    for (const k of Object.keys(fails)) fails[k] = [...new Set(fails[k])];
    const unexpected = Object.keys(fails).filter((k) => !LF1_ALLOW[k]);
    // k-brazil-3 passes the role sweep (its LH shells are prepared); it stays listed as the spec's named exception
    const stale = Object.keys(LF1_ALLOW).filter((k) => k !== 'k-brazil-3' && !fails[k] && STEPS.some((s) => s.id === k));
    expect(unexpected.map((k) => `${k}: ${fails[k].join(', ')}`)).toEqual([]);
    expect(stale).toEqual([]);
  }, 600_000);

  it('LF2 written-first: every voicing class sounding in a Solo / Comping item is written in Harmony first', () => {
    const written = new Map<string, { tier: number; rating: number }[]>();
    for (const s of STEPS) {
      if (!HARMONY.has(s.sub)) continue;
      for (const sp of s.level.specs) {
        const d = item(sp);
        if (!d) continue;
        const seen = new Set<string>();
        for (const h of ['L', 'R', 'B'] as const) for (const g of groups(d, h)) for (const c of classesWithAlt(g.ps)) seen.add(c);
        for (const c of seen) written.set(c, [...(written.get(c) ?? []), { tier: s.tier, rating: s.rating }]);
      }
    }
    const fails: Record<string, string[]> = {};
    for (const s of STEPS) {
      if (!(SOLO.has(s.sub) || COMPING.has(s.sub)) || SKIP.has(s.sub)) continue;
      for (const sp of s.level.specs) {
        const d = item(sp);
        if (!d) continue;
        const seen = new Set<string>();
        for (const h of ['L', 'R', 'B'] as const) {
          const gs = groups(d, h);
          const count = new Map<string, number>();
          for (const g of gs) {
            const c = classOf(g.ps);
            if (c) count.set(c, (count.get(c) ?? 0) + 1);
          }
          // a class that sounds (a quarter of the item's chords, or at least 3 of them), not one accidental reading
          for (const [c, k] of count) if (k >= 3 || k / Math.max(1, gs.length) >= 0.25) seen.add(c);
        }
        for (const c of seen) if (!(written.get(c) ?? []).some((w) => w.tier < s.tier || (w.tier === s.tier && w.rating <= s.rating))) (fails[s.id] ??= []).push(c);
      }
    }
    for (const k of Object.keys(fails)) fails[k] = [...new Set(fails[k])];
    const unexpected = Object.keys(fails).filter((k) => !LF2_ALLOW[k]);
    const stale = Object.keys(LF2_ALLOW).filter((k) => !fails[k]);
    expect(unexpected.map((k) => `${k}: ${fails[k].join(', ')}`)).toEqual([]);
    expect(stale).toEqual([]);
  }, 600_000);
});

describe('SPEC-LH-FOUNDATIONS new steps', () => {
  const NEW0 = ['k-sharm-65', 'k-sharm-66', 'voicings-18', 'k-sharm-67', 'k-cadlib-42', 'k-sharm-68', 'k-sharm-69', 'k-tex-21', 'k-tex-22', 'k-tex-23', 'k-tex-24', 'k-tex-25', 'k-comp-9', 'k-pop-7', 'k-brazil-15', 'k-montuno-40', 'k-montuno-30', 'k-montuno-31', 'k-montuno-32', 'k-montuno-33', 'k-montuno-34', 'k-harrisline-37', 'k-comp-10'];
  // v0.2: LF3–LF6 also run over the v0.2 steps (§12.7)
  const NEW = [...NEW0, ...LF2_BUILT];
  const byId = new Map(CAT.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));

  it('LF3 append only: every new step is homed, tiered, rated, and its number continues its family', () => {
    for (const id of NEW) {
      const l = byId.get(id);
      expect(l, id).toBeTruthy();
      expect(STEP_SUB[id], id).toBeTruthy();
      expect(DIFF.get(id), id).toBeGreaterThan(0);
      expect(l!.title.he.length && l!.title.en.length, id).toBeTruthy();
    }
    // the reserved and skipped ids stay free: H8 not built; the full-ladder ids (Q5 compressed), the Latin rungs
    for (const id of ['k-sharm-70', 'k-comp-13', 'k-comp-14', 'k-comp-15', 'k-comp-16', 'k-tex-47', 'k-tex-57', 'k-montuno-41', 'k-harrisline-39']) expect(byId.has(id), id).toBe(false);
  });

  it('LF4 timing and keys: each new step plays in every key of its set, with a timing cue, and fits the screen budget', () => {
    for (const id of NEW) {
      const l = byId.get(id)!;
      // the tempo ladder (rubato first, then the level's tempo range when it sets one)
      if (l.tempo) expect(l.tempo[0], id).toBeLessThan(l.tempo[1]);
      for (const sp of l.specs)
        for (const key of [0, 1, 6, 10]) {
          const d = generate({ ...sp, key } as DrillSpec);
          expect(d.notes.length, `${id} ${d.itemId}`).toBeGreaterThan(0);
          // one screen: at most 16 bars of 4/4 (the comping loop twice; the montuno figure's 34 beats; v0.2's 12-bar blues)
          expect(d.beats, `${id} ${d.itemId}`).toBeLessThanOrEqual(48);
          const ps = d.notes.map((n) => n.pitch);
          expect(Math.min(...ps), `${id} ${d.itemId}`).toBeGreaterThanOrEqual(28);
          expect(Math.max(...ps), `${id} ${d.itemId}`).toBeLessThanOrEqual(96);
        }
    }
  });

  it('LF6 part filter: one hand of the source item, a new id, the other hand along (not graded)', () => {
    for (const id of NEW) {
      for (const sp of byId.get(id)!.specs) {
        if (!sp.part || sp.part === 'L+top') continue; // (the melody line over the LH: LF6b)
        const d = generate({ ...sp, key: 3 } as DrillSpec);
        const src = generate({ ...sp, part: undefined, hands: 'RL', key: 3 } as DrillSpec);
        expect(d.itemId, id).not.toBe(src.itemId);
        expect(d.itemId.endsWith(':p' + sp.part), id).toBe(true);
        expect(d.notes.every((n) => n.hand === sp.part), id).toBe(true);
        const mine = src.notes.filter((n) => n.hand === sp.part).map((n) => `${n.beat}:${n.pitch}`).sort();
        expect(d.notes.map((n) => `${n.beat}:${n.pitch}`).sort(), id).toEqual(mine);
        expect((d.along ?? []).length, id).toBe(src.notes.length - mine.length);
        // the source item is unchanged by the filter
        expect(generate({ ...sp, part: undefined, hands: 'RL', key: 3 } as DrillSpec).notes).toEqual(src.notes);
      }
    }
  });

  it('Q4: a step naming a voicing type plays that type (classifyVoicing)', () => {
    const typeOf = (id: string, h: 'L' | 'R' | 'B') => {
      const out = new Map<string, number>();
      for (const sp of byId.get(id)!.specs.slice(0, 1)) {
        const d = generate({ ...sp, key: 0 } as DrillSpec);
        // every reading of the group against any 7th chord (a rootless A on ii reads as the close IVmaj7 too; a filled
        // octave holds no root): the step names the type, the reading under some chord must give it
        for (const g of groups(d, h)) for (const c of new Set([...classesWithAlt(g.ps), ...anyRootClasses(g.ps), 'any'])) out.set(c, (out.get(c) ?? 0) + 1);
      }
      return out;
    };
    const share = (m: Map<string, number>, c: string) => (m.get(c) ?? 0) / (m.get('any') ?? 1);
    expect(share(typeOf('k-sharm-65', 'L'), 'tenth')).toBeGreaterThanOrEqual(0.6);
    expect(share(typeOf('k-sharm-66', 'L'), 'shell')).toBeGreaterThanOrEqual(0.9);
    expect(share(typeOf('voicings-18', 'L'), 'rootless')).toBeGreaterThanOrEqual(0.9);
    expect(share(typeOf('k-sharm-67', 'R'), 'quartal') + share(typeOf('k-sharm-67', 'R'), 'six-nine')).toBeGreaterThanOrEqual(0.9);
    expect(share(typeOf('k-cadlib-42', 'B'), 'drop2')).toBeGreaterThanOrEqual(0.6);
    expect(share(typeOf('k-sharm-68', 'R'), 'filled-octave')).toBeGreaterThanOrEqual(0.9);
    expect(share(typeOf('k-sharm-69', 'B'), 'locked')).toBeGreaterThanOrEqual(0.6);
  });
});

// ───────────────────────────── v0.2 §14: LF8, the prerequisite sweep and the generated NEEDS table ─────────────────────────────
// Every feature a Comping or Solo item uses (§14.1), read against the chord symbol of each chord group (Drill.chords):
// the voicing class, the chord quality, the extensions (vertical groups of 3+ notes), the comp rhythm. Each must be taught
// by a Harmony step (build / connect) at a lower level, or at the same level and rated below. NEEDS names the first such
// step per feature (and, for a Solo LH pattern, its LH-alone step: LF1's role); the generated file must be current.
/** The quality the group sounds (§14.1): the symbol's 7th played → '7th'; a 6th chord's 6th played → '6th'; its 3rd → 'triad'. */
const QUAL = (ps: number[], root: number, iv: number[]): string | undefined => {
  const has = new Set(ps.map((p) => (((p - root) % 12) + 12) % 12));
  const sev = iv.find((x) => x === 10 || x === 11);
  if (sev !== undefined && has.has(sev)) return '7th';
  if (sev === undefined && iv.includes(9) && has.has(9)) return '6th';
  return has.has(4) || has.has(3) ? 'triad' : undefined;
};
function extsOf(ps: number[], root: number, iv: number[]): string[] {
  const has = (x: number) => iv.includes(x);
  const third = has(4) ? 4 : has(3) ? 3 : undefined;
  const fifth = has(7) ? 7 : has(6) ? 6 : has(8) ? 8 : 7;
  const sev = has(10) ? 10 : has(11) ? 11 : has(9) && !has(2) ? 9 : undefined;
  const tones = new Set([0, fifth, ...(third !== undefined ? [third] : [5]), ...(sev !== undefined ? [sev] : [])]);
  const out = new Set<string>();
  for (const p of ps) {
    const x = (((p - root) % 12) + 12) % 12;
    if (tones.has(x)) continue;
    const name = x === 1 ? 'b9' : x === 2 ? '9' : x === 3 && third === 4 ? '#9' : x === 5 ? '11' : x === 6 && fifth === 7 ? '#11' : x === 8 && fifth === 7 ? 'b13' : x === 9 && sev !== 9 ? '13' : undefined;
    if (name) out.add(name);
  }
  return [...out];
}
/** The §14.1 features of one item; `min` = how often a feature must sound to count (a user: 2 or a quarter; a teacher: 1). */
function featuresOf(d: Drill, teach: boolean): Set<string> {
  const out = new Set<string>();
  const harm = d.chords;
  if (!harm?.length) return out;
  const at = (b: number) => harmonyAt(harm, b);
  for (const h of ['L', 'R', 'B'] as const) {
    const gs = groups(d, h).filter((g) => g.ps.length >= 2 && at(g.beat));
    const count = new Map<string, number>();
    const add = (f: string) => count.set(f, (count.get(f) ?? 0) + 1);
    for (const g of gs) {
      const c = at(g.beat)!;
      const v = CLASS[classifyVoicing(g.ps, vchord(c.root, c.iv)).type];
      if (v) add(`voicing:${v}`);
      if (h === 'B') {
        const q = QUAL(g.ps, c.root, c.iv);
        if (q) add(`quality:${q}`);
        if (g.ps.length >= 3) for (const e of extsOf(g.ps, c.root, c.iv)) add(`ext:${e}`);
      }
    }
    for (const [f, k] of count) if (teach ? k >= 1 : k >= 2 && (k >= 3 || k / Math.max(1, gs.length) >= 0.25)) out.add(f);
  }
  // the comp rhythm: chords (2+ notes) struck off the beat, two or more times
  const off = groups(d, 'B').filter((g) => g.ps.length >= 2 && Math.abs(g.beat - Math.round(g.beat)) > 1e-6).length;
  if (off >= (teach ? 1 : 2)) out.add('rhythm:comp');
  return out;
}
/** LF8 known exceptions: step → reason. Only shrinks. Found once every chord group carried its symbol (v0.2 build, after
 *  §14.3 was measured): each is a feature used before Harmony writes it, for the owner to decide (an earlier Harmony
 *  step, or a content restriction at that level). */
const SIXTH = '[owner] the major 6th chord (tonic colour) sounds at L2 before Harmony writes a 6th chord (k-vl-3, L2, rated after it)';
const LF8_ALLOW: Record<string, string> = {
  'k-lh-2': '[owner] one chord, six places (L1, 820): 7th chords, the 3-note shell, the 9th and 13th before k-sharm-65 (L1, 850) and voicings-18 (L2)',
  'k-lh-3': '[owner] the 9th under the thumb (bpShell thumb9, PSJP-B) at L1 before Harmony writes a 9th (voicings-18, L2)',
  'k-lh-5': SIXTH,
  'k-lh-6': '[owner] a ♯11 in the 1-7-10 grip at L2 before Harmony writes it (k-sharm-67, L3)',
  'k-pop-3': '[owner] the 11 (sus / add 4) at L3 rated before k-reharm-1 (L3, 1120)',
  'k-brazil-2': SIXTH,
  'k-brazil-3': SIXTH,
  'k-brazil-4': `${SIXTH}; the ♭9 at L2 before k-reharm-1 (L3)`,
  'k-brazil-5': '[owner] the ♭9 at L3 rated before k-reharm-1 (L3, 1120)',
  'k-brazil-6': '[owner] the ♭9 and ♯11 at L3 rated before k-reharm-1 and k-sharm-67 (L3)',
  'k-gospel-5': '[owner] quartal at L3 rated before k-sharm-67 (L3, 1130)',
};

function needsTable(): { needs: Record<string, { feature: string; step: string }[]>; fails: Record<string, string[]> } {
  const taught = new Map<string, Step[]>();
  for (const s of STEPS) {
    if (!HARMONY.has(s.sub)) continue;
    const fs = new Set<string>();
    for (const sp of s.level.specs) {
      const d = item(sp);
      if (d) for (const f of featuresOf(d, true)) fs.add(f);
    }
    for (const f of fs) taught.set(f, [...(taught.get(f) ?? []), s]);
  }
  for (const v of taught.values()) v.sort((a, b) => a.tier - b.tier || a.rating - b.rating || a.id.localeCompare(b.id));
  // the LH-alone steps by role (LF1), for the Solo patterns
  const alone = new Map<string, Step[]>();
  for (const s of STEPS)
    for (const sp of s.level.specs) {
      if (!isAlone(sp)) continue;
      const d = item(sp);
      if (d) for (const r of lhRoles(d)) if (!r.startsWith('chord×') && !r.endsWith('×none')) alone.set(r, [...(alone.get(r) ?? []), s]);
    }
  for (const v of alone.values()) v.sort((a, b) => a.tier - b.tier || a.rating - b.rating || a.id.localeCompare(b.id));
  const needs: Record<string, { feature: string; step: string }[]> = {};
  const fails: Record<string, string[]> = {};
  const earlier = (a: Step, s: Step) => a.tier < s.tier || (a.tier === s.tier && a.rating < s.rating);
  for (const s of STEPS) {
    if (!(SOLO.has(s.sub) || COMPING.has(s.sub)) || SKIP.has(s.sub)) continue;
    const fs = new Set<string>();
    const roles = new Set<string>();
    for (const sp of s.level.specs) {
      const d = item(sp);
      if (!d) continue;
      for (const f of featuresOf(d, false)) fs.add(f);
      if (SOLO.has(s.sub) && isTogether(sp, d)) for (const r of lhRoles(d)) if (!r.startsWith('chord×') && !r.endsWith('×none')) roles.add(r);
    }
    const row: { feature: string; step: string }[] = [];
    for (const f of [...fs].sort()) {
      const first = (taught.get(f) ?? []).find((a) => earlier(a, s));
      if (first) row.push({ feature: f, step: first.id });
      else (fails[s.id] ??= []).push(process.env.LF8_DEBUG ? `${f}@${s.tier}/${s.rating}<-${(taught.get(f) ?? []).slice(0, 2).map((a) => `${a.id}@${a.tier}/${a.rating}`).join('|')}` : f);
    }
    for (const r of [...roles].sort()) {
      const first = (alone.get(r) ?? []).find((a) => a.id !== s.id && (earlier(a, s) || (a.tier <= s.tier && a.rating <= s.rating)));
      if (first) row.push({ feature: `pattern:${r}`, step: first.id });
    }
    if (row.length) needs[s.id] = row;
  }
  return { needs, fails };
}

describe('SPEC-LH-FOUNDATIONS v0.2 §14 prerequisites', () => {
  it('chord symbols: every chord group of a Harmony, Comping or Solo item carries one (Drill.chords)', () => {
    let named = 0, total = 0;
    for (const s of STEPS) {
      if (!(HARMONY.has(s.sub) || SOLO.has(s.sub) || COMPING.has(s.sub))) continue;
      for (const sp of s.level.specs) {
        const d = item(sp);
        if (!d) continue;
        const c = harmonyCoverage(d);
        named += c.named;
        total += c.groups;
      }
    }
    // was 23 % of chord sets (§14.3); the rest are Harris borrowing passing groups and modal planing / pedal sonorities
    expect(named / total).toBeGreaterThanOrEqual(0.95);
  }, 600_000);

  it('LF8: every feature a Comping / Solo step uses is taught in Harmony first, and NEEDS (needs.gen.ts) is current', () => {
    const { needs, fails } = needsTable();
    const body = Object.keys(needs).sort().map((k) => `  ${JSON.stringify(k)}: [${needs[k].map((x) => `{ feature: ${JSON.stringify(x.feature)}, step: ${JSON.stringify(x.step)} }`).join(', ')}],`).join('\n');
    const file = 'src/engine/needs.gen.ts';
    const src = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (process.env.GEN_NEEDS) writeFileSync(file, src.replace(/(\/\/ <generated>)[\s\S]*?(\r?\n\s*\/\/ <\/generated>)/, `$1\n${body}$2`));
    else expect(src.includes(body), 'needs.gen.ts is stale: run GEN_NEEDS=1 npx vitest run tests/lhFoundations.test.ts').toBe(true);
    const unexpected = Object.keys(fails).filter((k) => !LF8_ALLOW[k]);
    const stale = Object.keys(LF8_ALLOW).filter((k) => !fails[k]);
    expect(unexpected.map((k) => `${k}: ${fails[k].join(', ')}`)).toEqual([]);
    expect(stale).toEqual([]);
  }, 900_000);
});

/** SPEC-LH-FOUNDATIONS v0.2 §12.5 A: the rung steps, by pattern, in rung order (Q5 compressed: later patterns R2 only). */
const RUNGS: [pattern: string, steps: string[]][] = [
  ['bass in 2', ['k-tex-28', 'k-tex-29', 'k-tex-30']],
  ['two-note shells', ['k-tex-31', 'k-tex-32', 'k-tex-33']],
  ['bass shells', ['k-tex-34', 'k-tex-35', 'k-tex-36']],
  ['shells in comp rhythms', ['k-comp-11']],
  ['shell stride', ['k-tex-37']],
  ['rootless comp rhythms', ['k-comp-12']],
  ['stride', ['accomp-19']],
  ['stride tenths', ['accomp-20']],
  ['bass with the blocks', ['k-tex-38', 'k-tex-39', 'k-tex-40']],
  ['bass in 2 under the head', ['k-tex-41', 'k-tex-42', 'k-tex-43']],
  ['locked hands', ['k-tex-44']],
  ['So What', ['k-tex-45']],
  ['shared hands', ['k-tex-46']],
  ['drop 2 (Q2)', ['k-tex-26', 'k-tex-55']],
  ['drop 3 (Q2)', ['k-tex-27', 'k-tex-56']],
];
const mod12 = (n: number) => ((n % 12) + 12) % 12;
const LF7C_HASH = 1846713655;
/** How LF7 reads a rung from the notes (§12.7), never from a tag: 1 / 2 / 3, or null. */
function rungRead(d: Drill, src: Drill): 1 | 2 | 3 | null {
  const r = d.notes.filter((n) => n.hand === 'R');
  if (!r.length) return null;
  // the chord's tones and the tensions it carries in context (the voicing engine's table: owner 2026-12-18, the RH
  // completes the LH voicing with a 9th / 13th where the LH holds the guide tones)
  const tones = (b: number) => {
    const c = harmonyAt(src.chords, b);
    if (!c) return [];
    const nx = (src.chords ?? []).find((x) => x.beat > c.beat + 1e-6);
    return [...c.iv.map((x) => mod12(c.root + x)), ...allowedPcs(vchord(c.root, c.iv), nx ? { next: vchord(nx.root, nx.iv) } : {})];
  };
  const byOnset = groups(d, 'R');
  const allTones = r.every((n) => tones(n.beat).includes(mod12(n.pitch)));
  if (!allTones) return null;
  if (byOnset.every((g) => g.ps.length === 1)) {
    // one note a chord, held or struck again (on 1 and 3): R1; a line that moves inside a chord: R3
    const one = (src.chords ?? []).every((c) => new Set(r.filter((n) => n.beat >= c.beat - 1e-6 && n.beat < c.beat + c.beats - 1e-6).map((n) => n.pitch)).size <= 1);
    return one ? 1 : 3;
  }
  return byOnset.every((g) => g.ps.length >= 1 && g.ps.length <= 3) ? 2 : null;
}

describe('SPEC-LH-FOUNDATIONS v0.2 §12 the right-hand ladder', () => {
  const byId = new Map(CAT.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
  const stepOf = (id: string) => STEPS.find((s) => s.id === id)!;

  it('LF7 ladder: each pattern climbs its rungs in order (tier, then rating), every item reads as its rung', () => {
    for (const [pattern, ids] of RUNGS) {
      const steps = ids.map(stepOf);
      steps.forEach((s, i) => expect(s, `${pattern}: ${ids[i]}`).toBeTruthy());
      for (let i = 1; i < steps.length; i++) expect(before(steps[i - 1], steps[i]), `${pattern}: ${ids[i - 1]} before ${ids[i]}`).toBe(true);
      for (const s of steps)
        for (const sp of s.level.specs) {
          if (sp.part === 'L') continue; // an R0 step (the LH alone): LF6
          const d = generate({ ...sp, key: 0 } as DrillSpec);
          const want = sp.part === 'L+top' ? 3 : sp.rung!;
          expect(want, s.id).toBeTruthy();
          if (sp.part === 'L+top') continue; // the head's own line (R3 for Chord melody): LF6b below
          const src = generate({ ...sp, rung: undefined, rungOp: undefined, key: 0 } as DrillSpec);
          expect(rungRead(d, src), `${s.id} ${d.itemId}`).toBe(want);
          // the LH is the source's, untouched; a block-chord source (hm-) keeps its LH's onsets, lengths and pitch classes, the
          // upper voice and the bass each set in the octave nearest the one before, the bass's pitch class not repeated
          const lh = (x: Drill) => x.notes.filter((n) => n.hand === 'L').map((n) => `${n.beat}:${n.pitch}:${n.dur}`).sort();
          if (!sp.kind.startsWith('hm-')) expect(lh(d), `${s.id} ${d.itemId}`).toEqual(lh(src));
          else {
            const pcs = (x: Drill) => [...new Set(x.notes.filter((n) => n.hand === 'L').map((n) => `${n.beat}:${mod12(n.pitch)}:${n.dur}`))].sort();
            expect(pcs(d), `${s.id} ${d.itemId}`).toEqual(pcs(src));
          }
          expect(d.itemId.includes(':r' + sp.rung), d.itemId).toBe(true);
        }
    }
  }, 300_000);

  it('LF6b the melody line over the LH (L+top): the LH and the RH top note at each onset, a new id', () => {
    for (const id of ['k-tex-40', 'k-tex-43'])
      for (const sp of byId.get(id)!.specs) {
        const d = generate({ ...sp, key: 2 } as DrillSpec);
        const src = generate({ ...sp, part: undefined, key: 2 } as DrillSpec);
        expect(d.itemId.endsWith(':pL+top'), d.itemId).toBe(true);
        const top = new Map<number, number>();
        for (const n of src.notes) if (n.hand === 'R') top.set(n.beat, Math.max(top.get(n.beat) ?? -1, n.pitch));
        expect(d.notes.filter((n) => n.hand === 'R').map((n) => `${n.beat}:${n.pitch}`).sort()).toEqual([...top].map(([b, p]) => `${b}:${p}`).sort());
        expect(d.notes.filter((n) => n.hand === 'L').length).toBe(src.notes.filter((n) => n.hand === 'L').length);
      }
  });

  it('LF7b every source a rung step names exposes its chord timeline (Drill.chords), one chord at a time', () => {
    for (const [, ids] of RUNGS)
      for (const id of ids)
        for (const sp of byId.get(id)!.specs) {
          if (sp.part === 'L') continue;
          const src = generate({ ...sp, rung: undefined, rungOp: undefined, part: undefined, key: 0 } as DrillSpec);
          expect(src.chords?.length, `${id} ${src.itemId}`).toBeGreaterThan(0);
          const c = src.chords!;
          for (let i = 1; i < c.length; i++) expect(c[i].beat, src.itemId).toBeGreaterThanOrEqual(c[i - 1].beat + c[i - 1].beats - 1e-6);
        }
  });

  it('LF7c the old RH writers keep their notes and ids (accomp-18, jazz-6, jazz-7 call the one voice-leading step)', () => {
    const sig = (d: Drill) => d.itemId + '|' + d.notes.filter((n) => n.hand === 'R').map((n) => `${n.beat}:${n.pitch}:${n.dur}`).join(',');
    const ids = ['accomp-18', 'jazz-6', 'jazz-7'];
    let h = 0;
    for (const id of ids) for (const sp of byId.get(id)!.specs) for (const s of sig(generate({ ...sp, key: 0 } as DrillSpec))) h = (h * 31 + s.charCodeAt(0)) >>> 0;
    // recorded on the commit before rhRung (12cddb44c): the same notes after genStrideMelody / genFormLine call nearestIn
    expect(h).toBe(LF7C_HASH);
  });

  it('LF7d an R1–R3 item never meets the RH-role condition (D11)', async () => {
    const { familyExercises } = await import('../src/engine/progressView');
    const ex = new Map<string, boolean>();
    for (const f of ['k-tex', 'k-comp', 'accomp']) for (const e of familyExercises(f)) ex.set(e.ex.id, !!e.ex.rh);
    for (const [, ids] of RUNGS) for (const id of ids) expect(ex.get(id), id).toBe(false);
    // the R4 steps keep it
    for (const id of ['k-tex-1', 'k-tex-2', 'accomp-18']) expect(ex.get(id), id).toBe(true);
  });
});

describe('SPEC-LH-FOUNDATIONS v0.2 §7 the Harmony prerequisite closes (owner 2026-12-18)', () => {
  const byId = new Map(CAT.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
  /** A clean take of one item of a step, in one key (an ItemState as the store keeps it). */
  const cleanOf = (stepId: string, key: number): Record<string, ItemState> => {
    const l = byId.get(stepId)!;
    const d = generate({ ...l.specs[0], key } as DrillSpec);
    return { [d.itemId]: { itemId: d.itemId, family: d.spec.family, cleanBpm: d.startBpm, takes: 1 } as unknown as ItemState };
  };
  const STEP = 'k-lh-3';

  it('the edges are the one gate\'s: musical, enforced like rows 1–3, one per Harmony prerequisite', () => {
    const es = edgesInto(`tech:${STEP}`).filter((e) => e.source === 'needs');
    expect(es.map((e) => e.from[0].node.replace(/^tech:/, '')).sort()).toEqual(harmonyNeedsOf(STEP).sort());
    for (const e of es) {
      expect(e.class).toBe('musical');
      expect(isRows13(e)).toBe(true);
    }
    // a Harmony step itself never closes by this rule
    expect(closedBy('cadences-1', {})).toBeNull();
  });

  it('closed until every Harmony prerequisite passes; the tap opens the first one not passed', () => {
    const need = needsOf(STEP).filter((s) => harmonyNeedsOf(STEP).includes(s));
    expect(need.length).toBeGreaterThan(0);
    const c0 = closedBy(STEP, {});
    expect(c0?.open).toBe(need[0]);
    expect(c0?.all).toEqual(need);
    expect(c0?.line.en.startsWith('Needs: ')).toBe(true);
    expect(c0?.line.he.startsWith('צריך קודם: ')).toBe(true);
    // one passed: the tap moves to the next
    if (need.length > 1) expect(closedBy(STEP, cleanOf(need[0], 0))?.open).toBe(need[1]);
    // all passed (one clean take each, any key): open
    const all = Object.assign({}, ...need.map((s, i) => cleanOf(s, [0, 7, 5][i % 3])));
    expect(closedBy(STEP, all)).toBeNull();
  });

  it('an earlier clean take of the Harmony step opens it at once (no hold-back, any key)', () => {
    for (const id of ['k-comp-17', 'k-comp-18', 'k-lh-3']) {
      const need = harmonyNeedsOf(id);
      const items = Object.assign({}, ...need.map((s) => cleanOf(s, 10)));
      expect(closedBy(id, items), id).toBeNull();
    }
  });

  it('every Comping / Solo step with a Harmony prerequisite is closed on a fresh account, and only those', () => {
    for (const s of STEPS) {
      const c = closedBy(s.id, {});
      if (harmonyNeedsOf(s.id).length) expect(c?.open, s.id).toBeTruthy();
      else expect(c, s.id).toBeNull();
      if (c) expect(HARMONY.has(STEP_SUB[c.open] ?? ''), `${s.id} → ${c.open}`).toBe(true);
    }
  }, 300_000);

  it('the brief finds the step of a played item (stepOfItem), so its Needs line shows', async () => {
    const { stepOfItem } = await import('../src/engine/needs');
    for (const id of LF2_BUILT) {
      const sp = byId.get(id)!.specs[0];
      expect(stepOfItem(generate({ ...sp, key: 0 } as DrillSpec).spec), id).toBeTruthy();
    }
  });

  it('harmonyStepFor: one lookup for a step or a voicing type (the Harmony crediting branch reads it)', () => {
    expect(harmonyStepFor('shell-13')).toBe('k-sharm-71');
    expect(harmonyStepFor('shell2')).toBe('k-sharm-71');
    expect(harmonyStepFor('voicing:shell2')).toBe('k-sharm-71');
    expect(harmonyStepFor(STEP)).toBe(closedBy(STEP, {})!.open);
    expect(harmonyStepFor('cadences-1')).toBeUndefined();
  });
});

describe('SPEC-LH-FOUNDATIONS Q2 (owner 2026-12-18): drop 2 / drop 3 under the melody, split as the sources teach', () => {
  const byId = new Map(CAT.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
  it('k-harm-4…7: the LH holds the bass and the dropped voice, the RH the upper voices and the melody, within an octave', () => {
    for (const id of ['k-harm-4', 'k-harm-5', 'k-harm-6', 'k-harm-7'])
      for (const sp of byId.get(id)!.specs.slice(0, 3))
        for (const key of [0, 7]) {
          const d = generate({ ...sp, key } as DrillSpec);
          const byChord = new Map<number, { L: number[]; R: number[] }>();
          for (const n of d.notes) {
            const g = byChord.get(n.chordId ?? -1) ?? { L: [], R: [] };
            g[n.hand === 'L' ? 'L' : 'R'].push(n.pitch);
            byChord.set(n.chordId ?? -1, g);
          }
          let split = 0;
          for (const [, g] of byChord) {
            if (g.L.length === 2) split++;
            expect(Math.max(...g.L), d.itemId).toBeLessThan(Math.min(...g.R));
            expect(Math.max(...g.R) - Math.min(...g.R), d.itemId).toBeLessThanOrEqual(12);
          }
          expect(split, d.itemId).toBeGreaterThan(0);
          // the id is the one it always had (no rung, no part)
          expect(d.itemId, id).toBe(itemIdOf({ ...sp, key } as DrillSpec));
        }
  });
});

describe('SPEC-LH-FOUNDATIONS Q8 / Q9 (owner 2026-12-18): the instruction fades by level; keys from the staff first', () => {
  const byId = new Map(CAT.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
  it('Q8: exact to L4 (Comping) / L5 (Solo), the family to L6 / L7, free above; Harmony steps have none', async () => {
    const { instructionMode, INSTRUCTION_FADE } = await import('../src/engine/drills/typeInstruction');
    for (const s of STEPS) {
      const m = instructionMode(s.id);
      const f = COMPING.has(s.sub) ? INSTRUCTION_FADE.comping : SOLO.has(s.sub) ? INSTRUCTION_FADE.solo : null;
      if (!f) expect(m, s.id).toBeNull();
      else expect(m, s.id).toBe(s.tier <= f.exactTo ? 'exact' : s.tier <= f.familyTo ? 'family' : 'free');
    }
  });

  it('Q8 data: the form of each chord (A / B) of a rootless from-symbols item', async () => {
    const { chordFormsOf } = await import('../src/engine/drills/typeInstruction');
    const sp = byId.get('k-comp-17')!.specs[0];
    const forms = chordFormsOf(generate({ ...sp, key: 0 } as DrillSpec));
    expect(forms.length).toBeGreaterThan(4);
    expect(new Set(forms.map((f) => f.form))).toEqual(new Set(['A', 'B']));
    expect(forms.every((f) => f.type === 'rootless')).toBe(true);
  });

  it('Q9: a keyed offer waits for the Harmony shape clean in that key, every key once the item is clean in 3', async () => {
    const { edgeMet } = await import('../src/engine/offer/graph');
    const e = edgesInto('tech:k-lh-3').find((x) => x.source === 'needs')!;
    const src = e.from[0].node;
    const learner = (cleanSrc: number[], cleanTarget: number) => ({
      ticked: new Set<string>(), memo: new Map<string, boolean>(),
      cleanTake: (n: string) => n === src && cleanSrc.length > 0,
      cleanIn: (n: string, k: number) => n === src && cleanSrc.includes(k),
      cleanKeys: (n: string) => (n === e.to ? cleanTarget : cleanSrc.length),
    });
    expect(edgeMet(e, learner([0], 0), 0)).toBe(true);
    expect(edgeMet(e, learner([0], 0), 7)).toBe(false);
    expect(edgeMet(e, learner([0], 3), 7)).toBe(true);
    // not keyed (a browse surface, a whole-level offer): any clean take opens it
    expect(edgeMet(e, learner([0], 0))).toBe(true);
    expect(edgeMet(e, learner([], 0))).toBe(false);
  });
});
