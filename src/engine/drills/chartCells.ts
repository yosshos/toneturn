// The chord chart's cells (COURSE-FEEDBACK-UI §4.7, slice 8). Pure: one cell a bar — the chord, whether the band or
// the player has the bar, the target note a rule asks for ("→ E", before the take), and after the take the bar's result:
// a corner tab (teal ✓ kept; pink with the numbers of the rules broken there) and the note really landed on.

import type { Drill, TakeMetrics } from './types';
import type { Piece, PieceChord } from '../piece/score';
import { FAM_TAG, scaleShort, type RotationSheet } from '../rotationSheet';
import { TARGET_CARDS, targetPcs } from '../ruleCards';
import { chordScales, extendedSymbol, vchord, type VChord } from '../voicing';
import { parseChord } from '../charts';
import { MODE_STEPS } from '../modes';

const PC = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
/** A pitch-class name (flats but F♯; the cell is tiny, so no key-aware spelling). */
export const pcName = (pc: number): string => PC[((pc % 12) + 12) % 12];
/** A chord symbol with real accidentals (B♭7, F♯m7♭5). */
export const prettyChord = (c: string): string => c.replace(/([A-G])b/g, '$1♭').replace(/([A-G])#/g, '$1♯').replace(/b(\d)/g, '♭$1').replace(/#(\d)/g, '♯$1');

export interface ChartCell {
  /** The bar's chord symbol (null / '' = the same as before: '%'; absent = no chord shown). */
  chord?: string | null;
  /** Ear and trading items: the band's bar (listen) or the player's. */
  role?: 'band' | 'you';
  /** The note a target rule asks for in this bar (shown before the take). */
  target?: string;
  /** After the take: kept (ok) or broken (bad), with the 1-based numbers of the rules broken in this bar. */
  tab?: { kind: 'ok' | 'bad' | 'changed'; rules: number[] };
  /** SPEC-CHART-PLAYER §2.6: the variant changed this bar's chords from the base (a purple corner beside any result tab). */
  changed?: boolean;
  /** After the take, target rules: the note landed on at the bar's change, and whether it was a target. */
  landed?: { name: string; hit: boolean } | null;
  /** While the take runs: a dot per note played in the bar (chord tone / tension / outside). */
  dots?: NoteRole[];
  /** A small line under the chord (the chart player's bar scale). */
  note?: string;
  /** The scale rotation: the scale under each chord of the bar, in its family's colour with the family's tag (drawn in
   *  place of `note`). */
  scales?: { root: string; name: string; tag: string; fam: string }[];
  /** The note was chosen by the player (a bar scale set by hand), not the default. */
  noteSet?: boolean;
  /** SPEC-LICKS-IN-IMPROV §4 (phase 4): a lick of mine was found in this bar (after the take), or today's lick fits here
   *  (before it). A small mark only: no sound, no popup. */
  lick?: 'found' | 'fits';
  /** After a take, one tab per chord of the bar (parallel to the chord symbols; null = none): a written role's ✓ / ✕ or a
   *  free role's class (symbolsView.ts, owner 2026-12-18). Drawn above its own chord. */
  marks?: (ChordTab | null)[];
  /** SPEC-LH-FOUNDATIONS Q8 exact level (owner 2026-12-19): the voicing form tagged over each chord of the bar (parallel
   *  to the chord symbols; null = none), a small chip above its chord (symbolsView.ts from the drill's instruction). */
  forms?: (string | null)[];
}

/** A per-chord tab: a written role's ✓ / ✕ (exact or not: 'ok' / 'no'), or a free role's six classes (the voicing
 *  engine's ChordMark: clean, colour, avoid note, not in the chord, missing, clash). */
export type ChordTab = import('../voicing').ChordMark | 'no';
export const TAB_GLYPH: Readonly<Record<ChordTab, string>> = { ok: '✓', no: '✕', col: '+', avoid: '!', out: '×', miss: '−', clash: '≠' };

/** The chord of a chart symbol (the voicing engine's VChord), or null. */
export function chordOfSym(sym: string): VChord | null {
  const p = parseChord(sym.replace(/♭/g, 'b').replace(/♯/g, '#'));
  return p ? vchord(p.root, p.iv, p.bass) : null;
}
/** A chart symbol named with the extensions of the voicing that sounds it (owner 2026-12-18, the Extensions switch;
 *  voicing engine extendedSymbol): "G7" + F A B E → "G13"; as written when the voicing adds none. */
export function extName(sym: string, pitches: readonly number[], next?: string): string {
  const c = chordOfSym(sym);
  const n = next ? chordOfSym(next) : null;
  return c ? extendedSymbol(sym, c, pitches, n ? { next: n } : {}) : sym;
}

/** A chord by its parts: the root's pitch class, the quality suffix as written ('', 'm7', '7', '°7'), and the spelling
 *  of the root (12 names from C, chosen by the caller's key rule; default the chart's: flats but F♯). */
export interface ChordParts {
  root: number;
  suffix: string;
  names?: readonly string[];
  /** The root's text when the caller already spelled it (a key-aware name, a substitution's root): wins over `names`. */
  rootName?: string;
  /** A slash bass's pitch class: written "/bass" (spelled by `names`) unless it is the root itself. */
  bass?: number;
}
/**
 * THE chord label (SPEC-PRESENTATION-MODES §6, PM8): every chord symbol text in the app is made here. `sym` is a chart
 * symbol or the chord's parts; `ext` names it with the extensions of the voicing that sounds it (the Extensions switch,
 * extName); `voicing` is a voicing name ("rootless B") put after the symbol, for a take header only (never a cell).
 */
export function chordLabel(sym: string | ChordParts, voicing?: string | null, ext?: { pitches: readonly number[]; next?: string }): string {
  const names = typeof sym === 'string' ? PC : (sym.names ?? PC);
  const pc12 = (n: number): number => ((n % 12) + 12) % 12;
  const base = typeof sym === 'string' ? sym : (sym.rootName ?? names[pc12(sym.root)]) + sym.suffix + (sym.bass !== undefined && pc12(sym.bass) !== pc12(sym.root) ? `/${names[pc12(sym.bass)]}` : '');
  const named = ext ? extName(base, ext.pitches, ext.next) : base;
  return voicing ? `${named} ${voicing}` : named;
}

/** The band's bars of an ear / trading item (its listen windows). */
const bandBar = (drill: Drill, bar: number): boolean => {
  const meter = drill.meter || 4;
  return (drill.listen?.windows ?? []).some(([a, b]) => bar * meter >= a - 1e-6 && bar * meter < b - 1e-6);
};

/** Per bar, the target notes of a target card at the bar's first change ('F/C': the 3rd / the 7th), else null. */
export function barTargets(drill: Drill): (string | null)[] {
  const g = drill.goal.improv;
  const want = g?.cards.map((c) => TARGET_CARDS[c]).find(Boolean);
  const meter = drill.meter || 4;
  const n = drill.chart?.length ?? Math.ceil(drill.beats / meter - 1e-6);
  const out: (string | null)[] = Array.from({ length: n }, () => null);
  if (!g || !want) return out;
  g.spans.forEach((s, i) => {
    const prev = g.spans[i - 1];
    if (prev && prev.root === s.root && prev.iv.join() === s.iv.join()) return;
    const bar = Math.floor(s.at / meter + 1e-6);
    if (bar < n && out[bar] === null) out[bar] = targetPcs(s, want).map(pcName).join('/') || pcName(s.root);
  });
  return out;
}

/**
 * A drill's chart as a chart piece (SPEC-CHART-PLAYER §1.1): `drill.piece` when the drill carries one, else its bar
 * symbols as chords (a bar with none = '%'). Never re-parses a text of its own.
 */
export function drillChartPiece(drill: Drill): Piece {
  if (drill.piece?.layout === 'chart') return drill.piece;
  return chartPieceOfBars(drill.chart ?? [], drill.meter || 4);
}

/** Bars of chord symbols (a bar's chords split it evenly) as a chart piece: the bar grid ScoreView draws and times. */
export function chartPieceOfBars(chart: readonly (string | null | undefined)[], meter: number): Piece {
  const chords: PieceChord[] = [];
  chart.forEach((bar, i) => {
    const toks = (bar ?? '').split(/\s+/).filter(Boolean);
    toks.forEach((sym, k) => chords.push({ bar: i, at: (k * meter) / toks.length, dur: meter / toks.length, sym }));
  });
  return {
    title: '',
    bars: chart.map((_, i) => ({ number: String(i + 1), start: i * meter, beats: meter, sig: [meter, 4] as [number, number] })),
    notes: [],
    fifths: 0,
    source: 'chart',
    layout: 'chart',
    chords,
  };
}

/**
 * The chart's cells, one a bar (SPEC-CHART-PLAYER §1.2: the one cell builder): the chord symbols from `Piece.chords`, the
 * purple corner on a bar the variant changed, and, with the drill the piece belongs to, its ear roles and rule targets,
 * with the take's per-bar result when there is one (`m`).
 */
export function chartCells(piece: Piece, m?: Pick<TakeMetrics, 'improv' | 'landings'> | null, drill?: Drill): ChartCell[] {
  const syms = piece.bars.map((_, i) => (piece.chords ?? []).filter((c) => c.bar === i).map((c) => c.sym).join(' '));
  const changed = new Set(piece.chart?.variant.changed ?? []);
  const targets = drill ? barTargets(drill) : [];
  const cards = drill?.goal.improv?.cards ?? [];
  return syms.map((chord, i) => {
    const role = drill?.listen ? (bandBar(drill, i) ? 'band' : 'you') : undefined;
    const cell: ChartCell = { chord, ...(role ? { role } : {}), ...(changed.has(i) ? { changed: true } : {}) };
    if (role !== 'band' && targets[i]) cell.target = targets[i]!;
    if (m && role !== 'band' && cards.length) {
      const rules = (m.improv ?? []).filter((c) => c.bars?.includes(i)).map((c) => cards.indexOf(c.card) + 1).filter((k) => k > 0);
      const land = m.landings?.find((l) => l.bar === i);
      if (land) cell.landed = land.landed === null ? null : { name: pcName(land.landed), hit: land.hit };
      const judged = rules.length > 0 || !!land || (m.improv ?? []).some((c) => c.total > 0);
      if (judged) cell.tab = { kind: rules.length ? 'bad' : 'ok', rules };
    }
    return cell;
  });
}

/** A drill's cells: its chart piece, its roles and targets, the take's result (chartCells on drillChartPiece). */
export const drillCells = (drill: Drill, m?: Pick<TakeMetrics, 'improv' | 'landings'> | null): ChartCell[] => chartCells(drillChartPiece(drill), m, drill);

/**
 * The scale-rotation sheet's cells (SPEC-CHART-PLAYER §1.9 row 1, extracted from ScaleRotation's LeadSheet): one cell a
 * bar of the chorus — the sounding chords (a substitution replaces the chord as written), the scale under each chord
 * (`note`), the purple corner on a bar that holds a substitution.
 */
export function rotationCells(sheet: Pick<RotationSheet, 'bars' | 'cells'>, chorus: number, lang: 'en' | 'he'): ChartCell[] {
  return Array.from({ length: sheet.bars }, (_, b) => {
    const cs = sheet.cells.filter((c) => c.chorus === chorus && c.bar === b);
    return {
      chord: cs.map((c) => (c.sub ? c.sub.sym : c.sym)).join(' '),
      note: cs.map((c) => `${c.rootName} ${scaleShort(c.mode, lang)}`).join(' · '),
      scales: cs.map((c) => ({ root: c.rootName, name: scaleShort(c.mode, lang), tag: FAM_TAG[c.fam][lang], fam: c.fam })),
      ...(cs.some((c) => c.sub) ? { changed: true } : {}),
    };
  });
}

// ───────────────────────────── note roles (§4.7, live) ─────────────────────────────

/** A played note against the chord sounding: a chord tone, a tension (in the chord's usual scale), or outside it. */
export type NoteRole = 'chord' | 'tension' | 'outside';

/**
 * The role of a pitch over a chord (root pitch class, intervals above it): a chord tone; else a note of the chord's
 * usual chord-scale (ruleCards.autoScale, the engine's own default: dorian on a minor 7th, mixolydian on a dominant,
 * and so on) is a tension; anything else is outside.
 */
export function noteRole(pitch: number, span: { root: number; iv: number[] }): NoteRole {
  const rel = (((pitch - span.root) % 12) + 12) % 12;
  if (span.iv.some((x) => ((x % 12) + 12) % 12 === rel)) return 'chord';
  return MODE_STEPS[chordScales(span.iv)[0]].some((x) => x % 12 === rel) ? 'tension' : 'outside';
}

/** Dots shown under a bar at most (the last ones played). */
export const ROLE_DOTS = 6;

/**
 * Note-role dots per bar (rule-card items, `goal.improv`): each improvised note played so far, by the bar it fell in,
 * against the chord sounding at its beat. Bars with nothing played are empty.
 */
export function noteRoles(drill: Drill, notes: { beat: number; midi: number }[]): NoteRole[][] {
  const g = drill.goal.improv;
  const meter = drill.meter || 4;
  const n = drill.chart?.length ?? Math.ceil(drill.beats / meter - 1e-6);
  const out: NoteRole[][] = Array.from({ length: n }, () => []);
  if (!g?.spans.length) return out;
  for (const x of notes) {
    const bar = Math.floor(x.beat / meter + 1e-6);
    if (bar < 0 || bar >= n) continue;
    const span = g.spans.find((s) => x.beat >= s.at - 1e-6 && x.beat < s.at + s.beats - 1e-6) ?? [...g.spans].reverse().find((s) => s.at <= x.beat + 1e-6);
    if (!span) continue;
    out[bar].push(noteRole(x.midi, span));
  }
  return out.map((r) => r.slice(-ROLE_DOTS));
}

/** "Rules kept 6/8 bars": the player's bars with a result, and how many kept every rule. */
export function rulesKept(cells: ChartCell[]): { kept: number; of: number } | null {
  const judged = cells.filter((c) => c.tab && c.tab.kind !== 'changed');
  return judged.length ? { kept: judged.filter((c) => c.tab!.kind === 'ok').length, of: judged.length } : null;
}
