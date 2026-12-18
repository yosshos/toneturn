// SPEC-COURSE-ENTRY v0.2 §5 (mockup docs/mock-course-entry.html, approved 2026-12-18): the screens of the one course-entry
// flow — E1 the course (first entry, one course), E2 Tracks (first entry and adding a course), E4 "How shall we begin?",
// E5 Course settings (a sheet; a centred dialog on a computer) and the one-time "Add another course" card. Every screen
// renders from the course registry (EntryRegistryContext; the real one by default). No course or track id is named here.

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import { entrySteps, startChoices, type EntryKind, type EntryStep } from '../engine/courseEntry';
import type { CourseTracks } from '../engine/styleFocus';
import type { SelfReport } from '../engine/courseStart';
import { GOAL_NAMES, type Goal } from '../engine/path';
import { courseSettingCards, type CourseSet } from '../engine/registry/settings';
import { INSTRUMENT_DEFS, type InstrumentId } from '../engine/registry';
import type { ChannelSelf } from '../engine/channelPlan';
import { KIT_NOTICE } from '../engine/drumKit';
import { Glyph } from './Glyph';
import { Icon } from './icons';
import { nameOf, TrackPicker, useEntryRegistry, TRACKS_TITLE, ALSO_TITLE } from './TrackPicker';
import { ExamPrepSwitch } from './CourseSwitcher';
import { RatingRow } from './CourseStart';
import '../coursestart.css';

type Lang = 'en' | 'he';

// ---------------------------------------------------------------- the progress dots (one set for the whole entry)

/** The entry's dots for the course being entered: which step is now, of how many (entrySteps). */
export interface EntryDots {
  at: (step: EntryStep) => { step: number; of: number };
}
export const EntryDotsContext = createContext<EntryDots | null>(null);
export function entryDots(course: string | null, kind: EntryKind, report: SelfReport | undefined, reg = undefined as Parameters<typeof entrySteps>[0] | undefined): EntryDots {
  return {
    at: (step) => {
      const steps = reg ? entrySteps(reg, course, kind, report) : [];
      const i = steps.indexOf(step);
      return { step: Math.max(0, i), of: Math.max(1, steps.length) };
    },
  };
}
export const useEntryDots = (): EntryDots | null => useContext(EntryDotsContext);

/** The onboarding head: Back and the dots of this step. */
export function EntryHead({ lang, onBack, step, fallback }: { lang: Lang; onBack: () => void; step: EntryStep; fallback?: { step: number; of: number } }) {
  const d = useEntryDots()?.at(step) ?? fallback ?? { step: 0, of: 1 };
  return (
    <header className="ob-head">
      <button className="icon-btn" onClick={onBack} aria-label={lang === 'he' ? 'חזרה' : 'Back'}>
        <Icon k="back" />
      </button>
      <div className="ob-progress" aria-hidden="true" data-dots={`${d.step}/${d.of}`}>
        {Array.from({ length: d.of }, (_, k) => (
          <i key={k} className={k < d.step ? 'done' : k === d.step ? 'now' : ''} />
        ))}
      </div>
      <span className="ob-skip" />
    </header>
  );
}

