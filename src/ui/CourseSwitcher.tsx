// The course button and the "my courses" sheet (0.61, SPEC-COURSES + SPEC-REDESIGN). One course is active; the
// path, the daily workout and Practice follow it. SPEC-COURSE-ENTRY §5: tapping a new course opens its entry (Tracks)
// in place of adding it at once, and each course of mine has a small "Course settings" link.
import { useState } from 'react';
import { courseOf, type CourseId } from '../engine/courses';
import { isBetaCourse } from '../engine/registry';
import { visibleCourses } from '../partner';
import { Glyph } from './Glyph';
import { Icon } from './icons';
import { BetaPill } from './kit';
import type { TrackLevelsView } from '../engine/trackLevels';
import { isMulti, TrackPairs } from './TrackPairs';

type Lang = 'he' | 'en';

export function CourseChip({ active, lang, onOpen, variant = 'top', tracks }: { active: CourseId; lang: Lang; onOpen: () => void; variant?: 'top' | 'side'; /** SPEC-MULTI-TRACK §2.7: two or more tracks — their short form as the chip's second line. */ tracks?: TrackLevelsView | null }) {
  const c = courseOf(active);
  const name = variant === 'side' ? c.name[lang] : c.short[lang];
  const two = isMulti(tracks) && tracks.course === active ? tracks : null;
  const isBeta = isBetaCourse(c.id);
  const beta = isBeta ? (lang === 'he' ? ' (בטא)' : ' (Beta)') : '';
  return (
    <button className={`course-chip ${variant}`} onClick={onOpen} aria-haspopup="dialog" aria-label={lang === 'he' ? `קורס: ${c.name.he}${beta}. החלפה` : `Course: ${c.name.en}${beta}. Switch`} data-course-chip={c.id}>
      <Glyph kind={c.glyph} color={c.color} size={variant === 'side' ? 34 : 30} />
      {two || isBeta ? (
        <span className="cc-two" data-course-tracks={two?.tracks.map((x) => x.track).join(',')}>
          <span className="cc-name">{name}</span>
          <BetaPill lang={lang} when={isBeta} />
          {two && (
            <small className="cc-trk">
              <TrackPairs view={two} lang={lang} />
            </small>
          )}
        </span>
      ) : (
        <span className="cc-name">{name}</span>
      )}
      <Icon k="down" size={14} className="cc-chev" />
    </button>
  );
}

export function CourseSheet({ mine, active, lang, onPick, onAdd, onSettings, onClose, openAdding = false }: { mine: CourseId[]; active: CourseId; lang: Lang; onPick: (c: CourseId) => void; /** A course not mine: opens its entry. */ onAdd: (c: CourseId) => void; onSettings: (c: CourseId) => void; onClose: () => void; /** The "Add another course" card opens the sheet with the new-course list open. */ openAdding?: boolean }) {
  const [adding, setAdding] = useState(openAdding);
  const he = lang === 'he';
  const others = visibleCourses().filter((c) => !mine.includes(c.id));
  const row = (id: CourseId, isNew = false) => {
    const c = courseOf(id);
    const on = id === active;
    return (
      <button key={id} className={`course-row ${on ? 'on' : ''}`} onClick={() => (isNew ? onAdd(id) : onPick(id))} aria-current={on ? 'true' : undefined} data-course={id}>
        <Glyph kind={c.glyph} color={c.color} size={48} />
        <span className="cr-text">
          <b>
            {c.name[lang]}
            <BetaPill lang={lang} when={isBetaCourse(c.id)} />
          </b>
          {c.note && <small className="course-note" data-course-note={c.id}>{c.note[lang]}</small>}
          {isNew && !c.note && <small>{he ? 'מתחילים בבדיקת רמה קצרה, או מההתחלה' : 'Starts with a short level test, or from the beginning'}</small>}
        </span>
        {on && (
          <Icon k="check" size={22} />
        )}
      </button>
    );
  };
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet course-sheet" role="dialog" aria-modal="true" aria-label={he ? 'הקורסים שלי' : 'My courses'} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden="true" />
        <h2>{he ? 'הקורסים שלי' : 'My courses'}</h2>
        <p className="field-hint">{he ? 'לכל קורס מסלול, אימון יומי ותרגול משלו. הרצף והנקודות משותפים.' : 'Each course has its own path, daily workout and practice. Streak and points are shared.'}</p>
        <div className="course-list">
          {mine.map((id) => (
            <div key={id} className="course-mine">
              {row(id)}
              <div className="row-set">
                <button type="button" className="k-btn k-sm k-ghost" onClick={() => onSettings(id)} data-course-settings-link={id}>
                  <Icon k="settings" size={16} />
                  {he ? 'הגדרות הקורס' : 'Course settings'}
                </button>
              </div>
            </div>
          ))}
        </div>
        {others.length > 0 &&
          (adding ? (
            <div className="course-list add">{others.map((c) => row(c.id, true))}</div>
          ) : (
            <button className="course-add" onClick={() => setAdding(true)} data-course-add="1">
              <Icon k="plus" size={18} />
              {he ? 'קורס חדש' : 'New course'}
            </button>
          ))}
      </div>
    </div>
  );
}

/** 0.67 (owner 2026-11-10): exam prep is a mode of the Ear course (was the Exams course). A small switch on the Ear
 *  course's Path and Practice headers; Ear's Course settings has the same switch (SPEC-COURSE-ENTRY §6). */
export const EXAM_PREP_NAME = { he: 'הכנה לבגרות', en: 'Exam prep' } as const;

export function ExamPrepSwitch({ on, lang, onChange }: { on: boolean; lang: Lang; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={`exam-switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} data-exam-prep={on ? 'on' : 'off'}>
      <span className="es-track" aria-hidden="true">
        <i />
      </span>
      <span className="es-label">{EXAM_PREP_NAME[lang]}</span>
    </button>
  );
}
