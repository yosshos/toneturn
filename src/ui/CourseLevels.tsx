// Per-course community pieces (owner 2026-11-09): a row of my courses with their level (profile, Achievements), and
// the league week's XP split by course (league card, Today). The league itself stays one across courses.
import { courseOf, type CourseId } from '../engine/courses';
import { hasTracks } from '../engine/tracks';
import type { TrackLevelsView } from '../engine/trackLevels';
import type { Progress } from '../storage/progress';
import { trackLevelsOf } from './courseProgress';
import { TrackPairs, isMulti, trackPairsText } from './TrackParts';
import { leagueWeekBounds, weeklyCourseXp, type ResultLike } from '../engine/courseSocial';
import { lw } from '../engine/levelLabel';
import { Glyph } from './Glyph';
import { LevelMark } from './LevelMark';
import { LevelName } from './LevelName';
import '../progress-levels.css';

type Lang = 'he' | 'en';

/** SPEC-MULTI-TRACK §2.7: each of my courses with tracks, as the one engine call reads it (trackLevelsOf); the chips draw
 *  the tracks when there are two or more. A course without tracks is not listed (its one level stays `courseLevelsOf`). */
export function courseTrackViewsOf(courses: CourseId[], progress: Pick<Progress, 'drillItems' | 'vocal'>): Record<string, TrackLevelsView> {
  const out: Record<string, TrackLevelsView> = {};
  for (const c of courses.filter(hasTracks)) {
    try {
      out[c] = trackLevelsOf(c, progress);
    } catch {
      /* no level source yet: the chip shows the course level as before */
    }
  }
  return out;
}

/** PM §6.4: one course with its level — LevelMark 22 + "Piano · Level 2"; a dash while no level is shown. SPEC-MULTI-TRACK
 *  §2.7: a course with two or more tracks shows two lines inside the chip, "Piano" / "Classical 5 · Jazz 3" (a third
 *  track wraps to a third line; the text never shrinks). */
export function CourseLevelChip({ course, level, lang, active = false, view }: { course: CourseId; level: number | null; lang: Lang; active?: boolean; view?: TrackLevelsView | null }) {
  const c = courseOf(course);
  if (isMulti(view)) {
    return (
      <span className={`cl-item cl-trk ${active ? 'on' : ''}`} data-course-level={course} data-course-tracks={view.tracks.map((t) => t.track).join(',')} aria-label={`${c.short[lang]}: ${trackPairsText(view, lang)}`}>
        <Glyph kind={c.glyph} color={c.color} size={26} />
        <span className="cl-trk-tx">
          <span className="cl-name" data-label-kind="nav">{c.short[lang]}</span>
          <small className="cl-trk-pairs">
            <TrackPairs view={view} lang={lang} />
          </small>
        </span>
      </span>
    );
  }
  return (
    <span className={`cl-item ${active ? 'on' : ''}`} data-course-level={course}>
      <Glyph kind={c.glyph} color={c.color} size={26} />
      <span className="cl-name" data-label-kind="nav">{c.short[lang]}</span>
      {level !== null ? (
        <span className="cl-lv">
          <LevelMark n={level} size={22} />
          <LevelName n={level} lang={lang} />
        </span>
      ) : (
        <span className="cl-lv none" aria-label={lw('noLevel', lang)}>
          –
        </span>
      )}
    </span>
  );
}

/** My courses, each with its level (`levels`: courseProgress.courseLevelsOf; `views`: courseTrackViewsOf). */
export function CourseLevelsRow({ courses, levels, lang, active, views }: { courses: CourseId[]; levels: Record<string, number | null>; lang: Lang; active?: CourseId; views?: Record<string, TrackLevelsView> }) {
  if (!courses.length) return null;
  return (
    <div className="cl-row" role="list" aria-label={lang === 'he' ? 'הרמה בכל קורס' : 'Your level in each course'}>
      {courses.map((c) => (
        <span role="listitem" key={c}>
          <CourseLevelChip course={c} level={levels[c] ?? null} lang={lang} active={c === active} view={views?.[c]} />
        </span>
      ))}
    </div>
  );
}

/** The per-course split of my League XP (SPEC-SOCIAL §4.2, C7; effort only): the parts from synced rows in the league
 *  bounds; "+{n} more" when they add up to less than my server League XP; hidden (the server number stands alone) when
 *  they add up to more (rows not uploaded yet). So whatever shows adds up to the league number. */
export function courseXpSplit(parts: { course: string; xp: number }[], serverXp: number | null | undefined): { parts: { course: string; xp: number }[]; more: number } | null {
  if (!parts.length) return null;
  if (serverXp === null || serverXp === undefined) return { parts, more: 0 };
  const sum = parts.reduce((a, p) => a + p.xp, 0);
  if (sum > serverXp) return null;
  return { parts, more: serverXp - sum };
}

export function CourseXpLine({ history, endsAt, lang, serverXp }: { history: ResultLike[]; endsAt: string; lang: Lang; /** My `members[me].xp` (League XP). */ serverXp?: number | null }) {
  const { from, to } = leagueWeekBounds(endsAt);
  const split = courseXpSplit(weeklyCourseXp(history, from, to), serverXp);
  if (!split) return null;
  return (
    <small className="cl-xp" data-course-xp="1" aria-label={lang === 'he' ? 'נקודות הליגה השבוע לפי קורס' : "This week's League XP by course"}>
      {split.parts.map((p, k) => (
        <span key={p.course}>
          {k > 0 && <span aria-hidden="true"> · </span>}
          <i className="cl-dot" style={{ background: courseOf(p.course).color }} aria-hidden="true" />
          <bdi dir="ltr">{p.xp}</bdi> {courseOf(p.course).short[lang]}
        </span>
      ))}
      {split.more > 0 && (
        <span data-course-xp-more="1">
          <span aria-hidden="true"> · </span>
          {lang === 'he' ? `+${split.more} נוספות` : `+${split.more} more`}
        </span>
      )}
    </small>
  );
}
