// SPEC-XP v0.2: the one take formula, sets and runs, the repeat rule, the rate ceiling, the bonus table, the league
// thresholds and the switch. Values come from the spec's worked cases; the constants are referenced, never retyped.
import { describe, expect, it } from 'vitest';
import {
  ACC_GATE,
  answerSets,
  BONUS,
  bonusLine,
  bumpRepeat,
  D_OF_BAND,
  eloBand,
  emptyBonusBook,
  formulaXp,
  isRealPlaying,
  isSwitchMoment,
  LEAGUE_MIN_XP_V2,
  levelUpOffer,
  MAX_TAKE_XP,
  mergeBonusBooks,
  mergeRepeat,
  MIN_GRADED,
  MIN_PLAY_S,
  payXpBonuses,
  R_OF_RESULT,
  RATE_CAP,
  repeatKey,
  repeatOf,
  resultOf,
  resultOfStars,
  runXp,
  sessionOffer,
  setXp,
  slowCapMs,
  stayOffer,
  T_MAX,
  T_MIN,
  takeXp,
  untimedCapMs,
  weekGoalOffer,
  XP_FLOOR,
  XP_V2_FROM,
  xpScaleTag,
  xpTakeLine,
  xpV2Live,
  xpWhy,
  type Answer,
  type XpTake,
} from '../src/engine/xp';
import { leagueMove, leagueZone, minXpOf, tierOf } from '../src/engine/league';

const take = (o: Partial<XpTake> = {}): XpTake => ({ playMs: 30_000, verdict: 'clean', acc: 1, graded: 16, ended: true, band: 'work', nth: 1, ...o });

