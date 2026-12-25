// B5 (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §5): the improvisation ladder — the stage table per level, the generator in
// every key and mode, and the measures on synthetic takes (a good line, wrong chord tones, rushed time, a broken line,
// a repeated chorus, calls, the motif, swung eighths in a straight feel).
import { declaredModes } from '../src/engine/drills/channel';
import { describe, expect, it } from 'vitest';
import { STAGES, ladderOf, stageOfStep, stageRunsIn, cardsFor } from '../src/engine/improv/stageLadder';
import { chordSym, genImprovStage, improvStageFamily, stageForm, unseenChart, stream, degreeWalk } from '../src/engine/improv/stageGen';
import { measureStage, stageFactors, stageChips, sharedShare, stageLineRef, STAGE_LIMITS } from '../src/engine/improv/stageMeasure';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { RULE_CARDS } from '../src/engine/ruleCards';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import '../src/engine/topics';
import { stageStepId, stagePlayLevel } from '../src/engine/improv/stageLadder';
import { areaBar } from '../src/engine/practice/levelBar';
import { requiredKeys, stepInfo } from '../src/engine/practice/keyState';
import { families } from '../src/engine/drills/plan';
import { openKeyRungs } from '../src/engine/drills/keyIndex';
import { SUB_AREAS } from '../src/engine/subAreas';
import type { SubGates } from '../src/engine/practice/subGate';
import { soloSpec } from './helpers/stagePerfect';
import { STAGE_PLACEMENT } from '../src/engine/improv/stageLadder';
import { stageScaleLine } from '../src/engine/improv/stageGen';
import { improvChecks } from '../src/engine/drills/analyze';
import { cardKept } from '../src/engine/ruleCards';
import { techDifficulty } from '../src/engine/ladderFacts';
import { testedLevelIds } from '../src/engine/ladderFacts';
import { classifyForm } from '../src/engine/rotation';
import { constraintsFor } from '../src/engine/drills/variationAxes';
import { stageHarmony } from '../src/engine/improv/stageGen';
import { STAGE_BEYOND_L8 } from '../src/engine/improv/stageLadder';
import { shadowShown } from '../src/engine/improv/stageMeasure';
import { unitStarts } from '../src/engine/testUnits';
import { levelTestUnits } from './levelTest/reach';
import { BEYOND_L8 } from '../src/engine/contentTier';
import { standardById } from '../src/engine/standardsLib';

const spec = (i: number, key = 0, minor = false, salt?: string): DrillSpec => ({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, ...(minor ? { minor: true } : {}), ...(STAGES[i].feel === 'swing' ? { swing: true } : {}), ...(salt ? { salt } : {}) });
const idx = (code: string) => STAGES.findIndex((s) => s.code === code);

/** A line that keeps a stage: on every beat a chord tone of the chord there, eighths between from the scale. */
function goodLine(d: Drill, bpm: number, o: { k?: number; swing?: boolean; wrongCt?: boolean; offset?: number; perBeat?: number; skipBars?: number[]; transpose?: (bar: number) => number } = {}): PlayedNote[] {
  const g = d.goal.stage!;
  const beatMs = 60000 / bpm;
  const k = o.k ?? 1;
  const out: PlayedNote[] = [];
  const meter = d.meter || 4;
  let prev = 72;
  for (const [a, z] of g.windows) {
    for (let b = a; b < z - 1e-6; b += 1) {
      const bar = Math.floor(b / meter);
      if (o.skipBars?.includes(bar)) continue;
      const sc = g.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
      const pick = (pcs: number[], near: number) => {
        let best = near;
        let dist = 99;
        for (let p = 62; p <= 84; p++) if (pcs.includes(((p % 12) + 12) % 12) && Math.abs(p - near) < dist && p !== near) (best = p), (dist = Math.abs(p - near));
        return best;
      };
      const nonCt = sc.pcs.filter((x) => !sc.cts.includes(x));
      const tgt = g.targets?.find((t) => Math.abs(t.at - b) < 1e-6)?.pcs;
      const onPcs = o.wrongCt && nonCt.length ? nonCt : tgt ?? sc.cts;
      const p1 = pick(onPcs, prev) + (o.transpose ? o.transpose(bar) : 0);
      const p2 = pick(sc.pcs, p1);
      prev = p2;
      const sw = o.swing ? 2 / 3 : 0.5;
      const t1 = (b * beatMs) / k + (o.offset ?? 0);
      const t2 = ((b + sw) * beatMs) / k + (o.offset ?? 0);
      out.push({ pitch: p1, on: t1, off: t1 + beatMs * 0.45, vel: 70 });
      if ((o.perBeat ?? 2) >= 2) out.push({ pitch: p2, on: t2, off: t2 + beatMs * 0.3, vel: 64 });
    }
  }
  return out;
}
/** The written left hand, played exactly. */
// the written part as written: a swung stage's offbeats (the LH's Charleston and anticipations) land swung (expTimeMs)
const lhOf = (d: Drill, bpm: number): PlayedNote[] => d.notes.filter((n) => n.hand === 'L').map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + (n.dur * 0.9 * 60000) / bpm, vel: 60 }));

