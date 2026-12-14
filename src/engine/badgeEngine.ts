// SPEC-BADGES §2.1: the badge engine (pure). `evaluateBadges` derives every earned (def, instance, tier) with its
// crossing date from synced data only (D17), "Next up" (§2.5) and the records strip (§4); `badgeLogAfter` folds an
// evaluation into the device's log (adds keys, lowers dates, never raises; no XP, B8); `readLog` keeps catalogue keys.

import type { BadgeDef, BadgeEval, BadgeRecords, BadgeSocial, EarnedBadge, NextUp } from './badgeTypes';
import type { Progress, Settings } from '../storage/progress';
import { badgeCtx, type BadgeCtx } from './badgeCtx';
import { BADGE_DEFS, defOfKey, challengeMonthOf, type CatalogueView } from './badgeCatalog';

/** D1: `<def>[:<inst>][#<tier>]` → ISO evidence date. Device-local, never synced. */
export type BadgeLog = Record<string, string>;

/** D1: a pure union with the earliest date (the rebuild, a stale device). Unknown keys survive; `readLog` drops them. */
export function mergeBadgeLog(a: BadgeLog | undefined, b: BadgeLog | undefined): BadgeLog | undefined {
  if (!a) return b;
  if (!b || a === b) return a;
  const out: BadgeLog = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || v < out[k]) out[k] = v;
  return out;
}

/** D1: catalogue keys only (filter at read). */
export const readLog = (log: BadgeLog | undefined): Record<string, string> => Object.fromEntries(Object.entries(log ?? {}).filter(([k]) => !!defOfKey(k)));

type Def = BadgeDef<BadgeCtx, CatalogueView> & { unit?: NextUp['remains']['unit'] };

const tiersFor = (d: Def, inst?: string): number[] | null => {
  if (d.tiers === null) return null;
  if (Array.isArray(d.tiers)) return d.tiers;
  return d.tiers[(inst ?? '').split(':')[0] as keyof typeof d.tiers] ?? null;
};
/** Instances of a def: its own list, else one per offered course when its tiers differ by course, else one key. */
function instancesOf(d: Def, c: BadgeCtx): (string | undefined)[] {
  if (d.instances) return d.instances(c);
  if (d.tiers && !Array.isArray(d.tiers)) return Object.keys(d.tiers);
  return [undefined];
}
const keyOf = (d: Def, inst: string | undefined, tier: number, single: boolean): string => `${d.id}${inst ? `:${inst}` : ''}${single ? '' : `#${tier}`}`;

/** Card priority families for "Next up" ties (§2.5 / §6.2). */
const FAMILY_RANK: Record<string, number> = { F: 0, L: 1, D: 2, T: 2, C: 3, R: 3, E: 3, B: 3, V: 3, K: 3, P: 4, S: 5, G: 6 };
const P_RANK: Record<string, number> = { P02: 0, P03: 1, P01: 2, P04: 3, P05: 4, P06: 5 };

export function evaluate(c: BadgeCtx, activeCourse?: string): BadgeEval {
  const earned: EarnedBadge[] = [];
  const next: NextUp[] = [];
  for (const d of BADGE_DEFS as Def[]) {
    if (d.off) continue;
    for (const inst of instancesOf(d, c)) {
      const tiers = tiersFor(d, inst);
      if (d.tiers !== null && !tiers) continue;
      let v;
      try {
        v = d.value(c, inst);
      } catch {
        v = null;
      }
      if (!v) continue;
      const single = tiers === null;
      const of = single ? 1 : tiers!.length;
      v.cross.slice(0, of).forEach((x, i) => {
        if (!x.at) return;
        earned.push({ key: keyOf(d, inst, i + 1, single), def: d, inst, tier: i + 1, of, at: x.at, ev: x.ev, fact: { ...(x.fact ?? v.fact ?? {}), date: x.at } });
      });
      // §2.5 Next up: started, not hidden, a next tier exists; never F, L01–L04, G
      if (single || d.hidden || d.family === 'F' || d.family === 'L' || d.family === 'G' || d.lowerBetter) continue;
      const met = Math.min(v.cross.length, of);
      if (met >= of) continue;
      if (d.nextUp) {
        const own = d.nextUp(c, inst, met);
        const course = (inst ?? '').split(':')[0];
        if (!own || (activeCourse && course && course !== activeCourse)) continue;
        next.push({ def: d, inst, tier: met + 1, into: Math.max(0, Math.min(0.92, own.into)), remains: own.remains });
        continue;
      }
      if (!(v.v > 0)) continue;
      const thr = tiers![met];
      const prev = met ? tiers![met - 1] : 0;
      if (v.v <= prev) continue;
      const into = Math.max(0, Math.min(0.92, (v.v - prev) / (thr - prev)));
      const course = (inst ?? '').split(':')[0];
      if (activeCourse && course && course !== activeCourse) continue;
      next.push({ def: d, inst, tier: met + 1, into, remains: { n: Math.max(1, Math.ceil(thr - v.v)), unit: d.unit ?? 'steps' } });
    }
  }
  next.sort((a, b) => b.into - a.into || (FAMILY_RANK[a.def.family] ?? 9) - (FAMILY_RANK[b.def.family] ?? 9) || (P_RANK[a.def.id] ?? 0) - (P_RANK[b.def.id] ?? 0));
  return { earned, next: next.slice(0, 3), records: records(c), closedMonths: closedMonths(c) };
}

