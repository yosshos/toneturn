// Encore v2 (SPEC-PHRASE-STUDIO §7.5): "LH plays the shell voicings" under a one-hand piano phrase. Standard shells only:
// root–3rd–7th (1-3-7) or root–7th–3rd (1-7-3, the 3rd an octave up), held for each chord of the phrase's chart. The
// two voicings alternate by voice leading: each chord takes the one whose upper notes move least from the chord before.
// Chords without a 7th (the triads, 6 and m6) get root and 3rd only (a sus chord its 4th or 2nd) — no other note is added.
//
// The shells become the phrase's left hand (Lick.lh, flagged lhShells), so the plan, the hands rows, transposition,
// the difficulty model and the measured take treat it as any two-hand phrase. Turning them off removes that hand.

import type { Lick, LickChord, LickNote } from '../licks';
import { ledShells } from '../voicing/build';
import { profileOf } from '../registry/owner';

const mod = (n: number, m = 12) => ((n % m) + m) % m;

/** Semitones of the 3rd and the 7th above the root per chord quality (LICK_Q's qualities); null 7th = no 7th. */
export const SHELL_TONES: Record<string, { third: number; seventh: number | null }> = {
  maj7: { third: 4, seventh: 11 },
  m7: { third: 3, seventh: 10 },
  '7': { third: 4, seventh: 10 },
  '7b9': { third: 4, seventh: 10 },
  alt: { third: 4, seventh: 10 },
  blues7: { third: 4, seventh: 10 },
  hd7: { third: 3, seventh: 10 },
  dim7: { third: 3, seventh: 9 },
  '6': { third: 4, seventh: null },
  m6: { third: 3, seventh: null },
  maj: { third: 4, seventh: null },
  m: { third: 3, seventh: null },
  dim: { third: 3, seventh: null },
  aug: { third: 4, seventh: null },
  sus4: { third: 5, seventh: null },
  sus2: { third: 2, seventh: null },
  '7sus4': { third: 5, seventh: 10 },
  mM7: { third: 3, seventh: 11 },
};

/** A lick chart's chords as root + 3rd + 7th (the tonic a pitch class), the input of voicing/build ledShells: one held
 *  shell per chord (the root E2–E♭3), voicings chosen by voice leading. */
export function lickGuides(chords: readonly LickChord[], tonic: number): Parameters<typeof ledShells>[0] {
  return chords.map(([rel, q, len]) => {
    const t = SHELL_TONES[q] ?? SHELL_TONES['7'];
    return { root: tonic + rel, third: t.third, seventh: t.seventh, beats: len };
  });
}

/** The shells as a phrase's left hand: semitones from the home tonic an octave below (Lick.lh's reference). */
export function shellLh(l: Pick<Lick, 'chords' | 'homeKey'>): LickNote[] {
  const home = mod(l.homeKey ?? 0);
  const ref = 60 + home - (home > 5 ? 12 : 0) - 12; // tonic4(home) − 12
  return ledShells(lickGuides(l.chords, home)).flatMap((s) => s.pitches.map((p) => [p - ref, s.beat, s.dur] as LickNote));
}

/** Whether "LH shells" can be offered: a piano phrase in one hand (or already with shells) over a chart. */
export const canShell = (l: Lick): boolean => profileOf(l.instrument).hands === 2 && l.chords.length > 0 && (!!l.lhShells || !l.lh?.length) && l.notes.length > 0;

/** The phrase with the shells as its left hand, or without them again (the right hand's progress is kept). */
export function withShells(l: Lick, on: boolean): Lick {
  if (on) {
    if (!canShell(l)) return l;
    const lh = shellLh(l);
    return { ...l, lh, lhShells: true, lhMarks: undefined, plan: l.plan ? { ...l.plan, hands: l.plan.locked?.includes('hands') ? l.plan.hands : 'R-then-RL' } : l.plan };
  }
  if (!l.lhShells) return l;
  const { lh: _lh, lhShells: _s, lhMarks: _m, ...rest } = l;
  void _lh;
  void _s;
  void _m;
  return { ...rest, plan: rest.plan ? { ...rest.plan, hands: 'R' } : rest.plan };
}
