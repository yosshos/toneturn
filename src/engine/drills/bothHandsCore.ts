// The pure core of "both hands on a one-hand step" (owner 2026-12-18): the result shape, the hand names, the counts and the
// line, shared by the drills (bothHands.ts: a part item graded with the drill scorer) and the piece coach (WaitMode's judge
// replayed per hand). One wording, one rule for "both clean": the asked hand, the other hand and the hands together.
// Pure, and light (no generator): the piece flow imports it too.

import { composeTake } from '../../speech/takeSpeech';

export type Hand = 'L' | 'R';
export type T2 = { en: string; he: string };
export const OPP: Record<Hand, Hand> = { L: 'R', R: 'L' };

/** What a both-hands take says: who was asked, clean or not, the misses per hand, the line and its diagnosis parts. */
export interface BothHandsResult {
  /** The hand the step asked for. */
  asked: Hand;
  /** Both parts and the hands together were clean: the step's other items are passed by this take. */
  clean: boolean;
  /** Misses per hand (a note not played, or played wrong or off its time); 0 on a clean hand. */
  misses: { R: number; L: number };
  /** The one line: "Both hands clean — moving on." or "Left hand had 2 misses — now right hand alone". */
  line: T2;
  /** What was measured / what it should have been (the diagnosis' got and aim). */
  got: T2;
  aim: T2;
}

export const handName = (h: Hand, lang: 'en' | 'he'): string => (lang === 'en' ? (h === 'R' ? 'Right hand' : 'Left hand') : h === 'R' ? 'יד ימין' : 'יד שמאל');
export const alone = (h: Hand, lang: 'en' | 'he'): string => (lang === 'en' ? `now ${h === 'R' ? 'right' : 'left'} hand alone` : `עכשיו ${h === 'R' ? 'יד ימין' : 'יד שמאל'} לבד`);
export const missesText = (n: number, lang: 'en' | 'he'): string => (lang === 'en' ? `${n} ${n === 1 ? 'miss' : 'misses'}` : n === 1 ? 'פספוס אחד' : `${n} פספוסים`);

/** The line of a both-hands take, through the one take-line composer (speech/takeSpeech.ts). */
export function bothHandsLine(b: Pick<BothHandsResult, 'asked' | 'clean' | 'misses'>, lang: 'en' | 'he'): string {
  if (b.clean) return lang === 'en' ? 'Both hands clean — moving on.' : 'שתי הידיים נקיות — ממשיכים.';
  const c = composeTake({ feedback: [feedbackOf(b, lang).replace(/^[a-z]/, (x) => x.toUpperCase())], next: [alone(b.asked, lang)] });
  return c.pieces.join(' — ');
}

function feedbackOf(b: Pick<BothHandsResult, 'asked' | 'clean' | 'misses'>, lang: 'en' | 'he'): string {
  const said = (['R', 'L'] as const).filter((h) => b.misses[h] > 0);
  if (said.length === 0) return lang === 'en' ? 'Each hand is right, not together yet' : 'כל יד נכונה, עוד לא יחד';
  const one = said.length === 1;
  return said
    .map((h) => {
      const n = missesText(b.misses[h], lang);
      if (lang === 'en') return one ? `${handName(h, lang)} had ${n}` : `${handName(h, lang).toLowerCase()} ${n}`;
      return one ? `ב${handName(h, lang)} ${b.misses[h] === 1 ? 'היה' : 'היו'} ${n}` : `${handName(h, lang)}: ${n}`;
    })
    .join(', ');
}

/** The feedback half of the line, with no next step ("Left hand had 2 misses"): the piece coach's flow says the next step itself. */
export function bothHandsFeedback(b: Pick<BothHandsResult, 'asked' | 'clean' | 'misses'>, lang: 'en' | 'he'): string {
  return composeTake({ feedback: [feedbackOf(b, lang)] }).line;
}

/** The result of a both-hands take from the three verdicts (asked hand, other hand, hands together) and their misses. */
export function bothFrom(i: { asked: Hand; askedClean: boolean; askedMisses: number; otherClean: boolean; otherMisses: number; togetherClean: boolean }): BothHandsResult {
  const misses = { R: 0, L: 0 } as { R: number; L: number };
  misses[i.asked] = i.askedClean ? 0 : Math.max(1, i.askedMisses);
  misses[OPP[i.asked]] = i.otherClean ? 0 : Math.max(1, i.otherMisses);
  const clean = i.askedClean && i.otherClean && i.togetherClean;
  const base = { asked: i.asked, clean, misses };
  const worst: Hand = misses.R >= misses.L ? 'R' : 'L';
  return {
    ...base,
    line: { en: bothHandsLine(base, 'en'), he: bothHandsLine(base, 'he') },
    got: clean ? { en: 'both hands clean', he: 'שתי הידיים נקיות' } : { en: `${handName(worst, 'en').toLowerCase()}: ${missesText(Math.max(1, misses[worst]), 'en')}`, he: `${handName(worst, 'he')}: ${missesText(Math.max(1, misses[worst]), 'he')}` },
    aim: { en: 'no misses in either hand', he: 'בלי פספוסים באף יד' },
  };
}
