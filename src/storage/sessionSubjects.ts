// What a session practised (owner 2026-12-09: Session history names a row by what was played — the piece's title, the
// drill families, the game — not only by its kind). Kept on this device by session id, beside the activity record
// (whose shape the server fixes): a session from another device, or one older than this store, reads as its kind.
// A few names per session, a bounded number of sessions.

export type Subject = { en: string; he: string };

const KEY = 'toneturn-session-subjects';
const MAX_SESSIONS = 400;
const MAX_PER = 4;
type Saved = Record<string, Subject[]>;

let cache: Saved | null = null;
const store = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};
function read(): Saved {
  if (cache) return cache;
  try {
    const v = JSON.parse(store()?.getItem(KEY) ?? 'null') as unknown;
    cache = v && typeof v === 'object' && !Array.isArray(v) ? (v as Saved) : {};
  } catch {
    cache = {};
  }
  return cache;
}

/** One more thing the session practised (in order of first appearance; a repeat changes nothing). */
export function noteSubject(sessionId: string | null | undefined, s: Subject | null | undefined): void {
  if (!sessionId || !s || !s.en?.trim()) return;
  const all = read();
  const cur = all[sessionId] ?? [];
  if (cur.some((x) => x.en === s.en) || cur.length >= MAX_PER) return;
  const next: Saved = { ...all, [sessionId]: [...cur, { en: s.en, he: s.he || s.en }] };
  const ids = Object.keys(next);
  if (ids.length > MAX_SESSIONS) for (const id of ids.slice(0, ids.length - MAX_SESSIONS)) delete next[id];
  cache = next;
  try {
    store()?.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: the row then reads as its kind */
  }
}

/** What the session practised, as far as this device knows. */
export const subjectsOf = (sessionId: string): Subject[] => read()[sessionId] ?? [];

/** SPEC-MYSONG-IMPORT §4.5: a deleted piece's title leaves the session names (a session left with no name reads as its
 *  kind again). */
export function forgetSubject(title: string): void {
  if (!title.trim()) return;
  const all = read();
  let changed = false;
  const next: Saved = {};
  for (const [id, subs] of Object.entries(all)) {
    const kept = subs.filter((x) => x.en !== title && x.he !== title);
    if (kept.length !== subs.length) changed = true;
    if (kept.length) next[id] = kept;
  }
  if (!changed) return;
  cache = next;
  try {
    store()?.setItem(KEY, JSON.stringify(next));
  } catch {
    /* blocked storage */
  }
}

/** The practice clock's current screen subject (a game's name): a generic clock session notes it as it grows. */
let clock: Subject | null = null;
export const setClockSubject = (s: Subject | null): void => void (clock = s);
export const clockSubject = (): Subject | null => clock;

/** Tests. */
export function _resetSubjects(): void {
  cache = null;
  clock = null;
  try {
    store()?.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
