// Owner session 2026-12-13 (G♭ key session, laptop → ES920 over MIDI, the app's sound over Bluetooth): every take sat a
// steady ~130 ms BEFORE the click from its first note (the stored output delay larger than the link's that day), and the
// staff and lines called it early / ahead of the click. (a) A constant offset is not rushing: the take is judged with it
// removed (latency.ts steadyOffset, inside analyzeTake — the one grader of drills, the piece coach, licks, guitar) and
// is never voided; a growing offset (real rushing) is still named. (b) Two takes in a row at the same steady offset move
// the route's stored latency once (latency.ts adaptStep), never from a mixed or noisy take.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { spotLine, takeSpots } from '../src/engine/drills/takeSpots';
import { adaptStep, latencyNudge, NUDGE, steadyOffset, steadyTakeOf, type SteadyTake } from '../src/engine/latency';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { markOf, markWin } from '../src/engine/noteMarks';
import { steadyLine } from '../src/ui/OutputLagLine';

beforeEach(() => setGradeTier(3));

function drillOf(kind: string, key = 6): Drill {
  for (const f of catalog()) for (const l of f.levels) for (const s of l.specs) if (String(s.kind) === kind) return generate({ ...s, key } as never);
  throw new Error(`no ${kind}`);
}

/** A take: every written note, moved by `off(column, columns)` ms plus a small deterministic scatter (±`sc` ms). */
function play(d: Drill, bpm: number, off: (c: number, n: number) => number, sc = 8, o: { wrongAt?: number } = {}): PlayedNote[] {
  const cols = [...new Set(d.notes.map((n) => n.beat))].sort((a, b) => a - b);
  const jit = [0, 1, -1, 0.5, -0.5, 0.75, -0.75];
  return d.notes.map((n, i) => {
    const c = cols.indexOf(n.beat);
    const on = expTimeMs(d, n.beat, bpm) + off(c, cols.length) + jit[c % jit.length] * sc;
    return { pitch: n.pitch + (i === o.wrongAt ? 1 : 0), on, off: on + (n.dur * 60000) / bpm - 20, vel: 70 };
  });
}

const KINDS = ['scale', 'hl-3b', 'hl-3t'];

describe('(a) a constant offset is not rushing', () => {
  for (const kind of KINDS)
    it(`${kind}: a steady −140 ms take is judged on the corrected timing, clean, never "ahead of the click"`, () => {
      const d = drillOf(kind);
      const bpm = Math.max(72, d.startBpm);
      const p = play(d, bpm, () => -140);
      const m = analyzeTake(d, bpm, p);
      expect(m.steadyOffset?.ms).toBeGreaterThanOrEqual(-150);
      expect(m.steadyOffset?.ms).toBeLessThanOrEqual(-130);
      expect(m.verdict).toBe('clean');
      expect(m.drift).toBeUndefined();
      // the judged timing: centred on the click, every head green, no "came early" line
      expect(Math.abs(m.timingMean ?? 99)).toBeLessThan(15);
      const win = markWin(m);
      expect(m.perNote.map((r) => markOf(r, win)).filter((k) => k !== 'ok')).toEqual([]);
      const line = spotLine(d, takeSpots(d, m, p, bpm).spots, bpm);
      expect(line?.en ?? '').not.toMatch(/early|ahead/i);
      // the one plain line
      expect(steadyLine(m, 'en')).toMatch(/steady but 140 ms before the click — likely sound delay; adjusting/);
      expect(steadyLine(m, 'he')).toMatch(/לפני הקליק/);
    });

  it('a steady late offset (+150 ms, an uncalibrated Bluetooth link) is the same rule', () => {
    const d = drillOf('scale');
    const m = analyzeTake(d, 84, play(d, 84, () => 150));
    expect(m.steadyOffset?.ms).toBeGreaterThan(140);
    expect(m.verdict).toBe('clean');
  });

  it('with one wrong note the take is still graded on the corrected timing (the wrong note is the line, not the time)', () => {
    const d = drillOf('scale');
    const p = play(d, 84, () => -140, 8, { wrongAt: 9 });
    const m = analyzeTake(d, 84, p);
    expect(m.steadyOffset).toBeDefined();
    expect(m.wrong).toBeGreaterThan(0);
    expect(missWhy({ ...m, mistake: spotLine(d, takeSpots(d, m, p, 84).spots, 84) ?? undefined }).en).not.toMatch(/early|ahead/i);
  });

  it('a small habit (−25 ms) is left as it is', () => {
    const d = drillOf('scale');
    const m = analyzeTake(d, 84, play(d, 84, () => -25));
    expect(m.steadyOffset).toBeUndefined();
  });

  it('a rushing trend (on time at the start, 260 ms ahead by the end) is still named, not removed', () => {
    const d = drillOf('scale');
    const bpm = 84;
    const m = analyzeTake(d, bpm, play(d, bpm, (c, n) => -Math.round((c / Math.max(1, n - 1)) * 260), 4));
    expect(m.steadyOffset).toBeUndefined();
    expect(m.verdict).not.toBe('clean');
    expect(m.drift?.dir).toBe('rush');
    expect(m.why.en).toMatch(/Ahead of the click/);
  });

  it('an offset that starts at −140 and keeps growing is a trend, not a delay', () => {
    const d = drillOf('scale');
    const m = analyzeTake(d, 84, play(d, 84, (c, n) => -140 - Math.round((c / Math.max(1, n - 1)) * 120), 4));
    expect(m.steadyOffset).toBeUndefined();
  });

  it('steadyOffset: noisy, short, or a whole beat → null', () => {
    const pts = (ds: number[]) => ds.map((d, i) => ({ t: i * 300, d }));
    expect(steadyOffset(pts([-140, -138, -142, -141, -139, -140, -143, -137]), 600)?.ms).toBe(-140);
    expect(steadyOffset(pts([-140, -60, -220, -100, -180, -90, -200, -140]), 600)).toBeNull(); // noisy
    expect(steadyOffset(pts([-140, -140, -140, -140]), 600)).toBeNull(); // too few
    expect(steadyOffset(pts([-590, -600, -605, -598, -602, -600, -597, -601]), 600)).toBeNull(); // a beat early
    expect(steadyOffset(pts([-60, -60, -60, -60, -170, -170, -170, -170]), 600)).toBeNull(); // not there from the start
  });
});

