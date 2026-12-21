// Side panels on a computer (SPEC-DESKTOP §3.3, 0.53): what helps beside the main content instead of below it.
//   LessonAside — in an exercise: where you are, first-try score so far, the keys.
//   TodayAside  — on Today: this week, the daily challenge and the progression of the day, quick links.
// Shown only from 1100 px (CSS); on phones the same information stays where it was.
import type { Progress } from '../storage/progress';
import { localDay } from '../storage/progress';
import { addDays, weekStartOf } from '../engine/streak';
import { isXpOnly } from '../engine/xpOnly';
import { dailyPuzzle, scoreGuess, solvedBy, type PChord } from '../engine/progPuzzle';
import type { CourseId } from '../engine/courses';
import { COURSE_GAMES, COURSE_ROWS, courseRows } from './courseRows';
import { countNoun } from '../engine/plural';

type Lang = 'en' | 'he';

/** Which of Today's side-panel entries belong to a course (owner 2026-12-05: a course's screens show only that course):
 *  the daily challenge where the course has it as a game, the progression puzzle where Practice has the Puzzle, the
 *  exams where exam prep is a mode (Ear), the improvisation studio where Practice has Improvise. */
export function asideOf(course: CourseId): { daily: boolean; puzzle: boolean; exams: boolean; improv: boolean } {
  return { daily: COURSE_GAMES[course].includes('daily'), puzzle: COURSE_ROWS[course].includes('puzzle'), exams: courseRows(course, true).includes('exams'), improv: COURSE_ROWS[course].includes('improv') };
}

export function LessonAside({ lang, index, total, firstTry, answered, title }: { lang: Lang; index: number; total: number; firstTry: number; answered: number; title: string }) {
  const he = lang === 'he';
  const keys: [string, string][] = he
    ? [['1–9', 'תשובה'], ['רווח', 'השמעה חוזרת'], ['Enter', 'המשך'], ['C', 'השוואה'], ['H', 'רמז'], ['S', 'דילוג'], ['Esc', 'השהיה']]
    : [['1–9', 'answer'], ['Space', 'repeat'], ['Enter', 'continue'], ['C', 'compare'], ['H', 'hint'], ['S', 'skip'], ['Esc', 'pause']];
  return (
    <aside className="side-panel lesson-aside" aria-label={he ? 'מידע על התרגיל' : 'About this exercise'} data-lesson-aside="1">
      <section>
        <h2>{title}</h2>
        <small>
          {he ? 'שאלה' : 'Question'} {Math.min(total, index + 1)} / {total}
        </small>
        <div className="sp-bar">
          <i style={{ width: `${(100 * Math.min(total, index)) / Math.max(1, total)}%` }} />
        </div>
      </section>
      {answered > 0 && (
        <section>
          <h3>{he ? 'בניסיון ראשון' : 'First try'}</h3>
          {firstTry > 0 ? (
            <b className="sp-num" dir="ltr">
              {firstTry} / {answered}
            </b>
          ) : (
            // no discouraging zero (owner 2026-11-29): nothing right yet names the next step, never "0 / 1"
            <small data-aside-first-none="1">{he ? 'התשובה הבאה נספרת' : 'The next answer counts'}</small>
          )}
        </section>
      )}
      <section>
        <h3>{he ? 'מקשים' : 'Keys'}</h3>
        <dl className="sp-keys">
          {keys.map(([k, v]) => (
            <div key={k}>
              <dt>
                <kbd>{k}</kbd>
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </aside>
  );
}

export function TodayAside({ lang, progress, streak, puzzleRows, onPuzzle, onDaily, onExams, onImprov, course }: { lang: Lang; progress: Progress; streak: number; puzzleRows: string[][] | undefined; onPuzzle: () => void; onDaily: () => void; onExams: () => void; onImprov: () => void; /** Course separation (owner 2026-12-05): only this course's places. */ course: CourseId }) {
  const he = lang === 'he';
  const here = asideOf(course);
  const today = localDay(new Date());
  // this week (Monday first): practiced days. XP-only rows (a sharer's bonus can land on a day without practice) are
  // skipped, as in practiceDays (Appendix A).
  const days = new Set(progress.history.filter((h) => !isXpOnly(h.lessonId)).map((h) => localDay(new Date(h.completedAt))));
  const monday = weekStartOf(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const names = he ? ['ב', 'ג', 'ד', 'ה', 'ו', 'ש', 'א'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const daily = progress.daily?.[today];
  const pz = dailyPuzzle(today);
  const rows = (puzzleRows ?? []) as PChord[][];
  const solved = solvedBy(rows.map((r) => scoreGuess(r, pz.chords)));
  return (
    <aside className="side-panel today-aside" aria-label={he ? 'השבוע ועוד' : 'This week and more'} data-today-aside="1">
      <section>
        <h3>{he ? 'השבוע' : 'This week'}</h3>
        <ol className="sp-week" dir="ltr">
          {week.map((d, i) => (
            <li key={d} className={`${days.has(d) ? 'done' : ''} ${d === today ? 'today' : ''}`} title={d}>
              <span>{names[i]}</span>
            </li>
          ))}
        </ol>
        {streak > 0 && <small>{he ? (streak === 1 ? 'רצף: יום אחד' : `רצף: ${countNoun(streak, 'ימים', 'he')}`) : `${streak}-day streak`}</small>}
      </section>
      {here.daily && <section>
        <h3>{he ? 'האתגר היומי' : 'Daily challenge'}</h3>
        <small>{daily ? (he ? `שוחק היום · ${countNoun(daily.points, 'נקודות', 'he')}` : `Played today · ${countNoun(daily.points, 'points', 'en')}`) : he ? 'חמש שאלות, אותן לכולם' : 'Five questions, the same for everyone'}</small>
        <button className="btn ghost small" onClick={onDaily} data-aside-daily="1">
          {daily ? (he ? 'לתוצאות' : 'Results') : he ? 'לשחק' : 'Play'}
        </button>
      </section>}
      {here.puzzle && <section>
        <h3>
          {he ? 'מהלך היום' : 'Progression of the day'} <small dir="ltr">#{pz.n}</small>
        </h3>
        <small>{solved ? (he ? `נפתר ב־${rows.length} ניסיונות` : `Solved in ${rows.length}`) : rows.length ? (he ? `${rows.length} ניסיונות עד עכשיו` : `${rows.length} tries so far`) : he ? 'ארבעה אקורדים, שישה ניסיונות' : 'Four chords, six tries'}</small>
        <button className="btn ghost small" onClick={onPuzzle} data-aside-puzzle="1">
          {solved ? (he ? 'לשתף' : 'Share') : he ? 'לפתור' : 'Solve'}
        </button>
      </section>}
      {(here.exams || here.improv) && (
        <section className="sp-links">
          {here.exams && (
            <button className="link" onClick={onExams}>
              {he ? 'מבחנים: בגרות וקונסרבטוריון' : 'Exams: Bagrut & conservatory'}
            </button>
          )}
          {here.improv && (
            <button className="link" onClick={onImprov}>
              {he ? 'סטודיו לאלתור' : 'Improvisation studio'}
            </button>
          )}
        </section>
      )}
    </aside>
  );
}
