// Owner rule "one source, everything else derived" / "no two layers" (CLAUDE.md; memories one-source-derived, no-two-layers):
// the streak is derived from the practice records (`streakDays` -> `streakState`); nothing stores a second counter.
// The old layer — `Progress.streak` {count, lastDay}, `bumpStreak`, `visibleStreak` — is gone; a grep over src/ keeps it so.
// The owner rules stay: a level test and a practice log keep the streak (2026-12-01), and the "streak extended" sheet
// shows after the first lesson of the day (`practicedToday` turning true).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { applyResult, emptyProgress, streakDays, streakOf, type LessonResult, type Progress } from '../src/storage/progress';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}
const SRC = files(join(__dirname, '..', 'src'));

const GONE: [string, RegExp][] = [
  ['the stored counter updater', /\bbumpStreak\b/],
  ['the stored counter reader', /\bvisibleStreak\b/],
  ['the stored counter type', /Progress\['streak'\]/],
  ['the stored counter value', /\bstreak: \{ count: \d+, lastDay\b|\bstreak: \{ count: number; lastDay\b/],
  ['a stored counter read off the progress', /\b(?:p|p0|p1|prog|progress|old|next|kept|rebuilt)\.streak\.(?:count|lastDay)\b/],
];

describe('one layer: the streak is derived from the practice records', () => {
  for (const [what, re] of GONE)
    it(`no ${what} left in src/`, () => {
      const hits = SRC.flatMap((f) => readFileSync(f, 'utf8').split('\n').map((l, i) => [f, i + 1, l] as const))
        .filter(([, , l]) => re.test(l))
        .map(([f, i, l]) => `${f}:${i}: ${l.trim().slice(0, 120)}`);
      expect(hits).toEqual([]);
    });
  it('the Progress type has no streak field, an empty progress stores none, and the field map lists none', () => {
    expect('streak' in emptyProgress()).toBe(false);
    const types = readFileSync(join(__dirname, '..', 'src', 'storage', 'progress.ts'), 'utf8');
    expect(types).not.toMatch(/^\s+streak: \{ count/m);
    expect(types).not.toMatch(/history: 'rebuilt', streak:/);
  });
});

describe('the derived streak keeps the owner rules', () => {
  const row = (at: Date, sessionId: string, lessonId: string): LessonResult => ({ lessonId: lessonId as LessonResult['lessonId'], lessonVersion: 1, sessionId, completedAt: at.toISOString(), firstTry: 1, total: 1, xp: 5, missed: [] });
  const day = (d: number, h = 10) => new Date(2026, 11, d, h);
  const play = (p: Progress, r: LessonResult) => applyResult(p, r, new Date(r.completedAt));

  it('a level test keeps the streak', () => {
    let p = emptyProgress();
    p = play(p, row(day(3), 'lesson-1', 'intervals'));
    p = play(p, row(day(4), 'tt-test-1', 'technique-test'));
    expect(streakOf(p, [], day(4, 12)).count).toBe(2);
    expect(streakDays(p).has('2026-12-04')).toBe(true);
  });
  it('a practice log keeps the streak', () => {
    let p = emptyProgress();
    p = play(p, row(day(3), 'lesson-1', 'intervals'));
    p = play(p, row(day(4), 'log-1', 'log:other'));
    expect(streakOf(p, [], day(4, 12)).count).toBe(2);
  });
  it('the sheet shows after the first lesson of the day: practicedToday turns true with that lesson only', () => {
    let p = emptyProgress();
    p = play(p, row(day(3), 'lesson-1', 'intervals'));
    const before = streakOf(p, [], day(4, 9));
    expect(before.practicedToday).toBe(false);
    p = play(p, row(day(4), 'lesson-2', 'intervals'));
    const after = streakOf(p, [], day(4, 12));
    expect(after.practicedToday).toBe(true);
    expect(after.count).toBe(before.count + 1);
  });
});
