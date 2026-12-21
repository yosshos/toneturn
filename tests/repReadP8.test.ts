// SPEC-REPERTOIRE-READING P8: the two engine bugs the §7.2 simulation found (tests/repReadSim.test.ts), each fixed at its
// root, pinned here on small hand-built cases.
//   1. A teacher's mark leaked into the stored axis high-waters (rankHW, the sticky `rep:` records, shownHW): after an undo
//      the Repertoire level stayed up with no evidence. The store now gets the measured evidence's rank only (§2.10, §7.2
//      "undo restores").
//   2. The Sight-reading spread judged a session on its fresh reads alone (≥ 3 reads or ≥ 5 minutes of reads): the daily
//      sight dose is ONE excerpt, so a learner reading it inside every practice session never reached "3 sessions" and
//      never got a level. A session of reads now qualifies by the practice session it lies in (measureSession.ts
//      `sessionCounts`, the item pass's rule); a tiny login with one read and nothing else still does not (RT1).
//   TZ=UTC npx vitest run tests/repReadP8.test.ts
import { describe, expect, it } from 'vitest';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import { repStateOf, withRep } from '../src/engine/piece/repState';
import { repCtxOf, type RepPieceLike } from '../src/engine/repertoireArea';
import { axisSessionWrite, sourcesFromRows } from '../src/engine/axisWrite';
import { axisReaders, mergeAxisRows, type AxisRow } from '../src/storage/axisRows';
import { piecesRowOf, readingArea, repertoireArea } from '../src/engine/progressView';
import { libraryFor } from '../src/content/classicalLibrary';
import { labelOf } from '../src/content/library/pieceLabels';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { sessionsIn } from '../src/engine/measure/sessionsAdapter';
import { generate } from '../src/engine/drills/generate';
import { familyById, levelKeys } from '../src/engine/drills/plan';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { defaultChannel } from '../src/engine/drills/channel';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { readFactsOf } from '../src/engine/measure/readingTier';

const at = (d: number, h = 11, m = 0) => new Date(Date.UTC(2027, 0, 4 + d, h, m)).toISOString();

// ------------------------------------------------------------------------------------------------ 1. teacher undo

const planOf = (bars: number, log: RepLog[]): PlanState =>
  ({ target: 100, backward: false, chunks: [{ id: 'c0', kind: 'base', from: 0, to: bars - 1, tempo: 100, status: 'open', recent: [], fails: 0 }], order: ['c0'], cursor: 'c0', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '', fullRuns: [], done: false, log, sections: [0] }) as unknown as PlanState;
const run = (d: number, bars: number, cold: boolean): RepLog => ({ at: at(d), chunk: 'c0', tempo: 100, acc: 1, clean: true, from: 0, to: bars - 1, cold, stops: 0, restarts: 0, u: 1 });

/** Three level-1 library pieces of three classes / keys, each learned (two clean runs on two days, cold) and played cold
 *  clean again later (the performance round's evidence). */
function learnedPieces(): RepPieceLike[] {
  // pieces, not études: on the classical track a learned étude counts only in Études (owner 2026-12-19)
  const lib = libraryFor('piano').filter((it) => labelOf(it).level === 1 && PIECE_FACTS[it.id] && it.type !== 'etude');
  const picks: typeof lib = [];
  for (const it of lib) if (!picks.some((p) => PIECE_FACTS[p.id].t === PIECE_FACTS[it.id].t || p.technique?.[0] === it.technique?.[0])) picks.push(it);
  return picks.slice(0, 3).map((it) => {
    const bars = PIECE_FACTS[it.id].b;
    const sp: RepPieceLike = { id: `lib:${it.id}`, libId: it.id, instrument: 'piano', plan: planOf(bars, [run(0, bars, true), run(1, bars, true), run(3, bars, true), run(5, bars, true)]) };
    sp.plan = withRep(sp.plan, repCtxOf(sp, at(5)));
    return sp;
  });
}
// SPEC-TRACKS T2: library pieces of a period are Classical Repertoire, so the level is the Classical track's (in the
// Jazz track, the default, they do not count — on purpose, §3)
const write = (rows: Record<string, AxisRow> | undefined, pieces: RepPieceLike[], d: number) => mergeAxisRows(rows, axisSessionWrite({ course: 'keys', rows, pieces, deviceId: 'dev', now: new Date(at(d, 20)), day: at(d).slice(0, 10), track: 'classical' }).rows)!;
// SPEC-ETUDES §14: on the classical track the Repertoire row's level is min(Pieces, Études); these learners play pieces only,
// so the Pieces line is what they raise (the app's shelf reads it the same way: piecesRowOf)
const piecesLevel = (row: Parameters<typeof piecesRowOf>[0]) => piecesRowOf(row).level;
const levelOf = (rows: Record<string, AxisRow> | undefined, pieces: RepPieceLike[], d: number) => piecesLevel(repertoireArea('keys', sourcesFromRows({ rows, pieces, deviceId: 'dev', now: new Date(at(d, 20)), track: 'classical' }))!.row);

