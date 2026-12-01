// SPEC-SOCIAL v2.7 §7: the client and static guards of the social data contract (S1). The SQL fixtures live in
// tests/sql/socialContract.sql and run in the migration dry run.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { friendsBoard, type FriendRow } from '../src/cloud/social';
import { resultKind } from '../src/engine/resultKind';
import { bingoCalls, bingoCard, bingoResult, firstValidClaim } from '../src/engine/bingo';
import { courseFriends } from '../src/engine/courseSocial';
import { defaultShare, shareChoices } from '../src/engine/stats';
import { courseXpSplit } from '../src/ui/CourseLevels';
import { effortLine, friendCourseView, knownPins } from '../src/ui/Compare';
import { keptLabel } from '../src/ui/Duets';
import { cheersLabel, boardRowText } from '../src/ui/Community';
import { activityText } from '../src/engine/socialRound';
import { metRestDays } from '../src/engine/streak';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const walk = (dir: string): string[] =>
  readdirSync(join(__dirname, '..', dir)).flatMap((f) => {
    const p = `${dir}/${f}`;
    return statSync(join(__dirname, '..', p)).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });

const row = (user_id: string, relation: FriendRow['relation'], week_xp: number | null, share: FriendRow['share'] = 'activity', extra: Partial<FriendRow> = {}): FriendRow => ({
  user_id,
  name: user_id,
  relation,
  share,
  week_xp,
  total_xp: null,
  streak: null,
  best_melody: null,
  best_rhythm: null,
  ...extra,
});

