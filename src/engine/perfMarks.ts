// Performance marks on the staff (owner 2026-12-12, unified engines: ONE shared staff renderer for drills, the piece
// coach, reading and licks). Pure: which marks a drawn line carries, where each one goes, and the legend's list.
//
//   • `ItemPerf`: the marks of one drawn item (a note, a chord, a tied continuation, a rest) — articulations, the dynamic
//     shown at it (only where the level in force changes), the hairpin / slur / pedal span / octave line it is under, its
//     clef.
//   • `perfSpans(items)`: a line's marks as drawable things — dynamics, hairpins, slurs, pedal brackets, 8va / 8vb lines,
//     articulations, clef changes.
//   • `layoutPerf(geo, staff, spans)`: where each one is drawn (SVG units), clear of every note head: articulations on the
//     head side (opposite the stem; voice 2 below), a fermata over the staff, slurs arched over the line's ink, the 8va line
//     above all, the 8vb line, dynamics with hairpins, then the pedal under the staff. Every size is in staff spaces, so
//     the marks scale with the staff. The tests check the boxes against the heads.
//   • `perfKinds(spans)`: the marks a line shows, in the legend's order (the legend lists exactly these).
// The drawing (SVG, text kept Latin and left-to-right inside right-to-left screens) is ui/vfMarks.ts.

import type { OrnKind } from './ornaments';
import type { Dyn, ExpNote } from './drills/types';

export type Clef2 = 'treble' | 'bass';

/** The marks of one drawn item. */
export interface ItemPerf {
  stac?: boolean;
  accent?: boolean;
  ten?: boolean;
  ferm?: boolean;
  /** The dynamic written here (where the level in force changes). */
  dyn?: Dyn;
  /** Under a hairpin. */
  hair?: 'cresc' | 'dim';
  /** Which hairpin of a line it belongs to (two hairpins of one kind in a row stay two: a variation's hairpin span). */
  hairSeg?: number;
  /** A long change written as words (hairNotation). */
  hairText?: 'words' | 'poco';
  /** Under a slur (its id). */
  slur?: number;
  /** Under the sustain pedal: the span's index (a new index where the pedal changes). */
  ped?: number;
  /** Under an octave-shift line: semitones from drawn to sounding (+12 8va, −12 8vb). */
  ott?: number;
  /** The clef the item is written in (a change before it draws a clef). */
  clef?: Clef2;
  /** A rest: inside a hairpin, slur or octave line it neither ends nor extends it. */
  rest?: boolean;
}

export type PerfKind = Dyn | 'cresc' | 'dim' | 'stac' | 'accent' | 'ten' | 'ferm' | 'slur' | 'ped' | 'clef' | '8va' | '8vb' | OrnKind;
/** The legend's order: dynamics soft to loud, hairpins, articulations, slur, pedal, clef, octave lines. */
export const PERF_ORDER: readonly PerfKind[] = ['pp', 'p', 'mp', 'mf', 'f', 'ff', 'cresc', 'dim', 'stac', 'accent', 'ten', 'ferm', 'slur', 'ped', 'clef', '8va', '8vb', 'prall', 'mordent', 'turn', 'trill'];

/**
 * THE notation rule for a change of loudness (docs/RESEARCH-HAIRPIN-SPAN-2026-12-14.md §2.3; Gould, Behind Bars p. 106 as
 * reported; owner 2026-12-14): a hairpin for up to 3 bars on one line; the words "cresc. - - -" / "dim. - - -" for 4–6
 * bars or across a line break; "cresc. poco a poco" above 6 bars (L7–8 only).
 */
export const HAIR_MAX_BARS = 3;
export const WORDS_MAX_BARS = 6;
export function hairNotation(bars: number, crossesLine: boolean, level = 8): 'hairpin' | 'words' | 'poco' {
  if (bars > WORDS_MAX_BARS + 1e-6 && level >= 7) return 'poco';
  if (bars > HAIR_MAX_BARS + 1e-6 || crossesLine) return 'words';
  return 'hairpin';
}

