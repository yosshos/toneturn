// Owner 2026-12-22: the free-time take of a right-hand item, played with both hands as the staff draws them (the left hand
// grey, "shown only"), stored 17 right of 17 and 17 wrong, five times, and the line said "17 of 17 notes right; aim all 17".
//   S1 a note of the shown-only hand is never wrong, in free time and on the click (one rule: analyze.ts otherHandsNote);
//   S2 a real wrong note still is;
//   S3 a not-clean line about notes never says every note was right: it names the extra notes.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, firstSpecDrill } from '../src/engine/drills/plan';
import { alongOf, oneHandOf, withOtherHand } from '../src/engine/drills/otherHand';
import { analyzeFree, hasRubato } from '../src/engine/drills/rubato';
import { analyzeTake } from '../src/engine/drills/analyze';
import { missWhy } from '../src/engine/diagnose/missWhy';
import type { Drill, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

const drills = (() => {
  const by = new Map<string, Drill>();
  for (const f of families('piano'))
    for (const l of f.levels)
      l.specs.forEach((_, i) => {
        const d = firstSpecDrill(l, i, 'fifths-up');
        if (d && oneHandOf(d) && alongOf(d).length && hasRubato(d)) by.set(d.itemId, d);
      });
  return [...by.values()];
})();
/** Both hands as drawn, at ♩ = bpm; the shown hand `late` ms behind (hands a little apart). */
const both = (d: Drill, bpm: number, late: number): PlayedNote[] => {
  const ms = 60_000 / bpm;
  const own = d.notes.map((n) => ({ pitch: n.pitch, on: n.beat * ms, off: (n.beat + n.dur * 0.9) * ms, vel: 70 }));
  const at = new Set(own.map((n) => `${n.pitch}@${Math.round(n.on)}`));
  // (one key, one strike: a unison is not struck twice)
  const other = alongOf(d).filter((n) => !at.has(`${n.pitch}@${Math.round(n.beat * ms)}`)).map((n) => ({ pitch: n.pitch, on: n.beat * ms + late, off: (n.beat + (n.dur ?? 1) * 0.9) * ms + late, vel: 60 }));
  return [...own, ...other].sort((a, b) => a.on - b.on);
};

describe('the hand the staff only shows', () => {
  it('S1, the owner’s take: five fingers, right hand asked, both hands played in free time', () => {
    const five = drills.find((d) => d.itemId === 'fingers:five:0:R')!;
    for (const late of [0, 35, 120]) {
      const m = analyzeFree(five, both(five, 55, late));
      expect([m.accuracy, m.wrong, m.verdict], `${late} ms`).toEqual([1, 0, 'clean']);
    }
  });
  it('S1: every one-hand piano item, in free time and on the click', () => {
    expect(drills.length).toBeGreaterThan(20);
    const bad: string[] = [];
    for (const d of drills) {
      for (const late of [0, 90]) {
        const f = analyzeFree(d, both(d, 60, late));
        if (f.wrong > 0) bad.push(`${d.itemId} free (${late} ms): ${f.wrong} wrong`);
      }
      const t = analyzeTake(withOtherHand(d), 60, both(d, 60, 0), undefined);
      if (t.wrong > 0) bad.push(`${d.itemId} on the click: ${t.wrong} wrong`);
    }
    expect(bad).toEqual([]);
  });
  it('S2: a wrong note of the asked hand is still wrong', () => {
    const five = drills.find((d) => d.itemId === 'fingers:five:0:R')!;
    const p = both(five, 55, 0);
    // (three of them: one slip in 17 is within the frozen clean line)
    const m = analyzeFree(five, [...p, ...[3, 6, 9].map((i) => ({ pitch: five.notes[i].pitch + 1, on: five.notes[i].beat * (60_000 / 55) + 200, off: five.notes[i].beat * (60_000 / 55) + 300, vel: 70 }))]);
    expect(m.wrong).toBe(3);
    expect(m.verdict).not.toBe('clean');
  });
  it('S3: never "n of n notes right" beside a not-clean reason about notes', () => {
    for (const n of [1, 4, 17, 60])
      for (const right of [0, 1, Math.floor(n / 2), n - 1, n].filter((r) => r <= n))
        for (const extra of [0, 1, 2, n, 2 * n]) {
          const missing = n - right;
          if (!missing && !extra) continue;
          const m = { verdict: 'almost', wrong: extra, missing, hesitations: 0, accuracy: right / n, perNote: Array.from({ length: n }, (_, i) => ({ ok: i < right })) } as unknown as TakeMetrics;
          const w = missWhy(m);
          for (const s of [w.en, w.he]) {
            expect(s, `${right}/${n} +${extra}`).not.toMatch(new RegExp(`(^|\\D)${n} (of|מתוך) ${n}(\\D|$)`));
            expect(s).not.toMatch(/(^|\D)0 /);
          }
          if (right === n) {
            expect(w.en).toBe(`${extra === 1 ? 'One extra note' : `${extra} extra notes`}; aim only the written notes`);
            expect(w.aim).not.toBeNull();
          }
        }
    // the free-time grader's own line, the same words
    const five = drills.find((d) => d.itemId === 'fingers:five:0:R')!;
    const p = both(five, 55, 0);
    const m = analyzeFree(five, [...p, ...[0, 1, 2].map((i) => ({ pitch: 90 + i, on: 400 + 900 * i, off: 500 + 900 * i, vel: 70 }))]);
    // (SPEC-TAKE-VERDICT §2: how many errors, and the first by kind and place)
    expect(m.why.en).toMatch(/^3 errors: an extra \S+, bar 1$/);
    expect(missWhy(m).en).toBe(m.why.en);
  });
});
