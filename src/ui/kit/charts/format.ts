// Date words on the chart kit's axes and tooltips (SPEC-DESIGN-PASS §4.8): through intlTag, so Hebrew reads "9 בנוב׳".
import { intlTag } from '../../../i18n/translate';

export type Lang = 'he' | 'en';

const parse = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
/** "9 Nov" / "9 בנוב׳". */
export const chartDay = (day: string, lang: Lang): string => parse(day).toLocaleDateString(intlTag(lang, 'en-GB'), { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** "Nov" / "נוב׳" (weeks over a year). */
export const chartMonth = (day: string, lang: Lang): string => parse(day).toLocaleDateString(intlTag(lang, 'en-GB'), { month: 'short', timeZone: 'UTC' });
/** "Mon" / "יום ב׳" (a week's days). */
export const chartWeekday = (day: string, lang: Lang): string => parse(day).toLocaleDateString(intlTag(lang, 'en-GB'), { weekday: 'short', timeZone: 'UTC' });
/** The tooltip's day: "Mon 1 Dec" / "יום ב׳, 1 בדצמ׳". */
export const tipDay = (day: string, lang: Lang): string => parse(day).toLocaleDateString(intlTag(lang, 'en-GB'), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
/** A range label: "9 Nov – 8 Dec". */
export const rangeLabel = (from: string, to: string, lang: Lang): string => `${chartDay(from, lang)} – ${chartDay(to, lang)}`;