describe('teacher marks never reach the stored high-waters (§2.10, §7.2 "undo restores")', () => {
  it('Confirm level raises the shown level live; after the undo the level and the stored rank are the measured ones', () => {
    const pieces = learnedPieces();
    expect(pieces.length).toBe(3);
    let rows = write(undefined, pieces, 6);
    rows = write(rows, pieces, 7);
    const before = levelOf(rows, pieces, 7);
    const hwBefore = axisReaders(rows).rankHW('keys', 'repertoire');
    const tier = (before ?? 0) + 2;
    const marked = pieces.map((sp) => ({ ...sp, plan: { ...sp.plan, rep: { ...sp.plan.rep, teacher: { tier, reason: 'Played it at the lesson', by: 'T', at: at(8) } } } }));
    // a week of sessions with the marks in effect: every session end writes the store
    for (let d = 8; d < 15; d++) rows = write(rows, marked, d);
    expect(levelOf(rows, marked, 14)!).toBeGreaterThan(before ?? -1);
    // undone: the level and the stored high-waters are the measured evidence's again
    expect(levelOf(rows, pieces, 15)).toBe(before);
    expect(axisReaders(rows).rankHW('keys', 'repertoire')).toBe(hwBefore);
    expect(axisReaders(rows).passes('keys', 'repertoire').every((p) => p.src !== 'teacher' && p.tier <= Math.max(...pieces.map((sp) => sp.plan.rep?.tierHW ?? -1)))).toBe(true);
  });
});

describe('SPEC-MULTI-TRACK MT1: each track keeps its own Repertoire row and its own stored high-water (no higher-of rule)', () => {
  it('a classical piece practised by a jazz-first two-track learner raises the Classical track only', () => {
    const pieces = learnedPieces();
    const both = ['jazz', 'classical'] as const;
    const w = (rows: Record<string, AxisRow> | undefined, d: number, tracks?: readonly ('jazz' | 'classical')[]) =>
      mergeAxisRows(rows, axisSessionWrite({ course: 'keys', rows, pieces, deviceId: 'dev', now: new Date(at(d, 20)), day: at(d).slice(0, 10), track: 'jazz', ...(tracks ? { tracks } : {}) }).rows)!;
    const shown = (rows: Record<string, AxisRow> | undefined, d: number, track: 'jazz' | 'classical') =>
      piecesLevel(repertoireArea('keys', sourcesFromRows({ rows, pieces, deviceId: 'dev', now: new Date(at(d, 20)), track }))!.row);
    // the Jazz track alone does not count the library pieces (they are Classical Repertoire)
    let jazzOnly = w(undefined, 6);
    jazzOnly = w(jazzOnly, 7);
    expect(shown(jazzOnly, 7, 'jazz')).toBeNull();
    // the same learner with both tracks: the Classical track's row shows the level and its own section stores it
    let rows = w(undefined, 6, both);
    rows = w(rows, 7, both);
    const classical = piecesLevel(repertoireArea('keys', sourcesFromRows({ rows: undefined, pieces, deviceId: 'dev', now: new Date(at(7, 20)), track: 'classical' }))!.row);
    expect(classical).not.toBeNull();
    expect(shown(rows, 7, 'classical')).toBe(classical);
    // the store keeps the Repertoire row's own level, min(Pieces, Études) on the classical track (SPEC-ETUDES §14): this learner
    // has no études, so the row, and the section, hold no level while its Pieces line has one
    const rowLevel = repertoireArea('keys', sourcesFromRows({ rows, pieces, deviceId: 'dev', now: new Date(at(7, 20)), track: 'classical' }))!.row.level;
    expect(axisReaders(rows).trackHW!('keys', 'classical')?.shownHW?.repertoire).toBe(rowLevel ?? undefined);
    // the Jazz track's own row and section never take the Classical level
    expect(shown(rows, 7, 'jazz')).toBeNull();
    expect(axisReaders(rows).trackHW!('keys', 'jazz')?.shownHW?.repertoire).toBeUndefined();
    // old app versions read the course-wide high-water: the higher track's (SPEC-MULTI-TRACK §4.3)
    expect(axisReaders(rows).shownHW('keys', 'repertoire')).toBe(rowLevel);
  });
});

