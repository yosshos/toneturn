// DA §10 / §9.7 / §10.1 strings for the week strip, the plan sheet and the dose line (en / he). `{axis}` stays a
// placeholder: the screen puts the Latin AxisName there (translate="no"); tests fill it with the name. No string here
// ever renders a 0 (DA-ZERO-1): a zero count picks the "today" / "next" / "starts today" wording.

import type { DoseLine, StripAxis, WeekStrip } from '../engine/weekStrip';

type Lang = 'en' | 'he';

export const WS_TX = {
  en: {
    label: 'This week',
    head: 'This week: {k} of {t}',
    start: 'This week: first session today',
    rowCount: 'This week: {k} of {t}',
    rowToday: 'This week: today',
    rowNext: 'This week: next on {weekday}',
    inPlan: " · in today's plan, {n} min",
    inPlan1: " · in today's plan, 1 min",
    ariaCount: '{axis}: {k} of {t} this week',
    ariaToday: '{axis}: today',
    ariaNext: '{axis}: next on {weekday}',
    days: 'Practice days this week',
    open: 'Open in the skill map',
    close: 'Close',
    doseCount: '{axis}: {k} of {n} doses this week',
    doseDone1: "{axis}: this week's dose is done",
    doseDone2: '{axis}: both doses done this week',
    doseNext1: "{axis}: this week's dose is next",
    doseNext2: "{axis}: this week's doses are next",
    doseNextWeek: "{axis}: next week's dose",
    lastCount: 'Last week, {axis}: {k} of {n} doses',
    lastDone1: 'Last week, {axis}: dose done',
    lastDone2: 'Last week, {axis}: both doses done',
  },
  he: {
    label: 'השבוע',
    head: 'השבוע: {k} מתוך {t}',
    start: 'השבוע: האימון הראשון היום',
    rowCount: 'השבוע: {k} מתוך {t}',
    rowToday: 'השבוע: היום',
    rowNext: 'השבוע: הבא ב{weekday}',
    inPlan: ' · בתוכנית של היום, {n} דק׳',
    inPlan1: ' · בתוכנית של היום, דקה',
    ariaCount: '{axis}: {k} מתוך {t} השבוע',
    ariaToday: '{axis}: היום',
    ariaNext: '{axis}: הבא ב{weekday}',
    days: 'ימי האימון השבוע',
    open: 'לפתוח במפת המיומנויות',
    close: 'סגירה',
    doseCount: '{axis}: מנה {k} מתוך {n} השבוע',
    doseDone1: '{axis}: מנת השבוע בוצעה',
    doseDone2: '{axis}: שתי המנות בוצעו השבוע',
    doseNext1: '{axis}: מנת השבוע הבאה בתור',
    doseNext2: '{axis}: מנות השבוע הבאות בתור',
    doseNextWeek: '{axis}: המנה בשבוע הבא',
    lastCount: 'בשבוע שעבר, {axis}: מנה {k} מתוך {n}',
    lastDone1: 'בשבוע שעבר, {axis}: המנה בוצעה',
    lastDone2: 'בשבוע שעבר, {axis}: שתי המנות בוצעו',
  },
} as const;

const fillIn = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

/** A weekday's long name (DA §10.1: Intl; he gives "יום שני", so "הבא ב{weekday}" reads "הבא ביום שני"). */
export const weekdayName = (day: string, lang: Lang, style: 'long' | 'narrow' = 'long'): string => new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-US', { weekday: style, timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));

/** The strip's one line: "This week: 2 of 5", or before the first session "This week: first session today". */
export function stripHead(s: Pick<WeekStrip, 'k' | 't'>, lang: Lang): string {
  const tx = WS_TX[lang];
  return s.k > 0 ? fillIn(tx.head, { k: s.k, t: s.t }) : tx.start;
}

/** A plan-sheet row's status (§10.1 "Skill-map / Progress row"). */
export function axisRowText(a: StripAxis, lang: Lang): string {
  const tx = WS_TX[lang];
  const plan = a.today && a.minutes ? (a.minutes === 1 ? tx.inPlan1 : fillIn(tx.inPlan, { n: a.minutes })) : '';
  if (a.k > 0) return fillIn(tx.rowCount, { k: Math.min(a.k, a.t), t: a.t }) + plan;
  if (a.today) return tx.rowToday + plan;
  return fillIn(tx.rowNext, { weekday: a.next ? weekdayName(a.next, lang) : '' });
}

/** The strip's aria line per area (§10 "Strip aria per axis"); `axis` is its name. */
export function axisAria(a: StripAxis, axis: string, lang: Lang): string {
  const tx = WS_TX[lang];
  if (a.k > 0) return fillIn(tx.ariaCount, { axis, k: Math.min(a.k, a.t), t: a.t });
  if (a.today) return fillIn(tx.ariaToday, { axis });
  return fillIn(tx.ariaNext, { axis, weekday: a.next ? weekdayName(a.next, lang) : '' });
}

/**
 * §9.7's dose line. `scope` 'current' (Today's strip, Progress › Over time) or 'last' (the weekly zoom-out's week that
 * ended: no 'next' state — a week with none fed has no line, `lastWeekDose` returns null). `{axis}` is left for the
 * screen unless `axis` is given. Never "1 of 1", never 0.
 */
export function doseText(d: DoseLine, lang: Lang, scope: 'current' | 'last' = 'current', axis?: string): string | null {
  const tx = WS_TX[lang];
  const v: Record<string, string | number> = { k: d.k, n: d.n, ...(axis !== undefined ? { axis } : {}) };
  if (scope === 'last') {
    if (d.state === 'done') return fillIn(d.n >= 2 ? tx.lastDone2 : tx.lastDone1, v);
    if (d.state === 'count' && d.k > 0) return fillIn(tx.lastCount, v);
    return null;
  }
  switch (d.state) {
    case 'count':
      return d.k > 0 && d.k < d.n ? fillIn(tx.doseCount, v) : null;
    case 'done':
      return fillIn(d.n >= 2 ? tx.doseDone2 : tx.doseDone1, v);
    case 'next':
      return fillIn(d.n >= 2 ? tx.doseNext2 : tx.doseNext1, v);
    case 'nextWeek':
      return fillIn(tx.doseNextWeek, v);
  }
}
