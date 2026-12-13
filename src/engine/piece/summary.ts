// The piece coach's end-of-session summary (docs/SPEC-SESSION-SUMMARY.he.md): what moved in plain words — tempo on the
// same passage, new bars, how much of the piece is playable and at which tempo, accuracy first → last on repeated
// passages — the bars to work on next with what went wrong, the learning pace against the learner's own sessions on
// this piece, and the per-piece day streak (§9). Every number comes from the coach's own state; nothing is invented,
// zeros are never shown after real practice and microphone takes make no note claims. Pure.

import { barMastery, troubleBars, writtenMap, type PlanState } from './coach';
import { writtenBar } from './bps';
import { accuracyRise, activeInc, activeMinutes, closest, median, sparkOf, type CoreTake, type SparkPoint } from '../sessionSummary';

type Lang = 'en' | 'he';

/** One take as the session keeps it (StoredPiece.session.takes). */
export interface SummaryTake {
  /** The end of the take, ISO. */
  at: string;
  durMs: number;
  src: 'midi' | 'mic';
  kind: 'pre' | 'rep' | 'memory';
  chunk: string;
  from: number;
  to: number;
  /** 0 = untimed. */
  tempo: number;
  clean: boolean;
  /** null on the microphone. */
  acc: number | null;
  /** Piece bar index → wrong / missed notes (MIDI only). */
  wrongBars?: Record<number, number>;
  /** Bars (piece index) where an untimed pass stopped. */
  stopBars?: number[];
  issue?: 'stopped' | 'notes' | 'hands' | 'steady' | 'far' | null;
}

/** L-144 (owner 2026-12-06: "4 clean" when one take had a wrong note): a take counts clean only with no wrong or missed
 *  note on the staff — a pass the coach accepts with one pink note is a pass, not a clean take. */
export const cleanTake = (t: Pick<SummaryTake, 'clean' | 'wrongBars'>): boolean => t.clean && !Object.values(t.wrongBars ?? {}).some((n) => n > 0);

/** A wait pass left before its end (2026-12-13) as the session's take: never clean, its wrong notes by bar (the staff's
 *  pink marks: Piece.notes index → mark), the stops, the time it took. Pure. */
export function preLeftTake(p: { notes: readonly { bar: number }[] }, task: { chunk: string; from: number; to: number }, log: { acc: number; durMs: number; stopBars?: number[] }, marks: ReadonlyMap<number, string | undefined>): Omit<SummaryTake, 'at' | 'src'> {
  const wrongBars: Record<number, number> = {};
  for (const [i, mk] of marks) {
    if (mk !== 'wrong' && mk !== 'missed') continue;
    const b = p.notes[i]?.bar;
    if (b !== undefined) wrongBars[b] = (wrongBars[b] ?? 0) + 1;
  }
  return { durMs: Math.max(1, log.durMs), kind: 'pre', chunk: task.chunk, from: task.from, to: task.to, tempo: 0, clean: false, acc: log.acc, wrongBars, ...(log.stopBars?.length ? { stopBars: log.stopBars } : {}), issue: 'stopped' };
}

/** The coach's state when the session began (the "before" of every arrow). */
export interface SessionStart {
  mastery: number[];
  best: Record<string, number>;
  playable: number;
  /** SPEC-SESSION-FRAME §3.1: the written bars in an opened part at the start (learning → new); absent = derived. */
  opened?: number[];
  /** SPEC-SESSION-FRAME §4.4: the goals ENTRY showed (the coach's first task and its gate), answered on EXIT. */
  goals?: GoalSpec[];
}

/** One of a session's goals: bars from–to (piece indexes) clean (`bpm` null) or at ♩bpm. */
export interface GoalSpec {
  from: number;
  to: number;
  bpm: number | null;
}

/** The open session, kept in the stored piece after every take (a reload resumes it). */
export interface PieceSession {
  id: string;
  startedAt: string;
  /** Active practice so far (ms; breaks and pauses left out). */
  activeMs: number;
  start: SessionStart;
  takes: SummaryTake[];
}

/** A finished session, for the learner's own pace on this piece (the last 30 are kept). */
export interface SessionStat {
  day: string;
  minutes: number;
  takes: number;
  clean: number;
  newBars: number;
  playable: number;
  /** The session's id (owner 2026-12-07: the same session summed up on two devices is kept once). */
  sid?: string;
}

