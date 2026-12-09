// AUDIT-UNIFY step 2 (owner 2026-12-06): ONE verdict — clean / almost / not — from the take's continuous measures
// (analyze.ts verdictOf; the tempo reads it through tempoRule stepVerdict; a piece rep through piece/coach repVerdict).
// A principle sweep: no module in scope (the keys drills, the key session, list runs, hands-free, the drill coach, the
// piece coach, Encore / Licks, the daily workout) decides a verdict of its own. Out of scope (the audit's "later"): the
// guitar / bass / drums / voice analysers, the games, My song, the transcribe coach.
import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { ALMOST_SEV, verdictOf, verdictOfStars, VERDICT_PROFILES } from '../src/engine/drills/analyze';
import { floorOf, initPlan, nextTask, recordRep, repVerdict } from '../src/engine/piece/coach';
import { stepVerdict, HOLDS_BACK } from '../src/engine/drills/tempoRule';
import type { Piece } from '../src/engine/piece/score';

const SRC = path.resolve(__dirname, '../src');
const SCOPE = [
  'engine/drills/keyCoach.ts',
  'engine/drills/coach.ts',
  'engine/drills/ladder.ts',
  'engine/drills/stages.ts',
  'engine/drills/licks.ts',
  'engine/drills/rubato.ts',
  'engine/drills/tempoRule.ts',
  'engine/drills/select.ts',
  'engine/piece',
  'engine/encore',
  'engine/workout2.ts',
  'engine/dailyPlan.ts',
  'engine/dailyAllocation.ts',
  'ui/Drills.tsx',
  'ui/DrillTake.tsx',
  'ui/handsFree.tsx',
  'ui/LickTrainer.tsx',
  'ui/encore',
  'ui/Pieces.tsx',
  'ui/App.tsx',
  'ui/PracticeKeys.tsx',
];
function filesOf(rel: string): string[] {
  const p = path.join(SRC, rel);
  if (!fs.existsSync(p)) return [];
  if (fs.statSync(p).isFile()) return [p];
  return fs.readdirSync(p).flatMap((f) => filesOf(path.join(rel, f))).filter((f) => /\.(ts|tsx)$/.test(f));
}

