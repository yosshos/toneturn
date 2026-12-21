// SPEC-AREA-MEASURE (owner 2026-12-09) principle sweeps, §7.1: one engine across courses and across every module inside
// a course — one rank function, one ready → round → level path (`promote`), one retry wait, sessions not days, one
// credit function for every module's takes, the offer ceiling, not-measured, and levels that never fall.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/topics';
import { promote, RETRY_SESSIONS_FIRST, RETRY_SESSIONS_MAX, retryWait, roundKindOf, roundPending, type RoundKind } from '../src/engine/promotion';
import { roundView } from '../src/engine/earLevel';
import { COLD_GAP_H, isCold, sessionsOf } from '../src/engine/measure/sessionsAdapter';
import { creditOf, entryCounts, MODULE_CREDIT, MODULE_KINDS, type Credit, type TakeRecord, type TakeRole } from '../src/engine/credit';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { areaCeiling, offerAreaOf } from '../src/engine/offer/gate';
import { axesOf } from '../src/engine/axes';
import { COURSES, type CourseId } from '../src/engine/courses';
import { courseAreas } from '../src/engine/progressView';
import { stageAPasses } from '../src/engine/progressSources';
import type { ItemState } from '../src/engine/drills/types';

const srcFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? srcFiles(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
const H = 3600_000;
const T0 = Date.UTC(2026, 11, 1, 9);
const iso = (ms: number) => new Date(ms).toISOString();
const KINDS: RoundKind[] = ['cold-takes', 'fresh-items', 'unseen-blocks', 'ear-sprt'];
const axisStub = (o: Partial<Record<'rankHW' | 'shownHW', number>> = {}, passes: AxisPass[] = []) =>
  ({ passes: () => passes, rankHW: () => o.rankHW ?? null, shownHW: () => o.shownHW ?? null, barHW: () => null, placedTier: () => null, courseHW: () => null }) as never;

describe('am-sessions (D0): sessions ≥ 2 h apart, never calendar days, in every measurement module this build owns', () => {
  it('two logins 30 min apart are one session; 2 h apart on the same day are two', () => {
    expect(COLD_GAP_H).toBe(2);
    expect(sessionsOf([{ at: T0 }, { at: T0 + 0.5 * H }]).length).toBe(1);
    expect(sessionsOf([{ at: T0 }, { at: T0 + 2 * H }]).length).toBe(2);
    expect(sessionsOf([{ at: iso(T0) }, { at: iso(T0 + 1.5 * H) }, { at: iso(T0 + 3 * H) }]).length).toBe(1); // a run with no 2 h gap
    expect(isCold(T0 + 2 * H, T0)).toBe(true);
    expect(isCold(T0 + 1 * H, T0)).toBe(false);
    expect(isCold(T0, null)).toBe(true);
  });
  it('promotion.ts and the area rank never count local days', () => {
    for (const f of ['src/engine/promotion.ts', 'src/engine/axisRank.ts', 'src/engine/credit.ts']) expect(readFileSync(f, 'utf8')).not.toMatch(/localDayOf|localDay\b/);
  });
});

describe('am-one-retry (§2.5): one growing wait for every round kind (owner 2026-12-21, variant C)', () => {
  it('retryWait grows 2, 3, then 4 sessions at most after the k-th failed round; Ear re-exports it', () => {
    expect(RETRY_SESSIONS_FIRST).toBe(2);
    expect(RETRY_SESSIONS_MAX).toBe(4);
    expect([0, 1, 2, 3, 4, 9].map(retryWait)).toEqual([0, RETRY_SESSIONS_FIRST, RETRY_SESSIONS_FIRST + 1, RETRY_SESSIONS_MAX, RETRY_SESSIONS_MAX, RETRY_SESSIONS_MAX]);
    // Ear's retry wait is the shared one, counted in practice sessions (owner 2026-12-18)
    expect(roundView([], 'harmony', 3, 'A').retryIn).toBeNull();
    expect(typeof retryWait(1)).toBe('number');
  });
  it('no flat retry constant and no second wait formula is left in src', () => {
    // owner 2026-12-20: the doubling wait is gone everywhere (one wait, promotion.ts retryWait: 2, 3, 4 since 2026-12-21)
    const hits = srcFiles('src').filter((f) => /ROUND_RETRY_DAYS|Math\.pow\(2, k - 1\)|2 \*\* \(k - 1\)/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
  // three takes a minute apart: one qualifying session (v1.3 RT1)
  const q = (hs: number[], D: (h: number) => number) => sessionsOf(hs.flatMap((h) => [0, 1, 2].map((m) => ({ at: D(h) + m * 60_000 }))));
  it('the wait counts qualifying practice sessions in the area, and at least 20 h since the failed round', () => {
    const D = (h: number) => T0 + h * H;
    const base = { ready: 2, hw: null, readyAt: () => D(0) };
    const fail = { at: D(3), pass: false };
    // sessions at 0, 3 (the failed round), 6, 9, 12 (more than retryWait(1)): the count is met, but 15 is only 12 h later
    expect(promote({ ...base, sessions: q([0, 3, 6, 9, 12, 15], D), tries: () => [fail, { at: D(15), pass: true }] }).level).toBe(0);
    expect(promote({ ...base, sessions: q([0, 3, 6, 9, 12, 24], D), tries: () => [fail, { at: D(24), pass: true }] }).level).toBe(2);
    // exactly retryWait(1) qualifying sessions between (6, 9) and 21 h: the retry counts; one session fewer: it does not
    expect(promote({ ...base, sessions: q([0, 3, 6, 9, 24], D), tries: () => [fail, { at: D(24), pass: true }] }).level).toBe(2);
    expect(promote({ ...base, sessions: q([0, 3, 6, 24], D), tries: () => [fail, { at: D(24), pass: true }] }).level).toBe(0);
  });
  it('tiny sessions never count toward a wait (one take at 08:00, 10:00, 12:00 is no wait)', () => {
    const D = (h: number) => T0 + h * H;
    const tiny = sessionsOf([{ at: D(0) }, { at: D(3) }, { at: D(6) }, { at: D(9) }, { at: D(12) }, { at: D(30) }]);
    const r = promote({ ready: 2, hw: null, readyAt: () => D(0), sessions: tiny, tries: () => [{ at: D(3), pass: false }, { at: D(30), pass: true }] });
    expect(r.level).toBe(0);
    expect(r.retryIn).toBe(retryWait(1));
  });
  it('a failed round at t never blocks t − 1 (RT9): its own round promotes it', () => {
    const D = (h: number) => T0 + h * H;
    const r = promote({ ready: 3, hw: 1, readyAt: () => D(0), sessions: q([0, 3, 6], D), tries: (t) => (t === 3 ? [{ at: D(3), pass: false }] : t === 2 ? [{ at: D(6), pass: true }] : []) });
    expect(r).toMatchObject({ level: 2, waiting: 3 });
  });
});

describe('am-one-round (§2.4): every area of every course has a registered round kind and rises only through promote', () => {
  it('every area resolves to one of the four kinds (Repertoire to none: owner 2026-12-18); an unwired one names its build phase', () => {
    for (const c of COURSES.map((x) => x.id) as CourseId[]) {
      for (const a of axesOf(c)) {
        const k = roundKindOf(c, a.id);
        // SPEC-ETUDES §2.3: Études has no round either (ready is the level)
        if ((a.id === 'repertoire' || a.id === 'etudes') && c !== 'ear') expect(k, `${c}:${a.id}`).toBeNull();
        else expect(KINDS).toContain(k);
        // live since M2, Improvisation since SPEC-SKILLS-FIX stage 3: every instrument area; Ear since 2026-12-18
        const live = c !== 'voice';
        if (!live) expect(roundPending(c, a.id), `${c}:${a.id}`).toMatch(/^M\d/);
        else expect(roundPending(c, a.id), `${c}:${a.id}`).toBeNull();
      }
    }
  });
  it('Repertoire has no round (owner 2026-12-18): a ready tier is the level at once', () => {
    const r = promote({ ready: 2, hw: null, readyAt: () => T0, tries: () => [], sessions: sessionsOf([{ at: T0 }]), noRound: true });
    expect(r).toMatchObject({ level: 2, waiting: null });
    expect(promote({ ready: 2, hw: null, readyAt: () => T0, tries: () => [], sessions: sessionsOf([{ at: T0 }]) })).toMatchObject({ level: 0, waiting: 2 });
  });
  it('Level 0 needs no round; a ready tier above it waits for one', () => {
    const r = promote({ ready: 2, hw: null, readyAt: () => T0, tries: () => [], sessions: sessionsOf([{ at: T0 }]) });
    expect(r).toEqual({ level: 0, hw: 0, waiting: 2, retryIn: null });
  });
  it('promote() is called only from progressView (the one place a level is derived)', () => {
    const others = srcFiles('src').filter((f) => !/progressView\.ts$|promotion\.ts$/.test(f) && /\bpromote\(\{/.test(readFileSync(f, 'utf8')));
    expect(others).toEqual([]);
  });
});

describe('am-never-falls (§2.6, P1): a stored level is never lowered by a missing or failed round', () => {
  it('a stored shown and rank high-water stay through every area of every instrument course', () => {
    for (const c of ['keys', 'guitar', 'bass', 'drums'] as CourseId[]) {
      const rows = courseAreas(c, { items: {}, axis: axisStub({ rankHW: 3, shownHW: 3 }) });
      for (const r of rows) if (r.status !== 'not-measured') expect(r.level, `${c}:${r.area}`).toBe(3);
    }
  });
});

describe('am-module-* (§3A): one credit function for every module', () => {
  const take = (o: Partial<TakeRecord> = {}): TakeRecord => ({ module: 'key-session', course: 'keys', family: 'scales', levelId: 'scales-3', key: 0, at: iso(T0), clean: true, timed: true, role: 'prepared', ...o });
  const roles: TakeRole[] = ['first-contact', 'prepared', 'memory', 'fixed', 'test', 'round'];
  const fams: [string, string][] = [['scales', 'scales-3'], ['voicings', 'voicings-3'], ['k-comp', 'k-comp-2'], ['k-read', 'k-read-2'], ['k-ear', 'k-ear-2'], ['k-tune', 'k-tune-1'], ['control', 'control-3'], ['k-rhythm', 'k-rhythm-2']];
  it('am-module-coverage: every module has a row in MODULE_CREDIT', () => {
    expect(new Set(Object.keys(MODULE_CREDIT))).toEqual(new Set(MODULE_KINDS));
    expect(MODULE_CREDIT['level-test']).toEqual(['test']);
    expect(MODULE_CREDIT.round).toEqual(['round']);
    expect(MODULE_CREDIT.game).toEqual(['fixed']);
  });
  it('am-module-invariance: the same take gives the same credits from every module', () => {
    for (const role of roles)
      for (const [family, levelId] of fams)
        for (const channel of [undefined, 'page-sight', 'ear-fresh'] as const) {
          const base = creditOf(take({ role, family, levelId, channel }));
          for (const module of MODULE_KINDS) expect(creditOf(take({ role, family, levelId, channel, module }))).toEqual(base);
        }
  });
  it('am-no-double-count: at most one content credit per take; secondary measures add no exercise', () => {
    const content = (cs: Credit[]) => cs.filter((c) => c.kind === 'drill-pass' || c.kind === 'fresh-attempt' || c.kind === 'piece').length;
    for (const role of roles) for (const [family, levelId] of fams) for (const lens of [undefined, 'accents']) for (const channel of [undefined, 'page-sight', 'ear-fresh'] as const) expect(content(creditOf(take({ role, family, levelId, lens, channel })))).toBeLessThanOrEqual(1);
    // a level-test take places only; a round take never feeds readiness
    expect(creditOf(take({ role: 'test' }))).toEqual([]);
    expect(creditOf(take({ role: 'round' })).map((c) => c.kind)).toEqual(['round-take']);
    // a lick (fixed material) is effort on its content area, still a Time cell
    expect(creditOf(take({ role: 'fixed' })).map((c) => c.kind)).toEqual(['time-cell']);
    // a prepared take on a fresh area (reading) is practice
    expect(creditOf(take({ family: 'k-read', levelId: 'k-read-2' })).some((c) => c.kind === 'drill-pass')).toBe(false);
  });
  it('only full-click, lens-free, non-band entries count toward a rank pass (Touch: MIDI only)', () => {
    expect(entryCounts({}, 'technique')).toBe(true);
    expect(entryCounts({ click: 'all' }, 'technique')).toBe(true);
    expect(entryCounts({ click: '24' }, 'technique')).toBe(false);
    expect(entryCounts({ lens: 'accents' }, 'technique')).toBe(false);
    expect(entryCounts({ band: true }, 'comping')).toBe(false);
    expect(entryCounts({ src: 'mic' }, 'technique')).toBe(true);
    expect(entryCounts({ src: 'mic' }, 'touch')).toBe(false);
  });
  it('stageAPasses reads the pass log through that gate: thinned-click takes never make a rank pass', () => {
    const st = (tag?: '24'): ItemState => ({ itemId: 'x', family: 'scales', key: 0, hands: 'RL', cleanBpm: 100, goalBpm: 100, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 6, last: iso(T0 + 50 * H), history: [], targetBpm: 100, passLog: [0, 1, 26, 27, 50].map((h) => ({ at: iso(T0 + h * H), bpm: 100, ...(tag ? { click: tag } : {}) })) });
    const resolve = () => ({ exerciseId: 'scales-3', tier: 2, key: 0, startBpm: 60, targetBpm: 100 });
    expect(stageAPasses({ x: st() }, resolve, 'technique').length).toBe(1);
    expect(stageAPasses({ x: st('24') }, resolve, 'technique').length).toBe(0);
  });
});

describe('§2.2 AxisCondition: transfer (Improvisation from Level 2)', () => {
  const ex: AxisExercise[] = [
    { id: 'a', tier: 2, available: true, keys: 0 },
    { id: 'b', tier: 2, available: true, keys: 0 },
    { id: 'c', tier: 2, available: true, keys: 0 },
  ];
  const ps: AxisPass[] = ['a', 'b', 'c'].map((id, i) => ({ exerciseId: id, tier: 2, key: null, at: T0 + i }));
  const base = { rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['transfer' as const] };
  it('waived where no unseen block exists in the range', () => {
    expect(axisRankStageA({ ...base, exercises: ex, passes: ps }).rank).toBe(2);
  });
  it('with a block in range, tier 2 needs one fresh blk: record', () => {
    const exB = [...ex, { id: 'blk:keys:2', tier: 2, available: true, keys: 0 }];
    const r = axisRankStageA({ ...base, exercises: exB, passes: ps });
    expect(r.rank).toBeNull();
    expect(r.bar?.missing).toContain('transfer');
    expect(axisRankStageA({ ...base, exercises: exB, passes: [...ps, { exerciseId: 'blk:keys:2', tier: 2, key: null, at: T0 + 9, fresh: true }] }).rank).toBe(2);
  });
});

describe('am-challenge-rises (§2.7 v1.3): the offer ceiling is max(shownHW, rankHW, ready) + 1', () => {
  it('a ready tier opens the next tier before its round; a migrated high-water never loses content', () => {
    expect(areaCeiling({ level: 2, ready: null })).toBe(3);
    expect(areaCeiling({ level: 2, ready: 3 })).toBe(4);
    expect(areaCeiling({ level: null, ready: null })).toBe(1);
    expect(areaCeiling({ level: 1, ready: 2, shownHW: 4, rankHW: 3 })).toBe(5);
    expect(offerAreaOf({ level: 2, placed: null, round: { tier: 3 } }).ceiling).toBe(4);
    expect(offerAreaOf({ level: 4, placed: null, round: null }).ceiling).toBe(5);
    expect(offerAreaOf({ level: 2, placed: null, round: null }, { shownHW: 3 }).ceiling).toBe(4);
  });
});

describe('am-not-measured (§2.8): Touch on the microphone', () => {
  it('a microphone-only pianist: Touch shows no number and is outside the majority; a MIDI level earned before stays', () => {
    const t = courseAreas('keys', { items: {}, micOnly: true }).find((a) => a.area === 'touch')!;
    expect(t.status).toBe('not-measured');
    expect(t.counted).toBe(false);
    expect(t.level).toBeNull();
    const kept = courseAreas('keys', { items: {}, micOnly: true, axis: axisStub({ shownHW: 2, rankHW: 2 }) }).find((a) => a.area === 'touch')!;
    expect(kept.level).toBe(2);
    expect(kept.status).not.toBe('not-measured');
    expect(courseAreas('keys', { items: {} }).find((a) => a.area === 'touch')!.status).not.toBe('not-measured');
  });
});
