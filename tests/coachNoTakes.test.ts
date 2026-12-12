// No discouraging zeros (owner 2026-11-29): a drills session stopped before its first take never closes with
// "0 clean of 0" — By topic and the key session (ksSummary) alike say a neutral line instead.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { coachStart, NO_TAKES_LINE, summary } from '../src/engine/drills/coach';
import { keySessionLadder } from '../src/engine/drills/stages';
import type { FamilyDef } from '../src/engine/drills/generate';

const T0 = Date.parse('2026-12-12T10:00:00');
const zero = /\b0 clean\b|0 נקיים|of 0\b|מתוך 0/;

describe('a session with no take closes without a zero', () => {
  it('By topic: the neutral line', () => {
    const fam = families('piano').find((f) => f.levels.length > 2)!;
    const c = coachStart(fam, {}, 'fifths-up', T0, { noProbe: true });
    const l = summary(fam, c, { en: '', he: '' });
    expect(l).toEqual(NO_TAKES_LINE);
    expect(`${l.en} ${l.he}`).not.toMatch(zero);
  });
  it('the key session: the neutral line, not ksSummary\'s count', () => {
    const fam = keySessionLadder(families('piano'), 0, 'major', 3, {}, { instrument: 'piano', now: T0 } as never) as FamilyDef;
    const c = coachStart(fam, {}, 'fifths-up', T0, { noProbe: true });
    expect(c.ks).toBeTruthy();
    const l = summary(fam, c, { en: '', he: '' });
    expect(`${l.en} ${l.he}`).not.toMatch(zero);
    expect(l.en).toBe(NO_TAKES_LINE.en);
  });
});
