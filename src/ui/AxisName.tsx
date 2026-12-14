// The area-name renderer (docs/SPEC-PROGRESS-MODEL.md §2.7, SM D10 binding): the English v7 name in
// `<bdi dir="ltr" lang="en" translate="no" data-axis="<course>:<axis>">`, in every locale (the screen translator never
// touches it). The only reader of the axis table's `name` (G6). `def` renders the one-line definition instead.

import { areaDef } from '../engine/areaMap';
import type { CourseId } from '../engine/courses';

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

/** The English name as plain text, for places a <bdi> cannot go (an SVG <text>, an aria-label). Never translated. */
export function axisNameText(course: CourseId, axis: string): string {
  return areaDef(course, axis)?.name ?? axis;
}
