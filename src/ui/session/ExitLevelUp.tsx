// The level-up moment at a session's end, ONE host for every module (owner 2026-12-18: a piece session ended and the
// level it raised was never celebrated, because only the workout's debrief and Ear's round ever ran the session-end
// write). A module's exit frame (SessionFrame, mode exit) and the shared round end card mount this: on mount it refreshes
// the stored pieces into the progress stores (the Repertoire area reads them synchronously), runs the course's ONE
// session-end write (`writeAxisSession`: high-waters, course level, level-up records and their XP; silent on the first seed,
// `silentByTakes`), and shows `LevelUpMoment` for the records written since the screen opened, once (`useSessionLevelUps`
// marks them seen). WorkoutDebrief keeps its own call (its blocks read the same records) and says so with `own`.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Lang } from '../../engine/levelLabel';
import type { CourseId } from '../../engine/courses';
import { levelUpRewards, type LevelUp } from '../../engine/progressModel';
import { loadPieces } from '../../storage/pieceStore';
import { axisReaders } from '../../storage/axisRows';
import { writeAxisSession } from '../axisWriters';
import { useCourse } from '../courseContext';
import { registerProgressStores } from '../courseProgress';
import { LevelUpMoment, useSessionLevelUps } from '../LevelUp';
import { useCoachQuiet } from '../coachQuiet';

/** Records written within this margin before the screen opened still count (the write's clock vs the screen's). */
const MARGIN_MS = 60_000;

/** The session-end write, once, and the records it left for this course (null until it has run). */
export function useSessionEndWrite(course: CourseId, enabled: boolean): readonly LevelUp[] | null {
  const [written, setWritten] = useState<readonly LevelUp[] | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void (async () => {
      try {
        // the take that ended this session was just saved: the area must read it, not the list loaded before it
        registerProgressStores({ pieces: await loadPieces() });
      } catch {
        /* no piece store on this device: the write goes on without pieces */
      }
      try {
        const { progress } = await writeAxisSession(course);
        if (live) setWritten(axisReaders(progress.axisRows).levelUps(course));
      } catch {
        /* never blocks the end screen */
      }
    })();
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return written;
}

/** How long a screen that waits for the write (`onSettled`) waits at most: a write that never lands never traps the learner. */
const SETTLE_MAX_MS = 4000;

/** The moment host. Renders nothing unless the write left a level-up that has not been shown. `onSettled` (a screen that
 *  leaves only after it: useExitMoment) runs once the write is done and no moment is open — at once when it left none,
 *  else when the learner continues. */
export function ExitLevelUp({ lang, course, enabled = true, onSettled }: { lang: Lang; course?: CourseId; enabled?: boolean; onSettled?: () => void }) {
  const active = useCourse().active;
  const c = course ?? active;
  const [since] = useState(() => Date.now() - MARGIN_MS);
  const written = useSessionEndWrite(c, enabled);
  const ups = useSessionLevelUps(enabled ? (written ?? []) : [], since);
  const quiet = useCoachQuiet();
  const shown = enabled && !quiet && levelUpRewards(ups.moment).moments.length > 0;
  // the write is in; the records reach `ups` one effect later, so settle a tick after it
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (written === null) return;
    const t = setTimeout(() => setLanded(true), 0);
    return () => clearTimeout(t);
  }, [written]);
  useEffect(() => {
    if (onSettled && landed && !shown) onSettled();
  }, [landed, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!onSettled || written !== null) return;
    const t = setTimeout(onSettled, SETTLE_MAX_MS);
    return () => clearTimeout(t);
  }, [written]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!enabled || !ups.moment.length) return null;
  return <LevelUpMoment records={ups.moment} lang={lang} onContinue={ups.dismiss} />;
}

/**
 * The end of a screen that has no SessionFrame (the improvisation studio, the drum improvisation list, a level check): its
 * Back / Done calls `leave`, which runs the session-end write, shows the level-up moment when one was written (once, silent on
 * the first seed), and only then leaves. Render `host` anywhere in the screen. One host for the studios (owner 2026-12-18).
 */
export function useExitMoment(lang: Lang, onLeave: () => void, course?: CourseId): { leave: () => void; host: ReactNode } {
  const [ending, setEnding] = useState(false);
  const leaving = useRef(false);
  const go = useRef(onLeave);
  go.current = onLeave;
  const leave = useCallback(() => setEnding(true), []);
  const settled = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    go.current();
  }, []);
  return { leave, host: ending ? <ExitLevelUp lang={lang} course={course} onSettled={settled} /> : null };
}
