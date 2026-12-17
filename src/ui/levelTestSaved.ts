// SPEC-LEVEL-TEST-ADAPTIVE §5.4: the saved instrument level test of a course (resumable after Back, reload or a
// sitting's end): the runner saves it before each probe; the Today resume card reads it.
import type { CourseId } from '../engine/courses';
import type { TestState as LtState } from '../engine/levelTest/run';

/** §5.4: the saved test of a course (resumable after Back, reload or a sitting's end). */
export const ltKey = (course: CourseId) => `tt:levelTest2:${course}`;
export function loadSavedTest(course: CourseId): LtState | null {
  try {
    const raw = localStorage.getItem(ltKey(course));
    const v = raw ? (JSON.parse(raw) as LtState) : null;
    return v && v.v === 1 && !v.done ? v : null;
  } catch {
    return null;
  }
}
export const saveTest = (course: CourseId, st: LtState | null) => {
  try {
    if (st && !st.done) localStorage.setItem(ltKey(course), JSON.stringify(st));
    else localStorage.removeItem(ltKey(course));
  } catch {
    /* storage full: the test still runs */
  }
};
