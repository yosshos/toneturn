// One piece take, judged the way a teacher listens (FIXES-FROM-PRACTICE-2026-12-02 items 2, 15). Pure.
//
// Notes first, then time, then the music:
//  - the notes: the share of written notes right (CLEAN_ACC);
//  - the time: the onset spread, the hands apart and the one far-off note, against a tolerance that is relative to the
//    beat at the take's tempo, loose while the tempo is far below the target and tighter near it, and never below what
//    a listener hears (about 30 ms: onset-displacement JNDs and the 20–50 ms melody lead of expert pianists, Friberg &
//    Sundberg 1995, Palmer 1996, Repp 1996). A tiny error ("19 ms behind") never blocks a take;
//  - the music (dynamics, articulation, pedal, the melody over the accompaniment) is the music layer's own gate
//    (stages.ts, from 80 % of the target) and never blocks a ladder take.
// The analyser's verdict mixes all three (and the touch lines), so the coach does not use it.

import type { TakeMetrics } from '../drills/types';
import type { RepResult } from './coach';
import { CLEAN_ACC, repVerdict } from './coach';
import { barLabel } from './toDrill';
import type { Piece } from './score';
import { recoveredWell, recoveryOf, RECOVERY_CREDIT, RECOVERY_CREDIT_MAX_SLIPS, type Recovery } from './recovery';

/** The timing tolerance (ms) of a take at `tempo` toward `target`. */
export interface TimeTol {
  /** Onset spread (SD). */
  sd: number;
  /** One onset far off the take's own mean. */
  worst: number;
  /** Mean |RH − LH| on shared onsets. */
  hands: number;
}
/** Never ask for less than this (ms): below it nobody hears the difference in a played passage. */
export const TOL_FLOOR_MS = 30;
/** Hands apart: expert pianists lead the melody by 20–50 ms on purpose. */
export const HANDS_FLOOR_MS = 45;

export function timeTolerance(tempo: number, target: number): TimeTol {
  const beat = 60000 / Math.max(20, tempo);
  const share = tempo / Math.max(1, target);
  // a share of the beat: loose far below the target (the notes are the task), tighter as the tempo nears it
  const frac = share < 0.7 ? 0.12 : share < 0.9 ? 0.09 : 0.07;
  const sd = Math.min(80, Math.max(TOL_FLOOR_MS, frac * beat));
  return { sd, worst: Math.max(100, 2.5 * sd), hands: Math.max(HANDS_FLOOR_MS, 1.2 * sd) };
}

export interface PieceJudgement extends RepResult {
  /** How far inside the bar the take was (0 = just clean, 1 = near perfect); 0 when not clean. */
  margin: number;
  /** The worst timing measure ÷ its tolerance (≤ 1 = fine). */
  timeSev: number;
  /** What kept the take from clean (null = clean). */
  issue: 'stopped' | 'notes' | 'hands' | 'steady' | 'far' | null;
  /** Recovery after slips (recovery.ts; MIDI takes only, null on the microphone). */
  recovery: Recovery | null;
}

/** Per bar of a take (piece bar indexes): written notes and notes not right (RepResult.barNotes / barErrors). */
export function barCounts(p: Piece, from: number, notes: readonly { beat: number; ok: boolean }[]): { barNotes: Record<number, number>; barErrors: Record<number, number> } {
  const t0 = p.bars[from]?.start ?? 0;
  const barNotes: Record<number, number> = {};
  const barErrors: Record<number, number> = {};
  for (const n of notes) {
    const bar = barAt(p, n.beat + t0);
    if (bar < 0) continue;
    barNotes[bar] = (barNotes[bar] ?? 0) + 1;
    if (!n.ok) barErrors[bar] = (barErrors[bar] ?? 0) + 1;
  }
  return { barNotes, barErrors };
}
/** The bar with the most errors (the lowest on a tie), or null. */
export const worstBar = (barErrors: Record<number, number>): number | null => {
  const es = Object.entries(barErrors).filter(([, e]) => e > 0);
  return es.length ? Number(es.sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0]))[0][0]) : null;
};
/** Errors this concentrated in one bar (share of the take's, with at least 3) are not a performance slip to credit. */
const CREDIT_NO_CONC = 0.6;

