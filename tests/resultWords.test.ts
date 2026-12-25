// The result strip's words (owner-approved 2026-12-23, docs/mockups/result-strip-2026-12-23), its countdown, and the finger numbers of
// sight-reading. All pure: they repeat what the engines decided, in one form for every module.
import { readdirSync, readFileSync } from 'node:fs';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import { reviewOf } from '../src/engine/drills/review';
import { spotLine, takeSpots } from '../src/engine/drills/takeSpots';
import { missWhy } from '../src/engine/diagnose/missWhy';
import type { DrillSpec } from '../src/engine/drills/types';
import { describe, expect, it } from 'vitest';
import { askText, countedLine, errorsLine, goodLine, leftOver, nextAsk, pieceWords, takeWords, type Ask } from '../src/engine/resultWords';
import { errorsAllowed } from '../src/engine/verdict/bar';
import { StartClock } from '../src/engine/startClock';
import { LINE_BREATH_MS } from '../src/engine/piece/between';
import { readFingers } from '../src/engine/reading/readFingers';
import type { TakeMetrics } from '../src/engine/drills/types';

const take = (o: Partial<TakeMetrics> & { ok?: number; of?: number }): TakeMetrics => ({ verdict: 'clean', bpm: 60, nps: 2, wrong: 0, missing: 0, timingSD: 12, hesitations: 0, why: { en: 'Clean', he: 'נקי' }, perNote: Array.from({ length: o.of ?? 7 }, (_, i) => ({ ok: i < (o.ok ?? o.of ?? 7) })), ...o }) as unknown as TakeMetrics;

describe('the verdict, one line, the count', () => {
  it('a clean take says what was good; the time only where it was judged', () => {
    expect(takeWords(take({}))).toEqual({ verdict: 'clean', line: { en: 'All 7 notes, steady in time', he: 'כל 7 הצלילים, יציב בזמן' }, count: null });
    expect(takeWords(take({}), { free: true }).line!.en).toBe('All 7 notes right');
    expect(takeWords(take({ latUncal: true })).line!.en).toBe('All 7 notes right');
    expect(goodLine({ right: 27, total: 29, timed: false }).en).toBe('27 of 29 notes right');
  });
  it('many errors: the first thing to fix, and how many', () => {
    const w = takeWords(take({ verdict: 'not', of: 29, ok: 20, wrong: 9, mistake: { en: 'Bar 1: F instead of E.', he: 'תיבה 1: F במקום E.' } } as never));
    expect(w).toEqual({ verdict: 'not', line: { en: 'Start with bar 1: F instead of E', he: 'להתחיל בתיבה 1: F במקום E' }, count: { en: '9 of 29 notes wrong. One is allowed', he: '9 מתוך 29 צלילים שגויים. מותר אחד' } });
    const one = takeWords(take({ verdict: 'almost', of: 29, ok: 28, wrong: 1, mistake: { en: 'Bar 1: F instead of E.', he: 'תיבה 1: F במקום E.' } } as never));
    expect(one.line!.en).toBe('Bar 1: F instead of E');
  });
  it('a take with only its count to say, says it once; a wrong and a missing note are told apart; never a zero', () => {
    const w = takeWords(take({ verdict: 'not', of: 7, ok: 5, missing: 2, wrong: 0 }));
    expect(w.line!.en).toBe('2 of 7 notes missing');
    expect(w.count).toBeNull();
    expect(errorsLine({ wrong: 1, missing: 1, total: 9 })!.en).toBe('1 wrong, 1 missing in 9 notes');
    expect(errorsLine({ wrong: 3, missing: 1, extra: 2, total: 9 })!.he).toBe('3 שגויים, 1 חסר, 2 מיותרים, מתוך 9 צלילים');
    expect(errorsLine({ wrong: 0, total: 9 })).toBeNull();
  });
  it('how many are allowed: one function, unsaid at 0, said when the grader allows some', () => {
    expect(errorsAllowed(29)).toBe(1);
    expect(errorsLine({ wrong: 9, total: 29 })!.en).toBe('9 of 29 notes wrong. One is allowed');
    expect(errorsLine({ wrong: 1, total: 8 })!.en).not.toMatch(/allowed/);
    expect(errorsLine({ wrong: 9, total: 29 }, 1)!.en).toBe('9 of 29 notes wrong. One is allowed');
    expect(errorsLine({ wrong: 9, total: 29 }, 2)!.he).toBe('9 מתוך 29 צלילים שגויים. מותר 2');
  });
  it('a piece: the bar to work on; one number a take (no percent beside the count)', () => {
    const w = pieceWords({ clean: false, graded: 'not', wrong: 7, total: 23, timed: true, worst: { bar: { en: 'bar 3', he: 'תיבה 3' }, n: 3 } });
    expect(w.line).toEqual({ en: 'Bar 3 needs work: three notes to fix', he: 'תיבה 3 דורשת עבודה: שלושה צלילים לתיקון' });
    expect(`${w.line!.en} ${w.count!.en}`).not.toMatch(/%/);
    expect(pieceWords({ clean: false, graded: 'clean', wrong: 0, total: 23, timed: true, issue: 'You stopped in bar 2.' })).toEqual({ verdict: 'not', line: { en: 'You stopped in bar 2', he: 'You stopped in bar 2' }, count: null });
  });
});

