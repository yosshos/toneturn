// SPEC-COURSE-ENTRY §5 (v0.2, owner 2026-12-18): the timing calibration inside the instrument check. After the first
// note and its answer chord, the take's own gate card (LatencyGateCard, on useLatencyRun) opens for the route that heard
// the note; a save and a skip go through the take gate's own paths (saveRouteCalibration / skipRouteCalibration), so the
// first timed take finds the route done. A route already calibrated shows one line instead. Under the card, in Ready,
// a failure and Done: where to run it again, named from the My-instruments rows (myInstruments.ts), never a literal.
import { useEffect, useState } from 'react';
import type { CourseId } from '../engine/courses';
import type { InstrumentSetup } from '../engine/registry';
import { calibrationTitle, gateLines, LatencyGateCard, type GateRunState } from './LatencyCalibrate';
import { liveRouteStatus, saveRouteCalibration, skipRouteCalibration } from './latencyGate';
import { calibrationCrumbs } from './myInstruments';
import { inputSource } from '../speech/inputSource';
import { midi } from '../speech/midi';

type Lang = 'en' | 'he';
export type Via = 'midi' | 'mic';

/** The answer chord's length (chordOn's 1.6 s and its tail): the card opens when it has rung out. */
export const CHORD_MS = 1800;

/** The MIDI input in use (the take gate's own route name), else the first connected one. */
export function midiDeviceName(): string | null {
  const d = inputSource('keys');
  return d.src === 'midi' ? (d.device ?? null) : (midi.devices[0] ?? null);
}
const deviceOf = (via: Via): string | null => (via === 'midi' ? midiDeviceName() : null);

/** Does the check open the card on this route? Not when the route is already calibrated (a second course on the same keyboard). */
export const timingCardNeeded = (via: Via, device: string | null = deviceOf(via)): boolean => liveRouteStatus(via, device) !== 'calibrated';

/** The card's save and skip: the take gate's own paths, for the route that heard the note. */
export const saveSetupTiming = (via: Via, ms: number, device: string | null = deviceOf(via)) => saveRouteCalibration(via, device, ms);
export const skipSetupTiming = (via: Via, device: string | null = deviceOf(via)) => skipRouteCalibration(via, device);

/** The microphone's how-line from the instrument row (the instrument's own action); MIDI keeps the gate's hands-free line. */
export const setupHow = (via: Via, cal: InstrumentSetup['cal'] | undefined, lang: Lang): { go: string; how: string } | undefined =>
  via === 'mic' && cal ? { go: cal.go[lang], how: cal.how[lang] } : undefined;

/** "To run it again later: Settings › Instruments & devices › ‹row› › Timing calibration", each crumb kept whole. */
export function AgainLine({ lang, courses, course, via }: { lang: Lang; courses: readonly CourseId[]; course: CourseId; via: Via }) {
  const crumbs = calibrationCrumbs(courses, via, lang, calibrationTitle(lang), course);
  return (
    <p className="field-hint lg-again" data-lat-again="1">
      {lang === 'he' ? 'להריץ שוב בהמשך:' : 'To run it again later:'}{' '}
      {crumbs.map((x, i) => (
        <span key={i}>
          <span className="crumb">
            {x}
            {i < crumbs.length - 1 ? ' ›' : ''}
          </span>
          {i < crumbs.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}

/** The again-later line shows in Ready, a failure and Done; never over the clicks. */
export const againShown = (s: GateRunState): boolean => s !== 'run';

export function SetupTiming({ lang, course, courses, via, cal, onDone, delayMs = CHORD_MS }: { lang: Lang; course: CourseId; courses: readonly CourseId[]; via: Via; cal?: InstrumentSetup['cal']; onDone: (skipped: boolean) => void; delayMs?: number }) {
  const he = lang === 'he';
  // read once, when the note is heard: a save below must not swap the Done card for the "already set" line
  const [needed] = useState(() => timingCardNeeded(via));
  const [open, setOpen] = useState(delayMs <= 0);
  const [st, setSt] = useState<GateRunState>('idle');
  useEffect(() => {
    if (open || !needed) return;
    const t = window.setTimeout(() => setOpen(true), delayMs);
    return () => window.clearTimeout(t);
  }, [open, needed, delayMs]);
  const cont = (
    <div className="ob-actions cs-actions">
      <button className="btn primary ob-cta" onClick={() => onDone(false)} data-setup-next="1">
        {he ? 'המשך' : 'Continue'}
      </button>
    </div>
  );
  if (!needed)
    return (
      <>
        <p className="cs-set" data-lat-already={via}>
          {gateLines(lang).already(via)}
        </p>
        {cont}
      </>
    );
  if (!open) return null;
  return (
    <>
      <LatencyGateCard lang={lang} src={via} how={setupHow(via, cal, lang)} onState={setSt} onSaved={(ms) => saveSetupTiming(via, ms)} onSkip={() => (skipSetupTiming(via), onDone(false))} />
      {againShown(st) && <AgainLine lang={lang} courses={courses} course={course} via={via} />}
      {st === 'done' && cont}
    </>
  );
}
