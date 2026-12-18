// SPEC-MULTI-TRACK §2.9 (MT2): the one track picker — the course's tracks as toggles (1 to N, at least one), then, with
// two or more, the main track and its helper line; one line on what adding or removing does. It writes the ordered
// course record (`Settings.courseTracks`: the first entry is the main track; never `Settings.track`, the intake path).
// Controlled: the caller stores the record (course settings) or keeps it until the course start's Continue.
// A course without a track table picks ONE of its preset rows here (SPEC-WORKOUT-SUBAREA §9.2): the same chips, one on.

import { useEffect, useRef, useState } from 'react';
import type { CourseId } from '../engine/courses';
import { courseOf } from '../engine/courses';
import { courseRowIds, hasRows, type TrackId } from '../engine/styles';
import { toggleTrack, withMainTrack, type CourseTracks } from '../engine/styleFocus';
import type { Lang } from '../engine/levelLabel';
import { trackName } from './trackName';
import '../track-parts.css';

/** §2.9 the add / remove line ("Jazz starts from your shared core (Level 4) …" / "Classical is hidden. …"). */
export function trackChangeLine(kind: 'add' | 'remove', t: TrackId, lang: Lang, shared: number | null): string {
  const n = trackName(t, lang);
  if (lang === 'he')
    return kind === 'add'
      ? `${n} מתחיל מהליבה המשותפת שלכם${shared !== null ? ` (רמה ${shared})` : ''} וממה שכבר עברתם בו. בדיקה קצרה יכולה לשבץ אתכם גבוה יותר.`
      : `${n} מוסתר. כל מה שהרווחתם נשמר, וחוזר אם תוסיפו אותו שוב.`;
  return kind === 'add'
    ? `${n} starts from your shared core${shared !== null ? ` (Level ${shared})` : ''} and what you have already passed in it. A short check can place you higher.`
    : `${n} is hidden. Everything you earned stays and comes back if you add it again.`;
}

export const MAIN_TRACK_LINE = {
  en: "Main track: shown first and leads first. Time stays equal; levels and progress don't change.",
  he: 'המסלול הראשי: מוצג ראשון ומוביל ראשון. הזמן נשאר שווה, והרמות וההתקדמות לא משתנות.',
} as const;

import { COURSE_DEFS, INSTRUMENT_DEFS } from '../engine/registry';
const SHOW_ORDER: readonly string[] = ['classical', 'jazz', 'pop'];

export function TrackPicker({ course, lang, value, onChange, shared = null, title = true }: { course: CourseId; lang: Lang; value: CourseTracks; onChange: (r: CourseTracks) => void; /** The S level (the add line names it). */ shared?: number | null; title?: boolean }) {
  const he = lang === 'he';
  // one chip order on every course (the piano's: Classical, Jazz, then Pop & rock); the registry's row order stays the engine's
  const all = [...courseRowIds(course)].sort((x, y) => SHOW_ORDER.indexOf(x) - SHOW_ORDER.indexOf(y));
  const one = hasRows(course);
  // a sung course asks what to sing (the registry: its instrument takes sung input)
  const sung = (INSTRUMENT_DEFS as Record<string, { itemInput: string }>)[(COURSE_DEFS as unknown as Record<string, { modes: readonly { instrument: string | null }[] }>)[course]?.modes[0]?.instrument ?? '']?.itemInput === 'sung';
  const [note, setNote] = useState<{ kind: 'add' | 'remove'; t: TrackId } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  // the skill map's "Change" link lands here (once)
  useEffect(() => {
    let go = false;
    try {
      go = sessionStorage.getItem('toneturn.openTracks') === '1';
      if (go) sessionStorage.removeItem('toneturn.openTracks');
    } catch {
      /* private mode */
    }
    if (go) requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, []);
  const c = courseOf(course).short;
  return (
    <div className="trk-picker" ref={ref} data-track-picker={course} data-tracks={value.tracks.join(',')}>
      {title && <b className="trk-picker-q">{sung ? (he ? 'מה תרצו לשיר?' : 'What do you want to sing?') : he ? `מה תרצו לנגן ב${c.he}?` : `What do you want to play on the ${c.en.toLowerCase()}?`}</b>}
      <div className="intake-chips" role="group" aria-label={he ? 'מסלולים' : 'Tracks'}>
        {all.map((t) => {
          const on = value.tracks.includes(t);
          const last = on && value.tracks.length === 1;
          return (
            <button
              key={t}
              type="button"
              className={`chip ${on ? 'on' : ''}`}
              aria-pressed={on}
              disabled={last && !one}
              data-track-opt={t}
              onClick={() => {
                if (one) {
                  if (!on) onChange({ tracks: [t], electives: [] });
                  return;
                }
                const r = toggleTrack(value, t);
                if (r === value) return;
                setNote({ kind: on ? 'remove' : 'add', t });
                onChange(r);
              }}
            >
              {trackName(t, lang)}
            </button>
          );
        })}
      </div>
      {note && (
        <p className="field-hint" data-track-note={note.kind}>
          {trackChangeLine(note.kind, note.t, lang, shared)}
        </p>
      )}
      {value.tracks.length > 1 && (
        <div className="trk-main" data-main-track={value.tracks[0]}>
          <span className="trk-main-l">{he ? 'המסלול הראשי' : 'Main track'}</span>
          <div className="seg" role="radiogroup" aria-label={he ? 'המסלול הראשי' : 'Main track'}>
            {value.tracks.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={value.tracks[0] === t} className={`chip small ${value.tracks[0] === t ? 'on' : ''}`} data-main-opt={t} onClick={() => value.tracks[0] !== t && onChange(withMainTrack(value, t))}>
                {trackName(t, lang)}
              </button>
            ))}
          </div>
          <p className="field-hint trk-main-hint">{MAIN_TRACK_LINE[lang === 'he' ? 'he' : 'en']}</p>
        </div>
      )}
    </div>
  );
}
