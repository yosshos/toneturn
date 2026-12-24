// SPEC-SESSION-FRAME §3 (owner-approved 2026-12-11): ONE entry / exit frame for every take-based practice session. The
// module-neutral model — units on a map, readiness per session, today's result in at most three segments — and the pure
// helpers every adapter (piece.ts now; drills, licks, Encore, voice later) and the one UI (src/ui/session/) share.
// Readiness is the share of the material at its target tempo (§2.1): best-ever per unit, so the line never falls, capped
// at 99 % until the material is done (promotion-not-full-bars). Words never show a zero after real practice (§2.3, A4).
// Pure.

import { reachedAt, tempoShare } from '../drills/itemStatus';
import { isCold } from '../measureSession';
import { localDayOf } from '../localDay';
import { oneCount } from '../plural';
import { countNoun } from '../plural';
import type { ExerciseSig } from '../drills/exerciseSig';

export type Lang = 'en' | 'he';
export interface Bi {
  en: string;
  he: string;
}

/** §4.1: not opened · opened with nothing clean timed · clean below the target · at the target. */
export type UnitState = 'none' | 'learning' | 'clean' | 'target';

/** A step of the plan: its name, and its exercise in glyphs (drills/exerciseSig.ts). */
export interface PlanStep extends Bi {
  sig?: ExerciseSig;
}

export interface FrameUnit {
  /** Piece: the written bar index; drills: the item id. */
  id: string;
  /** Grid modules: the row key (exercise, lick, phrase) and the column key (hands, key, rung). */
  row?: string;
  col?: string;
  /** Piece: the printed bar number (the map's titles and gutter). */
  label?: string;
  /** The best clean timed tempo on record (♩; 0 = none). */
  best: number;
  /** ♩ (piece: plan.target; drills: the item's level target). */
  target: number;
  state: UnitState;
  /** EXIT: moved this session (`new` / `up`) or slower today (`down`, §4.2); ENTRY: `focus` = today's plan. */
  today?: 'up' | 'new' | 'down' | 'focus';
}

/** One session on the chart: its number (1-based, true even when the earliest sessions dropped off the log), its first
 *  take's time, the readiness at its end and its active minutes (0 = not known: never shown as "0 min"). */
export interface FrameSession {
  i: number;
  at: string;
  ready: number;
  minutes: number;
}

export interface FrameToday {
  /** Units that went none / learning → clean. */
  newUnits: number;
  /** The biggest best-tempo rise on one span (`label` when the scope has several spans). */
  tempo: { label: Bi | null; from: number; to: number } | null;
  /** Units → target. */
  reached: number;
  /** A clean challenge take this session (a missed one is never named). */
  chal: { bpm: number } | null;
  /** `closest`: the best accuracy when nothing was clean (MIDI only; null on the microphone). */
  effort: { minutes: number; takes: number; clean: number; closest: number | null };
  /** The stall line (§6) when nothing above moved: what the session did change, never a zero. */
  fallback: Bi | null;
  slower: { label: Bi; bpm: number; best: number } | null;
  /** The material was learned in this session (the done headline). */
  done?: boolean;
  /** The first session on the material: its new units' slowest clean tempo ("First 4 bars clean · at ♩52"). */
  first?: { bpm: number; /** Clean at several tempi: `bpm` is the fastest ("up to ♩98", played run 2026-12-23: "at ♩50" after a climb to 98). */ upTo?: true } | null;
  /** A module without a tempo target (workout, lesson, game): its own headline segments (at most 3), in place of §6. */
  head?: Bi[];
  /** …and its own small line, in place of the effort line. */
  small?: Bi | null;
  /** SOLO v0.6 §10.6 item 11: the sub-areas a clean LH component also credited this session ("also counts for Bass"),
   *  the effort line's last segment; absent = none. */
  also?: Bi | null;
}

/** The session graph (owner 2026-12-20, docs/mockups/session-graph.html): one take (a question, in a lesson) as the
 *  "This session" strips draw it — its result, its tempo (♩; 0 = untimed; absent = the module has no tempo) and, for a
 *  piece, the bars opened so far. */
export type TakeRes = 'clean' | 'almost' | 'miss';
export interface FrameTake {
  res: TakeRes;
  tempo?: number;
  bars?: number;
}
export interface FrameTakes {
  /** The x axis: takes, or a lesson's questions. */
  axis: 'take' | 'question';
  list: FrameTake[];
}

