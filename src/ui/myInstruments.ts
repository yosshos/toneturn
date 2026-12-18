// Settings › Instruments & devices › My instruments (SPEC-DESIGN-PASS §7.3): one row per course instrument, each opening
// the settings group that holds its device, plus the shared rows. The row a course's instrument gets is read from the
// registry (its main mode's instrument kind), so a new course is data only (SPEC-COURSE-ENTRY §3). The same rows name
// the place the instrument check points to ("To run it again later: Settings › Instruments & devices › ‹row› › Timing
// calibration", SPEC-COURSE-ENTRY §5): one source for both.
import { COURSE_DEFS, INSTRUMENT_DEFS, type CourseId, type InstrumentId } from '../engine/registry';
import { courseOf } from '../engine/courses';
import { STRINGS } from '../i18n/strings';

type Lang = 'he' | 'en';
type T2 = { en: string; he: string };
export type InstGroup = 'midi' | 'instrument' | 'input';

/** The settings group a kind of instrument's device lives in: a keyboard or a kit by MIDI, strings in the instrument
 *  group (tuning, hand), the voice in Microphone & timing. */
const GROUP_OF_KIND: Record<string, InstGroup> = { keyboard: 'midi', kit: 'midi', 'strings-on-neck': 'instrument', voice: 'input' };

export const DEVICES_TITLE: T2 = { en: 'Instruments & devices', he: 'כלים וציוד' };
export const MY_INSTRUMENTS: T2 = { en: 'My instruments', he: 'כלי הנגינה שלי' };
export const MIC_ROW: T2 = { en: 'Microphone & timing', he: 'מיקרופון ותזמון' };
export const ANSWERS_ROW: T2 = { en: 'Instrument & answers', he: 'הכלי והתשובות' };

/** A course's My-instruments row: its group and its instrument (null: the course has no instrument, e.g. Ear). */
export function instrumentRowOf(c: CourseId): { group: InstGroup; instrument: InstrumentId } | null {
  const inst = COURSE_DEFS[c].modes[0].instrument;
  if (!inst) return null;
  const g = GROUP_OF_KIND[INSTRUMENT_DEFS[inst].kind];
  return g ? { group: g, instrument: inst } : null;
}

export interface MyInstrumentRow {
  id: string;
  name: string;
  group: InstGroup;
  /** The instrument of a course row (its icon and hint); null for the shared rows. */
  instrument: InstrumentId | null;
}
/** The rows, in order: my courses' instruments, then "Instrument & answers" and "Microphone & timing" when no course row
 *  already opens that group. */
export function myInstrumentRows(courses: readonly CourseId[], lang: Lang): MyInstrumentRow[] {
  const rows: MyInstrumentRow[] = courses.flatMap((c) => {
    const r = instrumentRowOf(c);
    return r ? [{ id: c, name: courseOf(c).short[lang], group: r.group, instrument: r.instrument }] : [];
  });
  return [
    ...rows,
    ...(!rows.some((x) => x.group === 'instrument') ? [{ id: 'answers', name: ANSWERS_ROW[lang], group: 'instrument' as const, instrument: null }] : []),
    ...(!rows.some((x) => x.group === 'input') ? [{ id: 'mic', name: MIC_ROW[lang], group: 'input' as const, instrument: null }] : []),
  ];
}

/** The settings group that holds a route's timing calibration (the MIDI card for a MIDI route, Microphone & timing else). */
export const calibrationGroup = (via: 'midi' | 'mic'): InstGroup => (via === 'midi' ? 'midi' : 'input');

/** The My-instruments row a learner taps to reach this route's timing calibration (the first row opening its group). */
export function calibrationRow(courses: readonly CourseId[], via: 'midi' | 'mic', lang: Lang, course?: CourseId): MyInstrumentRow | null {
  const g = calibrationGroup(via);
  const rows = myInstrumentRows(courses, lang).filter((x) => x.group === g);
  return rows.find((x) => x.id === course) ?? rows[0] ?? null;
}

/** "Settings › Instruments & devices › ‹row› › Timing calibration": the crumbs, each from its own source. */
export function calibrationCrumbs(courses: readonly CourseId[], via: 'midi' | 'mic', lang: Lang, timingTitle: string, course?: CourseId): string[] {
  const row = calibrationRow(courses, via, lang, course);
  return [STRINGS[lang].settings, DEVICES_TITLE[lang], ...(row ? [row.name] : []), timingTitle];
}
