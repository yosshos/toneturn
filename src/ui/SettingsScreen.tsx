import { RATED_COURSES } from '../engine/channelPlan';
import { AccountSafety } from './AccountSafety';
import { setShareOnServer } from '../cloud/account';
import { isCapped } from '../engine/privacy';
import { RatingRow } from './CourseStart';
import { APP_VERSION } from '../version';
import { InstrumentArt } from './InstrumentArt';
import { RecordingSettings } from './Recordings';
import { PracticeCaptureSettings } from './PracticeCaptureSettings';
import { Glyph, glyphForEmoji } from './Glyph';
import { Icon } from './icons';
import { LineIcon } from './LineIcon';
import { REGISTRATIONS } from '../audio/organ';
import { defaultPacks, GOAL_NAMES, GOALS, PACKS, type Goal } from '../engine/path';
import { courseOf, JAZZ_FOCUS_COURSES, type CourseId } from '../engine/courses';
import { toggleJazzFocus } from '../engine/jazzFold';
import { focusOf, tracksOf, withFocus } from '../engine/styleFocus';
import { hasTracks } from '../engine/styles';
import { TrackPicker } from './TrackPicker';
import { StyleChips } from './StyleChips';
import { TUNINGS } from '../engine/fretboard';
import type { libraryCredits } from '../content/classicalLibrary';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { displayNote, pc, spokenNote } from '../engine/pitch';
import type { Strings } from '../i18n/strings';
import { KOKORO_MB, type KokoroStatus } from '../speech/kokoro/decide';
import { useNarratorStatus, useTalk } from './TalkToggle';
import { DEFAULT_SOUND, bassTuningOf, namingFor, type Settings } from '../storage/progress';
import { PaceCard } from './PaceCard';
import { FingerCoachCard } from './FingerCoachCard';
import { clampDaily, DAILY, dailyMinutesOf, practiceDaysOf, WEEK_DAYS, weeklyGoalMin } from '../engine/practiceSession';
import { Note } from './bits';
import { previewText } from '../speech/voice/preview';
import { piano, tts } from './services';
import { listMics } from '../speech/mic';
import { APP_THEMES, appearanceOf } from './themes';
import { GT } from '../i18n/guitarText';
import { baseOf, LOCALES, offeredLocales, type LocaleCode } from '../i18n/locales';
import { midi } from '../speech/midi';
import { inputStatusText, midiPrefOf, type MidiPref } from '../speech/inputSource';
import { useInputDecision } from './InputSource';
import { LatencyCalibrate } from './LatencyCalibrate';
import { AudioOutputPicker } from './AudioOutput';
import { LiveLatencySetting, MidiIosNote, SoundQualitySetting } from './SoundQuality';
import { GroupLabel, Row, RowIcon, Rows } from './kit';
import { DevicesPanel } from './Diagnostics';
import { ImageCreditsRow } from './ImageCredits';
import type { Ratings } from '../engine/rating';
import { DEFAULT_PRIVACY, effectivePrivacy, type Preset, type Privacy, type Who } from '../engine/privacy';
import { BlockedList } from './Community';
import { cloudConfigured } from '../cloud/cloud';
import { setDated } from '../engine/datedLog';
import { NotationSettings } from './NotationSettings';
import { HAND_SPAN_DEFAULT, HAND_SPAN_NAME, HAND_SPANS, type HandSpan } from '../engine/piece/accept';
import { keyboardPiecesIn } from '../engine/registry';

interface Props {
  t: Strings;
  settings: Settings;
  onChange: (p: Partial<Settings>) => void;
  onBack: () => void;
  account?: ReactNode;
  /** Take the intake questionnaire again. */
  onIntake?: () => void;
  /** Open the mixer (levels, EQ, effects per channel). */
  onMixer?: () => void;
  /** Plans and prices (0.54). */
  onPlans?: () => void;
  /** What's inside: the depth page (src/partner/Depth.tsx). */
  onDepth?: () => void;
  /** The owner's control panel (admins only). */
  onAdmin?: () => void;
  /** My ratings: the profile card shows my level in each course. */
  ratings?: Ratings;
  /** PM §6.4: the shown level of each of my courses (courseProgress.courseLevelsOf). */
  courseLevels?: Record<string, number | null>;
  /** The piano course's measured reading level (the cursor hint's threshold, notationPrefs.ts). */
  readingLevel?: number | null;
  /** §7.1 wide: shown beside Me (the phone layout in a pane: hub, then a category with a back arrow). */
  embedded?: boolean;
}

/** SPEC-PRACTICE-SESSION §7: Practice — the daily practice length (5–180, steps of 5) and practice days a week (3–7). */
function PracticeLength({ lang, s, onChange }: { lang: 'he' | 'en'; s: Settings; onChange: (p: Partial<Settings>) => void }) {
  const he = lang === 'he';
  const m = dailyMinutesOf(s);
  const days = practiceDaysOf(s);
  const goal = weeklyGoalMin(s);
  const goalText = goal < 60 ? (he ? `${goal} דק׳` : `${goal} min`) : goal % 60 === 0 ? (he ? `${goal / 60} שע׳` : `${goal / 60} h`) : he ? `${Math.floor(goal / 60)} שע׳ ${goal % 60} דק׳` : `${Math.floor(goal / 60)} h ${goal % 60} min`;
  return (
    <section className="k-card set-k" data-practice-settings="1">
      <h2>{he ? 'אימון' : 'Practice'}</h2>
      <div className="field-row">
        <span>{he ? 'אימון יומי' : 'Daily practice'}</span>
        <span className="row" style={{ gap: 8, alignItems: 'center' }} dir="ltr">
          <button type="button" className="icon-btn" onClick={() => onChange(setDated(s, { dailyMinutes: clampDaily(m - DAILY.step) }))} disabled={m <= DAILY.min} aria-label="−5" data-daily-minus="1">
            <Icon k="minus" size={16} />
          </button>
          <b dir="auto" data-daily-minutes={m} style={{ minWidth: '5em', textAlign: 'center' }}>
            {m} {he ? 'דק׳' : 'min'}
          </b>
          <button type="button" className="icon-btn" onClick={() => onChange(setDated(s, { dailyMinutes: clampDaily(m + DAILY.step) }))} disabled={m >= DAILY.max} aria-label="+5" data-daily-plus="1">
            <Icon k="plus" size={16} />
          </button>
        </span>
      </div>
      <Seg
        label={he ? 'ימי אימון בשבוע' : 'Practice days a week'}
        hint={he ? `יעד שבועי: ${goalText}` : `Weekly goal: ${goalText}`}
        value={String(days)}
        options={Array.from({ length: WEEK_DAYS.max - WEEK_DAYS.min + 1 }, (_, i) => String(WEEK_DAYS.min + i)).map((n) => [n, n] as [string, string])}
        onChange={(v) => onChange({ practiceDays: Number(v) })}
      />
      {/* docs/BUILD-DA-SLICE-1.md: the new daily workout (piano, guitar, bass) or the classic one as the fallback */}
      <Seg
        label={he ? 'האימון היומי' : 'Daily workout'}
        hint={he ? 'החדש מחלק את הזמן בין כל המיומנויות; הקלאסי הוא האימון הקודם' : 'The new one splits the time across every skill; the classic one is the previous workout'}
        value={s.dailyPlan === 'classic' ? 'classic' : 'new'}
        options={[['new', he ? 'חדש' : 'New'], ['classic', he ? 'קלאסי' : 'Classic']]}
        onChange={(v) => onChange({ dailyPlan: v === 'classic' ? 'classic' : 'new' })}
      />
    </section>
  );
}

function Seg<T extends string>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: ReactNode;
  value: T;
  options: [T, ReactNode][];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="seg-field">
      <legend>{label}</legend>
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
            {l}
          </button>
        ))}
      </div>
      {hint && <p className="field-hint">{hint}</p>}
    </fieldset>
  );
}

/** The Kokoro voice's status line (0.65): calm wording — when it can't run, lines are simply shown to read. */
function kokoroLine(k: KokoroStatus, lang: 'he' | 'en'): string {
  const he = lang === 'he';
  // 0.66: lesson lines are pre-recorded in the same voice; the on-device model only runs where it's fast (WebGPU).
  const rec = he ? 'קול Kokoro · שורות השיעורים מוקלטות מראש ונטענות לפי הצורך' : 'Kokoro voice · lesson lines are pre-recorded and load as needed';
  if (k.state === 'off') return `${rec}. ${he ? 'שורות אחרות: על המכשיר כשהוא מהיר מספיק, אחרת לקריאה.' : 'Other lines: made on this device when it’s fast enough, otherwise shown to read.'}`;
  const name = he ? `${rec}. על המכשיר` : `${rec}. On this device`;
  if (k.state === 'downloading' && k.pct >= 100) return `${name} · ${he ? 'מתכונן…' : 'getting ready…'}`;
  if (k.state === 'downloading') return `${name} · ${he ? 'מוריד' : 'downloading'} ${k.pct}%${k.mb ? ` ${he ? 'מתוך' : 'of'} ${k.mb} MB` : ''}`;
  if (k.state === 'ready') return `${name} · ${he ? 'מוכן' : 'ready'}`;
  if (k.state === 'unavailable') return `${name} · ${he ? 'לא זמין כרגע במכשיר הזה — השורות מוצגות לקריאה' : 'not available on this device right now — lines are shown to read'}`;
  const size = `${KOKORO_MB.q8}–${KOKORO_MB.fp32} MB`;
  return `${name} · ${he ? `נטען בפעם הראשונה שהוא מדבר (${size} לפי המכשיר, פעם אחת)` : `loads the first time it speaks (${size} depending on the device, once)`}`;
}

