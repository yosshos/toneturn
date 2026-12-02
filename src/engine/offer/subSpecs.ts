// Substitution material waits for the plain ii–V–I (owner 2026-12-02, FIXES item 8 made app-wide; PM §15.3.2 row 1):
// every offerable item whose CONTENT holds a tritone substitution, a ♭II7, a backdoor ♭VII7, a ♭VI7, another chromatic
// substitute dominant or a borrowed ♭VImaj7 (subMaterial.ts R1–R8, read by the catalogue scan subScan.ts into the
// generated subSpecData.ts) gets one edge from the plain ii–V–I of its row — the same rule, sources and keys as the
// cadence library's substitution levels (k-cadlib-* after k-cadlib-29 in inversions, g-cadlib-* after g-cadlib-13):
//  - major rows on the plain major ii–V–I, minor rows (a minor tonic) on the plain minor ii–V–i;
//  - same-or-transfer keys (this key, or 2 other keys; a non-keyed item: any 2 keys), as for k-cadlib;
//  - edge source 'cad' (rows 1–3): every selector enforces it and E4 (iii) 'entered' never waives it.
// The sources are an OR over the three instruments; the gate drops a source outside the learner's own catalogue
// (`available`), so a pianist waits on k-cadlib-29, a guitarist on g-cadlib-13, a bassist on b-cadlib-1 / b-cadlib-3.
// The classical cadence family waits on its own plain cadence row, as cadences-2 / cadences-7 already do.

import type { EdgeFrom, PrereqEdge } from './graph';
import { SUB_NODE_ROWS, SUB_SPEC_ROWS } from './subSpecData';

export { SUB_NODE_ROWS, SUB_SPEC_ROWS } from './subSpecData';
export type { SubNodeRow, SubSpecRow } from './subSpecData';

/** Families whose substitution levels the cadence flow's own wildcard edge already holds (graph.ts harmonyFlow). */
export const FLOW_GATED_FAMS: readonly string[] = ['k-cadlib', 'g-cadlib'];

const tech = (id: string) => `tech:${id}`;
/** The plain ii–V–I of a row on each instrument (the picks of the cadence flow's own edges). */
const PLAIN: Record<'major' | 'minor', EdgeFrom[]> = {
  major: [
    { node: tech('k-cadlib-29'), pick: 'set:iivi-(triads|sevenths)~' },
    { node: tech('g-cadlib-13'), pick: 'set:iivi-(triads|sevenths)~' },
    { node: tech('b-cadlib-1'), pick: '^cad~ii-v-i~' },
    { node: tech('b-cadlib-3'), pick: '^cad~ii-v-i~' },
  ],
  minor: [
    { node: tech('k-cadlib-29'), pick: 'set:iivi-m-' },
    { node: tech('g-cadlib-13'), pick: 'set:iivi-m-' },
    { node: tech('b-cadlib-1'), pick: '^cad~m-ii-v-i~' },
    { node: tech('b-cadlib-3'), pick: '^cad~m-ii-v-i~' },
  ],
};
/** The classical cadences (cadences-5's augmented 6th): the plain cadence row, as cadences-2 / cadences-7 wait on it. */
const PLAIN_CLASSICAL: Record<'major' | 'minor', EdgeFrom[]> = {
  major: [{ node: tech('cadences-1') }, { node: tech('k-cadlib-27'), pick: 'set:iivi-triads~' }],
  minor: [{ node: tech('cadences-3') }, { node: tech('k-cadlib-27'), pick: 'set:iivi-m-triads~' }],
};

/** The sources an item of a family waits on, by its row. */
export const subSourcesOf = (fam: string, row: 'major' | 'minor'): EdgeFrom[] => (fam === 'cadences' ? PLAIN_CLASSICAL : PLAIN)[row];

const famOfLevel = (level: string) => level.replace(/-\d+$/, '');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** One edge per (level, spec kind, row) with the options it holds; one per improvisation level / lick. */
export function subEdges(): PrereqEdge[] {
  const by = new Map<string, { level: string; kind: string; row: 'major' | 'minor'; options: number[] }>();
  for (const [level, kind, option, r] of SUB_SPEC_ROWS) {
    const row = r === 'm' ? 'minor' : 'major';
    const k = `${level}|${kind}|${row}`;
    const g = by.get(k) ?? by.set(k, { level, kind, row, options: [] }).get(k)!;
    if (!g.options.includes(option ?? 0)) g.options.push(option ?? 0);
  }
  const out: PrereqEdge[] = [];
  for (const g of by.values())
    out.push({ to: tech(g.level), from: subSourcesOf(famOfLevel(g.level), g.row), kind: 'explicit', class: 'musical', keys: 'same-or-transfer', appliesTo: { kind: `^${esc(g.kind)}$`, options: g.options }, source: 'cad', reason: g.row === 'minor' ? 'the plain minor ii–V–i first' : 'the plain ii–V–I first' });
  // a lick is offered as a library lick (lick:<id>) and as a block G rung of the key ladder (tech:lick-<id>)
  for (const [node, r] of SUB_NODE_ROWS) {
    const row = r === 'm' ? 'minor' : 'major';
    const e = (to: string): PrereqEdge => ({ to, from: PLAIN[row], kind: 'explicit', class: 'musical', keys: 'same-or-transfer', source: 'cad', reason: row === 'minor' ? 'the plain minor ii–V–i first' : 'the plain ii–V–I first' });
    out.push(e(node));
    if (node.startsWith('lick:')) out.push(e(tech(`lick-${node.slice(5)}`)));
  }
  return out;
}
