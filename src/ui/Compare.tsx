// The friend card (SPEC-SOCIAL v2 §4.3, C3; host kept as `CompareSheet`, AUDIT-B R11): name, picture and flag; the
// course level ("Level n", PM §2.5) with "{k} of {m} areas"; the friend's own area grid (their AreaRec levels, never a
// ranking across friends); up to 3 pinned badges; the duet count; the effort line only when the server sends it, each
// part hidden at 0. Everything comes from `toneturn_friends()`: a field the friend does not share arrives null and is
// hidden (never shown as 0). No Elo, no rank crest, no per-area leaderboard (PM §6.13).

import { useEffect, useState } from 'react';
import { avatarUrl, type FriendRow, type Pin } from '../cloud/social';
import type { DuelRow } from '../cloud/compete';
import { duelRecord, type ShareStats } from '../engine/stats';
import { areasOf } from '../engine/areaMap';
import { courseOf, COURSE_IDS, type CourseId } from '../engine/courses';
import { v2CourseLevel } from '../engine/courseSocial';
import { defOfKey } from '../engine/badgeCatalog';
import { badgeName } from '../engine/badgeText';
import { LevelMark } from './LevelMark';
import { LevelName } from './LevelName';
import { AxisName } from './AxisName';
import { Avatar } from './Profile';
import { payloadTrackAreas } from '../engine/peopleTracks';
import { TrackPairs, trackName, isMulti } from './TrackParts';

type Lang = 'he' | 'en';
const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.replaceAll(`{${k}}`, String(x)), s);

/** A friend row as the card reads it (the server's `toneturn_friends()` row). */
export type FriendStats = FriendRow;

const CX = {
  areasOf: { en: '{k} of {m} areas', he: '{k} מתוך {m} תחומים' },
  noLevel: { en: 'No course level shared yet.', he: 'עוד אין רמת קורס משותפת.' },
  levelsOnly: { en: 'Shares levels only', he: 'משתפים רק רמות' },
  nothing: { en: '{n} keeps their stats private.', he: '{n} שומרים את הנתונים פרטיים.' },
  weekXp: { en: '{n} XP this week', he: '{n} XP השבוע' },
  streak: { en: '{n}-day streak', he: 'רצף של {n} ימים' },
  streak1: { en: '1-day streak', he: 'רצף של יום אחד' },
  duets: { en: '{n} duets', he: '{n} רצפים זוגיים' },
  duet1: { en: '1 duet', he: 'רצף זוגי אחד' },
  pins: { en: 'Pinned badges', he: 'תגים נבחרים' },
  h2h: { en: 'Duels: {w} won · {l} lost · {d} drawn', he: 'דו־קרבות: {w} ניצחונות · {l} הפסדים · {d} תיקו' },
  challenge: { en: 'Challenge', he: 'אתגר' },
  close: { en: 'Close', he: 'סגירה' },
};
const ROMAN = ['', 'I', 'II', 'III', 'IV'];

/** The level and the area grid of one course in a friend's `course_levels` (PM v2), or null. */
export function friendCourseView(f: Pick<FriendRow, 'course_levels'>, course: CourseId): { level: number | null; k: number; m: number; areas: { id: string; l: number | null }[] } | null {
  const rec = f.course_levels?.[course];
  if (!rec || typeof rec !== 'object') return null;
  const level = v2CourseLevel(f.course_levels, course);
  const axes = areasOf(course).filter((a) => !a.repertoire);
  const lv = (id: string) => {
    const x = rec.a?.[id]?.l;
    return typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 8 ? x : null;
  };
  const areas = axes.map((a) => ({ id: a.id, l: lv(a.id) }));
  const k = level === null ? 0 : areas.filter((a) => a.l !== null && a.l >= level).length;
  return { level, k, m: axes.length, areas };
}

/** The friend's pins this app can draw (≤ 3); an unknown id renders nothing (§3.3). */
export function knownPins(pins: Pin[] | null | undefined, lang: Lang): { key: string; name: string; tier: string }[] {
  return (pins ?? [])
    .slice(0, 3)
    .map((p) => {
      // `b` = `<def>[:<inst>]` or a K id (SOCIAL §3.3); the longest known def id wins (K ids contain colons)
      const def = typeof p?.b === 'string' ? defOfKey(p.b) : undefined;
      if (!def) return null;
      const inst = p.b.length > def.id.length ? p.b.slice(def.id.length + 1) : undefined;
      return { key: p.b, name: badgeName({ def, inst }, lang), tier: p.t ? ROMAN[p.t] ?? '' : '' };
    })
    .filter((x): x is { key: string; name: string; tier: string } => !!x);
}

/** "{week_xp} XP this week · {streak}-day streak": each part only when served and above 0; '' when neither. */
export function effortLine(f: Pick<FriendRow, 'week_xp' | 'streak'>, lang: Lang): string {
  const parts: string[] = [];
  if (f.week_xp && f.week_xp > 0) parts.push(fill(CX.weekXp[lang], { n: f.week_xp }));
  if (f.streak && f.streak > 0) parts.push(f.streak === 1 ? CX.streak1[lang] : fill(CX.streak[lang], { n: f.streak }));
  return parts.join(' · ');
}

