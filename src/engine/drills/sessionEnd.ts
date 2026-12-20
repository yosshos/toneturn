// The drills' end-of-session summary (docs/SPEC-SESSION-SUMMARY.he.md §3 phases 2–3, S-151): one debrief shared by the
// key session, By topic (the family coach) and the workout's drill blocks — their one coach-end screen. During practice
// the feedback stays one short line (owner 2026-12-04); this is the longer debrief, at the end: what rose (tempo marks
// per item), what passed, what needs work next time, the minutes, and accuracy take by take. Never a zero after real
// practice (owner 2026-11-29). Pure: the core parts (minutes, "closest", the per-take line) are engine/sessionSummary.ts.

import { activeInc, activeMinutes, closest, takeStrip, type CoreTake } from '../sessionSummary';
import type { FrameTake } from '../sessionFrame/model';
import { FSI, LRI, PDI, isoTitle } from './isoLatin';
import { countNoun } from '../plural';
import type { TakeTrace } from './tendency';
import type { ItemState } from './types';

type T2 = { en: string; he: string };
type Lang = 'en' | 'he';

/**
 * What the screen keeps of one session for its end line and summary: the take traces, the takes, each item's state when
 * the session first met it, and the item the plan started on. "Start over" opens a new session, so every part of it
 * starts empty again (the saved run's parts are the old session's). Always new arrays and objects: nothing is shared.
 */
export interface DrillSessionBook {
  traces: TakeTrace[];
  sum: DrillSumTake[];
  startSt: Record<string, ItemState>;
  focus: string[] | null;
}
export const freshSessionBook = (): DrillSessionBook => ({ traces: [], sum: [], startSt: {}, focus: null });

/** One take of a drill session, as the summary keeps it (saved with the run, so a reload keeps it). */
export interface DrillSumTake extends CoreTake {
  /** The item's short title. */
  title: T2;
  /** The note value it was played in, when the key session names one ("eighths"): a unit is an item at a note value. */
  per?: T2;
  /** The item's clean tempo before this session, at the same note value (♩ as shown); 0 = none yet. */
  before: number;
  /** This take passed the item's level target (it had not passed before the session). */
  passed?: boolean;
  /** A missed take: what went wrong, in a few words. */
  why?: T2;
  /** SPEC-SESSION-FRAME §3.2: a challenge take (the frame names only a clean one: "challenge passed"). */
  chal?: boolean;
}

export interface DrillSummary {
  /** Items whose clean tempo rose this session (♩ as shown), biggest step first (at most 3). */
  rose: { title: T2; per?: T2; from: number; to: number }[];
  /** Items played clean at a tempo for the first time (at most 2). */
  fresh: { title: T2; per?: T2; to: number }[];
  /** Items that passed their level target this session. */
  passed: T2[];
  /** What needs work next time: items whose last take missed (at most 3), with what went wrong. */
  work: { title: T2; why?: T2 }[];
  minutes: number;
  takes: number;
  clean: number;
  /** The best accuracy when no take was clean (MIDI; null otherwise): shown instead of a zero. */
  closest: number | null;
  /** The session graph: each take's result (the drill's own verdict) and tempo (0 = untimed). */
  strip: FrameTake[];
}

/** An item's title, short enough for one line of the summary: its first three parts ("C major · 1 oct · RH"), so two
 *  hands of one scale stay apart. */
export const shortTitle = (t: string): string => t.split(' · ').slice(0, 3).join(' · ');

const unitKey = (t: DrillSumTake) => `${t.unit}|${t.per?.en ?? ''}`;