/** Settings → My path (spec AF D4): goal, areas, packs, modes, hidden topics, rebuild; stats sharing (spec AG S9). */
function MyPath({ t, s, onChange }: { t: Strings; s: Settings; onChange: (p: Partial<Settings>) => void }) {
  const lang = s.uiLang;
  const q = t.intake;
  const plays = ((s.intake as { plays?: string[] } | null | undefined)?.plays ?? []) as string[];
  const packs = s.pathPacks ?? defaultPacks(s.track ?? 'hobby', plays, s.goal ?? 'general');
  const L = lang === 'en' ? { title: 'My path', goal: 'Goal', rebuild: 'Rebuild my path', rebuilt: 'Your next unit will be built again.', share: 'Share my stats with friends', shareNames: { levels: 'Levels only', activity: 'Levels and activity', nothing: 'Nothing' } } : { title: 'המסלול שלי', goal: 'מטרה', rebuild: 'לבנות מחדש את המסלול', rebuilt: 'היחידה הבאה תיבנה מחדש.', share: 'לשתף את הנתונים שלי עם חברים', shareNames: { levels: 'רק רמות', activity: 'רמות ופעילות', nothing: 'כלום' } };
  const [note, setNote] = useState<string | null>(null);
  return (
    <section className="k-card set-k my-path" data-my-path="1">
      <h2>{L.title}</h2>
      <label className="field-row">
        <span>{L.goal}</span>
        <select
          value={s.goal ?? 'general'}
          onChange={(e) => {
            const goal = e.target.value as Goal;
            // 0.67: the exam goal is the Ear course's exam-prep mode (on with it, off when leaving it).
            // SPEC-JAZZ-FOLD: the jazz goal turns jazz focus on in Ear (the Jazz course is now a mode).
            onChange({ goal, pathPacks: undefined, ...(goal === 'exam' ? { examPrep: true } : s.goal === 'exam' ? { examPrep: false } : {}), ...(goal === 'jazz' ? { jazzFocus: toggleJazzFocus(s, 'ear', true) } : {}) });
          }}
        >
          {GOALS.map((g) => (
            <option key={g} value={g}>
              <Glyph kind={glyphForEmoji(GOAL_NAMES[g].icon)} color="#A78BFA" size={28} /> {GOAL_NAMES[g][lang]}
            </option>
          ))}
        </select>
      </label>
      {/* SPEC-PATH-ROLE §6 Q3 (owner 2026-11-14): who picks what is new. */}
      <div className="field-row path-mode" data-path-mode={s.pathMode ?? 'guide'}>
        <span>{lang === 'he' ? 'מסלול' : 'Path'}</span>
        <div className="seg" role="radiogroup" aria-label={lang === 'he' ? 'מסלול' : 'Path'}>
          {(['guide', 'choose'] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={(s.pathMode ?? 'guide') === m} className={`chip small ${(s.pathMode ?? 'guide') === m ? 'on' : ''}`} data-path-mode-opt={m} onClick={() => onChange({ pathMode: m })}>
              {m === 'guide' ? (lang === 'he' ? 'הדריכו אותי' : 'Guide me') : lang === 'he' ? 'אני בוחר' : 'I choose'}
            </button>
          ))}
        </div>
      </div>
      <p className="field-hint" dir="auto">
        {(s.pathMode ?? 'guide') === 'guide'
          ? lang === 'he'
            ? 'האימון היומי כולל צעד חדש מהמסלול.'
            : 'Your daily workout includes the next new step.'
          : lang === 'he'
            ? 'בלי בלוק חדש: חיזוק וחזרה. המסלול מתמלא ממה שאתם עושים.'
            : 'No New block: strengthen and review. The path fills in from what you do.'}
      </p>
      <label className="toggle-row" data-exam-prep-setting="1">
        <input type="checkbox" checked={!!s.examPrep} onChange={(e) => onChange({ examPrep: e.target.checked })} />
        <span>{lang === 'he' ? 'הכנה לבגרות (בקורס שמיעה ותיאוריה)' : 'Exam prep (in the Ear & theory course)'}</span>
      </label>
      {/* SPEC-MULTI-TRACK §2.9 (MT2): the course settings' Tracks row — a course with tracks picks them (the ordered record,
          first = main); the style chips stay only for courses without a track table */}
      {(s.courses ?? []).some((c) => hasTracks(c)) && (
        <>
          <h3 className="intake-sub" data-tracks-setting="1">{lang === 'he' ? 'מסלולים' : 'Tracks'}</h3>
          <div className="style-focus-list">
            {(s.courses ?? []).filter((c) => hasTracks(c)).map((c) => (
              <div key={c} className="field-col" data-tracks-course={c}>
                <TrackPicker course={c} lang={lang} value={tracksOf(s, c)} onChange={(r) => onChange({ courseTracks: { ...(s.courseTracks ?? {}), [c]: r } })} />
              </div>
            ))}
          </div>
        </>
      )}
      {/* SPEC-STYLE-FOCUS §3 (was jazz focus, the piano emphasis, the guitar add-ons and the bass track): per course,
          the main style and up to two more — changeable any time; progress is never lost, only the weights change. */}
      {(s.courses?.length ? s.courses : (['ear'] as CourseId[])).some((c) => JAZZ_FOCUS_COURSES.includes(c) && !hasTracks(c)) && (
        <>
          <h3 className="intake-sub">{lang === 'he' ? 'הסגנונות שלי' : 'My styles'}</h3>
          <p className="field-hint" dir="auto">{lang === 'he' ? 'משנה את המשקל באימון ובמסלול, לא את הגישה: כל הסגנונות פתוחים.' : 'Changes the weight in the workout and the path, not the access: every style is open.'}</p>
          <div className="style-focus-list" data-style-focus-setting="1">
            {(s.courses?.length ? s.courses : (['ear'] as CourseId[])).filter((c) => JAZZ_FOCUS_COURSES.includes(c) && !hasTracks(c)).map((c) => (
              <div key={c} className="field-col" data-style-focus-course={c}>
                <b>{courseOf(c).short[lang]}</b>
                <StyleChips course={c} lang={lang} focus={focusOf(s, c)} onChange={(f) => onChange({ styleFocus: withFocus(s, c, f) })} title={false} />
              </div>
            ))}
          </div>
        </>
      )}
      <h3 className="intake-sub">{q.leavePacks}</h3>
      <div className="intake-chips">
        {PACKS.map((pk) => {
          const on = packs.includes(pk);
          return (
            <button key={pk} type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => onChange({ pathPacks: on ? packs.filter((x) => x !== pk) : [...packs, pk] })}>
              {q.packNames[pk]}
            </button>
          );
        })}
      </div>
      <h3 className="intake-sub">{q.leaveModes}</h3>
      <div className="intake-chips">
        <button type="button" className={`chip ${s.noSing ? 'on' : ''}`} aria-pressed={!!s.noSing} onClick={() => onChange({ noSing: !s.noSing })}>
          <Icon k="mute" /> {q.noSing}
        </button>
        <button type="button" className={`chip ${s.noMic ? 'on' : ''}`} aria-pressed={!!s.noMic} onClick={() => onChange({ noMic: !s.noMic })}>
          <Icon k="mic" /><Icon k="close" size={12} /> {q.noMic}
        </button>
      </div>
      <button
        type="button"
        className="k-btn k-sm k-ghost"
        onClick={() => {
          const units = s.pathFacts?.units ?? [];
          onChange({ pathFacts: { ...(s.pathFacts ?? {}), units: units.slice(0, -1) }, pathKeep: [] });
          setNote(L.rebuilt);
        }}
      >
        <Icon k="again" /> {L.rebuild}
      </button>
      {note && <p className="field-hint">{note}</p>}
      {/* SPEC-SOCIAL §2.1: young or unknown-age players cannot choose 'activity'; the server stores the choice and caps it */}
      <Seg
        label={L.share}
        value={isCapped(s.birthYear) && s.shareStats === 'activity' ? 'levels' : (s.shareStats ?? 'levels')}
        options={(isCapped(s.birthYear) ? (['levels', 'nothing'] as const) : (['levels', 'activity', 'nothing'] as const)).map((k) => [k, L.shareNames[k]] as [typeof k, string])}
        onChange={(shareStats) => {
          onChange({ shareStats });
          void setShareOnServer(shareStats).then((v) => v && v !== shareStats && onChange({ shareStats: v }));
        }}
      />
      {!s.birthYear && <p className="field-hint">{lang === 'he' ? 'הוסיפו שנת לידה כדי לשתף פעילות.' : 'Add your birth year to share activity.'}</p>}
    </section>
  );
}

/** Phase 6 (SPEC-EAR-AND-READING §8.3): the active instrument course's two self-ratings (by ear, from notes), 1–5. */
function ChannelSelfCard({ lang, s, onChange }: { lang: 'he' | 'en'; s: Settings; onChange: (p: Partial<Settings>) => void }) {
  const course = s.activeCourse;
  if (!course || !(RATED_COURSES as readonly string[]).includes(course)) return null;
  const he = lang === 'he';
  const v = s.channelSelf?.[course] ?? {};
  const set = (p: Partial<typeof v>) => onChange({ channelSelf: { ...(s.channelSelf ?? {}), [course]: { ...v, ...p } } });
  return (
    <section className="k-card set-k set-rates" data-channel-self={course}>
      <h2>{he ? 'משמיעה ומתווים' : 'By ear and from notes'}</h2>
      <p className="field-hint">{he ? 'ההערכה שלכם, 1 עד 5. המדידה מהנגינות מחליפה אותה בהדרגה.' : 'Your own estimate, 1 to 5. Measured takes replace it step by step.'}</p>
      <RatingRow id="ear" lang={lang} label={he ? 'לנגן משמיעה' : 'Playing by ear'} value={v.ear} onPick={(ear) => set({ ear })} />
      <RatingRow id="reading" lang={lang} label={he ? 'לנגן מתווים' : 'Playing from notes'} value={v.reading} onPick={(reading) => set({ reading })} />
    </section>
  );
}

