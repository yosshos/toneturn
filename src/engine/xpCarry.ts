// `xp-carry` companion rows (SPEC-TEACHER-VIEW v32.4 §4.2.1, §0.5). The server refuses a row over `xp ≤ 20 × total`
// (total ≤ 50), so an `xpCounted` session whose XP exceeds its row's cap would show more XP on this device than on
// other devices and in the league. Every `xpCounted` writer writes the excess as companion rows of the reward kind:
// lesson `xp-carry`, session `xpc-<main>-<i>`, one row per ≤ 1 000 XP, `total = ceil(part / 20)`, first try 0, no
// items, no duration, the main row's course and time, `xpCounted: true` (the takes already added the XP here). Pure.

import { xpcSessionId } from './sessionIds';
import { MAX_TAKE_XP, xpV2Live } from './xp';

/** The server's row bounds (CHECK total 1..50, xp ≤ 20 × total). */
export const ROW_TOTAL_MAX = 50;
export const XP_PER_ITEM = 20;
/** SPEC-XP §12: from the switch Monday the row bound is MAX_TAKE_XP (60) per item (migration 20270117000000 first). */
export const rowXpPerItem = (v2 = xpV2Live()): number => (v2 ? MAX_TAKE_XP : XP_PER_ITEM);
/** A `rep-*` row's cap (§4.2.1). */
export const REP_ROW_XP_CAP = 200;
/** One companion row carries at most this much (50 × 20). */
export const XP_CARRY_PART = 1000;
export const XP_CARRY_LESSON = 'xp-carry';

/**
 * Writing companion rows is OFF until the SQL reward set with `xp-carry` (toneturn_result_kind and the four server
 * readers) is migrated: the spec orders that migration BEFORE the client release that writes them (§4.2.1 "Order").
 * While off, the main row is clamped as before (rowCounts) and the excess stays on this device only (HEAD's behaviour).
 */
export const XP_CARRY_LIVE = false;

interface RowLike {
  lessonId: string;
  sessionId: string;
  total: number;
  xp: number;
  completedAt: string;
  course?: string;
}

/** The XP a row can carry to the server. */
export function rowXpCap(r: Pick<RowLike, 'lessonId' | 'total'>): number {
  const total = Math.min(ROW_TOTAL_MAX, Math.max(1, Math.round(r.total || 0)));
  const cap = total * rowXpPerItem();
  return r.lessonId.startsWith('rep-') ? Math.min(cap, REP_ROW_XP_CAP) : cap;
}

export interface CarryRow<C = string> {
  lessonId: string;
  lessonVersion: number;
  sessionId: string;
  completedAt: string;
  firstTry: number;
  total: number;
  xp: number;
  missed: never[];
  xpCounted: true;
  course?: C;
}

/** The companion rows for a main row whose session XP is `sessionXp` (none when it fits the cap). */
export function xpCarryRows<R extends RowLike>(main: R, sessionXp: number = main.xp): CarryRow<R['course']>[] {
  const cap = rowXpCap(main);
  let excess = Math.max(0, Math.round(sessionXp) - cap);
  const out: CarryRow<R['course']>[] = [];
  for (let i = 0; excess > 0; i++) {
    const part = Math.min(XP_CARRY_PART, excess);
    excess -= part;
    out.push({
      lessonId: XP_CARRY_LESSON,
      lessonVersion: 1,
      sessionId: xpcSessionId(main.sessionId, i),
      completedAt: main.completedAt,
      firstTry: 0,
      total: Math.ceil(part / XP_PER_ITEM),
      xp: part,
      missed: [],
      xpCounted: true,
      ...(main.course ? { course: main.course } : {}),
    });
  }
  return out;
}

/** The main row with its XP clamped to the cap, plus the companions: together they carry exactly `sessionXp`. */
export function splitXpCarry<R extends RowLike>(main: R, sessionXp: number = main.xp): { main: R; carry: CarryRow<R['course']>[] } {
  const carry = xpCarryRows(main, sessionXp);
  return { main: carry.length ? { ...main, xp: rowXpCap(main) } : main, carry };
}
