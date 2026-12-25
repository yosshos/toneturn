// The result line of a clean take whose dynamics and touch missed (hostile classical review, finding 1): the graders knew, the screen
// said only "Clean. All 598 notes". Now the line names what was missed and where, in plain words; nothing is decided by it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { PlayedNote, TouchLine, TouchReport } from '../src/engine/drills/types';
import { touchMissLine, plainTouchMiss } from '../src/engine/piece/touchLayer';

const bars = { bars: Array.from({ length: 30 }, (_, i) => ({ number: String(i), start: i * 4, beats: 4, sig: [4, 4] as [number, number] })) };
const ln = (id: TouchLine['id'], ok: boolean, en: string, he: string, extra: Partial<TouchLine> = {}): TouchLine => ({ id, ok, text: { en, he }, ...extra });

describe('the dynamics said in plain words', () => {
  it('"p played f" over bars 13-16 is "marked soft and came out loud"', () => {
    const l = ln('zones', false, 'Bars 13–16: p played f', 'תיבות 13–16: p נוגן f');
    expect(plainTouchMiss(l, bars, 0, 'en')).toBe('Bars 13–16 are marked soft (p) and came out loud (f).');
    expect(plainTouchMiss(l, bars, 0, 'he')).toBe('תיבות ⁦13–16⁩ כתובות רך (p) ויצאו חזק (f).');
  });
  it('a contrast that did not come: the pp was not softer than the p before it', () => {
    const l = ln('zones', false, 'Bars 17–18: the pp was not softer than the p before it', 'תיבות 17–18: ה־pp לא היה רך יותר מה־p שלפניו');
    expect(plainTouchMiss(l, bars, 0, 'en')).toBe('Bars 17–18 are marked softer (pp after p) and came out no softer.');
    expect(plainTouchMiss(l, bars, 0, 'he')).toBe('תיבות ⁦17–18⁩ כתובות רכות יותר (pp אחרי p) ויצאו באותה עוצמה.');
  });
});

describe('touchMissLine: only what was measured, never an aim in numbers', () => {
  const rep = (lines: TouchLine[], extra: Partial<TouchReport> = {}): TouchReport => ({ lines, marks: [], spans: [], ...extra });
  it('names the first failed graded line after "The notes are right."', () => {
    const t = rep([ln('zones', true, 'Levels held', 'x'), ln('hair', false, 'Bars 7–8: crescendo did not grow', 'תיבות 7–8: הקרשנדו לא גדל', { aim: { en: 'the written way', he: 'x' } })]);
    expect(touchMissLine(t, 5, false, bars, 0)).toEqual({ en: 'The notes are right. Bars 7–8: crescendo did not grow.', he: expect.stringMatching(/^הצלילים נכונים\. תיבות 7–8/) });
  });
  it('null when every graded line passed, or there is no report', () => {
    expect(touchMissLine(rep([ln('zones', true, 'Levels held', 'x')]), 5, false, bars, 0)).toBeNull();
    expect(touchMissLine(undefined, 5, false, bars, 0)).toBeNull();
  });
  it('a pedal that left no trace in the take is not named (a keyboard may have none); a pedal that was used badly is', () => {
    const miss = ln('pedal', false, 'Press the pedal at each change', 'x');
    expect(touchMissLine(rep([miss], { pedal: [{ beat: 0, ok: false, why: 'no-down' }, { beat: 4, ok: false, why: 'no-up' }] }), 5, false, bars, 0)).toBeNull();
    expect(touchMissLine(rep([miss], { pedal: [{ beat: 0, ok: true }, { beat: 4, ok: false, why: 'blur' }] }), 5, false, bars, 0)?.en).toMatch(/^The notes are right\. Press the pedal/);
  });
});

describe('Chopin Op. 28 No. 4 played all loud and cut short (the reviewer\'s dry run): the line says what and where', () => {
  const p = parseMusicXml(readFileSync('src/content/library/chopin-28-04.musicxml', 'utf-8'));
  const bpm = 54;
  const d = chunkDrill(p, 'chopin-28-04', 12, 19, bpm);
  const loud: PlayedNote[] = d.notes.map((n) => {
    const on = expTimeMs(d, n.beat, bpm);
    return { pitch: n.pitch, on, off: on + 250, vel: 100 };
  });
  const m = analyzeTake(d, bpm, loud, { latencyMs: 0, velMin: 20, velMax: 110 });
  it('the take\'s notes are all there and the touch layer measured the dynamics', () => {
    expect(m.accuracy).toBe(1);
    expect(m.touch?.lines.some((l) => !l.ok)).toBe(true);
  });
  it('and the result line names it, with the bars', () => {
    const r = touchMissLine(m.touch, 5, true, p, 12);
    expect(r?.en).toMatch(/^The notes are right\. /);
    expect(r?.en).toMatch(/[Bb]ars? \d/);
    // no jargon of numbers to reach
    expect(r?.en).not.toMatch(/aim|step \d/);
    // the reviewer's dry run: p over pp did not come
    expect(r?.en).toBe('The notes are right. Bars 13–16 are marked louder (p after pp) and came out no louder.');
    expect(r?.he).toBe('הצלילים נכונים. תיבות ⁦13–16⁩ כתובות חזקות יותר (p אחרי pp) ויצאו באותה עוצמה.');
    expect(r?.he).toMatch(/^הצלילים נכונים\. /);
  });
});
