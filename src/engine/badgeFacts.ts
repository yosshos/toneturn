// SPEC-BADGES §2.3: `badgeFacts`, the measured facts that used to live on one device only. Pure: the prefix rules
// (the server's `toneturn_badge_facts_put` derives the same rule from the same key, supabase/migrations/
// 20270104000000_toneturn_badges.sql), the commutative merge, and the local-first write with its `tier:` crossing
// keys (§2.1). The client cache is `progress.badgeFacts`; the store's writers apply facts inside their own
// `updateProgress` section through `withFact` and queue the put afterwards (storage/badgeFactsSync.ts).

/** One fact: a value and the date of the evidence that set it. */
export interface BadgeFact {
  v: number;
  at: string;
}
export type BadgeFacts = Record<string, BadgeFact>;
export type FactRule = 'first' | 'max' | 'min';

/** Keys only the server writes (`toneturn_dedication_done`, the league trigger); a client put is refused. */
const SERVER_ONLY_PREFIX = ['ded:', 'tier:S02#'] as const;
const SERVER_ONLY_EXACT = ['league'] as const;
const EXACT: Record<string, FactRule> = {
  league: 'max',
  vocalOctave: 'max',
  rangeNotes: 'max',
  steadySec: 'max',
  rushBpm: 'max',
  streakBest: 'max',
  evenCvTarget: 'min',
  pitchMemoryBest: 'min',
};
/** Longest prefix first; the server-only `tier:S02#` is checked before `tier:`. */
const PREFIX: [string, FactRule][] = [
  ['tier:S02#', 'first'],
  ['piecebpm:', 'max'],
  ['piecerun:', 'max'],
  ['chalwon:', 'max'],
  ['chorus:', 'first'],
  ['vocal:', 'first'],
  ['piece:', 'first'],
  ['tier:', 'first'],
  ['game:', 'max'],
  ['chal:', 'max'],
  ['ded:', 'first'],
];

export const FACT_KEY_MAX = 64;
export const FACT_ROW_CAP = 2000;

/** The rule a key merges by, or null for an unknown key (refused by the server, ignored by the client). */
export function factRule(key: string): FactRule | null {
  if (!key || key.length > FACT_KEY_MAX) return null;
  if (!key.includes(':') && !key.includes('#')) return EXACT[key] ?? null;
  for (const [pre, rule] of PREFIX) if (key.startsWith(pre) && key.length > pre.length) return rule;
  return null;
}

/** True for keys a client never puts (§2.3 "server-only"). */
export const isServerOnlyFact = (key: string): boolean =>
  (SERVER_ONLY_EXACT as readonly string[]).includes(key) || SERVER_ONLY_PREFIX.some((p) => key.startsWith(p));

/** The winner of two values of one key by its rule; ties keep the earliest `at`. */
export function pickFact(rule: FactRule, a: BadgeFact | undefined, b: BadgeFact | undefined): BadgeFact | undefined {
  if (!a) return b;
  if (!b) return a;
  if (rule === 'first') return b.at < a.at ? b : a;
  if (a.v === b.v) return b.at < a.at ? b : a;
  return (rule === 'max' ? b.v > a.v : b.v < a.v) ? b : a;
}

/** True when `local` beats `server` by the key's rule (the reconcile re-sends it). */
export function factBeats(key: string, local: BadgeFact, server: BadgeFact | undefined): boolean {
  const rule = factRule(key);
  if (!rule) return false;
  if (!server) return true;
  if (rule === 'first') return local.at < server.at;
  return rule === 'max' ? local.v > server.v : local.v < server.v;
}

/** §2.3 `mergeBadgeFacts`: pure, commutative and idempotent; unknown keys are dropped. */
export function mergeBadgeFacts(a: BadgeFacts | undefined, b: BadgeFacts | undefined): BadgeFacts | undefined {
  if (!a) return b;
  if (!b || a === b) return a;
  const out: BadgeFacts = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const rule = factRule(k);
    if (!rule) continue;
    const w = pickFact(rule, a[k], b[k]);
    if (w) out[k] = w;
  }
  return out;
}

// ------------------------------------------------------------------ tier crossings (§2.1)

/** The defs that read a single `max` / `min` fact, with their thresholds: the writer records each crossing as a
 *  `tier:<def>#<k>` key (`tier:<def>` for singles) so the date of a lower tier never moves when the value rises. */
