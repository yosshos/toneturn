// SPEC-TEACHER-VIEW v32.5 phase 0, pass 2 (docs/BUILD-TV-PHASE0.md): the level-test writers (§4.2 step 5), the §4.2.2
// writers, the dated setters and the per-epoch progress key. Runs on a real ProgressStore over a memory KV.
const mem: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem[k] ?? null,
  setItem: (k: string, v: string) => void (mem[k] = v),
  removeItem: (k: string) => void delete mem[k],
};

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { applyPuzzleSolve, applyResult, emptyProgress, ProgressStore, retirePerformEvents, testResult, testXpRow, type LessonResult, type Progress } from '../src/storage/progress';
import { kindOfRoute } from '../src/engine/practiceTime';
import { setDated, unionSettingsLogs } from '../src/engine/datedLog';
import { memoryKV } from '../src/storage/kv';
import { resultKind } from '../src/engine/resultKind';
import { testOf } from '../src/engine/sessionIds';
import { _resetPractice } from '../src/storage/practice';

let store: ProgressStore;
beforeEach(() => {
  for (const k of Object.keys(mem)) delete mem[k];
  _resetPractice();
  store = new ProgressStore(memoryKV());
});

describe('level-test writers (§4.2 step 5)', () => {
  it('testResult: 0 takes writes nothing; the row is technique-test, test kind, no XP, total ≤ 50, firstTry scaled', () => {
    expect(testResult('keys', 0, 0, true)).toBeNull();
    const r = testResult('keys', 80, 40, true, new Date('2026-12-01T10:00:00Z'))!;
    expect(r.lessonId).toBe('technique-test');
    expect(resultKind(r.sessionId, r.lessonId)).toBe('test');
    expect(testOf(r.sessionId)).toEqual({ course: 'keys', complete: true });
    expect(r.xp).toBe(0);
    expect(r.total).toBe(50);
    expect(r.firstTry).toBe(25);
    expect(r.durationMs).toBeUndefined();
    expect(testOf(testResult('guitar', 2, 1, false)!.sessionId)).toEqual({ course: 'guitar', complete: false });
  });

  it('owner 2026-12-18: the test row carries its takes\' XP (the server\'s league sums row XP), capped by the server\'s check', async () => {
    const now = new Date('2026-12-01T10:00:00Z');
    const paid = testResult('keys', 6, 4, false, now, { xp: 14, counted: true })!;
    expect(paid.xp).toBe(14);
    expect(paid.xpCounted).toBe(true);
    expect(testResult('keys', 2, 1, false, now, { xp: 500, counted: true })!.xp).toBe(40); // xp <= total * 20
    expect(testResult('keys', 3, 1, false, now)!.xp).toBe(0);
    expect(testResult('keys', 3, 1, false, now, { xp: 0, counted: true })!.xpCounted).toBeUndefined();
    // takes that already paid the device's XP (an instrument test): the row does not add it again, and it leaves the open take XP
    const open = { ...emptyProgress(), xp: 14, openTakeXp: 14 };
    const a = applyResult(open, paid, now);
    expect(a.xp).toBe(14);
    expect(a.openTakeXp).toBe(0);
    // takes that paid nothing yet (the voice test): the row adds it
    const voice = testResult('voice', 6, 4, false, now, { xp: 14, counted: false })!;
    expect(voice.xpCounted).toBeUndefined();
    expect(applyResult(emptyProgress(), voice, now).xp).toBe(14);
    // the week's league XP is the rows' sum: a test row counts with the same weight as a practice row
    expect([paid, voice].reduce((n, r) => n + r.xp, 0)).toBe(28);
  });

  it('every writer of a test row passes its takes\' XP', () => {
    for (const f of ['App.tsx', 'Vocal.tsx']) {
      const src = readFileSync(join(__dirname, '..', 'src', 'ui', f), 'utf8');
      const calls = src.split(/\r?\n/).filter((l) => /\btestResult\('?[a-z]/.test(l) && !/^import /.test(l));
      expect(calls.length, f).toBeGreaterThan(0);
      for (const l of calls) expect(l, f).toMatch(/\{ xp: /);
    }
  });

  it('tv-test-end-unmount-complete: a complete test sets testsDone and pays the one test-xp row; an abandoned one neither', async () => {
    const done = await store.recordCompletion(testResult('keys', 6, 4, true)!);
    expect(done.testsDone?.keys).toBe(true);
    expect(done.history.filter((h) => h.lessonId === 'test-xp')).toHaveLength(1);
    expect(done.xp).toBe(20);
    const ab = await store.recordCompletion(testResult('guitar', 2, 0, false)!);
    expect(ab.testsDone?.guitar).toBeUndefined();
    expect(ab.history.filter((h) => h.lessonId === 'test-xp')).toHaveLength(1);
  });

  it('tv-voice-test-row: the voice test row counts for voice, never for keys (tv-voice-test-not-keys-tested)', async () => {
    const p = await store.recordCompletion(testResult('voice', 3, 2, true)!);
    expect(p.testsDone).toEqual({ voice: true });
  });

  it('a test row is a streak day with no practice XP and no measured minutes (owner 2026-12-01)', () => {
    const r: LessonResult = testResult('keys', 4, 4, true, new Date('2026-12-01T10:00:00Z'))!;
    const p = applyResult(emptyProgress(), r, new Date('2026-12-01T10:00:00Z'));
    expect(p.xp).toBe(0);
    expect(p.stats?.days).toContain('2026-12-01');
    expect(testXpRow(p, r)?.xp).toBe(20);
  });

});

describe('§4.2.2 writers no other spec owns', () => {
  const NOW = new Date('2026-12-01T10:00:00Z');
  it('tv-prog-puzzle-row: one games row a day across courses; nothing for 0 points or on a capped day; games clock', () => {
    const p1 = applyPuzzleSolve(emptyProgress(), 3, 'keys', NOW);
    const rows = p1.history.filter((h) => h.lessonId === 'game-prog-puzzle');
    expect(rows).toHaveLength(1);
    expect(rows[0].sessionId).toBe('game:prog-puzzle:20261201');
    expect(resultKind(rows[0].sessionId, rows[0].lessonId)).toBe('games');
    expect(rows[0]).toMatchObject({ firstTry: 0, total: 2, xp: 20 });
    expect(rows[0].durationMs).toBeUndefined();
    expect(applyPuzzleSolve(p1, 5, 'ear', NOW)).toBe(p1);
    expect(applyPuzzleSolve(emptyProgress(), 0, 'keys', NOW).history).toHaveLength(0);
    // SPEC-XP Q5: no games cap — a day with many game runs still pays the puzzle
    expect(applyPuzzleSolve(emptyProgress(), 4, 'keys', NOW).history).toHaveLength(1);
    expect(kindOfRoute('puzzle')).toBe('game');
  });

  it('tv-cadence-builder-no-evidence: src tool records the best and tagged events only — no row, no stats, no snapshot', async () => {
    const before = await store.loadProgress();
    const p = await store.recordGame2('cadence-builder', 0.9, undefined, { right: 4, wrong: 0, tier: 'mp' }, { src: 'tool' });
    expect(p.history).toHaveLength(0);
    expect(p.xp).toBe(before.xp);
    expect(p.snapshots).toEqual(before.snapshots);
    expect(p.statsDays).toEqual(before.statsDays);
    expect(p.bests?.['cadence-builder']).toBe(0.9);
    expect((p.ratingEvents ?? []).every((e) => e.src === 'tool')).toBe(true);
  });

  it('tv-perform-folded: the Perform events go, Improvise and chart events stay', () => {
    const ev = (id: string) => ({ id, skill: 'improv' as const, difficulty: 1000, correct: true, at: NOW.toISOString() });
    const p: Progress = { ...emptyProgress(), ratingEvents: [ev('improv:keys:scale:abc123'), ev('improv:chart:1764583200000'), ev('clock:1764583200000'), ev('read:1764583200000')] };
    expect(retirePerformEvents(p).ratingEvents?.map((e) => e.id)).toEqual(['improv:keys:scale:abc123', 'improv:chart:1764583200000']);
    const q = retirePerformEvents(p);
    expect(retirePerformEvents(q)).toBe(q);
  });
});

describe('the session run in App.tsx (§4.2.1)', () => {
  const app = readFileSync(new URL('../src/ui/App.tsx', import.meta.url), 'utf8');
  it('tv-run-single-object: the run fields live only in activeRun, the pending fields only in pendingResult', () => {
    for (const k of ['drillFrom', 'chartQueue', 'drillSession', 'drillSessionXp', 'pendingStep', 'repOpen', 'checkTech', 'pathTech', 'measuredStep']) {
      expect(new RegExp(`const ${k} = useRef`).test(app), k).toBe(false);
    }
    expect(app).toContain("const drillFrom = runField('drillFrom')");
    expect(app).toContain("const pendingStep = pendField('pendingStep')");
  });
  it('no bare tally reset remains: every start is beginRun, every own exit detaches', () => {
    expect(app.includes('drillSession')).toBe(false);
    for (const m of app.matchAll(/drillFrom\.current = ([^;\n]+)/g)) expect(m[1].trim()).toBe('null');
    // go(), onHashRoute and the route effect all reach the one route rule
    expect((app.match(/onRouteApp\(/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(app).toContain('useEffect(() => onRouteRef.current(route), [route]);');
  });
});

describe('setDated and the settings union (§4.2 "One setter", "Merge")', () => {
  const NOW = new Date(2026, 11, 1, 10);
  it('tv-streak-log-seeded: the first change seeds the previous target; daily is written as 7', () => {
    const p = setDated({ streakWeekly: 3 }, { streakWeekly: 5 }, null, NOW);
    expect(p.streakWeekly).toBe(5);
    expect(p.streakWeeklyLog?.map((e) => [e.from, e.target])).toEqual([['0000-01-01', 3], ['2026-12-01', 5]]);
    expect(setDated({}, { streakWeekly: 7 }, null, NOW).streakWeekly).toBe(7);
  });
  it('tv-p04-minutes-dated: minutes are logged per course (seeded per course), the active course for a global writer', () => {
    const a = setDated({ activeCourse: 'keys', dailyMinutes: 20 }, { dailyMinutes: 30, practiceDays: 5 }, null, NOW);
    expect(a.practiceDays).toBe(5);
    expect(a.dailyMinutesLog?.map((e) => [e.from, e.course, e.minutes])).toEqual([['0000-01-01', 'keys', 20], ['2026-12-01', 'keys', 30]]);
    const b = setDated({ ...a, activeCourse: 'keys' }, { dailyMinutes: 15 }, 'ear', NOW);
    expect(b.dailyMinutesLog?.filter((e) => e.course === 'ear').map((e) => e.minutes)).toEqual([30, 15]);
  });
  it('tv-streak-log-merge (client half): union by from, the later at wins, the remote on a tie; pushBack when local adds', () => {
    const remote = { streakWeeklyLog: [{ from: '0000-01-01', target: 7, at: '0000-01-01T00:00:00Z' }, { from: '2026-11-30', target: 3, at: '2026-11-30T09:00:00Z' }] };
    const local = { streakWeeklyLog: [{ from: '0000-01-01', target: 7, at: '0000-01-01T00:00:00Z' }, { from: '2026-12-01', target: 5, at: '2026-12-01T09:00:00Z' }] };
    const u = unionSettingsLogs(local, remote);
    expect(u.logs.streakWeeklyLog?.map((e) => e.from)).toEqual(['0000-01-01', '2026-11-30', '2026-12-01']);
    expect(u.pushBack).toBe(true);
    expect(unionSettingsLogs(remote, remote).pushBack).toBe(false);
  });
});
