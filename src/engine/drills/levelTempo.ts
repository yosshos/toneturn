// A step card's tempo line (docs/mock-drills-levels.html: every step shows "♩ start→target"). One rule for every step:
// the level's own ♩ range where it has one (guitar, bass, jazz levels), else its range on the shared ladder in the note
// value its target is played in (stages.ts playOf: 8ths when the 16ths' ♩ would sit under 60; never quarters, a card
// names the step's own notes, 8ths or 16ths): the target is the level's notes a second (generate.ts nps, capped by
// gradeSpeeds.ts), the START is the first take's - the one function the coach opens a fresh item with (firstTempo.ts
// startBpm), never a share of the target of the card's own (owner 2026-12-19: card ♩79, first take ♩60). Hanon's steps
// read it like every other step (SPEC-TECHNIQUE §4.10).
import type { LevelDef } from './generate';
import { itemTargetBpm, levelDrills } from './plan';
import { playOf } from './stages';
import { notesPerBeat } from './analyze';
import { startBpm } from '../tempo/firstTempo';

export function levelTempoOf(l: LevelDef): [number, number] | undefined {
  if (l.tempo) return l.tempo;
  if (!l.nps) return undefined;
  const d = levelDrills(l, 'fifths-up')[0];
  if (!d || d.untimed) return undefined;
  // the first take's start: the one function the coach opens a fresh item with (no history, no learner level)
  const npb = Math.max(0.25, notesPerBeat(d));
  const startNps = (startBpm({}, d, itemTargetBpm(d)) * npb) / 60;
  // one note value for the pair: the first take's (what it shows), the target in the same value - a ladder that later
  // crosses from 8ths to 16ths (playOf's band) still reads as one rising line; the start is what the card promises
  const per = playOf(d, startNps, true).per;
  return [Math.round((startNps * 60) / per), Math.round((l.nps[1] * 60) / per)];
}