describe('the stage table (§5.3, §5.4)', () => {
  it('has lines stages at every level L0–L8, 4–7 a level, with given and unseen stages', () => {
    for (let L = 0; L <= 8; L++) {
      const xs = ladderOf(L, 'lines');
      expect(xs.length, `L${L}`).toBeGreaterThanOrEqual(4);
      expect(xs.length, `L${L}`).toBeLessThanOrEqual(7);
      expect(xs.some((x) => x.stage.given), `L${L} given`).toBe(true);
      expect(xs.some((x) => !x.stage.given), `L${L} unseen`).toBe(true);
      // an unseen chart at every level (Q8, W1)
      expect(xs.some((x) => x.stage.form.kind === 'unseen'), `L${L} unseen chart`).toBe(true);
    }
  });
  it('vocabulary "use it" stages L2–L8 carry the use-card ladder (todays-lick → lick-three)', () => {
    const v = STAGES.filter((s) => s.sub === 'vocabulary');
    expect(v.map((s) => s.level)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(v.map((s) => s.cards[0])).toEqual(['todays-lick', 'todays-lick', 'use-lick', 'lick-every-4', 'lick-new-key', 'lick-varied', 'lick-three']);
  });
  it('the challenge rises inside the ladder: tempo targets and notes a bar never fall level to level', () => {
    for (let L = 1; L <= 8; L++) {
      const top = (l: number) => Math.max(...ladderOf(l).filter((x) => x.stage.form.kind !== 'std' || x.stage.code !== '8c').map((x) => x.stage.tempo[1]));
      expect(top(L), `L${L}`).toBeGreaterThanOrEqual(top(L - 1));
      expect(Math.min(...ladderOf(L).map((x) => x.stage.minPerBar))).toBeGreaterThanOrEqual(Math.min(...ladderOf(L - 1).map((x) => x.stage.minPerBar)));
    }
    // choruses grow 1 → 2 → 3 (W2)
    expect(Math.max(...ladderOf(2).map((x) => x.stage.choruses))).toBeGreaterThanOrEqual(2);
    expect(Math.max(...ladderOf(8).map((x) => x.stage.choruses))).toBe(3);
    // every stage starts below its target (a tempo ladder; the ballad is its own band)
    for (const s of STAGES) expect(s.tempo[0], s.code).toBeLessThan(s.tempo[1]);
  });
  it('every card is a real rule card with an English and a Hebrew name (rule ids never render)', () => {
    for (const s of STAGES) for (const c of s.cards.flatMap((x) => x.split('|'))) {
      expect(RULE_CARDS[c], `${s.code} ${c}`).toBeTruthy();
      expect(RULE_CARDS[c].name.en && RULE_CARDS[c].name.he).toBeTruthy();
    }
  });
  it('no minor stage before Level 4 (Trinity) and modes follow §5.6', () => {
    for (const s of STAGES) if (s.mode === 'minor') expect(s.level, s.code).toBeGreaterThanOrEqual(4);
    expect(stageRunsIn(STAGES[idx('4b')], true)).toBe(true);
    expect(stageRunsIn(STAGES[idx('4b')], false)).toBe(false);
    expect(stageRunsIn(STAGES[idx('0a')], true)).toBe(true);
  });
  it('step ids are k-istage-<n> and round-trip', () => {
    const fam = improvStageFamily();
    expect(fam.levels.length).toBe(STAGES.length);
    fam.levels.forEach((l, i) => expect(stageOfStep(l.id)?.i).toBe(i));
  });
  it('a | card rotates take by take', () => {
    const s = STAGES[idx('5a')];
    expect(cardsFor(s, 0)).toContain('enc-ab');
    expect(cardsFor(s, 1)).toContain('enc-ba');
  });
});

describe('the generator (every stage, every key, both modes)', () => {
  it('builds a drill for every stage in all 12 keys, with a chart, spans, windows and the LH under middle C (rootless: under the split)', () => {
    for (let i = 0; i < STAGES.length; i++)
      for (let key = 0; key < 12; key++)
        for (const minor of [false, true]) {
          if (!stageRunsIn(STAGES[i], minor)) continue;
          const d = genImprovStage(soloSpec(spec(i, key, minor, 'abc')));
          // in Improvisation the same take without the comping hand: every note played is the line
          const right = genImprovStage(spec(i, key, minor, 'abc'));
          expect([right.notes.filter((n) => n.hand === 'L').length, right.goal.stage!.split, right.freeAbove], STAGES[i].code).toEqual([0, undefined, right.goal.free ? undefined : 0]);
          expect([right.itemId, right.beats, right.startBpm, right.chart], STAGES[i].code).toEqual([d.itemId, d.beats, d.startBpm, d.chart]);
          expect(d.beats, STAGES[i].code).toBeGreaterThan(0);
          expect(d.chart?.length).toBe(Math.round(d.beats / (d.meter || 4)));
          expect(d.chart!.every((c) => c && !c.includes('undefined'))).toBe(true);
          expect(d.goal.improv?.spans.length).toBeGreaterThan(0);
          expect(d.goal.stage!.windows.length).toBeGreaterThan(0);
          expect(d.goal.stage!.scales.length).toBeGreaterThan(0);
          // the comping hand sits under middle C (a spec without a rung serves the first one, the root: SPEC-LH-COMP-AXIS
          // §3.1), the soloing right hand above its split
          for (const n of d.notes) if (n.hand === 'L') expect(n.pitch, STAGES[i].code).toBeLessThan(60);
          if (STAGES[i].lh === undefined) expect(d.goal.stage!.split, STAGES[i].code).toBe(60);
          expect(d.startBpm).toBe(STAGES[i].tempo[0]);
        }
  });
  it('the item id never depends on the salt (fresh content keeps one item: tempo memory and passes)', () => {
    for (const code of ['0u', '1b', '1c', '2c', '3u', '4d', '1a']) {
      const i = idx(code);
      expect(genImprovStage(spec(i, 2, false, 'x1')).itemId).toBe(genImprovStage(spec(i, 2, false, 'y2')).itemId);
    }
  });
  it('unseen charts are fresh per salt, start and end on the tonic, a dominant before the end, secondaries resolve', () => {
    const charts = new Set<string>();
    for (let k = 0; k < 20; k++) {
      const c = unseenChart(['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'V7/ii', 'V7/vi'], 16, 1, stream(`s${k}`));
      charts.add(c);
      const bars = c.split(' | ');
      expect(bars[0]).toBe('Cmaj7');
      expect(bars[15]).toBe('Cmaj7');
      expect(bars[14]).toBe('G7');
      bars.forEach((b, j) => {
        if (b === 'A7') expect(bars[j + 1]).toBe('Dm7');
        if (b === 'E7') expect(bars[j + 1]).toBe('Am7');
      });
    }
    expect(charts.size).toBeGreaterThan(10);
  });
  it('forms transpose: the ii–V–I in F, the blues in B♭, a standard (changes only) in E', () => {
    expect(genImprovStage(spec(idx('3d'), 5)).chart!.slice(0, 4)).toEqual(['Gm7', 'C7', 'Fmaj7', 'Fmaj7']);
    expect(genImprovStage(spec(idx('2a'), 10)).chart![0]).toBe('B♭7');
    const f = stageForm(STAGES[idx('5b')], 4, false);
    expect(f.std).toBe('rhythm-a');
    expect(f.spans[0].root).toBe(4);
  });
  it('the scale per chord rotates take by take from Level 5 (never on a Harris stage)', () => {
    const modes = new Set<string>();
    for (let k = 0; k < 12; k++) modes.add(genImprovStage(spec(idx('7e'), 0, false, `r${k}`)).goal.stage!.scales.find((s) => s.sym.startsWith('G7'))!.mode);
    expect(modes.size).toBeGreaterThan(1);
    for (const s of genImprovStage(spec(idx('7d'), 0, false, 'r1')).goal.stage!.scales) expect(s.mode).toBe('');
  });
  it('calls: four 2-bar calls played by the band, answer windows after each; the motif and the quick study', () => {
    const d = genImprovStage(spec(idx('1c'), 0, false, 'q'));
    expect(d.listen!.windows.length).toBe(4);
    expect(d.goal.stage!.calls!.length).toBe(4);
    expect(d.goal.stage!.calls!.every((c) => c.notes.length >= 3)).toBe(true);
    const m = genImprovStage(spec(idx('2c'), 0, false, 'q'));
    expect(m.goal.stage!.motif!.length).toBeGreaterThanOrEqual(3);
    const q = genImprovStage(spec(idx('3q'), 0, false, 'q'));
    expect(q.notes.filter((n) => n.hand === 'R').length).toBeGreaterThan(4);
    expect(q.goal.stage!.windows[0][0]).toBe(16);
    expect(declaredModes(q)).toEqual(['staff']);
    // range of a 6th (9 semitones) in 3q's given bars
    const ps = q.notes.filter((n) => n.hand === 'R').map((n) => n.pitch);
    expect(Math.max(...ps) - Math.min(...ps)).toBeLessThanOrEqual(9);
  });
  it('degree walks stay in the scale and in range', () => {
    const w = degreeWalk(2, false, 5, 2, 4, stream('w'));
    const D = [2, 4, 6, 7, 9, 11, 1];
    for (const n of w) expect(D).toContain(n.midi % 12);
    expect(Math.max(...w.map((n) => n.midi)) - Math.min(...w.map((n) => n.midi))).toBeLessThanOrEqual(5);
  });
});

describe('the measures on synthetic takes', () => {
  const bpm = 100;
  it('a good line on 3d: chord tones on the strong beats, in scale, unbroken, in time: no stage factor, chips all ok', () => {
    const d = genImprovStage(spec(idx('3d'), 0, false));
    const played = goodLine(d, bpm, { swing: true });
    const m = measureStage(d.goal.stage!, bpm, played, 4);
    expect(m.strong.ok).toBe(m.strong.of);
    expect(m.inScale).toBeGreaterThan(0.95);
    expect(m.thinBars).toBe(0);
    expect(Math.abs(m.tempoRatio! - 1)).toBeLessThan(0.01);
    expect(m.swing!).toBeGreaterThan(1.6);
    expect(stageFactors(m, d.goal.stage!, bpm)).toEqual([]);
    expect(stageChips(m, d.goal.stage!, bpm).filter((c) => !c.ok)).toEqual([]);
  });
  it('wrong chord tones: the strong beats miss, and the factor names the count against the target', () => {
    const d = genImprovStage(spec(idx('3d'), 0, false));
    const m = measureStage(d.goal.stage!, bpm, goodLine(d, bpm, { swing: true, wrongCt: true }), 4);
    expect(m.strong.ok / m.strong.of).toBeLessThan(STAGE_LIMITS.strongCt);
    const f = stageFactors(m, d.goal.stage!, bpm);
    const s = f.find((x) => x.en.startsWith('Strong beats'))!;
    expect(s.sev).toBeGreaterThanOrEqual(1);
    expect(s.en).toMatch(/Strong beats: \d+ of \d+ chord tones, aim \d+/);
    expect(s.he).toMatch(/פעמות חזקות/);
  });
  it('rushed time: a line 6% fast reads as rushing, with both tempos named', () => {
    const d = genImprovStage(spec(idx('3d'), 0, false));
    const m = measureStage(d.goal.stage!, bpm, goodLine(d, bpm, { swing: true, k: 1.06 }), 4);
    expect(m.tempoRatio!).toBeGreaterThan(1.04);
    const f = stageFactors(m, d.goal.stage!, bpm).find((x) => x.en.startsWith('Rushing'))!;
    expect(f.en).toContain('♩106');
    expect(f.en).toContain('♩100');
    const slow = measureStage(d.goal.stage!, bpm, goodLine(d, bpm, { swing: true, k: 0.94 }), 4);
    expect(stageFactors(slow, d.goal.stage!, bpm).some((x) => x.en.startsWith('Dragging'))).toBe(true);
  });
  it('a constant latency offset is not rushing', () => {
    const d = genImprovStage(spec(idx('3d'), 0, false));
    const m = measureStage(d.goal.stage!, bpm, goodLine(d, bpm, { swing: true, offset: 40 }), 4);
    expect(Math.abs(m.tempoRatio! - 1)).toBeLessThan(STAGE_LIMITS.tempoRush);
  });
  it('a broken line: empty bars are named', () => {
    const d = genImprovStage(spec(idx('4c'), 0, false));
    const m = measureStage(d.goal.stage!, bpm, goodLine(d, bpm, { swing: true, skipBars: [2, 3, 9] }), 4);
    expect(m.thinBars).toBe(3);
    expect(stageFactors(m, d.goal.stage!, bpm).some((x) => x.en.startsWith('Gaps: 3 bars'))).toBe(true);
  });
  it('chorus variety: two identical choruses fail, a transposed second chorus too (same shapes), a new line passes', () => {
    const d = genImprovStage(spec(idx('3a'), 0, false));
    const g = d.goal.stage!;
    const one = goodLine(d, bpm, { swing: true });
    const half = one.filter((n) => (n.on * bpm) / 60000 < g.chorusBeats - 0.25);
    const copy = [...half, ...half.map((n) => ({ ...n, on: n.on + (g.chorusBeats * 60000) / bpm, off: (n.off ?? n.on) + (g.chorusBeats * 60000) / bpm }))];
    const m = measureStage(g, bpm, copy, 4);
    expect(m.repeatShare!).toBeGreaterThanOrEqual(STAGE_LIMITS.repeatShare);
    expect(stageFactors(m, g, bpm).some((x) => x.en.startsWith('Chorus 2 repeats chorus 1'))).toBe(true);
    // a second chorus of other shapes: quarter notes on chord tones only
    const other = [...half, ...goodLine(d, bpm, { swing: true, perBeat: 1 }).filter((n) => (n.on * bpm) / 60000 >= g.chorusBeats - 0.25)];
    expect(measureStage(g, bpm, other, 4).repeatShare!).toBeLessThan(STAGE_LIMITS.repeatShare);
  });
  it('swung eighths in a straight feel are named on a feel stage (1a straight turn)', () => {
    let i = 0;
    let d: Drill;
    do d = genImprovStage(spec(idx('1a'), 0, false, `f${i++}`));
    while (d.goal.stage!.feel !== 'straight');
    const m = measureStage(d.goal.stage!, 90, goodLine(d, 90, { swing: true }), 4);
    expect(m.swing!).toBeGreaterThan(STAGE_LIMITS.straightHi);
    expect(stageFactors(m, d.goal.stage!, 90).some((x) => x.en.startsWith('Swung eighths'))).toBe(true);
    const ok = measureStage(d.goal.stage!, 90, goodLine(d, 90), 4);
    expect(stageFactors(ok, d.goal.stage!, 90).some((x) => x.en.startsWith('Swung'))).toBe(false);
  });
  it('calls: answers in time count; an echo or silence does not', () => {
    const d = genImprovStage(spec(idx('1c'), 0, false, 'c'));
    const g = d.goal.stage!;
    const good = measureStage(g, 80, goodLine(d, 80, { swing: true }), 4);
    expect(good.answers!.ok).toBe(4);
    expect(good.contGap!).toBeLessThanOrEqual(STAGE_LIMITS.contGap);
    // echo: the call's notes again, in the answer bars
    const echo: PlayedNote[] = g.calls!.flatMap((c) => c.notes.map((n) => ({ pitch: n.midi, on: ((n.beat + 8) * 60000) / 80, off: ((n.beat + 8.4) * 60000) / 80, vel: 64 })));
    const me = measureStage(g, 80, echo, 4);
    expect(me.answers!.ok).toBe(0);
    expect(stageFactors(me, g, 80).some((x) => x.en.startsWith('Answered 0 of 4'))).toBe(true);
  });
  it('the motif: brought back by shape counts', () => {
    const d = genImprovStage(spec(idx('2c'), 0, false, 'm'));
    const g = d.goal.stage!;
    const mo = g.motif!;
    // the motif's first three notes again, transposed, in bars 3, 5 and 7
    const played: PlayedNote[] = [];
    for (const bar of [2, 4, 6]) mo.slice(0, 3).forEach((n) => played.push({ pitch: n.midi + 2, on: ((n.beat + bar * 4) * 60000) / 90, off: ((n.beat + bar * 4 + 0.4) * 60000) / 90, vel: 64 }));
    expect(measureStage(g, 90, played, 4).motifBack!).toBeGreaterThanOrEqual(2);
    expect(measureStage(g, 90, [], 4).motifBack).toBe(0);
  });
  it('novelty: a line equal to a reference is named (a memorised line is practice only)', () => {
    const d = genImprovStage(spec(idx('3d'), 0, false));
    const line = goodLine(d, bpm, { swing: true });
    const g = { ...d.goal.stage!, refs: [stageLineRef(d.goal.stage!, bpm, line)] };
    const m = measureStage(g, bpm, line, 4);
    expect(m.novelty!).toBeGreaterThanOrEqual(STAGE_LIMITS.novelty);
    expect(stageFactors(m, g, bpm).some((x) => /the same as a line you played before/.test(x.en))).toBe(true);
    // (the chorus variety check still reads shapes: a line moved a fifth is the same shape)
    expect(sharedShare([60, 62, 64, 65, 67], [70, 72, 74, 75, 77])).toBe(1);
  });
  it('analyzeTake: the stage measures ride on the take, a good line with the written LH is clean, rushing is not', () => {
    const d = genImprovStage(spec(idx('3d'), 0, false));
    const played = [...goodLine(d, bpm, { swing: true }), ...lhOf(d, bpm)];
    const m = analyzeTake(d, bpm, played);
    expect(m.stage).toBeTruthy();
    if (m.verdict !== 'clean') console.log(m.why, m.improv, m.accuracy, m.wrong, m.missing, m.stage);
    expect(m.verdict).toBe('clean');
    const rushed = [...goodLine(d, bpm, { swing: true, k: 1.07 }), ...lhOf(d, bpm)];
    const r = analyzeTake(d, bpm, rushed);
    expect(r.verdict).not.toBe('clean');
    expect(r.why.en).not.toBe('');
  });
  it('analyzeTake: wrong chord tones on a 0c I–V take name what was played', () => {
    const d = genImprovStage(spec(idx('3b'), 0, false));
    const r = analyzeTake(d, bpm, [...goodLine(d, bpm, { wrongCt: true }), ...lhOf(d, bpm)]);
    expect(r.verdict).not.toBe('clean');
  });
});

describe('every stage, played: the written part exactly plus a line in its free bars', () => {
  it('never a written note missing or a note wrong (the left hand, the given bars, the call bars), the measures ride on the take', () => {
    const bad: string[] = [];
    STAGES.forEach((st, i) => {
      for (const minor of [false, true]) {
        if (!stageRunsIn(st, minor)) continue;
        const d = genImprovStage(spec(i, 0, minor));
        const bpm = d.startBpm;
        const written = d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + (n.dur * 0.9 * 60000) / bpm, vel: 60 }));
        const m = analyzeTake(d, bpm, [...written, ...goodLine(d, bpm, { swing: d.goal.stage!.feel === 'swing' })].sort((a, b) => a.on - b.on));
        if (m.missing || m.wrong || !m.stage) bad.push(`${st.code}${minor ? 'm' : ''}: ${m.missing} missing, ${m.wrong} wrong`);
      }
    });
    expect(bad).toEqual([]);
  });
});

