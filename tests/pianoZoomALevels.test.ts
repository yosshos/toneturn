// Zoom-out A's new piano levels (scales-37 minor pentatonic, k-theory-8…10 digital patterns, k-comp-8 jazz waltz):
// each opens its own mini-lesson (short + In depth, bilingual, no emoji), and the level test can place it.
import { describe, expect, it } from 'vitest';
import { MINI_LESSONS } from '../src/content/minilessons';
import { UNIT_LESSON } from '../src/content/units';
import { DRILL_CONCEPT } from '../src/content/theoryConcepts';
import { testedLevelIds } from '../src/engine/ladderFacts';
import { contentTier } from '../src/engine/contentTier';

import { unitStarts } from '../src/engine/testUnits';
import { levelTestUnits, unitOfStep } from './levelTest/reach';
import { techDifficulty } from '../src/engine/ladderFacts';
import { catalog } from '../src/engine/drills/generate';

const LESSON_OF: Record<string, string> = {
  'scales-37': 'minor-pentatonic',
  'k-theory-8': 'digital-patterns',
  'k-theory-9': 'digital-patterns',
  'k-theory-10': 'digital-patterns',
  'k-comp-8': 'jazz-waltz',
};

describe('the new piano levels open their own lesson', () => {
  it('each level → its concept → its lesson (no off-topic family lesson)', () => {
    for (const [lv, lesson] of Object.entries(LESSON_OF)) {
      expect(DRILL_CONCEPT[lv], lv).toBeDefined();
      expect(UNIT_LESSON[`tech:${lv}`], lv).toBe(lesson);
    }
  });
  it('the lessons are bilingual, have an In-depth part, and carry no emoji', () => {
    for (const id of new Set(Object.values(LESSON_OF))) {
      const l = MINI_LESSONS[id];
      expect(l, id).toBeDefined();
      expect(l.steps.length, id).toBeGreaterThanOrEqual(4);
      expect(l.more?.length ?? 0, id).toBeGreaterThanOrEqual(5);
      for (const st of [...l.steps, ...(l.more ?? [])]) expect(st.say.en && st.say.he, `${id}: ${st.say.en}`).toBeTruthy();
      expect(/[\u{1F000}-\u{1FAFF}]/u.test(JSON.stringify(l)), `${id} emoji`).toBe(false);
    }
  });
  it('state what the drills play', () => {
    const txt = (id: string) => JSON.stringify(MINI_LESSONS[id]);
    expect(txt('minor-pentatonic')).toContain('A, C, D, E, G');
    expect(txt('digital-patterns')).toContain('24 orders');
    expect(txt('digital-patterns')).toContain('cycle of 4ths');
    expect(txt('jazz-waltz')).toContain('on 2 and 3');
    expect(txt('jazz-waltz')).toContain('dotted quarters');
  });
});

describe('the level test places the new levels', () => {
  const fam = (id: string) => catalog().find((f) => f.id === id)!;
  /** The family start a placement at `level` of the units holding `family` implies. */
  const startAt = (family: string, level: number) => unitStarts('keys', { units: [{ level, families: [family], how: 'placed' }] })[family as keyof ReturnType<typeof unitStarts>];
  /** The levels of `family` a placement at the top level of the tested units holding it marks done. */
  const provenBy = (family: string) => {
    const units = levelTestUnits('piano').filter((u) => u.steps.some((s) => s.family === family));
    expect(units.length, family).toBeGreaterThan(0);
    const top = Math.max(...units.flatMap((u) => u.levels));
    return testedLevelIds(fam(family).levels, startAt(family, top), techDifficulty);
  };
  it('scales-37 (900) and k-theory-8…10 (1180–1330) are proven by difficulty by a top placement of their tested units', () => {
    expect(provenBy('scales').has('scales-37')).toBe(true);
    for (const n of [8, 9, 10]) expect(provenBy('k-theory').has(`k-theory-${n}`), `k-theory-${n}`).toBe(true);
  });
  it('the jazz waltz is a step of a tested unit; a placement below free comping\'s level proves the two-bar patterns, not free comping', () => {
    const r = unitOfStep('piano', 'k-comp-8');
    expect(r).not.toBeNull();
    const free = contentTier('k-comp-7')!;
    const t = testedLevelIds(fam('k-comp').levels, startAt('k-comp', free - 1), techDifficulty);
    expect(t.has('k-comp-6')).toBe(true);
    expect(t.has('k-comp-7')).toBe(false);
    expect(t.has('k-comp-8')).toBe(false);
    // the jazz waltz is a jazz-track step: a classical-only learner's test does not ask it
    expect(unitOfStep('piano', 'k-comp-8', ['classical'])).toBeNull();

  });
});
