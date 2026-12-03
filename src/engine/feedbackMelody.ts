// Precise feedback for a sung melody (spec W): align the sung notes with the targets in order and say,
// per note, how it was off (the notes worth mentioning, at most two) — a note in the wrong octave first.

import { itemOctave, melodyRemarks, octaveOffset, type Remark } from './feedback';
import { segmentNotes } from './memory';
import type { SungFrame } from './sing';
import { windowFrames, type SungGrid } from './sungWindows';
import { hzToMidi } from './pitch';

/** `grid` (SPEC-SUNG-TIME §4.3): each note's remarks from its own window, so the words match the window grade. */
export function sungMelodyRemarks(frames: SungFrame[], targets: number[], grid?: (SungGrid & { frameShift?: number }) | null): { index: number; remarks: Remark[] }[] {
  const fold = (c: number) => ((((c + 600) % 1200) + 1200) % 1200) - 600;
  if (grid) {
    const med = (xs: number[]) => xs.slice().sort((a, b) => a - b)[xs.length >> 1];
    const wins = windowFrames(frames, grid, targets.length, grid.frameShift);
    const notes = wins
      .map((fs, index) => ({ index, frames: fs, target: targets[index], m: fs.length ? med(fs.map((f) => hzToMidi(f.hz!))) : null }))
      .filter((x) => x.m !== null && Math.abs(fold((x.m - x.target) * 100)) <= 150)
      .map((x) => ({ ...x, off: octaveOffset(x.m!, x.target) }));
    const shift = itemOctave(notes.map((x) => x.off));
    return melodyRemarks(notes.map((x) => ({ index: x.index, frames: x.frames, target: x.target, octave: x.off !== shift })));
  }
  const segs = segmentNotes(frames);
  const notes: { index: number; frames: SungFrame[]; target: number; off: number }[] = [];
  let j = 0;
  targets.forEach((target, index) => {
    for (let k = j; k < Math.min(segs.length, j + 3); k++) {
      if (Math.abs(fold((segs[k].midi - target) * 100)) <= 150) {
        const s = segs[k];
        notes.push({ index, target, off: octaveOffset(s.midi, target), frames: frames.filter((f) => f.t >= s.start && f.t <= s.end) });
        j = k + 1;
        return;
      }
    }
  });
  // The item may sit in any octave; a note away from the item's octave is "octave off".
  const shift = itemOctave(notes.map((n) => n.off));
  return melodyRemarks(notes.map((n) => ({ ...n, octave: n.off !== shift })));
}
