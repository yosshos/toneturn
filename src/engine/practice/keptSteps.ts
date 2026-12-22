// Owner 2026-12-22: a step's track tag may change (the jazz scales became jazz) and a learner may drop a track. What is
// offered follows the tags (tracks.ts stepInTracks); nothing already passed disappears: a step of another track with a
// passed item stays listed, with its marks, wherever its row is (By topic, the key pages, the skill map). Pure.

import { levelProgress } from '../drills/plan';
import { DEFAULT_DRILL_SETTINGS, type DrillSettings } from '../drills/types';
import { catalog } from '../drills/generate';
import type { ItemState } from '../drills/types';
import type { TrackId } from '../styles';
import { stepInTracks } from '../tracks';

const NONE: ReadonlySet<string> = new Set();
const MEMO = new WeakMap<object, Map<string, ReadonlySet<string>>>();

/** The steps outside the learner's tracks that hold a passed item (the one pass rule, plan.ts levelProgress). */
export function keptSteps(items: Record<string, ItemState>, tracks: readonly TrackId[] | undefined, order: DrillSettings['keyOrder'] = DEFAULT_DRILL_SETTINGS.keyOrder): ReadonlySet<string> {
  if (!tracks?.length) return NONE;
  const key = `${tracks.join()}|${order}`;
  const seen = MEMO.get(items) ?? MEMO.set(items, new Map()).get(items)!;
  const hit = seen.get(key);
  if (hit) return hit;
  const fams = new Set(Object.values(items).map((x) => String(x?.family)));
  const out = new Set<string>();
  for (const f of catalog()) if (fams.has(f.id)) for (const l of f.levels) if (!stepInTracks(l.id, tracks) && levelProgress(l, items, order).passed > 0) out.add(l.id);
  const r = out.size ? out : NONE;
  seen.set(key, r);
  return r;
}
