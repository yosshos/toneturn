// Owner 2026-12-20: the Repertoire Jazz tab showed "Next goal: Your first standard" when standards were learned. The goal
// read only the rep items' own lessons; the Jazz tab's standards are the tunes store's (Settings.tunes). One source now:
// repGoalResults = the lessons AND the learned standards of the tunes store, for the Repertoire card and the Today card.
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { repGoal, repertoireFor, withLearnedStandards } from '../src/engine/repertoire';
import { repGoalFor } from '../src/engine/repStyleGoal';
import { standardById } from '../src/engine/standardsLib';
import { tuneStoreKey, type TuneStore } from '../src/engine/tunes/takeStore';
import { tunesTracks } from '../src/engine/tunes/tunesTrack';
import { registerProgressStores } from '../src/ui/courseProgress';
import { repGoalResults, standardsMine } from '../src/ui/RepShelf';
import { RepertoireScreen } from '../src/ui/Repertoire';

const tt = tunesTracks().find((t) => t.course === 'keys' && t.track === 'jazz')!;
// a learned standard: a take and a count of the tune (tunesPasses' evidence)
const TUNE = repertoireFor('keys').find((x) => x.standard && standardById(x.id))!.id;
const storeWith = (tuneId: string): Record<string, TuneStore> => ({
  [tuneStoreKey(tt)]: {
    takes: [{ id: 't1', tuneId, role: tt.directionRole, at: Date.parse('2026-12-18T10:00:00Z'), bpm: 90, key: 0, clean: true, level: 1, areaLevel: 1, interval: 0, variant: 'plain' } as unknown as TuneStore['takes'][number]],
    counts: [{ tuneId, level: 1, key: '0', at: Date.parse('2026-12-18T10:00:00Z') }],
  },
});
afterEach(() => registerProgressStores({ tunes: null }));
beforeAll(() => vi.stubGlobal('location', { hash: '' }));

describe('the goal counts the standards learned in the tunes store', () => {
  it('nothing learned: the road starts at the first standard', () => {
    expect(repGoal('keys', {}).id).toBe('first-standard');
    expect(repGoalResults('keys', {}).extra).toBe(0);
  });
  it('a learned standard that is a rep item of the same id counts as learned: the goal moves on to five standards, 1/5', () => {
    const r = withLearnedStandards('keys', {}, [TUNE]);
    expect(r.extra).toBe(0);
    const g = repGoal('keys', r.res, r.extra);
    expect(g).toMatchObject({ id: 'five-standards', now: 1 });
    expect(g.next?.id).not.toBe(TUNE);
  });
  it('a learned standard with no rep item of its own counts too, and one learned twice counts once', () => {
    const r = withLearnedStandards('keys', {}, ['not-a-rep-item', 'not-a-rep-item']);
    expect(r.extra).toBe(1);
    expect(repGoal('keys', r.res, r.extra)).toMatchObject({ id: 'five-standards', now: 1 });
    expect(repGoalFor('keys', r.res, {}, undefined, r.extra)).toMatchObject({ id: 'five-standards', now: 1 });
  });
  it('five learned: past "Five standards"', () => {
    const ids = repertoireFor('keys').filter((x) => x.standard && x.tier === 3).slice(0, 5).map((x) => x.id);
    const r = withLearnedStandards('keys', {}, ids);
    expect(repGoal('keys', r.res, r.extra).id).not.toBe('five-standards');
  });
  it('the real store: standardsMine reads the learned standard, repGoalResults hands it to the goal', () => {
    registerProgressStores({ tunes: storeWith(TUNE) });
    expect(standardsMine('keys').filter((x) => x.learned).map((x) => x.id)).toEqual([`std:${TUNE}`]);
    const r = repGoalResults('keys', {});
    expect(repGoal('keys', r.res, r.extra)).toMatchObject({ id: 'five-standards', now: 1 });
  });
});

describe('the Repertoire screen (Jazz tab) shows the real state', () => {
  const screen = (lang: 'en' | 'he') =>
    renderToStaticMarkup(h(RepertoireScreen, { lang, course: 'keys', jazz: true, lessons: {}, history: [], tabs: h('div', { 'data-tabs': 1 }), myCharts: [], onBack: () => {}, onOpen: () => {} } as never));
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: no standard learned: "Your first standard"; one learned: it is gone`, () => {
      expect(screen(lang)).toContain('data-rep-goal="first-standard"');
      registerProgressStores({ tunes: storeWith(TUNE) });
      const html = screen(lang);
      expect(html).not.toContain('data-rep-goal="first-standard"');
      expect(html).toContain('data-rep-goal="five-standards"');
    });
  }
  it('the Today card reads the same source', () => {
    const s = readFileSync('src/ui/TodayCards.tsx', 'utf8');
    expect(s).toContain('repGoalResults(course, progress.lessons)');
    expect(s).not.toMatch(/repGoal(For)?\(course, repResults/);
  });
});
