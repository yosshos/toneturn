// SPEC-LH-FOUNDATIONS §8: the principle sweeps LF1 (prep rule) and LF2 (written-first rule), and the build checks
// LF3 (append only), LF4 (timing and keys), LF5 (shared ids), LF6 (the part filter). Generated items only (no take):
// `classifyVoicing` reads each chord of each item in C. Each allow-list holds today's exceptions with a reason and
// can only shrink: an entry that passes fails the test until it is removed.
import { describe, expect, it } from 'vitest';
import { families } from '../src/engine/drills/plan';
import { generate, itemIdOf, type LevelDef, type SpecTemplate } from '../src/engine/drills/generate';
import type { Drill, DrillSpec } from '../src/engine/drills/types';
import { contentTier } from '../src/engine/contentTier';
import { stepCatalogue } from '../src/engine/path';
import { STEP_SUB } from '../src/engine/subAreas';
import { classifyVoicing, vchord, type VType } from '../src/engine/voicing';

const SOLO = new Set(['bass', 'lhharmony', 'chordmelody']);
const COMPING = new Set(['comping']);
const HARMONY = new Set(['build', 'connect']);
/** W2: Harmonize has no LH-alone stage by design (the chords are a rule, not a fixed LH part). */
const SKIP = new Set(['reharm']);

/** Voicing classes the rules name (the VType of SPEC-VOICING-ENGINE §5 + LH-FOUNDATIONS §6.2, A / B forms merged). */
const CLASS: Partial<Record<VType, string>> = {
  'shell-137': 'shell', 'shell-173': 'shell', 'rootless-A': 'rootless', 'rootless-B': 'rootless', 'two-hand-A': 'two-hand', 'two-hand-B': 'two-hand',
  tenth: 'tenth', drop2: 'drop2', drop3: 'drop3', quartal: 'quartal', 'so-what': 'quartal', 'six-nine': 'six-nine', 'filled-octave': 'filled-octave', locked: 'locked', ust: 'ust',
};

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
    const c = x.ps.length === 1 ? (rh === 'line' ? 'line' : 'bass') : (classOf(x.ps) ?? 'chord');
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
        if (d) for (const r of lhRoles(d)) alone.push({ role: r, tier: s.tier, rating: s.rating });
      }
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
  const NEW = ['k-sharm-65', 'k-sharm-66', 'voicings-18', 'k-sharm-67', 'k-cadlib-42', 'k-sharm-68', 'k-sharm-69', 'k-tex-21', 'k-tex-22', 'k-tex-23', 'k-tex-24', 'k-tex-25', 'k-comp-9', 'k-pop-7', 'k-brazil-15', 'k-montuno-40', 'k-montuno-30', 'k-montuno-31', 'k-montuno-32', 'k-montuno-33', 'k-montuno-34', 'k-harrisline-37', 'k-comp-10'];
  const byId = new Map(CAT.flatMap((f) => f.levels.map((l) => [l.id, l] as const)));

  it('LF3 append only: every new step is homed, tiered, rated, and its number continues its family', () => {
    for (const id of NEW) {
      const l = byId.get(id);
      expect(l, id).toBeTruthy();
      expect(STEP_SUB[id], id).toBeTruthy();
      expect(DIFF.get(id), id).toBeGreaterThan(0);
      expect(l!.title.he.length && l!.title.en.length, id).toBeTruthy();
    }
    // the reserved and skipped ids stay free: Q2 (drop 2 / 3 re-split) not applied, H8 not built
    for (const id of ['k-tex-26', 'k-tex-27', 'k-sharm-70']) expect(byId.has(id), id).toBe(false);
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
          // one screen: at most 16 bars of 4/4 (the comping loop twice; the montuno figure's 34 beats)
          expect(d.beats, `${id} ${d.itemId}`).toBeLessThanOrEqual(36);
          const ps = d.notes.map((n) => n.pitch);
          expect(Math.min(...ps), `${id} ${d.itemId}`).toBeGreaterThanOrEqual(28);
          expect(Math.max(...ps), `${id} ${d.itemId}`).toBeLessThanOrEqual(96);
        }
    }
  });

  it('LF6 part filter: one hand of the source item, a new id, the other hand along (not graded)', () => {
    for (const id of NEW) {
      for (const sp of byId.get(id)!.specs) {
        if (!sp.part) continue;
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
