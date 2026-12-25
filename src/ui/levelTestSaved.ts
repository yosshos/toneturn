// SPEC-LEVEL-TEST-ADAPTIVE §5.4: the saved instrument level test of a course (resumable after Back, reload or a
// sitting's end): the runner saves it before each probe; the Today resume card reads it.
import type { CourseId } from '../engine/courses';
import type { TestState as LtState } from '../engine/levelTest/run';
import type { Scope } from '../engine/levelTest/types';
import type { LevelTestResult } from './levelTestWrite';

/** A finished part (or test) handed over to be written: its result, and whether a whole-course test is complete (its bonus). */
export type PartWrite = (result: LevelTestResult, whole: boolean) => void | Promise<unknown>;
/**
 * The one writer of a level test's parts, every course (owner: progress is never lost). A part's placement is written the moment the
 * part ends, once; the buttons after it only lead on. It was written by "Start practicing" on the result page, so leaving that
 * page by Back, the menu, a reload or by closing lost it (reviewer 3, 2026-12-25: 13 areas at Level 8, and Progress said Level 0).
 * The promise is the write's: the saved test is dropped only after it. `st`: the state the part ended in; the same end (the part's screen, then its result) is one write.
 */
export function partWriter(write: PartWrite): (st: Pick<LtState, 'takes' | 'units'>, result: () => LevelTestResult, whole: boolean) => Promise<unknown> {
  let last: string | null = null;
  let running: Promise<unknown> = Promise.resolve();
  return (st, result, whole) => {
    const key = `${st.takes}|${Object.keys(st.units).length}|${whole ? 1 : 0}`;
    // (a part already written, then "Done" on it: the same takes; only a whole test's end may add its bonus)
    if (st.takes < 1 || key === last) return running;
    last = key;
    running = Promise.resolve(write(result(), whole));
    return running;
  };
}

/** What a test covers, as a key: the whole course (''), or its areas / units. */
const scopeId = (s?: Scope): string => (!s || s.kind === 'course' ? '' : `:${s.kind}:${[...(s.kind === 'area' ? s.areas : s.units)].sort().join(',')}`);
/** §5.4: the saved test of a course and scope. Owner 2026-12-22: each scope has a save of its own — the improvisation test
 *  offered "Continue" on the unfinished piano test, and its Start would have dropped that test's progress. */
export const ltKey = (course: CourseId, scope?: Scope) => `tt:levelTest2:${course}${scopeId(scope)}`;
export function loadSavedTest(course: CourseId, scope?: Scope): LtState | null {
  // (a partial test saved before the scopes had keys sits under the course's key: read only for its own scope)
  for (const k of new Set([ltKey(course, scope), ltKey(course)])) {
    try {
      const raw = localStorage.getItem(k);
      const v = raw ? (JSON.parse(raw) as LtState) : null;
      if (v && v.v === 1 && !v.done && scopeId(v.scope) === scopeId(scope)) return v;
    } catch {
      /* unreadable: no saved test */
    }
  }
  return null;
}
/** Save a test under its own scope; null clears that scope's save (never another test's). */
export const saveTest = (course: CourseId, st: LtState | null, scope: Scope | undefined = st?.scope) => {
  try {
    if (st && !st.done) localStorage.setItem(ltKey(course, scope), JSON.stringify(st));
    else {
      const old = loadSavedTest(course, scope);
      localStorage.removeItem(ltKey(course, scope));
      // (its old copy under the course's key goes too, or it would be offered again)
      if (old && scopeId(scope) && loadSavedTest(course, scope)) localStorage.removeItem(ltKey(course));
    }
  } catch {
    /* storage full: the test still runs */
  }
};
