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
