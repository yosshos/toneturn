// SPEC-SESSION-SUMMARY §9.5: the day streak on one piece — 5 active minutes or one clean take a local day (owner Q7,
// 2026-12-05), days fixed at take time, no shaming after a gap, alive / lapsed, the weekly nudge, no double count into
// the app streak, and badge P06 Steady Piece (3 · 7 · 14) from the `piecerun:` facts, earned once and kept.
import { beforeEach, describe, expect, it } from 'vitest';
import { creditDay, DAY_MS, longestRun, pieceStreak, streakLine, wantsNudge, weekOf, type DayCredit } from '../src/engine/piece/summary';
import { evaluateBadges } from '../src/engine/badgeEngine';
import { BADGE_DEFS } from '../src/engine/badgeCatalog';
import { factRule } from '../src/engine/badgeFacts';
import { NO_SOCIAL } from '../src/engine/badgeTypes';
import { DEFAULT_SETTINGS, emptyProgress, streakDays, type Progress } from '../src/storage/progress';
import { clearFactsQueue, pendingFacts } from '../src/storage/factsOutbox';

const min = (m: number) => m * 60_000;
const run = (...ds: [string, number, number?][]): Record<string, DayCredit> => {
  let days: Record<string, DayCredit> | undefined;
  for (const [d, ms, clean] of ds) days = creditDay(days, d, ms, false), (days[d].clean += clean ?? 0);
  return days!;
};

describe('a day on the piece', () => {
  it('4:59 without a clean take does not count; 5:00 does; one clean take of a minute does', () => {
    expect(pieceStreak(run(['2026-12-05', DAY_MS - 1000]), '2026-12-05').counted).toBe(false);
    expect(pieceStreak(run(['2026-12-05', DAY_MS]), '2026-12-05').counted).toBe(true);
    expect(pieceStreak(creditDay(undefined, '2026-12-05', min(1), true), '2026-12-05').counted).toBe(true);
  });
  it('two sessions in one day add up to one day (3 + 3 minutes)', () => {
    let d = creditDay(undefined, '2026-12-05', min(3), false);
    expect(pieceStreak(d, '2026-12-05').counted).toBe(false);
    d = creditDay(d, '2026-12-05', min(3), false);
    expect(pieceStreak(d, '2026-12-05')).toMatchObject({ run: 1, counted: true });
  });
  it('midnight: each take is credited to its own day (5 minutes each side = two days)', () => {
    const d = run(['2026-12-04', min(5)], ['2026-12-05', min(5)]);
    expect(pieceStreak(d, '2026-12-05').run).toBe(2);
  });
  it('the stored days never move: today is the only thing computed in the current zone', () => {
    const d = run(['2026-12-03', min(6)], ['2026-12-04', min(6)]);
    const before = JSON.stringify(d);
    expect(pieceStreak(d, '2026-12-05')).toMatchObject({ run: 2, counted: false, alive: true });
    expect(JSON.stringify(d)).toBe(before);
  });
  it('a gap: days 1–5, two days off, then today = day 1 of a new run (restart), never "broke"', () => {
    const d = run(['2026-11-25', min(6)], ['2026-11-26', min(6)], ['2026-11-27', min(6)], ['2026-11-28', min(6)], ['2026-11-29', min(6)], ['2026-12-02', min(6)]);
    const st = pieceStreak(d, '2026-12-02');
    expect(st).toMatchObject({ run: 1, counted: true, restart: true });
    expect(streakLine(st, 'Minuet in G', 'en')).toBe('Back to Minuet in G: day 1 of a new run');
    expect(streakLine(st, 'מינואט בסול מז׳ור', 'he')).toBe('חזרה אל מינואט בסול מז׳ור: יום 1 של רצף חדש');
    expect(longestRun(d)).toBe(5);
    // a single day before the gap is no run to come back to
    expect(pieceStreak(run(['2026-11-29', min(6)], ['2026-12-02', min(6)]), '2026-12-02').restart).toBe(false);
    // the very first day on a piece: no line
    expect(streakLine(pieceStreak(run(['2026-12-02', min(6)]), '2026-12-02'), 'X', 'en')).toBeNull();
  });
  it('from day 2: "Day 5 in a row on …"', () => {
    const d = run(['2026-12-01', min(6)], ['2026-12-02', min(6)], ['2026-12-03', min(6)], ['2026-12-04', min(6)], ['2026-12-05', min(6)]);
    expect(streakLine(pieceStreak(d, '2026-12-05'), 'Minuet in G', 'en')).toBe('Day 5 in a row on Minuet in G');
    expect(streakLine(pieceStreak(d, '2026-12-05'), 'מינואט', 'he')).toBe('יום 5 ברציפות על מינואט');
  });
  it('alive or lapsed: yesterday counted and today not yet = alive, not counted; two days ago = lapsed (no label)', () => {
    const d = run(['2026-12-03', min(6)], ['2026-12-04', min(6)]);
    expect(pieceStreak(d, '2026-12-05')).toMatchObject({ alive: true, counted: false, run: 2 });
    expect(pieceStreak(d, '2026-12-06')).toMatchObject({ alive: false, run: 0 });
  });
  it('the nudge: day 1 or 2, at most once a week per piece, never on a learned piece', () => {
    const st = pieceStreak(run(['2026-12-05', min(6)]), '2026-12-05');
    expect(wantsNudge(st, false, undefined, '2026-12-05')).toBe(true);
    expect(wantsNudge(st, false, weekOf('2026-12-03'), '2026-12-05')).toBe(false);
    expect(wantsNudge(st, true, undefined, '2026-12-05')).toBe(false);
    expect(weekOf('2026-12-06')).toBe('2026-11-30');
  });
  it('no double count: the app streak reads the practice rows, never the piece days', () => {
    const p: Progress = { ...emptyProgress(), stats: { days: ['2026-12-05'], goodSessions: 0, xpByDay: {} } };
    const withPiece = { ...p } as Progress & { days?: unknown };
    withPiece.days = run(['2026-12-04', min(6)]);
    expect(streakDays(withPiece)).toEqual(streakDays(p));
  });
});

