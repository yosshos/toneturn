// §3.6 passive measures: what one ordinary probe take shows the Time and Touch units, as severities (1 = at the limit,
// 1.5 = the edge of "almost"; absent = not measured on this take or input). Time reads every timing factor the grader
// reads (steadiness, hands together, chord onsets), not the timing SD alone; Touch reads evenness, the written marks
// and the note lengths. The limits are the grader's own (drills/analyze.ts thresholds: the hands limit equals the SD
// limit, the velocity SD limit is 0.4 of it). Pure.
import type { TakeMetrics } from '../drills/types';

/** analyze.ts thresholds(): vsd / sd is 12/30, 10/25, 8/20. */
const VSD_PER_SD = 0.4;
/** analyze.ts: the chord-onset spread limit (ms). */
const CHORD_SPREAD_LIM = 25;

type M = Pick<TakeMetrics, 'timingSD' | 'sdLim' | 'handsAbs' | 'chordSpread' | 'velSD' | 'bandHit' | 'kdr' | 'kot'> & { marksSev?: number };

const fin = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x);
const worst = (xs: (number | null)[]): number | undefined => {
  const v = xs.filter(fin);
  return v.length ? Math.max(...v) : undefined;
};

/** The severities of one take for the passive measures (`timing`, `velocity`, `length`). `articulation`: the take's
 *  written articulation goal (legato / staccato), else the plain detached band is read. */
export function passiveSeverity(m: M, articulation?: 'legato' | 'staccato' | string | null): Record<string, number> {
  const sev: Record<string, number> = {};
  const lim = fin(m.sdLim) && m.sdLim > 0 ? m.sdLim : null;
  const timing = worst([
    lim && fin(m.timingSD) ? m.timingSD / lim : null,
    lim && fin(m.handsAbs) ? m.handsAbs / lim : null,
    fin(m.chordSpread) ? m.chordSpread / CHORD_SPREAD_LIM : null,
  ]);
  if (timing !== undefined) sev.timing = timing;
  const velocity = worst([
    lim && fin(m.velSD) ? m.velSD / (VSD_PER_SD * lim) : null,
    fin(m.bandHit) ? (1 - m.bandHit) / 0.15 : null,
    fin(m.marksSev) ? m.marksSev : null,
  ]);
  if (velocity !== undefined) sev.velocity = velocity;
  const length =
    articulation === 'legato'
      ? fin(m.kot) && m.kot < 0 ? -m.kot / 10 : fin(m.kot) ? 0 : undefined
      : articulation === 'staccato'
        ? fin(m.kdr) ? m.kdr / 0.5 : undefined
        : fin(m.kdr) ? (m.kdr < 0.6 ? (0.6 - m.kdr) / 0.1 : m.kdr > 0.8 ? (m.kdr - 0.8) / 0.1 : 0) : undefined;
  if (length !== undefined) sev.length = length;
  return sev;
}