describe('sub-area credit and the key session', () => {
  it('a passed stage lands in the Improvisation level bar: Lines cells fill key by key', () => {
    const T = Date.UTC(2026, 11, 1, 9);
    const at = STAGES.findIndex((s) => s.sub === 'lines' && s.level === 1 && s.mode !== 'minor' && s.given);
    const keys = requiredKeys('lines', 1);
    expect(keys.length).toBeGreaterThan(0);
    const before = areaBar({ area: 'improv', level: 0, next: 1, learner: { passes: [], now: T } });
    expect(before.segs.find((s) => s.id === 'lines')!.cells.every((c) => c.mark === 'left')).toBe(true);
    const step = stageStepId(at);
    expect(stepInfo(step)?.sub).toBe('lines');
    expect(stepInfo(step)?.tier).toBe(1);
    const passes = keys.filter((k) => !k.minor).map((k, j) => ({ exerciseId: step, tier: 1, key: k.pc, at: T - (j + 1) * 3_600_000 }));
    const after = areaBar({ area: 'improv', level: 0, next: 1, learner: { passes, now: T } });
    const lines = after.segs.find((s) => s.id === 'lines')!;
    expect(lines.cells.filter((c) => c.mark === 'ready').length).toBe(passes.length);
  });
  it('key session: the frontier stage opens in the key at the Lines gate, one at a time (no flag: build item 6)', () => {
    const P = families('piano');
    const gates = Object.fromEntries(SUB_AREAS.map((s) => [s.id, 2])) as SubGates;
    const maj = openKeyRungs(P, 0, 'major', 2, { instrument: 'piano', gates }).built.filter((b) => b.rung.fam === 'k-istage');
    expect(maj.length).toBe(1);
    expect(maj[0].rung.id).toBe(stageStepId(0));
    expect(maj[0].lvl.specs.every((sp) => !(sp as { minor?: boolean }).minor)).toBe(true);
    // a minor row plays only stages that run in minor, as their minor twins
    const g5 = Object.fromEntries(SUB_AREAS.map((s) => [s.id, 5])) as SubGates;
    const mi = openKeyRungs(P, 9, 'minor', 5, { instrument: 'piano', gates: g5 }).built.filter((b) => b.rung.fam === 'k-istage');
    expect(mi.length).toBe(1);
    expect(mi[0].lvl.specs.every((sp) => (sp as { minor?: boolean }).minor)).toBe(true);
  });
});

