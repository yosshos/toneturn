// Theory help from the drills (AUDIT-THEORY-HELP-2026-12-01, owner OK 2026-12-01): a learner in a drill who has forgotten
// the theory opens, from the exercise screen, the concept's one-liner, its short lesson and its In-depth part.
//  - an "About: <concept>" link on the take's brief card, highlighted ("New idea") the first time the concept is met;
//  - one icon in the take's control row (a running take stops: not graded, like Stop);
//  - an overlay sheet (the exercise underneath never scrolls) with the glossary line, "Short lesson" and "In depth".
// Never auto-played: nothing opens by itself, and the count-in waits for Ready. Opening a lesson is not practice and not
// evidence — it writes only the lesson's existing "seen" flags (learned / miniSeen, by App's player); no XP, minutes,
// ticks, `knows`, streak or Path ✓ (guarded by tests/theoryHelp.test.ts).
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { MINI_LESSONS, lessonFor, teachesOf } from '../content/miniStore';
import type { Bi, MiniLesson } from '../content/miniTypes';
import { TERM_BY_ID, termsIn, type Term } from '../content/glossary';
import { CONCEPT_LESSON } from '../content/theoryConcepts';
import { familyById, levelOfDrill } from '../engine/drills/plan';
import { courseFamilies } from '../engine/areaMap';
import type { CourseId } from '../engine/courses';
import type { Drill, FamilyId } from '../engine/drills/types';
import type { LickContext } from '../engine/licks';
import type { Stimulus } from '../engine/lesson';
import { renderStimulus } from '../engine/lesson';
import { Icon } from './icons';
import { LineIcon } from './LineIcon';
import { piano } from './services';
import '../theoryhelp.css';

type Lang = 'en' | 'he';

/** What the sheet explains: a concept (or a lesson) and where its lesson opens. */
export interface TheoryTarget {
  /** conceptId, or "lesson:<id>" when it is only a lesson. */
  key: string;
  title: Bi;
  lesson: MiniLesson | null;
  /** The lesson opens on `step` of its In-depth part (`deep`) or of its short part. */
  deep: boolean;
  step?: number;
  term: Term | null;
}

/** The glossary line for a lesson without a stated term: the first term its title or takeaway names. */
const termOfLesson = (l: MiniLesson): Term | null => termsIn(`${l.title.en}. ${l.takeaway.en}`, 'en', 1)[0] ?? null;

/** A concept → its target (null when neither its lesson nor its term is shown). A lesson that is its own concept
 *  (no title in the table) shows the lesson's own title and the first term it names, keyed "lesson:<id>". */
export function theoryForConcept(conceptId: string): TheoryTarget | null {
  const d = CONCEPT_LESSON[conceptId];
  if (!d) return null;
  const lesson = MINI_LESSONS[d.lesson] ?? null;
  if (!d.title) return lesson ? { key: `lesson:${lesson.id}`, title: lesson.title, lesson, deep: false, term: (d.term && TERM_BY_ID[d.term]) || termOfLesson(lesson) } : null;
  const term = (d.term && TERM_BY_ID[d.term]) || (lesson ? termOfLesson(lesson) : null);
  if (!lesson && !term) return null;
  const steps = lesson ? (d.deep ? lesson.more ?? [] : lesson.steps) : [];
  return { key: conceptId, title: d.title, lesson, deep: !!d.deep && !!lesson?.more?.length, ...(d.step !== undefined && d.step < steps.length ? { step: d.step } : {}), term };
}

/** A lesson as a target (its own title, the first term it names). */
export function theoryForLesson(id: string | null | undefined): TheoryTarget | null {
  const lesson = id ? MINI_LESSONS[id] : undefined;
  if (!lesson) return null;
  return { key: `lesson:${lesson.id}`, title: lesson.title, lesson, deep: false, term: termOfLesson(lesson) };
}

