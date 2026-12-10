// AUDIT-UNIFY step 7: the one take record. Each adapter on a realistic fixture of its store (made up, no user data), the
// registry sweep (every store on the audit's list has an adapter) and the source guards (a new Progress field or a new
// IndexedDB store must say whether it keeps takes).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ItemState } from '../src/engine/drills/types';
import type { LessonResult, VocalProgress } from '../src/storage/progress';
import { PROGRESS_FIELD_CLASS } from '../src/storage/progress';
import type { SongMeta } from '../src/storage/mySongs';
import type { StoredPiece } from '../src/storage/pieceStore';
import type { Piece } from '../src/engine/piece/score';
import { initPlan } from '../src/engine/piece/coach';
import { addGameKeyTakes } from '../src/engine/gameKeys';
import { VOICE_FAMILIES, vocalLevelByRef } from '../src/engine/voiceFamilies';
import { allTakes, drillTakes, earTakes, gameKeyTakes, mySongTakes, pieceTakes, TAKE_STORES, vocalTakes, type TakeSource } from '../src/engine/takes/read';
import { joinSyncedPieces, loadTakeStores } from '../src/storage/takeStores';
import { pieceState } from '../src/engine/piece/pieceMerge';

const H = 3_600_000;
const T0 = Date.parse('2026-12-01T08:00:00Z');
const at = (h: number) => new Date(T0 + h * H).toISOString();

/** A scale item practised over two sessions: warm-up, working takes, a cold take, a day's check, the take log. */
function scaleItem(): ItemState {
  return {
    itemId: 'scales:maj:2:RL:pb4',
    family: 'scales',
    key: 2,
    hands: 'RL',
    cleanBpm: 92,
    goalBpm: 96,
    streak: 1,
    fails: 0,
    ewma: { cv: 0.04, sd: 12, vsd: 8, hands: 10, acc: 0.98 },
    takes: 6,
    last: at(24.2),
    targetBpm: 100,
    history: [
      { at: at(0), bpm: 70, cv: 0.05, kind: 'warm' },
      { at: at(0.3), bpm: 88, cv: 0.05 },
      { at: at(24.2), bpm: 92, cv: 0.04 },
    ],
    passLog: [
      { at: at(0.3), bpm: 88 },
      { at: at(24.2), bpm: 92 },
    ],
    cold: [{ at: at(24), bpm: 90, clean: false, gap: 24 * H }],
    checks: [{ at: at(24.1), bpm: 90, clean: true }],
    channels: { 'page-sight': { n: 1, clean: 0, best: 0, t0: at(0.1), c0: false, b0: 80 } },
    takeLog: [{ at: at(0) }, { at: at(0.1) }, { at: at(0.2) }, { at: at(0.3) }, { at: at(24) }, { at: at(24.1) }, { at: at(24.2) }],
  };
}

describe('drill items', () => {
  const ts = drillTakes({ 'scales:maj:2:RL:pb4': scaleItem() });
  const by = new Map(ts.map((t) => [t.at, t]));
  it('every logged take is one record, by its time', () => {
    expect(ts).toHaveLength(7);
    expect(new Set(ts.map((t) => t.at)).size).toBe(7);
    expect(ts.every((t) => t.course === 'keys' && t.kind === 'technique' && t.source === 'drillItems' && t.key === 2 && t.target === 100)).toBe(true);
  });
  it('verdicts from the pass log, the cold takes and the checks; a take-log-only take keeps no verdict', () => {
    expect(by.get(at(0.3))).toMatchObject({ verdict: 'clean', bpm: 88 });
    expect(by.get(at(24))).toMatchObject({ verdict: 'not', bpm: 90, cold: true });
    expect(by.get(at(24.1))).toMatchObject({ verdict: 'clean', cold: false });
    expect(by.get(at(0.2))).toMatchObject({ verdict: null, bpm: null, nps: null });
  });
  it('a warm-up point is no evidence; the first fresh take carries its channel', () => {
    expect(by.get(at(0))!.verdict).toBeNull();
    expect(by.get(at(0.1))).toMatchObject({ channel: 'page-sight', verdict: 'not', bpm: 80 });
  });
  it('nps from the notes per beat when the id says it (:pb4)', () => {
    expect(by.get(at(24.2))!.nps).toBeCloseTo((92 * 4) / 60);
  });
});

