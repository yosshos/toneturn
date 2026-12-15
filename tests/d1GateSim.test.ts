// SPEC-REHARM v2 D1 / G-R14 sim: the effect of closing the "takes part" exemption on a learner of the owner's data shape.
// For every piano area with key sets, at the level the learner works towards: the key gate with the "takes part" exemption
// (a gating sub-area with no pass at L skipped) and without it (every gating sub-area with content at L required). Prints the areas whose
// ready-state changes. Input: D1_SIM_DATA = a JSON file `{ items, store }` (the drill items and the `ax:keys:store` row,
// fetched read-only, never committed); without it, a built-in learner of the same shape (Technique store passes, a few
// Harmony and Lines items) runs. The shown level never falls (the stored high-water).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { courseAreas, keyLearnerOf } from '../src/engine/progressView';
import { hasKeySets, keyCoverage, keyPassedAt, keySubsOf, requiredKeys } from '../src/engine/practice/keyState';
import { SUB_AREAS, subOf } from '../src/engine/subAreas';
import type { ItemState } from '../src/engine/drills/types';
import type { AxisPass } from '../src/engine/axisRank';

interface Store { passes?: Record<string, AxisPass[]>; rankHW?: Record<string, number>; shownHW?: Record<string, number> }

function load(): { items: Record<string, ItemState>; store: Store; label: string } {
  const f = process.env.D1_SIM_DATA;
  if (f) {
    const d = JSON.parse(readFileSync(f, 'utf8')) as { items: Record<string, ItemState>; store: Store };
    return { items: d.items, store: d.store ?? {}, label: 'owner data' };
  }
  // the built-in shape: Technique held at 3 by its store passes, nothing else stored
  const T0 = Date.UTC(2026, 10, 20, 9);
  const passes: AxisPass[] = [0, 1, 2, 3].flatMap((t) => [0, 7, 5].map((k, i) => ({ exerciseId: `scales-${t + 1}`, tier: t, key: k, at: T0 + (t * 3 + i) * 3600_000 })));
  return { items: {}, store: { passes: { technique: passes }, rankHW: { technique: 3 }, shownHW: { technique: 3 } }, label: 'built-in shape' };
}

describe('D1 gate sim (SPEC-REHARM v2 §3.1, G-R14) on the owner data shape', () => {
  it('lists the areas whose ready-state changes; the shown level never falls', () => {
    const { items, store, label } = load();
    const stub = {
      passes: (_c: string, a: string) => store.passes?.[a] ?? [],
      rankHW: (_c: string, a: string) => store.rankHW?.[a] ?? null,
      shownHW: (_c: string, a: string) => store.shownHW?.[a] ?? null,
      barHW: () => null,
      placedTier: () => null,
      courseHW: () => null,
    } as never;
    expect(hasKeySets('keys')).toBe(true);
    const rows = courseAreas('keys', { items, axis: stub, now: Date.UTC(2026, 11, 15, 9) });
    const learner = keyLearnerOf(rows) ?? { passes: [], now: 0 };
    const out: string[] = [];
    let changed = 0;
    const recsHave = (sub: string, L: number) => learner.passes.some((p) => subOf(p.exerciseId) === sub && p.tier >= L && p.key !== null);
    for (const r of rows) {
      if (!SUB_AREAS.some((s) => s.area === r.area)) continue;
      const L = Math.min(8, (r.level ?? -1) + 1);
      // every key-based gating sub-area with content at L (D1, every area incl. Technique since owner 2026-12-15), and the
      // subset that "takes part" (the gate before D1)
      const subs = keySubsOf(r.area, L)
        .map((sub) => ({ sub, required: requiredKeys(sub, L) }))
        .filter((x) => x.required.length)
        .map((x) => ({ ...x, missing: x.required.filter((k) => keyPassedAt(x.sub, k, L, learner.passes) === null), part: recsHave(x.sub, L) }));
      const okOld = subs.filter((x) => x.part).every((x) => !x.missing.length);
      const after = subs;
      const now = { ok: after.every((x) => !x.missing.length) };
      // the one gate agrees with the sim's "after"
      expect(keyCoverage(r.area, L, learner.passes).ok, r.area).toBe(now.ok);
      const newly = after.filter((x) => !x.part && x.missing.length).map((x) => `${x.sub} ${x.missing.length}/${x.required.length}`);
      if (okOld !== now.ok) changed++;
      out.push(`${r.area.padEnd(12)} L${r.level ?? '-'} → L${L}: before ${okOld ? 'ready' : 'blocked'}, after ${now.ok ? 'ready' : 'blocked'}${newly.length ? ` (now required: ${newly.join(', ')})` : ''}`);
      // the shown level is the stored high-water or above: D1 never lowers it
      const hw = store.rankHW?.[r.area];
      if (hw !== undefined) expect(r.level ?? -1, r.area).toBeGreaterThanOrEqual(hw);
    }
    console.log(`D1 sim (${label}): ${changed} area(s) change ready-state\n` + out.join('\n'));
    expect(out.length).toBeGreaterThan(0);
  });
});
