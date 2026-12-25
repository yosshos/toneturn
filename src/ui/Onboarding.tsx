// The first minute (owner 2026-11-08: "the first screen is uninviting — it should open with an animation of the logo,
// and think again whether a questionnaire is the right first step"). Research (Duolingo, Simply Piano, Yousician,
// Headspace): open with the brand, one promise, a first win within ~20 s, then at most a few questions; ask the rest
// later, in context. So:
//   Opening  — src/ui/brand/Splash.tsx (once a day, over the app).
//   Welcome  — one line of promise · Start · I already have an account.
//   Taste    — two notes: which one was higher? (a first, real win before any question)
//   Course   — what to learn: one course (SPEC-COURSE-ENTRY D1; more are added later from the course sheet).
//   Tracks   — the course's tracks and its "Also" row (skipped when there is nothing to pick). Both are stored in the
//              pending entry at once (Settings.courseEntry); Continue on Tracks commits the course.
//   Then the first course starts (SPEC-COURSE-START, 2026-11-11): its welcome card asks "Where are you?" (that also sets
//   the level here), the setup is a musical moment, a taste lesson, a measured first win — no level test before music.
import { LegalLinks } from './Legal';
import { Toni } from './Toni';
import type { CourseId } from '../engine/courses';
import { copy, defaultCourse, wordmark } from '../partner';
import { COURSE_DEFS, INSTRUMENT_DEFS } from '../engine/registry';
import { pendingTracks, REAL_REGISTRY, tracksStepShown, type CourseEntryPending } from '../engine/courseEntry';
import { CourseWelcome } from './CourseStart';
import { CoursePickStep, EntryDotsContext, entryDots, TracksStep } from './CourseEntry';
import { useEffect, useState } from 'react';
import { intakeSettings, trackOf, type Intake, type Level4 } from '../engine/intake';
import { defaultPacks } from '../engine/path';
import type { Settings } from '../storage/progress';
import type { IntakeResult } from './Intake';
import { piano } from './services';
import { Icon } from './icons';
import { Logo } from './brand/Logo';
import { InstallButton } from './brand/InstallButton';
import { LangPicker } from './LangPicker';
import { type LocaleCode } from '../i18n/locales';
import { activeLocale } from '../i18n/translate';

type Lang = 'en' | 'he';

const TX = {
  en: {
    promise: 'Train the ear that musicians have.',
    sub: 'Hear intervals, chords and rhythm — sing, play and read — a few minutes a day, at your level.',
    start: 'Get started',
    account: 'I already have an account',
    tasteQ: 'Two notes. Which one was higher?',
    listen: 'Listen',
    first: 'The first',
    second: 'The second',
    right: 'Right — that is your ear at work.',
    wrong: (first: boolean) => `It was the ${first ? 'first' : 'second'} one. Ears sharpen quickly; here is a clearer pair.`,
    again: 'Try a clearer pair',
    next: 'Continue',
    goalQ: 'What would you like most?',
    instQ: 'What do you play?',
    levelQ: 'Where are you starting from?',
    startQ: 'How shall we begin?',
    findLevel: 'Find my level',
    findHint: 'About 10 minutes, one skill after another — stop any time and continue later.',
    basics: 'Start from the beginning',
    basicsHint: 'The first lesson, right now.',
    later: 'You can change all of this later in Settings.',
    skip: 'Skip',
  },
  he: {
    promise: 'לאמן את האוזן שיש למוזיקאים.',
    sub: 'לשמוע מרווחים, אקורדים וקצב — לשיר, לנגן ולקרוא — כמה דקות ביום, ברמה שלכם.',
    start: 'להתחיל',
    account: 'יש לי כבר חשבון',
    tasteQ: 'שני צלילים. איזה מהם היה גבוה יותר?',
    listen: 'להקשיב',
    first: 'הראשון',
    second: 'השני',
    right: 'נכון — זאת האוזן שלכם בעבודה.',
    wrong: (first: boolean) => `דווקא ${first ? 'הראשון' : 'השני'} היה גבוה יותר. האוזן מתחדדת מהר; הנה זוג ברור יותר.`,
    again: 'זוג ברור יותר',
    next: 'המשך',
    goalQ: 'מה הכי מעניין אתכם?',
    instQ: 'על מה אתם מנגנים?',
    levelQ: 'מאיפה אתם מתחילים?',
    startQ: 'איך נתחיל?',
    findLevel: 'בדיקת רמה',
    findHint: 'כעשר דקות, מיומנות אחרי מיומנות — אפשר לעצור בכל רגע ולהמשיך אחר כך.',
    basics: 'להתחיל מההתחלה',
    basicsHint: 'השיעור הראשון, עכשיו.',
    later: 'אפשר לשנות הכל אחר כך בהגדרות.',
    skip: 'דילוג',
  },
};

