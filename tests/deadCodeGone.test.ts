// Ledger audit 2026-12-19: code with no caller is deleted, and stays deleted.
//  * courseSocial.courseLevel / courseLevels (the pp…ff level of a course from the old ratings): the v2 level readers
//    (progressModel.courseLevel, courseLevelsPayload) are the only course level; the friends' pp…ff names are only read.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('dead code stays deleted', () => {
  it('courseSocial has no courseLevel / courseLevels / CourseLevel', () => {
    const src = readFileSync(new URL('../src/engine/courseSocial.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/\bexport (function|const|interface) (courseLevel|courseLevels|CourseLevel)\b/);
  });
});
