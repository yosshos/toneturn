// SPEC-COURSE-ENTRY v0.2 §3.5, §8 T8: one registry of settings. Every setting has one scope; global Settings renders only
// the app ones, Course settings only the course ones its row lists (and whose shownWhen holds), in SETTING_DEFS order. A
// course's goal is its own (the row's first by default); exam prep and the Ear's jazz extra still win in Ear.
import { describe, expect, it } from 'vitest';
import { COURSE_DEFS, COURSE_IDS } from '../src/engine/registry';
import { APP_SETTINGS, COURSE_SETTINGS, courseSettingCards, leftOut, SETTING_DEFS, SETTING_IDS, settingScope, storedGoal } from '../src/engine/registry/settings';
import { courseGoal } from '../src/engine/courses';

describe('T8 setting scopes', () => {
  it('every setting has exactly one scope; app and course ids split the registry', () => {
    for (const id of SETTING_IDS) expect(['app', 'course'], id).toContain(settingScope(id));
    expect([...APP_SETTINGS, ...COURSE_SETTINGS].sort()).toEqual([...SETTING_IDS].sort());
    expect(APP_SETTINGS.filter((id) => (COURSE_SETTINGS as readonly string[]).includes(id))).toEqual([]);
    expect(COURSE_SETTINGS).toEqual(['examPrep', 'goal', 'pathMode', 'answers', 'channelSelf', 'fingerCoach']);
  });

  it("each course row lists course-scope ids only, and Course settings shows exactly the listed ones whose shownWhen holds, in registry order", () => {
    for (const c of COURSE_IDS) {
      const row = COURSE_DEFS[c];
      for (const id of row.settings) expect(COURSE_SETTINGS, `${c} ${id}`).toContain(id);
      const cards = courseSettingCards(row);
      const order = (ids: readonly string[]) => [...ids].sort((a, b) => SETTING_IDS.indexOf(a as never) - SETTING_IDS.indexOf(b as never));
      expect(cards, c).toEqual(order(cards));
      for (const id of row.settings) {
        const w = (SETTING_DEFS[id] as { shownWhen?: { list: 'goals' | 'answers'; min: number } }).shownWhen;
        expect(cards.includes(id), `${c} ${id}`).toBe(!w || row[w.list].length >= w.min);
      }
    }
    // the spec's examples: piano offers no "No singing"; drums no Goal; Ear has exam prep, nobody else
    expect(COURSE_DEFS.keys.answers).not.toContain('sing');
    expect(courseSettingCards(COURSE_DEFS.drums)).not.toContain('goal');
    expect(COURSE_IDS.filter((c) => courseSettingCards(COURSE_DEFS[c]).includes('examPrep'))).toEqual(['ear']);
  });

  it('a fake course is data only: goals ≥ 2 shows the Goal, < 2 hides it; no answer modes hides the answers', () => {
    expect(courseSettingCards({ settings: ['goal'], goals: ['general', 'read'], answers: [] })).toEqual(['goal']);
    expect(courseSettingCards({ settings: ['goal'], goals: ['general'], answers: [] })).toEqual([]);
    expect(courseSettingCards({ settings: ['answers', 'pathMode'], goals: [], answers: [] })).toEqual(['pathMode']);
    expect(courseSettingCards({ settings: ['answers'], goals: [], answers: ['mic'] })).toEqual(['answers']);
    // an app id in a row is never a course card
    expect(courseSettingCards({ settings: ['language', 'pathMode'], goals: [], answers: [] })).toEqual(['pathMode']);
  });

  it("courseGoal: the row's first goal by default; a stored course goal wins on that course only; exam prep and the jazz extra win in Ear", () => {
    for (const c of COURSE_IDS) expect(courseGoal(c), c).toBe(COURSE_DEFS[c].goals[0]);
    const s = { courseSet: { keys: { goal: 'read' } } };
    expect(courseGoal('keys', false, false, s)).toBe('read');
    expect(courseGoal('ear', false, false, s)).toBe('general');
    // a goal the row does not list is ignored
    expect(storedGoal({ courseSet: { drums: { goal: 'read' } } }, 'drums')).toBe('general');
    const ear = { courseSet: { ear: { goal: 'read' } } };
    expect(courseGoal('ear', false, false, ear)).toBe('read');
    expect(courseGoal('ear', false, true, ear)).toBe('jazz');
    expect(courseGoal('ear', true, true, ear)).toBe('exam');
    // exam prep belongs to the Ear row only
    expect(courseGoal('keys', true, true, s)).toBe('read');
  });

  it('left-out modes: a listed mode is the course value; the mic is never left out where unlisted; singing is left out on an instrument course only', () => {
    expect(leftOut({}, 'ear', 'sing')).toBe(false);
    expect(leftOut({ courseSet: { ear: { noSing: true } } }, 'ear', 'sing')).toBe(true);
    expect(leftOut({ courseSet: { ear: { noSing: true } } }, 'keys', 'mic')).toBe(false);
    expect(leftOut({}, 'guitar', 'mic')).toBe(false);
    expect(leftOut({}, 'keys', 'sing')).toBe(true);
    expect(leftOut({}, 'voice', 'sing')).toBe(false);
  });
});
