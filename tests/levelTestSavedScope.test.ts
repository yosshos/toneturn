// Owner 2026-12-22: "Improvisation level test" offered "Continue the test" though none had been started: the course's
// unfinished test was read for every scope, and a new area test wrote over it. Each scope keeps a save of its own.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TestState } from '../src/engine/levelTest/run';
import type { Scope } from '../src/engine/levelTest/types';
import { loadSavedTest, ltKey, saveTest } from '../src/ui/levelTestSaved';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
const st = (scope: Scope, takes: number) => ({ v: 1, scope, takes, done: false }) as unknown as TestState;
const COURSE: Scope = { kind: 'course' };
const IMPROV = { kind: 'area', areas: ['improv'] } as Scope;

describe('the saved level test belongs to its scope', () => {
  beforeEach(() => store.clear());
  it('an unfinished course test is not the improvisation test, and survives one', () => {
    saveTest('keys', st(COURSE, 7));
    expect(loadSavedTest('keys', IMPROV)).toBeNull();
    saveTest('keys', st(IMPROV, 1));
    expect(loadSavedTest('keys', IMPROV)!.takes).toBe(1);
    expect(loadSavedTest('keys')!.takes).toBe(7);
    saveTest('keys', null, IMPROV);
    expect(loadSavedTest('keys', IMPROV)).toBeNull();
    expect(loadSavedTest('keys')!.takes).toBe(7);
  });
  it('an area test saved under the old key resumes in its own scope only, and is cleared for good', () => {
    store.set(ltKey('keys'), JSON.stringify(st(IMPROV, 3)));
    expect(loadSavedTest('keys')).toBeNull();
    expect(loadSavedTest('keys', IMPROV)!.takes).toBe(3);
    saveTest('keys', null, IMPROV);
    expect(loadSavedTest('keys', IMPROV)).toBeNull();
  });
});