describe('SPEC-XP §1: the take formula', () => {
  it('§1.7 worked values (work, clean, T_MIN 0.5)', () => {
    expect(takeXp(take({ playMs: 7_000 })).xp).toBe(6);
    expect(takeXp(take({ playMs: 20_000 })).xp).toBe(8);
    expect(takeXp(take({ playMs: 30_000 })).xp).toBe(11);
    expect(takeXp(take({ playMs: 60_000 })).xp).toBe(23);
    expect(takeXp(take({ playMs: 120_000 })).xp).toBe(45);
    expect(takeXp(take({ playMs: 180_000 })).xp).toBe(45); // the ceiling of 4: 3 minutes earn like 2
    expect(takeXp(take({ playMs: 120_000, band: 'stretch' })).xp).toBe(MAX_TAKE_XP);
    expect(MAX_TAKE_XP).toBe(60);
  });
  it('T is clamped between T_MIN and T_MAX', () => {
    expect(takeXp(take({ playMs: 3_000 })).T).toBe(T_MIN);
    expect(takeXp(take({ playMs: 600_000 })).T).toBe(T_MAX);
  });
  it('D and R follow the band and the verdict', () => {
    const at = (band: XpTake['band'], verdict: string) => takeXp(take({ band, verdict }));
    expect(at('comfort', 'clean').D).toBe(D_OF_BAND.comfort);
    expect(at('stretch', 'clean').D).toBe(D_OF_BAND.stretch);
    expect(at('work', 'almost').R).toBe(R_OF_RESULT.almost);
    expect(at('work', 'not').R).toBe(R_OF_RESULT.not);
    expect(resultOf('near')).toBe('clean');
    expect([0, 1, 2, 3].map(resultOfStars)).toEqual(['not', 'not', 'almost', 'clean']);
  });
  it('an aid takes one result step off (clean → almost)', () => {
    expect(takeXp(take({ aid: true })).R).toBe(R_OF_RESULT.almost);
    expect(takeXp(take({ aid: true, verdict: 'almost' })).R).toBe(R_OF_RESULT.not);
  });
  it('never below the floor after real playing; never 0 on the line', () => {
    const r = takeXp(take({ playMs: 4_000, band: 'comfort', verdict: 'not' }));
    expect(r.real).toBe(true);
    expect(r.xp).toBe(XP_FLOOR);
    expect(xpTakeLine(r)?.en).toBe(`+${XP_FLOOR} XP · Comfort zone`);
  });
  it('§1.1 real playing: graded, ended, ≥ 4 notes, not trivial, ≥ 3 s', () => {
    expect(isRealPlaying(take())).toBe(true);
    for (const bad of [{ verdict: null }, { ended: false }, { graded: MIN_GRADED - 1 }, { trivial: true }, { playMs: MIN_PLAY_S * 1000 - 1 }]) {
      const r = takeXp(take(bad));
      expect(r.real).toBe(false);
      expect(r.xp).toBe(0);
      expect(xpTakeLine(r)).toBeNull(); // no XP part on the line: never "0 XP"
      expect(xpWhy(r)).toEqual([]);
    }
  });
  it('§1.1 accuracy gate: under half right earns the floor, T and D not applied (F2)', () => {
    const r = takeXp(take({ playMs: 120_000, band: 'stretch', acc: ACC_GATE - 0.01, verdict: 'not' }));
    expect(r.gated).toBe(true);
    expect(r.xp).toBe(XP_FLOOR);
    expect(xpWhy(r)[0].en).toMatch(/Under half/);
  });
  it('§1.2 the slow-tempo and untimed caps limit the creditable seconds (F4)', () => {
    // 16 beats at a working tempo of 120: the cap is the length at ♩60 = 16 s
    const cap = slowCapMs(16, 120)!;
    expect(cap).toBe(16_000);
    const crawl = takeXp(take({ playMs: 90_000, capMs: cap }));
    expect(crawl.seconds).toBe(16);
    expect(untimedCapMs(10)).toBe(15_000);
  });
  it('§1.5 the repeat rule: 1–6 full, 7–15 half, 16+ the floor (never 0)', () => {
    expect([1, 6, 7, 15, 16, 40].map(repeatOf)).toEqual(['full', 'full', 'half', 'half', 'floor', 'floor']);
    const long = (nth: number) => takeXp(take({ playMs: 120_000, nth })).xp;
    expect(long(6)).toBe(45);
    expect(long(7)).toBe(Math.round(45 / 2));
    expect(long(16)).toBe(XP_FLOOR);
  });
  it('§1.9 the rate ceiling: 45 a minute; the floor yields to it', () => {
    // a 3.5 s stretch passage with a 4 s gap: the ceiling is 5.6, the take earns 5 instead of 8
    const r = takeXp(take({ playMs: 3_500, band: 'stretch', wallMs: 7_500 }));
    expect(r.rateCut).toBe(true);
    expect(r.xp).toBe(5);
    expect(takeXp(take({ playMs: 3_500, band: 'stretch' })).xp).toBe(8);
    const s = takeXp(take({ playMs: 20_000, band: 'stretch', wallMs: 7_500 }));
    expect(s.rateCut).toBe(true);
    expect(s.xp).toBe(Math.floor(RATE_CAP * 7.5));
    // the owner's 7 s take with an 8 s gap is never cut
    expect(takeXp(take({ playMs: 7_000, band: 'stretch', wallMs: 15_000 })).rateCut).toBe(false);
    // hands-free loops of 3 s takes: at most 45 XP a wall minute
    let sum = 0;
    for (let i = 0; i < 20; i++) sum += takeXp(take({ playMs: 3_000, band: 'stretch', wallMs: 3_000, nth: 1 })).xp;
    expect(sum).toBeLessThanOrEqual(RATE_CAP * 60);
  });
  it('formulaXp never exceeds MAX_TAKE_XP', () => {
    expect(formulaXp(10, 2, 1.5, 'full').xp).toBe(MAX_TAKE_XP);
  });
});

