// The level-up moment (docs/SPEC-PROGRESS-MODEL.md v12.18 §6.11, §2.8; prototype slide 6): one card per session for the
// highest area rise to Level ≥ 1, the others as "Also: <area> · Level n" lines, and the course line when the course rose
// with it. Paper motion only (sheets stack in, the numeral, a ring closes; ≤ 1.2 s; static with reduced motion); no
// confetti, no emoji. A Level 0 rise is never a moment: it is one SessionEnd line (D5), as is a course rise caused only by
// Level 0 rises. XP is written with the LevelUp record by its writer (TV pass 2), never here (a course rise pays 0).
//
// A SUB-AREA's rise (§2.8a, owner 2026-12-23) uses the same card: "Repertoire › Études · Level 2", and what the area still waits for.
// One card a session: an area's rise leads and names its sub-areas; other rises are its "Also" lines.
//
// Also: `LevelUpLines` (the SessionEnd lines).

import { useEffect, useState, type ReactNode } from 'react';
import { courseOf, type CourseId } from '../engine/courses';
import { levelUpRewards, type LevelUp } from '../engine/progressModel';
import { gradeHint } from '../engine/progressModel';
import { levelLabel, type Lang } from '../engine/levelLabel';
import { useCoachQuiet } from './coachQuiet';
import { AxisName, SubName, SubPath } from './AxisName';
import { markSubUpsShown } from './axisWriters';
import { needLeftText } from './pieceNeed';
import { isEtudeLib } from '../engine/etudes';
import { subOf } from '../engine/subAreas';
import type { AreaLeft, LeftPart } from '../engine/subRise';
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
import { courseTop } from '../engine/registry/owner';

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
/** The records a session's end may show: an area's or a course's written since `since`; a sub-area's not shown yet on any device
 *  (one written when the app opened waits for the next session's end), never a quiet one. */
export const dueLevelUps = (records: readonly LevelUp[], since: number): LevelUp[] => unseenLevelUps(records.filter((r) => (r.sub ? !r.quiet && !r.shown : Date.parse(r.at) >= since)));
/** Which rise leads the card: an area's before a sub-area's, then the highest. */
export const momentOrder = (records: readonly LevelUp[]): LevelUp[] => [...records].sort((a, b) => Number(!!a.sub) - Number(!!b.sub) || b.to - a.to || (a.at < b.at ? -1 : 1));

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
  // (a sub-area's rise: its own pieces or exercises only)
  const pieces = (st.pieces ?? []).filter((p) => !r.sub || (r.sub === 'etudes') === (!!p.libId && isEtudeLib(p.libId)));
  const passes = (st.axis?.passes(r.course, r.area) ?? []).filter((p) => !r.sub || subOf(p.exerciseId) === r.sub);
  const w = riseWhy(r, { pieces, passes });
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
  // (a sub-area's card at the target tempo: the piece's name says it all)
  if (r.sub && !w.newest.slower) return he ? <>בזכות <bdi>{n}</bdi>.</> : <>Earned by <bdi>{n}</bdi>.</>;
  const counts = r.sub === 'etudes' ? 'נספר' : 'נספרת';
  const told = creditTold(w.newest.pieceId, w.newest.at);
  const why = segsNode(reasonSegs(w.newest, lang));
  const others = w.with.map((x) => nameOf(x.libId)).filter(Boolean);
  const list = others.flatMap((o, i) => [i > 0 ? (he ? ' ו' : ' and ') : '', <bdi key={i}>{o}</bdi>]);
  return he ? (
    <>
      בזכות <bdi>{n}</bdi>: {told ? null : <>{why}, </>}{counts} ב{lw('level', 'he', { n: w.newest.level })}.
      {others.length ? <> יחד עם {list}.</> : null}
    </>
  ) : (
    <>
      Earned by <bdi>{n}</bdi>: {told ? null : <>{why}, </>}counts at {lw('level', 'en', { n: w.newest.level }).toLowerCase()}.
      {others.length ? <> With {list}.</> : null}
    </>
  );
}

