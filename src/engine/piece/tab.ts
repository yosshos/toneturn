// Guitar tab for a passage of a piece (the guitar adapter's notation, piece/instrument.ts). Pure.
// Each onset (all voices starting together) is one column; its notes are placed on the neck in standard tuning by the
// app's own placement (drills/custom.ts placeOnNeck: the hand position that fits most of each bar, near the last one,
// shifting only when a note is out of reach). The placement is a suggestion, as any printed tab is.

import { placeOnNeck } from '../drills/custom';
import { tuningById } from '../fretboard';
import type { Piece } from './score';

export interface TabCol {
  /** Onset, quarter beats from the start of bar `from`. */
  at: number;
  /** Length to the next column (quarter beats). */
  dur: number;
  pos: { str: number; fret: number | 'x' }[];
}
export interface TabBarLine {
  /** Piece bar indexes on this line. */
  bars: number[];
  cols: TabCol[];
  /** Each bar's length (quarter beats) and its time signature. */
  lens: { len: number; sig: string }[];
}

/** The passage's columns, bar by bar (sounding pitch: guitar tab is written at the sounding fret). */
export function pieceTab(p: Piece, from: number, to: number): { bar: number; cols: TabCol[] }[] {
  const tu = tuningById('standard');
  const t0 = p.bars[from]?.start ?? 0;
  const ons = new Map<number, { beat: number; bar: number; pitches: number[] }>();
  for (const n of p.notes) {
    if (n.bar < from || n.bar > to) continue;
    const k = Math.round(n.start * 48);
    const o = ons.get(k) ?? { beat: n.start, bar: n.bar, pitches: [] };
    if (!o.pitches.includes(n.midi)) o.pitches.push(n.midi);
    ons.set(k, o);
  }
  const evs = [...ons.values()].sort((a, b) => a.beat - b.beat);
  for (const e of evs) e.pitches.sort((a, b) => a - b);
  const placed = placeOnNeck(tu, evs.map((e) => ({ pitches: e.pitches, unit: e.bar })), 0, 4, [1, 2, 3, 4, 5, 6]);
  const end = (p.bars[to]?.start ?? 0) + (p.bars[to]?.beats ?? 0);
  const out: { bar: number; cols: TabCol[] }[] = [];
  for (let b = from; b <= to; b++) out.push({ bar: b, cols: [] });
  evs.forEach((e, i) => {
    const next = evs[i + 1]?.beat ?? end;
    const pl = placed[i];
    const pos = pl ? pl.map((x) => ({ str: x.s, fret: x.f as number | 'x' })) : e.pitches.map(() => ({ str: 6, fret: 'x' as const }));
    out[e.bar - from]?.cols.push({ at: e.beat - t0, dur: Math.max(0.25, next - e.beat), pos });
  });
  return out;
}

/** The passage in lines of `perLine` bars (each line's columns timed from the line's start). */
export function tabLines(p: Piece, from: number, to: number, perLine: number): TabBarLine[] {
  const bars = pieceTab(p, from, to);
  const lines: TabBarLine[] = [];
  const t0 = p.bars[from]?.start ?? 0;
  for (let i = 0; i < bars.length; i += perLine) {
    const chunk = bars.slice(i, i + perLine);
    const s0 = (p.bars[chunk[0].bar]?.start ?? 0) - t0;
    lines.push({
      bars: chunk.map((c) => c.bar),
      cols: chunk.flatMap((c) => c.cols.map((x) => ({ ...x, at: x.at - s0 }))),
      lens: chunk.map((c) => ({ len: p.bars[c.bar].beats, sig: p.bars[c.bar].sig.join('/') })),
    });
  }
  return lines;
}
