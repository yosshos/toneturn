// 0.179 spec gap 4 (SPEC-BADGES §6.1, §6.2, §6.4): the badge moment shows when it is earned — at the session end (sharing
// the level-up card there), after a lesson's result, or on a non-practice screen after a save — never mid-run.
// Principle sweep: every route of the app is classified; no practice route ever hosts the card mid-run.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BADGE_CALM_ROUTES, badgeCardShows, badgeHostAt, levelUpAlsoBadges, pickCard, queueAfter, queueLive, queueWithout, QUEUE_CAP, shelfRest, type BadgeQueueEntry, type SessionBadges } from '../src/engine/badgeMoment';
import { badgeQueue, clearBadgeDeviceState, clearBadgeQueues, setBadgeQueue } from '../src/storage/badgeEvidence';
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
    const se = readFileSync('src/ui/session/WorkoutDebrief.tsx', 'utf8');
    expect(se).toContain('shelfLine(restBadges, lang)');
    expect(se).toContain('<BadgeCard badge={badges.badge}');
    expect(se).toContain('alsoBadges={luBadges.map');
  });

  it('remount: once shown, the host clears the moment, so a new workout debrief mount gets no card (review fix)', () => {
    const se = readFileSync('src/ui/session/WorkoutDebrief.tsx', 'utf8');
    // the host clears its state when the screen reports the moment shown
    expect(app).toContain('onBadgesShown: () => {');
    expect(app).toMatch(/onBadgesShown: \(\) => \{[\s\S]{0,400}?setSessionBadges\(null\);/);
    // the screen reports it when the card is dismissed or the level-up carrying the badges closes
    expect(se).toContain('const badgesOver = !!badges && (cardDone || (led && moments === 0));');
    expect(se).toContain('if (badgesOver) onBadgesShown?.();');
    // the screen keeps its own copy (shelf line stays on this mount); a remount starts from the host's (cleared) prop
    expect(se).toContain('useState<SessionBadges | null>(badgesIn ?? null)');
    // §12.6: a queued moment waits behind a level-up
    expect(se).toContain('const badges = kept && !(kept.queued && (moments > 0 || led)) ? kept : null;');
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

// SPEC-BADGES §12.6 (D21): one card per session, and the leftovers wait in a device-local queue
describe('the card queue', () => {
  const NOW = new Date('2026-12-20T12:00:00Z');
  const e = (id: string, family: string, o: Partial<EarnedBadge> = {}): EarnedBadge => ({ ...b(id, family), ev: `item:${id}@x`, ...o });
  const entry = (key: string, queuedAt: string): BadgeQueueEntry => ({ key, evidence: `item:${key}@x`, at: '2026-12-01T10:00:00Z', queuedAt });

  it('one card per session: the card and its Also line show, the rest queue (cap 3, lowest priority leaves)', () => {
    const cands = [e('F04', 'F'), e('T01', 'T'), e('D01', 'D'), e('C01', 'C'), e('P01', 'P'), e('S01', 'S')];
    const pick = pickCard(cands, [])!;
    expect(pick.from).toBe('own');
    expect(pick.badge.def.id).toBe('F04');
    const q = queueAfter([], { cands, shown: [pick.badge, ...pick.also] }, NOW);
    expect(q.length).toBe(QUEUE_CAP);
    expect(q.map((x) => x.key)).toEqual(['C01', 'P01', 'S01']);
    expect(q.every((x) => x.queuedAt === NOW.toISOString())).toBe(true);
  });
  it('entries expire 14 days after they were queued, silently', () => {
    const q = [entry('C01', '2026-12-06T11:59:59Z'), entry('P01', '2026-12-06T12:00:01Z'), entry('S01', '2026-12-19T00:00:00Z')];
    expect(queueLive(q, NOW).map((x) => x.key)).toEqual(['P01', 'S01']);
    expect(queueAfter(q, { cands: [], shown: [], earned: [e('P01', 'P'), e('S01', 'S')] }, NOW).map((x) => x.key)).toEqual(['P01', 'S01']);
  });
  it('a session with its own candidate never shows the queue', () => {
    const own = [e('T01', 'T')];
    const queued = [e('F04', 'F')];
    const p = pickCard(own, queued)!;
    expect(p.from).toBe('own');
    expect(p.badge.def.id).toBe('T01');
    expect(p.also).toEqual([]);
  });
  it('with no candidate of its own, the queue cards its highest priority and its Also line takes the next two from the queue', () => {
    const queued = [e('P01', 'P'), e('C01', 'C', { at: '2026-12-02T10:00:00Z' }), e('D01', 'D'), e('S01', 'S')];
    const p = pickCard([], queued)!;
    expect(p.from).toBe('queue');
    expect([p.badge, ...p.also].map((x) => x.def.id)).toEqual(['D01', 'C01', 'P01']);
    // the queued card keeps its true date, never "today"
    expect(p.also[0].at).toBe('2026-12-02T10:00:00Z');
    expect(queueWithout([entry('D01', NOW.toISOString()), entry('S01', NOW.toISOString())], ['D01']).map((x) => x.key)).toEqual(['S01']);
  });
  it('a second badge of an event already shown never queues (D22: one evidence id, one moment)', () => {
    const card = e('F22', 'F', { key: 'F22:swing', ev: 'item:k@1' });
    const twin = e('D11', 'D', { key: 'D11#1', ev: 'item:k@1' });
    const other = e('T01', 'T', { ev: 'item:t@2' });
    const q = queueAfter([], { cands: [card, twin, other], shown: [card] }, NOW);
    expect(q.map((x) => x.key)).toEqual(['T01']);
  });
  it('the store: keyed by user, emptied by sign-out (clearBadgeQueues) and the fresh start', () => {
    setBadgeQueue('u1', [entry('T01', NOW.toISOString())]);
    setBadgeQueue('u2', [entry('S01', NOW.toISOString())]);
    expect(badgeQueue('u1').map((x) => x.key)).toEqual(['T01']);
    expect(badgeQueue('u2').map((x) => x.key)).toEqual(['S01']);
    clearBadgeQueues();
    expect(badgeQueue('u1')).toEqual([]);
    setBadgeQueue('u1', [entry('T01', NOW.toISOString())]);
    clearBadgeDeviceState();
    expect(badgeQueue('u1')).toEqual([]);
    const cloud = readFileSync('src/cloud/cloud.ts', 'utf8');
    expect(cloud).toMatch(/signOut\(\{ scope: SIGN_OUT_SCOPE \}\);\s+\/\/[^\n]*\n\s+clearBadgeQueues\(\);/);
  });
  it('the host: cleanView empties the queue; only local candidates (never a sync merge) reach the card decision', () => {
    expect(app).toMatch(/if \(settings\.cleanView\) \{\s+if \(badgeQueue\(user\?\.id\)\.length\) setBadgeQueue\(user\?\.id, \[\]\);/);
    // candidates are the evidence-matched keys of a local evaluation only (§2.2): the queue is fed from them alone
    expect(app).toContain("if (origin !== 'local' || !newly.length) return;");
    expect(app).toContain('queueAfter(queue, { cands: earned, shown, earned: ev.earned }, now)');
  });
});
