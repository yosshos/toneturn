// SPEC-COURSE-ENTRY v0.2 §3.5, §8 T8: one registry of settings. Every setting has one scope; global Settings renders only
// the app ones, Course settings only the course ones its row lists (and whose shownWhen holds), in SETTING_DEFS order. A
// owner 2026-12-18: no goal setting anywhere; Ear's exam prep is its own toggle and weighs the path itself.
import { describe, expect, it } from 'vitest';
import { COURSE_DEFS, COURSE_IDS } from '../src/engine/registry';
import { APP_SETTINGS, COURSE_SETTINGS, courseSettingCards, leftOut, SETTING_DEFS, SETTING_IDS, settingScope } from '../src/engine/registry/settings';
import { courseInput } from '../src/engine/courses';
import type { PathInput } from '../src/engine/path';

describe('T8 setting scopes', () => {
  it('every setting has exactly one scope; app and course ids split the registry', () => {
    for (const id of SETTING_IDS) expect(['app', 'course'], id).toContain(settingScope(id));
    expect([...APP_SETTINGS, ...COURSE_SETTINGS].sort()).toEqual([...SETTING_IDS].sort());
    expect(APP_SETTINGS.filter((id) => (COURSE_SETTINGS as readonly string[]).includes(id))).toEqual([]);
    expect(COURSE_SETTINGS).toEqual(['examPrep', 'pathMode', 'answers', 'channelSelf', 'fingerCoach']);
  });

  it("each course row lists course-scope ids only, and Course settings shows exactly the listed ones whose shownWhen holds, in registry order", () => {
    for (const c of COURSE_IDS) {
      const row = COURSE_DEFS[c];
      for (const id of row.settings) expect(COURSE_SETTINGS, `${c} ${id}`).toContain(id);
      const cards = courseSettingCards(row);
      const order = (ids: readonly string[]) => [...ids].sort((a, b) => SETTING_IDS.indexOf(a as never) - SETTING_IDS.indexOf(b as never));
      expect(cards, c).toEqual(order(cards));
      for (const id of row.settings) {
        const w = (SETTING_DEFS[id] as { shownWhen?: { list: 'answers'; min: number } }).shownWhen;
        expect(cards.includes(id), `${c} ${id}`).toBe(!w || row[w.list].length >= w.min);
      }
    }
    // the spec's examples: piano offers no "No singing"; no course has a Goal (owner 2026-12-18); Ear has exam prep, nobody else
    expect(COURSE_DEFS.keys.answers).not.toContain('sing');
    for (const c of COURSE_IDS) expect(courseSettingCards(COURSE_DEFS[c]) as string[], c).not.toContain('goal');
    expect(COURSE_IDS.filter((c) => courseSettingCards(COURSE_DEFS[c]).includes('examPrep'))).toEqual(['ear']);
  });

  it('a fake course is data only: no answer modes hides the answers', () => {
    expect(courseSettingCards({ settings: ['answers', 'pathMode'], answers: [] })).toEqual(['pathMode']);
    expect(courseSettingCards({ settings: ['answers'], answers: ['mic'] })).toEqual(['answers']);
    // an app id in a row is never a course card
    expect(courseSettingCards({ settings: ['language', 'pathMode'], answers: [] })).toEqual(['pathMode']);
  });

  it('no goal on any path input; exam prep marks the Ear input only (it weighs what the exams test)', () => {
    const base = { packs: [], plays: [], noSing: false, noMic: false } as unknown as PathInput;
    for (const c of COURSE_IDS) expect('goal' in courseInput(base, c, true, true), c).toBe(false);
    expect(courseInput(base, 'ear', true).examPrep).toBe(true);
    expect(courseInput(base, 'ear', false).examPrep).toBeUndefined();
    expect(courseInput(base, 'keys', true).examPrep).toBeUndefined();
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
