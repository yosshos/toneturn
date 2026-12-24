import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { headResults, landMarks, landResults, stepOf } from '../src/engine/landing';
import { takeLandings } from '../src/engine/landingTake';
import { LAND_CARDS, LAND_WINDOW, checkCard } from '../src/engine/ruleCards';
import { STAGES } from '../src/engine/improv/stageLadder';
import { keysNeeded, passLines, scaleHidden, takeKeys, taskSentence } from '../src/engine/improv/stageTask';
import { fifthsOfSig } from '../src/engine/improv/transcript';
import { DEVICE_SETTINGS } from '../src/storage/progress';
import { landLegend, landStates } from '../src/ui/LandingPatches';
import { ImproTake } from '../src/ui/ImproTake';

// Owner 2026-12-24: the notes to land on are marked on the staff at their beat (mockup approved the same day): what is marked is what
// is graded, nothing green or red before the take ends, the keyboard only where the key signature does not say which notes are allowed.

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const KEYS = Array.from({ length: 12 }, (_, i) => i);
const stage = (code: string, key = 0, o: Partial<DrillSpec> = {}): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  return generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key, tempo: STAGES[i].tempo[0], ...o } as DrillSpec);
};
const marksOf = (d: Drill) => landMarks(d, fifthsOfSig(d.keySig));
const switches = (key = 0) => generate({ family: 'k-switch', kind: 'sw-pair', hands: 'R', option: 0, key, tempo: 72 } as DrillSpec);
/** One quarter note at each landing (`pick` its pitch), nothing else. */
const play = (d: Drill, pick: (m: ReturnType<typeof marksOf>[number], k: number) => number | null, late = 0): PlayedNote[] => {
  const ms = 60000 / d.startBpm;
  return marksOf(d).flatMap((m, k) => {
    const p = pick(m, k);
    return p === null ? [] : [{ pitch: p, on: (m.beat + late) * ms, off: (m.beat + late + 0.8) * ms, vel: 70 } as PlayedNote];
  });
};

describe('the marks: the accepted notes, each once, at each new chord', () => {
  it.each(KEYS)('I–IV–V in key %i: seven groups of the chord’s own notes on the staff; none where the same chord goes on', (key) => {
    const d = stage('2b', key);
    const f = fifthsOfSig(d.keySig);
    const ms = marksOf(d);
    // C F G C | C F G C: the second chorus starts on the chord the first ended on
    expect(ms.map((m) => m.beat)).toEqual([0, 4, 8, 12, 20, 24, 28]);
    const degs = [0, 5, 7, 0, 5, 7, 0];
    ms.forEach((m, k) => {
      expect(new Set(m.midis.map(mod12))).toEqual(new Set([0, 4, 7].map((x) => mod12(key + degs[k] + x))));
      expect(m.midis).toHaveLength(3);
      expect(m.win).toBe(0.25);
      const st = m.midis.map((x) => stepOf(x, f)).sort((a, b) => a - b);
      // on the staff or a step off it, a third apart or more, no ladder of octaves
      expect(st[0]).toBeGreaterThanOrEqual(29);
      expect(st[2]).toBeLessThanOrEqual(39);
      expect(Math.min(st[1] - st[0], st[2] - st[1])).toBeGreaterThanOrEqual(2);
      expect(st[2] - st[0]).toBeLessThan(7);
    });
    // the group moves as little as it can: no place more than a 4th from the nearest one before it
    ms.slice(1).forEach((m, k) => m.midis.forEach((x) => expect(Math.min(...ms[k].midis.map((y) => Math.abs(stepOf(x, f) - stepOf(y, f))))).toBeLessThanOrEqual(3)));
  });
  it('every stage in every key: a pitch class is marked exactly when the grader’s own card takes it, inside its own window', () => {
    let n = 0;
    STAGES.forEach((st, i) => {
      for (const minor of st.mode === 'either' ? [false, true] : [st.mode === 'minor'])
        for (const key of st.level % 2 ? [1, 6] : [0, 9]) {
          const d = generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key, tempo: st.tempo[0], ...(minor ? { minor: true } : {}) } as DrillSpec);
          const cards = d.goal.improv!.cards.filter((c) => LAND_CARDS[c]);
          const ms = marksOf(d);
          expect(ms.length > 0, st.code).toBe(cards.length > 0);
          const ok = (beat: number, midi: number) => cards.every((c) => { const r = checkCard(c, { notes: [{ beat, dur: 0.5, midi }], spans: d.goal.improv!.spans, meter: d.meter || 4, bpm: d.startBpm }); return r.total === 1 && r.ok === 1; });
          for (const m of ms.slice(0, 6)) {
            for (let pc = 0; pc < 12; pc++) expect(m.midis.some((x) => mod12(x) === pc), `${st.code} @${m.beat} ${pc}`).toBe(ok(m.beat, 60 + pc));
            expect(ok(m.beat + LAND_WINDOW, m.midis[0])).toBe(true);
            n++;
          }
        }
    });
    expect(n).toBeGreaterThan(150);
  });
  it('two chords a bar: a group on beat 1 and on beat 3', () => {
    const ms = marksOf(stage('5b', 10));
    expect(ms.length).toBeGreaterThan(20);
    expect(new Set(ms.map((m) => m.beat % 4))).toEqual(new Set([0, 2]));
  });
  it.each(KEYS)('a scale switch in key %i: the first note that changes, on its own head', (key) => {
    const d = switches(key);
    const ms = marksOf(d);
    expect(ms.length).toBe(d.switches!.length);
    for (const m of ms) {
      expect(m.head).toBe(true);
      expect(d.notes.find((n) => n.beat === m.beat && n.pitch === m.midis[0])?.keyNote?.k).toBe('switch');
    }
  });
});

