// Owner 2026-12-21, "Echo timing" (memory level-test-order-2026-12-21; AUDIT-BY-EAR §4.2; SPEC-LEVEL-TEST-ADAPTIVE §3.3): a by-ear
// echo starts with a free answer (own time, own pulse); only then does a click come, at the engine's slow start, and it climbs
// by the engine's step. Never straight to the step's target (the level test asked ♩72–79 in the next bar at once).
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { echoCallOf, echoGroups, echoRounds, isEchoCall, VOICED_EAR_KINDS } from '../src/engine/drills/echoFree';
import { analyzeFree, hasQuarters, hasRubato, rubatoStage, RUBATO_CLEAN, tempoChipSteps, withStageTake } from '../src/engine/drills/rubato';
import { newItem } from '../src/engine/drills/ladder';
import { itemTargetBpm } from '../src/engine/drills/plan';
import { startBpm } from '../src/engine/tempo/firstTempo';
import { SLOW_START_BPM, stretchTryBpm, testProbeBpm, echoProbeBpm } from '../src/engine/tempo/start';
import { MAELZEL } from '../src/engine/tempo/step';
import { echoesBefore, echoProbeDrill, echoProbeOf } from '../src/engine/levelTest/echo';
import type { Drill, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

const kEar = catalog().find((f) => f.id === 'k-ear')!;
const specs = kEar.levels.flatMap((l) => l.specs.map((sp) => ({ lv: l.id, sp })));
const echoSpecs = specs.filter(({ sp }) => ['echo-note', 'echo-motif', 'echo-melody', 'echo-tones', 'intervals', 'bass-line', 'transpose', 'transpose-k'].includes(sp.kind) || sp.kind.startsWith('echo-ee-'));
const clean = (): TakeMetrics => ({ verdict: 'clean', accuracy: 1 }) as TakeMetrics;

describe('echo: what is an echo', () => {
  it('the echo kinds (one written line answered by playing it back, bass line and transpositions too) are; the voiced answers (chords, harmonise, two-part, progressions) are not', () => {
    expect(echoSpecs.length).toBeGreaterThan(8);
    for (const { sp } of echoSpecs) expect(isEchoCall(generate({ ...sp, key: 0 }))).toBe(true);
    for (const { sp } of specs.filter((x) => !echoSpecs.includes(x))) expect(isEchoCall(generate({ ...sp, key: 0 }))).toBe(false);
  });
  it('the rounds partition the call and hold every answer onset', () => {
    for (const { lv, sp } of echoSpecs)
      for (const key of [0, 3, 8]) {
        const d = generate({ ...sp, key });
        const rs = echoRounds(d);
        expect(rs.length, lv).toBe(d.listen!.windows.length);
        const calls = rs.flatMap((r) => r.call).sort((a, b) => a - b);
        expect(calls, `${lv}/${sp.kind}`).toEqual(d.listen!.notes.map((_, i) => i));
        const onsets = new Set(d.notes.map((n) => Math.round(n.beat * 1e4)));
        expect(echoGroups(d), `${lv}/${sp.kind}`).toBe(onsets.size);
        rs.forEach((r, i) => expect(echoCallOf(d, i)!.listen!.notes.length).toBe(r.call.length));
      }
  });
});

describe('echo practice: stage a is free, then a slow stage b', () => {
  const d: Drill = generate({ ...echoSpecs.find((x) => x.sp.kind === 'intervals')!.sp, key: 5 });
  it('an echo has the free stage and no quarters stage', () => {
    expect(hasRubato(d)).toBe(true);
    expect(hasQuarters(d)).toBe(false);
  });
  it('a new item asks the free answer, twice clean, and only then its tempo', () => {
    let st = newItem(d);
    expect(rubatoStage(undefined, d)).toBe('free');
    for (let i = 0; i < RUBATO_CLEAN; i++) {
      expect(rubatoStage(st, d)).toBe('free');
      st = withStageTake(st, 'free', clean());
    }
    expect(rubatoStage(st, d)).toBeNull();
  });
  it('the first timed take is the engine slow start, under the call\'s own pace, and the target is higher', () => {
    const target = itemTargetBpm(d);
    const first = startBpm({}, d, target);
    expect(first).toBeLessThanOrEqual(SLOW_START_BPM);
    expect(first).toBeLessThan(d.startBpm);
    expect(target).toBeGreaterThan(first);
    // with a learner level too
    expect(startBpm({}, d, target, undefined, { level: 6 })).toBeLessThanOrEqual(SLOW_START_BPM);
  });
  it('a free answer is graded on the notes only: played back in any time = clean; a wrong note is not', () => {
    const at = (i: number, gap: number): PlayedNote[] => [...d.notes].sort((a, b) => a.beat - b.beat).map((n, k) => ({ pitch: n.pitch, on: k * gap + i, off: null, vel: 80 }));
    expect(analyzeFree(d, at(0, 1500)).verdict).toBe('clean');
    expect(analyzeFree(d, at(0, 400)).verdict).toBe('clean');
    const bad = at(0, 900);
    bad[0] = { ...bad[0], pitch: bad[0].pitch + 1 };
    expect(analyzeFree(d, bad).verdict).not.toBe('clean');
  });
});

describe('every ear kind answered by playing: free first where the free grader can judge it', () => {
  const nonEcho = specs.filter((x) => !echoSpecs.includes(x));
  it('the kinds left timed are exactly the voiced answers (any inversion, graded as pitch-class sets), listed in one place', () => {
    expect([...new Set(nonEcho.map((x) => x.sp.kind))].sort()).toEqual([...VOICED_EAR_KINDS].sort());
  });
  it('the tempo chips show only the steps the item has: an echo is free then tempo (no quarter-note step), a scale keeps all three', () => {
    for (const { lv, sp } of echoSpecs) expect(tempoChipSteps(generate({ ...sp, key: 2 }), {}), lv).toEqual(['free', 'tempo']);
    const scale = catalog().find((f) => f.id === 'scales')!.levels[0];
    const d = generate({ ...scale.specs[0], key: 0 });
    expect(hasQuarters(d)).toBe(true);
    expect(tempoChipSteps(d, {})).toEqual(['free', 'quarters', 'tempo']);
    expect(tempoChipSteps(generate({ ...echoSpecs[0].sp, key: 2 }), { noRubato: true })).toEqual(['tempo']);
    expect(tempoChipSteps(generate({ ...echoSpecs[0].sp, key: 2 }), { rubatoOnly: true })).toEqual(['free']);
  });
  it('bass line and transpositions: a written line the free grader judges (right notes clean in any time, a wrong note not clean)', () => {
    const kinds = new Set<string>();
    for (const { lv, sp } of echoSpecs.filter((x) => ['bass-line', 'transpose', 'transpose-k'].includes(x.sp.kind)))
      for (const key of [0, 5, 9]) {
        const d = generate({ ...sp, key });
        kinds.add(sp.kind);
        expect(hasRubato(d), lv).toBe(true);
        expect(hasQuarters(d), lv).toBe(false);
        expect(rubatoStage(undefined, d), lv).toBe('free');
        const played = (gap: number): PlayedNote[] => [...d.notes].sort((a, b) => a.beat - b.beat).map((n, k) => ({ pitch: n.pitch, on: k * gap, off: null, vel: 80 }));
        expect(analyzeFree(d, played(1200)).verdict, `${lv}/${sp.kind}`).toBe('clean');
        const bad = played(700);
        bad[0] = { ...bad[0], pitch: bad[0].pitch + 1 };
        expect(analyzeFree(d, bad).verdict, `${lv}/${sp.kind}`).not.toBe('clean');
        // the first click is the engine's slow start, under the item's own start
        const first = startBpm({}, d, itemTargetBpm(d));
        expect(first, lv).toBeLessThanOrEqual(SLOW_START_BPM);
      }
    expect([...kinds].sort()).toEqual(['bass-line', 'transpose', 'transpose-k']);
  });
});

describe('echo level test: the first echo probe is free, the next ones rise by the engine step', () => {
  const targets = [60, 72, 88, 100, 120, 160];
  it('the first echo probe of a unit is free, whatever the target', () => {
    for (const t of targets) {
      expect(echoProbeBpm(0, t)).toBeNull();
      expect(echoProbeOf(0, t)).toEqual({ free: true });
    }
  });
  it('the probes after it start at the slow start and never exceed the engine\'s next step nor the probe tempo', () => {
    for (const t of targets) {
      const cap = testProbeBpm(t);
      let prev = echoProbeBpm(1, t)!;
      expect(prev).toBe(Math.min(SLOW_START_BPM, cap));
      for (let n = 2; n <= 14; n++) {
        const b = echoProbeBpm(n, t)!;
        const step = MAELZEL.find((m) => m >= stretchTryBpm(prev, prev, 1) - 1e-9 && m > prev) ?? prev + 1;
        expect(b, `target ${t}, probe ${n}`).toBeLessThanOrEqual(Math.max(step, prev));
        expect(b).toBeLessThanOrEqual(cap);
        expect(b).toBeGreaterThanOrEqual(prev);
        if (prev < cap) expect(b).toBeGreaterThan(prev);
        expect(b / prev).toBeLessThanOrEqual(1.23);
        prev = b;
      }
      expect(prev).toBe(cap);
    }
  });
  it('over every echo step of the pianist\'s ear: free, then slow, then up — never the old ♩72–79 at once', () => {
    for (const { lv, sp } of echoSpecs) {
      const d0 = generate({ ...sp, key: 7 });
      const target = itemTargetBpm(d0);
      const seq: Drill[] = [];
      for (let n = 0; n < 6; n++) seq.push(echoProbeDrill(d0, n, target)!);
      expect(seq[0].rubatoOnly, lv).toBe(true);
      expect(seq[1].rubatoOnly, lv).toBeFalsy();
      expect(seq[1].startBpm, lv).toBeLessThan(testProbeBpm(target));
      for (let n = 2; n < 6; n++) expect(seq[n].startBpm).toBeGreaterThanOrEqual(seq[n - 1].startBpm);
    }
  });
  it('a drill that is not an echo is left alone, and the count reads only earlier echoes', () => {
    const chords = generate({ ...specs.find((x) => x.sp.kind === 'chords')!.sp, key: 0 });
    expect(echoProbeDrill(chords, 0, 88)).toBeNull();
    expect(echoesBefore([1, 2, 3, 4], (x) => x % 2 === 0)).toBe(2);
  });
});
