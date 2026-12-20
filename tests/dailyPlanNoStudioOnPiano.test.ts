// SPEC-IMPROV-FOLD D6/D8 (owner 2026-12-20, walk-1220 finding 1): the piano's daily plan holds improvisation TAKES only. The old
// studio part (`da-improv-studio`, the `then` of improvSplit, or a whole studio block) is gone from the keys course for every
// track and length; guitar, bass, voice and ear keep the studio until each has a stage ladder.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { COURSE_IDS } from '../src/engine/courses';
import { courseTrackIds } from '../src/engine/styles';
import { COURSE_DEFS } from '../src/engine/registry';
import { daPlan, STUDIO_FOLDED } from '../src/ui/dailyPlan';

const DAY = '2026-11-30';
const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const isStudio = (b: { id: string; target: { kind: string; mode?: string } }): boolean => b.id.endsWith('-studio') || (b.target.kind === 'improv' && b.target.mode === 'improv');

describe('the daily plan holds no old improvisation studio on the piano', () => {
  it('the folded set is the piano only', () => {
    expect([...STUDIO_FOLDED]).toEqual(['keys']);
  });
  it('every course, every track (and the many-track pair), every length: keys never plans the studio', () => {
    const seenElsewhere: string[] = [];
    for (const course of COURSE_IDS) {
      const tracks = courseTrackIds(course);
      const sets: (string[] | null)[] = tracks.length ? tracks.map((t) => [t as string]) : [null];
      if (tracks.length > 1 && COURSE_DEFS[course].pick === 'many') sets.push(tracks.map(String));
      const instrument = COURSE_DEFS[course].modes[0].instrument === 'drums' ? 'drums' : COURSE_DEFS[course].modes[0].instrument === 'piano' ? 'piano' : COURSE_DEFS[course].modes[0].instrument;
      const ds = { instrument, keyOrder: 'fifths-up' } as never;
      for (const set of sets)
        for (const T of [20, 30, 45, 60, 90]) {
          const s = { courseStart: { [course]: { report: 'well' } }, drillStart: {}, ...(set ? { courseTracks: { [course]: { tracks: set, electives: [] } } } : {}) } as unknown as Settings;
          for (const studioSessions of [0, 3]) {
            const p = daPlan({ s, ds, items: {}, course, day: DAY, T, reviewsDue: 0, view, midi: true, input: true, cover: {}, studioSessions });
            if (!p) continue;
            const studios = p.blocks.filter(isStudio);
            if (course === 'keys') expect(studios.map((b) => b.id), `${course} ${set?.join('+')} T${T}`).toEqual([]);
            else if (studios.length) seenElsewhere.push(course);
            // the minutes still sum to the day
            expect(p.blocks.reduce((n, b) => n + b.minutes, 0), `${course} ${set?.join('+')} T${T}`).toBe(T);
          }
        }
    }
    // the gate is the piano's alone: some other course still plans its studio part
    expect(new Set(seenElsewhere).size).toBeGreaterThan(0);
  }, 240_000);
});
