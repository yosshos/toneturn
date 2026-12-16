// Me (SPEC-DESIGN-PASS §7.1): the profile card (picture, nickname, flag and country, Edit profile; under a hairline a
// level per course, never a "–"), a sign-in row when signed out, then You (Find my level, Settings) and Help (Report a
// problem). Badges live on Progress and the microphone check in Settings › Instruments & devices. Editing is one sheet.
import { useEffect, useState, type ReactNode } from 'react';
import type { Settings } from '../storage/progress';
import { Avatar, CountrySheet, PictureSheet } from './Profile';
import { countryName } from '../engine/country';
import { courseOf, type CourseId } from '../engine/courses';
import { Button, Card, GroupLabel, Row, RowIcon, Rows, Sheet, Stats } from './kit';
import { LineIcon } from './LineIcon';
import { LevelName } from './LevelName';
import { LevelText } from './LevelText';
import type { TrackLevelsView } from '../engine/trackLevels';
import { TrackPairs, isMulti } from './TrackParts';
import { openReportSheet, REPORT_TX } from './ReportProblem';

type Lang = 'en' | 'he';

const TX = {
  en: { title: 'Me', edit: 'Edit profile', noNick: 'No nickname yet', noFlag: 'No country', you: 'You', level: 'A short test per course', settings: ['Settings', 'Account, devices, sound, privacy'], help: 'Help', report: 'Something not working? Tell us', signIn: ['Sign in to save', 'Keep your progress on every device'], nick: 'Nickname', country: 'Country', photo: 'Photo', icon: 'Icon', note: 'Your photo is seen by friends only. Change it in Settings → Privacy.', save: 'Save' },
  he: { title: 'אני', edit: 'עריכת פרופיל', noNick: 'בלי כינוי עדיין', noFlag: 'בלי מדינה', you: 'עליך', level: 'בדיקה קצרה לכל קורס', settings: ['הגדרות', 'חשבון, ציוד, צליל, פרטיות'], help: 'עזרה', report: 'משהו לא עובד? ספרו לנו', signIn: ['התחברות לשמירה', 'ההתקדמות נשמרת בכל מכשיר'], nick: 'כינוי', country: 'מדינה', photo: 'תמונה', icon: 'סמל', note: 'התמונה גלויה לחברים בלבד. שינוי בהגדרות → פרטיות.', save: 'שמירה' },
} as const;

/** §7.1 wide: Me on the left (340 px) and Settings beside it, at the app's wide breakpoint. */
function useWide(q = '(min-width: 1100px)') {
  const [wide, setWide] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [q]);
  return wide;
}

/** Edit profile (§7.1): the picture with Photo / Icon, the nickname, the country, the privacy note, Save. */
function EditProfileSheet({ lang, s, onChange, onClose }: { lang: Lang; s: Settings; onChange: (p: Partial<Settings>) => void; onClose: () => void }) {
  const t = TX[lang];
  const [nick, setNick] = useState(s.nickname ?? '');
  const [sub, setSub] = useState<null | 'pic' | 'flag'>(null);
  return (
    <Sheet
      lang={lang}
      title={t.edit}
      onClose={onClose}
      data-edit-profile="1"
      actions={
        <Button
          size="lg"
          variant="primary"
          block
          onClick={() => {
            const n = nick.trim().slice(0, 24);
            if (n && n !== s.nickname) onChange({ nickname: n });
            onClose();
          }}
        >
          {t.save}
        </Button>
      }
    >
      <div className="me-edit-pic">
        <Avatar s={s} size={72} />
        <div className="me-edit-btns">
          <Button size="sm" variant="tonal" icon={<LineIcon k="photo" size={16} />} onClick={() => setSub('pic')}>
            {t.photo}
          </Button>
          <Button size="sm" variant="tonal" onClick={() => setSub('pic')}>
            {t.icon}
          </Button>
        </div>
      </div>
      <label className="me-field">
        <span>{t.nick}</span>
        <input value={nick} maxLength={24} dir="auto" onChange={(e) => setNick(e.target.value)} data-open-nick="1" />
      </label>
      <div className="me-field">
        <span>{t.country}</span>
        <Rows>
          <Row icon={<RowIcon k="flag" />} name={s.country ? countryName(s.country, lang) : t.noFlag} onClick={() => setSub('flag')} data-edit-country="1" />
        </Rows>
      </div>
      <p className="k-note">{t.note}</p>
      {sub === 'flag' && <CountrySheet lang={lang} current={s.country} onSave={(country) => onChange({ country })} onClose={() => setSub(null)} />}
      {sub === 'pic' && <PictureSheet lang={lang} s={s} onSave={onChange} onClose={() => setSub(null)} />}
    </Sheet>
  );
}