describe('game key cells', () => {
  it('the clean takes of a run, untimed at 100', () => {
    const cells = addGameKeyTakes(undefined, 'rootsear', 'guitar', [{ key: 7, acc: 90 }, { key: 7, acc: 40 }], at(1));
    const more = addGameKeyTakes(cells, 'rootsear', 'guitar', [{ key: 7, acc: 85, bpm: 120 }], at(2));
    const ts = gameKeyTakes(more);
    // the store keeps only clean takes with a time; the miss in between is not a record
    expect(ts.map((t) => [t.at, t.verdict, t.bpm])).toEqual([
      [at(1), 'clean', 100],
      [at(2), 'clean', 120],
    ]);
    expect(ts[0]).toMatchObject({ course: 'guitar', kind: 'game', key: 7, source: 'gameKeys' });
  });
});

describe('voice', () => {
  const lv = VOICE_FAMILIES[0].refs[0];
  const pass = vocalLevelByRef(lv)!.pass;
  const v: VocalProgress = {
    best: {},
    passed: [],
    takes: [
      { at: at(1), item: 'hold-a3', level: lv, score: pass + 0.05, m: { timing: 0.9 } },
      { at: at(1.01), item: 'hold-a3', level: lv, score: pass - 0.1, m: {} },
      { at: at(1.02), item: 'hold-a3', level: lv, score: pass - 0.3, m: {} },
    ],
  };
  it('the level pass mark gives the verdict; the score is the accuracy; no tempo', () => {
    const ts = vocalTakes(v);
    expect(ts.map((t) => t.verdict)).toEqual(['clean', 'almost', 'not']);
    expect(ts[0]).toMatchObject({ course: 'voice', kind: 'vocal', timing: 0.9, bpm: null, source: 'vocal' });
    expect(ts[0].area.startsWith('voice:')).toBe(true);
  });
});

const row = (o: Partial<LessonResult>): LessonResult => ({ lessonId: 'intervals', lessonVersion: 1, sessionId: 's1', completedAt: at(3), firstTry: 2, total: 3, xp: 6, missed: [], ...o });

describe('Ear rounds', () => {
  it('only Ear rows, a record per item; technique and My song rows are other stores', () => {
    const ts = earTakes([
      row({ items: [{ id: 's1:q1', skill: 'intervals', difficulty: 900, correct: true, tag: 'iv' }, { id: 's1:q2', skill: 'intervals', difficulty: 950, correct: false, tag: 'iv', score: 0.4 }] }),
      row({ lessonId: 'technique', sessionId: 'tech-1' }),
      row({ lessonId: 'my-song-piano', sessionId: 'ms-1' }),
      row({ lessonId: 'cadences', sessionId: 's2', completedAt: at(4) }),
    ]);
    expect(ts).toHaveLength(3);
    expect(ts.slice(0, 2).map((t) => [t.itemId, t.verdict, t.accuracy, t.area])).toEqual([
      ['s1:q1', 'clean', 1, 'ear:intervals'],
      ['s1:q2', 'not', 0.4, 'ear:intervals'],
    ]);
    // a round without items: one record, its first-try share (2 of 3)
    expect(ts[2]).toMatchObject({ itemId: 'cadences', accuracy: 2 / 3, verdict: 'not', course: 'ear', kind: 'ear' });
  });
});

describe('My song', () => {
  it('the rows per section; a song score only when no row of its course is near', () => {
    const rows = [row({ lessonId: 'my-song-guitar', sessionId: 'ms-1', completedAt: at(5), items: [{ id: 'ms-1:s0:time', skill: 'timing', difficulty: 900, correct: true, tag: 'mysong:guitar:timing', score: 0.9 }] })];
    const songs: SongMeta[] = [
      { id: 'song-a', name: 'A', addedAt: at(0), duration: 120, size: 1e6, type: 'audio/webm', analysis: null, scores: { guitar: { score: 0.88, at: at(5.05) } } },
      { id: 'song-b', name: 'B', addedAt: at(0), duration: 90, size: 1e6, type: 'audio/webm', analysis: null, scores: { keys: { score: 0.72, at: at(9) } } },
    ];
    const ts = mySongTakes(rows, songs);
    expect(ts.map((t) => [t.itemId, t.course, t.verdict])).toEqual([
      ['ms-1:s0:time', 'guitar', 'clean'],
      ['song-b', 'keys', 'almost'],
    ]);
    expect(ts[0]).toMatchObject({ kind: 'song', timing: 0.9, source: 'mySong' });
  });
});

