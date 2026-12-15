// A chord chart as a Piece (SPEC-CHART-PLAYER §1.1): the running chord chart is a layout of the one notation engine,
// so a standard, a folk tune's changes, a generated drill chart or a reharm take becomes a `Piece` with
// `source: 'chart'` and `layout: 'chart'`, and the one cursor, loop, hard-bar coach and tempo engine run on it. Pure:
// no UI imports.
//
// Steps, in order (§1.1): the one parser (charts.ts parseChart) → the variant (ladder step or a reharm take's text) →
// the transposition by `key − orig`, spelled by key (stdKey.ts) → bars with form boundaries and chords with their
// HarmonySpan metadata (rotation.ts harmonyOf) → the expected part's notes → npb, never undefined.

import { parseChart, parseChord, type ChartChordEv, type ChartStyle, type ParsedChart } from '../charts';
import { harmonyOf, type ChordSpan } from '../rotation';
import { transposeTextIn, type Home } from '../stdKey';
import { chartText, standardById, type StandardEntry } from '../standardsLib';
import { variantText, type VariantInput } from '../harmony/variant';
import type { Piece, PieceBar, PieceChartInfo, PieceChord, PieceNote } from './score';

/** The one input type of a chart (§1.1): a standards record, or a chart text with its facts (folk, drill, own, RBI stage). */
export type ChartSource =
  | { kind: 'std'; entry: StandardEntry }
  | {
      kind: 'text';
      /** 'folk:<id>' | 'drill:<id>' | 'txt:<id>' … */
      src: string;
      title: string;
      text: string;
      /** The key the text is written in (stdKey chartHome for an own chart). */
      orig: Home;
      meter?: number;
      style?: ChartStyle;
      /** A form letter per bar ('A', 'B' …), when the source knows its sections. */
      form?: string[];
    };

export interface ChartPieceOpts {
  key: Home;
  variant: VariantInput;
  part: PieceChartInfo['part'];
  style?: ChartStyle;
  meter?: number;
  bpm: number;
  /** The expected part (comping voicings, a bass line, a lick line); none for `free`. */
  expected?: PieceNote[];
}

const pc = (n: number) => ((n % 12) + 12) % 12;

/** Key-signature fifths of a key (its relative major; F♯ / G♭ as stdKey spells it: G♭ = −6). */
export function fifthsOf(h: Home): number {
  const major = pc(h.key + (h.minor ? 3 : 0));
  return ({ 0: 0, 7: 1, 2: 2, 9: 3, 4: 4, 11: 5, 6: -6, 1: -5, 8: -4, 3: -3, 10: -2, 5: -1 } as Record<number, number>)[major];
}

/** The free-line density (eighth lines = 2 a beat), the bass walk (1) and the comping default (Charleston: 2 hits a 4/4
 *  bar = 0.5) when a part has no expected notes. **guess** (§1.1 step 6, §7 item 17). */
export const FREE_NPB = 2;
const PART_NPB: Record<PieceChartInfo['part'], number> = { free: FREE_NPB, lines: FREE_NPB, bass: 1, comp: 0.5, listen: 0.5 };

