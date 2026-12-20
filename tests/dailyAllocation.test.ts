// docs/BUILD-DA-SLICE-1.md: the new daily workout's allocation math (DA v16.5 §3–§5), the session order, the game-block
// rule, the coverage-first picker and the run's flow over the plan's blocks.
import { describe, expect, it } from 'vitest';
import { weekStartOf } from '../src/engine/streak';
import {
  allocate,
  axesOf,
  belowMinimum,
  doseQuota,
  dosesOwed,
  gameBlockMinutes,
  labelOf,
  areaGapShares,
  noteCover,
  paceOf,
  pickCells,
  presetPace,
  projectWeek,
  sessionOrder,
  streakTargetOf,
  sessionCover,
  type AllocAxis,
  type CandCell,
} from '../src/engine/dailyAllocation';
import { addSession, nextBlock, startRun, total, type Block } from '../src/engine/workout2';

const pianoAxes = (cov: Partial<Record<string, boolean>> = {}): AllocAxis[] =>
  axesOf('keys', ['jazz'])
    .filter((a) => !a.dose)
    .map((a) => ({ id: a.id, share: a.share, floor: a.floor, coverable: cov[a.id] ?? true, gap: 0 }));
const base = { weeklyCount: 7, sessionsLeft: 7, reviewsDue: 0, concept: false, doses: { time: false, touch: false, reserved: false } };

