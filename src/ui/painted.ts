// When a line on screen can be read from: the moment it is painted (owner 2026-12-23: on a busy machine a result line was painted
// long after it was asked for, and the next take's timer had already run). The reading time itself: speech/talk.ts readingMs.
import { useEffect } from 'react';
import type { LineOnScreen } from '../engine/piece/between';
import { readingMs } from '../speech/talk';

/** A result line asked for now: its reading time starts once `usePainted` reports it. */
export const lineOnScreen = (text: string | null | undefined): LineOnScreen => ({ at: performance.now(), ms: text?.trim() ? readingMs(text, { result: true }) : 0, shownAt: null });

/** Report `line` as painted: two frames after React put it on the page (`on`: it is drawn now). */
export function usePainted(line: LineOnScreen | null, on = true): void {
  useEffect(() => {
    if (!on || !line || line.shownAt !== null) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        if (line.shownAt === null) line.shownAt = performance.now();
      });
    });
    return () => cancelAnimationFrame(id);
  }, [line, on]);
}
