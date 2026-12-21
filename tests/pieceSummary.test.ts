// SPEC-SESSION-SUMMARY §2, §7: the piece coach's end-of-session summary — tempo on the same passage, new bars, the share
// of the piece and its slowest tempo, accuracy first → last on repeated passages, active minutes, never a zero, the
// microphone rule, weak spots, the pace line and the words (en + he). Synthetic plans; the shared engine too.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Chunk, PlanState } from '../src/engine/piece/coach';
import { activeInc, activeMinutes, accuracyRise, closest, takeStrip } from '../src/engine/sessionSummary';
import { ltrRuns } from '../src/engine/drills/isoLatin';
import { addTake, pieceSummary, practiseBars, sessionStartOf, type PieceSummaryData, type SessionStart, type SessionStat, type SummaryTake } from '../src/engine/piece/summary';
import type { Piece } from '../src/engine/piece/score';
import { pieceFrame } from '../src/engine/sessionFrame/piece';
import { effortLine, frameHeadline } from '../src/engine/sessionFrame/model';

const ch = (id: string, from: number, to: number, best: number, o: Partial<Chunk> = {}): Chunk => ({ id, kind: 'chunk', from, to, tempo: best || 40, status: 'open', best, ...o });
const plan = (chunks: Chunk[], o: Partial<PlanState> = {}): PlanState => ({ target: 100, backward: false, chunks, order: chunks.map((c) => c.id), day: '2026-12-05', done: false, log: [], ...o });
const T0 = Date.parse('2026-12-05T10:00:00.000Z');
let n = 0;
const take = (o: Partial<SummaryTake>): SummaryTake => ({ at: new Date(T0 + ++n * 30_000).toISOString(), durMs: 20_000, src: 'midi', kind: 'rep', chunk: 'c0', from: 0, to: 3, tempo: 60, clean: false, acc: 0.9, ...o });
// SPEC-SESSION-FRAME: the words of the summary are the frame's EXIT now (headline + effort line, en + he)
const piece12 = { title: 'T', bars: Array.from({ length: 12 }, (_, i) => ({ number: String(i + 1), start: i * 3, beats: 3 })), notes: [] } as unknown as Piece;
const exitOf = (end: PlanState, start: SessionStart, takes: SummaryTake[], data: PieceSummaryData) =>
  pieceFrame({ mode: 'exit', plan: end, piece: piece12, title: { en: 'T', he: 'T' }, now: new Date(T0 + 3_600_000), session: { id: 's-1', startedAt: takes[0].at, activeMs: 60_000, start, takes }, summary: data }).today!;

describe('the shared engine', () => {
  it('active time: the span between takes, only the take itself after a break, paused time left out', () => {
    expect(activeInc(null, '2026-12-05T10:00:30.000Z', 20_000)).toBe(20_000);
    expect(activeInc('2026-12-05T10:00:00.000Z', '2026-12-05T10:01:00.000Z', 20_000)).toBe(60_000);
    expect(activeInc('2026-12-05T10:00:00.000Z', '2026-12-05T10:10:00.000Z', 20_000)).toBe(20_000);
    expect(activeInc('2026-12-05T10:00:00.000Z', '2026-12-05T10:10:00.000Z', 20_000, 9 * 60_000)).toBe(60_000);
  });
  it('one take of 40 seconds is a minute; nothing played is 0 (and never shown)', () => {
    expect(activeMinutes(40_000, 1)).toBe(1);
    expect(activeMinutes(0, 0)).toBe(0);
    expect(activeMinutes(18 * 60_000 + 10_000, 11)).toBe(18);
  });
  it('accuracy pairs: first → last per unit played twice, weighted; MIDI only', () => {
    const r = accuracyRise([
      { at: '', durMs: 0, src: 'midi', unit: 'a', tempo: 60, clean: false, acc: 0.8 },
      { at: '', durMs: 0, src: 'midi', unit: 'a', tempo: 60, clean: true, acc: 1 },
      { at: '', durMs: 0, src: 'midi', unit: 'b', tempo: 60, clean: false, acc: 0.5 },
      { at: '', durMs: 0, src: 'mic', unit: 'c', tempo: 60, clean: false, acc: null },
      { at: '', durMs: 0, src: 'mic', unit: 'c', tempo: 60, clean: true, acc: null },
    ]);
    expect(r).toEqual({ from: 0.8, to: 1, units: 1 });
  });
  it('closest only without a clean take; the session graph reads clean / almost / not yet per take', () => {
    const t = (acc: number | null, clean = false, src: 'midi' | 'mic' = 'midi') => ({ at: '', durMs: 0, src, unit: 'a', tempo: 60, clean, acc });
    expect(closest([t(0.8), t(0.93)])).toBe(0.93);
    expect(closest([t(0.8), t(0.96, true)])).toBeNull();
    expect(takeStrip([t(0.8), t(0.9), t(0.97, true)], { almostAt: 0.9 }).map((x) => x.res)).toEqual(['miss', 'almost', 'clean']);
    // the microphone makes no note claims: never "almost" from an accuracy it does not have
    expect(takeStrip([t(null, false, 'mic'), t(null, true, 'mic')], { almostAt: 0.9 }).map((x) => x.res)).toEqual(['miss', 'clean']);
    // a module's own "almost" verdict; an untimed take keeps tempo 0
    expect(takeStrip([{ ...t(0.5), almost: true, tempo: 0 }])).toEqual([{ res: 'almost', tempo: 0 }]);
  });
});

