// Reviewer 3, 2026-12-25 (item 20): he finished part 2 of the piano level test, left from its result page, and lost it: 13 of 18 areas
// at Level 8, and Progress said Level 0. The placement was written by the button "Start practicing". Owner rule: progress is never
// lost. A part is written the moment it ends, once; the buttons after it only lead on. (The four ways out are played on the real
// store in e2e/play/levelTestPart.play.ts.)
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { stepKeys, stepKeysAt, testEdges, testUnits, unitStarts } from '../src/engine/testUnits';
import { nextProbe, nextSitting, openLevelTest, recordTake, type TestCtx, type TestState } from '../src/engine/levelTest/run';
import { unitsRun } from '../src/engine/levelTest/write';
import { partWriter } from '../src/ui/levelTestSaved';
import { levelTestRows, placedRecsOf, type LevelTestResult } from '../src/ui/levelTestWrite';
import { emptyProgress, type Progress } from '../src/storage/progress';

const units = testUnits('keys', { tracks: ['jazz'] });
const ctx = { units, edges: testEdges(units), known: () => null, knownArea: () => null, selfLevel: 4, cleanSteps: new Set(), use: { takes: {} }, keysOf: (id: string, at?: { level: number }) => (at ? stepKeysAt(id, at.level) : stepKeys(id)), secondsOf: () => 45 } as unknown as TestCtx;
const result = (s: TestState): LevelTestResult => {
  const run = unitsRun(units, s, 'jazz');
  return { course: 'keys', starts: unitStarts('keys', run), runs: [run], setup: { byMic: false }, lowerAreas: [], takes: s.takes, clean: run.clean.length };
};
const placedAreas = (p: Progress) => Object.keys(placedRecsOf(p.axisRows, 'keys')).length;

describe('a finished part of the level test', () => {
  it('is in the progress record at every part end, with no button pressed, and nothing falls when the next part is written', async () => {
    let p = emptyProgress();
    let writes = 0;
    const write = partWriter((r) => {
      writes++;
      p = { ...p, axisRows: levelTestRows(p, r, {}, new Date(Date.UTC(2026, 11, 25, 10, writes)), '2026-12-25').axisRows };
    });
    let st = openLevelTest({ kind: 'course' }, ctx, { seed: 'a', catalogue: 'x' });
    const seen: { areas: number; levels: Record<string, number> }[] = [];
    for (let i = 0; i < 400; i++) {
      const s = nextProbe(st, ctx);
      if (s.kind === 'probe') {
        st = recordTake(s.state, ctx, s.probe.level <= 6 ? 'clean' : 'miss');
        continue;
      }
      await write(s.state, () => result(s.state), s.kind === 'done');
      // the part's own screen, its result and "Done" all hand the same end over: one write
      await write(s.state, () => result(s.state), s.kind === 'done');
      const recs = placedRecsOf(p.axisRows, 'keys') as Record<string, { t?: number }>;
      seen.push({ areas: placedAreas(p), levels: Object.fromEntries(Object.entries(recs).map(([k, r]) => [k, r.t ?? 0])) });
      if (s.kind === 'done') break;
      st = nextSitting(s.state);
    }
    expect(seen.length).toBeGreaterThan(1);
    expect(writes).toBe(seen.length);
    expect(seen[0].areas).toBeGreaterThan(0);
    for (let i = 1; i < seen.length; i++) {
      expect(seen[i].areas).toBeGreaterThanOrEqual(seen[i - 1].areas);
      for (const [k, t] of Object.entries(seen[i - 1].levels)) expect(seen[i].levels[k], k).toBeGreaterThanOrEqual(t);
    }
  });
  it('a test left before its first take writes nothing; a failed write is known to its caller (the saved test stays)', async () => {
    let n = 0;
    await partWriter(() => void n++)({ takes: 0, units: {} } as never, () => ({}) as LevelTestResult, false);
    expect(n).toBe(0);
    await expect(partWriter(() => Promise.reject(new Error('disk')))({ takes: 3, units: {} } as never, () => ({}) as LevelTestResult, true)).rejects.toThrow('disk');
  });
  it('the screens write at the end of the part and their buttons only leave (every instrument, and the voice)', () => {
    const drills = readFileSync('src/ui/Drills.tsx', 'utf8');
    const test = drills.slice(drills.indexOf('function SectionLevelTest('), drills.indexOf('function LevelTestResultView('));
    expect(test).toMatch(/nx\?\.kind === 'sitting-end'\) void savePart\(nx\.state, false\)/);
    expect(test).toMatch(/const written = savePart\(s, whole\);[\s\S]{0,700}written\.then\(\(\) => saveTest\(course, null, s\.scope\)/);
    expect(test).toMatch(/<LevelTestResultView [^\n]*onDone=\{onDone\}/);
    const voice = readFileSync('src/ui/VoiceLevelTest.tsx', 'utf8');
    expect(voice).toMatch(/setSummary\(nx\.state\);\s+savePart\(nx\.state\);/);
    expect(voice).toMatch(/onDone=\{onDone\}/);
    // the placement is written from the part's end only
    const leave = /onDone=\{\(\) => \{([\s\S]{0,300}?)\n\s+\}\}/g;
    for (const f of [drills.slice(drills.indexOf('<TechLevelTest'), drills.indexOf("view.k === 'kit'")), readFileSync('src/ui/Vocal.tsx', 'utf8')]) for (const m of f.matchAll(leave)) expect(m[1]).not.toMatch(/writeLevelTest/);
  });
});