describe('what is asked next', () => {
  const A = (o: Partial<Ask>): Ask => ({ id: 'a', title: { en: 'C major · 2 oct · RH', he: '⁨C⁩ מז׳ור · 2 אוק׳ · יד ימין' }, hand: 'R', bpm: 41, ...o });
  it('the same item: faster, slower, once more, no click', () => {
    expect(askText(nextAsk(A({}), A({ bpm: 36 })), 'en')).toBe('Slower · ♩ 36');
    expect(askText(nextAsk(A({}), A({ bpm: 44 })), 'he')).toBe('מהר יותר · ♩ 44');
    expect(askText(nextAsk(A({}), A({})), 'en')).toBe('Once more · ♩ 41');
    expect(askText(nextAsk(A({}), A({ bpm: null })), 'en')).toBe('Once more · no click');
    // (the ♩ falls because the note value changed: the notes are faster)
    expect(askText(nextAsk(A({ bpm: 100, pace: 1.67 }), A({ bpm: 60, pace: 2 })), 'en')).toBe('Shorter notes · ♩ 60');
    // (quarters at 60, then the same item in eighths at 43)
    expect(askText(nextAsk(A({ bpm: 60, pace: 60 }), A({ bpm: 43, pace: 86 })), 'he')).toBe('צלילים קצרים יותר · ♩ 43');
    expect(askText(nextAsk(A({ bpm: 60, pace: 60 }), A({ bpm: 66, pace: 132 })), 'en')).toBe('Faster · ♩ 66');
  });
  it('the other hand is named alone; another item by its name; another passage', () => {
    const L = A({ id: 'b', title: { en: 'C major · 2 oct · LH', he: '⁨C⁩ מז׳ור · 2 אוק׳ · יד שמאל' }, hand: 'L', bpm: 34 });
    expect(askText(nextAsk(A({}), L), 'en')).toBe('Left hand · ♩ 34');
    expect(askText(nextAsk(A({}), L), 'he')).toBe('יד שמאל · ♩ 34');
    expect(askText(nextAsk(A({}), A({ id: 'g', title: { en: 'G major · 2 oct · RH', he: 'x' } })), 'en')).toBe('G major · 2 oct · RH · ♩ 41');
    expect(askText(nextAsk(A({ title: { en: 'C major · parallel · 1 oct', he: 'x' } }), A({ id: 'g', title: { en: 'C major · parallel · 2 oct', he: 'x' } })), 'en')).toBe('2 oct · ♩ 41');
    // (a wrong key in a note's place is a wrong note)
    expect(takeWords(take({ verdict: 'not', of: 58, ok: 52, missing: 6, wrong: 6 })).line!.en).toBe('6 of 58 notes wrong. 2 are allowed');
    expect(askText(nextAsk(A({}), A({}), { passage: true }), 'en')).toBe('Another passage · ♩ 41');
  });
  it('the coach\'s line keeps only what the strip does not say elsewhere', () => {
    expect(leftOver('Clean. Now: C major · 2 oct · LH.', 'en')).toBeNull();
    expect(leftOver('Bar 1: F instead of E. A little slower.', 'en', ['Bar 1: F instead of E'])).toBeNull();
    expect(leftOver("Bar 1: F instead of E. We'll come back to this. Now: G major.", 'en', ['Bar 1: F instead of E'])).toBe("We'll come back to this");
    expect(leftOver('קצת יותר לאט: \u2066♩ = 77\u2069.', 'he')).toBeNull();
    expect(leftOver('A little slower: ♩ = 77.', 'en')).toBeNull();
    expect(leftOver('נקי. עכשיו: ⁨G⁩ מז׳ור.', 'he')).toBeNull();
    // (the strip counts the notes itself: no second number for the same take)
    expect(leftOver('Bars 1–4: 70% right. Once more, no click.', 'en')).toBeNull();
    expect(leftOver('תיבות 1–4: 70% נכון. עוד פעם, בלי קליק.', 'he')).toBeNull();
    expect(leftOver('Clean. Target reached. Next stage.', 'en')).toBe('Target reached. Next stage');
  });
});

