// The level-up moment (docs/SPEC-PROGRESS-MODEL.md v12.18 §6.11, §2.8; prototype slide 6): one card per session for the
// highest area rise to Level ≥ 1, the others as "Also: <area> · Level n" lines, and the course line when the course rose
// with it. Paper motion only (sheets stack in, the numeral, a ring closes; ≤ 1.2 s; static with reduced motion); no
// confetti, no emoji. A Level 0 rise is never a moment: it is one SessionEnd line (D5), as is a course rise caused only by
// Level 0 rises. XP is written with the LevelUp record by its writer (TV pass 2), never here (a course rise pays 0).
//
// Also: `LevelUpLines` (the SessionEnd lines).

import { useEffect, useState, type ReactNode } from 'react';
import { courseOf, type CourseId } from '../engine/courses';
import { levelUpRewards, type LevelUp } from '../engine/progressModel';
import { gradeHint } from '../engine/progressModel';
import type { Lang } from '../engine/levelLabel';
import { useCoachQuiet } from './coachQuiet';
import { AxisName } from './AxisName';
import { LevelMark } from './LevelMark';
import { LevelText } from './LevelText';
import { lw } from '../engine/levelLabel';
import { hasTracks } from '../engine/tracks';
import type { TrackId } from '../engine/styles';
import { progressStores } from './courseProgress';
import { riseWhy } from '../engine/riseWhy';
import { countNoun } from '../engine/plural';
import { libraryItem } from '../content/classicalLibrary';
import { reasonSegs } from '../engine/piece/creditCard';
import { creditTold } from '../engine/piece/creditSeen';
import { segsNode } from './PieceCredit';
import { trackName } from './TrackParts';
import '../progress-levels.css';

const SEEN_KEY = 'tt.levelUpSeen';
function seenIds(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
/** A moment shows once per device (a per-viewer convenience: the record and its XP live in the synced log). */
export function markLevelUpsSeen(ids: string[]): void {
  try {
    const s = seenIds();
    for (const id of ids) s.add(id);
    localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-400)));
  } catch {
    /* private window: shown again next time, never lost */
  }
}
export const unseenLevelUps = (records: readonly LevelUp[]): LevelUp[] => {
  const s = seenIds();
  return records.filter((r) => !s.has(r.id));
};

/** SPEC-MULTI-TRACK §2.6: how a rise is named for a learner with two or more tracks in its course: a track's rise names
 *  its track, a rise without one is the shared core's ("counts in every track"). Null: one track or a course without
 *  tracks, named exactly as before. `tracks`: the learner's chosen tracks (the registered course record). */
export function riseTrackOf(r: Pick<LevelUp, 'course' | 'track' | 'area'>, tracks: readonly string[] | undefined = progressStores().tracks): { track: TrackId } | { shared: true } | null {
  if (!hasTracks(r.course) || (tracks?.length ?? 0) < 2) return null;
  if (r.track) return { track: r.track as TrackId };
  return r.area === '*' ? null : { shared: true };
}
const everyTrack = (lang: Lang) => (lang === 'he' ? 'נספר בכל המסלולים' : 'counts in every track');
/** "Jazz · " before a track's rise (the separator outside the name). */
export function TrackLead({ r, lang }: { r: LevelUp; lang: Lang }) {
  const n = riseTrackOf(r);
  return n && 'track' in n ? (
    <span data-rise-track={n.track}>
      {trackName(n.track, lang)}
      {' · '}
    </span>
  ) : null;
}
/** " · counts in every track" after a shared rise. */
export function SharedTail({ r, lang }: { r: LevelUp; lang: Lang }) {
  const n = riseTrackOf(r);
  return n && 'shared' in n ? <span data-rise-shared="1">{` · ${everyTrack(lang)}`}</span> : null;
}
/** A course rise: "Piano: Jazz · Level 4" for a track's, else the course line as before. */
function CourseRise({ r, lang }: { r: LevelUp; lang: Lang }) {
  const n = riseTrackOf(r);
  const c = courseOf(r.course).short[lang];
  if (n && 'track' in n) return <span data-rise-track={n.track}>{`${c}: ${trackName(n.track, lang)} · ${r.to <= 0 ? lw('first', lang) : lw('level', lang, { n: r.to })}`}</span>;
  return r.to <= 0 ? <LevelText k="courseFirst" lang={lang} vars={{ course: c }} /> : <LevelText k="courseNow" lang={lang} vars={{ course: c, n: r.to }} />;
}

