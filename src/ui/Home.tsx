
import { CourseChip } from './CourseSwitcher';
import { ConsentBody } from './lazyScreens';
import { useCourse } from './courseContext';
import type { DomainId } from '../engine/rating';
import { StreakChip } from './Streak';
import type { StreakState } from '../engine/streak';
import { applyUpdate, pwa } from '../pwa';
import { topicProgress } from '../engine/recommend';
import { useState, useSyncExternalStore } from 'react';
import { LESSON_ORDER, type LessonId } from '../engine/lesson';
import { personalOrder, type Intake } from '../engine/intake';
import type { InputMode } from '../engine/session';
import { asksVoice, byVoice, showsModeSwitch } from '../engine/answerMode';
import type { Strings } from '../i18n/strings';
import { InstallButton } from './brand/InstallButton';
import type { Progress, Settings } from '../storage/progress';
import { MicIcon, ModeSwitch } from './bits';
import { UNLOCK_ALL } from './services';
import { Icon } from './icons';
import { Button, Sheet } from './kit';
import { PaperGlyph, type GlyphKind } from './Glyph';
import { cutFor } from './paper/Paper';
import { LangPicker } from './LangPicker';
import { activeLocale } from '../i18n/translate';
import { KeysSoundButton, type KeysSoundProp } from './KeysSound';


interface Props {
  keysSound?: KeysSoundProp;
  /** The class bell (SPEC-CLASS-NOTIFICATIONS §4.5): shown in the top bar. */
  bell?: React.ReactNode;
  t: Strings;
  settings: Settings;
  progress: Progress;
  /** Extra header icons (month in review, spec AG S16). */
  headerExtra?: React.ReactNode;
  /** Today's workout (spec AH W1). */
  workout?: React.ReactNode;
  /** Under the workout (0.63): daily goal, league, today's quests. */
  today?: React.ReactNode;
  /** SPEC-STYLE-FOCUS §9: the one style card (taster, preferences, a teacher's suggestion) under today's cards. */
  styleCard?: React.ReactNode;
  /** The side panel on a computer (this week, daily challenge, progression of the day). */
  aside?: React.ReactNode;
  /** Teacher assignments (today's homework), when there are some. */
  assigned?: React.ReactNode;
  streak: StreakState;
  onStreak: () => void;
  onPractice: (id: LessonId, consented: boolean) => void;
  onButtonsInstead: (id: LessonId) => void;
  onMode: (m: InputMode) => void;
  whatsNew: { unseen: boolean; onSeen: () => void };
  onPlacement: (domain?: DomainId | null) => void;
  /** The active course's own level test (instrument courses: the playing test; voice: the sung one). */
  onFindLevel: () => void;
  /** The areas this course measures (one chip each); empty = the course has one test, opened at once. */
  levelAreas: DomainId[];
  onMenu: () => void;
  /** Things to resume (placement, last session), the freeze toast, the catch-up card. */
  news: React.ReactNode;
  /** SPEC-COURSE-START: the active course has not started yet — its first-run hero ("Start: <taste>") replaces Today. */
  startHero?: React.ReactNode;
  /** Under the hero: "Or start from lesson 1" (the ear course, before its welcome card is answered). */
  startLessonLink?: boolean;
}

export type NodeState = 'done' | 'current' | 'open' | 'locked';

/** Lesson i unlocks when lesson i-1 has been completed at least once. */
export function lessonStates(progress: Progress, order: LessonId[] = LESSON_ORDER): Record<LessonId, NodeState> {
  const out = {} as Record<LessonId, NodeState>;
  let currentSet = false;
  order.forEach((id, i) => {
    const done = (progress.lessons[id]?.completions ?? 0) > 0;
    const prevDone = i === 0 || (progress.lessons[order[i - 1]]?.completions ?? 0) > 0;
    const placed = progress.placementUnlocks?.includes(id) ?? false;
    if (done) out[id] = 'done';
    else if (prevDone || placed || UNLOCK_ALL) {
      out[id] = currentSet ? 'open' : 'current';
      currentSet = true;
    } else out[id] = 'locked';
  });
  return out;
}

export function nextLessonId(progress: Progress, order: LessonId[] = LESSON_ORDER): LessonId {
  const st = lessonStates(progress, order);
  return order.find((id) => st[id] === 'current') ?? order[order.length - 1];
}

export function starsFor(best: number, total: number) {
  const r = total ? best / total : 0;
  return r >= 1 ? 3 : r >= 0.6 ? 2 : r > 0 ? 1 : 0;
}

export const TOTALS: Partial<Record<LessonId, number>> = { 'bflat-two-homes': 3, 'degrees-135': 5, 'major-minor': 5, cadences: 4, 'sing-home-five': 3, intervals: 6, inversions: 5, 'notes-degrees': 6, 'sing-names': 4, 'sing-degrees': 3, 'rhythm-r1': 5, 'rhythm-r2': 5, 'rhythm-r3': 5, runs: 5, 'rhythm-r4': 5, 'rhythm-r5': 5, 'rhythm-r6': 5, 'rhythm-r7': 5, 'rhythm-r8': 5, 'note-sequences': 5, 'jazz-1': 5, songs: 5 };