/** One missing part of an area's next level, inside a sentence (`cap`: it opens it). */
function LeftPartText({ p, lang, cap }: { p: LeftPart; lang: Lang; cap: boolean }) {
  const he = lang === 'he';
  const l = he ? 'he' : 'en';
  const c = (s: string) => (cap ? s[0].toUpperCase() + s.slice(1) : s);
  switch (p.kind) {
    case 'piece':
      return <>{c(needLeftText(p.need, l, p.sub))}</>;
    case 'moreKeys':
      return he ? <>עוד {countNoun(p.n, 'סולמות', 'he')} ב־<SubName sub={p.sub} /></> : <>{c(p.n === 1 ? 'one more key' : `${p.n} more keys`)} in <SubName sub={p.sub} /></>;
    case 'one':
      return he ? <>תרגיל ב־<SubName sub={p.sub} /></> : <>{c('an exercise')} in <SubName sub={p.sub} /></>;
    case 'check':
      return <>{he ? 'בדיקה של 3 דקות' : c('a 3-minute check')}</>;
    case 'more':
      return <>{he ? `עוד ${countNoun(p.n, 'תרגילים', 'he')}` : c(p.n === 1 ? 'one more exercise' : `${p.n} more exercises`)}</>;
  }
}
/** "One more Level 2 piece, and Repertoire is Level 2." — what the area still waits for (engine/subRise.ts areaLeft): two parts by
 *  name, the rest counted; each English name in its own isolate, joined outside any. */
export function AreaLeftLine({ course, area, left, lang }: { course: CourseId; area: string; left: AreaLeft; lang: Lang }) {
  const he = lang === 'he';
  const named = left.parts.slice(0, 2);
  const rest = left.parts.length - named.length;
  const and = (p: LeftPart): string => (!he ? ' and ' : p.kind === 'piece' && /^\d/.test(needLeftText(p.need, 'he', p.sub)) ? ' ו־' : ' ו');
  const subs = [...new Set(left.parts.flatMap((p) => ('sub' in p && p.sub ? [p.sub] : [])))];
  // three sub-areas or more: how many, then their names one by one (one sentence of all of it was hard to read)
  if (left.level >= 1 && left.parts.length > 2 && subs.length === left.parts.length)
    return (
      <span className="lu-left many" data-area-left={left.level}>
        <span>
          {he ? `עוד ${countNoun(subs.length, 'תתי־תחומים', 'he')} ל־` : `${subs.length} more sub-areas to `}
          <AxisName course={course} axis={area} /> <span className="lu-nw">{he ? `ב${levelLabel(left.level, 'he')}` : levelLabel(left.level, 'en')}</span>
        </span>
        <span className="lu-subs">
          {subs.map((x) => (
            <span key={x} className="lu-open">
              <SubName sub={x} />
            </span>
          ))}
        </span>
      </span>
    );
  return (
    <span className="lu-left" data-area-left={left.level}>
      {named.map((p, k) => (
        <span key={k}>
          {k > 0 && (rest ? ', ' : and(p))}
          <LeftPartText p={p} lang={lang} cap={k === 0} />
        </span>
      ))}
      {rest > 0 && (he ? ` ועוד ${countNoun(rest, 'תתי־תחומים', 'he')}` : ` and ${rest} more ${rest === 1 ? 'sub-area' : 'sub-areas'}`)}
      {he ? ', ו־' : ', and '}
      <AxisName course={course} axis={area} />
      {he ? ' ' : left.level < 1 ? ' reaches ' : ' is '}
      <span className="lu-nw">{left.level < 1 ? (he ? `ב״${levelLabel(0, 'he')}״.` : `${levelLabel(0, 'en')}.`) : `${he ? 'ב' : ''}${levelLabel(left.level, he ? 'he' : 'en')}.`}</span>
    </span>
  );
}