/** One local day on a piece (§9): active ms and clean takes. */
export interface DayCredit {
  ms: number;
  clean: number;
}

/** A reload within this long carries on with the same session (§8 Q1). */
export const RESUME_MS = 30 * 60_000;
export const SESSION_TAKES_CAP = 400;
export const SESSIONS_KEPT = 30;
export const DAYS_KEPT = 400;
/** §9.1 (owner Q7, 2026-12-05): a day counts with 5 active minutes or one clean take. */
export const DAY_MS = 5 * 60_000;

/** Bars with any clean tempo, as a share of the piece — in written bars when `written` (coach writtenMap) is given: a
 *  later pass of a bar is that bar, counted once. */
export const playableOf = (mastery: readonly number[], written?: readonly number[]): number => {
  const own = written && written.length === mastery.length ? mastery.filter((_, b) => written[b] === b) : mastery;
  return own.length ? own.filter((m) => m > 0).length / own.length : 0;
};

/** The snapshot a session starts from. */
export function sessionStartOf(plan: PlanState, bars: number, goals?: GoalSpec[]): SessionStart {
  const mastery = barMastery(plan, bars);
  const wm = writtenMap(plan, bars);
  const opened = new Set<number>();
  for (const c of plan.chunks) if ((c.kind === 'chunk' || c.kind === 'spot') && c.status !== 'locked') for (let b = c.from; b <= c.to && b < bars; b++) opened.add(wm[b]);
  return { mastery, best: Object.fromEntries(plan.chunks.map((c) => [c.id, c.best])), playable: playableOf(mastery, wm), opened: [...opened].sort((a, b) => a - b), ...(goals?.length ? { goals } : {}) };
}

/** The open session with one more take: its active time grows by the take's share (never a break or a pause). */
export function addTake(s: PieceSession | null | undefined, t: SummaryTake, start: () => SessionStart, pausedMs = 0): { session: PieceSession; inc: number } {
  const prev = s?.takes[s.takes.length - 1]?.at ?? null;
  const inc = activeInc(prev, t.at, t.durMs, pausedMs);
  const base: PieceSession = s ?? { id: `s-${Date.parse(t.at) || Date.now()}`, startedAt: t.at, activeMs: 0, start: start(), takes: [] };
  return { session: { ...base, activeMs: base.activeMs + inc, takes: [...base.takes, t].slice(-SESSION_TAKES_CAP) }, inc };
}

/** True while a reload may carry on with a stored session. */
export const resumable = (s: PieceSession | null | undefined, now: Date): boolean => {
  const last = s?.takes[s.takes.length - 1]?.at;
  return !!last && now.getTime() - Date.parse(last) <= RESUME_MS;
};

/** Credit a take to its local day (fixed at take time, never recomputed from ISO). Keeps the last DAYS_KEPT days. */
export function creditDay(days: Record<string, DayCredit> | undefined, day: string, ms: number, clean: boolean): Record<string, DayCredit> {
  const d = days?.[day] ?? { ms: 0, clean: 0 };
  const next = { ...(days ?? {}), [day]: { ms: d.ms + Math.max(0, ms), clean: d.clean + (clean ? 1 : 0) } };
  const keys = Object.keys(next).sort();
  if (keys.length > DAYS_KEPT) for (const k of keys.slice(0, keys.length - DAYS_KEPT)) delete next[k];
  return next;
}

/**
 * 2026-12-08 (the piece's minutes said 0 for a day of 17 active minutes): the piece's minutes per day follow its credited
 * days — the same active time every take adds (creditDay), in the shared session-minutes rule (activeMinutes) — so they
 * are right after every take, not only once the session is closed with Back, and never a stored 0. Pure.
 */
export function dayMinutes(prev: Record<string, number> | undefined, days: Record<string, DayCredit> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [d, m] of Object.entries(prev ?? {})) if (m > 0) out[d] = m;
  for (const [d, c] of Object.entries(days ?? {})) {
    const m = activeMinutes(c.ms, c.ms > 0 ? 1 : 0);
    if (m > (out[d] ?? 0)) out[d] = m;
  }
  return out;
}

