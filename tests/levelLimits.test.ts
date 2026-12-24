// Owner 2026-12-24: the time limits of Levels 0 to 3 get room, by the exercise's level, and only where it loosens. A take is graded on the
// limits of every level first; so no take, at any level, tempo or unsteadiness, is judged worse than before.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { gradedLevelOf } from '../src/engine/drills/takeMode';
import { levelLimits, sdLimOf } from '../src/engine/verdict/levelLimits';
import { markWin } from '../src/engine/noteMarks';
import type { Drill, DrillSpec, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

const RANK = { not: 0, almost: 1, clean: 2 } as const;
const rng = (a: number) => () => ((a = (Math.imul(a, 1664525) + 1013904223) >>> 0) + 0.5) / 4294967296;
/** The right notes, each `sd` ms from its time (a hand or a chord's notes on their own). */
export function played(d: Drill, bpm: number, sd: number, seed: number): PlayedNote[] {
  const u = rng(seed * 7919 + 13);
  const g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  return d.notes.map((n) => {
    const on = expTimeMs(d, n.beat, bpm) + g() * sd;
    return { pitch: n.pitch, on, off: on + (n.dur * 60000 * 0.92) / bpm, vel: 72 };
  });
}
const PIANO = families('piano').flatMap((f) => f.levels.map((l) => l));
const drillOf = (l: (typeof PIANO)[number], k = 0): Drill | null => {
  try {
    const d = generate({ ...l.specs[k], key: Array.isArray(l.keys) ? l.keys[0] : 0 } as DrillSpec);
    return d.untimed || !d.notes.length || d.goal.improv || d.goal.stage || d.phrase || d.listen || d.goal.freeComp ? null : d;
  } catch {
    return null;
  }
};
const byLevel = (lo: number, hi: number, n: number): { d: Drill; level: number }[] => {
  const all = PIANO.flatMap((l) => {
    const d = drillOf(l);
    const level = d ? gradedLevelOf(d) : null;
    return d && level !== null && level >= lo && level <= hi ? [{ d, level }] : [];
  });
  const step = Math.max(1, Math.floor(all.length / n));
  return all.filter((_, i) => i % step === 0).slice(0, n);
};

describe('the room of the first levels', () => {
  it('the table: 12 % and 60 ms at Levels 0-1, 9 % and 45 ms at 2-3, nothing from Level 4, nothing without a level', () => {
    expect([0, 1, 2, 3].map((x) => levelLimits(x))).toEqual([
      ...Array(2).fill({ spread: 0.12, cv: 0.15, hands: 60, chord: 60 }),
      ...Array(2).fill({ spread: 0.09, cv: 0.11, hands: 45, chord: 45 }),
    ]);
    expect([4, 5, 8, null, undefined].map((x) => levelLimits(x))).toEqual(Array(5).fill(null));
  });

  it('never stricter: any drill of Levels 0-3, any tempo and unsteadiness, with and without the player\'s own level', () => {
    const bad: string[] = [];
    let better = 0;
    for (const tier of [-1, 0, 4]) {
      setGradeTier(tier);
      for (const { d, level } of byLevel(0, 3, 40))
        for (const bpm of [49, 80, 120])
          for (const sd of [8, 25, 45, 80]) {
            const p = played(d, bpm, sd, Math.round(bpm + sd));
            const [was, now] = [analyzeTake(d, bpm, p), analyzeTake(d, bpm, p, undefined, { level })];
            if (RANK[now.verdict] < RANK[was.verdict]) bad.push(`${d.itemId} ♩${bpm} ±${sd}: ${was.verdict} -> ${now.verdict}`);
            if (RANK[now.verdict] > RANK[was.verdict]) better++;
          }
    }
    setGradeTier(-1);
    expect(bad).toEqual([]);
    expect(better).toBeGreaterThan(50);
  }, 240_000);

  it('from Level 4, and without a level, a take is graded as it was', () => {
    for (const { d, level } of byLevel(4, 8, 12))
      for (const sd of [20, 40]) {
        const p = played(d, 80, sd, 5);
        expect(analyzeTake(d, 80, p, undefined, { level })).toEqual(analyzeTake(d, 80, p));
      }
  }, 60_000);

  it('a beginner\'s scale at ♩49, 40 ms unsteady, is clean; the same take on a Level 4 exercise is not; wrong notes get no room', () => {
    const d = generate({ family: 'scales', kind: 'scale', key: 0, scale: 'major', hands: 'R', octaves: 1 } as DrillSpec);
    const p = played(d, 49, 40, 3);
    expect(analyzeTake(d, 49, p, undefined, { level: 4 }).verdict).not.toBe('clean');
    const m = analyzeTake(d, 49, p, undefined, { level: 1 });
    expect(m.verdict).toBe('clean');
    // the marks on the staff and the lines read the limit it was graded on
    expect(sdLimOf(m)!).toBeGreaterThan(m.sdLim!);
    expect(markWin(m)).toBeGreaterThan(markWin({ ...m, sdRoom: undefined } as TakeMetrics));
    const wrong = p.map((n, i) => (i % 5 === 2 ? { ...n, pitch: n.pitch + 1 } : n));
    expect(analyzeTake(d, 49, wrong, undefined, { level: 1 }).verdict).not.toBe('clean');
  });

  it('the hands and a chord\'s notes: 55 ms apart passes at Level 1, not at Level 3', () => {
    const two = generate({ family: 'scales', kind: 'scale', key: 0, scale: 'major', hands: 'RL', octaves: 1 } as DrillSpec);
    const apart = two.notes.map((n) => { const on = expTimeMs(two, n.beat, 60) + (n.hand === 'L' ? 55 : 0); return { pitch: n.pitch, on, off: on + 400, vel: 70 }; });
    expect([1, 3].map((level) => analyzeTake(two, 60, apart, undefined, { level }).verdict === 'clean')).toEqual([true, false]);
  });

  it('the numbers are in one file, and every take a person plays is graded with its exercise\'s level', () => {
    const src = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    const calls = [...src.matchAll(/analyze(?:Guitar)?Take\([^\n]*?\)/g)].map((m) => src.slice(m.index, m.index! + 220).split('\n')[0]).filter((l) => !/f\.(?:played|hits)/.test(l));
    expect(calls.length).toBeGreaterThan(4);
    expect(calls.filter((l) => !/\blevel\b/.test(l))).toEqual([]);
    expect(readdirSync('src/engine/verdict')).toContain('levelLimits.ts');
  });
});
