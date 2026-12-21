// SPEC-IMPROV-FOLD §14.5: the playing-profile seed (strong-beat chord tones, range, rhythmic variety, motif repeats) is
// computed from the take's line and stored with the take: the device stage log record and the server row's `ss.pf`.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import { drillDetailOf } from '../src/engine/takeDetail';
import { chartTakeSpec } from '../src/engine/improv/stageGen';
import { IMPROV_LEVELS } from '../src/engine/charts';
import { playingProfile } from '../src/engine/improv/profile';
import { stageShadowRecord, type CapturedNote } from '../src/engine/improv/stageMeasure';
import type { PlayedNote } from '../src/engine/drills/types';

const n = (beat: number, midi: number, hand: CapturedNote['hand'] = 'R'): CapturedNote => ({ beat, dur: 0.4, midi, hand, rule: 'in', ct: false }) as CapturedNote;

describe('the playing profile of a line', () => {
  it('range, rhythmic variety and motif repeats from the right hand; the strong-beat share from the measure', () => {
    // the same 4-note shape (up a step, up a step, down a 3rd) twice, a 4th apart, in even eighths, then a quarter
    const shape = [0, 2, 4, 1];
    const line = [...shape.map((d, i) => n(i * 0.5, 64 + d)), ...shape.map((d, i) => n(2 + i * 0.5, 69 + d)), n(4, 72), n(5, 60)];
    const lh = [n(0, 40, 'L'), n(2, 43, 'L')];
    const pf = playingProfile({ strong: { ok: 3, of: 4 } }, [...line, ...lh])!;
    expect(pf.ct).toBe(0.75);
    expect(pf.range).toBe(73 - 60); // the left hand's notes are not the line
    expect(pf.rhy).toBe(2); // eighths and quarters
    expect(pf.motif).toBeGreaterThan(0);
  });
  it('a line with no shape twice: motif 0; under 4 notes: no profile', () => {
    const line = [60, 61, 63, 66, 70, 75, 81, 88].map((m, i) => n(i * 0.5, m));
    expect(playingProfile({ strong: { ok: 0, of: 0 } }, line)).toMatchObject({ ct: null, motif: 0, rhy: 1 });
    expect(playingProfile({ strong: { ok: 1, of: 1 } }, line.slice(0, 3))).toBeNull();
  });
});

describe('stored with the take', () => {
  it('the device record and the server row carry pf', () => {
    const d = generate(chartTakeSpec(IMPROV_LEVELS[0].n, 0));
    const g = d.goal.stage!;
    const bpm = d.startBpm;
    const played: PlayedNote[] = [];
    for (const [a, z] of g.windows)
      for (let b = Math.ceil(a); b < z; b++) {
        const s = g.scales.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6)!;
        played.push({ pitch: 72 + s.cts[b % s.cts.length], on: (b * 60000) / bpm, off: ((b + 0.45) * 60000) / bpm, vel: 70 });
      }
    const m = analyzeTake(d, bpm, played);
    const rec = stageShadowRecord(m.stage!, g, bpm, m.verdict, '2026-12-21T09:00:00Z', m.captured)!;
    expect(rec.pf).toMatchObject({ rhy: 1 });
    expect(rec.pf!.range).toBeGreaterThan(0);
    const row = drillDetailOf(d, m, played, { bpm, at: '2026-12-21T09:00:00Z' })!;
    expect((row.d.ss as { pf?: unknown }).pf).toEqual(rec.pf);
  });
});
