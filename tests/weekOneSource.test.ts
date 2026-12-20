// SPEC-DESIGN-PASS §5.2 (principle 2, one number per fact): Progress › This week, the session end and the practice diary
// show ONE "minutes this week": the learner's own week start, every course, this device's ledger merged with the synced
// results. Seeded on a non-Monday week (Sunday start, he) with two courses and a result from another device.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bookTime, emptyLedger, summarize, weekTotals } from '../src/engine/practiceTime';
import { isoWeekLabel, weekStartOf } from '../src/engine/streak';
import { learnerWeek, learnerWeekStart } from '../src/engine/progressTime';
import { sessionReward } from '../src/engine/sessionReward';
import type { SessionRecord } from '../src/engine/practiceSession';

const M = 60_000;
const TODAY = '2026-12-09'; // a Wednesday
// he: the week starts on Sunday 2026-12-06
const settings = { uiLang: 'he' as const };

let l = emptyLedger('2026-11-01');
l = bookTime(l, '2026-12-06', { course: 'keys', kind: 'technique', q: 'edge' }, 25 * M); // Sunday: before a Monday week
l = bookTime(l, '2026-12-07', { course: 'guitar', kind: 'piece', q: 'run' }, 20 * M); // a second course
l = bookTime(l, '2026-12-08', { course: 'keys', kind: 'improv', q: 'run' }, 10 * M);
l = bookTime(l, TODAY, { course: 'keys', kind: 'technique', q: 'edge' }, 18 * M);
l = bookTime(l, '2026-11-30', { course: 'keys', kind: 'technique', q: 'edge' }, 40 * M); // last week
// a session on the phone (another device): 30 min of ear on Tuesday, local noon
const history = [{ sessionId: 'ear-1', lessonId: 'intervals', completedAt: new Date(2026, 11, 8, 12, 0, 0).toISOString(), durationMs: 30 * M }];

const rec: SessionRecord = { id: 's1', day: TODAY, course: 'keys', focus: 'plan', plannedMin: 30, activeMs: 18 * M, blocks: [], finished: true };

describe('one week, three surfaces (§5.2)', () => {
  const week = learnerWeek(l, history, TODAY, settings);
  it('the week is the learner’s own (Sunday for he), every course, synced results included', () => {
    expect(learnerWeekStart(settings, TODAY)).toBe(0);
    expect(week.start).toBe('2026-12-06');
    // 25 (Sun, keys) + 20 (Mon, guitar) + 10 + 30 from the phone (Tue) + 18 (Wed)
    expect(Math.round(week.ms / M)).toBe(103);
    expect(Math.round(week.lastWeekMs / M)).toBe(40);
  });
  it('the old per-surface counts disagreed on this data (Monday weeks, one course, no synced results)', () => {
    const mondayKeys = weekTotals(l, TODAY, 1, 'keys').at(-1)?.inApp ?? 0;
    const mondayLedger = summarize(l, weekStartOf(TODAY), TODAY).ms;
    expect(Math.round(mondayKeys / M)).not.toBe(103);
    expect(Math.round(mondayLedger / M)).not.toBe(103);
  });
  it('the session end shows the same week (ring and total), from a keys session', () => {
    const r = sessionReward({ today: TODAY, rec, sessions: [rec], totalsAfter: { finished: 1, totalMs: rec.activeMs, longestMs: rec.activeMs }, ledger: l, course: 'keys', history, weekSettings: settings, weeklyGoalMin: 150 });
    expect(r.totals.weekMs).toBe(week.ms);
    expect(r.ring.nowMin).toBe(Math.round(week.ms / M));
    expect(r.ring.lastWeekMin).toBe(40);
  });
  it('Progress › This week and the diary (entry card and its This week frame) read learnerWeek, nothing else', () => {
    const src = (f: string) => readFileSync(join(__dirname, '..', 'src', 'ui', f), 'utf8');
    const overview = src('ProgressOverview.tsx');
    const diary = src('PracticeDiary.tsx');
    expect(overview).toMatch(/learnerWeek\(ledger, history, today, settings\)/);
    expect(overview).not.toMatch(/\bweekMinutes\(/);
    expect((diary.match(/learnerWeek\(/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(diary).not.toMatch(/weekMsWithResults|\bweekStart\(today\)/);
  });
});

// ledger audit 2026-12-19: ONE week arithmetic (engine/streak.ts weekStartOf / isoWeekLabel). A week the learner reads takes
// THEIR week start; a stored key keeps Monday; the leagues' and the board's week is the server's UTC Monday. Nothing else
// counts back to a Monday by hand.
describe('one week arithmetic', () => {
  it('weekStartOf follows the week start (0 = Sunday … 6), Monday by default', () => {
    expect(weekStartOf('2026-12-09')).toBe('2026-12-07'); // a Wednesday: Monday
    expect(weekStartOf('2026-12-09', 0)).toBe('2026-12-06');
    expect(weekStartOf('2026-12-06', 0)).toBe('2026-12-06'); // a Sunday starts its own Sunday week
    expect(weekStartOf('2026-12-06')).toBe('2026-11-30'); // ... and ends a Monday week
    expect(weekStartOf('2026-12-09', 6)).toBe('2026-12-05');
    expect(weekStartOf('2026-01-01', 1)).toBe('2025-12-29'); // across a year
  });
  it('isoWeekLabel is the ISO 8601 week (reference implementation, every day 2019 to 2031)', () => {
    const ref = (day: string): string => {
      const d = new Date(day + 'T12:00:00Z');
      const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7) + 3);
      const y = t.getUTCFullYear();
      const first = new Date(Date.UTC(y, 0, 4));
      const n = 1 + Math.round(((t.getTime() - first.getTime()) / 86400000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
      return `${y}-W${String(n).padStart(2, '0')}`;
    };
    for (let t = Date.UTC(2019, 0, 1); t < Date.UTC(2031, 0, 1); t += 86400000) {
      const day = new Date(t).toISOString().slice(0, 10);
      expect(isoWeekLabel(day), day).toBe(ref(day));
    }
  });
  it('no source file counts back to a Monday by hand (getDay() + 6) % 7), streak.ts excepted', () => {
    const hits: string[] = [];
    const walk = (dir: URL) => {
      for (const f of readdirSync(dir, { withFileTypes: true })) {
        const u = new URL(f.name + (f.isDirectory() ? '/' : ''), dir);
        if (f.isDirectory()) walk(u);
        else if (/\.tsx?$/.test(f.name)) {
          const text = readFileSync(u, 'utf8');
          if (/get(UTC)?Day\(\) \+ 6\) % 7/.test(text)) hits.push(u.pathname.replace(/^.*\/src\//, ''));
        }
      }
    };
    walk(new URL('../src/', import.meta.url));
    expect(hits).toEqual([]);
  });
  it('the old helpers are gone: one weekStartOf, no second definition in src', () => {
    const defs: string[] = [];
    const walk = (dir: URL) => {
      for (const f of readdirSync(dir, { withFileTypes: true })) {
        const u = new URL(f.name + (f.isDirectory() ? '/' : ''), dir);
        if (f.isDirectory()) walk(u);
        else if (/\.tsx?$/.test(f.name)) {
          const text = readFileSync(u, 'utf8');
          if (/(function|const) (weekStartOf|isoWeek|isoWeekLabel|weekMsWithResults)\b/.test(text)) defs.push(u.pathname.replace(/^.*\/src\//, ''));
        }
      }
    };
    walk(new URL('../src/', import.meta.url));
    expect(defs).toEqual(['engine/streak.ts']);
  });
});
