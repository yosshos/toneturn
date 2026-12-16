import { EmptyState } from './EmptyState';
import { Button, Card } from './kit';
import { NavIcon } from './Arcade';
import { cloudConfigured } from '../cloud/cloud';
import { DuelsSection, LeagueCard } from './Compete';
import { DuetsStrip } from './Duets';
import type { Settings } from '../storage/progress';
import { useCallback, useEffect, useState } from 'react';
import { addFriend, friendsBoard, listFriends, myProfile, removeFriend, respondFriend, type FriendRow, type MyProfile } from '../cloud/social';
import type { CloudUser } from '../cloud/cloud';
import type { Strings } from '../i18n/strings';
import { type SyncState } from './Account';
import { CompareSheet, FriendAvatar, type FriendStats } from './Compare';
import { Avatar } from './Profile';
import { ratingsOf, type Progress } from '../storage/progress';
import { socialInfo } from '../engine/gameTiers';
import { courseOf, type CourseId } from '../engine/courses';
import { courseFriends } from '../engine/courseSocial';
import { LevelName } from './LevelName';
import { LevelText } from './LevelText';
import { courseLevelsOf, trackLevelsOf } from './courseProgress';
import { hasTracks } from '../engine/tracks';
import { courseTrackIds, TRACK_COURSES } from '../engine/styles';
import type { TrackLevelsView } from '../engine/trackLevels';
import { payloadTrackView } from '../engine/peopleTracks';
import { TrackPairs, isMulti, trackPairsText } from './TrackParts';
import { Glyph } from './Glyph';
import { CHALLENGES_ON } from '../cloud/challenges';
import { GiftInboxCard } from './encore/Gifts';
import { Icon } from './icons';
import { ActivityFeed, FriendQuest, PlayerSafety } from './Community';
import { effectivePrivacy } from '../engine/privacy';
import type { ShareStats } from '../engine/stats';
import { postActivity } from '../cloud/community';
import { appHome, friendInviteText, friendLink, pendingFriend, shareOut, takeFriendFlash } from '../engine/shareLinks';
import { countNoun } from '../engine/plural';

/** My own share level as the SERVER applies it (the me row's `share`, SPEC-SOCIAL §2.1 / S0); the device setting only
 *  until the server sends it. Each friend's own `share` comes on their row; the viewer's value never decides what a
 *  friend's row shows (the server already nulled what the friend does not share). */
export const myShareOf = (rows: FriendStats[], device: ShareStats | undefined): ShareStats => rows.find((r) => r.relation === 'me')?.share ?? device ?? 'levels';