export interface FactTiers {
  def: string;
  tiers: number[];
  lowerBetter?: boolean;
  single?: boolean;
}
export const FACT_TIERS: Record<string, FactTiers> = {
  rushBpm: { def: 'T05', tiers: [100, 120, 140] },
  evenCvTarget: { def: 'D05', tiers: [4, 3, 2], lowerBetter: true },
  pitchMemoryBest: { def: 'E04', tiers: [30, 20, 10], lowerBetter: true },
  steadySec: { def: 'V02', tiers: [8], single: true },
  vocalOctave: { def: 'V03', tiers: [0.8], single: true },
  rangeNotes: { def: 'V04', tiers: [5], single: true },
};
/** G01's per-game stage thresholds (stage index ≥ 2 / 4 / 5, i.e. Stage 3 · 5 · 6). */
export const GAME_STAGE_TIERS = [2, 4, 5];

const meets = (t: FactTiers, v: number, thr: number): boolean => (t.lowerBetter ? v <= thr : v >= thr);
export const tierKey = (def: string, k: number, single = false): string => (single ? `tier:${def}` : `tier:${def}#${k}`);
/** The per-game crossing key G01 dates by (`tier:` prefix, rule `first`). */
export const gameTierKey = (game: string, k: number): string => `tier:game:${game}#${k}`;

function tiersOf(key: string): FactTiers | null {
  if (FACT_TIERS[key]) return FACT_TIERS[key];
  if (key.startsWith('game:')) return { def: '', tiers: GAME_STAGE_TIERS };
  return null;
}
function crossingKey(key: string, t: FactTiers, k: number): string {
  return key.startsWith('game:') ? gameTierKey(key.slice(5), k) : tierKey(t.def, k, t.single);
}

/**
 * The local-first write (§2.3): applies one fact to the cache by its rule and, for a fact a def reads directly, the
 * `tier:` keys for every tier the new value crosses (dated by this write) and for every tier the old value already
 * met that has no key yet (dated by the old `at`). Returns the same object when nothing changed, plus the evidence id
 * (`fact:<key>@<at>`) the caller appends to `badgeEvidence` when it did.
 */
export function withFact(facts: BadgeFacts | undefined, key: string, v: number, at: string): { facts: BadgeFacts | undefined; changed: string[]; evidence: string | null } {
  const rule = factRule(key);
  if (!rule || !Number.isFinite(v)) return { facts, changed: [], evidence: null };
  const cur = facts?.[key];
  const next = pickFact(rule, cur, { v, at });
  const out: BadgeFacts = { ...(facts ?? {}) };
  const changed: string[] = [];
  const t = tiersOf(key);
  if (t) {
    t.tiers.forEach((thr, i) => {
      const tk = crossingKey(key, t, i + 1);
      if (out[tk]) return;
      if (cur && meets(t, cur.v, thr)) out[tk] = { v: i + 1, at: cur.at };
      else if (next && next !== cur && meets(t, next.v, thr)) out[tk] = { v: i + 1, at: next.at };
      else return;
      changed.push(tk);
    });
  }
  if (next && next !== cur) {
    out[key] = next;
    changed.unshift(key);
  }
  if (!changed.length) return { facts, changed, evidence: null };
  return { facts: out, changed, evidence: next && next !== cur ? `fact:${key}@${next.at}` : null };
}

/** Several facts in one section (one write, one evidence list). */
export function withFacts(facts: BadgeFacts | undefined, writes: readonly { key: string; v: number; at: string }[]): { facts: BadgeFacts | undefined; changed: string[]; evidence: string[] } {
  let f = facts;
  const changed: string[] = [];
  const evidence: string[] = [];
  for (const w of writes) {
    const r = withFact(f, w.key, w.v, w.at);
    f = r.facts;
    for (const c of r.changed) if (!changed.includes(c)) changed.push(c);
    if (r.evidence) evidence.push(r.evidence);
  }
  return { facts: f, changed, evidence };
}

/** The cutoff filter of the pull (§2.3): only rows dated at or after the fresh-start cutoff. */
export const factsSince = (facts: BadgeFacts, cutoff: string): BadgeFacts =>
  Object.fromEntries(Object.entries(facts).filter(([, f]) => f.at >= cutoff));

/** §2.3 prune: `chal:<m>:*` keys more than 13 months after m once `chalwon:<m>` is held. */
export function prunedChal(key: string, facts: BadgeFacts, now: Date): boolean {
  const m = /^chal:(\d{4}-\d{2}):/.exec(key);
  if (!m || !facts[`chalwon:${m[1]}`]) return false;
  const [y, mo] = m[1].split('-').map(Number);
  const limit = new Date(Date.UTC(y, mo - 1 + 13, 1));
  return now.getTime() >= limit.getTime();
}

/** The cache after the same prune the server applies. */
export function pruneFacts(facts: BadgeFacts | undefined, now: Date): BadgeFacts | undefined {
  if (!facts) return facts;
  const drop = Object.keys(facts).filter((k) => prunedChal(k, facts, now));
  if (!drop.length) return facts;
  const out = { ...facts };
  for (const k of drop) delete out[k];
  return out;
}