// ------------------------------------------------------------------------------------------------ 3. the returner

describe('§2.7 the returner: one clean cold run after a long gap makes a learned piece "kept" (found by the P8 sim)', () => {
  it('learned at a lower tempo, refresh after 6 months, one clean cold run at that tempo: kept (the best pair of runs moved to today), not "learned" again', () => {
    const it0 = libraryFor('piano').find((it) => labelOf(it).level === 1 && PIECE_FACTS[it.id])!;
    const bars = PIECE_FACTS[it0.id].b;
    const r = (d: number, u: number, cold: boolean): RepLog => ({ ...run(d, bars, cold), tempo: Math.round(100 * u), u });
    const sp: RepPieceLike = { id: `lib:${it0.id}`, libId: it0.id, instrument: 'piano', plan: planOf(bars, [r(0, 0.88, false), r(3, 0.93, true)]) };
    sp.plan = withRep(sp.plan, repCtxOf(sp, at(3)));
    expect(sp.plan.rep?.learned).toBeTruthy();
    expect(repStateOf(sp.plan, repCtxOf(sp, at(200))).state).toBe('refresh');
    // back after the gap: one clean cold run at the learned tempo (the run rule's best pair now ends today)
    sp.plan = { ...sp.plan, log: [...sp.plan.log, r(200, 0.89, true)] };
    sp.plan = withRep(sp.plan, repCtxOf(sp, at(200)));
    expect(repStateOf(sp.plan, repCtxOf(sp, at(200, 20))).state).toBe('kept');
  });
});

// ------------------------------------------------------------------------------------------------ 2. one read a session

const metrics = (bpm: number): TakeMetrics => ({ verdict: 'clean', bpm, nps: 4, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 5 }) as unknown as TakeMetrics;

/** One fresh k-read excerpt (level 7) a day for `days` days, read clean at the start tempo at 11:00; with `practice`, the
 *  same session holds four takes of a scales item around it (10:40–11:20). */
function dailyDose(days: number, practice: boolean): Record<string, ItemState> {
  const items: Record<string, ItemState> = {};
  const lv = familyById('k-read')!.levels[6];
  const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
  const other = { itemId: 'scales:maj:0:RL', family: 'scales', key: 0, takes: 0, takeLog: [] as { at: string; ms?: number }[] } as unknown as ItemState;
  for (let d = 0; d < days; d++) {
    const spec = lv.specs[d % lv.specs.length];
    const x = generate({ ...spec, key: keys[d % keys.length], option: (spec.option ?? 0) + 2 * (30_000 + d) });
    items[x.itemId] = applyTake(newItem(x), metrics(x.startBpm), x.startBpm, at(d), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(x, undefined), read: readFactsOf(x, 'piano') }).state;
    if (practice) for (const m of [-20, -10, 10, 20]) (other.takeLog as { at: string }[]).push({ at: at(d, 11, 30 + m) });
  }
  if (practice) items[other.itemId] = { ...other, takes: other.takeLog!.length };
  return items;
}

describe('one fresh read a session counts when the practice session qualifies (the daily sight dose)', () => {
  // (owner 2026-12-12: reading measured like scales — a pass is the item's frozen pass at its target, so the daily dose at
  // the start tempo is the "new music read" stat, never a pass; tests/readingLikeScales.test.ts)
  it('the same 10 daily reads: inside practice sessions they count as new music read; alone (tiny logins) they never do', () => {
    const inside = readingArea('keys', { items: dailyDose(10, true) })!;
    const alone = readingArea('keys', { items: dailyDose(10, false) })!;
    expect(inside.fresh?.days).toBe(10);
    expect(inside.persist?.passes.length).toBe(0);
    // RT1 kept: one read in a session with nothing else is not a qualifying session
    expect(alone.fresh?.days).toBe(0);
    expect(alone.persist?.passes.length).toBe(0);
  });

  it('sessionsIn: the practice around the area takes decides `ok`; sessions with no area take are left out', () => {
    const area = [{ at: at(0) }, { at: at(1) }];
    const ss = sessionsIn(area, [{ at: at(0, 10, 50) }, { at: at(0, 11, 10) }, { at: at(1, 18) }, { at: at(2) }, { at: at(2, 11, 5) }, { at: at(2, 11, 9) }]);
    expect(ss.map((s) => [s.n, s.ok])).toEqual([
      [1, true],
      [1, false],
    ]);
    // a stamp saying the practice session already held 3 takes qualifies it too (measureSession.ts sessionCounts)
    expect(sessionsIn([{ at: at(0) }], [{ at: at(0), r: 3 }])[0].ok).toBe(true);
  });
});
