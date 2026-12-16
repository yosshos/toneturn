// External jazz grades of titled tunes (SPEC-STANDARDS-LIBRARY v1.9 section 1.4, owner 2026-12-17): where a jazz exam body
// lists a tune at grade 6-8, the tune's level is at least that grade (grade N = level N). Only the jazz lists of grades 6-8
// count: ABRSM Jazz Performance Grades (from 2026) and the LCM jazz piano grades. Never the arrangement grades 1-5, never a
// classical or popular piano syllabus, never a list of "an own tune on the changes". Each row was read from the opened list
// (checked 2026-12-17); a tune absent here has no such listing found.

export interface ExternalGrade {
  /** 6-8 */
  grade: number;
  /** The list and the place on it. */
  source: string;
}

const ABRSM = 'ABRSM Jazz Performance Grades from 2026, Jazz Piano syllabus (Sept 2025)';
const LCM = 'LCM Jazz Piano Grades Repertoire List 2016 (extended until further notice)';

export const EXTERNAL_GRADES: Readonly<Record<string, ExternalGrade>> = {
  autumn: { grade: 8, source: `${LCM}: Grade 8, Jazz Piano Handbook 2 (improvised version)` },
  fly: { grade: 7, source: `${ABRSM}: Grade 7 List C (arr. Iles, Jazz Piano Solo Pieces 6-8)` },
  'never-another': { grade: 6, source: `${ABRSM}: Grade 6 List A (lead sheet: head, solo, head)` },
  misty: { grade: 8, source: `${LCM}: Grade 8, The Real Book (lead-sheet option)` },
  'star-dust': { grade: 7, source: `${ABRSM}: Grade 7 List B (lead sheet: head, solo, head)` },
  confirmation: { grade: 8, source: `${ABRSM}: Grade 8 List A (lead sheet: head, solo, head)` },
};