describe('paces, presets and the dose quota (DA §3.1, §5.1, §5.4, §8)', () => {
  it('presets by course (one row per course, SPEC-WORKOUT-SUBAREA §8); a Custom plan equal to a preset is the preset', () => {
    expect(presetPace('keys', 'daily')).toEqual({ label: 'daily', sessions: 7, minutes: 30 });
    expect(presetPace('keys', '3x')).toEqual({ label: '3x', sessions: 5, minutes: 20 });
    expect(presetPace('keys', '1x')).toEqual({ label: '1x', sessions: 3, minutes: 15 });
    expect(presetPace('guitar', '1x')).toEqual({ label: '1x', sessions: 3, minutes: 15 });
    expect(presetPace('bass', 'daily').minutes).toBe(25);
    expect(presetPace('ear', '1x')).toEqual({ label: '1x', sessions: 3, minutes: 15 });
    expect(labelOf('keys', 5, 20)).toBe('3x');
    expect(labelOf('keys', 5, 25)).toBe('custom');
  });
  it('an absent pace migrates to the daily preset (not "5 days"); the day length follows the learner', () => {
    expect(paceOf(undefined, 'keys')).toEqual({ label: 'daily', sessions: 7, minutes: 30 });
    expect(paceOf(undefined, 'keys', { dailyMinutes: 45 })).toEqual({ label: 'custom', sessions: 7, minutes: 45 });
    expect(paceOf({ keys: { label: '3x', sessions: 5, minutes: 20 } }, 'keys', { dailyMinutes: 20, practiceDays: 5 }).label).toBe('3x');
  });
  it('doseQuota: daily 2 + 2, 3× 1 + 1, 1× alternating weekly; guitar Time only; bass none', () => {
    expect(doseQuota('keys', 7, 30)).toEqual({ cls: 'daily', time: 2, touch: 2 });
    expect(doseQuota('keys', 5, 20)).toEqual({ cls: '3x', time: 1, touch: 1 });
    expect(doseQuota('keys', 3, 15, 0)).toEqual({ cls: '1x', time: 1, touch: 0 });
    expect(doseQuota('keys', 3, 15, 1)).toEqual({ cls: '1x', time: 0, touch: 1 });
    expect(doseQuota('keys', 7, 15).cls).toBe('1x');
    expect(doseQuota('guitar', 3, 12, 1)).toEqual({ cls: '1x', time: 1, touch: 0 });
    expect(doseQuota('bass', 7, 25)).toEqual({ cls: 'daily', time: 0, touch: 0 });
  });
  it('belowMinimum on the named cells (DA-MIN-1): piano 4 × 30 and 7 × 15 below, 6 × 20 not; bass 3 × 25 not', () => {
    expect(belowMinimum('keys', { sessions: 4, minutes: 30 })).toBe(true);
    expect(belowMinimum('keys', { sessions: 6, minutes: 20 })).toBe(false);
    expect(belowMinimum('keys', { sessions: 7, minutes: 15 })).toBe(true);
    expect(belowMinimum('bass', { sessions: 3, minutes: 25 })).toBe(false);
    expect(belowMinimum('keys', presetPace('keys', '1x'))).toBe(true);
    expect(belowMinimum('keys', presetPace('keys', '3x'))).toBe(false);
    expect(projectWeek('keys', 7, 30)).toBe(7);
  });
  it('the streak target follows the pace (daily = every day)', () => {
    expect(streakTargetOf(presetPace('keys', 'daily'))).toBeUndefined();
    expect(streakTargetOf(presetPace('keys', '3x'))).toBe(5);
    expect(streakTargetOf(presetPace('keys', '1x'))).toBe(3);
  });
  it('shares per track: the piano splits its tracks equally (SPEC-TRACKS §3, T3); a course without a track table is one track', () => {
    // piano, two tracks: each area is the mean of the two columns (was 70 % main + 30 % also)
    const both = axesOf('keys', ['jazz', 'classical']);
    // SPEC-ETUDES §2.4: classical Technique 22 → 19; owner 2026-12-19: Études is Repertoire's sub-area, so its 10 folds
    // into Repertoire (classical 18 + 10 = 28) and there is no Études share
    // owner 2026-12-20: and the jazz column has a Repertoire share too (15: a jazz-only learner's standards block)
    expect(both.find((a) => a.id === 'repertoire')!.share).toBeCloseTo(0.5 * 28 + 0.5 * 15);
    expect(both.find((a) => a.id === 'technique')!.share).toBeCloseTo(0.5 * 16 + 0.5 * 19);
    expect(both.find((a) => a.id === 'etudes')).toBeUndefined();
    expect(axesOf('keys', ['classical', 'jazz'])).toEqual(both);
    // SPEC-WORKOUT-SUBAREA §9.2: guitar has no track table — it plans ONE preset row (the first one passed, else its
    // default row): no 70 / 30 blend; the classical row has Repertoire, the jazz and pop rows Improvisation
    const g = axesOf('guitar');
    expect(g.length).toBeGreaterThan(3);
    expect(axesOf('guitar', ['jazz'])).toEqual(g);
    expect(axesOf('guitar', ['jazz', 'classical'])).toEqual(g);
    expect(axesOf('guitar', ['classical']).map((a) => a.id)).toContain('repertoire');
    expect(axesOf('guitar', ['classical']).map((a) => a.id)).not.toContain('improv');
    expect(axesOf('guitar', ['pop']).find((a) => a.id === 'comping')!.share).toBe(22);
    // O sub-areas only in their own track (§2.1): a classical-only pianist has no Comping or Improvisation share
    expect(axesOf('keys', ['classical']).map((a) => a.id)).not.toContain('comping');
    expect(axesOf('keys', ['classical']).map((a) => a.id)).not.toContain('improv');
  });
});

