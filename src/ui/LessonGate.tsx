// The lesson rule in Today (IA 2026-12-07, owner), the same in every course: a NEW concept gets its short lesson first
// (with "Skip, I know this"); a concept already proven in play goes straight to practice ("Known from your playing"),
// with "Open the lesson anyway". One sheet, one primary button.
import { useEffect } from 'react';
import { isTypingTarget } from './typingTarget';
import { Button } from './kit';

type Lang = 'en' | 'he';

export interface LessonGateSpec {
  title: string;
  known: boolean;
  lesson: () => void;
  practice: () => void;
  /** "Skip, I know this" on a new concept: saves the skip mark (the lesson never comes back), then practice. */
  skip?: () => void;
  /** Closing the sheet (Back, Escape, the backdrop) for a caller on its own screen (a DrillRun's start); else the host's. */
  close?: () => void;
}

const TX = {
  en: {
    newEyebrow: 'New concept',
    newBody: 'A short lesson first, then practice.',
    start: 'Start the lesson',
    skip: 'Skip, I know this',
    knownEyebrow: 'Known from your playing',
    knownBody: 'Your playing already shows this. Straight to practice.',
    practise: 'Practice',
    anyway: 'Open the lesson anyway',
    close: 'Close',
  },
  he: {
    newEyebrow: 'מושג חדש',
    newBody: 'קודם שיעור קצר, אחר כך תרגול.',
    start: 'להתחיל את השיעור',
    skip: 'דילוג, אני מכיר את זה',
    knownEyebrow: 'מוכר מהנגינה',
    knownBody: 'הנגינה שלך כבר מראה את זה. ישר לתרגול.',
    practise: 'לתרגול',
    anyway: 'לפתוח את השיעור בכל זאת',
    close: 'סגירה',
  },
} as const;

export function LessonGate({ lang, spec, onClose }: { lang: Lang; spec: LessonGateSpec; onClose: () => void }) {
  const t = TX[lang];
  useEffect(() => {
    const k = (e: KeyboardEvent) => !isTypingTarget(e) && e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="c2-gate" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()} data-lesson-gate={spec.known ? 'known' : 'new'}>
      <div className="c2-sheet" role="dialog" aria-modal="true" aria-label={spec.title} dir={lang === 'he' ? 'rtl' : 'ltr'}>
        <div className="c2-eyebrow">{spec.known ? t.knownEyebrow : t.newEyebrow}</div>
        <h2 dir="auto">{spec.title}</h2>
        <p>{spec.known ? t.knownBody : t.newBody}</p>
        <div className="c2-gate-acts">
          <Button size="lg" variant="primary" block onClick={spec.known ? spec.practice : spec.lesson} data-gate-primary>
            {spec.known ? t.practise : t.start}
          </Button>
          <Button size="md" variant="ghost" onClick={spec.known ? spec.lesson : (spec.skip ?? spec.practice)} data-gate-alt>
            {spec.known ? t.anyway : t.skip}
          </Button>
        </div>
      </div>
    </div>
  );
}
