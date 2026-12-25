// A hostile first-year beginner's review, 2026-12-24 (item 5): "New to this" was dropped and the test began at Level 1; "Level 0"
// arpeggios were 63 notes at ♩81; a passage read at sight was judged by the 95 % bar. Now: a beginner starts at 0, no probe is
// harder than the one of the level above it (every sub-area, level and pick), Technique goes at its level's speed, the reading
// bar is the one reading bar, and the first check is short, without dynamics and without a clock.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../../src/engine/topics';
import { stepKeys, stepKeysAt, testEdges, testUnits } from '../../src/engine/testUnits';
import { isTested, nextProbe, openLevelTest, recordTake, type TestCtx, type TestState } from '../../src/engine/levelTest/run';
import { chooseProbe, pickAnchor } from '../../src/engine/levelTest/probe';
import { fittingSteps, harderThan, levelProbeBpm, plainStep, probeSize, PROBE_MAX_SEC, settingSteps } from '../../src/engine/levelTest/fit';
import type { ProbeSize, TestUnit } from '../../src/engine/levelTest/types';
import { levelsById, stepDrillOf } from '../../src/ui/levelTestUnits';
import { rungBpm } from '../../src/engine/techniqueAreas';
import { servedReading } from '../../src/ui/freshReading';
import { testProbeBpm } from '../../src/engine/tempo/start';

const by = levelsById('piano');
const drill = (id: string, key: number | null = 0) => stepDrillOf(by, 'piano', undefined, id, key)!;
const cache = new Map<string, ProbeSize | null>();
const sizeFor = (units: readonly TestUnit[]) => (id: string, level: number): ProbeSize | null => {
  const k = `${id}|${level}`;
  if (!cache.has(k)) cache.set(k, probeSize(drill(id), levelProbeBpm(drill(id), units.find((u) => u.steps.some((s) => s.id === id))!.area, level)));
  return cache.get(k)!;
};
const ctxFor = (units: TestUnit[], selfLevel: number | null): TestCtx =>
  ({ units, edges: testEdges(units), known: () => null, knownArea: () => null, selfLevel, cleanSteps: new Set(), use: { takes: {}, sizeOf: sizeFor(units) }, keysOf: (id: string, at?: { level: number }) => (at ? stepKeysAt(id, at.level) : stepKeys(id)), secondsOf: () => 45 }) as unknown as TestCtx;
const walk = (ctx: TestCtx, seed: string, out: 'clean' | 'miss', n: number): { unit: string; level: number; step: string }[] => {
  let st: TestState = openLevelTest({ kind: 'course' }, ctx, { seed, catalogue: 'x' });
  const got: { unit: string; level: number; step: string }[] = [];
  for (let i = 0; i < n; i++) {
    const s = nextProbe(st, ctx);
    if (s.kind !== 'probe') break;
    got.push({ unit: s.probe.unit, level: s.probe.level, step: s.probe.step });
    st = recordTake(s.state, ctx, out);
  }
  return got;
};
const TRACKS = [['jazz'], ['classical'], ['classical', 'jazz']] as const;
/** A probe the catalogue has no easier step for at its level (a gap of the content, not of the pick): listed, never silent. (The
 *  classical Building chords lost its only Level 5 step, a broken chord, 2026-12-24: the step above Level 4 is now a short cadence. Jazz Bass 3 has
 *  only the boogie, twelve bars of it.) */
const GAPS: ReadonlySet<string> = new Set(['build|4', 'build|5', 'build@classical|4', 'bass|3', 'bass@jazz|3']);

describe('"New to this" starts at the bottom', () => {
  it('the first check of every unit is its lowest level; a player who says nothing starts a level up as before', () => {
    for (const tracks of TRACKS)
      for (const seed of ['a', 'b', 'c', 'd']) {
        const units = testUnits('keys', { tracks: [...tracks] });
        const ctx = ctxFor(units, 0);
        const first = new Map<string, number>();
        for (const p of walk(ctx, seed, 'miss', 30)) if (!first.has(p.unit)) first.set(p.unit, p.level);
        expect(first.size).toBeGreaterThan(3);
        for (const [k, L] of first) expect(L, `${tracks} ${k}`).toBe(units.find((u) => u.key === k)!.levels[0]);
        expect(walk(ctxFor(units, null), seed, 'miss', 1)[0].level).toBe(1);
      }
  });
  it('the runner passes the answer on', () => {
    expect(readFileSync('src/ui/Drills.tsx', 'utf8')).toMatch(/selfLevel: report === 'well' \? SELF_REPORT_WELL_TIER : report === 'new' \? 0 : null/);
  });
});

