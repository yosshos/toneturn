// 0.151.2 (owner: "Start · 30 min does nothing"): the teacher block on Today. The class list marks only lessons done,
// so drill assignments stayed "open" there after a passing take; the block opened them as lessons (openAssignment knows
// lessons only) and Start did nothing. Now: passed homework drops out (no block when none is left, its minutes go back),
// the block opens its assignment as the homework card does, and a block that can't open is skipped with a note.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { openTeacherWork, teacherItems, teacherPick, teacherToday, total, withTeacher, type Block } from '../src/engine/workout2';

const DAY = '2026-12-01';
const src = (p: string) => readFileSync(p, 'utf8');
// the owner's class today: six drill assignments (all with the lesson id "drill"), five passed
const classList = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map((id, k) => ({ id, lessonId: 'drill', dueOn: `2026-11-2${6 + Math.min(k, 3)}` }));
const rest: Block[] = [
  { id: 'da-path', target: { kind: 'path' }, minutes: 6 },
  { id: 'da-tech', target: { kind: 'keys' }, minutes: 12 },
  { id: 'da-improv', target: { kind: 'improv' }, minutes: 12 },
];

describe('the teacher block serves only open homework (0.151.2)', () => {
  it('passed assignments drop out; the block keys them by the assignment id, not the shared lesson id', () => {
    const open = openTeacherWork(classList, new Set(['a1', 'a2', 'a3', 'a4', 'a6']));
    expect(open.map((a) => a.id)).toEqual(['a5']);
    const tp = teacherToday(teacherItems(open), DAY, 30)!;
    expect(tp.ids).toEqual(['a5']);
    expect(teacherPick(open, tp.ids)?.id).toBe('a5');
    // a run saved before 0.151.2 holds lesson ids: still found
    expect(teacherPick(open, ['drill'])?.id).toBe('a5');
    // nothing it serves is open any more: no pick (it never falls back to someone else's assignment)
    expect(teacherPick(open, ['a1'])).toBeNull();
  });
  it('all homework passed: no teacher block, and its minutes go back to the plan', () => {
    const open = openTeacherWork(classList, new Set(classList.map((a) => a.id)));
    const tp = teacherToday(teacherItems(open), DAY, 30);
    expect(tp).toBeNull();
    const withOld = withTeacher(rest, { minutes: 15, extend: 0, ids: ['a5'] });
    expect(withOld[0].target.kind).toBe('teacher');
    const now = withTeacher(withOld, tp);
    expect(now.some((b) => b.target.kind === 'teacher')).toBe(false);
    expect(total(now)).toBe(total(rest));
  });
});

describe('Start always opens something (source guards)', () => {
  const app = src('src/ui/App.tsx');
  it('the teacher block opens its assignment as the homework card does (any kind), from the open list', () => {
    expect(app).toMatch(/const a = teacherPick\(assignedOpen, tg\.ids\)/);
    expect(app).toMatch(/item \? openAssignItem\(item\) : openAssignment\(a\.lessonId\)/);
    expect(app).toMatch(/const openAssignItem = \(a: AssignItem\): boolean =>/);
    expect(app).toMatch(/const openAssignment = \(id: string\): boolean =>/);
  });
  it('a block that does not open (false or a throw) is skipped with a note, and the run goes on', () => {
    expect(app).toMatch(/if \(opened === false\) skipBlock\(r,/);
    expect(app).toMatch(/const skipBlock = \(r: WorkoutRun, why: string\) => \{[\s\S]{0,600}setRunNote\([\s\S]{0,300}const nr = nextBlock\(r\);[\s\S]{0,80}saveRun\(nr\);[\s\S]{0,60}if \(!nr\.finished\) runCurrent\(nr\);/);
    expect(app).toMatch(/data-run-note="1"/);
  });
});
