// The one accessor for the standards library (SPEC-STANDARDS-LIBRARY v1.1 section 1, 4.1). Every consumer reads a record
// through `standardById` and its chord text through `chartText`; nothing re-joins sections itself.

import { STANDARD_ENTRIES } from '../../content/standards';
import type { StandardEntry, StandardRecord, StudyForm } from '../../content/standards/schema';

export type { StandardEntry, StandardRecord, StudyForm } from '../../content/standards/schema';
export { STANDARD_GROUPS, type StandardGroup } from '../../content/standards/schema';

/** Every titled tune, form and study form, in the first library's order. */
export const STANDARDS: readonly StandardEntry[] = STANDARD_ENTRIES;
const BY_ID = new Map<string, StandardEntry>(STANDARDS.map((e) => [e.id, e]));

export const standardById = (id: string | undefined | null): StandardEntry | undefined => (id ? BY_ID.get(id) : undefined);
export const isStudyForm = (e: StandardEntry): e is StudyForm => e.kind === 'study-form';
/** The titled tunes and generic forms (what the canon counts); study forms are the app's own progressions. */
export const STANDARD_RECORDS: readonly StandardRecord[] = STANDARDS.filter((e): e is StandardRecord => !isStudyForm(e));

/** The chart text of an entry: its sections joined in `order` with " | " (a view with no sections reads its parent's). */
export function chartText(e: StandardEntry): string {
  const own = 'viewOf' in e && e.viewOf && !e.sections.length ? standardById(e.viewOf) : e;
  const secs = new Map((own?.sections ?? []).map((s) => [s.label, s.text]));
  return e.order.map((l) => secs.get(l) ?? '').join(' | ');
}

/** The English name the library lists the entry by. */
export const stdName = (e: StandardEntry): string => e.title.en;
/** A Brazilian (bossa) tune: its 8ths are straight, never swung (STYLE-BRAZIL 0.2: swing = 0 on every Brazilian item). */
export const isStraightStd = (id: string): boolean => standardById(id)?.style === 'bossa';
