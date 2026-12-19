// Clearing the note marks (owner 2026-12-18): the SHARED marks surface owns it, so every screen that draws note marks gets it
// — the piece coach, a piece variant's take, a sung staff, the drill result staff. One small button next to the marks, and
// Pause clears them too (the clean score to look at and fix): a pause handler calls `clearMarksNow()`; every marks surface
// mounted hears it. What was on the staff stays hidden; marks that arrive later show (engine/piece/markClear.ts).
import { useEffect, useRef } from 'react';

const EVENT = 'toneturn:clear-marks';
/** Pause pressed (or any "look at the clean score" moment): every marks surface on screen clears its marks. */
export function clearMarksNow(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}
/** Run `fn` whenever `clearMarksNow()` is called (the latest `fn` each time). */
export function useClearMarksSignal(fn: () => void): void {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const h = () => ref.current();
    window.addEventListener(EVENT, h);
    return () => window.removeEventListener(EVENT, h);
  }, []);
}

/** The one small button: "Clear" / "ניקוי" (its full name for a screen reader). */
export function ClearMarksButton({ lang, onClick, idle }: { lang: 'en' | 'he'; onClick: () => void; /** nothing is marked: shown dimmed, a press does nothing */ idle?: boolean }) {
  const he = lang === 'he';
  return (
    <button type="button" className={`ml-clear${idle ? ' idle' : ''}`} onClick={idle ? undefined : onClick} aria-disabled={idle || undefined} data-score-clear="1" aria-label={he ? 'ניקוי הסימונים מהתווים' : 'Clear the marks from the staff'}>
      {he ? 'ניקוי סימונים' : 'Clear marks'}
    </button>
  );
}
