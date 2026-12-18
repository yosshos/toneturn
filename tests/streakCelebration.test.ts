// The "Streak extended" sheet (Lesson end, e2e/streak.spec.ts): the day before the session that just ended is read
// without that session's own open activity record. Found 2026-12-18: the record's clock and takes (a practice day
// from 60 s or one take, engine/activity.ts) already counted today when the session ended, so the first session of
// the day never celebrated.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { activityStore } from '../src/storage/activity';
import { emptyProgress, gemsOf, streakDays } from '../src/storage/progress';

const g = globalThis as { localStorage?: unknown };
let prevLs: unknown;
const NOW = Date.now();

beforeEach(() => {
  prevLs = g.localStorage;
  const mem = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  activityStore.reset();
  activityStore.live = true;
});
afterEach(() => {
  activityStore.reset();
  activityStore.live = false;
  g.localStorage = prevLs;
});

const rec = (final: boolean) => ({ id: 'sess-a1b2c3', lessonId: 'bflat-two-homes', course: 'ear' as const, startedAt: NOW - 90_000, lastAt: NOW, durationMs: 90_000, takes: 3, clean: 2, ...(final ? { final: true } : {}) });

describe('the streak moment reads the day before the ending session without its open record', () => {
  it('an open record with takes and a minute counts today for the chip, not for the celebration\'s "before"', () => {
    activityStore.noteSession(rec(false));
    const p = emptyProgress();
    expect(gemsOf(p, []).streak.practicedToday).toBe(true); // the chip, the Progress screens
    expect(gemsOf(p, [], new Date(), { settledOnly: true }).streak.practicedToday).toBe(false);
    expect(streakDays(p, { settledOnly: true }).size).toBe(0);
    // the "after" still counts it, so the moment is set (Lesson: practicedToday after && not before)
    expect(streakDays(p).size).toBe(1);
  });
  it('a finished session\'s record keeps its day in the "before" (a second session the same day does not celebrate again)', () => {
    activityStore.noteSession(rec(true));
    expect(gemsOf(emptyProgress(), [], new Date(), { settledOnly: true }).streak.practicedToday).toBe(true);
  });
  it('the Lesson end builds its "before" that way, before the result is written (the write finishes the session\'s record)', () => {
    const src = readFileSync('src/ui/Lesson.tsx', 'utf8');
    expect(src).toMatch(/const g0 = gemsOf\([^\n]*\{ settledOnly: true \}\)/);
    expect(src.indexOf('const g0 = gemsOf(')).toBeLessThan(src.indexOf('await store.recordCompletion(result)'));
  });
});
