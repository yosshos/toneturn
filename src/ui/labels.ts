// Typed wrappers for translated labels that are NOT area names (docs/SPEC-PROGRESS-MODEL.md §2.7.1, G2-i): navigation,
// practice kinds, topic filters, take measures and channels stay translated; an area name (a v7 axis) is always English
// through AxisName. The guard recognises these wrappers by name, so a Hebrew word that matches an area name is allowed
// only as their argument.

import { axesOf, axisName } from '../engine/axes';
import type { CourseId } from '../engine/courses';

type Lang = 'he' | 'en';
type Pair = { en: string; he: string };

const pick = (en: string, he: string, lang: Lang): string => (lang === 'he' ? he : en);

/** Navigation: tabs, hub tiles, sidebar entries. */
export const navLabel = (en: string, he: string, lang: Lang): string => pick(en, he, lang);
/** A kind of practice (the minutes tabs, the practice log). */
export const kindLabel = (en: string, he: string, lang: Lang): string => pick(en, he, lang);
/** A topic filter or a lesson group. */
export const topicLabel = (en: string, he: string, lang: Lang): string => pick(en, he, lang);
/** A take measure (what one take graded). */
export const measureLabel = (en: string, he: string, lang: Lang): string => pick(en, he, lang);

/** §2.7.1 the channel names (m9: `played` and `time-fresh` added). */
export const CHANNEL_LABEL: Record<string, Pair> = {
  'ear-fresh': { en: 'Heard fresh', he: 'שמיעה חדשה' },
  'page-sight': { en: 'Read fresh', he: 'קריאה חדשה' },
  'ear-known': { en: 'From memory', he: 'מהזיכרון' },
  'page-known': { en: 'From memory', he: 'מהזיכרון' },
  played: { en: 'Played', he: 'נגינה' },
  'time-fresh': { en: 'New rhythm', he: 'מקצב חדש' },
};
export const channelLabel = (ch: string, lang: Lang): string => (CHANNEL_LABEL[ch] ? CHANNEL_LABEL[ch][lang] : ch);

/** PM §8.13 / G1-n: the old rating domains (still the internal key of practice routing, the monthly challenge and the
 *  intake priorities) are shown as practice topics, never as area names: what you practise, not where you stand. */
export const DOMAIN_TOPIC: Record<string, Pair> = {
  pitch: { en: 'Intervals and chords', he: 'מרווחים ואקורדים' },
  time: { en: 'Rhythm and tempo', he: 'מקצב וטמפו' },
  memory: { en: 'Melodic memory', he: 'זיכרון מלודי' },
  voice: { en: 'Singing', he: 'שירה' },
  reading: { en: 'Notes and theory', he: 'תווים ותיאוריה' },
  creative: { en: 'Improvising and transposing', he: 'אלתור וטרנספוזיציה' },
  instrument: { en: 'On your instrument', he: 'על הכלי' },
  technique: { en: 'Drills', he: 'תרגילים' },
};
/** The domain ids in their display order (a picker's list; the rating module stays out of the UI, G1-n). */
export const DOMAIN_IDS = ['pitch', 'time', 'memory', 'voice', 'reading', 'creative', 'instrument'] as const;
export const domainTopic = (d: string, lang: Lang): string => (DOMAIN_TOPIC[d] ? topicLabel(DOMAIN_TOPIC[d].en, DOMAIN_TOPIC[d].he, lang) : d);

/** PM §8.6: a course-section or old Ear-area id (snapshots, the drill topic filter) → its v7 area id, where they differ.
 *  Labels only; the stored ids stay. */
export const SECTION_AXIS: Record<string, string> = { 'keys:tone': 'touch', 'guitar:rhythm': 'comping', 'bass:groove': 'time', 'drums:groove': 'grooves', 'drums:styles': 'grooves', 'ear:pitch': 'melody', 'ear:memory': 'melody', 'ear:expression': 'melody' };
/** The English v7 area name of a section (the same in every locale, G6), or null when the course has no such area. */
export function sectionAxisName(course: CourseId, id: string): string | null {
  const ax = SECTION_AXIS[`${course}:${id}`] ?? id;
  return axesOf(course).some((x) => x.id === ax) ? axisName(course, ax) : null;
}