/** The bars (piece indexes) the player stopped in: a gap over 1.5 × the written one before a note (analyze's hesitations). */
export function stopBarsOf(p: Piece, from: number, m: Pick<TakeMetrics, 'perNote'>): number[] {
  const t0 = p.bars[from]?.start ?? 0;
  return [...new Set(m.perNote.filter((r) => (r.ioiRatio ?? 0) > 1.5).map((r) => barAt(p, r.exp.beat + t0)))].filter((b) => b >= 0).sort((a, b) => a - b);
}
/** The bar (piece index) holding an absolute beat. */
const barAt = (p: Piece, abs: number) => p.bars.findIndex((b) => abs >= b.start - 1e-6 && abs < b.start + b.beats - 1e-6);

/**
 * Judge a timed take of bars from…: notes, then time with the fair tolerance. `mic`: the microphone's onsets are looser.
 * `run`: a performance-style take (a joined block, a full run): a slip recovered at once earns a small credit inside the
 * clean take's margin (never in a loop or spot drill, where stopping to fix is right; never on the microphone).
 */
export function judgeTake(p: Piece, from: number, m: TakeMetrics, tempo: number, target: number, o: { mic?: boolean; run?: boolean } = {}): PieceJudgement {
  const { barNotes, barErrors } = barCounts(p, from, m.perNote.map((r) => ({ beat: r.exp.beat, ok: r.ok })));
  const errorBar = worstBar(barErrors);
  const tol = timeTolerance(tempo, target);
  if (o.mic) {
    tol.sd = Math.max(tol.sd, 40);
    tol.worst = Math.max(tol.worst, 120);
    tol.hands = Math.max(tol.hands, 60);
  }
  const sevs = [m.timingSD !== null ? m.timingSD / tol.sd : 0, m.handsAbs !== null ? m.handsAbs / tol.hands : 0, worstOnset(m) / tol.worst];
  const timeSev = m.latUncal ? 0 : Math.max(0, ...sevs);
  const stopped = m.hesitations > 1;
  const notesOk = m.accuracy >= CLEAN_ACC;
  const timingOk = timeSev <= 1 && m.hesitations <= 1;
  // the one verdict (coach repVerdict → analyze verdictOf, the piece profile)
  const clean = repVerdict({ acc: m.accuracy, timingOk, stopped, timeSev }) === 'clean';
  const issue: PieceJudgement['issue'] = clean ? null : stopped ? 'stopped' : !notesOk ? 'notes' : m.hesitations > 0 ? 'stopped' : sevs[1] >= sevs[0] && sevs[1] >= sevs[2] ? 'hands' : sevs[2] > sevs[0] ? 'far' : 'steady';
  // the margin: the notes' share above the bar and the time's room inside its tolerance, the smaller counts
  const accRoom = Math.max(0, Math.min(1, (m.accuracy - CLEAN_ACC) / (1 - CLEAN_ACC)));
  const timeRoom = Math.max(0, Math.min(1, 1 - timeSev)) * (m.hesitations ? 0.5 : 1);
  const recovery = o.mic || !m.perNote.length ? null : recoveryOf(m, tol);
  // owner 2026-12-07: a clean run that got back on the beat after every slip at once — a little more room (the step up
  // is a touch bigger); never with the errors piled in one bar, never more than a few slips
  const errs = Object.values(barErrors).reduce((a, b) => a + b, 0);
  const piled = errs >= 3 && errorBar !== null && barErrors[errorBar] / errs >= CREDIT_NO_CONC;
  const credit = clean && o.run && recoveredWell(recovery) && recovery!.slips <= RECOVERY_CREDIT_MAX_SLIPS && !piled ? RECOVERY_CREDIT : 0;
  const margin = clean ? Math.round(Math.min(1, Math.min(accRoom, Math.min(1, timeRoom * 1.6)) + credit) * 100) / 100 : 0;
  // SPEC-PRACTICE-LOOP §3.6.4: a challenge heard through the microphone subtracts the input's false wrong notes; on an
  // uncalibrated output route it is graded on its notes only
  // owner 2026-12-23: a stop is its own bar's, never every bar's of the run (the coach's evidence reads it, bps observe)
  const stopBars = m.hesitations > 0 ? stopBarsOf(p, from, m) : [];
  return { acc: m.accuracy, timingOk, stopped, errorBar, ...(stopBars.length ? { stopBars } : {}), barErrors, barNotes, margin, timeSev: Math.round(timeSev * 100) / 100, issue, recovery, ...(o.mic || m.src === 'mic' ? { mic: true } : {}), ...(m.latUncal ? { notesOnly: true } : {}) };
}

