// 5-4-3-2 Call (AUDIT-GAMES §4.2 #2; docs/research/BARRY-HARRIS-METHOD.md A2.9, E12): the app calls a number and a
// chord, you play that Barry Harris phrase on the chord — in key, and from f on with the band, in time.
//
// The phrases are harrisLines.PHRASE_5432 (Workbook 1 ch.1, a workshop attendee's notes [54]; the minor versions are
// derived there — both "(verify)" in docs/BARRY-HARRIS-THEORY.md §11). Phrase 4's first note is the bracketed "(G)":
// optional, so a take with or without it is right.
//
// Tiers (rubato before tempo): pp major · p dominant · mp minor · mf mixed numbers and chords (all rubato) · f the band
// plays ii–V–I and the call lands on the V (dominant phrase — "ii is V") or the I (major phrase), start in the called
// bar · ff the same, every note on its 8th. Every item in all 12 keys (cycle of 4ths, random start). Pure.

import { PHRASE_5432, phrase5432, type PhraseN, type PhraseQ } from './harrisLines';
import { realize } from './progGrid';
import { cycleKey, itemSeed, pc, pickOf, rng } from './newGamesKit';
import type { DynName } from './courseSocial';
import { gradeSlots, withFault, type Slot, type SlotGrade } from './takeSlots';
import type { KeyInstrument } from './analysis/keyMastery';

export type CallTime = 'free' | 'loose' | 'strict';
export interface CallItem {
  /** The tonic of the item (the key cell it feeds). */
  key: number;
  /** The called chord's root and the phrase's quality / number. */
  root: number;
  q: PhraseQ;
  n: PhraseN;
  /** The called chord as written (Cmaj7, C7, Cm6). */
  sym: string;
  time: CallTime;
  /** Timed items: the band's chart (one chord a bar) and the bar the call lands on (0-based). */
  chart?: string[];
  bar?: number;
}

export const CALL_TAKES = 6;
export const callLevel = (t: DynName): number => ({ pp: 1, p: 2, mp: 3, mf: 4, f: 5, ff: 6 })[t];
export const CALL_BPM: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 92, 6: 108 };
const Q_CHORD: Record<PhraseQ, 'maj7' | '7' | 'm6'> = { maj: 'maj7', dom: '7', min: 'm6' };
const NUMS: PhraseN[] = [5, 4, 3, 2];

/** Item i of a run (seeded, so a resumed run rebuilds it). */
export function callItem(seed: number, level: number, i: number): CallItem {
  const lv = Math.max(1, Math.min(6, Math.round(level)));
  const rnd = rng(itemSeed(seed, i) ^ 0x0c4115);
  const key = cycleKey(seed, i);
  const n = NUMS[(i + Math.floor(rnd() * 4)) % 4];
  if (lv <= 4) {
    const q: PhraseQ = lv === 1 ? 'maj' : lv === 2 ? 'dom' : lv === 3 ? 'min' : pickOf(rnd, ['maj', 'dom', 'min'] as PhraseQ[]);
    const c = realize(key, { deg: '1', q: Q_CHORD[q], x: 'none', beats: 4 });
    return { key, root: key, q, n, sym: c.sym, time: 'free' };
  }
  // f / ff: ii–V–I–I with the band; the call on the V (dominant phrase) or the I (major phrase).
  const chords = [realize(key, { deg: '2', q: 'm7', x: 'none', beats: 4 }), realize(key, { deg: '5', q: '7', x: 'none', beats: 4 }), realize(key, { deg: '1', q: 'maj7', x: 'none', beats: 4 })];
  const bar = rnd() < 0.5 ? 1 : 2;
  const on = chords[bar];
  return { key, root: on.root, q: bar === 1 ? 'dom' : 'maj', n, sym: on.sym, time: lv === 5 ? 'loose' : 'strict', chart: [chords[0].sym, chords[1].sym, chords[2].sym, chords[2].sym], bar };
}

