// A step card's tempo line (docs/mock-drills-levels.html: every step shows "♩ start→target"). One rule for every step:
// the level's own ♩ range where it has one (guitar, bass, jazz levels), else its notes-a-second range on the shared
// ladder (generate.ts nps, capped by gradeSpeeds.ts) in the note value its target is played in (stages.ts playOf: 8ths
// when the 16ths' ♩ would sit under 60; never quarters, a card names the step's own notes, 8ths or 16ths). Hanon's steps read it like every other step (SPEC-TECHNIQUE §4.10).
import type { LevelDef } from './generate';
import { levelDrills } from './plan';
import { playOf } from './stages';

export function levelTempoOf(l: LevelDef): [number, number] | undefined {
  if (l.tempo) return l.tempo;
  if (!l.nps) return undefined;
  const d = levelDrills(l, 'fifths-up')[0];
  if (!d || d.untimed) return undefined;
  const { per } = playOf(d, l.nps[1], true, true);
  return [Math.round((l.nps[0] * 60) / per), Math.round((l.nps[1] * 60) / per)];
}
