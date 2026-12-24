// The first workout's badge card read "Cadences · 0 · ♩60": the key's number in place of its name (seen in the played run, 2026-12-25).
import { describe, expect, it } from 'vitest';
import { factParts, factText } from '../src/engine/badgeText';
import { cleanAt, day, earnedOf, evalOf } from './badgeV14Fixtures';

describe('a badge names its key', () => {
  it('hands together, in both languages, major and minor, the key in its own isolate', () => {
    const e = earnedOf([cleanAt('cadences:cadence-1:0:RL:op0', day(3), 60)], 'F04')!;
    for (const l of ['en', 'he'] as const) expect(factText(e.def, e.fact, l)).toMatch(/ · C · ♩60 · /);
    expect(factParts(e.def, e.fact, 'he').some((p) => p.t === 'name' && p.s === 'C')).toBe(true);
    expect(factText(earnedOf([cleanAt('scales:scale:10:RL:o2', day(3), 60)], 'F04')!.def, earnedOf([cleanAt('scales:scale:10:RL:o2', day(3), 60)], 'F04')!.fact, 'en')).toContain(' · B♭ · ');
  });
  it('no badge of one clean take shows a bare number for its key, and an old record with a number shows none', () => {
    for (const id of ['cadences:cadence-1:0:RL:op0', 'scales:scale:9:R:o1', 'scales:scale:9:RL:o1:m'])
      for (const e of evalOf([cleanAt(id, day(3), 60)]).earned) expect(factText(e.def, e.fact, 'en'), e.key).not.toMatch(/(^| · )\d+( · |$)/);
    const e = earnedOf([cleanAt('cadences:cadence-1:0:RL:op0', day(3), 60)], 'F04')!;
    expect(factText(e.def, { ...e.fact, key: 0 } as never, 'en')).not.toContain(' · 0 · ');
  });
});
