// Review round 2 of SPEC-VOICE-2 stage 10d: after the licks / transcription reorder, ear + jazz at 1400 never met
// "Coltrane substitutions": the slot rule (a repertoire item every third unit, difficulty <= the unit's + 100) missed it
// once the path's deepest units had passed. An item harder than anything still ahead now takes a free slot. Walks run to
// the end of the path (not capped): every repertoire item the base build (1ea77237) placed is still placed. (All 36
// course / jazz / rating walks were compared offline against the base: none loses an item.)
import { describe, expect, it } from 'vitest';
import { courseInput, type CourseId } from '../src/engine/courses';
import { buildPath, type PathFacts, type PathInput } from '../src/engine/path';
import { COURSE_SUBS, SKILLS } from '../src/engine/rating';
import { ladderFamiliesFor, ladderHiddenFor } from '../src/engine/ladderFacts';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { unitEndSteps } from '../src/engine/pathBonus';

// the repertoire items each full walk reached at the base (1ea77237). Known gap (review round 3 N3), not caused by this
// branch: ear+jazz@1400 lacks ear:odd-ear at the base too (it is in the 1250 walk), so this test does not demand it.
const BASE: Record<string, string> = {
  'ear+jazz@1250': 'ear:autumn-ear ear:bird-ear ear:blues-forms ear:coltrane-ear ear:functions-ear ear:odd-ear ear:pop-progressions ear:rhythm-ear ear:sing-tunes ear:subs-ear ear:turnarounds-ear ear:two-five-ear jazz:autumn jazz:bird-blues jazz:blue-bossa jazz:blues-basic jazz:blues-f jazz:coltrane-subs jazz:giant jazz:guide-tones jazz:ladybird jazz:maiden jazz:minor-blues jazz:miss-jones jazz:misty jazz:never-another jazz:progressions jazz:rhythm-full jazz:satin jazz:so-what jazz:solar jazz:song-father jazz:stella jazz:tune-up jazz:two-five-keys jazz:valentine',
  'ear+jazz@1400': 'ear:autumn-ear ear:bird-ear ear:blues-forms ear:coltrane-ear ear:functions-ear ear:pop-progressions ear:rhythm-ear ear:sing-tunes ear:subs-ear ear:turnarounds-ear ear:two-five-ear jazz:autumn jazz:bird-blues jazz:blue-bossa jazz:blues-basic jazz:blues-f jazz:coltrane-subs jazz:giant jazz:guide-tones jazz:ladybird jazz:maiden jazz:minor-blues jazz:miss-jones jazz:misty jazz:never-another jazz:progressions jazz:rhythm-full jazz:satin jazz:so-what jazz:solar jazz:song-father jazz:stella jazz:tune-up jazz:two-five-keys jazz:valentine',
  'drums+jazz@1000': 'drums:bossa drums:groove-fill drums:jazz-waltz drums:odd-9 drums:rock-beat drums:samba drums:shuffle drums:slow-blues drums:swing-ride drums:swing-standard drums:trading drums:up-tempo',
  'voice+jazz@1000': 'voice:blue-window voice:corner-light voice:fast-tracks voice:greensleeves voice:guide-tones voice:homeward voice:low-road-blues voice:morning-line voice:rio-gray voice:roots-i4v voice:saints-jazz voice:scat-landing voice:slow-harbor voice:swing-low-jazz',
};

const base: PathInput = { track: 'hobby', goal: 'general', hidden: [], noSing: false, noMic: false, priorities: null, packs: [], plays: [], minutes: 10, ratings: {} as PathInput['ratings'], events: [], facts: {}, keep: [], reviewDue: 0, now: new Date('2026-11-14T10:00:00Z') };
/** A rated learner who passes every step of each current unit, to the end of the path: the repertoire steps met. */
function reps(c: CourseId, jazz: boolean, r: number): Set<string> {
  const ratings = Object.fromEntries([...SKILLS, ...COURSE_SUBS].map((k) => [k, { r, n: 40, correct: 30, recent: [] }])) as unknown as PathInput['ratings'];
  let facts: PathFacts = {};
  const out = new Set<string>();
  for (let u = 0; u < 600; u++) {
    const v = buildPath({ ...courseInput({ ...base, ratings, packs: jazz ? ['jazz'] : [] }, c), ladderFamilies: ladderFamiliesFor(c, DEFAULT_DRILL_SETTINGS), ladderHidden: ladderHiddenFor(c, undefined, undefined, false, DEFAULT_DRILL_SETTINGS), facts });
    const cur = v.units.find((x) => x.status === 'current');
    if (!cur) break;
    for (const x of cur.steps) if (x.step.id.startsWith('rep:')) out.add(x.step.id.slice(4));
    const steps = { ...(facts.steps ?? {}) };
    for (const x of cur.steps) steps[x.step.id] = { stars: 3, at: '2026-11-14T10:00:00Z' };
    facts = { ...facts, steps, units: [...(facts.units ?? []), ...(v.freeze ? [{ ...v.freeze, at: '2026-11-14T10:00:00Z' }] : [])] };
  }
  return out;
}

describe('no repertoire item is lost (review round 2)', () => {
  it('a slot with no fitting item takes one harder than anything still ahead, never one a later unit can still fit', () => {
    const rep = (id: string, difficulty: number) => ({ id, rep: { course: 'jazz', id }, difficulty }) as unknown as Parameters<typeof unitEndSteps>[2][number];
    expect(unitEndSteps(3, 1500, [rep('a', 1840)], 1700).map((s) => s.id)).toEqual(['a']);
    expect(unitEndSteps(3, 1500, [rep('a', 1840)], 1900).map((s) => s.id)).toEqual([]);
    expect(unitEndSteps(3, 1500, [rep('a', 1840), rep('b', 1550)], 1700).map((s) => s.id)).toEqual(['b']);
  });
  for (const [key, ids] of Object.entries(BASE)) {
    const [, c, j, r] = /^([a-z]+)(\+jazz)?@(\d+)$/.exec(key)!;
    it(`${key}: every item the base placed, walked to the end of the path`, () => {
      const got = reps(c as CourseId, !!j, Number(r));
      for (const id of ids.split(' ')) expect(got, `${key} lost ${id}`).toContain(id);
    }, 900_000);
  }
});
