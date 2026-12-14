// The standards library's records (SPEC-STANDARDS-LIBRARY v1.1): the one place the data is joined. Read it through
// src/engine/standardsLib, never directly.

import type { DrillLink, StandardEntry, StandardRecord, StudyForm } from './schema';
import { LEVELS_0_2 } from './l0-l2';
import { LEVELS_3_4 } from './l3-l4';
import { LEVELS_5_8 } from './l5-l8';
import { STUDY_FORMS } from './studyForms';
import { LEGACY_ORDER } from './order';
import { FEEDS } from './feeds';

const feeds = (id: string): DrillLink[] => FEEDS[id] ?? [];

const joined: StandardEntry[] = [
  ...[...LEVELS_0_2, ...LEVELS_3_4, ...LEVELS_5_8].map((r): StandardRecord => ({ ...r, feeds: feeds(r.id) })),
  ...STUDY_FORMS.map((r): StudyForm => ({ ...r, feeds: feeds(r.id), listen: null })),
];
const rank = (id: string) => {
  const i = LEGACY_ORDER.indexOf(id);
  return i < 0 ? LEGACY_ORDER.length : i;
};
/** Every entry: the first library's 45 in their old order, then records added later in file order. */
export const STANDARD_ENTRIES: readonly StandardEntry[] = joined.map((e, i) => ({ e, i })).sort((a, b) => rank(a.e.id) - rank(b.e.id) || a.i - b.i).map((x) => x.e);
