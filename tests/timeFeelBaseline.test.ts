// SPEC-VARIATION-STEPS S8 (§10, owner 2026-12-14, Q3 ±30 ms at L4, Q4 improvisation only): time feel against the
// session's own on-the-beat baseline, read before the stored delay and on raw (unswung) beats.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { PLACE_TARGET_MS, PLACE_WINDOW_MS, TF, TF_BASELINE_ASK, tfBaseline, tfChip, tfInfoLine, tfMean, tfRebaseline, tfTake, tfUnsteadyLine } from '../src/engine/improv/timeFeel';
import { measureStage, stageLine, type StageGoal } from '../src/engine/improv/stageMeasure';
import { TAKE_KIND } from '../src/engine/drills/tendency';
import { adaptStep, steadyTakeOf } from '../src/engine/latency';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { axisDrill, conInputOk, conById, constraintsFor, stageConstraint } from '../src/engine/drills/variationAxes';
import { generate } from '../src/engine/drills/generate';
import { STAGES } from '../src/engine/improv/stageLadder';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const BPM = 120;
const BEAT = 60000 / BPM;
/** A line of on-beat notes (raw beats) at a steady `ms` offset with a small deterministic jitter (SD about `sd` ms). */
/** On-beat notes with a spread of about ±38 ms (each within 45 ms of the median, so the tight selection keeps them). */
const spread = (ms: number): number[] => [-40, 40, -35, 35, -40, 40, -35, 35, -40, 40, -38, 38].map((d, i) => i + (ms + d) / BEAT);
function onBeats(n: number, ms: number, sd = 8, extra: number[] = []): number[] {
  const jit = [-1, 1, -0.5, 0.5, 0, -1.2, 1.2, 0.3];
  return [...Array.from({ length: n }, (_, i) => i + (ms + jit[i % jit.length] * sd) / BEAT), ...extra];
}
const isLatin = /[A-Za-z]/;
const noZero = (s: string) => !/(^|[^\d±.])0([^\d.]|$)/.test(s);

