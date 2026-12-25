// Score view (0.49, PLAN §2.1): a piece as real notation — grand staff, bar lines, key and time signatures, systems
// that wrap to the screen, ties, rests — with a moving cursor and a highlighted bar, colour marks per note after a take,
// and a callback for tapping a bar. Drawn with VexFlow (already in the app); the layout comes from engine/piece/layout.

import { createContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { flushSync } from 'react-dom';
import type { Piece } from '../engine/piece/score';
import { compoundBar, layoutPiece, VF_DUR, type LayoutBar, type LayoutEv } from '../engine/piece/layout';
import { spellIn } from '../engine/aids';
import { keyByBar, keyChangeAt } from '../engine/piece/keySig';
import type { PitchClass } from '../engine/pitch';
import type { NoteMark } from '../engine/noteMarks';
import { headRefs, heldOrigin, paintMark } from '../engine/piece/scoreMarks';
import { headX } from './NoteViews';
import { VF_ORNAMENT } from '../engine/ornaments';
import { graceGroup, markVoice2, signAfterGrace } from './vfGrace';
import type { SungFrame } from '../engine/sing';
import { ARROW_MIN_SEC, LINE_BLIND_COLOR, LINE_COLOR, lineTier, lineWidth, rmsRange, sungLinePoints, timeToQ, blindTraceY, clampTraceY, type LineTier } from '../engine/sungLine';
import { LandingPatches, type LandLayer } from './LandingPatches';
import { cursorPos, followTop, scoreFitWidth, sysScrollTop, type ScoreGeometry } from '../engine/piece/scoreCursor';
import { placeSign, type Box } from '../engine/notation/signPlace';
import { ordEn, passOf, repeatBarlines, repeatCueAt, repeatJumps, type RepeatStyle } from '../engine/piece/repeats';
import { ChartLegend, ChordChart } from './ChordChart';
import { useClockBeat } from './useTakeClock';
import { chartCells, chordLabel, prettyChord, type ChartCell, type NoteRole } from '../engine/drills/chartCells';
import type { TouchMark } from '../engine/drills/types';
import { drawExtras, drawTicks, drawTouch, type TickSpot } from './markLayer';

export { cursorPos, type ScoreGeometry };

/** SPEC-SUNG-TIME §4.6: the sung line drawn on a one-staff piece built from the targets (engine/sungLine.sungPiece). */
export interface SungOverlay {
  /** The take's frames so far (polled every frame while it runs). */
  frames: () => readonly SungFrame[];
  /** Beat 1 on the frames' clock (s); null = not known yet (no line). */
  zero: () => number | null;
  /** Sounding pitches, one per Piece.notes index. */
  targets: readonly number[];
  /** s from beat 1, and each note's written start (quarter beats). */
  onsets: readonly number[];
  starts: readonly number[];
  end: { s: number; q: number };
  /** The drawing's transposition (12 under the treble clef with an 8 below). */
  shift: number;
  /** The course's pass band (cents). */
  pass: number;
  /** A tap on a note's column (the review's note detail). */
  onNote?: (i: number) => void;
  /** The selected note (outlined column). */
  selected?: number | null;
  /** The written notes are hidden: a neutral line at the pitch's own place, no tiers, no arrows (no answer hints). */
  blind?: boolean;
}

// SPEC-EAR-SUNG-CHORD §3.2.1: the shared load (a failed load is retried by the next question's staff)
import { loadVF, type VF } from './vexflowLoad';
import { itemPerf, layoutPerf, pedalAt, perfSpans, piecePerfKinds, type ItemPerf } from '../engine/perfMarks';
/** A one-line percussion staff (a rhythm lesson's line): 'full' with the percussion clef, 'compact' without a clef, 'bare' a
 *  cell alone (no clef, no time signature, no bar lines). Every head on the middle line, stems up; pitch is never shown. */
export type PercLook = 'full' | 'compact' | 'bare';
/** A staff's clef (a lesson's line may be in the alto or tenor clef: linePiece). */
type Clef2 = 'treble' | 'bass' | 'alto' | 'tenor';
/** The diatonic step on the staff's top line (C4 = 4·7): F5 treble, A3 bass, G4 alto, E4 tenor. */
const TOP_STEP: Record<Clef2, number> = { treble: 5 * 7 + 3, bass: 3 * 7 + 5, alto: 4 * 7 + 4, tenor: 4 * 7 + 2 };
import { drawPerf, PerfLegend, vfItemGeo } from './vfMarks';
import { clearNow, visibleMarks, visiblePlayed, type ClearedMarks } from '../engine/piece/markClear';
import { ClearMarksButton, useClearMarksSignal } from './MarksClear';
import type { Dyn, ExpNote } from '../engine/drills/types';
import { lineScore, type LineClef, type StaffLine } from '../engine/notation/linePiece';
import { staffBox } from '../engine/staffLayout';
import { measureLabelGlyphs, type VfTextFormatterApi } from './vfTextMetrics';
import { relieveLedgers } from '../engine/notation/ledgerRelief';
import { reportError } from '../cloud/errlog';
import { PAGE_ROW, TAKE_CAP_GAP, TAKE_FLOOR_GAP, takeBarNeeds, takeBarUnits, takeHeadUnits, takeLayout, type LookPlan } from './lookLayout';
import { pageRoom, ROOM_AGAIN, ROOM_READ, usePageRoom, useWide, type PageRoom, roomNow } from './pageRoom';

/** VexFlow's accidental for an alteration (−2…2). */
const VF_ACC_OF: Record<number, string> = { [-2]: 'bb', [-1]: 'b', 0: '', 1: '#', 2: '##' };
/** The chord symbols' font for VexFlow's measure (the drawn text takes the app's --font by CSS). */
const CHORD_FONT = 'Rubik';
const FIFTHS_KEY = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
const keySpecOf = (fifths: number): string => FIFTHS_KEY[Math.max(0, Math.min(14, fifths + 7))];
const keyPcOf = (fifths: number): PitchClass => {
  const k = keySpecOf(fifths);
  return { letter: k[0] as PitchClass['letter'], acc: (k[1] === 'b' ? -1 : k[1] === '#' ? 1 : 0) as PitchClass['acc'] };
};
/** A note written by its own name ("F♭", "B𝄫", "E♯": a mode spelled one letter per degree, ExpNote.spell), the octave
 *  from the pitch; null when the name does not sound the pitch (the key's spelling stands). */
const NAME_ACC: Record<string, number> = { '': 0, '♭': -1, '♯': 1, '𝄫': -2, '𝄪': 2 };
const NAME_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function spellAs(m: number, name: string | undefined): { letter: PitchClass['letter']; acc: number; octave: number } | null {
  const acc = name ? NAME_ACC[name.slice(1)] : undefined;
  if (!name || acc === undefined || NAME_PC[name[0]] === undefined || (((NAME_PC[name[0]] + acc) % 12) + 12) % 12 !== ((m % 12) + 12) % 12) return null;
  return { letter: name[0] as PitchClass['letter'], acc, octave: Math.round((m - acc - NAME_PC[name[0]]) / 12) - 1 };
}
/** A drawn note's letter and octave: its own written name where it has one, else spelled in the key. */
const spellNote = (m: number, name: string | undefined, key: PitchClass, sharps?: readonly number[]) => spellAs(m, name) ?? spellIn(m, key, sharps);

// v2 marks (COURSE-FEEDBACK-UI §4.1): deep teal right, tangerine early, purple late, pink wrong / missed.
const MARK: Record<Exclude<NoteMark, undefined>, string> = { ok: '#0b7a6d', early: '#c25a12', late: '#6d28d9', wrong: '#d6337a', missed: '#d6337a', extra: '#1e1033' };

/** The score's props: one set for both layouts (SPEC-CHART-PLAYER §1.2). */
export type ScoreViewProps = Parameters<typeof StaffScore>[0] & {
  /** SPEC-CHART-PLAYER §1.2: a chart take's per-bar result (piece bar index), when it has no note marks. */
  barMarks?: Readonly<Record<number, 'ok' | 'bad'>>;
  /** Chart layout: the cells' content when the screen adds its own lines (the scale rotation's scales, a hidden sheet),
   *  one a bar of the piece; the grid, cursor, paging and legend stay ScoreView's. */
  cells?: readonly ChartCell[];
  /** Chart layout: what the ✓ tab means on this chart (the legend names it). */
  okLabel?: string;
  /** Chart layout: data attributes on the chart. */
  attrs?: Record<string, string | number | undefined>;
  /** Chart layout: 'all' shows every bar (an editor's whole chart, idle); default pages by the cursor (8 / 16 bars). */
  pageBars?: 'all';
  /** Chart layout (owner 2026-12-18, the Extensions switch): each chord named with the extensions of the piece's own
   *  voicing under it (voicing engine); as written where the piece has none. */
  ext?: boolean;
};

/**
 * The one notation engine (SPEC-CHART-PLAYER §1.2): a piece with `layout: 'chart'` is drawn as the chord chart (one cell
 * a bar, ChordChart), any other as the staff. The props mean the same on both.
 */
export function ScoreView(props: ScoreViewProps) {
  return props.piece.layout === 'chart' ? <ChartScore {...props} /> : <StaffScore {...props} />;
}

/**
 * One staff renderer (owner rule: one shared engine per concern): a short line — a lesson's shown notes, a chord, a
 * grand-staff chord, a phrase — drawn by this engine through engine/notation/linePiece, in a question card. All its bars
 * on one line, the drawing as wide as the old line staff drew it (≈ 44 units a note), so the heads keep their size.
 */
export function LineScore({ line, lang, fill = false, labels, marks, now, timeSig = false, spacing = 44, played, perc }: { line: StaffLine & { clef?: LineClef }; lang?: 'en' | 'he'; /** A take's line (not a question card's): on a wide screen it grows into its room. */ fill?: boolean; /** A one-line percussion staff (a rhythm, PercLook). */ perc?: PercLook; /** Drawing units a note (fewer: bigger heads on the same width). */ spacing?: number; /** The note played in an item's place (a wrong note: drawn beside it). */ played?: readonly (number | null | undefined)[]; /** A label under each item's head (a lookup name, a degree). */ labels?: readonly (string | undefined)[]; /** A result mark per item. */ marks?: readonly NoteMark[]; /** The due item of a running take (fractional: glides through it; −1 none): the cursor. */ now?: number; /** Write the time signature (the first line of a passage). */ timeSig?: boolean }) {
  const key = JSON.stringify(line);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- key is the line's content
  const s = useMemo(() => lineScore(line), [key]);
  const n = line.chord || line.grand ? 1 : line.notes.length;
  const bars = s.piece.bars.length;
  const units = Math.max(220, 90 + n * spacing) / bars;
  // per item → per drawn note (a rest has none; a tied continuation keeps its note's mark, never a second label)
  const byNote = <T,>(xs: readonly (T | undefined)[] | undefined, first: boolean): Map<number, T> | undefined => {
    if (!xs?.some((x) => x !== undefined && x !== '')) return undefined;
    const m = new Map<number, T>();
    xs.forEach((x, i) => {
      const k = s.noteOf[i];
      if (k === null || k === undefined || x === undefined || x === '' || (first && m.has(k))) return;
      m.set(k, x);
    });
    return m;
  };
  const labelMap = useMemo(() => byNote(labels, true), [s, (labels ?? []).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const markMap = useMemo(() => byNote(marks, false), [s, (marks ?? []).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const playedMap = useMemo(() => {
    const m = byNote(played?.map((x) => (x === null ? undefined : x)), true);
    return m ? new Map([...m].map(([k, v]) => [k, [v]])) : undefined;
  }, [s, (played ?? []).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  let cursorBeat: number | null = null;
  if (now !== undefined && now >= 0 && s.starts.length) {
    const k = Math.min(Math.floor(now + 1e-9), s.starts.length - 1);
    const a = s.starts[k];
    const b = s.starts[k + 1] ?? s.end;
    cursorBeat = a + (now - k) * (b - a);
  }
  return <ScoreView piece={s.piece} clef={s.clef} grand={s.grand} timeSig={timeSig} look="card" fill={fill} barsPerLine={bars} units={units} lang={lang} labels={labelMap} marks={markMap} played={playedMap} cursorBeat={cursorBeat} perc={perc} />;
}

/**
 * Owner 2026-12-22 (the piano audits: a 38 px staff on an empty 1280 × 800 screen): the ONE size rule of a take's score on
 * a wide screen. The room is what the page leaves the score's box (ui/pageRoom.ts: measured, no per-screen rule); the
 * systems — bars a line, size, whole lines in view — are takeLayout's, on the height a system takes as drawn. Null: a phone
 * or a tablet, a card, a sung staff (each as before).
 *
 * Owner 2026-12-23: what is shown follows from the music, the part played and the room there now, never from what was on the
 * screen before. The search for it starts from the same place every time (searchPlan); what is remembered of a drawing is its
 * measure alone. Lines already on the screen are kept (`held`) only until the room there now would show more or larger music.
 */
function useTakePlan(o: {
  on: boolean;
  box: { current: HTMLDivElement | null };
  whole: boolean;
  /** The take plays (a free-time take has no take frame). */
  running: boolean;
  bars: number;
  /** The bars being played now (indexes into `bars`): absent = all of them. */
  part?: { from: number; to: number };
  barU: number;
  fifths: number;
  /** The music drawn, by its content (its notes, finger numbers, staves): what was measured of it is remembered. */
  id: string;
  /** No label in it (drawnAs). */
  plain: boolean;
  /** Written as it is played: its bars keep the room they began with, however many notes come. */
  writing: boolean;
}): {
  plan: LookPlan | null;
  /** While the take frame is up: the settled room's height (the lines stand in the middle of it). */
  mid: number | null;
  /** The spacing of this music's first drawing (a sheet written as it is played keeps it: its staves never move). */
  fit: () => TightFit | undefined;
  /** What the drawing of `p` measured (a line's height, the least room of a bar): the layout that follows from it, at once. */
  measured: (p: LookPlan, h: number, minBar: number, fit?: TightFit) => LookPlan | null;
  /** The drawing that stands: its lines are kept while the take frame is up. */
  settled: (p: LookPlan) => void;
} {
  const [, setTick] = useState(0);
  const m = measuresOf(o.id);
  const partKey = o.part ? `${o.part.from}-${o.part.to}` : '';
  type Keep = { k: number; bar: number } | null;
  const layOut = (room: PageRoom, keep: Keep, near = false): LookPlan =>
    searchPlan({ m, near, plain: o.plain, ...(o.writing ? { writing: true } : {}), barU: o.barU, fifths: o.fifths }, keep, (sysU, barU, k) => takeLayout({ bars: o.bars, barU, headU: takeHeadUnits(o.fifths), sysU, boxW: room.w, boxH: room.h, next: room.taking || o.running, whole: o.whole, ...(o.part ? { part: o.part } : {}), ...(room.pageRow !== undefined ? { pageRow: room.pageRow } : {}), ...(k ? { keep: k } : {}) }));
  const held = useRef<{ key: string; keep: Keep }>({ key: '', keep: null });
  const shows = (p: LookPlan) => Math.min(o.bars, p.shown * p.k);
  const room = usePageRoom(o.box, o.on, o.whole ? 0 : 0.4, `${o.id}|${partKey}`, (r, now) => {
    // (nothing of it drawn yet: nothing to be better than)
    if (!m.at.size) return false;
    const a = layOut(r, held.current.keep, true);
    const b = layOut(now, null, true);
    return shows(b) > shows(a) || b.scale > a.scale * 1.08;
  });
  // The take frame is up (a take, and in the piece coach the ready screen, Pause and the review too): its lines stay as they
  // are drawn — other music, another part of the piece, another width or a room read afresh sets them again, nothing else does.
  const key = room?.taking ? `${o.id}|${partKey}|${Math.round(room.w)}|${room.win}` : '';
  if (held.current.key !== key) held.current = { key, keep: null };
  const now = (r: PageRoom | null = room): LookPlan | null => (o.on && r ? layOut(r, held.current.keep) : null);
  return {
    plan: now(),
    mid: room?.taking ? room.h : null,
    fit: () => m.fit,
    measured: (p, h, minBar, fit) => {
      if (fit) m.fit ??= fit;
      const at = drawnAs(p, o.fifths, o.barU, o.plain);
      const was = m.at.get(at);
      // (the tallest page of a review sets the size, so its pages keep one size)
      m.at.set(at, { h: Math.max(h, was?.h ?? 0), min: Math.max(minBar, was?.min ?? 0) });
      // (the room as last read, not as this render had it: a score drawn in the moment the take frame came up was set for the page
      // before it, and stayed so; 2026-12-24)
      return now(room && (roomNow(o.box.current) ?? room));
    },
    settled: (p) => {
      if (held.current.key && !held.current.keep) held.current.keep = { k: p.k, bar: p.bar ?? o.barU };
      setTick((x) => x + 1);
    },
  };
}

/** What the drawings of a piece of music measured: by how each was drawn (drawnAs), a system's height (its own ledger lines,
 *  marks and finger numbers) and the room its fullest bar needs. A measure never says which drawing is chosen. */
export interface Measures { at: Map<string, { h: number; min: number }>; fit?: TightFit }
const MEASURES = new Map<string, Measures>();
const measuresOf = (id: string): Measures => {
  const m = MEASURES.get(id) ?? { at: new Map() };
  MEASURES.delete(id);
  MEASURES.set(id, m);
  if (MEASURES.size > 80) MEASURES.delete(MEASURES.keys().next().value as string);
  return m;
};
/** Drawing units a bar, clef and signs shared out over the line; whether the finger numbers are drawn small. */
const unitsOf = (p: LookPlan, fifths: number, barU: number) => Math.round(takeHeadUnits(fifths) / p.k + (p.bar ?? barU));
const smallOf = (p: LookPlan | null) => !!p && p.scale * LABEL_WIDE_U.big >= 20;
/** A drawing by what makes it: two plans with the same word are the same drawing. */
export const drawnAs = (p: LookPlan, fifths: number, barU: number, /** No finger number or label in it: their size makes no other drawing (a long piece was drawn again for it, 2026-12-24). */ plain = false) =>
  `${p.k}|${p.pad ?? 0}|${unitsOf(p, fifths, barU)}|${!plain && smallOf(p) ? 1 : 0}`;
/** The drawing has come to rest this long after its last change (ms). */
const LOOK_AFTER = 500;
/** Lines are hidden while the page leaves a whole one more its room (px; the row that says which lines are in view, and a take's
 *  own small rows, are allowed for). */
export const hidesMusic = (o: { total: number; line: number; box: number; room: number }): boolean => o.line > 0 && Math.round((o.box + 8) / o.line - 0.3) < o.total && o.room - o.box >= o.line + 2 * PAGE_ROW;
/** The measure of the drawings nearest to one of `k` bars a line: the tallest of as many bars, else of any. */
const nearest = (m: Measures, k: number): { h: number; min: number } | undefined => {
  const of = (xs: { h: number; min: number }[]) => (xs.length ? { h: Math.max(...xs.map((x) => x.h)), min: Math.min(...xs.map((x) => x.min)) } : undefined);
  return of([...m.at].filter(([at]) => at.startsWith(`${k}|`)).map(([, x]) => x)) ?? of([...m.at.values()]);
};
/** Drawings of one layout search, at most (each pass is measured before anything is painted). */
const PASSES = 5;
/**
 * The layout that follows from the music as drawn: a layout, its measure, the layout that follows, … until it stays. It starts
 * from the same guess every time and takes each measure from `m`; the first one that is not there yet is the drawing to make
 * next. So the end is the same whatever was drawn before it. `near`: what the end will be, before that drawing is made — a line
 * of as many bars drawn a little wider or narrower stands for it (coordinator 2026-12-23: a guess in its place promised four
 * lines where two fit, and the music moved five pixels for nothing).
 */
export function searchPlan(o: { m: Measures; near?: boolean; barU: number; fifths: number; writing?: boolean; plain?: boolean }, keep: { k: number; bar: number } | null, lay: (sysU: (k: number) => number, barU: number, keep: { k: number; bar: number } | null) => LookPlan): LookPlan {
  const u = new Map<number, number>();
  let last = 120;
  let bar = o.barU;
  let kept = keep;
  const next = () => lay((k) => u.get(k) ?? last, bar, kept);
  let p = next();
  for (let pass = 1; ; pass++) {
    const got = o.m.at.get(drawnAs(p, o.fifths, o.barU, o.plain)) ?? (o.near ? nearest(o.m, p.k) : undefined);
    if (!got) return p;
    const need = o.writing ? 0 : takeBarNeeds(got.min);
    bar = Math.max(bar, need);
    // (drawn too narrow: this height is of a crowded drawing — set again with the room the music needs)
    if (need > (p.bar ?? o.barU) + 1) kept = null;
    else if (got.h > (u.get(p.k) ?? 0) + 1) (u.set(p.k, got.h), (last = got.h));
    const q = next();
    if (pass >= PASSES || drawnAs(q, o.fifths, o.barU, o.plain) === drawnAs(p, o.fifths, o.barU, o.plain)) return q;
    p = q;
  }
}

/** The same piece handed over again as a new object (a session's next take, a host that builds it at every beat) is the same
 *  piece: nothing is drawn again. */
function useSamePiece(p: Piece): { piece: Piece; sig: string } {
  const was = useRef<{ given: Piece; piece: Piece; sig: string } | null>(null);
  const w = was.current;
  if (w && (w.given === p || w.piece === p)) return w;
  const sig = JSON.stringify([p.notes, p.bars, p.fifths, p.chords, p.ornaments, p.sharps, p.pedal, p.layout]);
  const next = w && w.sig === sig ? { ...w, given: p } : { given: p, piece: p, sig };
  was.current = next;
  return next;
}

/** The chart layout: cursorBeat → the strip and its underline (by the bars' real lengths), rangeFrom/To → the loop,
 *  activeBar → sel, marks (or barMarks) → the corner tabs, width → the page (8 bars / 16 bars), the legend under it. */
function ChartScore({ piece, from = 0, to, cursorBeat, cursorSource, activeBar, rangeFrom, rangeTo, marks, barMarks, onBar, lang = 'en', cells: given, okLabel, attrs, pageBars, ext = false }: ScoreViewProps) {
  const wide = useWide(900);
  const last = Math.min(piece.bars.length - 1, to ?? piece.bars.length - 1);
  const meter = piece.chart?.meter ?? piece.bars[0]?.sig[0] ?? 4;
  // the one clock's beat (a render per 1/16 beat at most: the underline's step), none while idle
  const srcBeat = useClockBeat(cursorSource);
  const q = cursorSource ? srcBeat : cursorBeat ?? null;
  // real onsets (§1.3): the bar holding the beat, and how far into its own length
  let beat = -1;
  if (q !== null && q >= 0 && piece.bars[from]) {
    const abs = piece.bars[from].start + q;
    for (let i = from; i <= last; i++) {
      const b = piece.bars[i];
      if (abs >= b.start - 1e-6 && abs < b.start + b.beats - 1e-6) {
        beat = (i - from + (abs - b.start) / b.beats) * meter;
        break;
      }
    }
  }
  const cells = useMemo(() => {
    const all = given ?? chartCells(piece);
    const named = ext
      ? all.map((c, bar) => {
          const b = piece.bars[bar];
          const cs = (piece.chords ?? []).filter((x) => x.bar === bar);
          if (!b || !cs.length) return c;
          const nextOf = (k: number) => (piece.chords ?? []).find((x) => x.bar > bar || (x.bar === bar && x.at > cs[k].at))?.sym;
          const ps = (k: number) => piece.notes.filter((n) => n.start >= b.start + cs[k].at - 1e-6 && n.start < b.start + cs[k].at + cs[k].dur - 1e-6).map((n) => n.midi);
          return { ...c, chord: cs.map((x, k) => chordLabel(x.sym, null, { pitches: ps(k), next: nextOf(k) })).join(' ') };
        })
      : all;
    const base = named.slice(from, last + 1);
    const tabs = new Map<number, 'ok' | 'bad'>();
    if (marks)
      for (const [n, m] of marks) {
        const bar = piece.notes[n]?.bar;
        if (bar === undefined || !m) continue;
        tabs.set(bar, m === 'ok' && tabs.get(bar) !== 'bad' ? 'ok' : 'bad');
      }
    for (const [b, k] of Object.entries(barMarks ?? {})) tabs.set(Number(b), k);
    return base.map((c, i) => {
      const k = tabs.get(from + i);
      return k ? { ...c, tab: { kind: k, rules: [] } } : c;
    });
  }, [piece, from, last, marks, barMarks, given, ext]);
  // the page (8 bars on a phone, 16 on a desk): the one holding the cursor, else the loop, else the chosen bar
  const per = pageBars === 'all' ? Math.max(4, Math.ceil(cells.length / 4) * 4) : wide ? 16 : 8;
  const curBar = beat >= 0 ? from + Math.floor(beat / meter + 1e-6) : rangeFrom ?? activeBar ?? from;
  const p0 = Math.floor(Math.max(0, curBar - from) / per) * per;
  const page = cells.slice(p0, p0 + per);
  const loop: [number, number] | null = rangeFrom !== undefined && rangeTo !== undefined && rangeTo >= rangeFrom ? [rangeFrom - from - p0, rangeTo - from - p0] : null;
  return (
    <div className="score-chart" data-score-layout="chart" data-page={from + p0}>
      <ChordChart cells={page} meter={meter} beat={beat >= 0 ? beat - p0 * meter : -1} first={from + p0} lang={lang} loop={loop} sel={activeBar !== null && activeBar !== undefined ? activeBar - from - p0 : null} onBar={onBar ? (i) => onBar(from + p0 + i) : undefined} maxRows={Math.ceil(per / 4)} nums wide={wide} fill={!!cursorSource && pageBars !== 'all'} attrs={attrs} />
      <ChartLegend cells={page} loop={loop && loop[1] >= 0 && loop[0] < page.length ? loop : null} lang={lang} okLabel={okLabel} />
    </div>
  );
}

function StaffScore({
  piece: pieceIn,
  from = 0,
  to,
  cursorBeat,
  activeBar,
  rangeFrom,
  rangeTo,
  marks: marksProp,
  onBar,
  barsPerLine,
  focusKey,
  scrollKey,
  toolsAlways,
  toolsExtra,
  octaveClef = false,
  live: liveProp,
  cursorSource,
  played: playedProp,
  sung,
  hideNotes = false,
  units: unitsProp,
  fitNext = false,
  pageOf,
  part,
  writing = false,
  running = false,
  onPlan,
  repeats,
  lang = 'en',
  onStatus,
  legendTitled = false,
  legendExtra,
  greyHand,
  timeSig = true,
  grand = false,
  look,
  fill = false,
  clef: staffClef,
  labels: labelsProp,
  labelsOff = false,
  perc,
  cue = false,
  chordRow = false,
  overlay,
  noRest,
  land,
  beatGrid = false,
  devs,
  liveDevs,
  win = 40,
  prior,
  touch,
  extras,
  lit,
  chordDots,
  fadeAhead = false,
}: {
  /** ms off the click per note (− early, + late) after a take: the timing tick beside an early / late head, and the faint
   *  short one beside a right note between half the window and the window (the drill take's ticks, markLayer drawTicks). */
  devs?: ReadonlyMap<number, number | null>;
  /** The same while the take runs, beside the live marks. */
  liveDevs?: ReadonlyMap<number, number | null>;
  /** The timing window (ms) the ticks are measured against. */
  win?: number;
  /** The last take of this item: its early / late ticks, faded, under this take's (by Piece.notes index). */
  prior?: { marks: ReadonlyMap<number, NoteMark>; devs: ReadonlyMap<number, number | null>; win: number } | null;
  /** MEASUREMENT-AUDIT: the take's touch marks, by Piece.notes index (small ink shapes beside the head: markLayer drawTouch). */
  touch?: ReadonlyMap<number, TouchMark>;
  /** Notes played that are not in the score: where (quarter beats from the piece's start) — a small ✕ over the staff, over
   *  the bass staff of a grand staff when `low` (under middle C). Its legend is the take's marks legend. */
  extras?: readonly { q: number; low?: boolean }[];
  /** SPEC-PLAYBACK-VISUAL §2.2: a preview playing — the notes sounding now (Piece.notes indexes), lit in their hand's tone. */
  lit?: ReadonlySet<number>;
  /** Note-role dots of each bar's chord (a rule-card take while it runs), by bar index: beside the bar's first symbol. */
  chordDots?: ReadonlyMap<number, readonly NoteRole[]>;
  /** While the take runs (cursorSource), the systems already played are drawn faded; the one being played and every line still
   *  to come stay in full ink (owner 2026-12-22: a faded line ahead read as "not to be played", and the eye reads ahead). */
  fadeAhead?: boolean;
  /** The count-in is running: the first head of the range pulses (the drill take's cue, SPEC-PLAYBACK-VISUAL). */
  cue?: boolean;
  /** Write the piece's chord symbols over the top staff (a lead sheet read from the staff). */
  chordRow?: boolean;
  /**
   * The improvisation transcript (docs/mockups/improv-transcript.html): drawing over the staff — chord symbols, rings,
   * approach arcs, a voicing's tick — placed on the drawn heads and bars. SVG in the drawing's own units, over the notes.
   */
  overlay?: (o: ScoreOverlayCtx) => import('react').ReactNode;
  /** Landing marks (owner 2026-12-24, engine/landing.ts): the notes asked for at a beat, marked on the staff before they are played
   *  and coloured after the take — any exercise gives them as data, this renderer draws them (LandingPatches). */
  land?: LandLayer | null;
  /** A lead sheet written as it is played: each beat of a bar has its place from the first drawing on, whatever is written in the bar
   *  later (a mark or a chord's name never moves), and each chord's name stands over its own beat. */
  beatGrid?: boolean;
  /** Bars (by index) whose rests are not drawn: the host's overlay writes there (improvised bars: slashes). */
  noRest?: ReadonlySet<number>;
  /** A one-line percussion staff (PercLook): a rhythm lesson's line. */
  perc?: PercLook;
  /** A label under a note's head, by Piece.notes index (a lesson's lookup names, a phrase's degrees): help, never graded. */
  /** The labels are not shown now (a take's result: its marks take their place). A wide screen keeps their room, so the staff
   *  stands as it did in the take. */
  labelsOff?: boolean;
  labels?: ReadonlyMap<number, string>;
  /** The upper staff's clef where the line is not in the treble clef (a lesson's line in the bass, alto or tenor clef). */
  clef?: Clef2;
  /** A line with no time signature (a lesson's shown notes, a chord): drawn here (one staff renderer). */
  timeSig?: boolean;
  /** Always both staves (a grand-staff chord whose left hand may be silent: its staff shows a whole rest). */
  grand?: boolean;
  /** 'card': a short line inside a question card — no scroll box, no height cap of its own (the screen sizes it). */
  look?: 'card';
  /** A card that is a take's score: on a wide screen it is drawn as large as its room (up to TAKE_CAP_GAP). */
  fill?: boolean;
  /** Owner 2026-12-19 (every one-hand step shows its other hand greyed): the hand a one-hand passage does NOT ask — its notes are drawn grey (marks over them keep their colours). */
  greyHand?: 'R' | 'L';
  piece: Piece;
  /** Bars shown (default all). */
  from?: number;
  to?: number;
  /** Cursor position in quarter beats from the start of bar `from` (null = no cursor). */
  cursorBeat?: number | null;
  /** The bar to highlight (piece bar index). */
  activeBar?: number | null;
  /** A practiced range to tint. */
  rangeFrom?: number;
  rangeTo?: number;
  /** Colour per Piece.notes index after a take. */
  marks?: Map<number, NoteMark>;
  onBar?: (bar: number) => void;
  barsPerLine?: number;
  /** FIXES 2026-12-02 item 4: a new value (a new take, a restart) scrolls the score to the start of `rangeFrom`. */
  focusKey?: string | number;
  /** A new value scrolls the score to the start of `rangeFrom` and nothing else (the marks stay): at a take's end the next passage
   *  comes into view while Toni speaks (owner 2026-12-18: the score waited for the count-in). */
  scrollKey?: string | number;
  /** The treble clef with an 8 below (guitar: written an octave above the sound; piece/instrument.ts). */
  octaveClef?: boolean;
  /**
   * Owner 2026-12-03 ("green on the notes it passed"): marks while the take runs, by Piece.notes index. Painted on the
   * drawn notes in place (no redraw), so a mark per played note costs nothing.
   */
  live?: Map<number, NoteMark>;
  /**
   * Owner 2026-12-03 ("the cursor jumps, sometimes against the tempo"): the running take's beat (as cursorBeat), read
   * every frame — the cursor glides from note to note with no React render; null = use cursorBeat.
   */
  cursorSource?: () => number | null;
  /**
   * Owner 2026-12-03 ("show the note I played, like Piano Marvel"): where a written note was wrong, the notes played
   * instead (MIDI, in the drawing's pitch) — drawn beside it on the staff, with its accidental and ledger lines.
   */
  played?: Map<number, number[]>;
  /** SPEC-SUNG-TIME §4.6: the sung line and each note's window bar, under the heads. */
  sung?: SungOverlay;
  /** Ear and memory items while singing: an empty staff (the notes are drawn but hidden, so nothing moves on reveal). */
  hideNotes?: boolean;
  /** Drawing units a bar (default 300): fewer = a bigger staff on the same width. */
  units?: number;
  /** Owner 2026-12-04 (the piece coach): keep the system being played and the whole next one in view (narrower drawing). */
  fitNext?: boolean | /** A wide screen only: every line of the page in view (a lead sheet that turns its own pages). */ 'whole';
  /** A sheet written as it is played (an improvisation): one sheet for the whole take — its lines and its size are set once. */
  writing?: boolean;
  /** The take plays on a page that has no take frame (play along with the band): every line of a 'whole' page stays in view. */
  running?: boolean;
  /** A piece: the bars being played now (its own bar indexes) — a wide screen keeps all of them in view where it can. */
  part?: { from: number; to: number };
  /** Bars of the whole item when `from`..`to` is one page of it (a review): every page keeps the whole item's size. */
  pageOf?: number;
  /** A wide screen's systems (takeLayout), told whenever they change (null: this screen has none) — the host pages by them. */
  onPlan?: (p: LookPlan | null) => void;
  /** Owner 2026-12-05: repeats in the played-out score: bar numbers, the jump marker a bar early, the pass label;
   *  'signs' also draws the written repeat barlines and volta numbers (levels 3+). Absent = none (other screens). */
  repeats?: RepeatStyle;
  lang?: 'en' | 'he';
  /** SPEC-LEVELS-BY-COMBINATION §6.4 (a piece variant's take): the marks' legend open under the staff with its title (as a
   *  variation take's, PerfLegend `titled`), and the marks the variant adds that are not engraved marks (the swing sign). */
  legendTitled?: boolean;
  /** The piece coach (owner 2026-12-18: Listen and Clear were missing from the take frame): the tools row under the score is always
   *  there — Clear (dimmed while nothing is marked) and `toolsExtra` before it — instead of only while marks are on the staff. */
  toolsAlways?: boolean;
  toolsExtra?: import('react').ReactNode;
  legendExtra?: readonly { k: string; icon: import('react').ReactNode; label: string }[];
  /**
   * SPEC-EAR-SUNG-CHORD §3.2.3: told once the drawing is on screen ('drawn') or cannot be ('failed': VexFlow did not
   * load, or drawing threw). Never from an unmounted view (`cancelled`).
   */
  onStatus?: (s: 'drawn' | 'failed') => void;
}) {
  // owner 2026-12-18: the marks can be cleared from the staff (the small button, or Pause anywhere: clearMarksNow). What was
  // on it stays hidden; the next marks show. A new passage / take (focusKey), no marks at all, or a mark set that restarts
  // smaller (the next wait pass) forgets what was cleared.
  const [cleared, setCleared] = useState<ClearedMarks | null>(null);
  const marks = visibleMarks(marksProp, cleared);
  const live = visibleMarks(liveProp, cleared);
  const played = visiblePlayed(playedProp, cleared);
  const props = useRef({ marksProp, liveProp, playedProp });
  props.current = { marksProp, liveProp, playedProp };
  const clearHere = () => setCleared((c) => clearNow(c, { marks: props.current.marksProp, live: props.current.liveProp, played: props.current.playedProp }));
  useClearMarksSignal(clearHere);
  const sizeWas = useRef(0);
  const sizeNow = (marksProp?.size ?? 0) + (liveProp?.size ?? 0);
  useEffect(() => {
    if (sizeNow === 0 || sizeNow < sizeWas.current) setCleared(null);
    sizeWas.current = sizeNow;
  }, [sizeNow]);
  useEffect(() => setCleared(null), [focusKey]);
  const marksShown = (marks?.size ?? 0) + (live?.size ?? 0) + (played?.size ?? 0) > 0;
  // owner 2026-12-22: a take on a wide screen fills its room (useTakePlan), its high and low stretches written without
  // piles of ledger lines (8va, a clef change)
  const wideOn = useWide() && !!fitNext && !sung && look !== 'card';
  const labels = labelsOff && !wideOn ? undefined : labelsProp;
  const labelKey = labels ? [...labels.entries()].map(([k, v]) => `${k}:${v}`).join(',') : '';
  const { piece: pieceSame, sig: pieceSig } = useSamePiece(pieceIn);
  const piece = useMemo(() => (wideOn && !perc && !staffClef ? relieveLedgers(pieceSame) : pieceSame), [pieceSame, wideOn, !!perc, staffClef]);
  const layout = useMemo(() => layoutPiece(piece), [piece]);
  const last = Math.min(layout.length - 1, to ?? layout.length - 1);
  const bars = layout.slice(from, last + 1);
  const ref = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const barGuess = useMemo(() => takeBarUnits(Math.max(1, ...layout.map(barOnsets))), [layout]);
  const cardRoom = usePageRoom(wrap, useWide() && fill && look === 'card');
  // (a tablet or a phone: the same measured room, for the lines its box would hide)
  const follows = !wideOn && fitNext === true && !sung && look !== 'card';
  const pageLeft = usePageRoom(wrap, follows, 0, pieceSig);
  /** The pitch of the systems the box last snapped to (px). */
  const pitchRef = useRef(0);
  // (what was played never changes the drawing: played heads and rings are a layer over it. A sheet written as it is played is
  // one sheet from its first bar to its last: its form, with room kept for eighths)
  // (nor does another page of it: one page was set on one line and the next on two)
  const music = `${writing ? `w${piece.fifths}|${piece.bars.length}` : pieceSig}|${labelKey}|${grand}|${staffClef}|${perc}|${chordRow}|${octaveClef}`;
  const { plan, mid, fit: fitSoFar, measured, settled } = useTakePlan({ on: wideOn, writing, plain: !labels?.size, box: wrap, whole: fitNext === 'whole', running: fadeAhead || running, bars: pageOf ?? last - from + 1, ...(part ? { part: { from: part.from - from, to: part.to - from } } : {}), barU: writing ? Math.max(barGuess, takeBarUnits(8)) : barGuess, fifths: perc ? 0 : piece.fifths, id: music });
  const smallFig = !!labels?.size && smallOf(plan);
  const planKey = plan ? `${plan.k}|${plan.lines}|${plan.shown}` : '';
  // (told again when the drawing's own measure makes its staves too small to read, or large enough)
  // (in braces: what the host's function returns is no clean-up of ours. A host that returned `false` took the screen down)
  useEffect(() => {
    onPlan?.(plan);
  }, [planKey, !!plan && plan.scale * 10 < TAKE_FLOOR_GAP]); // eslint-disable-line react-hooks/exhaustive-deps
  // the geometry belongs to the piece it was measured on: a new piece with more bars must not read the old one's
  const [drawn, setDrawn] = useState<{ geo: ScoreGeometry; piece: Piece } | null>(null);
  const drawSig = useRef('');
  const drawnRef = useRef<typeof drawn>(null);
  const geo = drawn && drawn.piece === piece ? drawn.geo : null;
  const [failed, setFailed] = useState(false);
  // A phone (phoneSystem): reading ahead is the skill — one staff keeps two bars a system, a grand staff as many as keep
  // its heads at 9 px or more (one bar when its bars are busy; COURSE-FEEDBACK-UI follow-up).
  const auto = useMemo(() => (barsPerLine === undefined ? systemsFor(layout.slice(from, last + 1), grand) : null), [barsPerLine, layout, from, last, grand]);
  const pad = plan?.pad ?? 0;
  const perLine = plan?.k ?? barsPerLine ?? auto?.perLine ?? 4;
  const headFifths = perc ? 0 : piece.fifths;
  const units = plan ? unitsOf(plan, headFifths, barGuess) : (unitsProp ?? auto?.units);
  const noRestKey = noRest?.size ? [...noRest].join(',') : '';
  // (a mark on a written note shows its tick or its cross under the staff: the room is there from the first drawing)
  const landFoot = !!land?.marks.some((m) => m.head);
  const markKey = marks ? [...marks.entries()].map(([k, v]) => `${k}${v}`).join(',') : '';
  // owner 2026-12-12: the performance marks this score shows, for the "Marks" legend by it (not on a sung staff)
  const perfKinds = useMemo(() => (sung ? [] : piecePerfKinds(piece, from, last)), [piece, from, last, !!sung]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // (a wide screen: nothing is drawn before its room is known — a frame of the usual size was a flash at every mount)
    if (wideOn && !plan) return;
    let cancelled = false;
    void loadVF()
      .then((VF) => {
        const el = ref.current;
        if (cancelled || !el) return;
        const sigOf = (k: number, u: number | undefined, small: boolean, pad = 0) => `${from}|${last}|${k}|${pad}|${octaveClef}|${u ?? ''}|${repeats ?? ''}|${timeSig}|${grand}|${staffClef}|${look}|${labelKey}|${perc ? 1 : 0}|${chordRow ? 1 : 0}|${wideOn ? 1 : 0}|${small ? 1 : 0}|${noRestKey}|${beatGrid ? 1 : 0}|${landFoot ? 1 : 0}`;
        // (what stands on the screen is this very drawing: the layout search below already drew it)
        const stands = drawnRef.current;
        if (stands && stands.piece === piece && drawSig.current === sigOf(perLine, units, smallFig, pad) && el.firstChild) return;
        let p = plan;
        let k = perLine;
        let u = units;
        let geo: ScoreGeometry;
        let tried: { finish?: () => void; again?: () => ScoreGeometry } = {};
        // Owner 2026-12-22 (0.261.0: every new take flashed through four or five sizes): the layout follows from the music as
        // drawn — it is searched here, before anything is painted, and what is painted is its end.
        for (let pass = 1; ; pass++) {
          el.innerHTML = '';
          tried = {};
          geo = drawScore(VF, el, piece, bars, k, octaveClef, u, repeats ? from : null, { defer: tried, timeSig, grand, clef: staffClef, labels, perc, chordRow, ...(p?.pad ? { pad: p.pad } : {}), ...(noRest?.size ? { noRest } : {}), ...(wideOn ? { tight: (writing && fitSoFar()) || true, headroom: (overlay ? 12 : 0) + 10, labelU: smallOf(p) ? LABEL_WIDE_U.small : LABEL_WIDE_U.big, ...(writing ? { atLeast: WRITING } : landFoot ? { atLeast: LAND_FOOT } : {}) } : {}), ...(beatGrid ? { grid: true } : {}) });
          // a score whose bars could not hold their music at this many a line (drawScore had to draw it wider, so its notes came out
          // small): the fewest bars a line that hold it at the usual size — only where the caller leaves the bars a line to the screen
          if (!wideOn && barsPerLine === undefined && u === undefined && geo.widened && geo.widened > WIDEN_MAX && k > 1) {
            k -= 1;
            continue;
          }
          if (!wideOn || !p) break;
          const next = measured(p, geo.height / Math.max(1, Math.ceil((bars.length + (p.pad ?? 0)) / k)), geo.minBar ?? 0, writing ? geo.fit : undefined);
          if (!next) break;
          const same = drawnAs(next, headFifths, barGuess, !labels?.size) === drawnAs(p, headFifths, barGuess, !labels?.size);
          p = next;
          if (same || pass > PASSES) break;
          k = next.k;
          u = unitsOf(next, headFifths, barGuess);
        }
        if (tried.again) geo = tried.again();
        tried.finish?.();
        // a card's line: the box cropped to the drawn music as the line staff cropped it (staffBox: the plain box, grown to
        // hold a far ledger note), so the heads keep their size under the screen's height cap (no overlay reads this box)
        if (look === 'card') cropCard(el.querySelector('svg'), geo, grand);
        // a later run that draws clears the text fallback of an earlier failed one
        setFailed(false);
        const sig = sigOf(k, u, !!labels?.size && smallOf(p), p?.pad);
        drawSig.current = sig;
        const d = { geo, piece };
        drawnRef.current = d;
        // (a wide screen: the drawing, its width and its place in one frame)
        if (wideOn && p) {
          const at = p;
          flushSync(() => (settled(at), setDrawn(d)));
        } else setDrawn(d);
        onStatus?.('drawn');
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
          onStatus?.('failed');
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    // Owner 2026-12-04 ("in the no-tempo stage the cursor lags behind what I play"): the marks used to be drawn into the
    // score, so every note played in wait mode (a new 'ok' mark) redrew the whole piece with VexFlow — the main thread
    // busy for each key, the next keys and the cursor waiting behind it. The marks are painted on the drawn notes now.
  }, [piece, from, last, perLine, octaveClef, units, repeats, timeSig, grand, staffClef, look, labelKey, perc, chordRow, wideOn, smallFig, pad, noRestKey, beatGrid, landFoot, wideOn && !plan]);

  // Owner 2026-12-04: the system being played and the WHOLE next one fit the box (both staves of a grand staff) — the
  // drawing a little narrower (smaller) where the box is too low for two systems at full width. The follow scroll puts
  // the system being played at the top, so the next one is always read ahead; the finished line is what scrolls away.
  const [fitW, setFitW] = useState<number | null>(null);
  // coordinator 2026-12-22 (level test walk): a box that can't hold every system shows WHOLE systems only — never half a
  // staff at its foot — and says which lines are in view ("Lines 1–2 of 3"); scrolling moves a whole line
  const [page, setPage] = useState<{ first: number; n: number; total: number; pitch: number } | null>(null);
  useLayoutEffect(() => {
    const box = wrap.current;
    // a card's line under the screen's height cap (LineScore): the drawing narrows to the width the cap leaves, so it is
    // never letterboxed inside a wider box — the cursor and the missed / played heads are placed on the box's width
    if (box && geo && look === 'card' && cardRoom) {
      const vb = box.querySelector<SVGSVGElement>('.score-inner > div > svg')?.viewBox?.baseVal;
      if (vb && vb.width > 0 && vb.height > 0) setFitW(Math.floor(vb.width * Math.min(cardRoom.w / vb.width, cardRoom.h / vb.height, TAKE_CAP_GAP / 10)));
      return;
    }
    if (box && geo && look === 'card') {
      const fitCard = () => {
        const svg = box.querySelector<SVGSVGElement>('.score-inner > div > svg');
        const vb = svg?.viewBox?.baseVal;
        if (!svg || !vb || !(vb.width > 0 && vb.height > 0)) return;
        const cs = getComputedStyle(box);
        const availW = box.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
        const cap = parseFloat(getComputedStyle(svg).maxHeight);
        const w = Number.isFinite(cap) && availW > 0 && (availW * vb.height) / vb.width > cap + 0.5 ? Math.floor((cap * vb.width) / vb.height) : null;
        setFitW((x) => (x === w ? x : w));
      };
      fitCard();
      const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fitCard);
      ro?.observe(box);
      return () => ro?.disconnect();
    }
    // a wide screen: the plan's size, its whole lines in view, and which they are
    if (box && geo && plan) {
      const total = new Set(geo.bars.map((g) => g.sys)).size;
      // (a system's height as it stands: the drawing's own width is rounded, and on the last pages of a long piece that adds up)
      const P = (geo.height / total) * (plan.w / geo.width);
      const n = Math.min(total, plan.shown);
      const cs = getComputedStyle(box);
      setFitW((x) => (x === plan.w ? x : plan.w));
      // (nothing of the system under the last whole one: its bar number stands on its very top)
      box.style.maxHeight = `${Math.ceil(n * P + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)) + (n < total ? -8 : 1)}px`;
      box.style.minHeight = '0';
      // (the lines stand in the middle of the room the take was given — the settled one: a row that comes or goes under them
      // between two takes does not move them)
      const tall = n * P + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      box.style.marginBlock = mid === null ? '' : `${Math.max(0, Math.floor((mid - tall) / 2))}px auto`;
      const first = () => Math.min(total - n, Math.max(0, Math.round(box.scrollTop / P)));
      setPage(n < total ? { first: first(), n, total, pitch: P } : null);
      // coordinator 2026-12-22: whole systems only, wherever the scroll stops — a new size, a follow cut short by the take's
      // end, a hand's own scroll: the box settles on the nearest system's top
      let settle = 0;
      const to = (i: number) => {
        if (!scrollAnim.has(box) && Math.abs(box.scrollTop - i * P) > 1) box.scrollTop = i * P;
      };
      const snap = () => to(first());
      // (another size: the system that was on top stays on top — once now, once at the new drawing's height)
      const keep = pitchRef.current ? Math.min(total - n, Math.round(box.scrollTop / pitchRef.current)) : first();
      pitchRef.current = P;
      to(keep);
      // (unless the score went to its part meanwhile: then it settles on that system)
      const put = box.scrollTop;
      const raf = requestAnimationFrame(() => (Math.abs(box.scrollTop - put) < 2 ? to(keep) : snap()));
      const onScroll = () => {
        setPage((x) => (x && x.first !== first() ? { ...x, first: first() } : x));
        window.clearTimeout(settle);
        settle = window.setTimeout(snap, 140);
      };
      box.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        window.clearTimeout(settle);
        cancelAnimationFrame(raf);
        box.removeEventListener('scroll', onScroll);
        box.style.maxHeight = '';
        box.style.minHeight = '';
        box.style.marginBlock = '';
      };
    }
    // only where asked (the piece coach), never the sung staff (it sizes its own staff from SPACE_PX)
    if (!box || !geo || fitNext !== true || sung) return setFitW(null);
    const s0 = geo.bars.find((g) => g.sys === 0);
    const s1 = geo.bars.find((g) => g.sys === 1);
    const fit = () => {
      // (the whole-systems snap below is this box's own inline cap: measured without it, so it never ratchets down)
      box.style.maxHeight = '';
      let mh = parseFloat(getComputedStyle(box).maxHeight);
      // owner 2026-12-23: lines are hidden only for want of room. The style sheet's cap is a share of the screen; where it hides
      // lines and the page leaves more, the box takes what is there
      const all = (box.clientWidth * geo.height) / geo.width;
      const left = (pageLeft?.h ?? 0) - PAGE_ROW;
      if (s1 && Number.isFinite(mh) && all > mh && left > mh) {
        box.style.maxHeight = `${Math.floor(left)}px`;
        mh = parseFloat(getComputedStyle(box).maxHeight);
      }
      // (a box sized by its column — the piece take on a phone, flex with no max-height — is as high as it is drawn)
      const availH = Number.isFinite(mh) ? mh : box.clientHeight > 0 ? box.clientHeight : window.innerHeight * 0.46;
      // a phone keeps heads of 9 px or more (one bar a system); a wide box may go down to a 7 px staff gap
      // (and shrinks only when both systems then fit; otherwise it keeps its size and scrolls the finished line away)
      const phone = box.clientWidth < 600;
      // the drawing's room: the box less its padding (§6.7's 12 px inset before the first bar)
      const cs = getComputedStyle(box);
      const boxW = box.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      // coordinator 2026-12-22 (sight-reading probe): a box that asks for more lines (--fit-systems, with its legible floor
      // --fit-min-gap) draws as many whole lines as fit at that floor, down to the two every take keeps
      const nSysAll = new Set(geo.bars.map((g) => g.sys)).size;
      const wantSys = Math.min(nSysAll, Math.round(parseFloat(cs.getPropertyValue('--fit-systems'))) || 2);
      const gapFloor = parseFloat(cs.getPropertyValue('--fit-min-gap')) || 0;
      let w: number | null = null;
      if (s0 && s1) {
        // (k whole systems: k − 1 pitches and one system's own height; drawn no smaller than the floor's staff gap)
        let fitK = 0;
        for (let k = wantSys; k >= 2 && !fitK && gapFloor > 0; k--) {
          const sc = (availH - 8) / ((k - 1) * (s1.y0 - s0.y0) + (s1.y1 - s1.y0) + 20);
          if (sc * geo.width >= (gapFloor / 10) * geo.width) {
            fitK = k;
            w = sc * geo.width >= boxW - 1 ? null : Math.round(sc * geo.width);
          }
        }
        if (!fitK) w = scoreFitWidth({ boxW, availH, widthU: geo.width, pitchU: s1.y0 - s0.y0, sysU: s1.y1 - s1.y0, systems: 2, minGapPx: phone ? 9 : 7, whole: phone });
      }
      // one system only (a two-bar item hands together on a wide screen): drawn no taller than the box, so it never
      // scrolls (coordinator 2026-12-21: a scrollbar on a 2-bar two-hand box at 1280) — only a box with a height of its own
      // (a max-height): a box as tall as its drawing would shrink the drawing, then itself, round and round
      if (!s1 && Number.isFinite(mh)) {
        const vb1 = box.querySelector('svg')?.viewBox?.baseVal;
        const room = availH - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0) - 2;
        if (vb1 && vb1.width > 0 && vb1.height > 0 && room > 0 && (boxW * vb1.height) / vb1.width > room) w = Math.floor((room * vb1.width) / vb1.height);
      }
      setFitW((x) => (x === w ? x : w));
      // staff part 4 (coordinator 2026-12-21: a take fits one screen): the box's least height, one whole system as drawn
      // (a system's pitch, or the whole drawing when there is one) — a screen-tall column shrinks the box down to it
      // (studio-screens.css, the drill run), never below
      const svg = box.querySelector('svg');
      const vb = svg?.viewBox?.baseVal;
      if (svg && vb && vb.height > 0) {
        const k = svg.getBoundingClientRect().height / vb.height;
        // (several systems: the first system as drawn — its staves, heads, stems, beams, marks and words, down to the
        // lowest of them — not the whole pitch with the gap kept for the next system's ledger lines; the review pages a
        // system at a time, so the box needs no more)
        const pitch = s0 && s1 ? s1.y0 - s0.y0 + 12 : vb.height;
        let drawn = Math.min(vb.height, pitch) * k;
        // (on screen: the staves' tops, one or two a system; the first system is what lies above the gap between its
        // last staff and the next system's first — or all of a lone system — down to its lowest drawn mark: the drawing's
        // own room under it is empty, and the review on a phone clips it, studio-screens.css)
        const sr = svg.getBoundingClientRect();
        const staves = [...svg.querySelectorAll('.vf-stave')].map((s) => s.getBoundingClientRect());
        const tops = [...new Set(staves.map((r) => Math.round(r.top)))].sort((a, b) => a - b);
        const per = s0 && s0.y1 - s0.y0 > 150 ? 2 : 1;
        const last = staves.filter((r) => Math.round(r.top) === tops[per - 1]);
        if (last.length) {
          const cut = tops.length > per ? (last[0].bottom + tops[per]) / 2 : Infinity;
          let low = last[0].bottom;
          for (const g of svg.querySelectorAll('*')) {
            if (g.children.length) continue;
            const r = g.getBoundingClientRect();
            if (r.height > 0 && r.top + r.height / 2 < cut) low = Math.max(low, r.bottom);
          }
          drawn = Math.min(drawn, low - sr.top + 1);
        }
        const px = Math.ceil(drawn + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + 2);
        if (px > 0) box.style.setProperty('--sys-h', `${px}px`);
        // owner 2026-12-22 (level test): two systems as drawn — a take that holds this much always shows the next line
        // before it is reached (the follow scroll puts the cursor's system at the top)
        if (px > 0 && s0 && s1) box.style.setProperty('--sys2-h', `${Math.ceil(px + (s1.y0 - s0.y0) * k)}px`);
        // whole systems only: the box's room (as its own layout gives it) holds n whole systems; its height snaps to them
        const total = new Set(geo.bars.map((g) => g.sys)).size;
        const P = s0 && s1 ? (s1.y0 - s0.y0) * k : 0;
        const H = box.clientHeight;
        if (P > 0 && px > 0 && total > 1 && box.scrollHeight > H + 2 && px <= H) {
          const n = Math.max(1, Math.min(total, 1 + Math.floor((H - px) / P)));
          const hs = Math.ceil(px + (n - 1) * P);
          if (hs < H - 1) box.style.maxHeight = `${hs}px`;
          setPage((x) => (x && x.n === n && x.total === total && Math.abs(x.pitch - P) < 0.5 ? x : { first: Math.round(box.scrollTop / P), n, total, pitch: P }));
        } else setPage(null);
      }
    };
    fit();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    ro?.observe(box);
    // (the column it sits in: a brief folding or a chip leaving gives the box room it can't see while capped)
    const col = box.closest('.drill-run') ?? box.parentElement;
    if (col) ro?.observe(col);
    window.addEventListener('resize', fit);
    const onScroll = () => setPage((x) => (x ? { ...x, first: Math.min(x.total - x.n, Math.max(0, Math.round(box.scrollTop / x.pitch))) } : x));
    box.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', fit);
      box.removeEventListener('scroll', onScroll);
      box.style.maxHeight = '';
    };
  }, [geo, fitNext, !!sung, look, planKey, plan?.w, mid, cardRoom, pageLeft?.h]); // eslint-disable-line react-hooks/exhaustive-deps

  // Owner 2026-12-23 ("I do not want a user ever to meet this problem"): the last look, at what is really on the screen. Lines
  // hidden with the height of a whole one standing free: the room is read afresh and the music set again — once for a passage
  // and a window, never while it is played (then at its end) — and the error log is told, in sizes only.
  const looked = useRef('');
  useEffect(() => {
    const box = wrap.current;
    if (!box || !geo || !(plan || follows)) return;
    let timer = 0;
    const look = () => {
      if (document.documentElement.hasAttribute('data-take-live')) return;
      const total = new Set(geo.bars.map((g) => g.sys)).size;
      const line = ((box.querySelector('.score-inner > div > svg')?.getBoundingClientRect().height ?? 0) * 1.02) / total;
      const room = pageRoom(box);
      const at = `${music}|${part ? `${part.from}-${part.to}` : ''}|${innerWidth}x${innerHeight}`;
      if (!hidesMusic({ total, line, box: box.clientHeight, room }) || looked.current === at) return;
      looked.current = at;
      reportError(new Error(`score: room for one more line. lines ${Math.floor((box.clientHeight + 8) / line)}/${total}, line ${Math.round(line)}px, box ${Math.round(box.clientWidth)}x${box.clientHeight}, room ${Math.round(room)}, window ${innerWidth}x${innerHeight}@${Math.round(devicePixelRatio * 100)}%`));
      box.dispatchEvent(new Event(ROOM_AGAIN));
    };
    const soon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(look, LOOK_AFTER);
    };
    soon();
    box.addEventListener(ROOM_READ, soon);
    return () => {
      window.clearTimeout(timer);
      box.removeEventListener(ROOM_READ, soon);
    };
  }, [geo, planKey, plan?.w, mid, follows]); // eslint-disable-line react-hooks/exhaustive-deps

  // cursor position (percent of the drawn width / height)
  const cur = geo && cursorBeat !== null && cursorBeat !== undefined ? cursorPos(geo, bars, cursorBeat) : null;
  // keep what is still to be played in view (followTop: nothing moves while the rest of the part is in the box)
  const sysRef = useRef(-1);
  const partEnd = useRef(0);
  partEnd.current = Math.min(last, part?.to ?? rangeTo ?? last) - from;
  const follow = (c: { sys: number }) => {
    if (!wrap.current || !geo || c.sys === sysRef.current) return;
    sysRef.current = c.sys;
    const box = wrap.current;
    const inner = box.firstElementChild as HTMLElement | null;
    const y = followTop(geo, c.sys, partEnd.current, { top: box.scrollTop, h: box.clientHeight, pxPerUnit: (inner?.offsetHeight || box.scrollHeight) / geo.height });
    if (y !== null) scrollBox(box, Math.max(0, y - (plan ? 0 : 8)));
  };
  useEffect(() => {
    if (cur && !cursorSource) follow(cur);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  // the take's layer over the music, set every frame with the cursor: the systems already played faded (fadeAhead), and
  // the chord sounding now underlined in the "now" tone
  const takeSvg = useRef<SVGSVGElement>(null);
  const fadeRef = useRef(fadeAhead);
  fadeRef.current = fadeAhead;
  const takeLayer = (sys: number, b: number | null) => {
    const svg = takeSvg.current;
    if (!svg || !geo) return;
    const s = fadeRef.current ? sys : -1;
    if (svg.dataset.sys !== String(s)) {
      svg.dataset.sys = String(s);
      svg.querySelectorAll<SVGRectElement>('rect[data-fade-sys]').forEach((r) => r.setAttribute('display', s >= 0 && Number(r.dataset.fadeSys) < s ? 'inline' : 'none'));
    }
    const abs = b === null ? null : (piece.bars[from]?.start ?? 0) + b;
    const k = abs === null ? -1 : (geo.chords ?? []).findIndex((c) => abs >= c.q0 - 1e-6 && abs < c.q1 - 1e-6);
    const now = svg.querySelector<SVGRectElement>('rect[data-now-chord]');
    if (now && now.dataset.k !== String(k)) {
      now.dataset.k = String(k);
      const c = geo.chords?.[k];
      if (c) {
        now.setAttribute('x', String(c.x - 1));
        now.setAttribute('y', String(c.y + c.h - 1));
        now.setAttribute('width', String(c.w + 2));
        now.setAttribute('display', 'inline');
      } else now.setAttribute('display', 'none');
    }
  };
  // the take's own cursor: every frame, straight onto the element (a React render a frame was the old jumpiness)
  const curEl = useRef<HTMLSpanElement>(null);
  const srcRef = useRef(cursorSource);
  srcRef.current = cursorSource;
  const fallback = useRef(cur);
  fallback.current = cur;
  useEffect(() => {
    if (!geo) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = curEl.current;
      const src = srcRef.current;
      if (!el || !src) return;
      const b = src();
      const c = b === null ? fallback.current : cursorPos(geo, bars, b);
      takeLayer(b !== null && c ? c.sys : -1, b);
      if (!c) {
        if (el.style.display !== 'none') el.style.display = 'none';
        return;
      }
      // a glide inside a system; a new system is a jump (no sweep back across the page)
      const tr = b !== null || c.sys !== Number(el.dataset.sys) ? 'none' : '';
      if (el.style.transition !== tr) el.style.transition = tr;
      el.dataset.sys = String(c.sys);
      if (el.style.display) el.style.display = '';
      // written only when it moved (no style work on a frame where the cursor waits — wait mode, a held note)
      const pos = `${c.left}|${c.top}|${c.h}`;
      if (el.dataset.pos !== pos) {
        el.dataset.pos = pos;
        el.style.left = `${c.left}%`;
        el.style.top = `${c.top}%`;
        el.style.height = `${c.h}%`;
      }
      follow(c);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [geo, from, last]); // eslint-disable-line react-hooks/exhaustive-deps
  // the take's marks and the live marks: painted on the drawn notes (data-ni = their Piece.notes indexes) — no redraw
  const liveKey = live ? [...live.entries()].map(([k, v]) => `${k}${v}`).join(',') : '';
  const litKey = lit ? [...lit].join(',') : '';
  useEffect(() => {
    const el = ref.current;
    if (!el || !geo) return;
    // a chord's heads are painted one by one (data-hi: the head's own notes); a one-head note as a whole (data-ni)
    const paint = (n: SVGElement, attr: string, m: Map<number, NoteMark> | undefined) => {
      const own = n.dataset.hi ?? (n.dataset.niHeads ? '' : (n.dataset.ni ?? ''));
      const mk = paintMark(own.split(' ').filter(Boolean).map(Number), m);
      if (mk) {
        if (n.getAttribute(attr) !== mk) n.setAttribute(attr, mk);
      } else if (n.hasAttribute(attr)) n.removeAttribute(attr);
    };
    // owner 2026-12-23: all of the other hand is pale (its heads, stems, beams, brackets and rests), so the hand to play is plain
    const idx = (x: string | undefined) => (x ?? '').split(' ').filter(Boolean).map(Number);
    const paleIf = (n: SVGElement, on: boolean) => {
      if (on) {
        if (n.dataset.along !== '1') n.dataset.along = '1';
      } else if (n.dataset.along) delete n.dataset.along;
    };
    const pale = (n: SVGElement, of: number[]) => paleIf(n, !!greyHand && of.length > 0 && of.every((i) => piece.notes[i]?.hand === greyHand));
    el.querySelectorAll<SVGElement>('[data-joins]').forEach((n) => pale(n, idx(n.dataset.joins)));
    el.querySelectorAll<SVGElement>('[data-rest-staff]').forEach((n) => paleIf(n, !!greyHand && n.dataset.restStaff === greyHand));
    el.querySelectorAll<SVGElement>('[data-ni], [data-hi]').forEach((n) => {
      paint(n, 'data-mark', marks);
      paint(n, 'data-live', live);
      // the other hand of a one-hand passage: grey (every head of the element belongs to that hand)
      const own = (n.dataset.hi ?? (n.dataset.niHeads ? '' : (n.dataset.ni ?? ''))).split(' ').filter(Boolean).map(Number);
      pale(n, idx(n.dataset.hi ?? n.dataset.ni));
      // a preview playing: the heads sounding now, in their hand's tone
      const on = lit ? own.find((i) => lit.has(i)) : undefined;
      const hand = on !== undefined ? (piece.notes[on]?.hand === 'L' ? 'L' : 'R') : null;
      if (hand) {
        if (n.dataset.lit !== hand) n.dataset.lit = hand;
      } else if (n.dataset.lit) delete n.dataset.lit;
    });
  }, [markKey, liveKey, geo, greyHand, litKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // the timing ticks (review, live, the last take's faded), the touch marks and the extra notes' ✕: drawn over the
  // engraved music in their own layer (markLayer, as the tab draws them), placed on the drawn heads — no redraw
  const tickSvg = useRef<SVGSVGElement>(null);
  const mapKey = (m?: ReadonlyMap<number, unknown> | null) => (m ? [...m.entries()].map(([k, v]) => `${k}:${String(v)}`).join(',') : '');
  // (only a take's staff has the layer: a staff that never marks a take keeps its one SVG)
  const tickLayer = !!(devs || liveDevs || prior || touch || extras);
  const tickKey = `${mapKey(devs)}|${mapKey(liveDevs)}|${win}|${prior ? `${mapKey(prior.marks)}/${mapKey(prior.devs)}/${prior.win}` : ''}|${mapKey(touch)}|${(extras ?? []).map((e) => `${e.q.toFixed(3)}${e.low ? 'l' : ''}`).join(',')}`;
  useEffect(() => {
    const svg = tickSvg.current;
    if (!svg || !geo) return;
    const spots = (m: ReadonlyMap<number, NoteMark> | undefined, d: ReadonlyMap<number, number | null> | undefined, w: number): TickSpot[] =>
      [...(m ?? [])].flatMap(([i, mk]) => {
        const h = mk && d ? headCentre(geo, piece, i) : null;
        return h && mk ? [{ mark: mk, x: h.x, y: h.y, hw: h.sp * 0.58, dev: d!.get(i) ?? null, win: w }] : [];
      });
    drawTicks(svg, spots(marks, devs, win), 'mk-ticks');
    drawTicks(svg, spots(live, liveDevs, win), 'mk-live-ticks');
    drawTicks(svg, prior && !live?.size ? spots(new Map(prior.marks), prior.devs, prior.win) : [], 'mk-prior');
    drawTouch(
      svg,
      [...(touch ?? [])].flatMap(([i, mark]) => {
        const h = marks?.size ? headCentre(geo, piece, i) : null;
        return h ? [{ x: h.x, y: h.y, hw: h.sp * 0.58, mark }] : [];
      }),
    );
    // an extra note: its ✕ on a row over its staff (a staff's top line is 40 units under its system's top)
    const t0 = piece.bars[from]?.start ?? 0;
    const pts = (extras ?? []).flatMap((e) => {
      const c = cursorPos(geo, bars, e.q - t0);
      const g = c ? geo.bars.find((b) => b.sys === c.sys) : undefined;
      const grandSys = geo.topLine !== undefined ? geo.staffGap !== undefined : !!g && g.y1 - g.y0 > 150;
      return c && g ? [{ x: (c.left / 100) * geo.width, y: g.y0 + (geo.topLine ?? 40) - 7 + (e.low && grandSys ? (geo.staffGap ?? 100) : 0) }] : [];
    });
    // (the row moves up over any beam, stem, head or word drawn there: the ✕ never touches the ink — coordinator 2026-12-21)
    const ink = pts.length
      ? [...svg.querySelectorAll('.vf-stem, .vf-beam, .vf-notehead, .vf-flag, .vf-annotation, .vf-tuplet')].flatMap((e) => {
          try {
            const b = (e as SVGGraphicsElement).getBBox();
            return b.width > 0 || b.height > 0 ? [b] : [];
          } catch {
            return [];
          }
        })
      : [];
    const top = svg.viewBox?.baseVal?.y ?? 0;
    for (const p of pts)
      for (let k = 0; k < 8; k++) {
        const hit = ink.find((b) => b.x < p.x + 6 && p.x - 6 < b.x + b.width && b.y < p.y + 6 && p.y - 6 < b.y + b.height);
        if (!hit || hit.y - 7 < top + 4) break;
        p.y = hit.y - 7;
      }
    drawExtras(svg, pts.map((p) => p.x), pts.map((p) => p.y));
  }, [geo, tickKey, markKey, liveKey, tickLayer]); // eslint-disable-line react-hooks/exhaustive-deps
  // the count-in cue: the heads of the range's first onset (the asked hand's) pulse while the count-in runs
  useEffect(() => {
    const el = ref.current;
    if (!el || !geo) return;
    const due = piece.notes.filter((n) => n.bar >= from && n.bar <= last && n.hand !== greyHand);
    const first = cue && due.length ? Math.min(...due.map((n) => n.start)) : null;
    el.querySelectorAll<SVGElement>('[data-ni], [data-hi]').forEach((n) => {
      const own = (n.dataset.hi ?? (n.dataset.niHeads ? '' : (n.dataset.ni ?? ''))).split(' ').filter(Boolean).map(Number);
      const on = first !== null && own.some((i) => piece.notes[i]?.hand !== greyHand && Math.abs((piece.notes[i]?.start ?? -1) - first) < 1e-6);
      if (on) n.setAttribute('data-cue', '1');
      else n.removeAttribute('data-cue');
    });
  }, [cue, geo, greyHand]); // eslint-disable-line react-hooks/exhaustive-deps
  // a new take or a restart: back to the start of the practiced range (owner: on restart the score stayed at the end)
  // 2026-12-11 screenshot review ("bars 9–10" in the header, bars 1–2 on the score): at once, before the frame is painted
  // — a smooth glide started at the top of the piece and showed its first bars under a header naming others (on opening,
  // and on every new passage further on); the cursor's follow below still glides
  useLayoutEffect(() => {
    const box = wrap.current;
    if (!box || !geo) return;
    sysRef.current = -1;
    const i = Math.max(0, (rangeFrom ?? from) - from);
    const g = geo.bars[i];
    if (!g) return;
    const inner = box.firstElementChild as HTMLElement | null;
    const y = (sysScrollTop(geo, g.sys, g.y0) / geo.height) * (inner?.offsetHeight || box.scrollHeight);
    scrollBox(box, Math.max(0, y - (plan ? 0 : 8)), true);
    // review 2 N2: again once the score narrows to fit (the y above was taken on the full-width height)
  }, [focusKey, scrollKey, rangeFrom, geo, fitW]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
    <div className={`score-view${hideNotes ? ' hide-notes' : ''}${sung ? ' sung' : ''}${look === 'card' ? ` score-card${grand ? ' grand' : ''}` : ''}`} ref={wrap} data-score="1" data-labels-off={labelsOff && labels ? '1' : undefined} data-mid={plan ? '1' : undefined} data-part={part && plan ? `${part.from}-${part.to}` : undefined} data-hide-notes={hideNotes ? '1' : undefined} data-perc={perc ? '1' : undefined} data-fill={cardRoom ? '1' : undefined}>
      <div className="score-inner" style={fitW ? { width: fitW, marginInline: 'auto' } : undefined} data-score-fit={fitW ?? undefined}>
        {geo && sung && <SungLayer geo={geo} bars={bars} piece={piece} sung={sung} marks={marks} />}
        <div ref={ref} />
        {geo &&
          (onBar || look !== 'card') &&
          bars.map((b, i) => {
            const g = geo.bars[i];
            if (!g) return null; // a longer range, not drawn yet
            const pi = from + i;
            const inRange = rangeFrom !== undefined && rangeTo !== undefined && pi >= rangeFrom && pi <= rangeTo;
            return (
              <button
                key={pi}
                className={`score-bar ${activeBar === pi ? 'now' : ''} ${inRange ? 'range' : ''}`}
                style={{ left: `${g.x0 * 100}%`, width: `${(g.x1 - g.x0) * 100}%`, top: `${(g.y0 / geo.height) * 100}%`, height: `${((g.y1 - g.y0) / geo.height) * 100}%` }}
                onClick={() => onBar?.(pi)}
                aria-label={`bar ${b.number}`}
                data-score-bar={pi}
                tabIndex={onBar ? 0 : -1}
              />
            );
          })}
        {geo && repeats && <RepeatMarks geo={geo} piece={piece} from={from} count={bars.length} perLine={perLine} pad={pad} activeBar={activeBar ?? null} style={repeats} lang={lang} />}
        {geo && <PlayedHeads geo={geo} played={played} marks={live ?? marks} piece={piece} />}
        {geo && tickLayer && <svg ref={tickSvg} className="score-marks" viewBox={`0 0 ${geo.width} ${geo.height}`} preserveAspectRatio="none" aria-hidden="true" data-score-marks="1" />}
        {geo && (fadeAhead || geo.chords?.length) ? (
          <svg ref={takeSvg} className="score-take" viewBox={`0 0 ${geo.width} ${geo.height}`} preserveAspectRatio="none" aria-hidden="true" data-score-take="1">
            {fadeAhead &&
              [...new Set(geo.bars.map((g) => g.sys))].map((s) => {
                const gs = geo.bars.filter((g) => g.sys === s);
                const y0 = Math.min(...gs.map((g) => g.y0)) + (geo.topLine !== undefined ? 0 : 20);
                const y1 = Math.max(...gs.map((g) => g.y1)) + (geo.topLine !== undefined ? 0 : 10);
                return <rect key={s} className="score-ahead" data-fade-sys={s} x={0} y={y0} width={geo.width} height={Math.max(0, y1 - y0)} display="none" />;
              })}
            {geo.chords?.length ? <rect className="score-now-chord" data-now-chord="1" x={0} y={0} width={0} height={3} rx={1} display="none" /> : null}
            {(geo.chords ?? []).map((c, k, a) => {
              const dots = chordDots?.get(c.bar);
              if (!dots?.length || (k > 0 && a[k - 1].bar === c.bar)) return null;
              return (
                <g key={`d${k}`} className="cc-dots-svg" data-dots={dots.join(' ')}>
                  {dots.map((d, j) => (
                    <circle key={j} className={`cc-dot-svg ${d}`} cx={c.x + c.w + 5 + j * 6.5} cy={c.y + c.h / 2} r={2.4} />
                  ))}
                </g>
              );
            })}
          </svg>
        ) : null}
        {geo && land?.marks.length ? (
          <LandingPatches
            land={land}
            geo={geo}
            bars={bars}
            start={piece.bars[from]?.start ?? 0}
            head={(midi, q) => {
              const i = piece.notes.findIndex((n) => n.midi === midi && n.hand !== greyHand && Math.abs(n.start - q) < 0.01);
              const h = headCentre(geo, piece, i);
              return h && { ...h, acc: geo.heads?.get(i)?.acc };
            }}
          />
        ) : null}
        {geo && overlay && (
          <svg className="score-over" viewBox={`0 0 ${geo.width} ${geo.height}`} preserveAspectRatio="none" aria-hidden="true" data-score-over="1">
            {overlay({ geo, bars, from, head: (i) => headCentre(geo, piece, i) })}
          </svg>
        )}
        {geo && sung?.onNote && <SungHits geo={geo} bars={bars} sung={sung} />}
        {cursorSource ? (
          <span ref={curEl} className="score-cursor" style={{ display: 'none' }} aria-hidden="true" data-score-cursor="1" />
        ) : (
          cur && <span className="score-cursor" style={{ left: `${cur.left}%`, top: `${cur.top}%`, height: `${cur.h}%` }} aria-hidden="true" data-score-cursor="1" />
        )}
      </div>
      {failed && <p className="staff-fallback">{piece.title}</p>}
    </div>
    {page && page.n < page.total ? (
      <p className="score-page" data-score-page={`${page.first + 1}-${page.first + page.n}/${page.total}`}>
        {lang === 'he' ? 'שורות ' : 'Lines '}
        <bdi>{page.n > 1 ? `${page.first + 1}–${page.first + page.n}` : `${page.first + 1}`}</bdi>
        {lang === 'he' ? ' מתוך ' : ' of '}
        {page.total}
      </p>
    ) : null}
    {(marksShown || toolsAlways) && !hideNotes && !sung && (look !== 'card' || toolsAlways) ? (
      <div className={`score-clear-row${marksShown ? '' : ' is-idle'}`} data-score-tools={toolsAlways ? '1' : undefined}>
        {toolsExtra}
        <ClearMarksButton lang={lang} onClick={clearHere} idle={!marksShown} />
      </div>
    ) : null}
    {(perfKinds.length || legendExtra?.length) && !hideNotes ? <PerfLegend kinds={perfKinds} lang={lang} titled={legendTitled} extra={legendExtra} /> : null}
    </>
  );
}

/**
 * Owner 2026-12-05 (the Minuet: a repeat in the middle, nothing said go back): over the played-out score, the printed
 * bar number at each system start and after each jump; on the bar before a jump a marker ("↩ back to bar 1"), lit and
 * pulsing from a bar before it while the cursor is there; on the first bar of a later pass its label ("2nd time").
 */
function RepeatMarks({ geo, piece, from, count, perLine, pad = 0, activeBar, style, lang }: { geo: ScoreGeometry; piece: Piece; from: number; count: number; perLine: number; pad?: number; activeBar: number | null; style: RepeatStyle; lang: 'en' | 'he' }) {
  const he = lang === 'he';
  const jumps = repeatJumps(piece);
  const out: ReactElement[] = [];
  const at = (i: number) => geo.bars[i - from];
  for (let i = from; i < from + count; i++) {
    const g = at(i);
    if (!g) continue;
    const top = `${(g.y0 / geo.height) * 100}%`;
    const afterJump = jumps.some((j) => j.at === i - 1);
    if (i === from || (i - from + pad) % perLine === 0 || afterJump)
      out.push(
        <span key={`n${i}`} className="score-num" style={{ left: `${g.x0 * 100}%`, top }} data-score-num={piece.bars[i].number}>
          {piece.bars[i].number}
        </span>,
      );
    const n = passOf(piece, i);
    if (afterJump && n > 1)
      out.push(
        <span key={`p${i}`} className="score-pass" style={{ left: `calc(${g.x0 * 100}% + 18px)`, top }} data-score-pass={n}>
          {he ? (n === 2 ? 'פעם שנייה' : `פעם ${n}`) : `${ordEn(n)} time`}
        </span>,
      );
  }
  // owner 2026-12-07 ("prepare me that a repeat is coming"): a bar ahead of the jump the marker speaks in words and the
  // bar played next is lit (where the cursor goes after the jump)
  const cue = repeatCueAt(piece, activeBar);
  const tg = cue ? at(cue.target) : null;
  if (cue && tg)
    out.push(
      <span key="jt" className="score-jump-next" style={{ left: `${tg.x0 * 100}%`, width: `${(tg.x1 - tg.x0) * 100}%`, top: `${(tg.y0 / geo.height) * 100}%`, height: `${((tg.y1 - tg.y0) / geo.height) * 100}%` }} data-score-jump-next={cue.target} aria-hidden="true" />,
    );
  for (const j of jumps) {
    const g = at(j.at);
    if (!g) continue;
    const soon = cue?.jump.at === j.at;
    const text = soon ? cue!.words[he ? 'he' : 'en'] : style === 'words' ? (j.back ? (he ? `↩ חזרה לתיבה ${j.toNumber}` : `↩ back to bar ${j.toNumber}`) : he ? `הלאה לתיבה ${j.toNumber}` : `→ on to bar ${j.toNumber}`) : `${j.back ? '↩' : '→'} ${j.toNumber}`;
    out.push(
      <span key={`j${j.at}`} className={`score-rep${soon ? ' soon' : ''}`} style={{ left: `${g.x1 * 100}%`, top: `${(g.y0 / geo.height) * 100}%` }} data-score-repeat={j.back ? 'back' : 'on'} data-soon={soon ? '1' : undefined}>
        {text}
      </span>,
    );
  }
  return <>{out}</>;
}

const STEP: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

/**
 * SPEC-SUNG-TIME §4.6: under the heads, each note's window bar (grey; the mark's colour after the take) and the sung
 * line (raw pitch, coloured by its centre, as thick as its level). Polls the frames while they grow (~20 a second).
 */
function SungLayer({ geo, bars, piece, sung, marks }: { geo: ScoreGeometry; bars: readonly { beats: number }[]; piece: Piece; sung: SungOverlay; marks?: Map<number, NoteMark> }) {
  const [, setTick] = useState(0);
  const seen = useRef('');
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 50) return;
      last = now;
      const k = `${sung.frames().length}:${sung.zero()}`;
      if (k !== seen.current) {
        seen.current = k;
        setTick((x) => x + 1);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [sung]);
  const keyPc = keyPcOf(piece.fifths);
  const head0 = [...(geo.heads ?? [])][0];
  if (!head0) return null;
  const sp = head0[1].sp;
  // the staff's top line below its system's top (one staff: the same in every system)
  const topOff = head0[1].top - (geo.bars[piece.notes[head0[0]]?.bar ?? 0]?.y0 ?? 0);
  const TOP_STEP = 5 * 7 + 3; // F5 on the top line of the treble staff
  const at = (q: number) => {
    const c = cursorPos(geo, bars, q);
    return c ? { x: (c.left / 100) * geo.width, top: (c.top / 100) * geo.height + topOff, sys: c.sys } : null;
  };
  const headY = (top: number, midi: number) => {
    const s = spellIn(midi, keyPc, piece.sharps);
    return top + ((TOP_STEP - (s.octave * 7 + STEP[s.letter])) * sp) / 2;
  };
  const qOf = (t: number) => timeToQ(t, sung.onsets, sung.starts, sung.end);
  const out: ReactElement[] = [];
  // the window bars: how long each note is held — under the staff, and under the lowest head with its ledger lines
  // (hidden notes: a fixed place, so the bars say nothing about the lowest hidden note)
  const barDrop = sung.blind ? 5.4 * sp : Math.max(5.4 * sp, ...sung.targets.map((m) => headY(0, m + sung.shift) + sp * 1.1));
  sung.targets.forEach((_, i) => {
    const a = at(sung.starts[i]);
    const q1 = i + 1 < sung.starts.length ? sung.starts[i + 1] : sung.end.q;
    const b = at(q1 - 1e-3);
    if (!a || !b) return;
    const mk = marks?.get(i);
    const fill = mk ? MARK[mk] : '#d9d6e6';
    const y = a.top + barDrop;
    const x1 = b.sys === a.sys ? b.x : geo.bars.filter((g) => g.sys === a.sys).reduce((m, g) => Math.max(m, g.x1 * geo.width), a.x);
    out.push(<rect key={`w${i}`} x={a.x - sp * 0.4} y={y} width={Math.max(sp * 0.4, x1 - a.x - sp * 0.2)} height={sp * 0.28} rx={sp * 0.14} fill={fill} opacity={mk ? 0.75 : 1} data-window-bar={i} data-mark={mk} />);
  });
  const zero = sung.zero();
  const pts = zero === null ? [] : sungLinePoints(sung.frames(), sung.targets, sung.onsets, zero, undefined, { fold: !sung.blind, endS: sung.end.s });
  if (pts.length) {
    const range = rmsRange(pts.map((p) => p.rms));
    const xy = pts.map((p) => {
      const a = at(qOf(p.t));
      // hidden notes: the sung pitch's own staff place against a fixed line (B4), nothing taken from the hidden note
      if (sung.blind) return a ? { x: a.x, y: blindTraceY(p.sung, sung.shift, a.top, sp), sys: a.sys } : null;
      return a ? { x: a.x, y: clampTraceY(headY(a.top, sung.targets[p.i] + sung.shift) - (p.off * sp) / 2, a.top, sp), sys: a.sys } : null;
    });
    type Run = { tier: LineTier | 'blind'; k: number; t0: number };
    let run: Run | null = null;
    const t0Of = (r: Run | null) => r?.t0;
    const long = (r: { k: number; t0: number }) => pts[r.k].t - r.t0 >= ARROW_MIN_SEC;
    const arrow = (k: number) => {
      const p = pts[k];
      const c = xy[k];
      if (!c) return;
      const up = p.centre > 0;
      out.push(<text key={`a${k}`} x={c.x + sp * 0.4} y={c.y + (up ? -sp * 0.4 : sp * 1.1)} fontSize={sp * 0.95} fill={LINE_COLOR.off} data-line-arrow={up ? 'up' : 'down'}>{up ? '▲' : '▼'}</text>);
    };
    for (let k = 1; k < pts.length; k++) {
      const p = pts[k];
      const a = xy[k - 1];
      const c = xy[k];
      const tier = sung.blind ? 'blind' : lineTier(p.centre, sung.pass);
      if (run && (run.tier !== tier || p.brk)) {
        if (run.tier === 'off' && long(run)) arrow(run.k);
        run = null;
      }
      if (!a || !c || p.brk || a.sys !== c.sys) continue;
      out.push(<line key={`l${k}`} x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke={tier === 'blind' ? LINE_BLIND_COLOR : LINE_COLOR[tier]} strokeWidth={lineWidth(p.rms, range, sp)} strokeLinecap="round" data-line-tier={tier} />);
      run = { tier, k, t0: t0Of(run) ?? pts[k - 1].t };
    }
    if (run?.tier === 'off' && long(run)) arrow(run.k);
  }
  return (
    <svg className="score-sung" viewBox={`0 0 ${geo.width} ${geo.height}`} preserveAspectRatio="none" aria-hidden="true" data-sung-line={pts.length}>
      <g opacity={0.85}>{out}</g>
    </svg>
  );
}

/** The review: each note's column is a tap target (its window, the staff's height). */
function SungHits({ geo, bars, sung }: { geo: ScoreGeometry; bars: readonly { beats: number }[]; sung: SungOverlay }) {
  return (
    <svg className="score-hits" viewBox={`0 0 ${geo.width} ${geo.height}`} preserveAspectRatio="none">
      {sung.targets.map((m, i) => {
        const a = cursorPos(geo, bars, sung.starts[i]);
        const b = cursorPos(geo, bars, (i + 1 < sung.starts.length ? sung.starts[i + 1] : sung.end.q) - 1e-3);
        if (!a || !b) return null;
        const x0 = (a.left / 100) * geo.width;
        const x1 = b.sys === a.sys ? (b.left / 100) * geo.width : x0 + 24;
        const y0 = (a.top / 100) * geo.height;
        return (
          <rect key={i} x={x0 - 8} y={y0} width={Math.max(16, x1 - x0)} height={(a.h / 100) * geo.height} rx={6} className={sung.selected === i ? 'sel' : ''} onClick={() => sung.onNote?.(i)} role="button" aria-label={`note ${i + 1}`} data-sung-note={i} data-midi={m} />
        );
      })}
    </svg>
  );
}

const SHARPS = 'FCGDAEB';
const FLATS = 'BEADGCF';

/**
 * Owner 2026-12-03 ("make it clear which note should have been played and which one I played"): a written note that was
 * not played is drawn empty (a hollow pink ring over its head); a key played instead of / beside it is a filled pink
 * head beside it, with its sign and ledger lines. A written note played together with a wrong one stays filled.
 */
/** Where a played head stands beside its written one, in staff spaces to the right: the first place clear of every head round it
 *  (`near`: theirs, from the written head across and from the played one up and down). Its own column first. */
export function playedShift(near: readonly { dx: number; dy: number }[]): number {
  const free = (x: number, w: number) => near.every((o) => Math.abs(o.dy) >= 0.92 || Math.abs(o.dx - x) >= w);
  return [0, 1.3, -1.3, 1.6, -1.6].find((x) => free(x, 1.24)) ?? [1.1, -1.1, 0].find((x) => free(x, 1)) ?? 1.3;
}
function PlayedHeads({ geo, played, marks, piece }: { geo: ScoreGeometry; played?: Map<number, number[]>; marks?: Map<number, NoteMark>; piece: Piece }) {
  // each note's own bar's key (a mid-piece key change moves the spelling and which signs the key already gives)
  const keys = keyByBar(piece);
  const keyOf = (i: number) => keys[piece.notes[i]?.bar ?? 0] ?? piece.fifths;
  const keyAcc = (f: number, letter: string) => (f > 0 && SHARPS.slice(0, f).includes(letter) ? 1 : f < 0 && FLATS.slice(0, -f).includes(letter) ? -1 : 0);
  const place = (h: NonNullable<ScoreGeometry['heads']> extends Map<number, infer H> ? H : never, m: number, i: number) => {
    const sp = spellIn(m, keyPcOf(keyOf(i)), piece.sharps);
    const step = sp.octave * 7 + STEP[sp.letter];
    const topStep = h.topStep ?? (h.bass ? TOP_STEP.bass : TOP_STEP.treble); // the step on the top line
    return { sp, step, topStep, y: h.top + ((topStep - step) * h.sp) / 2 };
  };
  const out: ReactElement[] = [];
  // the written notes not played: hollow and dashed, as on the drills' staff (2026-12-13: a played half note is a
  // hollow head in its mark's colour — the dashed outline tells "not played" apart by shape, not by colour alone)
  for (const [i, mk] of marks ?? []) {
    if (mk !== 'missed') continue;
    const h = geo.heads?.get(i);
    const n = piece.notes[i];
    if (!h || !n) continue;
    const { y } = n.spell ? { y: headCentre(geo, piece, i)?.y ?? place(h, n.midi - (n.ott ?? 0), i).y } : place(h, n.midi - (n.ott ?? 0), i);
    out.push(<ellipse key={`r${i}`} cx={h.x} cy={y} rx={h.sp * 0.74} ry={h.sp * 0.54} transform={`rotate(-20 ${h.x} ${y})`} fill="#fff" stroke="#d6337a" strokeWidth={1.5} strokeDasharray={`${(h.sp * 0.3).toFixed(2)} ${(h.sp * 0.22).toFixed(2)}`} data-missed-head={i} />);
  }
  // the keys played instead / beside: filled, a layer over the fixed drawing (coordinator 2026-12-23: the review made room for
  // them and the next take was read from sixteenths unevenly spaced) — in the written head's own column, as a chord's note, or
  // one head beside it where they are a step apart; the sign on the left; on no written head and on no other played one
  const added: { x: number; y: number }[] = [];
  for (const [i, ms] of played ?? []) {
    const h = geo.heads?.get(i);
    if (!h) continue;
    // under an octave-shift line the played key is drawn on the same written scale as the note
    const ott = piece.notes[i]?.ott ?? 0;
    const round = (o: { x: number }) => Math.abs(o.x - h.x) < h.sp * 6;
    const near = [...(geo.heads ?? [])].flatMap(([k, o]) => (round(o) && Math.abs((piece.notes[k]?.bar ?? -9) - (piece.notes[i]?.bar ?? 0)) < 2 ? (headCentre(geo, piece, k) ?? []) : [])).map((c) => ({ x: c.x, y: c.y }));
    near.push(...added.filter(round));
    for (const m of ms) {
      const { sp, step, topStep, y } = place(h, m - ott, i);
      const acc = sp.acc !== keyAcc(keyOf(i), sp.letter) ? (sp.acc === 1 ? '♯' : sp.acc === -1 ? '♭' : '♮') : '';
      const x = h.x + h.sp * playedShift(near.map((o) => ({ dx: (o.x - h.x) / h.sp, dy: (o.y - y) / h.sp })));
      near.push({ x, y });
      added.push({ x, y });
      const rx = h.sp * 0.6;
      // (a sign: left of its head — left of the written one too when the head stands beside it)
      const signX = Math.min(x, x > h.x + 0.1 && near.some((o) => Math.abs(o.x - h.x) < 0.1 && Math.abs(o.y - y) < h.sp * 1.4) ? h.x : x) - h.sp * 0.8;
      const ledgers: number[] = [];
      for (let k = topStep + 2; k <= step; k += 2) ledgers.push(h.top - ((k - topStep) * h.sp) / 2);
      for (let k = topStep - 10; k >= step; k -= 2) ledgers.push(h.top + ((topStep - k) * h.sp) / 2);
      out.push(
        <g key={`p${i}-${m}`} data-played-head={m}>
          {ledgers.map((ly, k) => (
            <line key={k} x1={x - rx * 1.5} x2={x + rx * 1.5} y1={ly} y2={ly} stroke="#d6337a" strokeWidth={1.2} />
          ))}
          {acc && (
            <text x={signX} y={y + h.sp * 0.4} fontSize={h.sp * 1.9} fontWeight={700} textAnchor="end" fill="#d6337a">
              {acc}
            </text>
          )}
          <ellipse cx={x} cy={y} rx={rx} ry={h.sp * 0.42} transform={`rotate(-20 ${x} ${y})`} fill="#d6337a" />
        </g>,
      );
    }
  }
  if (!out.length) return null;
  return (
    <svg className="score-played" viewBox={`0 0 ${geo.width} ${geo.height}`} preserveAspectRatio="none" aria-hidden="true">
      {out}
    </svg>
  );
}

/** A bar's onsets, both hands and every voice. */
export function barOnsets(b: LayoutBar): number {
  const at = new Set<number>();
  for (const h of ['R', 'L'] as const) for (const e of [...b.hands[h], ...(b.hands2?.[h] ?? [])]) if (e.midis.length) at.add(Math.round(e.at * 1e4));
  return at.size;
}
/** Drawing units a bar needs on a phone for its busiest bar (`onsets` = its most onsets): room for the heads, their
 *  accidentals and the system's clef / key / time spread over the system's bars. */
export const phoneBarUnits = (onsets: number): number => 60 + 24 * onsets;
/** A system's drawing units at or under this keep a grand staff's heads at 9 px or more on a 390 px phone. */
export const PHONE_GRAND_MAX = 190;
/**
 * The phone's systems (a screen under 400 px). Reading ahead is the skill (owner, staff part 3): one staff draws two
 * bars a system, each as wide as its busiest bar needs (175–300 units: the heads as big as one wide bar drew them when
 * the bars are light, never cramped when they are busy); a grand staff draws two bars when its busiest bar fits
 * PHONE_GRAND_MAX (heads at 9 px or more), else one bar a system as before.
 */
export function phoneSystem(bars: readonly LayoutBar[], grand = false, compact = false): { perLine: number; units?: number } {
  const busiest = Math.max(1, ...bars.map(barOnsets));
  const need = phoneBarUnits(busiest);
  const twoStaves = grand || bars.some((b) => b.hands.L.some((e) => e.midis.length));
  if (!twoStaves) return { perLine: 2, units: Math.min(300, Math.max(175, need)) };
  // one bar a system: the bar keeps its busiest music's room after the clef, key and time signature (staff part 4: a scale
  // of eighths in G♭ hands together had ~150 units left for its eight heads and their marks)
  return need <= (compact ? PHONE_GRAND_MAX_COMPACT : PHONE_GRAND_MAX) ? { perLine: 2, units: Math.max(175, need) } : { perLine: 1, units: Math.min(PHONE_ONE_BAR_MAX, Math.max(300, need + PHONE_HEADER)) };
}
/** A one-bar phone system: the room its clef, key and time signature take, and the most drawing units it may have. */
export const PHONE_HEADER = 120;
/** The room a clef change takes before its note (drawing units). */
const CLEF_ROOM = 26;
/** VexFlow's ticks in a quarter. */
const TICKS_Q = 4096;
/** After a bar with a clef change is formatted: VexFlow gives the clef a sliver of time of its own, so the notes after it
 *  stood beside the other hand's note of the same moment, those before it squeezed and the bar's end empty. The clef takes no
 *  time (`noTime`) and every onset its share of the bar by the time to the next one, a clef's room right before its note. */
function evenAroundClefs(VF: VF, fmt: InstanceType<VF['Formatter']>, fw: number, beats: number) {
  const tcs = fmt.getTickContexts();
  if (!tcs) return;
  const res = tcs.resolutionMultiplier || 1;
  const ctxs = tcs.list.map((t) => ({ t: t / res, c: tcs.map[t] })).filter((x) => x.c);
  if (ctxs.length < 2) return;
  const clefAt = ctxs.map((x) => x.c.getTickables().some((tb) => tb instanceof VF.ClefNote));
  const x0 = ctxs[0].c.getX();
  const end = beats * TICKS_Q;
  const share = ctxs.map((x, i) => Math.pow(Math.max(1, (ctxs[i + 1]?.t ?? end) - x.t), 0.6));
  const all = share.reduce((a, b) => a + b, 0);
  const span = fw - x0 - clefAt.filter(Boolean).length * CLEF_ROOM;
  if (!(span > 0)) return;
  let x = x0;
  ctxs.forEach(({ c }, i) => {
    if (clefAt[i]) x += CLEF_ROOM;
    c.setX(x);
    x += (span * share[i]) / all;
  });
}

/** VexFlow sets a bar's first onset this far after where its music starts. */
const STAVE_PAD = 12;
/** The least a bar's own music gets: one head, its sign and the air about them. */
const SHORT_BAR = 48;
/** A bar's music needs more than this share of the room it was given (its least width ÷ its width): the drawing is made wider. */
const WIDEN_AT = 1;
/** VexFlow's least width is generous (each note its head, its air and its neighbour's); a bar that has this share of it is read without
 *  a note touching the next (the Invention's sixteenths, four bars a line: 0.5 of it reads clean, 0.3 prints the notes into each other). */
const WIDEN_NEED = 0.5;
/** A score drawn this much wider than its bars a line were (the notes that much smaller): the screen picks fewer bars a line instead. */
export const WIDEN_MAX = 1.3;
/** ...a little more than the music needs, in at most this many tries. */
const WIDEN_AIR = 1.03;
const WIDEN_PASSES = 3;
/** The least air between the last head (its dots too) and the bar line. */
const BAR_AIR = 4;
/** A bar whose notes need more width than it has (VexFlow never sets them closer than its own least): they stand closer, all by the same
 *  share, and end before the bar line. They ran on over it and off the page. */
function keepInBar(VF: VF, fmt: InstanceType<VF['Formatter']>, room: number) {
  const tcs = fmt.getTickContexts();
  const ctxs = (tcs?.list ?? []).map((t) => tcs!.map[t]);
  const end = room - STAVE_PAD - BAR_AIR;
  type Ctx = (typeof ctxs)[number];
  // (D and D♯ in one chord: the head set beside the other is not in VexFlow's own widths)
  const beside = (c: Ctx, dir: 1 | -1) => (c.getTickables().some((t) => t instanceof VF.StaveNote && t.getStemDirection() === dir && t.noteHeads.some((h) => h.isDisplaced())) ? c.getMetrics().glyphPx : 0);
  const right = (c: Ctx) => {
    const m = c.getMetrics();
    // (and one moved aside for the other voice's)
    return Math.max(m.notePx + m.totalRightPx, m.glyphPx + beside(c, 1)) + Math.max(0, ...c.getTickables().map((t) => t.getXShift()));
  };
  const left = (c: Ctx) => {
    const m = c.getMetrics();
    return m.modLeftPx + Math.max(m.leftDisplacedHeadPx, beside(c, -1));
  };
  // every onset counted from the first, which stands clear of the bar line with what is before it (its signs, its grace notes)
  const x0 = ctxs[0]?.getX() ?? 0;
  const from = ctxs[0] ? Math.max(x0, left(ctxs[0]) - STAVE_PAD + BAR_AIR) : x0;
  const share = Math.min(1, ...ctxs.slice(1).map((c) => Math.max(0, end - right(c) - from) / Math.max(1, c.getX() - x0)));
  if (share < 1 || from > x0) ctxs.forEach((c) => c.setX(from + (c.getX() - x0) * share));
}

/** The first beat's head, in from where the bar's music starts: room for an accidental and for half a landing patch. */
const GRID_LEAD = { min: 15, share: 0.11, max: 26 };
/** Half a black head: a note stands at its beat by its centre. */
const HALF_HEAD = 5.9;
/**
 * A lead sheet's bar (ScoreView `beatGrid`, owner 2026-12-24): every onset at its share of the bar's time, so a beat stands in the
 * same place in an empty bar and in one with eighths in it. Moves the formatted onsets there and returns a beat's place.
 */
function onBeatGrid(fmt: InstanceType<VF['Formatter']>, stave: InstanceType<VF['Stave']>, beats: number): (at: number) => number {
  const x0 = stave.getNoteStartX();
  const room = stave.getNoteEndX() - x0;
  const lead = Math.max(GRID_LEAD.min, Math.min(GRID_LEAD.max, room * GRID_LEAD.share));
  const xAt = (at: number) => x0 + lead + (at / beats) * (room - lead);
  const tcs = fmt.getTickContexts();
  const res = tcs?.resolutionMultiplier || 1;
  for (const t of tcs?.list ?? []) {
    const c = tcs!.map[t];
    const tb = c?.getTickables()[0] as InstanceType<VF['StaveNote']> | undefined;
    if (!tb) continue;
    tb.setStave(stave);
    c.setX(0);
    // (a bar of rest: its sign in the middle of the bar, as engraved)
    const at = tcs!.list.length === 1 && c.getTickables().every((x) => (x as InstanceType<VF['StaveNote']>).isRest?.()) ? beats / 2 : t / res / TICKS_Q;
    c.setX(xAt(at) - HALF_HEAD - tb.getAbsoluteX());
  }
  return xAt;
}
/** A chord name over its beat (`beatGrid`): its size (the size the shared chord row writes, smaller only where the next name is near)
 *  and its height over the staff, higher where a note reaches up to it. */
const CHORD_PT = { size: 15, phone: 12, min: 9 };
/** A bold letter's width against its point size, and the room a tick or a cross takes after the name. */
const CHORD_EM = 0.72;
const CHORD_AFTER = 24;
const CHORD_OVER = { staff: 14, wide: 24, note: 3, head: 5, triplet: 18 };

export const PHONE_ONE_BAR_MAX = 400;

/** A staff's key for an onset (quarter beats): the hand and the time to 1/10000 of a beat. */
export const onsetKey = (h: 'R' | 'L', at: number): string => `${h}:${Math.round(at * 1e4)}`;

/**
 * The dynamics a score writes from bar `fromBar` on: per staff, where the level in force changes (the first note's own
 * level is shown) — by note index, and by onset (`onsetKey`) so a staff of two voices writes it under voice 1's item
 * whichever voice's note carries it (owner, staff part 3: the four-voice reading item's "ff" was lost on voice 2's head).
 */
export function scoreDynamics(piece: Pick<Piece, 'notes'>, fromBar = 0): { byNote: Map<number, Dyn>; atOnset: Map<string, Dyn> } {
  const byNote = new Map<number, Dyn>();
  const atOnset = new Map<string, Dyn>();
  for (const h of ['R', 'L'] as const) {
    let cur: string | undefined;
    piece.notes.forEach((n, i) => {
      if ((n.hand === 'L' ? 'L' : 'R') !== h || n.bar < fromBar || !n.dyn || n.dyn === cur || !['pp', 'p', 'mp', 'mf', 'f', 'ff'].includes(n.dyn)) return;
      byNote.set(i, n.dyn as Dyn);
      cur = n.dyn;
      const k = onsetKey(h, n.start);
      if (!atOnset.has(k)) atOnset.set(k, n.dyn as Dyn);
    });
  }
  return { byNote, atOnset };
}

/** A written note's performance marks as the shared mark layer reads them (perfMarks itemPerf): its articulations, the
 *  hairpin it is under (which one, and written as words when the source says so), its slur. */
export const notePerfOf = (n: Piece['notes'][number]): ExpNote =>
  ({ stac: n.staccato, accent: n.accent, ten: n.tenuto, ferm: n.fermata, hair: n.hair, hairSeg: n.hairSeg, hairText: n.hairText, slur: n.slur }) as Partial<ExpNote> as ExpNote;
/** The marks of an onset (one voice's chord): a sign on any of its notes is the chord's, written once. The first note alone was read, so a
 *  sign on another note of the chord stood in the legend and not on the staff (2026-12-24). An ornament's written-out notes after the first
 *  are no part of the onset. */
export function onsetPerfOf(ns: readonly Piece['notes'][number][]): ExpNote {
  const at = ns.filter((n) => Math.abs(n.start - ns[0].start) < 1e-6).map(notePerfOf);
  const any = <K extends keyof ExpNote>(k: K) => at.find((x) => x[k] !== undefined && x[k] !== false)?.[k];
  const lead = at.find((x) => x.hair);
  return { stac: any('stac'), accent: any('accent'), ten: any('ten'), ferm: any('ferm'), hair: lead?.hair, hairSeg: lead?.hairSeg, hairText: lead?.hairText, slur: any('slur') } as Partial<ExpNote> as ExpNote;
}

/**
 * One notation rule (perfMarks hairNotation): a change that runs over a system's edge is written in words on both
 * systems ("cresc. - - -"), as the drills' staff writes it. Whether the hairpin of a system's last item goes on into the
 * next system (`hair`) and whether the one under its first note came in from the system before (`hairIn`): the staff's
 * notes just past each edge tell (same kind, same hairpin).
 */
export function hairEdges(notes: Piece['notes'], h: 'R' | 'L', sysStart: number, sysEnd: number, first: ItemPerf | undefined, last: ItemPerf | undefined): { hair: boolean; hairIn: boolean } {
  const hairOf = (n: { hair?: string; hairSeg?: number } | undefined) => (n?.hair ? `${n.hair}|${n.hairSeg ?? 0}` : undefined);
  const ofHand = notes.filter((n) => (n.hand === 'L' ? 'L' : 'R') === h);
  const after = ofHand.filter((n) => n.start >= sysEnd - 1e-6).sort((a, b) => a.start - b.start)[0];
  const before = ofHand.filter((n) => n.start < sysStart - 1e-6).sort((a, b) => b.start - a.start)[0];
  return { hair: !!last?.hair && hairOf(after) === hairOf(last), hairIn: !!first?.hair && hairOf(before) === hairOf(first) };
}

/** The systems a score draws on this screen when its caller sets none: a phone's (phoneSystem), two bars a system
 *  under 560 px, four above. */
/** coordinator 2026-12-22 (sight-reading probe): a page read before the take is engraved compactly — on a phone a grand
 *  staff keeps two bars a line down to a 6 px staff gap (the box's --fit-min-gap), where a take keeps 9 px. */
export const CompactScore = createContext(false);
/** The busiest grand-staff bar (drawing units) that keeps two bars a line in a compact page: 9 px → 6 px. */
export const PHONE_GRAND_MAX_COMPACT = Math.round((190 * 9) / 6);

export function systemsFor(bars: readonly LayoutBar[], grand = false, compact = false): { perLine: number; units?: number } {
  if (typeof window === 'undefined') return { perLine: 4 };
  if (window.innerWidth < 400) return phoneSystem(bars, grand, compact);
  return { perLine: window.innerWidth < 560 ? 2 : 4 };
}

/** What an overlay over the staff is given: the drawing's geometry, the bars drawn (from `from`), and a drawn note's head. */
export interface ScoreOverlayCtx {
  geo: ScoreGeometry;
  bars: readonly LayoutBar[];
  from: number;
  /** The head of Piece.notes[i] (SVG units): its centre and the staff's line gap; null when not drawn. */
  head: (i: number) => { x: number; y: number; sp: number; top: number; bass: boolean } | null;
}
/** The centre of a drawn note's head (as PlayedHeads places a played key): its x, and its y from its spelling on its staff. */
export function headCentre(geo: ScoreGeometry, piece: Piece, i: number): { x: number; y: number; sp: number; top: number; bass: boolean } | null {
  const h = geo.heads?.get(i);
  const n = piece.notes[i];
  if (!h || !n) return null;
  const f = keyByBar(piece)[n.bar] ?? piece.fifths;
  const sp = spellNote(n.midi - (n.ott ?? 0), n.spell, keyPcOf(f), piece.sharps);
  const topStep = h.topStep ?? (h.bass ? TOP_STEP.bass : TOP_STEP.treble);
  return { x: h.x, y: h.top + ((topStep - (sp.octave * 7 + STEP[sp.letter])) * h.sp) / 2, sp: h.sp, top: h.top, bass: h.bass };
}

/** One octave-shift line over (8va, 15ma) or under (8vb, 15mb) its notes, clear of their heads; the end hook only where
 *  the line really stops (not where a system cuts it); a line running on from the system before is written "(8va)"
 *  as the edition writes its continuation. Returns what it drew (null: nothing drawn): its extent is measured once the
 *  whole score is drawn, so the system can make room for it. */
function drawOttava(VF: VF, ctx: ReturnType<InstanceType<VF['Renderer']>['getContext']>, ott: number, notes: InstanceType<VF['StaveNote']>[], hook: boolean, runsOn = false): SVGGElement | null {
  if (!notes.length) return null;
  let grp: SVGGElement | null = null;
  try {
    const top = ott > 0;
    const big = Math.abs(ott) >= 24;
    const sup = top ? (big ? 'ma' : 'va') : big ? 'mb' : 'vb';
    const tb = new VF.TextBracket({ start: notes[0], stop: notes[notes.length - 1], text: runsOn ? (big ? '(15' : '(8') : big ? '15' : '8', superscript: runsOn ? `${sup})` : sup, position: top ? VF.TextBracket.Position.TOP : VF.TextBracket.Position.BOTTOM });
    const st = notes[0].checkStave();
    const sp = st.getSpacingBetweenLines();
    // the notes' extent (heads, stems, ledger lines) decides how far from the staff the line sits
    const ys = notes.flatMap((n) => {
      const bb = n.getBoundingBox();
      return [bb.getY(), bb.getY() + bb.getH()];
    });
    const ref = top ? st.getYForTopText(1) : st.getYForBottomText(1);
    const need = top ? (ref - (Math.min(...ys) - sp)) / sp : (Math.max(...ys) + sp - ref) / sp;
    tb.setLine(1 + Math.max(0, Math.ceil(need)));
    tb.render_options.show_bracket = hook;
    grp = ctx.openGroup('ottava') as SVGGElement;
    tb.setContext(ctx).draw();
    ctx.closeGroup();
    return grp;
  } catch {
    /* a bracket that cannot be placed is skipped: the notes are still drawn where they are written */
    if (grp) ctx.closeGroup();
    return null;
  }
}

/** The room octave-shift lines need: per system above it (the line over its notes must clear the system before, or the
 *  drawing's top) and once below the last system (a line under its notes); null when every line already fits. */
export type OttRoom = { above: number[]; below: number };
export function ottRoomOf(drawn: readonly { li: number; top: number; bottom: number }[], lines: number, grand: boolean, sysTopY: (li: number) => number, H: number): OttRoom | null {
  const above = new Array<number>(lines).fill(0);
  let below = 0;
  // the lowest content of a system with the grand staff is its bass staff (200 units below its top), else its one staff
  const sysBottom = (li: number) => sysTopY(li) + (grand ? 200 : 100) + 8;
  for (const d of drawn) {
    const y = sysTopY(d.li);
    // over the notes (above the system's top line): clear of the previous system's bottom, or of the drawing's edge
    if (d.top < y) above[d.li] = Math.max(above[d.li], Math.ceil((d.li === 0 ? 2 : sysBottom(d.li - 1)) - d.top));
    // under the notes (below the system's own staves): clear of the next system's top, or the drawing's bottom
    if (d.bottom > y + (grand ? 200 : 100)) {
      const limit = d.li === lines - 1 ? H - 2 : sysTopY(d.li + 1) - 6;
      if (d.bottom > limit) {
        if (d.li === lines - 1) below = Math.max(below, Math.ceil(d.bottom - limit));
        else above[d.li + 1] = Math.max(above[d.li + 1], Math.ceil(d.bottom - limit));
      }
    }
  }
  return above.some((a) => a > 0) || below > 0 ? { above: above.map((a) => Math.max(0, a)), below } : null;
}

/** A tight score's spacing (drawing units): the first line of a system's top staff under the system's top, the bass staff's
 *  first line under the treble's, and the room under the last staff. */
export type TightFit = { above: number; apart: number; below: number };
/** A sheet written as it is played: the room a melody will need over the staff (two octaves over middle C, the chord names over
 *  them) and under it, from the first beat. */
const WRITING: TightFit = { above: 78, apart: 112, below: 44 };
/** The room under a staff for the tick or the cross of a marked note (LandingPatches). */
const LAND_FOOT: TightFit = { above: 0, apart: 0, below: 38 };
/** A finger number's size in a wide screen's take (drawing units): 15 px or more at every size a take is drawn at — bigger
 *  against the heads where the score is small. */
const LABEL_WIDE_U = { big: 16, small: 13 };
/** The least room between two staves (their own lines apart), over and under a system (the treble clef's own reach), and the
 *  air around ink. */
const TIGHT = { apart: 92, above: 19, below: 19, air: 7 };
/** Finger numbers clear of every head, beam and stem of their own hand: moved down (`up`: an upper voice's, over the staff: up; at most
 *  a few staff spaces), each the least. (The other hand's are kept clear of by the staves' own distance, tightOf.) */
function clearLabels(labels: readonly { ann: { getSVGElement?: () => SVGElement | undefined }; li: number; hand: 'R' | 'L'; up?: boolean }[], inked: readonly { li: number; hand: 'R' | 'L'; el: Element }[]): void {
  const box = (e: Element): Box | null => {
    try {
      const b = (e as SVGGraphicsElement).getBBox();
      return b.width > 0 || b.height > 0 ? { x: b.x, y: b.y, w: b.width, h: b.height } : null;
    } catch {
      return null;
    }
  };
  // (a staccato dot, an accent or a tenuto line under the head too)
  const INK = '.vf-notehead > path, .vf-beam path, .vf-stem, [data-perf="stac"], [data-perf="accent"], [data-perf="ten"]';
  const mine = new Map<string, Box[]>();
  for (const { li, hand, el } of inked) {
    const k = `${li}${hand}`;
    mine.set(k, [...(mine.get(k) ?? []), ...[...el.querySelectorAll(INK)].flatMap((e) => box(e) ?? [])]);
  }
  for (const l of labels) {
    const g = l.ann.getSVGElement?.();
    const b = g ? box(g) : null;
    if (!g || !b) continue;
    // (the digit's own ink: its line box holds air over and under it)
    const at = { x: b.x, w: b.w, y: b.y + b.h * 0.2, h: b.h * 0.62 };
    let dy = 0;
    for (let k = 0; k < 12; k++) {
      const hit = (mine.get(`${l.li}${l.hand}`) ?? []).find((o) => o.x < at.x + at.w && at.x < o.x + o.w && o.y < at.y + dy + at.h + 1 && at.y + dy < o.y + o.h + 2);
      if (!hit) break;
      dy = l.up ? hit.y - 2.5 - at.h - at.y : hit.y + hit.h + 2.5 - at.y;
    }
    if (dy !== 0 && Math.abs(dy) < 45) g.setAttribute('transform', `translate(0 ${dy.toFixed(2)})`);
  }
}
/**
 * The spacing the drawn ink needs: over the top staff and under the last one the furthest any system reaches; between the
 * hands the most any two marks of theirs that stand over one another need. Null where nothing can be measured (no layout).
 */
export function tightOf(inked: readonly { li: number; hand: 'R' | 'L'; el: Element }[], topOf: (li: number, h: 'R' | 'L') => number, grand: boolean, signs: boolean, headroom = 0): TightFit | null {
  if (!inked.length || typeof (inked[0].el as SVGGraphicsElement).getBBox !== 'function') return null;
  const bs = inked.flatMap(({ li, hand, el }) => {
    // a bar's voice is one group: its notes one by one
    const parts = el.matches('.vf-stavenote, .vf-beam, .vf-tuplet') || !el.querySelector('.vf-stavenote') ? [el] : [...el.querySelectorAll('.vf-stavenote')];
    return parts.flatMap((e) => {
      try {
        const b = (e as SVGGraphicsElement).getBBox();
        const y = topOf(li, hand);
        return b.width > 0 || b.height > 0 ? [{ li, hand, x0: b.x, x1: b.x + b.width, t: b.y - y, b: b.y + b.height - y }] : [];
      } catch {
        return [];
      }
    });
  });
  if (!bs.length) return null;
  const R = bs.filter((b) => b.hand === 'R');
  const L = bs.filter((b) => b.hand === 'L');
  let apart = TIGHT.apart;
  for (const r of R) for (const l of L) if (l.li === r.li && r.x0 < l.x1 + 5 && l.x0 < r.x1 + 5) apart = Math.max(apart, r.b - l.t + TIGHT.air);
  // (and each hand clear of the other's staff lines)
  for (const r of R) apart = Math.max(apart, grand ? r.b + TIGHT.air : 0);
  for (const l of L) apart = Math.max(apart, 40 - l.t + TIGHT.air);
  const top = Math.max(0, ...R.map((b) => -b.t));
  const low = Math.max(0, ...(grand ? L : R).map((b) => b.b - 40));
  return { above: Math.ceil(Math.max(TIGHT.above, top + TIGHT.air, signs ? 34 : 0) + headroom), apart: Math.ceil(apart), below: Math.ceil(Math.max(TIGHT.below, low + TIGHT.air)) };
}

/** An ornament sign drawn on a note: VexFlow writes it above the note; placeSigns moves it clear. */
type ScoreSign = { o: InstanceType<VF['Ornament']>; sn: InstanceType<VF['StaveNote']>; lower: boolean; sys: number };

/**
 * Notation polish 2026-12-13 (Applicatio bar 4: the left hand's mordent on D4 drawn inside the right hand's chord, and on
 * a phone a sign cut at the top of the scrolled box). Each sign is measured as drawn and moved where it touches no head,
 * accidental, ledger line, stem, beam or other sign (engine/notation/signPlace: above as drawn; the lower staff below its
 * note; else nudged). Returns the room needed above the drawing for a sign over its top (the geometry is moved down by
 * it), and records each system's highest sign for the follow scroll.
 */
function placeSigns(svg: SVGSVGElement, signs: readonly ScoreSign[], geo: ScoreGeometry, lines: readonly { sys: number; y: number }[] = []): number {
  if ((!signs.length && !lines.length) || typeof (svg as SVGGraphicsElement).getBBox !== 'function') return 0;
  const box = (e: Element): Box | null => {
    try {
      const b = (e as SVGGraphicsElement).getBBox();
      return b.width > 0 || b.height > 0 ? { x: b.x, y: b.y, w: b.width, h: b.height } : null;
    } catch {
      return null;
    }
  };
  const boxes = (root: ParentNode, sel: string) => [...root.querySelectorAll(sel)].map(box).filter((b): b is Box => !!b);
  // heads with their accidentals and dots, ledger lines and flags, stems, beams (grace notes' too)
  const ink = boxes(svg, '.vf-notehead > path, .vf-stavenote > path, .vf-stem, .vf-beam');
  const placed: Box[] = [];
  const sysTop: number[] = [];
  for (const s of signs) {
    const el = s.o.getSVGElement?.();
    const g = s.sn.getSVGElement?.();
    const sign = el ? box(el) : null;
    if (!el || !sign || !g) continue;
    let sp = 10;
    try {
      sp = s.sn.checkStave().getSpacingBetweenLines();
    } catch {
      /* the default staff space */
    }
    const own = boxes(g, ':scope > .vf-notehead > path:first-of-type, :scope > .vf-stem');
    const near = [...ink, ...placed].filter((b) => b.x < sign.x + sign.w + sp && sign.x < b.x + b.w + sp);
    const p = placeSign({ sign, own, obstacles: near, lower: s.lower, sp });
    if (p.dy) el.setAttribute('transform', `translate(0 ${p.dy.toFixed(2)})`);
    el.setAttribute('data-sign-side', p.side);
    const at = { ...sign, y: sign.y + p.dy };
    placed.push(at);
    sysTop[s.sys] = Math.min(sysTop[s.sys] ?? Infinity, at.y - 2);
  }
  // an octave-shift line over a system's notes reaches over its top too (the follow scroll keeps it in view)
  for (const l of lines) sysTop[l.sys] = Math.min(sysTop[l.sys] ?? Infinity, l.y - 2);
  // only where a sign reaches over its system's top
  geo.sysTop = geo.bars.length ? sysTop.map((t, i) => (Number.isFinite(t) && t < (geo.bars.find((b) => b.sys === i)?.y0 ?? t) ? t : undefined) as number) : [];
  const top = Math.max(0, -Math.min(0, ...sysTop.filter(Number.isFinite)));
  if (top > 0) {
    // the drawing's top moves up by `top`: every y the overlays read moves down by it
    const t = Math.ceil(top);
    geo.height += t;
    for (const b of geo.bars) {
      b.y0 += t;
      b.y1 += t;
    }
    geo.sysTop = geo.sysTop.map((y) => (y === undefined ? y : y + t));
    const seen = new Set<object>();
    for (const h of geo.heads?.values() ?? []) if (!seen.has(h)) (seen.add(h), (h.top += t));
    return t;
  }
  return 0;
}

/** A card's line (LineScore): the viewBox cropped to the drawn music — one staff as the line staff's box (staffBox), a
 *  grand staff to its two staves with a little air. */
function cropCard(svg: SVGSVGElement | null, geo: ScoreGeometry, grand: boolean): void {
  if (!svg || typeof svg.getBBox !== 'function') return;
  try {
    const bb = svg.getBBox();
    if (!(bb.height > 0)) return;
    const b = grand ? { y: Math.floor(bb.y - 4), height: Math.ceil(bb.height + 10) } : staffBox({ y: bb.y, height: bb.height }, false);
    // the overlays (cursor, missed heads) read the geometry in the box's units: moved with the box's top
    const d = b.y - (svg.viewBox?.baseVal?.y ?? 0);
    svg.setAttribute('viewBox', `0 ${b.y} ${geo.width} ${b.height}`);
    svg.setAttribute('data-box', `${b.y} ${b.height}`);
    geo.height = b.height;
    for (const g of geo.bars) {
      g.y0 -= d;
      g.y1 -= d;
    }
    for (const c of geo.chords ?? []) c.y -= d;
    const seen = new Set<object>();
    for (const h of geo.heads?.values() ?? []) if (!seen.has(h)) (seen.add(h), (h.top -= d));
  } catch {
    /* not laid out (hidden): keep the full box */
  }
}

/** Scroll the score's own box (smooth where the browser supports it). */
/**
 * The score box to `top`: at once, or (following the take) a calm ease of its own — the browser's smooth scroll moved a
 * system in ~150 ms, 86 px a frame-pair on a phone (coordinator 2026-12-21: one system at a time, no step over ~60 px
 * in 40 ms). An even glide with soft ends (a quarter of the time speeding up, a quarter slowing down) over SCROLL_MS,
 * longer for a longer way (its fastest step stays under SCROLL_PX_PER_40MS); reduced motion: at once.
 */
export const SCROLL_MS = 340;
export const SCROLL_PX_PER_40MS = 40;
const RAMP = 0.25;
/** The share of the way done at time share k (0..1): speeds up evenly, glides, slows down evenly. */
export function scrollEase(k: number): number {
  const a = 2 * RAMP * (1 - RAMP);
  if (k <= RAMP) return (k * k) / a;
  if (k >= 1 - RAMP) return 1 - ((1 - k) * (1 - k)) / a;
  return (k - RAMP / 2) / (1 - RAMP);
}
export function scrollEaseMs(dist: number): number {
  // the glide's speed is 1/(1-RAMP) x the mean: dist / (1-RAMP) / ms x 40 <= SCROLL_PX_PER_40MS
  return Math.min(900, Math.max(SCROLL_MS, Math.ceil((Math.abs(dist) * 40) / (1 - RAMP) / SCROLL_PX_PER_40MS)));
}
const scrollAnim = new WeakMap<HTMLElement, number>();
function scrollBox(box: HTMLElement, top: number, instant = false) {
  const prev = scrollAnim.get(box);
  if (prev) cancelAnimationFrame(prev);
  scrollAnim.delete(box);
  const from = box.scrollTop;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (instant || reduce || typeof requestAnimationFrame !== 'function' || Math.abs(top - from) < 1) {
    box.scrollTop = top;
    return;
  }
  const ms = scrollEaseMs(top - from);
  const t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    box.scrollTop = from + (top - from) * scrollEase(k);
    if (k < 1) scrollAnim.set(box, requestAnimationFrame(step));
    else scrollAnim.delete(box);
  };
  scrollAnim.set(box, requestAnimationFrame(step));
}

/** Draws a passage into `el`: ScoreView's own drawing (exported for the sweeps that read the drawn notes and bar lines). */
export function drawScore(VF: VF, el: HTMLDivElement, piece: Piece, bars: LayoutBar[], perLine: number, octaveClef = false, units?: number, signsFrom: number | null = null, opts: { /** Drawn again this many times with wider bars (a bar's music needed more room than it had), from this width a bar. */ widen?: number; widenFrom?: number; /** The layout search: the last steps wait for `finish` (the try that is kept). */ defer?: { finish?: () => void; again?: () => ScoreGeometry }; timeSig?: boolean; grand?: boolean; clef?: Clef2; labels?: ReadonlyMap<number, string>; perc?: PercLook; ottRoom?: OttRoom; /** Write `piece.chords` over the top staff (a lead sheet). */ chordRow?: boolean; /** ScoreView `beatGrid`: every beat at a fixed place, each chord's name over its own. */ grid?: boolean; /** Bars whose rests are not drawn (an improvised bar: the overlay writes slashes there). */ noRest?: ReadonlySet<number>; /** A wide screen's take: the staves and the systems stand as far apart as the music drawn needs — no less (nothing of one touches the other), no more (the room goes to the size). `true` measures a first drawing. */ tight?: true | TightFit; /** …and no less than this (a sheet written as it is played). */ atLeast?: TightFit; /** The first line's missing bars (takeLayout). */ pad?: number; /** Room over each system's ink for the overlay's own row (the lead sheet's bar numbers) and for a played head over it. */ headroom?: number; /** The labels' size under the heads (drawing units; absent: VexFlow's own). */ labelU?: number } = {}): ScoreGeometry {
  // a wide take's finger numbers as drawn, and each hand's beams (clearLabels)
  const labelled: { ann: InstanceType<VF['Annotation']>; li: number; hand: 'R' | 'L'; up?: boolean }[] = [];
  const perc = opts.perc;
  // the key in force on each bar (a key change draws its new signature where it happens; the spelling and the accidentals
  // inside a bar follow that bar's own key)
  const keys = keyByBar(piece);
  const dispKeys = bars.map((b) => keys[b.index] ?? piece.fifths);
  const keyW = (spec: string, cancel?: string) => new VF.Stave(0, 0, 300).addKeySignature(spec, cancel).getNoteStartX() - 5;
  const hasL = !!opts.grand || bars.some((b) => b.hands.L.some((e) => e.midis.length));
  // the drawing's width follows the bars a system (≈ 300 units a bar up to 900): one bar on a phone scales to ~0.9
  const W = units ? Math.max(1, perLine) * units : Math.min(900, Math.max(1, perLine) * 300);
  const tight = typeof opts.tight === 'object' ? opts.tight : null;
  const measuring = opts.tight === true;
  // a staff's first line under its system's top, the bass staff's first line under the treble's, a system's height
  const topLine = tight ? tight.above : 40;
  const staffGap = tight ? tight.apart : 100;
  const sysH = tight ? topLine + (hasL ? staffGap : 0) + 40 + tight.below : hasL ? 230 : 130;
  // (VexFlow draws a stave's first line 40 units under its y)
  const staveY = (li: number) => (tight ? li * sysH : 10 + roomBefore(li) + li * sysH) + topLine - 40;
  // (`pad`: the first line is this many bars short, so that a line begins where the part being played does)
  const pad = opts.pad ?? 0;
  /** The bars' notes to measure once the drawing is whole (their x fills the bar's anchors). */
  const toMeasure: { byAt: Map<number, InstanceType<VF['StaveNote']>>; anchors: { at: number; x: number }[] }[] = [];
  const lineAt = (li: number) => Math.max(0, li * perLine - pad);
  let cramp = 0;
  const lines = Math.ceil((bars.length + pad) / perLine);
  // room each system has for an 8va / 15ma line over its notes and an 8vb / 15mb under them (opts.ottRoom: measured by a
  // first drawing, see below; none on the first pass): the line is never cut off at the drawing's edge or laid over
  // the system before
  const room = opts.ottRoom?.above ?? [];
  const roomBefore = (li: number) => room.slice(0, li + 1).reduce((a, b) => a + (b || 0), 0);
  const H = tight ? lines * sysH : lines * sysH + 20 + roomBefore(lines - 1) + (opts.ottRoom?.below ?? 0);
  const renderer = new VF.Renderer(el, VF.Renderer.Backends.SVG);
  renderer.resize(W, H);
  const ctx = renderer.getContext();
  const geo: ScoreGeometry = { bars: [], width: W, height: H, ...(opts.widenFrom ? { widened: Math.round((W / Math.max(1, perLine) / opts.widenFrom) * 100) / 100 } : {}), ...(tight ? { topLine, fit: tight, ...(hasL ? { staffGap } : {}) } : {}) };
  // a tight score: what each hand drew in each system (its first drawing's spacing, tightOf; its finger numbers' place)
  const inked: { li: number; hand: 'R' | 'L'; el: Element }[] = [];
  // (what a draw added, read from its last sibling on: copying the whole list of children at every note took a quarter of a long
  // passage's drawing, 2026-12-24)
  const added = (root: Element | null, draw: () => void): Element[] => {
    const last = root?.lastElementChild ?? null;
    draw();
    const out: Element[] = [];
    if (root) for (let e = last ? last.nextElementSibling : root.firstElementChild; e; e = e.nextElementSibling) out.push(e);
    return out;
  };
  const drawn = el.querySelector('svg');
  const ink = (li: number, hand: 'R' | 'L', draw: () => void) => {
    for (const e of added(opts.tight ? drawn : null, draw)) inked.push({ li, hand, el: e });
  };
  /** What joins several notes (a beam with its stems, a tuplet's bracket), with the notes it joins: painted with their hand. */
  const joins: { el: Element; notes: readonly InstanceType<VF['StaveNote']>[] }[] = [];
  const joined = (notes: readonly InstanceType<VF['StaveNote']>[], draw: () => void) => {
    for (const e of added(drawn, draw)) joins.push({ el: e, notes });
  };
  // owner 2026-12-07: the written repeat signs at every level (old stored pieces: from the jumps)
  const signs = signsFrom !== null ? repeatBarlines(piece) : [];
  // a tie joins the lowest heads, or (a note held on in its voice while the others move) the heads `ix` names
  // `cross`: the tie runs over a system break (its two notes on two systems) — drawn as two halves, never one curve
  const ties: { a: InstanceType<VF['StaveNote']>; b: InstanceType<VF['StaveNote']> | null; ix?: [number[], number[]]; cross?: boolean }[] = [];
  const tagged: [InstanceType<VF['StaveNote']>, readonly number[], InstanceType<VF['Stave']>, Clef2, { midis: readonly number[]; hand: 'R' | 'L'; at: number }][] = [];
  let pendingTie: Record<string, { sn: InstanceType<VF['StaveNote']>; midis: number[]; only?: number[]; li: number } | null> = {};
  // the ornament signs drawn, for their collision-free place (notation polish 2026-12-13)
  const ornSigns: ScoreSign[] = [];
  // a lead sheet's chord symbols as drawn (their boxes are read once everything is placed)
  const chordAnns: { id: string; sym: string; bar: number; q0: number; q1: number; sys: number }[] = [];
  // Performance marks (owner 2026-12-12, the shared layer ui/vfMarks.tsx): per system and staff, the drawn items with
  // their marks; laid out and drawn when the system's notes are placed. A clef change draws a small clef before its note.
  const pn = piece.notes;
  const { byNote: dynShown, atOnset: dynAtOnset } = scoreDynamics(piece, bars[0]?.index ?? 0);
  const defClef = (h: 'R' | 'L'): Clef2 => (h === 'L' ? 'bass' : (opts.clef ?? 'treble'));
  const clefOfEv = (e: LayoutEv, h: 'R' | 'L'): Clef2 | undefined => (e.refs.length ? (pn[e.refs[0]].clef ?? defClef(h)) : undefined);
  const clefNow: Record<'R' | 'L', Clef2> = { R: defClef('R'), L: 'bass' };
  // `labelled`: a label (fingering, a degree) under its head — the marks under the staff go below the label, never over
  // it (`label`: its drawn group's id, measured once drawn; vfItemGeo's estimate without a DOM); `at`: its onset (quarter
  // beats), to find voice 2's note under it
  type PerfItem = { sn: InstanceType<VF['StaveNote']>; perf: ItemPerf; rest: boolean; labelled: boolean; label?: string; at: number };
  let sysPerf: Record<'R' | 'L', PerfItem[]> = { R: [], L: [] };
  let sysStaves: Record<'R' | 'L', InstanceType<VF['Stave']>[]> = { R: [], L: [] };
  // (`grid`) the system's chord names, each at its beat, and the highest ink of its top staff: written when its notes are placed
  let sysChords: { sym: string; x: number; bar: number; q0: number; q1: number }[] = [];
  let sysInk = Infinity;
  // a grand staff: the pedal is written once, under the bass staff; a dynamic or hairpin the right hand shows at the same
  // beat is not written again under the left hand
  const rhDynAt = (start: number): string | undefined => {
    let d: string | undefined;
    for (const n of pn) {
      if (n.start > start + 1e-6) break;
      if (n.hand === 'R' && n.dyn) d = n.dyn;
    }
    return d;
  };
  const rhAt = (start: number) => pn.map((n, i) => [n, i] as const).filter(([n]) => n.hand === 'R' && Math.abs(n.start - start) < 1e-6);
  // a staff's voice-2 notes by onset: the marks under voice 1's item go below their heads too
  const v2At = new Map<string, InstanceType<VF['StaveNote']>>();
  const perfOfEv = (e: LayoutEv, abs: number, prev: ItemPerf | undefined, hand: 'R' | 'L'): ItemPerf => {
    const n0 = e.refs.length ? pn[e.refs[0]] : undefined;
    const asExp = n0 ? onsetPerfOf(e.refs.map((r) => pn[r])) : null;
    // the dynamic shown at an onset of a staff, whichever of its voices carries it (two voices: voice 2's head may be the
    // first note of the onset; the marks are written by voice 1's item)
    let dyn = e.refs.map((r) => dynShown.get(r)).find(Boolean) ?? (e.midis.length && !e.cont ? dynAtOnset.get(onsetKey(hand, abs)) : undefined);
    if (dyn && hand === 'L' && rhDynAt(n0?.start ?? abs) === dyn) dyn = undefined;
    const cont = !e.midis.length ? null : e.cont && prev ? { hair: prev.hair, hairSeg: prev.hairSeg, hairText: prev.hairText, slur: prev.slur } : null;
    const p = itemPerf(asExp, { dyn, ped: hand === 'R' && hasL ? undefined : pedalAt(piece.pedal, abs), ...(cont ? { under: cont } : {}) });
    if (p.hair && hand === 'L' && n0 && rhAt(n0.start).some(([n]) => n.hair === p.hair)) delete p.hair;
    if (!e.midis.length) p.rest = true;
    return p;
  };
  const flushPerf = (li: number, sysStart: number, sysEnd: number) => {
    const svg = el.querySelector('svg');
    for (const h of ['R', 'L'] as const) {
      const its = sysPerf[h];
      const sts = sysStaves[h];
      if (!its.length || !sts.length || !its.some((x) => Object.keys(x.perf).some((k) => k !== 'rest' && k !== 'ped') || x.perf.ped !== undefined)) continue;
      const st = sts[0];
      const staffG = { top: st.getYForLine(0), bottom: st.getYForLine(4), sp: st.getSpacingBetweenLines(), x0: st.getNoteStartX(), x1: sts[sts.length - 1].getNoteEndX() };
      const geoP = its.map((x) => {
        const g = vfItemGeo(x.sn, { rest: x.rest, labelled: x.labelled, staff: staffG });
        const lab = x.label ? svg?.querySelector<SVGGraphicsElement>(`#vf-${x.label}`) : null;
        if (lab) {
          try {
            const bb = lab.getBBox();
            if (bb.height > 0) g.below = Math.max(g.below ?? -Infinity, bb.y + bb.height);
          } catch {
            /* not laid out: the estimate stands */
          }
        }
        const s2 = x.rest ? undefined : v2At.get(onsetKey(h, x.at));
        if (s2) {
          const g2 = vfItemGeo(s2, { v2: true, staff: staffG });
          // its heads, not its stem: on a grand staff the stem reaches into the gap where the marks are written (a stem
          // crossed by a mark reads; a head under one does not)
          const low = Math.max(...g2.heads.map((y) => y + staffG.sp / 2));
          if (Number.isFinite(low)) g.bottom = Math.max(g.bottom ?? -Infinity, low);
        }
        return g;
      });
      const openEnd = hairEdges(pn, h, sysStart, sysEnd, its.find((x) => !x.rest)?.perf, its[its.length - 1].perf);
      ink(li, h, () => drawPerf(svg, layoutPerf(geoP, staffG, perfSpans(its.map((x) => x.perf), { openEnd })), staffG.sp, `perf-${h}-${sysPerf.R.length}-${geo.bars.length}`));
    }
    sysPerf = { R: [], L: [] };
    sysStaves = { R: [], L: [] };
  };
  // 0.178: octave-shift lines — per staff, a run of drawn notes under one mark (rests inside keep it open); drawn as
  // VexFlow's 8va / 8vb / 15ma / 15mb bracket once the system's notes are placed, and cut at the system's end
  type OttRun = { ott: number; notes: InstanceType<VF['StaveNote']>[]; hand?: 'R' | 'L'; lead?: boolean; cut?: boolean };
  // the line a system cut that goes on in the next one (per hand): that system's first run of the same shift is its continuation
  const ottCarry: Partial<Record<'R' | 'L', number>> = {};
  // what each system's lines drew, to measure the room they need (the first pass; a second pass lays it out)
  const ottDrawn: { li: number; top: number; bottom: number }[] = [];
  /** The brackets as drawn: measured together after the last system (a reading between two drawings lays all of it out again). */
  const ottGroups: { li: number; grp: SVGGElement }[] = [];
  const ottOpen: Partial<Record<'R' | 'L', OttRun>> = {};
  const ottDone: OttRun[] = [];
  const ottEnd = (h: 'R' | 'L', cut = false) => {
    const r = ottOpen[h];
    if (r) ottDone.push({ ...r, hand: h, ...(cut ? { cut } : {}) });
    delete ottOpen[h];
  };
  for (let li = 0; li < lines; li++) {
    const at = lineAt(li);
    const row = bars.slice(at, lineAt(li + 1));
    const y = staveY(li);
    const sysNoteSeen: Partial<Record<'R' | 'L', boolean>> = {};
    // clef + key + time on the first bar of a system (a percussion line: its clef and time, the time alone, or nothing):
    // the key signature's own width too (three flats and more took the notes' room, and the first bar's notes ran past
    // its bar line on a phone's one-bar system)
    const firstExtra = (perc === 'bare' ? 10 : perc === 'compact' ? 34 : perc ? 60 : 70) + (perc ? 0 : keyW(keySpecOf(dispKeys[at] ?? piece.fifths)));
    const totalBeats = row.reduce((a, b) => a + b.beats, 0);
    // the room each bar's key signature takes beyond the plain bar: a key change (the new signature, with the naturals
    // that cancel the old one), or at a system's start the naturals of a change on its first bar
    const keyOfBar = (k: number) => {
      const ch = keyChangeAt(dispKeys, at + k);
      return { ch, spec: keySpecOf(dispKeys[at + k] ?? piece.fifths), cancel: ch ? keySpecOf(ch.from) : undefined };
    };
    const keyX = row.map((_, k) => {
      const { ch, spec, cancel } = keyOfBar(k);
      return !ch ? 0 : k === 0 ? keyW(spec, cancel) - keyW(spec) : keyW(spec, cancel);
    });
    const avail = W - 20 - firstExtra - keyX.reduce((a, v) => a + v, 0);
    // each bar its share by its beats; an upbeat of a sixteenth has room for its note all the same (its head stood on the bar line)
    const short = row.map((b) => (avail * b.beats) / totalBeats < SHORT_BAR);
    const rest = row.reduce((a, b, k) => a + (short[k] ? 0 : b.beats), 0);
    const musicW = (b: LayoutBar, k: number) => (!rest || !short.some(Boolean) ? (avail * b.beats) / totalBeats : short[k] ? SHORT_BAR : ((avail - SHORT_BAR * short.filter(Boolean).length) * b.beats) / rest);
    let x = 10;
    row.forEach((b, k) => {
      const w = musicW(b, k) + (k === 0 ? firstExtra : 0) + keyX[k];
      const { ch: keyChange, spec: keySpec, cancel: keyCancel } = keyOfBar(k);
      const keyPc = keyPcOf(dispKeys[at + k] ?? piece.fifths);
      const vfKey = (m: number, name?: string) => {
        if (perc) return 'b/4';
        const s = spellNote(m, name, keyPc, piece.sharps);
        return `${s.letter.toLowerCase()}${VF_ACC_OF[s.acc] ?? ''}/${s.octave}`;
      };
      const top = new VF.Stave(x, y, w);
      const bot = hasL ? new VF.Stave(x, y + staffGap, w) : null;
      // the clef each staff starts the bar in (a clef change on an earlier bar holds; one at the bar's first beat counts)
      const startClef = (h: 'R' | 'L'): Clef2 => {
        const f = b.hands[h].find((e) => e.refs.length);
        return f && f.at < 1e-6 ? (clefOfEv(f, h) ?? clefNow[h]) : clefNow[h];
      };
      const sysClef = { R: k === 0 ? startClef('R') : clefNow.R, L: k === 0 ? startClef('L') : clefNow.L };
      if (k === 0) {
        clefNow.R = sysClef.R;
        clefNow.L = sysClef.L;
        if (perc) {
          // a percussion line: its clef only in the full look, never a key signature
          if (perc === 'full') top.addClef('percussion');
        } else {
          top.addClef(sysClef.R, 'default', octaveClef && sysClef.R === 'treble' ? '8vb' : undefined).addKeySignature(keySpec, keyCancel);
          bot?.addClef(sysClef.L).addKeySignature(keySpec, keyCancel);
        }
        const prev = bars[at - 1];
        if (opts.timeSig !== false && perc !== 'bare' && (!prev || prev.sig.join() !== b.sig.join() || li === 0)) {
          top.addTimeSignature(`${b.sig[0]}/${b.sig[1]}`);
          bot?.addTimeSignature(`${b.sig[0]}/${b.sig[1]}`);
        }
      }
      // a key change inside a system: the new signature at the bar's start, naturals cancelling the old one
      if (k > 0 && keyChange) {
        top.addKeySignature(keySpec, keyCancel);
        bot?.addKeySignature(keySpec, keyCancel);
      }
      // owner 2026-12-05 / 2026-12-07 (every level): the written repeat signs on the played-out score: the start and end
      // signs on the first time through, the volta numbers on every ending bar
      if (signsFrom !== null) {
        const pi = signsFrom + at + k;
        const pb = piece.bars[pi];
        for (const st of [top, bot]) {
          if (!st) continue;
          if (signs[pi]?.begin) st.setBegBarType(VF.Barline.type.REPEAT_BEGIN);
          if (signs[pi]?.end) st.setEndBarType(VF.Barline.type.REPEAT_END);
        }
        const end = signs[pi]?.ending;
        if (end) {
          // the bracket runs over neighbouring bars of the same ending (consecutive in written order too)
          const same = (q: number) => piece.bars[q]?.rep?.ending?.join() === end.join() && Math.abs((piece.bars[q]?.w ?? -99) - (pb.w ?? -999)) === Math.abs(q - pi);
          const a = !same(pi - 1);
          const z = !same(pi + 1);
          const T = VF.Volta.type;
          top.setVoltaType(a && z ? T.BEGIN_END : a ? T.BEGIN : z ? T.END : T.MID, a ? `${end.join(', ')}.` : '', -6);
        }
      }
      if (perc === 'bare') top.setBegBarType(VF.Barline.type.NONE).setEndBarType(VF.Barline.type.NONE);
      top.setContext(ctx).draw();
      bot?.setContext(ctx).draw();
      sysStaves.R.push(top);
      if (bot) sysStaves.L.push(bot);
      if (k === 0 && bot) {
        new VF.StaveConnector(top, bot).setType(VF.StaveConnector.type.BRACE).setContext(ctx).draw();
        new VF.StaveConnector(top, bot).setType(VF.StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
      }
      if (bot) new VF.StaveConnector(top, bot).setType(VF.StaveConnector.type.SINGLE_RIGHT).setContext(ctx).draw();
      const voices: InstanceType<VF['Voice']>[] = [];
      // stem: 0 = the staff's only voice (VexFlow decides), 1 = voice 1 of two (stems up), -1 = voice 2 (stems down)
      const make = (evs: LayoutEv[], staffClef: 'treble' | 'bass', hand: 'R' | 'L', stem: 0 | 1 | -1 = 0) => {
        void staffClef;
        const ticks: InstanceType<VF['StaveNote']>[] = [];
        let curClef: Clef2 = clefNow[hand];
        const barStart = piece.bars[b.index]?.start ?? 0;
        let prevPerf: ItemPerf | undefined;
        const notes = evs.map((e, j) => {
          // a clef change (voice 1 draws it; voice 2 follows the staff's clef)
          const ec = clefOfEv(e, hand) ?? curClef;
          if (ec !== curClef && stem !== -1) {
            const cn = new VF.ClefNote(ec, 'small');
            // (a wide take's bar is spaced by evenAroundClefs: the clef stands in its own room before its note, at no time)
            if (opts.tight) {
              (cn as unknown as { ticks: InstanceType<VF['Fraction']> }).ticks = new VF.Fraction(0, 1);
              const at = cn.getAbsoluteX.bind(cn);
              cn.getAbsoluteX = () => at() + 4 - CLEF_ROOM;
            }
            ticks.push(cn as unknown as InstanceType<VF['StaveNote']>);
          }
          curClef = ec;
          const clef = ec;
          // rests of two voices sit above / below the middle so they don't collide with the other voice
          const restKey = perc ? 'b/4' : stem === 1 ? (clef === 'bass' ? 'f/3' : 'd/5') : stem === -1 ? (clef === 'bass' ? 'f/2' : 'f/4') : clef === 'bass' ? 'd/3' : clef === 'alto' ? 'c/4' : clef === 'tenor' ? 'a/3' : 'b/4';
          const vd = VF_DUR[e.dur] ?? { d: 'q', dots: 0 };
          const rest = !e.midis.length;
          // under an octave-shift line the head is drawn where it is written (ott semitones from the sound); a note with
          // its own written name (a mode spelled one letter per degree: ExpNote.spell) keeps it
          const ek = (m: number) => vfKey(m - (e.ott ?? 0), e.refs.map((r) => pn[r]).find((n) => n?.midi === m && n.spell)?.spell);
          const sn = new VF.StaveNote({ keys: rest ? [restKey] : e.midis.map(ek), duration: `${vd.d}${rest ? 'r' : ''}`, clef, ...(stem || perc ? { stem_direction: stem || 1 } : {}) });
          if (rest && opts.noRest?.has(b.index)) sn.setStyle({ fillStyle: 'transparent', strokeStyle: 'transparent' });
          if (vd.dots) VF.Dot.buildAndAttach([sn], { all: true });
          // a label under the head (a lesson's degree / note name, a phrase's degrees: help, never graded) — its glyphs
          // measured as drawn first, so a Hebrew label does not widen the bar (vfTextMetrics)
          const lab = !rest && !e.cont ? e.refs.map((r) => opts.labels?.get(r)).find(Boolean) : undefined;
          let labelId: string | undefined;
          if (lab) {
            measureLabelGlyphs(VF.TextFormatter as unknown as VfTextFormatterApi, lab);
            // two voices on one staff: the upper one's numbers stand over it, the lower one's under it — as engraved, never the
            // upper voice's finger under the lower voice's note (played run 2026-12-23)
            const over = stem === 1;
            const ann = new VF.Annotation(lab).setVerticalJustification(over ? VF.Annotation.VerticalJustify.TOP : VF.Annotation.VerticalJustify.BOTTOM);
            // (read from the keyboard: 15 px or more at a wide screen's sizes)
            if (opts.labelU) ann.setFont('Arial, sans-serif', opts.labelU * 0.75, 'normal');
            if (!over) labelId = ann.getAttribute('id') as string;
            sn.addModifier(ann, 0);
            if (opts.labelU) labelled.push({ ann, li, hand, ...(over ? { up: true } : {}) });
          }
          // a lead sheet's chord symbols (opts.chordRow — the one way the app writes chord symbols on a staff: reading lead
          // sheets and the improv transcript): over the top staff, on the item where each chord starts (or the item
          // sounding there), the first voice — or the second voice's note when only it starts on the chord (a held note in
          // voice 1 over it: the symbol stands on the note that starts there, never on the held one before it)
          if (!opts.grid && opts.chordRow && hand === 'R' && piece.chords?.length && (stem !== -1 || !rest)) {
            const at0 = barStart + e.at;
            const at1 = evs[j + 1] ? barStart + evs[j + 1].at : barStart + b.beats;
            const qOf = (c: { bar: number; at: number }) => (piece.bars[c.bar]?.start ?? 0) + c.at;
            const startsIn = (list: readonly LayoutEv[] | undefined, q: number) => !!list?.some((x) => x.midis.length && Math.abs(barStart + x.at - q) < 1e-6);
            const v2Only = (q: number) => !startsIn(b.hands.R, q) && startsIn(b.hands2?.R, q);
            const cs = piece.chords.filter((c) =>
              c.bar !== b.index ? false : stem === -1 ? Math.abs(qOf(c) - at0) < 1e-6 && v2Only(qOf(c)) : qOf(c) >= at0 - 1e-6 && qOf(c) < at1 - 1e-6 && !v2Only(qOf(c)),
            );
            const sym = cs.map((c) => prettyChord(c.sym)).join(' ');
            if (sym) {
              // in the app's font (tokens: --font, set on the drawn text by CSS) at the transcript's 15 px, its glyphs
              // (♭ ♯) measured as drawn so the formatter keeps their room
              measureLabelGlyphs(VF.TextFormatter as unknown as VfTextFormatterApi, sym);
              const ann = new VF.Annotation(sym).setFont(CHORD_FONT, 15, 'bold').setVerticalJustification(VF.Annotation.VerticalJustify.TOP);
              sn.addModifier(ann, 0);
              const last = cs[cs.length - 1];
              const q0 = (piece.bars[cs[0].bar]?.start ?? 0) + cs[0].at;
              const q1 = (piece.bars[last.bar]?.start ?? 0) + last.at + last.dur;
              chordAnns.push({ id: ann.getAttribute('id') as string, sym, bar: b.index, q0, q1, sys: li });
            }
          }
          // an ornament sign (the notes it stands for are the take's notes)
          if (e.orn && !rest) {
            const o = new VF.Ornament(VF_ORNAMENT[e.orn]);
            sn.addModifier(o, 0);
            // placed clear of the other staff's notes once everything is drawn (placeSigns)
            ornSigns.push({ o, sn, lower: hand === 'L' && !!bot, sys: li });
          }
          if (stem === -1) markVoice2(sn);
          if (stem === -1 && !rest) v2At.set(onsetKey(hand, barStart + e.at), sn);
          // grace notes, small, before the head (never graded notes of their own)
          if (e.graces?.length && !rest) sn.addModifier(graceGroup(VF, e.graces, ek, clef, keySpec, stem === -1), 0);
          // the arpeggio sign: a wavy vertical line before the chord (rolled, as written; no direction arrow)
          if (e.arpeggiate && !rest) sn.addModifier(new VF.Stroke(VF.Stroke.Type.ARPEGGIO_DIRECTIONLESS), 0);
          if (!rest) {
            tagged.push([sn, e.refs, hand === 'L' && bot ? bot : top, clef, { midis: e.midis, hand, at: barStart + e.at }]);
            // by voice, not stem: a bar of one voice and a bar of two keep voice 1's ties
            const tk = `${hand}${stem === -1 ? 2 : 1}`;
            const pt = pendingTie[tk];
            if (pt && (e.cont || e.heldIn?.length)) {
              // which heads go on: all (a plain tie, the lowest head drawn as before) or only the held ones
              const held = pt.only ?? (e.cont ? null : e.heldIn!);
              const cross = pt.li !== li;
              if (!held) ties.push({ a: pt.sn, b: sn, cross });
              else {
                const both = held.filter((m) => e.midis.includes(m) && pt.midis.includes(m));
                if (both.length) ties.push({ a: pt.sn, b: sn, ix: [both.map((m) => pt.midis.indexOf(m)), both.map((m) => e.midis.indexOf(m))], cross });
              }
            }
            pendingTie[tk] = e.tie ? { sn, midis: e.midis, li } : e.tieHeads?.length ? { sn, midis: e.midis, only: e.tieHeads, li } : null;
            // the octave-shift run of this staff: voice 1 opens and closes it, voice 2 only extends an open one
            const run = ottOpen[hand];
            const lead = !sysNoteSeen[hand];
            sysNoteSeen[hand] = true;
            if (run && run.ott === (e.ott ?? 0)) run.notes.push(sn);
            else if (stem !== -1) {
              ottEnd(hand);
              if (e.ott) ottOpen[hand] = { ott: e.ott, notes: [sn], lead };
            }
          }
          ticks.push(sn);
          if (stem !== -1) {
            prevPerf = perfOfEv(e, barStart + e.at, prevPerf, hand);
            sysPerf[hand].push({ sn, perf: prevPerf, rest: !e.midis.length, labelled: !!labelId, ...(labelId ? { label: labelId } : {}), at: barStart + e.at });
          }
          return sn;
        });
        if (stem !== -1) clefNow[hand] = curClef;
        // real tuplets (layout: `tup`): one bracket per group — "3" for a triplet, "5:4" for a cross-rhythm — made before
        // the voice is formatted (it sets the notes' ticks), drawn after
        const tups: InstanceType<VF['Tuplet']>[] = [];
        for (let j = 0; j < evs.length; ) {
          const t = evs[j].tup;
          if (!t) {
            j++;
            continue;
          }
          let z = j;
          while (z + 1 < evs.length && evs[z + 1].tup?.id === t.id) z++;
          const ns = notes.slice(j, z + 1);
          if (ns.length) tups.push(new VF.Tuplet(ns, { num_notes: t.n, notes_occupied: t.m, ratioed: !(t.n === 3 && t.m === 2), ...(stem === -1 ? { location: VF.Tuplet.LOCATION_BOTTOM } : {}) }));
          j = z + 1;
        }
        const v = new VF.Voice({ num_beats: Math.max(1, Math.round(b.beats * 4)), beat_value: 16 }).setMode(VF.Voice.Mode.SOFT);
        v.addTickables(ticks);
        return { v, notes, stem, evs, tups };
      };
      // each staff: its one voice, or two (voice 1 stems up, voice 2 stems down), formatted together
      const staffVoices = (h: 'R' | 'L', clef: 'treble' | 'bass') => {
        const v2 = b.hands2?.[h];
        return v2 ? [make(b.hands[h], clef, h, 1), make(v2, clef, h, -1)] : [make(b.hands[h], clef, h)];
      };
      const tv = staffVoices('R', 'treble');
      const bvs = bot ? staffVoices('L', 'bass') : [];
      // accidentals across the voices of one staff (a sharp in one voice holds for the bar in the other)
      VF.Accidental.applyAccidentals(tv.map((x) => x.v), keySpec);
      if (bvs.length) VF.Accidental.applyAccidentals(bvs.map((x) => x.v), keySpec);
      // a main head after a grace of its letter with another alteration shows its own sign (A♮ after a grace A♭)
      for (const x of [...tv, ...bvs]) x.evs.forEach((e, j) => e.graces?.length && e.midis.length && signAfterGrace(VF, x.notes[j], e.graces, (m: number) => vfKey(m - (e.ott ?? 0))));
      voices.push(...tv.map((x) => x.v), ...bvs.map((x) => x.v));
      // Beams before formatting and drawing (0.99): a beamed note then draws no flag of its own (the old order drew
      // 16ths with a flag AND a beam), rests kept in the list so groups stay on the beat, each voice of two keeps its stems.
      // (a percussion line keeps its stems up; a compound bar beams by the dotted quarter)
      const groups = compoundBar(b.sig) ? { groups: [new VF.Fraction(3, 8)] } : {};
      const beam = (x: { notes: InstanceType<VF['StaveNote']>[]; stem: number }) => VF.Beam.generateBeams(x.notes, x.stem || perc ? { stem_direction: x.stem || 1, maintain_stem_directions: true, ...groups } : groups);
      const beams = { R: tv.flatMap(beam), L: bvs.flatMap(beam) };
      const fmt = new VF.Formatter();
      fmt.joinVoices(tv.map((x) => x.v));
      if (bvs.length) fmt.joinVoices(bvs.map((x) => x.v));
      // (the bar's real room: its repeat signs and every clef and signature as drawn taken off. A phone's drawing guessed it from the
      // clef and the key alone: the last eighth of the Minuet's first bar, after a repeat sign, stood on the bar line, 2026-12-24)
      const room = Math.min(...[top, ...(bot ? [bot] : [])].map((s) => s.getNoteEndX() - s.getNoteStartX()));
      const fw = Math.max(40, room - 22);
      // (what this bar's music takes at the least — heads, seconds, accidentals, ledger lines: takeLayout gives it that room)
      const minW = fmt.preCalculateMinTotalWidth(voices);
      if (opts.tight) geo.minBar = Math.max(geo.minBar ?? 0, minW);
      // a bar given less than its music takes at the least prints its notes over the bar line and its neighbour (hostile review 7, the
      // Inventions: sixteenths four to a line): how much too narrow the narrowest bar is, for the drawing made wider below
      else cramp = Math.max(cramp, (minW * WIDEN_NEED) / fw);
      fmt.format(voices, fw);
      if (opts.tight && [...tv, ...bvs].some((x) => x.v.getTickables().some((t) => t instanceof VF.ClefNote))) evenAroundClefs(VF, fmt, fw, b.beats);
      if (!opts.grid) keepInBar(VF, fmt, room);
      const gridX = opts.grid ? onBeatGrid(fmt, top, b.beats) : null;
      // (every voice on its staff before the first is drawn: an arpeggio sign reads the heights of the other voice's notes too, and the
      // whole score failed on a rolled chord over a second voice — eight pieces, Chopin's Fantaisie-Impromptu among them, 2026-12-24)
      for (const [xs, st] of [[tv, top], [bvs, bot]] as const) if (st) for (const x of xs) for (const tb of x.v.getTickables()) tb.setStave(st);
      ink(li, 'R', () => tv.forEach((x) => x.v.draw(ctx, top)));
      if (bot) ink(li, 'L', () => bvs.forEach((x) => x.v.draw(ctx, bot)));
      for (const h of ['R', 'L'] as const) ink(li, h, () => beams[h].forEach((bm) => joined(bm.getNotes() as InstanceType<VF['StaveNote']>[], () => bm.setContext(ctx).draw())));
      for (const x of [...tv, ...bvs]) x.evs.forEach((e, j) => !e.midis.length && x.notes[j]?.getSVGElement()?.setAttribute('data-rest-staff', tv.includes(x) ? 'R' : 'L'));
      ink(li, 'R', () => tv.forEach((x) => x.tups.forEach((tp) => joined(tp.getNotes() as InstanceType<VF['StaveNote']>[], () => tp.setContext(ctx).draw()))));
      ink(li, 'L', () => bvs.forEach((x) => x.tups.forEach((tp) => joined(tp.getNotes() as InstanceType<VF['StaveNote']>[], () => tp.setContext(ctx).draw()))));
      const t = tv[0];
      const bv = bvs[0] ?? null;
      const noteX0 = top.getNoteStartX();
      // (the heads are measured once, after everything is drawn: measuring inside this loop made the browser lay the growing
      // drawing out again at every bar — about 5 s of a frozen screen on a 32-bar etude, played run of 2026-12-23)
      const byAt = new Map<number, InstanceType<VF['StaveNote']>>();
      const put = (evs: LayoutEv[], ns: InstanceType<VF['StaveNote']>[]) => evs.forEach((e, j) => ns[j] && !byAt.has(e.at) && byAt.set(e.at, ns[j]));
      put(b.hands.R, t.notes);
      if (tv[1] && b.hands2?.R) put(b.hands2.R, tv[1].notes);
      if (bv) put(b.hands.L, bv.notes);
      if (bvs[1] && b.hands2?.L) put(b.hands2.L, bvs[1].notes);
      const anchors: { at: number; x: number }[] = [];
      if (gridX) {
        for (const at of new Set([...Array.from({ length: Math.ceil(b.beats) }, (_, i) => i), ...byAt.keys()])) anchors.push({ at, x: gridX(at) / W });
        anchors.sort((p, q) => p.at - q.at);
        const bar0 = piece.bars[b.index]?.start ?? 0;
        if (opts.chordRow) for (const c of piece.chords ?? []) if (c.bar === b.index) sysChords.push({ sym: prettyChord(c.sym), x: gridX(c.at), bar: b.index, q0: bar0 + c.at, q1: bar0 + c.at + c.dur });
        for (const v of tv) v.notes.forEach((sn, j) => {
          if (v.evs[j].midis.length) sysInk = Math.min(sysInk, Math.min(Math.min(...sn.getYs()) - CHORD_OVER.head, sn.hasStem() ? sn.getStemExtents().topY : Infinity) - (v.evs[j].tup ? CHORD_OVER.triplet : 0));
        });
      } else toMeasure.push({ byAt, anchors });
      const y0 = tight ? li * sysH : y;
      geo.bars.push({ x0: noteX0 / W, x1: (x + w) / W, y0, y1: tight ? y0 + sysH - 6 : y + (bot ? 200 : 100), sys: li, anchors });
      x += w;
    });
    // the system ends: a line that goes on into the next system's first note is cut here (it starts again there, written
    // "(8va)"); one that ends with the system's last note keeps its end hook
    const nextBar = bars[lineAt(li + 1)];
    const goesOn = (h: 'R' | 'L', o: number) => (nextBar?.hands[h] ?? []).find((e) => e.midis.length)?.ott === o;
    const carryIn = { ...ottCarry };
    for (const h of ['R', 'L'] as const) {
      delete ottCarry[h];
      const r = ottOpen[h];
      const cut = !!r && goesOn(h, r.ott);
      ottEnd(h, cut);
    }
    for (const r of ottDone.splice(0)) {
      const h = r.hand ?? 'R';
      const runsOn = carryIn[h] === r.ott && !!r.lead;
      if (r.cut) ottCarry[h] = r.ott;
      let grp: SVGGElement | null = null;
      ink(li, h, () => (grp = drawOttava(VF, ctx, r.ott, r.notes, !r.cut, runsOn)));
      if (grp) ottGroups.push({ li, grp });
    }
    if (sysChords.length) {
      const y1 = Math.min(y + 40 - (tight ? CHORD_OVER.wide : CHORD_OVER.staff), sysInk - CHORD_OVER.note);
      const pt = Math.max(CHORD_PT.min, Math.min(tight ? CHORD_PT.size : CHORD_PT.phone, ...sysChords.map((c, i) => ((sysChords[i + 1]?.x ?? W) - c.x - CHORD_AFTER) / ([...c.sym].length * CHORD_EM * (4 / 3)))));
      ink(li, 'R', () =>
        sysChords.forEach((c) => {
          const id = `chord-${li}-${c.bar}-${Math.round(c.q0 * 1000)}`;
          ctx.openGroup('annotation', id);
          ctx.setFont(CHORD_FONT, pt, 'bold');
          ctx.fillText(c.sym, c.x - HALF_HEAD - 3, y1);
          ctx.closeGroup();
          chordAnns.push({ id, sym: c.sym, bar: c.bar, q0: c.q0, q1: c.q1, sys: li });
        }),
      );
    }
    sysChords = [];
    sysInk = Infinity;
    flushPerf(li, piece.bars[row[0].index]?.start ?? 0, nextBar ? (piece.bars[nextBar.index]?.start ?? Infinity) : Infinity);
  }
  for (const { li, grp } of ottGroups) {
    const bb = typeof grp.getBBox === 'function' ? grp.getBBox() : null;
    if (bb && bb.height > 0) ottDrawn.push({ li, top: bb.y, bottom: bb.y + bb.height });
  }
  // a finger number under a note of a beamed group stood on the beam, or on a neighbour's head: it moves down clear of them
  if (opts.labelU && labelled.length) clearLabels(labelled, inked);
  // The lines' room (the first pass drew them without any): each system's lines are measured against the edge they must
  // stay inside (the drawing's top, the system before, the drawing's bottom) and the drawing is made again with the
  // missing room added where it is missing; nothing else moves.
  // a wide screen's take: drawn again with the staves and the systems as far apart as the first drawing's ink needs
  // a drawing whose bars are narrower than their music needs is drawn again as wide as that music needs (the same bars a line; the
  // screen scales the drawing to its box, so the notes come out a little smaller and none touches the bar line or its neighbour)
  if (!opts.tight && cramp > WIDEN_AT && (opts.widen ?? 0) < WIDEN_PASSES) {
    el.innerHTML = '';
    return drawScore(VF, el, piece, bars, perLine, octaveClef, Math.ceil((W / Math.max(1, perLine)) * cramp * WIDEN_AIR), signsFrom, { ...opts, widen: (opts.widen ?? 0) + 1, widenFrom: opts.widenFrom ?? W / Math.max(1, perLine) });
  }
  if (measuring) {
    const own = tightOf(inked, (li, h) => staveY(li) + 40 + (h === 'L' ? staffGap : 0), hasL, signsFrom !== null, opts.headroom);
    const min = opts.atLeast;
    const fit = own && min ? { above: Math.max(own.above, min.above), apart: Math.max(own.apart, min.apart), below: Math.max(own.below, min.below) } : own;
    if (fit) {
      const again = () => {
        el.innerHTML = '';
        return drawScore(VF, el, piece, bars, perLine, octaveClef, units, signsFrom, { ...opts, tight: fit });
      };
      if (!opts.defer) return again();
      // (the layout search asks a try's size only, and that follows from the room measured: the try that is kept is drawn again)
      opts.defer.again = again;
      return { ...geo, height: lines * (fit.above + (hasL ? fit.apart : 0) + 40 + fit.below), fit };
    }
  }
  if (!opts.tight && !opts.ottRoom && ottDrawn.length) {
    const need = ottRoomOf(ottDrawn, lines, hasL, (li) => 10 + roomBefore(li) + li * sysH, H);
    if (need) {
      el.innerHTML = '';
      return drawScore(VF, el, piece, bars, perLine, octaveClef, units, signsFrom, { ...opts, ottRoom: need });
    }
  }
  // (all that follows changes nothing of the drawing's size: the layout search measures its tries without it and finishes the last)
  const finish = () => {
  // a tie over a system break: one half from the note to its system's end, the other from the next system's start into
  // the note it holds into (one curve between the two systems was a long diagonal across the page, bar 4 to bar 5)
  for (const tie of ties) {
    const parts = tie.cross
      ? [
          { first_note: tie.a, last_note: null, first_indices: tie.ix?.[0] ?? [0], last_indices: tie.ix?.[0] ?? [0] },
          { first_note: null, last_note: tie.b, first_indices: tie.ix?.[1] ?? [0], last_indices: tie.ix?.[1] ?? [0] },
        ]
      : [{ first_note: tie.a, last_note: tie.b, first_indices: tie.ix?.[0] ?? [0], last_indices: tie.ix?.[1] ?? [0] }];
    for (const p of parts) {
      try {
        new VF.StaveTie(p).setContext(ctx).draw();
      } catch {
        /* a tie VexFlow cannot place: skip it */
      }
    }
  }
  pendingTie = {};
  // each drawn note carries its Piece.notes indexes, for the live marks
  // every head's x in one reading: nothing is drawn from here to the end of this loop
  const xOf = new Map<unknown, number>();
  const headAt = (sn: unknown): number => xOf.get(sn) ?? (xOf.set(sn, headX(sn)), xOf.get(sn)!);
  for (const { byAt, anchors } of toMeasure) for (const [at, sn] of [...byAt.entries()].sort((p, q) => p[0] - q[0])) anchors.push({ at, x: headAt(sn) / W });
  for (const [sn] of tagged) headAt(sn);
  geo.heads = new Map();
  for (const [sn, refs, st, clefAt, ev] of tagged) {
    const g = sn.getSVGElement();
    g?.setAttribute('data-ni', refs.join(' '));
    g?.setAttribute('data-staff', ev.hand);
    // owner 2026-12-13: each head of a chord carries its own notes, so each is painted with its own mark; a head tied on
    // from before carries the note it continues (the held F♯4 under Applicatio bar 4's moving voices)
    const per = headRefs(ev.midis, refs, piece.notes, (m) => heldOrigin(piece.notes, ev.hand, ev.at, m));
    if (g && per) {
      g.setAttribute('data-ni-heads', '1');
      sn.noteHeads.forEach((h, k) => {
        const he = h.getSVGElement();
        if (he && per[k]?.length) he.setAttribute('data-hi', per[k].join(' '));
      });
    }
    const h = { x: headAt(sn), top: st.getYForLine(0), sp: st.getSpacingBetweenLines(), bass: clefAt === 'bass', topStep: TOP_STEP[clefAt], ...(sn.getModifiers().some((m) => m.getCategory() === VF.Accidental.CATEGORY) ? { acc: true } : {}) };
    for (const r of refs) geo.heads.set(r, h);
  }
  const refsOf = new Map(tagged.map(([sn, refs]) => [sn, refs]));
  for (const j of joins) {
    const own = j.notes.flatMap((sn) => refsOf.get(sn) ?? []);
    if (own.length) j.el.setAttribute('data-joins', own.join(' '));
  }
  const svg = el.querySelector('svg');
  // each ornament sign clear of every head, stem and beam (the other staff's too); then room above the drawing for a
  // sign that now reaches over its top
  const top = svg ? placeSigns(svg, ornSigns, geo, ottDrawn.map((d) => ({ sys: d.li, y: d.top }))) : 0;
  // the chord symbols' boxes (in the geometry's units: moved down by the room made over the drawing), tagged for the page
  if (svg && chordAnns.length) {
    const drawn = chordAnns.flatMap((c) => {
      const g = svg.querySelector<SVGGraphicsElement>(`#vf-${c.id}`);
      if (!g) return [];
      g.setAttribute('data-chord', c.sym);
      g.setAttribute('data-chord-q', String(Math.round(c.q0 * 1e4) / 1e4));
      g.setAttribute('data-chord-bar', String(c.bar));
      try {
        return [{ g, c, bb: g.getBBox() }];
      } catch {
        return [];
      }
    });
    // one chord row a system (staff part 4: a symbol over a high chord stood higher than its neighbours, one over a chord
    // in the staff sat on its top line): every symbol of the system on the highest one's line
    const rowY = new Map<number, number>();
    for (const { c, bb } of drawn) rowY.set(c.sys, Math.min(rowY.get(c.sys) ?? Infinity, bb.y));
    geo.chords = drawn.map(({ g, c, bb }) => {
      const dy = (rowY.get(c.sys) ?? bb.y) - bb.y;
      if (dy < -0.5) g.setAttribute('transform', `translate(0 ${dy.toFixed(2)})`);
      return { x: bb.x, y: bb.y + Math.min(0, dy) + top, w: bb.width, h: bb.height, q0: c.q0, q1: c.q1, bar: c.bar, sys: c.sys };
    });
  }
  if (svg) {
    svg.setAttribute('viewBox', `0 ${-top} ${W} ${H + top}`);
    svg.setAttribute('width', '100%');
    svg.removeAttribute('height');
    svg.removeAttribute('style'); // VexFlow sets a fixed pixel size; let the viewBox scale it
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('data-staves', hasL ? '2' : '1');
  }
  };
  if (opts.defer) opts.defer.finish = finish;
  else finish();
  return geo;
}
