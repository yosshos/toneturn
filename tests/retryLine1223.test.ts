// Played run of 2026-12-23: a missed improvisation take at its written start said "A little slower." / "Slower." and the next take
// came at the same ♩60 (and ♩54). The words and the next tempo are one decision: retryStep's tempo, said by retryLine.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { retryLine, RUN_LINES } from '../src/engine/drills/coachPhrases';
import { missGrade, missGradeLine, retryStep } from '../src/engine/tempo/step';
import { hfFresh, hfStep } from '../src/ui/handsFree';
import type { TakeMetrics } from '../src/engine/drills/types';

const SLOWER = /slower|לאט/i;
const ML = { en: '3 wrong notes', he: '3 צלילים שגויים' };
const miss = (acc: number, bpm: number, verdict: 'not' | 'almost' = 'not') => ({ verdict, accuracy: acc, wrong: Math.round((1 - acc) * 16), missing: 0, hesitations: 0, nps: (bpm * 2) / 60, bpm, worst: 2 }) as unknown as TakeMetrics;

describe('a missed take in a list run: the words follow the tempo', () => {
  it('every grade, at, over and under the written start: "slower" exactly when the next tempo is lower', () => {
    for (const start of [60, 80]) for (const bpm of [54, 60, 72, 100]) for (const acc of [0.95, 0.8, 0.6, 0.2]) for (const v of ['not', 'almost'] as const) {
      const m = miss(acc, bpm, v);
      const g = v === 'almost' ? null : missGrade(m, { nps: (bpm * 2) / 60, start: (start * 2) / 60 });
      let run = null as Parameters<typeof retryStep>[0];
      let at = bpm;
      for (let k = 0; k < 3; k++) {
        const r = retryStep(run, 'x', at, v, g, { npb: 2, start, stay: true });
        const l = retryLine(ML, { from: at, to: r.bpm, grade: g?.grade, almost: v === 'almost', gl: g ? missGradeLine(g, r.bpm) : null });
        const lower = r.bpm < at;
        const tag = `♩${at} → ♩${r.bpm}, start ♩${start}, ${v} ${g?.grade}: ${l.en}`;
        expect(['slower', 'back'].includes(r.step), tag).toBe(lower);
        if (!lower) {
          expect(l.en, tag).not.toMatch(SLOWER);
          expect(l.he, tag).not.toMatch(SLOWER);
          expect(l.en, tag).toMatch(/again|once more/i);
          expect(l.he, tag).toMatch(/שוב/);
        } else expect(l.en, tag).toMatch(/slower|back to/i);
        run = r.run;
        at = r.bpm;
      }
    }
  });
  it('the played run: missed at the written ♩60, and at ♩54 under it, it stays and says so', () => {
    for (const bpm of [60, 54]) {
      const r = hfStep(miss(0.6, bpm), { raise: null, mem: { current: hfFresh() }, itemId: 'stage', bpm, start: 60 });
      expect(r.bpm ?? bpm).toBe(bpm);
      expect(r.line.en).toMatch(/Once more, same tempo\.$/);
      expect(r.line.he).toMatch(/שוב, באותו טמפו\.$/);
    }
  });
  it('no screen picks the slower words itself', () => {
    for (const f of ['Drills.tsx', 'handsFree.tsx']) {
      const src = readFileSync(`src/ui/${f}`, 'utf8');
      expect(src, f).toContain('retryLine(');
      expect(src, f).not.toMatch(/RUN_LINES\.(littleSlower|slower|sameTempo)\b/);
    }
    expect(RUN_LINES.sameTempo(ML).en).toBe('3 wrong notes. Once more, same tempo.');
  });
});
