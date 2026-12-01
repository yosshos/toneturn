// ZOOMOUT-B §5 (2026-12-01): say plainly what a take is NOT measured on, where the learner would otherwise assume it
// is — tone quality, micro-timing feel (laying back / pushing) on piano and guitar, open polyphony, posture. One line, in
// the take's "Why?" sheet (never on the one-screen review itself), and one for a route whose timing calibration was
// skipped. Pure.

import type { Drill, TakeMetrics } from './types';
import { isDrumDrill, isGuitarDrill } from './events';

type Bi = { en: string; he: string };

const isBass = (d: Drill): boolean => d.spec.instrument === 'bass' || d.spec.family === 'g-bass' || d.spec.family.startsWith('b-');

/** The one "not measured" line for a take of this drill on this input. */
export function notMeasuredLine(drill: Drill, src: 'midi' | 'mic' | undefined): Bi {
  if (drill.sung)
    return { en: 'Not measured: tone quality (breathiness, resonance) and posture.', he: 'לא נמדדים: איכות הצליל (נשימתיות, תהודה) ויציבה.' };
  if (isDrumDrill(drill)) return { en: 'Not measured: the sound of each stroke and posture.', he: 'לא נמדדים: הצליל של כל מכה ויציבה.' };
  if (isBass(drill)) return { en: 'Not measured: tone and posture.', he: 'לא נמדדים: הצליל ויציבה.' };
  if (isGuitarDrill(drill))
    return src === 'midi'
      ? { en: 'Not measured: tone, time feel (laying back or pushing) and posture.', he: 'לא נמדדים: הצליל, תחושת הזמן (מאחורי הפעמה או לפניה) ויציבה.' }
      : { en: 'Not measured: tone (buzz, muting), time feel (laying back or pushing) and posture. Chords are checked against the chord asked for, not string by string.', he: 'לא נמדדים: הצליל (זמזום, השתקה), תחושת הזמן (מאחורי הפעמה או לפניה) ויציבה. אקורדים נבדקים מול האקורד המבוקש, לא מיתר אחר מיתר.' };
  return src === 'mic'
    ? { en: 'Not measured: tone, time feel (laying back or pushing) and posture. By microphone, inside a chord only which notes sound is heard.', he: 'לא נמדדים: הצליל, תחושת הזמן (מאחורי הפעמה או לפניה) ויציבה. במיקרופון, בתוך אקורד נשמע רק אילו צלילים מנגנים.' }
    : { en: 'Not measured: tone colour beyond loudness, time feel (laying back or pushing) and posture.', he: 'לא נמדדים: גוון הצליל מעבר לעוצמה, תחושת הזמן (מאחורי הפעמה או לפניה) ויציבה.' };
}

/** The line for a take graded with the route's timing calibration skipped. */
export const UNCAL_LINE: Bi = {
  en: 'Timing not calibrated on this device: early or late is not judged.',
  he: 'התזמון לא כויל במכשיר הזה: הקדמה או איחור לא נשפטים.',
};

/** The take's lines for the "Why?" sheet. */
export function honestLines(drill: Drill | undefined, m: Pick<TakeMetrics, 'src' | 'latUncal'>): Bi[] {
  const out: Bi[] = [];
  if (m.latUncal) out.push(UNCAL_LINE);
  if (drill) out.push(notMeasuredLine(drill, m.src));
  return out;
}
