// 0.179 spec gap 4 (SPEC-BADGES §6.1, §6.2, §6.4): the badge moment shows when it is earned — at the session end (sharing
// the level-up card there), after a lesson's result, or on a non-practice screen after a save — never mid-run.
// Principle sweep: every route of the app is classified; no practice route ever hosts the card mid-run.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BADGE_CALM_ROUTES, badgeCardShows, badgeHostAt, levelUpAlsoBadges, shelfRest, type SessionBadges } from '../src/engine/badgeMoment';
import type { EarnedBadge } from '../src/engine/badgeTypes';

const app = readFileSync('src/ui/App.tsx', 'utf8');
const ROUTES = [...(app.match(/type Route = ([^;]+);/)?.[1] ?? '').matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);

const b = (id: string, family: string): EarnedBadge => ({ key: id, def: { id, family } as EarnedBadge['def'], tier: 1, of: 1, at: '2026-12-05T10:00:00Z', fact: {} as EarnedBadge['fact'] });

describe('where the badge moment shows', () => {
  it('sweep: every route is either a calm route (card), the session end, a lesson result, or never', () => {
    expect(ROUTES.length).toBeGreaterThan(50);
    for (const r of ROUTES) {
      const mid = badgeHostAt(r, { sessionEnd: false, lessonResult: false });
      const end = badgeHostAt(r, { sessionEnd: true, lessonResult: true });
      if (BADGE_CALM_ROUTES.includes(r)) expect([mid, end], r).toEqual(['card', 'card']);
      else if (r === 'workoutrun') expect([mid, end], r).toEqual([null, 'session']);
      else if (r === 'lesson') expect([mid, end], r).toEqual([null, 'card']);
      // every practice / game / tool route: never mid-run
      else expect(mid, r).toBeNull();
    }
  });

  it('a card picked on a calm route waits through a promotion round (owner bug 2026-12-11): every non-host route hides it', () => {
    const ctx = { sessionEnd: false, lessonResult: false, hold: false };
    for (const r of ROUTES) expect(badgeCardShows(r, ctx), r).toBe(BADGE_CALM_ROUTES.includes(r));
    // the Ear round, a round's takes (Drills), a workout run mid-run: hidden, kept for later
    for (const r of ['earround', 'drills', 'workoutrun']) expect(badgeCardShows(r, ctx), r).toBe(false);
    // back on the Skill map with the round's result line up: still held; then shown
    expect(badgeCardShows('skills', { ...ctx, hold: true })).toBe(false);
    expect(badgeCardShows('skills', ctx)).toBe(true);
    expect(badgeCardShows('lesson', { ...ctx, lessonResult: true })).toBe(true);
    // K7: the round host is an overlay over any route (Check now on the Skill map): it holds the card through its end card
    // (the round's result line), then lets it show
    expect(app).toContain('!badgeEval || roundOn) return;');
    expect(app).toContain('useEffect(() => setRoundOn(!!roundHost), [roundHost]);');
  });

  it('the session end hosts it (no longer only Home and friends), a lesson result shows it', () => {
    expect(app).toContain('badgeHostAt(route, { sessionEnd: sessionEnded, lessonResult })');
    expect(app).toContain('badges: s.cleanView ? null : sessionBadges');
    expect(app).toContain('badgeCardShows(route, { sessionEnd: sessionEnded, lessonResult, hold: roundOn }) && <BadgeCard');
    const se = readFileSync('src/ui/SessionEnd.tsx', 'utf8');
    expect(se).toContain('shelfLine(restBadges, lang)');
    expect(se).toContain('<BadgeCard badge={badges.badge}');
    expect(se).toContain('alsoBadges={luBadges.map');
  });

  it('remount: once shown, the host clears the moment, so a new SessionEnd mount gets no card (review fix)', () => {
    const se = readFileSync('src/ui/SessionEnd.tsx', 'utf8');
    // the host clears its state when the screen reports the moment shown
    expect(app).toContain('onBadgesShown: () => setSessionBadges(null)');
    // the screen reports it when the card is dismissed or the level-up carrying the badges closes
    expect(se).toContain('const badgesOver = !!badges && (cardDone || (led && moments === 0));');
    expect(se).toContain('if (badgesOver) onBadgesShown?.();');
    // the screen keeps its own copy (shelf line stays on this mount); a remount starts from the host's (cleared) prop
    expect(se).toContain('useState<SessionBadges | null>(badgesIn ?? null)');
    // host model: mount 1 shows the card, dismiss clears the host, mount 2 shows nothing
    let host: SessionBadges | null = { badge: { def: { id: 'F04', family: 'F' } } as unknown as EarnedBadge, also: [], more: 0 };
    const mount = () => {
      let local = host;
      let cardDone = false;
      return { card: () => !!local && !cardDone, dismiss: () => { cardDone = true; host = null; } };
    };
    const m1 = mount();
    expect(m1.card()).toBe(true);
    m1.dismiss();
    expect(mount().card()).toBe(false);
  });
});

describe('one moment: the level-up leads, the badges join its Also line', () => {
  const sb: SessionBadges = { badge: b('F04', 'F'), also: [b('L01', 'L'), b('T01', 'T')], more: 2 };
  it('at most 2 names in all, after the extra level-ups; level badges never repeat', () => {
    expect(levelUpAlsoBadges(sb, 0).map((x) => x.def.id)).toEqual(['F04', 'T01']);
    expect(levelUpAlsoBadges(sb, 1).map((x) => x.def.id)).toEqual(['F04']);
    expect(levelUpAlsoBadges(sb, 2)).toEqual([]);
  });
  it('the rest go to "+N badges on the shelf", never a negative or a zero line', () => {
    expect(shelfRest(sb, 3)).toBe(2);
    expect(shelfRest(sb, 1)).toBe(4);
    expect(shelfRest({ badge: b('F04', 'F'), also: [], more: 0 }, 1)).toBe(0);
  });
});