const addDays = (day: string, n: number): string => {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
};
const counts = (days: Record<string, DayCredit> | undefined, day: string): boolean => {
  const d = days?.[day];
  return !!d && (d.ms >= DAY_MS || d.clean >= 1);
};
const runEnding = (days: Record<string, DayCredit> | undefined, day: string): number => {
  let n = 0;
  for (let d = day; counts(days, d); d = addDays(d, -1)) n++;
  return n;
};

export interface PieceStreak {
  /** Consecutive counted days ending today (or yesterday while today is not counted yet); 0 when the run lapsed. */
  run: number;
  /** Today counts. */
  counted: boolean;
  /** Today is day 1 after a gap that ended a run of 2 or more (the gentle "new run" line). */
  restart: boolean;
  /** The last counted day is today or yesterday. */
  alive: boolean;
}

/** §9.5 `pieceStreak`: no freezes, no grace days; the app streak is separate (and never counted twice). */
export function pieceStreak(days: Record<string, DayCredit> | undefined, today: string): PieceStreak {
  const counted = counts(days, today);
  const end = counted ? today : counts(days, addDays(today, -1)) ? addDays(today, -1) : null;
  const run = end ? runEnding(days, end) : 0;
  let restart = false;
  if (counted && run === 1) {
    const prev = Object.keys(days ?? {})
      .filter((d) => d < today && counts(days, d))
      .sort()
      .pop();
    restart = !!prev && runEnding(days, prev) >= 2;
  }
  return { run, counted, restart, alive: !!end };
}

/** The longest run ever on the piece (the badge's value). */
export function longestRun(days: Record<string, DayCredit> | undefined): number {
  let best = 0;
  for (const d of Object.keys(days ?? {})) if (counts(days, d) && !counts(days, addDays(d, -1))) best = Math.max(best, forward(days, d));
  return best;
}
const forward = (days: Record<string, DayCredit> | undefined, from: string): number => {
  let n = 0;
  for (let d = from; counts(days, d); d = addDays(d, 1)) n++;
  return n;
};

/** Monday of the day's week (the coach's nudge comes at most once a week per piece). */
export function weekOf(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return addDays(day, -((t.getUTCDay() + 6) % 7));
}

export interface WeakSpot {
  from: number;
  to: number;
  /** One bar (notes, stops) or a passage (time, or the microphone's "most takes"). */
  kind: 'bar' | 'time' | 'takes';
  wrong: number;
  stops: number;
  /** The bar also failed on another day (coach troubleBars). */
  again: boolean;
  /** The time issue the passage kept showing. */
  timing?: 'hands' | 'steady';
  /** Not-clean takes (microphone). */
  misses?: number;
}

export interface PieceSummaryData {
  done: boolean;
  takes: number;
  clean: number;
  minutes: number;
  /** Best accuracy when nothing was clean (MIDI only). */
  closest: number | null;
  /** The passage whose clean tempo rose most (start.best > 0), and its first clean tempo ever. */
  tempo: { chunk: string; from: number; to: number; a: number; b: number; first: number | null } | null;
  /** Bars that went from nothing to a clean tempo (piece indexes). */
  newBars: number[];
  playable: { before: number; after: number; minTempo: number };
  accuracy: { from: number; to: number; rose: boolean } | null;
  /** Passages clean in the untimed stages this session. */
  cleanPre: { from: number; to: number }[];
  /** What was played (the headline when nothing moved yet). */
  did: { probe: boolean; from: number; to: number; passages: number };
  pace: 'quick' | 'usual' | null;
  weak: WeakSpot[];
  spark: { kind: 'acc' | 'tempo'; pts: SparkPoint[] } | null;
  mastery: { before: number[]; after: number[] };
  allMic: boolean;
}

export interface SummaryInput {
  bars: number;
  start: SessionStart;
  end: PlanState;
  takes: readonly SummaryTake[];
  activeMs: number;
  /** Earlier finished sessions on this piece (for the pace line). */
  history?: readonly SessionStat[];
}

const core = (t: SummaryTake): CoreTake => ({ at: t.at, durMs: t.durMs, src: t.src, unit: `${t.from}-${t.to}`, tempo: t.tempo, clean: cleanTake(t), acc: t.src === 'mic' ? null : t.acc });