describe('B1: a rest bar is not a thin bar (docs/REVIEW-IMPROV-LADDER-2026-12-13.md I1)', () => {
  const bpm = 90;
  /** The bars a correct rest-bar take leaves silent: the third bar of every four, inside the windows (after a phrase of 2 bars). */
  const restBarsOf = (d: Drill): number[] => {
    const g = d.goal.stage!;
    const meter = d.meter || 4;
    const out: number[] = [];
    let n = 0;
    for (const [a, z] of g.windows) for (let b = a; b < z - 1e-6; b += meter, n++) if (n % 4 === 2) out.push(Math.round(b / meter));
    return out;
  };
  for (const code of ['1a', '2b', '3a']) {
    it(`${code}: a take with a whole silent bar between phrases has no thin bar, no gap factor, and keeps the rest-bar card`, () => {
      expect(STAGES[idx(code)].cards).toContain('rest-bar');
      for (let k = 0; k < 4; k++) {
        const d = genImprovStage(spec(idx(code), 0, false, `rb${k}`));
        const g = d.goal.stage!;
        expect(g.restBars, code).toBe(true);
        const skip = restBarsOf(d);
        expect(skip.length).toBeGreaterThan(0);
        const played = goodLine(d, bpm, { swing: g.feel === 'swing', skipBars: skip });
        const m = measureStage(g, bpm, played, d.meter || 4);
        expect(m.thinBars, `${code} thin`).toBe(0);
        expect(stageFactors(m, g, bpm).filter((f) => /^Gaps|stopped/.test(f.en)), code).toEqual([]);
        expect(stageChips(m, g, bpm).find((c) => c.id === 'line')!.ok).toBe(true);
        // the same silent bars on a stage without the card are still thin (the exemption is the card's, not general)
        const thin = measureStage({ ...g, restBars: undefined } as typeof g, bpm, played, d.meter || 4);
        expect(thin.thinBars, `${code} without the card`).toBe(skip.length);
      }
    });
    it(`${code}: a take full of empty bars still faults (two in a row, a bar at the start, more than 1 in 4)`, () => {
      const d = genImprovStage(spec(idx(code), 0, false, 'rbx'));
      const g = d.goal.stage!;
      const meter = d.meter || 4;
      const first = Math.round(g.windows[0][0] / meter);
      const bars = g.windows.reduce((s, [a, z]) => s + Math.round((z - a) / meter), 0);
      const sw = g.feel === 'swing';
      // the first bar silent: no phrase before it
      const m1 = measureStage(g, bpm, goodLine(d, bpm, { swing: sw, skipBars: [first] }), meter);
      expect(m1.thinBars).toBe(1);
      expect(stageFactors(m1, g, bpm).some((f) => f.en.startsWith('Gaps: 1 bar'))).toBe(true);
      // two silent bars in a row: the second is not a rest after a phrase
      const m2 = measureStage(g, bpm, goodLine(d, bpm, { swing: sw, skipBars: [first + 2, first + 3] }), meter);
      expect(m2.thinBars).toBe(1);
      // every other bar silent: far more than 1 in 4
      const every = Array.from({ length: bars }, (_, i) => first + i).filter((b) => (b - first) % 2 === 1);
      const m3 = measureStage(g, bpm, goodLine(d, bpm, { swing: sw, skipBars: every }), meter);
      expect(m3.thinBars).toBe(every.length - Math.floor(bars / 4));
      expect(stageFactors(m3, g, bpm).some((f) => f.en.startsWith('Gaps:'))).toBe(true);
      // nothing played at all
      expect(stageFactors(measureStage(g, bpm, [], meter), g, bpm).length).toBeGreaterThan(0);
    });
  }
  it('the whole take goes through analyzeTake: a rest-bar take on 2b is not named as gaps', () => {
    const d = genImprovStage(spec(idx('2b'), 0, false, 'an'));
    const played = [...goodLine(d, bpm, { skipBars: restBarsOf(d) }), ...lhOf(d, bpm)];
    const m = analyzeTake(d, bpm, played);
    expect(m.why.en).not.toMatch(/Gaps/);
  });
});