describe('(b) adaptive calibration', () => {
  const T = (ms: number, sd = 12, clean = true): SteadyTake => ({ ms, sd, clean });
  it('two consistent takes update the stored latency once, by their offset', () => {
    const d = drillOf('scale');
    const m1 = analyzeTake(d, 84, play(d, 84, () => -135));
    const m2 = analyzeTake(d, 84, play(d, 84, () => -145));
    const m3 = analyzeTake(d, 84, play(d, 84, () => -140));
    let lat = 300;
    let keep: SteadyTake | null = null;
    const changes: number[] = [];
    for (const m of [m1, m2, m3]) {
      const st = adaptStep(keep, m, lat);
      keep = st.keep;
      if (st.latencyMs !== null) (changes.push(st.latencyMs - lat), (lat = st.latencyMs));
    }
    expect(changes).toHaveLength(1);
    expect(changes[0]).toBeGreaterThanOrEqual(-150);
    expect(changes[0]).toBeLessThanOrEqual(-130);
    expect(lat).toBeGreaterThanOrEqual(150);
    expect(lat).toBeLessThanOrEqual(170);
  });

  it('a mixed pair, a noisy take, or a take with a wrong note never moves it', () => {
    expect(latencyNudge(T(-140), T(-90))).toBeNull(); // mixed
    expect(latencyNudge(T(-140), T(140))).toBeNull();
    expect(latencyNudge(T(-140, 28), T(-140))).toBeNull(); // noisy
    expect(latencyNudge(T(-140, 12, false), T(-140))).toBeNull(); // wrong notes
    expect(latencyNudge(null, T(-140))).toBeNull(); // one take alone
    // a real noisy take has no steady offset at all
    const d = drillOf('scale');
    const noisy = analyzeTake(d, 84, play(d, 84, (c) => -140 + [60, -60, 40, -40, 0][c % 5], 0));
    expect(steadyTakeOf(noisy)).toBeNull();
    // a take with a wrong note: its offset is recorded as not clean, so the pair does not move the calibration
    const wrong = analyzeTake(d, 84, play(d, 84, () => -140, 8, { wrongAt: 9 }));
    const good = analyzeTake(d, 84, play(d, 84, () => -140));
    const st1 = adaptStep(null, wrong, 300);
    expect(st1.keep?.clean).toBe(false);
    expect(adaptStep(st1.keep, good, 300).latencyMs).toBeNull();
  });

  it('one adjustment is capped', () => {
    expect(latencyNudge(T(-400), T(-410))).toBe(-NUDGE.CAP_MS);
    expect(adaptStep(T(-140), { steadyOffset: { ms: -140, sd: 10 }, wrong: 0, missing: 0, hesitations: 0 }, 100).latencyMs).toBe(0);
  });

  it('a take graded on a skipped calibration never feeds it', () => {
    expect(steadyTakeOf({ steadyOffset: { ms: -140, sd: 10 }, wrong: 0, missing: 0, hesitations: 0, latUncal: true })).toBeNull();
  });
});
