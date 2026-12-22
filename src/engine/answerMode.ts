// How a question is answered (one rule for every screen). The app's default is the voice, asked for once ("Voice answers").
// At an instrument the default is the instrument, or the buttons: the voice is never offered in passing there, only in
// Settings › Answers (brief 2026-12-22: the first daily workout at the piano opened with the voice consent).

import type { Settings } from '../storage/progress';
import type { InputMode } from './session';
import { courseOf } from './courses';
import { COURSE_DEFS } from './registry';

type S = Pick<Settings, 'mode' | 'voiceConsent' | 'activeCourse'>;

/** A course played on an instrument: one with instrument drills. */
export const atInstrument = (s: Pick<Settings, 'activeCourse'>): boolean => COURSE_DEFS[courseOf(s.activeCourse).id].drills;

/** Are questions answered by voice? At an instrument only once it was agreed to (chosen in Settings). */
export const byVoice = (s: S): boolean => s.mode === 'voice' && (s.voiceConsent || !atInstrument(s));

/** The answer mode in force. */
export const answerMode = (s: S): InputMode => (byVoice(s) ? 'voice' : 'buttons');

/** Must "Voice answers" be asked before the next question? Never at an instrument. */
export const asksVoice = (s: S): boolean => byVoice(s) && !s.voiceConsent;

/** Is the voice / buttons switch shown outside Settings? At an instrument only while the voice is in use. */
export const showsModeSwitch = (s: S): boolean => !atInstrument(s) || byVoice(s);

/** The voice chosen in Settings at an instrument, not agreed to yet: the change waits for the "Voice answers" sheet. */
export const voiceNeedsYes = (s: S, change: Partial<Settings>): boolean => change.mode === 'voice' && atInstrument(s) && !s.voiceConsent;

/** What agreeing to the voice stores. */
export const VOICE_AGREED = { voiceConsent: true, mode: 'voice' } as const;
