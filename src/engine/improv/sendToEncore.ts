// Select bars → Send to Encore (owner 2026-12-20, docs/mockups/improv-transcript.html frames "select" / "saved"): the
// selected bars of an improvisation take become the learner's own Encore phrase — saved as played (the left-hand voicings
// included, an outside note kept: "Fix notes" opens Encore's own note fixing before practice), over the take's chords, with
// Encore's usual plan (all 12 keys, or the key it was played in). One path: the take is stored as an Encore take
// (takeSource.putMemoryTake) and the phrase is cut by Encore's own draft (library.draftFrom → phrase.makePhrase), so the
// phrase is exactly what Encore's trim would have saved from the same take and span.

import type { Drill } from '../drills/types';
import type { Lick } from '../licks';
import { chartChords, chordsFor, draftFrom, newPhraseId, type TrimState } from '../encore/library';
import { defaultPlan, makePhrase } from '../encore/phrase';
import { detectKeyChords } from '../encore/detect';
import type { EncoreTake } from '../encore/takeSource';
import type { CapturedNote, StageGoal } from './stageMeasure';
import { selectionBeats } from './transcript';

const mod12 = (x: number) => ((x % 12) + 12) % 12;

export interface EncoreSend {
  /** The take as Encore stores it (putMemoryTake's input). */
  take: Omit<EncoreTake, 'id' | 'at'>;
  /** The phrase, its plan set (all 12 keys by default). */
  lick: Lick;
  /** The span in the take's seconds (Encore's trim route: Fix notes). */
  span: [number, number];
  /** The selection's chord symbols, in order, each once in a row ("Dm7 G7 Cmaj7"). */
  chords: string[];
  /** Notes kept that the take's rules did not allow (the confirmation names the first). */
  keepsOut: { bar: number; midi: number }[];
  twoHands: boolean;
}

/** The home key of a stage drill (its tonic pitch class) and whether it is minor. */
export function homeOf(d: Drill): { key: number; minor: boolean } {
  return { key: mod12(d.spec.key ?? 0), minor: !!d.spec.minor };
}

/** What a take was played over (owner 2026-12-21: one path for a Drills / Repertoire take and a Play-along take): its form
 *  (the stage goal, or Play-along's open goal), meter, chart (one entry a bar), home key, title and item. */
export interface EncoreSrc {
  g: StageGoal;
  meter: number;
  title: EncoreTake['title'];
  chart?: readonly string[];
  itemId?: string;
  key: number;
  minor: boolean;
  /** The Encore take's kind: a graded improvisation take, or a free take over a chart. */
  kind: 'improv' | 'chart';
}
/** A stage drill's source (Drills › Improvisation, a tune's Improvise role). */
export const encoreSrcOf = (d: Drill): EncoreSrc => ({ g: d.goal.stage!, meter: d.meter || 4, title: d.title ?? '', ...(d.chart?.length ? { chart: d.chart } : {}), itemId: d.itemId, ...homeOf(d), kind: 'improv' });

/**
 * The phrase for bars `sel` (1-based, inclusive) of a take. `takeId`: the id the stored take got (putMemoryTake) — the
 * phrase's source points at it. `swingFeel`: the take was swung (the phrase is written straight with the swing kept).
 */
export function encoreSend(d: EncoreSrc, notes: readonly CapturedNote[], bpm: number, sel: [number, number], takeId: string, o: { id?: string; now?: string; allKeys?: boolean } = {}): EncoreSend | null {
  const meter = d.meter || 4;
  const g = d.g;
  if (!g || !notes.length) return null;
  const P = 60000 / Math.max(1, bpm);
  const take: Omit<EncoreTake, 'id' | 'at'> = {
    kind: d.kind,
    instrument: 'piano',
    title: d.title,
    source: 'midi',
    notes: notes.map((n) => ({ pitch: n.midi, on: Math.round(n.beat * P), off: Math.round((n.beat + n.dur) * P), vel: n.vel ?? 80 })),
    bpm,
    meter,
    t0: 0,
    ...(d.chart?.length ? { chart: d.chart.join(' | ') } : {}),
    ...(d.itemId ? { itemId: d.itemId } : {}),
  };
  const { from, to } = selectionBeats(sel, meter);
  const { key, minor } = d;
  const lh = notes.some((n) => n.hand === 'L');
  const split = g.split ?? (lh ? Math.max(...notes.filter((n) => n.hand === 'L').map((n) => n.midi)) + 1 : null);
  const s: TrimState = { takeId, from, to, view: 'score', key, minor, chordsOn: true, quant: g.feel === 'swing' ? 'swing' : 'grid', split: lh ? split : -1, name: '', bpm, meter: meter as TrimState['meter'], swing: g.feel === 'swing' ? 0.62 : 0.5, edits: {}, t0: 0 };
  const full: EncoreTake = { ...take, id: takeId, at: o.now ?? new Date().toISOString() };
  const chords = take.chart ? chordsFor(chartChords(take.chart, key, meter, to + meter), from, to, meter) : [];
  const base = Math.floor(from / meter + 1e-6) * meter;
  const det = detectKeyChords(
    notes.filter((n) => n.beat >= from - 0.12 && n.beat < to - 0.12).map((n) => ({ midi: n.midi, beat: n.beat - base, dur: n.dur })),
    meter,
  );
  const draft = draftFrom(full, s, chords, det.ctx, o.id ?? newPhraseId(), o.now);
  if (draft.rh.length + draft.lh.length < 3) return null;
  const l0 = makePhrase(draft);
  const lick: Lick = { ...l0, plan: { ...defaultPlan(l0, bpm), keys: o.allKeys === false ? [key] : 'all' } };
  const syms = (d.chart ?? []).slice(sel[0] - 1, sel[1]).flatMap((c) => c.split(/\s+/)).filter((c) => c && c !== '/' && c !== '%');
  // (Play-along has no rules: nothing is "kept outside" them)
  const keepsOut = notes
    .filter((n) => d.kind === 'improv' && n.rule === 'out' && n.beat >= from - 0.12 && n.beat < to - 0.12)
    .map((n) => ({ bar: Math.floor(n.beat / meter + 0.03) + 1, midi: n.midi }));
  return { take, lick, span: [from * (P / 1000), to * (P / 1000)], chords: syms.filter((c, i) => c !== syms[i - 1]), keepsOut, twoHands: lh && draft.lh.length > 0 };
}

/** The same phrase with its plan's keys switched (the confirmation's "Practise it in all 12 keys"). */
export const withKeys = (l: Lick, all: boolean, home: number): Lick => ({ ...l, plan: { ...(l.plan ?? defaultPlan(l, l.playedBpm ?? 100)), keys: all ? 'all' : [home] } });
