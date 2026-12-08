// SPEC-PRACTICE-INTELLIGENCE §5.2 (S-051): challenge takes — at most 2 a session, none in the last 5 minutes, the second
// kept for minute 8 on. One rule for the key session and the family coach (keyCoach chalWindowOk).
import { describe, expect, it } from 'vitest';
import { CHAL_MAX, chalWindowOk } from '../src/engine/drills/keyCoach';

const t0 = Date.UTC(2026, 11, 8, 9, 0, 0);
const at = (min: number) => t0 + min * 60_000;

describe('chalWindowOk', () => {
  it('lets the first challenge come early', () => {
    expect(chalWindowOk(0, t0, at(2), 30)).toBe(true);
  });
  it('keeps the second for minute 8 on', () => {
    expect(chalWindowOk(1, t0, at(5), 30)).toBe(false);
    expect(chalWindowOk(1, t0, at(8), 30)).toBe(true);
  });
  it('never more than CHAL_MAX in a session', () => {
    expect(chalWindowOk(CHAL_MAX, t0, at(12), 30)).toBe(false);
  });
  it('none in the last 5 minutes', () => {
    expect(chalWindowOk(0, t0, at(25.5), 30)).toBe(false);
    expect(chalWindowOk(0, t0, at(24), 30)).toBe(true);
    // a 12-minute coach session: nothing after minute 7
    expect(chalWindowOk(0, t0, at(7.5), 12)).toBe(false);
  });
});