/** A 4/4 piece of `bars` bars in eighths. */
function piece(bars: number): Piece {
  const bs = Array.from({ length: bars }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4, sig: [4, 4] as [number, number], ...(i % 4 === 0 ? { boundary: true } : {}) }));
  const notes = bs.flatMap((b, i) => Array.from({ length: 8 }, (_, k) => ({ midi: 60 + (k % 5), start: b.start + k / 2, dur: 0.5, bar: i, hand: 'R' as const })));
  return { title: 'Etude', bars: bs, notes, fifths: 0, source: 'musicxml' };
}
function storedPiece(id: string, log: StoredPiece['plan']['log']): StoredPiece {
  const p = piece(8);
  const plan = { ...initPlan(p, { target: 100 }, '2026-12-01'), log };
  return { id, piece: p, plan, addedAt: at(0), minutes: {} };
}

describe('pieces', () => {
  const sp = storedPiece('p1', [
    { at: at(6), chunk: 'c0', tempo: 60, acc: 1, clean: true, cold: true, fc: true },
    { at: at(6.1), chunk: 'c0', tempo: 66, acc: 0.92, clean: false },
    { at: at(6.2), chunk: 'c1', tempo: 60, acc: 0.6, clean: false },
  ]);
  it('a record per logged take, the shared piece verdict, its density and level', () => {
    const ts = pieceTakes([sp]);
    expect(ts.map((t) => [t.part, t.bpm, t.verdict])).toEqual([
      ['c0', 60, 'clean'],
      ['c0', 66, 'almost'],
      ['c1', 60, 'not'],
    ]);
    expect(ts[0]).toMatchObject({ itemId: 'own:p1', course: 'keys', kind: 'piece', target: 100, npb: 2, cold: true, channel: 'page-sight', source: 'pieces' });
    expect(ts[0].nps).toBeCloseTo(2);
    expect(typeof ts[0].level).toBe('number');
  });
  it('the synced copy joins in (the sync rules); a piece known only from the server reads without a level', () => {
    const remote = pieceState(storedPiece('p1', [...sp.plan.log, { at: at(30), chunk: 'c0', tempo: 70, acc: 1, clean: true }]));
    remote.plan = { ...remote.plan, totalUps: 5 };
    const other = pieceState({ ...storedPiece('p2', [{ at: at(31), chunk: 'c0', tempo: 50, acc: 1, clean: true }]), libId: 'bach-minuet' });
    const joined = joinSyncedPieces([sp], { by: { u1: { shadow: { 'own:p1': remote, 'lib:bach-minuet': other } } } }, 'u1');
    const ts = pieceTakes(joined);
    expect(ts.filter((t) => t.itemId === 'own:p1').length).toBe(4);
    expect(ts.find((t) => t.itemId === 'lib:bach-minuet')!.level).toBeUndefined();
    // another account's copies never join, and no account = the device's own pieces
    expect(joinSyncedPieces([sp], { by: { u1: { shadow: { 'own:p1': remote } } } }, 'u2')).toEqual([sp]);
    expect(joinSyncedPieces([sp], { by: { u1: { shadow: { 'own:p1': remote } } } }, null)).toEqual([sp]);
  });
});

describe('all stores', () => {
  it('the loader gathers every store (a failing one reads empty); allTakes sorts and derives the sessions per course', async () => {
    const stores = await loadTakeStores({
      progress: async () => ({ drillItems: { a: scaleItem() }, history: [row({})] }),
      pieces: async () => [storedPiece('p1', [{ at: at(6), chunk: 'c0', tempo: 60, acc: 1, clean: true }])],
      pieceSync: async () => {
        throw new Error('no idb');
      },
      songs: async () => [],
    });
    const ts = allTakes(stores);
    expect(new Set(ts.map((t) => t.source))).toEqual(new Set(['drillItems', 'ear', 'pieces']));
    for (let i = 1; i < ts.length; i++) expect(Date.parse(ts[i].at)).toBeGreaterThanOrEqual(Date.parse(ts[i - 1].at));
    const piano = ts.filter((t) => t.course === 'keys');
    // piano: the first session (hours 0–0.3) and a piece take at hour 6 (> 2 h later) and the next day's: three sessions
    expect(new Set(piano.map((t) => t.session)).size).toBe(3);
    expect(piano[0].session).toBe(piano[0].at);
  });
});

// ------------------------------------------------------------------ the sweep and the guards

/** The audit's list (docs/AUDIT-UNIFY-2026-12-06.md, "Course-level engines" item 7). */
const AUDIT_STORES: TakeSource[] = ['drillItems', 'gameKeys', 'vocal', 'ear', 'pieces', 'mySong'];

