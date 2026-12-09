// AUDIT-UNIFY step 7 (docs/AUDIT-UNIFY-2026-12-06.md "Step 7: one take record"): ONE read model over every take store.
// Six stores keep takes, each in its own shape (drill items, game key cells, the voice's takes, Ear's rows, the pieces,
// My song). Nothing here writes or migrates: every adapter is pure over the store's loaded shape and returns TakeRecords;
// `allTakes` runs them all. The session of a take is derived on read (measureSession.ts sessionsOf), never stored.
// A new take store registers its adapter in TAKE_STORES (tests/takesRead.test.ts guards it). Pure.

import { normCourse, type CourseId } from '../courses';
import type { PracticeKind } from '../practiceTime';
import type { ItemState, Verdict } from '../drills/types';
import type { LessonResult, VocalProgress } from '../../storage/progress';
import type { StoredPiece } from '../../storage/pieceStore';
import type { SongMeta } from '../../storage/mySongs';
import type { PieceState } from '../piece/pieceMerge';
import { pieceSyncKey } from '../piece/pieceMerge';
import { VERDICT_PROFILES } from '../drills/analyze';
import { verdictOf as voiceVerdict } from '../voiceLevelTest';
import { vocalLevelByRef, familyOfRef } from '../voiceFamilies';
import { resultKind } from '../resultKind';
import { familyOwner } from '../registry/owner';
import { areaOf } from '../snapshot';
import { estimateLevel } from '../piece/pieceDifficulty';
import { pieceInstrument, type PieceInstrumentId } from '../piece/instrument';
import { COURSE_IDS, pieceInstOfCourse } from '../registry';
import { badgeRowCourse } from '../badgeRows';
import { sessionIds } from '../measureSession';

/** The store a take was read from (the audit's list, item 7). */
export type TakeSource = 'drillItems' | 'gameKeys' | 'vocal' | 'ear' | 'pieces' | 'mySong';

/** One take, whatever store kept it. `null` = the store did not keep that fact for this take. */
export interface TakeRecord {
  /** ISO time. */
  at: string;
  course: CourseId;
  /** The practice clock's kind (practiceTime.ts KINDS). */
  kind: PracticeKind;
  /** The course section (snapshot.ts areaOf: `keys:technique` …; Ear: `ear:<skill>`; pieces: `<course>:repertoire`). */
  area: string;
  itemId: string;
  /** A piece's chunk. */
  part?: string;
  /** Pitch class 0–11. */
  key: number | null;
  bpm: number | null;
  /** Notes a second: only when the item's notes per beat are known. */
  nps: number | null;
  /** The shared verdict (clean / almost / not); null: the store kept the take's time only. */
  verdict: Verdict | null;
  /** Share right 0..1. */
  accuracy: number | null;
  /** A timing score 0..1 (voice `m.timing`, My song's timing section). */
  timing: number | null;
  cold: boolean | null;
  /** The take's channel (page-sight, page-known, ear-fresh …). */
  channel: string | null;
  source: TakeSource;
  /** The item's or piece's target tempo (♩), when known. */
  target?: number;
  /** A piece's estimated level (0–8), when its score is on this device. */
  level?: number;
  /** A piece's notes per beat (its density). */
  npb?: number;
  /** Derived: the course's practice session (its first take's time; measureSession.ts). Set by allTakes. */
  session?: string;
  /** SPEC-REPERTOIRE-READING §3.3 (P5): a first-contact reading take's credited reading tier (a piece's first read). */
  R?: number;
}

const pc =(k: number) => ((Math.round(k) % 12) + 12) % 12;
const nz = (x: number | undefined | null): number | null => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : null);

// ------------------------------------------------------------------ drill items and game key cells (ItemState)

/** The item's notes per beat when known without building the drill: the ceiling's npb, else a `:pbN` id part. */
export function itemNpb(st: Pick<ItemState, 'itemId' | 'ceil'>): number | null {
  if (st.ceil?.npb && st.ceil.npb > 0) return st.ceil.npb;
  const m = /:pb(\d)(:|$)/.exec(st.itemId ?? '');
  return m ? Number(m[1]) : null;
}

/**
 * One item's takes. The item keeps no single take list with verdicts, so its record is rebuilt from what it keeps, by
 * take time: the pass log (clean, counted), the cold takes and the day's checks (clean or not), the clean-tempo history
 * (warm-up and lead-in points are no evidence and are left out), the first fresh take per channel, and the take log
 * (every take's time: a take known only there has no verdict and no tempo).
 */
