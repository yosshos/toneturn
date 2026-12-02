// The shared time frame of the Progress screens (docs/SPEC-STATS.md §2, S12; PM A-STATS keeps the picker): 7 days ·
// 30 days · 90 days · 1 year · All, remembered per device, and the day format. The rating trends that lived here are
// retired with the Elo (PM §8.2, §8.8).

import { useSyncExternalStore } from 'react';
import { DEFAULT_FRAME, FRAMES, type Frame } from '../engine/stats';
import { STRINGS, type Strings } from '../i18n/strings';
import { intlTag } from '../i18n/translate';

export const langOf = (t: Strings): 'he' | 'en' => (t === STRINGS.he ? 'he' : 'en');
type L = { en: string; he: string };

const TX = {
  frame: { en: 'Time frame', he: 'טווח זמן' },
  frames: { '7d': { en: '7 days', he: '7 ימים' }, '30d': { en: '30 days', he: '30 יום' }, '90d': { en: '90 days', he: '90 יום' }, '1y': { en: '1 year', he: 'שנה' }, all: { en: 'All', he: 'הכול' } } as Record<Frame, L>,
};

// ---------------------------------------------------------------- the frame (a per-device convenience)

const FRAME_KEY = 'toneturn.statsFrame';
let frameNow: Frame | null = null;
const listeners = new Set<() => void>();
function readFrame(): Frame {
  if (frameNow) return frameNow;
  try {
    const v = localStorage.getItem(FRAME_KEY) as Frame | null;
    frameNow = v && FRAMES.includes(v) ? v : DEFAULT_FRAME;
  } catch {
    frameNow = DEFAULT_FRAME;
  }
  return frameNow;
}
export function setStatsFrame(f: Frame) {
  frameNow = f;
  try {
    localStorage.setItem(FRAME_KEY, f);
  } catch {
    /* private mode: kept for this visit only */
  }
  listeners.forEach((l) => l());
}
/** The shared frame: every stats screen follows the same chips. */
export function useStatsFrame(): [Frame, (f: Frame) => void] {
  const f = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    readFrame,
    () => DEFAULT_FRAME,
  );
  return [f, setStatsFrame];
}

export function FrameChips({ lang, frame, onChange, allowed }: { lang: 'he' | 'en'; frame?: Frame; onChange?: (f: Frame) => void; allowed?: Frame[] }) {
  const [shared, setShared] = useStatsFrame();
  const cur = frame ?? shared;
  const set = onChange ?? setShared;
  return (
    <div className="frame-chips" role="radiogroup" aria-label={TX.frame[lang]}>
      {FRAMES.map((f) => {
        const ok = !allowed || allowed.includes(f);
        return (
          <button key={f} role="radio" aria-checked={cur === f} className={`frame-chip ${cur === f ? 'on' : ''}`} disabled={!ok} onClick={() => set(f)}>
            {TX.frames[f][lang]}
          </button>
        );
      })}
    </div>
  );
}

export function fmtDay(day: string, lang: 'he' | 'en', year = false) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(intlTag(lang), { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
}