export interface PerfSpans {
  dyn: { i: number; text: Dyn }[];
  hair: { a: number; b: number; kind: 'cresc' | 'dim'; /** Runs on past the line's end. */ open?: boolean; /** Drawn as words (hairNotation). */ text?: 'words' | 'poco'; /** Goes on from the line before: its dashes only, the words were written there. */ cont?: boolean }[];
  slur: { a: number; b: number }[];
  /** `cont`: begins where the span before ends (a pedal change: a notch, no new "Ped."). `open`: goes on past the line. */
  ped: { a: number; b: number; cont?: boolean; open?: boolean }[];
  ott: { a: number; b: number; ott: number }[];
  art: { i: number; kinds: ('stac' | 'accent' | 'ten')[] }[];
  ferm: number[];
  /** A clef drawn before item i (a change inside the line). */
  clef: { i: number; clef: Clef2 }[];
}

/** Runs of consecutive items sharing a value (items without one inside a run — a rest — keep it open; `brk` ends it). */
function runs<T>(items: readonly (ItemPerf | undefined)[], get: (p: ItemPerf | undefined) => T | undefined, same: (a: T, b: T) => boolean = (a, b) => a === b): { a: number; b: number; v: T }[] {
  const out: { a: number; b: number; v: T }[] = [];
  let cur: { a: number; b: number; v: T } | null = null;
  items.forEach((p, i) => {
    const v = get(p);
    if (v === undefined) return; // a rest / unmarked item: neither ends nor extends
    if (cur && same(cur.v, v) && items.slice(cur.b + 1, i).every((q) => !q || q.rest)) {
      cur.b = i;
      return;
    }
    if (cur) out.push(cur);
    cur = { a: i, b: i, v };
  });
  if (cur) out.push(cur);
  return out;
}

/**
 * A line's marks. `openEnd`: what the line's last item is under goes on into the next line (a hairpin, a pedal) — drawn
 * to the staff's end. `prevClef`: the clef the line begins in (a clef change at item 0 is the line's own clef, not drawn).
 */
export function perfSpans(items: readonly (ItemPerf | undefined)[], o: { lineClef?: Clef2; openEnd?: { hair?: boolean; ped?: boolean; /** The hairpin under the line's first item came in from the line before. */ hairIn?: boolean } } = {}): PerfSpans {
  const s: PerfSpans = { dyn: [], hair: [], slur: [], ped: [], ott: [], art: [], ferm: [], clef: [] };
  items.forEach((p, i) => {
    if (!p) return;
    if (p.dyn) s.dyn.push({ i, text: p.dyn });
    const kinds = (['stac', 'ten', 'accent'] as const).filter((k) => p[k]);
    if (kinds.length) s.art.push({ i, kinds });
    if (p.ferm) s.ferm.push(i);
  });
  const last = items.length - 1;
  for (const r of runs(items, (p) => (p?.hair ? `${p.hair}|${p.hairSeg ?? 0}` : undefined))) {
    const open = !!o.openEnd?.hair && r.b === last;
    const cont = !!o.openEnd?.hairIn && items.slice(0, r.a).every((q) => !q || q.rest || !q.hair);
    const w = items.slice(r.a, r.b + 1).find((p) => p?.hairText)?.hairText;
    // one notation rule (hairNotation): words for a long change or one that crosses a line break (both lines' parts)
    const text = w ?? (open || cont ? 'words' : undefined);
    s.hair.push({ a: r.a, b: r.b, kind: r.v.split('|')[0] as 'cresc' | 'dim', ...(open ? { open: true } : {}), ...(text ? { text } : {}), ...(cont ? { cont: true } : {}) });
  }
  // a slur needs two items on the line
  for (const r of runs(items, (p) => p?.slur)) if (r.b > r.a) s.slur.push({ a: r.a, b: r.b });
  // the pedal: a rest under it carries its span index too (the caller marks every item by time), so runs are exact
  const peds = runs(items, (p) => p?.ped);
  peds.forEach((r, k) => s.ped.push({ a: r.a, b: r.b, ...(k > 0 && peds[k - 1].b === r.a - 1 ? { cont: true } : {}), ...(o.openEnd?.ped && r.b === last ? { open: true } : {}) }));
  for (const r of runs(items, (p) => (p?.ott ? p.ott : undefined))) s.ott.push({ a: r.a, b: r.b, ott: r.v });
  let clef = o.lineClef ?? items.find((p) => p?.clef)?.clef;
  items.forEach((p, i) => {
    if (!p?.clef) return;
    if (clef && p.clef !== clef && i > 0) s.clef.push({ i, clef: p.clef });
    clef = p.clef;
  });
  return s;
}

