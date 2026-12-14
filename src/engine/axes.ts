// The v7 skill-map axes, now the one family→area map in areaMap.ts (docs/SPEC-SKILLS-FIX.md §2.2, chunk K1). This file
// keeps thin re-exports under the old names for one release (§2.3; the guard `am2-no-old-maps`): no data lives here.
// TODO(K2): every reader imports areaMap.ts; then this file is deleted.

import type { CourseId } from './courses';
import { AREA_MAP, areaDef, areaName, areasOf, rankAreaOf, type AreaDef } from './areaMap';

export { EAR_AXIS_SKILLS, LEVEL_HOME } from './areaMap';
export type AxisDef = AreaDef;
export const AXES = AREA_MAP;
export const axesOf = areasOf;
export const axisOf = areaDef;
/** The English area name (only AxisName renders it on screen). */
export const axisName = areaName;
/** The primary axis of a family in a course, after the level's `LEVEL_HOME` move; undefined = coverage only / unknown. */
export const axisOfFamily = (course: CourseId, family: string, levelId?: string): string | undefined => rankAreaOf(course, family, levelId);