/** The onset farthest from the take's own mean (ms), from the per-note deviations (0 when too few). */
function worstOnset(m: TakeMetrics): number {
  const ds = m.perNote.map((r) => r.dev).filter((d): d is number => d !== null);
  if (ds.length < 3) return 0;
  const mu = ds.reduce((a, b) => a + b, 0) / ds.length;
  // a median-ish guard: one chord's notes share an onset, so the worst single note is what is heard
  return Math.max(...ds.map((d) => Math.abs(d - mu)));
}

// ---------------------------------------------------------------- the one line

const NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const nm = (midi: number) => `${NOTE[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
const HAND = { en: { R: 'right hand', L: 'left hand' }, he: { R: 'יד ימין', L: 'יד שמאל' } } as const;
type Lang = 'en' | 'he';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * One line naming what was played against what was written (diagnostic-feedback rule): where (the bar), which hand,
 * what. Null on a clean take (the coach's own line says what happens next).
 */
export function takeLine(p: Piece, from: number, m: TakeMetrics, j: PieceJudgement, lang: Lang, parts?: Record<'R' | 'L', { en: string; he: string }>): string | null {
  if (!j.issue) return null;
  const he = lang === 'he';
  const t0 = p.bars[from]?.start ?? 0;
  const where = (bar: number) => barLabel(p, bar, bar, lang);
  // the coach's two parts: the hands, or (guitar, piece/instrument.ts) the melody and the bass
  const PART = { en: { R: parts?.R.en ?? HAND.en.R, L: parts?.L.en ?? HAND.en.L }, he: { R: parts?.R.he ?? HAND.he.R, L: parts?.L.he ?? HAND.he.L } };
  if (m.octaveShift) {
    const up = m.octaveShift > 0;
    const n = Math.abs(m.octaveShift) / 12;
    return he ? `ניגנתם ${n === 1 ? 'אוקטבה' : `${n} אוקטבות`} ${up ? 'גבוה' : 'נמוך'} מהכתוב — נגנו בגובה הכתוב.` : `You played ${n === 1 ? 'an octave' : `${n} octaves`} ${up ? 'higher' : 'lower'} than written — play it where it is written.`;
  }
  if (j.issue === 'stopped') {
    const i = m.perNote.findIndex((r) => (r.ioiRatio ?? 0) > 1.5);
    const bar = i >= 0 ? barAt(p, m.perNote[i].exp.beat + t0) : j.errorBar ?? from;
    const beat = i >= 0 ? Math.floor(m.perNote[i].exp.beat + t0 - (p.bars[bar]?.start ?? 0) + 1e-6) + 1 : null;
    return he ? `${cap(where(bar))}: עצרתם${beat ? ` לפני פעמה ${beat}` : ''} — המשיכו לנגן, גם עם טעות.` : `${cap(where(bar))}: you stopped${beat ? ` before beat ${beat}` : ''} — keep going, even through a slip.`;
  }
  if (j.issue === 'notes') {
    // the first bar with a note not right; a played note near a missed one is "played X, written Y"
    const miss = m.perNote.map((r, i) => ({ r, i, bar: barAt(p, r.exp.beat + t0) })).filter((x) => !x.r.ok);
    const bar = j.errorBar ?? miss[0]?.bar ?? from;
    const inBar = miss.filter((x) => x.bar === bar);
    const hands = new Set(inBar.map((x) => x.r.exp.hand));
    const hand = hands.size === 1 ? PART[lang][[...hands][0] as 'R' | 'L'] : null;
    const first = inBar[0];
    const near = first ? (m.extras ?? []).find((e) => Math.abs(e.beat - first.r.exp.beat) <= 0.5) : undefined;
    const head = `${cap(where(bar))}${hand ? `, ${hand}` : ''}`;
    if (first && near && near.pitch !== first.r.exp.pitch)
      return he ? `${head}: ניגנתם ${nm(near.pitch)}, כתוב ${nm(first.r.exp.pitch)}.` : `${head}: you played ${nm(near.pitch)}, the score has ${nm(first.r.exp.pitch)}.`;
    const names = [...new Set(inBar.map((x) => nm(x.r.exp.pitch)))].slice(0, 3).join(he ? ', ' : ', ');
    return he ? `${head}: ${inBar.length === 1 ? `ה־${names} חסר` : `${inBar.length} צלילים חסרים (${names})`}.` : `${head}: ${inBar.length === 1 ? `${names} was missing` : `${inBar.length} notes missing (${names})`}.`;
  }
  // timing: the bar where it shows most
  const byBar = new Map<number, { R: number[]; L: number[] }>();
  for (const r of m.perNote) {
    if (r.dev === null) continue;
    const bar = barAt(p, r.exp.beat + t0);
    const g = byBar.get(bar) ?? { R: [], L: [] };
    g[r.exp.hand === 'L' ? 'L' : 'R'].push(r.dev);
    byBar.set(bar, g);
  }
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const all = m.perNote.map((r) => r.dev).filter((d): d is number => d !== null);
  const mu = mean(all);
  if (j.issue === 'hands') {
    let best: { bar: number; d: number } | null = null;
    for (const [bar, g] of byBar) if (g.R.length && g.L.length) {
      const d = mean(g.L) - mean(g.R);
      if (!best || Math.abs(d) > Math.abs(best.d)) best = { bar, d };
    }
    if (best) {
      const early = best.d < 0 ? 'L' : 'R';
      return he ? `${cap(where(best.bar))}: ${parts ? `${PART.he[early]} לפני ${PART.he[early === 'L' ? 'R' : 'L']} — לנגן אותם יחד` : `${PART.he[early]} מקדימה את ${PART.he[early === 'L' ? 'R' : 'L']} — שתי הידיים יחד`}.` : `${cap(where(best.bar))}: ${PART.en[early]} comes in before the ${PART.en[early === 'L' ? 'R' : 'L']} — land them together.`;
    }
  }
  let worst: { bar: number; d: number } | null = null;
  for (const [bar, g] of byBar) {
    const d = mean([...g.R, ...g.L]) - mu;
    if (!worst || Math.abs(d) > Math.abs(worst.d)) worst = { bar, d };
  }
  if (!worst) return he ? 'הזמן לא יציב — הקשיבו לקליק.' : 'The time wavered — lean on the click.';
  return worst.d < 0
    ? he ? `${cap(where(worst.bar))}: מיהרתם — חכו לפעמה.` : `${cap(where(worst.bar))}: you rushed — wait for the beat.`
    : he ? `${cap(where(worst.bar))}: איחרתם — הכינו את היד מוקדם.` : `${cap(where(worst.bar))}: you came in late — get the hand there early.`;
}