describe('what became of them: the grader’s own reading', () => {
  it.each(KEYS)('key %i: hit in any octave, missed, and a silent change is not judged', (key) => {
    const d = stage('2b', key);
    const miss = (m: { midis: number[] }) => { let p = m.midis[1]; while (m.midis.some((x) => mod12(x) === mod12(p))) p++; return p; };
    const notes = play(d, (m, k) => (k === 1 ? m.midis[0] - 12 : k === 2 ? miss(m) : k === 3 ? null : m.midis[1]));
    const t = analyzeTake(d, d.startBpm, notes);
    const got = takeLandings(d, t)!;
    expect(got.map((x) => x.state)).toEqual(['hit', 'hit', 'missed', 'none', 'hit', 'hit', 'hit']);
    expect(got[1].played).toBe(marksOf(d)[1].midis[0] - 12);
    const card = t.improv!.find((c) => c.card === 'target-ct')!;
    expect([card.ok, card.total]).toEqual([got.filter((x) => x.state === 'hit').length, got.filter((x) => x.state !== 'none').length]);
  });
  it('a note later than the window is not a landing', () => {
    const d = stage('2b');
    expect(takeLandings(d, analyzeTake(d, d.startBpm, play(d, (m) => m.midis[0], 0.2)))!.every((x) => x.state === 'hit')).toBe(true);
    expect(takeLandings(d, analyzeTake(d, d.startBpm, play(d, (m) => m.midis[0], 0.4)))!.some((x) => x.state === 'hit')).toBe(false);
  });
  it('a switch’s note: right is right early or late, a wrong key is a miss', () => {
    const d = switches();
    const ms = 60000 / d.startBpm;
    const tell = marksOf(d)[1];
    const notes = d.notes.map((n) => ({ pitch: n.beat === tell.beat ? n.pitch - 1 : n.pitch, on: (n.beat + 0.1) * ms, off: (n.beat + n.dur) * ms, vel: 70 }) as PlayedNote);
    const got = headResults(marksOf(d), analyzeTake(d, d.startBpm, notes).perNote);
    expect(got.map((x) => x.state)).toEqual(marksOf(d).map((_, k) => (k === 1 ? 'missed' : 'hit')));
  });
});