describe('the piece summary', () => {
  const start = plan([ch('c0', 0, 3, 56), ch('c1', 4, 7, 0), ch('c2', 8, 11, 0)]);
  const end = plan([ch('c0', 0, 3, 66), ch('c1', 4, 7, 50), ch('c2', 8, 11, 0)], { log: [{ at: '2026-12-01T10:00:00.000Z', chunk: 'c0', tempo: 40, acc: 1, clean: true }] });
  const s0 = sessionStartOf(start, 12);
  const takes = [take({ acc: 0.82 }), take({ acc: 0.9 }), take({ acc: 0.97, clean: true, tempo: 66 }), take({ chunk: 'c1', from: 4, to: 7, tempo: 50, acc: 0.96, clean: true })];
  const s = pieceSummary({ bars: 12, start: s0, end, takes, activeMs: 18 * 60_000 });
  it('tempo: the passage with the biggest rise, and its first clean tempo ever', () => {
    expect(s.tempo).toEqual({ chunk: 'c0', from: 0, to: 3, a: 56, b: 66, first: 40 });
  });
  it('a passage new today counts as new bars, not tempo; the share and its slowest tempo', () => {
    expect(s.newBars).toEqual([4, 5, 6, 7]);
    expect(s.playable.before).toBeCloseTo(4 / 12);
    expect(s.playable.after).toBeCloseTo(8 / 12);
    expect(s.playable.minTempo).toBe(50);
  });
  it('accuracy first → last on the repeated passage', () => {
    expect(s.accuracy?.from).toBeCloseTo(0.82);
    expect(s.accuracy?.to).toBeCloseTo(0.97);
    expect(s.accuracy?.rose).toBe(true);
  });
  it('the words (the frame EXIT): new bars and the tempo, the effort line, a streak in its place, never a zero (en + he)', () => {
    const t = exitOf(end, s0, takes, s);
    expect(frameHeadline(t, 'en')).toEqual(['+4 bars', '♩56 → ♩66']);
    expect(frameHeadline(t, 'he')).toEqual(['+4 תיבות', '♩56 ← ♩66']);
    expect(effortLine(t, 'en')).toBe('18 min · 4 takes · 2 clean');
    expect(effortLine(t, 'he')).toBe('18 דק׳ · 4 טייקים · 2 נקיים');
    expect(effortLine(t, 'en', 'Day 5 in a row on Minuet in G')).toBe('18 min · 4 takes · Day 5 in a row on Minuet in G');
    // Hebrew elsewhere on the piece screen: tempos and bar ranges are left-to-right isolates
    expect(ltrRuns('בפעם הבאה: תיבות 9–12, ♩ = 77.')).toBe('בפעם הבאה: תיבות \u20669–12\u2069, \u2066♩ = 77\u2069.');
    expect(ltrRuns(ltrRuns('♩ = 77'))).toBe('\u2066♩ = 77\u2069');
    for (const l of [...frameHeadline(t, 'en'), ...frameHeadline(t, 'he')]) expect(l).not.toMatch(/!|(^|\D)0 (clean|נקיים)/);
  });
  it('one take, a first read-through: what was played, no arrows, no zero', () => {
    const tk = [take({ kind: 'pre', tempo: 0, acc: 0.7 })];
    const one = pieceSummary({ bars: 12, start: s0, end: start, takes: tk, activeMs: 40_000 });
    const t = exitOf(start, s0, tk, one);
    expect(frameHeadline(t, 'en')).toEqual(['closest 70%']);
    expect(effortLine(t, 'en')).toBe('1 min · 1 take · closest 70%');
    expect(frameHeadline({ ...t, fallback: null, effort: { ...t.effort, closest: null } }, 'he')).toEqual(['טייק אחד']);
  });
  it('untimed stages: clean slow passes are the progress (best stays 0, no tempo, no new bars)', () => {
    const pre = pieceSummary({ bars: 12, start: s0, end: start, takes: [take({ kind: 'pre', tempo: 0, acc: 0.8 }), take({ kind: 'pre', tempo: 0, acc: 1, clean: true })], activeMs: 3 * 60_000 });
    expect(pre.tempo).toBeNull();
    expect(pre.newBars).toEqual([]);
    expect(pre.cleanPre).toEqual([{ from: 0, to: 3 }]);
  });
  it('microphone: no accuracy, no wrong notes, no closest; weak spots by takes not clean', () => {
    const mic = [take({ src: 'mic', acc: null, wrongBars: { 1: 4 } }), take({ src: 'mic', acc: null }), take({ src: 'mic', acc: null, clean: true })];
    const m = pieceSummary({ bars: 12, start: s0, end: start, takes: mic, activeMs: 60_000 });
    expect(m.accuracy).toBeNull();
    expect(m.closest).toBeNull();
    expect(m.weak).toEqual([{ from: 0, to: 3, kind: 'takes', wrong: 0, stops: 0, again: false, misses: 2 }]);
    expect(m.strip.map((x) => x.res)).toEqual(['miss', 'miss', 'clean']);
    // bars opened so far: the takes' bars 1–4 (from 0 at the start)
    expect(m.strip.map((x) => x.bars)).toEqual([4, 4, 4]);
    expect(effortLine(exitOf(start, s0, mic, m), 'en')).toBe('1 min · 3 takes · 1 clean');
  });
  it('mixed MIDI and microphone: accuracy from the MIDI pairs only', () => {
    const mx = pieceSummary({ bars: 12, start: s0, end: start, takes: [take({ acc: 0.8 }), take({ src: 'mic', acc: 0.1 }), take({ acc: 0.9 })], activeMs: 60_000 });
    expect(mx.accuracy?.from).toBeCloseTo(0.8);
    expect(mx.accuracy?.to).toBeCloseTo(0.9);
  });
  it('weak bars: wrong + 2 × stops ≥ 2, worst first, three at most, again today from the coach; time is the passage', () => {
    // (the trouble memory is derived from the log since SPEC-PRACTICE-LOOP P5: bar 3 broke in a missed take on two days)
    const miss = (d: string) => ({ at: `${d}T09:00:00.000Z`, chunk: 'c0', tempo: 56, acc: 0.7, clean: false, bar: 2, be: { 2: 3 }, from: 0, to: 3 });
    const tb = plan([ch('c0', 0, 3, 56)], { log: [miss('2026-12-04'), miss('2026-12-05')] });
    const ws = pieceSummary({
      bars: 12,
      start: s0,
      end: tb,
      takes: [take({ wrongBars: { 6: 4, 1: 1 } }), take({ kind: 'pre', tempo: 0, stopBars: [2] }), take({ wrongBars: { 9: 2 } }), take({ issue: 'hands', from: 4, to: 7 }), take({ issue: 'hands', from: 4, to: 7 })],
      activeMs: 60_000,
    }).weak;
    expect(ws.map((w) => [w.kind, w.from])).toEqual([
      ['bar', 6],
      ['bar', 2],
      ['bar', 9],
    ]);
    expect([ws[0].wrong, ws[1].stops, ws[1].again]).toEqual([4, 1, true]);
    expect(practiseBars(ws)).toEqual([6, 2]);
    const timeOnly = pieceSummary({ bars: 12, start: s0, end: start, takes: [take({ issue: 'hands' }), take({ issue: 'hands' })], activeMs: 60_000 }).weak;
    expect(timeOnly[0]).toMatchObject({ kind: 'time', from: 0, to: 3, timing: 'hands' });
  });
  it('the pace: only after 3 sessions on 2 days, only quick or usual', () => {
    const hist: SessionStat[] = [
      { day: '2026-12-01', minutes: 10, takes: 9, clean: 3, newBars: 2, playable: 0.1 },
      { day: '2026-12-02', minutes: 10, takes: 9, clean: 3, newBars: 2, playable: 0.2 },
      { day: '2026-12-03', minutes: 10, takes: 9, clean: 3, newBars: 2, playable: 0.3 },
    ];
    const at = (min: number, h = hist) => pieceSummary({ bars: 12, start: s0, end, takes, activeMs: min * 60_000, history: h }).pace;
    expect(at(10)).toBe('quick'); // 4 new bars in 10 min vs 2
    expect(at(18)).toBe('usual'); // 0.22 vs 0.2
    expect(at(40)).toBeNull(); // slower is never shown
    expect(at(10, hist.slice(0, 2))).toBeNull();
  });
  it('the piece learned: a "Piece learned" line on top, 100% at the target', () => {
    const done = pieceSummary({ bars: 12, start: s0, end: { ...end, done: true }, takes, activeMs: 60_000 });
    expect(done.playable).toMatchObject({ after: 1, minTempo: 100 });
    expect(frameHeadline(exitOf({ ...end, done: true }, s0, takes, done), 'en', { target: 100 })).toEqual(['Piece learned', 'all of it clean at ♩100']);
  });
  it('the session keeps its start; takes add active time (a 6-minute gap is a break)', () => {
    const a = addTake(null, take({}), () => s0);
    const b = addTake(a.session, { ...take({}), at: new Date(Date.parse(a.session.takes[0].at) + 60_000).toISOString() }, () => sessionStartOf(end, 12));
    expect(b.session.start).toBe(s0);
    expect(b.session.activeMs).toBe(20_000 + 60_000);
    const c = addTake(b.session, { ...take({}), at: new Date(Date.parse(b.session.takes[1].at) + 7 * 60_000).toISOString() }, () => s0);
    expect(c.inc).toBe(20_000);
  });
});

