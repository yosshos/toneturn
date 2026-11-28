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
}

const KEY = 'tt.fgDay';

/** The local day 'YYYY-MM-DD'. */
export const localDay = (t = Date.now()): string => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const emptyFgDay = (day: string): FgDay => ({ day, unanswered: 0, asked: 0, sounded: {}, shadow: {}, marks: {}, played: {}, capVisit: {}, top: {} });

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
export const soundedToday = (cell: string, now = Date.now()): boolean => loadFgDay(now).sounded[cell] === localDay(now);