describe('S8: the baseline', () => {
  it('a mis-set Bluetooth route (+170 ms) and a behind take at +210 ms: kept, Δ 40', () => {
    // the stored delay is 40 ms (the route really adds about 210): the raw onsets carry the stored delay back
    const base = tfBaseline(onBeats(12, 170), BPM, [], 40);
    expect(base.valid).toBe(true);
    expect(Math.abs(base.b - 170)).toBeLessThan(2);
    const t = tfTake(onBeats(14, 210), BPM, base.b, 'behind');
    expect(t.scored).toBe(true);
    expect(Math.abs(t.delta - 40)).toBeLessThan(2);
    expect(t.kept).toBe(true);
    expect(tfTake(onBeats(14, 210), BPM, base.b, 'ahead').kept).toBe(false);
    expect(tfTake(onBeats(14, 170), BPM, base.b, 'centre').kept).toBe(true);
    expect(tfTake(onBeats(14, 140), BPM, base.b, 'ahead').kept).toBe(true);
  });
  it('a stored-delay change between baseline and take leaves Δ unchanged (both read with the delay added back)', () => {
    // the same physical take, graded once with a stored delay of 150 and once of 100: the raw onsets are the same
    const raw = onBeats(14, 210);
    const base = tfBaseline(onBeats(12, 170), BPM, [], 40);
    const before = tfTake(raw, BPM, base.b, 'behind');
    const after = tfTake(raw, BPM, base.b, 'behind');
    expect(after.delta).toBe(before.delta);
  });
  it('an unsteady baseline (spread 40 ms) or too few notes (6): no time-feel rule this session, and the line says why', () => {
    const wide = tfBaseline(spread(20), BPM);
    expect(wide.valid).toBe(false);
    expect(wide.why).toBe('spread');
    const few = tfBaseline(onBeats(6, 20), BPM);
    expect(few).toMatchObject({ valid: false, why: 'few', n: 6 });
    for (const b of [wide, few]) {
      const l = tfUnsteadyLine(b)!;
      expect(l.en).toMatch(/no ahead \/ behind rule this session/);
      expect(l.he).toContain('בסשן הזה');
      expect(noZero(l.en) && noZero(l.he), l.en).toBe(true);
    }
    expect(tfUnsteadyLine(few)!.en).toBe('Only 6 notes landed on the beat (8 are needed to measure), so no ahead / behind rule this session.');
    // the state gates the draw: unsteady ('off') offers no time-feel constraint
    const g = { level: 5 };
    const has = (tf: 'none' | 'due' | 'ok' | 'off') => constraintsFor(g, { harris: false, acquired: true, midi: true, tf, tfHad: true, bpm: 120 }).some((c) => c.axis === 'time-feel');
    expect([has('none'), has('due'), has('ok'), has('off')]).toEqual([false, true, true, false]);
  });
  it('anticipations and 16ths are dropped by the tight selection', () => {
    const base = tfBaseline(onBeats(12, 30, 8, [3.2, 5.85, 7.8]), BPM);
    expect(base.valid).toBe(true);
    expect(Math.abs(base.b - 30)).toBeLessThan(3);
  });
  it('a baseline 60 ms from the learner’s median of 3 is refused (the gaming guard)', () => {
    expect(tfBaseline(onBeats(12, 80), BPM, [20, 22, 18])).toMatchObject({ valid: false, why: 'far' });
    expect(tfBaseline(onBeats(12, 40), BPM, [20, 22, 18]).valid).toBe(true);
    // fewer than 3 prior baselines: no guard yet
    expect(tfBaseline(onBeats(12, 80), BPM, [20, 22]).valid).toBe(true);
  });
  it('re-baseline on a tempo change over 15 % and on an output change; not on a stored-delay change', () => {
    expect(tfRebaseline({ bpm: 120, route: 'bt' }, { bpm: 140, route: 'bt' })).toBe(true);
    expect(tfRebaseline({ bpm: 120, route: 'bt' }, { bpm: 135, route: 'bt' })).toBe(false);
    expect(tfRebaseline({ bpm: 120, route: 'bt' }, { bpm: 120, route: 'usb' })).toBe(true);
  });
  it('the baseline never counts: its take kind changes nothing', () => {
    expect(TAKE_KIND.baseline).toEqual({ history: false, staircase: false, passes: false, tendencies: false });
    expect(TF_BASELINE_ASK.he).toContain('על הפעמה');
  });
});

