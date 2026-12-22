// The look before a passage (docs/SPEC-READ-PREVIEW.md §3; owner 2026-12-22). Device-local, never synced.
//
//   • Met passages: a passage (engine/reading/preview.ts passageKey) whose look ended or whose first take started. At the
//     first meeting a key on the instrument never starts the count-in (Start or the sustain pedal does); a repeat of the
//     same passage starts on any key, as always. A meeting older than one practice session (2 h, sessions-not-days) is
//     forgotten.
//   • Open looks: a look that is running, with its absolute deadline (never paused by a hidden tab). A look still open
//     when its screen mounts again was left during the look (Back, a reload, a hidden page): it is burned. The burned
//     passage gets no more time; the host draws a new one when it can (a reading take's salt is per showing).
//   • Burns: counted per scope (the level test's step), so the host can make a second burn a miss.

const KEY = 'toneturn.glance.v1';
/** One practice session (owner 2026-12-09: cold = a new session ≥ 2 h later). */
export const LOOK_TTL_MS = 2 * 60 * 60 * 1000;
const MAX = 300;

interface LookState {
  /** passage → when it was met */
  met: Record<string, number>;
  /** passage → the open look (its item, its deadline, the burn scope) */
  open: Record<string, { item: string; deadline: number; scope?: string; at: number }>;
  /** scope → burns: when */
  burns: Record<string, number[]>;
}

const empty = (): LookState => ({ met: {}, open: {}, burns: {} });

function load(): LookState {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as Partial<LookState>) : null;
    return { met: s?.met ?? {}, open: s?.open ?? {}, burns: s?.burns ?? {} };
  } catch {
    return empty();
  }
}

function save(s: LookState, now: number): void {
  // (the oldest go first; a session's worth is kept)
  const fresh = (at: number) => now - at < LOOK_TTL_MS;
  const met = Object.entries(s.met).filter(([, at]) => fresh(at)).sort((a, b) => b[1] - a[1]).slice(0, MAX);
  const open = Object.entries(s.open).filter(([, o]) => fresh(o.at)).slice(0, 20);
  const burns = Object.entries(s.burns).map(([k, v]) => [k, v.filter((at) => now - at < 7 * 24 * 3600 * 1000)] as const).filter(([, v]) => v.length);
  try {
    localStorage.setItem(KEY, JSON.stringify({ met: Object.fromEntries(met), open: Object.fromEntries(open), burns: Object.fromEntries(burns) }));
  } catch {
    /* storage full or off: the look still runs, only a reload forgets it */
  }
}

/** Was this passage met in this practice session? */
export function passageMet(passage: string, now = Date.now()): boolean {
  const at = load().met[passage];
  return at !== undefined && now - at < LOOK_TTL_MS;
}

/** The passage was met (its look ended, or its first take started). Closes its open look. */
export function notePassageMet(passage: string, now = Date.now()): void {
  const s = load();
  s.met[passage] = now;
  delete s.open[passage];
  save(s, now);
}

/** A look starts: its deadline is kept with the passage. */
export function openLook(passage: string, item: string, deadline: number, scope?: string, now = Date.now()): void {
  const s = load();
  s.open[passage] = { item, deadline, at: now, ...(scope ? { scope } : {}) };
  save(s, now);
}

/**
 * The screen of a timed passage mounts: was a look on this item (any passage of it) left open? Then it is burned — the
 * open record goes, the scope's burn is counted, and the result says whether this very passage was the one burned (it
 * gets no more time) and how many burns its scope holds now.
 */
export function takeBurn(passage: string, item: string, scope?: string, now = Date.now()): { burned: boolean; same: boolean; burns: number } {
  const s = load();
  const hits = Object.entries(s.open).filter(([, o]) => o.item === item && now - o.at < LOOK_TTL_MS);
  if (!hits.length) return { burned: false, same: false, burns: scope ? (s.burns[scope]?.length ?? 0) : 0 };
  for (const [k] of hits) delete s.open[k];
  const sc = scope ?? hits[0][1].scope;
  if (sc) (s.burns[sc] ??= []).push(now);
  const same = hits.some(([k]) => k === passage);
  if (same) s.met[passage] = now;
  save(s, now);
  return { burned: true, same, burns: sc ? s.burns[sc].length : 1 };
}

/** The page went hidden during a look (§9 (6): a hidden page counts as leaving): the look is burned now. */
export function burnOpenLook(passage: string, now = Date.now()): number {
  const s = load();
  const o = s.open[passage];
  if (!o) return 0;
  delete s.open[passage];
  s.met[passage] = now;
  if (o.scope) (s.burns[o.scope] ??= []).push(now);
  save(s, now);
  return o.scope ? s.burns[o.scope].length : 1;
}

/** Burns counted for a scope (the level test's step). */
export function burnsOf(scope: string): number {
  return load().burns[scope]?.length ?? 0;
}

/** Forget a scope's burns (a new level test). */
export function clearBurns(prefix: string, now = Date.now()): void {
  const s = load();
  for (const k of Object.keys(s.burns)) if (k.startsWith(prefix)) delete s.burns[k];
  save(s, now);
}
