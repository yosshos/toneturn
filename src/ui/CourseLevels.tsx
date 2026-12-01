// Per-course community pieces (owner 2026-11-09): a row of my courses with their level (profile, Achievements), and
// the league week's XP split by course (league card, Today). The league itself stays one across courses.
import { courseOf, type CourseId } from '../engine/courses';
import { leagueWeekBounds, weeklyCourseXp, type ResultLike } from '../engine/courseSocial';
import { lw } from '../engine/levelLabel';
import { Glyph } from './Glyph';
import { LevelMark } from './LevelMark';
import { LevelName } from './LevelName';
import '../progress-levels.css';

type Lang = 'he' | 'en';

/** PM §6.4: one course with its level — LevelMark 22 + "Piano · Level 2"; a dash while no level is shown. */
export function CourseLevelChip({ course, level, lang, active = false }: { course: CourseId; level: number | null; lang: Lang; active?: boolean }) {
  const c = courseOf(course);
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

/** My courses, each with its level (`levels`: courseProgress.courseLevelsOf). */
export function CourseLevelsRow({ courses, levels, lang, active }: { courses: CourseId[]; levels: Record<string, number | null>; lang: Lang; active?: CourseId }) {
  if (!courses.length) return null;
  return (
    <div className="cl-row" role="list" aria-label={lang === 'he' ? 'הרמה בכל קורס' : 'Your level in each course'}>
      {courses.map((c) => (
        <span role="listitem" key={c}>
          <CourseLevelChip course={c} level={levels[c] ?? null} lang={lang} active={c === active} />
        </span>
      ))}
    </div>
  );
}

/** "120 guitar · 80 ear": this league week's XP per course, from what I did (nothing when there is none yet). */
export function CourseXpLine({ history, endsAt, lang }: { history: ResultLike[]; endsAt: string; lang: Lang }) {
  const { from, to } = leagueWeekBounds(endsAt);
  const parts = weeklyCourseXp(history, from, to);
  if (!parts.length) return null;
  return (
    <small className="cl-xp" data-course-xp="1" aria-label={lang === 'he' ? 'הנקודות השבוע לפי קורס' : "This week's XP by course"}>
      {parts.map((p, k) => (
        <span key={p.course}>
          {k > 0 && <span aria-hidden="true"> · </span>}
          <i className="cl-dot" style={{ background: courseOf(p.course).color }} aria-hidden="true" />
          <bdi dir="ltr">{p.xp}</bdi> {courseOf(p.course).short[lang]}
        </span>
      ))}
    </small>
  );
}
