// Mini-lessons (spec X): a 60–90 second spoken lesson with examples before every unit. Pure data.

import type { Stimulus } from '../engine/lesson';
import type { KitBar } from '../engine/kitRead';

/** Where a learned topic is filed in "Topics I learned". */
export type AreaId = 'ear' | 'harmony' | 'rhythm' | 'theory' | 'voice' | 'jazz' | 'world' | 'play';

export interface Bi {
  en: string;
  he: string;
}

/** What the screen shows during a step (all optional). */
export interface MiniShow {
  /** MIDI notes drawn in the player's chosen views (keyboard / staff / tab). */
  notes?: number[];
  /** Draw `notes` as one chord. */
  chord?: boolean;
  /** Key signature for the staff, e.g. 'C', 'G', 'Bb', 'F#'. */
  key?: string;
  /** Staff clef. */
  clef?: 'treble' | 'bass' | 'alto' | 'tenor';
  /** `notes` are written guitar pitch (the guitar sounds an octave lower): the neck view shows them an octave down. */
  written?: boolean;
  /** Written note lengths in beats (staff), one per note. */
  durs?: number[];
  /** A big short text / symbol, e.g. "1 – 3 – 5", "C7 → F", "♩ ♩ ♫ ♩". */
  text?: Bi;
  /** One-line rhythm notation (a rhythm key as in rhythmFromKey: "q.ee.qr.h", "m6:…"): note values and rests. */
  rhythm?: string;
  /** A bar of drum-kit notation (the compact kit staff: hands up, feet down, ghosts, accents, flams, triplets). */
  kit?: KitBar;
}

export interface MiniStep {
  /** Spoken and shown as a caption. 1–3 short sentences. `{name}` = the player's name (dropped if unknown). */
  say: Bi;
  /** An example played after the sentence (or before it with `playFirst`). */
  play?: Stimulus[];
  playFirst?: boolean;
  show?: MiniShow;
}

/** Where a lesson's facts come from (SPEC-LESSONS-PASS §5): T standard theory, J standard jazz pedagogy, M a named method (verified entries only), I instrument technique, A the app itself. */
export interface LessonSource {
  class: 'T' | 'J' | 'M' | 'I' | 'A';
  ref: string;
}

export interface MiniLesson {
  id: string;
  area: AreaId;
  emoji: string;
  title: Bi;
  /** One line for the collection card: the core idea. */
  takeaway: Bi;
  /** Required on every new lesson (C8 of tests/lessonCoverageSweep.test.ts). */
  source?: LessonSource;
  steps: MiniStep[];
  /**
   * In depth (SPEC-0.48 §L): the full topic after the short core — what it is, how it sounds, how to hear / play it,
   * a common mistake, where it lives in real music, a recap. Offered after the core and in Practice → Lessons;
   * never played automatically before an exercise.
   */
  more?: MiniStep[];
}
