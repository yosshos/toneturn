// Both hands on a one-hand step (owner 2026-12-18). A step asks one hand (DrillSpec.part 'R' | 'L'; the other hand's notes
// ride as Drill.along and are not graded). A learner whose keyboard hears BOTH hands — who played the other hand too — is
// graded on both: the asked hand through the part item as ever, the other hand through its own part item, and the two
// together through the source (hands together) item, all with the one scorer (analyzeTake). Both clean: one short line, and
// the other-hand and hands-together items of the step are passed by the same take (the pass writers are the take's own,
// applyDrillTake; `handCovers` already reads a hands-together pass as covering each hand). Otherwise the line names the
// hand that missed and sends back to the asked hand alone. Pure; MIDI takes only (a microphone cannot tell the hands apart).

import { analyzeTake, alongOff } from './analyze';
import { generate } from './generate';
import { composeTake } from '../../speech/takeSpeech';
import type { Drill, DrillCalibration, PlayedNote, TakeMetrics } from './types';

type Hand = 'L' | 'R';
type T2 = { en: string; he: string };
const OPP: Record<Hand, Hand> = { L: 'R', R: 'L' };

export interface BothHands {
  /** The hand the step asked for. */
  asked: Hand;
  /** Both parts and the hands-together item were clean: the step's other items are passed by this take. */
  clean: boolean;
  /** Misses per hand (a note not played, or played wrong or off its time); 0 on a clean hand. */
  misses: { R: number; L: number };
  /** This take's id: `takeSiblings(id)` gives the other-hand part item and the hands-together item, each with the take graded against it (the pass writers' input). The metrics stay light (they are stored and compared). */
  id: string;
  /** The one line: "Both hands clean — moving on." or "Left hand had 2 misses — now right hand alone". */
  line: T2;
  /** What was measured / what it should have been (the diagnosis' got and aim). */
  got: T2;
  aim: T2;
}

export interface Sibling {
  drill: Drill;
  m: TakeMetrics;
  hand: Hand | 'RL';
}
const SIBS = new Map<string, Sibling[]>();
let seq = 0;
/** The sibling items of a both-hands take, graded (kept for the last few takes only). */
export const takeSiblings = (id: string): readonly Sibling[] => SIBS.get(id) ?? [];

/** The other hand's part item of a part drill (null when the drill is no part item). */
export function otherPartOf(drill: Drill): Drill | null {
  const part = drill.spec.part;
  return part ? generate({ ...drill.spec, part: OPP[part], hands: OPP[part] }) : null;
}
/** The hands-together source item of a part drill. */
export function togetherOf(drill: Drill): Drill | null {
  return drill.spec.part ? generate({ ...drill.spec, part: undefined, hands: 'RL' }) : null;
}

/** Was the other hand played too? Played notes the part filter dropped as the other hand's: at least half of its written notes (and two). */
export function otherHandHeard(drill: Drill, bpm: number, played: readonly PlayedNote[]): boolean {
  const along = drill.along?.length ?? 0;
  if (!drill.spec.part || !along) return false;
  const kept = new Set(alongOff(drill, bpm, [...played]));
  const dropped = played.filter((p) => !kept.has(p)).length;
  return dropped >= Math.max(2, Math.ceil(along / 2));
}

const handName = (h: Hand, lang: 'en' | 'he'): string => (lang === 'en' ? (h === 'R' ? 'Right hand' : 'Left hand') : h === 'R' ? 'יד ימין' : 'יד שמאל');
const alone = (h: Hand, lang: 'en' | 'he'): string => (lang === 'en' ? `now ${h === 'R' ? 'right' : 'left'} hand alone` : `עכשיו ${h === 'R' ? 'יד ימין' : 'יד שמאל'} לבד`);
const missCount = (m: TakeMetrics): number => {
  const bad = (m.perNote ?? []).filter((n) => !n.ok).length + (m.extras?.length ?? 0);
  return Math.max(bad, m.verdict === 'clean' ? 0 : 1);
};
const missesText = (n: number, lang: 'en' | 'he'): string => (lang === 'en' ? `${n} ${n === 1 ? 'miss' : 'misses'}` : n === 1 ? 'פספוס אחד' : `${n} פספוסים`);

/** The line of a both-hands take, through the one take-line composer (speech/takeSpeech.ts). */
export function bothHandsLine(b: Pick<BothHands, 'asked' | 'clean' | 'misses'>, lang: 'en' | 'he'): string {
  if (b.clean) return lang === 'en' ? 'Both hands clean — moving on.' : 'שתי הידיים נקיות — ממשיכים.';
  const said = (['R', 'L'] as const).filter((h) => b.misses[h] > 0);
  const feedback =
    said.length === 0
      ? lang === 'en'
        ? 'Each hand is right, not together yet'
        : 'כל יד נכונה, עוד לא יחד'
      : said.map((h) => (lang === 'en' ? (said.length === 1 ? `${handName(h, lang)} had ${missesText(b.misses[h], lang)}` : `${handName(h, lang).toLowerCase()} ${missesText(b.misses[h], lang)}`) : said.length === 1 ? `ב${handName(h, lang)} ${b.misses[h] === 1 ? 'היה' : 'היו'} ${missesText(b.misses[h], lang)}` : `${handName(h, lang)}: ${missesText(b.misses[h], lang)}`)).join(lang === 'en' ? ', ' : ', ');
  const c = composeTake({ feedback: [feedback.replace(/^[a-z]/, (x) => x.toUpperCase())], next: [alone(b.asked, lang)] });
  return c.pieces.join(' — ');
}

/**
 * Grade a part-item take as both hands when the keyboard heard both; null otherwise (not a part item, a microphone take,
 * the other hand not played).
 */
export function bothHandsOf(drill: Drill, bpm: number, played: PlayedNote[], cal: DrillCalibration | undefined, opts: Parameters<typeof analyzeTake>[4], asked: TakeMetrics): BothHands | null {
  const part = drill.spec.part;
  if (!part || opts?.mic || !otherHandHeard(drill, bpm, played)) return null;
  const other = otherPartOf(drill);
  const together = togetherOf(drill);
  if (!other || !together) return null;
  const mOther = analyzeTake(other, bpm, played, cal, opts);
  const mTogether = analyzeTake(together, bpm, played, cal, opts);
  const misses = { R: 0, L: 0 } as { R: number; L: number };
  misses[part] = asked.verdict === 'clean' ? 0 : missCount(asked);
  misses[OPP[part]] = mOther.verdict === 'clean' ? 0 : missCount(mOther);
  const clean = asked.verdict === 'clean' && mOther.verdict === 'clean' && mTogether.verdict === 'clean';
  const base = { asked: part, clean, misses };
  const line = { en: bothHandsLine(base, 'en'), he: bothHandsLine(base, 'he') };
  const worst: Hand = misses.R >= misses.L ? 'R' : 'L';
  const id = `bh${++seq}`;
  SIBS.set(id, [
    { drill: other, m: mOther, hand: OPP[part] },
    { drill: together, m: mTogether, hand: 'RL' },
  ]);
  if (SIBS.size > 8) SIBS.delete(SIBS.keys().next().value as string);
  return {
    ...base,
    id,
    line,
    got: clean ? { en: 'both hands clean', he: 'שתי הידיים נקיות' } : { en: `${handName(worst, 'en').toLowerCase()}: ${missesText(Math.max(1, misses[worst]), 'en')}`, he: `${handName(worst, 'he')}: ${missesText(Math.max(1, misses[worst]), 'he')}` },
    aim: { en: 'no misses in either hand', he: 'בלי פספוסים באף יד' },
  };
}