/** §2: the summary from the session's start, its end state and its takes. */
export function pieceSummary(x: SummaryInput): PieceSummaryData {
  const { end, takes, bars } = x;
  const cores = takes.map(core);
  const after = barMastery(end, bars);
  const before = x.start.mastery.length === bars ? x.start.mastery : new Array<number>(bars).fill(0);
  // tempo: the passage with the biggest rise of its clean tempo (a passage new today counts as new bars instead)
  let tempo: PieceSummaryData['tempo'] = null;
  const played = new Set(takes.filter((t) => t.kind === 'rep' && t.tempo > 0).map((t) => t.chunk));
  for (const c of end.chunks) {
    const a = x.start.best[c.id] ?? 0;
    if (!played.has(c.id) || a <= 0 || c.best - a < 1) continue;
    if (!tempo || c.best - a > tempo.b - tempo.a) {
      const first = end.log.find((l) => l.chunk === c.id && l.clean && l.tempo > 0)?.tempo ?? null;
      tempo = { chunk: c.id, from: c.from, to: c.to, a, b: c.best, first: first !== null && first < a ? first : null };
    }
  }
  // new bars are written bars (owner 2026-12-09): a later pass of a bar played before is not new — any copy before counts
  const wm = writtenMap(end, bars);
  const knew = new Set<number>();
  before.forEach((m, i) => {
    if (m > 0) knew.add(wm[i]);
  });
  const newBars = after.map((m, i) => (wm[i] === i && m > 0 && !knew.has(i) ? i : -1)).filter((i) => i >= 0);
  const playIdx = after.map((m, i) => (m > 0 ? i : -1)).filter((i) => i >= 0);
  const minTempo = playIdx.length ? Math.round(Math.min(...playIdx.map((i) => after[i])) * end.target) : 0;
  const rise = accuracyRise(cores);
  const accuracy = rise ? { from: rise.from, to: rise.to, rose: rise.to - rise.from >= 0.02 } : null;
  const cleanPre: { from: number; to: number }[] = [];
  for (const t of takes) if (t.kind === 'pre' && cleanTake(t) && !cleanPre.some((p) => p.from === t.from && p.to === t.to)) cleanPre.push({ from: t.from, to: t.to });
  const passages = new Set(takes.map((t) => `${t.from}-${t.to}`));
  const minutes = activeMinutes(x.activeMs, takes.length);
  // pace: new bars a minute against the median of earlier sessions on this piece (≥ 3 on ≥ 2 days); slow is never shown
  let pace: PieceSummaryData['pace'] = null;
  const hist = (x.history ?? []).filter((h) => h.minutes > 0);
  if (newBars.length >= 2 && hist.length >= 3 && new Set(hist.map((h) => h.day)).size >= 2 && minutes > 0) {
    const med = median(hist.map((h) => h.newBars / h.minutes)) ?? 0;
    const now = newBars.length / minutes;
    pace = med <= 0 || now >= 1.25 * med ? 'quick' : now >= 0.8 * med ? 'usual' : null;
  }
  return {
    done: end.done,
    takes: takes.length,
    clean: takes.filter(cleanTake).length,
    minutes,
    closest: closest(cores),
    tempo,
    newBars,
    playable: { before: x.start.playable, after: end.done ? 1 : playableOf(after, wm), minTempo: end.done ? end.target : minTempo },
    accuracy,
    cleanPre,
    did: { probe: takes.every((t) => t.kind === 'pre') && takes.length > 0, from: takes[0]?.from ?? 0, to: takes[0]?.to ?? 0, passages: passages.size },
    pace,
    weak: weakSpots(takes, end),
    spark: sparkOf(cores),
    mastery: { before, after },
    allMic: takes.length > 0 && takes.every((t) => t.src === 'mic'),
  };
}

/** §2.4: up to three places to work on — bars by wrong notes + 2 × stops (≥ 2; ≥ 1 when none is), then passages that
 *  failed on time. */