describe('B9 / Q18: trading fours (6c) Beyond Level 8, its id kept (owner 2026-12-14, option B)', () => {
  it('6c keeps index 34 (step k-istage-35) and sits Beyond L8 (content tier 9), playing as L8 material', () => {
    expect(idx('6c')).toBe(34);
    expect(stageStepId(idx('6c'))).toBe('k-istage-35');
    expect(STAGE_BEYOND_L8).toBe(BEYOND_L8);
    expect(STAGES[idx('6c')].level).toBe(STAGE_BEYOND_L8);
    expect(stagePlayLevel(STAGES[idx('6c')])).toBe(8);
    expect(ladderOf(STAGE_BEYOND_L8).map((x) => x.stage.code)).toEqual(['6c']);
    expect(ladderOf(8).map((x) => x.stage.code)).not.toContain('6c');
    expect(stepInfo('k-istage-35')?.tier).toBe(BEYOND_L8);
    const d = genImprovStage(spec(idx('6c'), 0));
    expect(d.goal.stage!.level).toBe(8);
  });
  it('the path rates 6c above every other stage (diploma content: the vocabulary stages too)', () => {
    const d = (code: string) => techDifficulty(stageStepId(idx(code)))!;
    expect(STAGE_PLACEMENT['k-istage-35']).toBe(d('6c'));
    for (const s of STAGES) if (s.code !== '6c') expect(d('6c'), s.code).toBeGreaterThan(d(s.code));
    expect(d('6c')).toBeLessThanOrEqual(1900);
  });
});

describe('B12: the light Barry Harris intro at Level 5 (5e, appended)', () => {
  const i5e = idx('5e');
  it('is appended (index 58, step k-istage-59), an L5 lines stage over the major ii–V–I with the Harris card only', () => {
    expect(i5e).toBe(58);
    expect(stageStepId(i5e)).toBe('k-istage-59');
    const st = STAGES[i5e];
    expect(st.level).toBe(5);
    expect(st.sub).toBe('lines');
    expect(st.cards).toEqual(['harris']);
    expect(st.form).toEqual({ kind: 'chart', text: 'Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | Cmaj7 | Cmaj7' });
    expect(st.name.en && st.name.he).toBeTruthy();
    expect(ladderOf(5).map((x) => x.stage.code)).toEqual(['5a', '5b', '5c', '5d', '5q', '5u', '5e']);
    expect(stepInfo('k-istage-59')?.sub).toBe('lines');
    expect(stepInfo('k-istage-59')?.tier).toBe(5);
  });
  it('asks a lighter Harris share than the card\'s own 85 % from L6 (an app choice, 75 %)', () => {
    expect(RULE_CARDS.harris.pass).toBe(0.85);
    expect(STAGES[i5e].cardPass).toEqual({ harris: 0.75 });
    for (const code of ['6a', '6e', '7a', '7d', '7f', '8a', 'v8']) expect(STAGES[idx(code)].cardPass, code).toBeUndefined();
    expect(cardKept('harris', { ok: 8, total: 10 }, { harris: 0.75 })).toBe(true);
    expect(cardKept('harris', { ok: 8, total: 10 })).toBe(false);
    expect(cardKept('harris', { ok: 7, total: 10 }, { harris: 0.75 })).toBe(false);
  });
  it('no modes, no scale names, no blue notes, no subs in any key: the chord tones and the steps between them', () => {
    for (let key = 0; key < 12; key++)
      for (const salt of ['a', 'b', 'c']) {
        const d = genImprovStage(spec(i5e, key, false, salt));
        const g = d.goal.stage!;
        expect(g.level).toBe(5);
        expect(g.scales.every((x) => x.mode === ''), `key ${key}`).toBe(true);
        expect(stageScaleLine(g, 'en')).toEqual([]);
        expect(stageScaleLine(g, 'he')).toEqual([]);
        // the chart is the plain ii–V–I in the key (no substitution; the held I is one span a bar), two choruses of 8 bars
        const roots = d.goal.improv!.spans.map((x) => ((x.root - key) % 12 + 12) % 12);
        expect(roots).toEqual([2, 7, 0, 0, 2, 7, 0, 0, 2, 7, 0, 0, 2, 7, 0, 0]);
        // no blue note: the shown notes are the chord's own scale (a major ii–V–I has no ♭3 / ♭5 of the key)
        for (const x of g.scales) expect(x.pcs.includes(((key + 3) % 12)) && x.root === key, `key ${key} ${x.sym}`).toBe(false);
        expect(d.goal.improv!.pass).toEqual({ harris: 0.75 });
        expect(d.goal.improv!.cards).toEqual(['harris']);
      }
  });
  it('a take that keeps the Harris rules 75–85 % of the time passes the card on 5e, and the same take fails it at the card\'s own share', () => {
    const bpm = 100;
    const d = genImprovStage(spec(i5e, 0, false, 'share'));
    const base = goodLine(d, bpm, { swing: true });
    // break offbeats one by one (a tritone leap off the beat: not a chord tone, not a step into the next) until the share
    // of kept notes sits between 75 % and 85 %
    let found = false;
    for (let k = 1; k < base.length && !found; k++) {
      let n = 0;
      const played = base.map((p, j) => (j % 2 === 1 && n++ < k ? { ...p, pitch: p.pitch + 6 } : p));
      const c = improvChecks(d, bpm, played).find((x) => x.card === 'harris')!;
      const share = c.ok / c.total;
      if (share >= 0.75 && share < 0.85) {
        found = true;
        expect(c.pass).toBe(true);
        const plain = { ...d, goal: { ...d.goal, improv: { ...d.goal.improv!, pass: undefined } } };
        expect(improvChecks(plain, bpm, played).find((x) => x.card === 'harris')!.pass).toBe(false);
      }
    }
    expect(found).toBe(true);
  });
  it('the path rates 5e last of L5 (after 5u, before 6a)', () => {
    const d = (code: string) => techDifficulty(stageStepId(idx(code)))!;
    // 5e, 6f, 6g are rated inside their level's band since 2026-12-19 (path.ts pianoRating, inTierOffset.ts): the order below is the spec
    expect(d('5e')).toBeGreaterThan(d('5u'));
    expect(d('5e')).toBeLessThan(d('6a'));
  });
});