/** The kinds a line shows (legend order). */
export function perfKinds(spans: readonly PerfSpans[]): PerfKind[] {
  const got = new Set<PerfKind>();
  for (const s of spans) {
    for (const d of s.dyn) got.add(d.text);
    for (const h of s.hair) got.add(h.kind);
    for (const a of s.art) for (const k of a.kinds) got.add(k);
    if (s.ferm.length) got.add('ferm');
    if (s.slur.length) got.add('slur');
    if (s.ped.length) got.add('ped');
    if (s.clef.length) got.add('clef');
    for (const o of s.ott) got.add(o.ott > 0 ? '8va' : '8vb');
  }
  return PERF_ORDER.filter((k) => got.has(k));
}

// ---------------------------------------------------------------- the marks of a drill's notes

/**
 * Per note of one staff (the drill's notes of a hand, in time order): the dynamic shown at it — where the level in force
 * changes from the hand's previous note (the first note's own level is shown) — keyed by the note.
 */
export function shownDynamics(ns: readonly ExpNote[]): Map<ExpNote, Dyn> {
  const out = new Map<ExpNote, Dyn>();
  let cur: Dyn | undefined;
  // (a chord's notes share one mark: the first note of the onset shows it, the others are the same level)
  for (const n of [...ns].sort((a, b) => a.beat - b.beat || a.pitch - b.pitch)) {
    if (!n.dynMark || n.dynMark === cur) continue;
    out.set(n, n.dynMark);
    cur = n.dynMark;
  }
  return out;
}

/** The pedal span index at a time (drill beats), or undefined. */
export const pedalAt = (spans: readonly { start: number; end: number }[] | undefined, beat: number): number | undefined => {
  if (!spans) return undefined;
  const i = spans.findIndex((s) => beat >= s.start - 1e-6 && beat < s.end - 1e-6);
  return i >= 0 ? i : undefined;
};

/** One drawn item's marks from its note (null = a rest or a tied continuation: only the spans it lies under). */
export function itemPerf(n: ExpNote | null, o: { dyn?: Dyn; ped?: number; clef?: Clef2; under?: Pick<ExpNote, 'hair' | 'hairSeg' | 'hairText' | 'ott' | 'slur'> }): ItemPerf {
  const p: ItemPerf = {};
  if (n) {
    if (n.stac) p.stac = true;
    if (n.accent) p.accent = true;
    if (n.ten) p.ten = true;
    if (n.ferm) p.ferm = true;
    if (n.hair) p.hair = n.hair;
    if (n.hair && n.hairSeg !== undefined) p.hairSeg = n.hairSeg;
    if (n.hair && n.hairText) p.hairText = n.hairText;
    if (n.slur !== undefined) p.slur = n.slur;
    if (n.ott) p.ott = n.ott;
  } else if (o.under) {
    // a tied continuation stays under its note's hairpin, slur and octave line
    if (o.under.hair) p.hair = o.under.hair;
    if (o.under.hair && o.under.hairSeg !== undefined) p.hairSeg = o.under.hairSeg;
    if (o.under.hair && o.under.hairText) p.hairText = o.under.hairText;
    if (o.under.ott) p.ott = o.under.ott;
    if (o.under.slur !== undefined) p.slur = o.under.slur;
  }
  if (!n && !o.under) p.rest = true;
  if (o.dyn) p.dyn = o.dyn;
  if (o.ped !== undefined) p.ped = o.ped;
  if (o.clef) p.clef = o.clef;
  // (an unmarked note is an empty object, never undefined: a note without a hairpin ends one — only rests bridge)
  return p;
}

