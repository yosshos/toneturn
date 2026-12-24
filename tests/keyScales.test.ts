import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { STAGES } from '../src/engine/improv/stageLadder';
import { harmonyOf, menuFor, naturalTonic, scalePcs, type ChordSpan } from '../src/engine/rotation';
import { barRoles, givenNotes, passLines, scaleHidden } from '../src/engine/improv/stageTask';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ImproTake } from '../src/ui/ImproTake';
import { liveNotes, txSourceOf } from '../src/ui/ImprovTranscript';

// Owner 2026-12-24 ("a serious bug, solve it"): over D♭ in I–IV–V in G♭ the notes shown and graded were D♭'s own major scale
// (C where the key has C♭). A diatonic chord takes the scale of its degree in the key, in every key, triads and 7ths, and what
// is shown and what is graded read the one list (goal.stage.scales).

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const KEYS = Array.from({ length: 12 }, (_, i) => i);
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const sorted = (xs: readonly number[]) => [...new Set(xs.map(mod12))].sort((a, b) => a - b);

/** The scale of the chord at `i` in a chart of whole bars. */
const scaleOver = (chords: [number, number[]][], key: number, i: number) => {
  const spans: ChordSpan[] = chords.map(([d, iv], k) => ({ at: k * 4, beats: 4, root: mod12(key + d), iv }));
  const s = harmonyOf(spans, key, 4)[i];
  return { fn: s.fn, pcs: sorted(scalePcs(menuFor(s, 0)[0], s.root)) };
};
const M = [0, 4, 7], m = [0, 3, 7], o = [0, 3, 6], M7 = [0, 4, 7, 11], m7 = [0, 3, 7, 10], D7 = [0, 4, 7, 10], h7 = [0, 3, 6, 10];

describe('a diatonic chord takes the notes of its degree in the key (all 12 keys)', () => {
  const major: [string, number, number[]][] = [['I', 0, M], ['ii', 2, m], ['iii', 4, m], ['IV', 5, M], ['V', 7, M], ['vi', 9, m], ['vii°', 11, o], ['Imaj7', 0, M7], ['ii7', 2, m7], ['iii7', 4, m7], ['IVmaj7', 5, M7], ['V7', 7, D7], ['vi7', 9, m7], ['viiø7', 11, h7]];
  it.each(major)('major key, %s: the key’s own seven notes', (_, deg, iv) => {
    for (const key of KEYS) {
      const seventh = iv.length > 3;
      const tonic: [number, number[]] = [0, seventh ? M7 : M];
      expect(scaleOver([tonic, [deg, iv], [5, seventh ? M7 : M], tonic], key, 1).pcs, `key ${key}`).toEqual(sorted(MAJOR.map((x) => key + x)));
    }
  });
  // (minor: the natural minor's notes; the V with its leading note, the harmonic minor's)
  const minor: [string, number, number[], number[]][] = [
    ['ii°', 2, o, MINOR], ['III', 3, M, MINOR], ['iv', 5, m, MINOR], ['v', 7, m, MINOR], ['VI', 8, M, MINOR], ['VII', 10, M, MINOR],
    ['iiø7', 2, h7, MINOR], ['IIImaj7', 3, M7, MINOR], ['iv7', 5, m7, MINOR], ['v7', 7, m7, MINOR], ['VImaj7', 8, M7, MINOR], ['VII7', 10, D7, MINOR],
    ['V', 7, M, [0, 2, 3, 5, 7, 8, 11]], ['V7', 7, D7, [0, 2, 3, 5, 7, 8, 11]],
  ];
  it.each(minor)('minor key, %s', (_, deg, iv, want) => {
    for (const key of KEYS) expect(scaleOver([[0, m], [deg, iv], [5, m], [0, m]], key, 1).pcs, `key ${key}`).toEqual(sorted(want.map((x) => key + x)));
  });
  it('outside the key nothing changed: a dominant of a minor degree, the borrowed iv, the tonic minor', () => {
    expect(scaleOver([[0, M7], [9, D7], [2, m7], [0, M7]], 0, 1).fn).toBe('V-min');
    expect(scaleOver([[0, M], [5, m], [0, M], [7, M]], 0, 1).fn).toBe('iv');
    expect(scaleOver([[0, m], [5, m], [7, D7], [0, m]], 0, 0).fn).toBe('i');
    // the vi of the home key beside a passing cadence to ii (A7 → Dm7) is still the vi
    expect(scaleOver([[0, M7], [9, D7], [2, m7], [9, m7], [7, D7], [0, M7]], 0, 3).fn).toBe('vi');
  });
});