function itemTakes(id: string, st: ItemState, source: 'drillItems' | 'gameKeys', kind: PracticeKind): TakeRecord[] {
  if (!st || typeof st !== 'object') return [];
  const itemId = st.itemId || id;
  const course = familyOwner({ family: String(st.family ?? '') }, { legacy: 'courseOfFamily' });
  const area = areaOf({ family: st.family, itemId });
  const npb = itemNpb({ itemId, ceil: st.ceil });
  const key = typeof st.key === 'number' ? pc(st.key) : null;
  const target = nz(st.targetBpm);
  const by = new Map<string, TakeRecord>();
  const put = (at: string | undefined, f: Partial<TakeRecord>) => {
    if (!at) return;
    const cur = by.get(at);
    if (cur) {
      // a fact one source kept and another did not fills in; a clean verdict is never taken back by a later source
      if (cur.verdict === null && f.verdict) cur.verdict = f.verdict;
      if (cur.bpm === null && f.bpm) (cur.bpm = f.bpm), (cur.nps = npb ? (f.bpm * npb) / 60 : null);
      if (cur.cold === null && f.cold !== undefined && f.cold !== null) cur.cold = f.cold;
      if (cur.channel === null && f.channel) cur.channel = f.channel;
      return;
    }
    const bpm = f.bpm ?? null;
    by.set(at, { at, course, kind, area, itemId, key, bpm, nps: bpm && npb ? (bpm * npb) / 60 : null, verdict: f.verdict ?? null, accuracy: null, timing: null, cold: f.cold ?? null, channel: f.channel ?? null, source, ...(target ? { target } : {}) });
  };
  for (const e of st.passLog ?? []) put(e.at, { verdict: 'clean', bpm: nz(e.bpm), cold: e.cold ? true : null });
  for (const e of st.cold ?? []) put(e.at, { verdict: e.clean ? 'clean' : 'not', bpm: nz(e.bpm), cold: true });
  for (const e of st.checks ?? []) put(e.at, { verdict: e.clean ? 'clean' : 'not', bpm: nz(e.bpm), cold: false });
  for (const h of st.history ?? []) if (!h.kind) put(h.at, { verdict: 'clean', bpm: nz(h.bpm) });
  for (const [ch, v] of Object.entries(st.channels ?? {})) if (v?.t0) put(v.t0, { verdict: v.c0 ? 'clean' : 'not', bpm: nz(v.b0), channel: ch });
  for (const e of st.takeLog ?? []) put(e.at, {});
  return [...by.values()];
}

/** `progress.drillItems`: the drill items (technique, reading, licks …). */
export function drillTakes(items: Record<string, ItemState> | undefined): TakeRecord[] {
  return Object.entries(items ?? {}).flatMap(([id, st]) => itemTakes(id, st, 'drillItems', 'technique'));
}

/** `progress.gameKeys`: the key-relative games' cells (only their clean takes keep a time and tempo; 100 = untimed). */
export function gameKeyTakes(cells: Record<string, ItemState> | undefined): TakeRecord[] {
  return Object.entries(cells ?? {}).flatMap(([id, st]) => itemTakes(id, st, 'gameKeys', 'game'));
}

// ------------------------------------------------------------------ voice

/** The voice's pass mark of a level (its level definition; 0.7 for the warm-up and unknown levels). */
const voicePass = (level: number): number => vocalLevelByRef(level)?.pass ?? 0.7;

/** `progress.vocal.takes` (the last 400): a score per take, judged against its level's pass mark. No tempo. */
export function vocalTakes(v: VocalProgress | undefined): TakeRecord[] {
  return (v?.takes ?? []).map((t) => ({
    at: t.at,
    course: 'voice' as CourseId,
    kind: 'vocal' as PracticeKind,
    area: `voice:${familyOfRef(t.level)?.id ?? 'level'}`,
    itemId: t.item,
    key: null,
    bpm: null,
    nps: null,
    verdict: voiceVerdict(t.score, voicePass(t.level)),
    accuracy: Number.isFinite(t.score) ? t.score : null,
    timing: typeof t.m?.timing === 'number' ? t.m.timing : null,
    cold: null,
    channel: null,
    source: 'vocal' as const,
  }));
}

// ------------------------------------------------------------------ Ear rounds and My song (the result rows)

/** A row item's verdict: right = clean, else not (an item has no "almost"). */
const itemVerdict = (correct: boolean): Verdict => (correct ? 'clean' : 'not');