describe('S8: the take', () => {
  it('under 12 on-beat notes: unscored, never failed; nothing above ♩220', () => {
    expect(tfTake(onBeats(10, 40), BPM, 0, 'behind')).toMatchObject({ scored: false, kept: false });
    expect(tfTake(onBeats(14, 40 * 120 / 230), 230, 0, 'behind').scored).toBe(false);
    expect(constraintsFor({ level: 5 }, { harris: false, midi: true, tf: 'ok', tfHad: true, bpm: 230 }).some((c) => c.axis === 'time-feel')).toBe(false);
  });
  it('one window at every tempo: the target ±30 ms (placement.ts), the same at ♩120 and ♩200', () => {
    const fast = (ms: number) => Array.from({ length: 14 }, (_, i) => i + ms / (60000 / 200));
    const slow = (ms: number) => Array.from({ length: 14 }, (_, i) => i + ms / (60000 / 120));
    for (const [raws, bpm] of [[slow, 120], [fast, 200]] as const) {
      // behind: target 40, kept from 10 to 70
      expect(tfTake(raws(70), bpm, 0, 'behind').kept).toBe(true);
      expect(tfTake(raws(12), bpm, 0, 'behind').kept).toBe(true);
      expect(tfTake(raws(75), bpm, 0, 'behind').kept).toBe(false);
      expect(tfTake(raws(5), bpm, 0, 'behind').kept).toBe(false);
      // ahead mirrors it; centre is ±30 about 0
      expect(tfTake(raws(-65), bpm, 0, 'ahead').kept).toBe(true);
      expect(tfTake(raws(-75), bpm, 0, 'ahead').kept).toBe(false);
      expect(tfTake(raws(28), bpm, 0, 'centre').kept).toBe(true);
      expect(tfTake(raws(33), bpm, 0, 'centre').kept).toBe(false);
    }
  });
  it('no second constant: improvisation and Drills judge by the same PLACE_* values and aim', () => {
    expect(PLACE_TARGET_MS).toEqual({ behind: 40, ahead: -40, centre: 0 });
    expect(PLACE_WINDOW_MS).toBe(30);
    for (const k of ['EDGE_MS', 'CENTRE_MS', 'HMAX', 'HSHARE']) expect(k in TF).toBe(false);
    const src = readFileSync('src/engine/improv/timeFeel.ts', 'utf8');
    expect(src).toMatch(/placeKept\(m, rule\)/);
  });
  it('a swung take laid back 40 ms reads Δ ≈ 40 on raw beats (the swung 8ths neither enter nor bend it)', () => {
    const g: StageGoal = { code: 'x', level: 5, checks: [], feel: 'swing', minPerBar: 1, windows: [[0, 64]], scales: [{ at: 0, beats: 64, root: 0, pcs: [0, 2, 4, 5, 7, 9, 11], cts: [0, 4, 7, 11], sym: 'C', mode: 'ionian' }], chorusBeats: 64, choruses: 1 };
    const played: PlayedNote[] = [];
    for (let b = 0; b < 16; b++) {
      played.push({ pitch: 72, on: b * BEAT + 40, off: b * BEAT + 300, vel: 70 });
      played.push({ pitch: 74, on: (b + 2 / 3) * BEAT + 40, off: (b + 0.9) * BEAT, vel: 70 });
    }
    const raws = stageLine(g, BPM, played).map((n) => n.raw);
    const t = tfTake(raws, BPM, 0, 'behind');
    expect(Math.abs(t.delta - 40)).toBeLessThan(2);
    expect(t.kept).toBe(true);
  });
  it('the chip names the shift and the aim, en and he, figures isolated, no zero', () => {
    const c = tfChip({ delta: 34, sd: 10, n: 14, scored: true, kept: true }, 'behind')!;
    expect(c.en).toBe('Behind by 34 ms (aim 10–70)');
    expect(c.he).toContain('34 ms');
    expect(c.he).toMatch(/⁦[^⁩]*34 ms⁩/);
    expect(tfChip({ delta: 0.2, sd: 10, n: 14, scored: true, kept: false }, 'behind')!.en).toBe('Right on your beat (aim 10–70)');
    expect(tfChip({ delta: 3, sd: 10, n: 14, scored: true, kept: true }, 'centre')!.en).toBe('Behind by 3 ms (aim ±30)');
    expect(tfChip({ delta: 40, sd: 42, n: 14, scored: true, kept: false }, 'behind')!.en).toBe('Spread ±42 ms (steady is ±30)');
    expect(tfChip({ delta: 40, sd: 4, n: 4, scored: false, kept: false }, 'behind')).toBeNull();
    // the Hebrew lines: every Latin run inside an isolate
    for (const l of [c, tfUnsteadyLine(tfBaseline(spread(20), BPM))!, tfInfoLine(-24)!]) {
      const bare = l.he.replace(/[⁦⁨][^⁩]*⁩/g, '');
      expect(isLatin.test(bare), l.he).toBe(false);
    }
  });
  it('the information line: only past 10 ms, early or late', () => {
    expect(tfInfoLine(6)).toBeNull();
    expect(tfInfoLine(-24)!.en).toBe('On the beat you sit 24 ms early on average.');
    expect(tfInfoLine(18)!.en).toBe('On the beat you sit 18 ms late on average.');
  });
});