describe('the countdown is the real wait', () => {
  it('silent: the line\'s reading time from its painting, then nothing more', () => {
    const c = new StartClock({ takeEndedAt: 0, gapMs: 2100, read: { at: 0, ms: 3000, shownAt: 100 }, lineMs: 1500 });
    expect(c.left(100).left).toBe(3000);
    c.lineOver(1500);
    expect(c.left(1500).left).toBe(1600);
    expect(c.left(3100).left).toBe(0);
  });
  it('it never goes up, and the total is the longest wait seen', () => {
    const c = new StartClock({ takeEndedAt: 0, gapMs: 900, lineMs: 1000 });
    const seen = [0, 400, 900, 1500, 2400, 3000].map((t) => c.left(t).left);
    expect(seen).toEqual([...seen].sort((a, b) => b - a));
    c.lineOver(3000);
    expect(c.left(3000).left).toBeLessThanOrEqual(LINE_BREATH_MS);
    expect(c.left(3000).total).toBeGreaterThanOrEqual(seen[0]);
  });
  it('the drill coach: the gap begins once the line was read', () => {
    const c = new StartClock({ takeEndedAt: 0, gapMs: 2100, read: { at: 0, ms: 2500, shownAt: 0 }, lineMs: 1000, chained: true });
    c.lineOver(1000);
    expect(c.left(1000).left).toBe(2500 - 1000 + LINE_BREATH_MS);
  });
});

describe('sight-reading: a finger number only where the hand takes its place', () => {
  const n = (pitch: number, finger: number, beat: number, hand: 'R' | 'L' = 'R') => ({ pitch, finger, beat, hand });
  it('one position: the first note alone', () => {
    expect([...readFingers([n(60, 1, 0), n(64, 3, 1), n(67, 5, 2), n(62, 2, 3)])]).toEqual([[0, 1]]);
    // a black key inside the position is no move
    expect(readFingers([n(60, 1, 0), n(63, 3, 1), n(66, 4, 2)]).size).toBe(1);
  });
  it('the hand moves, the thumb passes under: the first note there has its number', () => {
    expect([...readFingers([n(60, 1, 0), n(62, 2, 1), n(64, 3, 2), n(65, 1, 3), n(67, 2, 4)]).keys()]).toEqual([0, 3]);
  });
  it('one stretched finger and back is no move; each hand has its own first number', () => {
    expect(readFingers([n(60, 1, 0), n(69, 5, 1), n(64, 3, 2)]).size).toBe(1);
    expect([...readFingers([n(60, 1, 0), n(48, 5, 0, 'L'), n(64, 3, 1), n(52, 3, 1, 'L')]).keys()]).toEqual([0, 1]);
  });
});

