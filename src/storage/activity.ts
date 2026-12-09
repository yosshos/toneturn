// The practice-activity records on this device and their outbox (engine/activity.ts has the record and its merge).
//
// - The practice clock (storage/practice.ts) hands every measured second here with its screen's kind and course: a
//   generic session (Ear, games, voice, Improvise, songs, the level test) grows by it, and a pause longer than
//   SESSION_GAP_MS, another kind or another course opens the next one.
// - Technique runs and the piece coach own their sessions (`bind`, `noteSession`): the record's id is their row's session
//   id, so the row written when the session ends is the same session, never a second one.
// - Every change marks the record dirty; cloud/activitySync.ts sends the dirty records within seconds (and when the page
//   hides) and brings the other devices' records in.
// Kept in localStorage (small: the last KEEP records). Off (`live` false) until the app turns it on, so a test that
// records results never fills it by accident.

import { normCourse, type CourseId } from '../engine/courses';
import { clockSession, grew, mergeRecord, mergeRecords, newRecord, recordKind, validRecord, ACTIVITY_MAX_MS, ACTIVITY_ROWS_MAX, SESSION_GAP_MS, type ActivityRecord } from '../engine/activity';
import type { PracticeKind } from '../engine/practiceTime';
import { clockSubject, noteSubject } from './sessionSubjects';

export const ACTIVITY_KEY = 'toneturn.activity.v1';
/** Records kept on the device (the newest; the server keeps them all). */
export const KEEP = 300;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
interface Saved {
  v: 1;
  records: ActivityRecord[];
  /** id → change counter of records not yet confirmed by the server. */
  dirty: Record<string, number>;
  /** The generic session the clock is growing. */
  open: { id: string; kind: PracticeKind; course: CourseId | null } | null;
  /** Pull cursors per scope (epoch | account): the server's last updated_at and id seen. */
  pulled: Record<string, { at: string; id: string }>;
}
const empty = (): Saved => ({ v: 1, records: [], dirty: {}, open: null, pulled: {} });

const defaultStore = (): Store | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};

export class ActivityStore {
  /** The app turns recording on (the clock, the screens and the row links do nothing before). */
  live = false;
  /** Bumped on every change the screens show (a React external-store snapshot). */
  version = 0;
  private s: Saved | null = null;
  private seq = 0;
  private listeners = new Set<() => void>();
  private dirtyListeners = new Set<() => void>();
  /** The technique run the clock's technique time belongs to (App binds it at each take). */
  private bound: { id: string; lessonId: string; course: CourseId | null } | null = null;
  /** Technique time measured before the run's first take bound it (the first take itself). */
  private unboundTech = { ms: 0, at: 0 };

  constructor(private store: () => Store | null = defaultStore) {}

  private load(): Saved {
    if (this.s) return this.s;
    let raw: Partial<Saved> | null = null;
    try {
      raw = JSON.parse(this.store()?.getItem(ACTIVITY_KEY) ?? 'null') as Partial<Saved> | null;
    } catch {
      raw = null;
    }
    const s = empty();
    if (raw && raw.v === 1) {
      s.records = (raw.records ?? []).filter(validRecord);
      s.dirty = raw.dirty && typeof raw.dirty === 'object' ? raw.dirty : {};
      s.open = raw.open ?? null;
      s.pulled = raw.pulled && typeof raw.pulled === 'object' ? raw.pulled : {};
    }
    this.s = s;
    return s;
  }
  private save(changed: boolean, dirty: boolean) {
    const s = this.load();
    if (s.records.length > KEEP) {
      const keep = new Set(Object.keys(s.dirty));
      const sorted = [...s.records].sort((a, b) => b.lastAt.localeCompare(a.lastAt));
      s.records = sorted.filter((r, i) => i < KEEP || keep.has(r.id));
    }
    try {
      this.store()?.setItem(ACTIVITY_KEY, JSON.stringify(s));
    } catch {
      /* storage full or private mode: the records live for this run */
    }
    if (changed) {
      this.version++;
      this.listeners.forEach((l) => l());
    }
    if (dirty) this.dirtyListeners.forEach((l) => l());
  }

