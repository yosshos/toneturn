// SPEC-REPERTOIRE-READING P2 (§7.1 rr-one-role, rr-no-zero; §2.5 D3; §2.4; §2.6 the ladder in one rule; Q1): the take
// classifier, the one "learned" rule, and the Repertoire area through the one engine.
import { describe, expect, it } from 'vitest';
import { charClassOf, CREDIT_FULL, CREDIT_LESS, CREDIT_STEP, creditedTier, DELTA, learnedU, mergeRep, REFRESH_R, repStateOf, retentionOf, takeRole, withRep, type TakeFacts } from '../src/engine/piece/repState';
import { dayNumber } from '../src/engine/mastery/tempoEstimate';
import { axisRankStageA, mergePassRecords, mergeRepPasses, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { isCounted } from '../src/engine/progressModel';
import { courseAreas, courseView } from '../src/engine/progressView';
import { etudeExercises } from '../src/engine/repertoireArea';
import { libraryFor, libraryPieceId } from '../src/content/classicalLibrary';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { labelOf } from '../src/content/library/pieceLabels';
import { startedWords, toLevelHint } from '../src/ui/SkillMap';
import { roundKindOf } from '../src/engine/promotion';
import { mergeStoredPiece } from '../src/engine/piece/pieceMerge';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { RepPieceLike } from '../src/engine/repertoireArea';
import type { CourseId } from '../src/engine/courses';
import type { StoredPiece } from '../src/storage/pieceStore';

describe('rr-one-role: every piece take kind has exactly one role; only a fresh probe is first contact', () => {
  const kinds: [string, TakeFacts][] = [
    ['probe after a listen', { pre: 'probe' }],
    ['probe, read it first', { pre: 'probe', fresh: true }],
    ['hands R', { pre: 'hands-R' }],
    ['hands L', { pre: 'hands-L' }],
    ['rubato', { pre: 'rubato' }],
    ['spot free', { pre: 'free' }],
    ['memory', { memory: 'cue', fresh: true }],
    ['ladder / join / review / warm / loop / burst / trouble', {}],
  ];
  for (const [name, t] of kinds) {
    it(name, () => {
      const r = takeRole(t);
      expect(['first-contact', 'prepared', 'memory']).toContain(r);
      expect(r === 'first-contact').toBe(name === 'probe, read it first');
    });
  }
});

const DAY = (d: number, h = 10) => new Date(Date.UTC(2026, 10, 1 + d, h)).toISOString();
const run = (d: number, u: number, o: Partial<RepLog> = {}, h = 10): RepLog => ({ at: DAY(d, h), chunk: 'all', tempo: Math.round(100 * u), acc: 1, clean: true, from: 0, to: 15, u, ...o });
const planOf = (log: RepLog[], extra: Record<string, unknown> = {}) =>
  ({ target: 100, chunks: [{ id: 'all', kind: 'chunk', from: 0, to: 15, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['all'], cursor: 'all', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-11-01', fullRuns: [], done: false, log, ...extra }) as unknown as PlanState;

describe('D3: one "learned" definition (owner 2026-12-13: ONE clean continuous run of the whole piece, at u)', () => {
  const ctx = { level: 2, verified: true, now: DAY(10) };
  it('one clean run learns it at its u; the best single run counts', () => {
    expect(repStateOf(planOf([run(0, 0.7, { cold: false })]), ctx).u).toBeCloseTo(0.7);
    const r = repStateOf(planOf([run(0, 0.8, { cold: true }), run(1, 0.7, { cold: false })]), ctx);
    expect(r.u).toBeCloseTo(0.8);
    expect(r.state).toBe('learned');
  });
  it('no 120 % margin and no cold rule any more; a stop, or a part of the piece only → not learned', () => {
    expect(repStateOf(planOf([run(0, 0.8, { cold: true }), run(0, 0.8, { cold: false }, 15)]), ctx).u).toBeCloseTo(0.8);
    expect(repStateOf(planOf([run(0, 0.8, { cold: false })]), ctx).u).toBeCloseTo(0.8);
    expect(repStateOf(planOf([run(0, 0.8, { cold: true, stops: 1 })]), ctx).u).toBeNull();
    // sections played as separate takes never make the whole piece's run
    expect(repStateOf(planOf([run(0, 1, { to: 7 }), run(0, 1, { from: 8 }, 11)]), ctx).u).toBeNull();
  });
  it('cold is derived from the log for older takes (first take of the day, ≥ 8 h after the last)', () => {
    const r = repStateOf(planOf([run(0, 0.9), run(1, 0.9)]), ctx);
    expect(r.u).toBeCloseTo(0.9);
  });
  it('D11 retired (2026-12-13): one run counts at its own u', () => {
    expect(learnedU([{ day: '2026-11-01', at: DAY(0), u: 0.96, cold: true }])?.u).toBeCloseTo(0.96);
    expect(learnedU([{ day: '2026-11-01', at: DAY(0), u: 0.9, cold: false }, { day: '2026-11-02', at: DAY(1), u: 0.9, cold: true }])?.at).toBe(DAY(0));
  });
  it('§2.5.1 (owner 2026-12-14) one clean bar at every level: the piece verdict\'s 95 %, no 96 / 97 % bands; a take not clean never counts', () => {
    const log = [run(0, 1, { cold: true, acc: 0.965 }), run(1, 1, { cold: true, acc: 0.965 })];
    expect(repStateOf(planOf(log), { level: 3, verified: true }).u).toBe(1);
    expect(repStateOf(planOf(log), { level: 6, verified: true }).u).toBe(1);
    const notClean = [run(0, 1, { cold: true, acc: 0.94, clean: false }), run(1, 1, { cold: true, acc: 0.94, clean: false })];
    expect(repStateOf(planOf(notClean), { level: 6, verified: true }).u).toBeNull();
  });
  it('§2.5 partial: one learned section of two gives λ = ½ and counts as an exercise', () => {
    const log = [run(0, 1, { cold: true, to: 7 }), run(1, 1, { cold: true, to: 7 })];
    const r = repStateOf(planOf(log, { sections: [0, 8] }), { level: 3, verified: true });
    expect(r.u).toBeNull();
    expect(r.lambda).toBeCloseTo(0.5);
    expect(r.sections.length).toBe(1);
    // round(L_cred − (1 − λ)) = round(2.5), the spec's round (half up, as gradeOf)
    expect(r.tier).toBe(3);
  });
  it('§2.7: refresh after 8 weeks without a clean cold run; kept after a later one; the tier never falls', () => {
    const learned = [run(0, 1, { cold: true }), run(1, 1, { cold: true })];
    expect(repStateOf(planOf(learned), { level: 2, verified: true, now: DAY(70) }).state).toBe('refresh');
    const kept = [...learned, run(30, 1, { cold: true })];
    expect(repStateOf(planOf(kept), { level: 2, verified: true, now: DAY(40) }).state).toBe('kept');
    expect(repStateOf(planOf([run(40, 0.4, { cold: true })], { rep: { tierHW: 5 } }), { level: 2, verified: true }).tierHW).toBe(5);
  });
  it('§5 migration: a plan done before keeps "learned at the target"', () => {
    const r = repStateOf(planOf([], { done: true, fullRuns: ['2026-10-01', '2026-10-03'] }), { level: 2, verified: true, now: '2026-10-10T00:00:00Z' });
    expect(r.u).toBe(1);
    expect(r.tier).toBe(2);
  });
  it('the cache: withRep stores the high-water; two devices keep the higher tier', () => {
    const p = withRep(planOf([run(0, 1, { cold: true }), run(1, 1, { cold: true })]), { level: 4, verified: true });
    expect(p.rep?.tierHW).toBe(4);
    expect(mergeRep({ tierHW: 2 }, { tierHW: 4 })?.tierHW).toBe(4);
    const sp = (rep: PlanState['rep'], at: string): StoredPiece => ({ id: 'x', piece: { title: '', bars: [], notes: [], fifths: 0, source: 'musicxml' }, plan: planOf([run(0, 1, { at })], { rep }), addedAt: '2026-11-01', minutes: {} });
    expect(mergeStoredPiece(sp({ tierHW: 2 }, DAY(5)), sp({ tierHW: 5 }, DAY(1))).plan.rep?.tierHW).toBe(5);
  });
});

describe('§2.4 the credited tier', () => {
  it('a hint label is discounted by δ, a verified one is not; nothing below the lowest floor', () => {
    expect(DELTA).toBe(0.5);
    expect(creditedTier(1, { level: 4, verified: true })?.tier).toBe(4);
    expect(creditedTier(1, { level: 4, verified: false })?.l).toBeCloseTo(3.5);
    expect(creditedTier(0.2, { level: 4, verified: true })).toBeNull();
    const model = { levelAtTarget: 4, dropAt: (u: number) => (u < 0.3 ? null : (1 - u) * 2) };
    // owner 2026-12-21 rule B: the score acc x u decides (CREDIT_FULL: the full level, CREDIT_LESS: one less, under it nothing)
    const at = (u: number, acc = 1) => creditedTier(u, { level: 4, verified: true, model }, acc);
    expect(at(CREDIT_LESS - 0.01)).toBeNull();
    expect(at(CREDIT_LESS)?.l).toBeCloseTo(4 - 2 * (1 - CREDIT_LESS) - CREDIT_STEP);
    expect(at(CREDIT_FULL, 1)?.l).toBeCloseTo(4 - 2 * (1 - CREDIT_FULL));
    expect(at(1, CREDIT_LESS - 0.01)).toBeNull(); // accuracy counts: a perfect tempo does not rescue wrong notes
    expect(at(1.3, 0.95)?.l).toBeCloseTo(at(1, 0.95)!.l); // a tempo above the target never makes up for wrong notes
  });
});

describe('mergeRepPasses: a piece learned again higher upgrades its one record (max tier)', () => {
  const a = { exerciseId: 'rep:lib:x', tier: 2, key: 7, at: 10 };
  const b = { exerciseId: 'rep:lib:x', tier: 4, key: 7, at: 50 };
  it('max tier, then the earliest at; other records keep the (exercise, key) union', () => {
    expect(mergeRepPasses([a], [b])).toEqual([b]);
    expect(mergePassRecords([a], [b])).toEqual([b]);
    expect(mergePassRecords([b], [{ ...b, at: 20 }])).toEqual([{ ...b, at: 20 }]);
    const d = { exerciseId: 'scales-1', tier: 1, key: 0, at: 5 };
    expect(mergePassRecords([a, d], [b, { ...d, at: 3 }])).toEqual([{ ...d, at: 3 }, b]);
  });
});

// The ladder in one rule (§2.6), on real library pieces.
// by the level the area ranks with: the verified label when one exists (content/library/pieceLabels.ts), else the hint
const libPieces = (level: number) => libraryFor('piano').filter((it) => labelOf(it).level === level && PIECE_FACTS[it.id] && PIECE_FACTS[it.id].t !== null);
/** A piece learned on days d0, d0 + 1 (cold), and — unless `perf` is false — played once more, cold and whole, on d0 + 3
 *  (a performance run: the §4.2 promotion round's evidence). */
// (owner 2026-12-13, the one-performance rule: one clean run learns a piece; `perf` adds a later cold run, the round)
const learnedPiece = (libId: string, u = 1, d0 = 0, perf = true): RepPieceLike => ({ id: libraryPieceId(libId), libId, instrument: 'piano', plan: planOf([run(d0, u, { cold: true }), ...(perf ? [run(d0 + 3, u, { cold: true })] : [])]) });
const repRow = (pieces: RepPieceLike[], c: CourseId = 'keys') => courseAreas(c, { items: {}, pieces, track: 'classical', now: Date.parse(DAY(5)) }).find((a) => a.area === 'repertoire')!;

/** SPEC-ETUDES §14 (the catalogue latch opened 2026-12-21: every level 0-8 holds its études): on the classical track the
 *  Repertoire level is the lower of Pieces and Études. These are the learned études a level asks (one of each kind from
 *  Level 3, verified catalogue études at that tier, one whole clean run each), so a test of the Repertoire level has both. */
const learnedEtudes = (level: number): RepPieceLike[] =>
  (['fingers', 'figures'] as const).map((part) => {
    const e = etudeExercises().find((x) => x.part === part && x.tier === level && labelOf(libraryFor('piano').find((i) => libraryPieceId(i.id) === x.id.slice(4))!).verified)!;
    const libId = libraryFor('piano').find((i) => libraryPieceId(i.id) === e.id.slice(4))!.id;
    const bars = PIECE_FACTS[libId].b;
    return { id: libraryPieceId(libId), libId, instrument: 'piano', plan: planOf([run(0, 1, { cold: true, from: 0, to: bars - 1 }), run(3, 1, { cold: true, from: 0, to: bars - 1 })], { chunks: [{ id: 'all', kind: 'chunk', from: 0, to: bars - 1, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }] }) };
  });

/** Up to n pieces of a level meeting the wanted spread of keys and classes. */
function pick(level: number, n: number, ok: (xs: ReturnType<typeof libPieces>) => boolean) {
  const pool = libPieces(level);
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) for (let k = j + 1; k < pool.length; k++) {
    const xs = [pool[i], pool[j], pool[k]].slice(0, n);
    if (ok(xs)) return xs;
  }
  return null;
}
const keysOf = (xs: ReturnType<typeof libPieces>) => new Set(xs.map((x) => PIECE_FACTS[x.id].t)).size;
const clsOf = (xs: ReturnType<typeof libPieces>) => new Set(xs.map((x) => charClassOf(x))).size;
const perOf = (xs: ReturnType<typeof libPieces>) => new Set(xs.map((x) => x.period)).size;

describe('§2.6 the repertoire ladder in one rule (piano library pieces)', () => {
  it('3 learned pieces of a level, 2 keys, 2 characters → that level; Repertoire counts in the course (Q1)', () => {
    const xs = pick(3, 3, (x) => keysOf(x) >= 2 && clsOf(x) >= 2)!;
    expect(xs).not.toBeNull();
    // SPEC-ETUDES §14: the étude sub-area holds the level too, so the level's études are learned as well
    const row = repRow([...xs.map((x) => learnedPiece(x.id)), ...learnedEtudes(3)]);
    expect(row.status).not.toBe('not-measured');
    expect(row.level).toBe(3);
    expect(row.persist?.passes.map((p) => p.exerciseId.startsWith('rep:lib:'))).toEqual([true, true, true, true, true]); // three pieces and the two études (SPEC-ETUDES §14: études are stored under Repertoire)
    expect(isCounted({ area: 'repertoire', status: row.status, course: 'keys' })).toBe(true);
    expect(isCounted({ area: 'repertoire', status: 'ranked', course: 'guitar' })).toBe(true);
    expect(isCounted({ area: 'repertoire', status: 'ranked', course: 'bass' })).toBe(false);
  });
  it('2 pieces are not enough (min(3, |E(t)|))', () => {
    const xs = pick(3, 3, (x) => keysOf(x) >= 2 && clsOf(x) >= 2)!;
    expect(repRow(xs.slice(0, 2).map((x) => learnedPiece(x.id))).level).toBeNull();
  });
  it('one key only → not ranked', () => {
    const xs = pick(3, 3, (x) => keysOf(x) === 1 && clsOf(x) >= 2);
    if (!xs) return; // the library has no such set at this level
    expect(repRow(xs.map((x) => learnedPiece(x.id))).level).toBeNull();
  });
  it('one character and one period only → held below Level 2, and the bar names the character', () => {
    const xs = pick(3, 3, (x) => keysOf(x) >= 2 && clsOf(x) === 1 && perOf(x) === 1);
    if (!xs) return;
    // SPEC-ETUDES §14: the piece rules, read on the Pieces line (the étude sub-area is a separate line)
    const row = repRow([...xs.map((x) => learnedPiece(x.id)), ...learnedEtudes(3)]);
    expect(row.level === null || row.level < 2).toBe(true);
    expect(row.bar?.missing).toContain('character');
    expect(toLevelHint(row, 'en')).toMatch(/another character/);
  });
  it('a slow but secure piece counts at a lower credited tier, never null (Q14; rule B: from CREDIT_LESS of the tempo)', () => {
    const it0 = libPieces(5)[0];
    const u = CREDIT_LESS + 0.1;
    const st = repStateOf(learnedPiece(it0.id, u).plan, { level: 5, verified: false });
    expect(st.u).toBeCloseTo(u);
    expect(st.tier).not.toBeNull();
    // below CREDIT_LESS the run is practice, the piece stays learning (no tier, never a zero)
    const slow = repStateOf(learnedPiece(it0.id, CREDIT_LESS - 0.1).plan, { level: 5, verified: false });
    expect(slow.u).toBeNull();
    expect(slow.state).toBe('learning');
  });
  it('rr-no-zero: a learner with a piece in progress never reads a zero', () => {
    const it0 = libPieces(2)[0];
    const learning: RepPieceLike = { id: libraryPieceId(it0.id), libId: it0.id, instrument: 'piano', plan: planOf([run(0, 0.6, { cold: true, from: 0, to: 3 })]) };
    const row = repRow([learning]);
    expect(row.rep?.learning).toBe(1);
    for (const lang of ['en', 'he'] as const) {
      const w = startedWords(row, lang);
      expect(w).not.toMatch(/(^|\D)0(\D|$)/);
      expect(w.length).toBeGreaterThan(0);
    }
  });
  it('bass and drums keep Repertoire beside rank (no piece source yet)', () => {
    for (const c of ['bass', 'drums'] as CourseId[]) {
      const row = courseAreas(c, { items: {} }).find((a) => a.area === 'repertoire');
      if (row) expect(row.status).toBe('not-measured');
    }
  });
});

describe('§2.6 the character condition in the one engine (pure)', () => {
  const ex = (id: string, tier: number, cls: 'A' | 'B' | 'C', period: string, key: number): AxisExercise => ({ id, tier, available: true, keys: 1, keySet: [key], cls, period });
  const exs = [ex('a', 4, 'A', 'baroque', 0), ex('b', 4, 'A', 'baroque', 7), ex('c', 4, 'A', 'baroque', 2), ex('d', 4, 'B', 'romantic', 5), ex('e', 1, 'A', 'baroque', 0)];
  const pass = (e: AxisExercise): AxisPass => ({ exerciseId: e.id, tier: e.tier, key: e.keySet![0], at: 1, cls: e.cls, period: e.period });
  const rank = (ids: string[]) => axisRankStageA({ exercises: exs, passes: exs.filter((e) => ids.includes(e.id)).map(pass), rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['character'], creditDown: true });
  it('three agile baroque pieces at Level 4: held at Level 1, the bar names the character', () => {
    const r = rank(['a', 'b', 'c']);
    expect(r.rank).toBe(1);
    expect(r.bar?.missing).toContain('character');
  });
  it('an agile and a lyrical piece of two periods: Level 4', () => {
    expect(rank(['a', 'b', 'd']).rank).toBe(4);
  });
  it('without creditDown a Level-4 record never stands at Level 1 (the other axes keep "≥ 1 pass at t")', () => {
    const r = axisRankStageA({ exercises: exs, passes: ['a', 'b', 'c'].map((id) => pass(exs.find((e) => e.id === id)!)), rankHW: null, placedTier: null, courseTop: 8, started: true, conditions: ['character'] });
    expect(r.rank).toBeNull();
  });
});

describe('§2.7 refresh, the retention trigger (R < 0.7, bps per-bar, lower quartile)', () => {
  const est = (t: number, S: number) => ({ mu: 0, v: 0.01, S, t, R: 1, cold: false, iso: 0, isoDay: -1, ctxBest: 0, ctxDay: -1 });
  // (one clean run learns it, owner 2026-12-13: a second cold run would make it "kept")
  const learned = [run(1, 1, { cold: true })];
  const d1 = dayNumber(DAY(1));
  const withBps = (S: number[]) => planOf(learned, { bps: { est: S.map((s) => est(d1, s)) } });
  it('retentionOf: the lower quartile of the bars; null without a per-bar model', () => {
    expect(retentionOf(planOf([]), d1)).toBeNull();
    expect(retentionOf(withBps([5, 5, 5, 5]), d1)).toBe(1);
    const r = retentionOf(withBps([1, 100, 100, 100]), d1 + 20)!;
    expect(r).toBeCloseTo((1 + (19 / 81) * 20) ** -0.5, 5);
  });
  it('weak bars after 3 weeks: refresh well inside the 8-week window; strong bars: still learned', () => {
    expect(REFRESH_R).toBe(0.7);
    expect(repStateOf(withBps([1, 1, 50, 50]), { level: 2, verified: true, now: DAY(22) }).state).toBe('refresh');
    const st = repStateOf(withBps([60, 60, 60, 60]), { level: 2, verified: true, now: DAY(22) });
    expect(st.state).toBe('learned');
    expect(st.R).toBeGreaterThan(0.7);
  });
  it('the tier never falls on a refresh', () => {
    const st = repStateOf(withBps([1, 1, 1, 1]), { level: 3, verified: true, now: DAY(30) });
    expect(st.state).toBe('refresh');
    expect(st.tierHW).toBe(3);
  });
});

describe('§4.2 Repertoire has NO promotion round (owner 2026-12-18): 3 learned pieces in 2 keys are the level at once', () => {
  const xs = () => pick(3, 3, (x) => keysOf(x) >= 2 && clsOf(x) >= 2)!;
  it('3 learned pieces (one clean run each, no second take) make Level 3 at once: no round, no round line on the bar', () => {
    // SPEC-ETUDES §14: with the level's learned études beside the pieces
    const ps = [...xs().map((x) => learnedPiece(x.id, 1, 0, false)), ...learnedEtudes(3)];
    const r = repRow(ps);
    expect(r.level).toBe(3);
    expect(r.round).toBeUndefined();
    expect(r.bar?.missing ?? []).not.toContain('round');
    expect(r.persist?.rankHW).toBe(3);
    expect(roundKindOf('keys', 'repertoire')).toBeNull(); // the registry says it, never a hard-coded kind here
    expect(toLevelHint(r, 'en')).not.toMatch(/Ready for Level/);
  });
  it('a later cold take (a miss or a pass) changes nothing: there is no round to fail', () => {
    // SPEC-ETUDES §14: with the level's learned études beside the pieces
    const ps = [...xs().map((x) => learnedPiece(x.id, 1, 0, false)), ...learnedEtudes(3)];
    const p0 = ps[0];
    const missed = [{ ...p0, plan: planOf([...p0.plan.log, run(4, 1, { cold: true, clean: false, acc: 0.8 })]) }, ...ps.slice(1)];
    const r = repRow(missed);
    expect(r.level).toBe(3);
    expect(r.round).toBeUndefined();
  });
  it('two learned pieces are not enough', () => {
    const r = repRow(xs().slice(0, 2).map((x) => learnedPiece(x.id, 1, 0, false)));
    expect(r.level ?? 0).toBeLessThan(3);
  });
  it('a stored promoted high-water is never taken back by a missing round', () => {
    const ps = xs().map((x) => learnedPiece(x.id, 1, 0, false));
    const axis = { passes: () => [], rankHW: () => 3, shownHW: () => 3, barHW: () => null, placedTier: () => null, courseHW: () => null } as never;
    expect(courseAreas('keys', { items: {}, pieces: ps, axis, track: 'classical', now: Date.parse(DAY(5)) }).find((a) => a.area === 'repertoire')!.level).toBe(3);
  });
});

// SPEC-ETUDES §14 "Repertoire's high-water stays": when the catalogue latch opened (2026-12-21) Études began to hold the
// Repertoire level. A learner who already had a shown level (stored high-waters) and has learned no étude never sees it fall,
// neither the Repertoire row nor the course level.
describe('SPEC-ETUDES §14: the latch opening never lowers a shown level', () => {
  const xs = () => pick(3, 3, (x) => keysOf(x) >= 2 && clsOf(x) >= 2)!;
  const stored = (o: { rank: number | null; shown: number | null; course?: { l: number; nLast: number } | null }) =>
    ({ passes: () => [], rankHW: () => o.rank, shownHW: () => o.shown, barHW: () => null, placedTier: () => null, courseHW: () => o.course ?? null }) as never;
  const src = (pieces: RepPieceLike[], axis: never) => ({ items: {}, pieces, axis, track: 'classical' as const, now: Date.parse(DAY(5)) });
  it('stored Repertoire high-water 3, three learned pieces, no étude: the row still reads Level 3, Études below it', () => {
    const row = courseAreas('keys', src(xs().map((x) => learnedPiece(x.id, 1, 0, false)), stored({ rank: 3, shown: 3 }))).find((a) => a.area === 'repertoire')!;
    expect(row.level).toBe(3);
    const sub = row.pieceSubs!;
    expect(sub.find((l) => l.sub === 'pieces')!.level).toBe(3);
    expect((sub.find((l) => l.sub === 'etudes')!.level ?? -1)).toBeLessThan(3);
  });
  it('stored high-water 3 and nothing else played yet on this device: the shown level is not lost', () => {
    const row = courseAreas('keys', src([], stored({ rank: 3, shown: 3 }))).find((a) => a.area === 'repertoire')!;
    expect(row.level).toBeGreaterThanOrEqual(3);
  });
  it('the stored course high-water is the shown course level, whatever Études read', () => {
    const v = courseView('keys', src(xs().map((x) => learnedPiece(x.id, 1, 0, false)), stored({ rank: 3, shown: 3, course: { l: 4, nLast: 9 } })));
    expect(v.level.level).toBe(4);
    expect(v.areas.find((a) => a.area === 'repertoire')!.level).toBeGreaterThanOrEqual(3);
  });
});
