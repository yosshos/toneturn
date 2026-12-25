// Standing rule (owner 2026-12-21): a unified engine assumes no instrument. The take frame (kit.css .k-tf), the take line,
// the result strip, the one-line legend and the debrief parts are shared by piano, guitar, bass, drums and voice: nothing in them
// may assume a keyboard or a piano staff. Two guards: (1) every renderer a drill take can draw (DrillScore: the staff,
// the tab, the drum score, the chord chart, the ear and name modes, the keys diagram, the live lead sheet …) stays on
// screen while a take plays — its root is on the frame's allow-list; (2) a smoke render of the kit parts with a guitar,
// a drum and a voice item: no hand, keyboard or piano words, the beat's note as the item asks.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Legend, NextCard, Reason, ResultStrip, TakeLine, TakeToggle, Where } from '../src/ui/kit';
import { MarkLegend } from '../src/ui/DrillTake';

const src = (p: string) => readFileSync(p, 'utf8');
const kit = src('src/kit.css');
const allow = (): Set<string> => {
  const rule = kit.split(/\r?\n/).find((l) => l.startsWith('html[data-taking] .k-tf > :not('))!;
  return new Set([...rule.matchAll(/:not\(\.([a-z0-9-]+)\)/g)].map((m) => m[1]));
};

/** Each renderer DrillScore may return, its file and its root class (null: drawn after the take only, or a control). */
const RENDERERS: Record<string, { file: string; root: string | null }> = {
  TakeStaff: { file: 'src/ui/TakeStaff.tsx', root: 'take-staff' },
  DrillTab: { file: 'src/ui/DrillTake.tsx', root: 'drill-staff' },
  DrumScore: { file: 'src/ui/DrumViews.tsx', root: 'drum-score' },
  ChordChart: { file: 'src/ui/ChordChart.tsx', root: 'chord-chart' },
  ChartView: { file: 'src/ui/ChordChart.tsx', root: 'chord-chart' },
  EarCard: { file: 'src/ui/DrillTake.tsx', root: 'ear-card' },
  ModeEarCard: { file: 'src/ui/KeysDiagram.tsx', root: 'mode-ear' },
  EarModeLegend: { file: 'src/ui/KeysDiagram.tsx', root: 'kd-legend' },
  NameCard: { file: 'src/ui/KeysDiagram.tsx', root: 'name-mode' },
  KeysDiagram: { file: 'src/ui/KeysDiagram.tsx', root: 'keys-diagram' },
  NamedKeys: { file: 'src/ui/KeysDiagram.tsx', root: 'keys-diagram' },
  DiagramLegend: { file: 'src/ui/KeysDiagram.tsx', root: 'kd-legend' },
  VoiceLeadScore: { file: 'src/ui/VoiceLeadScore.tsx', root: 'vl-score' },
  SymbolsScore: { file: 'src/ui/Drills.tsx', root: 'symbols-view' },
  ImproTake: { file: 'src/ui/ImproTake.tsx', root: 'impro' },
  LiveLeadSheet: { file: 'src/ui/ImprovTranscript.tsx', root: 'tx-live' },
  MarkLegend: { file: 'src/ui/kit/exercise.tsx', root: 'k-legend-1' },
  TopDirection: { file: 'src/ui/Drills.tsx', root: 'sv-direction' },
  // after the take only (the frame is not held then) / controls that step aside while a take plays
  TakeTranscript: { file: 'src/ui/ImprovTranscript.tsx', root: null },
  Button: { file: 'src/ui/kit/index.tsx', root: null },
  ShowNotesButton: { file: 'src/ui/FadedScore.tsx', root: null },
  NotesSwitch: { file: 'src/ui/Drills.tsx', root: null },
  ExtSwitch: { file: 'src/ui/Drills.tsx', root: null },
};

