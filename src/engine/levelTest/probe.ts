// The probe generator (docs/SPEC-LEVEL-TEST-ADAPTIVE.md v0.4 §3.2, §3.5): the probe for level L is the band's middle
// (a typical level-L realisation, by combination load) among the steps of the unit's anchor; the anchor is the least
// practised valid one, kept through the bracket; the confirmation is on the least practised OTHER anchor with a step at
// that level (else the same anchor in a new key, logged); keys and variations through the one ranker (rankAxes), the
// least practised first and never one this test already asked. Data in, choices out; no course, family or key names. Pure.

import { rankAxes } from '../variation/rank';
import type { AnchorDef, TestUnit, UnitStep, UseData } from './types';

/** A deterministic tie-break from a seed and a text (ties random, reproducible on resume). */
export function hashOf(seed: string, s: string): number {
  let h = 2166136261;
  const t = `${seed}|${s}`;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The anchor's steps at one level: the chain continues where the previous family ends, so at a level the LATEST family
 *  of the chain with steps there is the anchor's material (its steps only). */
export function anchorStepsAt(u: Pick<TestUnit, 'steps'>, a: AnchorDef, level: number): UnitStep[] {
  const at = u.steps.filter((s) => s.level === level && a.families.includes(s.family));
  const fam = [...a.families].reverse().find((f) => at.some((s) => s.family === f));
  return at.filter((s) => s.family === fam).sort((x, y) => x.load - y.load);
}

/** §3.5: the valid anchors with a step at `level` (the registry already filtered the track and the input). */
export const anchorsAt = (u: Pick<TestUnit, 'steps' | 'anchors'>, level: number): AnchorDef[] => u.anchors.filter((a) => anchorStepsAt(u, a, level).length > 0);

/** Use of an anchor: its families' takes summed; its last take the newest of theirs. */
const anchorUse = (a: AnchorDef, use: UseData): { takes: number; last: number } => ({
  takes: a.families.reduce((n, f) => n + (use.takes[f] ?? 0), 0),
  last: Math.max(0, ...a.families.map((f) => use.last?.[f] ?? 0)),
});

/** §3.5: the least practised anchor with a step at `level` (fewest takes, then the oldest last take, ties by the seed);
 *  `avoid`: anchors not to pick (the bracket's anchor, for the confirmation). null: none. */
export function pickAnchor(u: Pick<TestUnit, 'steps' | 'anchors'>, level: number, use: UseData, seed: string, avoid: readonly string[] = []): AnchorDef | null {
  const cands = anchorsAt(u, level).filter((a) => !avoid.includes(a.id));
  if (!cands.length) return null;
  const takes: Record<string, number> = {};
  for (const a of cands) takes[a.id] = anchorUse(a, use).takes;
  const r = rankAxes(cands, { use: takes, weak: Object.fromEntries(cands.map((a) => [a.id, 0])) }, { axisOf: (a) => a.id, then: (a) => [anchorUse(a, use).last], tie: (a) => hashOf(seed, a.id) });
  return r[0]?.c ?? null;
}

/** §3.2: the band's middle among the anchor's steps at the level (by load; `avoid`: steps already probed this test). */
export function bandMiddle(steps: readonly UnitStep[], avoid: ReadonlySet<string> = new Set()): UnitStep | null {
  const fresh = steps.filter((s) => !avoid.has(s.id));
  const xs = [...(fresh.length ? fresh : steps)].sort((a, b) => a.load - b.load);
  return xs.length ? xs[Math.floor((xs.length - 1) / 2)] : null;
}

/** §3.2: the least practised key of a step (rankAxes over the step's keys: the key's takes; the keys this test asked
 *  go last, so every take of a test is a new key while one is left). null: a step with no key. */
export function pickKey(stepId: string, keys: readonly number[], use: UseData, asked: readonly number[], seed: string): number | null {
  if (!keys.length) return null;
  const takes: Record<string, number> = {};
  for (const k of keys) takes[String(k)] = use.keyTakes?.[`${stepId}|${k}`] ?? 0;
  const r = rankAxes(keys, { use: takes, weak: Object.fromEntries(keys.map((k) => [String(k), 0])) }, { axisOf: (k) => String(k), markOf: (k) => String(k), avoid: asked.map(String), avoidMode: 'last', tie: (k) => hashOf(seed, `${stepId}:${k}`) });
  return r[0]?.c ?? keys[0];
}

/** A chosen probe of a unit at a level (before the key and tempo, which the caller's catalogue knows). */
export interface ProbeChoice {
  step: UnitStep;
  anchor: AnchorDef;
  /** The confirmation had no other anchor at that level: the same anchor in a new key (logged). */
  sameAnchor?: true;
}

/** The probe for a unit at `level`: on `anchor` (the bracket's), or for a confirmation on another anchor. */
export function chooseProbe(u: Pick<TestUnit, 'steps' | 'anchors'>, level: number, anchor: AnchorDef, o: { confirm?: boolean; use: UseData; seed: string; asked: ReadonlySet<string> }): ProbeChoice | null {
  if (o.confirm) {
    const other = pickAnchor(u, level, o.use, o.seed, [anchor.id]);
    if (other) {
      const step = bandMiddle(anchorStepsAt(u, other, level), o.asked);
      if (step) return { step, anchor: other };
    }
    const step = bandMiddle(anchorStepsAt(u, anchor, level), o.asked);
    return step ? { step, anchor, sameAnchor: true } : null;
  }
  const own = anchorStepsAt(u, anchor, level);
  const step = bandMiddle(own, o.asked);
  if (step) return { step, anchor };
  // the bracket's anchor has no step at this level (a gap): the least practised anchor that has one
  const alt = pickAnchor(u, level, o.use, o.seed);
  const s2 = alt ? bandMiddle(anchorStepsAt(u, alt, level), o.asked) : null;
  return alt && s2 ? { step: s2, anchor: alt } : null;
}
