// SPEC-PRESENTATION-MODES §2.2 / §4: a step's presentation modes are ONE rule over what the take shows, for every
// instrument (drills/takeMode.ts stepModesOf). `show: 'none'` is three different things and was read as "by ear" for all
// of them: a heard call (real ear item), the bars only (an improvisation / a tune: the learner supplies the notes, read
// from the chord chart, never heard) and — only by accident — nothing at all. Regression for the chart-only kind.

import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { families, firstSpecDrill } from '../src/engine/drills/plan';
import { modeHash, stepModesOf, takeModeOf } from '../src/engine/drills/takeMode';
import { chartOnlyHidden, chartStep, declaredModes, hiddenHeard, notationHidden } from '../src/engine/drills/channel';
import { DEFAULT_DRILL_SETTINGS, type Drill } from '../src/engine/drills/types';
import { channelOfMode } from '../src/engine/channelPlan';
import { openLevelTest, presentationFor } from '../src/engine/levelTest/run';
import { fakeUnit } from './levelTest/fakeCatalogue';
import { ctxOf } from './levelTest/simHarness';
import { DrillScore } from '../src/ui/Drills';
import { ChartPrefsProvider } from '../src/ui/ChartPrefs';
import type { Settings } from '../src/storage/progress';
import type { Mode } from '../src/engine/presentationMode';

type Inst = 'piano' | 'guitar' | 'bass' | 'drums';
const INSTS: Inst[] = ['piano', 'guitar', 'bass', 'drums'];

/** Every step's first drill of every spec, per instrument (one key: the modes are the step's, not the key's). */
const catalogue: { inst: Inst; step: string; d: Drill }[] = [];
for (const inst of INSTS)
  for (const f of families(inst as never))
    for (const l of f.levels)
      l.specs.forEach((_, i) => {
        const d = firstSpecDrill(l, i, 'fifths-up');
        if (d) catalogue.push({ inst, step: l.id, d });
      });

const kinds = {
  heard: catalogue.filter((x) => hiddenHeard(x.d)),
  chartOnly: catalogue.filter((x) => chartOnlyHidden(x.d)),
};
const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');

describe('a hidden-notation step is a heard call or the bars only, each with its own modes (every instrument)', () => {
  it('the catalogue holds all the kinds on piano, guitar and bass', () => {
    for (const inst of ['piano', 'guitar', 'bass'] as const) {
      expect(kinds.heard.filter((x) => x.inst === inst).length, `${inst} heard`).toBeGreaterThan(10);
      expect(kinds.chartOnly.filter((x) => x.inst === inst).length, `${inst} chart-only`).toBeGreaterThan(5);
    }
    expect(kinds.heard.filter((x) => x.inst === 'drums').length).toBeGreaterThan(5);
    expect(kinds.heard.length + kinds.chartOnly.length).toBe(catalogue.filter((x) => notationHidden(x.d)).length);
  });
  it('a heard call (listen / phrase) is an ear step', () => {
    for (const { inst, step, d } of kinds.heard) expect(stepModesOf(d), `${inst} ${step}`).toEqual(['ear']);
  });
  it('the bars only (a chord chart, no call) is a symbol step, never ear', () => {
    for (const { inst, step, d } of kinds.chartOnly) {
      expect(d.chart?.length, `${inst} ${step} has its chart`).toBeGreaterThan(0);
      expect(stepModesOf(d), `${inst} ${step}`).toEqual(['symbol']);
    }
  });
  it('the chart-only kind is the improvisations and the tunes (the learner supplies the notes)', () => {
    for (const { inst, step, d } of kinds.chartOnly) expect(!!(d.goal.improv || d.goal.free), `${inst} ${step}`).toBe(true);
  });
  it('a declared chart step is symbol; a declared staff step is staff; every other guitar / bass / drums step is staff', () => {
    for (const { inst, step, d } of catalogue) {
      const dm = declaredModes(d);
      if (chartStep(d)) expect(stepModesOf(d), `${inst} ${step}`).toEqual(['symbol']);
      if (dm?.length === 1 && dm[0] === 'staff') expect(stepModesOf(d), `${inst} ${step}`).toEqual(['staff']);
      if (inst !== 'piano' && !notationHidden(d) && !chartStep(d)) expect(stepModesOf(d), `${inst} ${step}`).toEqual(['staff']);
    }
  });
  it('every step has a list or the sub-area decides: a step that shows nothing and says nothing does not exist', () => {
    for (const { inst, step, d } of catalogue) if (notationHidden(d)) expect(stepModesOf(d), `${inst} ${step}`).not.toBeNull();
  });
});

