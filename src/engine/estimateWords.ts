import { countNoun } from './plural';
// One way to say an estimated stretch of practice time ("about 25 min", "about 4 h"), for every surface that shows time
// left on the way to something (the By key line today). A figure for the same thing must read the same everywhere: two
// local formatters once rounded the same minutes differently (the removed keys projection showed "39.7 h" where the key
// page said "about 4 h"). Pure.

export type EstimateLang = 'he' | 'en';

/** Minutes → "about N min" (under 90 min) or "about N h" (whole hours); Hebrew "כ־N דקות" / "כ־N שעות". */
export function estimateWords(minutes: number, lang: EstimateLang): string {
  const m = Math.max(1, Math.round(minutes));
  if (m < 90) return lang === 'he' ? (m === 1 ? 'כדקה' : `${countNoun(m, 'דקות', 'he', 'כ')}`) : `about ${m} min`;
  const h = Math.round(m / 60);
  return lang === 'he' ? `${countNoun(h, 'שעות', 'he', 'כ')}` : `about ${h} h`;
}