describe('wiring', () => {
  const p = readFileSync('src/ui/Pieces.tsx', 'utf8');
  it('every take goes into the stored session; minutes are the active minutes, booked once in leave()', () => {
    expect(p.match(/\brecord\(\{/g)?.length).toBe(2);
    // 2026-12-08: every save carries the minutes per day from the credited days (never a stored 0, right after each take)
    expect(p).toMatch(/onSave\(\{ \.\.\.sp, plan: pl, flow: fl, \.\.\.extra\.current, minutes: dayMinutes\(sp\.minutes, extra\.current\.days\) \}\)/);
    expect(p).not.toMatch(/\[day\]: \(sp\.minutes\[day\] \?\? 0\) \+/);
    expect(p).toMatch(/const min = s \? activeMinutes\(s\.activeMs, s\.takes\.length\) : 0;/);
    expect(p).not.toMatch(/Date\.now\(\) - t0\.current/);
    expect(p.match(/onMinutes\(/g)?.length).toBe(2); // leave, and the last session once on opening
  });
  it('the old debrief is gone (one summary)', () => {
    expect(readFileSync('src/engine/piece/feedback.ts', 'utf8')).not.toMatch(/sessionDebrief|debriefLines|sessionSummaryLines/);
    expect(p).not.toMatch(/pc-debrief/);
  });
});