/** §6.11 the moment for a set of records (one session's): null when none is a moment (Level 0 only, course only). */
export function LevelUpMoment({ records, lang, onContinue, alsoBadges = [], xp }: { records: readonly LevelUp[]; lang: Lang; onContinue: () => void; /** SPEC-XP §3.2 bonus moments: the level-up's XP chip ("+250 XP"), only once the XP switch is on (absent = no chip). */ xp?: number; /** SPEC-BADGES §6.2 row 3 / §6.4: the session's badge names on the same "Also" line, after the extra level-ups (the caller keeps it to 2 names in all). */ alsoBadges?: readonly string[] }) {
  const quiet = useCoachQuiet();
  const rw = levelUpRewards(records);
  if (quiet || !rw.moments.length) return null;
  const sorted = momentOrder(rw.moments);
  const lead = sorted[0];
  const c = courseOf(lead.course);
  const std = lead.sub ? null : standardLine(lead.course, lead.to, lang);
  // §2.8a a sub-area's rise says what its area still waits for (nothing when the area is there already)
  const left = lead.sub ? progressStores().areaLeft?.[`${lead.course}:${lead.area}`] : undefined;
  // owner 2026-12-21: what earned it, in a line, from the one shared function (engine/riseWhy.ts)
  const why = riseWhyLine(lead, lang);
  const leadN = lead.sub ? null : riseTrackOf(lead);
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
          ) : lead.sub ? (
            c.short[lang]
          ) : (
            <>
              <AxisName course={lead.course} axis={lead.area} /> · {c.short[lang]}
            </>
          )}
        </span>
        <h2 className={lead.sub ? 'lu-title lu-sub' : 'lu-title'} id="lu-title">
          {lead.sub ? (
            <>
              <SubPath course={lead.course} area={lead.area} sub={lead.sub} /> ·{' '}
              <span className="lu-nw">
                <LevelText k="level" lang={lang} vars={{ n: lead.to }} />
              </span>
            </>
          ) : (
            <LevelText k="reached" lang={lang} vars={{ n: lead.to }} />
          )}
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
        {left && left.level <= lead.to && (
          <p className="lu-line" data-level-up-left="1">
            <AreaLeftLine course={lead.course} area={lead.area} left={left} lang={lang} />
          </p>
        )}
        {!lead.sub && lead.to < courseTop(lead.course) && (
          <p className="lu-line">
            <LevelText k="nextLevel" lang={lang} vars={{ n: lead.to + 1 }} />
          </p>
        )}
        {(sorted.length > 1 || courseRises.length > 0 || alsoBadges.length > 0) && (
          <p className="lu-also">
            {sorted.slice(1).map((r) => (
              <span key={r.id}>
                {lang === 'he' ? 'וגם: ' : 'Also: '}
                {r.sub ? null : <TrackLead r={r} lang={lang} />}
                {!r.sub ? <AxisName course={r.course} axis={r.area} /> : r.area === lead.area && !lead.sub ? <SubName sub={r.sub} /> : <SubPath course={r.course} area={r.area} sub={r.sub} />} · <LevelText k="level" lang={lang} vars={{ n: r.to }} />
                {r.sub ? null : <SharedTail r={r} lang={lang} />}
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
            {r.sub ? null : <TrackLead r={r} lang={lang} />}
            {r.sub ? <SubPath course={r.course} area={r.area} sub={r.sub} /> : <AxisName course={r.course} axis={r.area} />} · <LevelText k="first" lang={lang} />
            {r.sub ? null : <SharedTail r={r} lang={lang} />}
          </li>
        ),
      )}
    </ul>
  );
}

const seen = (rs: readonly LevelUp[]) => {
  markLevelUpsSeen(rs.map((r) => r.id));
  void markSubUpsShown(rs).catch(() => {});
};
/** The moment host for a session end: the unseen records since `since`, shown once, then marked seen. Records written
 *  after the screen opened (the session-end write) join while the moment is still open. */
export function useSessionLevelUps(records: readonly LevelUp[], since: number): { moment: LevelUp[]; lines: LevelUp[]; dismiss: () => void } {
  const [mine, setMine] = useState(() => dueLevelUps(records, since));
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!open) return;
    const add = dueLevelUps(records, since);
    setMine((prev) => {
      const more = add.filter((r) => !prev.some((x) => x.id === r.id));
      return more.length ? [...prev, ...more] : prev;
    });
  }, [records, since, open]);
  useEffect(() => {
    // Level 0 lines are shown in place: seen as soon as they render
    const zero = mine.filter((r) => r.to < 1);
    if (zero.length) seen(zero);
  }, [mine]);
  return {
    moment: open ? mine : [],
    lines: mine,
    dismiss: () => {
      seen(mine);
      setOpen(false);
    },
  };
}