export function weakSpots(takes: readonly SummaryTake[], end: PlanState): WeakSpot[] {
  const again = new Set(troubleBars(end));
  const wrong = new Map<number, number>();
  const stops = new Map<number, number>();
  // a later pass of a written bar is that bar (its first copy's index)
  const wb = (b: number) => writtenBar(end.bps, b);
  for (const t of takes) {
    if (t.src === 'midi') for (const [b, n] of Object.entries(t.wrongBars ?? {})) wrong.set(wb(Number(b)), (wrong.get(wb(Number(b))) ?? 0) + n);
    for (const b of t.stopBars ?? []) stops.set(wb(b), (stops.get(wb(b)) ?? 0) + 1);
  }
  const all = [...new Set([...wrong.keys(), ...stops.keys()])].map((b) => ({ b, w: wrong.get(b) ?? 0, s: stops.get(b) ?? 0 }));
  // S-142 (owner 2026-12-06): a session with a single wrong note still names its bar (and offers "Practise these") when
  // no bar reached the bar of two
  const strong = all.filter((x) => x.w + 2 * x.s >= 2);
  const bars = (strong.length ? strong : all.filter((x) => x.w + 2 * x.s >= 1))
    .sort((a, b) => b.w + 2 * b.s - (a.w + 2 * a.s) || a.b - b.b)
    .map((x): WeakSpot => ({ from: x.b, to: x.b, kind: 'bar', wrong: x.w, stops: x.s, again: again.has(x.b) }));
  const out = bars.slice(0, 3);
  // passages that failed twice or more on time alone (all notes right): the time is the passage's, never one bar's
  const time = new Map<string, { from: number; to: number; hands: number; steady: number }>();
  for (const t of takes) {
    if (t.src !== 'midi' || (t.issue !== 'hands' && t.issue !== 'steady' && t.issue !== 'far')) continue;
    const k = `${t.from}-${t.to}`;
    const e = time.get(k) ?? { from: t.from, to: t.to, hands: 0, steady: 0 };
    if (t.issue === 'hands') e.hands++;
    else e.steady++;
    time.set(k, e);
  }
  for (const e of [...time.values()].filter((e) => e.hands + e.steady >= 2).sort((a, b) => b.hands + b.steady - (a.hands + a.steady) || a.from - b.from)) {
    if (out.length >= 3) break;
    out.push({ from: e.from, to: e.to, kind: 'time', wrong: 0, stops: 0, again: false, timing: e.hands > e.steady ? 'hands' : 'steady' });
  }
  // the microphone makes no note claims: the passages that needed the most takes that were not clean
  if (!out.length && takes.length && takes.every((t) => t.src === 'mic')) {
    const miss = new Map<string, { from: number; to: number; n: number }>();
    for (const t of takes) {
      if (t.clean) continue;
      const k = `${t.from}-${t.to}`;
      miss.set(k, { from: t.from, to: t.to, n: (miss.get(k)?.n ?? 0) + 1 });
    }
    const top = [...miss.values()].filter((m) => m.n >= 2).sort((a, b) => b.n - a.n || a.from - b.from)[0];
    if (top) out.push({ from: top.from, to: top.to, kind: 'takes', wrong: 0, stops: 0, again: false, misses: top.n });
  }
  return out;
}

/** The bars "Practise these" queues (coach troubleQueue): the bar spots, at most two. */
export const practiseBars = (w: readonly WeakSpot[]): number[] => w.filter((x) => x.kind === 'bar').slice(0, 2).map((x) => x.from);
/** Of those, the bars that go untimed first (review S3): a stop there, or no clean untimed pass over it this session. */
export const slowFirstBars = (w: readonly WeakSpot[], takes: readonly SummaryTake[]): number[] =>
  w
    .filter((x) => x.kind === 'bar')
    .slice(0, 2)
    .filter((x) => x.stops > 0 || !takes.some((t) => t.kind === 'pre' && t.clean && t.from <= x.from && x.from <= t.to))
    .map((x) => x.from);

// ---------------------------------------------------------------- words

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (v: number) => `${Math.round(v * 100)}%`;
type Bars = (from: number, to: number) => string;
/**
 * Hebrew: every tempo ("♩ = 77", "♩ 70+") and number range ("9–12") as a left-to-right isolate, so a right-to-left
 * sentence never reorders it ("77 = ♩", "12–9"); the summary card renders each isolate as <bdi dir="ltr">.
 */
export const ltrRuns = (s: string): string => s.replace(/\u2066[^\u2069]*\u2069|♩\s*=?\s*\d+\+?|\d+\s*[–-]\s*\d+/g, (m) => (m.startsWith('\u2066') ? m : `\u2066${m}\u2069`));