export function CompareSheet({
  lang,
  friend,
  course,
  duels = [],
  onChallenge,
  onClose,
}: {
  lang: Lang;
  friend: FriendStats;
  /** The viewer's active course; the card falls back to the first course the friend shares a level in. */
  course: CourseId;
  duels?: DuelRow[];
  onChallenge?: () => void;
  onClose: () => void;
}) {
  const shown = friend.course_levels && typeof friend.course_levels[course] === 'object' ? course : (COURSE_IDS.find((c) => friend.course_levels && typeof friend.course_levels[c] === 'object') ?? course);
  const view = friendCourseView(friend, shown);
  // SPEC-MULTI-TRACK §2.7: a friend with two or more tracks — one column per track, in the friend's own order
  const trk = payloadTrackAreas(friend.course_levels as Record<string, unknown> | null | undefined, shown, areasOf(shown).filter((x) => !x.repertoire).map((x) => x.id));
  const multi = trk && isMulti(trk.view) ? trk : null;
  const share: ShareStats | null | undefined = friend.share;
  const pins = knownPins(friend.pins, lang);
  const effort = effortLine(friend, lang);
  const duetN = friend.duets ?? 0;
  const rec = duelRecord(duels, friend.user_id);
  const c = courseOf(shown);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet cmp-sheet friend-card" role="dialog" aria-modal="true" aria-labelledby="fc-title" onClick={(e) => e.stopPropagation()} data-friend-card={friend.user_id}>
        <header className="fc-head">
          <FriendAvatar r={friend} size={48} />
          <h2 id="fc-title">{friend.name}</h2>
        </header>

        {share === 'nothing' ? (
          <p className="field-hint">{fill(CX.nothing[lang], { n: friend.name })}</p>
        ) : multi ? (
          <section className="fc-level fc-trk" data-fc-course={shown} data-fc-tracks={multi.view.tracks.map((x) => x.track).join(',')}>
            <p className="fc-trk-line">
              <b>{c.short[lang]}</b>
              {': '}
              <TrackPairs view={multi.view} lang={lang} />
            </p>
            {multi.rows.length > 0 && (
              <div className="fc-trk-grid" role="table" aria-label={lang === 'he' ? 'רמה בכל תחום לפי מסלול' : 'Level in each area by track'} style={{ gridTemplateColumns: `minmax(0, 1fr) repeat(${multi.view.tracks.length}, minmax(56px, auto))` }}>
                <span role="columnheader" className="h0">{lang === 'he' ? 'תחום' : 'Area'}</span>
                {multi.view.tracks.map((x) => (
                  <span role="columnheader" className="h" key={x.track}>
                    {trackName(x.track, lang)}
                  </span>
                ))}
                {multi.rows.map((r) => (
                  <span role="row" className="fc-trk-row" key={r.id}>
                    <span role="rowheader" className="an">
                      <AxisName course={shown} axis={r.id} />
                    </span>
                    {r.cells.map((l, i) => (
                      <span role="cell" className="c" key={multi.view.tracks[i].track} data-level={l ?? ''}>
                        {l ?? ''}
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            )}
          </section>
        ) : view ? (
          <section className="fc-level" data-fc-course={shown}>
            <span className="fc-level-row">
              <LevelMark n={view.level} size={48} />
              <span className="fc-level-text">
                <b>{view.level !== null ? <LevelName n={view.level} lang={lang} /> : null}</b>
                <small>
                  {lang === 'he' ? c.short.he : c.short.en}
                  {view.level !== null && view.level > 0 && view.m > 0 ? ` · ${fill(CX.areasOf[lang], { k: view.k, m: view.m })}` : ''}
                </small>
              </span>
            </span>
            <ul className="fc-areas">
              {view.areas
                .filter((a) => a.l !== null)
                .map((a) => (
                  <li key={a.id}>
                    <AxisName course={shown} axis={a.id} />
                    <LevelName n={a.l!} lang={lang} />
                  </li>
                ))}
            </ul>
          </section>
        ) : (
          <p className="field-hint">{CX.noLevel[lang]}</p>
        )}

        {pins.length > 0 && (
          <section className="fc-pins" aria-label={CX.pins[lang]}>
            {pins.map((p) => (
              <span key={p.key} className="fc-pin" data-pin={p.key}>
                {p.name}
                {p.tier && <small dir="ltr"> {p.tier}</small>}
              </span>
            ))}
          </section>
        )}

        {(effort || duetN > 0) && (
          <p className="fc-effort" data-fc-effort="1">
            {[effort, duetN > 0 ? (duetN === 1 ? CX.duet1[lang] : fill(CX.duets[lang], { n: duetN })) : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        {share === 'levels' && <p className="field-hint">{CX.levelsOnly[lang]}</p>}
        {rec.w + rec.l + rec.d > 0 && (
          <p className="field-hint">
            <bdi>{fill(CX.h2h[lang], rec)}</bdi>
          </p>
        )}

        <div className="ps-sheet-actions">
          {onChallenge && (
            <button className="btn" onClick={onChallenge} data-fc-challenge="1">
              {CX.challenge[lang]}
            </button>
          )}
          <button className="btn primary" onClick={onClose}>
            {CX.close[lang]}
          </button>
        </div>
      </div>
    </div>
  );
}

const initial = (n: string | null | undefined) => (n?.trim()?.[0] ?? '?').toUpperCase();

/** A friend's picture: their photo when they share it with me, else their instrument icon + colour; their flag. */
export function FriendAvatar({ r, size = 34 }: { r: FriendRow; size?: number }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (r.has_photo) void avatarUrl(r.user_id).then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, [r.user_id, r.has_photo]);
  if (!r.avatar_icon && !r.avatar_color && !url && !r.country)
    return (
      <span className="fr-av" aria-hidden="true">
        {initial(r.name)}
      </span>
    );
  return <Avatar s={{ avatarIcon: r.avatar_icon ?? undefined, avatarColor: r.avatar_color ?? undefined, avatarPhoto: url, country: r.country ?? null }} size={size} />;
}