const render = (d: Drill, o: Partial<Parameters<typeof ImproTake>[0]> = {}) => renderToStaticMarkup(h(ImproTake, { drill: d, heard: null, beat: -1, lang: 'en', colours: false, onColours: () => {}, ...o }));
describe('nothing green or red before the take ends', () => {
  it('while it runs every patch is violet, the coming one darker; only results colour them', () => {
    const marks = marksOf(stage('2b'));
    expect(landStates({ marks }).every((x) => x.state === 'open')).toBe(true);
    expect(landStates({ marks, now: 9 }).map((x) => x.state)).toEqual(['open', 'open', 'open', 'next', 'open', 'open', 'open']);
    const results = landResults(stage('2b'), marks, [{ beat: 0, dur: 0.5, midi: marks[0].midis[0] }, { beat: 4, dur: 0.5, midi: marks[1].midis[0] + 1 }]);
    expect(landStates({ marks, results }).map((x) => x.state)).toEqual(['hit', 'missed', 'open', 'open', 'open', 'open', 'open']);
  });
  it('the legend names what is on the staff: the patch before and during, the tick and the cross after; the switch keeps its default, off', () => {
    const d = stage('2b');
    const heard = marksOf(d).slice(0, 3).map((m, k) => ({ beat: m.beat, midi: m.midis[0] + (k === 1 ? 1 : 0), dur: 0.8 }));
    const ids = (s: string) => [...s.matchAll(/data-legend="([\w-]+)"/g)].map((x) => x[1]);
    expect(ids(render(d))).toEqual(['land']);
    expect(ids(render(d, { heard, beat: 9 }))).toEqual(['land']);
    const m = analyzeTake(d, d.startBpm, play(d, (x, k) => x.midis[0] + (k === 1 ? 1 : 0)));
    expect(ids(render(d, { heard: m.captured, landed: takeLandings(d, m), held: true }))).toEqual(expect.arrayContaining(['land-hit', 'land-missed', 'in', 'out']));
    // (the learner's own switch shows the landings gone by)
    expect(ids(render(d, { heard, beat: 9, colours: true }))).toEqual(expect.arrayContaining(['land', 'land-hit', 'land-missed', 'in', 'out']));
    expect(readFileSync('src/ui/ChartPrefs.tsx', 'utf8')).toContain('txColours: !!settings.txColoursLive');
  });
  it('the words of every legend, in both languages', () => {
    for (const code of ['2b', '3a']) {
      const marks = marksOf(stage(code));
      expect(landLegend({ marks }, 'en').map((x) => x.label)).toEqual(['Land here, any octave']);
      expect(landLegend({ marks }, 'he').map((x) => x.label)).toEqual([code === '2b' ? 'נחתו כאן על אחד מאלה, בכל אוקטבה' : 'נחתו כאן על הצליל הזה, בכל אוקטבה']);
    }
  });
});

describe('the keyboard', () => {
  it('open only where the key signature does not show the notes allowed: blues, a pentatonic, a mode, the minor keys’ raised notes', () => {
    for (const key of KEYS) for (const code of ['0a', '0c', '1b', '1d', '2b', '2u', '3b', '3d', '3u']) expect(scaleHidden(stage(code, key)), `${code} ${key}`).toBe(false);
    for (const key of KEYS) for (const code of ['2a', '3a', '3c', '4c', '5b', '5c']) expect(scaleHidden(stage(code, key)), `${code} ${key}`).toBe(true);
    expect(scaleHidden(stage('4b', 0, { minor: true }))).toBe(true);
  });
  it('closed: a button opens it (remembered on the device) and it shows the notes to land on; open: the scale allowed, no button', () => {
    const closed = render(stage('2b'));
    expect(closed).toContain('data-impro-keys-btn="show"');
    expect(closed).toContain('Show the keyboard');
    expect(closed).not.toContain('data-impro-keys=');
    expect(DEVICE_SETTINGS).toContain('improvKeys');
    const blues = render(stage('2a'));
    expect(blues).toContain('data-impro-keys="C7"');
    expect(blues).toContain('data-impro-keys-what="scale"');
    expect(blues).not.toContain('data-impro-keys-btn');
    for (const key of KEYS) {
      const k = takeKeys(stage('2b', key), 8)!;
      expect(k.what).toBe('notes');
      expect(new Set(k.right.map(mod12))).toEqual(new Set([7, 11, 2].map((x) => mod12(key + x))));
    }
  });
  it('the words speak of marked keys only where keys are marked', () => {
    const says = (d: Drill) => [taskSentence(d), ...passLines(d)].map((x) => `${x.en} ${x.he}`).join(' ');
    STAGES.forEach((st, i) => {
      const d = generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key: 3, tempo: st.tempo[0], ...(st.mode === 'minor' ? { minor: true } : {}) } as DrillSpec);
      if (!keysNeeded(d)) expect(says(d), st.code).not.toMatch(/marked keys|קלידים המסומנים/);
    });
    const b = stage('2b');
    expect(taskSentence({ ...b, goal: { ...b.goal, improv: { ...b.goal.improv!, cards: ['inside'] } } }).en).toBe('Improvise on the notes of the scale.');
    expect(says(stage('3a'))).toMatch(/marked keys/);
  });
  it('one layer: the old keyboard with its two-line legend and the mockup are gone', () => {
    const src = ['src/ui/ImproTake.tsx', 'src/ui/ImprovTranscript.tsx', 'src/engine/improv/stageTask.ts', 'src/feedback.css', 'src/main.tsx'].map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(src).not.toMatch(/HandsKeys|handKeys|impro-legend|HeldLegend|data-impro-target|RingsGallery/);
  });
});