describe('what is next: the next number of the same set', () => {
  const ask = (en: string, he: string, id: string): Ask => ({ id, title: { en, he }, bpm: null });
  it('is another passage, never a bare "2 · C"', () => {
    const a = nextAsk(ask('Sight-reading: five-finger melody · 1 · C', 'קריאה מהדף: מנגינת חמש אצבעות · 1 · C', 'a'), ask('Sight-reading: five-finger melody · 2 · C', 'קריאה מהדף: מנגינת חמש אצבעות · 2 · C', 'b'));
    expect(askText(a, 'en')).toBe('Another passage · no click');
    expect(a.what.he).toBe('קטע אחר');
  });
  it('another size or key still says what changes', () => {
    expect(nextAsk(ask('C major · 1 oct', 'C מז׳ור · 1 אוק׳', 'a'), ask('C major · 2 oct', 'C מז׳ור · 2 אוק׳', 'b')).what.en).toBe('2 oct');
  });
});

describe('the take\'s own errors (verdict/count.ts)', () => {
  const e = (kinds: string[], of: number) => ({ n: kinds.length, of, list: kinds.map((kind, i) => ({ kind, beat: i })) }) as never;
  it('one kind by its name, several as errors', () => {
    expect(countedLine(e(['replaced', 'corrected'], 8))!.en).toBe('2 of 8 notes wrong');
    expect(countedLine(e(['time'], 8))!.en).toBe('1 of 8 notes off the beat');
    expect(countedLine(e(['added', 'added'], 8))!.en).toBe('2 extra notes');
    expect(countedLine(e(['replaced', 'time', 'added'], 40))!.en).toBe('1 wrong, 1 extra, 1 off the beat in 40 notes. 2 are allowed');
    expect(countedLine(e([], 8))).toBeNull();
  });
  it('the first error is the line, its bar first; the count stands under it', () => {
    const errors = { ...(e(['replaced', 'missing', 'missing'], 40) as object), share: 0.925, brushes: [], say: { line: { en: '3 errors, 2 allowed: C instead of D, bar 2', he: 'x' }, aim: { en: 'a', he: 'a' }, first: { en: 'C instead of D, bar 2', he: 'C במקום D, תיבה 2' }, most: 2 } };
    const w = takeWords(take({ verdict: 'almost', of: 40, ok: 37, wrong: 1, missing: 2, errors } as never));
    expect(w.line).toEqual({ en: 'Start with bar 2: C instead of D', he: 'להתחיל בתיבה 2: C במקום D' });
    expect(w.count!.en).toBe('1 wrong, 2 missing in 40 notes. 2 are allowed');
  });
  // Coordinator 2026-12-24: the line said one spread and the sheet another, and both said "SD"
  it('the spread is one number, on the line and in the sheet, in plain words; "every note came late" only when it is so', () => {
    const d = generate({ family: 'scales', kind: 'scale', key: 0, scale: 'major', hands: 'R', octaves: 2 } as DrillSpec);
    const ms = 60000 / 80;
    const off = [0, 95, -80, 20, 110, -100, 5, -90, 105, 0];
    const play = (f: (i: number) => number) => d.notes.map((n, i) => ({ pitch: n.pitch, on: n.beat * ms + f(i), off: n.beat * ms + f(i) + 200, vel: 70 }));
    const m = analyzeTake(d, 80, play((i) => off[i % off.length]));
    expect(m.verdict).toBe('not');
    const said = /unsteady by (\d+) ms/.exec(missWhy(m).en);
    expect(said, missWhy(m).en).not.toBeNull();
    expect(Number(said![1])).toBe(Math.round(reviewOf(m).time!.sd!));
    const src = (function walk(dir: string): string[] { return readdirSync(dir, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(`${dir}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${dir}/${x.name}`] : [])); })('src');
    const bad = src.flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((l, i) => (/\b(?:en|he): [`'"][^`'"]*(?:\bSD\b|סטיית תקן)/.test(l.replace(/\$\{[^}]*\}/g, '')) ? [`${f}:${i + 1}`] : [])));
    expect(bad).toEqual([]);
    const late = (n: number) => { const p = play((i) => (i < n ? 170 : 0)); const x = { ...analyzeTake(d, 80, p), steadyOffset: undefined }; return spotLine(d, takeSpots(d, { ...x, verdict: 'not', timingFail: true }, p, 80).spots, 80)?.en ?? ''; };
    expect(late(d.notes.length)).toMatch(/^Every note came late/);
    expect(late(Math.ceil(d.notes.length * 0.7))).toMatch(/^Most notes came late/);
  });
});
