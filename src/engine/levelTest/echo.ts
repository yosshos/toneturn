// SPEC-LEVEL-TEST-ADAPTIVE §3.3 (amended 2026-12-21, owner "Echo timing"): the by-ear echo probes of one unit. The first echo
// probe is free (no click: the call, then the answer in the learner's own time, graded by the one free grader); the unit's
// next echo probes start at the engine's slow start and rise by its step (tempo/start.ts echoProbeBpm), never past the probe
// tempo of the step's target. Data in (the unit's earlier probes, which of them were echoes), the plan out; no course names. Pure.

import type { Drill } from '../drills/types';
import { isEchoCall } from '../drills/echoFree';
import { echoProbeBpm } from '../tempo/start';

/** What an echo probe asks: free time, or a click at this tempo (♩). */
export type EchoProbe = { free: true } | { bpm: number };

/** The plan of the unit's next echo probe: `before` = how many echo probes of this unit came before it. */
export function echoProbeOf(before: number, targetBpm: number): EchoProbe {
  const bpm = echoProbeBpm(before, targetBpm);
  return bpm === null ? { free: true } : { bpm };
}

/** How many of a unit's earlier probes were echoes. */
export const echoesBefore = <P,>(prior: readonly P[], isEcho: (p: P) => boolean): number => prior.filter(isEcho).length;

/**
 * The probe's drill for a by-ear echo: the first of the unit is free time (`rubatoOnly`: no click, graded by the free grader);
 * the next ones sit at their step's tempo. Any other drill is returned as it is (the caller sets the probe tempo).
 */
export function echoProbeDrill(d: Drill, before: number, targetBpm: number): Drill | null {
  if (!isEchoCall(d)) return null;
  const ep = echoProbeOf(before, targetBpm);
  return 'free' in ep ? { ...d, rubatoOnly: true, spec: { ...d.spec, tempo: d.startBpm, target: d.startBpm } } : { ...d, startBpm: ep.bpm, spec: { ...d.spec, tempo: ep.bpm } };
}
