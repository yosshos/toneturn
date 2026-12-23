// "Today's lick" on an improvisation stage (owner report 2026-12-22: the level test said "Today's lick (0/1)" for a lick no
// screen had named — and no take of anyone could pass: the card reads ONE named lick, and nothing ever named it). One
// source, three readers: the take's drill names the lick (goal.improv.today), the brief draws it on the staff
// (namedLick.ts todayLickView) and the grader reads the same field (analyze.ts improvChecks). Practice (ui/Drills.tsx DrillRun) and the
// level test (testProbe.ts stageProbeDrill) name it by this one function.
//
// Which lick: at or under the stage's level, one the chart has room for (proved by the card's own check on the lick played
// as written, so a named lick can always be met), by the one need order (vocab.ts todaysLick: due for review, then the most
// recently practised, then the library). It holds for the item through the session. With none that fits, the card is not asked.
// The rule itself (once over its chords, its share) is untouched. Pure.

import { lickById, LICKS, type Lick, type LickBook } from '../licks';
import { lickTierOf } from '../known';
import { todaysLick } from '../vocab';
import { lickPlaces, TODAY_CARD } from './namedLick';
import type { Drill, ItemState } from '../drills/types';

/** A named lick holds for its item until this long passes without a take of it (a new session: owner 2026-12-09, 2 h). */
export const TODAY_HOLD_MS = 2 * 60 * 60 * 1000;
/** The lick named per item (the host's memory of the session). */
export type TodayHold = Map<string, { id: string; at: number }>;

export interface TodayOpts {
  /** The learner's own licks (vocab.lickPoolIds), beside the library. */
  own?: readonly string[];
  book?: LickBook;
  items?: Record<string, ItemState>;
  hold?: TodayHold;
  now?: number;
}

type Improv = NonNullable<Drill['goal']['improv']>;

/** The licks a stage take can name: the learner's own and the library's, at or under the stage's level, that fit the chart. */
function candidates(d: Drill, own: readonly string[]): Lick[] {
  const level = d.goal.stage?.level ?? 0;
  const mine = own.flatMap((id) => lickById(id) ?? []);
  const seen = new Set<string>();
  return [...mine, ...LICKS].filter((l) => {
    if (l.cell || seen.has(l.id)) return false;
    seen.add(l.id);
    return (lickTierOf(l.id) ?? l.level) <= level && lickPlaces(l, d).length > 0;
  });
}

const holdKey = (d: Drill): string => `${d.spec.option ?? 0}|${d.spec.key}|${d.spec.minor ? 'm' : ''}`;

/** The take names its lick (goal.improv.today), or — with no lick that fits — does not ask the card. Other drills as they are. */
export function withTodayLick(d: Drill, o: TodayOpts = {}): Drill {
  const g = d.goal.improv;
  if (!d.goal.stage || !g?.cards.includes(TODAY_CARD)) return d;
  const now = o.now ?? Date.now();
  const k = holdKey(d);
  const held = o.hold?.get(k);
  const kept = held && now - held.at < TODAY_HOLD_MS ? lickById(held.id) : undefined;
  const lick = kept && lickPlaces(kept, d).length ? kept : todaysLick(candidates(d, o.own ?? []), o.book, o.items ?? {}, new Date(now));
  if (lick) o.hold?.set(k, { id: lick.id, at: now });
  const { today: _old, ...rest } = g;
  void _old;
  const improv: Improv = lick ? { ...rest, today: lick.id } : { ...rest, cards: g.cards.filter((c) => c !== TODAY_CARD) };
  return { ...d, goal: { ...d.goal, improv } };
}