type Step = 'welcome' | 'taste' | 'course' | 'where' | 'tracks';
// 0.61 (SPEC-COURSES): "goal" and "instrument" became one step — the courses. SPEC-COURSE-START: the level and "how to
// begin" moved into the first course's welcome card. SPEC-COURSE-ENTRY: one course, then its Tracks.
// Owner 2026-12-24 (D2): "Where are you?" before the tracks, so someone new picks his track himself.
const ORDER: Step[] = ['welcome', 'taste', 'course', 'where', 'tracks'];
/** §2.1: welcome and the taste are kept on this device only (nothing is stored in Settings before a course is picked). */
export const ENTRY_DRAFT_KEY = 'toneturn.entry.draft.v1';
const draftStep = (): Step | null => {
  try {
    const v = localStorage.getItem(ENTRY_DRAFT_KEY);
    return v === 'welcome' || v === 'taste' || v === 'course' ? v : null;
  } catch {
    return null;
  }
};

/** The intake built from the three answers (the rest: defaults; the full questionnaire stays in Settings). */
export function quickIntake(inst: string, music: Level4): IntakeResult {
  const theory = music;
  const reading = (music >= 2 ? 2 : music) as 0 | 1 | 2;
  const plays = inst === 'none' ? [] : [inst];
  const intake: Intake = {
    v: 1,
    at: new Date().toISOString(),
    music,
    singing: ((COURSE_DEFS as Record<string, (typeof COURSE_DEFS)[CourseId] | undefined>)[inst]?.entry.verb === 'sing' ? Math.max(1, music) : 1) as Level4,
    theory,
    reading,
    plays,
    priorities: null,
    motivation: 'learn',
    minutes: 10,
    packs: defaultPacks(trackOf({ music, theory, reading }), plays),
    noSing: false,
    noMic: false,
  };
  const s = intakeSettings(intake);
  const patch: Partial<Settings> = { intake, track: s.track, cleanView: s.cleanView, miniLessons: s.miniLessons, ...(s.noteViews ? { noteViews: s.noteViews } : {}) };
  // the answer instrument: a course whose row plays a keyboard or a neck (the registry), never a list of names
  const row = (COURSE_DEFS as Record<string, (typeof COURSE_DEFS)[CourseId] | undefined>)[inst];
  const kind = row?.modes[0].instrument ? INSTRUMENT_DEFS[row.modes[0].instrument].kind : null;
  if (kind === 'keyboard' || kind === 'strings-on-neck') patch.instrument = inst as Settings['instrument'];
  return { intake, patch };
}

/** The intake for a set of courses at a music level: the instrument is the first
 *  instrument course (onboarding, and the first course's self-report that refines the level). */
export function onboardingIntake(picked: CourseId[], music: Level4): IntakeResult {
  // the first playing course, else a singing one (the course rows' entry verb)
  const inst = picked.find((c) => COURSE_DEFS[c].entry.verb === 'play') ?? picked.find((c) => COURSE_DEFS[c].entry.verb === 'sing') ?? 'none';
  return quickIntake(inst, music);
}

