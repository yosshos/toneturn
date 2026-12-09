// Progress › Session history (owner 2026-12-09): "the filter offers Lessons / Find my level / Weekly puzzle / Games /
// Vocal — I practise drills, pieces and the daily workout; and it lists 2–28 s Games sessions with +0 XP".
//   1. The filter's kinds are the kinds the practice record can produce (the ledger's kinds and every known row id,
//      through the Time tab's one kind table) — no hard-coded list that can go stale.
//   2. A session with no take and under a minute of measured time is not listed (the stored phantom sessions stay
//      stored, only unlisted).
//   3. No row ever reads "+0" (no discouraging zeros); XP shows only above 0.
//   4. A row names what was practised where it is known (the piece, the drill families, the game, the lesson).

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HISTORY_KINDS, historyKindOf, ledgerHistoryKinds, listedSession, sessionHistory } from '../src/engine/sessionHistory';
import { NON_CATALOGUE_IDS, PATH_LESSON_IDS, resultKind } from '../src/engine/resultKind';
import { KINDS } from '../src/engine/practiceTime';
import { clockSession, newRecord, practiceHistory, ACTIVITY_DAY_MS } from '../src/engine/activity';
import { HistoryView } from '../src/ui/Stats';
import { noteSubject, _resetSubjects } from '../src/storage/sessionSubjects';
import type { LessonResult } from '../src/storage/progress';
import { LESSON_META } from '../src/game/content';

const mem = new Map<string, string>([['toneturn.activityScope', 'all']]);
const g = globalThis as { localStorage?: unknown };
let prev: unknown;
beforeEach(() => {
  prev = g.localStorage;
  mem.clear();
  mem.set('toneturn.activityScope', 'all');
  g.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  _resetSubjects();
});
afterEach(() => {
  g.localStorage = prev;
  _resetSubjects();
});

const NOW = Date.now();
const iso = (hAgo: number) => new Date(NOW - hAgo * 3600_000).toISOString();
const row = (sessionId: string, lessonId: string, hAgo: number, o: Partial<LessonResult> = {}): LessonResult => ({ lessonId, lessonVersion: 1, sessionId, completedAt: iso(hAgo), firstTry: 0, total: 0, xp: 0, missed: [], items: [], ...o });

/** Every row id the app writes or the practice clock opens. */
function knownIds(): { sessionId: string; lessonId: string }[] {
  const clock = KINDS.map((k) => clockSession(k, 'keys', NOW)).filter((x): x is { id: string; lessonId: string } => !!x).map((x) => ({ sessionId: x.id, lessonId: x.lessonId }));
  return [...NON_CATALOGUE_IDS, ...PATH_LESSON_IDS.map((l) => ({ sessionId: 'a1b2c3-x9y8z7', lessonId: l })), ...clock];
}

describe('the filter is built from the one kind table', () => {
  it('its kinds equal the kinds the ledger and the rows can produce', () => {
    const produced = new Set(ledgerHistoryKinds());
    for (const id of knownIds()) {
      const k = historyKindOf(id);
      if (resultKind(id.sessionId, id.lessonId) === 'reward') expect(k).toBeNull();
      else {
        expect(k, `${id.sessionId} ${id.lessonId}`).not.toBeNull();
        produced.add(k!);
      }
    }
    expect([...produced].sort()).toEqual([...HISTORY_KINDS].sort());
  });
  it('every ledger kind but tools lands on a listed kind', () => {
    const ks = ledgerHistoryKinds();
    for (const k of ['drills', 'pieces', 'improv', 'ear', 'lessons', 'games', 'away', 'test'] as const) expect(ks.has(k)).toBe(true);
  });
  it('the owner\'s kinds are in it: drills, the piece coach, the daily workout (drills), off-app logs', () => {
    expect(historyKindOf({ sessionId: 'tech-keys-1', lessonId: 'technique' })).toBe('drills');
    expect(historyKindOf({ sessionId: 'piece-keys-1', lessonId: 'log:piece' })).toBe('pieces');
    expect(historyKindOf({ sessionId: 'wk-abc', lessonId: 'log:other' })).toBe('away');
    expect(historyKindOf({ sessionId: 'vocal-ear-1', lessonId: 'vocal' })).toBe('drills');
    expect(historyKindOf({ sessionId: 'test-keys-c-1', lessonId: 'technique-test' })).toBe('test');
  });
});

describe('phantom sessions are not listed, never deleted', () => {
  it('no take and under a minute: unlisted; a take or a minute: listed', () => {
    expect(listedSession({ total: 0, durationMs: 28_000 })).toBe(false);
    expect(listedSession({ total: 0, durationMs: ACTIVITY_DAY_MS - 1 })).toBe(false);
    expect(listedSession({ total: 0, durationMs: ACTIVITY_DAY_MS })).toBe(true);
    expect(listedSession({ total: 1, durationMs: 2_000 })).toBe(true);
    expect(listedSession({ total: 0 })).toBe(false);
  });
  it('the stored 2–28 s Games records stay in the history, out of the list', () => {
    const phantoms = [2, 9, 28].map((s, i) => ({ ...newRecord(`game:keys:${NOW - (i + 1) * 3600_000}`, 'game-session', 'keys', NOW - (i + 1) * 3600_000), durationMs: s * 1000 }));
    const real = { ...newRecord(`game:keys:${NOW - 5 * 3600_000}`, 'game-session', 'keys', NOW - 5 * 3600_000), durationMs: 6 * 60_000 };
    const h = practiceHistory([] as LessonResult[], [...phantoms, real]);
    expect(h.length).toBe(4); // nothing dropped from the record
    const { rows, kinds } = sessionHistory(h as LessonResult[], undefined, '7d', new Date().toISOString().slice(0, 10));
    expect(rows.filter((r) => r.type === 'session').map((r) => (r.type === 'session' ? r.s.sessionId : ''))).toEqual([real.id]);
    expect(kinds).toEqual(['games']);
  });
});