/** One number of a module without a tempo target (score, accuracy, minutes this week): the facts card's cells. */
export interface FrameFact {
  id: string;
  label: Bi;
  /** The number as shown ("12 / 30", "94%", "♩120"): an LTR isolate. */
  value: string;
  /** A small line under the number ("▲ 12 on last week"). */
  note?: Bi;
}

/** One of today's 1–2 goals (§4.4 item 5): ENTRY `todo`; EXIT met / partly met, with the reached value. */
export interface FrameGoal {
  text: Bi;
  state: 'todo' | 'part' | 'met';
  value?: Bi;
}

export interface Frame {
  module: 'piece' | 'key' | 'topic' | 'lick' | 'encore' | 'voice' | 'workout' | 'lesson' | 'game';
  mode: 'entry' | 'exit';
  title: Bi;
  /** The chart title: "Whole piece at ♩112", "A major at level target". */
  scope: Bi;
  /** One tempo when every unit shares it (pieces), else null ("level target"). */
  target: number | null;
  /** Grid: row / column keys with their words (absent: the key itself); `ltr` = the columns read left to right in both
   *  languages (By topic's keys, in the circle of fifths), else the grid follows the page (By key's hands). */
  layout: { kind: 'bars'; per: number } | { kind: 'grid'; rows: string[]; cols: string[]; rowLabels?: Bi[]; colLabels?: Bi[]; ltr?: boolean } | { kind: 'none' };
  /** `none` layout (no tempo target, no unit ladder): the module's numbers in one facts card where the chart sits. */
  facts?: FrameFact[];
  /** The lead's kicker instead of "Today's result" (a game: "Result"). */
  kicker?: Bi;
  units: FrameUnit[];
  /** Past sessions, oldest first (EXIT includes today), the last 30 at most (numbers continue). */
  sessions: FrameSession[];
  /** All sessions and minutes with this material (the footer), past the 30 drawn. */
  totals: { sessions: number; minutes: number };
  /** The number of this session ("Session 5"). */
  session: number;
  /** `begun`: how many of `toLearn` were played already (a grid's words: in progress, never "not started"). */
  left: { toLearn: number; belowTarget: number; begun?: number } | null;
  /** ENTRY: the plan (the lead's main line) and its brief (the small line). */
  plan: {
    text: Bi;
    brief: Bi;
    /** Owner Q5 2026-12-14: the plan's steps as a short numbered list under the main line (names only, one per line;
     *  the closer, when there is one, last). Absent or empty: the main line alone. */
    steps?: PlanStep[];
  } | null;
  goals: FrameGoal[];
  today: FrameToday | null;
  next: Bi | null;
  done: boolean;
  /** EXIT: this session's takes for the session graph (sessionSummary.ts takeStrip); null = none recorded. */
  takes: FrameTakes | null;
  /** The last point fell back to planProgress (a legacy log that does not replay: A6). */
  replayFallback?: boolean;
}

/** §2.1: Σ min(best ÷ target, 1) ÷ units, 1 only when done (else ≤ 0.99). */
export function readiness(units: readonly FrameUnit[], done: boolean): number {
  if (done) return 1;
  if (!units.length) return 0;
  const sum = units.reduce((a, u) => a + (u.best > 0 ? tempoShare(u.best, u.target) : 0), 0);
  return Math.min(0.99, sum / units.length);
}

/** §4.1 through the one record model (itemStatus reachedAt). */
export function unitState(best: number, target: number, opened: boolean): UnitState {
  if (best > 0 && reachedAt(best, target)) return 'target';
  if (best > 0) return 'clean';
  return opened ? 'learning' : 'none';
}

/** §4.1: a clean cell's fill height (%): 15 + 70 × share — it never reads "full" below the target. */
export const fillShare = (share: number): number => Math.round(15 + 70 * Math.max(0, Math.min(1, share)));

/** §4.3: every number up to 8 sessions, beyond that every ⌈n/6⌉-th and the last; a date under the first and the last. */
export function sessionTicks(n: number): { i: number; date: boolean }[] {
  const step = n <= 8 ? 1 : Math.ceil(n / 6);
  const out: { i: number; date: boolean }[] = [];
  for (let i = 0; i < n; i++) if (i % step === 0 || i === n - 1) out.push({ i, date: i === 0 || i === n - 1 });
  return out;
}