/** A form letter of a section label: 'A1' → 'A', "A2'" → 'A', 'B' → 'B', 'Coda' → 'Coda'. */
export const formLetter = (label: string): string => label.replace(/[\d'’]+$/, '') || label;

/** Per bar, the form letter of a standards entry (its `order` over its sections' bar counts). */
export function formOfEntry(e: StandardEntry): string[] {
  const own = 'viewOf' in e && e.viewOf && !e.sections.length ? standardById(e.viewOf) : e;
  const secs = new Map((own?.sections ?? []).map((s) => [s.label, s.text]));
  const out: string[] = [];
  for (const l of e.order) {
    const n = parseChart(secs.get(l) ?? '', e.meter).bars;
    for (let i = 0; i < n; i++) out.push(formLetter(l));
  }
  return out;
}

/** The chart source's id ('std:<id>' for a record). */
export const chartSrcId = (src: ChartSource): string => (src.kind === 'std' ? `std:${src.entry.id}` : src.src);

/** A chart as a Piece (§1.1). */
export function pieceFromChart(src: ChartSource, o: ChartPieceOpts): Piece {
  const std = src.kind === 'std' ? src.entry : null;
  const meter = o.meter ?? (std ? std.meter : (src as { meter?: number }).meter ?? 4);
  const style: ChartStyle = o.style ?? (std ? std.style : ((src as { style?: ChartStyle }).style ?? (meter === 3 ? 'waltz' : 'swing')));
  const orig: Home = std ? (std.home.minor ? { key: std.home.key, minor: true } : { key: std.home.key }) : (src as { orig: Home }).orig;
  const baseText = std ? chartText(std) : (src as { text: string }).text;
  // 1–2: the one parser, then the variant (in the original key: the ladder's devices are spelled for it)
  const v = variantText(baseText, o.variant, { home: orig, meter });
  // 3: the transposition by key − orig, spelled by key
  const n = pc(o.key.key - orig.key);
  const text = transposeTextIn(v.text, n, o.key);
  const parsed = parseChart(text, meter);
  // 4: bars (form boundaries) and chords with their span metadata
  const form = std ? formOfEntry(std) : ((src as { form?: string[] }).form ?? []);
  const bars: PieceBar[] = Array.from({ length: parsed.bars }, (_, i) => ({
    number: String(i + 1),
    start: i * meter,
    beats: meter,
    sig: [meter, 4] as [number, number],
    ...(form[i] ? { form: form[i] } : {}),
    ...(i > 0 && form[i] && form[i - 1] && form[i] !== form[i - 1] ? { boundary: true } : {}),
  }));
  const spans: ChordSpan[] = parsed.chords.map((c, i) => {
    const at = c.bar * meter + c.at;
    const nx = parsed.chords[i + 1];
    return { at, beats: nx ? nx.bar * meter + nx.at - at : parsed.bars * meter - at, root: c.root, iv: c.iv };
  });
  const harm = spans.length ? harmonyOf(spans, o.key.key, meter) : [];
  const chords: PieceChord[] = parsed.chords.map((c, i) => {
    const h = harm[i];
    const dev = v.devs[c.bar];
    return { bar: c.bar, at: c.at, dur: c.beats, sym: c.sym, ...(h ? { fn: h.fn, ...(h.key ? { area: h.key } : {}), ...(h.sub ? { sub: h.sub } : {}) } : {}), ...(dev ? { dev } : {}) };
  });
  // 5–6: the expected part and its attacks a beat (never undefined)
  const notes = o.expected ?? [];
  const beats = parsed.bars * meter;
  const onsets = new Set(notes.map((x) => Math.round(x.start * 48))).size;
  const npb = notes.length && beats > 0 ? Math.round((onsets / beats) * 100) / 100 : PART_NPB[o.part];
  const title = std ? std.title.en : (src as { title: string }).title;
  return {
    title,
    bars,
    notes,
    tempo: o.bpm,
    fifths: fifthsOf(o.key),
    source: 'chart',
    layout: 'chart',
    chords,
    chart: { src: chartSrcId(src), orig, key: o.key.minor ? { key: pc(o.key.key), minor: true } : { key: pc(o.key.key) }, style, meter, part: o.part, variant: v.tag, npb },
  };
}

/** A chart piece's bars as chord-symbol text, one string a bar ('' = no chord of its own). */
export const barSymbols = (p: Piece): string[] => p.bars.map((_, i) => (p.chords ?? []).filter((c) => c.bar === i).map((c) => c.sym).join(' '));

/** Bars `from`–`to` of a chart piece as a parsed chart re-based to bar 0 (the band's input: charts.ts chartBacking), from
 *  Piece.chords — no second parse of the text. A bar with no chord of its own takes the chord sounding into it. */
export function pieceChartSlice(p: Piece, from: number, to: number): ParsedChart {
  const chords = [...(p.chords ?? [])].sort((a, b) => a.bar - b.bar || a.at - b.at);
  const meterQ = (b: number) => p.bars[b]?.beats ?? 4;
  const out: ChartChordEv[] = [];
  for (let b = from; b <= to; b++) {
    const own = chords.filter((c) => c.bar === b);
    const list = own.length && own[0].at <= 1e-6 ? own : [...[...chords].reverse().filter((c) => c.bar < b).slice(0, 1).map((c) => ({ ...c, bar: b, at: 0 })), ...own];
    list.forEach((c, k) => {
      const pc = parseChord(c.sym);
      if (!pc) return;
      const endAt = list[k + 1]?.at ?? meterQ(b);
      out.push({ root: pc.root, iv: pc.iv, bass: pc.bass, sym: c.sym, beats: endAt - c.at, bar: b - from, at: c.at });
    });
  }
  return { chords: out, bars: to - from + 1, errors: [] };
}