describe('SPEC-XP §2: questions as sets of 5, games as runs', () => {
  const ans = (right: boolean, ms = 4_500, expected = 0.8): Answer => ({ right, firstTry: right, ms, expected });
  it('§2.1 example: 10 answers in 45 s, work, all clean → 2 sets of 8', () => {
    const all = Array.from({ length: 10 }, () => ans(true));
    const sets = answerSets(all);
    expect(sets).toHaveLength(2);
    expect(sets.map((s, i) => setXp(s, i + 1).xp)).toEqual([8, 8]);
  });
  it('a last partial set counts from 3 answers; a skipped answer voids the set', () => {
    expect(answerSets(Array.from({ length: 7 }, () => ans(true)))).toHaveLength(1);
    expect(answerSets(Array.from({ length: 8 }, () => ans(true)))).toHaveLength(2);
    expect(setXp([ans(true), ans(true), { ...ans(true), skipped: true }], 1).real).toBe(false);
  });
  it('set results: ≥ 90 % first try clean, ≥ 70 % right almost', () => {
    expect(setXp([ans(true), ans(true), ans(true), ans(true), ans(true)], 1).result).toBe('clean');
    expect(setXp([ans(true), ans(true), ans(true), ans(true), ans(false)], 1).result).toBe('almost');
    expect(setXp([ans(true), ans(true), ans(false), ans(false), ans(false)], 1).result).toBe('not');
  });
  it('F6: tapping through easy questions pays the floor per set, far under an honest minute', () => {
    const easy = Array.from({ length: 5 }, () => ans(true, 2_000, 0.99));
    const r = setXp(easy, 1);
    expect(r.band).toBe('comfort');
    // 5 answers in 10 s + 2 s between: about 12 s a set → 5 sets a minute
    expect(r.xp * 5).toBeLessThan(30);
  });
  it('Elo band thresholds', () => {
    expect([0.99, 0.95, 0.8, 0.59, null].map(eloBand)).toEqual(['comfort', 'comfort', 'work', 'stretch', 'work']);
  });
  it('§2.2 a game run: cleared clean, ≥ 70 % almost, time-based', () => {
    expect(runXp({ activeMs: 60_000, cleared: true, share: 1, expected: 0.8, ended: true, nth: 1 }).xp).toBe(23);
    expect(runXp({ activeMs: 60_000, cleared: false, share: 0.75, expected: 0.8, ended: true, nth: 1 }).result).toBe('almost');
    expect(runXp({ activeMs: 60_000, cleared: false, share: 0.75, expected: 0.8, ended: false, nth: 1 }).real).toBe(false);
  });
});

describe('SPEC-XP §8: anti-farming', () => {
  const perMinute = (playS: number, gapS: number, x: Partial<XpTake>, n = 30) => {
    let xp = 0;
    let wall = 0;
    for (let i = 1; i <= n; i++) {
      xp += takeXp(take({ playMs: playS * 1000, nth: i, wallMs: (playS + gapS) * 1000, ...x })).xp;
      wall += playS + gapS;
    }
    return (xp / wall) * 60;
  };
  it('F1: repeating a closed 10 s item (comfort, clean) pays about the floor rate', () => {
    expect(perMinute(10, 8, { band: 'comfort' })).toBeLessThanOrEqual(20);
  });
  it('F2: long sloppy stretch takes pay the floor per take', () => {
    expect(perMinute(120, 8, { band: 'stretch', acc: 0.3, verdict: 'not' }, 5)).toBeLessThan(3);
  });
  it('F3: no loop beats the rate ceiling', () => {
    expect(perMinute(3, 0, { band: 'stretch' })).toBeLessThanOrEqual(RATE_CAP * 60);
  });
  it('F9 / F10: trivial material and an idle screen pay nothing', () => {
    expect(takeXp(take({ trivial: true })).xp).toBe(0);
    expect(takeXp(take({ playMs: 0 })).xp).toBe(0);
  });
  it('§1.5 repeat counts merge by the larger count per key (F11)', () => {
    const [a] = bumpRepeat(bumpRepeat(undefined, '2026-12-21', 'i:x')[0], '2026-12-21', 'i:x');
    const [b] = bumpRepeat(undefined, '2026-12-21', 'i:x');
    expect(mergeRepeat(a, b)?.n['i:x']).toBe(2);
    expect(mergeRepeat(b, a)?.n['i:x']).toBe(2);
    expect(bumpRepeat(a, '2026-12-22', 'i:x')[1]).toBe(1);
  });
  it('repeat keys: piece × passage by its first bar, Encore by fingerprint', () => {
    expect(repeatKey({ kind: 'piece', pieceId: 'p', fromBar: 5 })).toBe(repeatKey({ kind: 'piece', pieceId: 'p', fromBar: 5 }));
    expect(repeatKey({ kind: 'piece', pieceId: 'p', fromBar: 5 })).not.toBe(repeatKey({ kind: 'piece', pieceId: 'p', fromBar: 9 }));
    expect(repeatKey({ kind: 'encore', fingerprint: 'f' })).not.toBe(repeatKey({ kind: 'item', itemId: 'f' }));
  });
});

