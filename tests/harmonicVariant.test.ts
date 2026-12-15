// SPEC-CHART-PLAYER T4: the HarmonicVariant ladder. Every standard and folk-tune chart × every step × 12 keys parses,
// keeps its bars, leaves the bars outside `changed` as the base, never loses chords; V1 changes no root and no quality
// class; Harris stages take no chord-scale device; the Coltrane group stays V0–V1; no device in a take that sounds the
// melody; the gate is min(stage, learner) and improvisation stage charts are never rewritten.
import { describe, expect, it } from 'vitest';
import { parseChart, type ParsedChart } from '../src/engine/charts';
import { qualityOf } from '../src/engine/rotation';
import { STANDARDS, chartText } from '../src/engine/standardsLib';
import { PD_TUNES, realTuneText } from '../src/content/realMusic';
import { chartHome, type Home } from '../src/engine/stdKey';
import { VARIANT_STEPS, openSteps, pickStep, variantLabel, variantSeed, variantText, materialCost, STEP_WEIGHT, type VariantStep } from '../src/engine/harmony/variant';
import { pieceFromChart } from '../src/engine/piece/fromChart';

const barsOf = (p: ParsedChart) => Array.from({ length: p.bars }, (_, b) => p.chords.filter((c) => c.bar === b));
const sig = (p: ParsedChart, b: number) => barsOf(p)[b].map((c) => `${c.root}:${c.iv.join(',')}:${c.at}:${c.beats}`).join(' ');

const charts: { id: string; text: string; home: Home; meter: number; group?: string }[] = [
  ...STANDARDS.map((s) => ({ id: `std:${s.id}`, text: chartText(s), home: s.home.minor ? { key: s.home.key, minor: true } : { key: s.home.key }, meter: s.meter, group: s.group })),
  ...PD_TUNES.map((t) => ({ id: `folk:${t.id}`, text: realTuneText(t), home: chartHome(realTuneText(t)), meter: t.style === 'waltz' ? 3 : 4 })),
].filter((c) => parseChart(c.text, c.meter).chords.length);

