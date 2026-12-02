// SPEC-LEVEL-TEST v2.12 §5.2 (round 6 M1): the ONE reader of the level test's start per family. Every site reads
// `drillStartOf`; "no start yet" = an empty result (`hasStarts`). The value is the fold of the synced starts rows
// `ax:<inst>:starts:4:<k>` (storage/testRows.ts `startsOf`).
//
// §12 step 1 (migration): the legacy `settings.drillStart` is the rows' base. Until the `ax:` rows sync between devices
// (SM phase 2b) the folded value is also mirrored into the settings blob, so this module is the only place (with the
// migration and the type) that names the legacy field — the token guard `lt-starts-migration` holds it to that.

import type { Progress, Settings } from './progress';
import { startsOf, type Starts } from './testRows';

type Legacy = Pick<Settings, 'drillStart'> | null | undefined;

/** §5.2: the start per family, read everywhere (the rows' fold over the legacy base). */
export const drillStartOf = (p: Pick<Progress, 'axisRows'> | null | undefined, s?: Legacy): Starts => startsOf(p?.axisRows, s?.drillStart);
/** "No start yet" = an empty result (a literal `!settings.drillStart` swap would never be falsy). */
export const hasStarts = (p: Pick<Progress, 'axisRows'> | null | undefined, s?: Legacy): boolean => Object.keys(drillStartOf(p, s)).length > 0;
/** The legacy value itself (the migration's base, the readers' memo dependency); never a start reader. */
export const legacyStarts = (s: Legacy): Starts | undefined => s?.drillStart;
/** The settings patch that mirrors the folded starts into the blob (until the `ax:` rows sync). */
export const startsMirror = (starts: Starts): Pick<Settings, 'drillStart'> => ({ drillStart: starts });