export function drillSummary(takes: readonly DrillSumTake[]): DrillSummary {
  // active time: from take to take, a pause over 5 minutes counted as a break (sessionSummary activeInc)
  let ms = 0;
  let prev: string | null = null;
  for (const t of takes) {
    ms += activeInc(prev, t.at, t.durMs);
    prev = t.at;
  }
  const units = new Map<string, DrillSumTake[]>();
  for (const t of takes) units.set(unitKey(t), [...(units.get(unitKey(t)) ?? []), t]);
  const rose: DrillSummary['rose'] = [];
  const fresh: DrillSummary['fresh'] = [];
  for (const xs of units.values()) {
    const top = Math.max(0, ...xs.filter((t) => t.clean && t.tempo > 0).map((t) => t.tempo));
    if (!top) continue;
    const before = xs[0].before;
    if (before > 0 && top > before) rose.push({ title: xs[0].title, ...(xs[0].per ? { per: xs[0].per } : {}), from: before, to: top });
    else if (before <= 0) fresh.push({ title: xs[0].title, ...(xs[0].per ? { per: xs[0].per } : {}), to: top });
  }
  rose.sort((a, b) => b.to / b.from - a.to / a.from);
  fresh.sort((a, b) => b.to - a.to);
  // passed: once per item (any note value)
  const passed: T2[] = [];
  const seenPass = new Set<string>();
  for (const t of takes) if (t.passed && !seenPass.has(t.unit)) (seenPass.add(t.unit), passed.push(t.title));
  // needs work: the item's last take (any note value) missed — the newest first
  const lastOf = new Map<string, DrillSumTake>();
  for (const t of takes) lastOf.set(t.unit, t);
  const work = [...lastOf.values()]
    .filter((t) => !t.clean && !seenPass.has(t.unit))
    .reverse()
    .slice(0, 3)
    .map((t) => ({ title: t.title, ...(t.why ? { why: t.why } : {}) }));
  return {
    rose: rose.slice(0, 3),
    fresh: fresh.slice(0, 2),
    passed,
    work,
    minutes: activeMinutes(ms, takes.length),
    takes: takes.length,
    clean: takes.filter((t) => t.clean).length,
    closest: closest(takes),
    strip: takeStrip(takes),
  };
}

const q = (b: number) => `♩${Math.round(b)}`;
// Hebrew (2026-12-12 screenshot review, the Encore end): the item's Latin runs ("ii–V", "F") and every tempo are isolates,
// so "♩83" never reads "83♩" and "♩72 → ♩76" stays one left-to-right run inside the right-to-left line
const heTitle = (t: string) => (/[֐-׿]/.test(t) ? isoTitle(t) : `${FSI}${t}${PDI}`);
const ltr = (t: string, lang: Lang) => (lang === 'he' ? `${LRI}${t}${PDI}` : t);
const withPer = (title: T2, per: T2 | undefined, lang: Lang) => {
  const t = per ? `${title[lang]} (${per[lang]})` : title[lang];
  return lang === 'he' ? heTitle(t) : t;
};

/** The summary in words: its lines (what rose, what is new, what passed), the small line and the "next time" list. */
export function drillSummaryWords(s: DrillSummary, lang: Lang): { lines: { k: string; text: string }[]; small: string; work: string[] } {
  const he = lang === 'he';
  const lines: { k: string; text: string }[] = [];
  s.rose.forEach((r, i) => lines.push({ k: `rose-${i}`, text: `${withPer(r.title, r.per, lang)}: ${ltr(`${q(r.from)} → ${q(r.to)}`, lang)}` }));
  s.fresh.forEach((r, i) => lines.push({ k: `fresh-${i}`, text: he ? `${withPer(r.title, r.per, lang)}: נקי ראשון ב־${ltr(q(r.to), lang)}` : `${withPer(r.title, r.per, lang)}: first clean at ${q(r.to)}` }));
  if (s.passed.length) lines.push({ k: 'passed', text: (he ? 'עבר את היעד: ' : 'Passed: ') + s.passed.map((t) => (he ? heTitle(t.he) : t.en)).join(', ') });
  // no zeros (owner 2026-11-29): minutes ≥ 1 once anything was played; "N clean" only when there is one, else the closest
  const parts = [he ? `${s.minutes} דק׳` : `${s.minutes} min`, he ? countNoun(s.takes, 'נגינות', 'he') : countNoun(s.takes, 'takes', 'en')];
  if (s.clean > 0) parts.push(he ? countNoun(s.clean, 'נקיות', 'he') : `${s.clean} clean`);
  else if (s.closest !== null && s.closest > 0) parts.push(he ? `הכי קרוב: ${Math.round(s.closest * 100)}%` : `closest ${Math.round(s.closest * 100)}%`);
  // Hebrew: the title's Latin runs isolated, and a right-to-left mark after the colon so the reason's leading number
  // ("8 מתוך 9") stays after the colon instead of jumping beside the key name
  const work = s.work.map((w) => {
    const t = he ? heTitle(w.title.he) : w.title.en;
    return w.why ? (he ? `${t}:‏ ${w.why.he}` : `${t}: ${w.why.en}`) : t;
  });
  return { lines, small: s.takes ? parts.join(' · ') : '', work };
}