const stage = (code: string, key: number, minor = false, salt = ''): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  return generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key, tempo: STAGES[i].tempo[0], ...(minor ? { minor: true } : {}), ...(salt ? { salt } : {}) } as DrillSpec);
};
const KEYOF = (key: number, minor: boolean) => sorted((minor ? [...MINOR, 11] : MAJOR).map((x) => key + x));

describe('the stages of plain triads', () => {
  it.each(['0c', '0u', '1b', '1c', '1d', '1u', '2b', '2c', '2q', '2u', '3b', '3q', '3u', '4q', '4u'])('%s: every note shown is the key’s own, in all 12 keys', (code) => {
    for (const key of KEYS) for (const s of stage(code, key).goal.stage!.scales) for (const pc of s.pcs) expect(KEYOF(key, false), `${s.sym} in ${key}`).toContain(mod12(pc));
  });
  it.each(['2c', '3q', '4b', '4q', '4u', '5q', '5u'])('%s in minor: over every chord but the tonic, the minor key’s own notes', (code) => {
    for (const key of KEYS)
      for (const s of stage(code, key, true).goal.stage!.scales.filter((x) => mod12(x.root - key) !== 0 && !['altered', 'mixolydian-b6'].includes(x.mode)))
        for (const pc of s.pcs) expect(KEYOF(key, true), `${s.sym} ${s.mode} in ${key}`).toContain(mod12(pc));
  });
});

describe('the tonic minor chord (owner 2026-12-24): natural minor at Levels 0-3, melodic minor from Level 4', () => {
  const tonicOf = (d: Drill, key: number) => d.goal.stage!.scales.filter((s) => mod12(s.root) === key);
  it.each(['0a', '0b', '1b', '1c', '2c', '2q', '3q'])('%s: the key signature’s own seven notes over the tonic, in all 12 keys; the V keeps its leading note', (code) => {
    for (const key of KEYS) {
      const d = stage(code, key, true);
      for (const s of tonicOf(d, key)) {
        expect(s.mode).toBe('aeolian');
        expect(sorted(s.pcs), `key ${key}`).toEqual(sorted(MINOR.map((x) => key + x)));
      }
      for (const s of d.goal.stage!.scales.filter((x) => mod12(x.root - key) === 7)) {
        expect(sorted(s.pcs), `V in ${key}`).toEqual(sorted([0, 2, 3, 5, 7, 8, 11].map((x) => key + x)));
        expect(s.cts.map(mod12)).toContain(mod12(key + 11));
      }
    }
    if (['1b', '1c', '2c', '2q', '3q'].includes(code)) expect(stage(code, 0, true).goal.stage!.scales.some((s) => mod12(s.root) === 7)).toBe(true);
  });
  it('from Level 4 the tonic takes what it took: melodic minor and its rotation; a named mode and a minor blues keep theirs at any level', () => {
    for (const key of KEYS) {
      for (const code of ['4b', '4q', '4u', '5a', '5q', '5u']) for (const s of tonicOf(stage(code, key, true), key)) expect(['melodic-minor', 'dorian'], `${code} ${key}`).toContain(s.mode);
      expect(tonicOf(stage('4b', key, true), key)[0].mode).toBe('melodic-minor');
      for (const s of tonicOf(stage('3c', key, true), key)) expect(s.mode).toBe('dorian');
      expect(['dorian', 'minor-pentatonic']).toContain(tonicOf(stage('4d', key, true), key)[0].mode);
    }
  });
  it('a written 6th or major 7th asks for its own note, whatever the level', () => {
    const h = (iv: number[]) => naturalTonic(harmonyOf([{ at: 0, beats: 4, root: 0, iv }, { at: 4, beats: 4, root: 7, iv: D7 }], 0, 4))[0].fn;
    expect([h([0, 3, 7]), h(m7), h([0, 3, 7, 9]), h([0, 3, 7, 11])]).toEqual(['i-nat', 'i-nat', 'i', 'iM7']);
  });
  it.each(KEYS)('the minor drone in key %i: ♭6 and ♭7 are right (shown, coloured and both measures), the raised 6th and 7th are not; the keyboard closes and the words follow', (key) => {
    const d = stage('0a', key, true);
    const ms = 60000 / d.startBpm;
    const take = (ivs: number[]) => {
      const notes = [0, 1, 4, 5].flatMap((bar) => ivs.map((iv, k) => ({ pitch: 60 + key + iv, on: (bar * 4 + k) * ms, off: (bar * 4 + k + 0.9) * ms, vel: 70 }) as PlayedNote));
      return analyzeTake(d, d.startBpm, notes);
    };
    const own = take([0, 8, 3, 10]);
    expect(own.stage!.inScale).toBe(1);
    expect(own.improv!.find((c) => c.card === 'inside')).toMatchObject({ pass: true });
    expect(own.captured!.every((n) => n.rule === 'in')).toBe(true);
    const raised = take([0, 9, 3, 11]);
    expect(raised.stage!.inScale).toBeLessThan(0.85);
    expect(raised.improv!.find((c) => c.card === 'inside')).toMatchObject({ pass: false });
    expect(raised.captured!.filter((n) => n.rule === 'out').length).toBeGreaterThan(0);
    expect(scaleHidden(d)).toBe(false);
    expect(passLines(d).map((x) => x.en).join(' ')).toMatch(/stay on the notes of the scale/);
    // (a G7 in the learner's own bars: its leading note is not in the key signature)
    expect(scaleHidden(stage('2c', key, true))).toBe(true);
    expect(passLines(stage('2c', key, true)).map((x) => x.en).join(' ')).toMatch(/marked keys/);
  });
});