describe('B9 / B12: the level test places the stages one level below the lines step', () => {
  const fam = improvStageFamily();
  const proven = (start: number) => new Set([...testedLevelIds(fam.levels, start, techDifficulty)].map((id) => STAGES[stageOfStep(id)!.i].code));
  it('a T7–T8 lines step (35) proves every L0–L5 lines stage, 5e included, and 6a, 6b; never 6c or a stage above L6', () => {
    const p = proven(35);
    for (const s of STAGES) if (s.sub === 'lines' && s.level <= 5) expect(p.has(s.code), s.code).toBe(true);
    expect(p.has('6a') && p.has('6b')).toBe(true);
    expect(p.has('6c')).toBe(false);
    // the vocabulary stages are rated in their own level's band since 2026-12-19 (docs/AUDIT-RATING-TIER.md; before, the
    // index put them at 1700–1809): a start that proves L6 proves the vocabulary stages of L0–L5 too, by the order of record
    for (const s of STAGES) if (s.level >= 7 || (s.sub === 'vocabulary' && s.level >= 6)) expect(p.has(s.code), s.code).toBe(false);
  });
  it('a T6 step (27) leaves all of L5 open, 5e too; a T5 step (21) leaves L4 open', () => {
    const p6 = proven(27);
    for (const s of STAGES) if (s.sub === 'lines') expect(p6.has(s.code), s.code).toBe(s.level <= 4);
    const p5 = proven(21);
    for (const s of STAGES) if (s.sub === 'lines') expect(p5.has(s.code), s.code).toBe(s.level <= 3);
  });
});

describe('B10: the new stages, appended (4e a modal tune at L4, 6f a ballad in tempo at L6)', () => {
  const i4e = idx('4e');
  const i6f = idx('6f');
  const stdOf = (d: Drill) => d.goal.improv!.spans;
  it('are appended after 5e (index 59 = k-istage-60, index 60 = k-istage-61), lines stages at L4 and L6; L5 and L8 keep 7', () => {
    expect([i4e, i6f]).toEqual([59, 60]);
    expect([stageStepId(i4e), stageStepId(i6f)]).toEqual(['k-istage-60', 'k-istage-61']);
    expect(ladderOf(4).map((x) => x.stage.code)).toEqual(['4a', '4b', '4c', '4d', '4q', '4u', '4e']);
    expect(ladderOf(6).map((x) => x.stage.code).slice(0, 6)).toEqual(['6a', '6b', '6d', '6e', '6u', '6f']);
    expect(ladderOf(5).length).toBe(7);
    expect(ladderOf(8).length).toBe(7);
    expect(stepInfo('k-istage-60')).toMatchObject({ sub: 'lines', tier: 4 });
    expect(stepInfo('k-istage-61')).toMatchObject({ sub: 'lines', tier: 6 });
    for (const i of [i4e, i6f]) {
      expect(STAGES[i].name.en && STAGES[i].name.he, STAGES[i].code).toBeTruthy();
      // no Harris card: the rotation, the subs (6f) and the colour goal run
      expect(STAGES[i].cards.includes('harris')).toBe(false);
      // changes only, from standards.ts (no melody)
      const f = STAGES[i].form;
      expect(f.kind).toBe('std');
      if (f.kind === 'std') for (const id of f.ids) expect((standardById(id) !== undefined), id).toBe(true);
    }
  });
  it('4e: a 32-bar modal tune in every minor key, the centre moving at the bridge (bar 17) and back (bar 25)', () => {
    expect(STAGES[i4e].mode).toBe('minor');
    expect(stageRunsIn(STAGES[i4e], false)).toBe(false);
    const seen = new Set<string>();
    for (let key = 0; key < 12; key++)
      for (const salt of ['a', 'b', 'c', 'd']) {
        const form = stageForm(STAGES[i4e], key, true, salt);
        seen.add(form.std!);
        expect(form.bars, `${key} ${form.std}`).toBe(32);
        expect(classifyForm(form.spans, form.meter).kind).toBe('modal');
        const rootAt = (bar: number) => form.spans.find((x) => bar * 4 >= x.at - 1e-6 && bar * 4 < x.at + x.beats - 1e-6)!.root;
        // the tune's centre is the key's tonic (dorian), the bridge another centre, then the top again
        expect(rootAt(0)).toBe(key);
        expect(rootAt(16)).not.toBe(rootAt(15));
        expect(rootAt(24)).toBe(key);
        const d = genImprovStage(spec(i4e, key, true, salt));
        // L4: no substitution (subs open at L5), the default-scale tier 1 rotation, shells on half notes
        expect(stdOf(d).length).toBe(form.spans.length);
        expect(d.goal.stage!.level).toBe(4);
        expect(d.goal.phrase).toBeTruthy();
        expect(d.beats).toBe(32 * 4);
      }
    expect([...seen].sort()).toEqual(['modal-a', 'so-what']);
  });
  it('6f: Misty in a major key, My Funny Valentine in a minor key, one chorus at the ballad band', () => {
    expect(STAGES[i6f].tempo).toEqual([56, 72]);
    expect(STAGES[i6f].choruses).toBe(1);
    for (let key = 0; key < 12; key++) {
      expect(stageForm(STAGES[i6f], key, false, 'x').std).toBe('misty');
      expect(stageForm(STAGES[i6f], key, true, 'x').std).toBe('valentine');
      for (const minor of [false, true]) {
        const d = genImprovStage(spec(i6f, key, minor, `k${key}`));
        expect(d.startBpm).toBe(56);
        expect(d.beats).toBe(8 * 4);
        expect(d.goal.stage!.level).toBe(6);
        // the chart's tonic is the key (Misty's E♭maj7, Valentine's Cm moved to the key)
        expect(stageForm(STAGES[i6f], key, minor, 'x').spans[0].root).toBe(key);
      }
    }
  });
  it('6f takes the level\'s substitutions on its solo chorus (from L5, standards included); 4e none (L4)', () => {
    let subs = 0;
    for (let key = 0; key < 12; key++)
      for (const minor of [false, true]) {
        const form = stageForm(STAGES[i6f], key, minor, 'x');
        subs += stageHarmony(STAGES[i6f], form, key, false).h.filter((x) => x.sub).length;
        const f4 = stageForm(STAGES[i4e], key, true, 'x');
        expect(stageHarmony(STAGES[i4e], f4, key, false).h.some((x) => x.sub)).toBe(false);
      }
    expect(subs).toBeGreaterThan(0);
  });
  it('both are open to the constraint rotation (B11) at their level, and 6f carries the colour goal (B6)', () => {
    for (const i of [i4e, i6f]) {
      const d = genImprovStage(spec(i, 2, STAGES[i].mode === 'minor', 'con'));
      expect(constraintsFor(d.goal.stage!, { harris: false, acquired: true }).length, STAGES[i].code).toBeGreaterThan(0);
    }
    let colour = 0;
    for (let key = 0; key < 12; key++) colour += genImprovStage(spec(i6f, key, key % 2 === 1, `c${key}`)).goal.stage!.colour?.length ?? 0;
    expect(colour).toBeGreaterThan(0);
  });
  it('the path rates 4e inside L4 (after 4q, before 4u: a T6 start proves it with L4) and 6f last of L6 (after 6u, before 7a)', () => {
    const d = (code: string) => techDifficulty(stageStepId(idx(code)))!;
    expect(STAGE_PLACEMENT['k-istage-60']).toBe(d('4e'));
    // 5e, 6f, 6g are rated inside their level's band since 2026-12-19 (path.ts pianoRating, inTierOffset.ts): the order below is the spec
    expect(d('4e')).toBeGreaterThan(d('4q'));
    expect(d('4e')).toBeLessThan(d('4u'));
    expect(d('6f')).toBeGreaterThan(d('6u'));
    expect(d('6f')).toBeLessThan(d('7a'));
  });
  it('the level test: a T6 start (27) proves 4e with the rest of L4; a T7–T8 start (35) proves 4e and leaves 6f open', () => {
    const fam = improvStageFamily();
    const proven = (start: number) => new Set([...testedLevelIds(fam.levels, start, techDifficulty)].map((id) => STAGES[stageOfStep(id)!.i].code));
    expect(proven(27).has('4e')).toBe(true);
    expect(proven(21).has('4e')).toBe(false);
    expect(proven(35).has('4e')).toBe(true);
    expect(proven(35).has('6f')).toBe(false);
  });
});

