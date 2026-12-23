// A piece chunk as a drill (SPEC-PIECE §3): the same take engine (count-in, MIDI / microphone, per-note marks,
// timing) plays and judges a chunk of a piece. Pure.

import type { Drill, Dyn, ExpNote, TakeMetrics } from '../drills/types';

const DYNS: Dyn[] = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
/** A score's dynamic as a level we grade (pp … ff; fff / ppp to the nearest). sf / fp are momentary (ExpNote.sub, G12). */
const dynMarkOf = (d?: string): Dyn | undefined => (d === 'fff' ? 'ff' : d === 'ppp' ? 'pp' : DYNS.includes(d as Dyn) ? (d as Dyn) : undefined);
import { beatsIn, notesIn, type Piece } from './score';
import type { RepResult } from './coach';
import { repeatLabel } from './repeats';
import { pieceComplexityOf } from '../tempo/complexity';

const FIFTHS_KEY = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];

export interface ChunkDrillOpts {
  /** One hand only (hands separate, the staged flow's stage 2). */
  hand?: 'R' | 'L';
}

export function chunkDrill(p: Piece, pieceId: string, from: number, to: number, bpm: number, o: ChunkDrillOpts = {}): Drill {
  const ns = notesIn(p, from, to).filter((n) => !o.hand || n.hand === o.hand);
  // Notes sharing an onset in one hand form a chord.
  const groups = new Map<string, number>();
  let gid = 0;
  const notes: ExpNote[] = ns.map((n) => {
    // one voice of one hand (two voices starting together are not one chord); a chord under an arpeggio sign is rolled
    // as written, so it is not judged as notes struck together
    const key = `${n.hand}:${n.voice ?? 1}:${Math.round(n.start * 48)}`;
    const same = !n.arpeggiate && ns.filter((m) => m.hand === n.hand && (m.voice ?? 1) === (n.voice ?? 1) && Math.abs(m.start - n.start) < 1e-3).length > 1;
    if (same && !groups.has(key)) groups.set(key, gid++);
    // MEASUREMENT-AUDIT G1: the written dynamics, hairpins, staccato dots and slurs reach the take (graded per passage).
    const dm = dynMarkOf(n.dyn);
    return { pitch: n.midi, beat: n.start, dur: n.dur, hand: n.hand, ...(dm ? { dynMark: dm } : {}), ...(n.hair ? { hair: n.hair } : {}), ...(n.staccato ? { stac: true } : {}), ...(n.sub ? { sub: n.sub } : {}), ...(n.uc ? { uc: true } : {}), ...(n.slur !== undefined ? { slur: n.slur } : {}), ...(same ? { chordId: groups.get(key) } : {}), ...(n.accent ? { accent: true } : {}), ...(n.graces ? { graces: n.graces } : {}), ...(n.voice ? { staffVoice: n.voice } : {}), ...(n.arpeggiate ? { arp: true } : {}), ...perfOf(n) };
  });
  const sig = p.bars[from]?.sig ?? [4, 4];
  const meter = Math.max(1, Math.round((sig[0] * 4) / sig[1]));
  const both = notes.some((n) => n.hand === 'R') && notes.some((n) => n.hand === 'L');
  // the written sustain pedal of the range (pieces with <pedal> marks): its changes are graded on MIDI (CC64)
  const t0 = p.bars[from]?.start ?? 0;
  const len = beatsIn(p, from, to);
  const changes = (p.pedal ?? []).map((x) => x.start - t0).filter((b) => b >= -1e-6 && b < len - 1e-6);
  // the written pedal as drawn (Ped. brackets on the staff), cut to the range
  const pedalMarks = (p.pedal ?? []).map((x) => ({ start: Math.max(0, x.start - t0), end: Math.min(len, x.end - t0) })).filter((x) => x.end > x.start + 1e-6);
  return {
    spec: { family: 'custom', kind: `piece:${pieceId}:${from}-${to}${o.hand ? `:${o.hand}` : ''}`, key: 0, hands: both ? 'RL' : notes.some((n) => n.hand === 'L') ? 'L' : 'R' },
    itemId: `piece:${pieceId}:${from}-${to}${o.hand ? `:${o.hand}` : ''}`,
    title: { en: `${p.title} · ${barLabel(p, from, to)}`, he: `${p.title} · ${barLabel(p, from, to, 'he')}` },
    notes,
    beats: beatsIn(p, from, to),
    meter,
    keySig: FIFTHS_KEY[Math.max(0, Math.min(14, p.fifths + 7))],
    goal: { evenness: false, hands: both, marks: true, lengths: true, ...(changes.length && !o.hand ? { pedal: { style: 'legato' as const, changes, tolBeat: 0.5 } } : {}) },
    // Owner 2026-12-09 (In May went silent in bar 3): no click mode here. A flexible piece once took the inner-clock
    // drill's 'fade' (two bars, then the 1 only, then nothing), unannounced. Every piece take clicks to its end; a
    // flexible piece is still judged on the player's own tempo (take.ts → rubato.ts).
    ...(o.hand ? { along: notesIn(p, from, to).filter((n) => n.hand !== o.hand).map((n) => ({ beat: n.start, pitch: n.midi, dur: n.dur, ...(n.spell ? { spell: n.spell } : {}) })) } : {}),
    startBpm: bpm,
    barBase: Number(p.bars[from]?.number) || from + 1,
    ...(pedalMarks.length && !o.hand ? { pedalMarks } : {}),
  };
}

