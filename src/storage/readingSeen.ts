// The reading excerpts already shown (docs/SPEC-SIGHT-READING-LADDER.md §1.3: never a source seen before), on this device.
// A source is noted the moment it is put on the screen (ui/freshReading.ts), with the salt of that showing; only the same
// showing (the same salt: a tempo or click change rebuilding the take on the same screen) shows it again. Owner 2026-12-22:
// leaving, a reload or re-entering is a new showing with a new salt, so the excerpt is never served again.

const KEY = 'toneturn.readSeen.v1';
const CAP = 600;

type Row = { s: string; salt: string; at: number };

function store(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function read(): Row[] {
  try {
    const raw = store()?.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(v) ? (v as Row[]).filter((r) => r && typeof r.s === 'string' && typeof r.salt === 'string') : [];
  } catch {
    return [];
  }
}

/** The sources seen by takes other than the one with this salt. */
export function seenSources(salt: string): Set<string> {
  return new Set(read().filter((r) => r.salt !== salt).map((r) => r.s));
}

/** Note the source a take's salt showed (once per salt). */
export function noteSeen(source: string, salt: string, now = Date.now()): void {
  const rows = read();
  if (rows.some((r) => r.salt === salt && r.s === source)) return;
  try {
    store()?.setItem(KEY, JSON.stringify([...rows, { s: source, salt, at: now }].slice(-CAP)));
  } catch {
    /* full or blocked: the next pick may repeat a source, never a lost take */
  }
}
