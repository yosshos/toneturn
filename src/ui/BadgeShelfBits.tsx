// SPEC-BADGES §5: the small shelf helpers the rest of the app reads (the fact line, the log → earned badges). Kept
// apart from BadgeShelf.tsx (startup 2026-12-06) so the progress tabs and the badge card do not pull the shelf itself
// into the first chunk; BadgeShelf.tsx re-exports these.
import { BADGE_BY_ID } from '../engine/badgeCatalog';
import type { BadgeDef, BadgeEval, EarnedBadge } from '../engine/badgeTypes';
import { instCourse, type FactSeg } from '../engine/badgeText';
import type { CourseId } from '../engine/courses';

/** The fact line's segments: names in `data-name` isolates, numbers in LTR islands. */
export function FactLine({ parts }: { parts: FactSeg[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.t === 'name' ? (
          // each name its own isolate (an English name inside a Hebrew line keeps the line's order; never a list)
          <bdi key={i} data-name="">
            {p.s}
          </bdi>
        ) : p.t === 'num' ? (
          <bdi key={i} dir="ltr">
            {p.s}
          </bdi>
        ) : (
          <span key={i}>{p.s}</span>
        ),
      )}
    </>
  );
}

/** Tiers a def has for an instance (1 for a single). */
export function tiersOf(def: Pick<BadgeDef, 'tiers'>, course: CourseId | null): number {
  if (!def.tiers) return 1;
  if (Array.isArray(def.tiers)) return def.tiers.length || 1;
  return (course && def.tiers[course]?.length) || Math.max(1, ...Object.values(def.tiers).map((t) => t?.length ?? 0));
}

/** `<def>[:<inst>][#<tier>]` → its parts. A def id may itself hold colons (the K ids `tech:…`): the longest prefix
 *  the catalogue knows is the def. */
export function parseBadgeKey(key: string, has: (id: string) => boolean = (id) => BADGE_BY_ID.has(id)): { id: string; inst?: string; tier: number } {
  const [head, t] = key.split('#');
  const segs = head.split(':');
  let n = segs.length;
  while (n > 1 && !has(segs.slice(0, n).join(':'))) n--;
  const id = segs.slice(0, n).join(':');
  const inst = n < segs.length ? segs.slice(n).join(':') : undefined;
  return { id, inst, tier: t ? Number(t) || 1 : 1 };
}

/** Every logged key as an earned badge: the evaluation's when it has it, else rebuilt from the catalogue (a key earned
 *  before keeps its date and shows its date as the fact). */
export function shelfEntries(log: Record<string, string>, ev: BadgeEval | null): EarnedBadge[] {
  const byKey = new Map((ev?.earned ?? []).map((e) => [e.key, e]));
  const out: EarnedBadge[] = [];
  for (const [key, at] of Object.entries(log)) {
    const e = byKey.get(key);
    if (e) {
      out.push({ ...e, at });
      continue;
    }
    const k = parseBadgeKey(key);
    const def = BADGE_BY_ID.get(k.id);
    if (!def) continue;
    out.push({ key, def, inst: k.inst, tier: k.tier, of: tiersOf(def, instCourse(def, k.inst)), at, fact: { date: at } });
  }
  return out;
}