/**
 * Today (SPEC-TODAY, owner 2026-11-07): the screen brings the player to today's workout and lets them edit it — plus
 * one small Find my level button. Everything else moved to its own place (Path: topics and practice rooms; Play:
 * puzzles and challenges; Progress: areas and ranks; Settings: account). First run keeps the welcome hero.
 */
export function Home({ t, settings, progress, streak, onStreak, onPractice, onButtonsInstead, onMode, whatsNew, onFindLevel, onMenu, news, assigned, headerExtra, workout, today, startHero, startLessonLink, keysSound, bell }: Props) {
  const [consentFor, setConsentFor] = useState<LessonId | null>(null);
  const lang = settings.uiLang;
  // The path in the player's own order of areas (intake questionnaire).
  const order = personalOrder((settings.intake as Intake | null | undefined)?.priorities, settings.track);
  const next = nextLessonId(progress, order);
  const beginner = settings.track === 'explorer' || settings.track === 'hobby';
  const placed = (progress.lessons.placement?.completions ?? 0) > 0;

  // First visit: finding your level is the default first step (spec addendum, user testing).
  const firstRun = !placed && progress.history.length === 0 && !LESSON_ORDER.some((id) => (progress.lessons[id]?.completions ?? 0) > 0);
  const start = (id: LessonId) => {
    if (asksVoice(settings)) return setConsentFor(id);
    onPractice(id, false);
  };
  return (
    <main className="home today-screen c2-today">
      <TopBar t={t} lang={lang} streak={streak} onStreak={onStreak} whatsNew={whatsNew} headerExtra={headerExtra} onMenu={onMenu} home keysSound={keysSound} bell={bell} />

      {/* The workout is the one hero; resume / catch-up / offers move under it as a quiet list. */}
      {(startHero || firstRun) && news}

      {startHero ? (
        <>
          {startHero}
          {/* How to answer (voice-first), and — before the ear course's welcome is answered — the classic first lesson. */}
          <div className="cs-hero-extra">
            {showsModeSwitch(settings) && (
              <div className="cs-answer">
                <span className="cs-answer-label" aria-hidden="true">
                  {t.answerWith}
                </span>
                <ModeSwitch mode={settings.mode} onChange={onMode} t={t} />
              </div>
            )}
            {startLessonLink && (
              <Button size="sm" variant="ghost" onClick={() => start(next)}>
                {t.startFromLessonOne}
              </Button>
            )}
          </div>
        </>
      ) : firstRun ? (
        <section className="hero first-run">
          <div className="hero-copy">
            <h1>{t.firstRunTitle}</h1>
            <p className="blurb">{t.firstRunBlurb}</p>
            {showsModeSwitch(settings) && <ModeSwitch mode={settings.mode} onChange={onMode} t={t} />}
            {beginner ? (
              <>
                <Button size="lg" variant="primary" block className="first-run-cta" onClick={() => start(next)}>
                  {t.intake.startBasics}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onFindLevel()}>
                  {t.intake.findLevelInstead}
                </Button>
              </>
            ) : (
              <>
                <Button size="lg" variant="primary" block className="first-run-cta" onClick={() => onFindLevel()} icon={byVoice(settings) ? <MicIcon /> : undefined}>
                  {t.findLevel}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => start(next)}>
                  {t.startFromLessonOne}
                </Button>
              </>
            )}
          </div>
        </section>
      ) : (
        <>
          <h1 className="sr-only">The 7th Sense — {t.homeToday}</h1>
          {/* Polish 2026-12-08 (owner: Today too busy, the approved preview): the workout is the one block with the one
              primary button; a teacher's homework and the conditional notices sit under it. The week, the day's numbers,
              the repertoire goal, the quests and the style card live on Progress › Overview; Find my level on Me. */}
          {workout}
          {assigned}
          {today}
          <div className="st-news">{news}</div>
        </>
      )}

      {consentFor && (
        <Sheet
          lang={lang}
          onClose={() => setConsentFor(null)}
          title={
            <>
              <MicIcon /> {t.consentTitle}
            </>
          }
          actions={
            <>
              <Button size="lg" variant="primary" block autoFocus onClick={() => onPractice(consentFor, true)}>
                {t.consentAllow}
              </Button>
              <Button size="md" variant="ghost" block onClick={() => onButtonsInstead(consentFor)}>
                {t.consentButtons}
              </Button>
            </>
          }
          data-home-consent="1"
        >
          <p>
            <ConsentBody lang={lang} />
          </p>
        </Sheet>
      )}
    </main>
  );
}


