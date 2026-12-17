// External jazz grades of titled tunes (SPEC-STANDARDS-LIBRARY v1.9 section 1.4, owner 2026-12-17): a syllabus lists a tune at a
// grade for that grade's performance demands, and the same tune often appears at several grades (Autumn Leaves LCM 2 and 8;
// Fly Me to the Moon ABRSM 3 and 7). The external level of a tune is therefore the LOWEST grade at which any counted syllabus
// lists it, the grade where the tune is first expected; it counts only when higher than the harmony and melody levels.
// Counted: ABRSM Jazz Piano grades 1-5 (2013 text), ABRSM Jazz Performance Grades 6-8 (from 2026), LCM Jazz Piano Grades 1-8
// (repertoire list 2016); never LCM Step grades, classical or popular syllabi, an "own tune on the changes", or a rhythm-section
// vamp exercise. Each row was read from the text of the three lists (checked 2026-12-17); a tune absent here has no listing.
// Guard (spec 1.4, v1.10, owner 2026-12-18): a grade may lift a tune more than 2 levels above max(harmony, melody) only when two or more of
// the three lists have the tune (`lists`: the lowest grade in each list); a tune on one list is capped at max(harmony, melody) + 2.

/** The three counted lists (syllabi). */
export type ExternalList = 'abrsm-1-5' | 'abrsm-6-8' | 'lcm';

export interface ExternalGrade {
  /** 1-8: the lowest grade at which a counted list has the tune. */
  grade: number;
  /** The lists that have the tune, each with the lowest grade it lists it at (`grade` is the lowest of these). */
  lists: readonly { list: ExternalList; grade: number }[];
  /** The list and the place on it (all listings are named when there are several). */
  source: string;
}

const AB1 = 'ABRSM Jazz Piano Grades 1-5 (2013 text)';
const AB6 = 'ABRSM Jazz Performance Grades from 2026';
const LCM = 'LCM Jazz Piano Grades Repertoire List 2016';

export const EXTERNAL_GRADES: Readonly<Record<string, ExternalGrade>> = {
  'when-the-saints': { grade: 1, lists: [{ list: 'lcm', grade: 1 }], source: `${LCM}: Grade 1` },
  'down-by-the-riverside': { grade: 1, lists: [{ list: 'lcm', grade: 1 }], source: `${LCM}: Grade 1` },
  autumn: { grade: 2, lists: [{ list: 'lcm', grade: 2 }], source: `${LCM}: Grade 2 (also Grade 8)` },
  'softly-as-in-a-morning-sunrise': { grade: 2, lists: [{ list: 'abrsm-1-5', grade: 2 }], source: `${AB1}: Grade 2 Standards` },
  fly: { grade: 3, lists: [{ list: 'abrsm-1-5', grade: 3 }, { list: 'abrsm-6-8', grade: 7 }], source: `${AB1}: Grade 3 Standards (also ${AB6}: Grade 7)` },
  satin: { grade: 3, lists: [{ list: 'lcm', grade: 3 }], source: `${LCM}: Grade 3` },
  valentine: { grade: 5, lists: [{ list: 'lcm', grade: 5 }], source: `${LCM}: Grade 5` },
  'blue-bossa': { grade: 5, lists: [{ list: 'abrsm-1-5', grade: 5 }], source: `${AB1}: Grade 5 Standards` },
  ladybird: { grade: 5, lists: [{ list: 'lcm', grade: 5 }], source: `${LCM}: Grade 5` },
  'embraceable-you': { grade: 5, lists: [{ list: 'lcm', grade: 5 }], source: `${LCM}: Grade 5` },
  'miss-jones': { grade: 5, lists: [{ list: 'lcm', grade: 5 }], source: `${LCM}: Grade 5` },
  'a-train': { grade: 5, lists: [{ list: 'abrsm-1-5', grade: 5 }], source: `${AB1}: Grade 5 Standards` },
  'never-another': { grade: 6, lists: [{ list: 'abrsm-6-8', grade: 6 }], source: `${AB6}: Grade 6` },
  'star-dust': { grade: 7, lists: [{ list: 'abrsm-6-8', grade: 7 }], source: `${AB6}: Grade 7` },
  misty: { grade: 8, lists: [{ list: 'lcm', grade: 8 }], source: `${LCM}: Grade 8 (the only listing)` },
  confirmation: { grade: 8, lists: [{ list: 'abrsm-6-8', grade: 8 }], source: `${AB6}: Grade 8` },
};
