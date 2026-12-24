// The exercise families of every course, from their written catalogues: the one list the engines read. A course's families are content: a
// new catalogue adds its line here (a family names the instruments it is written for; one that names none is the piano's, written before
// there were others).

import { catalog, type FamilyDef } from './generate';
import { guitarCatalog, type GuitarFamilyDef } from './guitar';
import { BOUNDARY_DEFAULTS } from '../registry/owner';

const CATALOGUES: readonly (() => readonly FamilyDef[])[] = [catalog, guitarCatalog];
let ALL: readonly FamilyDef[] | null = null;
/** Every family of every instrument, catalogue by catalogue (built once; callers never change it). */
export const allFamilies = (): readonly FamilyDef[] => (ALL ??= CATALOGUES.flatMap((c) => c()));
/** The instruments a family is written for. */
export const writtenFor = (f: FamilyDef): readonly string[] => (f as Partial<GuitarFamilyDef>).instruments ?? [BOUNDARY_DEFAULTS.instrumentDefault];
