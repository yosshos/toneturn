// SPEC-BADGES §1.3: the 70 definitions in 12 families, plus the 6 kept curated specials (K, 11 instances).
// (Filled in by B1; this file is the catalogue's single home.)

import type { BadgeDef } from './badgeTypes';

export const BADGE_DEFS: BadgeDef[] = [];
export const BADGE_BY_ID: ReadonlyMap<string, BadgeDef> = new Map(BADGE_DEFS.map((d) => [d.id, d]));
