// "Today's lick" on an improvisation stage (owner report 2026-12-22: the level test said "Today's lick (0/1)" for a lick no
// screen had named — and no take of anyone could pass: the card reads ONE named lick, and nothing ever named it). One
// source, three readers: the take's drill names the lick (goal.improv.today), the brief draws it on the staff
// (todayLickView) and the grader reads the same field (analyze.ts improvChecks). Practice (ui/Drills.tsx DrillRun) and the
// level test (testProbe.ts stageProbeDrill) name it by this one function.
//
// Which lick: at or under the stage's level, one the chart has room for (proved by the card's own check on the lick played
// as written, so a named lick can always be met), by the one need order (vocab.ts todaysLick: due for review, then the most
// recently practised, then the library). It holds for the item through the session. With none that fits, the card is not asked.
// The rule itself (once over its chords, its share) is untouched. Pure.

import { chordAt, lickBeats, lickById, lickDrill, LICKS, type Lick, type LickBook } from '../licks';
import { lickTierOf } from '../known';
import { todaysLick } from '../vocab';
import { cardKept, checkCard } from '../ruleCards';
import type { Drill, ItemState } from '../drills/types';

export const TODAY_CARD = 'todays-lick';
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

const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;
type Improv = NonNullable<Drill['goal']['improv']>;

/** A plain line on the chords beside the lick (a quarter note on each beat, the 3rd as a chord starts): what is left of the
 *  take when the lick is in it. */
function restOfLine(g: Improv, beats: number, from: number, to: number): { beat: number; dur: number; midi: number }[] {
  const out: { beat: number; dur: number; midi: number }[] = [];
  for (let b = 0; b < beats - 1e-6; b++) {
    if (b >= from - 1e-6 && b < to - 1e-6) continue;
    const s = g.spans.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6);
    if (s) out.push({ beat: b, dur: 0.9, midi: 60 + mod12(s.root + [s.iv[1], s.iv[2], s.iv[0], s.iv[1]][Math.round(b - s.at) % 4]) });
  }
  return out;
}

/** The bars (from 0) the lick can start on over the chart, with the key it is in there: proved by the card's own check, and
 *  by the stage's other cards on the take with the lick in it (a lick that lands off every change on a short chart would make
 *  "a guide tone on each change" impossible). */
export function lickPlaces(l: Lick, d: Pick<Drill, 'goal' | 'meter' | 'beats' | 'startBpm'>): { bar: number; key: number }[] {
  const g = d.goal.improv;
  if (!g || l.cell || !l.chords.length || !l.notes.length) return [];
  const meter = d.meter || 4;
  const root = l.chords[chordAt(l.chords, l.notes[0][1])][0];
  const out: { bar: number; key: number }[] = [];
  for (let bar = 0; bar * meter + lickBeats(l) <= d.beats + 1e-6; bar++) {
    const at = bar * meter;
    const first = at + l.notes[0][1];
    const sp = g.spans.find((s) => first >= s.at - 1e-6 && first < s.at + s.beats - 1e-6);
    if (!sp) continue;
    const key = mod12(sp.root - root);
    const notes = l.notes.map(([semi, beat, dur]) => ({ beat: at + beat, dur, midi: 60 + key + semi }));
    if (!checkCard(TODAY_CARD, { notes, spans: g.spans, meter, bpm: d.startBpm, opt: { today: l } }).ok) continue;
    const last = l.notes[l.notes.length - 1];
    const whole = [...restOfLine(g, d.beats, at, at + last[1] + Math.min(1, last[2])), ...notes].sort((a, b) => a.beat - b.beat);
    const rest = g.cards.filter((c) => c !== TODAY_CARD);
    if (rest.every((c) => cardKept(c, checkCard(c, { notes: whole, spans: g.spans, meter, bpm: d.startBpm }), g.pass))) out.push({ bar, key });
  }
  return out;
}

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

export interface TodayLickView {
  lick: Lick;
  /** The lick written in the key it has here, above the comping hand (where the take listens for it). */
  drill: Drill;
  /** The bars of the first chorus it starts on in that key (from 1). */
  bars: number[];
}

/** The take's lick as the brief draws it: in the key of its first place on the chart, as the grader will hear it. */
export function todayLickView(d: Drill): TodayLickView | null {
  const g = d.goal.improv;
  const lick = g?.today && g.cards.includes(TODAY_CARD) ? lickById(g.today) : undefined;
  if (!lick) return null;
  const places = lickPlaces(lick, d);
  if (!places.length) return null;
  const key = places[0].key;
  const { src: _src, ...plain } = lick;
  void _src;
  const base = lickDrill(plain, key, 'piano');
  const low = Math.min(...base.notes.map((n) => n.pitch));
  const floor = d.freeAbove ?? d.goal.stage?.split ?? 0;
  const up = 12 * Math.max(0, Math.ceil((floor - low) / 12));
  const chorus = (d.goal.stage?.chorusBeats ?? d.beats) / (d.meter || 4);
  return { lick, drill: up ? { ...base, notes: base.notes.map((n) => ({ ...n, pitch: n.pitch + up })) } : base, bars: places.filter((p) => p.key === key && p.bar < chorus).map((p) => p.bar + 1) };
}
