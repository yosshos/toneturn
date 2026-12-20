// AUDIT-UNIFY step 5 (owner 2026-12-06): ONE record model for every progress display (itemStatus.ts: bestBpmOf,
// reachedAt, rungOf, tempoShare, heatLevel; keyIndex measure / shownStatus for the key cards). A principle sweep: the
// Drills heat cells, the lick and Encore key grids and rungs, the stage strip's bar, the key cards and the piece's bar
// mastery never read the record by hand. Out of scope (the audit's "later"): DrumGame, Run Catcher, TeacherLoop,
// the Encore challenge screen.
import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { bestBpmOf, heatLevel, reachedAt, rungOf, tempoShare } from '../src/engine/drills/itemStatus';
import { shownStatus } from '../src/engine/drills/keyIndex';
import type { ItemState } from '../src/engine/drills/types';

const SRC = path.resolve(__dirname, '../src');
const SCOPE = ['ui/Drills.tsx', 'engine/licks.ts', 'engine/encore/phrase.ts', 'ui/encore/EncoreRun.tsx', 'ui/PracticeKeys.tsx', 'ui/StageStrip.tsx', 'engine/piece/coach.ts', 'engine/piece/summary.ts', 'ui/VocabLicks.tsx', 'ui/lickShared.tsx'];

describe('the one record model (itemStatus)', () => {
  it('best clean tempo, reached at 95 %, rungs, the share toward a target (full only at it), the heat cell', () => {
    const st = { cleanBpm: 90, goalBpm: 100, passLog: [{ at: '', bpm: 96 }] } as unknown as ItemState;
    expect(bestBpmOf(st)).toBe(96);
    expect(bestBpmOf(undefined)).toBe(0);
    expect(reachedAt(95, 100)).toBe(true);
    expect(reachedAt(94, 100)).toBe(false);
    expect(reachedAt(0, 0)).toBe(false);
    expect(rungOf(96, [60, 80, 100, 120])).toBe(3);
    expect(tempoShare(99, 100)).toBeLessThan(1);
    expect(tempoShare(100, 100)).toBe(1);
    expect(tempoShare(3, 5, 2)).toBeCloseTo(1 / 3, 9);
    expect([undefined, { cleanBpm: 0, goalBpm: 100 }, { cleanBpm: 70, goalBpm: 100 }, { cleanBpm: 80, goalBpm: 100 }, { cleanBpm: 95, goalBpm: 100 }].map((x) => heatLevel(x as ItemState))).toEqual([0, 0, 1, 2, 3]);
  });
  it('a key practised is never shown "untried" (never an empty state after real practice)', () => {
    expect(shownStatus({ status: 'untried', takes: 3 })).toBe('weak');
    expect(shownStatus({ status: 'untried', takes: 0 })).toBe('untried');
  });
});

describe('sweep: no progress display reads the record by hand (keys / piano scope)', () => {
  it('no copy of the best tempo, the 95 % share, the heat levels or the share toward a target', () => {
    const banned: [RegExp, string][] = [
      [/Math\.max\(\s*\w+(?:\(\))?\.cleanBpm \?\? 0,\s*\.\.\.\(\w+(?:\(\))?\.passLog/, 'bestBpmOf'],
      [/>=\s*(?:\(?[\w.]+(?: as number\))?)\s*\*\s*0\.95\b/, 'reachedAt (the pass share)'],
      [/cleanBpm\s*>=\s*[\w.]+\s*\*\s*0\.(?:95|8)\b/, 'heatLevel'],
      [/Math\.min\(\s*100,\s*\(\(/, 'tempoShare'],
      [/status === 'untried' && \w+\.takes > 0/, 'shownStatus'],
    ];
    const bad: string[] = [];
    for (const rel of SCOPE) {
      const f = path.join(SRC, rel);
      fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((l, i) => {
        if (/^\s*(\/\/|\*)/.test(l)) return;
        for (const [re, why] of banned) if (re.test(l)) bad.push(`${rel}:${i + 1} (${why}): ${l.trim().slice(0, 110)}`);
      });
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
});
