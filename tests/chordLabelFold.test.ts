// One chord label (ledger audit 2026-12-19): the local symbol builders that used to sit beside chartCells chordLabel now
// call it. The snapshot was taken from the OLD builders before the fold; the folded ones must give the same text.
// The guard below keeps the old copies from coming back: each builder's body names chordLabel.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { chordSymbol as bhSym, sixSymbol } from '../src/engine/bhInTime';
import { chordSymbol as finderSym } from '../src/engine/chordFinder';
import { chordSymbol as vlSym, QUAL } from '../src/engine/drills/voiceLead';
import { chordSymbol as perfSym } from '../src/engine/perform';
import { chordSym as popSym } from '../src/engine/drills/keysPop';
import { chordSym as stageSym } from '../src/engine/improv/stageGen';
import { chordSym as reharmSym } from '../src/engine/reharmSpot';
import { chordNameIn, chordChartIn, TP_SCALE_LIST } from '../src/engine/triadPairs';
import { symbolOf } from '../src/engine/voicing/lines';
import { vchord } from '../src/engine/voicing';
import { JQ } from '../src/engine/topicsJazzEar';
import type { ChordQuality } from '../src/engine/chordRecognize';

const PCS = Array.from({ length: 12 }, (_, i) => i);
const FINDER_Q: ChordQuality[] = ['M', 'm', '7', 'maj7', 'm7', 'm7b5', 'dim7', 'sus2', 'sus4', '5', '9', 'add9'];
const PERF_Q = ['maj7', 'm7', 'dom7', 'hd', 'b9', 'm6'] as const;
const STAGE_IV = [[0, 4, 7], [0, 3, 7, 10], [0, 4, 7, 10, 13], [0, 4, 10, 13, 15, 20], [0, 3, 6, 10], [0, 4, 7, 9, 14], [0, 3, 7, 14], [0, 4, 7, 11, 14]];
const SYMBOL_IV = [[0, 4, 7], [0, 3, 7], [0, 3, 6], [0, 5, 7], [0, 4, 8], [0, 4, 7, 11], [0, 4, 7, 10], [0, 3, 7, 10], [0, 3, 6, 10], [0, 3, 6, 9], [0, 5, 7, 10], [0, 4, 8, 11], [0, 3, 7, 11], [0, 4, 7, 9], [0, 3, 7, 9]];

const outputs = (): Record<string, string> => {
  const o: Record<string, string> = {};
  for (const kind of ['maj7', 'm7', 'm7b5', '7', '7alt'] as const) o[`bh ${kind}`] = PCS.map((root) => bhSym({ root, kind })).join(' ');
  for (const kind of ['maj6', 'm6'] as const) o[`bh six ${kind}`] = PCS.map((root) => sixSymbol({ six: { root, kind } })).join(' ');
  for (const q of FINDER_Q) {
    o[`finder ${q}`] = PCS.map((root) => finderSym({ root: root + 48, quality: q })).join(' ');
    o[`finder slash ${q}`] = PCS.map((root) => finderSym({ root: root + 48, quality: q, bass: root + 5 + 36 })).join(' ');
  }
  for (const q of Object.keys(QUAL) as (keyof typeof QUAL)[]) for (const flats of [true, false]) o[`vl ${q} ${flats ? 'flats' : 'sharps'}`] = PCS.map((root) => vlSym({ root, q } as never, flats)).join(' ');
  o['vl named'] = vlSym({ root: 4, q: 'M', name: 'E7' } as never);
  for (const q of PERF_Q) o[`perform ${q}`] = PCS.map((key) => perfSym(key, { deg: 7, q, beats: 4 })).join(' ');
  for (let d = 0; d < 7; d++) o[`pop deg ${d}`] = PCS.map((key) => popSym(key, d)).join(' ');
  STAGE_IV.forEach((iv, i) => {
    for (const home of [0, 1, 2, 7, 9, 11]) o[`stage ${i} home ${home}`] = PCS.map((root) => stageSym(root, iv, home)).join(' ');
    o[`stage ${i} named`] = stageSym(1, iv, 0, 'C♯');
  });
  for (const id of Object.keys(JQ) as (keyof typeof JQ)[]) o[`reharm ${id}`] = PCS.map((key) => reharmSym(key, [3, id, 0])).join(' ');
  for (const sc of TP_SCALE_LIST) {
    o[`tp ${sc.id}`] = PCS.map((key) => chordNameIn({ scale: sc.id }, key)).join(' ');
    o[`tp chart ${sc.id}`] = PCS.map((key) => chordChartIn({ scale: sc.id }, key)).join(' ');
    o[`tp named ${sc.id}`] = chordNameIn({ scale: sc.id }, 1, 'C♯') + ' ' + chordChartIn({ scale: sc.id }, 1, 'C♯');
  }
  SYMBOL_IV.forEach((iv, i) => { o[`symbolOf ${i}`] = PCS.map((root) => symbolOf(vchord(root, iv))).join(' ') + ' | ' + symbolOf(vchord(1, iv), (pc) => `n${pc}`); });
  return o;
};