describe('the take of each kind (takeModeOf: the same rule on every instrument)', () => {
  const run = (hash: number, o: Record<string, unknown> = {}) => ({ items: {}, bpm: 60, hash, ...o });
  it('a heard call is an ear take on every instrument (the guitar / bass / drums ear steps were taken as staff)', () => {
    for (const { inst, step, d } of kinds.heard) expect(takeModeOf(d, run(1)), `${inst} ${step}`).toBe('ear');
  });
  it('a chart-only item never gets an ear take: not by rotation, not forced, not asked', () => {
    for (const { inst, step, d } of kinds.chartOnly)
      for (let t = 0; t < 12; t++) {
        const m: Mode = takeModeOf(d, run(modeHash(`${step}:${t}`), { force: t % 3 === 0 ? 'ear' : null }));
        expect(m, `${inst} ${step} take ${t}`).toBe('symbol');
      }
  });
  it('the channel of a chart-only take is the symbol channel, never a hearing; a heard call stays an ear channel', () => {
    for (const { d } of kinds.chartOnly.slice(0, 40)) expect(channelOfMode({ drill: d, st: undefined, mode: takeModeOf(d, run(1)) })).toBe('symbol');
    for (const { d } of kinds.heard.slice(0, 40)) expect(channelOfMode({ drill: d, st: undefined, mode: takeModeOf(d, run(1)) })).toMatch(/^ear-/);
  });
});

describe('what the screen draws', () => {
  const settings = {} as unknown as Settings;
  const draw = (d: Drill, mode: Mode | undefined) => renderToStaticMarkup(h(ChartPrefsProvider, { settings, children: h(DrillScore, { drill: d, ds: DEFAULT_DRILL_SETTINGS as never, lang: 'en', beat: -1, ...(mode ? { mode } : {}) }) }));
  it('a chart-only item is the chord chart whatever mode it is given (a level-test probe too), with no ear prompt and no notes', () => {
    for (const { inst, step, d } of kinds.chartOnly.filter((x) => x.inst === 'piano').slice(0, 12))
      for (const mode of ['symbol', 'staff', 'ear', undefined] as const) {
        const html = draw(d, mode);
        expect(html, `${inst} ${step} ${mode}`).toContain('data-ear-card');
        expect(html, `${inst} ${step} ${mode}`).not.toContain('data-mode-ear');
        expect(html, `${inst} ${step} ${mode}`).not.toContain('data-first-note');
      }
  });
  it('the heard-call and written-item ear cards are as before', () => {
    const call = kinds.heard.find((x) => x.inst === 'piano')!.d;
    expect(draw(call, 'ear')).toContain('data-ear-card');
    expect(draw(call, undefined)).toContain('data-ear-card');
  });
  it('the ear one-play-before-take is for a written item only (Drills.tsx demoWanted reads chartOnlyHidden, not show)', () => {
    const s = src('src/ui/Drills.tsx');
    expect(s).toMatch(/m === 'ear' \? !d\.listen && !d\.phrase && !chartOnlyHidden\(d\)/);
    expect(s).not.toMatch(/drill\.show === 'none' \?/);
  });
});

describe('the level test never shows a probe in a mode its step cannot be', () => {
  const unit = fakeUnit('imp', 'improv', 0);
  const modes = (m: Mode[] | null) => ctxOf([unit], [], { stepModes: () => m });
  const probeMode = (m: Mode[] | null) => {
    const ctx = modes(m);
    const st = openLevelTest({ kind: 'course' }, ctx, { seed: '3', catalogue: 't' });
    return presentationFor(st, ctx, unit, 3, 'x', 0);
  };
  it('a chart-only step is probed as symbol; a heard step as ear; an open step keeps the strongest mode', () => {
    expect(probeMode(['symbol'])).toBe('symbol');
    expect(probeMode(['ear'])).toBe('ear');
    expect(probeMode(['staff'])).toBe('staff');
    expect(probeMode(null)).toBe('symbol');
  });
});
