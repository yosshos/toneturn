// The one take writer (AUDIT-UNIFY-FINAL W5): a judged take, whatever module it was played in, is handed here once, and here alone it
// becomes stored rows. A module says what was played and how it went; which rows that makes, in which order, and which of them wait for
// the one before, is written once. `tests/takeReplay.test.ts` replays sessions through the writes the screens had before and through
// this: the same stored rows, byte for byte.
//
// Not a take, so not here: the rank and the level-ups a session's end writes (axisWrite.ts), a day's credit toward the plan
// (ui/dayCreditStore.ts), a lesson's result, settings.

import type { DailyBand, DynName } from '../gameTiers';
import type { EarArea, EarRound, EarTrial } from '../earLevel';
import type { ImprovLogEntry } from '../improvEvidence';
import type { CourseId } from '../registry';
import type { RoundRecord } from '../promotion';
import type { RatingEvent } from '../rating';
import type { GhostRun, LessonResult, Progress, ProgressStore, VocalTake } from '../../storage/progress';
import { earRoundRow, earTrialRows, improvLogRow, roundRecordRow } from '../../storage/axisRows';

/** What the writer needs of the store. */
export type TakeStore = Pick<ProgressStore, 'recordAxisRows' | 'recordDaily' | 'recordGameBest' | 'recordGameRounds' | 'recordGhost' | 'recordTierRun' | 'recordTrueFalse' | 'recordVocal'>;

/** How many of a quiz run's questions were right. */
export interface Tally {
  right: number;
  of: number;
}
const tierDetail = (x: Tally) => ({ right: x.right, wrong: x.of - x.right });

/** A judged take of a module, as the module hands it over. */
export type Take =
  /** The scored run of the day's challenge (its first; later ones are practice and are not handed over). */
  | ({ kind: 'daily'; day: string; band: DailyBand; tier: DynName; points: number; text: string; answers: (string | null)[]; times: (number | null)[] } & Tally)
  /** A race against one's own ghost; `play` numbers the races of one setup. */
  | ({ kind: 'ghost'; key: string; run: GhostRun; tier: DynName; play: number } & Tally)
  /** A run of True or False: its rating events; a run on a tier is the game's too. */
  | { kind: 'truefalse'; bestKey: number | string; score: number; events: RatingEvent[]; tier: DynName | null | undefined; seed: number }
  /** Echo chain or beat echo. Rounds with more than one player rate nobody (who is "you"?). */
  | { kind: 'echo'; game: 'melody' | 'rhythm'; best: number; players: number; seed: number; rounds: Parameters<ProgressStore['recordGameRounds']>[2]; tier: DynName | undefined }
  /** The Ear trials of a lesson so far, and an Ear round as it stands (written after every answer; the row is the round's). */
  | { kind: 'ear-trials'; trials: EarTrial[] }
  | { kind: 'ear-round'; area: EarArea; round: EarRound }
  /** An improvisation block take, with its round's record when it was a take of a round; and a round as it is announced. */
  | { kind: 'improv'; course: CourseId; entry: ImprovLogEntry; round?: RoundRecord }
  | { kind: 'improv-round'; course: CourseId; round: RoundRecord }
  /** A sung session: its result, the best take of each item, the level passed by it (null: none). */
  | { kind: 'sung'; result: LessonResult; takes: VocalTake[]; level: number | 'warmup'; passed: boolean; rangeMap?: Record<string, number> };

export interface Written {
  progress: Progress;
  /** ghost: the run is the new ghost; truefalse: the best score so far. */
  kept?: boolean;
}

/** Write one take. Each write waits for the one before; the progress returned is the one after the last. */
export async function writeTake(store: TakeStore, t: Take): Promise<Written> {
  switch (t.kind) {
    case 'daily':
      await store.recordDaily(t.day, t.points, t.text, { answers: t.answers, times: t.times, ...(t.band !== 'soft' ? { band: t.band } : {}) });
      return { progress: await store.recordTierRun('daily', t.tier, t.points, tierDetail(t), `${t.day}-${t.band}`) };
    case 'ghost': {
      const { kept } = await store.recordGhost(t.key, t.run);
      return { progress: await store.recordTierRun('ghost', t.tier, t.run.points, tierDetail(t), `${t.run.seed}-${t.play}-${Date.now().toString(36)}`), kept };
    }
    case 'truefalse': {
      const { progress, best } = await store.recordTrueFalse(t.bestKey, t.score, t.events);
      if (!t.tier) return { progress, kept: best };
      return { progress: await store.recordTierRun('truefalse', t.tier, t.score, tierDetail({ right: t.events.filter((e) => e.correct).length, of: t.events.length }), String(t.seed)), kept: best };
    }
    case 'echo': {
      const progress = await store.recordGameBest(t.game, t.best);
      return { progress: t.players === 1 ? await store.recordGameRounds(t.game, t.seed, t.rounds, undefined, t.tier) : progress };
    }
    case 'ear-trials':
      return { progress: await store.recordAxisRows(earTrialRows(t.trials)) };
    case 'ear-round':
      return { progress: await store.recordAxisRows(earRoundRow(t.area, [t.round])) };
    case 'improv':
      return { progress: await store.recordAxisRows({ ...improvLogRow(t.course, [t.entry]), ...(t.round ? roundRecordRow(t.course, 'improv', [t.round]) : {}) }) };
    case 'improv-round':
      return { progress: await store.recordAxisRows(roundRecordRow(t.course, 'improv', [t.round])) };
    case 'sung':
      return { progress: await store.recordVocal(t.result, t.takes, { passedLevel: t.passed && typeof t.level === 'number' ? t.level : null, ...(t.rangeMap ? { rangeMap: t.rangeMap } : {}), level: t.level }) };
  }
}