export type LineKey = 'done' | 'tempo' | 'newBars' | 'playable' | 'accuracy' | 'cleanPre' | 'pace' | 'did';
export interface SummaryLine {
  k: LineKey;
  text: string;
}
export interface SummaryWords {
  title: string;
  /** The headline (at most four lines; never a zero). */
  lines: SummaryLine[];
  /** One small line: minutes · takes · clean (or the closest take). */
  small: string;
  /** The §9 day-streak line, on its own line under the headline (the tiles leave room for it), or null. */
  streak: string | null;
  /** Weak spots, one line each. */
  weak: string[];
}

/** §2.8: progress words, warm and plain (no exclamation marks, no emoji). `streak`: the §9 line, when there is one. */
export function summaryWords(s: PieceSummaryData, lang: Lang, bars: Bars, o: { streak?: string | null; stale?: boolean } = {}): SummaryWords {
  const he = lang === 'he';
  const progress: SummaryLine[] = [];
  const add = (k: LineKey, text: string) => progress.push({ k, text });
  if (s.tempo) {
    const b = cap(bars(s.tempo.from, s.tempo.to));
    const since = s.tempo.first ? (he ? ` (התחלת ב־⁦♩ ${s.tempo.first}⁩)` : ` (you started at ♩ ${s.tempo.first})`) : '';
    add('tempo', he ? `${b}: \u2066♩ ${s.tempo.a}\u2069 ← \u2066♩ ${s.tempo.b}\u2069${since}` : `${b}: ♩ ${s.tempo.a} → ♩ ${s.tempo.b}${since}`);
  }
  if (s.newBars.length) add('newBars', he ? (s.newBars.length === 1 ? 'תיבה חדשה אחת' : `${s.newBars.length} תיבות חדשות`) : s.newBars.length === 1 ? '1 new bar' : `${s.newBars.length} new bars`);
  if (s.playable.after > 0 && s.playable.after > s.playable.before + 1e-9 && !s.done) add('playable', he ? `${pct(s.playable.after)} מהיצירה נקי, בקצב \u2066♩ = ${s.playable.minTempo}\u2069 ומעלה` : `${pct(s.playable.after)} of the piece clean, at ♩ = ${s.playable.minTempo} or faster`);
  if (!s.tempo && !s.newBars.length && s.cleanPre.length) {
    const ps = s.cleanPre.slice(0, 3).map((p) => bars(p.from, p.to)).join(', ');
    add('cleanPre', he ? `נקי, לאט: ${ps}` : `Clean, slowly: ${ps}`);
  }
  if (s.accuracy?.rose) add('accuracy', he ? `דיוק ${pct(s.accuracy.from)} ← ${pct(s.accuracy.to)} בקטעים שחזרת עליהם` : `Accuracy ${pct(s.accuracy.from)} → ${pct(s.accuracy.to)} on the passages you repeated`);
  if (s.pace) add('pace', s.pace === 'quick' ? (he ? 'מהר מהקצב הרגיל שלך ביצירה הזו' : 'Quicker than your usual pace on this piece') : he ? 'בקצב הרגיל שלך ביצירה הזו' : 'Your usual pace on this piece');
  const lines: SummaryLine[] = [];
  if (s.done) lines.push({ k: 'done', text: he ? 'היצירה נלמדה: כל היצירה, נקייה, בטמפו היעד' : 'Piece learned: the whole piece, clean, at the target tempo' });
  lines.push(...progress);
  // nothing moved yet (one take, the first read-through): what was actually played — never a zero
  if (!lines.length) {
    const b = bars(s.did.from, s.did.to);
    const text = s.did.probe && s.did.passages === 1 ? (he ? `קריאה ראשונה של ${b}` : `A first read-through of ${b}`) : s.did.passages === 1 ? (he ? (s.takes === 1 ? `טייק אחד על ${b}` : `${s.takes} טייקים על ${b}`) : s.takes === 1 ? `One take on ${b}` : `${s.takes} takes on ${b}`) : he ? `${s.takes} טייקים על ${s.did.passages} קטעים` : `${s.takes} takes on ${s.did.passages} passages`;
    lines.push({ k: 'did', text });
  }
  const small = smallLine(s, lang);
  const head = lines.slice(0, 4);
  const title = o.stale ? (he ? 'התרגול הקודם' : 'Your last session') : s.done ? (he ? 'היצירה נלמדה.' : 'Piece learned.') : progress.length >= 2 ? (he ? 'התקדמות יפה היום.' : 'A real step forward today.') : he ? 'סיכום התרגול' : 'Session summary';
  const iso = (t: string) => (he ? ltrRuns(t) : t);
  return { title, lines: head.map((l) => ({ ...l, text: iso(l.text) })), small, streak: o.streak ? iso(o.streak) : null, weak: s.weak.map((w) => iso(weakLine(w, lang, bars))) };
}

