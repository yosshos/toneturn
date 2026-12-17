// VARIATION-AUDIT P1 (2026-12-17): ONE ranker for every variation choice (src/engine/variation/rank.ts): the Drills
// selector, the chart player's harmonic step, the learned piece's variants. Variety x weakness x open level; the
// unknown-success prior; the offer gate on the variation item; no ranking of variation candidates anywhere else.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { drawBest, NO_EVIDENCE, rankAxes, successPrior } from '../src/engine/variation/rank';
import { openSteps, pickStep, stepEvidence, variantSeed } from '../src/engine/harmony/variant';
import { generate } from '../src/engine/drills/generate';
import { LICK_STEPS, pickVariation, varyMark, type VaryCtx } from '../src/engine/drills/variation';
import type { Drill, DrillSpec } from '../src/engine/drills/types';

const id = (s: string) => s;

describe('rankAxes: the order', () => {
  it('the least used and weakest first (use over the most used, plus the measured share)', () => {
    const r = rankAxes(['a', 'b', 'c'], { use: { a: 4, b: 1, c: 4 }, weak: { a: 0.9, b: 0.9, c: 0.2 } }, { axisOf: id });
    expect(r.map((x) => x.c)).toEqual(['b', 'c', 'a']);
  });
  it('no evidence at all: the input order (the least-used order of before)', () => {
    expect(rankAxes(['a', 'b', 'c'], {}, { axisOf: id }).map((x) => x.c)).toEqual(['a', 'b', 'c']);
  });
  it('an unmeasured axis takes the learner\'s MEAN measured share, not 0 (the audit\'s odd case)', () => {
    expect(successPrior({ a: 0.2, b: 0.8 })).toBeCloseTo(0.5);
    expect(successPrior({})).toBe(NO_EVIDENCE);
    // a is clearly weak and lightly used, b is strong and the most used, c was never tried:
    // before, c (unknown = 0 = "the weakest") always led; now a (0.2 + 0.05 < the mean 0.5) comes first
    const ev = { use: { a: 1, b: 20 }, weak: { a: 0.05, b: 0.95 } };
    expect(rankAxes(['a', 'b', 'c'], ev, { axisOf: id }).map((x) => x.c)).toEqual(['a', 'c', 'b']);
    // untried and not worse than a measured-strong axis: it still leads (use term 0)
    expect(rankAxes(['b', 'c'], ev, { axisOf: id })[0].c).toBe('c');
  });
  it('a closed candidate is never ranked; the avoided mark is dropped (or last)', () => {
    expect(rankAxes(['a', 'b', 'c'], {}, { axisOf: id, open: (c) => c !== 'a' }).map((x) => x.c)).toEqual(['b', 'c']);
    expect(rankAxes(['a', 'b'], {}, { axisOf: id, markOf: id, avoid: ['a'] }).map((x) => x.c)).toEqual(['b']);
    expect(rankAxes(['a', 'b'], {}, { axisOf: id, markOf: id, avoid: ['a'], avoidMode: 'last' }).map((x) => x.c)).toEqual(['b', 'a']);
  });
  it('a `first` group leads whatever the score', () => {
    expect(rankAxes(['a', 'b'], { use: { a: 0, b: 9 } }, { axisOf: id, first: (c) => c === 'b' })[0].c).toBe('b');
  });
  it('weakest first (the learned piece): the share leads, the use after it', () => {
    const ev = { use: { a: 9, b: 0 }, weak: { a: 0.1, b: 0.6 } };
    expect(rankAxes(['b', 'a'], ev, { axisOf: id }).map((x) => x.c)).toEqual(['b', 'a']);
    expect(rankAxes(['b', 'a'], ev, { axisOf: id, weakFirst: true }).map((x) => x.c)).toEqual(['a', 'b']);
  });
  it('the draw among the tied best is the hash (axis, then one of its candidates)', () => {
    const r = rankAxes(['a1', 'a2', 'b1'], {}, { axisOf: (c) => c[0] });
    const seen = new Set<string>();
    for (let h = 0; h < 4096; h += 17) seen.add(drawBest(r, h * 4099)!);
    expect(seen).toEqual(new Set(['a1', 'a2', 'b1']));
    expect(drawBest([], 3)).toBeNull();
  });
});