/** The course line over a step (glyph and name). */
export function CourseLine({ course, lang, children }: { course: string; lang: Lang; children?: ReactNode }) {
  const def = useEntryRegistry().display(course);
  return (
    <div className="cs-course">
      <Glyph kind={def.glyph} color={def.color} size={30} />
      <b>{def.name[lang]}</b>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- E1 the course (first entry)

/** A course played on a drum kit (its instrument row's check is the kit's). */
const kitCourse = (reg: ReturnType<typeof useEntryRegistry>, c: string) => {
  const inst = reg.row(c).instrument;
  return !!inst && (INSTRUMENT_DEFS as Record<string, { setup: unknown } | undefined>)[inst as InstrumentId]?.setup === 'kit';
};

/** E1: one course, radio (D1). The list is the registry in its order (as the build offers it). Continue commits nothing:
 *  the pick is stored in the pending entry. */
export function CoursePickStep({ lang, picked, onPick, onBack, onNext }: { lang: Lang; picked: CourseId | null; onPick: (c: CourseId) => void; onBack: () => void; onNext: () => void }) {
  const reg = useEntryRegistry();
  const he = lang === 'he';
  const list = reg.courses.filter(reg.visible).map(reg.display);
  return (
    <section className="ob-courses" data-entry="course">
      <EntryHead lang={lang} onBack={onBack} step="course" />
      <h1>{he ? 'מה בא לך ללמוד?' : 'What would you like to learn?'}</h1>
      <div className="ob-course-grid" role="radiogroup" aria-label={he ? 'קורס' : 'Course'}>
        {list.map((c) => {
          const on = picked === c.id;
          return (
            <button key={c.id} role="radio" aria-checked={on} className={`ob-course ${on ? 'on' : ''}`} onClick={() => onPick(c.id as CourseId)} data-ob={`course-${c.id}`}>
              <Glyph kind={c.glyph} color={c.color} size={44} />
              <b>{c.name[lang]}</b>
              {c.beta && <span className="beta-chip">{he ? 'בטא' : 'Beta'}</span>}
            </button>
          );
        })}
      </div>
      {/* 0.66 (owner): a course's need, shown once it is picked (a kit course: an e-kit by MIDI is recommended) */}
      {list
        .filter((c) => c.note && picked === c.id)
        .map((c) => (
          <p key={c.id} className="kit-notice ob-course-note" data-course-note={c.id}>
            <b>{kitCourse(reg, c.id) ? KIT_NOTICE[lang] : c.note![lang]}</b>
          </p>
        ))}
      <p className="field-hint" data-entry-hint="more">{he ? 'אפשר להוסיף קורסים בהמשך.' : 'You can add more courses later.'}</p>
      <button className="btn primary ob-next" disabled={!picked} onClick={onNext} data-ob="courses-next">
        {he ? 'המשך' : 'Continue'}
      </button>
    </section>
  );
}

// ---------------------------------------------------------------- E2 Tracks

/** E2: the course's tracks (heading "Tracks", no question) and its "Also" row; each tap is stored at once by the caller. */
export function TracksStep({ course, lang, value, onChange, onBack, onNext, nested = false }: { course: CourseId; lang: Lang; value: CourseTracks; onChange: (r: CourseTracks) => void; onBack: () => void; onNext: () => void; /** Inside the onboarding's own main. */ nested?: boolean }) {
  const reg = useEntryRegistry();
  const L = lang === 'he' ? 'he' : 'en';
  const hasTrackChoice = reg.row(course).tracks.length > 0;
  const Root = nested ? 'section' : 'main';
  return (
    <Root className={nested ? 'cs-tracks' : 'onboarding cs-screen cs-tracks'} data-course-start="tracks" data-cs-course={course}>
      <EntryHead lang={lang} onBack={onBack} step="tracks" />
      <CourseLine course={course} lang={lang} />
      <h1>{hasTrackChoice ? TRACKS_TITLE[L] : ALSO_TITLE[L]}</h1>
      <TrackPicker course={course} lang={lang} value={value} onChange={onChange} place="entry" />
      <button className="btn primary ob-cta" onClick={onNext} data-tracks-next="1">
        {lang === 'he' ? 'המשך' : 'Continue'}
      </button>
    </Root>
  );
}

/** A course with no Tracks step (nothing to pick): the entry commits at once (§2.1), once. */
export function CommitNow({ onCommit }: { onCommit: () => void }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    onCommit();
  }, [onCommit]);
  return null;
}

// ---------------------------------------------------------------- E4 How shall we begin?

