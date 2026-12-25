// Owner 2026-12-22 (piano audit #7): ONE next step (engine/nextStep.ts). It reads the working level and the learner's
// tracks, and every place that says what to do next names the same one: the level card, the skill map, What's next, the
// track week, Today. A learner placed at 6 is never sent to the first steps. Both tracks and no placement: as before
// (the hashes were taken from the code BEFORE the change).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';
import { contentTier } from '../src/engine/contentTier';
import { nextStepId, nextSteps, type TrackNext } from '../src/engine/nextStep';
import type { TrackId } from '../src/engine/styles';
import { STEP_SUB } from '../src/engine/subAreas';
import { trackLevels } from '../src/engine/trackLevels';
import { stepInTracks } from '../src/engine/tracks';
import { registerProgressStores, sourcesOf } from '../src/ui/courseProgress';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { ProgressOverview } from '../src/ui/ProgressOverview';
import { SkillMap } from '../src/ui/SkillMap';
import { TodayNextStep } from '../src/ui/TodayExtras';
import { STRINGS } from '../src/i18n/strings';
import { buildPath, pendingChecks, type PathFacts, type UnitStep } from '../src/engine/path';
import { difficultyTier } from '../src/engine/pathLadder';
import { withLevelPlaced } from '../src/engine/ladderFacts';
import { conceptStepOf } from '../src/engine/workout2';
import { pathInputFrom } from '../src/ui/Path';
import { DAY, placedAt, register, type PlacedLearner } from './placedLib';
import { earnedAll, earnedItems, storeRows } from './frontierLib';

vi.setConfig({ testTimeout: 600_000 });
const NOW = Date.parse(`${DAY}T12:00:00Z`);
const nextsOf = (l: PlacedLearner): TrackNext[] => {
  register(l);
  return nextSteps(trackLevels('keys', { ...sourcesOf({ drillItems: l.items ?? {}, vocal: undefined }), now: NOW }, l.tracks ?? ['jazz']));
};
afterEach(() => registerProgressStores({ axis: null, earTrials: null, earRounds: null, levelUps: null, improv: null, track: undefined, tracks: undefined, pieces: [], tunes: null } as never));

/** Every place's name for the next step, as rendered: its `data-next-step-of`. */
const placesOf = (l: PlacedLearner, lang: 'en' | 'he') => {
  register(l);
  const progress = { version: 1, xp: 1, applied: [], lessons: {}, history: [], streak: { count: 1, lastDay: DAY }, review: [], drillItems: l.items ?? {}, axisRows: l.rows } as never;
  const wrap = (el: ReturnType<typeof h>) => renderToStaticMarkup(h(CourseContext.Provider, { value: { active: 'keys', mine: ['keys'], open: () => undefined, examPrep: false, setExamPrep: () => undefined, jazzOn: true, jazzFocus: false } as CourseCtx }, el));
  const ids = (html: string) => [...html.matchAll(/data-next-step-of="([^"]*)"/g)].map((m) => m[1]);
  return {
    overview: ids(wrap(h(ProgressOverview, { lang, progress, onTab: () => undefined }))),
    skills: ids(wrap(h(SkillMap, { t: STRINGS[lang], lang, progress, onBack: () => undefined, onPractice: () => undefined, onPlacement: () => undefined }))),
    today: ids(wrap(h(TodayNextStep, { lang, course: 'keys', progress, onOpen: () => undefined }))),
  };
};

describe('the one next step reads the working level and the tracks', () => {
  for (const track of ['jazz', 'classical'] as TrackId[])
    for (const placed of [0, 3, 6, 8]) {
      it(`${track}, placed ${placed}: toward the level above it, a step of that level in the learner's own track`, () => {
        const [n, ...rest] = nextsOf({ rows: placedAt(placed), tracks: [track as 'jazz'] });
        expect(rest).toEqual([]);
        expect(n.track).toBe(track);
        expect(n.now).toBeNull();
        expect(n.placed).toBe(placed);
        expect(n.to).toBe(Math.min(8, placed + 1));
        expect(n.doNext).not.toBeNull();
        expect(n.have).toEqual([]); // a placement is on the way, never "already there"
        const t = n.step?.target;
        if (n.doNext!.area !== 'repertoire') expect(t, n.doNext!.area).toBeTruthy();
        if (t) {
          expect(contentTier(t.levelId)!, t.levelId).toBeLessThanOrEqual(n.to);
          expect(contentTier(t.levelId)!, t.levelId).toBeGreaterThanOrEqual(placed - 2);
          expect(stepInTracks(t.levelId, [track]), t.levelId).toBe(true);
          expect(STEP_SUB[t.levelId]).toBe(n.step!.sub);
        }
        // every area it asks for names what is in it, at the same level
        for (const r of n.need) expect(r.counted).toBe(true);
      });
      it(`${track}, placed ${placed}: every place names the same step (Hebrew and English)`, () => {
        const l: PlacedLearner = { rows: placedAt(placed), tracks: [track as 'jazz'] };
        const id = nextStepId(nextsOf(l)[0]);
        expect(id).not.toBe('');
        for (const lang of ['he', 'en'] as const) {
          const p = placesOf(l, lang);
          expect(p.overview.length, 'overview: the level card, the skill map card, What is next').toBeGreaterThanOrEqual(3);
          expect(p.skills.length, 'skills').toBeGreaterThanOrEqual(1);
          expect(p.today.length, 'today').toBe(1);
          expect(new Set([...p.overview, ...p.skills, ...p.today])).toEqual(new Set([id]));
        }
      });
    }

  it('a beginner with nothing played: one step, the same everywhere', () => {
    const l: PlacedLearner = { rows: {}, tracks: ['jazz'] };
    const n = nextsOf(l)[0];
    expect(n.to).toBe(0);
    const p = placesOf(l, 'en');
    expect(new Set([...p.overview, ...p.skills, ...p.today])).toEqual(new Set([nextStepId(n)]));
  });
});

