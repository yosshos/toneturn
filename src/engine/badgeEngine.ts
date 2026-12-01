// SPEC-BADGES §2.1: the badge engine (pure). `evaluateBadges` derives every earned (def, instance, tier) with its
// crossing date from synced data only (D17), "Next up" and the records; `badgeLogAfter` folds an evaluation into the
// device's log (adds keys, lowers dates, never raises; no XP); `readLog` keeps catalogue keys only.

import type { BadgeEval, BadgeSocial, EarnedBadge } from './badgeTypes';
import type { Progress, Settings } from '../storage/progress';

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

let validKey: (key: string) => boolean = () => true;
/** The catalogue registers its key test (keeps this module free of a catalogue import cycle). */
export function setBadgeKeyTest(f: (key: string) => boolean): void {
  validKey = f;
}

/** D1: catalogue keys only (filter at read). */
export const readLog = (log: BadgeLog | undefined): Record<string, string> =>
  Object.fromEntries(Object.entries(log ?? {}).filter(([k]) => validKey(k)));

let impl: ((p: Progress, s: Settings, social: BadgeSocial, now: Date) => BadgeEval) | null = null;
/** badgeCatalog.ts installs the evaluator. */
export function setBadgeEvaluator(f: typeof impl): void {
  impl = f;
}

export function evaluateBadges(progress: Progress, settings: Settings, social: BadgeSocial, now: Date): BadgeEval {
  return impl ? impl(progress, settings, social, now) : { earned: [], next: [], records: { fastest: [], kit: [] }, closedMonths: [] };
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
  return { log: out ?? (log ?? cur), newly };
}