describe('allocate (DA §3.1–§3.5)', () => {
  it('daily 30 on piano jazz: every coverable area gets at least its floor, the minutes sum to T', () => {
    const a = allocate({ ...base, T: 30, axes: pianoAxes() });
    expect(a.waiting).toEqual([]);
    const sum = a.segments.reduce((n, s) => n + s.minutes, 0) + a.review + a.concept + a.doses.time + a.doses.touch + (a.warm?.minutes ?? 0);
    expect(sum).toBe(30);
    for (const ax of pianoAxes()) {
      const seg = a.segments.find((s) => s.axis === ax.id)?.minutes ?? 0;
      expect(seg + (a.warm?.axis === ax.id ? a.warm.minutes : 0), ax.id).toBeGreaterThanOrEqual(ax.floor);
    }
  });
  it('every T from 5 to 120 sums exactly, with or without reviews, concept and doses', () => {
    for (let T = 5; T <= 120; T += 5)
      for (const reviewsDue of [0, 3, 9])
        for (const concept of [false, true])
          for (const reserved of [false, true]) {
            const a = allocate({ ...base, T, reviewsDue, concept, doses: { time: true, touch: true, reserved }, axes: pianoAxes(), warmRotation: ['harmony', 'comping'] });
            const sum = a.segments.reduce((n, s) => n + s.minutes, 0) + a.review + a.concept + a.doses.time + a.doses.touch + (a.warm?.minutes ?? 0);
            expect(sum, `T ${T} due ${reviewsDue} concept ${concept} reserved ${reserved}`).toBe(T);
            expect(a.segments.every((s) => s.minutes >= 1)).toBe(true);
          }
  });
  it('F order: the concept line first, then the daily-class doses; the level-gap minutes go to the lagging area', () => {
    const lag = pianoAxes().map((x) => (x.id === 'byear' ? { ...x, gap: 0.2 } : x));
    const a = allocate({ ...base, T: 45, concept: true, doses: { time: true, touch: true, reserved: false }, axes: lag });
    expect(a.concept).toBe(2);
    expect(a.doses).toEqual({ time: 4, touch: 3 });
    const by = a.segments.find((s) => s.axis === 'byear')!.minutes;
    expect(by).toBeGreaterThan(a.segments.find((s) => s.axis === 'reading')!.minutes + 2);
  });
  it('a short session rotates: the areas owed this week come first, the rest wait (never an uncoverable area)', () => {
    const axes = pianoAxes({ reading: false }).map((x) => ({ ...x, weekDone: x.id === 'technique' || x.id === 'harmony' ? 3 : 0 }));
    const a = allocate({ ...base, T: 10, weeklyCount: 3, sessionsLeft: 4, axes });
    const planned = a.segments.map((s) => s.axis);
    expect(planned).not.toContain('reading');
    expect(planned).not.toContain('technique');
    expect(a.waiting.length).toBeGreaterThan(0);
    expect(a.waiting).not.toContain('reading');
  });
  it('the warm-up is carved from the rotation area (harmony) only from 20 minutes', () => {
    expect(allocate({ ...base, T: 15, axes: pianoAxes(), warmRotation: ['harmony'] }).warm).toBeNull();
    const a = allocate({ ...base, T: 30, axes: pianoAxes(), warmRotation: ['harmony'] });
    expect(a.warm?.axis).toBe('harmony');
    expect(a.warm!.minutes).toBeGreaterThanOrEqual(2);
  });
  it('the level-gap term (owner 2026-12-17 late): 0 until an area has a level, 0 on an even profile, GAP_PER_LEVEL a level below the others', () => {
    const ax = [{ id: 'a', share: 1 }, { id: 'b', share: 1 }, { id: 'c', share: 1 }, { id: 'd', share: 1 }];
    const g = areaGapShares(ax, { a: 4, b: 4, c: 2, d: null });
    expect(g.a).toBe(0);
    expect(g.d).toBe(0);
    expect(g.c).toBeCloseTo(0.2);
    expect(Object.values(areaGapShares(ax, { a: 3, b: 3, c: 3, d: 3 })).every((x) => x === 0)).toBe(true);
  });
  it('an even profile adds nothing; a lagging area gains, and the level-gap minutes stay within a third of the session', () => {
    const even = allocate({ ...base, T: 60, axes: pianoAxes() });
    const shares = Object.fromEntries(pianoAxes().map((x) => [x.id, x.id === 'reading' ? 0.3333 : 0]));
    const gapped = allocate({ ...base, T: 60, axes: pianoAxes().map((x) => ({ ...x, gap: shares[x.id] })) });
    const r = (a: typeof even) => a.segments.find((s) => s.axis === 'reading')?.minutes ?? 0;
    expect(r(gapped)).toBeGreaterThan(r(even));
    expect(r(gapped) - r(even)).toBeLessThanOrEqual(Math.floor(60 / 3));
  });
});