/** The kinds a whole drill shows (every hand, every line): the legend under its score. */
export function drillPerfKinds(notes: readonly ExpNote[], pedalMarks?: readonly { start: number; end: number }[]): PerfKind[] {
  const got = new Set<PerfKind>();
  for (const h of ['R', 'L'] as const) {
    const ns = notes.filter((n) => (n.hand ?? 'R') === h).sort((a, b) => a.beat - b.beat);
    for (const d of shownDynamics(ns).values()) got.add(d);
    const def: Clef2 = h === 'L' ? 'bass' : 'treble';
    let clef: Clef2 = ns[0]?.clef ?? def;
    for (const n of ns) {
      if (n.hair) got.add(n.hair);
      if (n.stac) got.add('stac');
      if (n.accent) got.add('accent');
      if (n.ten) got.add('ten');
      if (n.ferm) got.add('ferm');
      if (n.ott) got.add(n.ott > 0 ? '8va' : '8vb');
      const c = n.clef ?? def;
      if (c !== clef) got.add('clef');
      clef = c;
    }
    // a slur needs two notes
    const ids = new Map<number, number>();
    for (const n of ns) if (n.slur !== undefined) ids.set(n.slur, (ids.get(n.slur) ?? 0) + 1);
    if ([...ids.values()].some((c) => c > 1)) got.add('slur');
  }
  if (pedalMarks?.length) got.add('ped');
  return PERF_ORDER.filter((k) => got.has(k));
}

/** The kinds a piece's bars show (ScoreView's legend): its notes as the staff reads them, its pedal inside the bars. */
export function piecePerfKinds(p: { notes: readonly import('./piece/score').PieceNote[]; bars: readonly { start: number; beats: number }[]; pedal?: readonly { start: number; end: number }[]; ornaments?: readonly { beat: number; kind: OrnKind }[] }, from: number, to: number): PerfKind[] {
  const ns = p.notes.filter((n) => n.bar >= from && n.bar <= to);
  const t0 = p.bars[from]?.start ?? 0;
  const t1 = (p.bars[to]?.start ?? t0) + (p.bars[to]?.beats ?? 0);
  const asExp = ns.map((n) => ({ pitch: n.midi, beat: n.start, dur: n.dur, hand: n.hand, ...(DYN_SET.has(n.dyn ?? '') ? { dynMark: n.dyn as Dyn } : {}), ...(n.hair ? { hair: n.hair } : {}), ...(n.staccato ? { stac: true } : {}), ...(n.accent ? { accent: true } : {}), ...(n.tenuto ? { ten: true } : {}), ...(n.fermata ? { ferm: true } : {}), ...(n.slur !== undefined ? { slur: n.slur } : {}), ...(n.clef ? { clef: n.clef } : {}), ...(n.ott ? { ott: n.ott } : {}) }) as ExpNote);
  const ped = (p.pedal ?? []).filter((s) => s.end > t0 + 1e-6 && s.start < t1 - 1e-6);
  // the ornament signs in the range (owner 2026-12-13: each sign gets its legend entry)
  const orn = new Set((p.ornaments ?? []).filter((o) => o.beat >= t0 - 1e-6 && o.beat < t1 - 1e-6).map((o) => o.kind));
  const got = new Set<PerfKind>([...drillPerfKinds(asExp, ped), ...orn]);
  return PERF_ORDER.filter((k) => got.has(k));
}
const DYN_SET = new Set(['pp', 'p', 'mp', 'mf', 'f', 'ff']);

