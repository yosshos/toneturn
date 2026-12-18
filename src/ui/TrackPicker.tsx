// SPEC-COURSE-ENTRY §4 item 4, §5 (E2 Tracks, E5 Course settings) and SPEC-MULTI-TRACK §2.9: the ONE track picker. It
// renders from the course row only: the offered tracks (in the one TRACK_DEFS order) as chips — toggles with a main track
// on a pick-many course, a radio row on a pick-one course — then the "Also" row of the course's extras. The heading is
// "Tracks" (no question). Controlled: the caller stores the record (the pending entry on E2, Settings.courseTracks on E5).
// No course or track id is named here (T2).

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { CourseId } from '../engine/courses';
import { offeredExtras, offeredTracks, REAL_REGISTRY, type EntryRegistry } from '../engine/courseEntry';
import { withMainTrack, type CourseTracks } from '../engine/trackRecord';
import type { TrackId } from '../engine/styles';
import type { Lang } from '../engine/levelLabel';
import { trackName } from './trackName';
import '../track-parts.css';

/** §8 T1: the screens read the registry from one provider; the real one is the default. */
export const EntryRegistryContext = createContext<EntryRegistry>(REAL_REGISTRY);
export const useEntryRegistry = (): EntryRegistry => useContext(EntryRegistryContext);

/** A track's name: the registry's (real rows) or the fake row's own name (tests). */
export function nameOf(reg: EntryRegistry, t: string, lang: Lang): string {
  const own = reg.track(t)?.name;
  return own ? own[lang === 'he' ? 'he' : 'en'] : trackName(t as TrackId, lang);
}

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
export const TRACKS_TITLE = { en: 'Tracks', he: 'מסלולים' } as const;
export const ALSO_TITLE = { en: 'Also', he: 'בנוסף' } as const;
const ALSO_HINT = { en: 'Optional. Adds material; no separate level.', he: 'לא חובה. מוסיף חומר, בלי רמה נפרדת.' } as const;

/**
 * `place`: 'entry' (E2: the screen's own title is the heading; the add / remove lines stay out, nothing is earned yet —
 * mockup point d) or 'settings' (E5: "Tracks" and "Also" as section headings, the add / remove line after a change).
 */
export function TrackPicker({ course, lang, value, onChange, shared = null, place = 'settings' }: { course: CourseId | string; lang: Lang; value: CourseTracks; onChange: (r: CourseTracks) => void; /** The S level (the add line names it). */ shared?: number | null; place?: 'entry' | 'settings' }) {
  const reg = useEntryRegistry();
  const he = lang === 'he';
  const L = he ? 'he' : 'en';
  const row = reg.row(course);
  const tracks = offeredTracks(reg, course);
  const extras = offeredExtras(reg, course);
  const one = row.pick === 'one';
  const onTracks = value.tracks as readonly string[];
  const onExtras = (value.extras ?? []) as readonly string[];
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
  const setTracks = (next: string[]) => onChange({ ...value, tracks: next as TrackId[] });
  const tap = (t: string) => {
    const on = onTracks.includes(t);
    if (one) return !on && setTracks([t]);
    if (on && onTracks.length === 1) return;
    setNote({ kind: on ? 'remove' : 'add', t: t as TrackId });
    setTracks(on ? onTracks.filter((x) => x !== t) : [...onTracks, t]);
  };
  const tapExtra = (t: string) => onChange({ ...value, extras: (onExtras.includes(t) ? onExtras.filter((x) => x !== t) : [...onExtras, t]) as TrackId[] });
  const inSheet = place === 'settings';
  return (
    <div className="trk-picker" ref={ref} data-track-picker={course} data-tracks={onTracks.join(',')} data-extras={onExtras.join(',')}>
      {tracks.length > 0 && (
        <>
          {inSheet && <h3 className="sec-h trk-h">{TRACKS_TITLE[L]}</h3>}
          <div className="intake-chips" role={one ? 'radiogroup' : 'group'} aria-label={TRACKS_TITLE[L]}>
            {tracks.map((t) => {
              const on = onTracks.includes(t);
              return (
                <button key={t} type="button" role={one ? 'radio' : undefined} aria-checked={one ? on : undefined} aria-pressed={one ? undefined : on} disabled={!one && on && onTracks.length === 1} className={`chip ${on ? 'on' : ''}`} data-track-opt={t} onClick={() => tap(t)}>
                  {nameOf(reg, t, lang)}
                </button>
              );
            })}
          </div>
          {inSheet && note && (
            <p className="field-hint" data-track-note={note.kind}>
              {trackChangeLine(note.kind, note.t, lang, shared)}
            </p>
          )}
          {!inSheet && !one && onTracks.length < 2 && (
            <p className="field-hint" data-track-hint="many">
              {tracks.length === 2 ? (he ? 'אחד או שניהם.' : 'One or both.') : he ? 'אחד או יותר.' : 'One or more.'}
            </p>
          )}
          {!one && onTracks.length > 1 && (
            <div className="trk-main" data-main-track={onTracks[0]}>
              <span className="trk-main-l">{he ? 'המסלול הראשי' : 'Main track'}</span>
              <div className="seg" role="radiogroup" aria-label={he ? 'המסלול הראשי' : 'Main track'}>
                {onTracks.map((t) => (
                  <button key={t} type="button" role="radio" aria-checked={onTracks[0] === t} className={`chip small ${onTracks[0] === t ? 'on' : ''}`} data-main-opt={t} onClick={() => onTracks[0] !== t && onChange(withMainTrack(value, t as TrackId))}>
                    {nameOf(reg, t, lang)}
                  </button>
                ))}
              </div>
              <p className="field-hint trk-main-hint">{MAIN_TRACK_LINE[L]}</p>
            </div>
          )}
        </>
      )}
      {extras.length > 0 && (
        <>
          {inSheet ? <h3 className="sec-h trk-h">{ALSO_TITLE[L]}</h3> : tracks.length > 0 && <h2 className="trk-sub">{ALSO_TITLE[L]}</h2>}
          <div className="intake-chips" role="group" aria-label={ALSO_TITLE[L]} data-extras-row="1">
            {extras.map((t) => {
              const on = onExtras.includes(t);
              return (
                <button key={t} type="button" aria-pressed={on} className={`chip ${on ? 'on' : ''}`} data-extra-opt={t} onClick={() => tapExtra(t)}>
                  {nameOf(reg, t, lang)}
                </button>
              );
            })}
          </div>
          <p className="field-hint">{ALSO_HINT[L]}</p>
        </>
      )}
    </div>
  );
}
