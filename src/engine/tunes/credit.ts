// What one Role take credits (SPEC-STANDARDS-LIBRARY v1.6 §13.5, SPEC-SOLO-PIANO v0.6 §10): each take credits its own area
// and its Role card, never two areas' levels, never Repertoire (Repertoire reads the tune chip only, rank.ts). Pure.
//
//   • An 'area' Role (piano: Comp, Improvise): an item of the Role's area at the level the take asked (the Comping ladder,
//     the improvisation rule); never a `solo:` record (an improvisation over LH roots is not a realisation).
//   • A 'realisation' Role (piano: Solo piano): the `solo:<sub>:<tuneId>:<tier>` records of the Solo sub-areas its LH
//     pattern and RH content touch, at the LH pattern's level — Bass for a bass line or tenths (+ Time), LH harmony for
//     voicings or a comp rhythm (+ the shared voicing / comp-rhythm vocabulary), both by component for a mixed pattern (a
//     failed component credits nothing), Chord melody when the RH voiced the melody inside the chords, Harmonize when the
//     take reharmonised by a rule. Never the Comping level (it rises only from two-hand Comp takes).
//   • SHADOW (owner Q6, until the 2027-01-08 review): the `solo:` records are computed and logged (`would`), never written
//     to the pass log, as every Solo record today (soloEvidence.ts).

import type { StandardEntry } from '../../content/standards/schema';
import { soloSubRecordId, SOLO_SHADOW_UNTIL } from '../soloEvidence';
import { roleDefOf, type RoleId, type TunesTrack } from './tunesTrack';
import { takeCardLevel, takeDir, type RoleTake, type TuneDir } from './roles';

/** SPEC-SOLO-PIANO v0.6 §10.1 the Solo sub-areas by the LH's role (ids [P]; `reharm` keeps its id). */
export type SoloSubId = 'bass' | 'lhharmony' | 'chordmelody' | 'reharm';

export interface RoleCredit {
  role: RoleId;
  /** An 'area' Role's item: the area and the level the take asked (the item path judges the take by its own pass rule). */
  areaItem: { area: string; level: number } | null;
  /** The level the take counts at on its card (null: none) and its tempo for the top clean tempo (null: not clean). */
  card: { level: number | null; bpm: number | null };
  /** A realisation Role's records, one per Solo sub-area it touches (only when clean). */
  solo: { sub: SoloSubId; record: string }[];
  /** The records are shadow (computed and logged, never written to the pass log). */
  shadow: boolean;
  /** Also the shared voicing / comp-rhythm vocabulary (LH voicings or a comp rhythm). */
  vocabulary: boolean;
  /** Also Time (the bass line's time). */
  time: boolean;
  /** §14.4 the direction Role only. */
  dir: TuneDir | null;
}

/** §13.5 / SOLO §10.2 the Solo sub-areas one clean realisation take touches. */
export function soloSubsOf(c: RoleTake['content']): { subs: SoloSubId[]; vocabulary: boolean; time: boolean } {
  if (!c) return { subs: [], vocabulary: false, time: false };
  const bassOk = c.lh === 'bassline' || c.lh === 'tenths' || (c.lh === 'mixed' && !!c.parts?.bass);
  const chordOk = c.lh === 'voicings' || c.lh === 'comprhythm' || (c.lh === 'mixed' && !!c.parts?.chord);
  // a mixed pattern's home is LH harmony, Bass its also-record (SOLO §10.2 item 3); order: home first
  const subs: SoloSubId[] = [...(chordOk ? ['lhharmony' as const] : []), ...(bassOk ? ['bass' as const] : []), ...(c.voicedMelody ? ['chordmelody' as const] : []), ...(c.reharm ? ['reharm' as const] : [])];
  return { subs, vocabulary: chordOk, time: bassOk };
}

/** §14.12 the home Solo sub-area of a realisation take: Harmonize when it reharmonised by a rule, Chord melody when the RH
 *  voiced the melody inside the chords, else the LH pattern's home (a mixed pattern: LH harmony). Null: none. */
export function homeSoloSub(c: RoleTake['content']): SoloSubId | null {
  if (!c) return null;
  if (c.reharm) return 'reharm';
  if (c.voicedMelody) return 'chordmelody';
  return soloSubsOf(c).subs[0] ?? null;
}

/** §13.5 what one Role take writes. */
export function roleTakeCredit(tt: TunesTrack, take: RoleTake, record: StandardEntry, hasMelody: boolean): RoleCredit {
  const def = roleDefOf(tt, take.role);
  const card = { level: takeCardLevel(take, record), bpm: take.clean ? take.bpm : null };
  const dir = take.role === tt.directionRole ? takeDir(take, hasMelody) : null;
  const shadow = new Date(take.at).toISOString().slice(0, 10) < SOLO_SHADOW_UNTIL;
  if (!def || def.credit === 'area') return { role: take.role, areaItem: def ? { area: def.area, level: take.level } : null, card, solo: [], shadow, vocabulary: false, time: false, dir };
  const s = take.clean ? soloSubsOf(take.content) : { subs: [], vocabulary: false, time: false };
  return { role: take.role, areaItem: null, card, solo: s.subs.map((sub) => ({ sub, record: soloSubRecordId(sub, take.tuneId, take.level) })), shadow, vocabulary: s.vocabulary, time: s.time, dir };
}