/** E4: the level test or from the beginning; a tap acts (no Continue). "I play well" lists the test first (D9). */
export function StartChoiceStep({ course, lang, report, onPick, onBack }: { course: CourseId; lang: Lang; report?: SelfReport; onPick: (c: 'test' | 'zero') => void; onBack: () => void }) {
  const he = lang === 'he';
  const rows = {
    test: { b: he ? 'בדיקת רמה' : 'Find my level', s: he ? <><bdi>3–6</bdi> דקות, והמסלול זז למקום שלכם</> : '3–6 minutes; the path moves to where you are' },
    zero: { b: he ? 'להתחיל מההתחלה' : 'Start from the beginning', s: he ? 'השיעור הראשון, עכשיו.' : 'The first lesson, right now.' },
  };
  return (
    <main className="onboarding cs-screen cs-start" data-course-start="start" data-cs-course={course}>
      <EntryHead lang={lang} onBack={onBack} step="start" />
      <CourseLine course={course} lang={lang} />
      <h1>{he ? 'איך נתחיל?' : 'How shall we begin?'}</h1>
      <div className="ob-choices" role="list">
        {startChoices(report).map((k) => (
          <button key={k} className="ob-choice" onClick={() => onPick(k)} data-start-choice={k}>
            <b>{rows[k].b}</b>
            <small>{rows[k].s}</small>
          </button>
        ))}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------- E5 Course settings

export interface CourseSettingsValues {
  tracks: CourseTracks;
  set: CourseSet;
  examPrep: boolean;
  /** The goal shown when another setting sets it (Ear: exam prep, the Jazz add-on); null = the learner's own. */
  goalFrom: { goal: Goal; by: 'exam' } | { goal: Goal; by: 'extra'; extra: string } | null;
  goal: Goal;
  self: ChannelSelf;
}
const T = {
  goal: { en: 'Goal', he: 'מטרה' },
  goalHint: { en: 'Sets which skills come first on this course’s path.', he: 'קובעת אילו מיומנויות באות ראשונות במסלול של הקורס הזה.' },
  goalByExam: { en: 'Set by Exam prep while it is on.', he: 'נקבעת לפי ״הכנה לבגרות״ כל עוד היא פועלת.' },
  newSteps: { en: 'New steps', he: 'הצעד החדש' },
  guide: { en: 'Guide me', he: 'הדריכו אותי' },
  choose: { en: 'I choose', he: 'אני בוחר' },
  guideHint: { en: 'Your daily workout includes the next new step.', he: 'האימון היומי כולל צעד חדש מהמסלול.' },
  chooseHint: { en: 'No New block: strengthen and review. The path fills in from what you do.', he: 'בלי בלוק חדש: חיזוק וחזרה. המסלול מתמלא ממה שאתם עושים.' },
  answers: { en: 'Ways of answering', he: 'דרכי מענה' },
  noSing: { en: 'No singing', he: 'בלי שירה' },
  noMic: { en: 'No microphone', he: 'בלי מיקרופון' },
  answersBoth: { en: 'Leaves out what needs singing or the microphone in this course.', he: 'משאיר בחוץ את מה שצריך שירה או מיקרופון בקורס הזה.' },
  answersKeys: { en: 'No microphone: takes and games here use the MIDI keyboard only.', he: <>בלי מיקרופון: נגינות ומשחקים בקורס הזה רק במקלדת <bdi>MIDI</bdi>.</> },
  answersKit: { en: 'No microphone: takes and games here use the e-kit by MIDI only.', he: <>בלי מיקרופון: נגינות ומשחקים בקורס הזה רק בתופים אלקטרוניים ב־<bdi>MIDI</bdi>.</> },
  channel: { en: 'By ear and from notes', he: 'משמיעה ומתווים' },
  channelHint: { en: 'Your own estimate, 1 to 5. Measured takes replace it step by step.', he: 'ההערכה שלכם, 1 עד 5. המדידה מהנגינות מחליפה אותה בהדרגה.' },
  byEar: { en: 'Playing by ear', he: 'לנגן משמיעה' },
  fromNotes: { en: 'Playing from notes', he: 'לנגן מתווים' },
  findLevel: { en: 'Find my level', he: 'בדיקת רמה' },
  rebuild: { en: 'Rebuild the next unit', he: 'לבנות מחדש את היחידה הבאה' },
  rebuilt: { en: 'Your next unit will be built again.', he: 'היחידה הבאה תיבנה מחדש.' },
} as const;

/** "Set by the Jazz add-on while it is on." — the add-on named from its track row. */
const goalByExtra = (name: string, L: Lang) => (L === 'he' ? `נקבעת לפי התוספת ״${name}״ כל עוד היא פועלת.` : `Set by the ${name} add-on while it is on.`);

/**
 * E5: one course's settings, rendered by §3.5's rule — Tracks and Also (the course row), then every course-scope card the
 * row lists whose `shownWhen` holds, in SETTING_DEFS order, then Find my level and Rebuild the next unit. Every change is
 * saved at once (no Save). `fingerCoach`: the existing card, passed in by the caller (it reads the fingering store).
 */
export function CourseSettingsSheet({
  course,
  lang,
  v,
  onTracks,
  onSet,
  onExamPrep,
  onSelf,
  onFindLevel,
  onRebuild,
  onClose,
  fingerCoach,
  shared = null,
}: {
  course: CourseId;
  lang: Lang;
  v: CourseSettingsValues;
  onTracks: (r: CourseTracks) => void;
  onSet: (p: Partial<CourseSet>) => void;
  onExamPrep: (on: boolean) => void;
  onSelf: (s: ChannelSelf) => void;
  onFindLevel: () => void;
  onRebuild: () => void;
  onClose: () => void;
  fingerCoach?: ReactNode;
  shared?: number | null;
}) {
  const reg = useEntryRegistry();
  const row = reg.row(course);
  const L = lang === 'he' ? 'he' : 'en';
  const [rebuilt, setRebuilt] = useState(false);
  const kind = row.instrument ? (INSTRUMENT_DEFS as Record<string, { kind: string } | undefined>)[row.instrument]?.kind : null;
  const cards = courseSettingCards(row);
  const card = (id: (typeof cards)[number]): ReactNode => {
    switch (id) {
      case 'examPrep':
        return <ExamPrepSwitch on={v.examPrep} lang={lang} onChange={onExamPrep} />;
      case 'goal': {
        const shown = v.goalFrom?.goal ?? v.goal;
        return (
          <>
            <label className="field-row ce-goal">
              <span className="sec-h">{T.goal[L]}</span>
              <select value={shown} disabled={!!v.goalFrom} onChange={(e) => onSet({ goal: e.target.value })} data-course-goal={shown}>
                {(v.goalFrom && !row.goals.includes(v.goalFrom.goal) ? [v.goalFrom.goal, ...row.goals] : row.goals).map((g) => (
                  <option key={g} value={g}>
                    {GOAL_NAMES[g as Goal]?.[L] ?? g}
                  </option>
                ))}
              </select>
            </label>
            <p className="field-hint">{v.goalFrom ? (v.goalFrom.by === 'extra' ? goalByExtra(nameOf(reg, v.goalFrom.extra, lang), L) : T.goalByExam[L]) : T.goalHint[L]}</p>
          </>
        );
      }
      case 'pathMode': {
        const m = v.set.pathMode ?? 'guide';
        return (
          <>
            <div className="field-row path-mode" data-course-path-mode={m}>
              <span className="sec-h">{T.newSteps[L]}</span>
              <div className="seg" role="radiogroup" aria-label={T.newSteps[L]}>
                {(['guide', 'choose'] as const).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={m === k} className={`chip small ${m === k ? 'on' : ''}`} data-path-mode-opt={k} onClick={() => onSet({ pathMode: k })}>
                    {T[k][L]}
                  </button>
                ))}
              </div>
            </div>
            <p className="field-hint">{m === 'guide' ? T.guideHint[L] : T.chooseHint[L]}</p>
          </>
        );
      }
      case 'answers':
        return (
          <>
            <h3 className="sec-h">{T.answers[L]}</h3>
            <div className="intake-chips">
              {row.answers.includes('sing') && (
                <button type="button" className={`chip ${v.set.noSing ? 'on' : ''}`} aria-pressed={!!v.set.noSing} onClick={() => onSet({ noSing: !v.set.noSing })} data-answer-opt="sing">
                  <Icon k="mute" /> {T.noSing[L]}
                </button>
              )}
              {row.answers.includes('mic') && (
                <button type="button" className={`chip ${v.set.noMic ? 'on' : ''}`} aria-pressed={!!v.set.noMic} onClick={() => onSet({ noMic: !v.set.noMic })} data-answer-opt="mic">
                  <Icon k="mic" />
                  <Icon k="close" size={12} /> {T.noMic[L]}
                </button>
              )}
            </div>
            <p className="field-hint">{row.answers.includes('sing') ? T.answersBoth[L] : kind === 'kit' ? T.answersKit[L] : T.answersKeys[L]}</p>
          </>
        );
      case 'channelSelf':
        return (
          <>
            <h3 className="sec-h">{T.channel[L]}</h3>
            <p className="field-hint">{T.channelHint[L]}</p>
            <RatingRow id="ear" lang={lang} label={T.byEar[L]} value={v.self.ear} onPick={(ear) => onSelf({ ...v.self, ear })} />
            <RatingRow id="reading" lang={lang} label={T.fromNotes[L]} value={v.self.reading} onPick={(reading) => onSelf({ ...v.self, reading })} />
          </>
        );
      case 'fingerCoach':
        return fingerCoach ?? null;
    }
  };
  const name = reg.display(course).name[lang];
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet course-sheet course-settings" role="dialog" aria-modal="true" aria-label={name} onClick={(e) => e.stopPropagation()} data-course-settings={course}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="ce-head">
          <h2>{name}</h2>
          <button type="button" className="icon-btn ce-close" onClick={onClose} aria-label={lang === 'he' ? 'סגירה' : 'Close'}>
            <Icon k="close" />
          </button>
        </div>
        {(row.tracks.length > 0 || row.extras.length > 0) && (
          <div className="ce-sec">
            <TrackPicker course={course} lang={lang} value={v.tracks} onChange={onTracks} shared={shared} place="settings" />
          </div>
        )}
        {cards.map((id) => (
          <div key={id} className="ce-sec" data-setting={id}>
            <hr className="ce-sep" />
            {card(id)}
          </div>
        ))}
        <hr className="ce-sep" />
        <div className="ce-end">
          <button type="button" className="k-btn k-sm k-ghost" onClick={onFindLevel} data-course-find-level="settings">
            <Icon k="target" /> {T.findLevel[L]}
          </button>
          <button
            type="button"
            className="k-btn k-sm k-ghost"
            onClick={() => {
              onRebuild();
              setRebuilt(true);
            }}
            data-course-rebuild="1"
          >
            <Icon k="again" /> {T.rebuild[L]}
          </button>
        </div>
        {rebuilt && <p className="field-hint">{T.rebuilt[L]}</p>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the one-time "Add another course" card

export function AddCourseCard({ lang, others, onChoose, onLater }: { lang: Lang; /** Course names not yet mine, in registry order. */ others: string[]; onChoose: () => void; onLater: () => void }) {
  const he = lang === 'he';
  const list = others.slice(0, 3);
  const line = he ? `${list.join(', ')} ועוד. לכל קורס מסלול משלו.` : `${list.join(', ')} and more. Each course has its own path.`;
  return (
    <div className="cs-card cs-add-course" data-add-course-card="1">
      <span>
        <b>{he ? 'להוסיף עוד קורס' : 'Add another course'}</b>
        <small>{line}</small>
      </span>
      <div className="row">
        <button className="k-btn k-md" onClick={onChoose} data-add-course="choose">
          {he ? 'לבחור קורס' : 'Choose a course'}
        </button>
        <button className="k-btn k-md k-quiet" onClick={onLater} data-add-course="later">
          {he ? 'לא עכשיו' : 'Not now'}
        </button>
      </div>
    </div>
  );
}
