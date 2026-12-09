// The untimed MIDI take (wait mode: read-through, hands separate, slowly with no tempo) — what a miss was, in one line.
// Owner 2026-12-03 (bars 9–12, the rubato stage): "it says I made a mistake without marking where; if I played a wrong
// note, mark it in red and say what I played". A rubato take failed on a wrong key (marks never shown in this mode) or
// on a fixed 5-second "stop", even over a long written note played slowly — and the line only said "not clean yet".

/** A wait longer than this between two onsets is always allowed (the staged flow's "no stop" rule starts above it). */
export const WAIT_STOP_MS = 5000;

/**
 * The longest wait between two onsets that is still not a stop: 5 s, or two and a half times the written gap at the
 * stage's slow tempo (a dotted half at ♩ = 50 is 3.6 s written; slowly, as the stage asks, is not stopping).
 */
export function stopAllowedMs(gapBeats: number, slowBpm: number): number {
  return Math.max(WAIT_STOP_MS, 2.5 * Math.max(0, gapBeats) * (60000 / Math.max(20, slowBpm)));
}

/**
 * The tempo a free (untimed) pass was actually played at (owner 2026-12-09: "I played the first bars freely at about ♩100,
 * then the coach timed them at ♩36"): per pair of consecutive onsets, the written gap (beats) over the time it took, as ♩;
 * the median of those (a stop or a hesitation is one gap and does not move it). Null with fewer than 4 gaps. Pure.
 */
export function freeTempo(onsets: readonly { at: number; ms: number }[]): number | null {
  const xs: number[] = [];
  for (let i = 1; i < onsets.length; i++) {
    const db = onsets[i].at - onsets[i - 1].at;
    const dt = onsets[i].ms - onsets[i - 1].ms;
    if (db > 1e-6 && dt > 20) xs.push((db * 60000) / dt);
  }
  if (xs.length < 4) return null;
  const s = xs.sort((a, z) => a - z);
  const m = s.length >> 1;
  return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2);
}

export interface WaitMiss {
  /** First wrong key: the bar's label, what was pressed, what the score has there (the nearest written note). */
  wrong?: { bar: string; played: number; want: number };
  /** First stop: the bar's label and how long the wait was. */
  stop?: { bar: string; ms: number };
  /** Wrong keys in all. */
  wrongs: number;
}

import { spellIn } from '../aids';
import type { PitchClass } from '../pitch';

const NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const noteName = (midi: number) => `${NOTE[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;

const FIFTHS_KEY = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
/** A note named as the score in this key spells it (G♯ in G major, not A♭) — the line and the staff agree. */
export const noteNameIn = (fifths: number, sharps?: readonly number[]) => (midi: number): string => {
  const k = FIFTHS_KEY[Math.max(0, Math.min(14, fifths + 7))];
  const key: PitchClass = { letter: k[0] as PitchClass['letter'], acc: (k[1] === 'b' ? -1 : k[1] === '#' ? 1 : 0) as PitchClass['acc'] };
  const s = spellIn(midi, key, sharps);
  return `${s.letter}${s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : ''}${s.octave}`;
};

/** The one line for a take that was not clean: the wrong note first (what was played vs written), else the stop. */
export function waitMissLine(m: WaitMiss, lang: 'en' | 'he', name: (midi: number) => string = noteName): string | null {
  const noteName = name;
  const he = lang === 'he';
  if (m.wrong) {
    const { bar, played, want } = m.wrong;
    const more = m.wrongs > 1 ? (he ? ` (${m.wrongs} צלילים שגויים בסך הכול)` : ` (${m.wrongs} wrong notes in all)`) : '';
    const oct = played % 12 === want % 12;
    if (oct) return he ? `תיבה ${bar}: ${noteName(played)} באוקטבה הלא נכונה, כתוב ${noteName(want)}${more}.` : `Bar ${bar}: ${noteName(played)} in the wrong octave, the score has ${noteName(want)}${more}.`;
    return he ? `תיבה ${bar}: ניגנתם ${noteName(played)}, כתוב ${noteName(want)}${more}.` : `Bar ${bar}: you played ${noteName(played)}, the score has ${noteName(want)}${more}.`;
  }
  if (m.stop) {
    const s = Math.round(m.stop.ms / 1000);
    return he ? `תיבה ${m.stop.bar}: עצירה של ${s} שניות. לאט זה בסדר, רק בלי לעצור.` : `Bar ${m.stop.bar}: a ${s}-second stop. Slow is fine, just keep going.`;
  }
  return null;
}