function rowTakes(r: LessonResult, course: CourseId, kind: PracticeKind, source: TakeSource, areaOfItem: (skill: string) => string): TakeRecord[] {
  const base = { at: r.completedAt, course, kind, key: null, bpm: null, nps: null, cold: null, channel: null, source } as const;
  if (r.items?.length)
    return r.items.map((it) => ({
      ...base,
      area: areaOfItem(String(it.skill)),
      itemId: it.id,
      verdict: itemVerdict(!!it.correct),
      accuracy: typeof it.score === 'number' ? it.score : it.correct ? 1 : 0,
      timing: String(it.skill) === 'timing' && typeof it.score === 'number' ? it.score : null,
    }));
  if (!(r.total > 0)) return [];
  // a row without items (an older round): one record, its first-try share
  const share = r.firstTry / r.total;
  return [{ ...base, area: areaOfItem('round'), itemId: r.lessonId, verdict: share >= 1 ? 'clean' : share >= VERDICT_PROFILES.untimed.almost ? 'almost' : 'not', accuracy: share, timing: null }];
}

/** Ear: the history rows of kind `ear` (the last HISTORY_KEEP on the device), each in its row's course (badgeRows.ts
 *  badgeRowCourse: Ear, or voice for the sung path lessons). `ratingEvents` keep no time: the same items are on the
 *  rows, so they make no record. */
export function earTakes(history: readonly LessonResult[] | undefined): TakeRecord[] {
  return (history ?? []).flatMap((r) => {
    const kind = r ? resultKind(r.sessionId, r.lessonId) : null;
    const course = kind === 'ear' ? badgeRowCourse(r, kind) || normCourse(r.course) : null;
    return course ? rowTakes(r, course, 'ear', 'ear', (s) => `ear:${s}`) : [];
  });
}

/** Within this much of a row, a song's last score is that row's session (not a second record). */
const SONG_ROW_MS = 10 * 60_000;
const SONG_COURSE = /^my-song-([a-z]+)$/;

/** My song: its rows (`my-song-<course>`, a record per section measure), and the songs' own store (each course's last
 *  score on a song) where no row of that course is near it. */
export function mySongTakes(history: readonly LessonResult[] | undefined, songs: readonly SongMeta[] | undefined): TakeRecord[] {
  const out: TakeRecord[] = [];
  const rowAt = new Map<string, number[]>();
  for (const r of history ?? []) {
    const m = r && SONG_COURSE.exec(r.lessonId);
    if (!m) continue;
    const course = normCourse(m[1]);
    if (!course) continue;
    (rowAt.get(course) ?? rowAt.set(course, []).get(course)!).push(Date.parse(r.completedAt));
    out.push(...rowTakes(r, course, 'song', 'mySong', (s) => `${course}:mysong:${s}`));
  }
  for (const s of songs ?? [])
    for (const [c, v] of Object.entries(s.scores ?? {})) {
      const course = normCourse(c);
      if (!course || !v || !Number.isFinite(v.score)) continue;
      const t = Date.parse(v.at);
      if ((rowAt.get(course) ?? []).some((u) => Math.abs(u - t) < SONG_ROW_MS)) continue;
      out.push({ at: v.at, course, kind: 'song', area: `${course}:mysong`, itemId: s.id, key: null, bpm: null, nps: null, verdict: v.score >= 0.85 ? 'clean' : v.score >= 0.7 ? 'almost' : 'not', accuracy: v.score, timing: null, cold: null, channel: null, source: 'mySong' });
    }
  return out;
}

// ------------------------------------------------------------------ pieces

/** The course a piece instrument belongs to (the registry: the course whose main mode plays it). */
const PIECE_COURSE = new Map<PieceInstrumentId, CourseId>(COURSE_IDS.flatMap((c) => {
  const i = pieceInstOfCourse(c);
  return i ? [[i, c] as [PieceInstrumentId, CourseId]] : [];
}));
/** A stored piece's course (its instrument; absent = the default piece instrument). */
export const courseOfPiece = (instrument: PieceInstrumentId | undefined | null): CourseId => PIECE_COURSE.get(pieceInstrument(instrument).id)!;

/** The piece profile's verdict of a logged take: clean as logged; else "almost" at the piece profile's almost share. */
const pieceVerdict = (clean: boolean, acc: number): Verdict => (clean ? 'clean' : acc >= VERDICT_PROFILES.piece.almost ? 'almost' : 'not');
const LEVEL_KEPT = new WeakMap<object, number>();
/** A stored piece's estimated level (piece/pieceDifficulty.ts) at its target; kept per score object. */
export function pieceLevelOf(sp: Pick<StoredPiece, 'piece' | 'plan'> | PieceState): number | undefined {
  const piece = (sp as Partial<StoredPiece>).piece;
  if (!piece?.notes?.length || !(sp.plan?.target > 0)) return undefined;
  const kept = LEVEL_KEPT.get(piece);
  if (kept !== undefined) return kept;
  const lv = estimateLevel(piece, sp.plan.target);
  LEVEL_KEPT.set(piece, lv);
  return lv;
}

