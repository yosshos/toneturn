// The path's skill tables (spec AD §5): how much each skill matters per track, and the sub-skills a sub-skill waits for.
// Read by the path (path.ts). SPEC-WORKOUT-PICKER §12.2 (owner 2026-12-20): the priority scheduler the workout editor's
// "add a block" list used (subPriorities, exerciseFor) is gone with the editor.

import type { SkillId } from './lesson';
import type { Track } from './intake';

/** How much each skill matters per track (spec AD §5.4). Voice skills follow the intake (see `voiceWeight`). */
export const IMPORTANCE: Record<Track, Partial<Record<SkillId, number>>> = {
  explorer: { pitch: 1, timing: 1, degrees: 0.6, intervals: 0.6, chords: 0.6, cadences: 0.3, 'rhythm-dictation': 0.5, 'rhythm-reading': 0.5, meter: 0.6, tempo: 0.6, sequences: 0.8, rhythm: 0.8, form: 0.3, notes: 0.3, sight: 0.3, theory: 0.1, transpose: 0.2, improv: 0.4, expression: 1, modes: 0.1, absolute: 0 },
  hobby: { pitch: 0.8, timing: 0.8, degrees: 1, intervals: 1, chords: 1, cadences: 0.8, 'rhythm-dictation': 0.9, 'rhythm-reading': 0.9, meter: 0.7, tempo: 0.7, sequences: 0.8, rhythm: 0.8, form: 0.5, notes: 0.7, sight: 0.7, theory: 0.4, transpose: 0.6, improv: 0.8, expression: 0.8, modes: 0.4, absolute: 0 },
  student: { pitch: 0.5, timing: 0.5, degrees: 1, intervals: 1, chords: 1, cadences: 1, 'rhythm-dictation': 1, 'rhythm-reading': 1, meter: 0.8, tempo: 0.8, sequences: 0.8, rhythm: 0.8, form: 0.8, notes: 1, sight: 1, theory: 1, transpose: 0.9, improv: 0.6, expression: 0.6, modes: 0.7, absolute: 0 },
  pro: { pitch: 0.3, timing: 0.3, degrees: 1, intervals: 1, chords: 1, cadences: 1, 'rhythm-dictation': 1, 'rhythm-reading': 1, meter: 0.8, tempo: 0.8, sequences: 0.7, rhythm: 0.7, form: 0.9, notes: 1, sight: 1, theory: 0.9, transpose: 1, improv: 0.9, expression: 0.5, modes: 0.8, absolute: 0 },
};
/** A sub-skill cannot be scheduled before these are on their way (path.ts). */
export const SUB_PREREQ: Record<string, string[]> = {
  'transpose/pitch': ['degrees/diatonic'],
  'transpose/written': ['theory/spelling'],
  'transpose/chords': ['cadences/progression'],
  'transpose/melodic': ['sequences/melody'],
  'transpose/displacement': ['rhythm-reading/read'],
  'transpose/rhythmic': ['rhythm-dictation/dictate'],
  'cadences/modulation': ['cadences/cadence'],
  'cadences/reharm': ['cadences/progression'],
  'cadences/harmonize': ['chords/quality'],
  'cadences/nct': ['cadences/cadence'],
  'meter/compound': ['meter/count'],
  'meter/hemiola': ['meter/count'],
  'meter/odd': ['meter/count'],
  'intervals/compound': ['intervals/melodic'],
  'degrees/chromatic': ['degrees/diatonic'],
  'chords/extension': ['chords/seventh'],
  'theory/voice-leading': ['theory/harmony'],
  'chords/voice-leading': ['chords/quality'],
  'rhythm-dictation/poly': ['rhythm-dictation/dictate'],
  'pitch/fine': ['pitch/higher-lower'],
  // 0.38 (spec AE §4.8)
  'dictation/melodic': ['sequences/melody', 'notes/staff'],
  'dictation/two-part': ['dictation/melodic'],
  'dictation/bass': ['cadences/progression'],
  'cadences/chromatic': ['cadences/progression'],
  'theory/chromatic': ['theory/harmony'],
  'form/song': ['form/phrases'],
  'timing/poly': ['timing/subdivide'],
  'instrument/shapes': ['instrument/fretboard'],
  'sequences/inner': ['sequences/melody'],
};
