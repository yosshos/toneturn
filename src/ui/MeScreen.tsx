// Me (IA 2026-12-07, owner): the fifth tab — the profile (nickname, flag, picture, a level per course), then the
// screens about you: badges, find my level, the microphone check, settings. The app chrome look (studio-chrome.css).
import type { ReactNode } from 'react';
import type { Settings } from '../storage/progress';
import { ProfileCard } from './Profile';
import { LineIcon } from './LineIcon';
import { openReportSheet, REPORT_TX } from './ReportProblem';

type Lang = 'en' | 'he';

const TX = {
  en: { title: 'Me', you: 'You', badges: ['Badges', 'What you have earned, and what is next'], level: ['Find my level', 'A short test that sets your starting point'], check: ['Voice check', 'Microphone and sound, before you sing or play'], settings: ['Settings', 'Account, sound, language, practice length'], help: 'Help', report: 'Something not working? Tell us' },
  he: { title: 'אני', you: 'עליך', badges: ['תגים', 'מה שהרווחת, ומה הבא'], level: ['מציאת הרמה שלי', 'בדיקה קצרה שקובעת את נקודת ההתחלה'], check: ['בדיקת קול', 'מיקרופון וצליל, לפני ששרים או מנגנים'], settings: ['הגדרות', 'חשבון, צליל, שפה, אורך האימון'], help: 'עזרה', report: 'משהו לא עובד? ספרו לנו' },
} as const;

function Tile({ icon, name, hint, onClick, data }: { icon: string; name: string; hint: string; onClick: () => void; data: string }) {
  return (
    <button type="button" className="c2-tile" onClick={onClick} data-me={data}>
      <span className="c2-g">
        <LineIcon k={icon} />
      </span>
      <span className="c2-txt">
        <b>{name}</b>
        <small>{hint}</small>
      </span>
      <LineIcon k="chev" size={16} className="c2-chev" />
    </button>
  );
}

export function MeScreen({ lang, settings, onChange, courseLevels, onBadges, onFindLevel, onCheck, onSettings, account }: { lang: Lang; settings: Settings; onChange: (p: Partial<Settings>) => void; courseLevels?: Record<string, number | null>; onBadges: () => void; onFindLevel: () => void; onCheck: () => void; onSettings: () => void; /** The sign-in card (Settings' AccountCard), when there is one to show. */ account?: ReactNode }) {
  const t = TX[lang];
  return (
    <main className="screen c2-screen me-screen" data-me-screen="1">
      <h1 className="c2-title">{t.title}</h1>
      <ProfileCard lang={lang} s={settings} onChange={onChange} courseLevels={courseLevels} />
      {account}
      <div className="c2-gt">{t.you}</div>
      <Tile icon="badge" name={t.badges[0]} hint={t.badges[1]} onClick={onBadges} data="badges" />
      <Tile icon="find" name={t.level[0]} hint={t.level[1]} onClick={onFindLevel} data="placement" />
      <Tile icon="check" name={t.check[0]} hint={t.check[1]} onClick={onCheck} data="diagnostics" />
      <Tile icon="settings" name={t.settings[0]} hint={t.settings[1]} onClick={onSettings} data="settings" />
      <div className="c2-gt">{t.help}</div>
      <Tile icon="exams" name={REPORT_TX[lang].title} hint={t.report} onClick={() => openReportSheet('menu')} data="report" />
    </main>
  );
}
