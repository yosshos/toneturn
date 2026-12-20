// SPEC-LEVEL-TEST-ADAPTIVE v0.4 §2.1, §5.1, §6.1, §9 7g: the Ear course's level test runs on the one engine
// (engine/levelTest/run.ts through earLevelTest.ts): registry units, the same bracket, seeds and agreement, one probe =
// EAR_PROBE_Q questions; the old Ear search of placement.ts is gone.

import { existsSync, readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { adaptEarTest, earProbeQ, earTestLesson, earTestUnits, earTestPlan, earTestResults, replayEarTest, rungOfTier, type EarTestLessonDef } from '../../src/engine/earLevelTest';
import { earTierAnchor, earTiers } from '../../src/engine/earPlacedTier';
import { earAreaOfSkill, type EarArea } from '../../src/engine/earAreas';
import type { LessonDef, SkillId } from '../../src/engine/lesson';
import type { SessionState } from '../../src/engine/session';

type Rec = SessionState['records'][number];
/** Answer a generated Ear test to its end: `right(skill, rung, n)` decides each answer. */
function runEar(def: LessonDef, right: (skill: SkillId, rung: number, n: number) => boolean, stopAfter?: number): SessionState {
  const max = stopAfter ?? 400;
  let s = { lesson: def, index: 0, records: [] as Rec[] } as unknown as SessionState;
  for (let n = 0; n < max; n++) {
    const q = s.lesson.questions[s.index];
    const m = /^p:([a-z-]+):(\d+):/.exec(q.id)!;
    const ok = right(m[1] as SkillId, Number(m[2]), n);
    const records = [...s.records];
    records[s.index] = { outcome: ok ? 'correct' : 'wrong', attempts: [{ correct: ok }] } as unknown as Rec;
    s = { ...s, records };
    const qs = adaptEarTest(s, 7);
    if (qs.length === s.lesson.questions.length) return s;
    s = { ...s, lesson: { ...s.lesson, questions: qs }, index: s.index + 1 };
    if (stopAfter !== undefined && n + 1 >= stopAfter) return s;
  }
  throw new Error('the Ear test did not end');
}

describe('Ear course level test on the one engine', () => {
  it('a strong learner climbs and is placed high; every placed skill is set inside its tier band through the anchor table', () => {
    const def = earTestLesson(1, {})!;
    expect(def).not.toBeNull();
    const s = runEar(def, () => true);
    const res = earTestResults(s);
    expect(res.length).toBeGreaterThan(5);
    for (const r of res) {
      if (r.skill === 'timing' || r.tier === null) continue;
      const area = earAreaOfSkill(r.skill) as EarArea;
      expect(r.low).toBe(Math.round(earTierAnchor(area, r.tier)!));
      expect(r.rating).toBeGreaterThanOrEqual(r.low);
      expect(r.rating).toBeLessThanOrEqual(r.high);
    }
    const own = res.filter((r) => !r.derived && r.tier !== null);
    for (const r of own) expect(r.tier).toBe(Math.max(...earTiers(earAreaOfSkill(r.skill) as EarArea)));
  });
  it('area agreement (§4.6, owner 2026-12-20): two skills of an area at one tier place a sibling that has its own evidence at that tier, not asked; one with none is asked', () => {
    // every skill has accumulated evidence at its area's top tier (the priors are the Ear course's practice record)
    const priors: Partial<Record<SkillId, number>> = {};
    for (const u of earTestUnits().filter((x) => x.probe)) {
      const area = earAreaOfSkill(u.key) as EarArea;
      const top = Math.max(...earTiers(area));
      priors[u.key as SkillId] = Math.round(earTierAnchor(area, top)!);
    }
    const withEvidence = earTestPlan(runEar(earTestLesson(2, { priors })!, () => true));
    expect(withEvidence.skills.some((x) => x.role === 'derived' && x.asked === 0)).toBe(true);
    // the same learner with no practice record: nothing is inferred from siblings, every skill is probed
    const cold = earTestPlan(runEar(earTestLesson(2, {})!, () => true));
    expect(cold.skills.some((x) => x.role === 'derived' && x.asked === 0)).toBe(false);
  });
  it('a beginner who misses everything is "just starting" (no tier, never a zero level)', () => {
    const s = runEar(earTestLesson(3, {})!, () => false);
    const res = earTestResults(s).filter((r) => r.skill !== 'timing');
    expect(res.length).toBeGreaterThan(0);
    for (const r of res) expect(r.tier === null || r.derived).toBe(true);
  });
  it('one probe = EAR_PROBE_Q questions (3 with ≥ 4 choices, 4 with 2–3); a second wrong ends the probe at once', () => {
    expect(earProbeQ(4)).toBe(3);
    expect(earProbeQ(2)).toBe(4);
    expect(earProbeQ(3)).toBe(4);
    const def = earTestLesson(4, {})!;
    const first = /^p:([a-z-]+):(\d+):/.exec(def.questions[0].id)!;
    const s = runEar(def, (k, _r, n) => !(k === first[1] && n < 2), 2);
    const r = replayEarTest(s);
    // two wrong answers of the first probe: a miss, the next probe of the same skill one level down (or a new skill)
    expect(r.cur?.answered).toBe(0);
  });
  it('a scope of one area probes only that area; a skipped skill is not probed and gets no result', () => {
    const def = earTestLesson(5, { scope: { kind: 'area', areas: ['harmony'] }, skipped: ['modes'] })!;
    const s = runEar(def, () => true);
    const asked = new Set(s.lesson.questions.map((q) => /^p:([a-z-]+):/.exec(q.id)![1]));
    for (const k of asked) expect(earAreaOfSkill(k)).toBe('harmony');
    expect(asked.has('modes')).toBe(false);
    expect(earTestResults(s).some((r) => r.skill === 'modes')).toBe(false);
  });
  it('a re-test starts one level below the known tier (priors read through the anchor table)', () => {
    const area = earAreaOfSkill('chords') as EarArea;
    const ts = earTiers(area);
    const t = ts[Math.min(3, ts.length - 1)];
    const def = earTestLesson(6, { scope: { kind: 'units', units: ['chords'] }, priors: { chords: earTierAnchor(area, t)! + 1 } }) as EarTestLessonDef;
    const below = ts[Math.max(0, ts.indexOf(t) - 1)];
    expect(def.questions[0].id).toBe(`p:chords:${rungOfTier('chords', below)}:1`);
  });
  it('the replay is deterministic: a reload resumes at the same probe', () => {
    const def = earTestLesson(8, {})!;
    const s = runEar(def, (_k, _r, n) => n % 3 !== 0, 9);
    expect(JSON.stringify(replayEarTest(s).cur)).toBe(JSON.stringify(replayEarTest(JSON.parse(JSON.stringify(s))).cur));
  });
});

describe('7g lt-per-course: one engine, the old layers gone', () => {
  it('the Ear search of placement.ts and the voice test engine are deleted (grep by name)', () => {
    const placement = readFileSync('src/engine/placement.ts', 'utf8');
    for (const n of ['searchSkill', 'searchRange', 'SearchState', 'planPlacement', 'PlacementPlan', 'SkillPlan', 'PLACEMENT_BUDGET', 'placementTestBudget', 'DERIVE_DISCOUNT', 'DERIVE_HALF', 'CROSS_AREA_DISCOUNT', 'FIRST_PRIOR', 'PlacementRole', 'PlacementAnswer', 'export const AGREE'])
      expect(placement.includes(n), n).toBe(false);
    expect(existsSync('src/engine/voiceLevelTest.ts')).toBe(false);
  });
  it('7i: every Ear and voice entry point opens openLevelTest; the old openers are gone', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    expect(app).not.toMatch(/\bopenVoiceTest\b|\bopenEarAreaRetest\b|\bopenCatchUpPlacement\b|\bopenPlacement\b/);
  });
  it('the channel-check drills and the "check" run kind are gone (the Reading / By-ear units replaced them)', () => {
    const src = readFileSync('src/engine/channelPlan.ts', 'utf8') + readFileSync('src/engine/testPlacement.ts', 'utf8');
    expect(src).not.toMatch(/earCheckDrill|sightCheckDrill|kind: 'check'/);
  });
});
