// SPEC-SESSION-SUMMARY §2, §7: the piece coach's end-of-session summary — tempo on the same passage, new bars, the share
// of the piece and its slowest tempo, accuracy first → last on repeated passages, active minutes, never a zero, the
// microphone rule, weak spots, the pace line and the words (en + he). Synthetic plans; the shared engine too.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Chunk, PlanState } from '../src/engine/piece/coach';
import { activeInc, activeMinutes, accuracyRise, closest, sparkOf } from '../src/engine/sessionSummary';
import { addTake, ltrRuns, pieceSummary, practiseBars, sessionStartOf, smallLine, summaryWords, weakLine, type SessionStat, type SummaryTake } from '../src/engine/piece/summary';

const ch = (id: string, from: number, to: number, best: number, o: Partial<Chunk> = {}): Chunk => ({ id, kind: 'chunk', from, to, tempo: best || 40, status: 'open', best, ...o });
const plan = (chunks: Chunk[], o: Partial<PlanState> = {}): PlanState => ({ target: 100, backward: false, chunks, order: chunks.map((c) => c.id), day: '2026-12-05', done: false, log: [], ...o });
const T0 = Date.parse('2026-12-05T10:00:00.000Z');
let n = 0;
const take = (o: Partial<SummaryTake>): SummaryTake => ({ at: new Date(T0 + ++n * 30_000).toISOString(), durMs: 20_000, src: 'midi', kind: 'rep', chunk: 'c0', from: 0, to: 3, tempo: 60, clean: false, acc: 0.9, ...o });
const bars = (a: number, b: number) => (a === b ? `bar ${a + 1}` : `bars ${a + 1}–${b + 1}`);
const barsHe = (a: number, b: number) => (a === b ? `תיבה ${a + 1}` : `תיבות ${a + 1}–${b + 1}`);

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
  it('closest only without a clean take; the line needs 3 points; tempo when all on the microphone', () => {
    const t = (acc: number | null, clean = false, src: 'midi' | 'mic' = 'midi') => ({ at: '', durMs: 0, src, unit: 'a', tempo: 60, clean, acc });
    expect(closest([t(0.8), t(0.93)])).toBe(0.93);
    expect(closest([t(0.8), t(0.96, true)])).toBeNull();
    expect(sparkOf([t(0.8), t(0.9)])).toBeNull();
    expect(sparkOf([t(0.8), t(0.9), t(0.97, true)])?.kind).toBe('acc');
    expect(sparkOf([t(null, false, 'mic'), t(null, false, 'mic'), t(null, true, 'mic')])?.kind).toBe('tempo');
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
  it('the words: up to four lines, the title when two moved, never a zero (en + he)', () => {
    const w = summaryWords(s, 'en', bars, { streak: 'Day 5 in a row on Minuet in G' });
    expect(w.title).toBe('A real step forward today.');
    expect(w.lines.map((l) => l.text)).toEqual(['Bars 1–4: ♩ 56 → ♩ 66 (you started at ♩ 40)', '4 new bars', '67% of the piece clean, at ♩ = 50 or faster', 'Accuracy 82% → 97% on the passages you repeated']);
    // the day streak has its own line (never squeezed out by the four progress lines)
    expect(w.streak).toBe('Day 5 in a row on Minuet in G');
    expect(w.small).toBe('18 min · 4 takes · 2 clean');
    const h = summaryWords(s, 'he', barsHe);
    expect(h.title).toBe('התקדמות יפה היום.');
    expect(h.lines[1].text).toBe('4 תיבות חדשות');
    expect(h.small).toBe('18 דק׳ · 4 טייקים · 2 נקיים');
    // Hebrew: tempos and bar ranges are left-to-right isolates (never "66 ♩" or "4–1" in a right-to-left line)
    expect(h.lines[0].text).toBe('תיבות \u20661–4\u2069: \u2066♩ 56\u2069 ← \u2066♩ 66\u2069 (התחלת ב־\u2066♩ 40\u2069)');
    expect(ltrRuns('בפעם הבאה: תיבות 9–12, ♩ = 77.')).toBe('בפעם הבאה: תיבות \u20669–12\u2069, \u2066♩ = 77\u2069.');
    expect(ltrRuns(ltrRuns('♩ = 77'))).toBe('\u2066♩ = 77\u2069');
    for (const l of [...w.lines, ...h.lines]) expect(l.text).not.toMatch(/!|(^|\D)0 (clean|נקיים)/);
  });
  it('one take, a first read-through: what was played, no arrows, no zero', () => {
    const one = pieceSummary({ bars: 12, start: s0, end: start, takes: [take({ kind: 'pre', tempo: 0, acc: 0.7 })], activeMs: 40_000 });
    const w = summaryWords(one, 'en', bars);
    expect(w.title).toBe('Session summary');
    expect(w.lines).toEqual([{ k: 'did', text: 'A first read-through of bars 1–4' }]);
    expect(w.small).toBe('1 min · 1 take · closest: 70%');
    expect(summaryWords(one, 'he', barsHe).lines[0].text).toBe('קריאה ראשונה של תיבות ⁦1–4⁩');
  });
  it('untimed stages: clean slow passes are the progress (best stays 0, no tempo, no new bars)', () => {
    const pre = pieceSummary({ bars: 12, start: s0, end: start, takes: [take({ kind: 'pre', tempo: 0, acc: 0.8 }), take({ kind: 'pre', tempo: 0, acc: 1, clean: true })], activeMs: 3 * 60_000 });
    expect(pre.tempo).toBeNull();
    expect(pre.newBars).toEqual([]);
    expect(summaryWords(pre, 'en', bars).lines.map((l) => l.k)).toEqual(['cleanPre', 'accuracy']);
  });
  it('microphone: no accuracy, no wrong notes, no closest; weak spots by takes not clean', () => {
    const mic = [take({ src: 'mic', acc: null, wrongBars: { 1: 4 } }), take({ src: 'mic', acc: null }), take({ src: 'mic', acc: null, clean: true })];
    const m = pieceSummary({ bars: 12, start: s0, end: start, takes: mic, activeMs: 60_000 });
    expect(m.accuracy).toBeNull();
    expect(m.closest).toBeNull();
    expect(m.weak).toEqual([{ from: 0, to: 3, kind: 'takes', wrong: 0, stops: 0, again: false, misses: 2 }]);
    expect(m.spark?.kind).toBe('tempo');
    expect(smallLine(m, 'en')).toBe('1 min · 3 takes · 1 clean');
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
    expect(weakLine(ws[0], 'en', bars)).toBe('Bar 7: 4 wrong notes');
    expect(weakLine(ws[1], 'en', bars)).toBe('Bar 3: one stop (again today)');
    expect(weakLine(ws[1], 'he', barsHe)).toBe('תיבה 3: עצירה אחת (שוב היום)');
    expect(practiseBars(ws)).toEqual([6, 2]);
    const timeOnly = pieceSummary({ bars: 12, start: s0, end: start, takes: [take({ issue: 'hands' }), take({ issue: 'hands' })], activeMs: 60_000 }).weak;
    expect(weakLine(timeOnly[0], 'en', bars)).toBe('Bars 1–4: hands not quite together yet');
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
    const w = summaryWords(done, 'en', bars);
    expect(w.title).toBe('Piece learned.');
    expect(w.lines[0].k).toBe('done');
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
