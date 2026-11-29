// SPEC-DIAGNOSTIC-FEEDBACK §9.3 (Phase 1a, calibration accounts only): the one-tap label on a shadow diagnosis — "You
// played X?" Yes / No — in the fingering question's place (FingerReport.tsx ReportLine). No answer within the window, or
// leaving the review early, records the take unlabelled. Every other account never sees it.

import { useEffect, useRef } from 'react';

/** The raw microphone frames a take hands on (DrillTake's optional third onDone argument). */
export type TakeFrames = readonly { t: number; hz: number | null }[];

/** ⚙ How long the question stays before the take is recorded without a label (ms). */
export const DIAG_ASK_MS = 9000;

export function DiagLabel({ lang, ask, onDone }: { lang: 'he' | 'en'; ask: { en: string; he: string }; onDone: (label: 'right' | 'wrong' | null, how: 'answer' | 'timeout' | 'unmount') => void }) {
  const done = useRef(false);
  const finish = (l: 'right' | 'wrong' | null, how: 'answer' | 'timeout' | 'unmount') => {
    if (done.current) return;
    done.current = true;
    onDone(l, how);
  };
  useEffect(() => {
    const id = window.setTimeout(() => finish(null, 'timeout'), DIAG_ASK_MS);
    // leaving early (Again / Next unmount it): the take is recorded unlabelled, never lost (coordinator M1)
    return () => {
      window.clearTimeout(id);
      finish(null, 'unmount');
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <p className="fg-report" aria-live="polite" data-diag-ask="1">
      <span>{ask[lang]}</span>
      <span className="fg-taps">
        <button type="button" className="btn ghost small" onClick={() => finish('right', 'answer')} data-diag-tap="yes">
          {lang === 'he' ? 'כן' : 'Yes'}
        </button>
        <button type="button" className="btn ghost small" onClick={() => finish('wrong', 'answer')} data-diag-tap="no">
          {lang === 'he' ? 'לא' : 'No'}
        </button>
      </span>
    </p>
  );
}