describe('Q18 option B (owner 2026-12-14): 6g AABA at L6 with the form check, 8f distant keys at L8, 7 stages a level', () => {
  const i6g = idx('6g');
  const i8f = idx('8f');
  it('are appended after 6f (index 61 = k-istage-62, index 62 = k-istage-63); no id moved; L6 and L8 hold 7 each', () => {
    expect([i6g, i8f]).toEqual([61, 62]);
    expect(STAGES.length).toBe(63);
    expect([stageStepId(i6g), stageStepId(i8f)]).toEqual(['k-istage-62', 'k-istage-63']);
    // the ids of the earlier appends stay where they were
    expect(['5e', '4e', '6f'].map(idx)).toEqual([58, 59, 60]);
    expect(ladderOf(6).map((x) => x.stage.code)).toEqual(['6a', '6b', '6d', '6e', '6u', '6f', '6g']);
    expect(ladderOf(8).map((x) => x.stage.code)).toEqual(['8a', '8b', '8c', '8d', '8e', '8u', '8f']);
    for (let L = 0; L <= 8; L++) expect(ladderOf(L).length, `L${L}`).toBeLessThanOrEqual(7);
    expect(stepInfo('k-istage-62')).toMatchObject({ sub: 'lines', tier: 6 });
    expect(stepInfo('k-istage-63')).toMatchObject({ sub: 'lines', tier: 8 });
    for (const i of [i6g, i8f]) {
      const st = STAGES[i];
      expect(st.name.en && st.name.he, st.code).toBeTruthy();
      // the approved Hebrew terms: רמה for level, never דרגה; סולם for key; the name starts in Hebrew (a Latin first letter
      // turns a dir="auto" line left to right)
      expect(st.name.he).not.toMatch(/דרגה/);
      expect(st.name.he).toMatch(/^[\u0590-\u05FF]/);
      // changes only, from standards.ts (no melody)
      expect(st.form.kind).toBe('std');
      if (st.form.kind === 'std') for (const id of st.form.ids) expect((standardById(id) !== undefined), id).toBe(true);
    }
    expect(STAGES[i8f].name).toEqual({ en: 'Distant keys', he: 'סולמות רחוקים' });
  });
  it('6g: rhythm changes, the whole 32-bar AABA (public domain, 1930) in every major key, the bridge at bar 17', () => {
    const st = STAGES[i6g];
    expect(st.form).toEqual({ kind: 'std', ids: ['rhythm-full'] });
    expect(st.checks).toEqual(['form']);
    expect(standardById('rhythm-full')!.part.en).toBe('Whole form (AABA)');
    for (let key = 0; key < 12; key++) {
      const d = genImprovStage(spec(i6g, key, false, `f${key}`));
      expect(d.beats).toBe(32 * 4);
      const g = d.goal.stage!;
      expect(g.level).toBe(6);
      expect(g.sections).toEqual([
        { at: 0, beats: 32, bridge: false },
        { at: 32, beats: 32, bridge: false },
        { at: 64, beats: 32, bridge: true },
        { at: 96, beats: 32, bridge: false },
      ]);
      // the bridge starts on III7 of the key (rhythm changes: D7 in B♭)
      expect(d.goal.improv!.spans.find((x) => Math.abs(x.at - 64) < 1e-6)!.root % 12).toBe((key + 4) % 12);
    }
  });
  describe('the form check (shadow): sections kept, the bridge entry at bar 17', () => {
    const bpm = 120;
    const d = genImprovStage(spec(i6g, 0, false, 'form'));
    const g = d.goal.stage!;
    const shadowOf = (played: PlayedNote[]) => measureStage(g, bpm, played, 4).shadow;
    const item = (played: PlayedNote[], id: string) => shadowOf(played).find((s) => s.id === id)!;
    it('a line that follows the changes keeps all 4 sections and lands the bridge', () => {
      const good = goodLine(d, bpm, { swing: true });
      expect(item(good, 'form')).toMatchObject({ value: 4, target: 4, ok: true, of: 4 });
      expect(item(good, 'bridge')).toMatchObject({ value: 1, target: 1, ok: true, bar: 17 });
    });
    /** Lost in the form: the line of the first A (bars 1–8) played again over the bridge (bars 17–24), as if still in A. */
    const lostLine = (): PlayedNote[] => {
      const beatMs = 60000 / bpm;
      const good = goodLine(d, bpm, { swing: true });
      const inBars = (n: PlayedNote, a: number, z: number) => n.on >= a * 4 * beatMs - 1 && n.on < z * 4 * beatMs - 1;
      const shift = 64 * beatMs;
      return [...good.filter((n) => !inBars(n, 16, 24)), ...good.filter((n) => inBars(n, 0, 8)).map((n) => ({ ...n, on: n.on + shift, off: n.off === null ? null : n.off + shift }))].sort((a, b) => a.on - b.on);
    };
    it('lost in the form (the A’s line again over the bridge): 3 of 4 sections, the entry missed', () => {
      const lost = lostLine();
      expect(item(lost, 'form')).toMatchObject({ value: 3, ok: false });
      expect(item(lost, 'bridge')).toMatchObject({ value: 0, ok: false });
      const m = measureStage(g, bpm, lost, 4);
      expect(shadowShown(m, bpm)!.met).toBe(false);
      // never a discouraging zero: the missed entry reads as its target, the bar named (in its own isolate in Hebrew)
      const only = (id: string) => shadowShown({ ...m, shadow: m.shadow.filter((s) => s.id === id) }, bpm)!.lines[0];
      const br = only('bridge');
      expect(br.en).toBe('Target: enter the bridge (bar 17) on a guide tone: count the sections and hear the new key coming');
      expect(br.he).toContain('גשר');
      expect(br.he).toContain('⁨17⁩');
      const fm = only('form');
      expect(fm.en).toBe('Form: 3 of 4 sections kept · target all 4 — Count the sections: eight bars each');
      expect(fm.he).toBe('צורה: ⁨3⁩ מתוך ⁨4⁩ חלקים נשמרו, יעד כל ⁨4⁩ — ספרו את החלקים: שמונה תיבות כל אחד');
    });
    it('a silent bridge is a lost section; an anticipation of the bridge chord, held over, lands the entry', () => {
      const silent = goodLine(d, bpm, { swing: true, skipBars: [16, 17, 18, 19, 20, 21, 22, 23] });
      expect(item(silent, 'form').value).toBe(3);
      expect(item(silent, 'bridge').value).toBe(0);
      // the bridge's chord (III7) tone half a beat early, held over the bar line, then silence until beat 2
      const beatMs = 60000 / bpm;
      const cts = g.scales.find((s) => Math.abs(s.at - 64) < 1e-6)!.cts;
      const root = g.scales.find((s) => Math.abs(s.at - 64) < 1e-6)!.root;
      const third = cts.find((pc) => [3, 4].includes(((pc - root) % 12 + 12) % 12))!;
      const p = 72 + third;
      // (a swung "and" of 4: two thirds into the beat)
      const ant: PlayedNote = { pitch: p, on: (63 + 2 / 3) * beatMs, off: 65 * beatMs, vel: 70 };
      const before = goodLine(d, bpm, { swing: true }).filter((n) => n.on < 63.4 * beatMs || n.on >= 66 * beatMs);
      expect(item([...before, ant].sort((a, b) => a.on - b.on), 'bridge').value).toBe(1);
    });
    it('shadow only: the form items never change a factor or the verdict', () => {
      const lost = [...lostLine(), ...lhOf(d, bpm)];
      const plain = { ...d, goal: { ...d.goal, stage: { ...g, sections: undefined } } };
      const a = analyzeTake(d, bpm, lost);
      const b = analyzeTake(plain, bpm, lost);
      expect(a.verdict).toBe(b.verdict);
      expect(a.why).toEqual(b.why);
      const m = measureStage(g, bpm, lost, 4);
      expect(stageFactors(m, g, bpm)).toEqual(stageFactors({ ...m, shadow: [] }, g, bpm));
      expect(STAGE_LIMITS.formSection).toBe(0.75);
    });
    it('only a stage with the form check carries sections (6g today)', () => {
      const withForm = STAGES.filter((s) => s.checks.includes('form')).map((s) => s.code);
      expect(withForm).toEqual(['6g']);
      expect(genImprovStage(spec(idx('7a'), 0)).goal.stage!.sections).toBeUndefined();
    });
  });
  it('8f: Coltrane changes and the half-step-up bridge alternate take by take, all 12 major keys, tonic = key', () => {
    const st = STAGES[i8f];
    expect(st.mode).toBe('major');
    const group = (id: string) => standardById(id)!.group;
    for (let key = 0; key < 12; key++) {
      const seq: string[] = [];
      for (let t = 0; t < 4; t++) {
        // turnOf(salt): try salts until each turn is seen (the turn is the salt's hash mod a big number)
        const f = stageForm(st, key, false, `t${key}-${t}`);
        seq.push(f.std!);
        // the chart's tonic is the key (Giant Steps' B, the subs' C, the AABA's B♭ moved there)
        expect(f.spans.some((x) => x.root % 12 === key && x.iv.join() === '0,4,7,11'), `${key} ${f.std}`).toBe(true);
        if (f.std !== 'coltrane-subs') expect(f.spans[0].root % 12, `${key} ${f.std}`).toBe(key);
        if (f.std === 'fast-aaba-cycle') {
          // bar 9: the A section's tonic a half step up (B♭ → B), then the cycle down and home
          const at = (bar: number) => f.spans.find((x) => bar * 4 >= x.at - 1e-6 && bar * 4 < x.at + x.beats - 1e-6)!.root % 12;
          expect(at(10), `${key} half step up`).toBe((key + 1) % 12);
          expect(at(24), `${key} home`).toBe(key);
        }
      }
      for (const id of seq) expect(['coltrane', 'bebop']).toContain(group(id));
    }
    // the two kinds alternate in the id list (turn % 4)
    if (st.form.kind === 'std') expect(st.form.ids.map(group)).toEqual(['coltrane', 'bebop', 'coltrane', 'bebop']);
  });
  it('8f: no substitution over Coltrane changes (they are the reharmonisation); the half-step form takes L8 subs', () => {
    let subsAaba = 0;
    for (let key = 0; key < 12; key++)
      for (const id of ['giant-slow', 'coltrane-subs', 'fast-aaba-cycle']) {
        const st = STAGES[i8f];
        let form;
        let k = 0;
        do form = stageForm(st, key, false, `s${key}-${k++}`);
        while (form.std !== id && k < 200);
        expect(form.std).toBe(id);
        const n = stageHarmony(st, form, key, false).h.filter((x) => x.sub).length;
        if (id === 'fast-aaba-cycle') subsAaba += n;
        else expect(n, `${id} ${key}`).toBe(0);
      }
    expect(subsAaba).toBeGreaterThan(0);
  });
  it('the path rates 6g after 6f, last of L6 (before 7a), and 8f last of L8 (after 8u)', () => {
    const d = (code: string) => techDifficulty(stageStepId(idx(code)))!;
    // 5e, 6f, 6g are rated inside their level's band since 2026-12-19 (path.ts pianoRating, inTierOffset.ts): the order below is the spec
    expect(STAGE_PLACEMENT['k-istage-63']).toBe(d('8f'));
    expect(d('6g')).toBeGreaterThan(d('6f'));
    expect(d('6f')).toBeGreaterThan(d('6u'));
    expect(d('6g')).toBeLessThan(d('7a'));
    for (const s of STAGES) if (s.sub === 'lines' && s.level === 8 && s.code !== '8f') expect(d('8f'), s.code).toBeGreaterThan(d(s.code));
    expect(d('8f')).toBeLessThan(d('6c'));
  });
  it('the level test never marks 6c done: no placed level of a unit holding the stages proves it (by number or by rating), nor 6f, 6g, 8f', () => {
    const fam = improvStageFamily();
    const starts = new Set<number>();
    for (const tracks of [['jazz'], ['classical', 'jazz'], ['classical']] as const)
      for (const mic of [false, true])
        for (const u of levelTestUnits('piano', { tracks, mic }))
          if (u.steps.some((s) => s.family === 'k-istage'))
            for (const level of [...u.levels, 8]) {
              const n = unitStarts('keys', { units: [{ level, families: ['k-istage'], how: 'placed' }] })['k-istage'];
              if (n !== undefined) starts.add(n);
            }
    expect(starts.size).toBeGreaterThan(0);
    for (const n of starts) {

      const p = new Set([...testedLevelIds(fam.levels, n, techDifficulty)].map((id) => STAGES[stageOfStep(id)!.i].code));
      for (const code of ['6c', '6f', '6g', '8f']) expect(p.has(code), `start ${n} ${code}`).toBe(false);
    }
  });
});