/** The drawn-only performance marks of a score note (tenuto, pause, a clef change, an octave-shift line) as the staff reads them. */
export const perfOf = (n: Pick<import('./score').PieceNote, 'tenuto' | 'fermata' | 'clef' | 'ott'>): Partial<ExpNote> => ({ ...(n.tenuto ? { ten: true } : {}), ...(n.fermata ? { ferm: true } : {}), ...(n.clef ? { clef: n.clef } : {}), ...(n.ott ? { ott: n.ott } : {}) });

export const barLabel = (p: Piece, from: number, to: number, lang: 'en' | 'he' = 'en') => {
  // owner 2026-12-05: a passage across a repeat is named in playing order ("bars 13–16, then back to 1–5"), a later
  // pass says so ("bars 1–4, 2nd time") — "play to bar 5" is never ambiguous
  const rep = repeatLabel(p, from, to, lang);
  if (rep) return rep;
  const a = p.bars[from]?.number ?? String(from + 1);
  const b = p.bars[to]?.number ?? String(to + 1);
  return from === to ? `${lang === 'he' ? 'תיבה' : 'bar'} ${a}` : `${lang === 'he' ? 'תיבות' : 'bars'} ${a}–${b}`;
};

/** A judged take → the coach's rep result (accuracy, timing, the bar with the most errors). */
export function repFromTake(p: Piece, from: number, m: TakeMetrics): RepResult {
  const bad = new Map<number, number>();
  const t0 = p.bars[from]?.start ?? 0;
  for (const r of m.perNote)
    if (!r.ok) {
      const abs = r.exp.beat + t0;
      const bar = p.bars.findIndex((b) => abs >= b.start - 1e-6 && abs < b.start + b.beats - 1e-6);
      if (bar >= 0) bad.set(bar, (bad.get(bar) ?? 0) + 1);
    }
  const errorBar = bad.size ? [...bad.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0] : null;
  return { acc: m.accuracy, timingOk: m.verdict !== 'not', stopped: m.hesitations > 1, errorBar };
}

/** The piece's complexity score (tempo/complexity.ts pieceComplexityOf: the κ the drills read — leaps, chords,
 *  stretches, ornaments, accidentals; not the hand split), of its whole notes. Cached per piece object. The tempo engine's piece entry reads it
 *  (tempo/pieceTempo.ts pieceEntry). */
const CX = new WeakMap<Piece, number>();
export function pieceComplexity(p: Piece): number {
  let c = CX.get(p);
  if (c === undefined) {
    c = p.bars.length && p.notes.length ? pieceComplexityOf(chunkDrill(p, 'cx', 0, p.bars.length - 1, 100)) : 0;
    CX.set(p, c);
  }
  return c;
}
