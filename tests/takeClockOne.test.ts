// Owner 2026-12-19 (one take clock, close old layers part 2): every producer of a `piano.playTimeline` click list builds its
// count-in and take clicks with timeline.ts countInClicks / beatClicks (the length is countInBeats), and a take over a
// band takes its zero from the one take clock (useTakeClock: the moment beat 0 is HEARD), never from performance.now() + a
// guess. The helpers' output is pinned against the loops they replaced; the source guard keeps the old loops from coming back.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { beatClicks, countInClicks } from '../src/engine/drills/timeline';
import { lapClicks } from '../src/engine/beginnerRun';
import { polyBacking, polyRounds } from '../src/engine/polyLock';

/** The loops the helpers replaced, verbatim. */
const oldCount = (n: number, beat: number, per: number) => {
  const out: { t: number; accent: boolean; count?: boolean }[] = [];
  for (let k = 0; k < n; k++) out.push({ t: k * beat, accent: k % per === 0, count: true });
  return out;
};
const oldTake = (n: number, after: number, beat: number, per: number, silent: boolean) => {
  const out: { t: number; accent: boolean; soft: boolean; silent?: boolean }[] = [];
  for (let k = 0; k < n; k++) out.push({ t: (after + k) * beat, accent: k % per === 0, soft: k % per !== 0, ...(silent ? { silent: true } : {}) });
  return out;
};

describe('countInClicks / beatClicks: the loops they replaced, byte for byte', () => {
  it('count-in and take clicks, at several tempi, meters and count-in lengths', () => {
    for (const bpm of [40, 59, 60, 61, 90, 133, 200])
      for (const per of [2, 3, 4, 6, 7])
        for (const n of [4, 6, 8]) {
          const beat = 60 / bpm;
          expect(countInClicks(n, beat, per)).toEqual(oldCount(n, beat, per));
          for (const silent of [false, true]) expect(beatClicks(16, n, beat, per, silent)).toEqual(oldTake(16, n, beat, per, silent));
        }
    // the euclid game's count-in: a beat of two pulses
    expect(countInClicks(4, 2 * 0.375)).toEqual(oldCount(4, 0.375 * 2, 4));
  });
  it('the producers that used the old loops give the same lists', () => {
    const lap = lapClicks(100, 8, 4);
    expect(lap.clicks).toEqual([...oldCount(lap.countIn, 0.6, 4), ...oldTake(8, lap.countIn, 0.6, 4, false)]);
    const p = polyBacking(polyRounds(1)[0], 90);
    const counted = p.clicks.filter((c) => c.count);
    const per = counted.findIndex((c, i) => i > 0 && c.accent) > 0 ? counted.findIndex((c, i) => i > 0 && c.accent) : counted.length;
    expect(counted).toEqual(oldCount(counted.length, 60 / 90, per));
  });
});

describe('source guard: no local count-in loop, no guessed take zero', () => {
  const src = (f: string) => fs.readFileSync(f, 'utf8');
  const files = [
    'src/engine/beginnerRun.ts',
    'src/engine/polyLock.ts',
    'src/ui/ChangeRace.tsx',
    'src/ui/DarkSide.tsx',
    'src/ui/EuclidGame.tsx',
    'src/ui/HarmonyHold.tsx',
    'src/ui/HearPlay.tsx',
    'src/ui/NewGameBits.tsx',
    'src/ui/RunCatcher.tsx',
    'src/ui/useTakeClock.ts',
    'src/ui/WalkChanges.tsx',
  ];
  it('the count-in click is built by countInClicks only', () => {
    for (const f of files) {
      expect(src(f), f).not.toMatch(/count: true/);
      expect(src(f), f).toMatch(/countInClicks\(/);
    }
  });
  it('the use-it take (lickShared UseIt) runs on the take clock: its zero is the heard downbeat, not now + 60 ms', () => {
    const s = src('src/ui/lickShared.tsx');
    expect(s).toMatch(/useTakeClock\(\)/);
    expect(s).toMatch(/clock\.play\(/);
    expect(s).not.toMatch(/performance\.now\(\) \+ 60/);
  });
  it('no take screen guesses its zero as now + 60 ms (the band plays 60 ms ahead, and the output adds its own delay)', () => {
    for (const f of ['src/ui/lickShared.tsx', 'src/ui/HarrisWay.tsx', 'src/ui/ImprovCheck.tsx', 'src/ui/BhInTime.tsx', 'src/ui/NameGroove.tsx']) expect(src(f), f).not.toMatch(/performance\.now\(\) \+ 60\b/);
    for (const f of ['src/ui/HarrisWay.tsx', 'src/ui/ImprovCheck.tsx', 'src/ui/BhInTime.tsx']) expect(src(f), f).toMatch(/clock\.play\(/);
  });
});