describe('the session order (DA §4.2 rule 3)', () => {
  const a = allocate({ ...base, T: 45, reviewsDue: 4, concept: true, doses: { time: true, touch: true, reserved: false }, axes: pianoAxes(), warmRotation: ['harmony'] });
  it('warm-up → review → doses → concept → main host → side host', () => {
    const o = sessionOrder(a, { side: ['improv'] });
    const kinds = o.map((l) => l.kind);
    expect(kinds.slice(0, 6)).toEqual(['warm', 'review', 'dose-time', 'dose-touch', 'concept', 'segment']);
    expect(o[5].axis).toBe('harmony'); // the warm-up's area continues first
    expect(o[o.length - 1].axis).toBe('improv');
    expect(o.reduce((n, l) => n + l.minutes, 0)).toBe(45);
  });
  it('the side host goes ahead of the main host when its area is the day\'s most owed', () => {
    const o = sessionOrder(a, { side: ['improv'], gap: { improv: 0.1 } });
    const segs = o.filter((l) => l.kind === 'segment');
    expect(segs[0].axis).toBe('improv');
  });
});

describe('the game-block rule (DA §4.2 rule 8)', () => {
  it('never on instruments; Ear / Voice from 30 min with a segment of ≥ 5 / ≥ 6, at most one a day', () => {
    expect(gameBlockMinutes('keys', 60, 20)).toBe(0);
    expect(gameBlockMinutes('ear', 25, 10)).toBe(0);
    expect(gameBlockMinutes('ear', 30, 4)).toBe(0);
    expect(gameBlockMinutes('ear', 30, 5)).toBe(3);
    expect(gameBlockMinutes('voice', 30, 5)).toBe(0);
    expect(gameBlockMinutes('voice', 30, 6)).toBe(3);
    expect(gameBlockMinutes('ear', 30, 8, true)).toBe(0);
  });
});

describe('the block picks are the one engine picks (select.ts pickBudget; only cells the offer gate allowed)', () => {
  const cell = (o: Partial<CandCell>): CandCell => ({ key: `${o.group ?? 'major'}:${o.root ?? 0}:${o.rung}`, axis: 'harmony', rung: 'r', root: 0, group: 'major', i: 0, offered: true, s: 0, share: 0, last: '', minutes: 2, ...o });
  it('never a cell the gate refused; a new exercise first (need), its week-key cell first; one new cell while others are left', () => {
    const cs = [
      cell({ rung: 'a', root: 0, s: 1, share: 0.5, i: 0, last: '2026-11-20T10:00:00Z' }),
      cell({ rung: 'a', root: 7, s: 1, share: 0.4, i: 0, last: '2026-11-20T10:00:00Z' }),
      cell({ rung: 'b', root: 0, s: 0, i: 1 }),
      cell({ rung: 'b', root: 5, s: 0, i: 1 }),
      cell({ rung: 'x', root: 0, s: 0, i: 2, offered: false }),
      cell({ rung: 't', root: 0, axis: 'technique' }),
    ];
    const ks = pickCells(cs, 'harmony', 6, { weekRoot: 5, weekGroup: 'major', day: '2026-11-30' });
    expect(ks).not.toContain('major:0:x');
    expect(ks).not.toContain('major:0:t');
    expect(ks[0]).toBe('major:5:b'); // b was played in no key (the most need); its week-key cell first
    expect(ks[1]).toBe('major:7:a'); // then a, its weakest key (one cell per exercise a round)
    expect(ks).toEqual(['major:5:b', 'major:7:a', 'major:0:a']); // b's second new key waits: one new cell while others are left
  });
  it('closed cells only when due today', () => {
    const cs = [cell({ rung: 'c', s: 2, due: '2026-12-05T00:00:00Z' }), cell({ rung: 'd', s: 2, due: '2026-11-29T00:00:00Z' })];
    expect(pickCells(cs, 'harmony', 10, { day: '2026-11-30' })).toEqual(['major:0:d']);
  });
});