/** Progress fields that hold no take record of their own (aggregates, caches, derived or time-less data). */
const NOT_TAKES: Record<string, string> = {
  version: 'meta', xp: 'total', granted: 'xp ledger', applied: 'idempotency ids', lessons: 'per-lesson best', streak: 'derived', review: 'review queue',
  games: 'best scores', ratingEvents: 'no time; the same items are on the history rows', snapshots: 'weekly ratings', puzzles: 'weekly medal',
  daily: 'daily result', stats: 'aggregates', placementUnlocks: 'unlocks', tfBest: 'best', ghosts: 'a replay of one best run', statsDays: 'aggregates',
  statsHours: 'aggregates', peaks: 'aggregates', counts: 'aggregates', records: 'personal records', awards: 'awards', ranks: 'ranks', badges: 'badges',
  badgeFacts: 'badge facts', resultDays: 'per-day sums', resultAreas: 'per-area sums', firstRow: 'first row per course', finePitch: 'pitch level per skill',
  ratingBase: 'rating memo', bests: 'bests', pitchMemory: 'one daily probe (day, cents), no item take', gameTiers: 'tier state',
  gameXpDays: 'xp per day', lastTierClear: 'last clear', tierRuns: 'a game run per tier (pass/fail), not an item take: a later adapter',
  sessions: 'practice session records', sessionTotals: 'totals', paidBonuses: 'bonuses', takeCounts: 'counts', weekGains: 'aggregates',
  momentumWeeks: 'aggregates', raiseAskedOn: 'prompt', sessionEnd: 'open session id', openTakeXp: 'xp', axisRows: 'rank rows (derived records)',
  testsDone: 'flags', testsAt: 'flags', lastTestXpAt: 'flags', earPlaced: 'placement result', ownAnswered: 'answers', quickPassed: 'flags', pquickCount: 'counts',
};
/** IndexedDB stores (the files that open them) that hold no take store of their own. */
const NOT_TAKE_DBS: Record<string, string> = {
  'src/storage/kv.ts': 'the generic KV (its users are listed one by one)',
  'src/storage/analysis.ts': 'the player model (folded metrics)',
  'src/storage/confusion.ts': 'answer confusion counts',
  'src/storage/fingerEvidence.ts': 'fingering evidence per cell',
  'src/storage/profile.ts': 'the profile settings',
  'src/storage/snapshots.ts': 'weekly snapshots',
  'src/storage/takeTraces.ts': 'a device-only calibration log of drill takes already in drillItems (shadow mode, 90 days)',
  'src/storage/takes.ts': 'audio of one vocal take a week (the take itself is in progress.vocal)',
  'src/storage/recordings.ts': 'audio recordings',
  'src/storage/capture.ts': 'audio capture',
  'src/speech/kokoro/cache.ts': 'speech audio cache',
  'src/ui/keyIndexStore.ts': 'a derived key index cache',
  'src/storage/myScores.ts': 'imported scores and their original files (the takes on them are in pieceStore)',
};
const TAKE_DB_FILES: Record<string, TakeSource> = { 'src/storage/pieceStore.ts': 'pieces', 'src/storage/mySongs.ts': 'mySong' };

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p.replace(/\\/g, '/')] : [];
  });
}

describe('the registry', () => {
  it('every store on the audit list has an adapter, and every adapter is on the list', () => {
    expect(Object.keys(TAKE_STORES).sort()).toEqual([...AUDIT_STORES].sort());
    for (const k of AUDIT_STORES) expect(typeof TAKE_STORES[k].read).toBe('function');
  });
  it('every Progress field is a registered take store or says why it holds none (a new take store must register)', () => {
    const registered = new Set(Object.values(TAKE_STORES).map((s) => s.where).filter((w) => w.startsWith('progress.')).map((w) => w.slice('progress.'.length)));
    const unclassified = Object.keys(PROGRESS_FIELD_CLASS).filter((f) => !registered.has(f) && !(f in NOT_TAKES));
    expect(unclassified).toEqual([]);
    for (const f of registered) expect(f in PROGRESS_FIELD_CLASS).toBe(true);
  });
  it('every file that opens an IndexedDB store is a registered take store or says why it holds none', () => {
    const openers = files('src').filter((f) => /indexedDB\.open\(|indexedKV\(\s*'/.test(readFileSync(f, 'utf8')));
    const unclassified = openers.filter((f) => !(f in NOT_TAKE_DBS) && !(f in TAKE_DB_FILES));
    expect(unclassified).toEqual([]);
    for (const [f, src] of Object.entries(TAKE_DB_FILES)) {
      expect(openers).toContain(f);
      expect(TAKE_STORES[src].where.startsWith('idb:')).toBe(true);
    }
  });
});