describe('the take frame keeps every instrument\'s music on screen', () => {
  const drills = src('src/ui/Drills.tsx');
  const body = drills.slice(drills.indexOf('export function DrillScore('), drills.indexOf('function SymbolsScore('));
  const used = [...new Set([...body.matchAll(/<([A-Z][A-Za-z]+)[\s/>]/g)].map((m) => m[1]))];
  it('every renderer DrillScore can draw is known here (what it nests inside a kept root stays with it)', () => {
    expect(used.length).toBeGreaterThan(8);
    for (const c of used) expect(RENDERERS[c], `${c}: add it (its root class) to RENDERERS and the kit's allow-list`).toBeDefined();
  });
  it('each one\'s root is on the frame\'s allow-list (tab, drum score, ear and name modes, keys diagram, lead sheet, staff)', () => {
    const a = allow();
    for (const [c, r] of Object.entries(RENDERERS)) if (r.root) expect(a.has(r.root), `${c} (.${r.root})`).toBe(true);
  });
  it('the sung staff and the faded views (a voice take, a memory or rhythm take) stay too', () => {
    const a = allow();
    for (const c of ['sung-staff', 'fs-rhythm', 'ear-card']) expect(a.has(c), c).toBe(true);
    expect(src('src/ui/SungStaff.tsx')).toMatch(/className="sung-staff"/);
    expect(src('src/ui/FadedScore.tsx')).toMatch(/className="fs-rhythm"/);
  });
  it('the roots named here are the renderers\' own', () => {
    expect(src('src/ui/DrumViews.tsx')).toMatch(/className=\{`drum-score /);
    expect(src('src/ui/ImprovTranscript.tsx')).toMatch(/className="tx-live"/);
    expect(src('src/ui/KeysDiagram.tsx')).toMatch(/className="keys-diagram"/);
    expect(src('src/ui/KeysDiagram.tsx')).toMatch(/className="mode-ear"/);
    expect(src('src/ui/KeysDiagram.tsx')).toMatch(/className="name-mode"/);
    expect(src('src/ui/DrillTake.tsx')).toMatch(/className="drill-staff drill-tab"/);
    expect(src('src/ui/VoiceLeadScore.tsx')).toMatch(/className="vl-score"/);
  });
});

describe('smoke: the kit\'s take and debrief parts on a guitar, a drum and a voice item', () => {
  const PIANO = /hand|יד |keyboard|מקלדת|piano|פסנתר|key ?board/i;
  const items = [
    { what: 'E minor pentatonic · position 1', bpm: 72, target: 96, unit: '♩' },
    { what: 'Rock groove 2 · hi-hat eighths', bpm: 84, target: 110, unit: '♪' },
    { what: 'סולם מז׳ור בשירה', bpm: 60, target: null, unit: '♩' },
  ];
  for (const it2 of items)
    it(`TakeLine, the result strip, Reason, Where, NextCard and the marks legend: ${it2.what}`, () => {
      for (const lang of ['he', 'en'] as const) {
        const html = renderToStaticMarkup(
          h('div', null, [
            h(TakeLine, { key: 1, what: it2.what, bpm: it2.bpm, target: it2.target, unit: it2.unit, toggle: h(TakeToggle, { paused: false, lang, onToggle: () => {} }) }),
            h(ResultStrip, { key: 2, lang, verdict: 'almost', line: 'Bar 2: one note early', next: { ask: { what: { en: it2.what, he: it2.what }, bpm: it2.bpm, unit: it2.unit as '♩' | '♪', noClick: false }, how: 'auto', input: 'drums', onGo: () => {} } }),
            h(Reason, { key: 3, children: 'Bar 2 again: the early note' }),
            h(Where, { key: 4, done: 0.4, now: { from: 0.4, to: 0.6 }, label: 'bars 5–8 of 16' }),
            h(NextCard, { key: 5, lang, items: [{ id: 'a', name: 'Bars 9–12', why: 'the next passage' }] }),
            h(MarkLegend, { key: 6, lang }),
          ]),
        );
        // (the name's facts stand small beside it: SPEC-EXERCISE-GLYPHS)
        for (const part of [it2.what.split(' · ')[0], it2.what.split(' · ').slice(1).join(' · ')]) expect(html).toContain(part);
        expect(html).toContain(`${it2.unit} = ${it2.bpm}`);
        if (it2.target) expect(html).toContain(`/ ${it2.target}`);
        else expect(html).not.toMatch(/<small> \//);
        expect(html.replaceAll(it2.what, ''), lang).not.toMatch(PIANO);
      }
    });
  it('a one-line legend of any marks (a drum kit\'s pieces) renders without a title row', () => {
    const html = renderToStaticMarkup(h(Legend, { inline: true, lang: 'en', items: [{ id: 'k', mark: h('i'), label: 'Kick' }, { id: 's', mark: h('i'), label: 'Snare' }] }));
    expect(html).toMatch(/k-legend-1/);
    expect(html).toMatch(/Kick[\s\S]*Snare/);
  });
});