describe('chord labels: the folded local builders keep their text', () => {
  it('every builder gives the same text as before the fold', () => {
    expect(outputs()).toMatchSnapshot();
  });
});

describe('chord labels: no local symbol builder beside chartCells chordLabel', () => {
  const src = (p: string) => readFileSync(new URL(`../src/engine/${p}.ts`, import.meta.url), 'utf8');
  /** [file, the line that defines the builder]: its text must reach chordLabel (this line and the next lines of its body). */
  const BUILDERS: [string, RegExp][] = [
    ['bhInTime', /export const chordSymbol\b/], ['bhInTime', /export const sixSymbol\b/],
    ['chordFinder', /export function chordSymbol\b/],
    ['drills/voiceLead', /export const chordSymbol\b/], ['perform', /export const chordSymbol\b/],
    ['drills/keysPop', /export const chordSym\b/], ['improv/stageGen', /export function chordSym\b/],
    ['reharmSpot', /export const chordSym\b/], ['triadPairs', /export const chordNameIn\b/], ['triadPairs', /export const chordChartIn\b/],
    ['voicing/lines', /export function symbolOf\b/],
  ];
  for (const [file, re] of BUILDERS) {
    it(`${file} ${re.source.replace(/\\b|export (const|function) /g, '')} goes through chordLabel`, () => {
      const lines = src(file).split('\n');
      const i = lines.findIndex((l) => re.test(l));
      expect(i, 'builder not found').toBeGreaterThanOrEqual(0);
      const body = lines.slice(i, i + 8).join('\n');
      expect(body).toMatch(/chordLabel\(|chordParts\(/);
    });
  }
  it('no engine file spells a chord as NAMES[..] + a quality suffix by hand', () => {
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(new URL(`../src/engine/${dir}`, import.meta.url), { withFileTypes: true })) {
        if (f.isDirectory()) walk(`${dir}${f.name}/`);
        else if (/\.tsx?$/.test(f.name)) {
          const t = readFileSync(new URL(`../src/engine/${dir}${f.name}`, import.meta.url), 'utf8');
          t.split('\n').forEach((l, n) => { if (/export (const|function) chord(Sym|Symbol)\b[^\n]*\$\{[A-Z_]*NAMES?\[/.test(l)) bad.push(`${dir}${f.name}:${n + 1}`); });
        }
      }
    };
    walk('');
    expect(bad).toEqual([]);
  });
  it('the one chord label and the one display-glyph helper live in chartCells only', () => {
    const all: string[] = [];
    const walk = (dir: URL) => {
      for (const f of readdirSync(dir, { withFileTypes: true })) {
        const u = new URL(f.name + (f.isDirectory() ? '/' : ''), dir);
        if (f.isDirectory()) walk(u);
        else if (/\.tsx?$/.test(f.name)) {
          const t = readFileSync(u, 'utf8');
          if (/\b(const|function) (prettyChord|chordLabel)\b/.test(t)) all.push(u.pathname.replace(/^.*\/src\//, ''));
        }
      }
    };
    walk(new URL('../src/', import.meta.url));
    expect(all).toEqual(['engine/drills/chartCells.ts']);
  });
});
