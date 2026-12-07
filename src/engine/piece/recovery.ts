// Recovery after a slip (owner 2026-12-07; classical teaching: keep going through a slip, get back on the beat at once —
// Duke, Simmons & Cash 2009, the best players did not stop at an error in a performance run). Pure.
//
// From the take's own note results (written beat, right / wrong, deviation from the click, IOI ratio; extra notes with
// their beat): every slip (a written note wrong or missing, or an extra note) opens an episode; the episode ends at the
// first point where RUN_OK onsets in a row are right, inside the time tolerance and with no IOI stretch over STOP_IOI.
// Recovery = beats from the slip to that point. "Kept going" = no hesitation inside the window, and the mean deviation
// of the notes in the KEPT_BEATS beats after the slip back inside the tolerance. MIDI only for now (mic onsets looser).

import type { TakeMetrics } from '../drills/types';
import type { TimeTol } from './judge';

/** Onsets in a row right and in time that mark "back on track". */
export const RUN_OK = 3;
/** An IOI this many times the hand's median is a stop (analyze.ts counts hesitations at the same ratio). */
export const STOP_IOI = 1.5;
/** A note is in time when it is within this many tolerance SDs of the take's own mean deviation. */
export const IN_TIME_SDS = 2;
/** The beats after a slip whose mean deviation must be back inside the tolerance ("kept going"). */
export const KEPT_BEATS = 2;
/** Recovered "at once": back on track within this many beats. */
export const QUICK_BEATS = 1;

export interface SlipEpisode {
  /** Beat of the slip (drill beats). */
  at: number;
  /** Beats from the slip to the first onset of the run that is back on track; null = never back before the end. */
  beats: number | null;
  /** No stop in the window and the time back inside the tolerance right after. */
  keptGoing: boolean;
}
export interface Recovery {
  slips: number;
  /** Share of slips back on track within QUICK_BEATS while keeping going (0..1; 1 when there were none). */
  quick: number;
  /** Mean beats to recover over the slips that recovered (null when none did). */
  meanBeats: number | null;
  episodes: SlipEpisode[];
}

interface Onset {
  beat: number;
  ok: boolean;
  devs: number[];
  stop: boolean;
}

/** The recovery of one timed take. */
export function recoveryOf(m: TakeMetrics, tol: TimeTol): Recovery {
  // onsets in written order (a chord is one onset: right only when all its notes are)
  const by = new Map<number, Onset>();
  for (const r of m.perNote) {
    const k = Math.round(r.exp.beat * 48);
    const o = by.get(k) ?? { beat: r.exp.beat, ok: true, devs: [], stop: false };
    if (!r.ok) o.ok = false;
    if (r.dev !== null && r.played) o.devs.push(r.dev);
    if ((r.ioiRatio ?? 0) > STOP_IOI) o.stop = true;
    by.set(k, o);
  }
  const ons = [...by.values()].sort((a, b) => a.beat - b.beat);
  const all = ons.flatMap((o) => o.devs);
  const mu = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
  const lim = IN_TIME_SDS * tol.sd;
  const inTime = (o: Onset) => o.devs.every((d) => Math.abs(d - mu) <= lim);
  const good = (o: Onset) => o.ok && !o.stop && o.devs.length > 0 && inTime(o);
  // slips: the wrong / missing onsets and the extra notes, by beat
  const slipBeats = [...ons.filter((o) => !o.ok).map((o) => o.beat), ...(m.extras ?? []).map((e) => e.beat)].sort((a, b) => a - b);
  const episodes: SlipEpisode[] = [];
  let k = 0;
  while (k < slipBeats.length) {
    const at = slipBeats[k];
    // the first onset after the slip that starts RUN_OK good onsets in a row
    let back: number | null = null;
    for (let i = 0; i < ons.length; i++) {
      if (ons[i].beat <= at + 1e-6) continue;
      const run = ons.slice(i, i + RUN_OK);
      if (run.length === RUN_OK && run.every(good)) {
        back = i;
        break;
      }
    }
    const end = back === null ? Infinity : ons[back].beat;
    // a slip inside this window belongs to the same episode
    while (k < slipBeats.length && slipBeats[k] < end) k++;
    const win = ons.filter((o) => o.beat > at + 1e-6 && o.beat <= (back === null ? Infinity : ons[back + RUN_OK - 1].beat));
    const next = ons.filter((o) => o.beat > at + 1e-6 && o.beat <= at + KEPT_BEATS + 1e-6).flatMap((o) => o.devs);
    const meanNext = next.length ? next.reduce((a, b) => a + b, 0) / next.length : null;
    const keptGoing = back !== null && !win.some((o) => o.stop) && meanNext !== null && Math.abs(meanNext - mu) <= lim;
    episodes.push({ at, beats: back === null ? null : Math.round((end - at) * 100) / 100, keptGoing });
  }
  const rec = episodes.filter((e) => e.beats !== null);
  return {
    slips: episodes.length,
    quick: episodes.length ? episodes.filter((e) => e.keptGoing && e.beats !== null && e.beats <= QUICK_BEATS + 1e-6).length / episodes.length : 1,
    meanBeats: rec.length ? Math.round((rec.reduce((a, e) => a + e.beats!, 0) / rec.length) * 100) / 100 : null,
    episodes,
  };
}

/** Recovery good enough to say so and to credit: every slip back on the beat at once, kept going. */
export const recoveredWell = (r: Recovery | null | undefined): boolean => !!r && r.slips > 0 && r.quick >= 1;

/** The credit a well-recovered performance run gets inside the clean take's margin (never makes a take clean). */
export const RECOVERY_CREDIT = 0.1;
/** At most this many slips earn the credit (more slips is not a performance run to reward). */
export const RECOVERY_CREDIT_MAX_SLIPS = 3;

const EN_N = ['', 'One', 'Two', 'Three', 'Four', 'Five'];
const HE_N = ['', 'מעידה אחת', 'שתי מעידות', 'שלוש מעידות', 'ארבע מעידות', 'חמש מעידות'];
/**
 * The one line (house style: few words, one line): "Two slips, back on the beat both times." Only when there were slips
 * and every one recovered at once; null otherwise.
 */
export function recoveryLine(r: Recovery | null | undefined): { en: string; he: string } | null {
  if (!recoveredWell(r)) return null;
  const n = r!.slips;
  if (n === 1) return { en: 'One slip, straight back on the beat.', he: 'מעידה אחת, וחזרתם מיד לפעמה.' };
  const en = `${EN_N[n] ?? n} slips, back on the beat ${n === 2 ? 'both times' : 'every time'}.`;
  const he = `${HE_N[n] ?? `${n} מעידות`}, וחזרתם לפעמה ${n === 2 ? 'בשתיהן' : 'בכולן'}.`;
  return { en, he };
}