describe('P06 Steady Piece', () => {
  beforeEach(() => clearFactsQueue());
  const at = '2026-12-10T18:00:00.000Z';
  const facts = (v: number) => ({ ...emptyProgress(), badgeFacts: { 'piecerun:lib-minuet-g': { v, at } } }) as Progress;
  const keys = (p: Progress) => evaluateBadges(p, { ...DEFAULT_SETTINGS, activeCourse: 'keys' }, NO_SOCIAL, new Date('2026-12-20T12:00:00Z')).earned.filter((e) => e.def.id === 'P06');
  it('is defined in Persistence (effort, never posted), 3 · 7 · 14 days, piecerun: merges by max', () => {
    const d = BADGE_DEFS.find((x) => x.id === 'P06')!;
    expect(d).toMatchObject({ family: 'P', tiers: [3, 7, 14], effort: true, feed: 'never', name: { en: 'Steady Piece', he: 'יצירה יציבה' } });
    expect(factRule('piecerun:lib-minuet-g')).toBe('max');
  });
  it('tiers at 3, 7 and 14; each dated the day the run reached it', () => {
    expect(keys(facts(2))).toEqual([]);
    expect(keys(facts(3)).map((e) => e.key)).toEqual(['P06#1']);
    const e7 = keys(facts(9));
    expect(e7.map((e) => e.key)).toEqual(['P06#1', 'P06#2']);
    expect(e7[0].at.slice(0, 10)).toBe('2026-12-04');
    expect(e7[1].at.slice(0, 10)).toBe('2026-12-08');
    // the fact names the piece by id; the badge text shows its title (review N5, piecePractiseBars.test.ts)
    expect(e7[0].fact).toMatchObject({ pieceId: 'lib-minuet-g', n: 3 });
    expect(keys(facts(14)).length).toBe(3);
  });
  it('the store writes it locally first and queues the put; under 3 days nothing is written', async () => {
    const { ProgressStore } = await import('../src/storage/progress');
    const { memoryKV } = await import('../src/storage/kv');
    const store = new ProgressStore(memoryKV());
    expect((await store.recordPieceRun('lib-minuet-g', 2, at)).badgeFacts?.['piecerun:lib-minuet-g']).toBeUndefined();
    const p = await store.recordPieceRun('lib-minuet-g', 4, at);
    expect(p.badgeFacts?.['piecerun:lib-minuet-g']).toEqual({ v: 4, at });
    expect(Object.keys(pendingFacts())).toContain('piecerun:lib-minuet-g');
    // a shorter run later never lowers it (max), so the badge is kept
    const q = await store.recordPieceRun('lib-minuet-g', 3, '2026-12-20T10:00:00.000Z');
    expect(q.badgeFacts?.['piecerun:lib-minuet-g']?.v).toBe(4);
  });
  it('the server rule has the same prefix (migration)', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync('supabase/migrations/20270108000000_toneturn_badge_fact_piecerun.sql', 'utf8')).toMatch(/when p_key like 'piecerun:_%' then 'max'/);
  });
});
