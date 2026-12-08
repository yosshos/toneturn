// The notation engine's settings control (L-092 / S-072–S-074 / S-078): the moving cursor on / off and the current-bar
// highlight's opacity — one control for every notation view (notationPrefs.ts applies them on the document root). Shown
// in Settings → Display and on the Drills settings page; the same two values everywhere.
import type { Settings } from '../storage/progress';
import { CURSOR_HINT, cursorHintDue, notationPrefsOf } from './notationPrefs';

type Lang = 'he' | 'en';

export function NotationSettings({ lang, s, onChange, readingLevel = null }: { lang: Lang; s: Settings; onChange: (p: Partial<Settings>) => void; /** The piano course's measured reading level (the hint's threshold); null = none yet. */ readingLevel?: number | null }) {
  const he = lang === 'he';
  const p = notationPrefsOf(s);
  const pct = Math.round(p.barAlpha * 100);
  const hint = cursorHintDue({ course: s.activeCourse, readingLevel, cursor: p.cursor, dismissed: !!s.cursorHintSeen });
  return (
    <div className="notation-settings" data-notation-settings="1">
      <label className="check">
        <input type="checkbox" checked={p.cursor} onChange={(e) => onChange({ notationCursor: e.target.checked ? undefined : false, ...(e.target.checked ? {} : { cursorHintSeen: true }) })} data-notation-cursor={p.cursor ? 'on' : 'off'} />
        {he ? 'סמן נע על התווים' : 'Moving cursor on the music'}
      </label>
      {hint && (
        <p className="field-hint" data-cursor-hint="1">
          {CURSOR_HINT[lang]}{' '}
          <button type="button" className="link" onClick={() => onChange({ cursorHintSeen: true })} data-cursor-hint-ok="1">
            {he ? 'הבנתי' : 'Got it'}
          </button>
        </p>
      )}
      <label className="notation-range" data-notation-bar-alpha={pct}>
        <span>{he ? 'הדגשת התיבה הנוכחית' : 'Current-bar highlight'}</span>
        <input type="range" min={0} max={100} step={10} value={pct} onChange={(e) => onChange({ notationBarAlpha: Number(e.target.value) / 100 })} aria-valuetext={pct === 0 ? (he ? 'כבויה' : 'Off') : `${pct}%`} />
        <output>{pct === 0 ? (he ? 'כבויה' : 'Off') : `${pct}%`}</output>
      </label>
    </div>
  );
}
