// The one next step (engine/nextStep.ts) named in one line — the area, the sub-area, what is left — the same words on the
// level card, the skill map, What's next, the track week and Today.
import type { CourseId } from '../engine/courses';
import type { AreaRow } from '../engine/progressView';
import { nextStepId, type LeftWork, type TrackNext } from '../engine/nextStep';
import { countNoun } from '../engine/plural';
import { SUB_AREA, type PianoSubId } from '../engine/subAreas';
import type { Lang } from '../engine/levelLabel';
import { axisNameText } from './AxisName';
import { BidiText } from './BidiText';

/** An English area name in its own isolate (never a list inside one). */
export function Area({ course, area }: { course: CourseId; area: string }) {
  return (
    <bdi dir="ltr" lang="en" translate="no" className="axis-name notranslate" data-axis={`${course}:${area}`}>
      {axisNameText(course, area)}
    </bdi>
  );
}
/** The sub-area's name inside a line: English in every language, in lower case in an English one; its own isolate in Hebrew. */
export const subWord = (sub: PianoSubId, lang: Lang): string => {
  const n = SUB_AREA[sub]?.name.en ?? sub;
  return lang === 'he' ? (SUB_AREA[sub]?.name.he ?? n) : n.charAt(0).toLowerCase() + n.slice(1);
};

/** What is left in an area, in plain words (engine/nextStep.ts leftOf): the sub-area (none when it is named like its area:
 *  "Sight-reading · sight-reading" says nothing more) and how much is left. */
export function leftText(l: LeftWork | null, row: AreaRow, lang: Lang): { what: string | null; line: string | null } {
  if (!l) return { what: null, line: null };
  const he = lang === 'he';
  const same = !!l.sub && (SUB_AREA[l.sub]?.name.en ?? '').toLowerCase() === axisNameText(row.course, row.area).toLowerCase();
  const n = l.n;
  const words = n === null || n <= 0 ? null : l.unit === 'keys' ? (he ? countNoun(n, 'סולמות', 'he') : countNoun(n, 'keys', 'en')) : l.unit === 'pieces' ? (he ? countNoun(n, 'יצירות', 'he') : countNoun(n, 'pieces', 'en')) : l.unit === 'round' ? (he ? 'בדיקה קצרה 1' : '1 short check') : he ? countNoun(n, 'תרגילים', 'he') : countNoun(n, 'exercises', 'en');
  return { what: l.sub && !same ? subWord(l.sub, lang) : null, line: words && (he ? `${n === 1 ? 'נשאר' : 'נשארו'} ${words}` : `${words} left`) };
}

/** The next step named in one line, the same words wherever it shows: the area, the sub-area, what is left. */
export function NextStepName({ next, lang, left = true }: { next: TrackNext; lang: Lang; left?: boolean }) {
  const d = next.doNext;
  if (!d) return null;
  const w = leftText(next.step, d, lang);
  return (
    <span data-next-step-of={nextStepId(next)}>
      {w.what ? (
        <>
          <span className="trk-nw">
            <Area course={d.course} area={d.area} /> ·
          </span>{' '}
          <BidiText text={w.what} />
        </>
      ) : (
        <Area course={d.course} area={d.area} />
      )}
      {left && w.line && `, ${w.line}`}
    </span>
  );
}