// SPEC-CONTENT-PREREQ B.4 (§10 test 7): the known engine reads a stage's level through its step's content tier and
// sub-area; an appended stage that shifts the index placement fails here instead of drifting silently
describe('stage pin: every stage step carries its declared level and sub-area', () => {
  it('contentTier(stageStepId(i)) === STAGES[i].level and STEP_SUB[stageStepId(i)] === STAGES[i].sub', async () => {
    const { contentTier } = await import('../src/engine/contentTier');
    const { STEP_SUB } = await import('../src/engine/subAreas');
    const off = STAGES.flatMap((st, i) => {
      const id = stageStepId(i);
      return contentTier(id) === st.level && STEP_SUB[id] === st.sub ? [] : [`${st.code} ${id}: tier ${contentTier(id)} sub ${STEP_SUB[id]} (declared ${st.level} ${st.sub})`];
    });
    expect(off).toEqual([]);
  });
});

describe('chord names agree with the key signature', () => {
  it('in G♭ every root is flat, C♭ included, as on the staff and the keyboard (it said F♯ over six flats)', () => {
    expect([0, 2, 4, 5, 7, 9, 11].map((d) => chordSym((6 + d) % 12, [0, 4, 7], 6))).toEqual(['G♭', 'A♭', 'B♭', 'C♭', 'D♭', 'E♭', 'F']);
  });
  it('no key mixes: a flat key names no sharp root of its scale, a sharp key no flat one', () => {
    for (let k = 0; k < 12; k++) {
      const names = [0, 2, 4, 5, 7, 9, 11].map((d) => chordSym((k + d) % 12, [0, 4, 7], k)).join(' ');
      expect(/♯/.test(names) && /♭/.test(names), `${k}: ${names}`).toBe(false);
      expect(new Set(names.split(' ').map((x) => x[0])).size, `${k}: ${names}`).toBe(7);
    }
  });
});
