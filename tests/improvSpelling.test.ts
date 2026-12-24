import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import type { Drill, DrillSpec } from '../src/engine/drills/types';
import { STAGES } from '../src/engine/improv/stageLadder';
import { classifyNotes } from '../src/engine/improv/stageMeasure';
import { givenNotes, takeKeys } from '../src/engine/improv/stageTask';
import { noteOver, takeKeyOf, type TakeKey } from '../src/engine/improv/spelling';
import { transcriptOf } from '../src/engine/improv/transcript';
import { landMarks } from '../src/engine/landing';
import { spellScale } from '../src/engine/keyTheory';
import { keyTonicName } from '../src/engine/keyNames';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { spellAs } from '../src/ui/ScoreView';
import { txSourceOf } from '../src/ui/ImprovTranscript';
import { ImproTake } from '../src/ui/ImproTake';

// Coordinator 2026-12-24: in A minor the raised 7th stood on the staff as A♭. Every name of an improvisation take comes from one place
// (engine/improv/spelling.ts): the chord's own spelling, the scale over it, the raised 6th and 7th of a minor key, a blues' flats.

const mod12 = (n: number) => ((Math.round(n) % 12) + 12) % 12;
const KEYS = Array.from({ length: 12 }, (_, i) => i);
const LETTERS = 'CDEFGAB';
const stage = (code: string, key: number, minor = false, salt = ''): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  return generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key, tempo: STAGES[i].tempo[0], ...(minor ? { minor: true } : {}), ...(salt ? { salt } : {}) } as DrillSpec);
};
const chordAt = (d: Drill, b: number) => d.goal.stage!.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
const over = (d: Drill, sym: RegExp) => d.goal.stage!.scales.find((s) => sym.test(s.sym))!;
const nameIn = (d: Drill, pc: number, s = d.goal.stage!.scales[0]) => noteOver(60 + mod12(pc), s, takeKeyOf(d));
const minorOf = (k: number) => keyTonicName(k, true);

describe('the minor keys, all 12', () => {
  it.each(KEYS)('key %i: the raised 6th and 7th are the raised letter; i, iv, V7 and VI are spelled in thirds', (k) => {
    const d = stage('2c', k, true);
    const key = takeKeyOf(d);
    expect(key.minor).toBe(true);
    const tonic = minorOf(k);
    // (the oracle: the app's scale pages, one letter a degree)
    const melodic = spellScale(tonic, [0, 2, 3, 5, 7, 9, 11]);
    const harmonic = spellScale(tonic, [0, 2, 3, 5, 7, 8, 11]);
    const i = d.goal.stage!.scales[0];
    expect(i.sym).toBe(`${tonic}m`);
    expect(nameIn(d, k + 9)).toBe(melodic[5]);
    expect(nameIn(d, k + 11)).toBe(melodic[6]);
    [0, 2, 3, 5, 7, 8].forEach((x, n) => expect(nameIn(d, k + x)).toBe(harmonic[n]));
    const v = d.goal.stage!.scales.find((s) => mod12(s.root) === mod12(k + 7))!;
    expect(v.sym).toBe(`${harmonic[4]}7`);
    // V7 with its ♭9 and ♭13: 1 3 5 7 9 11 13 over V
    [7, 11, 2, 5, 8, 0, 3].forEach((x, n) => expect(nameIn(d, k + x, v)).toBe([harmonic[4], harmonic[6], harmonic[1], harmonic[3], harmonic[5], harmonic[0], harmonic[2]][n]));
  });
  it('by name: Am G♯ F♯, Cm B♮ A♮, F♯m E♯ D♯, G♯m F𝄪 E♯; over the V7 the ♭9 and ♭13 stay flat', () => {
    const at = (k: number, x: number) => nameIn(stage('2c', k, true), k + x);
    expect([at(9, 11), at(9, 9), at(0, 11), at(0, 9), at(6, 11), at(6, 9), at(8, 11), at(8, 9)]).toEqual(['G♯', 'F♯', 'B', 'A', 'E♯', 'D♯', 'F𝄪', 'E♯']);
    // (over a tonic in melodic minor too, where the scale itself holds it)
    expect(noteOver(67, { root: 8, cts: [8, 11, 3, 5], sym: 'G♯m6', mode: 'melodic-minor' }, { fifths: 5, minor: true })).toBe('F𝄪');
    const am = stage('2c', 9, true);
    const cm = stage('2c', 0, true);
    expect([5, 0].map((pc) => nameIn(am, pc, over(am, /^E7/)))).toEqual(['F', 'C']);
    expect([8, 3].map((pc) => nameIn(cm, pc, over(cm, /^G7/)))).toEqual(['A♭', 'E♭']);
  });
});