describe('SPEC-XP §3.2: the bonus table', () => {
  const W1 = '2026-12-21';
  const W2 = '2026-12-28';
  it('amounts as approved (Q4)', () => {
    expect([BONUS.keyPassed.xp, BONUS.allKeys.xp, BONUS.groupDone.xp, BONUS.subLevelUp.xp, BONUS.areaLevelUp.xp, BONUS.courseLevelUp.xp]).toEqual([25, 150, 100, 150, 250, 500]);
    expect([BONUS.pieceLearned.xp, BONUS.pieceFull.xp, BONUS.stay3.xp, BONUS.stay7.xp, BONUS.stay14.xp, BONUS.weekGoal.xp]).toEqual([250, 100, 20, 50, 100, 250]);
  });
  it('a permanent key is paid once ever, even after the recent list is pruned', () => {
    let book = emptyBonusBook();
    const o = { kind: 'keyPassed' as const, key: 'drill:a@C' };
    const r1 = payXpBonuses(book, [o, o], W1, W1);
    expect(r1.xp).toBe(BONUS.keyPassed.xp);
    book = { ...r1.book, paid: [] }; // pruned
    expect(payXpBonuses(book, [o], W2, W2).xp).toBe(0);
  });
  it('a weekly limit holds; overflow waits for the next week, never dropped', () => {
    const offers = Array.from({ length: BONUS.subLevelUp.weekly + 2 }, (_, i) => ({ kind: 'subLevelUp' as const, key: `scales:${i + 1}` }));
    const r1 = payXpBonuses(undefined, offers, W1, W1);
    expect(r1.now).toHaveLength(BONUS.subLevelUp.weekly);
    expect(r1.book.queue).toHaveLength(2);
    const r2 = payXpBonuses(r1.book, [], W2, W2);
    expect(r2.now).toHaveLength(2);
    expect(r2.book.queue).toHaveLength(0);
    // and never twice
    expect(payXpBonuses(r2.book, offers, W2, W2).xp).toBe(0);
  });
  it('X8 shares one weekly limit over its three rungs', () => {
    const offers = Array.from({ length: 6 }, (_, i) => stayOffer(`el${i}`, '2026-12-01', i % 2 ? 7 : 3));
    expect(payXpBonuses(undefined, offers, W1, W1).now).toHaveLength(BONUS.stay3.weekly);
    expect(stayOffer('el', '2026-12-01', 4)).toBeNull();
  });
  it('X13: once per course in any 30 days', () => {
    const o = { kind: 'levelTest' as const, key: 'keys' };
    const r1 = payXpBonuses(undefined, [o], W1, '2026-12-21');
    expect(r1.xp).toBe(BONUS.levelTest.xp);
    expect(payXpBonuses(r1.book, [o], W2, '2027-01-10').xp).toBe(0);
    expect(payXpBonuses(r1.book, [o], '2027-01-18', '2027-01-20').xp).toBe(BONUS.levelTest.xp);
  });
  it('X4–X6: a seeded level or a Level 0 rise pays nothing; X5 keeps the levelup: key', () => {
    expect(levelUpOffer('sub', 'scales', 3, true)).toBeNull();
    expect(levelUpOffer('sub', 'scales', 0, false)).toBeNull();
    expect(levelUpOffer('area', 'tech', 2, false)?.key).toBe('levelup:tech:2');
  });
  it('X10 / X11 need a 15-minute plan and a 60-minute week (F14)', () => {
    expect(sessionOffer({ day: W1, course: 'keys', plannedMin: 5, activeMs: 10 * 60_000, finished: true })).toBeNull();
    expect(sessionOffer({ day: W1, course: 'keys', plannedMin: 15, activeMs: 15 * 60_000, finished: true })?.kind).toBe('session');
    expect(weekGoalOffer(W1, { days: 3, daysGoal: 3, minutes: 30, minutesGoal: 30 })).toBeNull();
    expect(weekGoalOffer(W1, { days: 3, daysGoal: 3, minutes: 90, minutesGoal: 60 })?.kind).toBe('weekGoal');
  });
  it('a cascade is allowed: cell + group + three level-ups on one take', () => {
    const r = payXpBonuses(undefined, [{ kind: 'keyPassed', key: 'a' }, { kind: 'groupDone', key: 'g' }, levelUpOffer('sub', 's', 2, false), levelUpOffer('area', 'a', 2, false), levelUpOffer('course', 'keys', 2, false)], W1, W1);
    expect(r.xp).toBe(25 + 100 + 150 + 250 + 500);
  });
  it('two devices: merged books keep every granted key', () => {
    const a = payXpBonuses(undefined, [{ kind: 'keyPassed', key: 'a' }], W1, W1).book;
    const b = payXpBonuses(undefined, [{ kind: 'keyPassed', key: 'b' }], W1, W1).book;
    const m = mergeBonusBooks(a, b);
    expect(payXpBonuses(m, [{ kind: 'keyPassed', key: 'a' }, { kind: 'keyPassed', key: 'b' }], W1, W1).xp).toBe(0);
  });
  it('the bonus row reads "+150 XP · name", the XP in its own isolate', () => {
    expect(bonusLine(150, { he: 'רמה 3', en: 'Level 3' }).en).toBe('+150 XP · Level 3');
    expect(bonusLine(150, { he: 'רמה 3', en: 'Level 3' }).he).toBe('⁦+150 XP⁩ · רמה 3');
  });
});

