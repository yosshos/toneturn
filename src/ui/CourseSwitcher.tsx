// The course button and the "my courses" sheet (0.61, SPEC-COURSES + SPEC-REDESIGN). One course is active; the
// path, the daily workout and Practice follow it. Adding a course switches to it (its placement test is offered on
// its first visit to the path).
import { useState } from 'react';
import { courseOf, type CourseId } from '../engine/courses';
import { visibleCourses } from '../partner';
import { Glyph } from './Glyph';
import { Icon } from './icons';
import type { TrackLevelsView } from '../engine/trackLevels';
import { isMulti, TrackPairs } from './TrackPairs';

type Lang = 'he' | 'en';

export function CourseChip({ active, lang, onOpen, variant = 'top', tracks }: { active: CourseId; lang: Lang; onOpen: () => void; variant?: 'top' | 'side'; /** SPEC-MULTI-TRACK §2.7: two or more tracks — their short form as the chip's second line. */ tracks?: TrackLevelsView | null }) {
  const c = courseOf(active);
  return (
    <button className={`course-chip ${variant}`} onClick={onOpen} aria-haspopup="dialog" aria-label={lang === 'he' ? `קורס: ${c.name.he}. החלפה` : `Course: ${c.name.en}. Switch`} data-course-chip={c.id}>
      <Glyph kind={c.glyph} color={c.color} size={variant === 'side' ? 34 : 30} />
      {isMulti(tracks) && tracks.course === active ? (
        <span className="cc-two" data-course-tracks={tracks.tracks.map((x) => x.track).join(',')}>
          <span className="cc-name">{variant === 'side' ? c.name[lang] : c.short[lang]}</span>
          <small className="cc-trk">
            <TrackPairs view={tracks} lang={lang} />
          </small>
        </span>
      ) : (
        <span className="cc-name">{variant === 'side' ? c.name[lang] : c.short[lang]}</span>
      )}
      <Icon k="down" size={14} className="cc-chev" />
    </button>
  );
}

export function CourseSheet({ mine, active, lang, onPick, onClose }: { mine: CourseId[]; active: CourseId; lang: Lang; onPick: (c: CourseId) => void; onClose: () => void }) {
  const [adding, setAdding] = useState(false);
  const he = lang === 'he';
  const others = visibleCourses().filter((c) => !mine.includes(c.id));
  const row = (id: CourseId, isNew = false) => {
    const c = courseOf(id);
    const on = id === active;
    return (
      <button key={id} className={`course-row ${on ? 'on' : ''}`} onClick={() => onPick(id)} aria-current={on ? 'true' : undefined} data-course={id}>
        <Glyph kind={c.glyph} color={c.color} size={48} />
        <span className="cr-text">
          <b>
            {c.name[lang]}
            {c.beta && <span className="beta-chip">{he ? 'בטא' : 'Beta'}</span>}
          </b>
          {c.note && <small className="course-note" data-course-note={c.id}>{c.note[lang]}</small>}
          {isNew && <small>{he ? 'מתחילים במבחן מיקום קצר, או מההתחלה' : 'Starts with a short placement test, or from the beginning'}</small>}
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
        <div className="course-list">{mine.map((id) => row(id))}</div>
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
 *  course's Path and Practice headers; Settings → learning has the same switch. */
export const EXAM_PREP_NAME = { he: 'הכנה לבגרות', en: 'Exam prep' } as const;

/** SPEC-JAZZ-FOLD §4 (owner 2026-11-19): "Jazz focus" replaces the Jazz course — a mode of Ear and of each playing
 *  course: the jazz pack opens whatever the background, and jazz comes earlier and weighs more. The same small switch
 *  as exam prep, on the Path and Practice headers; Settings → learning has it too. */
export const JAZZ_FOCUS_NAME = { he: 'מיקוד ג׳אז', en: 'Jazz focus' } as const;
export function JazzFocusSwitch({ on, lang, onChange }: { on: boolean; lang: Lang; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={`exam-switch jazz-switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} data-jazz-focus={on ? 'on' : 'off'}>
      <span className="es-track" aria-hidden="true">
        <i />
      </span>
      <span className="es-label">{JAZZ_FOCUS_NAME[lang]}</span>
    </button>
  );
}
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
