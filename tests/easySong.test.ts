// Owner 2026-12-24: songs carry the name they are known by, the progression small under it; and the daily workout holds one easy
// song already at Level 0, on both tracks (a jazz-only learner met none before Level 1), in the keys of the level, the melody in
// one hand first.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { easySongNow, easySongRun, easySongs, easySongTitle, EASY_GRADE } from '../src/engine/easySongs';
import { songDrill } from '../src/engine/drills/songDrills';
import { itemTargetBpm } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { keySet } from '../src/engine/practice/keySets';
import { CHILDREN_SONG_IDS } from '../src/content/songbook';
import { daPlan, type Ctx } from '../src/ui/dailyPlan';
import { blockSubName } from '../src/ui/Workout';
import { registerProgressStores } from '../src/ui/courseProgress';
import { axisReaders } from '../src/storage/axisRows';
import type { ItemState } from '../src/engine/drills/types';
import type { Settings } from '../src/storage/progress';
import type { PathView } from '../src/engine/path';

const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
beforeEach(() => mem.clear());
const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const plan = (tracks: string[], T: number, day: string, extra: object = {}) =>
  daPlan({ s: { courseStart: { keys: {} }, drillStart: {}, courseTracks: { keys: { tracks, electives: [] } } } as unknown as Settings, ds: { instrument: 'piano', keyOrder: 'fifths-up' }, items: {}, course: 'keys', day, T, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {}, starts: {}, ...extra } as unknown as Ctx)!;

describe('the easy song of a beginner\'s workout', () => {
  it('Level 0, both tracks: a week of workouts holds a song block, and it opens on a named song', () => {
    registerProgressStores({ axis: axisReaders({}), earTrials: axisReaders({}), earRounds: axisReaders({}), levelUps: axisReaders({}), improv: axisReaders({}), track: 'jazz', tracks: ['jazz'] } as never);
    for (const tracks of [['jazz'], ['classical'], ['jazz', 'classical']]) {
      const rep = [30, 45].flatMap((T) => plan(tracks, T, '2026-12-24').blocks).filter((b) => b.target.kind === 'improv' && b.target.mode === 'repertoire');
      expect(rep.length, tracks.join()).toBeGreaterThan(0);
      for (const b of rep) {
        const t = b.target as { song?: { id: string; part: string } };
        expect(t.song?.part).toBe('melody');
        expect(blockSubName(b.target, 'en')).toBe(easySongTitle(t.song!)!.en);
      }
    }
    // a piece in progress wins
    const own = plan(['classical'], 45, '2026-12-24', { currentTune: { id: 'x', role: 'melody' } }).blocks.find((b) => b.target.kind === 'improv' && b.target.mode === 'repertoire');
    expect((own?.target as { song?: unknown } | undefined)?.song).toBeUndefined();
  });
  it('is easy, in the keys of the level, a grown-up\'s tune first, one hand', () => {
    for (const track of ['jazz', 'classical'] as const)
      for (const level of [0, 1]) {
        const xs = easySongs([track], level);
        expect(xs.length).toBeGreaterThan(3);
        for (const s of xs) {
          expect(s.level).toBeLessThanOrEqual(EASY_GRADE);
          expect(keySet('scales', level)).toContain(s.key);
        }
        expect(CHILDREN_SONG_IDS).not.toContain(xs[0].id);
        const now = easySongNow([track], level, {})!;
        expect(now).toEqual({ id: xs[0].id, part: 'melody' });
        const run = easySongRun(now, [track], level);
        expect(run.length).toBe(3);
        for (const d of run) expect(new Set(d.notes.map((n) => n.hand)).size).toBe(1);
      }
  });
  it('one song at a time: the next one when its melody has passed', () => {
    const xs = easySongs(['jazz'], 0);
    const d = songDrill(xs[0], 'melody');
    const t = itemTargetBpm(d);
    const passed: ItemState = { ...newItem(d), takes: 6, cleanBpm: t, last: '2026-12-22', passLog: ['2026-12-20', '2026-12-21', '2026-12-22'].map((x) => ({ at: `${x}T10:00:00.000Z`, bpm: t })) };
    expect(easySongNow(['jazz'], 0, { [d.itemId]: { ...passed, passLog: passed.passLog!.slice(0, 1) } })!.id).toBe(xs[0].id);
    expect(easySongNow(['jazz'], 0, { [d.itemId]: passed })!.id).toBe(xs[1].id);
  });
});

describe('a song is called by its name', () => {
  it('the row: the name as the title, what it teaches small under it', () => {
    // (the one list row, layout A: `name` is the title, `hint` the small line under it)
    const src = readFileSync('src/ui/Repertoire.tsx', 'utf8');
    expect(src).toMatch(/name=\{\s*<span dir="auto">\s*<TitleText text=\{x\.title\[lang\]\} \/>/);
    expect(src).toMatch(/hint=\{[\s\S]{0,120}\.\.\.teaches\]/);
    expect(readFileSync('src/ui/TodayCards.tsx', 'utf8')).not.toMatch(/next\.teaches/);
  });
});