// A long, real-like week of every kind (the screenshots use the same shape)
function week(): LessonResult[] {
  return [
    row('tech-keys-100', 'technique', 1, { total: 24, firstTry: 17, xp: 140, durationMs: 22 * 60_000, xpCounted: true }),
    row('piece-keys-200', 'log:piece', 3, { durationMs: 31 * 60_000, xp: 18 }),
    row('improv:keys:blues:abc', 'improv-blues', 5, { total: 6, firstTry: 0, xp: 0, durationMs: 9 * 60_000 }),
    row('m1x2', 'intervals', 7, { total: 12, firstTry: 9, xp: 30, durationMs: 4 * 60_000 }),
    row('m1x3', 'review', 8, { total: 10, firstTry: 0, xp: 0, durationMs: 3 * 60_000 }),
    row('game:keys:300', 'game-session', 9, { durationMs: 5 * 60_000 }),
    row('log-400', 'log:practice', 26, { durationMs: 20 * 60_000, note: 'Hanon 1–5 at 92' }),
    row('vocal-ear-500', 'vocal', 27, { total: 8, firstTry: 5, xp: 0, durationMs: 7 * 60_000 }),
    row('test-keys-c-600', 'technique-test', 28, { total: 14, firstTry: 11, xp: 0 }),
    row('rep-keys-700', 'rep-keys-autumn-leaves', 29, { total: 3, firstTry: 1, xp: 12, durationMs: 11 * 60_000 }),
    row('game:keys:800', 'game-session', 30, { durationMs: 12_000 }), // a phantom: never listed
  ];
}

describe('the rendered list', () => {
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: every kind offered once, no "+0", no phantom, real times and takes`, () => {
      const history = week();
      const html = renderToStaticMarkup(createElement(HistoryView, { lang, progress: { history, statsDays: {} } as never, t: {} as never }));
      expect(html).not.toMatch(/\+0(?!\d)/);
      expect(html).not.toContain('game:keys:800');
      expect((html.match(/class="k-row ps-hrow"/g) ?? []).length).toBe(history.length - 1);
      const offered = /data-hist-kinds="([^"]+)"/.exec(html)?.[1].split(' ') ?? [];
      const present = [...new Set(history.filter(listedSession).map((r) => historyKindOf(r)!))];
      expect(offered.sort()).toEqual(present.sort());
      for (const k of offered) expect(HISTORY_KINDS).toContain(k);
      // the old hard-coded list is gone
      for (const stale of ['Weekly puzzle', 'Vocal<', 'חידה שבועית']) expect(html).not.toContain(stale);
      // a real time span ("15:02 · 22 min") and takes only where real (the text as read)
      const text = html.replace(/<[^>]+>/g, '');
      expect(text).toMatch(/\d{2}:\d{2} · 22 (min|דק׳)/);
      expect(text).toContain(lang === 'en' ? '24 takes · 17 clean' : '24 טייקים · 17 נקיים');
      expect(text).toContain(lang === 'en' ? '9 of 12 right' : '9 מתוך 12 נכונות');
      expect(text).not.toMatch(lang === 'en' ? /(^|\D)0 clean/ : /(^|\D)0 נקיים/);
      expect(text).not.toMatch(lang === 'en' ? /(^|\D)0 of/ : /(^|\D)0 מתוך/);
      // XP only above 0
      expect((html.match(/data-hist-xp=/g) ?? []).length).toBe(history.filter((r) => listedSession(r) && r.xp > 0).length);
    });
  }
  it('names what was practised where known: the piece, the drill families, the game, the lesson, the note', () => {
    noteSubject('piece-keys-200', { en: 'Minuet in G major, BWV Anh. 114 (Notebook for Anna Magdalena Bach)', he: 'מינואט בסול מז׳ור, BWV Anh. 114' });
    noteSubject('tech-keys-100', { en: 'Daily workout', he: 'האימון היומי' });
    noteSubject('tech-keys-100', { en: 'Major scales', he: 'סולמות מז׳ור' });
    noteSubject('game:keys:300', { en: 'Chord Rush', he: 'מרוץ אקורדים' });
    const html = renderToStaticMarkup(createElement(HistoryView, { lang: 'en', progress: { history: week(), statsDays: {} } as never, t: {} as never })).replace(/<[^>]+>/g, '');
    expect(html).toContain('Minuet in G major, BWV Anh. 114');
    expect(html).toContain('Daily workout · Major scales');
    expect(html).toContain('Chord Rush');
    expect(html).toContain(LESSON_META.intervals.title.en);
    expect(html).toContain('Hanon 1–5 at 92');
    expect(html).toContain('Voice drills');
  });
});
