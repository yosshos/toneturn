// SPEC-DIAGNOSTIC-FEEDBACK Appendix A: the XP-only rows (Momentum's 'momentum-bonus', the sharer's 'challenge-learned')
// never count as a session, a lesson, minutes or a clean count. One registry, one last-real-result helper, and the
// readers that skip them (Stats history, course start, the diary, achievements, the after markers in App).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { XP_ONLY_IDS, XP_ONLY_IDS_LIVE_SQL, isXpOnly, lastRealResult, realResultCount, realResults } from '../src/engine/xpOnly';
import { BONUS_RESULT_ID, emptyProgress, type LessonResult } from '../src/storage/progress';
import { SHARER_RESULT_ID } from '../src/engine/encore/sharerBonus';
import { historyRows, statsAfterResult, bestSessions } from '../src/engine/stats';
import { courseHasProgress, migrateCourseStart, sessionsSince } from '../src/engine/courseStart';
import { journalDays } from '../src/engine/journal';
import { emptyLedger } from '../src/engine/practiceTime';
import { achievements } from '../src/engine/achievements';
import { resultArea } from '../src/engine/resultMinutes';

const row = (lessonId: string, sessionId: string, completedAt: string, o: Partial<LessonResult> = {}): LessonResult => ({ lessonId, lessonVersion: 1, sessionId, completedAt, firstTry: 4, total: 5, xp: 10, missed: [], items: [], ...o });
const bonus = (sessionId: string, completedAt: string, course?: string): LessonResult => row(BONUS_RESULT_ID, sessionId, completedAt, { firstTry: 0, total: 3, xp: 7, ...(course ? { course: course as LessonResult['course'] } : {}) });
const sharer = (sessionId: string, completedAt: string): LessonResult => row(SHARER_RESULT_ID, sessionId, completedAt, { firstTry: 1, total: 1, xp: 5 });

