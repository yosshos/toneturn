// The area-name renderer (docs/SPEC-PROGRESS-MODEL.md §2.7, SM D10 binding): the English v7 name in
// `<bdi dir="ltr" lang="en" translate="no" data-axis="<course>:<axis>">`, in every locale (the screen translator never
// touches it). The only reader of the axis table's `name` (G6). `def` renders the one-line definition instead.

import { areaDef } from '../engine/areaMap';
import { docLangOf } from './CountInTag';
import type { CourseId } from '../engine/courses';
import { HAND_WORDS, subWithHand } from '../engine/practice/keyGaps';
import type { OneHand } from '../engine/practice/passHand';
import { SUB_AREA, type PianoSubId } from '../engine/subAreas';

export function AxisName({ course, axis, className, lang }: { course: CourseId; axis: string; className?: string; lang?: 'he' | 'en' }) {
  const a = areaDef(course, axis);
  // SPEC-ETUDES Q1: an area with a Hebrew name (Études → אטיודים) shows it in Hebrew, still in its own isolate
  const he = a?.nameHe && (lang ?? docLangOf()) === 'he' ? a.nameHe : null;
  if (he)
    return (
      <bdi dir="rtl" lang="he" translate="no" className={`axis-name notranslate ${className ?? ''}`.trim()} data-axis={`${course}:${axis}`}>
        {he}
      </bdi>
    );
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