/** An item ("tech:<level>", "vocal:<level>", "topic:<topic>[:<level>]", "game:<id>", "perform:<tab>", a path lesson id)
 *  → its target, through lessonFor (SPEC-LESSONS-PASS §2.1: the one resolver). */
export function theoryForItem(item: string, seen?: (lessonId: string) => boolean): TheoryTarget | null {
  const r = lessonFor(item, seen);
  return r ? theoryForConcept(r.concept) : null;
}

/** A technique level → its target. */
export const theoryForLevel = (levelId: string): TheoryTarget | null => theoryForItem(`tech:${levelId}`);

/** A family's first level: the target of a drill that is in the family but on no level of it (a coach stage item). */
const familyFirst = (family: string): TheoryTarget | null => {
  const first = familyById(family as FamilyId)?.levels[0];
  return first ? theoryForLevel(first.id) : null;
};

/** The drill being played → its level's target (null for items outside the technique catalogue: pieces, my song …). */
export function theoryForDrill(drill: Drill): TheoryTarget | null {
  try {
    const lv = levelOfDrill(drill);
    // A mixed level (AUDIT-SCALES scales-16: major and harmonic minor, one octave hands together) teaches the minor
    // concept; its major items (the key session's one-octave contrary step) get the family's first lesson instead.
    if (lv && teachesOf(`tech:${lv.id}`).includes('minor-scales') && !drill.spec.minor) return familyFirst(drill.spec.family);
    if (lv) return theoryForLevel(lv.id);
    // a coach stage item (stages.ts: its spec carries the stage's own keys) or an item no template matches: the family
    return familyFirst(drill.spec.family);
  } catch {
    return null;
  }
}

/** A lick's context → the concept behind it (the lick trainer). */
const LICK_CONCEPT: Partial<Record<LickContext, { concept?: string; lesson?: string }>> = {
  'major-251': { lesson: 'cadence-charts' },
  'minor-251': { concept: 'minor-ii-v' },
  altered: { concept: 'altered-dominant' },
  dominant: { lesson: 'vocab-lines' },
  blues: { lesson: 'blues-ear' },
  barry: { concept: 'six-dim-scale' },
  enclosure: { lesson: 'vocab-enclose' },
  guide: { concept: 'guide-tone-lines' },
  lines: { lesson: 'vocab-lines' },
};
export function theoryForLick(ctx: LickContext | 'free'): TheoryTarget | null {
  const m = ctx === 'free' ? undefined : LICK_CONCEPT[ctx];
  return (m?.concept ? theoryForConcept(m.concept) : null) ?? theoryForLesson(m?.lesson ?? 'lick-trainer');
}

/** The item key of a Path step (lessonFor): technique and vocal by level, a topic by its level, a game, a path lesson. */
export function pathStepItem(step: { kind: string; topic?: string; level?: number; lesson?: string; game?: string; ladder?: { family: string; ref: string } }): string | null {
  if (step.kind === 'tech' && step.ladder) return `tech:${step.ladder.ref}`;
  if (step.kind === 'vocal' && step.ladder) return `vocal:${step.ladder.ref}`;
  if (step.topic) return step.level !== undefined ? `topic:${step.topic}:${step.level}` : `topic:${step.topic}`;
  if (step.lesson) return step.lesson;
  if (step.game) return `game:${step.game}`;
  return null;
}

/** A Path step's lesson (the step sheet's "Lesson" / "In depth"). */
export function theoryForPathStep(step: Parameters<typeof pathStepItem>[0]): TheoryTarget | null {
  const item = pathStepItem(step);
  return item ? theoryForItem(item) : null;
}

/** A glossary term (the command palette): the concept that names it, else the term alone with the first lesson about it. */
export function theoryForTerm(termId: string): TheoryTarget | null {
  const term = TERM_BY_ID[termId];
  if (!term) return null;
  const concept = Object.entries(CONCEPT_LESSON).find(([, d]) => d.term === termId && !d.step && !d.deep)?.[0];
  const viaConcept = concept ? theoryForConcept(concept) : null;
  if (viaConcept) return { ...viaConcept, term };
  const lesson = Object.values(MINI_LESSONS).find((l) => term.match.en.test(l.title.en)) ?? null;
  return { key: `term:${termId}`, title: term.label, lesson, deep: false, term };
}