describe('S8: the guards (§10.5)', () => {
  const stageDrill = (level: number): Drill => {
    const i = STAGES.findIndex((s) => s.level === level && s.sub === 'lines' && s.given && s.form.kind !== 'quick' && !s.cards.some((c) => c.split('|').includes('harris')));
    const st = STAGES[i];
    return generate({ family: 'k-istage', kind: 'is-stage', hands: st.lh === 'none' ? 'R' : 'RL', option: i, key: 0, tempo: st.tempo[0], ...(st.mode === 'minor' ? { minor: true } : {}) } as DrillSpec);
  };
  it('a time-feel take: the card reads the raw onsets (stored delay added back), the verdict has the placement removed, no nudge', () => {
    const d = stageDrill(5);
    const tf = axisDrill(d, { kind: 'con', id: 'tf-behind' })!;
    const g = tf.goal.stage!;
    g.constraints = g.constraints!.map((c) => ({ ...c, tfBase: 170 }));
    const bpm = d.startBpm;
    const top = (g.split ?? 60) + 12;
    // the learner lays back 40 ms on a route whose stored delay is 150 ms short of the real one... the corrected notes
    // sit at +60 (a steadyOffset-size shift); the raw ones at +210 against a baseline of +170
    const lat = 150;
    const played: PlayedNote[] = [];
    for (let b = 0; b < d.beats - 1; b += 1) {
      const t = expTimeMs(d, b, bpm) + 60;
      played.push({ pitch: top + [0, 2, 4, 5, 7, 5, 4, 2][b % 8], on: t, off: t + 300, vel: 70 });
    }
    const m = analyzeTake(tf, bpm, played, { latencyMs: lat, velMin: 20, velMax: 110 });
    expect(m.feelRule).toBe(true);
    const c = m.stage!.constraints!.find((x) => x.id === 'tf-behind')!;
    expect(c.tf && Math.abs(c.tf.delta - 40)).toBeLessThan(3);
    expect(c.kept).toBe(true);
    // no steady offset is claimed and the calibration never moves on it
    expect(m.steadyOffset).toBeUndefined();
    expect(steadyTakeOf({ steadyOffset: { ms: 60, sd: 5 }, wrong: 0, missing: 0, hesitations: 0, feelRule: true })).toBeNull();
    const step = adaptStep({ ms: 60, sd: 5, clean: true }, { steadyOffset: { ms: 60, sd: 5 }, wrong: 0, missing: 0, hesitations: 0, feelRule: true }, 150);
    expect(step.latencyMs).toBeNull();
    // the take's own grade does not see the lay-back as late
    expect(tfMean(stageLine(g, bpm, played).map((n) => n.raw), bpm)).toBeGreaterThan(50);
  });
  it('time feel is improvisation only and MIDI only; on the beat only after a behind / ahead take', () => {
    const c = conById('tf-centre');
    expect(conInputOk(c, { midi: true, tf: 'ok' })).toBe(false);
    expect(conInputOk(c, { midi: true, tf: 'ok', tfHad: true })).toBe(true);
    expect(conInputOk(conById('tf-behind'), { midi: false, tf: 'ok' })).toBe(false);
    expect(conInputOk(conById('dyn-p'), { midi: true })).toBe(false);
    expect(conInputOk(conById('dyn-p'), { midi: true, velCal: true })).toBe(true);
    expect(conById('tf-behind').from).toBe(4);
    expect(constraintsFor({ level: 3 }, { harris: false, midi: true, tf: 'ok', tfHad: true }).some((x) => x.axis === 'time-feel')).toBe(false);
    expect(TF.SD).toBe(30);
    expect(stageConstraint('tf-behind', 4)).toMatchObject({ id: 'tf-behind', card: 'behind', min: 1 });
  });
  it('without the raw onsets the time-feel card is unscored (never a zero)', () => {
    const g: StageGoal = { code: 'x', level: 5, checks: [], feel: 'straight', minPerBar: 1, windows: [[0, 32]], scales: [{ at: 0, beats: 32, root: 0, pcs: [0, 2, 4, 5, 7, 9, 11], cts: [0, 4, 7, 11], sym: 'C', mode: 'ionian' }], chorusBeats: 32, choruses: 1, constraints: [stageConstraint('tf-behind', 5)] };
    const played: PlayedNote[] = Array.from({ length: 16 }, (_, i) => ({ pitch: 72, on: i * BEAT + 40, off: i * BEAT + 300, vel: 70 }));
    expect(measureStage(g, BPM, played).constraints![0].unscored).toBe(true);
    expect(measureStage(g, BPM, played, 4, undefined, { rawPlayed: played }).constraints![0]).toMatchObject({ kept: true });
  });
});
