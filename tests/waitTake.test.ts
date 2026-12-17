// Owner 2026-12-03 (bars 9–12, slowly with no tempo, MIDI): a pass failed with "not clean yet" and nothing marked.
// The untimed take now names the miss (the wrong note vs the written one, or the stop and its bar), marks the wrong
// place on the score, and a stop is measured against the written gap at the stage's slow tempo.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { noteNameIn, stopAllowedMs, waitMissLine, WAIT_STOP_MS } from '../src/engine/piece/waitTake';

const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

describe('the untimed take names its miss', () => {
  it('a wrong note: what was played and what is written, in its bar', () => {
    expect(waitMissLine({ wrongs: 1, wrong: { bar: '10', played: 66, want: 67 } }, 'en')).toBe('Bar 10: you played F♯4, the score has G4.');
    expect(waitMissLine({ wrongs: 3, wrong: { bar: '10', played: 66, want: 67 } }, 'he')).toBe('תיבה 10: ניגנתם F♯4, כתוב G4 (3 צלילים שגויים בסך הכול).');
  });
  it('the right note an octave away is named as an octave', () => {
    expect(waitMissLine({ wrongs: 1, wrong: { bar: '9', played: 55, want: 67 } }, 'en')).toMatch(/wrong octave, the score has G4/);
  });
  it('named as the key spells it: G sharp in G major', () => {
    expect(waitMissLine({ wrongs: 1, wrong: { bar: '1', played: 68, want: 69 } }, 'en', noteNameIn(1))).toBe('Bar 1: you played G♯4, the score has A4.');
  });
  it('a stop: where and how long', () => {
    expect(waitMissLine({ wrongs: 0, stop: { bar: '11', ms: 7200 } }, 'en')).toBe('Bar 11: a 7-second stop. Slow is fine, just keep going.');
  });
  it('nothing to say on a clean pass', () => {
    expect(waitMissLine({ wrongs: 0 }, 'en')).toBeNull();
  });
});

describe('a stop is measured against the written gap', () => {
  it('never below 5 s', () => {
    expect(stopAllowedMs(0.5, 60)).toBe(WAIT_STOP_MS);
  });
  it('a dotted half at the slow tempo gets room (2.5 × the written length)', () => {
    expect(stopAllowedMs(3, 50)).toBeCloseTo(9000, 0);
  });
});

describe('wiring', () => {
  it('wait mode marks show on the score, the miss line reaches the coach, the slow tempo reaches wait mode', () => {
    const pieces = src('src/ui/Pieces.tsx');
    // since 9a96b0b0c the staff gets rawMarks (the shared ScoreView owns Clear); a wait pass still shows its own marks
    expect(pieces).toMatch(/const rawMarks = untimed && wait \? marks/);
    expect(pieces).toMatch(/marks=\{rawMarks\}/);
    expect(pieces).toMatch(/waitMissLine\(miss, lang, noteNameIn\(p\.fifths, p\.sharps\)\)/);
    expect(pieces).toMatch(/bpm=\{slow\}/);
    const wm = src('src/ui/WaitMode.tsx');
    expect(wm).toMatch(/stopAllowedMs\(g\.at - prev\.at, this\.bpm\)/);
    expect(wm).toMatch(/new WaitJudge\(piece, from, to, hand, bpm\)/);
    expect(wm).toMatch(/onDone\(judge\.acc, judge\.stops, judge\.miss, \{ acc/);
  });
});

describe('the untimed pass reaches the server (owner 2026-12-03: "what happened in bars 9–12?" had no data)', () => {
  it('a wait-mode pass becomes a piece detail row: wrong keys and long waits with their bars', async () => {
    const { waitDetailOf } = await import('../src/engine/takeDetail');
    const row = waitDetailOf(
      { pieceId: 'lib:minuet-g-anh114', libId: 'minuet-g-anh114', chunk: 'c2', from: 8, to: 11, stage: 'rubato', task: 'chunk', pre: 'rubato', tempo: 40, target: 100, flexible: false, res: { acc: 0.9, timingOk: true, stopped: true }, clean: false, why: 'Bar 10: a 7-second stop.' },
      { acc: 0.9, notes: 20, durMs: 41000, wrongs: [{ bar: '10', played: 66, want: 67, ms: 12000 }], waits: [{ bar: '11', ms: 7200, allowed: 5000, stop: true }, { bar: '9', ms: 6000, allowed: 9000, stop: false }] },
    );
    expect(row.k).toBe('piece');
    expect(row.verdict).toBe('not');
    expect(row.d).toMatchObject({ mode: 'wait', bars: [8, 11], stage: 'rubato', wrong: 1, stops: 1, wk: [['10', 66, 67, 12000]], wt: [['11', 7200, 5000, 1], ['9', 6000, 9000, 0]] });
  });
  it('wiring: wait mode logs the pass and the coach emits it', () => {
    expect(src('src/ui/WaitMode.tsx')).toMatch(/this\.log\.wrongs\.push/);
    expect(src('src/ui/Pieces.tsx')).toMatch(/emitDetail\(waitDetailOf\(/);
  });
});