describe('social-friends-board-no-league-number', () => {
  it('no Friends-tab module reads the league', () => {
    for (const f of ['src/ui/Friends.tsx', 'src/ui/Compare.tsx', 'src/cloud/social.ts', 'src/ui/Duets.tsx']) {
      const s = src(f);
      expect(s, f).not.toMatch(/toneturn_league|myLeague|members\s*\[|leagueWeekBounds/);
    }
  });
  it('the board ranks served week XP; levels-only friends below with no number; nothing = name and icon', () => {
    const b = friendsBoard([row('me', 'me', 40), row('ann', 'friend', 70), row('lev', 'friend', null, 'levels'), row('off', 'friend', null, 'nothing'), row('req', 'incoming', null, null)]);
    expect(b.ranked.map((r) => r.user_id)).toEqual(['ann', 'me']);
    expect(b.ranked.map((r) => r.week_xp)).toEqual([70, 40]);
    expect(b.levelsOnly.map((r) => r.user_id)).toEqual(['lev']);
    expect(b.quiet.map((r) => r.user_id)).toEqual(['off']);
  });
});

describe('social-share-default-age (client half)', () => {
  it('activity for a known adult, levels for young or unknown age; activity never offered to a capped player', () => {
    expect(defaultShare(false)).toBe('activity');
    expect(defaultShare(true)).toBe('levels');
    expect(shareChoices(true)).toEqual(['levels', 'nothing']);
    expect(shareChoices(false)).toContain('activity');
  });
});

describe('social-lessons-count-gone', () => {
  it('no client reader of lessons_done or the rating in the Friends or Compare modules', () => {
    for (const f of ['src/ui/Friends.tsx', 'src/ui/Compare.tsx', 'src/cloud/social.ts']) {
      const s = src(f);
      expect(s, f).not.toMatch(/lessons_done|rating_provisional|\.rating\b|RatingBadge|xp_30|xp_90|xp_365|overallRating|RankCrest|divisionFor/);
    }
  });
});

describe('social-friend-card', () => {
  const f = row('ann', 'friend', 0, 'activity', { streak: 0, duets: 0, course_levels: { keys: { l: 2, a: { technique: { l: 3 }, touch: { l: 2 }, time: { l: 1 } } } }, pins: [{ b: 'nonexistent-badge', t: 2 }] });
  it('course level and "k of m areas" from the friend own AreaRec; no ranking across friends', () => {
    const v = friendCourseView(f, 'keys')!;
    expect(v.level).toBe(2);
    expect(v.k).toBe(2);
    expect(v.m).toBeGreaterThanOrEqual(3);
    expect(friendCourseView({ course_levels: { keys: 'mf' } }, 'keys')).toBeNull();
  });
  it('unknown pins render nothing; the effort line hides each part at 0 or null', () => {
    expect(knownPins(f.pins, 'en')).toEqual([]);
    expect(effortLine(f, 'en')).toBe('');
    expect(effortLine({ week_xp: 120, streak: 0 }, 'en')).toBe('120 XP this week');
    expect(effortLine({ week_xp: null, streak: 1 }, 'en')).toBe('1-day streak');
  });
  it('course friends sort by PM course level; a friend sharing nothing is not listed', () => {
    const v = courseFriends([row('me', 'me', 1), row('a', 'friend', null, 'levels', { course_levels: { ear: { l: 4 } } }), row('b', 'friend', null, 'nothing', { course_levels: null })], 'ear', 2);
    expect(v.rows.map((r) => [r.user_id, r.level])).toEqual([['a', 4], ['me', 2]]);
    expect(v.known).toBe(true);
  });
});

describe('social-league-xp-parity (client half)', () => {
  const parts = [{ course: 'keys', xp: 60 }, { course: 'ear', xp: 30 }];
  it('adds "+n more" up to the server number, hides the split when the parts exceed it', () => {
    expect(courseXpSplit(parts, 100)).toEqual({ parts, more: 10 });
    expect(courseXpSplit(parts, 90)).toEqual({ parts, more: 0 });
    expect(courseXpSplit(parts, 80)).toBeNull();
    expect(courseXpSplit([], 50)).toBeNull();
  });
});

describe('social-league-move-host (static)', () => {
  it('no LeagueMove celebration: no confetti, no mascot, no chord in Compete.tsx', () => {
    const s = src('src/ui/Compete.tsx');
    expect(s).not.toMatch(/export function LeagueMove\(/);
    expect(s).not.toMatch(/mini-confetti|<Toni\b|from '\.\/Toni'|piano\.play/);
    expect(s).toContain('League week · ends Sunday 23:59 UTC');
  });
});

describe('copy (§5.1)', () => {
  it('duet count, cheers and class board rows hide at 0 and use the singular at 1', () => {
    expect(keptLabel(0, 'en')).toBe('');
    expect(keptLabel(1, 'en')).toBe('1 day kept together');
    expect(keptLabel(5, 'he')).toBe('5 ימים שמרתם יחד');
    expect(cheersLabel(0, 'en')).toBe('');
    expect(cheersLabel(1, 'he')).toBe('מחיאת כפיים אחת');
    expect(cheersLabel(3, 'en')).toBe('3 cheers');
    expect(boardRowText({ days: 0, clean: 0, minutes: 0 }, 'en')).toBe('');
    expect(boardRowText({ days: 4, clean: 0, minutes: 30 }, 'en')).toBe('4 practice days · 30 min');
  });
  it('the board order note and the hide switch are on the class card; no position numbers', () => {
    const s = src('src/ui/Community.tsx');
    expect(s).toContain('Ordered by practice days, then clean takes.');
    expect(s).toContain('Hide me from the board');
    expect(s).not.toMatch(/rows\.slice\(0, teacher \? 8 : 5\)/);
  });
  it('feed: old pp–ff level and rank rows render nothing', () => {
    expect(activityText('level', { course: 'keys', level: 'ff' }, 'en')).toBe('');
    expect(activityText('rank', { area: 'pitch', div: 3 }, 'en')).toBe('');
  });
});

describe('social-push-copy', () => {
  it('classPush topic = Topic stage / שלב בנושא', () => {
    const s = src('supabase/functions/_shared/classPush.ts');
    expect(s).toContain("topic: { he: 'שלב בנושא', en: 'Topic stage' }");
    expect(s).not.toContain('Topic level');
  });
});

describe('social-room-names (static half)', () => {
  it('rooms.ts no longer calls the legacy toneturn_room_create', () => {
    expect(src('src/cloud/rooms.ts')).not.toMatch(/'toneturn_room_create'/);
  });
});

describe('social-bingo-result-ear (client half)', () => {
  it("resultKind('bingo-ABCD-1', 'ear-bingo') is ear", () => {
    expect(resultKind('bingo-ABCD-1', 'ear-bingo')).toBe('ear');
  });
  it('one row: calls heard, marks on called items, XP within the server cap, no row before a call', () => {
    const card = bingoCard('chords', 7, 'u1');
    const calls = bingoCalls('chords', 7).slice(0, 6);
    const marks = card.cells.map((id, i) => (calls.includes(id) ? i : -1)).filter((i) => i >= 0);
    const r = bingoResult({ code: 'ab-cd' }, card, calls, 1_000, [...marks, 99], 61_000)!;
    expect(r.lessonId).toBe('ear-bingo');
    expect(r.sessionId).toBe('bingo-ABCD-61000');
    expect(resultKind(r.sessionId, r.lessonId)).toBe('ear');
    expect(r.total).toBe(6);
    expect(r.firstTry).toBe(marks.length);
    expect(r.xp).toBeLessThanOrEqual(r.total * 20);
    expect(r.durationMs).toBe(60_000);
    expect(bingoResult({ code: 'X' }, card, [], 0)).toBeNull();
  });
  it('every device finds the same first valid claim', () => {
    const calls = bingoCalls('intervals', 3);
    const card = bingoCard('intervals', 3, 'u2');
    const line = [0, 1, 2, 3];
    const need = Math.max(...line.map((i) => calls.indexOf(card.cells[i]))) + 1;
    const claims = [
      { user_id: 'u1', marks: '0,1,2,3', called: 2 },
      { user_id: 'u2', marks: line.join(','), called: need },
    ];
    expect(firstValidClaim('intervals', 3, calls, claims)).toBe('u2');
  });
});

describe('social-no-emoji', () => {
  const ALLOWED = (cp: number) => (cp >= 0x2669 && cp <= 0x266f) || cp === 0x2713 || (cp >= 0x2190 && cp <= 0x21ff);
  const FILES = [
    'src/ui/Friends.tsx',
    'src/ui/Compare.tsx',
    'src/ui/Community.tsx',
    'src/ui/Duets.tsx',
    'src/ui/Compete.tsx',
    'src/ui/Online.tsx',
    'src/ui/CourseLevels.tsx',
    'src/ui/BingoCard.tsx',
    'src/ui/BingoHost.tsx',
    'src/engine/bingo.ts',
    'src/engine/socialRound.ts',
    'src/cloud/community.ts',
    'src/cloud/social.ts',
    'src/ui/SettingsScreen.tsx',
    ...walk('supabase/functions'),
  ];
  it.each(FILES)('%s has no emoji', (f) => {
    const bad = [...src(f)].filter((ch) => /[\p{Extended_Pictographic}\u{FE0F}]/u.test(ch) && !ALLOWED(ch.codePointAt(0)!));
    expect(bad).toEqual([]);
  });
});

// ---------------------------------------------------------------- server, static (the S1 / S3 migration text)
const MIG = 'supabase/migrations';
const migFiles = readdirSync(join(__dirname, '..', MIG)).filter((f) => f.endsWith('.sql')).sort();
const S1 = '20270103000000_toneturn_social_v2.sql';
const S3 = '20270105000000_toneturn_social_v2_narrow.sql';
const s1 = src(`${MIG}/${S1}`).replace(/\r\n/g, '\n');
const s3 = src(`${MIG}/${S3}`).replace(/\r\n/g, '\n');
/** Every top-level function body a migration text defines (name → body). */
const bodies = (sql: string) => {
  const out = new Map<string, string>();
  const re = /create (?:or replace )?function public\.(\w+)\s*\(([^$]*?)\$\$([\s\S]*?)\$\$/g;
  for (let m = re.exec(sql); m; m = re.exec(sql)) out.set(m[1], m[3]);
  return out;
};
const S1_BODIES = bodies(s1);

describe('social-migration-versions-grow', () => {
  it('every migration has a unique 14-digit version', () => {
    const v = migFiles.map((f) => f.slice(0, 14));
    expect(migFiles.every((f) => /^\d{14}_[a-z0-9_]+\.sql$/.test(f))).toBe(true);
    expect(new Set(v).size).toBe(v.length);
  });
  it('the §6 SOCIAL versions are present, in order, after the live 20261230000000', () => {
    const plan = ['20270101000000_toneturn_social_v2_helpers.sql', '20270102000000_toneturn_teacher_view_0.sql', S1, S3];
    for (const f of plan) expect(migFiles).toContain(f);
    const idx = plan.map((f) => migFiles.indexOf(f));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(plan.every((f) => f.slice(0, 14) > '20261230000000')).toBe(true);
  });
});

describe('S1 migration: final bodies and grants (§1)', () => {
  const owned = ['toneturn_friends', 'toneturn_league', 'toneturn_activity_payload_ok', 'toneturn_post_activity', 'toneturn_friends_activity',
    'toneturn_cheer', 'toneturn_practised_on', 'toneturn_day_state', 'toneturn_report_streak_cover', 'toneturn_duets_view', 'toneturn_nudge',
    'toneturn_room_name', 'toneturn_room_create_v2', 'toneturn_room_join', 'toneturn_room_state', 'toneturn_room_answer', 'toneturn_bingo_claim',
    'toneturn_class_board', 'toneturn_class_settings', 'toneturn_class_hide_me', 'toneturn_class_week', 'toneturn_quest_view',
    'toneturn_name_for', 'toneturn_duels_mine', 'toneturn_duel_notify'];
  it('defines every S1-owned function with an empty search_path', () => {
    for (const fn of owned) {
      expect(S1_BODIES.has(fn), fn).toBe(true);
      expect(new RegExp(`function public\\.${fn}\\([^$]*?set search_path = ''`).test(s1), fn).toBe(true);
    }
  });
  it('internal helpers are revoked from authenticated; client RPCs are granted to it', () => {
    for (const fn of ['toneturn_practised_on', 'toneturn_day_state', 'toneturn_room_name', 'toneturn_class_week', 'toneturn_name_for', 'toneturn_activity_payload_ok'])
      expect(new RegExp(`revoke execute on function public\\.${fn}\\([^)]*\\) from public, anon, authenticated;`).test(s1), fn).toBe(true);
    for (const fn of ['toneturn_friends', 'toneturn_league', 'toneturn_post_activity', 'toneturn_friends_activity', 'toneturn_cheer', 'toneturn_report_streak_cover',
      'toneturn_duets_view', 'toneturn_nudge', 'toneturn_room_create_v2', 'toneturn_room_join', 'toneturn_room_state', 'toneturn_room_answer',
      'toneturn_bingo_claim', 'toneturn_class_board', 'toneturn_class_settings', 'toneturn_class_hide_me', 'toneturn_quest_view', 'toneturn_duels_mine'])
      expect(new RegExp(`grant execute on function public\\.${fn}\\([^)]*\\) to authenticated;`).test(s1), fn).toBe(true);
  });
  it('social-no-display-name / no rating read in any S1 or S3 body (the duel push included)', () => {
    for (const [fn, b] of [...S1_BODIES, ...bodies(s3)]) {
      expect(b, fn).not.toMatch(/display_name/);
      expect(b, fn).not.toMatch(/\bp\.rating|pr\.rating/);
    }
  });
  it('social-league-names: new players start at tier 1; blocked, unknown age, young and anonymous → Player', () => {
    const b = S1_BODIES.get('toneturn_league')!;
    expect(b).toMatch(/t := 1;/);
    expect(b).toMatch(/toneturn_blocked_either\(me, x\.user_id\)\s*or p\.birth_year is null\s*or public\.toneturn_is_young\(x\.user_id\)/);
    expect(b).toMatch(/'onBoards'\) = 'anonymous' then 'Player'/);
  });
  it('social-since-badge: since is served only for friends; social-share-server-enforced: effort only under activity', () => {
    const b = S1_BODIES.get('toneturn_friends')!;
    expect(b).toMatch(/case when g\.relation = 'friend' then g\.since end/);
    expect(b).toMatch(/v\.relation = 'friend' and v\.lvl = 'activity'\) as act/);
    expect(b).toMatch(/case when g\.act then public\.toneturn_week_xp_own\(g\.uid\) end/);
    expect(b).toContain('(P[0-9]{2}|S02|F[0-9]{2})');
  });
  it('social-duet-weekly-rest: the walk follows the one principle and kept_today needs both', () => {
    const b = S1_BODIES.get('toneturn_duets_view')!;
    expect(b).toMatch(/kept_today := tog_today or \(me_today and them_today\)/);
    expect(b).toMatch(/if ms = 'broken' or ts = 'broken' then exit; end if;/);
    expect(b).toMatch(/if ms = 'alive' and ts = 'alive' then n := n \+ 1; end if;/);
    expect(b).toMatch(/toneturn_day_state\(other, v_day, their_tz, their_today/);
  });
  it('social-board-order: days, then clean, then minutes; members see ±2 with no position numbers', () => {
    const b = S1_BODIES.get('toneturn_class_board')!;
    expect(b).toMatch(/order by t\.days desc, t\.clean desc, t\.minutes desc/);
    expect(b).toMatch(/- 2 and \(select x\.pos from o x where x\.user_id = me\) \+ 2/);
    expect(b).not.toMatch(/'pos', /);
    expect(b).toMatch(/board_self_hidden or public\.toneturn_is_young\(m\.user_id\)/);
  });
  it('social-room-names / social-bingo-room: p_nick ignored, rejoin keeps the name, Bingo never answers', () => {
    expect(S1_BODIES.get('toneturn_room_create_v2')).not.toMatch(/toneturn_clean_nick/);
    expect(S1_BODIES.get('toneturn_room_join')).not.toMatch(/toneturn_clean_nick|update public\.toneturn_room_players/);
    expect(S1_BODIES.get('toneturn_room_answer')).toMatch(/if r\.kind like 'bingo-%' then return; end if;/);
    expect(s1).toContain('drop function if exists public.toneturn_room_create(text, int, bigint, text[], text);');
    expect(s1).toMatch(/'jazz',[\s\S]*'bingo-chords', 'bingo-intervals', 'bingo-progressions'/);
  });
  it('social-nudge-messages, social-feed-check: the CHECKs', () => {
    expect(s1).toContain("toneturn_nudges_message_check check (message in ('practise', 'duet'))");
    expect(s1).toContain("check (kind in ('level', 'standard', 'badge', 'streak', 'quest', 'phrase'))");
    expect(S1_BODIES.get('toneturn_nudge')).toMatch(/not in \('practise', 'duet'\) then raise exception 'bad message'/);
  });
  it('the 3-argument week measure is dropped after its callers moved', () => {
    expect(s1.lastIndexOf('drop function if exists public.toneturn_week_measure(uuid, date, text);')).toBeGreaterThan(s1.indexOf('function public.toneturn_quest_view()'));
    for (const fn of ['toneturn_class_board', 'toneturn_quest_view']) expect(S1_BODIES.get(fn), fn).not.toMatch(/toneturn_week_measure\([\w.]+, [\w.]+, (?:'|[\w.]+metric)/);
  });
  it('S3 removes the retired fields only', () => {
    const f = bodies(s3).get('toneturn_friends')!;
    expect(s3.replace(/^--.*$/gm, '')).not.toMatch(/lessons_done|rating_provisional|last_active/);
    expect(f).toMatch(/case when g\.act then public\.toneturn_week_xp_own/);
    expect(bodies(s3).get('toneturn_room_state')).toMatch(/'claims'/);
  });
});

describe('social-cover-retry-and-wipe (client half): rest days of met weeks only', () => {
  const w3 = { targetOn: () => 3 };
  it('a met week reports its missed days, past and remaining; an open unmet week reports nothing', () => {
    // Monday 2026-11-30 week, 3x: Monday, Tuesday, Thursday practised → met on Thursday
    expect(metRestDays(['2026-11-30', '2026-12-01', '2026-12-03'], [], '2026-12-03', w3)).toEqual(['2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06']);
    // Monday and Tuesday only, viewed Tuesday: still in reach, never reported (restPending)
    expect(metRestDays(['2026-11-30', '2026-12-01'], [], '2026-12-01', w3)).toEqual([]);
  });
  it('daily mode reports no rest days; no practice reports nothing', () => {
    expect(metRestDays(['2026-11-30', '2026-12-01'], [], '2026-12-01')).toEqual([]);
    expect(metRestDays([], [], '2026-12-01', w3)).toEqual([]);
  });
  it('the cloud call skips acknowledged days and is never sent for a restPending day', () => {
    const s = src('src/cloud/social.ts');
    expect(s).toMatch(/toneturn_report_streak_cover/);
    expect(s).toMatch(/!acked\.includes\(d\)/);
    expect(src('src/ui/App.tsx')).toMatch(/metRestDays\(streakDays\(progress\)/);
  });
});
