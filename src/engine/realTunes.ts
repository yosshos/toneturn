// Real music in the practice engines (content/realMusic.ts): a tune's chart for the band / Charts / Improvise, its
// served melody (only a head checked note for note or a songbook tune), the drum song form of its sections, the guitar
// and bass comping drills' specs, and the offer gate for any "today / next" pick (library browsing is the learner's
// own choice, E1, and needs no gate). Pure.

import { parseChart, type ChartStyle } from './charts';
import { parseMelody } from './heads';
import type { DrillSpec } from './drills/types';
import { canOffer, type OfferCtx, type OfferLearner } from './offer/gate';
import { headById } from '../content/heads';
import { SONGBOOK, songNotes } from '../content/songbook';
import { realTuneById, realTuneText, REAL_TUNES, type RealTune } from '../content/realMusic';

export interface TuneChart {
  id: string;
  title: string;
  text: string;
  style: ChartStyle;
  bpm: number;
  melody?: { b: number; d: number; m: number }[];
}

/** The served melody of a tune (beats from bar 1, MIDI pitches), or null when it has none. */
export function tuneMelody(t: RealTune): { b: number; d: number; m: number }[] | null {
  if (!t.melody) return null;
  if (t.melody.from === 'head') {
    const h = headById(t.melody.id);
    if (!h?.melody || h.verify) return null;
    const p = parseMelody(h.melody);
    return p.errors.length ? null : p.notes.map((n) => ({ b: n.beat, d: n.dur, m: n.pitch }));
  }
  const s = SONGBOOK.find((x) => x.id === t.melody!.id);
  if (!s) return null;
  const base = 60 + s.key - (s.key > 6 ? 12 : 0);
  return songNotes(s)
    .filter((n) => n.semi !== null)
    .map((n) => ({ b: n.at, d: n.beats, m: base + (n.semi as number) }));
}

/** A tune as a chart the band, Charts and Improvise play ("tune-<id>"; the title carries the artist for a song). */
export function tuneChart(id: string, lang: 'en' | 'he'): TuneChart | null {
  const t = realTuneById(id);
  if (!t) return null;
  const mel = tuneMelody(t);
  return { id: `tune-${t.id}`, title: t.artist ? `${t.title[lang]} — ${t.artist}` : t.title[lang], text: realTuneText(t), style: t.style, bpm: t.bpm, ...(mel?.length ? { melody: mel } : {}) };
}
/** The tune id of a chart id made by tuneChart ("tune-<id>"), or null. */
export const tuneIdOfChart = (chartId: string | undefined): string | null => (chartId?.startsWith('tune-') && realTuneById(chartId.slice(5)) ? chartId.slice(5) : null);

/**
 * The drum song form of a tune (drumSong.ts typed song: "Verse 8: Am F C G"): one chord per bar (a bar's first chord),
 * each section looped to at least 8 bars; a one-section song plays it as verse then chorus. At most 48 bars.
 */
export function tuneDrumText(t: RealTune): string {
  const word = { verse: 'Verse', chorus: 'Chorus', bridge: 'Bridge', intro: 'Intro' } as const;
  const secs = t.sections.length === 1 ? [t.sections[0], { ...t.sections[0], kind: 'chorus' as const }] : t.sections;
  let left = 48;
  const lines: string[] = [];
  for (const s of secs) {
    const firsts = s.chords.split('|').map((b) => b.trim().split(/\s+/)[0]).filter(Boolean);
    let bars = firsts.slice();
    while (bars.length < 8) bars = [...bars, ...firsts];
    bars = bars.slice(0, Math.min(16, left));
    if (!bars.length) break;
    left -= bars.length;
    lines.push(`${word[s.kind]} ${bars.length}: ${bars.join(' ')}`);
  }
  lines.push(`= ${Math.max(50, Math.min(200, t.bpm))}`);
  return lines.join('\n');
}

/** Chord qualities the strummed guitar shapes cover (guitar.ts chordShape). */
const STRUM_Q = (iv: number[]): 'M' | 'm' | '7' | 'm7' | 'maj7' | null => {
  const s = new Set(iv.map((i) => ((i % 12) + 12) % 12));
  const is = (...xs: number[]) => xs.length === s.size && xs.every((x) => s.has(x));
  return is(0, 4, 7) ? 'M' : is(0, 3, 7) ? 'm' : is(0, 4, 7, 10) ? '7' : is(0, 3, 7, 10) ? 'm7' : is(0, 4, 7, 11) ? 'maj7' : null;
};
export const strumQualityOf = STRUM_Q;
/** Every chord of the tune has a strummed shape (triads, 7ths): the guitar strums it. */
export function guitarStrummable(t: RealTune): boolean {
  const p = parseChart(realTuneText(t));
  return !p.errors.length && p.chords.every((c) => STRUM_Q(c.iv) !== null);
}

/** The guitar comping drill of a tune: strummed shapes, one down-strum a beat, in the tune's key (key = offset 0). */
export const tuneGuitarSpec = (t: RealTune): DrillSpec => ({ family: 'g-chords', kind: `rm-strum~${t.id}`, key: t.home.key, hands: 'R', instrument: 'guitar', ...(t.home.minor ? { minor: true } : {}) });
/** The bass line of a tune: walking for a swing tune, roots and fifths in halves otherwise (key = offset from the chart). */
export const tuneBassSpec = (t: RealTune): DrillSpec => ({ family: 'b-walk', kind: `rm-bass~${t.id}`, key: 0, hands: 'R', instrument: 'bass', perBeat: t.style === 'swing' ? 1 : 0.5 });
/** The tune id in a real-music drill kind ("rm-strum~<id>", "rm-bass~<id>"), or null. */
export function tuneOfKind(kind: string): RealTune | null {
  const m = /^rm-(?:strum|bass)~(.+)$/.exec(kind);
  return m ? (realTuneById(m[1]) ?? null) : null;
}

/**
 * A "today / next" tune pick goes through the one offer gate (SPEC-PROGRESS-MODEL §15.2, `canOffer`): the tunes in
 * `ids` (default: all) the gate lets through for this learner and selector, in their own order. Library browsing does
 * not call this (mode 'browse' is the learner's own choice).
 */
export function offerableTunes(learner: OfferLearner, ctx: OfferCtx, ids: string[] = REAL_TUNES.map((t) => t.id)): string[] {
  return ids.filter((id) => realTuneById(id) && canOffer({ kind: 'tune', ref: `tune:${id}` }, learner, ctx).ok);
}
