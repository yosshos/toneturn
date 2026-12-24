import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { STAGES } from '../src/engine/improv/stageLadder';
import { insidePcs } from '../src/engine/improv/stageMeasure';
import { givenNotes, passLines, scaleHidden, takeKeys } from '../src/engine/improv/stageTask';
import { ImproTake } from '../src/ui/ImproTake';

// Coordinator 2026-12-24: where the app gives a motif or a call to bring back, vary or answer, its own notes are never outside for the
// learner, over the chord they were given on: the raised 7th of a minor motif, a natural 4th under a Lydian. One list (goal.stage.scales
// `given`, read by insidePcs) for the measure, the rule card, the mode check and the colours; the scale shown stays.

const mod12 = (n: number) => ((Math.round(n) % 12) + 12) % 12;
const KEYS = Array.from({ length: 12 }, (_, i) => i);
const stage = (code: string, key: number, minor: boolean, salt: string): Drill => {
  const i = STAGES.findIndex((s) => s.code === code);
  return generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: i, key, tempo: STAGES[i].tempo[0], ...(STAGES[i].feel === 'swing' ? { swing: true } : {}), ...(minor ? { minor: true } : {}), salt } as DrillSpec);
};
type Mat = { beat: number; midi: number; dur: number }[];
const chordAt = (d: Drill, b: number) => d.goal.stage!.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
/** A take whose motif holds a note outside the scale of its chord that no half step resolves (`bad` its places in the motif). */
const withOutside = (code: string, key: number, minor: boolean): { d: Drill; motif: Mat; bad: number[] } | null => {
  for (let k = 0; k < 400; k++) {
    const d = stage(code, key, minor, `${k}#${k + 1}`);
    const motif = givenNotes(d) as Mat;
    const bad = motif.flatMap((n, i) => (!chordAt(d, n.beat).pcs.includes(mod12(n.midi)) && motif[i + 1] && Math.abs(motif[i + 1].midi - n.midi) !== 1 ? [i] : []));
    if (bad.length) return { d, motif, bad };
  }
  return null;
};
/** The learner's bars: the motif again wherever its own chord stands, a chord note on each beat elsewhere. `swap`: another note in the
 *  places `bad`. */
const bringBack = (d: Drill, motif: Mat, bad: readonly number[] = [], swap?: (midi: number, next?: number) => number) => {
  const g = d.goal.stage!;
  const meter = d.meter || 4;
  const ms = 60000 / d.startBpm;
  const len = Math.max(...motif.map((n) => Math.floor(n.beat / meter) + 1)) * meter;
  const out: PlayedNote[] = [];
  const put = (beat: number, midi: number, dur: number) => out.push({ pitch: midi, on: beat * ms, off: (beat + dur * 0.9) * ms, vel: 70 } as PlayedNote);
  let again = 0;
  for (const [a, z] of g.windows)
    for (let b = a; b < z - 1e-6; ) {
      const fits = b + len <= z + 1e-6 && motif.every((n) => chordAt(d, b + n.beat).sym === chordAt(d, n.beat).sym);
      if (fits) {
        motif.forEach((n, i) => put(b + n.beat, swap && bad.includes(i) ? swap(n.midi, motif[i + 1]?.midi) : n.midi, n.dur));
        again++;
        b += len;
      } else {
        const sc = chordAt(d, b);
        for (let k = 0; k < meter; k++) put(b + k, 60 + mod12(sc.root) + [0, 7, 4, 7].map((x) => (x === 4 && sc.cts.includes(mod12(sc.root + 3)) ? 3 : x))[k], 1);
        b += meter;
      }
    }
  expect(again).toBeGreaterThan(0);
  return analyzeTake(d, d.startBpm, out);
};
const inside = (m: ReturnType<typeof bringBack>) => m.improv!.find((c) => c.card === 'inside');

describe('the motif brought back (2c in minor): its raised 7th over the tonic', () => {
  it.each(KEYS)('key %i: inside in both measures and in the colours; another outside note in its place is still outside', (key) => {
    // (C♯, D, D♯, E minor: the motif's range reaches the raised 7th at its very edge, only beside the tonic or not at all)
    const edge = [1, 2, 3, 4].includes(key);
    const found = withOutside('2c', key, true);
    expect(!found).toBe(edge);
    const d0 = stage('2c', key, true, '0#1');
    const x = found ?? { d: d0, motif: givenNotes(d0) as Mat, bad: [1] };
    const back = bringBack(x.d, x.motif);
    expect(back.captured!.filter((n) => n.rule === 'out')).toEqual([]);
    expect(back.stage!.inScale).toBe(1);
    expect(inside(back)).toMatchObject({ pass: true });
    expect(inside(back)!.ok).toBe(inside(back)!.total);
    expect(back.why.en).not.toMatch(/outside|in the scale/i);
    // the control: a note of neither the scale nor the motif, no half step from the next note
    const pcs = new Set([...x.motif.map((n) => mod12(n.midi)), ...chordAt(x.d, 0).pcs.map(mod12)]);
    const stray = (midi: number, next?: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => midi - k).find((p) => !pcs.has(mod12(p)) && (next === undefined || Math.abs(next - p) !== 1))!;
    const wrong = bringBack(x.d, x.motif, x.bad, stray);
    expect(wrong.captured!.some((n) => n.rule === 'out')).toBe(true);
    expect(wrong.stage!.inScale).toBeLessThan(1);
    expect(inside(wrong)!.ok).toBeLessThan(inside(wrong)!.total);
  });
});