export function MeScreen({ lang, settings, onChange, courseLevels, courseTracks, onFindLevel, onSettings, account, signedIn, onSignIn, settingsPane }: { lang: Lang; settings: Settings; onChange: (p: Partial<Settings>) => void; courseLevels?: Record<string, number | null>; /** SPEC-MULTI-TRACK §2.7: my courses with tracks (CourseLevels courseTrackViewsOf); two or more tracks show each track's level. */ courseTracks?: Record<string, TrackLevelsView>; /** Kept for callers: Badges moved to Progress. */ onBadges?: () => void; onFindLevel: () => void; /** Kept for callers: the check moved to Settings › Instruments & devices. */ onCheck?: () => void; onSettings: () => void; /** The sign-in card (Settings' AccountCard), when there is one to show. */ account?: ReactNode; signedIn?: boolean; onSignIn?: () => void; /** §7.1 wide: Settings, shown beside Me on a computer. */ settingsPane?: ReactNode }) {
  const t = TX[lang];
  const s = settings;
  const [edit, setEdit] = useState(false);
  const courses = (s.courses ?? ['ear']) as CourseId[];
  const two = useWide() && !!settingsPane;
  /** A course's level line: its tracks in short form ("Classical 5 · Jazz 3") with two or more tracks, else as before. */
  const levelOf = (c: CourseId): ReactNode => {
    const v = courseTracks?.[c];
    if (isMulti(v)) {
      return (
        <span className="me-trk" data-me-tracks={c}>
          <TrackPairs view={v} lang={lang} />
        </span>
      );
    }
    const n = courseLevels?.[c];
    return n !== null && n !== undefined ? <LevelName n={n} lang={lang} /> : <LevelText k="noLevel" lang={lang} />;
  };
  const me = (
    <main className="screen c2-screen me-screen" data-me-screen="1">
      <h1 className="c2-title">{t.title}</h1>
      <Card className="me-profile" data-profile="1">
        <div className="me-pc">
          <button type="button" className="me-avatar" onClick={() => setEdit(true)} aria-label={t.edit}>
            <Avatar s={s} size={64} />
            <span className="me-pencil" aria-hidden="true">
              <LineIcon k="pencil" size={12} />
            </span>
          </button>
          <span className="me-pc-tx">
            <b dir="auto">{s.nickname ?? t.noNick}</b>
            <small>{s.country ? countryName(s.country, lang) : t.noFlag}</small>
          </span>
          <Button size="sm" variant="tonal" onClick={() => setEdit(true)} data-edit-profile-open="1">
            {t.edit}
          </Button>
        </div>
        {courseLevels && courses.length > 0 && (
          <div className="me-courses">
            <Stats
              items={courses.slice(0, 3).map((c) => ({
                id: c,
                label: courseOf(c).short[lang],
                value: levelOf(c),
              }))}
            />
            {courses.length > 3 && (
              <div className="me-more">
                <Stats items={courses.slice(3).map((c) => ({ id: c, label: courseOf(c).short[lang], value: levelOf(c) }))} />
              </div>
            )}
          </div>
        )}
      </Card>
      {account}
      {signedIn === false && onSignIn && (
        <Rows>
          <Row icon={<RowIcon k="account" />} name={t.signIn[0]} hint={t.signIn[1]} onClick={onSignIn} data-me="signin" />
        </Rows>
      )}
      <GroupLabel>{t.you}</GroupLabel>
      <Rows>
        <Row icon={<RowIcon k="find" />} name={<LevelText k="findLevel" lang={lang} />} hint={t.level} onClick={onFindLevel} data-me="placement" />
        {!two && <Row icon={<RowIcon k="settings" />} name={t.settings[0]} hint={t.settings[1]} onClick={onSettings} data-me="settings" />}
      </Rows>
      <GroupLabel>{t.help}</GroupLabel>
      <Rows>
        <Row icon={<RowIcon k="support" />} name={REPORT_TX[lang].title} hint={t.report} onClick={() => openReportSheet('menu')} data-me="report" />
      </Rows>
      {edit && <EditProfileSheet lang={lang} s={s} onChange={onChange} onClose={() => setEdit(false)} />}
    </main>
  );
  if (!two) return me;
  return (
    <div className="me-two" data-me-two="1">
      {me}
      <div className="me-two-set">{settingsPane}</div>
    </div>
  );
}
