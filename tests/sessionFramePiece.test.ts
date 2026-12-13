// SPEC-SESSION-FRAME §3.1 (chunk 1): the piece adapter. A2 the replayed readiness ends on planProgress for real learners
// on real pieces (the no-stall drivers) and never falls; A3 it rises on each axis alone (new bars, tempo, target); A4 the
// EXIT face has no zero after real practice; A6 a legacy log falls back to planProgress (flagged); A9 sessions, not days.
import { describe, expect, it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { planProgress, type Chunk, type PlanState, type RepLog } from '../src/engine/piece/coach';
import type { Piece } from '../src/engine/piece/score';
import { pieceSummary, sessionStartOf, type PieceSession, type SummaryTake } from '../src/engine/piece/summary';
import { dayLabel, openedBars, pieceFrame, pieceNewSession, replaySessions } from '../src/engine/sessionFrame/piece';
import { effortLine, frameHeadline, footLine } from '../src/engine/sessionFrame/model';
import { runLearner, type Profile } from './noStall/piece';

const fake = (n: number): Piece => ({ title: 'T', bars: Array.from({ length: n }, (_, i) => ({ number: String(i + 1), start: i * 3, beats: 3 })), notes: [] }) as unknown as Piece;
const ch = (id: string, from: number, to: number, best = 0, o: Partial<Chunk> = {}): Chunk => ({ id, kind: 'chunk', from, to, tempo: 40, status: 'open', best, ...o });
const plan = (chunks: Chunk[], log: RepLog[], o: Partial<PlanState> = {}): PlanState => ({ target: 100, backward: false, chunks, order: chunks.map((c) => c.id), day: '2026-12-10', done: false, log, ...o });
const lg = (at: string, from: number, to: number, tempo: number, clean = true, o: Partial<RepLog> = {}): RepLog => ({ at, chunk: `c${from}`, tempo, acc: clean ? 1 : 0.8, clean, from, to, ...o });
const ZERO = /(^|[^\d.])0 ?%|\+0\b|\b0 clean|\b0 min|\b0 נקיים|\b0 דק/;

describe('A3: readiness rises on each axis alone', () => {
  it('new bars only, then tempo only, then reached-target only: each raises the line', () => {
    const P = fake(8);
    const log = [
      lg('2026-12-07T10:00:00Z', 0, 3, 60),
      lg('2026-12-08T10:00:00Z', 4, 7, 60), // new bars only
      lg('2026-12-09T10:00:00Z', 0, 3, 80), // tempo only
      lg('2026-12-10T10:00:00Z', 4, 7, 100), // bars 5–8 reach the target
    ];
    const r = replaySessions(plan([ch('c0', 0, 3), ch('c4', 4, 7)], log), P).sessions.map((s) => s.ready);
    expect(r).toHaveLength(4);
    for (let i = 1; i < r.length; i++) expect(r[i]).toBeGreaterThan(r[i - 1]);
    expect(r[0]).toBeCloseTo(0.3, 6);
  });
  it('a missed take, a missed challenge and an own slower take are no evidence', () => {
    const P = fake(4);
    const log = [lg('2026-12-07T10:00:00Z', 0, 3, 50), lg('2026-12-08T10:00:00Z', 0, 3, 90, false), lg('2026-12-08T10:01:00Z', 0, 3, 95, false, { chal: true }), lg('2026-12-08T10:02:00Z', 0, 3, 99, true, { own: 'slow' })];
    const r = replaySessions(plan([ch('c0', 0, 3)], log), P).sessions.map((s) => s.ready);
    expect(r).toEqual([0.5, 0.5]);
  });
});

describe('A9: sessions, not days', () => {
  it('two sessions on one day (≥ 2 h apart) are two points; a run past midnight is one', () => {
    const P = fake(4);
    const two = replaySessions(plan([ch('c0', 0, 3)], [lg('2026-12-07T08:00:00Z', 0, 1, 50), lg('2026-12-07T11:00:00Z', 2, 3, 50)]), P).sessions;
    expect(two.map((s) => s.i)).toEqual([1, 2]);
    const one = replaySessions(plan([ch('c0', 0, 3)], [lg('2026-12-07T23:40:00Z', 0, 1, 50), lg('2026-12-08T00:30:00Z', 2, 3, 50)]), P).sessions;
    expect(one).toHaveLength(1);
  });
  it('a session the stats know without a timed take (untimed only) is a point, its minutes from the stat', () => {
    const P = fake(4);
    const t = Date.parse('2026-12-09T10:00:00Z');
    const r = replaySessions(plan([ch('c0', 0, 3)], [lg('2026-12-07T10:00:00Z', 0, 3, 50)]), P, { stats: [{ day: '2026-12-09', minutes: 14, takes: 6, clean: 2, newBars: 0, playable: 1, sid: `s-${t}` }] });
    expect(r.sessions.map((s) => s.ready)).toEqual([0.5, 0.5]);
    expect(r.sessions[1].minutes).toBe(14);
    expect(r.minutesAll).toBe(14);
  });
  it('D1: ENTRY only at a new session', () => {
    const p = plan([ch('c0', 0, 3)], [lg('2026-12-07T10:00:00Z', 0, 3, 50)]);
    expect(pieceNewSession(p, null, new Date('2026-12-07T11:00:00Z'))).toBe(false);
    expect(pieceNewSession(p, null, new Date('2026-12-07T12:00:00Z'))).toBe(true);
    expect(pieceNewSession(p, '2026-12-07T11:30:00Z', new Date('2026-12-07T12:00:00Z'))).toBe(false);
  });
});

describe('A6: a legacy log that does not replay', () => {
  it('the last point is planProgress, flagged; the line still never falls', () => {
    const P = fake(4);
    // adopted with estimates: the chunks' records are far above anything in the log
    const p = plan([ch('c0', 0, 3, 90)], [lg('2026-12-07T10:00:00Z', 0, 1, 40), lg('2026-12-09T10:00:00Z', 0, 1, 45)]);
    const f = pieceFrame({ mode: 'entry', plan: p, piece: P, title: { en: 'T', he: 'T' }, now: new Date('2026-12-10T10:00:00Z') });
    expect(f.replayFallback).toBe(true);
    expect(f.sessions[f.sessions.length - 1].ready).toBeCloseTo(planProgress(p, 4), 6);
    for (let i = 1; i < f.sessions.length; i++) expect(f.sessions[i].ready).toBeGreaterThanOrEqual(f.sessions[i - 1].ready);
  });
});

describe('the frame of a synthetic piece', () => {
  const P = fake(8);
  const chunks = [ch('c0', 0, 3, 80), ch('c4', 4, 7, 0, { status: 'locked' })];
  const log = [lg('2026-12-07T10:00:00Z', 0, 3, 60), lg('2026-12-09T10:00:00Z', 0, 3, 80)];
  it('ENTRY: units are the written bars in four states, the session number is the next one, Left counts', () => {
    const p = plan(chunks, log);
    const f = pieceFrame({ mode: 'entry', plan: p, piece: P, title: { en: 'T', he: 'T' }, now: new Date('2026-12-10T10:00:00Z') });
    expect(f.units.map((u) => u.state)).toEqual(['clean', 'clean', 'clean', 'clean', 'none', 'none', 'none', 'none']);
    expect(f.session).toBe(3);
    expect(f.sessions.map((s) => s.ready)).toEqual([0.3, 0.4]);
    expect(f.left).toEqual({ toLearn: 4, belowTarget: 4 });
    expect(f.scope.en).toBe('Whole piece at ♩100');
    expect(openedBars(p, 8)).toEqual([0, 1, 2, 3]);
  });
  it('EXIT, A4: a session with takes and nothing clean still says what it did — no zero on the face', () => {
    const p0 = plan(chunks, log);
    const start = sessionStartOf(p0, 8);
    const takes: SummaryTake[] = [1, 2, 3].map((k) => ({ at: `2026-12-10T10:0${k}:00.000Z`, durMs: 20_000, src: 'midi', kind: 'rep', chunk: 'c4', from: 4, to: 7, tempo: 50, clean: false, acc: 0.8 + k / 100 }));
    const session: PieceSession = { id: 's-1', startedAt: takes[0].at, activeMs: 3 * 60_000, start, takes };
    const end = plan(chunks, [...log, ...takes.map((t) => lg(t.at, 4, 7, 50, false))]);
    const summary = pieceSummary({ bars: 8, start, end, takes, activeMs: session.activeMs });
    const f = pieceFrame({ mode: 'exit', plan: end, piece: P, title: { en: 'T', he: 'T' }, now: new Date('2026-12-10T10:05:00Z'), session, summary });
    expect(f.sessions).toHaveLength(3);
    for (const lang of ['en', 'he'] as const) {
      const face = [frameHeadline(f.today!, lang).join(' · '), effortLine(f.today!, lang), footLine(f.totals.sessions, f.totals.minutes, lang)].join(' | ');
      expect(frameHeadline(f.today!, lang).length).toBeGreaterThan(0);
      expect(face).not.toMatch(ZERO);
    }
    expect(frameHeadline(f.today!, 'en')).toEqual(['closest 83%']);
  });
  it('EXIT: new bars and the tempo rise in the headline, the goals answered, moved bars marked', () => {
    const p0 = plan(chunks, log);
    const start = sessionStartOf(p0, 8, [{ from: 4, to: 7, bpm: null }, { from: 0, to: 3, bpm: 90 }]);
    const takes: SummaryTake[] = [
      { at: '2026-12-10T10:01:00.000Z', durMs: 20_000, src: 'midi', kind: 'rep', chunk: 'c4', from: 4, to: 7, tempo: 50, clean: true, acc: 1 },
      { at: '2026-12-10T10:02:00.000Z', durMs: 20_000, src: 'midi', kind: 'rep', chunk: 'c0', from: 0, to: 3, tempo: 92, clean: true, acc: 1 },
    ];
    const session: PieceSession = { id: 's-1', startedAt: takes[0].at, activeMs: 4 * 60_000, start, takes };
    const end = plan([ch('c0', 0, 3, 92), ch('c4', 4, 7, 50)], [...log, lg(takes[0].at, 4, 7, 50, true, { chunk: 'c4' }), lg(takes[1].at, 0, 3, 92, true, { chunk: 'c0', chal: true })]);
    const summary = pieceSummary({ bars: 8, start, end, takes, activeMs: session.activeMs });
    const f = pieceFrame({ mode: 'exit', plan: end, piece: P, title: { en: 'T', he: 'T' }, now: new Date('2026-12-10T10:05:00Z'), session, summary });
    expect(frameHeadline(f.today!, 'en')).toEqual(['+4 bars', '♩80 → ♩92', 'challenge passed']);
    expect(f.goals.map((g) => [g.text.en, g.state, g.value?.en])).toEqual([
      ['Bars 5–8 clean', 'met', '♩50'],
      ['Bars 1–4 at ♩90', 'met', '♩92'],
    ]);
    expect(f.units.map((u) => u.today)).toEqual(['up', 'up', 'up', 'up', 'new', 'new', 'new', 'new']);
    expect(f.replayFallback).toBeUndefined();
  });
  it('dates are sparse labels: "Dec 19" / "19.12"', () => {
    expect(dayLabel('2026-12-19', 'en')).toBe('Dec 19');
    expect(dayLabel('2026-12-19', 'he')).toBe('19.12');
  });
});

describe('A2: the replay ends on planProgress for real learners on real pieces', () => {
  it('Minuet + In May × learners: last point = planProgress within 0.5 %, the series never falls', async () => {
    const lib = libraryFor('piano');
    const profiles: Profile[] = ['clean', 'mostly', 'struggling', 'returning'];
    let checked = 0;
    for (const id of ['minuet-g-anh114', 'behr-in-may']) {
      const item = lib.find((x) => x.id === id)!;
      const piece = await loadLibraryPiece(item);
      for (const pr of profiles) {
        const out = runLearner(id, piece, libraryTarget(item, piece), pr, 7, { sessions: 6 });
        const p = out.plan!;
        const f = pieceFrame({ mode: 'entry', plan: p, piece, title: { en: id, he: id }, now: new Date(Date.parse(p.log[p.log.length - 1].at) + 3 * 3_600_000) });
        const r = f.sessions.map((s) => s.ready);
        expect(f.replayFallback, `${id} ${pr}: replay ${r[r.length - 1]} vs planProgress ${planProgress(p, piece.bars.length)}`).toBeUndefined();
        expect(Math.abs(r[r.length - 1] - planProgress(p, piece.bars.length))).toBeLessThanOrEqual(0.005);
        for (let i = 1; i < r.length; i++) expect(r[i]).toBeGreaterThanOrEqual(r[i - 1]);
        checked++;
      }
    }
    expect(checked).toBe(8);
  }, 240_000);
});
