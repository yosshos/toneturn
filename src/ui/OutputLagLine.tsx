// Owner 2026-12-09: a take steadily far behind the heard click (engine/latency.ts outputLagMs) is a sound delay the route's
// calibration does not cover. The staff marks every note as it is; this one line names the offset and offers to calibrate
// (the route then asks before the next take). Nothing is hidden or averaged away.

import { useState } from 'react';
import { outputLagMs } from '../engine/latency';
import type { TakeMetrics } from '../engine/drills/types';
import { reopenRouteCalibration } from './latencyGate';

/** The take's right notes' offsets (ms, + = late): the same numbers the grade and the marks read. */
const rightDevs = (m: Pick<TakeMetrics, 'perNote'>) => m.perNote.filter((r) => r.played && r.played.pitch === r.exp.pitch).map((r) => r.dev);

/** Owner 2026-12-13: the one line for a take judged with its steady offset removed (and, once, the calibration moved). */
export function steadyLine(m: Pick<TakeMetrics, 'steadyOffset' | 'latNudge'>, lang: 'he' | 'en'): string | null {
  const so = m.steadyOffset;
  if (!so) return null;
  const he = lang === 'he';
  const ms = Math.abs(Math.round(so.ms / 10) * 10);
  const early = so.ms < 0;
  const head = he
    ? `התזמון היה יציב אבל ${ms} מ״ש ${early ? 'לפני' : 'אחרי'} הקליק — כנראה השהיית צליל; מתקנים.`
    : `Your timing was steady but ${ms} ms ${early ? 'before' : 'after'} the click — likely sound delay; adjusting.`;
  const n = m.latNudge;
  if (!n) return head;
  return `${head} ${he ? `השהיית הצליל עודכנה: ${n.from} ← ${n.to} מ״ש.` : `Sound delay updated: ${n.from} → ${n.to} ms.`}`;
}

export function OutputLagLine({ m, device, lang }: { m: Pick<TakeMetrics, 'perNote' | 'src' | 'latUncal' | 'steadyOffset' | 'latNudge'> | null | undefined; /** The MIDI input in use (its route). */ device?: string | null; lang: 'he' | 'en' }) {
  const [asked, setAsked] = useState(false);
  if (!m || m.latUncal) return null;
  const steady = steadyLine(m, lang);
  if (steady)
    return (
      <p className="field-hint lat-lag" data-lat-steady={m.steadyOffset!.ms} data-lat-nudge={m.latNudge ? m.latNudge.ms : undefined}>
        {steady}
      </p>
    );
  const ms = outputLagMs(rightDevs(m));
  if (ms === null) return null;
  const src = m.src ?? 'midi';
  const he = lang === 'he';
  return (
    <p className="field-hint lat-lag" data-lat-lag={ms}>
      {he ? `כל התווים כ־${ms} מ״ש אחרי הקליק: כנראה השהיית צליל.` : `Every note ~${ms} ms after the click: likely a sound delay.`}{' '}
      {asked ? (
        <span data-lat-lag-asked="1">{he ? 'הכיול ייפתח לפני הניסיון הבא.' : 'Calibration opens before the next take.'}</span>
      ) : (
        <button type="button" className="link" data-lat-lag-cal="1" onClick={() => (reopenRouteCalibration(src, src === 'midi' ? device : null), setAsked(true))}>
          {he ? 'כיול תזמון' : 'Calibrate timing'}
        </button>
      )}
    </p>
  );
}
