// The owner-named drill edges (docs/MORNING-QUESTIONS.md "Morning 2026-12-01" Q2, owner answers 2026-12-01; PM v12.18
// §15.3.2 "Musical edges the owner named"): explicit, musical, enforced in every selector like rows 1–3. Only explicit
// catalogue ids (verified against the catalogue on 2026-12-01); nothing inferred from names at runtime.
//  - Q-OG-3 a triad arpeggio after the scale of the same kind (major / minor), in this key or 2 other keys;
//  - Q-OG-4a each mode after its parent major scale (in the parent key, or 2 other keys) — the modes track only; the
//    Barry Harris track (harris, k-sharm Harris view, g-harris) has no modes edge;
//  - Q-OG-4b no edge between melodic and harmonic minor; each after natural minor where a pure natural-minor level exists
//    (guitar g-scales-16, bass b-scale-3; the piano has none: its natural minor always shares a level with another minor);
//  - Q-OG-4c the blues scale before the blues licks and the blues improvisation level.
// No import from the catalogue (graph.ts stays pure): the ids are data.

import type { PrereqEdge } from './graph';
import { BOUNDARY_DEFAULTS, familyStored } from '../registry/owner';

type From = { node: string; pick?: string; off?: number };
const tech = (id: string) => `tech:${id}`;
const edge = (to: string, from: From[], reason: string, x: Partial<PrereqEdge> = {}): PrereqEdge => ({ to, from, kind: 'explicit', class: 'musical', keys: 'same-or-transfer', source: 'owner', reason, ...x });

/** The major-scale levels that count as "the major scale" in a key (pure major levels only). */
const MAJOR_SCALE_SRC = ['scales-1', 'scales-2', 'scales-3', 'scales-4', 'scales-8', 'g-scales-4', 'g-scales-5', 'b-scale-2'];
/** Those written for an instrument (its families' levels). */
const majorScalesOf = (inst: string): string[] => MAJOR_SCALE_SRC.filter((id) => familyStored(id.replace(/-\d+$/, '')) === inst);
/** The minor-scale levels that count as "the minor scale" in a key (levels of minor scales only). */
export const MINOR_SCALE_SRC_PIANO = ['scales-5', 'scales-6', 'scales-13', 'scales-15', 'scales-17', 'scales-18'];
/** Q-OG-3: triad arpeggio levels (major and / or minor triads only). */
export const TRIAD_ARPS = { major: ['arpeggios-1', 'arpeggios-2'], minor: ['arpeggios-9'], both: ['arpeggios-3', 'arpeggios-6'] };
/** Q-OG-4a: a mode's parent major key, in semitones from the mode's tonic (the rung's root): Dorian on D → C (+10). */
export const MODE_PARENT_OFF: Record<string, number> = { dorian: 10, phrygian: 8, lydian: 7, mixolydian: 5, locrian: 1 };
/** Q-OG-4a: the modes track's scale levels by mode (untagged hub levels; each is one mode). */
export const MODE_LEVELS: { id: string; inst: 'piano' | 'guitar' | 'bass'; mode: string }[] = [
  { id: 'scales-19', inst: 'piano', mode: 'dorian' },
  { id: 'scales-20', inst: 'piano', mode: 'dorian' },
  { id: 'scales-21', inst: 'piano', mode: 'mixolydian' },
  { id: 'scales-22', inst: 'piano', mode: 'lydian' },
  { id: 'scales-23', inst: 'piano', mode: 'lydian' },
  { id: 'scales-24', inst: 'piano', mode: 'phrygian' },
  { id: 'scales-25', inst: 'piano', mode: 'phrygian' },
  { id: 'scales-26', inst: 'piano', mode: 'locrian' },
  { id: 'scales-27', inst: 'piano', mode: 'locrian' },
];
/** Q-OG-4a: the mode views of the key ladder (a scale level shown as one mode on the major rows; `tag` = the mode). */
export const MODE_VIEWS: { id: string; inst: 'piano' | 'guitar' | 'bass'; tags: string[] }[] = [
  { id: 'scales-17', inst: 'piano', tags: ['aeolian'] },
  { id: 'scales-18', inst: 'piano', tags: ['aeolian'] },
  { id: 'scales-33', inst: 'piano', tags: ['aeolian'] },
  { id: 'g-scales-13', inst: 'guitar', tags: ['aeolian'] },
  { id: 'g-scales-16', inst: 'guitar', tags: ['aeolian'] },
  { id: 'g-scales-14', inst: 'guitar', tags: ['dorian', 'mixolydian'] },
  { id: 'g-scales-15', inst: 'guitar', tags: ['lydian', 'phrygian'] },
  { id: 'g-scales-7', inst: 'guitar', tags: ['locrian'] },
  { id: 'b-scale-3', inst: 'bass', tags: ['aeolian'] },
  { id: 'b-scale-12', inst: 'bass', tags: ['aeolian'] },
  { id: 'b-scale-4', inst: 'bass', tags: ['dorian', 'mixolydian'] },
  { id: 'b-scale-8', inst: 'bass', tags: ['lydian', 'phrygian'] },
];
/** Q-OG-4b: harmonic and melodic minor levels after the pure natural-minor level of their instrument. */
export const AFTER_NATURAL_MINOR: { to: string; from: string }[] = [
  { to: 'g-scales-17', from: 'g-scales-16' },
  { to: 'g-scales-18', from: 'g-scales-16' },
  { to: 'b-scale-7', from: 'b-scale-3' },
];
/** Q-OG-4c: the blues-scale levels (any one) and what waits for them. */
export const BLUES_SCALE_SRC = ['scales-29', 'g-scales-3', 'b-scale-3'];
export const BLUES_LICKS = ['blues-grace', 'blues-down', 'blues-trip'];
export const BLUES_IMPROV = ['blues'];