describe('no probe is harder than the one above it', () => {
  it('every sub-area, level, anchor and pick, on every track', () => {
    const bad: string[] = [];
    for (const tracks of TRACKS) {
      const units = testUnits('keys', { tracks: [...tracks] }).filter(isTested);
      const sizeOf = sizeFor(units);
      for (const u of units) {
        if (u.passiveFrom) continue;
        const use = { takes: {}, sizeOf };
        const view = { ...u, steps: [...fittingSteps(u, use)] };
        for (const [i, L] of u.levels.entries()) {
          const up = u.levels[i + 1] === undefined ? null : plainStep(settingSteps(u.steps), u.levels[i + 1]);
          const picks = new Set<string>();
          for (const seed of ['a', 'b', 'c', 'd', 'e'])
            for (const confirm of [false, true]) {
              const a = pickAnchor(view, L, use, seed);
              const c = a && chooseProbe(view, L, a, { confirm, use, seed, asked: new Set() });
              if (c) picks.add(c.step.id);
            }
          expect(picks.size, `${u.key} L${L}: a probe is left`).toBeGreaterThan(0);
          for (const id of picks) {
            const z = sizeOf(id, L);
            const above = up && sizeOf(up.id, up.level);
            // (a melody to harmonize has no size: its notes are given)
            if (!z) continue;
            const fits = (s: { id: string }) => {
              const x = sizeOf(s.id, L);
              return !!x && x.sec <= PROBE_MAX_SEC && !(above && harderThan(x, above));
            };
            if (above && harderThan(z, above) && !GAPS.has(`${u.key}|${L}`)) bad.push(`${u.key} L${L} ${id} ${z.notes} notes ${z.nps.toFixed(1)}/s over ${up!.id}`);
            if (z.sec > PROBE_MAX_SEC && settingSteps(u.steps).some((s) => s.level === L && fits(s))) bad.push(`${u.key} L${L} ${id} takes ${Math.round(z.sec)} s`);
          }
        }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });
  it('Level 0 arpeggios: the plain triad, never the 63-note pattern, at the speed of Level 0', () => {
    for (const tracks of TRACKS) {
      const units = testUnits('keys', { tracks: [...tracks] });
      const u = units.find((x) => x.key === 'arpeggios')!;
      const use = { takes: {}, sizeOf: sizeFor(units) };
      const view = { ...u, steps: [...fittingSteps(u, use)] };
      for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) expect(chooseProbe(view, 0, pickAnchor(view, 0, use, seed)!, { use, seed, asked: new Set() })!.step.id).toBe('arpeggios-1');
      for (const s of units.filter((x) => x.area === 'technique').flatMap((x) => x.steps)) expect(levelProbeBpm(drill(s.id), 'technique', s.level), s.id).toBeLessThanOrEqual(testProbeBpm(rungBpm(drill(s.id), s.level)));
    }
  });
});

describe('the first check of someone new', () => {
  it('is short, at Level 0, with no dynamics, and waits for him', () => {
    for (const tracks of TRACKS)
      for (const seed of ['a', 'b', 'c', 'd', 'e']) {
        const units = testUnits('keys', { tracks: [...tracks] });
        const ctx = ctxFor(units, 0);
        const p = walk(ctx, seed, 'miss', 1)[0];
        expect(p.level).toBe(0);
        const u = units.find((x) => x.key === p.unit)!;
        const z = sizeFor(units)(p.step, 0)!;
        expect(z.sec, p.step).toBeLessThanOrEqual(Math.min(...u.steps.filter((s) => s.level === 0).map((s) => (sizeFor(units)(s.id, 0)?.sec ?? 1e9))));
        expect(z.sec, p.step).toBeLessThan(20);
        const d = servedReading(drill(p.step), `lt.${seed}`, { sources: null, items: {} });
        expect(d.goal.dynamics, p.step).toBeUndefined();
        expect(Object.keys(d).filter((k) => /dynamic|perf|hairpin/i.test(k)), p.step).toEqual([]);
      }
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(src).toMatch(/sources: probe\.level > 0 \? readSrc : null/);
    expect(src).toMatch(/probe\.level === 0 && \(view\?\.state \?\? st\)\?\.takes === 0 \? \{ open: true \}/);
  });
  it('a reading probe is judged by the one reading bar', () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    const test = src.slice(src.indexOf('function SectionLevelTest('), src.indexOf('function ProbeTake('));
    expect(test).toMatch(/unit\.channel === 'reading' && !mTake\.stopped \? \{ \.\.\.mTake, verdict: sightVerdict\(mTake\) \}/);
  });
});
