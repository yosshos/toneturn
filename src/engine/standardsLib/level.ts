// tuneLevelOf (SPEC-STANDARDS-LIBRARY v1.1 section 1.4): the level of a tune's BASE skeleton, from the chords alone.
// [I] The rows are a guess built from the stage-ladder rungs; the S2 sim and the calibration accounts check them, and
// nothing is tuned before real data (pass-rule-freeze). Reuses rotation.ts (keyAreas, classifyForm); the grouping of key
// centres into runs and the distance between them are new here.

import { parseChart } from '../charts';
import { spansOfChart } from '../ruleCards';
import { classifyForm, keyAreas } from '../rotation';
import { chartText, standardById, type StandardEntry } from './index';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
/** A key centre as its major-key tonic (a minor key and its relative major are one area). */
const areaOf = (c: { tonic: number; minor: boolean }) => mod12(c.minor ? c.tonic + 3 : c.tonic);
/** Steps apart on the circle of fifths between two major-key tonics (0 = same, 1 = one accidental apart). */
const fifthsApart = (a: number, b: number) => {
  const f = (x: number) => mod12(x * 7);
  const d = mod12(f(a) - f(b));
  return Math.min(d, 12 - d);
};
/** Accidentals in a major key's signature (sharps or flats). */
const accidentals = (major: number) => fifthsApart(major, 0);

export interface TuneFeatures {
  /** Distinct key areas in the order they are first reached. */
  areas: number[];
  /** Runs of the key centre through the form (a run = consecutive chords in one area). */
  runs: number;
  /** A move between two areas by a half step or a tritone. */
  remote: boolean;
  /** An area not closely related (more than one accidental apart) to the home area. */
  farFromHome: boolean;
  /** Areas that form a cycle by major thirds (three areas 4 semitones apart). */
  thirds: boolean;
  /** Minor ii-V chains resolving into at least 2 different areas. */
  minorChains: number;
  kind: ReturnType<typeof classifyForm>['kind'];
  chords: number;
  bars: number;
  avgBarsPerChord: number;
  homeMinor: boolean;
  homeAccidentals: number;
}

export function featuresOf(e: StandardEntry): TuneFeatures {
  const meter = e.meter;
  const p = parseChart(chartText(e), meter);
  const spans = spansOfChart(p, meter, p.bars);
  const cls = classifyForm(spans, meter);
  const cs = keyAreas(spans.map((s) => ({ root: s.root, iv: s.iv })));
  const home = areaOf({ tonic: e.home.key, minor: e.home.minor });
  const seq: number[] = [];
  const minorTargets = new Set<number>();
  cs.forEach((c) => {
    if (!c) return;
    const a = areaOf(c);
    if (seq[seq.length - 1] !== a) seq.push(a);
    if (c.minor) minorTargets.add(a);
  });
  const areas = [...new Set(seq)];
  let remote = false;
  for (let i = 1; i < seq.length; i++) {
    const d = mod12(seq[i] - seq[i - 1]);
    if (d === 1 || d === 11 || d === 6) remote = true;
  }
  const farFromHome = areas.some((a) => fifthsApart(a, home) > 1);
  // a cycle by major thirds as the CORE: every area of the chart sits on one three-key cycle (Giant Steps), not a bridge that touches one
  const thirds = areas.length === 3 && areas.some((a) => areas.includes(mod12(a + 4)) && areas.includes(mod12(a + 8)));
  const events = spans.filter((s, i) => i === 0 || s.root !== spans[i - 1].root || s.iv.join() !== spans[i - 1].iv.join()).length;
  return {
    areas, runs: seq.length, remote, farFromHome, thirds, minorChains: minorTargets.size, kind: cls.kind, chords: events, bars: p.bars,
    avgBarsPerChord: p.bars / Math.max(1, events), homeMinor: e.home.minor, homeAccidentals: accidentals(home),
  };
}

/** The base skeleton's level 0-8: the first row that matches (spec section 1.4). */
export function tuneLevelOf(e: StandardEntry): number {
  // a view has the base of its parent, so it has its parent's level
  const parent = 'viewOf' in e && e.viewOf ? standardById(e.viewOf) : undefined;
  if (parent) return tuneLevelOf(parent);
  const f = featuresOf(e);
  const bpm = 'tempo' in e ? e.tempo.hi : e.bpm;
  const plainBlues = f.kind === 'blues' || f.kind === 'minor-blues';
  if (f.kind === 'blues' && f.chords <= 9 && !e.sections.some((s) => /[b#]9|alt/.test(s.text)) && e.form.blues === 'basic') return 0;
  if (f.thirds) return 8;
  const n = f.areas.length;
  if (n >= 4 && f.remote && (bpm >= 200 || (f.homeMinor && f.homeAccidentals >= 5))) return 7;
  if (n >= 4 && f.remote) return 6;
  if (n >= 3 && (f.farFromHome || f.minorChains >= 2) && !plainBlues) return 5;
  if (plainBlues) return e.meter === 3 ? 3 : e.form.blues === 'bird' ? 5 : 2;
  if (f.kind === 'modal' || f.areas.length === 0) return f.chords <= 4 && f.avgBarsPerChord >= 2 ? 1 : 2;
  if (n >= 2 && (f.farFromHome || f.runs >= 3)) return 4;
  if (n >= 2 && f.homeMinor) return 4;
  if (f.bars >= 32) return 3;
  return 2;
}