// ---------------------------------------------------------------- layout

/** One drawn item's geometry (SVG units). */
export interface ItemGeo {
  /** Head centre across, and half a head's width. */
  x: number;
  hw: number;
  /** Every head's centre (a chord: several); empty for a rest. */
  heads: number[];
  /** +1 stem up, −1 stem down, 0 none (a whole note, a rest). */
  stem: 1 | -1 | 0;
  /** The stem's far end (y). */
  tip?: number;
  /** Voice 2 of two (stems down): its articulations go below. */
  v2?: boolean;
  /** Something drawn under the staff at this item already (a finger number, a "late" label): its lowest y. */
  below?: number;
  /** The item's whole ink top / bottom when known (accidentals, ledger lines, beams); else from heads and stem. */
  top?: number;
  bottom?: number;
}

export interface StaffGeo {
  /** Top and bottom staff lines (y), the staff space, the music's left and right ends. */
  top: number;
  bottom: number;
  sp: number;
  x0: number;
  x1: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PerfLayout {
  art: { kind: 'stac' | 'accent' | 'ten'; x: number; y: number; below: boolean; box: Box }[];
  ferm: { x: number; y: number; box: Box }[];
  dyn: { x: number; y: number; text: Dyn; size: number; box: Box }[];
  hair: { x0: number; x1: number; y: number; h: number; kind: 'cresc' | 'dim'; box: Box; /** Words in place of the wedge (hairNotation). */ text?: string; size?: number; /** The words' dashes going on from the line before (no words). */ cont?: boolean }[];
  slur: { x0: number; y0: number; x1: number; y1: number; /** The curve's two controls, at one height. */ c0: number; c1: number; cy: number; box: Box; pts: [number, number][] }[];
  ped: { x0: number; x1: number; y: number; text: boolean; cont: boolean; hook: boolean; size: number; box: Box }[];
  ott: { x0: number; x1: number; y: number; text: string; up: boolean; hook: boolean; size: number; box: Box }[];
  clef: { i: number; clef: Clef2 }[];
  /** The extent of everything laid out (y), for the box the staff shows. */
  minY: number;
  maxY: number;
}

/** A head's box (an ellipse ~ 1.3 staff spaces wide, one space tall). */
export const headBox = (x: number, y: number, hw: number, sp: number): Box => ({ x: x - hw, y: y - sp / 2, w: 2 * hw, h: sp });
export const overlaps = (a: Box, b: Box, pad = 0): boolean => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/** The dynamic's drawn width per letter (bold italic serif) as a share of its size. */
const DYN_W: Record<string, number> = { p: 0.55, m: 0.78, f: 0.42 };
export const dynWidth = (t: string, size: number): number => [...t].reduce((a, c) => a + (DYN_W[c] ?? 0.55) * size, 0);

/** The articulations' vertical order from the head out: staccato, tenuto, accent. */
const ART_ORDER: Record<'stac' | 'accent' | 'ten', number> = { stac: 0, ten: 1, accent: 2 };

export function layoutPerf(items: readonly ItemGeo[], staff: StaffGeo, s: PerfSpans): PerfLayout {
  const { sp } = staff;
  const L: PerfLayout = { art: [], ferm: [], dyn: [], hair: [], slur: [], ped: [], ott: [], clef: s.clef, minY: staff.top, maxY: staff.bottom };
  const headTop = (g: ItemGeo) => (g.heads.length ? Math.min(...g.heads) - sp / 2 : staff.top + sp);
  const headBot = (g: ItemGeo) => (g.heads.length ? Math.max(...g.heads) + sp / 2 : staff.bottom - sp);
  // the ink of each item, grown as marks are placed beside it
  const inkTop = items.map((g) => Math.min(g.top ?? Infinity, headTop(g), g.stem === 1 && g.tip !== undefined ? g.tip : Infinity));
  const inkBot = items.map((g) => Math.max(g.bottom ?? -Infinity, headBot(g), g.stem === -1 && g.tip !== undefined ? g.tip : -Infinity, g.below ?? -Infinity));
  const grow = (i: number, b: Box) => {
    inkTop[i] = Math.min(inkTop[i], b.y);
    inkBot[i] = Math.max(inkBot[i], b.y + b.h);
  };
  // a mark inside the staff sits in a space, never on a line
  const inSpace = (y: number, dir: 1 | -1) => {
    if (y <= staff.top - sp * 0.3 || y >= staff.bottom + sp * 0.3) return y;
    const k = (y - staff.top) / sp;
    return Math.abs(k - Math.round(k)) < 0.3 ? staff.top + (Math.round(k) + dir * 0.5) * sp : y;
  };

  // 1. articulations: on the head side (stem up → below; stem down / whole → above; voice 2 → below), stacked outwards
  for (const a of s.art) {
    const g = items[a.i];
    if (!g || !g.heads.length) continue;
    const below = g.v2 ? true : g.stem === 1;
    let y = below ? headBot(g) : headTop(g);
    for (const kind of [...a.kinds].sort((p, q) => ART_ORDER[p] - ART_ORDER[q])) {
      const h = kind === 'stac' ? 0.36 * sp : kind === 'ten' ? 0.22 * sp : 0.62 * sp;
      const w = kind === 'stac' ? 0.36 * sp : kind === 'ten' ? 1.2 * sp : 1.2 * sp;
      const gap = 0.35 * sp;
      let cy = below ? y + gap + h / 2 : y - gap - h / 2;
      cy = inSpace(cy, below ? 1 : -1);
      const box = { x: g.x - w / 2, y: cy - h / 2, w, h };
      L.art.push({ kind, x: g.x, y: cy, below, box });
      grow(a.i, box);
      y = below ? box.y + box.h : box.y;
    }
  }

  // 2. fermatas: over the staff and the item's ink
  for (const i of s.ferm) {
    const g = items[i];
    if (!g) continue;
    const base = Math.min(staff.top - 0.6 * sp, inkTop[i] - 0.5 * sp);
    const box = { x: g.x - 0.9 * sp, y: base - 0.9 * sp, w: 1.8 * sp, h: 0.9 * sp };
    L.ferm.push({ x: g.x, y: base, box });
    grow(i, box);
  }

  // 3. slurs: arched over the line's ink between their ends
  const xEnd = (i: number) => (items[i] ? items[i].x : staff.x1);
  for (const sl of s.slur) {
    const ga = items[sl.a];
    const gb = items[sl.b];
    if (!ga || !gb) continue;
    const pad = 0.55 * sp;
    const x0 = ga.x + 0.2 * sp;
    const x1 = gb.x - 0.2 * sp;
    const span = Math.max(1, x1 - x0);
    // (an end whose neighbours stand higher starts higher itself, at most two spaces: the curve never has to shoot up to them)
    const near = (end: number, ink: number) => {
      let top = ink;
      for (let k = sl.a + 1; k < sl.b; k++) if (Math.abs(items[k].x - end) < Math.max(6 * sp, span / 4)) top = Math.min(top, inkTop[k]);
      return Math.max(ink - 2 * sp, top);
    };
    const y0 = near(x0, Math.min(inkTop[sl.a], staff.bottom)) - pad;
    const y1 = near(x1, Math.min(inkTop[sl.b], staff.bottom)) - pad;
    // owner 2026-12-22 (Czerny op. 599 no. 89: a slur over four bars arched a hand's breadth over the bass and held the staves of
    // the whole piece apart): it rises at its ends and runs flat between them, as engraved — a gentle default arch, raised
    // until the curve clears every item between the ends
    const e = Math.min(0.3 * span, 5 * sp);
    const c0 = x0 + e;
    const c1 = x1 - e;
    const xAt = (t: number) => (1 - t) ** 3 * x0 + 3 * t * (1 - t) ** 2 * c0 + 3 * t * t * (1 - t) * c1 + t ** 3 * x1;
    let cy = Math.min(y0, y1) - Math.min(1.1 * sp, 0.4 * sp + span * 0.04);
    for (let k = sl.a + 1; k < sl.b; k++) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 24; i++) xAt((lo + hi) / 2) < items[k].x ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
      const t = Math.min(0.97, Math.max(0.03, lo));
      cy = Math.min(cy, (inkTop[k] - pad - (1 - t) ** 3 * y0 - t ** 3 * y1) / (3 * t * (1 - t)));
    }
    const pts: [number, number][] = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      pts.push([xAt(t), (1 - t) ** 3 * y0 + 3 * t * (1 - t) * cy + t ** 3 * y1]);
    }
    const ys = pts.map((p) => p[1]);
    const box = { x: x0, y: Math.min(...ys) - 0.15 * sp, w: x1 - x0, h: Math.max(...ys) - Math.min(...ys) + 0.3 * sp };
    L.slur.push({ x0, y0, x1, y1, c0, c1, cy, box, pts });
    for (let k = sl.a; k <= sl.b; k++) inkTop[k] = Math.min(inkTop[k], box.y);
  }

  const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k).filter((k) => items[k]);
  const spanX0 = (a: number) => (items[a] ? items[a].x - items[a].hw - 0.2 * sp : staff.x0);
  const spanX1 = (b: number, open?: boolean) => (open ? staff.x1 : b + 1 < items.length ? Math.max(items[b].x + items[b].hw, xEnd(b + 1) - items[b + 1].hw - 0.5 * sp) : Math.min(staff.x1, items[b].x + items[b].hw + 1.2 * sp));

  // 4. octave lines: 8va over everything in its span, 8vb under its notes
  const ottSize = 1.25 * sp;
  for (const o of s.ott) {
    const ks = range(o.a, o.b);
    if (!ks.length) continue;
    const up = o.ott > 0;
    const x0 = spanX0(o.a);
    const x1 = Math.max(x0 + 2 * sp, (items[o.b]?.x ?? x0) + (items[o.b]?.hw ?? 0) + 0.4 * sp);
    const text = Math.abs(o.ott) >= 24 ? (up ? '15ma' : '15mb') : up ? '8va' : '8vb';
    const y = up ? Math.min(staff.top - 1.6 * sp, ...ks.map((k) => inkTop[k] - 0.8 * sp)) : Math.max(staff.bottom + 1.6 * sp + ottSize, ...ks.map((k) => inkBot[k] + 0.6 * sp + ottSize));
    // up: the text's baseline at y, the dashed line through its middle; down: the same, under the notes
    const box = { x: x0, y: y - ottSize * 0.8, w: x1 - x0, h: ottSize };
    L.ott.push({ x0, x1, y, text, up, hook: true, size: ottSize, box });
    for (const k of ks) grow(k, box);
  }

  // 5. dynamics and hairpins: one lane under the staff and everything drawn under it
  const dynSize = 1.75 * sp;
  if (s.dyn.length || s.hair.length) {
    const all = range(0, items.length - 1);
    const base = Math.max(staff.bottom + 1.9 * sp + 0.3 * dynSize, ...all.map((k) => inkBot[k] + 0.45 * sp + 0.62 * dynSize));
    // a dynamic starts at its head's left edge (centred under a lone head)
    const dynAt = new Map<number, { x0: number; x1: number }>();
    for (const d of s.dyn) {
      const g = items[d.i];
      if (!g) continue;
      const w = dynWidth(d.text, dynSize);
      const x = Math.max(staff.x0, g.x - w / 2);
      const box = { x, y: base - 0.72 * dynSize, w, h: 0.95 * dynSize };
      L.dyn.push({ x, y: base, text: d.text, size: dynSize, box });
      dynAt.set(d.i, { x0: x, x1: x + w });
    }
    for (const h of s.hair) {
      const startDyn = dynAt.get(h.a);
      let x0 = startDyn ? startDyn.x1 + 0.4 * sp : spanX0(h.a);
      let x1 = spanX1(h.b, h.open);
      // a hairpin ends before the next dynamic
      const next = [...dynAt.entries()].filter(([i]) => i > h.a).sort((p, q) => p[0] - q[0])[0];
      if (next && next[1].x0 - 0.4 * sp < x1) x1 = next[1].x0 - 0.4 * sp;
      if (x1 - x0 < 1.5 * sp) {
        x0 = Math.min(x0, x1 - 1.5 * sp);
      }
      const hh = 0.95 * sp;
      const y = base - 0.3 * dynSize;
      const words = h.text && !h.cont ? `${h.kind}.${h.text === 'poco' ? ' poco a poco' : ''}` : undefined;
      L.hair.push({ x0, x1, y, h: hh, kind: h.kind, box: { x: x0, y: y - hh / 2, w: x1 - x0, h: hh }, ...(words ? { text: words, size: 0.75 * dynSize } : {}), ...(h.cont ? { cont: true } : {}) });
    }
    for (const k of all) inkBot[k] = Math.max(inkBot[k], base + 0.25 * dynSize);
  }

  // 6. the pedal: under all of it
  const pedSize = 1.3 * sp;
  if (s.ped.length) {
    const all = range(0, items.length - 1);
    const y = Math.max(staff.bottom + 2.2 * sp, ...all.map((k) => inkBot[k] + 0.6 * sp + pedSize));
    for (const p of s.ped) {
      const x0 = p.cont ? xEnd(p.a) - (items[p.a]?.hw ?? 0) : spanX0(p.a);
      const x1 = spanX1(p.b, p.open);
      const textW = p.cont ? 0 : 2.3 * pedSize;
      const box = { x: x0, y: y - pedSize * 0.85, w: Math.max(x1 - x0, textW), h: pedSize };
      L.ped.push({ x0, x1: Math.max(x1, x0 + textW + 0.4 * sp), y, text: !p.cont, cont: !!p.cont, hook: !p.open, size: pedSize, box });
    }
  }

  const boxes = [...L.art.map((x) => x.box), ...L.ferm.map((x) => x.box), ...L.dyn.map((x) => x.box), ...L.hair.map((x) => x.box), ...L.slur.map((x) => x.box), ...L.ped.map((x) => x.box), ...L.ott.map((x) => x.box)];
  for (const b of boxes) {
    L.minY = Math.min(L.minY, b.y);
    L.maxY = Math.max(L.maxY, b.y + b.h);
  }
  return L;
}

