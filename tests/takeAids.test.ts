// Owner 2026-12-22 (drills/takeAids.ts): EVERY passage a learner is asked to play can be heard (Listen) and shown as notes
// (Show notes), in every presentation mode (the staff, the keyboard diagram, the bare name, the chord symbols, by ear, from
// memory), in the level test and in every practice module. Measurement stays honest and is said before the press: Listen on
// a reading take / Show notes on an ear or memory take make it not count for that channel; it counts for what it shows.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LICKS } from '../src/engine/licks';
import { vocabDrill } from '../src/engine/drills/lickRungs';
import { DEFAULT_DRILL_SETTINGS, type Drill } from '../src/engine/drills/types';
import { DrillScore } from '../src/ui/Drills';
import { FadedScore } from '../src/ui/FadedScore';
import { ChartPrefsProvider } from '../src/ui/ChartPrefs';
import type { Settings } from '../src/storage/progress';
import { aidCostLine, channelAfterAids, measuredOf, probeAidVoids, probeMeasured, takeAids, type Measured } from '../src/engine/drills/takeAids';
import type { Mode } from '../src/engine/presentationMode';
import { nextProbe, openLevelTest, recordTake, type TestState } from '../src/engine/levelTest/run';
import { fakeUnit } from './levelTest/fakeCatalogue';
import { ctxOf } from './levelTest/simHarness';
import { families, firstSpecDrill } from '../src/engine/drills/plan';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const settings = {} as unknown as Settings;
const lick = LICKS.filter((l) => !l.src)[3];
const piano = vocabDrill(lick, 0, 'piano');
const draw = (d: Drill, lang: 'en' | 'he', mode: Mode, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(h(ChartPrefsProvider, { settings, children: h(DrillScore, { drill: d, ds: DEFAULT_DRILL_SETTINGS as never, lang, beat: -1, mode, ...extra }) }));
const MODES: Mode[] = ['staff', 'diagram', 'symbol', 'ear', 'memory'];

describe('the one aids rule: Listen and Show notes in every mode', () => {
  it('every mode can be heard (the ear card is its own Listen: Hear again) and shown as notes (the staff already is)', () => {
    for (const m of MODES)
      for (const meas of ['reading', 'ear', 'memory', null] as Measured[]) {
        const a = takeAids(piano, m, meas);
        expect(a.listen, `${m} listen`).toBe(m !== 'ear');
        expect(a.show, `${m} show`).toBe(m !== 'staff');
      }
  });
  it('the keyboard diagram draws Show notes with its cost line, in English and Hebrew (the owner bug: no way to the notes)', () => {
    for (const lang of ['en', 'he'] as const) {
      const html = draw(piano, lang, 'diagram', { onReveal: () => undefined, revealCost: 'ear' });
      expect(html, lang).toContain('data-keys-diagram');
      expect(html, lang).toContain('data-show-notes');
      expect(html, lang).toContain('data-aid-cost="show"');
      expect(html).toContain(lang === 'he' ? 'להציג תווים' : 'Show notes');
      // a free Show notes says nothing
      expect(draw(piano, lang, 'diagram', { onReveal: () => undefined })).not.toContain('data-aid-cost');
    }
  });
  it('the bare name and the ear card draw the same one Show notes button; the old ear link is gone', () => {
    for (const lang of ['en', 'he'] as const) {
      for (const m of ['symbol', 'ear'] as const) {
        const html = draw(piano, lang, m, { onReveal: () => undefined });
        expect(html, `${m} ${lang}`).toContain('data-show-notes');
        expect(html).not.toContain('data-ear-reveal');
      }
      // the ear card always says what it costs the ear
      expect(draw(piano, lang, 'ear', { onReveal: () => undefined })).toContain('data-aid-cost="show"');
    }
    expect(src('src/ui/KeysDiagram.tsx')).not.toMatch(/ear-reveal|less credit/);
    expect(src('src/keysdiagram.css')).not.toMatch(/ear-reveal/);
  });
  it('the memory view (the faded staff) has Show notes with the memory line', () => {
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(h(FadedScore, { drill: piano, fade: 'none', shown: false, onShow: () => undefined, beat: -1, lang, full: h('i') }));
      expect(html).toContain('data-show-notes');
      expect(html).toContain(aidCostLine('memory', 'show', lang)!);
    }
  });
  it('the staff shows the notes', () => {
    expect(draw(piano, 'en', 'staff')).not.toContain('data-show-notes');
    expect(draw(piano, 'en', 'staff')).not.toMatch(/data-keys-diagram|data-name-card|data-mode-ear/);
  });
  it('every host reads the one rule: no take hides Listen by itself, no special reveal path', () => {
    const d = src('src/ui/Drills.tsx');
    expect(d).not.toMatch(/hear=\{false\}/);
    expect(d).not.toMatch(/hear=\{!noHear\}/);
    expect(d).not.toMatch(/const bare = mode === 'symbol'/);
    expect(d).not.toMatch(/const nameOn\b/);
    expect(d.match(/takeAids\(/g)?.length).toBe(2); // the run and the level-test probe
    expect(src('src/ui/DrillTake.tsx')).not.toMatch(/hearNote/);
  });
});

describe('the credit channel follows the aid used', () => {
  it('what a take measures', () => {
    expect(measuredOf('staff', 'page-sight')).toBe('reading');
    expect(measuredOf('staff', 'page-known')).toBeNull();
    expect(measuredOf('ear', 'ear-known')).toBe('ear');
    expect(measuredOf('memory', 'unaided')).toBe('memory');
    expect(measuredOf('diagram', 'diagram')).toBeNull();
    expect(probeMeasured('reading', 'diagram')).toBe('reading');
    expect(probeMeasured('byear', 'ear')).toBe('ear');
    expect(probeMeasured(null, 'diagram')).toBeNull();
  });
  it('Listen costs only reading / memory, Show notes only the ear / memory; the line is said for each, in both languages', () => {
    expect(takeAids(piano, 'staff', 'reading').listenCosts).toBe('reading');
    expect(takeAids(piano, 'diagram', 'reading').showCosts).toBeNull();
    expect(takeAids(piano, 'ear', 'ear').showCosts).toBe('ear');
    expect(takeAids(piano, 'diagram', 'ear').listenCosts).toBeNull();
    for (const c of ['reading', 'ear', 'memory'] as const)
      for (const lang of ['en', 'he'] as const) {
        const line = aidCostLine(c, c === 'reading' ? 'listen' : 'show', lang)!;
        expect(line.length).toBeGreaterThan(10);
        expect(line.length).toBeLessThan(60);
      }
    expect(aidCostLine(null, 'listen', 'en')).toBeNull();
  });
  it('a sight take heard first is a known-page take; an ear or memory take shown is a known-page take; nothing else moves', () => {
    expect(channelAfterAids('page-sight', { heard: true })).toBe('page-known');
    expect(channelAfterAids('ear-fresh', { shown: true })).toBe('page-known');
    expect(channelAfterAids('ear-known', { shown: true })).toBe('page-known');
    expect(channelAfterAids('unaided', { shown: true })).toBe('page-known');
    expect(channelAfterAids('unaided', { heard: true })).toBe('ear-known');
    expect(channelAfterAids('ear-fresh', { heard: true })).toBe('ear-fresh');
    expect(channelAfterAids('page-sight', { shown: true })).toBe('page-sight');
    expect(channelAfterAids('diagram', { heard: true, shown: true })).toBe('diagram');
  });
  it('level test: Listen on a Reading probe and Show notes on a By-ear probe never move the unit; the other aid does', () => {
    expect(probeAidVoids('reading', { heard: true })).toBe(true);
    expect(probeAidVoids('reading', { shown: true })).toBe(false);
    expect(probeAidVoids('byear', { shown: true })).toBe(true);
    expect(probeAidVoids('byear', { heard: true })).toBe(false);
    expect(probeAidVoids(null, { heard: true, shown: true })).toBe(false);
    const read = { ...fakeUnit('read', 'reading', 0), channel: 'reading' as const };
    const ctx = ctxOf([read]);
    const first = (): TestState => {
      const nx = nextProbe(openLevelTest({ kind: 'course' }, ctx, { seed: '5', catalogue: 't' }), ctx);
      expect(nx.kind).toBe('probe');
      return nx.state;
    };
    const s0 = first();
    const heard = recordTake(s0, ctx, 'clean', { notesClean: true, notes: 8, sev: {} }, undefined, { heard: true });
    expect(heard.units.read.game, 'the game is untouched').toEqual(s0.units.read.game);
    expect(heard.units.read.probes.length).toBe(s0.units.read.probes.length);
    expect(heard.takes).toBe(s0.takes + 1);
    expect(heard.pending).toBeNull();
    const plain = recordTake(s0, ctx, 'clean', { notesClean: true, notes: 8, sev: {} }, undefined, { shown: true });
    expect(plain.units.read.game).not.toEqual(s0.units.read.game);
  });
});

describe('the blues scale is named for what it plays (0 b3 4 b5 5 b7: the minor blues scale)', () => {
  it('its step and its items say minor blues, in English and Hebrew', () => {
    const lv = families('piano').flatMap((f) => f.levels).find((l) => /blues scale/i.test(l.title.en) && l.id.startsWith('scales'));
    expect(lv?.title.en.startsWith('Minor blues scale')).toBe(true);
    expect(lv?.title.he.startsWith('סולם בלוז מינורי')).toBe(true);
    const d = firstSpecDrill(lv!, 0, DEFAULT_DRILL_SETTINGS.keyOrder)!;
    expect(d.title.en).toMatch(/minor blues/);
    expect(d.title.he).toMatch(/בלוז מינורי/);
  });
});