/** "About the standard of ABRSM 4." (Ear hidden until the reliability gate, §2.4). */
function standardLine(course: CourseId, level: number, lang: Lang): string | null {
  const h = gradeHint(course, level);
  if (!h || h.covers) return null;
  return lang === 'he' ? `בערך בגובה ${h.board} ${h.grade}.` : `About the standard of ${h.board} ${h.grade}.`;
}

/** The one "why" line of a level-up (every area, engine/riseWhy.ts): the piece that came last with the pieces beside it, or the
 *  exercises passed. Each piece name is its own isolate; the names are joined outside any isolate. Null when the evidence is silent. */
export function riseWhyLine(r: LevelUp, lang: Lang): ReactNode {
  const st = progressStores();
  const w = riseWhy(r, { pieces: st.pieces ?? [], passes: st.axis?.passes(r.course, r.area) ?? [] });
  if (!w) return null;
  const he = lang === 'he';
  if (w.kind === 'passes') {
    return he ? `הושג בזכות ${countNoun(w.n, 'תרגילים', 'he')} שעברו ברמה ${w.level} ומעלה.` : `Earned by ${countNoun(w.n, 'exercises', 'en')} passed at level ${w.level} or above.`;
  }
  const nameOf = (libId?: string): string => (libId ? (libraryItem(libId)?.title[he ? 'he' : 'en'] ?? '') : '');
  const n = nameOf(w.newest.libId);
  if (!n) return null;
  // rule B (owner 2026-12-21): the reason is creditCard.ts `reasonSegs` (the take card's own text). A piece whose card already
  // told the learner this visit (creditSeen) is not told twice: the line keeps the piece and the level
  const told = creditTold(w.newest.pieceId, w.newest.at);
  const why = segsNode(reasonSegs(w.newest, lang));
  const others = w.with.map((x) => nameOf(x.libId)).filter(Boolean);
  const list = others.flatMap((o, i) => [i > 0 ? (he ? ' ו' : ' and ') : '', <bdi key={i}>{o}</bdi>]);
  return he ? (
    <>
      בזכות <bdi>{n}</bdi>: {told ? null : <>{why}, </>}נספרת ב{lw('level', 'he', { n: w.newest.level })}.
      {others.length ? <> יחד עם {list}.</> : null}
    </>
  ) : (
    <>
      Earned by <bdi>{n}</bdi>: {told ? null : <>{why}, </>}counts at {lw('level', 'en', { n: w.newest.level }).toLowerCase()}.
      {others.length ? <> With {list}.</> : null}
    </>
  );
}

