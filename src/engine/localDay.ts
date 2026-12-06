/**
 * The ONE notion of "day" in the practice engine: the learner's local calendar day.
 *
 * Stored times stay ISO UTC strings (`new Date().toISOString()`); only the mapping time -> day goes through here.
 * `iso.slice(0, 10)` is the UTC day, which differs from the local day for part of every day in every zone but UTC
 * (a take at 00:30 local in Israel is still the previous UTC day), so a day boundary (passes on 2 days, warm today, history per day, streaks, weeks) must never use it.
 */

const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The local day ('YYYY-MM-DD') of a moment: an ISO time string, epoch ms, or a Date. A bare day string ('YYYY-MM-DD')
 * is already a day and comes back unchanged (Date.parse would read it as UTC midnight and shift it west of Greenwich).
 * An unparsable string falls back to its first 10 characters.
 */
export function localDayOf(at: string | number | Date = Date.now()): string {
  if (typeof at === 'string' && DAY_ONLY.test(at)) return at;
  const d = at instanceof Date ? at : new Date(typeof at === 'number' ? at : Date.parse(at));
  if (Number.isNaN(d.getTime())) return typeof at === 'string' ? at.slice(0, 10) : '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
