// The Roles of a tune, the Role card and the tune chip (SPEC-STANDARDS-LIBRARY v1.6 §13, owner 2026-12-15). One engine for
// every tunes repertoire: the Roles come from the TunesTrack config (tunesTrack.ts), never from a literal here. Pure.
//
//   • A Role take: one run of the whole form in one Role, graded by that Role's grader (clean = the whole form clean,
//     >= 95 % notes, SPEC-EVIDENCE-RULE), with the level of what it asked (the Comping ladder, the improvisation rule's
//     stage, the Solo LH pattern) and the learner's level in the Role's area WHEN IT WAS PLAYED (the cap, §13.2).
//   • The card (§13.2): its level = the highest level at which the tune was played clean in that Role AT that level's target
//     tempo (§13.4), each take capped by its own area level; it rises only from a new take (a card says what was played on
//     this tune, never what an area level says). Its top clean tempo = the fastest clean take at any level. A Role with no
//     counted take has no level (no zero, memory no-discouraging-zeros).
//   • The chip (§13.6): the lowest card level among the Roles open at the learner's level; a Role not yet open is not
//     required; the chip never drops (§13.3: max(chip shown, the lowest open card)). It is the tune's level, never
//     "complete".
//   • The direction (§14.4): only the track's direction Role sets it, by what each chorus asked and was graded clean, never
//     by audio guessing.

import type { StandardEntry } from '../../content/standards/schema';
import { targetTempo } from '../standardsLib/targetTempo';
import type { RoleId, TunesTrack } from './tunesTrack';

/** §14.4 one chorus of a direction-Role take: a head chorus (graded against the PD melody) or an improvised (solo) chorus
 *  (graded by one open improvisation rule). */
export interface TuneChorus {
  kind: 'head' | 'improv';
  clean: boolean;
}

/** The Solo-piano content of a realisation take (§13.5, SPEC-SOLO-PIANO v0.6 §10): what the LH did and what the RH did. */
export interface RealisationContent {
  /** The LH pattern's role: a bass line (or tenths), voicings or a comp rhythm, or a mixed pattern (stride, waltz bass). */
  lh: 'bassline' | 'tenths' | 'voicings' | 'comprhythm' | 'mixed';
  /** A mixed pattern's component verdicts (each part's own note verdict; a failed part credits nothing). */
  parts?: { bass: boolean; chord: boolean };
  /** The RH voiced the melody inside the chords (Chord melody). */
  voicedMelody?: boolean;
  /** The take reharmonised the tune by a rule (Harmonize). */
  reharm?: boolean;
}

export interface RoleTake {
  tuneId: string;
  role: RoleId;
  /** ms */
  at: number;
  bpm: number;
  key: number | null;
  /** One clean run of the whole form by the Role's grader. */
  clean: boolean;
  /** The level of what the take asked. */
  level: number;
  /** The learner's level in the Role's own sub-area (its key table's: TunesRoleDef.keySub; the area's where that has no level
   *  yet) when the take was played (null: none yet). Owner 2026-12-20: never the area's minimum. The stored field keeps its name. */
  areaLevel: number | null;
  /** The direction Role only: its choruses, each with its own grade. */
  choruses?: TuneChorus[];
  /** Played with the chart and the melody hidden (the run mode of pieces, §14.6). */
  memory?: boolean;
  /** A realisation Role only (SPEC-SOLO-PIANO v0.6 §10). */
  content?: RealisationContent;
  /** v1.8 §13.5 the take's id (the take store's): one take, read through any card or area, is one take. */
  id?: string;
  /** v1.8 §13.5 a realisation take with an improvised RH: the improvisation rule's stage level and the learner's Improv
   *  area level when played (the Improvise card's level = min of the two, at the take's tempo). */
  improv?: { level: number; areaLevel: number | null };
  /** v1.8 set on a take derived from a realisation take (the Improvise card's `in Solo piano` row). */
  fromRole?: RoleId;
}

/** The parent tune of a record id (a view record counts as its parent, §14.3). */
export function tuneIdOf(id: string, byId: (id: string) => StandardEntry | undefined): string {
  const e = byId(id);
  return e && 'viewOf' in e && e.viewOf ? e.viewOf : id;
}

const EPS = 1e-6;

