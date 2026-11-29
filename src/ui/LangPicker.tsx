// One language picker for the whole app (owner 2026-11-29: the welcome row of Hebrew / English plus a native dropdown in
// another style looked odd and uninviting). A single pill (globe, the current language, a chevron) opens a sheet
// listing every offered language by its own name; the current one is marked. Used on the welcome screen (wide pill)
// and in the top bar (compact: globe + short code).
import { useState } from 'react';
import { Icon } from './icons';
import { switchLang } from './langSwitch';
import { isTranslated, LOCALES, OFFERED, localeInfo, type LocaleCode } from '../i18n/locales';
import '../install.css';

/** The short code shown in the compact pill (the language's own script where it is short). */
const SHORT: Partial<Record<LocaleCode, string>> = { he: 'עב', en: 'EN', es: 'ES', pt: 'PT', fr: 'FR', de: 'DE', it: 'IT', ja: '日本', ko: '한', zh: '中' };

/** Languages the picker lists: Hebrew and English, the offered translations, and the current one even if not offered. */
function pickable(cur: LocaleCode): LocaleCode[] {
  return LOCALES.filter((l) => !isTranslated(l.code) || OFFERED.includes(l.code) || l.code === cur).map((l) => l.code);
}

export function LangPicker({ current, uiLang, compact = false }: { current: LocaleCode; uiLang: 'he' | 'en'; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const info = localeInfo(current);
  const he = uiLang === 'he';
  const title = he ? 'שפה' : 'Language';
  return (
    <>
      <button
        type="button"
        className={compact ? 'icon-btn hdr-action lang-btn' : 'lang-pill'}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${title}: ${info.name}`}
        data-lang-picker={compact ? 'compact' : 'wide'}
        translate="no"
      >
        <Icon k="globe" size={compact ? 19 : 20} />
        {compact ? (
          <span className="lang-to" lang={info.tag}>
            {SHORT[current] ?? current.toUpperCase()}
          </span>
        ) : (
          <>
            <span className="lang-pill-name" lang={info.tag}>
              {info.name}
            </span>
            <Icon k="down" size={16} />
          </>
        )}
      </button>
      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet lang-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} translate="no">
            <h2>{title}</h2>
            <ul className="lang-list" role="radiogroup" aria-label={title}>
              {pickable(current).map((c) => {
                const l = localeInfo(c);
                const on = c === current;
                return (
                  <li key={c}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={on ? 'on' : ''}
                      lang={l.tag}
                      onClick={() => {
                        setOpen(false);
                        if (!on) switchLang(c);
                      }}
                      data-lang-pick={c}
                    >
                      <span className="lang-name"><bdi>{l.name}</bdi></span>
                      {l.beta && <small className="lang-beta">beta</small>}
                      {on && <Icon k="check" size={18} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
