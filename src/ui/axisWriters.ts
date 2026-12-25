// The store side of PM phase E0 (docs/SPEC-PROGRESS-MODEL.md v12.18 §3.2a, §3.3, §2.8): Ear trials from lessons, the
// Ear round records, the per-course axis store and the level-up log, and the registration that hands them to the
// progress screens (`registerProgressStores`). The rules are pure (engine/earWriters.ts, engine/axisWrite.ts); this
// file only reads the device id, calls the store and keeps the per-device seed marker.
//
//   • `axisDeviceId()`: a random per-device id (Ear rounds resume on the device that started them; trial ids).
//   • `registerFromProgress(p)`: the four store interfaces over `p.axisRows`, registered for the screens (synchronous,
//     so the render that follows reads them).
//   • `writeEarTrials(s, sessionId)`: the trials of a lesson session (idempotent).
//   • `writeAxisSession(course)`: one course's session-end write (high-waters, passes, course level, level-ups, their XP).
//     A write whose course had a whole history arrive at once (a new device's first sync) is silent: the per-device
//     marker keeps the take count of the last write, and a rise of more than SILENT_JUMP takes since then (or no marker
//     yet) seeds without level-ups.
//   • `useAxisSessionWriter(...)`: the write once progress is loaded and on a course switch (the silent seed, or a
//     catch-up after a session that ended without its end screen). Sessions themselves write at their end: SessionEnd
//     (the daily session) and the Ear round screen. `setAxisProgressListener` hands App the progress after a write.

import { useEffect, useRef } from 'react';
import { axisReaders } from '../storage/axisRows';
import { subUpRow } from '../storage/axisRows';
import { writeTake } from '../engine/takes/write';
import type { LevelUp } from '../engine/progressModel';
import { addBlockRoundTake, blockEntry, openBlockRound, type BlockItem, type BlockTakeIn, type ImprovLogEntry } from '../engine/improvEvidence';
import { earTrialsOfSession } from '../engine/earWriters';
import { axisSessionWrite, silentByTakes, type AxisWriteResult } from '../engine/axisWrite';
import { localDay } from '../storage/progress';
import type { Progress } from '../storage/progress';
import type { SessionState } from '../engine/session';
import type { CourseId } from '../engine/courses';
import { progressStores, registerProgressStores } from './courseProgress';
import { startPieceStores } from './pieceProgress';
import { improvMode } from '../engine/workout2';
import { store } from './services';
import { ensureVoiceLegacy } from './voiceLegacy';
import { singsIn } from '../engine/registry/owner';

const DEVICE_KEY = 'tt.axisDevice';
let DEVICE: string | null = null;