/**
 * The lessons of an instrument course (Lessons → "For this instrument"): every lesson its families' levels open (lessonFor).
 * Null for a course without technique families (Ear, Theory, Voice): no filter.
 */
export function lessonsForFamilies(families: ReadonlySet<string> | undefined): Set<string> | null {
  if (!families?.size) return null;
  const out = new Set<string>();
  for (const id of families) for (const lv of familyById(id as FamilyId)?.levels ?? []) {
    const l = lessonFor(`tech:${lv.id}`)?.lesson;
    if (l) out.add(l.id);
  }
  return out;
}

/** Lessons matching a search: title, takeaway, and the glossary terms the lesson names (both languages). */
export function searchLessons(lessons: MiniLesson[], q: string): MiniLesson[] {
  const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[֑-ׇ]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ');
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return lessons;
  return lessons.filter((l) => {
    const hay = norm(`${l.title.en} ${l.title.he} ${l.takeaway.en} ${l.takeaway.he} ${termsIn(`${l.title.en}. ${l.takeaway.en}`, 'en', 6).map((t) => `${t.label.en} ${t.label.he}`).join(' ')}`);
    return words.every((w) => hay.includes(w));
  });
}

/** A Path step's "Lesson" / "In depth" (AUDIT-THEORY-HELP §5.2): replays the step's lesson at any time, never counted. */
export function StepLessonRow({ step, lang }: { step: Parameters<typeof theoryForPathStep>[0]; lang: Lang }) {
  const api = useTheoryApi();
  const t = useMemo(() => theoryForPathStep(step), [step]);
  if (!api || !t?.lesson) return null;
  const lesson = t.lesson;
  const he = lang === 'he';
  const open = (deep: boolean) => api.open(lesson, { deep, ...(t.step !== undefined && deep === t.deep ? { step: t.step } : {}) }, () => undefined);
  return (
    <div className="th-step-lesson" data-step-lesson={lesson.id}>
      <button type="button" className="btn ghost small" onClick={() => open(false)} data-step-lesson-short="1">
        <Icon k="book" size={14} /> {he ? 'שיעור' : 'Lesson'}: <bdi>{t.title[lang]}</bdi>
      </button>
      {lesson.more?.length ? (
        <button type="button" className="btn ghost small" onClick={() => open(true)} data-step-lesson-deep="1">
          {he ? 'לעומק' : 'In depth'}
        </button>
      ) : null}
    </div>
  );
}

/** The lessons of a course's technique families (null: a course without them). */
export const lessonsForCourse = (course: string): Set<string> | null => lessonsForFamilies(courseFamilies(course as CourseId));

/** Lessons → filter key (sessionStorage): 'inst' = for this instrument (the default on an instrument course), 'all'. */
export const LESSON_FILTER_KEY = 'toneturn.lessonFilter';

/** Progress on an instrument course (AUDIT-THEORY-HELP §5.5): "Learn" — the course's theory lessons, how many are done. */
export function CourseLearnCard({ lang, course, learned, onOpen }: { lang: Lang; course: string; learned?: Record<string, string>; onOpen: () => void }) {
  const ids = lessonsForCourse(course);
  if (!ids?.size) return null;
  const done = [...ids].filter((id) => learned?.[id]).length;
  const he = lang === 'he';
  const open = () => {
    try {
      sessionStorage.setItem(LESSON_FILTER_KEY, 'inst');
      sessionStorage.setItem('toneturn.lessonTopic', 'all');
    } catch {
      /* private mode */
    }
    onOpen();
  };
  return (
    <button type="button" className="set-card in-entry course-learn" onClick={open} data-course-learn={course}>
      <span className="in-entry-n">
        <LineIcon k="theory" size={20} />
      </span>
      <span className="in-entry-text">
        <b>{he ? 'ללמוד את התאוריה' : 'Learn the theory'}</b>
        <small>
          {/* polish 2026-12-08: no discouraging zero ("0/121"), the count of lessons until the first is learned */}
          {he ? 'השיעורים של הקורס' : 'This course’s lessons'} · <bdi dir="ltr">{done ? `${done}/${ids.size}` : ids.size}</bdi>
        </small>
      </span>
      <span aria-hidden="true">
        <LineIcon k="chev" size={16} className="c2-chev" />
      </span>
    </button>
  );
}