/** The learner's days with this material: distinct local days among the sessions drawn (an unreadable time is a day of
 *  its own). */
export function sessionDays(sessions: readonly Pick<FrameSession, 'at'>[]): number {
  return new Set(sessions.map((s, i) => (s.at && !Number.isNaN(Date.parse(s.at)) ? localDayOf(s.at) : `?${i}`))).size;
}

/** The session graph's switch (owner 2026-12-20): "Across days" from the learner's 2nd day with the material (and then
 *  first), disabled on day 1, where "This session" opens; ENTRY and a module without the days chart have no "This
 *  session" or no "Across days". */
export function graphStart(f: Pick<Frame, 'mode' | 'layout' | 'sessions' | 'takes'>): { tab: 'session' | 'days'; session: boolean; days: boolean } {
  const days = f.layout.kind !== 'none' && sessionDays(f.sessions) >= 2;
  const session = f.mode === 'exit' && (f.takes?.list.length ?? 0) > 0;
  return { tab: days || !session ? 'days' : 'session', session, days };
}

/** Which "This session" strips a module's takes fill: bars opened (pieces), tempo (when a take was timed), the result
 *  (always); `untimed` = the tempo strip holds untimed takes (its legend entry). */
export function graphStrips(t: FrameTakes): { bars: boolean; tempo: boolean; untimed: boolean } {
  const xs = t.list;
  const bars = xs.length > 0 && xs.every((x) => x.bars !== undefined);
  const tempo = xs.some((x) => (x.tempo ?? 0) > 0);
  return { bars, tempo, untimed: tempo && xs.some((x) => x.tempo === 0) };
}

/** D1 (owner 2026-12-11): ENTRY shows only at a new session — ≥ COLD_GAP_H since the last take (none = new). */
export const isNewSession = (lastTakeAt: string | number | null | undefined, now: Date | number): boolean => isCold(lastTakeAt, typeof now === 'number' ? now : now.getTime());

// ---------------------------------------------------------------- words (§6, §7)

const nounOf = (noun: 'bars' | 'items', n: number, lang: Lang): string => {
  if (lang === 'he') return noun === 'bars' ? (n === 1 ? 'תיבה' : 'תיבות') : n === 1 ? 'תרגיל' : 'תרגילים';
  return noun === 'bars' ? (n === 1 ? 'bar' : 'bars') : n === 1 ? 'item' : 'items';
};

/**
 * §6: at most three segments, in this order — new units, the tempo rise, the challenge (or units at target). When none
 * moved: the fallback (what the session did change) and, only then, "slower today". Never a zero, never empty.
 */
export function frameHeadline(t: FrameToday, lang: Lang, o: { noun?: 'bars' | 'items'; target?: number | null } = {}): string[] {
  const he = lang === 'he';
  const noun = o.noun ?? 'bars';
  // (a workout names every part it had)
  if (t.head?.length) return t.head.map((x) => x[lang]).filter(Boolean).slice(0, 6);
  if (t.done) return he ? ['היצירה נלמדה', `כולה נקייה ב־♩${o.target ?? ''}`.trim()] : ['Piece learned', `all of it clean at ♩${o.target ?? ''}`.trim()];
  if (t.first && t.newUnits > 0 && !t.tempo) {
    const n = t.newUnits;
    const a = he ? (n === 1 ? 'התיבה הראשונה נקייה' : `${n} ${nounOf(noun, n, lang)} ראשונות נקיות`) : `First ${n === 1 ? 'bar' : `${n} ${nounOf(noun, n, lang)}`} clean`;
    return [a, t.first.upTo ? (he ? `עד ♩${t.first.bpm}` : `up to ♩${t.first.bpm}`) : he ? `ב־♩${t.first.bpm}` : `at ♩${t.first.bpm}`];
  }
  const segs: string[] = [];
  if (t.newUnits > 0) segs.push(he ? `+${t.newUnits} ${nounOf(noun, t.newUnits, lang)}` : `+${t.newUnits} ${nounOf(noun, t.newUnits, lang)}`);
  if (t.tempo) {
    const lb = t.tempo.label ? `${t.tempo.label[lang]} ` : '';
    segs.push(he ? `${lb}♩${t.tempo.from} ← ♩${t.tempo.to}` : `${lb}♩${t.tempo.from} → ♩${t.tempo.to}`);
  }
  if (t.chal) segs.push(he ? 'האתגר עבר' : 'challenge passed');
  else if (t.reached > 0) segs.push(he ? (noun === 'items' ? oneCount(`+${t.reached} תרגילים ביעד`, 'he') : `+${t.reached} ביעד`) : `+${t.reached} at target`);
  if (segs.length) return segs.slice(0, 3);
  const out: string[] = [];
  if (t.fallback) out.push(...t.fallback[lang].split(' · '));
  if (t.slower && out.length < 3) out.push(he ? `${t.slower.label.he} לאט יותר היום` : `${t.slower.label.en} slower today`);
  if (!out.length) out.push(he ? `${t.effort.takes === 1 ? 'טייק אחד' : `${t.effort.takes} טייקים`}` : `${t.effort.takes === 1 ? 'One take' : `${t.effort.takes} takes`}`);
  return out.slice(0, 3);
}

