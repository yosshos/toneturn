// The drill settings a screen works with, and the default calibration (load speed 2: out of Drills.tsx, so Today, the
// path and the static cards read them without loading the Drills screen; Drills.tsx re-exports both).
import type { DrillCalibration, DrillSettings } from '../engine/drills/types';
import { DEFAULT_DRILL_SETTINGS } from '../engine/drills/types';
import { guitarAddOnsOf } from '../engine/drills/guitarMeta';
import type { Settings } from '../storage/progress';
import { BOUNDARY_DEFAULTS, courseStored, neckStored } from '../engine/registry/owner';

export const DEFAULT_CAL: DrillCalibration = { latencyMs: 0, velMin: 20, velMax: 120 };

/** Drill settings with the instrument defaulting to the player's (guitar / bass players get guitar drills). */
export function drillSettingsOf(s: Pick<Settings, 'drills' | 'instrument'> & { activeCourse?: Settings['activeCourse']; courses?: Settings['courses']; leftHanded?: boolean }): DrillSettings {
  const inst = neckStored(s.instrument) ?? BOUNDARY_DEFAULTS.instrumentDefault;
  // 0.64: an instrument course decides the technique instrument (keys → piano, guitar, bass), however the course was reached.
  const byCourse: DrillSettings['instrument'] | null = courseStored(s.activeCourse);
  // owner 2026-11-25: the old "continuous practice" switch a device may still carry is dropped (practice always flows)
  const { continuous: _c, continuousAccuracy: _ca, ...stored } = (s.drills ?? {}) as Partial<DrillSettings>;
  void _c;
  void _ca;
  const out0: DrillSettings = { ...DEFAULT_DRILL_SETTINGS, instrument: inst as DrillSettings['instrument'], ...stored };
  // GUITAR_DEEPENING §5 (owner 2026-11-11): the guitar add-ons, migrated from the old single style when never set
  // (jazz pre-ticked for a player who also takes the Jazz course).
  // The left-handed neck (Settings → instrument) mirrors the drill's chord boxes too; never stored with the drill settings.
  const out: DrillSettings = { ...out0, guitarAddOns: guitarAddOnsOf(out0, s.courses), leftHanded: !!s.leftHanded };
  return byCourse ? { ...out, instrument: byCourse } : out;
}

/** L-091: what a piano exercise shows while it is played (default the staff). */
export function pianoViewOf(ds: Pick<DrillSettings, 'pianoView'>): 'staff' | 'keys' | 'both' {
  return ds.pianoView === 'keys' || ds.pianoView === 'both' ? ds.pianoView : 'staff';
}
