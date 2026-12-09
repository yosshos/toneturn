// Principle sweep (owner 2026-12-05, memory: principle-sweep-tests): "Progress does not show my practice from the last
// days; it shows 0 % in every key". Two owner principles, each run over every kind of practice the app has:
//   1. Never lose progress: every practised session — drills by key, by topic, today's plan, an assignment, a list run,
//      a checkpoint, licks, Encore, the piece coach, Improvise, an Ear lesson or topic, a game, a practice log, voice, the
//      level test, and a drills run the app was closed in the middle of — reaches Progress' session list, and every one
//      that is measured practice reaches its minutes (Overview's week, Activity's totals). A drills session is named as
//      drills, a piece as a piece: never every row "Lessons".
//   2. No discouraging zeros: an item played clean at its target tempo, in every piano area, never shows 0 on Progress —
//      its area is started, the keys strip names its status (no "0 %"), the skill map names its family in progress (no
//      "0 / N"), and no row reads "0 of N".

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { historyRows } from '../src/engine/stats';
import { historyKindOf } from '../src/engine/sessionHistory';
import { maxByDay, resultArea, resultMsByDay } from '../src/engine/resultMinutes';
import { resultKind } from '../src/engine/resultKind';
import { techSessionId, stepSessionId } from '../src/engine/sessionIds';
import { ActivityView, HistoryView, historyKindName } from '../src/ui/Stats';
import { clearOpenRun, findOrphanRun, noteOpenRun, orphanRow, remainingTally, settleOrphanRun, ORPHAN_MS } from '../src/storage/openRun';
import { bumpStreak, type LessonResult } from '../src/storage/progress';
import { axesOf } from '../src/engine/axes';
import { familyById, itemTargetBpm, levelDrills, levelKeys } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';
import { newItem } from '../src/engine/drills/ladder';
import { itemStatus } from '../src/engine/drills/itemStatus';
import { daySnapshot } from '../src/engine/snapshot';
import { keyCell, keysByWeek } from '../src/engine/progressSeries';
import { ProgressOverTime } from '../src/ui/ProgressOverTime';
import { courseView } from '../src/engine/progressView';
import { AreaProgressCard } from '../src/ui/AreaProgress';
import { SkillMap } from '../src/ui/SkillMap';
import { CourseContext } from '../src/ui/courseContext';
import { ProjectionCard } from '../src/ui/ExtraCharts';
import { KeysCount } from '../src/ui/Drills';

// now (the screens read the real today): every session below is within the last two days
const NOW = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const TODAY = dayOf(NOW.toISOString());
const at = (hoursAgo: number) => new Date(NOW.getTime() - hoursAgo * 3600_000).toISOString();

/** A memory Storage (the open run's store). */
const memStore = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

// ---------------------------------------------------------------------------------------------------------------------
// 1. Every kind of practice reaches the session list and the minutes

/** The row each module writes at its session's end (App.tsx techResult / repResult / Lesson / games / the piece coach). */
type Kind = { kind: string; row: LessonResult; measured: boolean; label?: string };
const row = (sessionId: string, lessonId: string, h: number, mins: number, extra: Partial<LessonResult> = {}): LessonResult =>
  ({ lessonId, lessonVersion: 1, sessionId, completedAt: at(h), firstTry: 4, total: 6, xp: 20, missed: [], items: [], ...(mins ? { durationMs: mins * 60000 } : {}), ...extra }) as LessonResult;

function orphanKind(): Kind {
  // a By key session the app was closed in the middle of: its tally was kept after each take, the next start writes it
  const s = memStore();
  const lastAt = NOW.getTime() - 5 * 3600_000;
  noteOpenRun({ id: '1796460000000', label: 'technique', course: 'keys', takes: 14, clean: 9, xp: 120, lastAt }, s);
  expect(findOrphanRun(lastAt + ORPHAN_MS - 1, s)).toBeNull(); // another tab may still be playing it
  const o = findOrphanRun(lastAt + ORPHAN_MS + 1, s);
  expect(o).not.toBeNull();
  // not consumed until the write resolved: a failed write is found again (same deterministic session id)
  expect(orphanRow(findOrphanRun(lastAt + ORPHAN_MS + 2, s)!.run, 0).sessionId).toBe(orphanRow(o!.run, 0).sessionId);
  settleOrphanRun(o!.run, s);
  expect(findOrphanRun(lastAt + ORPHAN_MS + 3, s)).toBeNull(); // written once
  return { kind: 'drills run closed mid-session (recovered)', row: orphanRow(o!.run, 17 * 60000, o!.tally), measured: true, label: 'Drills' };
}