describe('the app’s own notes are never marked wrong', () => {
  it('the minor calls and motifs may hold the raised 7th: written on the sheet after the take, they are not red', () => {
    let raised = 0;
    for (const code of ['0b', '1c', '2c'])
      for (let k = 0; k < 12; k++) {
        const d = stage(code, k, true, `${k}#1`);
        raised += givenNotes(d).filter((n) => mod12(n.midi - k) === 11).length;
        const html = renderToStaticMarkup(h(ImproTake, { drill: d, heard: [], landed: null, held: true, beat: -1, lang: 'en', colours: false, onColours: () => {} }));
        expect(html, `${code} ${k}`).not.toContain('data-legend="out"');
        expect(liveNotes(txSourceOf(d), givenNotes(d), [], barRoles(d)).every((n) => n.rule === 'in'), `${code} ${k}`).toBe(true);
      }
    expect(raised).toBeGreaterThan(0);
  });
});

describe('graded from the same list', () => {
  /** I–IV–V: quarter notes; over every V its 3 4 5 with, on beat 4, `x` semitones over the root and a third down after it. */
  const take = (key: number, x: number) => {
    const d = stage('2b', key);
    const ms = 60000 / d.startBpm;
    const g = d.goal.stage!;
    const notes: PlayedNote[] = [];
    g.scales.forEach((s) => {
      const v = mod12(s.root - key) === 7;
      const root = 60 + s.root;
      (v ? [0, x, 4, x] : [0, 4, 7, 4]).forEach((iv, k) => notes.push({ pitch: root + iv, on: (s.at + k) * ms, off: (s.at + k + 0.9) * ms, vel: 70 } as PlayedNote));
    });
    return analyzeTake(d, d.startBpm, notes);
  };
  it.each(KEYS)('I–IV–V in key %i: the key’s own 7th over V is inside, the raised one is not (shown, coloured and both measures)', (key) => {
    const own = take(key, 10);
    const raised = take(key, 11);
    expect(own.stage!.inScale).toBe(1);
    expect(own.improv!.find((c) => c.card === 'inside')).toMatchObject({ pass: true });
    expect(own.captured!.every((n) => n.rule === 'in')).toBe(true);
    // (11 → the 3rd of the chord, a 5th away: no half step resolves it)
    expect(raised.stage!.inScale).toBeLessThan(1);
    expect(raised.captured!.some((n) => n.rule === 'out')).toBe(true);
    const i = raised.improv!.find((c) => c.card === 'inside')!;
    expect(i.ok).toBeLessThan(i.total);
  });
});