export function evaluateBadges(progress: Progress, settings: Settings, social: BadgeSocial, now: Date): BadgeEval {
  return evaluate(badgeCtx(progress, settings, social, now), settings.activeCourse);
}

/** §2.1: adds missing keys and lowers an existing key's date when the derived crossing is earlier; never raises a
 *  date. A lowered key is not in `newly`. Returns the same log object when nothing changed. */
export function badgeLogAfter(log: BadgeLog | undefined, ev: BadgeEval): { log: BadgeLog; newly: EarnedBadge[] } {
  const cur = log ?? {};
  let out: BadgeLog | null = null;
  const newly: EarnedBadge[] = [];
  for (const e of ev.earned) {
    const had = cur[e.key];
    if (had && had <= e.at) continue;
    out ??= { ...cur };
    out[e.key] = e.at;
    if (!had) newly.push(e);
  }
  return { log: out ?? log ?? cur, newly };
}

// ------------------------------------------------------------------ records (§4)

function records(c: BadgeCtx): BadgeRecords {
  const out: BadgeRecords = { fastest: [], kit: [] };
  // Longest streak: the larger of the live best and the stored streakBest
  const live = c.streak.best;
  const stored = c.facts.streakBest;
  if (live >= 1 || stored) {
    if (stored && stored.v >= live) out.longestStreak = { n: stored.v, at: stored.at };
    else {
      const lastDay = c.streak.count >= live ? c.today : (c.streak.milestones.filter((m) => m.days <= live).map((m) => m.day).sort().pop() ?? c.streakDays[c.streakDays.length - 1] ?? c.today);
      out.longestStreak = { n: live, at: `${lastDay}T12:00:00.000Z` };
    }
  }
  // Best week: Σ resultDays ms per locale week
  const weeks = new Map<string, number>();
  for (const [d, r] of Object.entries(c.resultDays)) {
    const w = c.weekOf(d).start;
    weeks.set(w, (weeks.get(w) ?? 0) + r.ms);
  }
  const best = [...weeks.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  if (best && best[1] >= 60000) out.bestWeek = { ms: best[1], week: best[0] };
  // Fastest clean: the 3 most-played families, max cleanBpm at ≥ 95 % of target
  const fam = new Map<string, { takes: number; bpm: number; item: string }>();
  for (const i of c.items) {
    if (i.id.startsWith('lick:') || i.id.startsWith('tx:')) continue;
    const f = fam.get(i.family) ?? { takes: 0, bpm: 0, item: i.family };
    f.takes += i.st.takes;
    if (i.st.targetBpm && i.st.cleanBpm >= 0.95 * i.st.targetBpm && i.st.cleanBpm > f.bpm) f.bpm = i.st.cleanBpm;
    fam.set(i.family, f);
  }
  out.fastest = [...fam.entries()]
    .sort((a, b) => b[1].takes - a[1].takes)
    .slice(0, 3)
    .filter(([, f]) => f.bpm >= 1)
    .map(([family, f]) => ({ family, item: f.item, bpm: f.bpm }));
  const rush = c.facts.rushBpm?.v;
  if (rush && rush >= 1) out.rush = rush;
  let g: { game: string; stage: number } | undefined;
  for (const [k, f] of Object.entries(c.facts)) if (k.startsWith('game:') && f.v >= 0 && (!g || f.v > g.stage)) g = { game: k.slice(5), stage: f.v };
  if (g) out.game = { game: g.game, stage: g.stage + 1 };
  return out;
}

/** Closed months (before the current one) at tier ≥ 1, for `chalwon:` (§2.3). */
function closedMonths(c: BadgeCtx): { month: string; tier: number }[] {
  const cur = c.today.slice(0, 7);
  const months = new Set<string>(Object.keys(c.resultAreas));
  for (const k of Object.keys(c.facts)) {
    const m = /^chal:(\d{4}-\d{2}):/.exec(k);
    if (m) months.add(m[1]);
  }
  return [...months]
    .filter((m) => m < cur)
    .sort()
    .map((m) => ({ month: m, tier: challengeMonthOf(c, m).tier }))
    .filter((x) => x.tier >= 1 && (c.facts[`chalwon:${x.month}`]?.v ?? 0) < x.tier);
}

/** P05 / the visible challenge card: one function (`challengeMonth`), so badge and card agree by construction. */
export function challengeMonth(p: Pick<Progress, 'resultAreas' | 'badgeFacts'>, month: string): { value: number; tier: number } {
  return challengeMonthOf({ resultAreas: p.resultAreas ?? {}, facts: p.badgeFacts ?? {} }, month);
}

