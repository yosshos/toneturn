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
    ...wave2(),
    ...wave3(),
    ...wave4(),
    ...wave6(),
    ...techGaps(),
  ];
}

// The piano technique gaps (acceptance run 2026-12-07; topLadder.ts pianoArps / pianoLines), each after the step before it
// on its row:
//  - the inversions hands together, 2 octaves (arpeggios-18), after the one-hand inversions of the same triad
//    (arpeggios-2 major, arpeggios-9 minor); 4 octaves (arpeggios-19) after 2 octaves;
//  - hand-over-hand (arpeggios-20) after the triad hands together in root position (arpeggios-3, or the 3 octaves of
//    arpeggios-12: arpeggios-3 closes after T5);
//  - the skip arpeggio on the triad (arpeggios-21) after the broken chords (arpeggios-8) or the triad hands together
//    over 3 octaves (arpeggios-12: arpeggios-8 closes after T5);
//  - the minor 6 from the 5th of the V (k-sharm-28 option 4) after the 6th-diminished scale (harris-1).
// Every source is open on the target's row at every tier the target is open (tests/techniqueGaps1207.test.ts).
function techGaps(): PrereqEdge[] {
  const tri = (m: 'M' | 'm') => `^arp-triad#${m}$`;
  return [
    edge('arpeggios-18', [{ node: tech('arpeggios-2') }], 'the inversions in each hand first', major),
    edge('arpeggios-18', [{ node: tech('arpeggios-9') }], 'the minor inversions in each hand first', minor),
    edge('arpeggios-19', [{ node: tech('arpeggios-18'), pick: tri('M') }], 'the inversions hands together over 2 octaves first', major),
    edge('arpeggios-19', [{ node: tech('arpeggios-18'), pick: tri('m') }], 'the inversions hands together over 2 octaves first', minor),
    edge('arpeggios-20', [{ node: tech('arpeggios-3'), pick: tri('M') }, { node: tech('arpeggios-12'), pick: tri('M') }], 'the arpeggio hands together first', major),
    edge('arpeggios-20', [{ node: tech('arpeggios-3'), pick: tri('m') }, { node: tech('arpeggios-12'), pick: tri('m') }], 'the minor arpeggio hands together first', minor),
    edge('arpeggios-21', [{ node: tech('arpeggios-8') }, { node: tech('arpeggios-12'), pick: tri('M') }], 'the broken chords or the arpeggio hands together first', major),
    edge('arpeggios-21', [{ node: tech('arpeggios-8') }, { node: tech('arpeggios-12'), pick: tri('m') }], 'the broken chords or the minor arpeggio hands together first', minor),
    edge('k-sharm-28', [{ node: tech('harris-1') }], 'the 6th-diminished scale first', { appliesTo: { options: [4] } }),
  ];
}

// The piano canon, wave 4 (harmony in the key, owner 2026-12-07; k-cadlib-30 … 41, chartDrills.ts wave4Sets): each
// approach waits for the same voicing one step back, on its row —
//  - V7 to every degree (30 shells / 31 rootless / 32 two hands) after that voicing on the ii–V–I (k-cadlib-1 / -6 / -20);
//  - the ii–V to every degree (33 / 34 / 35) after the V7 to every degree in the same voicing (OMT2-4.14: V/x, then its ii);
//  - the tritone ii–V and the backdoor to every degree (36–38, 39–41) after the ii–V to every degree, same voicing.
// The sources are open for good on both rows from the target's tier on (k-cadlib-1 / -6 T3–T4, -20 T7).
function wave4(): PrereqEdge[] {
  const out: PrereqEdge[] = [];
  const row = (n: number, src: string, srcM: string, srcm: string, reason: string) => {
    out.push(edge(`k-cadlib-${n}`, [{ node: tech(src), pick: srcM }], reason, major));
    out.push(edge(`k-cadlib-${n}`, [{ node: tech(src), pick: srcm }], reason, minor));
  };
  const VO = ['shells', 'rootless A / B', 'the two-hand A / B'];
  [1, 6, 20].forEach((src, i) => row(30 + i, `k-cadlib-${src}`, 'cad:ii-v-i~', 'cad:m-ii-v-i~', `${VO[i]} on the ii–V–I first`));
  for (let i = 0; i < 3; i++) {
    row(33 + i, `k-cadlib-${30 + i}`, 'set:w4-v-', 'set:w4m-v-', `the V7 to every degree in ${VO[i]} first`);
    row(36 + i, `k-cadlib-${33 + i}`, 'set:w4-iiv-', 'set:w4m-iiv-', `the ii–V to every degree in ${VO[i]} first`);
    row(39 + i, `k-cadlib-${33 + i}`, 'set:w4-iiv-', 'set:w4m-iiv-', `the ii–V to every degree in ${VO[i]} first`);
  }
  return out;
}