export function SettingsScreen({ t, settings: s, onChange, onBack, account, onIntake, onMixer, onPlans, onAdmin, onDepth, readingLevel = null, embedded }: Props) {
  const [talk, setTalkOn] = useTalk();
  const kokoro = useNarratorStatus();
  const [busy, setBusy] = useState(false);

  const langs: ['he' | 'en', string][] = [
    ['en', t.english],
    ['he', t.hebrew],
  ];
  const narr = s.outputLang;

  const bb = pc('Bb');
  const uiNaming = namingFor(s.naming, s.uiLang);
  const narrNaming = namingFor(s.naming, narr);

  // The preview is always English (the only spoken language); the first one waits for the voice to load.
  const preview = () => {
    void piano.unlock().catch(() => {}); // inside the tap: recordings play through the app's audio (files.ts)
    tts.unlock();
    const en = namingFor(s.naming, 'en');
    const text = previewText(en); // pre-recorded (src/speech/voice/lines.ts)
    tts.force = true; // a preview speaks even in reading mode
    setBusy(true);
    const done = tts.speak(text, 'en', new AbortController().signal);
    tts.force = false;
    void done.catch(() => {}).finally(() => setBusy(false));
  };

  const lang = s.uiLang;
  const G = GROUPS;
  const wide = useWide() && !embedded;
  // SPEC-INPUT-SOURCE R2: every place that names the input says what is connected now, never the setting's label
  const inputNow = useInputDecision('keys');
  const inputLine = inputStatusText(inputNow, lang === 'he' ? 'he' : 'en');
  const hashId = typeof location !== 'undefined' ? /^#\/settings\/(\w+)/.exec(location.hash)?.[1] : undefined;
  const [active, setActive] = useState<string>(hashId ?? '');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const on = () => {
      const m = /^#\/settings\/(\w+)/.exec(location.hash);
      if (m) setActive(m[1]);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const NAV: { id: string; title: string; sub: string }[] = [
    { id: 'account', title: t.account, sub: G.account[lang] },
    { id: 'privacy', title: G.privacy.title[lang], sub: G.privacy.sub[lang] },
    { id: 'language', title: G.language.title[lang], sub: G.language.sub[lang] },
    { id: 'learning', title: G.learning.title[lang], sub: G.learning.sub[lang] },
    { id: 'instrument', title: t.instrumentTitle, sub: G.instrument[lang] },
    { id: 'midi', title: G.midi.title[lang], sub: inputLine },
    { id: 'input', title: G.input.title[lang], sub: G.input.sub[lang] },
    { id: 'sound', title: G.sound.title[lang], sub: G.sound.sub[lang] },
    { id: 'display', title: G.display.title[lang], sub: G.display.sub[lang] },
  ];
  const q = query.trim().toLowerCase();
  const shownNav = q ? NAV.filter((x) => `${x.title} ${x.sub}`.toLowerCase().includes(q)) : NAV;
  // 0.61 (SPEC-REDESIGN, settings iteration 3): five sections, each row showing what is set now; the nine groups
  // live inside them. Deep links (#/settings/<group>) open the section that holds the group.
  const he = lang === 'he';
  const instName = s.instrument ? t.instrumentNames[s.instrument] : he ? 'לא נבחר' : 'Not set';
  const apName = APP_THEMES.find((x) => x.id === appearanceOf(s.theme))?.name[lang] ?? '';
  // SPEC-DESIGN-PASS §7.2: seven categories, each a Paper glyph in a soft square with what is set now as its hint
  const langName = (l: string | undefined) => (l === 'he' ? (he ? 'עברית' : 'Hebrew') : he ? 'אנגלית' : 'English');
  const SECS: { id: string; groups: string[]; title: string; values: string; icon: string }[] = [
    { id: 'me', groups: ['account'], title: he ? 'פרופיל וחשבון' : 'Profile & account', values: [s.nickname, he ? 'כניסה, אבטחה, מנויים' : 'Sign-in, safety, plans'].filter(Boolean).join(' · '), icon: 'account' },
    { id: 'learn', groups: ['learning'], title: he ? 'אימון' : 'Practice', values: he ? `יעד יומי ${dailyMinutesOf(s)} דק׳` : `Daily goal ${dailyMinutesOf(s)} min`, icon: 'practice' },
    { id: 'inst', groups: ['devices', 'instrument', 'midi', 'input'], title: he ? 'כלים וציוד' : 'Instruments & devices', values: `${instName} · ${inputLine}`, icon: 'devices' },
    { id: 'sound', groups: ['sound'], title: he ? 'צליל' : 'Sound', values: `${he ? 'עוצמה' : 'Volume'} ${Math.round((s.volume ?? 0.9) * 100)}%`, icon: 'speaker' },
    { id: 'display', groups: ['language', 'display'], title: he ? 'תצוגה ושפה' : 'Display & language', values: `${langName(s.uiLang)} · ${apName}`, icon: 'display' },
    { id: 'privacy', groups: ['privacy'], title: he ? 'פרטיות ונתונים' : 'Privacy & data', values: he ? 'מי רואה מה, הקלטות, נתונים' : 'Who sees what, recordings, data', icon: 'privacy' },
    { id: 'about', groups: ['about'], title: he ? 'אודות' : 'About', values: he ? `גרסה ${APP_VERSION}` : `Version ${APP_VERSION}`, icon: 'about' },
  ];
  const secOf = (g: string | undefined) => SECS.find((x) => g && x.groups.includes(g))?.id ?? null;
  const [sec, setSec] = useState<string | null>(() => secOf(hashId) ?? (wide ? 'me' : null));
  useEffect(() => {
    if (wide && !sec) setSec('me');
  }, [wide, sec]);
  useEffect(() => {
    const to = secOf(active);
    if (to) setSec(to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  // SPEC-DESIGN-PASS §7.3: the category shows the device check and My instruments; an instrument's settings group
  // (instrument / midi / input) opens under its row, from the row, a deep link (#/settings/midi) or a search.
  const DEV_GROUPS = ['instrument', 'midi', 'input'];
  const tuningName = (neck: 'guitar' | 'bass') => {
    const list = TUNINGS.filter((x) => x.instrument === neck);
    const cur = neck === 'bass' ? bassTuningOf(s) : s.tuning;
    return (list.find((x) => x.id === cur) ?? list[0])?.name[lang] ?? '';
  };
  const myCourses = (s.courses?.length ? s.courses : ['ear']) as CourseId[];
  const midiNow = midi.devices[0];
  const midiHint = midiNow ? `MIDI: ${midiNow}` : he ? 'MIDI: לא מחוברת' : 'MIDI: not connected';
  type MyInst = { id: string; icon: string; name: string; hint: string; group: string };
  // one row per course instrument, each opening the settings group that holds its device (exhaustive per course)
  const ROW_OF: Record<CourseId, { group: 'midi' | 'instrument' | 'input'; icon: string; hint: () => string } | null> = {
    ear: null,
    keys: { group: 'midi', icon: 'piano', hint: () => `${midiHint} · ${he ? 'השהיה, אוקטבה, פדל' : 'latency, octave, pedal'}` },
    drums: { group: 'midi', icon: 'drums', hint: () => `${midiHint} · ${he ? 'מפת התופים' : 'kit map'}` },
    guitar: { group: 'instrument', icon: 'guitar', hint: () => `${tuningName('guitar')} · ${he ? 'יד, צליל' : 'hand, sound'}` },
    bass: { group: 'instrument', icon: 'bass', hint: () => `${tuningName('bass')} · ${he ? 'יד, צליל' : 'hand, sound'}` },
    voice: { group: 'input', icon: 'voice', hint: () => (he ? `מיקרופון · סבילות ±${s.echoTolerance ?? 80}¢` : `Microphone · tolerance ±${s.echoTolerance ?? 80}¢`) },
  };
  const courseRows: MyInst[] = myCourses.flatMap((c) => {
    const r = ROW_OF[c];
    return r ? [{ id: c, icon: r.icon, name: courseOf(c).short[lang], hint: r.hint(), group: r.group }] : [];
  });
  const myInstruments: MyInst[] = [
    ...courseRows,
    ...(!courseRows.some((x) => x.group === 'instrument') ? [{ id: 'answers', icon: 'practice', name: he ? 'הכלי והתשובות' : 'Instrument & answers', hint: `${instName} · ${he ? 'איך עונים, אוזניות' : 'how to answer, headphones'}`, group: 'instrument' }] : []),
    ...(!courseRows.some((x) => x.group === 'input') ? [{ id: 'mic', icon: 'mic', name: he ? 'מיקרופון ותזמון' : 'Microphone & timing', hint: inputLine, group: 'input' }] : []),
  ];
  const shownGroups = q
    ? [...shownNav.map((x) => x.id), ...(shownNav.some((x) => DEV_GROUPS.includes(x.id)) ? ['devices'] : [])]
    : sec === 'inst'
      ? ['devices', ...(DEV_GROUPS.includes(active) ? [active] : [])]
      : (SECS.find((x) => x.id === sec)?.groups ?? []);

  return (
    <PaneCtx.Provider value={{ wide: wide || (!q && !!sec && shownGroups.length === 1), desk: wide, active, groups: shownGroups }}>
    <main className={`panel-screen settings ${wide ? 'settings-wide' : ''}${embedded ? ' settings-embedded' : ''}`}>
      {/* On a phone a category is its own page: the back arrow returns to the hub, the title is the category's. */}
      <header className="screen-head">
        {!wide && sec && !q ? (
          <button className="icon-btn set-back" onClick={() => setSec(null)} aria-label={t.back} data-set-back="1">
            <Icon k="back" />
          </button>
        ) : embedded ? null : (
          <button className="icon-btn" onClick={onBack} aria-label={t.back}>
            <Icon k="back" />
          </button>
        )}
        <h1>{!wide && sec && !q ? SECS.find((x) => x.id === sec)?.title : t.settings}</h1>
      </header>

      {(wide || !sec) && (
        <nav className="set-hub" aria-label={t.settings} data-settings-nav="1">
          <input className="set-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={he ? 'חיפוש הגדרה…' : 'Search settings…'} aria-label={he ? 'חיפוש בהגדרות' : 'Search settings'} />
          {!q && (
            <Rows className="set-secs">
              {SECS.map((x) => (
                <Row key={x.id} className={`set-sec${wide && sec === x.id ? ' on' : ''}`} icon={<RowIcon k={x.icon} />} name={x.title} hint={x.values} onClick={() => setSec(x.id)} data-set-nav={x.id} />
              ))}
            </Rows>
          )}
        </nav>
      )}
      {(wide || sec || q) && (
      <div className="set-groups">
        <Group id="account" icon={<SetIcon k="account" />} title={t.account} sub={G.account[lang]}>
          <section className="k-card set-k set-account">{account}</section>
          <AccountSafety lang={lang} s={s} />
          {(onPlans || onAdmin) && (
            <Rows>
              {onPlans && <Row icon={<RowIcon k="plans" />} name={lang === 'he' ? 'מנויים ומחירים' : 'Plans & prices'} onClick={onPlans} data-open-plans="1" />}
              {onAdmin && <Row icon={<RowIcon k="admin" />} name={lang === 'he' ? 'ניהול (מנהל)' : 'Admin'} onClick={onAdmin} data-open-admin="1" />}
            </Rows>
          )}
        </Group>

        <Group id="privacy" icon={<SetIcon k="privacy" />} title={G.privacy.title[lang]} sub={G.privacy.sub[lang]}>
          <PrivacySettings lang={lang} s={s} onChange={onChange} />
          <RecordingSettings lang={lang} s={s} onChange={onChange} />
          <PracticeCaptureSettings lang={lang} s={s} onChange={onChange} />
        </Group>

        <Group id="language" icon={<SetIcon k="language" />} title={G.language.title[lang]} sub={G.language.sub[lang]}>
          <section className="k-card set-k">
            <h2>{t.secLanguage}</h2>
            {/* docs/SPEC-I18N.md: ten screen languages; Hebrew and English are written in the app, the rest are
                translated (beta until a native speaker reads them) and run on English underneath */}
            <label className="field-row">
              <span>{t.settingsUi}</span>
              <select
                value={s.locale ?? s.uiLang}
                data-ui-locale="1"
                onChange={(e) => {
                  const locale = e.target.value as LocaleCode;
                  const uiLang = baseOf(locale);
                  // the answer language follows the screen unless the player picked another one
                  onChange({ uiLang, locale, ...(s.inputLang === (s.locale ?? s.uiLang) || s.inputLang === s.uiLang ? { inputLang: locale } : {}), ...(s.outputLang === s.uiLang ? { outputLang: uiLang } : {}) });
                }}
              >
                {LOCALES.filter((l) => offeredLocales().includes(l) || l.code === s.locale).map((l) => (
                  <option key={l.code} value={l.code} translate="no" lang={l.tag}>
                    {l.beta ? `${l.name} (beta)` : l.name}
                  </option>
                ))}
              </select>
            </label>
            {/* Spoken answers work in every offered language (engine/speechLocale.ts); default = the screen's */}
            <label className="field-row">
              <span>{t.settingsSpeakIn}</span>
              <select value={s.inputLang} data-input-lang="1" onChange={(e) => onChange({ inputLang: e.target.value as LocaleCode })}>
                {LOCALES.filter((l) => offeredLocales().includes(l) || l.code === s.inputLang).map((l) => (
                  <option key={l.code} value={l.code} translate="no" lang={l.tag}>
                    {l.beta ? `${l.name} (beta)` : l.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="field-hint">{t.answerLangHint}</p>
            <Seg label={t.settingsListen} value={s.outputLang} options={langs} onChange={(outputLang) => onChange({ outputLang })} />
          </section>

          <section className="k-card set-k">
            <h2>{t.secNotes}</h2>
            <Seg
              label={t.settingsNaming}
              hint={s.naming === 'auto' ? t.namingAutoHint : undefined}
              value={s.naming}
              options={[
                ['auto', t.namingAuto],
                ['letter', t.namingLetter],
                ['solfege', t.namingSolfege],
              ]}
              onChange={(naming) => onChange({ naming })}
            />
            <p className="example" aria-live="polite">
              <span className="ex-label">{t.example}:</span> <Note>{displayNote(bb, uiNaming, s.uiLang)}</Note> ·{' '}
              <Icon k="speaker" />{' '}
              <bdi lang={narr} dir={narr === 'he' ? 'rtl' : 'ltr'} className="spoken-ex">
                {spokenNote(bb, narrNaming, narr)}
              </bdi>
            </p>
          </section>

          <section className="k-card set-k">
            <h2>{t.secVoice}</h2>
            {/* 0.65 (owner): one English voice, Kokoro, made on the device; Hebrew is read (typed text). No OS voice picker. */}
            <label className="toggle-row">
              <input type="checkbox" checked={talk} onChange={(e) => setTalkOn(e.target.checked)} data-narrator-toggle="1" />
              <span>{lang === 'he' ? 'להשתמש בקריינית (באנגלית)' : 'Use the narrator'}</span>
            </label>
            <p className="field-hint" data-kokoro={kokoro.state} aria-live="polite">
              {kokoroLine(kokoro, lang)}
            </p>
            {narr === 'he' && <p className="field-hint">{lang === 'he' ? 'בעברית אין קריינות: הטקסט מוקלד על המסך.' : 'Hebrew lines are read: the text types itself out on screen.'}</p>}
            <Seg
              label={lang === 'he' ? 'מהירות הקריינות' : 'Narration speed'}
              value={String(s.ttsRate ?? 1)}
              options={[
                ['0.85', lang === 'he' ? 'איטית' : 'Slow'],
                ['1', lang === 'he' ? 'רגילה' : 'Normal'],
                ['1.15', lang === 'he' ? 'מהירה' : 'Fast'],
              ]}
              onChange={(v) => onChange({ ttsRate: Number(v) })}
            />
            {talk && kokoro.state !== 'unavailable' && (
              <button className="k-btn k-sm k-tonal" onClick={preview} disabled={busy} data-narrator-preview="1">
                <Icon k="play" /> {t.preview}
              </button>
            )}
          </section>
        </Group>

        <Group id="learning" icon={<SetIcon k="learning" />} title={G.learning.title[lang]} sub={G.learning.sub[lang]}>
          {onIntake && (
            <section className="k-card set-k">
              <button className="k-btn k-md k-ghost" onClick={onIntake} data-intake-retake="1">
                {t.intake.retake}
              </button>
            </section>
          )}
          <MyPath t={t} s={s} onChange={onChange} />
          <PracticeLength lang={lang} s={s} onChange={onChange} />
          {/* L-155: the learning pace is automatic; only a reset (PaceCard) */}
          <PaceCard lang={lang} s={s} onChange={onChange} />
          {/* SPEC-FINGERING §14.6: right after PracticeLength, only with a piano or drums course */}
          {(s.courses ?? []).some((c) => c === 'keys' || c === 'drums') && <FingerCoachCard lang={lang} s={s} onChange={onChange} />}
          <section className="k-card set-k">
            {/* Zoom-out D #2c (owner 2026-12-01): the daily goal is minutes (Practice above); the XP goal is gone. */}
            <label className="toggle-row">
              <input type="checkbox" checked={s.miniLessons ?? true} onChange={(e) => onChange({ miniLessons: e.target.checked })} data-mini-setting="1" />
              <span>
                {t.miniSetting}
                <small className="field-hint"> — {t.miniSettingHint}</small>
              </span>
            </label>
            <Seg
              label={t.aidsLabel}
              hint={t.aidsHint}
              value={s.aids ?? 'auto'}
              options={[
                ['auto', t.aidsAuto],
                ['always', t.aidsAlways],
                ['never', t.aidsNever],
              ]}
              onChange={(aids) => onChange({ aids })}
            />
            <Seg
              label={t.timedScoring}
              hint={t.timedHint}
              value={s.timedScoring === null ? 'auto' : s.timedScoring ? 'on' : 'off'}
              options={[
                ['auto', t.timedAuto],
                ['on', t.timedOn],
                ['off', t.timedOff],
              ]}
              onChange={(v) => onChange({ timedScoring: v === 'auto' ? null : v === 'on' })}
            />
          </section>
        </Group>

        <Group id="devices" page icon={<SetIcon k="devices" />} title={he ? 'כלים וציוד' : 'Instruments & devices'} sub={he ? 'בדיקה, כלי הנגינה שלי' : 'Check, my instruments'}>
          <DevicesPanel
            settings={s}
            mine={
              <>
                <GroupLabel>{he ? 'כלי הנגינה שלי' : 'My instruments'}</GroupLabel>
                <Rows className="dv-mine" label={he ? 'כלי הנגינה שלי' : 'My instruments'}>
                  {myInstruments.map((x) => (
                    <Row key={x.id} icon={<RowIcon k={x.icon} />} name={x.name} hint={x.hint} onClick={() => (location.hash = `#/settings/${x.group}`)} className={active === x.group ? 'on' : undefined} data-my-instrument={x.id} />
                  ))}
                </Rows>
                    <Group id="instrument" icon={<SetIcon k="instrument" />} title={t.instrumentTitle} sub={G.instrument[lang]}>
                      <ChannelSelfCard lang={lang} s={s} onChange={onChange} />
                      <section className="k-card set-k">
                        <p className="field-hint">{t.instrumentHint}</p>
                        <Seg
                          label={t.instrumentTitle}
                          value={s.instrument ?? 'voice'}
                          options={(['voice', 'guitar', 'bass', 'keys', 'strings', 'C', 'Bb', 'Eb', 'F'] as const).map((k) => [k, t.instrumentNames[k]] as [typeof k, string])}
                          onChange={(instrument) => onChange({ instrument })}
                        />
                        <Seg
                          label={t.answerOn}
                          value={s.answerSurface ?? 'auto'}
                          options={(['auto', 'keys', 'neck', 'staff'] as const).map((k) => [k, t.answerOnNames[k]] as [typeof k, string])}
                          onChange={(answerSurface) => onChange({ answerSurface })}
                        />
                        <p className="field-hint">{t.answerOnHint}</p>
                        {(s.instrument === 'guitar' || s.instrument === 'bass' || (s.noteViews ?? []).includes('tab')) && (
                          <>
                            <label className="toggle-row">
                              <input type="checkbox" checked={!!s.leftHanded} onChange={(e) => onChange({ leftHanded: e.target.checked })} />
                              <span>{t.leftHanded}</span>
                            </label>
                            {(() => {
                              // Bass: 4-string, 5-string, 6-string or drop D (the bass-course drills follow it); guitar: its tunings.
                              // 0.64 (B12): the bass tuning is its own setting (bassTuning); the guitar keeps `tuning`.
                              const neck = s.instrument === 'bass' ? 'bass' : 'guitar';
                              const list = TUNINGS.filter((x) => x.instrument === neck);
                              const cur = neck === 'bass' ? bassTuningOf(s) : s.tuning;
                              const value = list.some((x) => x.id === cur) ? cur! : list[0].id;
                              return (
                              <label className="field-row">
                                <span>{t.tuningTitle}</span>
                                <select value={value} onChange={(e) => onChange(neck === 'bass' ? { bassTuning: e.target.value } : { tuning: e.target.value })} data-tuning={neck}>
                                  {list.map((x) => (
                                    <option key={x.id} value={x.id}>
                                      {x.name[s.uiLang]}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              );
                            })()}
                            {/* GUITAR_DEEPENING §5: the guitar course's add-ons, changeable here any time. */}
                            {(s.activeCourse === 'guitar' || (s.courses ?? []).includes('guitar')) && (
                              <>
                                {/* GUITAR_DEEPENING §8: the modelled guitar's voice (auto follows the guitar's styles, SPEC-STYLE-FOCUS). */}
                                <label className="field-row">
                                  <span>{s.uiLang === 'he' ? 'צליל הגיטרה' : 'Guitar sound'}</span>
                                  <select value={s.guitarVoice ?? 'auto'} onChange={(e) => onChange({ guitarVoice: e.target.value as NonNullable<Settings['guitarVoice']> })} data-guitar-voice="1">
                                    {(['auto', 'steel', 'nylon', 'electric'] as const).map((v) => (
                                      <option key={v} value={v}>
                                        {{ auto: { en: 'By my styles', he: 'לפי הסגנונות שלי' }, steel: { en: 'Steel-string acoustic', he: 'אקוסטית מיתרי פלדה' }, nylon: { en: 'Nylon-string classical', he: 'קלאסית מיתרי ניילון' }, electric: { en: 'Clean electric', he: 'חשמלית נקייה' } }[v][s.uiLang]}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              </>
                            )}
                          </>
                        )}
                        {/* SPEC-REPERTOIRE-READING §2.8 (owner Q10): wider chords may be spread or lose an inner note (ABRSM) */}
                        {[s.activeCourse, ...(s.courses ?? [])].some((c) => !!c && keyboardPiecesIn(c)) && (
                          <div data-hand-span={s.handSpan ?? HAND_SPAN_DEFAULT}>
                            <Seg
                              label={lang === 'he' ? 'טווח היד באקורד' : 'Hand span for chords'}
                              value={String(s.handSpan ?? HAND_SPAN_DEFAULT) as '12' | '14' | '16'}
                              options={HAND_SPANS.map((n) => [String(n) as '12' | '14' | '16', HAND_SPAN_NAME[n][lang]])}
                              onChange={(v) => onChange({ handSpan: Number(v) as HandSpan })}
                              hint={lang === 'he' ? 'אקורד רחב יותר: מותר לפרוט אותו או לוותר על צליל פנימי.' : 'Wider chords: you may roll them or leave out an inner note.'}
                            />
                          </div>
                        )}
                        <label className="toggle-row">
                          <input type="checkbox" checked={!!s.headphones} onChange={(e) => onChange({ headphones: e.target.checked })} />
                          <span>{t.headphonesSet}</span>
                        </label>
                        <a className="k-btn k-sm k-ghost" href="#/tuner">
                          {t.tunerOpen}
                        </a>
                      </section>
                    </Group>


                    <Group id="midi" icon={<SetIcon k="midi" />} title={G.midi.title[lang]} sub={inputLine}>
                      <MidiPanel t={t} lang={lang} pref={midiPrefOf(s)} onPref={(midiPref) => onChange({ midiPref })} naming={uiNaming} s={s} onSettings={onChange} />
                      {s.midiInput && <LatencyCalibrate lang={lang} values={s} onSave={(p) => onChange(p)} sources={['midi']} initial="midi" />}
                      <details className="set-howto" data-midi-howto="1">
                        <summary>{lang === 'he' ? 'איך מחברים מקלדת (כבל / בלוטות׳)' : 'How to connect a keyboard (cable / Bluetooth)'}</summary>
                        <ul>
                          {(lang === 'he' ? MIDI_HOWTO.he : MIDI_HOWTO.en).map((x) => (
                            <li key={x[0]}>
                              <b>{x[0]}</b> {x[1]}
                            </li>
                          ))}
                        </ul>
                      </details>
                    </Group>


                    <Group id="input" icon={<SetIcon k="input" />} title={G.input.title[lang]} sub={G.input.sub[lang]}>
                      <section className="k-card set-k">
                        <Seg
                          label={t.inputMode}
                          value={s.mode}
                          options={[
                            ['voice', t.voice],
                            ['buttons', t.buttons],
                          ]}
                          onChange={(mode) => onChange({ mode })}
                        />
                        <label className="toggle-row">
                          <input type="checkbox" checked={s.rhythmByVoice ?? true} onChange={(e) => onChange({ rhythmByVoice: e.target.checked })} data-rhythm-voice="1" />
                          <span>
                            {t.rhythmVoiceSetting}
                            <small className="field-hint"> — {t.rhythmVoiceHint}</small>
                          </span>
                        </label>
                        <Seg
                          label={t.echoTolerance}
                          value={String(s.echoTolerance ?? 80)}
                          options={[35, 50, 80, 120].map((c) => [String(c), `±${c}¢ · ${t.toleranceNames[String(c)]}`] as [string, string])}
                          onChange={(v) => onChange({ echoTolerance: Number(v) })}
                        />
                        <p className="field-hint">{t.echoToleranceHint}</p>
                        <MicPicker lang={lang} value={s.micDeviceId ?? null} onChange={(micDeviceId) => onChange({ micDeviceId })} />
                        {s.voiceConsent && (
                          <button className="k-btn k-md k-ghost" onClick={() => onChange({ voiceConsent: false })}>
                            {t.revokeConsent}
                          </button>
                        )}
                      </section>
                      <LatencyCalibrate lang={lang} values={s} onSave={(p) => onChange(p)} sources={['tap', 'mic']} initial="tap" />
                    </Group>
              </>
            }
          />
        </Group>

        <Group id="sound" icon={<SetIcon k="sound" />} title={G.sound.title[lang]} sub={G.sound.sub[lang]}>
          <section className="k-card set-k">
            <label className="field-row vol-row">
              <span>{lang === 'he' ? 'עוצמה' : 'Volume'}</span>
              <input type="range" min={0} max={100} step={5} value={Math.round((s.volume ?? 0.9) * 100)} onChange={(e) => onChange({ volume: Number(e.target.value) / 100 })} aria-label={lang === 'he' ? 'עוצמה' : 'Volume'} data-volume="1" />
              <b dir="ltr">{Math.round((s.volume ?? 0.9) * 100)}%</b>
            </label>
            <label className="toggle-row">
              <input type="checkbox" checked={s.cues ?? true} onChange={(e) => onChange({ cues: e.target.checked })} data-cues="1" />
              <span>{lang === 'he' ? 'צלילי משוב (נכון / לא נכון)' : 'Feedback sounds (right / wrong)'}</span>
            </label>
          </section>
          {/* owner 2026-12-14: the count-in, one device setting (the take's quick toggle writes the same one) */}
          <section className="k-card set-k" data-count-in-setting={s.countInBars ?? 'auto'}>
            <Seg
              label={lang === 'he' ? 'ספירה לפני נגינה' : 'Count-in before a take'}
              value={String(s.countInBars ?? 'auto') as 'auto' | '1' | '2'}
              options={[
                ['auto', lang === 'he' ? 'לפי הטמפו' : 'By tempo'],
                ['1', lang === 'he' ? 'תיבה אחת' : '1 bar'],
                ['2', lang === 'he' ? <><bdi>2</bdi> תיבות</> : '2 bars'],
              ]}
              onChange={(v) => onChange({ countInBars: v === 'auto' ? 'auto' : (Number(v) as 1 | 2) })}
              hint={lang === 'he' ? 'לפי הטמפו: שתי תיבות בטמפו איטי, אחת בשאר.' : 'By tempo: two bars at a slow tempo, one otherwise.'}
            />
          </section>
          <SoundSetting t={t} s={s} onChange={onChange} />
          <section className="k-card set-k"><DroneSoundSetting t={t} value={s.droneSound ?? 'soft'} onChange={(droneSound) => onChange({ droneSound })} /></section>
          <SoundQualitySetting lang={s.uiLang} s={s} onChange={onChange} />
          {onMixer && (
            <button className="k-btn k-md k-tonal mx-open" onClick={onMixer} data-open-mixer="1">
              {s.uiLang === 'he' ? 'מיקסר: עוצמות, אקולייזר ואפקטים' : 'Mixer: volume, EQ and effects'}
            </button>
          )}
        </Group>

        <Group id="about" icon={<SetIcon k="about" />} title={he ? 'אודות' : 'About'} sub={he ? 'גרסה, מה יש בפנים' : 'Version, what is inside'}>
          <Rows>
            <Row icon={<RowIcon k="about" />} name={he ? 'גרסה' : 'Version'} end={<bdi dir="ltr">{APP_VERSION}</bdi>} />
            {onDepth && <Row icon={<RowIcon k="insights" />} name={he ? 'מה יש בפנים: העומק והמפות' : 'What’s inside: depth and maps'} onClick={onDepth} data-open-depth="1" />}
            <ImageCreditsRow lang={lang} />
          </Rows>
        </Group>

        <Group id="display" icon={<SetIcon k="display" />} title={G.display.title[lang]} sub={G.display.sub[lang]}>
          <section className="k-card set-k">
            <fieldset className="seg-field">
              <legend>{lang === 'he' ? 'מראה' : 'Appearance'}</legend>
              <div className="tp-grid" role="radiogroup" aria-label={lang === 'he' ? 'מראה' : 'Appearance'}>
                {APP_THEMES.map((x) => ({ id: x.id, name: x.name[lang], note: x.note[lang], sw: x.sw as readonly string[] }))
                .map((x) => {
                  const on = appearanceOf(s.theme) === x.id;
                  return (
                    <button key={x.id} type="button" role="radio" aria-checked={on} className={`tp-opt ${on ? 'on' : ''}`} data-theme-opt={x.id} onClick={() => onChange({ theme: x.id })}>
                      <span className="tp-sw" aria-hidden="true" data-theme-preview={x.sw.length ? undefined : x.id}>
                        {x.sw.map((c, i) => (
                          <i key={i} style={{ background: c }} />
                        ))}
                      </span>
                      <span className="tp-text">
                        <b>{x.name}</b>
                        <small>{x.note}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <Seg
              label={lang === 'he' ? 'גודל טקסט' : 'Text size'}
              value={String(s.textScale ?? 1)}
              options={[
                ['0.9', 'A−'],
                ['1', 'A'],
                ['1.15', 'A+'],
                ['1.3', 'A++'],
              ]}
              onChange={(v) => onChange({ textScale: Number(v) })}
            />
            {'wakeLock' in navigator && (
              <Seg
                label={lang === 'he' ? 'מסך דלוק' : 'Keep screen on'}
                hint={lang === 'he' ? 'המסך לא נכבה כל עוד האפליקציה פתוחה.' : 'The screen stays on while the app is open.'}
                value={s.keepAwake === false ? 'off' : 'on'}
                options={[
                  ['on', lang === 'he' ? 'דלוק' : 'On'],
                  ['off', lang === 'he' ? 'רגיל' : 'Normal'],
                ]}
                onChange={(v) => onChange({ keepAwake: v === 'on' })}
              />
            )}
          </section>
          <section className="k-card set-k">
            <fieldset className="seg-field views-field">
              <legend>{t.showNotesAs}</legend>
              <div className="seg">
                {(['keyboard', 'staff', 'tab'] as const).map((v) => {
                  const cur = s.noteViews ?? ['keyboard', 'staff'];
                  const on = cur.includes(v);
                  return (
                    <button
                      key={v}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      className={on ? 'on' : ''}
                      // Two at most (product owner): a third replaces the oldest; at least one stays on.
                      onClick={() => onChange({ noteViews: on ? (cur.length > 1 ? cur.filter((x) => x !== v) : cur) : [...cur, v].slice(-2) })}
                    >
                      {{ keyboard: t.viewKeyboard, staff: t.viewStaff, tab: t.viewTab }[v]}
                    </button>
                  );
                })}
              </div>
              <p className="field-hint">{t.showNotesHint}</p>
            </fieldset>
            {/* L-092 / S-072–S-078: the notation engine's cursor and bar highlight, for every notation view */}
            <NotationSettings lang={lang === 'he' ? 'he' : 'en'} s={s} onChange={onChange} readingLevel={readingLevel} />
            <label className="check">
              <input type="checkbox" checked={s.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches} onChange={(e) => onChange({ reducedMotion: e.target.checked })} />
              {t.reducedMotion}
            </label>
            <label className="check">
              <input type="checkbox" checked={s.haptics ?? true} onChange={(e) => onChange({ haptics: e.target.checked })} data-haptics="1" />
              {lang === 'he' ? 'רטט (בטלפון)' : 'Vibration (phones)'}
            </label>
          </section>
        </Group>
      </div>
      )}

      {(wide || sec) && !embedded && (
      <div className="row">
        <button className="k-btn k-lg k-primary grow" onClick={onBack}>
          {t.done}
        </button>
      </div>
      )}
    </main>
    </PaneCtx.Provider>
  );
}

type LL = { en: string; he: string };
const GROUPS = {
  account: { en: 'Profile, sign in, sync, my data', he: 'פרופיל, כניסה, סנכרון, הנתונים שלי' },
  privacy: { title: { en: 'Privacy', he: 'פרטיות' }, sub: { en: 'Who sees you, who can challenge you, age', he: 'מי רואה אתכם, מי יכול לאתגר, גיל' } },
  language: { title: { en: 'Language & voice', he: 'שפה וקול' }, sub: { en: 'Language, note names, narrator voice & speed', he: 'שפה, שמות תווים, קול ומהירות הקריין' } },
  learning: { title: { en: 'My path & learning', he: 'המסלול והלמידה שלי' }, sub: { en: 'Goals, daily goal, mini lessons, hints', he: 'מטרות, יעד יומי, שיעורונים, עזרים' } },
  instrument: { en: 'Your instrument, how to answer, tuning, headphones', he: 'הכלי שלך, איך עונים, כיוון, אוזניות' },
  midi: { title: { en: 'MIDI keyboard', he: 'מקלדת MIDI' }, on: { en: 'On · device, test, octave, pedal, timing', he: 'פועל · מכשיר, בדיקה, אוקטבה, פדל, תזמון' }, off: { en: 'Off · connect a keyboard to answer and play drills', he: 'כבוי · חברו מקלדת כדי לענות ולנגן תרגילים' } },
  input: { title: { en: 'Microphone & timing', he: 'מיקרופון ותזמון' }, sub: { en: 'Voice or buttons, which mic, tolerance, delay', he: 'קול או כפתורים, איזה מיקרופון, סבילות, השהיה' } },
  sound: { title: { en: 'Sound', he: 'סאונד' }, sub: { en: 'Volume, feedback sounds, instrument, drone', he: 'עוצמה, צלילי משוב, צליל הכלי, צליל רצוף' } },
  display: { title: { en: 'Display & accessibility', he: 'תצוגה ונגישות' }, sub: { en: 'Keyboard / staff / tab, motion, vibration', he: 'מקלדת / חמשה / טאב, תנועה, רטט' } },
} satisfies Record<string, LL | Record<string, LL>>;

const GROUP_KEY = 'tt-settings-open';
const openGroups = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(GROUP_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
};

/** One settings category: a row that opens and closes (remembered on this device). `#/settings/<id>` opens it. */
/** Monochrome line icons for the settings categories (mature, clean UI — owner 2026-11-07). */
/** The settings groups' symbols: the chrome's one line set (icon audit 2026-12-09), the same drawing as the section's
 *  row on the Settings page, each group its own (tests/iconUnique.test.ts). */
export const SET_ICON: Record<string, string> = {
  privacy: 'privacy',
  account: 'account',
  language: 'language',
  learning: 'practice',
  devices: 'devices',
  instrument: 'note',
  midi: 'keyboard',
  input: 'mic',
  sound: 'speaker',
  display: 'display',
  about: 'about',
};
const SetIcon = ({ k }: { k: string }) => <LineIcon k={SET_ICON[k] ?? 'settings'} size={22} />;

/** Settings on a computer (SPEC-DESKTOP §4, owner 2026-11-08): categories in a column, the chosen one as a page. */
const PaneCtx = createContext<{ wide: boolean; desk: boolean; active: string; groups: string[] } | null>(null);
/** The credits page's sheet-music list: every CC BY edition in the classical libraries with its credit line (also shown
 *  with its piece). The library loads only when the list is opened (it is not in the settings bundle). */
function ScoreCredits({ he }: { he: boolean }) {
  const [rows, setRows] = useState<ReturnType<typeof libraryCredits> | null>(null);
  const load = () => {
    if (!rows) void import('../content/classicalLibrary').then((L) => setRows(L.libraryCredits()));
  };
  return (
    <details className="field-hint credits score-credits" data-score-credits="1" onToggle={load}>
      <summary>{he ? 'תווים: קרדיטים למהדורות' : 'Sheet music: edition credits'}</summary>
      <ul>
        {(rows ?? []).map((c) => (
          <li key={c.id} data-score-credit={c.id}>
            {c.title[he ? 'he' : 'en']} ({c.composer[he ? 'he' : 'en']}): <span dir="ltr">{c.attribution}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function useWide() {
  const q = '(min-width: 1100px)';
  const [wide, setWide] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

function Group({ id, icon, title, sub, children, page }: { id: string; icon: ReactNode; title: string; sub: string; children: ReactNode; /** Always a page (never folded). */ page?: boolean }) {
  const pane = useContext(PaneCtx);
  if (pane && !pane.groups.includes(id)) return null;
  if (pane?.wide || page) {
    // a phone shows the category's name as the screen title: a lone group's page needs no second head
    if (!pane?.desk && (page || pane?.groups.length === 1))
      return (
        <section className="set-page" data-group={id} aria-label={title}>
          <div className="set-group-body">{children}</div>
        </section>
      );
    return (
      <section className="set-page" data-group={id} aria-labelledby={`sp-${id}`}>
        <header className="sp-head">
          <span className="sg-icon" aria-hidden="true">
            {icon}
          </span>
          <span>
            <h2 id={`sp-${id}`}>{title}</h2>
            <small>{sub}</small>
          </span>
        </header>
        <div className="set-group-body">{children}</div>
      </section>
    );
  }
  return <GroupAccordion id={id} icon={icon} title={title} sub={sub}>{children}</GroupAccordion>;
}

function GroupAccordion({ id, icon, title, sub, children }: { id: string; icon: ReactNode; title: string; sub: string; children: ReactNode }) {
  const deep = typeof location !== 'undefined' && location.hash === `#/settings/${id}`;
  // 0.64 (tester): on a phone a section's groups start closed — tap one to open it (a deep link opens its own).
  const [open, setOpen] = useState(() => deep);
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (deep) ref.current?.scrollIntoView({ block: 'start' });
  }, [deep]);
  return (
    <details
      ref={ref}
      className="set-group"
      data-group={id}
      open={open}
      onToggle={(e) => {
        const o = (e.currentTarget as HTMLDetailsElement).open;
        setOpen(o);
        try {
          const cur = openGroups().filter((x) => x !== id);
          localStorage.setItem(GROUP_KEY, JSON.stringify(o ? [...cur, id] : cur));
        } catch {
          /* private mode */
        }
      }}
    >
      <summary>
        <span className="sg-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="sg-text">
          <b>{title}</b>
          <small>{sub}</small>
        </span>
        <span className="sg-chev" aria-hidden="true">
          <Icon k="fwd" />
        </span>
      </summary>
      {open && <div className="set-group-body">{children}</div>}
    </details>
  );
}

/** MIDI keyboard: on/off, connected devices (live), a key test (note, velocity, sustain pedal). */
/** How to connect a MIDI keyboard, per platform (Web MIDI: Chrome / Edge / Opera; not Safari). */
const MIDI_HOWTO = {
  en: [
    ['Cable (USB):', 'plug the keyboard in, then turn MIDI on here. Phones need a USB-C / OTG adapter. Works in Chrome, Edge and Opera on computers and Android.'],
    ['Bluetooth on Android:', 'pair the keyboard in a Bluetooth MIDI app (e.g. "MIDI BLE Connect"), then come back and turn MIDI on.'],
    ['Bluetooth on Mac:', 'Audio MIDI Setup → Window → Show MIDI Studio → the Bluetooth icon → Connect.'],
    ['Bluetooth on Windows:', 'Chrome does not see Bluetooth MIDI directly yet — use a cable, or a bridge app (e.g. MIDIberry + loopMIDI).'],
    ['iPhone / iPad:', 'Safari has no MIDI support. Use the microphone instead, or a computer / Android device for MIDI.'],
  ],
  he: [
    ['כבל (USB):', 'מחברים את המקלדת ואז מפעילים כאן MIDI. בטלפון צריך מתאם USB-C / OTG. עובד ב-Chrome, Edge ו-Opera במחשב ובאנדרואיד.'],
    ['בלוטות׳ באנדרואיד:', 'מצמידים את המקלדת באפליקציית Bluetooth MIDI (למשל "MIDI BLE Connect"), חוזרים לכאן ומפעילים MIDI.'],
    ['בלוטות׳ במק:', 'Audio MIDI Setup ← Window ← Show MIDI Studio ← סמל הבלוטות׳ ← Connect.'],
    ['בלוטות׳ בווינדוס:', 'Chrome עוד לא רואה MIDI בבלוטות׳ ישירות — משתמשים בכבל, או באפליקציית גישור (למשל MIDIberry + loopMIDI).'],
    ['אייפון / אייפד:', 'ל-Safari אין תמיכה ב-MIDI. אפשר להשתמש במיקרופון, או במחשב / אנדרואיד בשביל MIDI.'],
  ],
} as const;

/** The microphone to use (Settings → Microphone & timing); names appear after the microphone permission. */
function MicPicker({ lang, value, onChange }: { lang: 'en' | 'he'; value: string | null; onChange: (id: string | null) => void }) {
  const [mics, setMics] = useState<{ id: string; label: string }[]>([]);
  useEffect(() => {
    void listMics().then(setMics);
    const on = () => void listMics().then(setMics);
    navigator.mediaDevices?.addEventListener?.('devicechange', on);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', on);
  }, []);
  if (mics.length < 2) return null;
  return (
    <label className="field-row">
      <span>{lang === 'he' ? 'מיקרופון' : 'Microphone'}</span>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} data-mic-device="1">
        <option value="">{lang === 'he' ? 'ברירת המחדל של המכשיר' : 'Device default'}</option>
        {mics.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function MidiPanel({ t, lang, pref, onPref, naming, s, onSettings }: { t: Strings; lang: 'en' | 'he'; pref: MidiPref; onPref: (p: MidiPref) => void; naming: ReturnType<typeof namingFor>; s: Settings; onSettings: (p: Partial<Settings>) => void }) {
  const he = lang === 'he';
  // SPEC-INPUT-SOURCE R1: auto (MIDI when connected, else the mic), MIDI only, mic only — this device only
  const on = pref !== 'mic';
  const [status, setStatus] = useState<string | null>(null);
  const [devices, setDevices] = useState<string[]>(midi.devices);
  const [last, setLast] = useState<{ note: number; vel: number } | null>(null);
  const [pedal, setPedal] = useState(false);
  const [audioOn, setAudioOn] = useState(piano.audioRunning);
  useEffect(() => {
    const id = setInterval(() => setAudioOn(piano.audioRunning), 600);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!on) return;
    // never a permission prompt without a tap (R1): the list shows what an already granted MIDI sees
    if (!midi.supported) setStatus(t.midiUnsupported);
    else if (midi.enabled) setDevices([...midi.devices]);
    const offS = midi.onState(() => setDevices([...midi.devices]));
    const offN = midi.onNote((note, down, _at, vel) => {
      if (down) setLast({ note, vel });
    });
    const offC = midi.onCC((cc, v) => {
      if (cc === 64) setPedal(v >= 64);
    });
    return () => {
      offS();
      offN();
      offC();
    };
  }, [on, t.midiUnsupported]);
  const turnOn = async (v: MidiPref) => {
    void piano.unlock().catch(() => {}); // inside the tap: the keys can sound at once
    onPref(v);
    if (!midi.supported) return setStatus(t.midiUnsupported);
    try {
      setDevices([...(await midi.enable())]);
      setStatus(null);
    } catch {
      setStatus(t.midiUnsupported);
    }
  };
  return (
    <section className="k-card set-k midi-setting" data-midi-panel="1">
      <Seg<MidiPref>
        label={t.midiKeyboard}
        hint={pref === 'auto' ? (he ? 'אוטומטי: מקלדת מחוברת משמשת לתרגילים, ובלעדיה המיקרופון.' : 'Auto: a connected keyboard is used for takes, the microphone when none is.') : t.midiHint}
        value={pref}
        options={[
          ['auto', he ? 'אוטומטי' : 'Auto'],
          ['midi', he ? <><bdi>MIDI</bdi> בלבד</> : 'MIDI only'],
          ['mic', he ? 'מיקרופון בלבד' : 'Mic only'],
        ]}
        onChange={(v) => (v === 'mic' ? onPref('mic') : void turnOn(v))}
      />
      <label className="toggle-row">
        <input type="checkbox" checked={!!s.computerKeys} onChange={(e) => onSettings({ computerKeys: e.target.checked })} data-computer-keys="1" />
        <span>
          {he ? 'לנגן במקלדת המחשב' : 'Play with the computer keyboard'}
          <small className="field-hint" style={{ display: 'block' }}>
            {he ? 'A W S E D F T G Y H U J K הם דו עד דו; Z / X מזיזים אוקטבה. בזמן שזה פועל, האותיות מנגנות ולא משמשות כקיצורים.' : 'A W S E D F T G Y H U J K play C to C; Z / X move the octave. While on, letters play notes instead of shortcuts.'}
          </small>
        </span>
      </label>
      <MidiIosNote lang={lang} />
      {status && (
        <p className="field-hint warn" role="status">
          {status}
        </p>
      )}
      {on && (
        <>
          <p className="field-hint" role="status">
            {devices.length ? `${t.midiConnected}: ${devices.join(', ')}` : t.midiNone}
          </p>
          <div className="midi-test" aria-live="polite">
            <span className="mt-label">{he ? 'בדיקה: נגנו קליד' : 'Test: play a key'}</span>
            <span className="mt-note">{last ? <Note>{displayNote(pc(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][last.note % 12]), naming, lang)}</Note> : '—'}</span>
            {last && (
              <span className="mt-vel" dir="ltr">
                {he ? 'עוצמה' : 'velocity'} {last.vel}
              </span>
            )}
            <span className={`mt-pedal ${pedal ? 'on' : ''}`}>{he ? 'פדל' : 'Pedal'} {pedal ? <Icon k="down" size={12} /> : '—'}</span>
          </div>
          <div className="midi-sound" data-midi-sound-panel="1">
            <label className="toggle-row">
              <input type="checkbox" checked={s.midiSound !== false} onChange={(e) => (void piano.unlock(), onSettings({ midiSound: e.target.checked }))} data-midi-sound="1" />
              <span>{he ? 'להשמיע את הקלידים דרך האפליקציה' : 'Play my keys through the app'}</span>
            </label>
            <p className="field-hint">{he ? 'רוב מקלדות המידי בלי רמקולים — האפליקציה מנגנת בצליל שבחרתם (הגדרות ← צליל). אם לפסנתר שלכם יש רמקולים משלו, כבו כדי לא לשמוע כפול.' : 'Most MIDI keyboards have no speakers, so the app plays your keys in the sound you chose (Settings → Sound). If your piano has its own speakers, turn this off to avoid hearing everything twice.'}</p>
            <AudioOutputPicker lang={he ? 'he' : 'en'} value={s.audioOutput ?? null} onChange={(id) => onSettings({ audioOutput: id })} />
            {s.midiSound !== false && (
              <>
                {!audioOn && (
                  <button className="k-btn k-sm k-primary" onClick={() => void piano.unlock().then(() => setAudioOn(piano.audioRunning))} data-midi-audio-on="1">
                    {he ? 'הפעלת צליל (הדפדפן דורש נגיעה אחת)' : 'Turn sound on (the browser needs one tap)'}
                  </button>
                )}
                <label className="mx-knob">
                  <span>{he ? 'עוצמת הקלידים' : 'Keys volume'}</span>
                  <input type="range" dir="ltr" min={0} max={1.5} step={0.05} value={s.midiVolume ?? 1} onChange={(e) => onSettings({ midiVolume: Number(e.target.value) })} data-midi-volume="1" />
                  <b dir="ltr">{Math.round((s.midiVolume ?? 1) * 100)}%</b>
                </label>
                <Seg
                  label={he ? 'תגובת מגע' : 'Touch response'}
                  hint={he ? 'קלה: גם נגיעה עדינה נשמעת מלאה. כבדה: צריך ללחוץ חזק כדי לנגן חזק. קבועה: כל צליל באותה עוצמה.' : 'Light: a gentle touch already sounds full. Heavy: you must press hard to play loud. Fixed: every note at the same volume.'}
                  value={s.midiCurve ?? 'normal'}
                  options={[
                    ['light', he ? 'קלה' : 'Light'],
                    ['normal', he ? 'רגילה' : 'Normal'],
                    ['heavy', he ? 'כבדה' : 'Heavy'],
                    ['fixed', he ? 'קבועה' : 'Fixed'],
                  ]}
                  onChange={(v) => onSettings({ midiCurve: v as 'light' | 'normal' | 'heavy' | 'fixed' })}
                />
                <LiveLatencySetting lang={lang} s={s} onChange={onSettings} />
                <button className="k-btn k-sm k-ghost" onClick={() => piano.liveAllOff()} data-midi-panic="1">
                  {he ? 'השתקת צלילים תקועים' : 'Stop stuck notes'}
                </button>
              </>
            )}
          </div>
          {devices.length > 1 && (
            <label className="field-row">
              <span>{he ? 'מכשיר' : 'Device'}</span>
              <select value={s.midiDevice ?? ''} onChange={(e) => onSettings({ midiDevice: e.target.value || null })} data-midi-device="1">
                <option value="">{he ? 'כל המכשירים' : 'All devices'}</option>
                {devices.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Seg
            label={he ? 'הזזת אוקטבה (למקלדות קטנות)' : 'Octave shift (small keyboards)'}
            value={String(s.midiOctave ?? 0)}
            options={[-2, -1, 0, 1, 2].map((n) => [String(n), n > 0 ? `+${n}` : String(n)] as [string, string])}
            onChange={(v) => onSettings({ midiOctave: Number(v) })}
          />
          <label className="toggle-row">
            <input type="checkbox" checked={!!s.midiPedalInvert} onChange={(e) => onSettings({ midiPedalInvert: e.target.checked })} data-pedal-invert="1" />
            <span>{he ? 'הפדל הפוך (לוחץ כשהוא למעלה)' : 'Pedal works backwards (reverse it)'}</span>
          </label>
          {(s.activeCourse === 'guitar' || s.activeCourse === 'bass' || s.instrument === 'guitar' || s.instrument === 'bass') && (
            <>
              <Seg
                label={GT.setChannels[lang]}
                value={s.midiGuitarChannels ?? 'auto'}
                options={[
                  ['auto', GT.chAuto[lang]],
                  ['1-6', <bdi key="a">1–6</bdi>],
                  ['2-7', <bdi key="b">2–7</bdi>],
                  ['off', GT.chOff[lang]],
                ]}
                onChange={(v) => onSettings({ midiGuitarChannels: v })}
              />
              <Seg label={GT.setBend[lang]} value={String(s.midiBendRange ?? 2)} options={(['2', '12', '24'] as const).map((n) => [n, n] as [string, string])} onChange={(v) => onSettings({ midiBendRange: Number(v) })} />
            </>
          )}
          <p className="field-hint">{he ? 'עוצמת הנגינה (פיאנו–פורטה) מכיילים במסך התרגילים ← הגדרות.' : 'Your soft-to-loud range is calibrated in Drills → settings.'}</p>
        </>
      )}
    </section>
  );
}

/** Instrument sound (spec Q; by category since 0.55): recorded instruments download on first use, modelled ones need nothing. */
export const SOUND_GROUPS: { id: string; name: { en: string; he: string }; sounds: string[] }[] = [
  { id: 'pianos', name: { en: 'Pianos', he: 'פסנתרים' }, sounds: ['grand', 'upright', 'classic'] },
  { id: 'ep', name: { en: 'Electric pianos', he: 'פסנתרים חשמליים' }, sounds: ['wurli', 'tine'] },
  { id: 'organs', name: { en: 'Organs', he: 'עוגבים' }, sounds: ['tonewheel', 'organ'] },
  { id: 'more', name: { en: 'Mallets and plucked', he: 'מקושים ופריטה' }, sounds: ['vibraphone', 'marimba', 'harp', 'harpsichord'] },
];
export const SOUNDS = SOUND_GROUPS.flatMap((g) => g.sounds);
const SOUND_NAME: Record<string, { en: string; he: string; note: { en: string; he: string } }> = {
  grand: { en: 'Concert grand', he: 'פסנתר כנף', note: { en: '16 dynamics, recorded', he: '16 עוצמות, מוקלט' } },
  upright: { en: 'Upright piano', he: 'פסנתר עומד', note: { en: '3 dynamics, recorded', he: '3 עוצמות, מוקלט' } },
  classic: { en: 'Synth piano', he: 'פסנתר סינתטי', note: { en: 'Light, no download', he: 'קל, בלי הורדה' } },
  wurli: { en: 'Wurlitzer', he: 'וורליצר', note: { en: '4 dynamics, recorded', he: '4 עוצמות, מוקלט' } },
  tine: { en: 'Tine electric piano', he: 'פסנתר חשמלי (טיין)', note: { en: 'Modelled, follows your touch', he: 'ממודל, מגיב למגע' } },
  tonewheel: { en: 'Tonewheel organ', he: 'אורגן גלגלי צליל', note: { en: 'Drawbars, percussion, rotating speaker', he: 'דרואברים, פרקשן, רמקול מסתובב' } },
  organ: { en: 'Pipe organ', he: 'עוגב צינורות', note: { en: 'Recorded', he: 'מוקלט' } },
  vibraphone: { en: 'Vibraphone', he: 'ויברפון', note: { en: '3 dynamics, recorded', he: '3 עוצמות, מוקלט' } },
  marimba: { en: 'Marimba', he: 'מרימבה', note: { en: '3 dynamics, recorded', he: '3 עוצמות, מוקלט' } },
  harp: { en: 'Harp', he: 'נבל', note: { en: 'Recorded', he: 'מוקלט' } },
  harpsichord: { en: 'Harpsichord', he: 'צ׳מבלו', note: { en: 'Recorded', he: 'מוקלט' } },
};

function SoundSetting({ t, s, onChange }: { t: Strings; s: Settings; onChange: (p: Partial<Settings>) => void }) {
  const lang = s.uiLang;
  const he = lang === 'he';
  const value = s.sound ?? DEFAULT_SOUND;
  const [busy, setBusy] = useState<{ id: string; done: number; total: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const choose = async (id: string) => {
    setFailed(false);
    setBusy({ id, done: 0, total: 1 });
    await piano.unlock();
    const ok = await piano.setSound(id, (done, total) => setBusy({ id, done, total }));
    setBusy(null);
    if (!ok) {
      setFailed(true);
      return;
    }
    onChange({ sound: id });
    preview();
    // The guitar course keeps its guitar sound: the chosen piano sound is heard, then plays in the other courses.
    if (s.activeCourse === 'guitar') setTimeout(() => void piano.setSound('guitar'), 2600);
  };
  // Listen without choosing (0.61): load that sound, play the preview, then return to the chosen one.
  const listen = async (id: string) => {
    if (id === value) return preview();
    setFailed(false);
    setBusy({ id, done: 0, total: 1 });
    await piano.unlock();
    const ok = await piano.setSound(id, (done, total) => setBusy({ id, done, total }));
    setBusy(null);
    if (!ok) return setFailed(true);
    preview();
    setTimeout(() => void piano.setSound(s.activeCourse === 'guitar' ? 'guitar' : value), 2600);
  };
  // Preview: a short voicing then a line, soft and loud (so the dynamics are heard too).
  const preview = () =>
    void piano
      .play(
        [
          ...[48, 55, 64, 71].map((m) => ({ midi: m, start: 0, duration: 1.1, velocity: 0.45 })),
          ...[72, 76, 79, 83].map((m, i) => ({ midi: m, start: 1.2 + i * 0.2, duration: 0.25, velocity: 0.5 + i * 0.13 })),
        ],
        2.4,
        new AbortController().signal,
      )
      .catch(() => {});
  return (
    <>
      <section className="k-card set-k sound-card" data-sound-card="1">
        <h2>{t.soundTitle}</h2>
        <p className="field-hint">{he ? "הכלי שמנגן בכל התרגילים. כלים מוקלטים נטענים פעם אחת ונשמרים במכשיר (פסנתר הכנף בפירוט מלא: עד כ־47MB, ברקע — ״איכות הצליל״ למטה קובעת כמה ממנו); הממודלים לא צריכים הורדה." : "The instrument for every exercise. Recorded ones load once and stay on the device (the full grand: up to about 47 MB, in the background — Sound quality below sets how much of it); modelled ones need no download."}</p>
        {SOUND_GROUPS.map((g) => (
          <div key={g.id} className="sound-group" role="radiogroup" aria-label={g.name[lang]}>
            <h3 className="sound-group-h">{g.name[lang]}</h3>
            <div className="sound-grid">
              {g.sounds.map((id) => (
                <div key={id} className={`sound-opt-wrap ${value === id ? 'on' : ''}`}>
                  <button type="button" role="radio" aria-checked={value === id} className={`sound-opt ${value === id ? 'on' : ''}`} disabled={!!busy} onClick={() => void choose(id)} data-sound={id}>
                    <InstrumentArt id={id} />
                    <b>{SOUND_NAME[id][lang]}</b>
                    <small>{busy?.id === id ? `${Math.round((busy.done / busy.total) * 100)}%` : SOUND_NAME[id].note[lang]}</small>
                  </button>
                  <button type="button" className="sound-play" disabled={!!busy} onClick={() => void listen(id)} aria-label={`${he ? 'להשמיע' : 'Play'}: ${SOUND_NAME[id][lang]}`} data-sound-play={id}>
                    <Icon k="play" size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
        {failed && (
          <p className="form-error" role="alert">
            {t.soundFailed}
          </p>
        )}
        {value === 'tonewheel' && (
          <div className="sound-opts" data-organ-opts="1">
            <label className="field-row">
              <span>{he ? 'רגיסטרציה' : 'Registration'}</span>
              <select
                value={s.organReg ?? 'jazz'}
                onChange={(e) => {
                  piano.setOrgan({ reg: e.target.value });
                  onChange({ organReg: e.target.value });
                  preview();
                }}
              >
                {REGISTRATIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name[lang]}
                  </option>
                ))}
              </select>
            </label>
            <div className="chips" role="radiogroup" aria-label={he ? 'רמקול מסתובב' : 'Rotating speaker'}>
              {([false, true] as const).map((fast) => (
                <button
                  key={String(fast)}
                  role="radio"
                  aria-checked={!!s.organFast === fast}
                  className={`chip ${!!s.organFast === fast ? 'on' : ''}`}
                  onClick={() => {
                    piano.setOrgan({ fast });
                    onChange({ organFast: fast });
                  }}
                >
                  {fast ? (he ? 'רמקול: מהיר' : 'Speaker: fast') : he ? 'רמקול: איטי' : 'Speaker: slow'}
                </button>
              ))}
            </div>
          </div>
        )}
        {value === 'tine' && (
          <label className="field-row sound-opts">
            <span>{he ? 'טרמולו' : 'Tremolo'}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round((s.epTremolo ?? 0) * 100)}
              onChange={(e) => {
                piano.setTremolo(Number(e.target.value) / 100);
                onChange({ epTremolo: Number(e.target.value) / 100 });
              }}
              aria-label={he ? 'טרמולו' : 'Tremolo'}
            />
          </label>
        )}
        <ul className="field-hint credits sound-credits">
          {(
            [
              [he ? 'פסנתר כנף' : 'Grand', 'Salamander Grand Piano V3 — Alexander Holm (CC BY 3.0)'],
              [he ? 'וורליצר' : 'Wurlitzer', 'Greg Sullivan (CC BY 3.0)'],
              [he ? 'תופים' : 'Drums', 'Virtuosity Drums — Versilian Studios & Karoryfer Samples (CC0)'],
              [he ? 'קונטרבס' : 'Double bass', 'D. Smolken (CC0)'],
              [he ? 'שאר הכלים המוקלטים' : 'Other recorded instruments', 'Versilian Community Sample Library (CC0)'],
              [he ? 'סמלי הדמות' : 'Avatar symbols', 'IconOven Stroke icons — Appic Marketing (MIT)'],
            ] as const
          ).map(([what, who]) => (
            <li key={what}>
              {what}: <span dir="ltr">{who}</span>
            </li>
          ))}
          <li>{he ? 'האורגן והפסנתר החשמלי ממודלים באפליקציה. כל הדגימות נערכו וקודדו מחדש.' : 'The organ and the tine piano are modelled in the app. All samples trimmed and re-encoded.'}</li>
        </ul>
        <ScoreCredits he={he} />
      </section>
      <section className="k-card set-k" data-band-card="1">
        <h2>{he ? 'הלהקה' : 'The band'}</h2>
        <p className="field-hint">{he ? 'התופים והבס בליווי, בגרוב ובתרגילי הקצב.' : 'The drums and bass in backing tracks, grooves and rhythm items.'}</p>
        <div className="sound-group" role="radiogroup" aria-label={he ? 'תופים' : 'Drums'}>
          <h3 className="sound-group-h">{he ? 'תופים' : 'Drums'}</h3>
          <div className="sound-grid">
            {(['jazz', 'classic'] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={(s.bandDrums ?? 'jazz') === k}
                className={`sound-opt ${(s.bandDrums ?? 'jazz') === k ? 'on' : ''}`}
                onClick={() => {
                  piano.setBandDrums(k);
                  onChange({ bandDrums: k });
                  void piano.unlock().then(() =>
                    piano
                      .play(
                        [0, 1, 2, 3].flatMap((b) => [
                          { midi: 51, start: b * 0.45, duration: 0.05, velocity: b % 2 ? 0.6 : 0.5, perc: 'ride' as const },
                          ...(b % 2 ? [{ midi: 51, start: b * 0.45 + 0.3, duration: 0.05, velocity: 0.38, perc: 'ride' as const }, { midi: 44, start: b * 0.45, duration: 0.05, velocity: 0.5, perc: 'hat-foot' as const }] : []),
                          { midi: 36, start: b * 0.45, duration: 0.05, velocity: b === 0 ? 0.6 : 0.18, perc: 'kick' as const },
                          ...(b === 3 ? [{ midi: 38, start: b * 0.45 + 0.3, duration: 0.05, velocity: 0.45, perc: 'snare' as const }] : []),
                        ]),
                        2,
                        new AbortController().signal,
                      )
                      .catch(() => {}),
                  );
                }}
                data-band-drums={k}
              >
                <b>{k === 'jazz' ? (he ? 'ערכת ג׳אז' : 'Jazz kit') : he ? 'ערכה קלה' : 'Light kit'}</b>
                <small>{k === 'jazz' ? (he ? 'מוקלטת, 4 עוצמות ומכות מתחלפות' : 'Recorded, 4 dynamics, alternating strikes') : he ? 'הצלילים הקודמים' : 'The earlier sounds'}</small>
              </button>
            ))}
          </div>
        </div>
        <p className="field-hint">{he ? 'בס: קונטרבס בפיציקטו — 3 עוצמות ו־4 פריטות מתחלפות לכל צליל.' : 'Bass: a double bass, pizzicato — 3 dynamics and 4 alternating plucks per note.'}</p>
      </section>
    </>
  );
}

/** The drone's sound (held notes under harmony and drone practice). */
function DroneSoundSetting({ t, value, onChange }: { t: Strings; value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const choose = async (id: string) => {
    setBusy(true);
    await piano.unlock();
    const ok = await piano.setDroneSound(id);
    setBusy(false);
    if (!ok) return;
    onChange(id);
    piano.startDrone([48, 55]);
    setTimeout(() => piano.stopDrone(), 1800);
  };
  return (
    <fieldset className="seg-field">
      <legend>{t.droneSoundTitle}</legend>
      <div className="seg" role="radiogroup" aria-label={t.droneSoundTitle}>
        {['soft', 'organ'].map((id) => (
          <button key={id} type="button" role="radio" aria-checked={value === id} className={value === id ? 'on' : ''} disabled={busy} data-drone-sound={id} onClick={() => void choose(id)}>
            {t.droneSoundNames[id]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}


/** Privacy & friends (SPEC-SOCIAL §2, §8): one preset, advanced overrides, year of birth (young-player mode). */
function PrivacySettings({ lang, s, onChange }: { lang: 'en' | 'he'; s: Settings; onChange: (p: Partial<Settings>) => void }) {
  const he = lang === 'he';
  const p: Privacy = s.privacy ?? DEFAULT_PRIVACY;
  const eff = effectivePrivacy(p, s.birthYear);
  const set = (q: Partial<Privacy>) => onChange({ privacy: { ...p, ...q } });
  const who = (v: Who) => (v === 'everyone' ? (he ? 'כולם' : 'Everyone') : v === 'friends' ? (he ? 'חברים' : 'Friends') : he ? 'אף אחד' : 'No one');
  const whoOpts: [Who, ReactNode][] = (['everyone', 'friends', 'none'] as Who[]).map((v) => [v, who(v)]);
  const year = new Date().getFullYear();
  const lock = eff.young ? <small className="field-hint">{he ? 'מוגבל במצב צעירים' : 'Limited in young-player mode'}</small> : null;
  return (
    <>
      <section className="k-card set-k">
        <Seg<Preset>
          label={he ? 'פרטיות' : 'Privacy'}
          value={p.preset}
          options={[
            ['open', he ? 'פתוח' : 'Open'],
            ['friends', he ? 'חברים בלבד' : 'Friends only'],
            ['private', he ? 'פרטי' : 'Private'],
          ]}
          hint={p.preset === 'open' ? (he ? 'כל אחד יכול לראות את התמונה ולהזמין אתכם לאתגר.' : 'Anyone can see your picture and challenge you.') : p.preset === 'friends' ? (he ? 'מומלץ: רק חברים רואים את התמונה ומאתגרים.' : 'Recommended: only friends see your picture and challenge you.') : he ? 'אנונימי בטבלאות, חברים רק עם קוד.' : 'Anonymous on boards, friends by code only.'}
          onChange={(preset) => onChange({ privacy: { preset } })}
        />
        <label className="field-row">
          <span>{he ? 'שנת לידה' : 'Year of birth'}</span>
          <select value={s.birthYear ?? ''} onChange={(e) => onChange({ birthYear: e.target.value ? Number(e.target.value) : null })} data-birth-year="1">
            <option value="">{he ? 'לא צוין' : 'Not set'}</option>
            {Array.from({ length: 90 }, (_, i) => year - 4 - i).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        {eff.young && <p className="field-hint" data-young="1">{he ? 'מצב צעירים: בלי תמונה אישית, חברים רק עם קוד, ושיתוף רק בתוך האפליקציה.' : 'Young-player mode: no personal photo, friends by code only, sharing inside the app only.'}</p>}
      </section>
      <details className="k-card set-k privacy-adv">
        <summary>{he ? 'מתקדם' : 'Advanced'}</summary>
        <Seg<Who> label={he ? 'מי רואה את התמונה' : 'Who sees my picture'} value={eff.photo} options={whoOpts} onChange={(photo) => set({ photo })} hint={lock} />
        <Seg<'nickname' | 'anonymous'> label={he ? 'בטבלאות' : 'On leaderboards'} value={eff.onBoards} options={[['nickname', he ? 'הכינוי שלי' : 'My nickname'], ['anonymous', he ? 'אנונימי' : 'Anonymous']]} onChange={(onBoards) => set({ onBoards })} />
        <Seg<'everyone' | 'code' | 'none'> label={he ? 'בקשות חברות' : 'Friend requests'} value={eff.friendRequests} options={[['everyone', he ? 'כולם' : 'Everyone'], ['code', he ? 'רק עם קוד' : 'By code'], ['none', he ? 'אף אחד' : 'No one']]} onChange={(friendRequests) => set({ friendRequests })} hint={lock} />
        <Seg<Who> label={he ? 'מי יכול לאתגר אותי' : 'Who can challenge me'} value={eff.challenges} options={whoOpts} onChange={(challenges) => set({ challenges })} />
        <Seg<Who> label={he ? 'הודעות מהירות' : 'Quick messages'} value={eff.quickMessages} options={whoOpts} onChange={(quickMessages) => set({ quickMessages })} />
        <Seg<'friends' | 'none'> label={he ? 'תזכורות מחברים' : 'Nudges from friends'} value={eff.nudges} options={[['friends', he ? 'חברים' : 'Friends'], ['none', he ? 'כבוי' : 'Off']]} onChange={(nudges) => set({ nudges })} />
        <label className="toggle-row">
          <input type="checkbox" checked={eff.dontDisturb} onChange={(e) => set({ dontDisturb: e.target.checked })} />
          <span>{he ? 'לא להפריע בזמן תרגול' : "Don't disturb while I practice"}</span>
        </label>
        {!eff.young && (
          <label className="toggle-row">
            <input type="checkbox" checked={eff.feed} onChange={(e) => set({ feed: e.target.checked })} data-privacy-feed="1" />
            <span>{he ? 'לשתף חברים בהישגים (רמות, תגים, רצפים)' : 'Share my milestones with friends (levels, badges, streaks)'}</span>
          </label>
        )}
        <div className="field-row quiet-hours" data-quiet-hours="1">
          <span>{he ? 'שעות שקט להתראות' : 'Quiet hours for notifications'}</span>
          <span className="quiet-pick" dir="ltr">
            <select value={eff.quietFrom} onChange={(e) => set({ quietFrom: Number(e.target.value) })} aria-label={he ? 'מ־' : 'From'}>
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>{`${String(h).padStart(2, '0')}:00`}</option>
              ))}
            </select>
            {' – '}
            <select value={eff.quietTo} onChange={(e) => set({ quietTo: Number(e.target.value) })} aria-label={he ? 'עד' : 'Until'}>
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>{`${String(h).padStart(2, '0')}:00`}</option>
              ))}
            </select>
          </span>
        </div>
        <small className="field-hint">{he ? 'מחברים: לכל היותר התראה אחת ביום, מאוחדת. מהכיתה: עד 3 ביום.' : 'From friends: at most one notification a day, merged. From your classes: up to 3 a day.'}</small>
      </details>
      {/* SPEC-CLASS-NOTIFICATIONS §4.7: each kind on or off (the device's permission stays as it is) */}
      <section className="k-card set-k" data-class-notify="1">
        <b className="set-sub">{he ? 'התראות כיתה' : 'Class notifications'}</b>
        {([
          ['classNew', he ? 'משימה חדשה מהמורה' : 'A new assignment from your teacher'],
          ['classFeedback', he ? 'המורה הגיב על הגשה' : 'Your teacher replied to a submission'],
          ['classDue', he ? 'משימה שמועדה מחר' : 'An assignment due tomorrow'],
          ['classDigest', he ? 'ריכוז הגשות יומי (למורה)' : 'Daily summary of submissions (teachers)'],
        ] as const).map(([k, label]) => (
          <label key={k} className="toggle-row">
            <input type="checkbox" checked={p.notify?.[k] !== false} onChange={(e) => set({ notify: { ...(p.notify ?? {}), [k]: e.target.checked } })} data-class-notify-key={k} />
            <span>{label}</span>
          </label>
        ))}
        {p.notify?.classDigest !== false && (
          <label className="field-row">
            <span>{he ? 'שעת הריכוז' : 'Summary time'}</span>
            <select value={p.classDigestHour ?? 18} onChange={(e) => set({ classDigestHour: Number(e.target.value) })} dir="ltr" data-class-digest-hour="1">
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>{`${String(h).padStart(2, '0')}:00`}</option>
              ))}
            </select>
          </label>
        )}
      </section>
      <section className="k-card set-k">
        <b className="set-sub">{he ? 'חסומים' : 'Blocked'}</b>
        <BlockedList lang={lang} signedIn={cloudConfigured} />
      </section>
    </>
  );
}