/** The phrase's notes over the called chord, from a root pitch (absolute MIDI), on beats from 0 within the bar. */
export const callNotes = (it: Pick<CallItem, 'q' | 'n'>, rootMidi: number) => phrase5432(rootMidi, it.q, it.n, 0, 4);
/** The phrase as pitch classes over a root (and whether its first note is optional — phrase 4's "(G)"). */
export function callPcs(it: Pick<CallItem, 'q' | 'n' | 'root'>): { pcs: number[]; optionalFirst: boolean } {
  return { pcs: PHRASE_5432[it.q][it.n].map((x) => pc(it.root + x.s)), optionalFirst: it.n === 4 };
}

export interface CallPlayed {
  /** ms after beat 1 of the band's first bar (timed items) or after the cue (free items); latency removed. */
  ms: number;
  midi: number;
}
/** The phrase's slots from its note `from` on: each note in any octave; on the band's take on its 8th of the called bar, else in order. */
export function callSlots(it: CallItem, from = 0): Slot[] {
  const notes = PHRASE_5432[it.q][it.n];
  const { pcs } = callPcs(it);
  return pcs.slice(from).map((p, i) => ({ beat: it.time === 'strict' ? (it.bar ?? 0) * 4 + notes[i + from].b : i, pitch: 60 + p, accepts: (m: number) => pc(m) === p }));
}
const VERDICT_RANK = { clean: 2, almost: 1, not: 0 } as const;

/**
 * Grade a take on the shared take path: the phrase's notes in order (any octave), on the band's take on their 8ths of the
 * called bar; the shared verdict is the pass. Phrase 4's first note is optional (the better of the two readings counts).
 * With the loose band take (f) the start must fall in the called bar: a clean take that starts outside it is "almost".
 */
export function gradeCall(it: CallItem, played: CallPlayed[], bpm: number, o: { mic?: boolean; inst?: KeyInstrument } = {}): SlotGrade {
  const { pcs, optionalFirst } = callPcs(it);
  const bpmG = bpm > 0 ? bpm : 80;
  const beat = 60000 / bpmG;
  const barMs = (it.bar ?? 0) * 4 * beat;
  // Timed items: only what was played around the called bar counts.
  const ps = it.time === 'free' ? played : played.filter((p) => p.ms >= barMs - beat && p.ms <= barMs + 5 * beat);
  const grade = (from: number) => gradeSlots({ game: 'call5432', key: it.key, ...(o.inst ? { inst: o.inst } : {}), slots: callSlots(it, from), played: ps, bpm: bpmG, rubato: it.time !== 'strict', ...(o.mic ? { mic: true } : {}) });
  const a = grade(0);
  const b = optionalFirst ? grade(1) : null;
  const better = (x: SlotGrade, y: SlotGrade) => VERDICT_RANK[x.metrics.verdict] > VERDICT_RANK[y.metrics.verdict] || (VERDICT_RANK[x.metrics.verdict] === VERDICT_RANK[y.metrics.verdict] && x.metrics.accuracy > y.metrics.accuracy);
  const best = b && better(b, a) ? b : a;
  if (it.time !== 'loose') return best;
  const first = [...ps].sort((x, y) => x.ms - y.ms).find((p) => pcs.includes(pc(p.midi)))?.ms;
  if (first !== undefined && first >= barMs - 0.5 * beat && first <= barMs + 2 * beat) return best;
  const bar = (it.bar ?? 0) + 1;
  return withFault(best, { en: `Started outside bar ${bar}`, he: `התחלתם מחוץ לתיבה ${bar}` }, { en: `start inside bar ${bar}`, he: `להתחיל בתוך תיבה ${bar}` });
}

/** Free takes end when the phrase is played (its length heard), after a pause, or when nothing comes. */
export const CALL_FREE = { quietAfterMs: 2600, nothingMs: 9000, tailMs: 500 };