/** The pieces (the device's copy joined with the synced one; a copy synced without its score has no level). */
export function pieceTakes(pieces: readonly (StoredPiece | PieceState)[] | undefined): TakeRecord[] {
  const out: TakeRecord[] = [...pieceReadTakes(pieces)];
  for (const sp of pieces ?? []) {
    const plan = sp?.plan;
    if (!plan?.log?.length) continue;
    const course = courseOfPiece(sp.instrument);
    const itemId = pieceSyncKey(sp);
    const npb = plan.npb && plan.npb > 0 ? plan.npb : undefined;
    const level = pieceLevelOf(sp);
    for (const x of plan.log)
      out.push({
        at: x.at,
        course,
        kind: 'piece',
        area: `${course}:repertoire`,
        itemId,
        part: x.chunk,
        key: null,
        bpm: nz(x.tempo),
        nps: npb && x.tempo > 0 ? (x.tempo * npb) / 60 : null,
        verdict: pieceVerdict(!!x.clean, x.acc ?? 0),
        accuracy: Number.isFinite(x.acc) ? x.acc : null,
        timing: null,
        cold: typeof x.cold === 'boolean' ? x.cold : null,
        channel: x.fc ? 'page-sight' : 'page-known',
        source: 'pieces',
        target: plan.target,
        ...(level !== undefined ? { level } : {}),
        ...(npb ? { npb } : {}),
      });
  }
  return out;
}

/** SPEC-REPERTOIRE-READING §3.1 source 3 (P5): a piece's first reads (plan.reads), each a fresh page-sight take with its
 *  credited reading tier R; `part` = the bars (piece indexes, `from-to`). Untimed (wait mode): no tempo. */
export function pieceReadTakes(pieces: readonly Pick<StoredPiece, 'id' | 'libId' | 'instrument' | 'plan'>[] | undefined): TakeRecord[] {
  const out: TakeRecord[] = [];
  for (const sp of pieces ?? []) {
    const reads = sp?.plan?.reads;
    if (!reads?.length) continue;
    const course = courseOfPiece(sp.instrument);
    const itemId = pieceSyncKey(sp);
    for (const r of reads)
      out.push({ at: r.at, course, kind: 'piece', area: `${course}:reading`, itemId, part: `${r.from}-${r.to}`, key: null, bpm: null, nps: null, verdict: r.clean ? 'clean' : r.acc >= VERDICT_PROFILES.piece.almost ? 'almost' : 'not', accuracy: r.acc, timing: null, cold: null, channel: 'page-sight', source: 'pieces', R: r.R });
  }
  return out;
}

// ------------------------------------------------------------------ all stores

/** Every take store as loaded (storage/takeStores.ts loadTakeStores; a missing store reads as empty). */
export interface TakeStores {
  progress?: { drillItems?: Record<string, ItemState>; gameKeys?: Record<string, ItemState>; vocal?: VocalProgress; history?: LessonResult[] } | null;
  pieces?: readonly (StoredPiece | PieceState)[];
  songs?: readonly SongMeta[];
}

/**
 * The registry: one adapter per take store (the audit's list). A store that keeps takes and is not here is a split the
 * read model cannot see — tests/takesRead.test.ts fails on a Progress field or an IndexedDB store that is neither here
 * nor listed as holding no takes.
 */
export const TAKE_STORES: Record<TakeSource, { /** Where it is kept (Progress field, IndexedDB database). */ where: string; read: (s: TakeStores) => TakeRecord[] }> = {
  drillItems: { where: 'progress.drillItems', read: (s) => drillTakes(s.progress?.drillItems) },
  gameKeys: { where: 'progress.gameKeys', read: (s) => gameKeyTakes(s.progress?.gameKeys) },
  vocal: { where: 'progress.vocal', read: (s) => vocalTakes(s.progress?.vocal) },
  ear: { where: 'progress.history', read: (s) => earTakes(s.progress?.history) },
  pieces: { where: 'idb:toneturn-pieces', read: (s) => pieceTakes(s.pieces) },
  mySong: { where: 'idb:toneturn-mysongs', read: (s) => mySongTakes(s.progress?.history, s.songs) },
};

/** Every take of every store, oldest first, each with its course's practice session (measureSession.ts). */
export function allTakes(stores: TakeStores): TakeRecord[] {
  const xs = (Object.keys(TAKE_STORES) as TakeSource[]).flatMap((k) => TAKE_STORES[k].read(stores)).filter((t) => t.at && Number.isFinite(Date.parse(t.at)));
  xs.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const byCourse = new Map<string, TakeRecord[]>();
  for (const t of xs) (byCourse.get(t.course) ?? byCourse.set(t.course, []).get(t.course)!).push(t);
  for (const ts of byCourse.values()) {
    const ids = sessionIds(ts);
    ts.forEach((t, i) => (t.session = String(ids[i])));
  }
  return xs;
}