/** A random id for this device (never the account): Ear rounds are device-bound (§3.3 v11 B2). */
export function axisDeviceId(): string {
  if (DEVICE) return DEVICE;
  let id: string | null = null;
  try {
    id = localStorage.getItem(DEVICE_KEY);
  } catch {
    /* private window */
  }
  if (!id || !/^[a-z0-9]{8,24}$/.test(id)) {
    id = Array.from({ length: 12 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
    try {
      localStorage.setItem(DEVICE_KEY, id);
    } catch {
      /* kept for this run */
    }
  }
  DEVICE = id;
  return id;
}

let LAST_ROWS: unknown = Symbol('none');
/** Register the progress screens' stores over `p.axisRows` (no-op when the rows did not change). */
export function registerFromProgress(p: Pick<Progress, 'axisRows'>): void {
  if (p.axisRows === LAST_ROWS) return;
  LAST_ROWS = p.axisRows;
  const r = axisReaders(p.axisRows);
  registerProgressStores({ axis: r, earTrials: r, earRounds: r, levelUps: r, improv: r, deviceId: axisDeviceId() });
  startPieceStores();
}

/** §3.2a: the Ear trials of a lesson session so far (after each answer, and at the end). */
export async function writeEarTrials(s: Pick<SessionState, 'lesson' | 'records'>, sessionId: string): Promise<Progress | null> {
  const trials = earTrialsOfSession(s, { sessionId, deviceId: axisDeviceId(), now: Date.now() });
  if (!trials.length) return null;
  return (await writeTake(store, { kind: 'ear-trials', trials })).progress;
}

// ---------------------------------------------------------------------------------------------------------------------
// SPEC-SKILLS-FIX §3.3: the studio's block takes and the announced improvisation round

/** One studio take: a block take appends its `improvLog` entry; a check-mode take also joins its round record. Null =
 *  not a block take (XP and rating only, as before). Reads the stored rows fresh, so two quick takes both count. */
export async function writeBlockTake(t: BlockTakeIn, now = Date.now()): Promise<{ progress: Progress; entry: ImprovLogEntry } | null> {
  // SPEC-CROSS-MODULE-CREDIT §2.3: the improvisation studio's take end
  const len = t.bpm > 0 ? (t.bars * 4 * 60000) / t.bpm : 0;
  void import('./dayCreditStore').then((m) => m.recordTake({ course: t.course, module: 'improv', sitting: m.sittingOf('improv', t.course), mode: improvMode(t.course) === 'grooves' ? 'grooves' : 'improv', activeMs: len, soundingMs: len }, now)).catch(() => {});
  const p = await store.loadProgress();
  const r = axisReaders(p.axisRows);
  const entry = blockEntry(t, r.improvLog(t.course), now);
  if (!entry) return null;
  const rec = t.rid ? r.roundRecords(t.course, 'improv').find((x) => x.id === t.rid) : undefined;
  const { progress } = await writeTake(store, { kind: 'improv', course: t.course, entry, ...(rec ? { round: addBlockRoundTake(rec, entry) } : {}) });
  return { progress, entry };
}

/** §3.4 the announced round: its record is written when the check starts (the brief is the announcement). */
export async function openImprovRound(course: CourseId, t: number, items: readonly BlockItem[], now = Date.now()): Promise<{ progress: Progress; rid: string }> {
  const rec = openBlockRound(course, t, items, axisDeviceId(), now);
  const { progress } = await writeTake(store, { kind: 'improv-round', course, round: rec });
  return { progress, rid: rec.id };
}

// ---------------------------------------------------------------------------------------------------------------------
// The session-end write

let LISTENER: ((p: Progress) => void) | null = null;
/** App's progress setter: every write that changed something hands it the new progress. */
export function setAxisProgressListener(fn: ((p: Progress) => void) | null): void {
  LISTENER = fn;
}

const SEED_KEY = 'tt.axisSeed';
const takesOf = (p: Pick<Progress, 'drillItems'>): number => Object.values(p.drillItems ?? {}).reduce((s, x) => s + (x?.takes ?? 0), 0);
function seedMarks(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(SEED_KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}
function setSeedMark(course: string, takes: number): void {
  try {
    localStorage.setItem(SEED_KEY, JSON.stringify({ ...seedMarks(), [course]: takes }));
  } catch {
    /* private window: the next write seeds again (silent), never a false moment */
  }
}


/** §2.8a the records a session's end may show of a course: its areas' and its course's, and its sub-areas'. */
export const sessionUpsOf = (p: Pick<Progress, 'axisRows'>, course: CourseId): LevelUp[] => {
  const r = axisReaders(p.axisRows);
  return [...r.levelUps(course), ...(r.subUps?.(course) ?? [])];
};
/** §2.8a these sub-area moments were shown: kept with the record, so no other device shows them again. */
export async function markSubUpsShown(records: readonly LevelUp[]): Promise<void> {
  const by = new Map<CourseId, LevelUp[]>();
  for (const r of records) if (r.sub && !r.shown) by.set(r.course, [...(by.get(r.course) ?? []), { ...r, shown: true }]);
  if (!by.size) return;
  const next = await store.recordAxisRows(Object.assign({}, ...[...by].map(([c, ups]) => subUpRow(c, ups))));
  registerFromProgress(next);
  LISTENER?.(next);
}

/**
 * One course's session-end write. Returns the new level-ups (the caller shows the moment where it has one: the round
 * screen; SessionEnd reads the log itself) and the progress after the write.
 */
export async function writeAxisSession(course: CourseId, opts: { improvGated?: boolean; silent?: boolean } = {}): Promise<{ progress: Progress; result: AxisWriteResult; changed: boolean }> {
  // SPEC-VOICE-2 §6 item 3: the one-time legacy records are in before the voice course's first write (its silent seed)
  if (singsIn(course)) await ensureVoiceLegacy();
  const p = await store.loadProgress();
  const now = new Date();
  const takes = takesOf(p);
  const silent = opts.silent || (course !== 'ear' && silentByTakes(seedMarks()[course], takes));
  const result = axisSessionWrite({ course, rows: p.axisRows, items: p.drillItems, vocalPassed: p.vocal?.passed, vocalTakes: p.vocal?.takes, improvGated: opts.improvGated, blockRoute: progressStores().blockRoute, deviceId: axisDeviceId(), now, day: localDay(now), silent, pieces: progressStores().pieces ?? null, track: progressStores().track, tracks: progressStores().tracks });
  if (course !== 'ear') setSeedMark(course, takes);
  let next = p;
  if (Object.keys(result.rows).length) next = await store.recordAxisRows(result.rows);
  for (const x of result.xp) next = await store.recordBonusXp(x.key, x.xp, now);
  const changed = JSON.stringify(next.axisRows ?? null) !== JSON.stringify(p.axisRows ?? null) || next.xp !== p.xp;
  registerProgressStores({ areaLeft: { ...progressStores().areaLeft, ...Object.fromEntries(Object.entries(result.left).map(([a, l]) => [`${course}:${a}`, l])) } });
  registerFromProgress(next);
  if (changed) LISTENER?.(next);
  return { progress: next, result, changed };
}

/**
 * Runs `writeAxisSession` for the active course (and Ear) once progress is loaded (`ready`, never from the empty boot
 * state) and when the course changes. `onProgress` gets the progress after a write that changed something.
 */
export function useAxisSessionWriter(course: CourseId | undefined, ready: boolean, improvGated: boolean, onProgress: (p: Progress) => void): void {
  const busy = useRef(false);
  useEffect(() => setAxisProgressListener(onProgress), [onProgress]);
  useEffect(() => {
    if (!ready || !course) return;
    const id = window.setTimeout(() => {
      if (busy.current) return;
      busy.current = true;
      void (async () => {
        try {
          const courses: CourseId[] = course === 'ear' ? ['ear'] : [course, 'ear'];
          let last: Progress | null = null;
          for (const c of courses) {
            const { progress: p, changed } = await writeAxisSession(c, { improvGated: c === course ? improvGated : undefined });
            if (changed) last = p;
          }
          if (last) onProgress(last);
        } catch {
          /* never blocks practice: the next change writes again */
        } finally {
          busy.current = false;
        }
      })();
    }, 1500);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, course, improvGated]);
}