/** Every laid-out mark's box (for the collision tests and the drawing's data hooks). */
export const perfBoxes = (L: PerfLayout): { kind: string; box: Box }[] => [
  ...L.art.map((x) => ({ kind: x.kind, box: x.box })),
  ...L.ferm.map((x) => ({ kind: 'ferm', box: x.box })),
  ...L.dyn.map((x) => ({ kind: x.text, box: x.box })),
  ...L.hair.map((x) => ({ kind: x.kind, box: x.box })),
  ...L.ped.map((x) => ({ kind: 'ped', box: x.box })),
  ...L.ott.map((x) => ({ kind: x.up ? '8va' : '8vb', box: x.box })),
];

/** How much taller a staff box comes out with these marks (units over / under the plain staff box). */
export const perfRoom = (kinds: readonly PerfKind[], sp = 10): { above: number; below: number } => {
  const k = new Set(kinds);
  const above = (k.has('slur') ? 1.2 * sp : 0) + (k.has('8va') ? 2 * sp : 0) + (k.has('ferm') ? 1.2 * sp : 0);
  const dyn = PERF_ORDER.slice(0, 8).some((x) => k.has(x));
  const below = (dyn ? 2.6 * sp : 0) + (k.has('ped') ? 2 * sp : 0) + (k.has('8vb') ? 2 * sp : 0);
  return { above, below };
};
