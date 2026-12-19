// "Topics I learned" (spec X): every mini-lesson heard to the end, by area — with the ones still to
// discover shown as silhouettes. Any lesson can be replayed from here.

import { HeText } from './BidiText';
import { useState } from 'react';
import { MINI_LESSONS } from '../content/miniStore';
import type { AreaId, MiniLesson } from '../content/miniTypes';
import type { Strings } from '../i18n/strings';
import type { Settings } from '../storage/progress';
import { GlossaryList, MiniLessonPlayer } from './MiniLesson';
import { Icon } from './icons';
import { LESSON_FILTER_KEY, lessonsForCourse, searchLessons } from './TheoryHelp';

export const AREAS: AreaId[] = ['ear', 'harmony', 'rhythm', 'theory', 'jazz', 'voice', 'world', 'play'];

export function learnedCount(settings: Settings) {
  return Object.keys(settings.learned ?? {}).filter((id) => MINI_LESSONS[id]).length;
}

export function LearnedScreen({ t, settings, name, onLearned, onBack }: { t: Strings; settings: Settings; name: string | null; onLearned: (id: string) => void; onBack: () => void }) {
  const lang = settings.uiLang;
  const learned = settings.learned ?? {};
  const [open, setOpen] = useState<MiniLesson | null>(null);
  const [deep, setDeep] = useState(false);
  // Practice → Lessons (owner 2026-11-08): the short theory lessons, split and filtered by topic like the games list.
  const [topic, setTopicState] = useState<AreaId | 'all' | 'glossary'>(() => {
    try {
      return (sessionStorage.getItem('toneturn.lessonTopic') as AreaId | 'all' | 'glossary' | null) ?? 'all';
    } catch {
      return 'all';
    }
  });
  const setTopic = (x: AreaId | 'all' | 'glossary') => {
    setTopicState(x);
    try {
      sessionStorage.setItem('toneturn.lessonTopic', x);
    } catch {
      /* fine */
    }
  };
  const every = Object.values(MINI_LESSONS);
  const total = every.length;
  const got = every.filter((l) => learned[l.id]).length;
  const he = lang === 'he';
  // AUDIT-THEORY-HELP §5.3: a search (titles, takeaways, the terms a lesson names) and, on an instrument course, the
  // "For this instrument" filter (its technique levels' lessons; the default there).
  const mine = lessonsForCourse(settings.activeCourse ?? 'ear');
  const [query, setQuery] = useState('');
  const [inst, setInstState] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(LESSON_FILTER_KEY) !== 'all';
    } catch {
      return true;
    }
  });
  const setInst = (v: boolean) => {
    setInstState(v);
    try {
      sessionStorage.setItem(LESSON_FILTER_KEY, v ? 'inst' : 'all');
    } catch {
      /* fine */
    }
  };
  const all = searchLessons(mine && inst ? every.filter((l) => mine.has(l.id)) : every, query);
  const areas = AREAS.filter((a) => all.some((l) => l.area === a));
  return (
    <main className="panel-screen learned lessons2">
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={t.back}>
          <Icon k="back" />
        </button>
        <h1>{he ? 'שיעורים' : 'Lessons'}</h1>
      </header>
      <section className="ls-summary">
        <span className="ls-meter" aria-hidden="true">
          <span style={{ width: `${Math.round((got / Math.max(1, total)) * 100)}%` }} />
        </span>
        <small>
          <b dir="ltr">
            {got}/{total}
          </b>{' '}
          {he ? 'שיעורים שהשלמתם' : 'lessons completed'}
        </small>
      </section>
      {topic !== 'glossary' && (
        <div className="ls-search">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={he ? 'חיפוש שיעור או מונח…' : 'Search a lesson or a term…'} aria-label={he ? 'חיפוש שיעור' : 'Search lessons'} data-lesson-search="1" />
          {mine && (
            <div className="chips" role="group" aria-label={he ? 'סינון' : 'Filter'}>
              <button type="button" className={`chip ${inst ? 'on' : ''}`} aria-pressed={inst} onClick={() => setInst(true)} data-lesson-filter="inst">
                {he ? 'לכלי שלי' : 'For this instrument'}
              </button>
              <button type="button" className={`chip ${!inst ? 'on' : ''}`} aria-pressed={!inst} onClick={() => setInst(false)} data-lesson-filter="all">
                {he ? 'כל השיעורים' : 'All lessons'}
              </button>
            </div>
          )}
        </div>
      )}
      <div className="chips ls-topics" role="tablist" aria-label={he ? 'נושאים' : 'Topics'}>
        {(['all', ...areas, 'glossary'] as const).map((x) => (
          <button key={x} role="tab" aria-selected={topic === x} className={`chip ${topic === x ? 'on' : ''}`} onClick={() => setTopic(x)} data-lesson-topic={x}>
            {x === 'all' ? (he ? 'הכול' : 'All') : x === 'glossary' ? (he ? 'מילון' : 'Glossary') : t.areaNames[x]}
          </button>
        ))}
      </div>
      {topic === 'glossary' ? (
        <GlossaryList lang={lang} title={t.glossaryTitle} hint={t.glossaryHint} />
      ) : !areas.length ? (
        <p className="ls-empty" data-lesson-empty="1">{he ? 'לא נמצא שיעור' : 'No lesson found'}</p>
      ) : (
        areas
          .filter((a) => topic === 'all' || topic === a)
          .map((a) => {
            const ls = all.filter((l) => l.area === a);
            const n = ls.filter((l) => learned[l.id]).length;
            return (
              <section key={a} className="set-card learned-area" data-area={a}>
                <h2>
                  {t.areaNames[a]}{' '}
                  <small dir="ltr">
                    {n}/{ls.length}
                  </small>
                </h2>
                <ul className="ls-list">
                  {ls.map((l) => {
                    const has = !!learned[l.id];
                    return (
                      <li key={l.id}>
                        <button className={`learned-card ls-row ${has ? 'got' : 'todo'}`} data-learned-card={l.id} onClick={() => (setDeep(false), setOpen(l))}>
                          <span className="ls-mark" aria-hidden="true">
                            {has ? '✓' : ''}
                          </span>
                          <span className="ls-text">
                            <b>
                              <HeText text={l.title[lang]} lang={lang} />
                            </b>
                            {has && (
                              <small>
                                <HeText text={l.takeaway[lang]} lang={lang} />
                              </small>
                            )}
                          </span>
                          <span className="ls-go" aria-hidden="true">
                            <Icon k="fwd" />
                          </span>
                        </button>
                        {l.more?.length ? (
                          <button className="ls-deep" data-lesson-deep={l.id} onClick={() => (setDeep(true), setOpen(l))} aria-label={he ? `${l.title[lang]} — לעומק` : `${l.title[lang]} — in depth`}>
                            {he ? 'לעומק' : 'In depth'}
                          </button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
      )}
      {open && (
        <MiniLessonPlayer
          t={t}
          settings={settings}
          lesson={open}
          name={name}
          startDeep={deep}
          onFinish={(heardAll) => {
            if (heardAll) onLearned(open.id);
            setOpen(null);
          }}
        />
      )}
    </main>
  );
}
