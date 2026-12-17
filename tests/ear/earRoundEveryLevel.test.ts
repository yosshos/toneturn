// Owner 2026-12-18: every Ear area has a promotion round at every level it has steps, drawn only from the existing
// steps the one Ear area map already places in that area at that level (no new content). A level with steps and fewer
// than 2 quick-answer steps is a content gap (EAR_ROUND_GAPS), never filled by invention. The round itself is the one
// shared round (the planner, the runner, the session cooldown and the retry wait: earRoundShared.test.ts).
import { describe, it, expect } from 'vitest';
import { EAR_AREA_IDS, EAR_NO_CONTENT, EAR_ROUND_GAPS, EAR_TIER, quickAnswerLevel, type EarArea } from '../../src/content/earTier';
import { stepCatalogue } from '../../src/engine/path';
import { inCourse } from '../../src/engine/courses';
import { contentTier } from '../../src/engine/contentTier';
import { earAreaOfSkill } from '../../src/engine/earAreas';
import { eligibleSet, roundTiers, workingTier } from '../../src/engine/earLevel';
import { earRoundLesson, engineTable } from '../../src/engine/earWriters';

/** The Ear course's topic steps by (area, tier) as the one map reads them: EAR_TIER where placed, else the step's skill
 *  area and its path tier. */
function stepsByCell(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const s of stepCatalogue()) {
    if (s.kind !== 'topic' || !s.topic || !s.level || !inCourse(s, 'ear')) continue;
    const key = `${s.topic}:${s.level}`;
    const area = EAR_TIER[key]?.area ?? (s.skill ? earAreaOfSkill(s.skill) : undefined);
    const t = EAR_TIER[key]?.t ?? contentTier(key);
    if (!area || t === null) continue;
    const k = `${area}|${t}`;
    out.set(k, [...(out.get(k) ?? []), key]);
  }
  return out;
}

describe('an Ear round at every level with steps (owner 2026-12-18)', () => {
  const cells = stepsByCell();
  const table = engineTable();

  it('every (area, level with steps) has a round, or is a listed content gap with < 2 quick-answer steps', () => {
    const missing: string[] = [];
    for (const area of EAR_AREA_IDS)
      for (let t = 0; t <= 8; t++) {
        const steps = cells.get(`${area}|${t}`) ?? [];
        if (!steps.length) continue;
        const hasRound = roundTiers(table, area).includes(t);
        const gap = (EAR_ROUND_GAPS[area] ?? []).includes(t);
        if (hasRound) expect(gap, `${area} L${t} has a round and is listed as a gap`).toBe(false);
        else if (!gap) missing.push(`${area} L${t}: ${steps.join(' ')}`);
        else expect(steps.filter(quickAnswerLevel).length, `${area} L${t}: listed as a gap but has quick answers to build a round`).toBeLessThan(2);
      }
    expect(missing).toEqual([]);
  });

  it('a level listed with no round has no steps there, or is a content gap', () => {
    for (const area of EAR_AREA_IDS)
      for (const t of EAR_NO_CONTENT[area]) {
        const steps = cells.get(`${area}|${t}`) ?? [];
        expect(!steps.length || (EAR_ROUND_GAPS[area] ?? []).includes(t), `${area} L${t}: ${steps.join(' ')}`).toBe(true);
      }
    for (const [area, ts] of Object.entries(EAR_ROUND_GAPS)) for (const t of ts) expect(EAR_NO_CONTENT[area as EarArea]).toContain(t);
  });

  it('each round is drawn only from the steps of its area and level, through the one round lesson builder', () => {
    for (const area of EAR_AREA_IDS)
      for (const t of roundTiers(table, area)) {
        const E = eligibleSet(table, area, t);
        const steps = new Set(cells.get(`${area}|${t}`) ?? []);
        for (const ex of E) expect(steps.has(ex), `${area} L${t}: ${ex} is not a step there`).toBe(true);
        const lesson = earRoundLesson({ table, area, t, seed: 7 + t, n: 2 * E.length });
        expect(lesson, `${area} L${t}`).not.toBeNull();
        // the builder draws equal shares from every exercise of the level, one answer each (breadth-first, earWriters.ts)
        expect(lesson!.questions.length).toBe(2 * E.length);
      }
  });

  it('the filled levels are each their own working tier (no longer folded into the next round)', () => {
    expect(workingTier(table, 'memory', 1, null)).toBe(2);
    expect(workingTier(table, 'memory', 4, null)).toBe(5);
    expect(workingTier(table, 'memory', 5, null)).toBe(6);
    expect(workingTier(table, 'expression', null, null)).toBe(1);
    expect(workingTier(table, 'expression', 2, null)).toBe(4);
    expect(workingTier(table, 'rhythm', 6, null)).toBe(7);
  });
});