/**
 * What closing a lesson writes (App's player, from anywhere — a drill's sheet, the Path, Lessons, the palette): only the
 * lesson's existing "seen" flags — `learned` when every step was heard, else `miniSeen`. Never practice or evidence.
 */
export function lessonSeenPatch(s: { learned?: Record<string, string>; miniSeen?: Record<string, string> } | null | undefined, lessonId: string, heardAll: boolean, now = new Date()): { learned: Record<string, string> } | { miniSeen: Record<string, string> } {
  const at = now.toISOString();
  return heardAll ? { learned: { ...(s?.learned ?? {}), [lessonId]: at } } : { miniSeen: { ...(s?.miniSeen ?? {}), [lessonId]: at } };
}

/** What App gives the drills: whether a lesson was seen, and how to open it over the screen (its player). */
export interface TheoryHelpApi {
  seen: (lessonId: string) => boolean;
  /** Open the lesson over the screen; `after` runs when it closes. Writes only the lesson's "seen" flags. */
  open: (lesson: MiniLesson, opts: { deep?: boolean; step?: number }, after: () => void) => void;
}
export const TheoryHelpContext = createContext<TheoryHelpApi | null>(null);
export const useTheoryApi = () => useContext(TheoryHelpContext);

const TX = {
  en: { about: 'About', newIdea: 'New idea', open: 'About this idea', short: 'Short lesson', shortHint: 'about 1 min', deep: 'In depth', deepHint: 'about 2 min', close: 'Close', play: 'Play', note: 'Reading is not practice: the take waits for you.' },
  he: { about: 'על הנושא', newIdea: 'רעיון חדש', open: 'על הרעיון', short: 'שיעור קצר', shortHint: 'כדקה', deep: 'לעומק', deepHint: 'כ־2 דקות', close: 'סגירה', play: 'השמעה', note: 'קריאה אינה תרגול: התרגיל מחכה לכם.' },
};

const playStim = async (stim: Stimulus[]) => {
  try {
    await piano.unlock();
    const r = renderStimulus(stim);
    await piano.play(r.events, r.length, new AbortController().signal);
  } catch {
    /* no audio */
  }
};

/** The sheet over the exercise: the glossary line, Short lesson, In depth. */
export function TheorySheet({ target, lang, onClose, onLesson }: { target: TheoryTarget; lang: Lang; onClose: () => void; onLesson: (deep: boolean) => void }) {
  const tx = TX[lang];
  const { lesson, term } = target;
  const id = `th-title-${target.key.replace(/[^a-z0-9-]/gi, '')}`;
  return (
    <div className="sheet-backdrop th-backdrop" onClick={onClose}>
      <div className="sheet th-sheet" role="dialog" aria-modal="true" aria-labelledby={id} data-theory-sheet={target.key} onClick={(e) => e.stopPropagation()}>
        <header className="th-head">
          <span>
            <small>{tx.about}</small>
            <h2 id={id}>{target.title[lang]}</h2>
          </span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={tx.close} data-theory-close="1">
            <Icon k="close" />
          </button>
        </header>
        {term ? (
          <div className="th-term" data-theory-term={term.id}>
            <p>
              <b>{term.label[lang]}</b> — {term.explain[lang]}
            </p>
            {term.example && <p className="th-example">{term.example[lang]}</p>}
            <button type="button" className="icon-btn th-play" onClick={() => void playStim(term.play)} aria-label={tx.play}>
              <Icon k="speaker" />
            </button>
          </div>
        ) : (
          lesson && <p className="th-term">{lesson.takeaway[lang]}</p>
        )}
        {lesson && (
          <div className="th-actions">
            <button type="button" className="btn primary" onClick={() => onLesson(false)} data-theory-short="1">
              <Icon k="book" /> {tx.short} <small>· {tx.shortHint}</small>
            </button>
            {lesson.more?.length ? (
              <button type="button" className="btn ghost" onClick={() => onLesson(true)} data-theory-deep="1">
                {tx.deep} <small>· {tx.deepHint}</small>
              </button>
            ) : null}
          </div>
        )}
        <p className="th-note">{tx.note}</p>
      </div>
    </div>
  );
}

