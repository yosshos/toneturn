// The Pulse review (2026-12-15): a step's "New idea · About: …" chip names the lesson of its own topic. A family-wide
// fallback put the cross-rhythm lesson ("About: polyrhythm") on every k-rhythm step, the Pulse steps too. Rule: a
// rhythm lesson opens only steps of the sub-areas it teaches; a step with no fitting lesson shows no chip.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, levelDrills } from '../src/engine/drills/plan';
import { STEP_SUB } from '../src/engine/subAreas';
import { ladderLessonKey, unitLesson } from './lessonOf';
import { taskBriefOf } from '../src/engine/drills/taskBrief';

/** The rhythm lessons and the sub-areas whose steps they may open. */
const LESSON_SUBS: Record<string, string[]> = {
  'basics-beat': ['pulse'],
  'click-backbeat': ['pulse'],
  'gap-click': ['pulse'],
  'click-subdivide': ['subdivision'],
  'poly-tap': ['subdivision'],
  'cross-rhythm': ['subdivision'],
  'hemiola-tap': ['subdivision'],
  'metric-tap': ['subdivision'],
  'odd-groupings': ['subdivision', 'oddmeter'],
};
const lessonOf = (family: string, ref: string): string | null => {
  const k = ladderLessonKey('tech', { family, ref });
  return k ? (unitLesson(k)?.id ?? null) : null;
};

describe("a step's topic chip matches its sub-area", () => {
  it('every piano step that opens with a rhythm lesson is in a sub-area that lesson teaches', () => {
    const wrong: string[] = [];
    for (const f of families('piano'))
      for (const l of f.levels) {
        const id = lessonOf(f.id, l.id);
        const sub = STEP_SUB[l.id];
        if (id && sub && LESSON_SUBS[id] && !LESSON_SUBS[id].includes(sub)) wrong.push(`${l.id} (${sub}) → ${id}`);
      }
    expect(wrong).toEqual([]);
  });
  it('the Pulse steps open with the beat and click lessons, never polyrhythm', () => {
    const got = Object.fromEntries(Array.from({ length: 10 }, (_, i) => 16 + i).map((n) => [n, lessonOf('k-rhythm', `k-rhythm-${n}`)]));
    expect(got).toEqual({ 16: 'basics-beat', 17: 'basics-beat', 18: 'basics-beat', 19: 'basics-beat', 20: 'basics-beat', 21: 'click-backbeat', 22: 'click-backbeat', 23: 'gap-click', 24: 'gap-click', 25: 'gap-click' });
  });
  it('the cross-rhythm lesson opens only the cross-rhythm step; each other step opens its own topic lesson (k-rhythm-14 is the rit. / a tempo step, SPEC-LESSONS-PASS W4)', () => {
    expect(lessonOf('k-rhythm', 'k-rhythm-6')).toBe('cross-rhythm');
    // Lessons pass W4 (0.231) gave every k-rhythm step its own lesson; the old "no lesson, no chip" example is gone.
    expect(lessonOf('k-rhythm', 'k-rhythm-14')).toBe('rit-a-tempo');
    expect(lessonOf('k-rhythm', 'k-rhythm-15')).toBe('duplets-cut-time');
    const cross = families('piano').find((f) => f.id === 'k-rhythm')!.levels.filter((l) => lessonOf('k-rhythm', l.id) === 'cross-rhythm');
    expect(cross.map((l) => l.id)).toEqual(['k-rhythm-6']);
  });
});

describe('the tap-along brief says what happens', () => {
  const kr = families('piano').find((f) => f.id === 'k-rhythm')!;
  it('one line: the app plays the piece, you tap the beat on one key (he + en); the bar count never splits', () => {
    for (const n of [16, 18])
      for (const d of levelDrills(kr.levels.find((l) => l.id === `k-rhythm-${n}`)!, 'fifths-up')) {
        const b = taskBriefOf(d);
        expect(b.plays?.en).toBe('The app plays the piece; you tap the beat on one key.');
        expect(b.plays?.he).toBe('האפליקציה מנגנת את היצירה; אתם מקישים את הפעמה בקליד אחד.');
        expect(d.title.en).toMatch(/\(\d+ bars\)/);
        expect(d.title.he).toMatch(/\(\d+ תיבות\)/);
      }
  });
  it('no play-along line on an item the app does not play through', () => {
    for (const d of levelDrills(kr.levels.find((l) => l.id === 'k-rhythm-25')!, 'fifths-up')) expect(taskBriefOf(d).plays).toBeUndefined();
  });
});
