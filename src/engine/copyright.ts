// US public-domain cut-off for published works (SPEC-STANDARDS-LIBRARY v1.5 section 14.8): a work first published in the
// US enters the public domain 95 years after publication, on 1 January of the 96th year. So on 1 January of year Y the
// newest public-domain publication year is Y - 96 (2026 -> 1930, 2027 -> 1931). One helper, read by the standards guard
// (tests/standardsLibrary.test.ts T5') and by any code that decides whether a standard may carry a melody.

/** The latest first-US-publication year that is public domain on `date` (UTC year, so it does not depend on the time zone). */
export function pdCutoff(date: Date = new Date()): number {
  return date.getUTCFullYear() - 96;
}

/** True when a work first published in `year` is US public domain on `date`. */
export function isUsPublicDomain(year: number, date: Date = new Date()): boolean {
  return Number.isFinite(year) && year <= pdCutoff(date);
}