/** §6.11 the moment for a set of records (one session's): null when none is a moment (Level 0 only, course only). */
export function LevelUpMoment({ records, lang, onContinue, alsoBadges = [], xp }: { records: readonly LevelUp[]; lang: Lang; onContinue: () => void; /** SPEC-XP §3.2 bonus moments: the level-up's XP chip ("+250 XP"), only once the XP switch is on (absent = no chip). */ xp?: number; /** SPEC-BADGES §6.2 row 3 / §6.4: the session's badge names on the same "Also" line, after the extra level-ups (the caller keeps it to 2 names in all). */ alsoBadges?: readonly string[] }) {
  const quiet = useCoachQuiet();
  const rw = levelUpRewards(records);
  if (quiet || !rw.moments.length) return null;
  const sorted = [...rw.moments].sort((a, b) => b.to - a.to || (a.at < b.at ? -1 : 1));
  const lead = sorted[0];
  const c = courseOf(lead.course);
  const std = standardLine(lead.course, lead.to, lang);
  // owner 2026-12-21: what earned it, in a line, from the one shared function (engine/riseWhy.ts)
  const why = riseWhyLine(lead, lang);
  const leadN = riseTrackOf(lead);
  // §2.6: with two or more tracks every track's course rise is its own line, in the learner's track order
  const order: readonly string[] = progressStores().tracks ?? [];
  const courseRises = hasTracks(lead.course) && order.length > 1 ? records.filter((r) => r.area === '*' && r.to >= 1 && r.course === lead.course && r.track).sort((a, b) => order.indexOf(a.track ?? '') - order.indexOf(b.track ?? '')) : rw.courseLine ? [rw.courseLine] : [];
  return (
    <div className="lu-backdrop" role="dialog" aria-modal="true" aria-labelledby="lu-title" data-level-up={lead.id}>
      <div className="lu-card">
        <span className="lu-medal" aria-hidden="true">
          <span className="lu-sheet" />
          <span className="lu-sheet s2" />
          <LevelMark n={lead.to} size={140} />
          <svg className="lu-ring" viewBox="0 0 168 168" width="168" height="168">
            <circle cx="84" cy="84" r="80" pathLength={100} />
          </svg>
        </span>
        <span className="lu-kicker">
          {leadN && 'track' in leadN ? (
            <>
              <TrackLead r={lead} lang={lang} />
              <AxisName course={lead.course} axis={lead.area} />
            </>
          ) : (
            <>
              <AxisName course={lead.course} axis={lead.area} /> · {c.short[lang]}
            </>
          )}
        </span>
        <h2 className="lu-title" id="lu-title">
          <LevelText k="reached" lang={lang} vars={{ n: lead.to }} />
        </h2>
        {xp !== undefined && xp > 0 && (
          <p className="lu-xp" data-lu-xp={xp}>
            <bdi dir="ltr">+{xp} XP</bdi>
          </p>
        )}
        {leadN && 'shared' in leadN && (
          <p className="lu-line" data-rise-shared="1">
            {lang === 'he' ? 'נספר בכל המסלולים.' : 'Counts in every track.'}
          </p>
        )}
        {why && (
          <p className="lu-line" data-level-up-why="1">
            {why}
          </p>
        )}
        {std && <p className="lu-line">{std}</p>}
        {lead.to < (lead.course === 'voice' ? 7 : 8) && (
          <p className="lu-line">
            <LevelText k="nextLevel" lang={lang} vars={{ n: lead.to + 1 }} />
          </p>
        )}
        {(sorted.length > 1 || courseRises.length > 0 || alsoBadges.length > 0) && (
          <p className="lu-also">
            {sorted.slice(1).map((r) => (
              <span key={r.id}>
                {lang === 'he' ? 'וגם: ' : 'Also: '}
                <TrackLead r={r} lang={lang} />
                <AxisName course={r.course} axis={r.area} /> · <LevelText k="level" lang={lang} vars={{ n: r.to }} />
                <SharedTail r={r} lang={lang} />
              </span>
            ))}
            {alsoBadges.length > 0 && (
              <span data-level-up-badges={alsoBadges.length}>
                {sorted.length > 1 ? ' · ' : lang === 'he' ? 'וגם: ' : 'Also: '}
                {alsoBadges.join(' · ')}
              </span>
            )}
            {courseRises.map((r) => (
              <span key={r.id} data-level-up-course={r.to}>
                <CourseRise r={r} lang={lang} />
              </span>
            ))}
          </p>
        )}
        <button type="button" className="btn primary" onClick={onContinue} autoFocus>
          {lang === 'he' ? 'המשך' : 'Continue'}
        </button>
      </div>
    </div>
  );
}

/** §6.9 the SessionEnd lines: a Level 0 rise ("<area> · First steps reached") and a course rise caused only by them. */
export function LevelUpLines({ records, lang }: { records: readonly LevelUp[]; lang: Lang }) {
  const rw = levelUpRewards(records);
  if (!rw.sessionLines.length) return null;
  return (
    <ul className="se-level-lines" data-level-lines={rw.sessionLines.length}>
      {rw.sessionLines.map((r) =>
        r.area === '*' ? (
          <li key={r.id}>
            <CourseRise r={r} lang={lang} />
          </li>
        ) : (
          <li key={r.id}>
            <TrackLead r={r} lang={lang} />
            <AxisName course={r.course} axis={r.area} /> · <LevelText k="first" lang={lang} />
            <SharedTail r={r} lang={lang} />
          </li>
        ),
      )}
    </ul>
  );
}

/** The moment host for a session end: the unseen records since `since`, shown once, then marked seen. Records written
 *  after the screen opened (the session-end write) join while the moment is still open. */
export function useSessionLevelUps(records: readonly LevelUp[], since: number): { moment: LevelUp[]; lines: LevelUp[]; dismiss: () => void } {
  const [mine, setMine] = useState(() => unseenLevelUps(records.filter((r) => Date.parse(r.at) >= since)));
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!open) return;
    const add = unseenLevelUps(records.filter((r) => Date.parse(r.at) >= since));
    setMine((prev) => {
      const more = add.filter((r) => !prev.some((x) => x.id === r.id));
      return more.length ? [...prev, ...more] : prev;
    });
  }, [records, since, open]);
  useEffect(() => {
    // Level 0 lines are shown in place: seen as soon as they render
    const zero = mine.filter((r) => r.to < 1).map((r) => r.id);
    if (zero.length) markLevelUpsSeen(zero);
  }, [mine]);
  return {
    moment: open ? mine : [],
    lines: mine,
    dismiss: () => {
      markLevelUpsSeen(mine.map((r) => r.id));
      setOpen(false);
    },
  };
}

