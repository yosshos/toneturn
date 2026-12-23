// Owner 2026-12-23 (played run of 0.262 on a busy machine, the voice off): "Passed." was on screen for 0.2 s and the next take's
// line for 0.24 s. The rule: a take's result line stays until it can be read, at least 2.5 s and longer for a longer line, counted
// from the moment it is PAINTED; only the learner skips it. One reading time (speech/talk.ts) for pieces and drills.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BetweenTakes, LINE_BREATH_MS, PAINT_WAIT_MS, readLeftMs, untilRead, type LineOnScreen } from '../src/engine/piece/between';
import { RESULT_READ_MIN_MS, readingMs } from '../src/speech/talk';
import { HandsFreeLoop } from '../src/ui/handsFree';

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] }));
afterEach(() => void vi.useRealTimers());
const line = (text: string): LineOnScreen => ({ at: performance.now(), ms: readingMs(text, { result: true }), shownAt: null });

describe('reading time of a result line', () => {
  it('at least 2.5 s, longer for a longer line', () => {
    expect(readingMs('Passed.', { result: true })).toBe(RESULT_READ_MIN_MS);
    expect(RESULT_READ_MIN_MS).toBeGreaterThanOrEqual(2500);
    const long = readingMs('Now bars 1–8 at ♩31. Its weakest bars (3, 4) set the tempo; bars 1–4 alone reached ♩40.', { result: true });
    expect(long).toBeGreaterThan(4500);
  });
  it('counts from the painting; a line never reported (a hidden tab) does not hold for ever', () => {
    const l: LineOnScreen = { at: 0, ms: 2500, shownAt: null };
    expect(readLeftMs(l, 0)).toBe(2500);
    expect(readLeftMs(l, 2600)).toBeGreaterThan(0);
    expect(readLeftMs(l, 2500 + PAINT_WAIT_MS)).toBe(0);
    expect(readLeftMs({ ...l, shownAt: 1800 }, 2600)).toBe(1700);
  });
});

describe('the next take waits for it', () => {
  it('a silent line painted 1.5 s late (a busy machine) is seen for its whole reading time', async () => {
    let went = -1;
    const b = new BetweenTakes({ speak: async () => {}, go: () => (went = performance.now()), gapMs: 900 });
    const l = line('Passed.');
    const t0 = performance.now();
    b.after(['Passed.'], { read: l });
    setTimeout(() => (l.shownAt = performance.now()), 1500);
    await vi.advanceTimersByTimeAsync(1500 + RESULT_READ_MIN_MS - 20);
    expect(went).toBe(-1);
    await vi.advanceTimersByTimeAsync(60);
    expect(went - t0 - 1500).toBeGreaterThanOrEqual(RESULT_READ_MIN_MS);
  });
  it('a take with mistakes: the screen turns to the next bars only when the line was read, a breath before the take', async () => {
    const log: [string, number][] = [];
    const t0 = performance.now();
    const b = new BetweenTakes({ speak: async () => {}, go: () => log.push(['go', performance.now() - t0]), gapMs: 900 });
    const l = line('2 wrong notes.');
    l.shownAt = t0;
    b.after(['2 wrong notes.'], { read: l, turn: () => log.push(['turn', performance.now() - t0]) });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(log.map((x) => x[0])).toEqual(['turn', 'go']);
    expect(log[0][1]).toBeGreaterThanOrEqual(RESULT_READ_MIN_MS);
    expect(log[1][1] - log[0][1]).toBeGreaterThanOrEqual(LINE_BREATH_MS);
  });
  it('the learner skips it; Pause drops it', async () => {
    let n = 0;
    const b = new BetweenTakes({ speak: async () => {}, go: () => void n++, gapMs: 900 });
    b.after(['Passed.'], { read: line('Passed.') });
    await vi.advanceTimersByTimeAsync(300);
    b.skip();
    expect(n).toBe(1);
    b.after(['Passed.'], { read: line('Passed.') });
    b.pause();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(n).toBe(1);
  });
  it('untilRead: resolves at the end of the reading time, or at once when stopped', async () => {
    const l = { ...line('Bars 1–8.'), shownAt: performance.now() };
    let done = 0;
    void untilRead(l, new AbortController().signal).then(() => void (done = 1));
    await vi.advanceTimersByTimeAsync(RESULT_READ_MIN_MS - 50);
    expect(done).toBe(0);
    await vi.advanceTimersByTimeAsync(60);
    expect(done).toBe(1);
    const ac = new AbortController();
    void untilRead({ ...line('x'), shownAt: null }, ac.signal).then(() => void (done = 2));
    ac.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toBe(2);
  });
  it('drills, licks and Encore: the hands-free loop waits the same way', async () => {
    let n = 0;
    const loop = new HandsFreeLoop({ speak: async () => {}, onChange: () => {}, gapMs: 100 });
    const l = line('Clean. Next: lick B.');
    loop.schedule({ en: 'Clean. Next: lick B.', he: '' }, true, () => void n++, { read: l });
    setTimeout(() => (l.shownAt = performance.now()), 1000);
    await vi.advanceTimersByTimeAsync(1000 + RESULT_READ_MIN_MS - 20);
    expect(n).toBe(0);
    await vi.advanceTimersByTimeAsync(60);
    expect(n).toBe(1);
  });
});

describe('wiring: every place a result line stands', () => {
  const src = (f: string) => readFileSync(f, 'utf8');
  it('piece coach, hands-free loop, key-session coach', () => {
    const p = src('src/ui/Pieces.tsx');
    expect(p).toMatch(/between\.current\?\.after\(\[ln \?\? ''\][^\n]*read: onScreen/);
    expect(p.match(/usePainted\(/g)).toHaveLength(1);
    expect(src('src/ui/handsFree.tsx')).toMatch(/schedule\(line, clean, act, \{ \.\.\.so, read: lineOnScreen\(line\[lang\]\) \}\)/);
    expect(src('src/ui/Drills.tsx')).toMatch(/untilRead\(read, stop\.signal\)/);
  });
});