const KINDS: Kind[] = [
  { kind: 'drills by key (key session)', row: row(techSessionId('keys', Date.parse(at(1))), 'technique', 1, 17, { xpCounted: true }), measured: true, label: 'Drills' },
  { kind: 'drills by topic', row: row(techSessionId('keys', Date.parse(at(2))), 'technique', 2, 12, { xpCounted: true }), measured: true, label: 'Drills' },
  { kind: "today's plan block", row: row(techSessionId('keys', Date.parse(at(3))), 'technique', 3, 9, { xpCounted: true }), measured: true, label: 'Drills' },
  { kind: 'assignment', row: row(techSessionId('keys', Date.parse(at(4))), 'technique-assign', 4, 6, { xpCounted: true }), measured: true, label: 'Drills' },
  { kind: 'list run (songs)', row: row(techSessionId('keys', Date.parse(at(6))), 'technique-songs', 6, 5, { xpCounted: true }), measured: true, label: 'Drills' },
  { kind: 'checkpoint technique part', row: row(techSessionId('keys', Date.parse(at(7))), 'checkpoint-tech', 7, 4, { xpCounted: true }), measured: true, label: 'Drills' },
  { kind: 'licks', row: row(techSessionId('keys', Date.parse(at(8))), 'licks', 8, 4, { xpCounted: true }), measured: true, label: 'Drills' },
  { kind: 'Encore', row: row(techSessionId('keys', Date.parse(at(9))), 'encore', 9, 4, { xpCounted: true }), measured: true, label: 'Drills' },
  { kind: 'piece coach take', row: row(`piece-a1-${Date.parse(at(10))}`, 'log:piece', 10, 32), measured: true, label: 'Pieces & tunes' },
  { kind: 'Improvise', row: row('improv:keys:blues:abc123', 'improv-blues', 11, 8), measured: true, label: 'Improvising' },
  { kind: 'Ear lesson', row: row('mx5s1n2c', 'intervals', 24, 3), measured: true },
  { kind: 'Ear topic (path step)', row: row(stepSessionId('practice' as never, 'topic:key-notes:1', Date.parse(at(25))), 'topic', 25, 2), measured: true },
  { kind: 'game', row: row(`game:prog-${Date.parse(at(26))}`, 'game-prog-puzzle', 26, 2), measured: true },
  { kind: 'practice log (off-app)', row: row(`log-${Date.parse(at(27))}`, 'log:practice', 27, 20), measured: true },
  { kind: 'voice', row: row(`vocal-${Date.parse(at(28))}`, 'vocal', 28, 6), measured: true },
  // A-PM-3: the level test is in the session list, its time is never measured practice
  { kind: 'level test', row: row(`t-${Date.parse(at(29))}`, 'technique-test', 29, 0), measured: false },
  orphanKind(),
];

