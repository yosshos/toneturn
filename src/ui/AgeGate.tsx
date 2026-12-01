// The age question at the first social step (SPEC-SOCIAL §10.1 "the birth year is asked once"; owner 2026-12-01):
// friends, the league, classes, online rooms, duels and sharing all wait behind it until the year is answered. Until
// then the app treats the player as young (privacy.ts isCapped). Asked once: the answer is the player's setting and
// goes to the server with the profile (toneturn_set_profile).
import { useState, type ReactNode } from 'react';
import { birthYears, plausibleBirthYear } from '../engine/safety';
import { Icon } from './icons';
import { LegalLinks } from './Legal';

type Lang = 'en' | 'he';

export const AGE_TEXT = {
  en: {
    title: 'Your year of birth',
    why: 'Asked once, before friends, leagues, classes, rooms and sharing. It decides which social tools are open: under 13, the app keeps a safer mode (no photo, friends by code, no sharing outside the app). Others never see it.',
    pick: 'Year of birth',
    go: 'Continue',
    back: 'Back',
    beta: 'The closed beta is for ages 13 and up.',
  },
  he: {
    title: 'שנת הלידה שלכם',
    why: 'נשאל פעם אחת, לפני חברים, ליגות, כיתות, חדרים ושיתוף. השנה קובעת אילו כלים חברתיים פתוחים: מתחת לגיל 13 האפליקציה שומרת על מצב בטוח יותר (בלי תמונה, חברים בקוד, בלי שיתוף מחוץ לאפליקציה). אחרים לא רואים אותה.',
    pick: 'שנת לידה',
    go: 'להמשיך',
    back: 'חזרה',
    beta: 'הבטא הסגורה מיועדת לבני 13 ומעלה.',
  },
} as const;

/** Shows `children` once a year of birth is known; until then, the one question. `active` = signed in: signed out,
 *  every social screen only offers sign-in (nothing social can happen yet), so it shows as is. */
export function AgeGate({ active = true, lang, birthYear, onSet, onBack, children }: { active?: boolean; lang: Lang; birthYear: number | null | undefined; onSet: (y: number) => void; onBack: () => void; children: ReactNode }) {
  const [y, setY] = useState('');
  if (birthYear || !active) return <>{children}</>;
  const T = AGE_TEXT[lang];
  const ok = plausibleBirthYear(Number(y));
  return (
    <main className="panel-screen age-gate-screen" data-age-gate="1">
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={T.back}>
          <Icon k="back" />
        </button>
        <h1>{T.title}</h1>
      </header>
      <section className="set-card age-gate">
        <p>{T.why}</p>
        <label className="af-row">
          <span>{T.pick}</span>
          <select value={y} onChange={(e) => setY(e.target.value)} data-age-year="1">
            <option value="">—</option>
            {birthYears().map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button className="btn primary" disabled={!ok} onClick={() => ok && onSet(Number(y))} data-age-go="1">
          {T.go}
        </button>
        <small className="field-hint">{T.beta}</small>
        <LegalLinks lang={lang} />
      </section>
    </main>
  );
}