/** §13.2 / §13.4 the level a take is counted at on its card: clean, capped by the area level when played, and at the target
 *  tempo of that level; null when it counts at no level (a clean take below target still raises the top tempo). */
export function takeCardLevel(t: Pick<RoleTake, 'clean' | 'level' | 'areaLevel' | 'bpm'>, record: StandardEntry): number | null {
  if (!t.clean || t.areaLevel === null) return null;
  const lv = Math.max(0, Math.min(t.level, t.areaLevel));
  return t.bpm + EPS >= targetTempo(record, lv) ? lv : null;
}

export interface RoleCard {
  role: RoleId;
  /** The highest level played clean at its target in this Role (null: none yet; no zero is shown). */
  level: number | null;
  /** The fastest clean take in this Role at any level (null: none). */
  topBpm: number | null;
  /** When the card's level was set (ms), null with no level. */
  at: number | null;
  /** The key of that take. */
  key: number | null;
}

/** §13.2 the card of one Role on one tune, from that Role's takes on the tune (any order). */
export function roleCard(role: RoleId, takes: readonly RoleTake[], record: StandardEntry): RoleCard {
  let level: number | null = null;
  let at: number | null = null;
  let key: number | null = null;
  let topBpm: number | null = null;
  for (const t of takes) {
    if (t.role !== role) continue;
    if (t.clean) topBpm = Math.max(topBpm ?? 0, t.bpm);
    const lv = takeCardLevel(t, record);
    if (lv !== null && (level === null || lv > level || (lv === level && at !== null && t.at < at))) {
      level = lv;
      at = t.at;
      key = t.key;
    }
  }
  return { role, level, topBpm, at, key };
}

/** §13.6 / §13.3 the chip: the lowest card level among the open Roles; never below the chip already shown. Null = no level
 *  yet (a Role open with no card holds the chip where it is, at nothing when there is none). */
export function tuneChip(cards: readonly RoleCard[], open: readonly RoleId[], shown: number | null = null): number | null {
  const lv = open.map((r) => cards.find((c) => c.role === r)?.level ?? null);
  const low = !lv.length || lv.some((x) => x === null) ? null : Math.min(...(lv as number[]));
  if (low === null) return shown;
  return shown === null ? low : Math.max(shown, low);
}

export type TuneDir = 'melody' | 'improv' | 'both';

/**
 * §14.4 the direction of one direction-Role take: head-only, all heads clean → melody; solo choruses only, all clean →
 * improv; head–solo–head all clean → both; a solo chorus not clean with every head clean → melody (never the reverse).
 * A head chorus counts only when the tune has a PD melody (a protected melody is never served, §13.1). Null otherwise.
 */
export function takeDir(t: Pick<RoleTake, 'choruses'>, hasMelody: boolean): TuneDir | null {
  const cs = t.choruses ?? [];
  const heads = hasMelody ? cs.filter((c) => c.kind === 'head') : [];
  const solos = cs.filter((c) => c.kind === 'improv');
  const headsOk = heads.length > 0 && heads.every((c) => c.clean);
  const solosOk = solos.length > 0 && solos.every((c) => c.clean);
  if (headsOk && solosOk) return 'both';
  if (headsOk) return 'melody';
  if (solosOk && !heads.length) return 'improv';
  return null;
}

/** The direction slots and the from-memory level of one tune: the highest level of a direction-Role take filling each slot
 *  (the card rule, with the take's choruses in place of the whole-form verdict for the direction). */
export function tuneDirs(tt: Pick<TunesTrack, 'directionRole'>, takes: readonly RoleTake[], record: StandardEntry, hasMelody: boolean): { dirs: { melody?: number; improv?: number }; memoryAt?: number } {
  const dirs: { melody?: number; improv?: number } = {};
  let memoryAt: number | undefined;
  for (const t of takes) {
    if (t.role !== tt.directionRole) continue;
    const d = takeDir(t, hasMelody);
    if (!d) continue;
    const lv = takeCardLevel({ ...t, clean: true }, record);
    if (lv === null) continue;
    if (d !== 'improv') dirs.melody = Math.max(dirs.melody ?? -1, lv);
    if (d !== 'melody') dirs.improv = Math.max(dirs.improv ?? -1, lv);
    if (t.memory && t.clean) memoryAt = Math.max(memoryAt ?? -1, lv);
  }
  return { dirs, ...(memoryAt !== undefined ? { memoryAt } : {}) };
}