// The piano canon, wave 3 (classical vocabulary, .claude/docs-src/pedagogy/canon-waves-3-4-sources.md; canon-gap B):
//  - B6: the half cadence (cadences-8) after the perfect cadence (cadences-1 / the minor cadential 6/4 of cadences-3) or
//    the plain ii–V–I in triads (k-cadlib-27), as plagal / deceptive wait;
//  - B7: the Phrygian half cadence (cadences-9, minor) after the half cadence (cadences-8, open for good);
//  - B4 / B5: the inverted V7 to the tonic (cadences-10) after the 7th chords in all inversions (k-sharm-49 / -50);
//  - B3: the RCM Level 8 progression (cadences-14) after the cadential 6/4 (cadences-2 / -3) or the ii–V–I in inversions
//    (k-cadlib-29: cadences-2 / -3 close after T4); Levels 9–10 (cadences-15) after Level 8;
//  - B11: the Neapolitan in major (cadences-12) after ii6, the circle and V/V (cadences-4) or the ii–V–I in inversions;
//  - B12a: the German 6th in major (cadences-13) after the Neapolitan in major (the chromatic predominant first);
//  - B16: the rule of the octave (cadences-16) after the inverted V7 (B4) and the RCM progression (its cadential 6/4, B2).
// Every source is a rung open for good on the same row from the target's tier on (or an open alternative beside it).
function wave3(): PrereqEdge[] {
  const iiviInv = { node: tech('k-cadlib-29'), pick: 'set:iivi-(triads|sevenths)~' };
  const iiviInvM = { node: tech('k-cadlib-29'), pick: 'set:iivi-m-' };
  return [
    edge('cadences-8', [{ node: tech('cadences-1') }, { node: tech('k-cadlib-27'), pick: 'set:iivi-triads~' }], 'I–IV–V–I or the plain ii–V–I first', major),
    edge('cadences-8', [{ node: tech('cadences-3'), pick: '^cadence-64#m$' }, { node: tech('k-cadlib-27'), pick: 'set:iivi-m-triads~' }], 'the minor cadence or the plain minor ii–V–i first', minor),
    edge('cadences-9', [{ node: tech('cadences-8'), pick: '^cadence-half#m$' }], 'the half cadence in minor first', minor),
    edge('cadences-10', [{ node: tech('k-sharm-49'), pick: '^hl-7i#o0$' }], 'the 7th chords in all inversions first', major),
    edge('cadences-10', [{ node: tech('k-sharm-50'), pick: '^hl-7i#o7$' }], 'the 7th chords in all inversions first', minor),
    edge('cadences-14', [{ node: tech('cadences-2') }, iiviInv], 'the cadential 6/4 or the ii–V–I in inversions first', major),
    edge('cadences-14', [{ node: tech('cadences-3'), pick: '^cadence-64#m$' }, iiviInvM], 'the minor cadential 6/4 or the minor ii–V–i in inversions first', minor),
    edge('cadences-15', [{ node: tech('cadences-14'), pick: '^cadence-rcm8#M$' }], 'I–IV–V6/4–5/3–I first', major),
    edge('cadences-15', [{ node: tech('cadences-14'), pick: '^cadence-rcm8#m$' }], 'i–iv–V6/4–5/3–i first', minor),
    edge('cadences-12', [{ node: tech('cadences-4') }, iiviInv], 'ii6, the circle and V/V, or the ii–V–I in inversions, first'),
    edge('cadences-13', [{ node: tech('cadences-12') }], 'the Neapolitan in major first'),
    edge('cadences-16', [{ node: tech('cadences-10'), pick: '^cadence-inv#M$' }], 'the inverted V7 to the tonic first'),
    edge('cadences-16', [{ node: tech('cadences-14'), pick: '^cadence-rcm8#M$' }], 'the cadential 6/4 progression first'),
  ];
}