describe('the coverage record (SPEC-WORKOUT-SUBAREA §4.3: sessions, not days)', () => {
  it('counts this week\'s sessions before this one, sessions since, the sessions left and owed doses', () => {
    let log = noteCover({}, 'keys', '2026-11-30', ['technique']); // an older day entry: one session
    log = noteCover(log, 'keys', '2026-12-01T08:00', ['technique', 'harmony', 'dose-time']);
    log = noteCover(log, 'keys', '2026-12-01T09:10', ['technique']); // under 2 h later: the same session
    log = noteCover(log, 'keys', '2026-12-01T19:00', ['reading']); // a second session that day
    expect(Object.keys(log.keys!)).toHaveLength(3);
    expect(weekStartOf('2026-12-03')).toBe('2026-11-30');
    const wc = sessionCover(log, 'keys', '2026-12-03', 3);
    expect(wc.done).toEqual({ technique: 2, harmony: 1, 'dose-time': 1, reading: 1 });
    expect(wc.since).toEqual({ technique: 2, harmony: 2, 'dose-time': 2, reading: 1 });
    // 3 sessions a week, 3 done: this one is the last (≥ 1)
    expect(wc.left).toBe(1);
    // a new learner on a Thursday: 5 sessions a week, 4 calendar days left
    expect(sessionCover({}, 'keys', '2026-12-03', 5).left).toBe(4);
    // last week's sessions are not this week's visits, but they still say when an area was last practised
    expect(sessionCover(log, 'keys', '2026-12-08', 3).done).toEqual({});
    expect(sessionCover(log, 'keys', '2026-12-08', 3).since.reading).toBe(1);
    expect(dosesOwed(log, 'keys', '2026-12-03', { cls: '3x', time: 1, touch: 1 })).toEqual({ time: false, touch: true });
  });
});

describe('the run over a new-workout plan (session flow state)', () => {
  const blocks: Block[] = [
    { id: 'da-warm', target: { kind: 'rubato', cells: ['major:0:k-sharm-7'] }, minutes: 3 },
    { id: 'da-review', target: { kind: 'warmup' }, minutes: 2 },
    { id: 'da-concept', target: { kind: 'path', gated: true }, minutes: 2 },
    { id: 'da-harmony', target: { kind: 'rung', rung: 'k-sharm-7', group: 'major', axis: 'harmony', cells: ['major:0:k-sharm-7'] }, minutes: 4 },
    { id: 'da-improv', target: { kind: 'improv', mode: 'improv' }, minutes: 4 },
  ];
  it('blocks advance in order when their time is used, each with its between-blocks summary, then the run ends', () => {
    let r = startRun('2026-11-30', blocks, { id: 's1', course: 'keys', focus: 'plan' });
    expect(r.planned).toBe(total(blocks));
    for (let i = 0; i < blocks.length; i++) {
      expect(r.at).toBe(i);
      r = addSession(r, blocks[i].minutes * 60000, blocks[i].minutes, blocks[i].minutes);
      expect(r.between).toBe(blocks[i].id);
      const { between: _b, ...rest } = r;
      r = rest;
    }
    expect(r.finished).toBe(true);
  });
  it('a skipped block (nothing left to offer) hands over to the next one', () => {
    const r = nextBlock(startRun('2026-11-30', blocks));
    expect(r.at).toBe(1);
    expect(r.finished).toBeFalsy();
  });
});
