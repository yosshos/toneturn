// The piano canon's wave-1 edges (.claude/docs-src/canon-gap.md, owner-approved plan 2026-12-07): the rungs wave 1 wired
// into the key session wait for the rung the audit names as their prerequisite. Explicit, musical, enforced in every
// selector like rows 1–3 (source 'canon'); keyed: met in this key or in 2 other keys. Only catalogue ids (data).
//  - B3 / B14: ii6, the circle and V/V (cadences-4) after the cadential 6/4 (cadences-2);
//  - B8 / B9: plagal and deceptive (cadences-6) after I–IV–V–I or the plain ii–V–I (as cadences-2);
//  - B11 / B12a: the Neapolitan and the augmented 6th (cadences-5) after the minor ii°6 and the circle (cadences-7: the
//    N6 takes the place of the ii°6 as the predominant);
//  - F1: the walking left hand (k-cadlib-7) after rootless A / B on the ii–V–i (k-cadlib-6);
//  - D10 / D11: drop 2 and drop 3 on the ii–V family (k-cadlib-10 / -14) after drop 2 / drop 3 up the key's scale
//    (k-sharm-15 / -17 option 0 on the major rows, k-sharm-16 / -18 option 7 on the minor rows);
//  - B13: the diatonic cycle in 7th chords (k-vl-5) after block 7th chords up the scale (k-sharm-13 option 0).
// A pick `^<kind>#o<option>$` names one option, `^<kind>#m$` the minor spec of a kind (graph.ts pickMatches).
// Every source stays open as long as its target (code review 2026-12-07): cadences-2 and cadences-7 close after T4, so
// cadences-4 (open from T4 for good) and cadences-5 (T6 / T7) also accept the ii–V–I in inversions (k-cadlib-29, open
// for good) — ii6 is an inversion of the ii; the N6 / +6 replace the minor predominant — or a learner placed at T6 would
// wait forever. The row pairs (k-cadlib-7 / -10 / -14) carry `rowAlt`: a whole-level item with no row takes either.

import type { PrereqEdge } from './graph';

type From = { node: string; pick?: string };
const tech = (id: string) => `tech:${id}`;
const edge = (to: string, from: From[], reason: string, x: Partial<PrereqEdge> = {}): PrereqEdge => ({ to: tech(to), from, kind: 'explicit', class: 'musical', keys: 'same-or-transfer', source: 'canon', reason, ...x });
const major = { group: 'major', rowAlt: true } as const;
const minor = { group: 'minor', rowAlt: true } as const;

export function canonEdges(): PrereqEdge[] {
  return [
    edge('cadences-4', [{ node: tech('cadences-2') }, { node: tech('k-cadlib-29'), pick: 'set:iivi-(triads|sevenths)~' }], 'the cadential 6/4 or the ii–V–I in inversions first'),
    edge('cadences-6', [{ node: tech('cadences-1') }, { node: tech('k-cadlib-27'), pick: 'set:iivi-triads~' }], 'I–IV–V–I or the plain ii–V–I first'),
    edge('cadences-5', [{ node: tech('cadences-7') }, { node: tech('k-cadlib-29'), pick: 'set:iivi-m-' }], 'the minor ii°6 and the circle, or the minor ii–V–i in inversions, first'),
    edge('k-cadlib-7', [{ node: tech('k-cadlib-6'), pick: 'cad:ii-v-i~' }], 'rootless A / B on the ii–V–I first', major),
    edge('k-cadlib-7', [{ node: tech('k-cadlib-6'), pick: 'cad:m-ii-v-i~' }], 'rootless A / B on the minor ii–V–i first', minor),
    edge('k-cadlib-10', [{ node: tech('k-sharm-15'), pick: '^hl-d2#o0$' }], 'drop 2 up the scale first', major),
    edge('k-cadlib-10', [{ node: tech('k-sharm-16'), pick: '^hl-d2#o7$' }], 'drop 2 up the harmonic minor first', minor),
    edge('k-cadlib-14', [{ node: tech('k-sharm-17'), pick: '^hl-d3#o0$' }], 'drop 3 up the scale first', major),
    edge('k-cadlib-14', [{ node: tech('k-sharm-18'), pick: '^hl-d3#o7$' }], 'drop 3 up the harmonic minor first', minor),
    // options 0–1 only: option 2 (the ii–V chain) stays in Drills and does not wait
    edge('k-vl-5', [{ node: tech('k-sharm-13'), pick: '^hl-7b#o0$' }], 'block 7th chords up the scale first', { appliesTo: { options: [0, 1] } }),
  ];
}
