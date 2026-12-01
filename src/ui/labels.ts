// Typed wrappers for translated labels that are NOT area names (docs/SPEC-PROGRESS-MODEL.md §2.7.1, G2-i): navigation,
// practice kinds, topic filters, take measures and channels stay translated; an area name (a v7 axis) is always English
// through AxisName. The guard recognises these wrappers by name, so a Hebrew word that matches an area name is allowed
// only as their argument.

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