describe('the one verdict (analyze verdictOf)', () => {
  it('timed: every note right and every factor within its limit is clean; 95 % and the almost edge is "almost"', () => {
    expect(verdictOf({ right: 1, wrong: 0, n: 16, worst: 1 })).toBe('clean');
    expect(verdictOf({ right: 1, wrong: 0, n: 16, worst: 1.2 })).toBe('almost');
    expect(verdictOf({ right: 1, wrong: 0, n: 16, worst: ALMOST_SEV + 0.01 })).toBe('not');
    expect(verdictOf({ right: 1, wrong: 0, n: 16, faults: 1 })).toBe('almost');
    expect(verdictOf({ right: 1, wrong: 1, n: 16 })).toBe('almost');
    expect(verdictOf({ right: 0.95, wrong: 1, n: 20 })).toBe('almost');
    expect(verdictOf({ right: 0.94, wrong: 0, n: 20 })).toBe('not');
    expect(verdictOf({ right: 1, stopped: true })).toBe('not');
  });
  it('untimed (the free stage, the untimed drill take): 95 % clean, 80 % "almost"', () => {
    expect(verdictOf({ right: 0.95, profile: 'untimed' })).toBe('clean');
    expect(verdictOf({ right: 0.95, faults: 1, profile: 'untimed' })).toBe('almost');
    expect(verdictOf({ right: 0.8, profile: 'untimed' })).toBe('almost');
    expect(verdictOf({ right: 0.79, profile: 'untimed' })).toBe('not');
  });
  it('pieces gain "almost": 95 % clean, 90 % with the time within the almost edge "almost", stopping a miss', () => {
    expect(VERDICT_PROFILES.piece.clean).toBe(0.95);
    expect(repVerdict({ acc: 0.96, timingOk: true })).toBe('clean');
    expect(repVerdict({ acc: 0.92, timingOk: true })).toBe('almost');
    expect(repVerdict({ acc: 1, timingOk: false, timeSev: 1.3 })).toBe('almost');
    expect(repVerdict({ acc: 1, timingOk: false, timeSev: 2 })).toBe('not');
    expect(repVerdict({ acc: 1, timingOk: false })).toBe('not');
    expect(repVerdict({ acc: 0.99, timingOk: true, stopped: true })).toBe('not');
    expect(repVerdict({ acc: 0.85, timingOk: true })).toBe('not');
  });
  it('stars (the phrase take): 3 clean, 2 "almost", fewer not', () => {
    expect([3, 2, 1, 0].map(verdictOfStars)).toEqual(['clean', 'almost', 'not', 'not']);
  });
  it('the tempo reads the verdict one way (stepVerdict): a miss graded hold is held like "almost"', () => {
    expect(stepVerdict({ verdict: 'clean' }, null)).toBe('clean');
    expect(stepVerdict({ verdict: 'almost' }, null)).toBe('almost');
    expect(stepVerdict({ verdict: 'not' }, { grade: 'hold' })).toBe('almost');
    expect(stepVerdict({ verdict: 'not' }, { grade: 'one' })).toBe('miss');
    expect(stepVerdict({ verdict: 'not', slip: true }, null)).toBe('almost');
    expect(stepVerdict({ verdict: 'not', oneHand: { hand: 'L', played: 'clean' } }, null)).toBe('almost');
  });
  it('a piece passage: "almost" holds, the HOLDS_BACK-th in a row steps back one mark; the focus holds on "almost" too', () => {
    const p: Piece = { title: 't', composer: '', bars: Array.from({ length: 8 }, (_, i) => ({ start: i * 4, beats: 4 })), notes: Array.from({ length: 32 }, (_, i) => ({ beat: i, pitch: 60 + (i % 8), dur: 1, hand: 'R' })), meter: 4, fifths: 0 } as unknown as Piece;
    // owner 2026-12-09 (piece coach): never below the passage's musical floor (≤ 80 % of the target) — at ♩100 this
    // quarter-note passage starts AT its floor (♩80), where a step back has nowhere to go; at ♩300 it starts above it
    let s = initPlan(p, { target: 300 }, '2026-12-07');
    const t = nextTask(s)!;
    expect(t.tempo).toBeGreaterThan(floorOf(s, t));
    const tempos: number[] = [];
    for (let k = 0; k < HOLDS_BACK; k++) {
      const r = recordRep(s, nextTask(s)!, { acc: 0.92, timingOk: true, errorBar: 1 }, new Date());
      s = r.state;
      tempos.push(nextTask(s)!.tempo);
    }
    expect(tempos.slice(0, HOLDS_BACK - 1)).toEqual(Array(HOLDS_BACK - 1).fill(t.tempo));
    expect(tempos[HOLDS_BACK - 1]).toBeLessThan(t.tempo);
  });
});

describe('sweep: no verdict of its own outside analyze.ts (keys / piano scope)', () => {
  it('no hand-made clean / almost / not in the modules in scope', () => {
    const banned: [RegExp, string][] = [
      [/\?\s*'clean'\s*:[^;]*\?\s*'almost'/, 'a three-way verdict by hand'],
      [/'clean'\s*:\s*'not'/, 'a pass / fail verdict by hand'],
      [/\b(?:acc|accuracy)\s*>=\s*(?:CLEAN_ACC|0\.95?)\s*&&[^;]*(?:timingOk|stopped|\.ok\b)/, 'a piece clean by hand (use repVerdict / repClean)'],
      [/verdict === 'almost' \|\| noPen/, 'a key-session remap (use stepVerdict)'],
      [/stars === 3 \? 'clean'/, 'stars to a verdict by hand (use verdictOfStars)'],
      [/\bNEAR_ACC\b/, 'the piece near miss share (the one verdict\'s "almost")'],
    ];
    const bad: string[] = [];
    for (const f of SCOPE.flatMap(filesOf)) {
      fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((l, i) => {
        if (/^\s*(\/\/|\*)/.test(l)) return;
        for (const [re, why] of banned) if (re.test(l)) bad.push(`${path.relative(SRC, f)}:${i + 1} (${why}): ${l.trim().slice(0, 110)}`);
      });
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
});