export function ownerEdges(): PrereqEdge[] {
  const out: PrereqEdge[] = [];
  const maj = majorScalesOf(BOUNDARY_DEFAULTS.instrumentDefault).map((id) => ({ node: tech(id) }));
  const min = MINOR_SCALE_SRC_PIANO.map((id) => ({ node: tech(id) }));
  // Q-OG-3
  for (const id of TRIAD_ARPS.major) out.push(edge(tech(id), maj, 'the major scale first'));
  for (const id of TRIAD_ARPS.minor) out.push(edge(tech(id), min, 'the minor scale first'));
  for (const id of TRIAD_ARPS.both) {
    out.push(edge(tech(id), maj, 'the major scale first', { group: 'major' }));
    out.push(edge(tech(id), min, 'the minor scale first', { group: 'minor' }));
  }
  // Q-OG-4a: the untagged mode levels (hub, coach) and the tagged mode views (the key ladder's rungs)
  for (const m of MODE_LEVELS) out.push(edge(tech(m.id), majorScalesOf(m.inst).map((s) => ({ node: tech(s), off: MODE_PARENT_OFF[m.mode] })), 'its parent major scale first'));
  for (const v of MODE_VIEWS)
    for (const tag of v.tags)
      // the Aeolian view is played from the row's 6th degree: its parent major is the row's own key
      out.push(edge(tech(v.id), majorScalesOf(v.inst).map((s) => ({ node: tech(s), ...(tag === 'aeolian' ? {} : { off: MODE_PARENT_OFF[tag] }) })), 'its parent major scale first', { appliesTo: { tag } }));
  // Q-OG-4b
  for (const x of AFTER_NATURAL_MINOR) out.push(edge(tech(x.to), [{ node: tech(x.from) }], 'natural minor first'));
  // Q-OG-4c: a lick as a library lick (lick:<id>) and as a block G rung of the key ladder (tech:lick-<id>)
  const blues = BLUES_SCALE_SRC.map((id) => ({ node: tech(id) }));
  for (const id of BLUES_LICKS) {
    out.push(edge(`lick:${id}`, blues, 'the blues scale first'));
    out.push(edge(tech(`lick-${id}`), blues, 'the blues scale first'));
  }
  for (const id of BLUES_IMPROV) out.push(edge(`improv:${id}`, blues, 'the blues scale first'));
  return out;
}