describe('SPEC-XP §6 and Q6: the switch and the league thresholds', () => {
  it('the switch is OFF in this build', () => {
    expect(XP_V2_FROM).toBeNull();
    expect(xpV2Live(new Date('2030-01-07T00:00:00Z'))).toBe(false);
    expect(xpScaleTag()).toBeNull();
  });
  it('the switch moment must be a Monday 00:00 UTC', () => {
    expect(isSwitchMoment('2027-01-11T00:00:00Z')).toBe(true); // a Monday
    expect(isSwitchMoment('2027-01-11T00:00:01Z')).toBe(false);
    expect(isSwitchMoment('2027-01-12T00:00:00Z')).toBe(false); // a Tuesday
    expect(isSwitchMoment('2027-01-11T00:00:00+02:00')).toBe(false); // Sunday 22:00 UTC
    expect(xpV2Live(new Date('2027-01-10T23:59:59Z'), '2027-01-11T00:00:00Z')).toBe(false);
    expect(xpV2Live(new Date('2027-01-11T00:00:00Z'), '2027-01-11T00:00:00Z')).toBe(true);
    expect(xpV2Live(new Date('2027-02-01T00:00:00Z'), '2027-01-12T00:00:00Z')).toBe(false);
    expect(xpScaleTag(new Date('2027-01-12T00:00:00Z'), '2027-01-11T00:00:00Z')).toBe(2);
  });
  it('league thresholds: old 500 / 900 while off; 2,500 / 5,000 once live', () => {
    expect(minXpOf(5, false)).toBe(tierOf(5).minXp);
    expect(minXpOf(6, false)).toBe(tierOf(6).minXp);
    expect(minXpOf(5, true)).toBe(LEAGUE_MIN_XP_V2[5]);
    expect(minXpOf(6, true)).toBe(LEAGUE_MIN_XP_V2[6]);
    expect([LEAGUE_MIN_XP_V2[5], LEAGUE_MIN_XP_V2[6]]).toEqual([2500, 5000]);
    expect(minXpOf(2, true)).toBe(tierOf(2).minXp);
    expect(leagueMove(5, 1, 30, 1000, false)).toBe(1);
    expect(leagueMove(5, 1, 30, 1000, true)).toBe(0);
    expect(leagueMove(5, 1, 30, 2500, true)).toBe(1);
    expect(leagueZone(1, 30, 6, 4999, true)).toBe('up-needs-xp');
    expect(leagueMove(5, 1, 30, 1000)).toBe(1); // default: the switch is off
  });
});

describe('SPEC-XP §10: the take line', () => {
  it('stretch, work, comfort with ♩, never a factor text', () => {
    expect(xpTakeLine(takeXp(take({ band: 'stretch', playMs: 45_000 })))?.en).toBe('+23 XP · Stretch');
    expect(xpTakeLine(takeXp(take({ band: 'work' })))?.en).toBe('+11 XP · Work');
    const c = xpTakeLine(takeXp(take({ band: 'comfort', playMs: 30_000 })), 96);
    expect(c?.en).toBe('+8 XP · Comfort zone: try ♩96');
    expect(c?.he).toBe('⁦+8 XP⁩ · אזור נוחות: נסו ⁦♩96⁩');
  });
  it('Why?: one word and one value per row, no isolate holds a list', () => {
    const rows = xpWhy(takeXp(take({ band: 'stretch', playMs: 45_000, nth: 8 })));
    expect(rows.map((r) => r.en)).toEqual(['Time 45 s ×1.5', 'Stretch ×2', 'Clean ×1.5', 'Many takes today: half']);
    for (const r of rows) for (const m of r.he.matchAll(/⁦([^⁩]*)⁩/g)) expect(m[1]).not.toMatch(/[,·]/);
  });
});