export function Onboarding({ lang, onDone, onSignIn, entry, onEntry }: { lang: Lang; /** Continue on Tracks: the caller commits the pending entry with this intake. */ onDone: (r: IntakeResult) => void; onSignIn: () => void; /** SPEC-COURSE-ENTRY §2.1 the pending first entry (resume after Back or reload). */ entry?: CourseEntryPending | null; onEntry: (e: CourseEntryPending | null) => void }) {
  const tx = TX[lang];
  // the screen's language: a translated locale when one is on, else Hebrew / English
  const loc: LocaleCode = activeLocale() ?? lang;
  const pending = entry?.kind === 'first' ? entry : null;
  const picked = pending?.course ?? null;
  const [step, setStep] = useState<Step>(() => (picked ? (!pending?.report ? 'where' : tracksStepShown(REAL_REGISTRY, picked) ? 'tracks' : 'course') : (draftStep() ?? 'welcome')));
  useEffect(() => {
    try {
      localStorage.setItem(ENTRY_DRAFT_KEY, step);
    } catch {
      /* private mode */
    }
  }, [step]);
  const pick = (c: CourseId) => onEntry({ kind: 'first', course: c, tracks: c === picked ? (pending?.tracks ?? null) : null, ...(c === picked && pending?.report ? { report: pending.report } : {}), at: new Date().toISOString() });
  // The course starts with its welcome card; its "Where are you?" refines the level (0 until then).
  const finish = () => {
    try {
      localStorage.removeItem(ENTRY_DRAFT_KEY);
    } catch {
      /* private mode */
    }
    onDone(onboardingIntake([picked ?? defaultCourse()], 0));
  };
  // Zoom-out D #6: a miss is never the last word — the retry is a clearly wider pair (an easy first win).
  const [taste, setTaste] = useState<{ hi: 0 | 1; heard: boolean; said: 'right' | 'wrong' | null; wide?: boolean }>(() => ({ hi: Math.random() < 0.5 ? 0 : 1, heard: false, said: null }));
  const i = ORDER.indexOf(step);
  const next = () => setStep(ORDER[Math.min(ORDER.length - 1, i + 1)]);
  const back = () => setStep(ORDER[Math.max(0, i - 1)]);
  const dots = entryDots(picked, 'first', pending?.report, REAL_REGISTRY);

  const playTaste = async () => {
    await piano.unlock();
    const lo = 60 + Math.floor(Math.random() * 5);
    const hi = taste.wide ? lo + 9 + Math.floor(Math.random() * 4) : lo + 3 + Math.floor(Math.random() * 4);
    const [a, b] = taste.hi === 0 ? [hi, lo] : [lo, hi];
    const ctl = new AbortController();
    await piano
      .play(
        [
          { midi: a, start: 0, duration: 0.7, velocity: 0.72 },
          { midi: b, start: 0.9, duration: 0.9, velocity: 0.72 },
        ],
        2,
        ctl.signal,
      )
      .catch(() => {});
    setTaste((t) => ({ ...t, heard: true }));
  };
  const answerTaste = (k: 0 | 1) => setTaste((t) => ({ ...t, said: k === t.hi ? 'right' : 'wrong' }));

  if (step === 'where' && picked)
    return (
      <EntryDotsContext.Provider value={dots}>
        <CourseWelcome
          key={picked}
          course={picked}
          lang={lang}
          undecided
          report={pending?.report}
          onBack={back}
          onReport={(report) => {
            onEntry({ ...pending!, report, tracks: report === pending?.report ? pending.tracks : null, at: new Date().toISOString() });
            if (tracksStepShown(REAL_REGISTRY, picked)) next();
            else finish();
          }}
        />
      </EntryDotsContext.Provider>
    );
  return (
    <EntryDotsContext.Provider value={dots}>
    <main className={`onboarding ob-${step} ${step === 'course' || step === 'tracks' ? 'cs-screen' : ''}`} data-onboarding={step}>
      {step === 'taste' && (
        <header className="ob-head">
          <button className="icon-btn" onClick={back} aria-label={lang === 'he' ? 'חזרה' : 'Back'}>
            <Icon k="back" />
          </button>
          <div className="ob-progress" aria-hidden="true" data-dots={`${dots.at('taste').step}/${dots.at('taste').of}`}>
            {Array.from({ length: dots.at('taste').of }, (_, k) => (
              <i key={k} className={k === dots.at('taste').step ? 'now' : ''} />
            ))}
          </div>
          <button className="link ob-skip" onClick={next}>
            {tx.skip}
          </button>
        </header>
      )}

      {step === 'welcome' && (
        <section className="ob-welcome">
          <div className="ob-brand-row">
            <div className="ob-brand">
              <Logo size={44} />
              <span className="ob-word">{wordmark(lang)}</span>
            </div>
            <div className="ob-brand-actions">
              <InstallButton lang={lang} />
            </div>
          </div>
          <div className="ob-hero">
            <Toni state="draw" size={200} />
          </div>
          <h1>{copy('ob.slogan', lang, { he: 'לשמוע. להבין. לבצע.', en: 'Hear. Understand. Perform.' })}</h1>
          <p>{copy('ob.sub', lang, { he: 'שמיעה, תאוריה ונגינה, בקצב שלכם: מעשר דקות עד שעה ביום.', en: 'Ear, theory and playing, at your pace: ten minutes to an hour a day.' })}</p>
          {/* The language comes first (owner 2026-11-19: most testers speak Hebrew; the default follows the phone). */}
          {/* docs/SPEC-I18N.md: Hebrew and English up front, the translated languages (once offered) in a third cell */}
          <div className="ob-lang-row" data-ob-lang>
            <LangPicker current={loc} uiLang={lang} />
          </div>
          <div className="ob-actions">
            <button className="btn primary ob-cta" onClick={next} data-ob="start">
              {tx.start}
            </button>
            <button className="btn ghost ob-account" onClick={onSignIn} data-ob="account">
              {tx.account}
            </button>
          </div>
          <LegalLinks lang={lang} />
        </section>
      )}

      {step === 'taste' && (
        <section className="ob-taste">
          <h1>{tx.tasteQ}</h1>
          <button className={`ob-listen ${taste.heard ? 'heard' : ''}`} onClick={() => void playTaste()} data-ob="listen" aria-label={tx.listen}>
            <Icon k="speaker" size={34} />
            <span>{tx.listen}</span>
          </button>
          <div className="ob-pair">
            {([0, 1] as const).map((k) => (
              <button key={k} className={`ob-choice ${taste.said && k === taste.hi ? 'right' : ''} ${taste.said === 'wrong' && k !== taste.hi ? 'wrong' : ''}`} disabled={!taste.heard || !!taste.said} onClick={() => answerTaste(k)} data-ob={`taste-${k}`}>
                <b>{k === 0 ? tx.first : tx.second}</b>
              </button>
            ))}
          </div>
          <p className={`ob-said ${taste.said ?? ''}`} aria-live="polite">
            {taste.said === 'right' ? tx.right : taste.said === 'wrong' ? tx.wrong(taste.hi === 0) : ' '}
          </p>
          <div className="ob-actions">
            {taste.said === 'wrong' && (
              <button className="btn primary ob-cta" onClick={() => setTaste({ hi: Math.random() < 0.5 ? 0 : 1, heard: false, said: null, wide: true })} data-ob="taste-again">
                {tx.again}
              </button>
            )}
            <button className={`btn ${taste.said === 'wrong' ? 'ghost' : 'primary ob-cta'}`} disabled={!taste.said} onClick={next} data-ob="taste-next">
              {tx.next}
            </button>
          </div>
        </section>
      )}

      {step === 'course' && <CoursePickStep lang={lang} picked={picked} onPick={pick} onBack={back} onNext={next} />}
      {step === 'tracks' && picked && (
        <TracksStep course={picked} lang={lang} value={pendingTracks(REAL_REGISTRY, pending)!} onChange={(r) => onEntry({ ...pending!, tracks: r, at: new Date().toISOString() })} onBack={back} onNext={finish} nested />
      )}
    </main>
    </EntryDotsContext.Provider>
  );
}
