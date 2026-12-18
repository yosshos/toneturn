// The level-up moment at a session's end, ONE host for every module (owner 2026-12-18: a piece session ended and the
// level it raised was never celebrated, because only the workout's debrief and Ear's round ever ran the session-end
// write). A module's exit frame (SessionFrame, mode exit) and the shared round end card mount this: on mount it refreshes
// the stored pieces into the progress stores (the Repertoire area reads them synchronously), runs the course's ONE
// session-end write (`writeAxisSession`: high-waters, course level, level-up records and their XP; silent on the first seed,
// `silentByTakes`), and shows `LevelUpMoment` for the records written since the screen opened, once (`useSessionLevelUps`
// marks them seen). WorkoutDebrief keeps its own call (its blocks read the same records) and says so with `own`.

import { useEffect, useState } from 'react';
import type { Lang } from '../../engine/levelLabel';
import type { CourseId } from '../../engine/courses';
import type { LevelUp } from '../../engine/progressModel';
import { loadPieces } from '../../storage/pieceStore';
import { axisReaders } from '../../storage/axisRows';
import { writeAxisSession } from '../axisWriters';
import { useCourse } from '../courseContext';
import { registerProgressStores } from '../courseProgress';
import { LevelUpMoment, useSessionLevelUps } from '../LevelUp';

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

/** The moment host. Renders nothing unless the write left a level-up that has not been shown. */
export function ExitLevelUp({ lang, course, enabled = true }: { lang: Lang; course?: CourseId; enabled?: boolean }) {
  const active = useCourse().active;
  const c = course ?? active;
  const [since] = useState(() => Date.now() - MARGIN_MS);
  const written = useSessionEndWrite(c, enabled);
  const ups = useSessionLevelUps(enabled ? (written ?? []) : [], since);
  if (!enabled || !ups.moment.length) return null;
  return <LevelUpMoment records={ups.moment} lang={lang} onContinue={ups.dismiss} />;
}