  /** Every record on the device (newest last). */
  records(): ActivityRecord[] {
    return this.load().records;
  }
  get(id: string): ActivityRecord | undefined {
    return this.load().records.find((r) => r.id === id);
  }
  /** Re-render on a change (the Progress screens). */
  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => void this.listeners.delete(cb);
  }
  /** A record changed and waits for upload (the outbox's trigger). */
  onDirty(cb: () => void): () => void {
    this.dirtyListeners.add(cb);
    return () => void this.dirtyListeners.delete(cb);
  }

  /** Join a copy of a record in; `dirty`: it goes up (a local change), else it came from the server. */
  private put(r: ActivityRecord, dirty: boolean): boolean {
    const s = this.load();
    const i = s.records.findIndex((x) => x.id === r.id);
    const prev = i >= 0 ? s.records[i] : undefined;
    if (prev && !grew(prev, r)) return false;
    const next = prev ? mergeRecord(prev, r) : r;
    if (i >= 0) s.records[i] = next;
    else s.records.push(next);
    if (dirty) s.dirty[r.id] = Date.now() * 1000 + (++this.seq % 1000);
    return true;
  }

  /**
   * A screen-owned session's state now (the piece coach after every take; a technique run's take): joined into its
   * record, never shrinking it, and sent within seconds.
   */
  noteSession(r: Omit<ActivityRecord, 'startedAt' | 'lastAt'> & { startedAt: string | number; lastAt: string | number }): void {
    if (!this.live) return;
    const rec: ActivityRecord = {
      ...r,
      course: normCourse(r.course),
      startedAt: typeof r.startedAt === 'number' ? new Date(r.startedAt).toISOString() : r.startedAt,
      lastAt: typeof r.lastAt === 'number' ? new Date(r.lastAt).toISOString() : r.lastAt,
      durationMs: Math.min(ACTIVITY_MAX_MS, Math.max(0, Math.round(r.durationMs))),
    };
    if (this.put(rec, true)) this.save(true, true);
  }

  /** The technique run the clock's technique time goes to (its row's session id). Null: no run. */
  bind(run: { id: string; lessonId: string; course: CourseId | null | undefined } | null, now = Date.now()): void {
    if (!this.live) return;
    if (!run) {
      this.bound = null;
      return;
    }
    if (this.bound?.id === run.id) return;
    this.bound = { id: run.id, lessonId: run.lessonId, course: normCourse(run.course) };
    const pre = now - this.unboundTech.at <= SESSION_GAP_MS ? this.unboundTech.ms : 0;
    this.unboundTech = { ms: 0, at: 0 };
    const have = this.get(run.id);
    if (!have || pre > 0) {
      const r = have ?? newRecord(run.id, run.lessonId, this.bound.course, now - pre);
      this.put({ ...r, durationMs: r.durationMs + pre }, true);
      this.save(true, true);
    }
  }
  /** A counted take of the bound technique run. */
  noteTake(clean: boolean, now = Date.now()): void {
    if (!this.live || !this.bound) return;
    const r = this.get(this.bound.id) ?? newRecord(this.bound.id, this.bound.lessonId, this.bound.course, now);
    this.put({ ...r, takes: r.takes + 1, clean: r.clean + (clean ? 1 : 0), lastAt: new Date(Math.max(now, Date.parse(r.lastAt))).toISOString() }, true);
    this.save(true, true);
  }

  /**
   * Measured practice time from the clock: `ms` on a screen of `kind` in `course`, ending `now`. Technique time goes to
   * the bound run; the piece coach measures its own sessions; a generic kind grows the open session (or opens one).
   */
  noteClock(kind: PracticeKind | null, course: string | null | undefined, ms: number, now = Date.now()): void {
    if (!this.live || !kind || !(ms > 0)) return;
    const c = normCourse(course);
    if (kind === 'piece' || kind === 'tool' || kind === 'offapp') return;
    const s = this.load();
    // a drills run on a song, chart or transcription screen (labelled technique, timed as its screen's kind) is the run
    const toRun = kind === 'technique' || (!!this.bound && (kind === 'song' || kind === 'chart' || kind === 'ear'));
    if (toRun) {
      if (!this.bound) {
        this.unboundTech = { ms: (now - this.unboundTech.at <= SESSION_GAP_MS ? this.unboundTech.ms : 0) + ms, at: now };
        return;
      }
      const r = this.get(this.bound.id) ?? newRecord(this.bound.id, this.bound.lessonId, this.bound.course, now - ms);
      this.put({ ...r, durationMs: r.durationMs + ms, lastAt: new Date(Math.max(now, Date.parse(r.lastAt))).toISOString() }, true);
      this.save(true, true);
      return;
    }
    let open = s.open ? this.get(s.open.id) : undefined;
    if (!open || !s.open || s.open.kind !== kind || s.open.course !== c || now - Date.parse(open.lastAt) - ms > SESSION_GAP_MS || open.final) {
      const sess = clockSession(kind, c, now - ms);
      if (!sess) return;
      open = newRecord(sess.id, sess.lessonId, c, now - ms);
      s.open = { id: sess.id, kind, course: c };
    }
    this.put({ ...open, durationMs: open.durationMs + ms, lastAt: new Date(Math.max(now, Date.parse(open.lastAt))).toISOString() }, true);
    // what the session practised (a game's name), for Session history
    noteSubject(open.id, clockSubject());
    this.save(true, true);
  }

  /**
   * A row was written (ProgressStore.recordCompletion). Its own record (same id: a technique run, the piece coach) is
   * finalised; otherwise a generic session of the same kind and course whose time span holds the row lists it, so the
   * two count once. A row with no session (a practice log, a row from a screen the clock does not time) gets a record
   * of its own (its id), so every kind has one.
   */
  linkRow(row: { sessionId: string; lessonId: string; completedAt: string; durationMs?: number; total?: number; firstTry?: number; course?: CourseId }): void {
    if (!this.live) return;
    const kind = recordKind({ id: row.sessionId, lessonId: row.lessonId });
    if (kind === 'reward') return;
    const s = this.load();
    const own = this.get(row.sessionId);
    if (own) {
      this.put({ ...own, final: true }, true);
      if (this.bound?.id === row.sessionId) this.bound = null;
      this.save(true, true);
      return;
    }
    const t = Date.parse(row.completedAt);
    const course = normCourse(row.course);
    const host = [...s.records]
      .reverse()
      .find((r) => !r.final && r.id !== row.sessionId && recordKind(r) === kind && (r.course === course || !course) && Date.parse(r.startedAt) - 60_000 <= t && t <= Date.parse(r.lastAt) + SESSION_GAP_MS && (r.rows?.length ?? 0) < ACTIVITY_ROWS_MAX);
    if (host) {
      this.put({ ...host, rows: [...(host.rows ?? []), row.sessionId] }, true);
      this.save(true, true);
      return;
    }
    if (row.sessionId.length < 4 || row.sessionId.length > 64) return;
    const total = Math.max(0, row.total ?? 0);
    this.put({ ...newRecord(row.sessionId, row.lessonId, course, t - (row.durationMs ?? 0)), lastAt: new Date(t).toISOString(), durationMs: Math.min(ACTIVITY_MAX_MS, Math.max(0, row.durationMs ?? 0)), takes: total, clean: Math.min(total, Math.max(0, row.firstTry ?? 0)), final: true }, true);
    this.save(true, true);
  }

  // ---------------------------------------------------------------- the outbox (cloud/activitySync.ts)

  /** The records waiting for upload, with their change marks (cleared only if unchanged since). */
  dirty(): { records: ActivityRecord[]; marks: Record<string, number> } {
    const s = this.load();
    const marks = { ...s.dirty };
    return { records: s.records.filter((r) => marks[r.id] !== undefined), marks };
  }
  /** The server holds these copies (or refused them for good): they leave the outbox unless changed since. */
  settle(marks: Record<string, number>): void {
    const s = this.load();
    let any = false;
    for (const [id, m] of Object.entries(marks)) {
      if (s.dirty[id] === m) {
        delete s.dirty[id];
        any = true;
      }
    }
    // a record that left the device's list (KEEP) has nothing left to send
    for (const id of Object.keys(s.dirty)) if (!s.records.some((r) => r.id === id)) delete s.dirty[id];
    if (any) this.save(false, false);
  }
  /** Records from the server (another device's sessions, or this device's own back): joined, never sent again. */
  mergePulled(rows: readonly ActivityRecord[]): number {
    let n = 0;
    for (const r of rows) if (validRecord(r) && this.put(r, false)) n++;
    if (n) this.save(true, false);
    return n;
  }
  pulledAt(scope: string): { at: string; id: string } | null {
    return this.load().pulled[scope] ?? null;
  }
  setPulledAt(scope: string, at: string, id: string): void {
    const s = this.load();
    s.pulled[scope] = { at, id };
    this.save(false, false);
  }
  /** Tests / a fresh start: forget everything. */
  reset(): void {
    this.s = empty();
    this.version++;
    this.bound = null;
    this.unboundTech = { ms: 0, at: 0 };
    try {
      this.store()?.removeItem(ACTIVITY_KEY);
    } catch {
      /* ignore */
    }
  }
  /** All records joined with another list (tests). */
  static join(a: readonly ActivityRecord[], b: readonly ActivityRecord[]): ActivityRecord[] {
    return mergeRecords(a, b);
  }
}

/** The app's store (localStorage). */
export const activityStore = new ActivityStore();
/** Every record this device knows (its own and the ones pulled from the account's other devices). */
export const activityRecords = (): ActivityRecord[] => activityStore.records();
