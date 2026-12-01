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
