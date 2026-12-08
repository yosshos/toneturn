// The practice clock and ledger on this device (AUDIT-5 §4 #1–#3): engine/practiceTime.ts measures, this keeps it.
//
// - The clock runs while a practice screen is open and visible, and pauses 60 s after the last input (taps, keys,
//   MIDI notes, notes heard by the microphone — the input bus in engine/inputCheck.ts).
// - What it measured is booked when a take, a lesson or a game run is recorded (ProgressStore calls the hooks below),
//   so the time lands on that item, key and quality class; time left on a screen without a take goes to the screen's
//   kind when the player leaves it.
// - Never lose progress: the ledger is written at every booking, and the time not yet booked every few seconds, so a
//   reload or a closed tab loses at most a few seconds.
// The ledger is local (localStorage). Result durations and notes ride on the lesson results (see sync.ts).

import { onInput } from '../engine/inputCheck';
import type { CourseId } from '../engine/courses';
import { ledgerKindOf, resultKind } from '../engine/resultKind';
import {
  addNote,
  bookItem,
  bookTime,
  clockInput,
  clockLap,
  clockTick,
  defaultQuality,
  drillTakeQuality,
  kindOfRoute,
  lessonQuality,
  markBooked,
  measuredMsOn,
  migrateLedger,
  newClock,
  removeNote,
  STREAK_MIN_MS,
  type BucketParts,
  type Clock,
  type PlateauTry,
  type PracticeKind,
  type PracticeLedger,
  type Quality,
} from '../engine/practiceTime';
import { isLog, logMinutes } from '../engine/practiceLog';
import { activityStore } from './activity';
import type { ItemState } from '../engine/drills/types';

const KEY = 'toneturn.practice.v1';
const PENDING_KEY = 'toneturn.practice.pending';
/** A segment left on a screen waits this long for a take recorded just after leaving it (a lesson's last answer). */
const TAIL_MS = 6000;

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ls = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};

let ledger: PracticeLedger | null = null;
let clock: Clock = newClock(Date.now());
let course: CourseId | '' = '';
let route: string | null = null;
/** The last screen's unbooked time, kept a few seconds for a take recorded right after leaving it. */
let tail: { kind: PracticeKind; course: CourseId | ''; ms: number; timer: ReturnType<typeof setTimeout> | null } | null = null;
/**
 * The running technique session's measured time (2026-11-29, owner: a 30-minute scale session synced as 3 s). Every take
 * books its own lap, so the session's result used to get only the lap since its LAST take. The takes' laps add up here
 * and the session's result (one whose XP was counted take by take) takes them as its duration. A run left without a
 * result (the tab closed) goes stale after RUN_STALE_MS, so it never lands on a later session.
 */
let run: { ms: number; last: number } = { ms: 0, last: 0 };
export const RUN_STALE_MS = 20 * 60_000;
/** The run's measured time on the device (2026-12-05, never lose progress): a run whose app was closed before its row
 *  was written is recovered at the next start (storage/openRun.ts), and its row takes this time as its duration. */
const RUN_KEY = 'toneturn.practice.run';
let runLoaded = false;
function loadRun() {
  if (runLoaded) return;
  runLoaded = true;
  try {
    const r = JSON.parse(ls()?.getItem(RUN_KEY) ?? 'null') as { ms?: unknown; last?: unknown } | null;
    if (r && typeof r.ms === 'number' && typeof r.last === 'number' && r.ms > 0 && run.ms === 0) run = { ms: r.ms, last: r.last };
  } catch {
    /* ignore */
  }
}
function saveRunMs() {
  try {
    if (run.ms > 0) ls()?.setItem(RUN_KEY, JSON.stringify(run));
    else ls()?.removeItem(RUN_KEY);
  } catch {
    /* ignore */
  }
}
const listeners = new Set<() => void>();
const dayListeners = new Set<(day: string) => void>();
let notifiedDay = '';

export function loadLedger(): PracticeLedger {
  if (ledger) return ledger;
  let raw: unknown = null;
  try {
    raw = JSON.parse(ls()?.getItem(KEY) ?? 'null');
  } catch {
    raw = null;
  }
  ledger = migrateLedger(raw, localDay(new Date()));
  return ledger;
}

function commit(next: PracticeLedger) {
  ledger = next;
  try {
    ls()?.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or private mode: the ledger lives for this run */
  }
  listeners.forEach((l) => l());
  const today = localDay(new Date());
  if (notifiedDay !== today && measuredMsOn(next, today) >= STREAK_MIN_MS) {
    notifiedDay = today;
    dayListeners.forEach((l) => l(today));
  }
}

/** Re-render on any change (the diary, the activity tiles). */
export function subscribePractice(cb: () => void): () => void {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}
/** Today reached the measured minutes that make it a practice day (the app marks the streak day). */
export function onMeasuredDay(cb: (day: string) => void): () => void {
  dayListeners.add(cb);
  return () => void dayListeners.delete(cb);
}