/** "18 min · 11 takes · 7 clean" — "closest: 93%" instead of "0 clean" (MIDI), nothing on the microphone. */
export function smallLine(s: PieceSummaryData, lang: Lang): string {
  const he = lang === 'he';
  const parts = [he ? `${s.minutes} דק׳` : `${s.minutes} min`, he ? (s.takes === 1 ? 'טייק אחד' : `${s.takes} טייקים`) : s.takes === 1 ? '1 take' : `${s.takes} takes`];
  if (s.clean > 0) parts.push(he ? (s.clean === 1 ? 'נקי אחד' : `${s.clean} נקיים`) : `${s.clean} clean`);
  else if (s.closest !== null) parts.push(he ? `הכי קרוב: ${pct(s.closest)}` : `closest: ${pct(s.closest)}`);
  return parts.join(' · ');
}

/** One weak spot: what actually happened there ("Bar 7: 4 wrong notes, one stop"). */
export function weakLine(w: WeakSpot, lang: Lang, bars: Bars): string {
  const he = lang === 'he';
  const b = cap(bars(w.from, w.to));
  if (w.kind === 'time') return w.timing === 'hands' ? (he ? `${b}: הידיים עוד לא בדיוק יחד` : `${b}: hands not quite together yet`) : he ? `${b}: הזמן עוד לא יציב` : `${b}: the beat is not steady yet`;
  if (w.kind === 'takes') return he ? `${b} דרשו הכי הרבה טייקים` : `${b} took the most takes`;
  const parts: string[] = [];
  if (w.wrong) parts.push(he ? (w.wrong === 1 ? 'צליל שגוי אחד' : `${w.wrong} צלילים שגויים`) : w.wrong === 1 ? '1 wrong note' : `${w.wrong} wrong notes`);
  if (w.stops) parts.push(he ? (w.stops === 1 ? 'עצירה אחת' : `${w.stops} עצירות`) : w.stops === 1 ? 'one stop' : `${w.stops} stops`);
  return `${b}: ${parts.join(', ')}${w.again ? (he ? ' (שוב היום)' : ' (again today)') : ''}`;
}

/** §9.2: "Day 5 in a row on the Minuet" from day 2; "Back to the Minuet: day 1 of a new run" after a gap; else null. */
export function streakLine(st: PieceStreak, title: string, lang: Lang): string | null {
  const he = lang === 'he';
  if (!st.counted) return null;
  if (st.run >= 2) return he ? `יום ${st.run} ברציפות על ${title}` : `Day ${st.run} in a row on ${title}`;
  if (st.restart) return he ? `חזרה אל ${title}: יום 1 של רצף חדש` : `Back to ${title}: day 1 of a new run`;
  return null;
}

/** §9.4: the coach's nudge while a run is being built (day 1 or 2), at most once a week per piece. */
export const NUDGE = {
  en: 'Tomorrow, even 10 minutes: a little every day beats one long session.',
  he: 'מחר, אפילו 10 דקות: קצת כל יום עדיף על סשן אחד ארוך.',
} as const;
export const wantsNudge = (st: PieceStreak, done: boolean, nudgedOn: string | undefined, today: string): boolean => !done && st.counted && st.run <= 2 && nudgedOn !== weekOf(today);

/** The session as a finished stat (for later pace lines). */
export const statOf = (s: PieceSummaryData, day: string): SessionStat => ({ day, minutes: s.minutes, takes: s.takes, clean: s.clean, newBars: s.newBars.length, playable: Math.round(s.playable.after * 1000) / 1000 });
export const pushStat = (xs: readonly SessionStat[] | undefined, st: SessionStat): SessionStat[] => [...(xs ?? []), st].slice(-SESSIONS_KEPT);
export { activeMinutes };
