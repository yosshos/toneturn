// "No two layers" (owner 2026-11-30) for SPEC-REPERTOIRE-READING: every planner and screen reads the areas from the one
// engine (progressView.courseAreas: the axis rank, the fresh-attempt Reading rank, the Repertoire piece rank); the old
// section-rank scale (engine/sectionRank.ts) is gone, and the daily plan's area tiers are the area levels.
import { labelOf } from '../src/content/library/pieceLabels';
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { daAreaTiers, daLearner, daPlan } from '../src/ui/dailyPlan';
import { registerProgressStores } from '../src/ui/courseProgress';
import type { PathView } from '../src/engine/path';
import { promote, readyAtOf, RETRY_SESSIONS_FIRST, RETRY_SESSIONS_MAX, retryWait } from '../src/engine/promotion';
import { COLD_GAP_H, sessionsOf } from '../src/engine/measure/sessionsAdapter';
import { courseAreas, piecesRowOf } from '../src/engine/progressView';
import { areasOf } from '../src/engine/areaMap';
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
  const pool = libraryFor('piano').filter((it) => labelOf(it).level === 3 && PIECE_FACTS[it.id] && PIECE_FACTS[it.id].t !== null);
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
      const rows = courseAreas(c, { items: {}, pieces: c === 'keys' ? pieces : [], track: 'classical', now: Date.parse(DAY(5)) });
      const ids = areasOf(c).map((a) => a.id);
      expect(ids).toContain('repertoire');
      const t = daAreaTiers(rows, ids);
      for (const r of rows) if (ids.includes(r.area)) expect(t[r.area], `${c} ${r.area}`).toBe(r.level);
      // SPEC-ETUDES §14: on the classical track the Repertoire row is min(Pieces, Études); these three pieces raise the Pieces line
      // to 3 and, with no étude learned, the row (and the plan's tier, equal to it above) holds no level
      if (c === 'keys') {
        const rep = rows.find((r) => r.area === 'repertoire')!;
        expect(piecesRowOf(rep).level).toBe(3);
        expect(t.repertoire).toBe(rep.level);
      }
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
  it('progressView calls promote() once per row kind (drill areas, Reading, Repertoire, Études); nothing else implements a round', () => {
    const pv = readFileSync('src/engine/progressView.ts', 'utf8');
    // SPEC-AREA-MEASURE §2.4 / M1: the drill areas joined Reading and Repertoire on the one promote()
    // (SKILLS-FIX §1.3: a row's input is named `pin` where the planner's gate `roundCountsNow` reads it too)
    // SPEC-ETUDES §3.2 (owner 2026-12-18): the Études row is a fourth row kind, the same pipeline as Repertoire's (etudeAreaInputs
    // → axisRankStageA → promote with noRound → promotedCore): no promotion round (the owner's rule), but through the one promote()
    expect(pv.match(/\bpromote\((\{|pin\))/g)?.length).toBe(4);
    expect(pv.match(/\bpromote\(\{[^\n]*noRound: true/g)?.length).toBe(2); // Repertoire and Études, no round of their own
    const others = srcFiles('src').filter((f) => !/progressView\.ts$|promotion\.ts$/.test(f) && /\bpromote\(\{/.test(readFileSync(f, 'utf8')));
    expect(others).toEqual([]);
  });
  const D = (d: number) => Date.UTC(2026, 10, 1 + d, 12);
  const H = 3600_000;
  // each day one qualifying session (3 takes, v1.3 RT1)
  const sess = (...ds: number[]) => sessionsOf(ds.flatMap((d) => [0, 1, 2].map((m) => ({ at: D(d) + m * 60_000 }))));
  it('promote: ready alone never promotes; a passing round after ready does, the same session too (owner 2026-12-20); a failed one waits retryWait(k) sessions, 2, 3, then 4 at most (owner 2026-12-21; SPEC-AREA-MEASURE §2.4, §2.5)', () => {
    const base = { ready: 3, hw: null, readyAt: (t: number) => (t >= 1 && t <= 3 ? D(1) : null), sessions: sess(1, 2, 3, 4, 5, 6, 7) };
    expect(promote({ ...base, tries: () => [] })).toEqual({ level: null, hw: null, waiting: 3, retryIn: null });
    // the same session as ready counts: the round's items are cold by the planner's draw (not played in the last 2 h)
    expect(promote({ ...base, tries: () => [{ at: D(1) + 1, pass: true }] }).level).toBe(3);
    expect(promote({ ...base, tries: () => [{ at: D(2), pass: true }] }).level).toBe(3);
    const fail = { at: D(2), pass: false };
    expect(promote({ ...base, sessions: sess(1, 2), tries: () => [fail] }).retryIn).toBe(retryWait(1));
    expect(retryWait(1)).toBe(RETRY_SESSIONS_FIRST);
    expect(promote({ ...base, tries: () => [fail, { at: D(4), pass: true }] }).level).toBeNull();
    expect(promote({ ...base, tries: () => [fail, { at: D(5), pass: true }] }).level).toBe(3);
    // the wait grows by one session per failed round (retryWait(2) = 3 after a second fail), never doubled…
    const long = { ...base, sessions: sess(...Array.from({ length: 20 }, (_, i) => i + 1)) };
    const fail2 = { at: D(5), pass: false };
    expect(retryWait(2)).toBe(RETRY_SESSIONS_FIRST + 1);
    expect(promote({ ...long, tries: () => [fail, fail2, { at: D(8), pass: true }] }).level).toBeNull();
    expect(promote({ ...long, tries: () => [fail, fail2, { at: D(9), pass: true }] }).level).toBe(3);
    expect(promote({ ...long, sessions: sess(1, 2, 3, 4, 5, 6), tries: () => [fail, fail2] }).retryIn).toBe(retryWait(2) - 1);
    // …to RETRY_SESSIONS_MAX = 4 after the third and every later fail
    const fail3 = { at: D(9), pass: false };
    expect(retryWait(3)).toBe(RETRY_SESSIONS_MAX);
    expect(promote({ ...long, tries: () => [fail, fail2, fail3, { at: D(13), pass: true }] }).level).toBeNull();
    expect(promote({ ...long, tries: () => [fail, fail2, fail3, { at: D(14), pass: true }] }).level).toBe(3);
    const fail4 = { at: D(14), pass: false };
    expect(retryWait(4)).toBe(RETRY_SESSIONS_MAX);
    expect(promote({ ...long, tries: () => [fail, fail2, fail3, fail4, { at: D(18), pass: true }] }).level).toBeNull();
    expect(promote({ ...long, tries: () => [fail, fail2, fail3, fail4, { at: D(19), pass: true }] }).level).toBe(3);
  });
  it('promote: sessions, not days — owner 2026-12-20: a round after ready counts in the ready session too; the cold rule is the items\' (D0)', () => {
    const base = { ready: 3, hw: null, readyAt: (t: number) => (t >= 1 && t <= 3 ? D(1) : null) };
    const same = { at: D(1) + 1 * H, pass: true };
    const later = { at: D(1) + 3 * H, pass: true };
    expect(promote({ ...base, sessions: sessionsOf([{ at: D(1) }, { at: same.at }]), tries: () => [same] }).level).toBe(3);
    expect(promote({ ...base, sessions: sessionsOf([{ at: D(1) }, { at: later.at }]), tries: () => [later] }).level).toBe(3);
    // a try before the tier was ready is never its round
    expect(promote({ ...base, sessions: sessionsOf([{ at: D(1) - H }, { at: D(1) }]), tries: () => [] }).level).toBeNull();
    expect(COLD_GAP_H).toBe(2);
  });
  it('promote: Level 0 needs no round', () => {
    expect(promote({ ready: 0, hw: null, readyAt: () => D(1), tries: () => [], sessions: sess(1) }).level).toBe(0);
  });
  it('promote: the high-water never falls; a round at a lower ready tier still promotes to it', () => {
    expect(promote({ ready: 2, hw: 4, readyAt: () => D(1), tries: () => [], sessions: [] }).level).toBe(4);
    const r = promote({ ready: 4, hw: null, readyAt: (t) => (t <= 2 ? D(1) : t <= 4 ? D(5) : null), tries: (t) => (t <= 2 ? [{ at: D(3), pass: true }] : []), sessions: sess(1, 3, 5) });
    expect(r).toEqual({ level: 2, hw: 2, waiting: 4, retryIn: null });
  });
  it('promote: a failed check counts as a failed try only at the tier it tried, never at every lower tier (P8 finding)', () => {
    // tiers 1–3 ready on day 1; the producers hand every tier the tries whose content is at ≥ it (a piece credited at 3
    // is a try at 1, 2 and 3): two failed Level-3 checks, then a clean run of a Level-1 piece on day 3
    const base = { ready: 3, hw: 0, readyAt: (t: number) => (t >= 1 && t <= 3 ? D(1) : null), sessions: sess(1, 2, 3, 4, 5, 6, 7) };
    const f3 = [{ at: D(2), pass: false, t: 3 }, { at: D(2) + 3 * H, pass: false, t: 3 }];
    const tries = (t: number) => [...f3, { at: D(3), pass: true, t: 1 }].filter((x) => x.t >= t).sort((a, b) => a.at - b.at);
    const r = promote({ ...base, tries });
    // Level 1's round passes at once (the Level-3 failures are no tries at 1); Level 3 waits retryWait(1) after its first fail
    expect(r.level).toBe(1);
    expect(r.waiting).toBe(3);
    // the old reading (no content tier): the same failures counted at every tier, so the Level-1 pass waited too
    const legacy = promote({ ...base, tries: (t) => tries(t).map(({ at, pass }) => ({ at, pass })) });
    expect(legacy.level).toBe(0);
    // a failed try still counts at its own tier: Level 3 needs retryWait(1) qualifying sessions after its failed check
    // (the second failure lay inside that wait, so it does not grow it)
    expect(promote({ ...base, tries: (t) => (t === 3 ? [...f3, { at: D(4), pass: true, t: 3 }] : []) }).level).toBe(0);
    expect(promote({ ...base, tries: (t) => (t === 3 ? [...f3, { at: D(6), pass: true, t: 3 }] : []) }).level).toBe(3);
    // a check taken before a higher tier was ready tried the tier ready then: a Level-5 piece failed while only Level 2
    // was ready is a failed try at 2 (its wait holds the Level-2 pass a day later) and none at 1
    const ladder = { ready: 3, hw: 0, readyAt: (t: number) => (t >= 1 && t <= 2 ? D(1) : t === 3 ? D(4) : null), sessions: sess(1, 2, 3, 4, 5, 6, 7) };
    const early = (t: number) => [{ at: D(2), pass: false, t: 5 }, { at: D(3), pass: true, t: 2 }].filter((x) => x.t >= t);
    expect(promote({ ...ladder, tries: early }).level).toBe(1);
  });
  it('readyAtOf (the interim readingTries is gone: practice/freshRound.ts, tests/readRound.test.ts)', () => {
    const ps = [1, 2, 3, 4].map((i) => ({ exerciseId: `e${i}`, tier: i, at: D(i) }));
    expect(readyAtOf(ps, 2)).toBe(D(4));
    expect(readyAtOf(ps, 4)).toBe(D(4));
    expect(readyAtOf(ps, 5)).toBeNull();
  });
});
