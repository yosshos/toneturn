// The one sentence that says how long a level test is (first-run audit S3, 2026-12-19): the start choice, the first-session
// card and the offer card say it with the same numbers the scope sheet and the probe header show (run.ts testEstimate).
import { countNoun } from '../plural';

export type TestLength = { minutes: number; parts: number };

/** "About 40 minutes in 3 parts; stop after any part" (a test of one part: "About 6 minutes; stop any time"). */
export function testLengthLine(lang: 'en' | 'he', e: TestLength): string {
  if (lang === 'he') {
    const m = countNoun(e.minutes, 'דקות', 'he', 'כ');
    return e.parts > 1 ? `${m} ב${e.parts === 2 ? 'שני' : `־${e.parts}`} חלקים, אפשר לעצור אחרי כל חלק` : `${m}, אפשר לעצור בכל רגע`;
  }
  const m = `About ${countNoun(e.minutes, 'minutes', 'en')}`;
  return e.parts > 1 ? `${m} in ${countNoun(e.parts, 'parts', 'en')}; stop after any part` : `${m}; stop any time`;
}

/** The short form of the same estimate for a list row or a header ("about 40 min in 3 parts" / "כ־40 דק׳ ב־3 חלקים"). */
export function testShortLine(lang: 'en' | 'he', e: TestLength): string {
  if (lang === 'he') return e.parts > 1 ? `כ־${e.minutes} דק׳ ב${e.parts === 2 ? 'שני' : `־${e.parts}`} חלקים` : `כ־${e.minutes} דק׳`;
  return e.parts > 1 ? `about ${e.minutes} min in ${e.parts} parts` : `about ${e.minutes} min`;
}

/** The header's form of the same estimate, short enough for one line at 320 px next to the sub-area count ("51 min"; with parts: "51 min · 3 parts"). The header shows the minutes only: the parts are on the scope sheet. */
export function testHeaderLine(lang: 'en' | 'he', e: TestLength): string {
  if (lang === 'he') return e.parts > 1 ? `${e.minutes} דק׳ · ${countNoun(e.parts, 'חלקים', 'he')}` : `${e.minutes} דק׳`;
  return e.parts > 1 ? `${e.minutes} min · ${countNoun(e.parts, 'parts', 'en')}` : `${e.minutes} min`;
}