describe('every practised session reaches Progress (never lose progress)', () => {
  const history = KINDS.map((k) => k.row);
  const rows = historyRows(history, undefined, '7d', TODAY);
  const ms = maxByDay({}, resultMsByDay(history, dayOf));
  for (const k of KINDS) {
    it(`${k.kind}: in the session list${k.measured ? ' and the minutes' : ''}, named by its kind`, () => {
      expect(rows.some((r) => r.type === 'session' && r.s.sessionId === k.row.sessionId)).toBe(true);
      if (k.measured) {
        expect(resultArea(k.row)).not.toBeNull();
        expect(ms[dayOf(k.row.completedAt)] ?? 0).toBeGreaterThan(0);
      } else expect(resultArea(k.row)).toBeNull();
      const label = historyKindName(historyKindOf(k.row)!, 'en');
      if (k.label) expect(label).toBe(k.label);
      const rk = resultKind(k.row.sessionId, k.row.lessonId);
      if (rk === 'technique' || rk === 'repertoire' || rk === 'improv') expect(label).not.toBe('Lessons');
    });
  }
  it('the session list renders a row for every session, drills named "Drills" in both languages', () => {
    // owner Q32 (2026-12-05): the list shows the active course unless "All courses" is on — every session reaches it there
    const g = globalThis as { localStorage?: unknown };
    const prev = g.localStorage;
    g.localStorage = { getItem: (k: string) => (k === 'toneturn.activityScope' ? 'all' : null), setItem: () => {}, removeItem: () => {} };
    try {
      for (const lang of ['en', 'he'] as const) {
        const html = renderToStaticMarkup(createElement(HistoryView, { lang, progress: { history, statsDays: {} } as never, t: {} as never }));
        expect((html.match(/class="k-row ps-hrow"/g) ?? []).length).toBe(rows.filter((r) => r.type === 'session').length);
        expect(html).toContain(lang === 'en' ? '>Drills<' : '>תרגילים<');
      }
    } finally {
      g.localStorage = prev;
    }
  });
  it('Activity counts the synced sessions\' minutes (practice on another device is never "not measured yet")', () => {
    const html = renderToStaticMarkup(createElement(ActivityView, { lang: 'en', progress: { history, statsDays: {} } as never, t: {} as never }));
    expect(html).not.toContain('not measured yet');
  });
  it('a recovered run is written once: a still-live tab later writes only the takes after the recovery', () => {
    const s = memStore();
    noteOpenRun({ id: 'r1', label: 'technique', course: 'keys', takes: 5, clean: 3, xp: 40, lastAt: 0 }, s);
    const o = findOrphanRun(ORPHAN_MS + 1, s)!;
    expect(o.tally.takes).toBe(5);
    settleOrphanRun(o.run, s);
    expect(remainingTally('r1', { takes: 8, clean: 5, xp: 70 }, s)).toEqual({ takes: 3, clean: 2, xp: 30 });
    expect(remainingTally('other', { takes: 8, clean: 5, xp: 70 }, s)).toEqual({ takes: 8, clean: 5, xp: 70 });
    // the live tab went on and was closed too: a second recovery writes only the rest, and nothing when nothing is left
    noteOpenRun({ id: 'r1', label: 'technique', course: 'keys', takes: 8, clean: 5, xp: 70, lastAt: 10 }, s);
    expect(findOrphanRun(ORPHAN_MS + 20, s)!.tally).toEqual({ takes: 3, clean: 2, xp: 30 });
    noteOpenRun({ id: 'r1', label: 'technique', course: 'keys', takes: 5, clean: 3, xp: 40, lastAt: 10 }, s);
    expect(findOrphanRun(ORPHAN_MS + 20, s)).toBeNull();
    // a run whose row the app wrote leaves nothing to recover; no id never removes another tab's run
    noteOpenRun({ id: 'r2', label: 'technique', course: 'keys', takes: 2, clean: 1, xp: 10, lastAt: 0 }, s);
    clearOpenRun(null, Infinity, s);
    expect(findOrphanRun(ORPHAN_MS + 1, s)).not.toBeNull();
    clearOpenRun('r2', Infinity, s);
    expect(findOrphanRun(ORPHAN_MS + 1, s)).toBeNull();
    // a relabelled run noting new takes while its old row is written keeps them
    noteOpenRun({ id: 'r3', label: 'licks', course: 'keys', takes: 1, clean: 1, xp: 5, lastAt: 500 }, s);
    clearOpenRun('r3', 400, s);
    expect(findOrphanRun(ORPHAN_MS + 600, s)).not.toBeNull();
  });
  it('a recovered run marks its own day, never today: bumpStreak with a past date never inflates the streak', () => {
    const today = { count: 4, lastDay: '2026-12-05' };
    expect(bumpStreak(today, new Date('2026-12-03T09:02:00'))).toEqual(today);
    expect(bumpStreak({ count: 2, lastDay: '2026-12-02' }, new Date('2026-12-03T09:02:00'))).toEqual({ count: 3, lastDay: '2026-12-03' });
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// 2. A clean item at a real tempo never shows 0, in every piano area

/** One item per keys area: its first family's first level, in its first key, played clean at its target today. */
function cleanItemOf(family: string): ItemState | null {
  const lv = familyById(family as FamilyId)?.levels?.[0];
  if (!lv) return null;
  const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
  if (!keys.length) return null;
  const d = levelDrills({ ...lv, keys: [keys[0]] }, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  if (!d) return null;
  const target = itemTargetBpm(d);
  const t = at(1);
  return { ...newItem(d), takes: 3, cleanBpm: target, targetBpm: target, goalBpm: target, streak: 1, last: t, history: [{ at: t, bpm: target, cv: 0.04 }], passLog: [{ at: t, bpm: target }] } as ItemState;
}

const AREAS = axesOf('keys')
  .filter((a) => !a.repertoire && a.families.length)
  .map((a) => ({ area: a.id, family: a.families.find((f) => cleanItemOf(f)) ?? null }))
  .filter((x): x is { area: string; family: string } => !!x.family);

describe('the projection on the key page shows no zero per key', () => {
  it('a key with nothing closed or measured shows the estimate, never "0/23"', () => {
    const k = (root: number, measured: number, closed: number) => ({ root, group: 'major', cells: 23, closed, measured, left: 120 }) as never;
    const p = { pace: null, keys: [k(0, 0, 0), k(2, 30, 0), k(8, 40, 1)], all: { cells: 69, closed: 1, left: 360, measured: 70, days: null }, week: null };
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(createElement(ProjectionCard, { p, lang, gained: 0 }));
      expect(html).not.toMatch(/>0\/\d+</);
      expect(html).toContain(lang === 'en' ? '~2 h' : '~2 שע׳');
      expect(html).toContain('1/23');
    }
  });
});

describe('the per-key estimate label stays on one line', () => {
  it('nowrap, in a column that grows with its label (fits at 320 px)', () => {
    const css = readFileSync(new URL('../src/progress-time.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.pj-n \{[^}]*white-space: nowrap/);
    expect(css).toMatch(/\.pj-row \{[^}]*minmax\(40px, auto\)/);
  });
});

describe('the Drills topic cards show no zero keys', () => {
  it('Hand independence and every family card: before the first key is played well, never "0 / 12"', () => {
    const cell = (key: number, status: 'untried' | 'weak' | 'ok' | 'strong', takes: number) => ({ key, mastery: status === 'untried' ? 0 : 0.4, status, takes }) as never;
    const none = Array.from({ length: 12 }, (_, k) => cell(k, 'untried', 0));
    const begun = none.map((c, k) => (k < 3 ? cell(k, 'weak', 2) : c));
    for (const lang of ['en', 'he'] as const) {
      for (const cells of [null, none, begun]) {
        const html = renderToStaticMarkup(createElement(KeysCount, { cells, lang }));
        expect(html).not.toMatch(/\b0 \/ 12/);
      }
    }
    expect(renderToStaticMarkup(createElement(KeysCount, { cells: none, lang: 'en' }))).toContain('Keys: not started yet');
    expect(renderToStaticMarkup(createElement(KeysCount, { cells: begun, lang: 'en' }))).toContain('Keys: begun in 3');
    const one = begun.map((c, k) => (k === 0 ? cell(0, 'ok', 5) : c));
    expect(renderToStaticMarkup(createElement(KeysCount, { cells: one, lang: 'en' }))).toContain('Keys: 1 / 12');
  });
});

describe('a clean item at its target tempo never shows 0 on Progress (no discouraging zeros)', () => {
  it('the sweep covers every measured piano area', () => {
    expect(AREAS.length).toBeGreaterThanOrEqual(6);
  });
  for (const { area, family } of AREAS) {
    it(`${area} (${family})`, () => {
      const st = cleanItemOf(family)!;
      const items = { [st.itemId]: st };
      expect(itemStatus(st, 0, st.targetBpm!)).not.toBe('new');
      // the area noticed the practice
      const v = courseView('keys', { items });
      const r = v.areas.find((a) => a.area === area);
      expect(r, 'the item lands in its area').toBeTruthy();
      expect(r!.status).not.toBe('not-started');
      const areaHtml = renderToStaticMarkup(createElement(AreaProgressCard, { view: v, lang: 'en' }));
      expect(areaHtml).not.toMatch(/>0 of \d|\b0 of \d+ exercises/);
      // the keys strip: the item's key is named by its status, shaded above the floor, never "0 %"
      const snap = daySnapshot(TODAY, items);
      const k = ((st.key % 12) + 12) % 12;
      if (snap.keys[k] !== undefined) {
        const w = keysByWeek([snap])[0];
        expect(keyCell(w, k).v ?? 0).toBeGreaterThan(0);
        const html = renderToStaticMarkup(createElement(ProgressOverTime, { lang: 'en', areaName: (a: string) => a, today: TODAY, snapshots: { [TODAY]: snap }, course: 'keys' }));
        expect(html).toContain(`data-key-cell="${k}:`);
        expect(html).not.toMatch(/data-key-cell="\d+:0"/);
        expect(html).not.toMatch(/· 0%"/);
      }
      // the skill map: the family is in progress, never "0 / N"
      const ctx = { active: 'keys', mine: ['keys'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false, setJazzFocus: () => {} };
      const sm = renderToStaticMarkup(
        createElement(CourseContext.Provider, { value: ctx as never }, createElement(SkillMap, { t: { back: 'Back', skillMap: 'Skill map' } as never, lang: 'en', progress: { drillItems: items, history: [] } as never, onBack: () => {}, onPractice: () => {}, onPlacement: () => {} })),
      );
      const fam = new RegExp(`data-fam-row="${family}" data-fam-done="(\\d+)" data-fam-begun="(\\d+)"`).exec(sm);
      if (fam) expect(Number(fam[1]) + Number(fam[2])).toBeGreaterThan(0);
      expect(sm).not.toMatch(/>0<!-- --> \/ <!-- -->\d/);
    }, 60000);
  }
});
