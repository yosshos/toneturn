// Coordinator 2026-12-22: music bars always run left to right, in Hebrew too. The shared improvisation take's bar grids
// (the call-and-response chart, the chord chart) set dir="ltr" on the grid itself; while the live lead sheet shows, no
// chord strip shows under it (the sheet carries the chords: one screen).

import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec } from '../src/engine/drills/types';
import { DrillScore } from '../src/ui/Drills';
import { ChartPrefsProvider } from '../src/ui/ChartPrefs';
import type { Settings } from '../src/storage/progress';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { STAGES } from '../src/engine/improv/stageLadder';
import { barRoles } from '../src/engine/improv/stageTask';

const stage = (code: string): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  return generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key: 0, tempo: STAGES[i].tempo[0] } as DrillSpec);
};
const he = (drill: Drill, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(h(ChartPrefsProvider, { settings: {} as Settings, children: h(DrillScore, { drill, ds: DEFAULT_DRILL_SETTINGS as never, lang: 'he', beat: -1, ...extra }) }));

describe('bars run left to right in Hebrew', () => {
  it('the call-and-response take (1c, owner 2026-12-22): a score from bar 1 (staves read left to right), a listen bar before an answer bar', () => {
    const s = he(stage('1c'));
    expect(s).toMatch(/data-tx-sheet="1-\d+"/);
    expect(s).not.toContain('chord-chart');
    expect(barRoles(stage('1c')).slice(0, 4)).toEqual(['listen', 'listen', 'improvise', 'improvise']);
  });
  it('the live lead-sheet take (4c, Hebrew): no chord strip under the sheet', () => {
    const s = he(stage('4c'), { beat: 5, heard: [] });
    expect(s).toContain('data-tx-live');
    expect(s).not.toContain('tx-chords');
    expect(s).not.toContain('data-chord-chart');
  });
  it('every bar grid in the source sets dir="ltr" on the grid itself', () => {
    const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
    expect(src('src/ui/ChordChart.tsx')).toMatch(/className=\{`chord-chart[^\n]*dir="ltr"/);
    expect(src('src/ui/VoiceTimed.tsx')).toMatch(/className="vt-chords" dir="ltr"/);
    expect(src('src/ui/ImprovTranscript.tsx')).not.toMatch(/tx-chords|function ChordStrip/);
  });
});
