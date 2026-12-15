// Every built-in lick states where it comes from (audit 2026-12-14); a new lick must declare its origin, and the list of
// licks with an unclear rule origin may only shrink.
import { describe, expect, it } from 'vitest';
import { LICKS } from '../src/engine/licks';
import { FLAGGED, LICK_ORIGINS, RETIRED_LICKS } from '../src/content/lickOrigins';

describe('lick origins', () => {
  it('every built-in lick has an origin, and every origin names a lick', () => {
    expect(LICKS.map((l) => l.id).filter((id) => !LICK_ORIGINS[id])).toEqual([]);
    expect(Object.keys(LICK_ORIGINS).filter((id) => !LICKS.some((l) => l.id === id))).toEqual([]);
  });
  it('the flagged list (rule origin unclear) only shrinks (now empty)', () => {
    expect(FLAGGED).toEqual([]);
  });
  it('retired licks are no longer served and have no origin', () => {
    expect(RETIRED_LICKS).toEqual([]);
    expect(LICKS.find((l) => l.id === 'barry-trip')?.ctx).toBe('dominant');
    for (const id of RETIRED_LICKS) { expect(LICKS.some((l) => l.id === id)).toBe(false); expect(LICK_ORIGINS[id]).toBeUndefined(); }
  });
});