describe('two tracks, no placement: the same next steps as before', () => {
  const sha = (x: string) => createHash('sha1').update(x).digest('hex');
  const HW = (n: number) => storeRows(Object.fromEntries(['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv'].map((a) => [a, n])));
  const learners: [string, Omit<PlacedLearner, 'tracks'>][] = [
    ['nothing', { rows: {} }],
    ['earned2', { rows: HW(2), items: earnedAll(2) }],
    ['scales4comping2', { rows: HW(1), items: { ...earnedItems('scales', 4), ...earnedItems('comping', 2) } }],
    ['hw6', { rows: HW(6), items: earnedAll(3) }],
  ];
  // (2026-12-25 eve: hw6's classical step names Time to do next, not Touch: Odd meters at 7 asks a classical player nothing)
  const WANT: Record<string, string> = {
    'jazz+classical nothing': '391ceac523d615d8436c2c5bf3be1cb26cb173de',
    'jazz+classical earned2': '32486cd0862024afa7fe9621e89e09960fcf8741',
    'jazz+classical scales4comping2': '971c37b868855bd5ead447651d93ed8c86aa9fe6',
    'jazz+classical hw6': 'a752c6578ada4085a019eb0049d26f8a41de5cd8',
    'classical+jazz nothing': 'cae302cb76ea46def2e1c58e84e258361eaae954',
    'classical+jazz earned2': '8b038854407936f382c50b1897621e52697cea15',
    'classical+jazz scales4comping2': '588c9e599bcac59ff66b52c97b5a2ac86cad70d9',
    'classical+jazz hw6': 'fc10352cf437bedea38b81693a14edab7a3ca18a',
  };
  for (const tracks of [['jazz', 'classical'], ['classical', 'jazz']] as const)
    it.each(learners)(`${tracks.join(' + ')}: %s`, (name, l) => {
      const xs = nextsOf({ ...l, tracks: [...tracks] }).map(({ step: _step, ...x }) => ({ ...x, doNext: x.doNext?.area, need: x.need.map((a) => a.area) }));
      expect(sha(JSON.stringify(xs))).toBe(WANT[`${tracks.join('+')} ${name}`]);
    });
});

describe('the path starts where the learner was placed (Today’s "First: …" names no first-steps lesson)', () => {
  const at = new Date(NOW).toISOString();
  const view = (placed: number | null, facts?: PathFacts) => {
    const s = { uiLang: 'en', activeCourse: 'keys', courses: ['keys'], midiInput: true, noSing: true, noMic: true, intake: { v: 1, at, minutes: 10, plays: ['piano'], priorities: null, packs: [] }, courseTracks: { keys: { tracks: ['jazz'], electives: [] } }, ...(facts ? { pathFacts: facts } : {}) } as never;
    const p = { history: [], review: [], lessons: {}, drillItems: {}, axisRows: placed === null ? {} : placedAt(placed) } as never;
    return buildPath(pathInputFrom(s, p, new Date(NOW)));
  };
  const levelOf = (x: UnitStep) => (x.step.id.startsWith('tech:') ? contentTier(x.step.id.slice(5)) : x.step.kind === 'topic' || x.step.kind === 'lesson' ? difficultyTier(x.step.difficulty) : null);
  it.each([3, 6, 8])('placed %i: no open step of the road is below the placement − 2', (t) => {
    const low = view(t).units.flatMap((u) => u.steps).filter((x) => x.state !== 'placed' && levelOf(x) !== null && levelOf(x)! < t - 2);
    expect(low.map((x) => x.step.id)).toEqual([]);
  });
  it('a unit frozen before the test is behind the learner, its practice copies too', () => {
    const v0 = view(null);
    const u1 = v0.units[0];
    const v = view(6, { units: [{ id: u1.id, n: 1, steps: u1.steps.map((x) => x.step.id), checked: [], at }] });
    expect(u1.steps.some((x) => x.step.id.includes('~u1p'))).toBe(true);
    expect(conceptStepOf(v)?.unitId).not.toBe(u1.id);
    expect(v.units.find((u) => u.status === 'current')?.id).not.toBe(u1.id);
    // nor does its checkpoint wait: the learner never walked it
    expect(pendingChecks(v).map((x) => x.unit.id)).not.toContain(u1.id);
  });
  it('no placement: nothing is marked', () => expect(withLevelPlaced({}, undefined)).toEqual({}));
});

describe('the old derivations are gone', () => {
  const src = (f: string) => readFileSync(f, 'utf8');
  it('App hands the path’s list only to a course without tracks, and reads no goal off the path’s section', () => {
    expect(src('src/ui/App.tsx')).toMatch(/units=\{cStage === 'done' && !hasTracks\(activeC\) \? mview\.units : \[\]\}/);
    expect(src('src/ui/CourseStart.tsx')).not.toMatch(/data-goal-line="ladder"|rungOf\(/);
  });
});