describe('pickStep (chart player): variety x weakness, the lead share kept', () => {
  const open = openSteps({ area: 'comp', level: 7 });
  const seeds = Array.from({ length: 300 }, (_, t) => variantSeed('autumn', 's1', t));
  it('never the last take\'s step while another is open', () => {
    for (const prev of open) for (const s of seeds) expect(pickStep(open, s, { prev })).not.toBe(prev);
  });
  it('the least used and weakest lower step leads the rotation', () => {
    const log = [
      ...Array.from({ length: 6 }, () => ({ step: 'V1', clean: true })),
      ...Array.from({ length: 6 }, () => ({ step: 'V2', clean: true })),
      ...Array.from({ length: 6 }, () => ({ step: 'V3', clean: true })),
      { step: 'V4', clean: false }, { step: 'V0', clean: true },
    ];
    const ev = stepEvidence(log);
    expect(ev.prev).toBe('V0');
    const lower = seeds.map((s) => pickStep(open, s, ev)).filter((x) => x !== open[open.length - 1]);
    expect(new Set(lower)).toEqual(new Set(['V4']));
  });
  it('with no evidence it is the plain rotation of before (the newest about 1 in 3, all steps met)', () => {
    const picks = seeds.map((s) => pickStep(open, s));
    expect(picks.filter((x) => x === open[open.length - 1]).length / picks.length).toBeGreaterThan(0.25);
    expect(new Set(picks).size).toBe(open.length);
  });
  it('stepEvidence: use, clean share per step, the last step; takes without a step are ignored', () => {
    const ev = stepEvidence([{ clean: true }, { step: 'V1', clean: true }, { step: 'V1', clean: false }, { step: 'V2', clean: true }]);
    expect(ev.use).toEqual({ V1: 2, V2: 1 });
    expect(ev.weak).toEqual({ V1: 0.5, V2: 1 });
    expect(ev.prev).toBe('V2');
  });
});

describe('pickVariation: the variation item goes through the offer gate, not only its base', () => {
  const gen = (s: Partial<DrillSpec>): Drill => generate({ key: 8, tempo: 60, ...s } as DrillSpec);
  const thirds = gen({ family: 'k-sharm', kind: 'hl-3b', hands: 'R', option: 0 } as Partial<DrillSpec>);
  const take = { kind: 'main' as const, stage: null, stageInfo: { kind: 'speed' as const } };
  const ctx: VaryCtx = { itemId: thirds.itemId, hist: ['straight', 'straight'], had: { expr: 1, lick: 1 }, seed: 1, expr: [{ axis: 'loud', value: 'p' }, { axis: 'artic', value: 'staccato' }], lick: LICK_STEPS['3'].main![0], take, acquired: true };
  it('a pick the gate does not offer is dropped and the next candidate is drawn; none offered: straight', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      const v = pickVariation({ ...ctx, seed });
      if (v) seen.add(v.kind === 'lick' ? 'lick' : 'x');
    }
    expect(seen.has('lick')).toBe(true);
    for (let seed = 0; seed < 60; seed++) {
      const v = pickVariation({ ...ctx, seed, offered: (c) => c.kind !== 'lick' });
      if (v) expect(v.kind).not.toBe('lick');
    }
    for (let seed = 0; seed < 60; seed++) expect(pickVariation({ ...ctx, seed, offered: () => false })).toBeNull();
    // offered everywhere = unchanged
    for (let seed = 0; seed < 30; seed++) expect(pickVariation({ ...ctx, seed, offered: () => true }) && varyMark(pickVariation({ ...ctx, seed, offered: () => true })!)).toEqual(pickVariation({ ...ctx, seed }) && varyMark(pickVariation({ ...ctx, seed })!));
  });
});

describe('sweep: no ranking of variation candidates outside rankAxes', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : /\.tsx?$/.test(n) ? [join(d, n)] : []));
  const files = walk('src').map((f) => f.replace(/\\/g, '/'));
  const src = (f: string) => readFileSync(f, 'utf8');
  // Allowlist (each reads the evidence or picks something that is NOT the next variation candidate):
  //  - variationAxes.ts: defines axisUse / axisWeak (the evidence)
  //  - drills/coach.ts: feeds the evidence to pickVariation; pickStepDown (which axis comes OFF a failing combination)
  //  - piece/pieceVariants.ts: feeds the evidence to rankAxes
  //  - variation/rank.ts: the ranker itself
  const EVIDENCE_USERS = ['src/engine/drills/variationAxes.ts', 'src/engine/drills/coach.ts', 'src/engine/piece/pieceVariants.ts'];
  it('axisUse / axisWeak are read only by the allowlist', () => {
    const users = files.filter((f) => /\b(axisUse|axisWeak)\(/.test(src(f)));
    expect(users.filter((f) => !EVIDENCE_USERS.includes(f))).toEqual([]);
  });
  it('the three selectors rank through rankAxes, none keeps a score formula of its own', () => {
    for (const f of ['src/engine/drills/variation.ts', 'src/engine/piece/pieceVariants.ts', 'src/engine/harmony/variant.ts']) expect(src(f), f).toMatch(/variation\/rank/);
    expect(src('src/engine/drills/variation.ts')).not.toMatch(/function axisScore/);
    expect(files.filter((f) => /function axisScore\b/.test(src(f)))).toEqual([]);
    // a selector's own `ctx.use?.[` / `.weak?.[` arithmetic lives in rank.ts only
    expect(files.filter((f) => f !== 'src/engine/variation/rank.ts' && /\b(use|weak)\?\.\[[a-z]+\]\)? ?\/ ?top/.test(src(f)))).toEqual([]);
  });
  it('the chart player picks its step through pickStep with the tune\'s evidence', () => {
    expect(src('src/ui/ChartTake.tsx')).toMatch(/pickStep\(.*stepEvidence\(/);
  });
});