/** §4.4 the EXIT small line: "26 min · 19 takes · 12 clean" — the closest take instead of "0 clean" (MIDI), nothing on
 *  the microphone; a day-streak line (§4.4) replaces the clean count when given. No part is ever a zero. */
export function effortLine(t: FrameToday, lang: Lang, streak?: string | null): string {
  if (t.small !== undefined) return t.small ? t.small[lang] : '';
  const he = lang === 'he';
  const e = t.effort;
  const parts: string[] = [];
  if (e.minutes > 0) parts.push(he ? `${e.minutes} דק׳` : `${e.minutes} min`);
  if (e.takes > 0) parts.push(he ? (e.takes === 1 ? 'טייק אחד' : `${e.takes} טייקים`) : e.takes === 1 ? '1 take' : `${e.takes} takes`);
  if (streak) parts.push(streak);
  else if (e.clean > 0) parts.push(he ? (e.clean === 1 ? 'נקי אחד' : `${e.clean} נקיים`) : `${e.clean} clean`);
  else if (e.closest !== null) parts.push(he ? `הכי קרוב ${Math.round(e.closest * 100)}%` : `closest ${Math.round(e.closest * 100)}%`);
  if (t.also) parts.push(t.also[lang]);
  return parts.join(' · ');
}

/** The footer: "{n} sessions · {m} min" (1: "1 session"); the minutes only when known. */
export function footLine(n: number, minutes: number, lang: Lang): string {
  const he = lang === 'he';
  const s = he ? (n === 1 ? 'סשן אחד' : `${countNoun(n, 'סשנים', 'he')}`) : `${n} ${n === 1 ? 'session' : 'sessions'}`;
  return minutes > 0 ? `${s} · ${minutes} ${he ? 'דק׳' : 'min'}` : s;
}

/** EXIT's chart value delta in points (today vs the session before), or null ("held", or the first session). */
export function deltaOf(f: Pick<Frame, 'sessions' | 'mode'>): number | null {
  if (f.mode !== 'exit' || f.sessions.length < 2) return null;
  const a = f.sessions[f.sessions.length - 2].ready;
  const b = f.sessions[f.sessions.length - 1].ready;
  const d = Math.round(b * 100) - Math.round(a * 100);
  return d > 0 ? d : null;
}

/** A unit span's words ("bars 9–12" / "bar 14"), from the units' printed labels. */
export function spanWords(labels: readonly string[], lang: Lang): string {
  if (!labels.length) return '';
  const a = labels[0];
  const b = labels[labels.length - 1];
  if (lang === 'he') return a === b ? `תיבה ${a}` : `תיבות ${a}–${b}`;
  return a === b ? `bar ${a}` : `bars ${a}–${b}`;
}
export const capFirst = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** A local day ("2026-12-19") as a sparse date label: "Dec 19" / "19.12" (digits only, so it reads the same in RTL). */
export function dayLabel(day: string, lang: 'en' | 'he'): string {
  const [, m, d] = day.slice(0, 10).split('-').map(Number);
  if (!m || !d) return day;
  return lang === 'he' ? `${d}.${m}` : `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${d}`;
}