describe('the major keys, all 12', () => {
  it.each(KEYS)('key %i: every note of I IV V ii vi is the key’s own letter; a secondary dominant keeps its raised 3rd', (k) => {
    const names = spellScale(keyTonicName(k), [0, 2, 4, 5, 7, 9, 11]);
    for (const code of ['3b', '3d']) {
      const d = stage(code, k);
      for (const s of d.goal.stage!.scales) [0, 2, 4, 5, 7, 9, 11].forEach((x, n) => s.pcs.map(mod12).includes(mod12(k + x)) && expect(nameIn(d, k + x, s), `${s.sym}`).toBe(names[n]));
    }
    // A7 to Dm in C: its C♯
    const key: TakeKey = takeKeyOf(stage('2b', k));
    const root = names[5];
    const third = spellScale(root, [0, 2, 4, 5, 7, 9, 10])[2];
    expect(noteOver(60 + mod12(k + 1), { root: mod12(k + 9), cts: [9, 1, 4, 7].map((x) => mod12(k + x)), sym: `${root}7`, mode: 'phrygian-dominant' }, key)).toBe(third);
  });
  it('the blues keeps its flats, over any of its chords', () => {
    const c = stage('2a', 0);
    for (const sym of [/^C7/, /^F7/, /^G7/]) expect([3, 6, 10].map((pc) => nameIn(c, pc, over(c, sym))), String(sym)).toEqual(['E♭', 'G♭', 'B♭']);
    const e = stage('2a', 4);
    expect([7, 10, 2].map((pc) => nameIn(e, pc, over(e, /^E7/)))).toEqual(['G', 'B♭', 'D']);
  });
  it('an altered dominant: ♭9 and ♭13 flat, ♯9 sharp; a Lydian dominant’s ♯11 sharp', () => {
    const key: TakeKey = { fifths: 0, minor: false };
    const alt = { root: 7, cts: [7, 11, 5], sym: 'G7', mode: 'altered' };
    expect([8, 10, 3].map((pc) => noteOver(60 + pc, alt, key))).toEqual(['A♭', 'A♯', 'E♭']);
    expect(noteOver(60 + 1, { ...alt, mode: 'lydian-dominant' }, key)).toBe('C♯');
  });
});

describe('every stage with written or transcribed notes: one name everywhere', () => {
  const THIRDS: Record<number, number> = { 3: 2, 4: 2, 7: 4, 10: 6, 11: 6 };
  it('the staff, the keyboard, the patches and the chord names agree, in 12 keys, minor and major', () => {
    let heads = 0;
    let written = 0;
    STAGES.forEach((st, i) => {
      for (const minor of st.mode === 'either' ? [false, true] : [st.mode === 'minor'])
        for (const key of KEYS) {
          const d = generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key, tempo: st.tempo[0], ...(minor ? { minor: true } : {}) } as DrillSpec);
          const g = d.goal.stage!;
          const src = txSourceOf(d);
          // a note on every beat, up through the scale and its neighbours, after what the app gives
          const line = g.scales.flatMap((s) => Array.from({ length: Math.round(s.beats) }, (_, k) => ({ beat: s.at + k, dur: 0.9, midi: 60 + ((s.root + k * 3 + key) % 12) })));
          const notes = classifyNotes({ ...g, feel: 'straight' }, [...givenNotes(d), ...line].map((n) => ({ ...n, hand: 'R' as const })), d.notes);
          const t = transcriptOf({ ...g, feel: 'straight' }, notes, { meter: src.meter, key: src.key, mode: 'graded' });
          for (const n of t.piece.notes) {
            const s = chordAt(d, n.start);
            const at = `${st.code} ${key} ${s.sym} ${n.spell}`;
            expect(spellAs(n.midi, n.spell), at).not.toBeNull();
            expect(n.spell, at).toBe(noteOver(n.midi, s, src.key));
            heads++;
            const x = mod12(n.midi - s.root);
            // a chord note stands its own number of letters over the chord's name
            if (s.cts.map(mod12).includes(mod12(n.midi)) && THIRDS[x] !== undefined && !(x === 3 && s.cts.map(mod12).includes(mod12(s.root + 4))) && !/°/.test(s.sym)) expect((LETTERS.indexOf(n.spell![0]) - LETTERS.indexOf(s.sym[0]) + 7) % 7, at).toBe(THIRDS[x]);
            if (x === 0) expect(s.sym.startsWith(n.spell!), at).toBe(true);
          }
          for (const s of g.scales.slice(0, 6)) {
            const k = takeKeys(d, s.at)!;
            for (const m of k.right) expect(k.name(m)).toBe(noteOver(m, s, src.key));
          }
          for (const m of landMarks(d)) m.midis.forEach((x, j) => expect(m.names[j]).toBe(noteOver(x, chordAt(d, m.beat), src.key)));
          // what the stage writes out (a quick study's bars, a left hand): the same name on the drill's own staff
          for (const n of drillPiece(d).piece.notes) if (n.spell) (written++, expect(spellAs(n.midi, n.spell), `${st.code} ${key} ${n.spell}`).not.toBeNull());
        }
    });
    expect(heads).toBeGreaterThan(5000);
    expect(written).toBeGreaterThan(50);
  });
  it('a quick study in A minor writes G♯; the "Why?" line and the keyboard say what the staff says', () => {
    const d = [...Array(40).keys()].map((k) => stage('3q', 9, true, `${k}#1`)).find((x) => x.notes.some((n) => mod12(n.pitch) === 8))!;
    expect(drillPiece(d).piece.notes.filter((n) => mod12(n.midi) === 8).map((n) => n.spell)).toEqual(expect.arrayContaining(['G♯']));
    expect(d.notes.some((n) => n.spell === 'A♭')).toBe(false);
    const x = stage('2c', 9, true);
    const e7 = over(x, /^E7/);
    const html = renderToStaticMarkup(h(ImproTake, { drill: x, heard: [], beat: e7.at + 0.1, lang: 'en', colours: false, onColours: () => {} }));
    expect(html).toContain('>G♯<');
    // (nor in the name a screen reader says)
    expect(html).toContain('aria-label="G♯4"');
    expect(html).not.toContain('A♭');
    const src = txSourceOf(x);
    const t = transcriptOf(x.goal.stage!, classifyNotes(x.goal.stage!, [{ beat: e7.at, dur: 1, midi: 67 }, { beat: e7.at + 1, dur: 1, midi: 71 }]), { meter: 4, key: src.key, mode: 'graded' });
    expect(t.why[0].names).toMatchObject({ note: 'G', want: 'G♯' });
  });
});
