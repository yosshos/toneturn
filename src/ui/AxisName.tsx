// The area-name renderer (docs/SPEC-PROGRESS-MODEL.md §2.7, SM D10 binding): the English v7 name in
// `<bdi dir="ltr" lang="en" translate="no" data-axis="<course>:<axis>">`, in every locale (the screen translator never
// touches it). The only reader of the axis table's `name` (G6). `def` renders the one-line definition instead.

import { HeText } from './BidiText';
import { areaDef } from '../engine/areaMap';
import type { CourseId } from '../engine/courses';
import { HAND_WORDS, subWithHand } from '../engine/practice/keyGaps';
import type { OneHand } from '../engine/practice/passHand';
import { SUB_AREA, type PianoSubId } from '../engine/subAreas';

export function AxisName({ course, axis, className }: { course: CourseId; axis: string; className?: string }) {
  const a = areaDef(course, axis);
  return (
    <bdi dir="ltr" lang="en" translate="no" className={`axis-name notranslate ${className ?? ''}`.trim()} data-axis={`${course}:${axis}`}>
      {a?.name ?? axis}
    </bdi>
  );
}

/** The axis's definition (en / he; other locales translate it at the screen). */
export function axisDef(course: CourseId, axis: string, lang: 'he' | 'en'): string {
  return areaDef(course, axis)?.def[lang] ?? '';
}

/** The definition on a screen: its Latin words and ranges in isolates in Hebrew (HeText). */
export function AxisDef({ course, axis, lang }: { course: CourseId; axis: string; lang: 'he' | 'en' }) {
  return <HeText text={axisDef(course, axis, lang)} lang={lang} />;
}

/** The English name as plain text, for places a <bdi> cannot go (an SVG <text>, an aria-label). Never translated. */
export function axisNameText(course: CourseId, axis: string): string {
  return areaDef(course, axis)?.name ?? axis;
}

/** SPEC-PRACTICE-BY-SUBAREA §1 (G6): a sub-area's name is English in every UI language. The one source every screen that
 *  names a sub-area reads (the level bar, the key lines, the Overview gap line); plain text for the places a <bdi> cannot go. */
export const subNameText = (sub: PianoSubId | string | null | undefined): string => (sub ? (SUB_AREA[sub as PianoSubId]?.name.en ?? String(sub)) : '');

/** The name in its own isolate (never translated). With a hand: English "Left-hand arpeggios" in one isolate; Hebrew the
 *  English name isolated, then the hand in Hebrew after it ("Arpeggios ביד שמאל"). */
export function SubName({ sub, hand, lang = 'en' }: { sub: PianoSubId | string | null | undefined; hand?: OneHand | null; lang?: string }) {
  if (!sub) return null;
  const name = subNameText(sub);
  const attrs = { translate: 'no' as const, 'data-axis': `sub:${sub}`, ...(hand ? { 'data-lb-hand': hand } : {}) };
  if (hand && lang === 'he')
    return (
      <>
        <bdi {...attrs}>{name}</bdi> ב{HAND_WORDS[hand].he}
      </>
    );
  return <bdi {...attrs}>{hand ? subWithHand(name, hand, 'en') : name}</bdi>;
}

/** "Repertoire › Études": a sub-area with its area before it (the level-up card and its lines); each name in its own isolate, the pair in
 *  its English order inside a Hebrew line too (as AreaSubName). */
export function SubPath({ course, area, sub }: { course: CourseId; area: string; sub: string }) {
  return (
    <span className="sub-path" data-sub-path={`${area}/${sub}`}>
      {'\u200E'}
      <AxisName course={course} axis={area} />
      {' \u203A '}
      <SubName sub={sub} />
      {'\u200E'}
    </span>
  );
}

/** "Touch · Dynamics": an area and its sub-area, each English name in its own isolate and no isolate over the pair. The
 *  left-to-right marks (U+200E) at both ends keep the pair in its English order inside a Hebrew line (without them the
 *  right-to-left line showed "Dynamics · Touch"). */
export function AreaSubName({ area, sub }: { area: string; sub: string }) {
  return (
    <>
      {'\u200E'}
      <bdi>{area}</bdi> · <bdi>{sub}</bdi>
      {'\u200E'}
    </>
  );
}