describe('one XP-only registry', () => {
  it('holds exactly the two bonus ids, which their writers use', () => {
    expect([...XP_ONLY_IDS].sort()).toEqual(['challenge-learned', 'improv-vocab', 'momentum-bonus', 'test-xp', 'unit-mastered', 'xp-carry']);
    expect(isXpOnly(BONUS_RESULT_ID)).toBe(true);
    expect(isXpOnly(SHARER_RESULT_ID)).toBe(true);
    expect(isXpOnly('intervals-1')).toBe(false);
  });
  it('no other copy of the set is left in the sources', () => {
    for (const f of ['../src/storage/progress.ts', '../src/engine/stats.ts', '../src/engine/resultMinutes.ts']) {
      const src = readFileSync(new URL(f, import.meta.url), 'utf8');
      expect(src).not.toMatch(/new Set\(\[\s*'momentum-bonus'/);
    }
  });
  it('lastRealResult skips trailing XP-only rows; counts and filters skip them anywhere', () => {
    const h = [row('a', 's1', '2026-11-29T08:00:00Z'), bonus('b1', '2026-11-29T08:01:00Z'), row('b', 's2', '2026-11-29T09:00:00Z'), bonus('b2', '2026-11-29T09:01:00Z'), sharer('c1', '2026-11-29T09:02:00Z')];
    expect(lastRealResult(h)?.sessionId).toBe('s2');
    expect(lastRealResult([bonus('b', '2026-11-29T08:00:00Z')])).toBeUndefined();
    expect(lastRealResult([])).toBeUndefined();
    expect(realResultCount(h)).toBe(2);
    expect(realResults(h).map((x) => x.sessionId)).toEqual(['s1', 's2']);
  });
});

/** The App's pattern (pendingStep / activeAssign / repOpen): `after` = the last real session when the step opens;
 *  on a result, the last real row is credited when it is not that marker. */
const credit = (after: string | null, history: LessonResult[]) => {
  const r = lastRealResult(history);
  return r && r.sessionId !== after && r.total > 0 ? { share: r.firstTry / r.total, id: r.sessionId } : null;
};

describe('the server migration (A.1 + A.4)', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261219000000_toneturn_xp_only_rows.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const ids = [...XP_ONLY_IDS_LIVE_SQL].sort().reverse().map((x) => `'${x}'`).join(', ');
  it('filters the same XP-only ids in the week measure, the digest sessions, my classes and friends', () => {
    expect(ids).toBe("'momentum-bonus', 'challenge-learned'");
    expect(sql).toContain(`and r.lesson_id not in (${ids});`);
    expect(sql).toContain(`and x.lesson_id not in (${ids})),`);
    expect(sql.split(`'runs-workshop', ${ids})`).length - 1).toBe(2);
  });
  it('keeps the privileges: friends restated, the digest without PUBLIC, and the token stored only as a hash', () => {
    expect(sql).toContain('drop function if exists public.toneturn_friends();\ncreate function public.toneturn_friends()');
    expect(sql).toContain('revoke execute on function public.toneturn_friends() from public, anon;\ngrant execute on function public.toneturn_friends() to authenticated;');
    expect(sql).toContain('revoke execute on function public.toneturn_week_measure(uuid, date, text) from public, anon, authenticated;');
    expect(sql).toContain('revoke all on function public.toneturn_digest(text) from public;\ngrant execute on function public.toneturn_digest(text) to anon, authenticated;');
    expect(sql).toContain("d.token_hash = encode(pg_catalog.sha256(convert_to(p_token, 'UTF8')), 'hex')");
    expect(sql).toContain('if p_token is null or char_length(p_token) not between 20 and 64 then return null; end if;');
    expect(sql).toMatch(/values \(encode\(pg_catalog\.sha256\(convert_to\(t, 'UTF8'\)\), 'hex'\), me\)[\s\S]*?return t;/);
    expect((sql.match(/security definer set search_path = ''/g) ?? []).length).toBe(5);
  });
});

describe('with a bonus row last', () => {
  const before = [row('intervals-1', 's0', '2026-11-29T07:00:00Z'), bonus('b0', '2026-11-29T07:00:01Z')];
  it('a path step, an assignment and a workout block are credited from the real row', () => {
    const after = lastRealResult(before)?.sessionId ?? null;
    expect(after).toBe('s0');
    const h = [...before, row('chords-2', 's1', '2026-11-29T08:00:00Z', { firstTry: 3, total: 4 }), bonus('b1', '2026-11-29T08:00:01Z')];
    expect(credit(after, h)).toEqual({ share: 0.75, id: 's1' });
  });
  it('a step opened and left without a result credits nothing, even when a bonus row arrives', () => {
    const after = lastRealResult(before)?.sessionId ?? null;
    const h = [...before, bonus('b1', '2026-11-29T08:00:01Z'), sharer('c1', '2026-11-29T08:00:02Z')];
    expect(credit(after, h)).toBeNull();
  });
  it('App reads every last result and after marker through lastRealResult and keys its effects on the real count', () => {
    const app = readFileSync(new URL('../src/ui/App.tsx', import.meta.url), 'utf8');
    expect(app).not.toMatch(/\bp\.history\[p\.history\.length - 1\]/);
    expect(app).not.toMatch(/\bprogress\.history\[progress\.history\.length - 1\]/);
    expect(app).toMatch(/const lastSession = \(\) => lastRealResult\(progress\.history\)/);
    expect(app).toMatch(/after: lastRealResult\(progress\.history\)\?\.sessionId/);
    expect((app.match(/\}, \[[^\]]*realHistoryLen[^\]]*\]\);/g) ?? []).length).toBe(3);
    expect(app).toMatch(/history: realResults\(p\.history\)/);
    expect(app).toMatch(/!isXpOnly\(h\.lessonId\) && localDay\(new Date\(h\.completedAt\)\) === d/);
    const aside = readFileSync(new URL('../src/ui/Asides.tsx', import.meta.url), 'utf8');
    expect(aside).toMatch(/progress\.history\.filter\(\(h\) => !isXpOnly\(h\.lessonId\)\)/);
    const stats = readFileSync(new URL('../src/ui/Stats.tsx', import.meta.url), 'utf8');
    expect(stats).toMatch(/if \(isXpOnly\(h\.lessonId\)\) return false;/);
  });
  it('Stats lists no bonus session, and a bonus is never a session or a lesson in the stats', () => {
    const h = [row('intervals-1', 's1', '2026-11-29T08:00:00Z'), bonus('b1', '2026-11-29T08:00:01Z'), sharer('c1', '2026-11-29T08:00:02Z')];
    const rows = historyRows(h, undefined, 'all', '2026-11-29');
    expect(rows.filter((x) => x.type === 'session').map((x) => (x.type === 'session' ? x.s.sessionId : ''))).toEqual(['s1']);
    expect(bestSessions(realResults(h)).map((x) => x.s.sessionId)).toEqual(['s1']);
    for (const r of [bonus('b2', '2026-11-29T10:00:00Z'), sharer('c2', '2026-11-29T10:00:00Z')]) {
      const st = statsAfterResult({}, r, {} as never);
      const d = Object.values(st.statsDays ?? {})[0];
      expect(d.sessions).toBe(0);
      expect(d.xp).toBe(r.xp);
      expect(st.counts?.lessons ?? 0).toBe(0);
    }
  });
  it('course start is not triggered by a bonus row', () => {
    // a session count after the taste
    const h = [row('t', 'taste', '2026-11-29T08:00:00Z', { course: 'keys' as LessonResult['course'] }), bonus('b1', '2026-11-29T09:00:00Z', 'keys'), sharer('c1', '2026-11-29T09:30:00Z')];
    expect(sessionsSince(h, 'keys', '2026-11-29T08:00:00Z')).toBe(0);
    expect(sessionsSince([...h, row('x', 's2', '2026-11-29T10:00:00Z', { course: 'keys' as LessonResult['course'] })], 'keys', '2026-11-29T08:00:00Z')).toBe(1);
    // the facts App passes (courseFactsOf): real rows only, and no lesson entry of an XP-only id
    const facts = { history: realResults([bonus('b1', '2026-11-29T09:00:00Z', 'guitar'), sharer('c1', '2026-11-29T09:30:00Z')]), lessonsDone: 0 };
    expect(courseHasProgress('guitar', facts)).toBe(false);
    expect(courseHasProgress('ear', facts)).toBe(false);
    expect(migrateCourseStart(undefined, ['ear', 'guitar'], facts)).toBeUndefined();
  });
  it('the Practice Diary shows no bonus session, the result minutes give it no area', () => {
    const h = [row('intervals-1', 's1', '2026-11-28T08:00:00Z'), bonus('b1', '2026-11-28T08:00:01Z'), sharer('c1', '2026-11-29T12:00:00Z')];
    const days = journalDays(emptyLedger('2026-11-01'), h, (iso) => iso.slice(0, 10));
    expect(days.flatMap((d) => d.sessions.map((s) => s.sessionId))).toEqual(['s1']);
    expect(days.map((d) => d.day)).not.toContain('2026-11-29');
    expect(resultArea(sharer('c', '2026-11-29T12:00:00Z'))).toBeNull();
  });
  it('the first-lesson and lessons achievements ignore bonus rows', () => {
    const p = emptyProgress();
    p.history = [bonus('b1', '2026-11-29T08:00:00Z'), sharer('c1', '2026-11-29T08:00:01Z')];
    const a = achievements(p);
    expect(a.find((x) => x.id === 'first-lesson')!.got).toBe(false);
    expect(a.find((x) => x.id === 'ten-lessons')!.value).toBe(0);
  });
});