describe('the HarmonicVariant ladder (T4)', () => {
  it('every chart × every step × 12 keys: parses, same bars, base outside `changed`, no chord lost', () => {
    let changedTakes = 0;
    const famSeen = new Set<VariantStep>();
    for (const c of charts) {
      const base = parseChart(c.text, c.meter);
      for (const step of VARIANT_STEPS)
        for (const seed of [1, 2]) {
          const v = variantText(c.text, { kind: 'ladder', step, seed, ...(step === 'V7' ? { harris: true } : {}), group: c.group }, { home: c.home, meter: c.meter });
          const p = parseChart(v.text, c.meter);
          expect(p.errors, `${c.id} ${step}: ${p.errors.join(' ')}`).toEqual([]);
          expect(p.bars, `${c.id} ${step}`).toBe(base.bars);
          for (let b = 0; b < base.bars; b++) if (!v.tag.changed.includes(b)) expect(sig(p, b), `${c.id} ${step} bar ${b + 1}`).toBe(sig(base, b));
          expect(p.chords.length).toBeGreaterThanOrEqual(base.chords.length);
          expect(v.tag.step).toBe(step);
          if (v.tag.changed.length) changedTakes++;
          for (const f of v.tag.families ?? []) famSeen.add(f);
          expect((v.tag.families ?? []).every((f) => VARIANT_STEPS.indexOf(f) <= VARIANT_STEPS.indexOf(step))).toBe(true);
        }
      // the 12 keys: the piece transposes every variant cleanly
      for (let k = 0; k < 12; k += 1) {
        const step = VARIANT_STEPS[(k % 8) + 1];
        const key: Home = { key: (c.home.key + k) % 12, ...(c.home.minor ? { minor: true } : {}) };
        const pc = pieceFromChart({ kind: 'text', src: c.id, title: c.id, text: c.text, orig: c.home, meter: c.meter }, { key, variant: { kind: 'ladder', step, seed: k, harris: step === 'V7' }, part: 'comp', bpm: 120 });
        expect(pc.bars.length).toBe(base.bars);
        expect(parseChart(pc.chords!.map((x) => x.sym).join(' | ')).errors).toEqual([]);
      }
    }
    expect(changedTakes).toBeGreaterThan(charts.length * 3);
    for (const f of ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7'] as VariantStep[]) expect(famSeen.has(f), f).toBe(true);
  });
  it('V1 (extensions) changes no root and no quality class', () => {
    for (const c of charts) {
      const v = variantText(c.text, { kind: 'ladder', step: 'V1' }, { home: c.home, meter: c.meter });
      const a = parseChart(c.text, c.meter).chords;
      const b = parseChart(v.text, c.meter).chords;
      expect(b.length).toBe(a.length);
      b.forEach((x, i) => {
        expect(x.root, `${c.id} ${a[i].sym} → ${x.sym}`).toBe(a[i].root);
        expect(qualityOf(x.iv), `${c.id} ${a[i].sym} → ${x.sym}`).toBe(qualityOf(a[i].iv));
      });
    }
  });
  it('a Harris take holds only V7 material; the Coltrane group stays at V0–V1; a melody take keeps the written chords', () => {
    for (const c of charts.slice(0, 30)) {
      const h = variantText(c.text, { kind: 'ladder', step: 'V8', harris: true, seed: 3 }, { home: c.home, meter: c.meter });
      expect((h.tag.families ?? []).every((f) => f === 'V7'), c.id).toBe(true);
      const m = variantText(c.text, { kind: 'ladder', step: 'V6', melody: true }, { home: c.home, meter: c.meter });
      expect(m.text).toBe(c.text);
      expect(m.tag.changed).toEqual([]);
    }
    for (const c of charts.filter((x) => x.group === 'coltrane')) {
      const v = variantText(c.text, { kind: 'ladder', step: 'V6', group: 'coltrane', seed: 5 }, { home: c.home, meter: c.meter });
      expect(v.tag.changed, c.id).toEqual([]);
    }
    expect(openSteps({ area: 'comp', level: 8, group: 'coltrane' })).toEqual(['V0', 'V1']);
    expect(openSteps({ area: 'comp', level: 8, harris: true })).toEqual(['V0', 'V1', 'V7']);
    expect(openSteps({ area: 'comp', level: 7, harris: true })).toEqual(['V0', 'V1']);
  });
  it('the gate: min(stage, learner) by the comping table; improvisation stage charts are never rewritten', () => {
    const top = (l: number, st?: number) => openSteps({ area: 'comp', level: l, stageLevel: st }).slice(-1)[0];
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((l) => top(l))).toEqual(['V0', 'V0', 'V0', 'V1', 'V1', 'V2', 'V3', 'V5', 'V6']);
    expect(top(8, 5)).toBe('V2');
    expect(top(5, 8)).toBe('V2');
    for (let l = 0; l <= 8; l++) expect(openSteps({ area: 'improv', level: l })).toEqual(['V0']);
  });
  it('the step of a take: the newest open step leads about 1 take in 3, the others rotate; seeds differ take by take', () => {
    const open = openSteps({ area: 'comp', level: 7 });
    const picks = Array.from({ length: 300 }, (_, t) => pickStep(open, variantSeed('autumn', 's1', t)));
    const share = picks.filter((s) => s === 'V5').length / picks.length;
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.42);
    expect(new Set(picks).size).toBe(open.length);
    expect(variantSeed('autumn', 's1', 1)).not.toBe(variantSeed('autumn', 's1', 2));
  });
  it('the label: highest family first, at most two, then +1; the base reads "base"', () => {
    expect(variantLabel([])).toEqual({ en: 'base', he: 'בסיס' });
    expect(variantLabel(['V3', 'V4']).en).toBe('tritone subs, ii–V');
    expect(variantLabel(['V2', 'V3', 'V4']).en).toBe('tritone subs, ii–V +1');
  });
  it('the material cost rises with the step (owner Q1: the tune’s own difficulty)', () => {
    expect(materialCost([1, 1, 2, 1], 'V0')).toBe(5);
    expect(materialCost([1, 1, 2, 1], 'V8')).toBeCloseTo(5 * STEP_WEIGHT.V8);
    for (let i = 1; i < VARIANT_STEPS.length; i++) expect(STEP_WEIGHT[VARIANT_STEPS[i]]).toBeGreaterThanOrEqual(STEP_WEIGHT[VARIANT_STEPS[i - 1]]);
  });
});