describe('every stage that gives material to use, in every key, minor and major', () => {
  const CODES: [string, boolean][] = [['0b', false], ['0b', true], ['1c', false], ['1c', true], ['2c', false], ['2c', true], ['6d', false]];
  it.each(CODES)('%s (minor %s): what the app gave is inside over its own chord, and nothing else is let in', (code, minor) => {
    let extra = 0;
    for (const key of KEYS)
      for (let k = 0; k < 8; k++) {
        const d = stage(code, key, minor, `${k}#${k + 1}`);
        const g = d.goal.stage!;
        const given = givenNotes(d);
        for (const n of given) expect(insidePcs(chordAt(d, n.beat)), `${code} ${key} @${n.beat}`).toContain(mod12(n.midi));
        for (const s of g.scales) {
          const over = new Set(given.filter((n) => chordAt(d, n.beat).sym === s.sym).map((n) => mod12(n.midi)));
          for (const pc of insidePcs(s)) expect(s.pcs.includes(pc) || over.has(pc)).toBe(true);
          expect(s.pcs.some((pc) => s.given?.includes(pc))).toBe(false);
          extra += s.given?.length ?? 0;
        }
        // the keyboard still shows the scale alone; the words say what else is inside, and only when something is
        const keys = takeKeys(d, g.windows[0][0])!;
        const sc = chordAt(d, g.windows[0][0]);
        if (keys.what === 'scale') expect(new Set(keys.right.map(mod12))).toEqual(new Set(sc.pcs.map(mod12)));
        const words = passLines(d).find((x) => x.id === 'inside' || x.id === 'scale')!;
        const has = g.scales.some((s) => s.given?.length);
        expect(/own notes/.test(words.en)).toBe(has);
        expect(/צלילי (המוטיב|הקריאה)/.test(words.he)).toBe(has);
        expect(/marked keys/.test(words.en)).toBe(scaleHidden(d));
      }
    // (a major call or a major 2c motif holds the scale's own notes only)
    expect(extra > 0).toBe(minor || code === '6d');
  });
  it('a stage that gives a passage to play on from, and one that gives nothing, let nothing in', () => {
    for (const [code, minor] of [['1b', true], ['2q', true], ['3q', true], ['4q', true], ['0a', true], ['2b', false], ['4b', true]] as const)
      for (let k = 0; k < 12; k++) expect(stage(code, k, minor, `${k}#1`).goal.stage!.scales.some((s) => s.given), code).toBe(false);
  });
  it('the major motif under a Lydian (6d): its natural 4th is not a missed mode', () => {
    let seen = 0;
    for (const key of KEYS) {
      const x = withOutside('6d', key, false);
      if (!x) continue;
      seen++;
      const spans = x.d.goal.stage!.modes!;
      const sym = chordAt(x.d, 0).sym;
      for (const s of spans.filter((y) => y.sym === sym)) for (const pc of chordAt(x.d, s.at).given ?? []) expect(s.cts).toContain(pc);
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('it only lets notes in: no line that passed before can fall (random lines, graded with the list and without it)', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const rank = { clean: 2, almost: 1, not: 0 } as Record<string, number>;
    let helped = 0;
    for (const [code, minor] of CODES)
      for (let k = 0; k < 40; k++) {
        const d = stage(code, k % 12, minor, `${k}#${k + 1}`);
        const g = d.goal.stage!;
        const bare: Drill = { ...d, goal: { ...d.goal, stage: { ...g, scales: g.scales.map(({ given: _g, ...s }) => s), ...(g.modes ? { modes: g.modes.map((m) => ({ ...m, cts: m.cts.filter((pc) => !g.scales.some((s) => s.sym === m.sym && s.given?.includes(pc))) })) } : {}) } } };
        const ms = 60000 / d.startBpm;
        const notes: PlayedNote[] = [];
        for (const [a, z] of g.windows) for (let b = a; b < z - 1e-6; b += rnd() < 0.3 ? 0.5 : 1) {
          const sc = chordAt(d, b);
          const pool = rnd() < 0.8 ? insidePcs(sc) : KEYS;
          const at = b - (rnd() < 0.15 ? 0.3 : 0);
          notes.push({ pitch: 60 + pool[Math.floor(rnd() * pool.length)], on: at * ms, off: (at + 0.5) * ms, vel: 70 } as PlayedNote);
        }
        const [now, was] = [analyzeTake(d, d.startBpm, notes), analyzeTake(bare, d.startBpm, notes)];
        expect(now.stage!.inScale).toBeGreaterThanOrEqual(was.stage!.inScale - 1e-9);
        expect(now.stage!.strong).toEqual(was.stage!.strong);
        expect(inside(now)?.ok ?? 0).toBeGreaterThanOrEqual(inside(was)?.ok ?? 0);
        now.captured!.forEach((n, i) => was.captured![i].rule === 'in' && expect(n.rule).toBe('in'));
        expect(rank[now.verdict]).toBeGreaterThanOrEqual(rank[was.verdict]);
        if (now.stage!.inScale > was.stage!.inScale + 1e-9) helped++;
      }
    expect(helped).toBeGreaterThan(5);
  });
  it('on screen after the take nothing the app gave is red', () => {
    const x = withOutside('2c', 0, true)!;
    const m = bringBack(x.d, x.motif);
    const html = renderToStaticMarkup(h(ImproTake, { drill: x.d, heard: m.captured!, landed: null, held: true, beat: -1, lang: 'en', colours: false, onColours: () => {} }));
    expect(html).toContain('data-legend="in"');
    expect(html).not.toContain('data-legend="out"');
  });
});