/**
 * The practice-activity record (storage/activity.ts, owner 2026-12-07): every measured second also grows the session
 * record of its screen's kind and course, handed over every few seconds (and on a screen change, a hide) so it reaches
 * the account's other devices while the session is still going. Independent of the ledger's bookings (no double count:
 * the ledger stays this device's detail, the record is the session).
 */
let act = { ms: 0, kind: null as PracticeKind | null, course: '' as CourseId | '' };
function noteActive(delta: number) {
  if (!(delta > 0) || !clock.kind) return;
  if (act.kind !== clock.kind || act.course !== course) flushActivity();
  act = { ms: act.ms + delta, kind: clock.kind, course };
}
function flushActivity(now = Date.now()) {
  if (act.ms > 0 && act.kind) activityStore.noteClock(act.kind, act.course || null, Math.round(act.ms), now);
  act = { ms: 0, kind: act.kind, course: act.course };
}
/** One clock tick, its measured time handed to the activity record. */
function tick(now: number, visible: boolean) {
  const before = clock.pending;
  clock = clockTick(clock, now, visible);
  noteActive(clock.pending - before);
}

/** Pending time (not yet booked) → storage, so a reload books it. */
function persistPending() {
  const ms = clock.pending + (tail?.ms ?? 0);
  const kind = clock.kind ?? tail?.kind ?? null;
  try {
    if (ms > 0 && kind) ls()?.setItem(PENDING_KEY, JSON.stringify({ kind, course: clock.kind ? course : (tail?.course ?? course), ms: Math.round(ms), day: localDay(new Date()) }));
    else ls()?.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

function bookDefault(kind: PracticeKind, c: CourseId | '', ms: number, day = localDay(new Date())) {
  if (ms <= 0) return;
  commit(bookTime(loadLedger(), day, { course: c, kind, q: defaultQuality(kind) }, ms));
}

function flushTail() {
  if (!tail) return;
  if (tail.timer) clearTimeout(tail.timer);
  const t = tail;
  tail = null;
  bookDefault(t.kind, t.course, t.ms);
  persistPending();
}

/** A screen's kind override (TV §4.2 step 6: every level-test screen sets the clock kind `test`). */
let kindOverride: PracticeKind | null = null;
/** The open screen and course (App calls this on every route / course change). `over` replaces the route's kind while
 *  it is set (a level test runs on the drills, lesson or vocal screen, and its time is never measured). */
export function setPracticeContext(nextRoute: string, nextCourse: CourseId | undefined | null, over: PracticeKind | null = null) {
  const kind = kindOfRoute(nextRoute) === null ? null : (over ?? kindOfRoute(nextRoute));
  if (nextRoute === route && (nextCourse ?? '') === course && over === kindOverride) return;
  flushActivity();
  // the same screen changing into or out of a level test: the time so far goes to the old kind
  if (nextRoute === route && over !== kindOverride && clock.kind && clock.pending > 0) {
    const [c, ms] = clockLap(clock);
    clock = c;
    bookDefault(clock.kind!, course, ms);
  }
  kindOverride = over;
  // Leaving a practice screen: its unbooked time waits a moment for a late take, then goes to the screen's kind.
  if (nextRoute !== route && clock.kind && clock.pending > 0) {
    flushTail();
    const [c, ms] = clockLap(clock);
    clock = c;
    tail = { kind: clock.kind!, course, ms, timer: setTimeout(flushTail, TAIL_MS) };
  }
  route = nextRoute;
  course = nextCourse ?? '';
  clock = { ...clock, kind };
  persistPending();
}

/** An input the window listeners can't see (a graded answer: picked by a sung or heard note, a MIDI chord read by
 *  the screen) keeps the practice clock running (2026-12-08: answers counted as idle time). */
export function notePracticeInput(now = Date.now()): void {
  clock = clockInput(clock, now);
}

/** What was measured since the last booking (and the last screen's tail, if a take claims it now). */
export function lapPractice(): { ms: number; kind: PracticeKind | null; course: CourseId | '' } {
  const [c, ms] = clockLap(clock);
  clock = c;
  let extra = 0;
  let kind = clock.kind;
  if (tail) {
    if (tail.timer) clearTimeout(tail.timer);
    extra = tail.ms;
    kind = kind ?? tail.kind;
    tail = null;
  }
  persistPending();
  return { ms: ms + extra, kind, course };
}

let installed = false;
/** Start the clock (once, from the app). Returns a stop function (tests). */
export function installPracticeClock(): () => void {
  if (installed || typeof window === 'undefined') return () => {};
  installed = true;
  loadLedger();
  // A reload or a closed tab: book the time measured before it.
  try {
    const p = JSON.parse(ls()?.getItem(PENDING_KEY) ?? 'null') as { kind: PracticeKind; course: CourseId | ''; ms: number; day: string } | null;
    if (p && p.ms > 0 && p.kind) bookDefault(p.kind, p.course ?? '', Math.min(p.ms, 4 * 3600_000), p.day);
    ls()?.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
  clock = { ...newClock(Date.now()), kind: clock.kind };
  const poke = () => (clock = clockInput(clock, Date.now()));
  const evs = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const;
  evs.forEach((e) => window.addEventListener(e, poke, { passive: true, capture: true }));
  const offInput = onInput(() => poke());
  let n = 0;
  const id = window.setInterval(() => {
    tick(Date.now(), typeof document === 'undefined' || document.visibilityState === 'visible');
    if (++n % 5 === 0) {
      persistPending();
      flushActivity();
    }
  }, 1000);
  const hide = () => {
    tick(Date.now(), true);
    persistPending();
    flushActivity();
  };
  const vis = () => {
    if (document.visibilityState === 'hidden') hide();
    // Coming back: the time away is not practice.
    else clock = { ...clock, lastTick: Date.now() };
  };
  document.addEventListener('visibilitychange', vis);
  window.addEventListener('pagehide', hide);
  return () => {
    installed = false;
    clearInterval(id);
    evs.forEach((e) => window.removeEventListener(e, poke, { capture: true }));
    offInput();
    document.removeEventListener('visibilitychange', vis);
    window.removeEventListener('pagehide', hide);
  };
}

// ------------------------------------------------------------------ hooks (ProgressStore)

const today = () => localDay(new Date());
function book(parts: Omit<BucketParts, 'course' | 'kind'> & { kind?: PracticeKind }, item?: { id: string; c: number; of?: number; n?: number; bpm?: number }): number {
  flushActivity();
  const lap = lapPractice();
  const kind = parts.kind ?? lap.kind ?? 'game';
  let l = loadLedger();
  const d = today();
  if (lap.ms > 0) l = bookTime(l, d, { course: lap.course, kind, skill: parts.skill, key: parts.key, q: parts.q }, lap.ms);
  if (item) l = bookItem(l, item.id, d, { c: item.c, of: item.of, n: item.n, bpm: item.bpm, ms: lap.ms });
  commit(l);
  return lap.ms;
}

/** A drill take (recordDrill): time and cleanness on the item, its family and key. */
export function bookDrillTake(state: ItemState, prev: ItemState | undefined, verdict: string | undefined, kind: 'technique' | 'test' = 'technique') {
  const clean = verdict === 'clean';
  const d = today();
  const last = state.history[state.history.length - 1];
  const bpm = clean && last && localDay(new Date(last.at)) === d ? last.bpm : undefined;
  const q: Quality = drillTakeQuality(state, clean, prev?.goalBpm ?? state.goalBpm);
  const ms = book({ kind, skill: state.family, key: state.key, q }, { id: `d:${state.itemId}`, c: clean ? 1 : 0, bpm });
  // a level-test take's lap is never a technique run's (A-PM-3 step 6): it stays out of the next row's duration
  if (kind === 'test') return;
  const now = Date.now();
  loadRun();
  run = { ms: (now - run.last > RUN_STALE_MS ? 0 : run.ms) + ms, last: now };
  saveRunMs();
}

/** The measured time of the technique run so far (its takes' laps), and a fresh start. */
function takeRun(): number {
  loadRun();
  const ms = Date.now() - run.last > RUN_STALE_MS ? 0 : run.ms;
  run = { ms: 0, last: 0 };
  saveRunMs();
  return ms;
}

/** A run recovered after the app closed (storage/openRun.ts): the time its takes measured, kept on the device, when its
 *  last lap is the run's own (within RUN_STALE_MS of its last take); never stale, since it was measured before closing. */
export function recoveredRunMs(lastTakeAt: number): number {
  loadRun();
  return run.ms > 0 && Math.abs(run.last - lastTakeAt) <= RUN_STALE_MS ? run.ms : 0;
}

type ResultLike = { sessionId: string; lessonId: string; firstTry: number; total: number; durationMs?: number; note?: string; course?: CourseId; items?: { skill: string }[]; xpCounted?: boolean };

/** A finished lesson / vocal session / practice-log entry. Returns the result with its measured duration.
 *  SPEC-TEACHER-VIEW §4.2 (N2): a `reward` row is never booked (no lap, no tail, the run untouched, no duration); every
 *  other row books under `ledgerKindOf(resultKind(r))`, so `minuteArea(ledger bucket) === resultKind(row)`. */
export function bookResult<R extends ResultLike>(r: R, masteredBefore: boolean): R {
  const kind = resultKind(r.sessionId, r.lessonId);
  if (kind === 'reward') return r.durationMs === undefined ? r : { ...r, durationMs: undefined };
  let l = loadLedger();
  if (l.booked.includes(r.sessionId)) return r;
  if (isLog(r.lessonId)) {
    // Off-app minutes (the practice log, the workout's off-app block). The piece coach's minutes were measured by
    // the clock on its own screen, so they are not booked twice.
    // owner 2026-12-01: a log may be dated yesterday; its minutes book on its own day
    const at = (r as { completedAt?: string }).completedAt;
    const logDay = at ? localDay(new Date(at)) : today();
    if (!r.sessionId.startsWith('piece-')) l = bookTime(l, logDay, { course: r.course ?? course, kind: 'offapp', skill: r.lessonId.slice(4), q: 'offapp' }, logMinutes(r) * 60000);
    if (r.note) l = addNote(l, { id: `r:${r.sessionId}`, at: new Date().toISOString(), day: today(), text: r.note, src: r.sessionId.startsWith('wk-') ? 'workout' : 'log', ...(r.course ? { course: r.course } : {}) });
    commit(markBooked(l, r.sessionId));
    return r;
  }
  if (r.xpCounted) {
    // A technique session (its takes were booked one by one): the duration is the run's takes plus the tail since the
    // last take, which is technique time too (not a lesson). No lesson item: the takes are on their own items.
    const tail = book({ kind: ledgerKindOf(kind, r.lessonId) ?? 'technique', q: 'edge' });
    // R3a: a repertoire row after a drill run carries the tail only (its takes were booked as technique already)
    const runMs = takeRun();
    const ms = kind === 'repertoire' ? tail : runMs + tail;
    commit(markBooked(loadLedger(), r.sessionId));
    return ms > 0 && !r.durationMs ? { ...r, durationMs: ms } : r;
  }
  const skills = new Map<string, number>();
  for (const it of r.items ?? []) skills.set(it.skill, (skills.get(it.skill) ?? 0) + 1);
  const skill = [...skills.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const ms = book({ kind: ledgerKindOf(kind, r.lessonId) ?? 'lesson', skill, q: lessonQuality(r, masteredBefore) }, { id: `l:${r.lessonId}`, c: r.firstTry, of: Math.max(1, r.total) });
  // a level test's lap is booked under `test` (never measured) and the row carries no duration (A-PM-3 step 5)
  if (kind === 'test') {
    commit(markBooked(loadLedger(), r.sessionId));
    return r;
  }
  commit(markBooked(loadLedger(), r.sessionId));
  return ms > 0 && !r.durationMs ? { ...r, durationMs: ms } : r;
}

/** A game run: time on the game; a run at a tier not yet cleared is edge work. */
export function bookGameRun(game: string, x: { right?: number; of?: number; pass?: boolean; edge?: boolean }) {
  const of = x.of && x.of > 0 ? x.of : 1;
  const c = x.right !== undefined ? x.right : x.pass ? 1 : 0;
  book({ kind: 'game', skill: game, q: x.edge ? 'edge' : 'run' }, { id: `g:${game}`, c: Math.min(c, of), of });
}

// ------------------------------------------------------------------ the journal

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
export function addJournalNote(text: string, opts: { next?: boolean; course?: CourseId | null; day?: string } = {}): PracticeLedger {
  const d = opts.day ?? today();
  commit(addNote(loadLedger(), { id: newId(), at: new Date().toISOString(), day: d, text, src: 'diary', ...(opts.next ? { next: true } : {}), ...(opts.course ? { course: opts.course } : {}) }));
  return loadLedger();
}
export function deleteJournalNote(id: string): PracticeLedger {
  commit(removeNote(loadLedger(), id));
  return loadLedger();
}
/** The player took a plateau suggestion (the next one rotates; a later gain shows as "broke through"). */
export function recordPlateauTry(t: Omit<PlateauTry, 'at'>) {
  const l = loadLedger();
  commit({ ...l, tries: [...(l.tries ?? []), { ...t, at: new Date().toISOString() }].slice(-100) });
}

/** Tests: reset the module state. */
export function _resetPractice(l?: PracticeLedger) {
  ledger = l ?? null;
  clock = newClock(Date.now());
  route = null;
  course = '';
  if (tail?.timer) clearTimeout(tail.timer);
  tail = null;
  notifiedDay = '';
  run = { ms: 0, last: 0 };
  runLoaded = false;
  saveRunMs();
  act = { ms: 0, kind: null, course: '' };
}
/** Tests: add measured time to the clock as if the player had been active. */
export function _addPending(ms: number, kind: PracticeKind = 'technique') {
  clock = { ...clock, kind, pending: clock.pending + ms };
  noteActive(ms);
}
/** Tests: hand the measured time to the activity record now (the app does it every few seconds). */
export const _flushActivity = (now?: number) => flushActivity(now);