export function FriendsScreen({ t, user: realUser, settings, onBestTier, onLeagueSeen, progress, classes, profileErr }: { profileErr?: string | null; classes?: React.ReactNode; t: Strings; user: CloudUser | null; sync: SyncState; onBack: () => void; settings: Settings; onBestTier?: (tier: number) => void; onLeagueSeen?: (tier: number) => void; progress?: Progress; streak?: number }) {
  // Dev-only layout preview with made-up friends (?demoFriends): never in a production build.
  const user = realUser ?? (import.meta.env.DEV && DEMO ? DEMO_USER : null);
  const [duelPlaying, setDuelPlaying] = useState(false);
  const [cmp, setCmp] = useState<FriendStats | null>(null);
  const [me, setMe] = useState<MyProfile | null>(null);
  const [rows, setRows] = useState<FriendRow[]>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  // A friend's invite link was just accepted (App.tsx): its result shows once in the add-a-friend card.
  const [msg, setMsg] = useState<string | null>(() => {
    const f = takeFriendFlash();
    return f ? (t.addResult[f] ?? null) : null;
  });
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    if (import.meta.env.DEV && DEMO && !realUser) {
      setMe({ friend_code: 'K7Q2MX', display_name: settings.nickname ?? 'DorianShredder11', tz: 'UTC', reminder_hour: 19 });
      setName(settings.nickname ?? 'DorianShredder11');
      setRows(demoRows());
      return;
    }
    try {
      const p = await myProfile(null);
      setMe(p);
      // The nickname (not the Google name) is what friends see (SPEC-SOCIAL §1).
      const want = settings.nickname ?? (p?.display_name || user.name || '');
      setName(want);
      setRows(await listFriends());
      setErr(null);
    } catch (e) {
      setErr(String((e as Error).message ?? e));
    }
  }, [user, settings.nickname]);

  useEffect(() => {
    void load();
  }, [load]);

  // SPEC-SOCIAL §4.1: each player's own week XP; levels-only friends below with no number; 'nothing' = name and icon.
  const fb = friendsBoard(rows);
  const board = fb.ranked;
  const incoming = rows.filter((r) => r.relation === 'incoming');
  const outgoing = rows.filter((r) => r.relation === 'outgoing');
  const maxWeek = Math.max(1, ...board.map((r) => r.week_xp ?? 0));

  const lang = settings.uiLang;
  const he = lang === 'he';
  // Per course (owner 2026-11-09): compare levels only with friends who take the active course.
  const course = settings.activeCourse ?? 'ear';
  const cdef = courseOf(course);
  const [scope, setScope] = useState<'all' | 'course'>('all');
  type Tab = 'friends' | 'activity' | 'league' | 'duels' | 'class';
  const priv = effectivePrivacy(settings.privacy, settings.birthYear);
  const [tab, setTab] = useState<Tab>(() => {
    // SPEC-TEACHER-VIEW §3: a teacher-view address (#/friends/class/…) restores on the Class tab after a reload
    if (/^#\/?friends\/class(\/|$)/.test(location.hash)) return 'class';
    try {
      return (sessionStorage.getItem('toneturn.friendsTab') as Tab | null) ?? 'friends';
    } catch {
      return 'friends';
    }
  });
  const pickTab = (x: Tab) => {
    setTab(x);
    try {
      sessionStorage.setItem('toneturn.friendsTab', x);
    } catch {
      /* fine */
    }
  };
  const friends = rows.filter((r) => r.relation === 'friend');
  const shareCode = async () => {
    if (!me?.friend_code) return;
    const r = await shareOut(friendInviteText(name, me.friend_code, lang), friendLink(appHome(), me.friend_code));
    if (r === 'cancelled') return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const TABS = [
    ['friends', t.friends],
    ['activity', he ? 'פעילות' : 'Activity'],
    ['league', lang === 'he' ? 'ליגה' : 'League'],
    ['duels', lang === 'he' ? 'דו־קרבות' : 'Duels'],
    ...(classes ? ([['class', lang === 'he' ? 'כיתה' : 'Class']] as const) : []),
  ] as const;

  return (
    <main className="panel-screen friends fr2">
      {/* SPEC-DESIGN-PASS §6.8: a tab, so no back arrow */}
      <header className="screen-head">
        <h1>{lang === 'he' ? 'קהילה' : 'Community'}</h1>
      </header>

      {!user ? (
        <>
          {/* §6.8: signed out (or no cloud): one calm empty state, one way in */}
          <Card className="fr-empty" data-fr-empty="1">
            <span className="fr-empty-art" aria-hidden="true">
              <NavIcon id="friends" size={64} />
            </span>
            <b>{he ? 'מתאמנים עם חברים' : 'Practise with friends'}</b>
            <small>{he ? 'התחברו כדי להוסיף חברים ולהצטרף לליגה' : 'Sign in to add friends and join the league'}</small>
            {pendingFriend() && <small data-fr-pending="1">{he ? 'קיבלת הזמנה מחבר — אחרי הכניסה לחשבון תישלח בקשת החברות אוטומטית.' : 'A friend invited you — sign in and the friend request goes out by itself.'}</small>}
            {cloudConfigured && (
              <Button size="lg" variant="primary" onClick={() => (location.hash = '/settings/account')} data-fr-signin="1">
                {he ? 'התחברות' : 'Sign in'}
              </Button>
            )}
          </Card>
        </>
      ) : (
        <>
          {err && <p className="field-hint warn">{err}</p>}

          {/* Me: picture, flag, nickname (edited in Settings → Account) and the friend code to share. */}
          <section className="fr-me" data-fr-me="1">
            <Avatar s={settings} size={48} />
            <span className="fr-me-text">
              <b>{name || '…'}</b>
              <small>
                {t.yourCode}{' '}
                <span className="friend-code" dir="ltr">
                  {me?.friend_code ?? '······'}
                </span>
              </small>
            </span>
            <button className="btn small" disabled={!me} onClick={() => void shareCode()} data-fr-share="1">
              {copied ? `✓ ${t.copied}` : lang === 'he' ? 'שיתוף' : 'Share'}
            </button>
          </section>

          {/* owner 2026-11-26: the class you are in (and the teacher) shows at the top of Community; a tap opens the tab */}
          {profileErr && <p className="field-hint warn">{profileErr}</p>}
          {CHALLENGES_ON() && (
            <span className="row fr-chl-row">
              <button className="btn small ghost fr-challenges" onClick={() => (location.hash = '/licks/challenges')} data-fr-challenges="1">
                {lang === 'he' ? 'אתגרי ליקים' : 'Lick challenges'}
              </button>
              <button className="btn small ghost fr-challenges" onClick={() => (location.hash = '/challenges/gifts')} data-fr-gifts="1">
                <Icon k="gift" size={14} /> {lang === 'he' ? 'מתנות' : 'Gifts'}
              </button>
            </span>
          )}
          {!duelPlaying && incoming.length > 0 && (
            <section className="set-card fr-requests">
              <h2>{t.requests}</h2>
              <ul className="fr-req-list">
                {incoming.map((r) => (
                  <li key={r.user_id}>
                    <FriendAvatar r={r} size={30} />
                    <b>{r.name}</b>
                    <button className="btn small primary" onClick={() => void respondFriend(r.user_id, true).then(load)}>
                      {t.accept}
                    </button>
                    <button className="btn small ghost" onClick={() => void respondFriend(r.user_id, false).then(load)}>
                      {t.decline}
                    </button>
                    <PlayerSafety lang={lang} user={{ id: r.user_id, name: r.name }} onBlocked={() => void load()} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="seg fr-tabs" role="tablist" aria-label={t.friends}>
            {TABS.map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => pickTab(k)} data-fr-tab={k}>
                {label}
              </button>
            ))}
          </div>

          {tab === 'friends' && (
            <>
              {realUser && <DuetsStrip lang={lang} friends={rows} />}
              <div className="seg small fr-scope" role="radiogroup" aria-label={he ? 'להשוות עם' : 'Compare with'}>
                {(['all', 'course'] as const).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={scope === k} className={scope === k ? 'on' : ''} onClick={() => setScope(k)} data-fr-scope={k}>
                    {k === 'all' ? (he ? 'כל החברים' : 'All friends') : he ? `חברים ב${cdef.short.he}` : `Friends in ${cdef.short.en}`}
                  </button>
                ))}
              </div>
              {scope === 'course' && <CourseFriends rows={rows} course={course} myLevel={progress ? (courseLevelsOf([course], progress)[course] ?? null) : null} myTracks={progress && hasTracks(course) ? trackLevelsOf(course, progress) : null} lang={lang} settings={settings} you={t.you} onOpen={setCmp} />}
              {scope === 'all' && <section className="set-card fr-board">
                <div className="fr-board-head">
                  <h2>{t.thisWeek}</h2>
                </div>
                <p className="field-hint fr-board-note">{he ? 'כל אחד לפי השבוע שלו.' : "Each player's own week."}</p>
                <ol className="fr-list">
                  {board.map((r, i) => (
                    <FriendLine key={r.user_id} r={r} pos={i + 1} maxWeek={maxWeek} settings={settings} t={t} onOpen={setCmp} onChanged={load} />
                  ))}
                </ol>
                {(fb.levelsOnly.length > 0 || fb.quiet.length > 0) && (
                  <ul className="fr-list fr-unranked" data-fr-unranked="1">
                    {[...fb.levelsOnly, ...fb.quiet].map((r) => (
                      <FriendLine key={r.user_id} r={r} maxWeek={maxWeek} settings={settings} t={t} onOpen={setCmp} onChanged={load} />
                    ))}
                  </ul>
                )}
                {board.length + fb.levelsOnly.length + fb.quiet.length <= 1 && <EmptyState glyph="person" text={t.noFriends} data="friends" action={{ label: t.addFriend, onClick: () => (document.querySelector('.fr-add .code-input') as HTMLInputElement | null)?.focus() }} />}
              </section>}
              {cmp && <CompareSheet lang={lang} friend={cmp} course={course} onChallenge={() => { setCmp(null); pickTab('duels'); }} onClose={() => setCmp(null)} />}

              <section className="set-card fr-add">
                <h2>{t.addFriend}</h2>
                <form
                  className="fr-add-row"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setMsg(null);
                    try {
                      const r = await addFriend(code);
                      setMsg(t.addResult[r]);
                      if (r === 'requested' || r === 'accepted') setCode('');
                      void load();
                    } catch (x) {
                      setMsg(String((x as Error).message ?? x));
                    }
                  }}
                >
                  <input className="code-input" dir="ltr" value={code} maxLength={8} placeholder="ABC234" aria-label={t.friendCode} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
                  <button className="btn primary" type="submit" disabled={code.length < 6}>
                    {t.add}
                  </button>
                </form>
                {msg && <p className="field-hint">{msg}</p>}
                {outgoing.length > 0 && (
                  <ul className="fr-req-list fr-pending">
                    {outgoing.map((r) => (
                      <li key={r.user_id}>
                        <FriendAvatar r={r} size={30} />
                        <b>{r.name}</b>
                        <small>{t.pending}</small>
                        <button className="btn small ghost" onClick={() => void removeFriend(r.user_id).then(load)}>
                          {t.remove}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
          {tab === 'activity' && (
            <>
              {realUser && (
                <FriendQuest
                  lang={lang}
                  friends={friends.map((r) => ({ id: r.user_id, name: r.name }))}
                  onDone={(q) => {
                    // A finished quest goes to friends' activity once (the server also ignores a repeat within 14 days).
                    if (priv.feed) void postActivity('quest', { week: q.ends_at.slice(0, 10) });
                  }}
                />
              )}
              {realUser && CHALLENGES_ON() && <GiftInboxCard lang={lang} />}
              <section className="set-card fr-activity" data-fr-activity="1">
                <h2>{he ? 'פעילות החברים' : "Friends' activity"}</h2>
                {realUser ? <ActivityFeed lang={lang} young={priv.young} myId={realUser.id} onBlocked={() => void load()} /> : <p className="field-hint">{t.noFriends}</p>}
              </section>
            </>
          )}
          {tab === 'league' && <LeagueCard t={t} lang={lang} onBestTier={onBestTier} lastSeen={settings.leagueSeen} onSeen={onLeagueSeen} history={progress?.history} />}
          {tab === 'class' && classes}
          {tab === 'duels' && <DuelsSection t={t} settings={settings} friends={friends.map((r) => ({ id: r.user_id, name: r.name }))} onPlaying={setDuelPlaying} tier={progress ? socialInfo(ratingsOf(progress), settings.activeCourse ?? 'ear', progress.gameTiers?.duel, settings.courses).open : 'pp'} />}
        </>
      )}
    </main>
  );
}

/** One row of the friends board. Ranked rows show week XP; a levels-only friend says so with no number; a friend who
 *  shares nothing shows name and icon only. A 0 or a null is hidden, never shown (no-discouraging-zeros). */
function FriendLine({ r, pos, maxWeek, settings, t, onOpen, onChanged }: { r: FriendRow; pos?: number; maxWeek: number; settings: Settings; t: Strings; onOpen: (r: FriendStats) => void; onChanged: () => void }) {
  const he = settings.uiLang === 'he';
  const mine = r.relation === 'me';
  const xp = r.week_xp && r.week_xp > 0 ? r.week_xp : null;
  const streak = r.streak && r.streak > 0 ? r.streak : null;
  return (
    <li className={`fr-row ${mine ? 'me' : ''}`} data-fr-row={r.user_id}>
      {pos !== undefined && <span className="fr-rank" aria-hidden="true">{xp !== null ? pos : ''}</span>}
      {mine ? <Avatar s={settings} size={34} /> : <FriendAvatar r={r} />}
      <button type="button" className="fr-main fr-open" disabled={mine} onClick={() => !mine && onOpen(r)}>
        <span className="fr-top">
          <b className="fr-name">{r.name}</b>
          {mine && <small className="fr-you">{t.you}</small>}
          {xp !== null && (
            <span className="fr-xp" dir="ltr">
              {xp} XP
            </span>
          )}
        </span>
        {xp !== null && (
          <span className="fr-bar" aria-hidden="true">
            <span style={{ width: `${(xp / maxWeek) * 100}%` }} />
          </span>
        )}
        {!mine && r.share === 'levels' && <span className="fr-stats">{he ? 'משתפים רק רמות' : 'Shares levels only'}</span>}
        {streak !== null && (
          <span className="fr-stats">
            <span>{he ? (streak === 1 ? 'רצף של יום אחד' : `רצף של ${countNoun(streak, 'ימים', 'he')}`) : streak === 1 ? '1-day streak' : `${streak}-day streak`}</span>
          </span>
        )}
      </button>
      {r.relation === 'friend' && CHALLENGES_ON() && (
        <button className="icon-btn fr-gift" aria-label={`${he ? 'מתנה ל־' : 'Gift for '}${r.name}`} onClick={() => (location.hash = `/challenges/gifts/${r.user_id}`)} data-fr-gift={r.user_id}>
          <Icon k="gift" size={15} />
        </button>
      )}
      {r.relation === 'friend' && <PlayerSafety lang={settings.uiLang} user={{ id: r.user_id, name: r.name }} onBlocked={onChanged} />}
      {r.relation === 'friend' && (
        <button
          className="icon-btn fr-remove"
          aria-label={`${t.remove} ${r.name}`}
          onClick={() => {
            if (confirm(`${t.remove} ${r.name}?`)) void removeFriend(r.user_id).then(onChanged);
          }}
        >
          <Icon k="close" />
        </button>
      )}
    </li>
  );
}

/** Me and the friends who take this course, by course level (PM §6.13, "Level in Piano"). A friend sharing nothing is
 *  not listed (their `course_levels` is null). Friends on an older app: a note instead. */
function CourseFriends({ rows, course, myLevel, myTracks, lang, settings, you, onOpen }: { you: string; rows: FriendRow[]; course: CourseId; myLevel: number | null; /** SPEC-MULTI-TRACK §2.7: my tracks (trackLevelsOf); a friend's come from their v3 record. */ myTracks?: TrackLevelsView | null; lang: 'he' | 'en'; settings: Settings; onOpen: (r: FriendStats) => void }) {
  const he = lang === 'he';
  const c = courseOf(course);
  const v = courseFriends(rows, course, myLevel);
  const others = v.rows.filter((r) => r.relation !== 'me');
  return (
    <section className="set-card fr-board fr-course" data-fr-course={course}>
      <div className="fr-board-head">
        <h2>
          <LevelText k="levelIn" lang={lang} vars={{ course: c.short[lang] }} />
        </h2>
        <Glyph kind={c.glyph} color={c.color} size={30} />
      </div>
      {!v.known ? (
        <p className="fr-course-empty" data-fr-course-empty="1">
          {he ? 'הקורסים של החברים יופיעו כאן אחרי שהם יעדכנו את האפליקציה.' : "Your friends' courses show here once they update the app."}
        </p>
      ) : (
        <>
          <ol className="fr-list">
            {v.rows.map((r) => {
              const mine = r.relation === 'me';
              // §2.7: two or more tracks show each track's level in that person's own order; a v2 row its one level
              const tv = mine ? myTracks : payloadTrackView(r.course_levels as Record<string, unknown> | null | undefined, course);
              return (
                <li key={r.user_id} className={`fr-row ${mine ? 'me' : ''}`}>
                  {mine ? <Avatar s={settings} size={34} /> : <FriendAvatar r={r} />}
                  <button type="button" className="fr-main fr-open" disabled={mine} onClick={() => !mine && onOpen(r)}>
                    <span className="fr-top">
                      <b className="fr-name">{r.name}</b>
                      {mine && <small className="fr-you">{you}</small>}
                      {!isMulti(tv) && r.level !== null && <LevelName n={r.level} lang={lang} className="fr-level" />}
                    </span>
                    {isMulti(tv) && (
                      <small className="fr-trk" data-fr-tracks={tv.tracks.map((x) => x.track).join(',')} aria-label={trackPairsText(tv, lang)}>
                        <TrackPairs view={tv} lang={lang} />
                      </small>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
          {others.length === 0 && <p className="field-hint">{he ? `עוד אין חברים שלומדים ${c.short.he}.` : `No friends take ${c.short.en} yet.`}</p>}
        </>
      )}
    </section>
  );
}

const DEMO = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('demoFriends');
const demo = (user_id: string, name: string, relation: FriendRow['relation'], week_xp: number | null, streak: number | null, share: FriendRow['share'] = 'activity'): FriendRow => ({ user_id, name, relation, share, week_xp, total_xp: week_xp === null ? null : week_xp * 6, streak, best_melody: null, best_rhythm: null });
const DEMO_USER = { id: 'demo', name: 'Demo' } as unknown as CloudUser;
/** A demo friend with two tracks in the first course that has tracks (SPEC-MULTI-TRACK §2.7), in their own order. */
const demoTracks = (): Record<string, unknown> => {
  const c = TRACK_COURSES[0];
  if (!c) return {};
  const [a, b] = courseTrackIds(c);
  return { [c]: { l: 5, a: { technique: { l: 4 }, harmony: { l: 5 } }, s: 4, t: { [a]: { l: 5, a: { technique: { l: 4 }, harmony: { l: 5 }, repertoire: { l: 5 } } }, [b]: { l: 3, a: { technique: { l: 4 }, harmony: { l: 3 }, improv: { l: 2 } } } }, o: [b, a] } };
};
const demoRows = (): FriendRow[] => [
  demo('me', 'DorianShredder11', 'me', 420, 3),
  { ...demo('a', 'CodaFox42', 'friend', 610, 12), avatar_icon: 'guitar', avatar_color: '#c9733a', country: 'IL', duets: 2, course_levels: { guitar: { l: 3, a: { technique: { l: 3 } } } } },
  { ...demo('b', 'Mixolydia', 'friend', null, null, 'levels'), avatar_icon: 'mic', country: 'FR', course_levels: { voice: { l: 2, a: {} } } },
  demo('c', 'BlueNoteBenjamin_TheLongName', 'friend', null, null, 'nothing'),
  { ...demo('f', 'LydianLou', 'friend', 380, 5), avatar_icon: 'piano', country: 'GB', course_levels: demoTracks() as FriendRow['course_levels'] },
  demo('d', 'Allegra', 'incoming', null, null, null),
  demo('e', 'Ostinato7', 'outgoing', null, null, null),
];
