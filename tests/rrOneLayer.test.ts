// "No two layers" (owner 2026-11-30) for SPEC-REPERTOIRE-READING: every planner and screen reads the areas from the one
// engine (progressView.courseAreas: the axis rank, the fresh-attempt Reading rank, the Repertoire piece rank); the old
// section-rank scale (engine/sectionRank.ts) is gone, and the daily plan's area tiers are the area levels.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { daAreaTiers, daLearner, daPlan } from '../src/ui/dailyPlan';
import { registerProgressStores } from '../src/ui/courseProgress';
import type { PathView } from '../src/engine/path';
import { promote, readingTries, readyAtOf, ROUND_RETRY_DAYS } from '../src/engine/promotion';
import { courseAreas } from '../src/engine/progressView';
import { COURSE_SECTIONS } from '../src/engine/courseSections';
import { families } from '../src/engine/drills/plan';
import { libraryFor, libraryPieceId } from '../src/content/classicalLibrary';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { charClassOf } from '../src/engine/piece/repState';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { RepPieceLike } from '../src/engine/repertoireArea';
import type { CourseId } from '../src/engine/courses';
import type { Settings } from '../src/storage/progress';

const srcFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? srcFiles(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });

const DAY = (d: number) => new Date(Date.UTC(2026, 10, 1 + d, 10)).toISOString();
const run = (d: number): RepLog => ({ at: DAY(d), chunk: 'all', tempo: 100, acc: 1, clean: true, from: 0, to: 15, u: 1, cold: true });
const planOf = (log: RepLog[]) =>
  ({ target: 100, chunks: [{ id: 'all', kind: 'chunk', from: 0, to: 15, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['all'], cursor: 'all', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-11-01', fullRuns: [], done: false, log }) as unknown as PlanState;

/** Three learned level-3 library pieces in ≥ 2 keys and ≥ 2 characters (Repertoire Level 3). */
function threeLearned(): RepPieceLike[] {
  const pool = libraryFor('piano').filter((it) => it.level === 3 && PIECE_FACTS[it.id] && PIECE_FACTS[it.id].t !== null);
  for (let i = 0; i < pool.length; i++)
    for (let j = i + 1; j < pool.length; j++)
      for (let k = j + 1; k < pool.length; k++) {
        const xs = [pool[i], pool[j], pool[k]];
        if (new Set(xs.map((x) => PIECE_FACTS[x.id].t)).size >= 2 && new Set(xs.map((x) => charClassOf(x))).size >= 2)
          return xs.map((x) => ({ id: libraryPieceId(x.id), libId: x.id, instrument: 'piano', plan: planOf([run(0), run(1), run(3)]) }));
      }
  throw new Error('no such set in the library');
}

describe('rr-one-layer: no planner or screen reads the old section ranks', () => {
  it('no source file imports or calls sectionRanks', () => {
    const hits = srcFiles('src').filter((f) => /sectionRanks?\b|from '[^']*sectionRank'/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
  it("the daily plan's area tiers are the one engine's area levels (Reading and Repertoire included), every instrument course", () => {
    const pieces = threeLearned();
    for (const c of ['keys', 'guitar', 'bass'] as CourseId[]) {
      const rows = courseAreas(c, { items: {}, pieces: c === 'keys' ? pieces : [], now: Date.parse(DAY(5)) });
      const ids = [...(COURSE_SECTIONS[c] ?? []).map((s) => s.id), 'repertoire'];
      const t = daAreaTiers(c, rows, ids);
      for (const r of rows) if (ids.includes(r.area)) expect(t[r.area], `${c} ${r.area}`).toBe(r.level);
      if (c === 'keys') expect(t.repertoire).toBe(3);
    }
  });
  it("daLearner's offer areas carry those tiers (an empty learner: no level anywhere)", () => {
    const { areaTier, learner } = daLearner({ s: { courseStart: {}, drillStart: {} } as unknown as Settings, ds: { instrument: 'piano', keyOrder: [0, 7, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6] } as never, items: {}, course: 'keys' }, { jazz: false, tier: 4, fams: families('piano') });
    for (const [id, v] of Object.entries(areaTier)) expect(v, id).toBeNull();
    for (const a of Object.values(learner.areas)) expect(a.level).toBeNull();
  });
});

describe('the doses follow the one engine (DA §3.4: area level ≥ 3)', () => {
  const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
  const stub = (lvl: Record<string, number>) => ({ rankHW: (_c: CourseId, a: string) => lvl[a] ?? null, shownHW: () => null, barHW: () => null, courseHW: () => null, placedTier: () => null, passes: () => [] });
  const plan = () => daPlan({ s: { courseStart: { keys: { report: 'well' } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } } } as unknown as Settings, ds: { instrument: 'piano', keyOrder: 'fifths-up' } as never, items: {}, course: 'keys', day: '2026-11-30', T: 30, reviewsDue: 0, view, midi: true, input: true, cover: {} });
  it('Time and Touch at Level 3 in the area store: both doses are in the plan; below 3: neither', () => {
    try {
      registerProgressStores({ axis: stub({ time: 3, touch: 3, technique: 3 }) });
      const ids = (plan()?.blocks ?? []).map((b) => b.id);
      expect(ids).toContain('da-time');
      expect(ids).toContain('da-touch');
      registerProgressStores({ axis: stub({ time: 2, touch: 2, technique: 3 }) });
      const low = (plan()?.blocks ?? []).map((b) => b.id);
      expect(low).not.toContain('da-time');
      expect(low).not.toContain('da-touch');
    } finally {
      registerProgressStores({ axis: null });
    }
  });
});

describe('rr-one-structure (§4.2, D5): Repertoire and Reading promote through the one shared ready → round structure', () => {
  it('progressView calls promote() for exactly the Reading and the Repertoire rows; nothing else implements a round for them', () => {
    const pv = readFileSync('src/engine/progressView.ts', 'utf8');
    expect(pv.match(/\bpromote\(/g)?.length).toBe(2);
    const others = srcFiles('src').filter((f) => !/progressView\.ts$|promotion\.ts$/.test(f) && /\bpromote\(\{/.test(readFileSync(f, 'utf8')));
    expect(others).toEqual([]);
  });
  const D = (d: number) => Date.UTC(2026, 10, 1 + d, 12);
  const day = (d: number) => new Date(D(d)).toISOString().slice(0, 10);
  it('promote: ready alone never promotes; a passing round after the ready day does; a failed one waits 3 practice days', () => {
    const base = { ready: 3, hw: null, readyAt: (t: number) => (t <= 3 ? D(1) : null), practiceDays: [1, 2, 3, 4, 5, 6, 7].map(day) };
    expect(promote({ ...base, tries: () => [] })).toEqual({ level: null, hw: null, waiting: 3, retryIn: null });
    expect(promote({ ...base, tries: () => [{ at: D(1) + 1, day: day(1), pass: true }] }).level).toBeNull();
    expect(promote({ ...base, tries: () => [{ at: D(2), day: day(2), pass: true }] }).level).toBe(3);
    const fail = { at: D(2), day: day(2), pass: false };
    expect(promote({ ...base, practiceDays: [day(2)], tries: () => [fail] }).retryIn).toBe(ROUND_RETRY_DAYS);
    expect(promote({ ...base, tries: () => [fail, { at: D(4), day: day(4), pass: true }] }).level).toBeNull();
    expect(promote({ ...base, tries: () => [fail, { at: D(6), day: day(6), pass: true }] }).level).toBe(3);
  });
  it('promote: the high-water never falls; a round at a lower ready tier still promotes to it', () => {
    expect(promote({ ready: 2, hw: 4, readyAt: () => D(1), tries: () => [], practiceDays: [] }).level).toBe(4);
    const r = promote({ ready: 4, hw: null, readyAt: (t) => (t <= 2 ? D(1) : t <= 4 ? D(5) : null), tries: (t) => (t <= 2 ? [{ at: D(3), day: day(3), pass: true }] : []), practiceDays: [] });
    expect(r).toEqual({ level: 2, hw: 2, waiting: 4, retryIn: null });
  });
  it('readyAtOf / readingTries', () => {
    const ps = [1, 2, 3, 4].map((i) => ({ exerciseId: `e${i}`, tier: i, at: D(i) }));
    expect(readyAtOf(ps, 2)).toBe(D(4));
    expect(readyAtOf(ps, 4)).toBe(D(4));
    expect(readyAtOf(ps, 5)).toBeNull();
    const at = (d: number, h: number) => new Date(Date.UTC(2026, 10, 1 + d, h)).toISOString();
    const xs = [9, 10, 11, 12, 13].map((h, i) => ({ at: at(3, h), day: day(3), clean: i !== 1, tier: 3 }));
    expect(readingTries(xs, 3, D(1))).toEqual([{ at: Date.parse(at(3, 12)), day: day(3), pass: true }]);
    expect(readingTries(xs, 4, D(1))).toEqual([]);
    expect(readingTries(xs.slice(0, 3), 3, D(1))).toEqual([]);
  });
});
