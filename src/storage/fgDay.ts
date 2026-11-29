// SPEC-FINGERING §15.2: the fingering day record on this device (`fgDay`): the interim sounding mark (§9.8 item 7), the
// day's answered / unanswered windows (§8.2), the shadow labels asked (§16.2) and the slip marks (§3.4). Device only;
// a new local day starts empty.

export interface FgDay {
  day: string;
  /** Windows shown and not answered today, across all cells (§8.2). */
  unanswered: number;
  /** Report questions asked today (touch points and shadow labels). */
  asked: number;
  /** The interim sounding mark: cells with a fingering take today (§9.8 item 7). */
  sounded: Record<string, string>;
  /** Shadow labels asked today, by cell (at most one per cell per day, §16.2). */
  shadow: Record<string, boolean>;
  /** Slip marks given today, by cell (at most one per cell per day, §3.4). */
  marks: Record<string, boolean>;
  /** The (structure, rung, nps) pairs played today per cell (§9.2.2 no-repeat set). */
  played: Record<string, [string, number, number][]>;
  /** A cap visit already opened today (R10-1). */
  capVisit: Record<string, boolean>;
  /** The cell's highest clean straight tempo today (nps): the top take (touch point 2, shadow labels). */
  top: Record<string, number>;
  /** SPEC-DIAGNOSTIC-FEEDBACK §6.1: items looked at today (a void, Show me, Listen first) — a first take with no state. */
  looked: Record<string, boolean>;
  /** R7: fast-path voids per intended item today (at most 3; past that the take is graded + line). */
  voids: Record<string, number>;
  /** §5.5: side-take credits per sibling item today (at most 3). */
  sideCredits: Record<string, number>;
}

/** R7 / §5.5: the day caps. */
export const VOIDS_PER_DAY = 3;
export const SIDE_CREDITS_PER_DAY = 3;

const KEY = 'tt.fgDay';

/** The local day 'YYYY-MM-DD'. */
export const localDay = (t = Date.now()): string => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const emptyFgDay = (day: string): FgDay => ({ day, unanswered: 0, asked: 0, sounded: {}, shadow: {}, marks: {}, played: {}, capVisit: {}, top: {}, looked: {}, voids: {}, sideCredits: {} });

let mem: FgDay | null = null;

export function loadFgDay(now = Date.now()): FgDay {
  const day = localDay(now);
  let cur: FgDay | null = mem;
  if (!cur) {
    try {
      const raw = localStorage.getItem(KEY);
      cur = raw ? (JSON.parse(raw) as FgDay) : null;
    } catch {
      cur = null;
    }
  }
  if (!cur || cur.day !== day) cur = emptyFgDay(day);
  mem = { ...emptyFgDay(day), ...cur };
  return mem;
}

export function saveFgDay(d: FgDay): void {
  mem = d;
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* private mode: the day record lives in memory */
  }
}

export function patchFgDay(fn: (d: FgDay) => FgDay, now = Date.now()): FgDay {
  const next = fn(loadFgDay(now));
  saveFgDay(next);
  return next;
}

/** §9.8 item 7: a fingering take sounded this cell today. */
export const markSounded = (cell: string, now = Date.now()): FgDay => patchFgDay((d) => ({ ...d, sounded: { ...d.sounded, [cell]: d.day } }), now);
/** §6.1: the looked mark for an item (device, today). */
export const markLookedDay = (itemId: string, now = Date.now()): FgDay => patchFgDay((d) => ({ ...d, looked: { ...d.looked, [itemId]: true } }), now);
export const lookedToday = (itemId: string, now = Date.now()): boolean => !!loadFgDay(now).looked[itemId];
/** R7: one more fast-path void of the item today. */
export const countVoid = (itemId: string, now = Date.now()): FgDay => patchFgDay((d) => ({ ...d, voids: { ...d.voids, [itemId]: (d.voids[itemId] ?? 0) + 1 } }), now);
/** R7: the item's voids are spent for today (the next diagnosed take is graded + line). */
export const voidsLeft = (itemId: string, now = Date.now()): boolean => (loadFgDay(now).voids[itemId] ?? 0) < VOIDS_PER_DAY;
/** §5.5: one more side credit to the sibling today; whether the cap still allows one. */
export const countSideCredit = (itemId: string, now = Date.now()): FgDay => patchFgDay((d) => ({ ...d, sideCredits: { ...d.sideCredits, [itemId]: (d.sideCredits[itemId] ?? 0) + 1 } }), now);
export const sideCreditsLeft = (itemId: string, now = Date.now()): boolean => (loadFgDay(now).sideCredits[itemId] ?? 0) < SIDE_CREDITS_PER_DAY;
export const soundedToday =(cell: string, now = Date.now()): boolean => loadFgDay(now).sounded[cell] === localDay(now);