/** The brief card's "About: <concept>" link; marked "New idea" while its lesson was never opened. */
export function AboutLink({ target, fresh, lang, onOpen }: { target: TheoryTarget; fresh: boolean; lang: Lang; onOpen: () => void }) {
  const tx = TX[lang];
  return (
    <button type="button" className={`link th-about ${fresh ? 'fresh' : ''}`} onClick={onOpen} data-theory-about={target.key} data-theory-fresh={fresh ? '1' : undefined}>
      {fresh && <span className="th-new">{tx.newIdea}</span>}
      <Icon k="book" size={14} />
      <span>
        {tx.about}: <bdi>{target.title[lang]}</bdi>
      </span>
    </button>
  );
}

/** The control row's icon. */
export function TheoryIcon({ target, fresh, lang, onOpen }: { target: TheoryTarget; fresh: boolean; lang: Lang; onOpen: () => void }) {
  const tx = TX[lang];
  return (
    <button type="button" className={`icon-btn th-icon ${fresh ? 'fresh' : ''}`} onClick={onOpen} aria-label={`${tx.about}: ${target.title[lang]}`} title={`${tx.about}: ${target.title[lang]}`} data-theory-icon={target.key}>
      {/* design review 2026-12-10: the header's reading-mode book (TalkToggle) sat on the same take screen — the concept's
          "About" is the bulb, so the two never read as one control */}
      <Icon k="tip" size={18} />
    </button>
  );
}

/**
 * The help of one take: the link, the icon, the sheet, and `busy` (the sheet or the lesson is open — the take must not
 * start on a note, and an auto count-in is cancelled by the caller's `onOpen`). Null target or no App provider: nothing.
 */
export function useTheoryHelp(target: TheoryTarget | null, lang: Lang, onOpen?: () => void): { busy: boolean; link: ReactNode; icon: ReactNode; sheet: ReactNode } {
  const api = useTheoryApi();
  const [state, setState] = useState<'closed' | 'sheet' | 'lesson'>('closed');
  const on = !!api && !!target;
  const fresh = on && !!target!.lesson && !api!.seen(target!.lesson.id);
  const open = () => {
    onOpen?.();
    setState('sheet');
  };
  if (!on) return { busy: false, link: null, icon: null, sheet: null };
  const t = target!;
  return {
    busy: state !== 'closed',
    link: <AboutLink target={t} fresh={fresh} lang={lang} onOpen={open} />,
    icon: <TheoryIcon target={t} fresh={fresh} lang={lang} onOpen={open} />,
    sheet:
      state === 'sheet' ? (
        <TheorySheet
          target={t}
          lang={lang}
          onClose={() => setState('closed')}
          onLesson={(deep) => {
            if (!t.lesson) return;
            setState('lesson');
            const step = t.step !== undefined && deep === t.deep ? t.step : undefined;
            api!.open(t.lesson, { deep, ...(step !== undefined ? { step } : {}) }, () => setState('closed'));
          }}
        />
      ) : null,
  };
}