// The piano canon, wave 2 (canon-gap §2 D, owner decisions 2026-12-07): the new harmLadder steps (k-sharm-49 … -64) wait
// for the step the audit names before them, scale by scale — each option (an H_SCALES index) for the same option of its
// source, so the Lydian 7th inversions wait for the Lydian block 7ths, never the major ones. Every source is a rung open
// for good on the same row (topLadder.ts), so no target waits on a closed-out rung.
//  - D5: 7th chords in all inversions, block (k-sharm-49 / -50) after block 7ths (k-sharm-13 / -14) and the triad
//    inversions (k-sharm-43 / -44; the Harris options: their block chords only); broken (-51 / -52) after block;
//  - D3: open triads (-53 / -54) after the triad inversions (k-sharm-43 / -44; the Harris options after their block
//    skip-rule triads, k-sharm-10);
//  - D12: drop 2&4 on the key's scale (-55 / -56) after drop 3 (k-sharm-17 / -18);
//  - D7: shells (-57 / -58) after the 7th chords arpeggiated up the scale (k-sharm-11 / -12);
//  - D16: quartal, 4 notes (-60) after 3 notes (-59);
//  - D14b: the two-hand voicings (-61) after the shells (-57);
//  - D9b: rootless A / B (-62) after the shells (-57) and block 7ths (-13);
//  - D6: block 9ths (-63 / -64) after the 9th arpeggios (k-sharm-47 / -48).
const M7 = [0, 1, 2, 3, 4, 5, 6];
const MIN = [7, 8];
const HARRIS = [9, 10, 11, 12];
function wave2(): PrereqEdge[] {
  const out: PrereqEdge[] = [];
  const per = (to: number, opts: number[], src: number, kind: string, reason: string) => {
    for (const o of opts) out.push(edge(`k-sharm-${to}`, [{ node: tech(`k-sharm-${src}`), pick: `^hl-${kind}#o${o}$` }], reason, { appliesTo: { options: [o] } }));
  };
  per(49, M7, 13, '7b', 'block 7th chords up the scale first');
  per(49, M7, 43, 'ti', 'the triad inversions first');
  per(50, [...MIN, ...HARRIS], 14, '7b', 'block 7th chords up the scale first');
  per(50, MIN, 44, 'ti', 'the triad inversions first');
  per(51, M7, 49, '7i', 'the 7th-chord inversions in block first');
  per(52, [...MIN, ...HARRIS], 50, '7i', 'the 7th-chord inversions in block first');
  per(53, M7, 43, 'ti', 'the close triad inversions first');
  per(54, MIN, 44, 'ti', 'the close triad inversions first');
  per(54, HARRIS, 10, 'tb', 'the block triads (play, skip, play, skip, play) first');
  per(55, M7, 17, 'd3', 'drop 3 up the scale first');
  per(56, MIN, 18, 'd3', 'drop 3 up the scale first');
  per(57, M7, 11, '7a', 'the 7th chords up the scale first');
  per(58, MIN, 12, '7a', 'the 7th chords up the scale first');
  per(60, M7, 59, 'q3', 'the 3-note quartal chords first');
  per(61, M7, 57, 'sh', 'the shells first');
  per(62, M7, 57, 'sh', 'the shells first');
  per(62, M7, 13, '7b', 'block 7th chords up the scale first');
  per(63, M7, 47, '9a', 'the 9th chords arpeggiated first');
  per(64, MIN, 48, '9a', 'the 9th chords arpeggiated first');
  // oblique motion on the minor rows (coordinator 2026-12-07): the minor 6th-diminished borrowing options wait for that
  // scale's chords in moving inversions (k-sharm-14 option 10, the Harris block rung, open for good on the minor row);
  // oblique motion over a held bass (k-sixdim-3) after the first borrowing (k-sharm-19) or the scale of chords (k-sixdim-1)
  for (const [n, os] of [[20, [10, 13]], [21, [10, 11, 12]], [22, [10]], [23, [10]], [24, [10]], [25, [10]], [38, [10]]] as const)
    out.push(edge(`k-sharm-${n}`, [{ node: tech('k-sharm-14'), pick: '^hl-7b#o10$' }], 'the minor 6th-diminished scale of chords first', { appliesTo: { options: [...os] } }));
  out.push(edge('k-sixdim-3', [{ node: tech('k-sharm-19') }, { node: tech('k-sixdim-1') }], 'borrowing one voice, or the scale of chords, first'));
  // guitar: drop 2&4 on the seven-note scales (g-harm-17) after drop 3 on the same scale (g-harm-9, both string sets)
  for (const o of [...M7, ...MIN]) out.push(edge('g-harm-17', [{ node: tech('g-harm-9'), pick: `^hl-d3#o${o}$` }], 'drop 3 up the scale first', { appliesTo: { options: [o] } }));
  return out;
}

// The piano canon, wave 6 (owner 2026-12-07, canon-approval §6): Harris's dominant 6th-dim scales in the scale engine
// (scales-38) after their up-and-down line (harris-26); every scale form on the four Harris scales (scales-39, a 3rd /
// 6th / 10th apart) after the dominant two (major rows) or the minor 6th-dim scale in contrary motion (minor rows); the
// formula and 4 octaves (scales-40) after the forms apart.
function wave6(): PrereqEdge[] {
  return [
    edge('scales-38', [{ node: tech('harris-26') }], 'the dominant 6th-dim scales up and down first'),
    edge('scales-39', [{ node: tech('scales-38') }], 'the dominant 6th-dim scales hands together first', major),
    edge('scales-39', [{ node: tech('scales-31') }], 'the minor 6th-dim scale hands together first', minor),
    edge('scales-40', [{ node: tech('scales-39') }], 'the Harris scales a 3rd, 6th and 10th apart first'),
  ];
}
