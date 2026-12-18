// The one lesson link (SPEC-LESSONS-PASS R4 / R5, owner 2026-12-18; first built for AUDIT-THEORY-HELP-2026-12-01): every
// exercise surface that can start a take opens its item's lesson the same way —
//  - an "About: <concept>" link on a brief card, highlighted ("New idea") until the lesson is seen;
//  - one bulb icon in the exercise's existing control row (no new row: the exercise still fits one screen);
//  - an overlay sheet (the exercise underneath never scrolls) with the glossary line, "Short lesson" and "In depth".
// Opening it during a take stops the take ungraded (the surface's `onOpen`), and closing it returns to the same take state
// (R6). Never opens by itself. Opening a lesson is not practice and not evidence: it writes only the lesson's "seen" flags
// (learned / miniSeen, App's player); no XP, minutes, ticks, `knows`, streak or Path tick (tests/theoryHelp.test.ts).
// No other component opens TheorySheet or a mini-lesson player from inside an exercise (C5).
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { MiniLesson } from '../content/miniTypes';
import type { Stimulus } from '../engine/lesson';
import { renderStimulus } from '../engine/lesson';
import { Icon } from './icons';
import { piano } from './services';
import { theoryForItem, theoryForPathStep, type TheoryTarget } from './TheoryHelp';
import '../theoryhelp.css';

type Lang = 'en' | 'he';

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
export function useLessonLink(target: TheoryTarget | null, lang: Lang, onOpen?: () => void, onClose?: () => void): { busy: boolean; link: ReactNode; icon: ReactNode; sheet: ReactNode } {
  const api = useTheoryApi();
  const [state, setState] = useState<'closed' | 'sheet' | 'lesson'>('closed');
  const on = !!api && !!target;
  const fresh = on && !!target!.lesson && !api!.seen(target!.lesson.id);
  const open = () => {
    onOpen?.();
    setState('sheet');
  };
  const close = () => {
    setState('closed');
    onClose?.();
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
          onClose={close}
          onLesson={(deep) => {
            if (!t.lesson) return;
            setState('lesson');
            const step = t.step !== undefined && deep === t.deep ? t.step : undefined;
            api!.open(t.lesson, { deep, ...(step !== undefined ? { step } : {}) }, close);
          }}
        />
      ) : null,
  };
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

/** The bulb and its sheet for an item (SPEC-LESSONS-PASS R4): the surfaces without a brief card of their own (Vocal,
 *  Perform, drums, the arcade games, a piece page, the question exercises). Nothing when the item has no lesson. */
export function LessonLink({ item, target, lang, onOpen, onClose }: { item?: string | null; target?: TheoryTarget | null; lang: Lang; onOpen?: () => void; onClose?: () => void }) {
  const t = useMemo(() => (target !== undefined ? target : item ? theoryForItem(item) : null), [item, target]);
  const h = useLessonLink(t, lang, onOpen, onClose);
  if (!h.icon) return null;
  return (
    <span className="th-link" data-lesson-link={t?.key}>
      {h.icon}
      {h.sheet}
    </span>
  );
}