/**
 * The app's top bar (owner 2026-11-07): logo, streak, what's new / gift, month review, install / update, menu — the
 * same on every main tab (Today, Path, Progress, Play, Friends), never inside an exercise.
 */
export function TopBar({ t, lang, streak, onStreak, whatsNew, onMenu, home = false, keysSound, bell, tracks }: { /** SPEC-MULTI-TRACK §2.7: the active course's tracks (two or more): the course chip's second line. */ tracks?: import('../engine/trackLevels').TrackLevelsView | null; /** The class bell. */ bell?: React.ReactNode; t: Strings; lang: 'he' | 'en'; streak: StreakState; onStreak: () => void; whatsNew: { unseen: boolean; onSeen: () => void }; headerExtra?: React.ReactNode; onMenu: () => void; /** The home screen: the lit streak flame flickers softly. */ home?: boolean; /** The app sound for MIDI keys (shown while a keyboard is connected). */ keysSound?: KeysSoundProp }) {
  // 0.61 (SPEC-REDESIGN, NavMap): course · streak · menu. "What's new" and the month review live in the menu (a dot
  // on the menu button says there is something new); update / install stay a small icon.
  const p = useSyncExternalStore(pwa.subscribe, pwa.get);
  const pwaUp = p.updateReady || (!p.installed && (p.canInstall || p.iosManual || import.meta.env.PROD));
  const course = useCourse();
  return (
    <header className={`topbar v2-topbar ${pwaUp ? 'pwa-up' : ''}`}>
      <CourseChip active={course.active} lang={lang} onOpen={course.open} tracks={tracks} />
      <div className="stats">
        <StreakChip t={t} st={streak} onOpen={onStreak} home={home} />
        <HeaderPwa t={t} lang={lang} />
        {keysSound && <KeysSoundButton {...keysSound} />}
        <LangPicker compact current={activeLocale() ?? lang} uiLang={lang} />
        {bell}
        <button className={`icon-btn menu-btn ${whatsNew.unseen ? 'has-dot' : ''}`} onClick={onMenu} aria-label={whatsNew.unseen ? `${t.menu} · ${lang === 'he' ? 'יש חדש' : 'something new'}` : t.menu}>
          <Icon k="menu" size={22} />
        </button>
      </div>
    </header>
  );
}

/** The plain node icons (Arcade road, Practice rooms, a path step without its own symbol) as Paper drawings. */
export const NODE_GLYPH = { ear: 'ear', steps: 'scales', chord: 'chords', cadence: 'prog', mic: 'mic', map: 'roadmap', review: 'memory', puzzle: 'puzzle', drum: 'rhythm' } as const satisfies Record<string, GlyphKind>;
export function NodeIcon({ kind, size = 30 }: { kind: keyof typeof NODE_GLYPH; size?: number }) {
  return <PaperGlyph kind={NODE_GLYPH[kind]} width={size} height={size} cut={cutFor(size)} className="node-glyph" />;
}

/** "Done X of Y" per topic across the whole path. */
export function TopicBars({ t, progress }: { t: Strings; progress: Progress }) {
  const rows = topicProgress((id) => (progress.lessons[id]?.completions ?? 0) > 0);
  return (
    <section className="topic-bars" aria-label={t.topics}>
      <h2>{t.topics}</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.id} data-topic={r.id}>
            <span className="tb-name">{t.topicNames[r.id]}</span>
            <span className="tb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={r.total} aria-valuenow={r.done} aria-label={t.topicNames[r.id]}>
              <span style={{ width: `${(100 * r.done) / r.total}%` }} />
            </span>
            <span className="tb-count" dir="ltr">
              {r.done}/{r.total}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Header actions from the PWA state: a gold "update" button when a new version is waiting, an install emoji when not installed. */
function HeaderPwa({ t, lang }: { t: Strings; lang: 'he' | 'en' }) {
  const p = useSyncExternalStore(pwa.subscribe, pwa.get);
  const [howTo, setHowTo] = useState(false);
  return (
    <>
      {p.updateReady && (
        <button className="icon-btn hdr-action update-btn" onClick={() => applyUpdate()} title={t.updateReady} aria-label={t.updateReady} data-update-btn="1">
          <Icon k="again" size={20} />
          <span className="hdr-label">{t.updateShort}</span>
          <span className="hdr-dot" aria-hidden="true" />
        </button>
      )}
      <InstallButton lang={lang} />
      {howTo && (
        <div className="sheet-backdrop" onClick={() => setHowTo(false)}>
          <div className="sheet install-sheet" role="dialog" aria-modal="true" aria-label={t.installApp} onClick={(e) => e.stopPropagation()}>
            <h2>{t.installApp}</h2>
            <p>{p.iosManual ? t.installIos : t.installHint}</p>
            <button className="btn primary" onClick={() => setHowTo(false)}>
              {t.done}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
