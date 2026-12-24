// The silent hand load and the cause of a drop (docs/SPEC-HAND-LOAD.md §2, §3, §7; owner 2026-12-24): the owner's own examples, each
// cause's pattern, "unclear" when the evidence is thin, the record that goes with a take, and that nothing in practice reads any of it.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { addStrokes, effortOf, fadeTo, loadOf, noEffort, strokesOf, type LoadCtx } from '../src/engine/handLoad';
import { dropCause, type CauseTake } from '../src/engine/diagnose/dropCause';
import { noteHandLoad, resetHandLoad, setHandLoadLearner } from '../src/storage/handLoadLog';
import { drillDetailOf, DETAIL_MAX_CHARS } from '../src/engine/takeDetail';
import { SMALL_STEP, stepCtx, upNps } from '../src/engine/tempo/step';
import { SMALL_STEP_KINDS, smallStepId } from '../src/engine/handRisk';
import { families, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import type { Drill, TakeMetrics } from '../src/engine/drills/types';

const P = families('piano');
const drill = (fam: string, pred: (d: Drill) => boolean): Drill => {
  for (const l of P.find((f) => f.id === fam)!.levels)
    for (let k = 0; k < l.specs.length; k++) {
      const d = specDrills(l, k, 'fifths-up')[0];
      if (d && pred(d)) return d;
    }
  throw new Error(`no drill in ${fam}`);
};
const scaleR = drill('scales', (d) => d.spec.hands === 'R' && d.spec.octaves === 2);
const scaleL = drill('scales', (d) => d.spec.hands === 'L' && d.spec.octaves === 2);

/** A take as the grader leaves it: each written note played on time at ♩ `bpm`, but the ones in `bad`. */
function take(d: Drill, bpm: number, o: { bad?: number[]; vel?: number; legato?: number; verdict?: TakeMetrics['verdict'] } = {}): TakeMetrics {
  const ms = 60_000 / bpm;
  const perNote = d.notes.map((n, i) => {
    const wrong = o.bad?.includes(i);
    return { exp: n, played: { pitch: n.pitch + (wrong ? 1 : 0), on: n.beat * ms, off: (n.beat + n.dur) * ms + (o.legato ?? 0), vel: o.vel ?? 70 }, dev: 0, ok: !wrong };
  });
  return { verdict: o.verdict ?? (o.bad?.length ? 'not' : 'clean'), bpm, nps: 0, accuracy: 1 - (o.bad?.length ?? 0) / d.notes.length, wrong: o.bad?.length ?? 0, missing: 0, hesitations: 0, glitches: [], perNote, src: 'midi', cvR: 0.05, cvL: null, velMean: o.vel ?? 70, timingMean: 0, timingSD: 10 } as unknown as TakeMetrics;
}

describe('load on a hand', () => {
  const ctx: LoadCtx = { best: 8, velNorm: 70, risk: false };
  const load = (d: Drill, bpm: number, n: number, c = ctx, rest = 8) => {
    let e = noEffort();
    let t = 0;
    for (let i = 0; i < n; i++) {
      const ss = strokesOf(take(d, bpm), d.spec.hands as 'R');
      e = addStrokes(e, effortOf(ss, c), t);
      t = e.at + rest;
    }
    return { e: fadeTo(e, t), t };
  };
  it('the owner\'s case: three takes of C major at 60 load a hand with next to nothing', () => {
    expect(loadOf(load(scaleR, 60, 3).e)).toBeLessThan(0.06);
  });
  it('at the hand\'s best speed, take after take, it fills; a rest and the other hand\'s work empty it', () => {
    const bpm = (8 * 60) / (scaleR.notes.length / scaleR.beats);
    const full = load(scaleR, bpm, 30, ctx, 2);
    expect(loadOf(full.e)).toBeGreaterThan(0.3);
    const rested = loadOf(fadeTo(full.e, full.t + 120));
    expect(rested).toBeLessThan(loadOf(full.e) * 0.75);
    expect(rested).toBeGreaterThan(0);
    // more takes, more load; twice as fast, much more
    expect(loadOf(load(scaleR, bpm, 12).e)).toBeGreaterThan(loadOf(load(scaleR, bpm, 4).e));
    expect(loadOf(load(scaleR, bpm, 6).e)).toBeGreaterThan(2 * loadOf(load(scaleR, bpm / 2, 6).e));
  });
  it('force, a held finger, an octave, the same key again and a figure that tires a hand all add; no velocity adds nothing either way', () => {
    const w = (ss: Parameters<typeof effortOf>[0], c = ctx) => effortOf(ss, c).reduce((a, x) => a + x.w, 0);
    const line = (o: Partial<{ vel: number; held: number; keys: (i: number) => number[] }> = {}, gap = 0.2) => Array.from({ length: 16 }, (_, i) => ({ t: i * gap, keys: o.keys?.(i) ?? [60 + (i % 5)], vel: o.vel ?? 70, held: o.held ?? 0 }));
    const base = w(line());
    expect(w(line({ vel: 105 }))).toBeGreaterThan(base * 1.3);
    expect(w(line({ held: 2 }))).toBeGreaterThan(base * 1.3);
    expect(w(line({ keys: (i) => [48 + (i % 5), 60 + (i % 5)] }))).toBeGreaterThan(base * 1.2);
    expect(w(line({ keys: () => [60] }))).toBeGreaterThan(base * 1.2);
    expect(w(line(), { ...ctx, risk: true })).toBeCloseTo(base * 1.5, 5);
    expect(w(line({ vel: 0 }))).toBeCloseTo(base, 5);
  });
  it('only the hand that plays is loaded', () => {
    expect(strokesOf(take(scaleR, 80), 'L')).toEqual([]);
    expect(strokesOf(take(scaleL, 80), 'L').length).toBe(scaleL.notes.length);
  });
});

describe('the cause of a drop', () => {
  const T = (o: Partial<CauseTake> = {}): CauseTake => ({ id: 'a', at: 0, h: 'R', ok: true, nps: 6, ratio: 0.95, err: 0, e1: 0, e2: 0, pos: [], n: 30, deg: [], load: 0.2, cv: null, vel: null, known: 9, ...o });
  const bad = (o: Partial<CauseTake> = {}): CauseTake => T({ ok: false, err: 0.1, e1: 0.05, e2: 0.15, pos: [20, 21, 22], deg: [4], ...o });
  it('load: the errors grow with the load over the visit, and the hand came back after the other one worked', () => {
    const past = [T({ at: 0, load: 0.2 }), bad({ at: 60, load: 0.6, err: 0.05, pos: [3] }), T({ id: 'b', h: 'L', at: 90 }), T({ at: 140, load: 0.4, err: 0 }), bad({ at: 200, load: 0.8, err: 0.12, pos: [9, 10] })];
    expect(dropCause(bad({ at: 260, load: 1, err: 0.2, pos: [17, 28] }), past)).toMatchObject({ k: 'load', drop: true });
  });
  it('theory: new material, the same degree wrong from the first take', () => {
    expect(dropCause(bad({ known: 1, ratio: 0.6, pos: [5], deg: [6] }), [bad({ known: 0, ratio: 0.65, deg: [6], pos: [5] })])).toMatchObject({ k: 'theory' });
  });
  it('reading: a reading item over his level, with stops before notes not met yet', () => {
    expect(dropCause(bad({ ratio: 0.8, read: { over: true, pause: true, timing: true } }), [])).toMatchObject({ k: 'reading' });
  });
  it('technique: the same place breaks at the edge of his speed, in a fresh hand, and holds when slower', () => {
    const past = [T({ at: 0, ratio: 0.6, load: 0.05 }), bad({ at: 60, ratio: 0.97, pos: [14, 15], load: 0.1, err: 0.06 })];
    expect(dropCause(bad({ at: 120, ratio: 0.97, pos: [14, 15], load: 0.12, err: 0.06 }), past)).toMatchObject({ k: 'technique', drop: true });
  });
  it('accident: one note, after a clean take, in a hand that is not loaded', () => {
    expect(dropCause(bad({ pos: [11], err: 0.03, ratio: 0.8 }), [T()])).toMatchObject({ k: 'accident' });
  });
  it('unclear when the evidence is thin or two causes are close; nothing for a clean or a stopped take', () => {
    expect(dropCause(bad({ known: 0 }), [])).toMatchObject({ k: 'unclear', top: 'theory', drop: false });
    expect(dropCause(bad(), [bad({ pos: [2] })])!.k).toBe('unclear');
    expect(dropCause(T(), [bad()])).toBeNull();
    expect(dropCause(bad({ stop: true }), [T()])).toBeNull();
    // a stopped take is no evidence of a cause either: the accident after a clean take stays one
    expect(dropCause(bad({ pos: [11], err: 0.03, ratio: 0.8 }), [T(), bad({ stop: true })])).toMatchObject({ k: 'accident' });
  });
  it('three takes at 60 in C major are never called load, whatever goes wrong in them', () => {
    const past = [T({ ratio: 0.3, load: 0.01 }), bad({ ratio: 0.3, load: 0.02 }), bad({ ratio: 0.3, load: 0.03 })];
    expect(dropCause(bad({ ratio: 0.3, load: 0.04 }), past)!.k).not.toBe('load');
  });
});

describe('the record that goes with the take', () => {
  beforeEach(() => {
    resetHandLoad();
    const it = { ...newItem(scaleR), takes: 12, cleanBpm: 120 };
    setHandLoadLearner(() => ({ items: { [it.itemId]: it } }));
  });
  it('compact, about the notes only, and inside the detail row', () => {
    const m = take(scaleR, 110);
    const hl = noteHandLoad({ drill: scaleR, m, bpm: 110, now: 1_000_000 })!;
    expect(hl).toMatchObject({ v: 1, g: 'scales:scale', c: 'full', x: 9, h2: [0, 0] });
    expect(hl.R![0]).toBe(scaleR.notes.length);
    expect(hl.L).toBeUndefined();
    expect(hl.rr).toBeCloseTo(110 / 120, 1);
    expect(hl.k).toBeUndefined();
    const row = drillDetailOf(scaleR, m, m.perNote.map((x) => x.played!), { bpm: 110, hl })!;
    expect(row.d.hl).toEqual(hl);
    expect(JSON.stringify(row.d.hl).length).toBeLessThan(220);
    expect(JSON.stringify(row).length).toBeLessThan(DETAIL_MAX_CHARS);
    expect(Object.keys(hl).every((k) => ['v', 'R', 'L', 'g', 'rr', 'pr', 'c', 'h2', 'x', 'k', 's', 'm', 't', 'd'].includes(k))).toBe(true);
  });
  it('the load carries over from take to take, a stopped take adds its notes and calls no cause, and a miss gets one', () => {
    let now = 1_000_000;
    const at = (o: Parameters<typeof take>[2] = {}, stop = false) => noteHandLoad({ drill: scaleR, m: take(scaleR, 118, o), bpm: 118, now: (now += 25_000), ...(stop ? { stop } : {}) })!;
    const a = at();
    const b = at({ bad: [3, 4] }, true);
    const c = at();
    expect(b.k).toBeUndefined();
    expect(b.R![2]).toBeGreaterThan(a.R![2]);
    expect(c.R![2]).toBeGreaterThan(b.R![2]);
    expect(at({ bad: [11] })).toMatchObject({ k: 'accident', d: 1 });
  });
  it('no record where there are no two hands to weigh: another instrument, a microphone, nothing matched', () => {
    expect(noteHandLoad({ drill: { ...scaleR, spec: { ...scaleR.spec, instrument: 'guitar' } } as Drill, m: take(scaleR, 80), bpm: 80 })).toBeNull();
    expect(noteHandLoad({ drill: scaleR, m: { ...take(scaleR, 80), src: 'mic' } as TakeMetrics, bpm: 80 })).toBeNull();
    expect(noteHandLoad({ drill: scaleR, m: { ...take(scaleR, 80), perNote: [] } as TakeMetrics, bpm: 80 })).toBeNull();
  });
});

describe('it is silent', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
  it('no coach, no screen and no selection reads the load or the cause: only the log writes it', () => {
    const users = files('src').map((f) => ({ f: f.replace(/\\/g, '/'), s: readFileSync(f, 'utf8') })).filter((x) => /from '.*\/(handLoad|handLoadLog|dropCause)'/.test(x.s)).map((x) => x.f).sort();
    expect(users).toEqual(['src/engine/takeDetail.ts', 'src/storage/handLoadLog.ts', 'src/ui/App.tsx', 'src/ui/Pieces.tsx', 'src/ui/recKeep.ts']);
    for (const f of ['src/ui/App.tsx', 'src/ui/Pieces.tsx', 'src/ui/recKeep.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/dropCause/);
  });
  it('and it says nothing medical anywhere', () => {
    for (const f of ['src/engine/handLoad.ts', 'src/engine/diagnose/dropCause.ts', 'src/storage/handLoadLog.ts', 'src/engine/handRisk.ts', 'scripts/analysis/handLoadReport.py']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\b(pain|injur|tendon|strain)/i);
  });
});

describe('octaves, tremolo and held fingers climb by smaller steps (owner 2026-12-24)', () => {
  const octave = drill('advanced', (d) => d.spec.kind === 'octaves');
  it('the same take from the same tempo: half the step of any other exercise', () => {
    const ctx = (d: Drill) => stepCtx({ ...newItem(d), cleanBpm: 0 }, { npb: 2, now: 0 });
    for (const nps of [2, 4, 7]) for (const q of [0.2, 0.4, 0.7, 1]) {
      const a = upNps(nps, q, ctx(scaleR)) / nps - 1;
      const b = upNps(nps, q, ctx(octave)) / nps - 1;
      expect(b).toBeCloseTo(a * SMALL_STEP, 6);
      expect(b).toBeGreaterThan(0);
    }
  });
  it('the way back to a tempo already played clean is not halved', () => {
    const it = { ...newItem(octave), cleanBpm: 100 };
    const c = stepCtx(it, { npb: 2, now: 0 });
    expect(upNps((97 * 2) / 60, 0.7, c)).toBeGreaterThanOrEqual((100 * 2) / 60 - 1e-9);
  });
  it('every kind named exists in the catalogue, and a plain scale is none of them', () => {
    const kinds = new Set(P.flatMap((f) => f.levels.flatMap((l) => l.specs.map((s) => `${s.family}:${s.kind}`))));
    for (const k of SMALL_STEP_KINDS) expect(kinds.has(k), k).toBe(true);
    expect(smallStepId(scaleR.itemId)).toBe(false);
    expect(smallStepId(octave.itemId)).toBe(true);
  });
});
