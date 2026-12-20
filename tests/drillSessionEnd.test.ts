// S-151: the drills' shared end-of-session summary (engine/drills/sessionEnd.ts) — what rose, what passed, what needs
// work next time, the minutes, accuracy take by take, and never a zero after real practice.
import { describe, expect, it } from 'vitest';
import { drillSummary, drillSummaryWords, shortTitle, type DrillSumTake } from '../src/engine/drills/sessionEnd';

const t0 = Date.parse('2026-12-08T18:00:00Z');
let n = 0;
const take = (o: Partial<DrillSumTake> & { unit: string; tempo: number; clean: boolean }): DrillSumTake => ({
  at: new Date(t0 + ++n * 40_000).toISOString(),
  durMs: 15_000,
  src: 'midi',
  acc: o.clean ? 1 : 0.6,
  title: { en: o.unit, he: o.unit },
  before: 0,
  ...o,
});

describe('the drills end-of-session summary', () => {
  it('names what rose (per item at its note value), what is new, what passed, and what needs work next time', () => {
    n = 0;
    const eighths = { en: 'eighths', he: 'שמיניות' };
    const takes = [
      take({ unit: 'C', per: eighths, before: 72, tempo: 72, clean: true }),
      take({ unit: 'C', per: eighths, before: 72, tempo: 76, clean: true }),
      take({ unit: 'C', per: eighths, before: 72, tempo: 80, clean: false, why: { en: 'One note missed', he: 'פספסת תו אחד' } }),
      take({ unit: 'C', per: eighths, before: 72, tempo: 76, clean: true }),
      take({ unit: 'G', before: 0, tempo: 60, clean: true, passed: true }),
      take({ unit: 'D', before: 66, tempo: 66, clean: false, why: { en: 'A few stops', he: 'היו עצירות' } }),
    ];
    const s = drillSummary(takes);
    expect(s.rose).toEqual([{ title: { en: 'C', he: 'C' }, per: eighths, from: 72, to: 76 }]);
    expect(s.fresh.map((f) => f.to)).toEqual([60]);
    expect(s.passed.map((p) => p.en)).toEqual(['G']);
    // C's last take was clean; D's missed
    expect(s.work).toEqual([{ title: { en: 'D', he: 'D' }, why: { en: 'A few stops', he: 'היו עצירות' } }]);
    expect(s.takes).toBe(6);
    expect(s.clean).toBe(4);
    expect(s.minutes).toBeGreaterThanOrEqual(1);
    // the session graph: one result and tempo per take, in order
    expect(s.strip.map((x) => x.res)).toEqual(takes.map((t) => (t.clean ? 'clean' : 'miss')));
    expect(s.strip.map((x) => x.tempo)).toEqual(takes.map((t) => t.tempo));
    const w = drillSummaryWords(s, 'en');
    expect(w.lines.map((l) => l.text)).toEqual(['C (eighths): ♩72 → ♩76', 'G: first clean at ♩60', 'Passed: G']);
    expect(w.small).toMatch(/^\d+ min · 6 takes · 4 clean$/);
    expect(w.work).toEqual(['D: A few stops']);
    expect(drillSummaryWords(s, 'he').small).toMatch(/דק׳/);
  });

  it('never a zero after real practice: at least 1 min; no "0 clean" — the closest instead', () => {
    n = 0;
    const s = drillSummary([take({ unit: 'C', tempo: 60, clean: false, acc: 0.8 }), take({ unit: 'C', tempo: 60, clean: false, acc: 0.9 })]);
    const w = drillSummaryWords(s, 'en');
    expect(s.minutes).toBe(1);
    expect(w.small).toBe('1 min · 2 takes · closest 90%');
    expect(`${w.small} ${w.lines.map((l) => l.text).join(' ')}`).not.toMatch(/\b0\s*(min|clean|takes?|%|XP)\b/);
  });

  it('untimed (free-time) takes count in the minutes and takes but never as a tempo mark; nothing played → empty', () => {
    n = 0;
    const s = drillSummary([take({ unit: 'C', tempo: 0, clean: true }), take({ unit: 'C', tempo: 0, clean: true })]);
    expect(s.rose).toEqual([]);
    expect(s.fresh).toEqual([]);
    expect(s.takes).toBe(2);
    expect(drillSummaryWords(drillSummary([]), 'en').small).toBe('');
    expect(shortTitle('C major · 1 oct · RH · eighths')).toBe('C major · 1 oct · RH');
  });
});
