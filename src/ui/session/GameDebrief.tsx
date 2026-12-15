// Engine unification wave 1 (OPEN-WORK-2026-12-15 B0.9): a game's end is the one session frame's EXIT. This adapter only
// turns a game's numbers into the frame's data (engine/sessionFrame/summary.ts gameFrame) and its two actions (Play again,
// Back); the screen itself is SessionFrame. SPEC-CROSS-MODULE-CREDIT §4: the one off-plan note at a game's end; Again or
// Back closes the sitting.
import type { ReactNode } from 'react';
import { gameFrame } from '../../engine/sessionFrame/summary';
import type { Bi } from '../../engine/sessionFrame/model';
import { SessionFrame } from './SessionFrame';
import { SessionOffNote } from '../CrossCredit';
import { endSitting, noteAudience } from '../dayCreditStore';

type Lang = 'en' | 'he';

const T = {
  again: { en: 'Play again', he: 'לשחק שוב' },
  back: { en: 'Back', he: 'חזרה' },
} as const;

/** One extra number of a game (best combo, level reached, accuracy …): a plain string or number. */
export interface GameStat {
  label: string;
  value: string | number;
  key?: string;
}

export interface GameDebriefProps {
  lang: Lang;
  /** The game's title (the header). */
  title: string;
  /** The game's end words ("Time's up"). */
  heading: string;
  score: number;
  /** The best before this run (0 / undefined = none). */
  best?: number;
  newBest?: boolean;
  right?: number;
  wrong?: number;
  stats?: GameStat[];
  /** A small line under the headline (e.g. "practice run, does not clear a level"). */
  note?: string | null;
  /** Play again; absent (an online room has no rematch): Back is the one action. */
  onAgain?: () => void;
  onBack: () => void;
  againLabel?: string;
  /** Back's words when the game names it otherwise ("Home", "Done"). */
  backLabel?: string;
  /** The game's own blocks under the facts (a scoreboard, a why line). */
  extra?: ReactNode;
  /** Data hooks on the frame (the game's id, its phase) for the screen and the e2e. */
  data?: Record<string, string | undefined>;
}

/** One string for the page's language (the game already chose it), its first letter capitalised ("tempo reached"). */
const same = (s: string): Bi => {
  const c = s.charAt(0).toUpperCase() + s.slice(1);
  return { en: c, he: c };
};

export function GameDebrief({ lang, title, heading, score, best, newBest, right, wrong, stats = [], note, onAgain, onBack, againLabel, backLabel, extra, data }: GameDebriefProps) {
  const frame = gameFrame({
    title: same(title),
    heading: same(heading),
    score,
    best,
    newBest,
    right,
    wrong,
    stats: stats.map((s, i) => ({ id: s.key ?? `s${i}`, label: same(s.label), value: s.value })),
    small: note ? same(note) : null,
  });
  const again = () => (endSitting('game'), onAgain?.());
  const back = () => (endSitting('game'), onBack());
  return (
    <SessionFrame
      mode="exit"
      frame={frame}
      lang={lang}
      onBack={back}
      onDone={onAgain ? again : back}
      doneLabel={onAgain ? (againLabel ? same(againLabel) : T.again) : backLabel ? same(backLabel) : T.back}
      second={onAgain ? { label: backLabel ? same(backLabel) : T.back, go: back } : null}
      data={{ 'data-result-card': '1', 'data-debrief': 'game', ...data }}
      doneData={onAgain ? { 'data-result-again': '1' } : undefined}
      extra={
        <>
          {extra}
          <SessionOffNote module="game" lang={lang} show={noteAudience()} />
        </>
      }
    />
  );
}
