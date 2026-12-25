// Rule cards (docs/AUDIT-DEPTH-3.md C5, owner 2026-11-14): measurable improvisation rules that ask for the drilled
// vocabulary — Barry Harris's half-step rules, the pivot, each enclosure type, approach notes, triad pairs, pentatonic
// superimposition, "use a lick you learned", guide-tone targeting — plus the owner's wider library (rhythm, motif,
// harmony, shape, touch, instrument). Each card is an analyzer over the played notes: pitch, beat, contour, density.
// Pure. The improv studio (improvRules.ts) and the graded improv drills (soloDrills.ts, analyze.ts) both use it.
//
// Conventions: beats are quarter beats from the chart's first beat; "on the beat" = within 0.15 of a whole beat; a
// phrase is a run of notes with rests shorter than 0.9 beat between them (as in checkRules). "Once every 4 bars" cards
// count the 4-bar windows that have notes in them (total) and the windows where the device was found (ok).

import { chordScales } from './voicing';
import { MODE_STEPS } from './modes';
import type { ParsedChart } from './charts';
import { LICKS, lickById, type Lick } from './licks';
import { findLick, qualityOfIntervals, type ChartSpan, type ImpNote, type LickHit } from './lickDetect';
import { TRIAD_PAIRS, pairTriads } from './theoryPlay';
import { tfTake, type TfRule } from './improv/timeFeel';
import { graceTargets } from './improv/graces';

type Bi = { en: string; he: string };

/** One played note: beat from the chart's first beat (quarter beats), length in beats, MIDI; velocity / string when known. */
export interface CNote {
  beat: number;
  dur: number;
  midi: number;
  vel?: number;
  string?: number;
}
/** One chord of the chart in beats: root pitch class, intervals above the root (as parseChart gives them). */
export interface CSpan {
  at: number;
  beats: number;
  root: number;
  iv: number[];
}
export interface CardOpt {
  /** Piano duo: notes below this pitch are the left hand. */
  split?: number;
  /** use-lick: the licks that count (default the whole library). */
  lickIds?: string[];
  /** SPEC-LICKS-IN-IMPROV (phase 4): the player's pool (vocab.lickPool) — use-lick and lick-every-4 count these. */
  licks?: Lick[];
  /** todays-lick: the lick of the day. */
  today?: Lick;
  /** lick-new-key (phase 8): per lick, the keys it is closed in (vocab.closedKeys) — a use elsewhere is a new key. */
  closedKeys?: Record<string, number[]>;
  /** The lick cards' timing tolerance for a clean use (beats; lickDetect.lickTimingTol by the tier). */
  lickTol?: number;
  /** The clave cards (SPEC-STYLE-FOCUS §4): the clave direction of the band (default 2-3); the chart's first bar starts the cycle. */
  clave?: '23' | '32';
  /** quote-head: the tune's melody (beats, MIDI). */
  melody?: { beat: number; midi: number }[];
  /**
   * B11d (REVIEW-IMPROV-LADDER §5.3 item 5): the device duties' window, N bars (default 4) or 'chord' (every new chord).
   * N falls with the level: 8 at L2–5, 4 at L6, 2 at L7, every chord at L8 (constraintParams in variationAxes.ts).
   */
  every?: number | 'chord';
  /** B11c density contrast: bars per block (1:1, 2:2), the onsets a dense bar needs, and (L6+) an unbroken eighth line. */
  density?: { block: 1 | 2; dense: number; unbroken?: boolean };
  /** B11 colour-notes: the colour pitch classes of the scale shown over each dominant / tonic span (stageGen B6 spans). */
  colour?: { at: number; beats: number; pcs: number[] }[];
  /** SPEC-VARIATION-STEPS §9: beats per chorus (reg-octave, pool-three judge each chorus; default the whole take). */
  chorusBeats?: number;
  /** §9.7 dyn-p / dyn-f: the device's velocity bands (analyze.ts velocityBand on its calibration). Absent: not scored. */
  velBand?: { p: [number, number]; f: [number, number] };
  /** §10 time feel: the session baseline's mean on-beat offset (ms, + = late; the stored delay added back). Absent: 0, the
   *  click itself (the studio, on notes already corrected). */
  tfBase?: number;
  /** §10.2: the line's raw beat positions (not swing-straightened; the stored delay added back) for the time-feel cards.
   *  Absent: the notes' own beats. */
  raw?: number[];
  /** Each of `notes`' beats as played, before a swing item's off-beats were straightened (double-bar: straight 16ths). */
  played?: number[];
  /** SPEC-IMPROV-FOLD §14 (owner 2026-12-20): the scale shown over each chord (the lead sheet's rotating scale, pitch
   *  classes) — the both-hands cards count a sixth or a tenth inside it, "Inside the changes" reads it. Absent: the chord's default scale. */
  scales?: { at: number; beats: number; pcs: number[] }[];
  /** The studio's rules (STUDIO_CARDS): the chart's own chorus (its chords in beats from 0, its length), repeated through the
   *  take as the studio read it (checkRules sets it). Absent: the spans are one long chart. */
  cycle?: { spans: CSpan[]; beats: number };
}
export interface CardCtx {
  notes: CNote[];
  spans: CSpan[];
  meter: number;
  bpm: number;
  opt?: CardOpt;
}
export interface CardCheck {
  ok: number;
  total: number;
  /** Beats where the card was broken (the studio's bar map). */
  miss?: number[];
}
export type CardFam = 'vocab' | 'note' | 'interval' | 'rhythm' | 'shape' | 'touch' | 'inst';
export interface CardDef {
  id: string;
  fam: CardFam;
  name: Bi;
  how: Bi;
  /** 1 easy … 5 hard (the studio's dots). */
  level: number;
  /** Path difficulty (700–1900) where the card is first asked for. */
  diff: number;
  /** Share of `ok / total` needed to keep the card (count cards: total = needed occurrences). */
  pass: number;
  /** What the analyzer needs beyond pitch and time: MIDI velocity, the string, the hand split, a melody. */
  needs?: 'velocity' | 'string' | 'split' | 'melody' | 'timing';
  check: (ctx: CardCtx) => CardCheck;
}

// ───────────────────────────── music helpers ─────────────────────────────

/** The line's notes for the ornament readers: the right hand's when a split is known (every note's length kept). */
const orn = (ctx: CardCtx): CNote[] => ctx.notes.filter((n) => n.dur > 0 && (ctx.opt?.split === undefined || n.midi >= ctx.opt.split)).slice().sort((a, b) => a.beat - b.beat || a.midi - b.midi);
/** The blue-third attempts over a dominant (blue-crush): a minor 3rd moving up a half step to the major 3rd within a beat;
 *  ok when the minor 3rd is a grace of it (crushed). */
export function blueCrushes(ctx: CardCtx): { ok: boolean; beat: number }[] {
  const ns = orn(ctx);
  const gr = graceTargets(ns, ctx.bpm);
  const out: { ok: boolean; beat: number }[] = [];
  ns.forEach((m, j) => {
    const s = spanOfNote(ctx, m);
    if (!s || !isDom(s.iv) || relOf(m, s) !== 4) return;
    // the minor 3rd just before (or with) it, a half step below
    const i = ns.findIndex((p, k) => k !== j && Math.round(m.midi) - Math.round(p.midi) === 1 && p.beat <= m.beat + 0.03 && m.beat - p.beat <= 1 && !ns.some((q, l) => l !== k && l !== j && q.beat > p.beat + 0.01 && q.beat < m.beat - 0.01));
    if (i < 0) return;
    out.push({ ok: gr[i] === j, beat: m.beat });
  });
  return out;
}
/**
 * A chromatic grace from below into a chord tone on a strong beat (the bebop ornament; detection only, owner 2026-12-21:
 * its rule card waits for a verified source, SPEC-IMPROV-FOLD §15.4). Each chromatic grace from below is an attempt; it is
 * kept when its note is a chord tone on beat 1 or 3 (the bar's strong beats; 1 in 3/4).
 */
export function bopGraces(ctx: CardCtx): { ok: boolean; beat: number }[] {
  const ns = orn(ctx);
  const gr = graceTargets(ns, ctx.bpm);
  const out: { ok: boolean; beat: number }[] = [];
  ns.forEach((g, i) => {
    const j = gr[i];
    if (j < 0 || Math.round(ns[j].midi) - Math.round(g.midi) !== 1) return;
    const m = ns[j];
    const b = Math.round(m.beat);
    const strong = onBeat(m.beat) && (ctx.meter === 3 ? b % 3 === 0 : b % ctx.meter === 0 || (ctx.meter === 4 && b % 4 === 2));
    out.push({ ok: strong && isChordTone(ctx, m), beat: m.beat });
  });
  return out;
}

const mod12 = (n: number): number => ((Math.round(n) % 12) + 12) % 12;
const EPS = 1e-6;


/** The basic chord tones (relative pitch classes): root, 3rd, 5th, 7th (each may be missing). */
export function tonesOf(iv: number[]): { root: number; third?: number; fifth?: number; seventh?: number } {
  const m = iv.map((x) => x % 12);
  const third = m.find((x) => x === 3 || x === 4) ?? (m.includes(5) ? 5 : m.includes(2) ? 2 : undefined);
  const fifth = m.find((x) => x === 7 || x === 6 || x === 8);
  const seventh = m.find((x) => x === 10 || x === 11) ?? (m.includes(9) && (m.includes(3) || m.includes(4)) ? 9 : undefined);
  return { root: 0, third, fifth, seventh };
}
const basicOf = (iv: number[]): number[] => {
  const t = tonesOf(iv);
  return [t.root, t.third, t.fifth, t.seventh].filter((x): x is number => x !== undefined);
};
const scaleOf = (iv: number[]): number[] => [...new Set(MODE_STEPS[chordScales(iv)[0]].map((x) => x % 12))];
const isDom = (iv: number[]): boolean => {
  const t = tonesOf(iv);
  return t.third === 4 && t.seventh === 10;
};
const isMinor7 = (iv: number[]): boolean => {
  const t = tonesOf(iv);
  return t.third === 3 && t.fifth === 7;
};
const relOf = (n: CNote, s: CSpan): number => mod12(n.midi - s.root);
const sameChord = (a: CSpan, b: CSpan): boolean => a.root === b.root && a.iv.join() === b.iv.join();

function spanAt(ctx: CardCtx, beat: number): CSpan | null {
  for (const s of ctx.spans) if (beat >= s.at - EPS && beat < s.at + s.beats - EPS) return s;
  return null;
}
/** A note a hair early — up to this share of a beat — belongs to the chord it anticipates: the pass rules here and the colours
 *  of the notes played (improv/stageMeasure.ts classifyNotes) read the same chord (2026-12-23: they did not). */
export const EARLY_BEATS = 0.15;
/** The span of a note (EARLY_BEATS). */
const spanOfNote = (ctx: CardCtx, n: CNote): CSpan | null => spanAt(ctx, n.beat + EARLY_BEATS) ?? spanAt(ctx, n.beat);
const frac = (b: number): number => b - Math.floor(b);
const onBeat = (b: number): boolean => frac(b) < 0.15 || frac(b) > 0.85;
const isChordTone = (ctx: CardCtx, n: CNote): boolean => {
  const s = spanOfNote(ctx, n);
  if (!s) return false;
  const r = relOf(n, s);
  return basicOf(s.iv).includes(r) || s.iv.map((x) => x % 12).includes(r);
};
const sorted = (ctx: CardCtx): CNote[] => ctx.notes.filter((n) => n.dur > 0).slice().sort((a, b) => a.beat - b.beat || a.midi - b.midi);
/** Single-line view: one note per onset (the highest of a chord), for line-shape cards. */
function line(ctx: CardCtx): CNote[] {
  const out: CNote[] = [];
  for (const n of sorted(ctx)) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.beat - n.beat) < 0.08) {
      if (n.midi > last.midi) out[out.length - 1] = n;
    } else out.push(n);
  }
  return out;
}
function phrases(ns: CNote[]): CNote[][] {
  const out: CNote[][] = [];
  for (const n of ns) {
    const last = out[out.length - 1];
    if (last) {
      const p = last[last.length - 1];
      if (n.beat - (p.beat + p.dur) <= 0.9) {
        last.push(n);
        continue;
      }
    }
    out.push([n]);
  }
  return out;
}
/** Consecutive (legato-ish) neighbours: the next note starts within a beat of the last one ending. */
const linked = (a: CNote, b: CNote): boolean => b.beat - (a.beat + a.dur) <= 1 + EPS && b.beat > a.beat;
const barsOf = (ctx: CardCtx, ns: CNote[]): number => {
  const end = Math.max(0, ...ctx.spans.map((s) => s.at + s.beats), ...ns.map((n) => n.beat + n.dur));
  return Math.max(1, Math.ceil(end / ctx.meter - EPS));
};
const barOf = (ctx: CardCtx, b: number): number => Math.floor(b / ctx.meter + 1e-6);
const ivs = (ns: CNote[]): number[] => ns.slice(1).map((n, i) => Math.round(n.midi) - Math.round(ns[i].midi));

/** Count cards: each window with notes needs one hit (a hit is the beat where the device ends). The window is 4 bars,
 *  or the duty's N bars (opt.every), or each new chord ('chord'). */
function perWindow(ctx: CardCtx, ns: CNote[], hits: number[]): CardCheck {
  if (ctx.opt?.every === 'chord') {
    const items: { ok: boolean; beat: number }[] = [];
    for (const s of changes(ctx)) {
      const end = s.at + s.beats;
      if (!ns.some((n) => n.beat >= s.at - 0.25 && n.beat < end - 0.25)) continue;
      items.push({ ok: hits.some((b) => b >= s.at - 0.25 && b < end - 0.25), beat: s.at });
    }
    return tally(items);
  }
  const win = (typeof ctx.opt?.every === 'number' && ctx.opt.every > 0 ? ctx.opt.every : 4) * ctx.meter;
  const used = new Set(ns.map((n) => Math.floor(n.beat / win + 1e-6)));
  const got = new Set(hits.map((b) => Math.floor(b / win + 1e-6)));
  let ok = 0;
  const miss: number[] = [];
  for (const w of used) {
    if (got.has(w)) ok++;
    else miss.push(w * win);
  }
  return { ok, total: used.size, miss };
}
/** Tally per-item results. */
function tally(items: { ok: boolean; beat: number }[]): CardCheck {
  return { ok: items.filter((x) => x.ok).length, total: items.length, miss: items.filter((x) => !x.ok).map((x) => x.beat) };
}
/** The chord changes (a new chord, not a repeat of the same one). */
export const changesOf = (spans: readonly CSpan[]): CSpan[] => spans.filter((s, i) => i === 0 || !sameChord(s, spans[i - 1]));
const changes = (ctx: CardCtx): CSpan[] => changesOf(ctx.spans);
/** How far from a chord change a note still counts as landed on it (beats, each way). */
export const LAND_WINDOW = 0.25;
/** The note heard at a chord change: one starting within a quarter beat of it, or one held across it. */
function atChange(ns: CNote[], at: number): CNote | null {
  const near = ns.filter((n) => Math.abs(n.beat - at) <= LAND_WINDOW).sort((a, b) => Math.abs(a.beat - at) - Math.abs(b.beat - at));
  if (near.length) return near[0];
  return ns.find((n) => n.beat < at && n.beat + n.dur > at + 0.1) ?? null;
}
/**
 * Target cards (COURSE-FEEDBACK-UI §4.7): the chord tones a card asks for at each change — printed under the chord
 * before the take ("→ E"), and the note really landed on after it.
 */
export const TARGET_CARDS: Record<string, ('third' | 'seventh')[]> = { 'guide-target': ['third', 'seventh'], 'three-on-one': ['third'] };
/** The note heard at each chord change (null: a rest there), with the change's chord. */
export function changeLandings(ctx: CardCtx): { at: number; span: CSpan; landed: CNote | null }[] {
  const ns = line(ctx);
  return changes(ctx).map((s) => ({ at: s.at, span: s, landed: atChange(ns, s.at) }));
}
/** The cards that ask for a note at each chord change, and which: semitones over the chord's root. The cards' own checks read it, and
 *  so do the landing marks on the staff (landing.ts): what is marked is what is graded. */
export const LAND_CARDS: Readonly<Record<string, (iv: number[]) => number[]>> = {
  'target-ct': basicOf,
  'guide-target': (iv) => [tonesOf(iv).third, tonesOf(iv).seventh].filter((x): x is number => x !== undefined),
  'three-on-one': (iv) => [tonesOf(iv).third].filter((x): x is number => x !== undefined),
};
/** What a landing card asks for over a chord (absolute pitch classes). */
export const landAsk = (card: string, s: Pick<CSpan, 'root' | 'iv'>): number[] => (LAND_CARDS[card]?.(s.iv) ?? []).map((x) => mod12(x + s.root));
/** Did each change get one of its card's notes? */
const landCheck = (card: string) => (ctx: CardCtx): CardCheck => eachChange(ctx, (n, s) => landAsk(card, s).includes(mod12(n.midi)));
/** The target pitch classes of a chord for a target card (absolute, 0–11). */
export function targetPcs(span: Pick<CSpan, 'root' | 'iv'>, want: ('third' | 'seventh')[]): number[] {
  const t = tonesOf(span.iv);
  return want.map((w) => t[w]).filter((x): x is number => x !== undefined).map((x) => mod12(span.root + x));
}
/** Judge the note at every chord change (changes where nothing sounds are not judged: a rest). */
function eachChange(ctx: CardCtx, ok: (n: CNote, s: CSpan) => boolean, ns = line(ctx)): CardCheck {
  const items: { ok: boolean; beat: number }[] = [];
  for (const s of changes(ctx)) {
    const n = atChange(ns, s.at);
    if (n) items.push({ ok: ok(n, s), beat: s.at });
  }
  return tally(items);
}
/** Notes per span (by onset). */
function bySpan(ctx: CardCtx, ns: CNote[]): { s: CSpan; ns: CNote[] }[] {
  return ctx.spans.map((s) => ({ s, ns: ns.filter((n) => spanOfNote(ctx, n) === s) })).filter((x) => x.ns.length > 0);
}

// ───────────────────────────── enclosures (bebopVocab leadIn) ─────────────────────────────

type EncId = 'enc-ab' | 'enc-ba' | 'enc-step' | 'enc-bebop' | 'enc-delayed';
/** The notes before a target for each enclosure type (bebopVocab.ts leadIn); `scale` = pitch classes of the chord scale. */
function encLead(id: EncId, T: number, scale: number[]): number[][] {
  switch (id) {
    case 'enc-ab':
      return [[T + 1, T - 1]];
    case 'enc-ba':
      return [[T - 1, T + 1]];
    case 'enc-step':
      // the scale step above (a half or whole step), then the half step below
      return [T + 1, T + 2].filter((p) => scale.includes(mod12(p))).map((p) => [p, T - 1]);
    case 'enc-bebop':
      return [[T + 2, T + 1, T - 1]];
    case 'enc-delayed':
      return [[T + 1, T - 1, T - 2, T - 1]];
  }
}
function encHits(ctx: CardCtx, id: EncId): number[] {
  const ns = line(ctx);
  const hits: number[] = [];
  ns.forEach((T, i) => {
    if (!onBeat(T.beat) || !isChordTone(ctx, T)) return;
    const s = spanOfNote(ctx, T)!;
    const sc = [...new Set([...scaleOf(s.iv), ...s.iv.map((x) => x % 12)])].map((x) => mod12(x + s.root));
    for (const lead of encLead(id, Math.round(T.midi), sc)) {
      const k = lead.length;
      if (i < k) continue;
      const prev = ns.slice(i - k, i + 1);
      if (prev.slice(0, k).every((n, j) => Math.round(n.midi) === lead[j]) && prev.every((n, j) => j === 0 || linked(prev[j - 1], n))) {
        hits.push(T.beat);
        return;
      }
    }
  });
  return hits;
}

// ───────────────────────────── the cards ─────────────────────────────

const enc = (id: EncId, name: Bi, how: Bi, level: number, diff: number): CardDef => ({
  id,
  fam: 'vocab',
  name,
  how,
  level,
  diff,
  pass: 0.75,
  check: (ctx) => perWindow(ctx, line(ctx), encHits(ctx, id)),
});

const PENT_MAJ = [0, 2, 4, 7, 9];
const PENT_MIN = [0, 3, 5, 7, 10];
/** Superimposed pentatonics per chord family: [semitones above the root, major?]. */
function superPents(iv: number[]): number[][] {
  const q = qualityOfIntervals(iv);
  const pent = (on: number, maj: boolean) => (maj ? PENT_MAJ : PENT_MIN).map((x) => mod12(x + on));
  if (q === 'maj7' || q === '6') return [pent(7, true), pent(2, true)];
  if (q === 'm7' || q === 'm6') return [pent(7, false), pent(2, false)];
  if (q === '7') return [pent(2, true)];
  if (q === 'alt' || q === 'hd7') return [pent(3, false)];
  return [];
}

/** The right hand's onset groups (notes within 40 ms, at least 0.05 beat, sound together), low to high, with the chord under them. */
function chordGroups(ctx: CardCtx): { beat: number; ns: CNote[]; s: CSpan | null }[] {
  const split = ctx.opt?.split;
  const tol = Math.max(0.05, (0.04 * ctx.bpm) / 60);
  const out: { beat: number; ns: CNote[]; s: CSpan | null }[] = [];
  for (const n of sorted(ctx)) {
    if (split !== undefined && n.midi < split) continue;
    const last = out[out.length - 1];
    if (last && Math.abs(last.beat - n.beat) <= tol + EPS) last.ns.push(n);
    else out.push({ beat: n.beat, ns: [n], s: null });
  }
  for (const g of out) {
    g.ns.sort((a, b) => a.midi - b.midi);
    g.s = spanOfNote(ctx, g.ns[0]);
  }
  return out;
}
/** Block chords: every onset ≥ 3 notes, all chord tones (`sevenths`: the 3rd and the 7th among them). */
const blockCard = (id: string, name: Bi, how: Bi, level: number, diff: number, sevenths: boolean): CardDef => ({
  id, fam: 'inst', name, how, level, diff, pass: 0.85,
  check: (ctx) =>
    tally(
      chordGroups(ctx).map((g) => {
        if (g.ns.length < 3 || !g.s || !g.ns.every((n) => isChordTone(ctx, n))) return { ok: false, beat: g.beat };
        if (!sevenths) return { ok: true, beat: g.beat };
        const t = tonesOf(g.s.iv);
        const rs = new Set(g.ns.map((n) => relOf(n, g.s!)));
        return { ok: t.third !== undefined && t.seventh !== undefined && rs.has(t.third) && rs.has(t.seventh), beat: g.beat };
      }),
    ),
});
/** Dyads: every onset exactly two notes, their interval (semitones) in `set`, both in the chord's scale (or chord tones). */
const dyadCard = (id: string, name: Bi, how: Bi, level: number, diff: number, set: number[]): CardDef => ({
  id, fam: 'inst', name, how, level, diff, pass: 0.85,
  check: (ctx) => {
    const kinds = new Set<number>();
    const items = chordGroups(ctx).map((g) => {
      if (g.ns.length !== 2 || !g.s) return { ok: false, beat: g.beat };
      const d = Math.round(g.ns[1].midi) - Math.round(g.ns[0].midi);
      const sc = new Set([...scaleOf(g.s.iv), ...g.s.iv.map((x) => x % 12)]);
      const ok = set.includes(d) && g.ns.every((n) => sc.has(relOf(n, g.s!)));
      if (ok) kinds.add(d === 3 || d === 4 ? 3 : d === 8 || d === 9 ? 6 : d);
      return { ok, beat: g.beat };
    });
    const c = tally(items);
    // mixed dyads: at least two interval kinds
    return set.length > 3 && kinds.size < 2 && items.length ? { ok: c.ok, total: c.total + 1, miss: [...(c.miss ?? []), items[0].beat] } : c;
  },
});

// ---- SPEC-IMPROV-FOLD §14 (owner 2026-12-20): the hands in improvisation. MIDI has no hand: the hand is read from the
// register (the lower note of a pair is the left hand's; a line from middle C down is the left hand's), as the
// transcript's inferHands does. Notes sound together when their onsets are within HANDS_TOGETHER_MS (twice the analyzer's
// loosest hands-together limit, 30 ms, analyze.ts thresholds), at least 0.05 beat.
export const HANDS_TOGETHER_MS = 60;
/** The onset groups of the whole take (both hands), low to high. */
function handGroups(ctx: CardCtx): { beat: number; ns: CNote[] }[] {
  const tol = Math.max(0.05, (HANDS_TOGETHER_MS / 1000) * (ctx.bpm / 60));
  const out: { beat: number; ns: CNote[] }[] = [];
  for (const n of sorted(ctx)) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.ns[0].beat - n.beat) <= tol + EPS) last.ns.push(n);
    else out.push({ beat: n.beat, ns: [n] });
  }
  for (const g of out) g.ns.sort((a, b) => a.midi - b.midi);
  return out;
}
/** The scale shown over a beat (opt.scales), else the chord's default scale; pitch classes. */
function scalePcsAt(ctx: CardCtx, beat: number): number[] | null {
  const shown = ctx.opt?.scales?.find((s) => beat >= s.at - EARLY_BEATS - EPS && beat < s.at + s.beats - EARLY_BEATS - EPS);
  if (shown) return shown.pcs.map(mod12);
  const s = spanAt(ctx, beat + EARLY_BEATS) ?? spanAt(ctx, beat);
  return s ? [...new Set([...scaleOf(s.iv), ...s.iv.map((x) => x % 12)])].map((x) => mod12(x + s.root)) : null;
}
/** Scale steps from `lo` up to `hi` inside a seven-note scale (a 6th = 5, a 10th = 9, an octave = 7); null when either
 *  note is outside the scale or the scale is not seven notes. */
export function diatonicSteps(lo: number, hi: number, pcs: readonly number[]): number | null {
  const set = new Set(pcs.map(mod12));
  if (set.size !== 7 || !set.has(mod12(lo)) || !set.has(mod12(hi))) return null;
  let n = 0;
  for (let p = Math.round(lo) + 1; p <= Math.round(hi); p++) if (set.has(mod12(p))) n++;
  return n;
}
export type HandsInterval = 'octave' | 'sixth' | 'tenth';
/** Is a pair (low, high) the hands' interval? An octave (or two); a sixth (simple or an octave higher) or a tenth counted
 *  inside the scale shown over the chord — major or minor as the scale gives it, never a fixed semitone count. A scale
 *  that is not seven notes (a pentatonic, a bebop scale): both notes in it and the sixth's or tenth's semitones. */
export function handsPairOk(lo: number, hi: number, iv: HandsInterval, pcs: readonly number[] | null): boolean {
  const d = Math.round(hi) - Math.round(lo);
  if (iv === 'octave') return d === 12 || d === 24;
  if (!pcs) return false;
  const st = diatonicSteps(lo, hi, pcs);
  if (st !== null) return iv === 'sixth' ? st === 5 || st === 12 : st === 9;
  const set = new Set(pcs.map(mod12));
  if (set.size === 7 || !set.has(mod12(lo)) || !set.has(mod12(hi))) return false;
  return iv === 'sixth' ? [8, 9, 20, 21].includes(d) : [15, 16].includes(d);
}
/** The same line in both hands: every onset two notes (the left hand's below), at the interval. */
const handsCard = (id: string, iv: HandsInterval, name: Bi, how: Bi, level: number, diff: number): CardDef => ({
  id, fam: 'inst', name, how, level, diff, pass: 0.8,
  check: (ctx) => tally(handGroups(ctx).map((g) => ({ ok: g.ns.length === 2 && handsPairOk(g.ns[0].midi, g.ns[1].midi, iv, scalePcsAt(ctx, g.beat)), beat: g.beat }))),
});
/** The highest note the left-hand line may reach: middle C. */
export const LH_LINE_TOP = 60;

/** The linked moves of the line (semitones, signed), each with the move before it in the same phrase (0 after a rest). */
function moves(ctx: CardCtx): { mv: number; prev: number; beat: number }[] {
  const ns = line(ctx);
  const out: { mv: number; prev: number; beat: number }[] = [];
  let prev = 0;
  for (let i = 1; i < ns.length; i++) {
    if (!linked(ns[i - 1], ns[i])) {
      prev = 0;
      continue;
    }
    const mv = Math.round(ns[i].midi) - Math.round(ns[i - 1].midi);
    out.push({ mv, prev, beat: ns[i].beat });
    prev = mv;
  }
  return out;
}
/** An interval card: every linked move's size (semitones) passes `ok`. */
const ivCard = (id: string, name: Bi, how: Bi, level: number, diff: number, pass: number, ok: (d: number) => boolean): CardDef => ({
  id, fam: 'interval', name, how, level, diff, pass,
  check: (ctx) => tally(moves(ctx).map((m) => ({ ok: ok(Math.abs(m.mv)), beat: m.beat }))),
});
/** A move card: a move judged against the move before it (`null`: not judged). */
const moveCard = (id: string, name: Bi, how: Bi, level: number, diff: number, pass: number, ok: (prev: number, mv: number) => boolean | null): CardDef => ({
  id, fam: 'interval', name, how, level, diff, pass,
  check: (ctx) => {
    const items: { ok: boolean; beat: number }[] = [];
    for (const m of moves(ctx)) {
      const r = ok(m.prev, m.mv);
      if (r !== null) items.push({ ok: r, beat: m.beat });
    }
    return tally(items);
  },
});
/** Skip one way, step back (dir +1: leaps up, steps down). Each leap is one item: the right way, and the next move a step back. */
const skipCard = (id: string, name: Bi, how: Bi, dir: 1 | -1): CardDef => ({
  id, fam: 'interval', name, how, level: 2, diff: 1200, pass: 0.75,
  check: (ctx) => {
    const ms = moves(ctx);
    const items: { ok: boolean; beat: number }[] = [];
    ms.forEach((m, i) => {
      if (Math.abs(m.mv) < 3) return;
      const nx = ms[i + 1];
      const back = !!nx && nx.prev === m.mv && Math.abs(nx.mv) >= 1 && Math.abs(nx.mv) <= 2 && Math.sign(nx.mv) === -dir;
      items.push({ ok: Math.sign(m.mv) === dir && back, beat: m.beat });
    });
    return tally(items);
  },
});

const CARDS: CardDef[] = [
  // ---- vocabulary
  {
    id: 'harris',
    fam: 'vocab',
    name: { en: 'Barry Harris rules', he: 'החוקים של בארי האריס' },
    how: { en: 'Chord tones on the beats; between them scale tones, or a half step into the next note.', he: 'צלילי אקורד על הפעמות; ביניהם צלילי סולם, או חצי טון אל הצליל הבא.' },
    level: 3,
    diff: 1450,
    pass: 0.85,
    check: (ctx) => {
      const ns = line(ctx);
      return tally(
        ns.map((n, i) => {
          const s = spanOfNote(ctx, n);
          if (!s) return { ok: false, beat: n.beat };
          if (onBeat(n.beat)) return { ok: isChordTone(ctx, n), beat: n.beat };
          // B5 W3 (SPEC-PRACTICE-BY-SUBAREA §5.3, Harris: no modes): off the beat a chord tone, or a note that moves by a
          // step or a half step into the next chord tone — never a scale tone on its own (no mode basis)
          if (isChordTone(ctx, n)) return { ok: true, beat: n.beat };
          const nx = ns[i + 1];
          const gap = nx ? Math.abs(Math.round(nx.midi) - Math.round(n.midi)) : 0;
          return { ok: !!nx && linked(n, nx) && (gap === 1 || gap === 2) && isChordTone(ctx, nx), beat: n.beat };
        }),
      );
    },
  },
  {
    id: 'pivot',
    fam: 'vocab',
    name: { en: 'Play a pivot', he: 'לנגן פיבוט' },
    how: { en: 'Once every 4 bars: a chord tone on top, drop a 6th to the next chord tone, climb.', he: 'פעם בכל 4 תיבות: צליל אקורד למעלה, ירידה של סקסטה לצליל האקורד הבא, וטיפוס.' },
    level: 4,
    diff: 1560,
    pass: 0.75,
    check: (ctx) => {
      const ns = line(ctx);
      const hits: number[] = [];
      for (let i = 0; i + 3 < ns.length; i++) {
        const q = ns.slice(i, i + 4);
        const s = spanOfNote(ctx, q[0]);
        if (!s || q.some((n) => spanOfNote(ctx, n) !== s || !isChordTone(ctx, n))) continue;
        if (!q.every((n, j) => j === 0 || linked(q[j - 1], n))) continue;
        const m = q.map((n) => Math.round(n.midi));
        const drop = m[0] - m[1];
        // a 6th (8 / 9) from the root, 3rd or 5th on top; a 7th (10 / 11) with the 7th on top (rotation 3)
        if (drop >= 8 && drop <= 11 && m[1] < m[2] && m[2] < m[3] && m[3] <= m[0] + 1 && m[3] - m[1] <= 9) hits.push(q[3].beat);
      }
      return perWindow(ctx, ns, hits);
    },
  },
  enc('enc-ab', { en: 'Enclose: above, below', he: 'כיתור: מעל, מתחת' }, { en: 'Once every 4 bars: half step above, half step below, the chord tone on the beat.', he: 'פעם בכל 4 תיבות: חצי טון מעל, חצי טון מתחת, צליל האקורד על הפעמה.' }, 3, 1380),
  enc('enc-ba', { en: 'Enclose: below, above', he: 'כיתור: מתחת, מעל' }, { en: 'Once every 4 bars: half step below, half step above, the chord tone on the beat.', he: 'פעם בכל 4 תיבות: חצי טון מתחת, חצי טון מעל, צליל האקורד על הפעמה.' }, 3, 1380),
  enc('enc-step', { en: 'Enclose: scale step above', he: 'כיתור: צעד סולם מעל' }, { en: 'Once every 4 bars: the scale step above, the half step below, the chord tone.', he: 'פעם בכל 4 תיבות: צעד הסולם מעל, חצי הטון מתחת, צליל האקורד.' }, 3, 1420),
  enc('enc-bebop', { en: 'The bebop enclosure', he: 'כיתור הביבופ' }, { en: 'Once every 4 bars: whole step above, half step above, half step below, the target.', he: 'פעם בכל 4 תיבות: טון מעל, חצי טון מעל, חצי טון מתחת, המטרה.' }, 4, 1500),
  enc('enc-delayed', { en: 'Delayed resolution', he: 'פתרון מושהה' }, { en: 'Once every 4 bars: above, below, a step lower, back up, the target.', he: 'פעם בכל 4 תיבות: מעל, מתחת, צעד נמוך יותר, חזרה, המטרה.' }, 4, 1540),
  {
    id: 'approach',
    fam: 'vocab',
    name: { en: 'Approach each chord', he: 'גישה לכל אקורד' },
    how: { en: 'The first chord tone of each new chord comes from a half step away.', he: 'צליל האקורד הראשון של כל אקורד חדש מגיע מחצי טון.' },
    level: 2,
    diff: 1250,
    pass: 0.75,
    check: (ctx) => {
      const ns = line(ctx);
      const items: { ok: boolean; beat: number }[] = [];
      for (const s of changes(ctx)) {
        if (s === ctx.spans[0]) continue;
        const i = ns.findIndex((n) => n.beat >= s.at - 0.25 && n.beat < s.at + s.beats - EPS && isChordTone(ctx, n) && spanOfNote(ctx, n) === s);
        if (i < 0) continue;
        const T = ns[i];
        const p = ns[i - 1];
        items.push({ ok: !!p && linked(p, T) && Math.abs(Math.round(T.midi) - Math.round(p.midi)) === 1, beat: T.beat });
      }
      return tally(items);
    },
  },
  {
    id: 'triad-pair',
    fam: 'vocab',
    name: { en: 'Triad pairs', he: 'זוגות משולשים' },
    how: { en: 'Over each chord, only the notes of a triad pair that fits it — and both triads.', he: 'מעל כל אקורד, רק הצלילים של זוג משולשים שמתאים לו — ושני המשולשים.' },
    level: 4,
    diff: 1560,
    pass: 0.85,
    check: (ctx) => {
      let ok = 0;
      let total = 0;
      const miss: number[] = [];
      for (const { s, ns } of bySpan(ctx, line(ctx))) {
        const q = qualityOfIntervals(s.iv);
        const fam = q === 'maj7' || q === '6' ? 'maj7' : q === 'm7' || q === 'm6' ? 'm7' : q === '7' || q === 'alt' ? '7' : null;
        if (!fam) continue;
        const pairs = TRIAD_PAIRS.filter((p) => p.q === fam && (q !== 'alt' || p.id === 'altered')).map((p) => pairTriads(p, s.root));
        let best = { in: -1, both: false };
        for (const [a, b] of pairs) {
          const inn = ns.filter((n) => a.includes(mod12(n.midi)) || b.includes(mod12(n.midi)));
          const both = inn.some((n) => a.includes(mod12(n.midi)) && !b.includes(mod12(n.midi))) && inn.some((n) => b.includes(mod12(n.midi)) && !a.includes(mod12(n.midi)));
          if (inn.length + (both ? 0.5 : 0) > best.in + (best.both ? 0.5 : 0)) best = { in: inn.length, both };
        }
        ok += best.in;
        total += ns.length + (best.both ? 0 : 1);
        if (best.in < ns.length || !best.both) miss.push(s.at);
      }
      return { ok, total, miss };
    },
  },
  {
    id: 'pent-super',
    fam: 'vocab',
    name: { en: 'Superimposed pentatonics', he: 'פנטטוניות מונחות' },
    how: { en: 'Over each chord, a pentatonic built on another degree (on the 5th or the 2nd; on ♭3 over altered).', he: 'מעל כל אקורד, פנטטוני על דרגה אחרת (על ה־5 או ה־2; על ♭3 מעל אלטרד).' },
    level: 4,
    diff: 1540,
    pass: 0.85,
    check: (ctx) => {
      let ok = 0;
      let total = 0;
      const miss: number[] = [];
      for (const { s, ns } of bySpan(ctx, line(ctx))) {
        const opts = superPents(s.iv);
        if (!opts.length) continue;
        const best = Math.max(...opts.map((p) => ns.filter((n) => p.includes(relOf(n, s))).length));
        ok += best;
        total += ns.length;
        if (best < ns.length) miss.push(s.at);
      }
      return { ok, total, miss };
    },
  },
  {
    id: 'use-lick',
    fam: 'vocab',
    name: { en: 'Use a lick you learned', he: 'להשתמש בליק שלמדתם' },
    how: { en: 'Play one of your licks, in any key, over the chord it belongs to.', he: 'נגנו אחד מהליקים שלכם, בכל סולם, מעל האקורד שלו.' },
    // SPEC-LICKS-IN-IMPROV §2: "a lick in the chorus" is a level-2 card
    level: 2,
    diff: 1340,
    pass: 1,
    check: (ctx) => {
      const ns = line(ctx);
      const found = ns.length >= 3 && lickHits(ctx, poolOf(ctx)).length > 0;
      return { ok: found ? 1 : 0, total: 1, miss: found ? [] : [0] };
    },
  },
  {
    // SPEC-LICKS-IN-IMPROV §2 (owner 2026-11-22): windows with a use ÷ windows with notes, like the other 4-bar cards
    id: 'lick-every-4',
    fam: 'vocab',
    name: { en: 'A lick every 4 bars', he: 'ליק כל 4 תיבות' },
    how: { en: 'In every 4 bars you play in, one of your licks over its chord (any key, exact or varied).', he: 'בכל 4 תיבות שאתם מנגנים בהן, אחד מהליקים שלכם מעל האקורד שלו (בכל סולם, מדויק או בשינוי).' },
    level: 3,
    diff: 1460,
    pass: 0.75,
    // (B11d: the window is the duty's N bars when a constraint sets it; 4 otherwise)
    check: (ctx) => perWindow(ctx, line(ctx), lickHits(ctx, poolOf(ctx)).map((h) => h.beat)),
  },
  {
    // SPEC-LICKS-IN-IMPROV §2: one lick the app picks (due for review, or the newest), at least once a chorus over its chord
    id: 'todays-lick',
    fam: 'vocab',
    name: { en: "Today's lick", he: 'הליק של היום' },
    how: { en: 'Play today’s lick at least once, over the chords it belongs to (marked on the chart).', he: 'נגנו את הליק של היום לפחות פעם אחת, מעל האקורדים שלו (מסומנים על המהלך).' },
    level: 2,
    diff: 1300,
    pass: 1,
    check: (ctx) => {
      const t = ctx.opt?.today;
      if (!t) return { ok: 0, total: 0 };
      const found = line(ctx).length >= 3 && lickHits(ctx, [t]).length > 0;
      return { ok: found ? 1 : 0, total: 1, miss: found ? [] : [0] };
    },
  },
  {
    // SPEC-LICKS-IN-IMPROV §2 (phase 8): a lick of mine in a key where it isn't closed yet, over its chord
    id: 'lick-new-key',
    fam: 'vocab',
    name: { en: 'A lick in a new key', he: 'ליק בסולם חדש' },
    how: { en: 'One of your licks, over its chord, in a key where it is not closed yet.', he: 'אחד מהליקים שלכם, מעל האקורד שלו, בסולם שבו הוא עוד לא סגור.' },
    level: 4,
    diff: 1520,
    pass: 1,
    check: (ctx) => {
      const closed = ctx.opt?.closedKeys ?? {};
      const found = line(ctx).length >= 3 && lickHitsWith(ctx, poolOf(ctx)).some(({ l, h }) => !(closed[l.id] ?? []).includes(((h.transpose % 12) + 12) % 12));
      return { ok: found ? 1 : 0, total: 1, miss: found ? [] : [0] };
    },
  },
  {
    // SPEC-LICKS-IN-IMPROV §2–§3 (phase 8): a lick of mine changed — a partial hit (≈ 60 % of its notes, the shape kept),
    // and NOT the exact lick (displaced, started on another degree, shortened or extended)
    id: 'lick-varied',
    fam: 'vocab',
    name: { en: 'A lick, varied', he: 'ליק, בשינוי' },
    how: { en: 'One of your licks, changed: displaced in rhythm, from another note, shortened or extended — not played exactly.', he: 'אחד מהליקים שלכם, בשינוי: מוזז בקצב, מצליל אחר, מקוצר או מוארך — לא בדיוק כמו שהוא.' },
    level: 4,
    diff: 1560,
    pass: 1,
    check: (ctx) => {
      const found = line(ctx).length >= 3 && lickHitsWith(ctx, poolOf(ctx)).some(({ h }) => h.kind === 'varied');
      return { ok: found ? 1 : 0, total: 1, miss: found ? [] : [0] };
    },
  },
  {
    // SPEC-LICKS-IN-IMPROV §2: at least three different licks of mine in the chorus (the number of distinct licks found)
    id: 'lick-three',
    fam: 'vocab',
    name: { en: 'Three different licks', he: 'שלושה ליקים שונים' },
    // (what the check knows, poolOf: a line of his own that was never saved is not found, and was called a miss, 2026-12-24)
    how: { en: 'At least three different licks in the chorus, each over its chord. Only licks you saved count; with none saved, the app\'s licks.', he: 'לפחות שלושה ליקים שונים בסבב, כל אחד מעל האקורד שלו. נספרים רק ליקים ששמרתם; אם לא שמרתם, הליקים של האפליקציה.' },
    level: 4,
    diff: 1580,
    pass: 1,
    check: (ctx) => {
      const n = line(ctx).length >= 3 ? new Set(lickHitsWith(ctx, poolOf(ctx)).map(({ l }) => l.id)).size : 0;
      return { ok: Math.min(3, n), total: 3, miss: n >= 3 ? [] : [0] };
    },
  },
  {
    id: 'guide-target',
    fam: 'vocab',
    name: { en: 'Guide tone on each change', he: 'צליל מנחה בכל החלפה' },
    how: { en: 'On beat 1 of every new chord, its 3rd or 7th.', he: 'בפעמה הראשונה של כל אקורד חדש, הטרצה או הספטימה שלו.' },
    level: 2,
    diff: 1200,
    pass: 0.8,
    check: landCheck('guide-target'),
  },
  {
    id: 'quote-head',
    fam: 'vocab',
    name: { en: 'Quote the head', he: 'לצטט את הנושא' },
    how: { en: 'Bring four notes of the tune’s melody into your solo, in any key.', he: 'הכניסו לסולו ארבעה צלילים מהמנגינה של השיר, בכל סולם.' },
    level: 3,
    diff: 1480,
    pass: 1,
    needs: 'melody',
    check: (ctx) => {
      const mel = (ctx.opt?.melody ?? []).slice().sort((a, b) => a.beat - b.beat);
      if (mel.length < 4) return { ok: 0, total: 0 };
      const frags = new Set<string>();
      for (let i = 0; i + 3 < mel.length; i++) {
        const f = [1, 2, 3].map((k) => Math.round(mel[i + k].midi) - Math.round(mel[i + k - 1].midi));
        if (f.some((x) => x !== 0)) frags.add(f.join(','));
      }
      const ns = line(ctx);
      let found = false;
      for (let i = 0; i + 3 < ns.length && !found; i++) found = frags.has(ivs(ns.slice(i, i + 4)).join(','));
      return { ok: found ? 1 : 0, total: 1 };
    },
  },
  {
    id: 'target-ct',
    fam: 'vocab',
    name: { en: 'A chord tone on each change', he: 'צליל אקורד בכל החלפה' },
    how: { en: 'Whatever you play, a chord tone sounds where each chord begins.', he: 'מה שלא תנגנו, צליל אקורד נשמע במקום שבו כל אקורד מתחיל.' },
    level: 1,
    diff: 1050,
    pass: 0.8,
    check: landCheck('target-ct'),
  },
  {
    id: 'inside',
    fam: 'vocab',
    name: { en: 'Inside the changes', he: 'בתוך המהלך' },
    how: { en: 'Every note in the chord’s scale, or a half step into the next note.', he: 'כל צליל בסולם של האקורד, או חצי טון אל הצליל הבא.' },
    level: 1,
    diff: 1000,
    pass: 0.85,
    // (the scale the take shows over the chord, opt.scales, where it shows one: shown and graded read one source, owner 2026-12-24)
    check: (ctx) => {
      const ns = line(ctx);
      const inScale = (n: CNote, s: CSpan) => (ctx.opt?.scales ? !!scalePcsAt(ctx, n.beat)?.includes(mod12(n.midi)) : scaleOf(s.iv).includes(relOf(n, s)));
      return tally(
        ns.map((n, i) => {
          const s = spanOfNote(ctx, n);
          const nx = ns[i + 1];
          const ok = (!!s && (inScale(n, s) || basicOf(s.iv).includes(relOf(n, s)))) || (!!nx && linked(n, nx) && Math.abs(Math.round(nx.midi) - Math.round(n.midi)) === 1);
          return { ok, beat: n.beat };
        }),
      );
    },
  },
  {
    id: 'active',
    fam: 'vocab',
    name: { en: 'Keep playing', he: 'להמשיך לנגן' },
    how: { en: 'Notes in at least three bars of every four.', he: 'צלילים לפחות בשלוש מכל ארבע תיבות.' },
    level: 1,
    diff: 900,
    pass: 0.75,
    check: (ctx) => {
      const ns = sorted(ctx);
      const n = barsOf(ctx, ns);
      const used = new Set(ns.map((x) => barOf(ctx, x.beat)));
      const miss = Array.from({ length: n }, (_, i) => i).filter((i) => !used.has(i)).map((i) => i * ctx.meter);
      return { ok: n - miss.length, total: n, miss };
    },
  },

  // ---- notes
  {
    id: 'tensions',
    fam: 'note',
    name: { en: 'Tensions only: 9 11 13', he: 'רק מתחים: 9 11 13' },
    how: { en: 'No 1, 3, 5 or 7 — only 9, 11 (♯11) and 13, and the alterations on altered chords.', he: 'בלי 1, 3, 5 או 7 — רק 9, 11 (♯11) ו־13, והאלטרציות באקורדים אלטרד.' },
    level: 4,
    diff: 1600,
    pass: 0.85,
    check: (ctx) =>
      tally(
        line(ctx).map((n) => {
          const s = spanOfNote(ctx, n);
          if (!s) return { ok: false, beat: n.beat };
          const t = tonesOf(s.iv);
          const q = qualityOfIntervals(s.iv);
          const allow = new Set([2, 9, t.third === 3 ? 5 : 6]);
          if (q === 'alt') [1, 3, 6, 8].forEach((x) => allow.add(x));
          if (q === 'hd7') allow.add(8);
          const r = relOf(n, s);
          return { ok: allow.has(r) && !basicOf(s.iv).includes(r), beat: n.beat };
        }),
      ),
  },
  {
    id: 'three-on-one',
    fam: 'note',
    name: { en: 'The 3rd on beat 1', he: 'הטרצה בפעמה 1' },
    how: { en: 'Each new chord: its 3rd sounds on the chord’s first beat.', he: 'בכל אקורד חדש: הטרצה שלו נשמעת בפעמה הראשונה של האקורד.' },
    level: 2,
    diff: 1150,
    pass: 0.8,
    check: landCheck('three-on-one'),
  },
  {
    id: 'flat9',
    fam: 'note',
    name: { en: 'The ♭9 on dominants', he: 'ה־♭9 על דומיננטים' },
    how: { en: 'On every dominant chord, put its ♭9 on a beat.', he: 'בכל אקורד דומיננטי, שימו את ה־♭9 שלו על פעמה.' },
    level: 3,
    diff: 1400,
    pass: 0.75,
    check: (ctx) => {
      const ns = line(ctx);
      return tally(
        bySpan(ctx, ns)
          .filter((x) => isDom(x.s.iv))
          .map(({ s, ns: inn }) => ({ ok: inn.some((n) => onBeat(n.beat) && relOf(n, s) === 1), beat: s.at })),
      );
    },
  },
  {
    id: 'side-slip',
    fam: 'note',
    name: { en: 'Outside, then in', he: 'בחוץ, ואז פנימה' },
    how: { en: 'Once every 4 bars: three notes a half step away from the chord, then a chord tone.', he: 'פעם בכל 4 תיבות: שלושה צלילים בחצי טון מהאקורד, ואז צליל אקורד.' },
    level: 5,
    diff: 1700,
    pass: 0.75,
    check: (ctx) => {
      const ns = line(ctx);
      const hits: number[] = [];
      for (let i = 0; i + 3 < ns.length; i++) {
        const run = ns.slice(i, i + 3);
        const land = ns[i + 3];
        const s = spanOfNote(ctx, run[0]);
        if (!s || !run.every((n, j) => j === 0 || linked(run[j - 1], n)) || !linked(run[2], land)) continue;
        const inScale = [...scaleOf(s.iv), ...basicOf(s.iv)];
        if (run.some((n) => inScale.includes(relOf(n, s)))) continue;
        const fits = [1, -1].some((sh) => run.every((n) => inScale.includes(mod12(relOf(n, s) - sh))));
        if (fits && isChordTone(ctx, land)) hits.push(land.beat);
      }
      return perWindow(ctx, ns, hits);
    },
  },
  {
    id: 'tritone-sub',
    fam: 'note',
    name: { en: 'Superimpose the tritone sub', he: 'להניח את תחליף הטריטון' },
    how: { en: 'Over dominants, play the dominant a tritone away (its ♭5 and ♭9 are your colors).', he: 'מעל דומיננטים, נגנו את הדומיננט שבמרחק טריטון (ה־♭5 וה־♭9 הם הצבעים).' },
    level: 4,
    diff: 1640,
    pass: 0.6,
    check: (ctx) => {
      const SUB = [0, 2, 4, 5, 7, 9, 10].map((x) => mod12(x + 6));
      let ok = 0;
      let total = 0;
      const miss: number[] = [];
      for (const { s, ns } of bySpan(ctx, line(ctx))) {
        if (!isDom(s.iv)) continue;
        const inn = ns.filter((n) => SUB.includes(relOf(n, s)));
        const colour = ns.some((n) => relOf(n, s) === 6 || relOf(n, s) === 1);
        ok += inn.length;
        total += ns.length + (colour ? 0 : 1);
        if (!colour || inn.length < ns.length * 0.6) miss.push(s.at);
      }
      return { ok, total, miss };
    },
  },
  {
    id: 'bebop-scale',
    fam: 'note',
    name: { en: 'Bebop scale, chord tones on the beats', he: 'סולם ביבופ, צלילי אקורד על הפעמות' },
    how: { en: 'The bebop scale of each chord (the added half step), with a chord tone on every beat.', he: 'סולם הביבופ של כל אקורד (עם חצי הטון הנוסף), וצליל אקורד על כל פעמה.' },
    level: 3,
    diff: 1350,
    pass: 0.85,
    check: (ctx) =>
      tally(
        line(ctx).map((n) => {
          const s = spanOfNote(ctx, n);
          if (!s) return { ok: false, beat: n.beat };
          const q = qualityOfIntervals(s.iv);
          const sc = q === '7' ? [0, 2, 4, 5, 7, 9, 10, 11] : q === 'maj7' || q === '6' ? [0, 2, 4, 5, 7, 8, 9, 11] : q === 'm7' || q === 'm6' ? [0, 2, 3, 4, 5, 7, 9, 10] : scaleOf(s.iv);
          const r = relOf(n, s);
          return { ok: sc.includes(r) && (!onBeat(n.beat) || isChordTone(ctx, n)), beat: n.beat };
        }),
      ),
  },
  {
    id: 'pent-5th-up',
    fam: 'note',
    name: { en: 'Minor pentatonic a 5th up', he: 'פנטטוני מינורי קווינטה מעל' },
    how: { en: 'Over minor 7th chords, the minor pentatonic built on the 5th.', he: 'מעל אקורדי מינור 7, הפנטטוני המינורי שנבנה על הקווינטה.' },
    level: 3,
    diff: 1450,
    pass: 0.85,
    check: (ctx) => {
      const P = PENT_MIN.map((x) => mod12(x + 7));
      return tally(
        line(ctx)
          .map((n) => ({ n, s: spanOfNote(ctx, n) }))
          .filter((x) => x.s && isMinor7(x.s.iv))
          .map(({ n, s }) => ({ ok: P.includes(relOf(n, s!)), beat: n.beat })),
      );
    },
  },
  {
    id: 'mm-alt',
    fam: 'note',
    name: { en: 'Altered colors on dominants', he: 'צבעי אלטרד על דומיננטים' },
    how: { en: 'Over dominants, the altered scale (melodic minor a half step up): ♭9, ♯9, ♯11, ♭13.', he: 'מעל דומיננטים, הסולם האלטרד (מינור מלודי חצי טון מעל): ♭9, ♯9, ♯11, ♭13.' },
    level: 4,
    diff: 1600,
    pass: 0.85,
    check: (ctx) => {
      const ALT = [0, 1, 3, 4, 6, 8, 10];
      let ok = 0;
      let total = 0;
      const miss: number[] = [];
      for (const { s, ns } of bySpan(ctx, line(ctx))) {
        if (!isDom(s.iv)) continue;
        const inn = ns.filter((n) => ALT.includes(relOf(n, s))).length;
        const colour = ns.some((n) => [1, 3, 6, 8].includes(relOf(n, s)));
        ok += inn;
        total += ns.length + (colour ? 0 : 1);
        if (!colour || inn < ns.length) miss.push(s.at);
      }
      return { ok, total, miss };
    },
  },

  // ---- intervals
  {
    id: 'wide',
    fam: 'interval',
    name: { en: 'Wide intervals only', he: 'רק מרווחים רחבים' },
    how: { en: 'Every move a 4th or wider.', he: 'כל מעבר קוורטה או יותר.' },
    level: 4,
    diff: 1500,
    pass: 0.85,
    check: (ctx) => {
      const ns = line(ctx);
      const items: { ok: boolean; beat: number }[] = [];
      for (let i = 1; i < ns.length; i++) if (linked(ns[i - 1], ns[i])) items.push({ ok: Math.abs(Math.round(ns[i].midi) - Math.round(ns[i - 1].midi)) >= 5, beat: ns[i].beat });
      return tally(items);
    },
  },
  // B11a (REVIEW-IMPROV-LADDER §5.3 item 3): the studio's interval rules are cards, one rule engine for the studio and
  // the stages. Every linked move (the next note within a beat of the last one's end) is judged; a longer rest starts a
  // new phrase (no move judged across it). The interval-set constraint draws steps (L1), thirds (L2) and fourths (L3).
  ivCard('steps', { en: 'Steps only', he: 'רק צעדים' }, { en: 'Every move is a half or whole step.', he: 'כל מעבר הוא חצי טון או טון.' }, 1, 1000, 0.85, (d) => d === 1 || d === 2),
  ivCard('chromatic', { en: 'Half steps only', he: 'רק חצאי טונים' }, { en: 'A chromatic line: every move is a half step.', he: 'קו כרומטי: כל מעבר הוא חצי טון.' }, 2, 1150, 0.85, (d) => d === 1),
  ivCard('thirds', { en: 'Thirds only', he: 'רק טרצות' }, { en: 'Every move is a minor or major third (up or down).', he: 'כל מעבר הוא טרצה קטנה או גדולה (למעלה או למטה).' }, 2, 1150, 0.85, (d) => d === 3 || d === 4),
  ivCard('fourths', { en: 'Fourths only', he: 'רק קוורטות' }, { en: 'Every move is a perfect fourth up or down: the quartal sound.', he: 'כל מעבר הוא קוורטה זכה למעלה או למטה: הסאונד הקוורטלי.' }, 3, 1300, 0.85, (d) => d === 5),
  ivCard('sixths', { en: 'Sixths only', he: 'רק סקסטות' }, { en: 'Every move is a sixth (minor or major): wide, singing leaps.', he: 'כל מעבר הוא סקסטה (קטנה או גדולה): קפיצות רחבות ושרות.' }, 4, 1450, 0.85, (d) => d === 8 || d === 9),
  ivCard('leaps', { en: 'No steps', he: 'בלי צעדים' }, { en: 'Every move is a third or wider: no scale runs.', he: 'כל מעבר הוא טרצה או יותר: בלי ריצות סולם.' }, 3, 1300, 0.85, (d) => d >= 3),
  ivCard('small', { en: 'No leap wider than a fourth', he: 'בלי קפיצה גדולה מקוורטה' }, { en: 'Keep every move within a perfect fourth: a vocal line.', he: 'כל מעבר עד קוורטה: קו שאפשר לשיר.' }, 1, 1000, 0.85, (d) => d <= 5),
  ivCard('no-repeats', { en: 'No repeated notes', he: 'בלי לחזור על צליל' }, { en: 'Never play the same note twice in a row.', he: 'לא לנגן אותו צליל פעמיים ברצף.' }, 1, 1000, 0.9, (d) => d !== 0),
  moveCard('recover', { en: 'Leap, then step back', he: 'קפיצה ואז צעד חזרה' }, { en: 'After any leap wider than a third, the next move is a step the other way.', he: 'אחרי כל קפיצה גדולה מטרצה, המעבר הבא הוא צעד בכיוון ההפוך.' }, 3, 1300, 0.75, (prev, mv) => (Math.abs(prev) > 4 ? Math.abs(mv) >= 1 && Math.abs(mv) <= 2 && Math.sign(mv) === -Math.sign(prev) : null)),
  moveCard('zigzag', { en: 'Change direction every note', he: 'לשנות כיוון בכל צליל' }, { en: 'Up, down, up, down: never two moves the same way.', he: 'למעלה, למטה, למעלה, למטה: אף פעם לא פעמיים לאותו כיוון.' }, 4, 1450, 0.8, (prev, mv) => (prev !== 0 ? mv !== 0 && Math.sign(mv) === -Math.sign(prev) : null)),
  // B11a skip-step (owner-named constraint [A], REVIEW §5.4): the leaps (a 3rd or wider) go one way, each followed by a
  // step (1–2 semitones) the other way; a leap the wrong way breaks the rule, a line without leaps has nothing kept
  skipCard('skip-step', { en: 'Skip up, step down', he: 'קפיצה למעלה, צעד למטה' }, { en: 'Leap up a 3rd or more, then step down; leaps only go up.', he: 'קופצים למעלה טרצה או יותר, ואז צעד למטה; קפיצות רק למעלה.' }, 1),
  skipCard('skip-step-rev', { en: 'Skip down, step up', he: 'קפיצה למטה, צעד למעלה' }, { en: 'Leap down a 3rd or more, then step up; leaps only go down.', he: 'קופצים למטה טרצה או יותר, ואז צעד למעלה; קפיצות רק למטה.' }, -1),

  // ---- rhythm
  {
    id: 'start-two',
    fam: 'rhythm',
    name: { en: 'Start phrases on beat 2', he: 'להתחיל משפטים בפעמה 2' },
    how: { en: 'Every phrase begins on the second beat of a bar.', he: 'כל משפט מתחיל בפעמה השנייה של התיבה.' },
    level: 2,
    diff: 1200,
    pass: 0.8,
    check: (ctx) =>
      tally(
        phrases(line(ctx)).map((p) => {
          const pos = p[0].beat - barOf(ctx, p[0].beat + 0.15) * ctx.meter;
          return { ok: Math.abs(pos - 1) <= 0.15, beat: p[0].beat };
        }),
      ),
  },
  {
    id: 'bars-2',
    fam: 'rhythm',
    name: { en: 'Two-bar phrases', he: 'משפטים של שתי תיבות' },
    how: { en: 'Every phrase lasts about two bars, then breathe.', he: 'כל משפט נמשך כשתי תיבות, ואז נשימה.' },
    level: 2,
    diff: 1150,
    pass: 0.75,
    check: (ctx) =>
      tally(
        phrases(line(ctx)).map((p) => {
          const last = p[p.length - 1];
          const len = last.beat + last.dur - p[0].beat;
          return { ok: len >= 1.5 * ctx.meter - EPS && len <= 2.25 * ctx.meter + EPS, beat: p[0].beat };
        }),
      ),
  },
  {
    id: 'rest-bar',
    fam: 'rhythm',
    name: { en: 'A bar of rest between phrases', he: 'תיבה של שקט בין משפטים' },
    how: { en: 'Between two phrases, rest a whole bar.', he: 'בין שני משפטים, שותקים תיבה שלמה.' },
    level: 2,
    diff: 1100,
    pass: 0.8,
    check: (ctx) => {
      const ps = phrases(line(ctx));
      const items = ps.slice(1).map((p, i) => {
        const prev = ps[i][ps[i].length - 1];
        return { ok: p[0].beat - (prev.beat + prev.dur) >= ctx.meter - 0.25, beat: p[0].beat };
      });
      return tally(items);
    },
  },
  {
    id: 'double-bar',
    fam: 'rhythm',
    name: { en: 'Double-time a bar', he: 'תיבה בדאבל טיים' },
    how: { en: 'In every 4 bars, one bar of 16th notes.', he: 'בכל 4 תיבות, תיבה אחת של שש־עשריות.' },
    level: 4,
    diff: 1600,
    pass: 0.75,
    check: (ctx) => {
      const ns = line(ctx);
      const byBar = new Map<number, number>();
      // (16ths are played straight in a swing feel too: a note on the grid as it was played counts, not only with the swung
      // eighths straightened, which moves a straight 16th off it)
      const onGrid = (b: number | undefined) => b !== undefined && Math.abs(b * 4 - Math.round(b * 4)) < 0.3;
      const rawOf = new Map(ctx.notes.map((n, i) => [n, ctx.opt?.played?.[i]] as const));
      for (const n of ns) {
        if (onGrid(n.beat) || onGrid(rawOf.get(n))) byBar.set(barOf(ctx, n.beat), (byBar.get(barOf(ctx, n.beat)) ?? 0) + 1);
      }
      const hits = [...byBar.entries()].filter(([, k]) => k >= 10).map(([b]) => b * ctx.meter);
      return perWindow(ctx, ns, hits);
    },
  },
  {
    id: 'displace',
    fam: 'rhythm',
    name: { en: 'Displace the motif', he: 'להזיז את המוטיב' },
    how: { en: 'Repeat your phrase’s opening, starting on a different beat.', he: 'חזרו על פתיחת המשפט, כשהיא מתחילה בפעמה אחרת.' },
    level: 4,
    diff: 1580,
    pass: 0.75,
    check: (ctx) => {
      const ps = phrases(line(ctx)).filter((p) => p.length >= 4);
      const pos = (p: CNote[]) => ((p[0].beat % ctx.meter) + ctx.meter) % ctx.meter;
      return tally(
        ps.slice(1).map((p, i) => {
          const a = ivs(ps[i].slice(0, 4)).join();
          const b = ivs(p.slice(0, 4)).join();
          const d = Math.abs(pos(p) - pos(ps[i]));
          const shift = Math.min(d, ctx.meter - d);
          return { ok: a === b && shift >= 0.4, beat: p[0].beat };
        }),
      );
    },
  },
  {
    id: 'behind',
    fam: 'rhythm',
    name: { en: 'Behind the beat', he: 'מאחורי הפעמה' },
    how: { en: 'Lay back: the notes on the beat sit a little late, steadily.', he: 'להישען אחורה: הצלילים שעל הפעמה מאחרים מעט, ביציבות.' },
    level: 4,
    diff: 1650,
    pass: 1,
    needs: 'timing',
    check: (ctx) => feelCheck(ctx, 'behind'),
  },
  {
    id: 'ahead',
    fam: 'rhythm',
    name: { en: 'Ahead of the beat', he: 'לפני הפעמה' },
    how: { en: 'Push: the notes on the beat sit a little early, steadily.', he: 'לדחוף: הצלילים שעל הפעמה מקדימים מעט, ביציבות.' },
    level: 4,
    diff: 1650,
    pass: 1,
    needs: 'timing',
    check: (ctx) => feelCheck(ctx, 'ahead'),
  },
  {
    id: 'on-beat',
    fam: 'rhythm',
    name: { en: 'Back on the beat', he: 'חזרה על הפעמה' },
    how: { en: 'Right on your own beat again, steadily.', he: 'שוב בדיוק על הפעמה שלכם, ביציבות.' },
    level: 4,
    diff: 1650,
    pass: 1,
    needs: 'timing',
    check: (ctx) => feelCheck(ctx, 'centre'),
  },
  {
    id: 'sparse',
    fam: 'rhythm',
    name: { en: 'Four notes a bar at most', he: 'עד ארבעה צלילים בתיבה' },
    how: { en: 'Space: never more than four notes in a bar.', he: 'מרחב: אף פעם לא יותר מארבעה צלילים בתיבה.' },
    level: 1,
    diff: 1000,
    pass: 0.85,
    check: (ctx) => {
      const by = new Map<number, number>();
      for (const n of line(ctx)) by.set(barOf(ctx, n.beat), (by.get(barOf(ctx, n.beat)) ?? 0) + 1);
      return tally([...by.entries()].map(([b, k]) => ({ ok: k <= 4, beat: b * ctx.meter })));
    },
  },
  {
    id: 'call-response',
    fam: 'rhythm',
    name: { en: 'Call and response', he: 'שאלה ותשובה' },
    how: { en: 'Answer each phrase with its rhythm on new notes.', he: 'ענו לכל משפט בקצב שלו, על צלילים חדשים.' },
    level: 3,
    diff: 1350,
    pass: 0.75,
    check: (ctx) => {
      const ps = phrases(line(ctx)).filter((p) => p.length >= 3);
      const items: { ok: boolean; beat: number }[] = [];
      for (let i = 0; i + 1 < ps.length; i += 2) {
        const a = ps[i];
        const b = ps[i + 1];
        const ioi = (p: CNote[]) => [p[1].beat - p[0].beat, p[2].beat - p[1].beat];
        const same = ioi(a).every((x, k) => Math.abs(x - ioi(b)[k]) <= 0.26);
        const fresh = [0, 1, 2].some((k) => Math.round(a[k].midi) !== Math.round(b[k].midi));
        items.push({ ok: same && fresh, beat: b[0].beat });
      }
      return tally(items);
    },
  },

  // ---- shape
  {
    id: 'motif-dev',
    fam: 'shape',
    name: { en: 'Transform one motif', he: 'לשנות מוטיב אחד' },
    how: { en: 'Start every phrase with your first three notes moved, inverted, re-rhythmed or sequenced — at least two ways.', he: 'פתחו כל משפט בשלושת הצלילים הראשונים שלכם — מוזזים, הפוכים, בקצב אחר או בסקוונצה — לפחות בשתי דרכים.' },
    level: 4,
    diff: 1560,
    pass: 0.75,
    check: (ctx) => {
      const ps = phrases(line(ctx)).filter((p) => p.length >= 3);
      if (ps.length < 2) return { ok: 0, total: ps.length ? 1 : 0, miss: [] };
      const m = ps[0].slice(0, 3);
      const [a, b] = ivs(m);
      const r0 = [m[1].beat - m[0].beat, m[2].beat - m[1].beat];
      const kinds = new Set<string>();
      const items = ps.slice(1).map((p) => {
        const [x, y] = ivs(p.slice(0, 3));
        const r = [p[1].beat - p[0].beat, p[2].beat - p[1].beat];
        const reRhythm = r.some((v, k) => Math.abs(v - r0[k]) > 0.2);
        let kind = '';
        if (x === a && y === b) kind = reRhythm ? 'R' : Math.round(p[0].midi) !== Math.round(m[0].midi) ? 'T' : '';
        else if (x === -a && y === -b) kind = 'I';
        else if (Math.abs(x - a) <= 1 && Math.abs(y - b) <= 1 && Math.sign(x) === Math.sign(a) && Math.sign(y) === Math.sign(b)) kind = 'S';
        if (kind) kinds.add(kind);
        return { ok: !!kind, beat: p[0].beat };
      });
      const c = tally(items);
      // two different transformations at least
      return kinds.size >= 2 ? c : { ok: c.ok, total: c.total + 1, miss: [...(c.miss ?? []), ps[1][0].beat] };
    },
  },
  {
    id: 'repeat-vary',
    fam: 'shape',
    name: { en: 'Repeat, then vary', he: 'לחזור, ואז לגוון' },
    how: { en: 'Each phrase starts like the one before, then goes somewhere new.', he: 'כל משפט מתחיל כמו הקודם, ואז הולך למקום חדש.' },
    level: 3,
    diff: 1300,
    pass: 0.75,
    check: (ctx) => {
      const ps = phrases(line(ctx)).filter((p) => p.length >= 4);
      return tally(
        ps.slice(1).map((p, i) => {
          const q = ps[i];
          const head = ivs(q.slice(0, 4)).join() === ivs(p.slice(0, 4)).join();
          const restSame = ivs(q).join() === ivs(p).join() && q.every((n, k) => Math.abs(n.beat - q[0].beat - (p[k].beat - p[0].beat)) < 0.2);
          return { ok: head && !restSame, beat: p[0].beat };
        }),
      );
    },
  },
  {
    id: 'end-guide',
    fam: 'shape',
    name: { en: 'End on a guide tone', he: 'לסיים על צליל מנחה' },
    how: { en: 'Every phrase ends on the 3rd or the 7th of its chord.', he: 'כל משפט מסתיים על הטרצה או הספטימה של האקורד.' },
    level: 2,
    diff: 1150,
    pass: 0.8,
    check: (ctx) =>
      tally(
        phrases(line(ctx)).map((p) => {
          const end = p[p.length - 1];
          const s = spanOfNote(ctx, end);
          const t = s ? tonesOf(s.iv) : null;
          const r = s ? relOf(end, s) : -1;
          return { ok: !!t && (r === t.third || r === t.seventh), beat: end.beat };
        }),
      ),
  },
  {
    id: 'chrom-up',
    fam: 'shape',
    name: { en: 'Chromatic climb to a target', he: 'טיפוס כרומטי אל מטרה' },
    how: { en: 'Every phrase climbs three half steps into a chord tone on a beat.', he: 'כל משפט מטפס שלושה חצאי טונים אל צליל אקורד על פעמה.' },
    level: 3,
    diff: 1350,
    pass: 0.75,
    check: (ctx) =>
      tally(
        phrases(line(ctx)).map((p) => {
          let ok = false;
          for (let i = 0; i + 3 < p.length && !ok; i++) {
            const q = p.slice(i, i + 4);
            ok = ivs(q).every((d) => d === 1) && onBeat(q[3].beat) && isChordTone(ctx, q[3]);
          }
          return { ok, beat: p[0].beat };
        }),
      ),
  },
  {
    id: 'full-range',
    fam: 'shape',
    name: { en: 'Use the full range', he: 'להשתמש בכל המנעד' },
    how: { en: 'Across the chorus, cover two octaves or more.', he: 'לאורך הסבב, לכסות שתי אוקטבות או יותר.' },
    level: 2,
    diff: 1200,
    pass: 1,
    check: (ctx) => {
      const ms = line(ctx).map((n) => Math.round(n.midi));
      if (!ms.length) return { ok: 0, total: 0 };
      return { ok: Math.max(...ms) - Math.min(...ms) >= 24 ? 1 : 0, total: 1 };
    },
  },
  {
    id: 'fall-chord',
    fam: 'shape',
    name: { en: 'A falling line on every chord', he: 'קו יורד על כל אקורד' },
    how: { en: 'Over each chord, the line goes down.', he: 'מעל כל אקורד, הקו יורד.' },
    level: 2,
    diff: 1150,
    pass: 0.8,
    check: (ctx) =>
      tally(
        bySpan(ctx, line(ctx))
          .filter((x) => x.ns.length >= 3)
          .map(({ s, ns }) => {
            const d = ivs(ns);
            return { ok: Math.round(ns[ns.length - 1].midi) < Math.round(ns[0].midi) && d.filter((x) => x < 0).length / d.length >= 0.6 - EPS, beat: s.at };
          }),
      ),
  },

  // ---- touch (MIDI velocity)
  {
    id: 'ghost',
    fam: 'touch',
    name: { en: 'Ghost notes', he: 'צלילי רפאים' },
    how: { en: 'In every bar, swallow a note: much softer than the rest.', he: 'בכל תיבה, "לבלוע" צליל: רך הרבה יותר מהשאר.' },
    level: 3,
    diff: 1450,
    pass: 0.75,
    needs: 'velocity',
    check: (ctx) => {
      const ns = sorted(ctx);
      if (!ns.length || ns.some((n) => n.vel === undefined)) return { ok: 0, total: 0 };
      const vs = ns.map((n) => n.vel!).sort((a, b) => a - b);
      const med = vs[Math.floor(vs.length / 2)];
      const by = new Map<number, CNote[]>();
      for (const n of ns) by.set(barOf(ctx, n.beat), [...(by.get(barOf(ctx, n.beat)) ?? []), n]);
      return tally(
        [...by.entries()]
          .filter(([, b]) => b.length >= 2)
          .map(([bar, b]) => ({ ok: b.some((n) => n.vel! <= 0.6 * med) && b.some((n) => n.vel! > 0.6 * med), beat: bar * ctx.meter })),
      );
    },
  },
  {
    id: 'accent-off',
    fam: 'touch',
    name: { en: 'Accent the off-beats', he: 'להדגיש את האוף־ביט' },
    how: { en: 'The notes between the beats louder than the notes on them.', he: 'הצלילים שבין הפעמות חזקים יותר מאלה שעליהן.' },
    level: 3,
    diff: 1400,
    pass: 0.75,
    needs: 'velocity',
    check: (ctx) => {
      const ns = sorted(ctx);
      if (!ns.length || ns.some((n) => n.vel === undefined)) return { ok: 0, total: 0 };
      const by = new Map<number, CNote[]>();
      for (const n of ns) by.set(barOf(ctx, n.beat), [...(by.get(barOf(ctx, n.beat)) ?? []), n]);
      const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      const items: { ok: boolean; beat: number }[] = [];
      for (const [bar, b] of by) {
        const on = b.filter((n) => onBeat(n.beat)).map((n) => n.vel!);
        const off = b.filter((n) => !onBeat(n.beat)).map((n) => n.vel!);
        if (on.length && off.length) items.push({ ok: mean(off) >= 1.1 * mean(on), beat: bar * ctx.meter });
      }
      return tally(items);
    },
  },

  // ---- instrument
  {
    id: 'one-string',
    fam: 'inst',
    name: { en: 'One string only', he: 'מיתר אחד בלבד' },
    how: { en: 'Guitar: the whole chorus on a single string — slides and shifts.', he: 'גיטרה: כל הסבב על מיתר אחד — החלקות ומעברים.' },
    level: 3,
    diff: 1300,
    pass: 0.95,
    needs: 'string',
    check: (ctx) => {
      const ns = sorted(ctx);
      if (!ns.length || ns.some((n) => n.string === undefined)) return { ok: 0, total: 0 };
      const counts = new Map<number, number>();
      for (const n of ns) counts.set(n.string!, (counts.get(n.string!) ?? 0) + 1);
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
      return tally(ns.map((n) => ({ ok: n.string === top, beat: n.beat })));
    },
  },
  {
    id: 'double-stops',
    fam: 'inst',
    name: { en: 'Double stops', he: 'דאבל סטופים' },
    how: { en: 'Guitar: two notes at once, at least half the time.', he: 'גיטרה: שני צלילים בבת אחת, לפחות בחצי מהזמן.' },
    level: 3,
    diff: 1350,
    pass: 0.5,
    check: (ctx) => tally(onsets(ctx).map((g) => ({ ok: g.length === 2, beat: g[0].beat }))),
  },
  {
    id: 'octaves',
    fam: 'inst',
    name: { en: 'Octaves', he: 'אוקטבות' },
    how: { en: 'Guitar: the line in octaves, at least half the time.', he: 'גיטרה: הקו באוקטבות, לפחות בחצי מהזמן.' },
    level: 3,
    diff: 1400,
    pass: 0.5,
    check: (ctx) => tally(onsets(ctx).map((g) => ({ ok: g.length === 2 && Math.abs(Math.round(g[1].midi) - Math.round(g[0].midi)) === 12, beat: g[0].beat }))),
  },
  {
    id: 'imply-roots',
    fam: 'inst',
    name: { en: 'Imply the roots', he: 'לרמוז על השורשים' },
    how: { en: 'Bass: the solo still puts each chord’s root on its first beat.', he: 'בס: הסולו עדיין שם את השורש של כל אקורד בפעמה הראשונה שלו.' },
    level: 2,
    diff: 1250,
    pass: 0.8,
    check: (ctx) => eachChange(ctx, (n, s) => relOf(n, s) === 0, sorted(ctx).filter((n, i, a) => !a.some((o, j) => j !== i && Math.abs(o.beat - n.beat) < 0.08 && o.midi < n.midi))),
  },
  {
    id: 'lh-shells',
    fam: 'inst',
    name: { en: 'Left-hand shells', he: 'שלדים ביד שמאל' },
    how: { en: 'Piano: on each chord the left hand plays a shell — root with the 3rd or the 7th.', he: 'פסנתר: בכל אקורד יד שמאל מנגנת שלד — שורש עם הטרצה או הספטימה.' },
    level: 3,
    diff: 1400,
    pass: 0.8,
    needs: 'split',
    check: (ctx) => {
      const split = ctx.opt?.split;
      if (split === undefined) return { ok: 0, total: 0 };
      const lh = sorted(ctx).filter((n) => n.midi < split);
      const items: { ok: boolean; beat: number }[] = [];
      for (const s of changes(ctx)) {
        const g = lh.filter((n) => n.beat >= s.at - 0.25 && n.beat < s.at + 1);
        const t = tonesOf(s.iv);
        const rs = new Set(g.map((n) => relOf(n, s)));
        items.push({ ok: rs.has(0) && (rs.has(t.third ?? -1) || rs.has(t.seventh ?? -1)) && rs.size <= 3, beat: s.at });
      }
      return tally(items);
    },
  },

  // ---- B11b: the right hand's texture (owner-named constraints [A], REVIEW-IMPROV-LADDER §5.4). The notes are the
  // right hand's (above the split when one is set); notes within 40 ms sound together (a chord or a dyad).
  {
    id: 'arpeggio',
    fam: 'inst',
    name: { en: 'Arpeggios only', he: 'רק ארפג׳יו' },
    how: { en: 'Only the notes of the chord you are on, one at a time.', he: 'רק צלילי האקורד הנוכחי, אחד אחרי השני.' },
    level: 2,
    diff: 1300,
    pass: 0.9,
    check: (ctx) => tally(line(ctx).map((n) => ({ ok: isChordTone(ctx, n), beat: n.beat }))),
  },
  blockCard('block-triads', { en: 'Block chords only', he: 'רק אקורדים בבת אחת' }, { en: 'Right hand: every onset a chord of 3 notes or more, all chord tones.', he: 'יד ימין: כל הקשה אקורד של 3 צלילים ומעלה, כולם צלילי אקורד.' }, 3, 1450, false),
  blockCard('block-7ths', { en: 'Seventh chords only', he: 'רק ספטאקורדים' }, { en: 'Right hand: every onset a chord with its 3rd and 7th, all chord tones.', he: 'יד ימין: כל הקשה אקורד עם הטרצה והספטימה, כולם צלילי אקורד.' }, 4, 1600, true),
  dyadCard('dyad-3rds', { en: 'Right hand in 3rds', he: 'יד ימין בטרצות' }, { en: 'Every onset two notes a 3rd apart, both in the scale.', he: 'כל הקשה שני צלילים בטרצה, שניהם בסולם.' }, 3, 1450, [3, 4]),
  dyadCard('dyad-6ths', { en: 'Right hand in 6ths', he: 'יד ימין בסקסטות' }, { en: 'Every onset two notes a 6th apart, both in the scale.', he: 'כל הקשה שני צלילים בסקסטה, שניהם בסולם.' }, 3, 1500, [8, 9]),
  dyadCard('dyad-4ths', { en: 'Right hand in 4ths', he: 'יד ימין בקוורטות' }, { en: 'Every onset two notes a perfect 4th apart, both in the scale.', he: 'כל הקשה שני צלילים בקוורטה זכה, שניהם בסולם.' }, 4, 1600, [5]),
  dyadCard('dyad-mixed', { en: 'Right hand in mixed dyads', he: 'יד ימין בצמדים מעורבים' }, { en: 'Every onset two notes, a 3rd, 4th or 6th apart, both in the scale; at least two of them.', he: 'כל הקשה שני צלילים, בטרצה, קוורטה או סקסטה, שניהם בסולם; לפחות שניים מהם.' }, 4, 1650, [3, 4, 5, 8, 9]),
  // ---- SPEC-IMPROV-FOLD §14 (owner 2026-12-20): the left hand improvises; the same line in both hands
  {
    id: 'lh-line',
    fam: 'inst',
    name: { en: 'Improvise with the left hand', he: 'לאלתר ביד שמאל' },
    how: { en: 'The line in the left hand alone: one note at a time, from middle C down.', he: 'הליין ביד שמאל בלבד: צליל אחד בכל פעם, מדו האמצעי ומטה.' },
    level: 3,
    diff: 1350,
    pass: 0.9,
    check: (ctx) => tally(handGroups(ctx).map((g) => ({ ok: g.ns.length === 1 && Math.round(g.ns[0].midi) <= LH_LINE_TOP, beat: g.beat }))),
  },
  handsCard('hands-8ve', 'octave', { en: 'Both hands, an octave apart', he: 'שתי הידיים, באוקטבה' }, { en: 'The same line in both hands, the left hand an octave below: every note together.', he: 'אותו ליין בשתי הידיים, יד שמאל אוקטבה מתחת: כל צליל יחד.' }, 3, 1450),
  handsCard('hands-6th', 'sixth', { en: 'Both hands, a sixth apart', he: 'שתי הידיים, בסקסטה' }, { en: 'The same line in both hands, the left hand a sixth below inside the scale (major or minor as the scale gives).', he: 'אותו ליין בשתי הידיים, יד שמאל סקסטה מתחת בתוך הסולם (גדולה או קטנה, לפי הסולם).' }, 4, 1600),
  handsCard('hands-10th', 'tenth', { en: 'Both hands, a tenth apart', he: 'שתי הידיים, בדצימה' }, { en: 'The same line in both hands, the left hand a tenth below inside the scale (an octave and a third).', he: 'אותו ליין בשתי הידיים, יד שמאל דצימה מתחת בתוך הסולם (אוקטבה וטרצה).' }, 4, 1650),
  {
    id: 'inversions',
    fam: 'inst',
    name: { en: 'Inversions only', he: 'רק היפוכים' },
    how: { en: 'Right-hand chords: each starts on another chord tone than the last, and every position comes in.', he: 'אקורדים ביד ימין: כל אחד מתחיל מצליל אקורד אחר מהקודם, וכל המצבים מופיעים.' },
    level: 4,
    diff: 1600,
    pass: 0.8,
    check: (ctx) => {
      const gs = chordGroups(ctx).filter((g) => g.ns.length >= 3 && g.s && g.ns.every((n) => isChordTone(ctx, n)));
      const pos = (g: (typeof gs)[number]) => {
        const t = tonesOf(g.s!.iv);
        const r = relOf(g.ns[0], g.s!);
        return r === 0 ? 0 : r === t.third ? 1 : r === t.fifth ? 2 : 3;
      };
      const items = gs.slice(1).map((g, i) => ({ ok: pos(g) !== pos(gs[i]) || !sameChord(g.s!, gs[i].s!), beat: g.beat }));
      const c = tally(items);
      // every position (root, 1st and 2nd inversion) at least once
      return new Set(gs.map(pos)).size >= 3 || !gs.length ? c : { ok: c.ok, total: c.total + 1, miss: [...(c.miss ?? []), gs[0].beat] };
    },
  },

  // ---- B11c: density contrast (owner-named [A], REVIEW §5.4): dense bars and sparse bars in turn, 1:1 (L2–4) or 2:2
  // (from L5); a dense bar has `dense` onsets or more (from L6 an unbroken eighth line: no gap over ¾ beat), a sparse bar 2
  // or fewer. Judged from the first bar with notes to the last; the learner may start with either kind.
  {
    id: 'density-contrast',
    fam: 'rhythm',
    name: { en: 'Dense bars, sparse bars', he: 'תיבות צפופות, תיבות דלילות' },
    how: { en: 'Alternate: a busy bar, then a bar of two notes or fewer.', he: 'לסירוגין: תיבה עמוסה, ואז תיבה של שני צלילים או פחות.' },
    level: 2,
    diff: 1250,
    pass: 0.75,
    check: (ctx) => {
      const d = ctx.opt?.density ?? { block: 1, dense: 4 };
      const ns = line(ctx);
      if (!ns.length) return { ok: 0, total: 0 };
      const b0 = barOf(ctx, ns[0].beat + 0.25);
      const b1 = barOf(ctx, ns[ns.length - 1].beat + 0.25);
      if (b1 - b0 < 1) return { ok: 0, total: 1, miss: [b0 * ctx.meter] };
      const kind: ('dense' | 'sparse' | 'mid')[] = [];
      for (let b = b0; b <= b1; b++) {
        const inBar = ns.filter((n) => barOf(ctx, n.beat + 0.25) === b);
        const unbroken = inBar.every((n, i) => (i === 0 ? n.beat - b * ctx.meter <= 0.75 + EPS : n.beat - inBar[i - 1].beat <= 0.75 + EPS));
        kind.push(inBar.length >= d.dense && (!d.unbroken || unbroken) ? 'dense' : inBar.length <= 2 ? 'sparse' : 'mid');
      }
      const tryPhase = (ph: number) => kind.map((k, i) => ({ ok: k === ((Math.floor(i / d.block) + ph) % 2 === 0 ? 'dense' : 'sparse'), beat: (b0 + i) * ctx.meter }));
      const a = tryPhase(0);
      const b = tryPhase(1);
      return tally(a.filter((x) => x.ok).length >= b.filter((x) => x.ok).length ? a : b);
    },
  },

  // ---- B11e: a mode constraint: the scale shown is heard (REVIEW §5.3 item 6, SPEC-RBI §5 colour coverage)
  {
    id: 'colour-notes',
    fam: 'note',
    name: { en: 'Play the color notes', he: 'לנגן את צלילי הצבע' },
    how: { en: 'In each dominant and tonic chord, at least one note that sets the scale shown apart.', he: 'בכל אקורד דומיננטי וטוניקה, לפחות צליל אחד שמייחד את הסולם שמוצג.' },
    level: 3,
    diff: 1450,
    pass: 0.75,
    check: (ctx) => {
      const cs = ctx.opt?.colour ?? [];
      const ns = line(ctx);
      const items: { ok: boolean; beat: number }[] = [];
      for (const c of cs) {
        const inSpan = ns.filter((n) => n.beat >= c.at - 0.25 && n.beat < c.at + c.beats - 0.25);
        if (inSpan.length) items.push({ ok: inSpan.some((n) => c.pcs.includes(mod12(n.midi))), beat: c.at });
      }
      return tally(items);
    },
  },

  // ---- Ornaments from playing (owner 2026-12-21, SPEC-IMPROV-FOLD §15.4): no counting rule — each attempt is judged by its
  // quality. The blue third crushed into the major third over a dominant: Tim Richards (Music Gurus, "The blue third"): the
  // blue third is played as a grace note or a passing note, always in front of the major third. Every minor 3rd that moves
  // up a half step to the major 3rd within a beat over a dominant is an attempt; it is kept when the minor 3rd is a grace
  // (improv/graces.ts: under 70 ms or a 32nd, right before or with the 3rd) — crushed, not two notes.
  {
    id: 'blue-crush',
    fam: 'vocab',
    name: { en: 'The blue third, crushed', he: 'הטרצה הכחולה, מעוכה' },
    how: { en: 'Over a dominant chord, crush the minor 3rd into the major 3rd: a very short grace note just before it.', he: 'מעל אקורד דומיננטי, מעכו את הטרצה הקטנה אל הגדולה: צליל קישוט קצרצר רגע לפניה.' },
    level: 2,
    diff: 1200,
    pass: 0.75,
    check: (ctx) => tally(blueCrushes(ctx)),
  },

  // ---- B11d: device duties every N bars (opt.every; REVIEW §5.3 item 5, owner device duties [A])
  {
    id: 'chrom-below',
    fam: 'vocab',
    name: { en: 'A half step below a chord tone', he: 'חצי טון מתחת לצליל אקורד' },
    how: { en: 'Once every 4 bars: a half step below a chord tone, then the chord tone on the beat.', he: 'פעם בכל 4 תיבות: חצי טון מתחת לצליל אקורד, ואז צליל האקורד על הפעמה.' },
    level: 2,
    diff: 1250,
    pass: 0.75,
    check: (ctx) => {
      const ns = line(ctx);
      const hits: number[] = [];
      ns.forEach((T, i) => {
        const p = ns[i - 1];
        if (p && onBeat(T.beat) && isChordTone(ctx, T) && linked(p, T) && Math.round(T.midi) - Math.round(p.midi) === 1) hits.push(T.beat);
      });
      return perWindow(ctx, ns, hits);
    },
  },
  {
    id: 'enclose-any',
    fam: 'vocab',
    name: { en: 'Enclose a chord tone', he: 'כיתור של צליל אקורד' },
    how: { en: 'Once every 4 bars: an enclosure (notes above and below) into a chord tone on the beat.', he: 'פעם בכל 4 תיבות: כיתור (צלילים מעל ומתחת) אל צליל אקורד על הפעמה.' },
    level: 3,
    diff: 1400,
    pass: 0.75,
    check: (ctx) => perWindow(ctx, line(ctx), (['enc-ab', 'enc-ba', 'enc-step', 'enc-bebop', 'enc-delayed'] as EncId[]).flatMap((id) => encHits(ctx, id))),
  },

  // ---- SPEC-VARIATION-STEPS §9 (owner 2026-12-14): the next improvisation axes. Register, a note pool, rhythm on one note,
  // a sequence through the chords, dynamics. Each card returns its items; the constraint's `min` (variationAxes.ts) says
  // when it is scored at all (fewer items: unscored, never a zero shown).
  {
    id: 'reg-top',
    fam: 'shape',
    name: { en: 'Top register only', he: 'רק ברגיסטר העליון' },
    how: { en: 'Keep the line high: from the C above middle C up.', he: 'הקו נשאר גבוה: מהדו שמעל דו האמצעי ומעלה.' },
    level: 2,
    diff: 1150,
    pass: 0.9,
    check: (ctx) => tally(line(ctx).map((n) => ({ ok: Math.round(n.midi) >= 72, beat: n.beat }))),
  },
  {
    id: 'reg-low',
    fam: 'shape',
    name: { en: 'Low register only', he: 'רק ברגיסטר הנמוך' },
    how: { en: 'Keep the line low: up to the G above middle C.', he: 'הקו נשאר נמוך: עד הסול שמעל דו האמצעי.' },
    level: 2,
    diff: 1150,
    pass: 0.9,
    check: (ctx) => tally(line(ctx).map((n) => ({ ok: Math.round(n.midi) <= 67, beat: n.beat }))),
  },
  {
    id: 'reg-switch',
    fam: 'shape',
    name: { en: 'Switch register each phrase', he: 'רגיסטר אחר בכל משפט' },
    how: { en: 'Each new phrase sits at least a 5th higher or lower than the last.', he: 'כל משפט חדש יושב לפחות קווינטה מעל או מתחת לקודם.' },
    level: 3,
    diff: 1300,
    pass: 0.75,
    check: (ctx) => {
      const ps = phrases(line(ctx)).filter((p) => p.length >= 3);
      const med = (p: CNote[]) => {
        const s = p.map((n) => Math.round(n.midi)).sort((a, b) => a - b);
        return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
      };
      return tally(ps.slice(1).map((p, i) => ({ ok: Math.abs(med(p) - med(ps[i])) >= 7 - EPS, beat: p[0].beat })));
    },
  },
  {
    id: 'reg-octave',
    fam: 'shape',
    name: { en: 'Within one octave', he: 'בתוך אוקטבה אחת' },
    how: { en: 'The whole chorus fits inside one octave.', he: 'כל הסבב נכנס בתוך אוקטבה אחת.' },
    level: 3,
    diff: 1250,
    pass: 1,
    check: (ctx) => tally(byChorus(ctx, line(ctx)).map(({ at, ns }) => ({ ok: Math.max(...ns.map((n) => Math.round(n.midi))) - Math.min(...ns.map((n) => Math.round(n.midi))) <= 12, beat: at }))),
  },
  {
    id: 'pool-ct',
    fam: 'note',
    name: { en: 'Chord tones only', he: 'רק צלילי אקורד' },
    how: { en: 'Every note is a note of the chord under it.', he: 'כל צליל הוא צליל של האקורד שמתחתיו.' },
    level: 1,
    diff: 1000,
    pass: 0.85,
    check: (ctx) =>
      tally(
        line(ctx).flatMap((n) => {
          const s = spanOfNote(ctx, n);
          return s ? [{ ok: basicOf(s.iv).includes(relOf(n, s)), beat: n.beat }] : [];
        }),
      ),
  },
  {
    id: 'pool-37',
    fam: 'note',
    name: { en: '3rds and 7ths only', he: 'רק טרצות וספטימות' },
    how: { en: 'Every note is the 3rd or the 7th of its chord.', he: 'כל צליל הוא הטרצה או הספטימה של האקורד שלו.' },
    level: 2,
    diff: 1200,
    pass: 0.85,
    check: (ctx) =>
      tally(
        line(ctx).flatMap((n) => {
          const s = spanOfNote(ctx, n);
          if (!s) return [];
          const t = tonesOf(s.iv);
          const r = relOf(n, s);
          return [{ ok: r === t.third || r === t.seventh, beat: n.beat }];
        }),
      ),
  },
  {
    id: 'pool-three',
    fam: 'note',
    name: { en: 'Three notes', he: 'שלושה צלילים' },
    how: { en: 'Pick three notes and make the whole chorus from them.', he: 'בחרו שלושה צלילים ובנו מהם את כל הסבב.' },
    level: 1,
    diff: 1000,
    pass: 1,
    check: (ctx) => tally(byChorus(ctx, line(ctx)).map(({ at, ns }) => ({ ok: new Set(ns.map((n) => mod12(n.midi))).size <= 3, beat: at }))),
  },
  {
    id: 'one-note-rhythm',
    fam: 'rhythm',
    name: { en: 'Rhythm on one note', he: 'ריתמוס על צליל אחד' },
    how: { en: 'Each phrase on one note: the rhythm does the talking. Vary the note lengths.', he: 'כל משפט על צליל אחד: הקצב מדבר. גוונו את אורכי הצלילים.' },
    level: 1,
    diff: 1000,
    pass: 0.9,
    check: (ctx) => {
      const ps = phrases(line(ctx)).filter((p) => p.length >= 3);
      const items = ps.map((p) => ({ ok: p.every((n) => Math.round(n.midi) === Math.round(p[0].midi)), beat: p[0].beat }));
      // the variety rule: across the take the gaps between onsets (on the 8th / triplet grid, 1/6 beat) take at least
      // 3 different values — repeated quarter notes are not rhythm practice
      const iois = new Set(ps.flatMap((p) => p.slice(1).map((n, i) => Math.round((n.beat - p[i].beat) * 6))).filter((x) => x > 0 && x <= 24));
      if (iois.size < 3) return { ok: 0, total: items.length, miss: items.map((x) => x.beat) };
      return tally(items);
    },
  },
  {
    id: 'seq-chords',
    fam: 'shape',
    name: { en: 'A sequence through the chords', he: 'סקוונצה דרך האקורדים' },
    how: { en: 'Start your motif on the first chord, then carry its shape to each next chord.', he: 'פתחו מוטיב על האקורד הראשון, והעבירו את הצורה שלו לכל אקורד הבא.' },
    level: 4,
    diff: 1550,
    pass: 0.75,
    check: (ctx) => {
      const sp = bySpan(ctx, line(ctx)).filter((x) => x.ns.length >= 3);
      if (!sp.length) return { ok: 0, total: 0 };
      const motif = ivs(sp[0].ns.slice(0, 3));
      // the same interval steps, each within a semitone (a diatonic transposition), any start pitch (improvPhrasing
      // motifReturns' exact / sequence); a rhythm-only return does not count
      return tally(sp.slice(1).map(({ s, ns }) => ({ ok: ivs(ns.slice(0, 3)).every((d, k) => Math.abs(d - motif[k]) <= 1), beat: s.at })));
    },
  },
  {
    id: 'dyn-p',
    fam: 'touch',
    name: { en: 'Soft (p)', he: 'בשקט (p)' },
    how: { en: 'Play the whole line softly.', he: 'נגנו את כל הקו בשקט.' },
    level: 2,
    diff: 1200,
    pass: 0.75,
    needs: 'velocity',
    check: (ctx) => velIn(ctx, 'p'),
  },
  {
    id: 'dyn-f',
    fam: 'touch',
    name: { en: 'Loud (f)', he: 'בחוזקה (f)' },
    how: { en: 'Play the whole line loudly.', he: 'נגנו את כל הקו בחוזקה.' },
    level: 2,
    diff: 1200,
    pass: 0.75,
    needs: 'velocity',
    check: (ctx) => velIn(ctx, 'f'),
  },
  {
    id: 'dyn-cresc',
    fam: 'touch',
    name: { en: 'Each phrase grows', he: 'כל משפט מתחזק' },
    how: { en: 'Every phrase starts soft and grows louder to its end.', he: 'כל משפט מתחיל בשקט ומתחזק עד סופו.' },
    level: 3,
    diff: 1400,
    pass: 0.75,
    needs: 'velocity',
    check: (ctx) => {
      const ns = line(ctx);
      if (!ns.length || ns.some((n) => n.vel === undefined)) return { ok: 0, total: 0 };
      const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      return tally(
        phrases(ns)
          .filter((p) => p.length >= 4)
          .map((p) => {
            const v = p.map((n) => n.vel!);
            const mx = (v.length - 1) / 2;
            const my = mean(v);
            const slope = v.reduce((a, y, i) => a + (i - mx) * (y - my), 0);
            const k = Math.max(1, Math.floor(v.length / 3));
            return { ok: slope > 0 && mean(v.slice(-k)) >= mean(v.slice(0, k)) + 12 - EPS, beat: p[0].beat };
          }),
      );
    },
  },
];

/** The line's notes per chorus (opt.chorusBeats; absent: the whole take as one), choruses with fewer than 8 notes left out. */
function byChorus(ctx: CardCtx, ns: CNote[]): { at: number; ns: CNote[] }[] {
  const cb = ctx.opt?.chorusBeats && ctx.opt.chorusBeats > 0 ? ctx.opt.chorusBeats : Infinity;
  const by = new Map<number, CNote[]>();
  for (const n of ns) {
    const c = Number.isFinite(cb) ? Math.floor((n.beat + 0.25) / cb) : 0;
    by.set(c, [...(by.get(c) ?? []), n]);
  }
  return [...by.entries()].filter(([, x]) => x.length >= 8).map(([c, x]) => ({ at: Number.isFinite(cb) ? c * cb : 0, ns: x }));
}
/** dyn-p / dyn-f: the share of the line's notes inside the device's velocity band (opt.velBand). */
function velIn(ctx: CardCtx, lvl: 'p' | 'f'): CardCheck {
  const band = ctx.opt?.velBand?.[lvl];
  const ns = line(ctx);
  if (!band || !ns.length || ns.some((n) => n.vel === undefined)) return { ok: 0, total: 0 };
  return tally(ns.map((n) => ({ ok: n.vel! >= band[0] && n.vel! <= band[1], beat: n.beat })));
}

/** Onset groups (notes within 0.08 beat sound together). */
function onsets(ctx: CardCtx): CNote[][] {
  const out: CNote[][] = [];
  for (const n of sorted(ctx)) {
    const last = out[out.length - 1];
    if (last && Math.abs(last[0].beat - n.beat) <= 0.08) last.push(n);
    else out.push([n]);
  }
  return out.map((g) => g.sort((a, b) => a.midi - b.midi));
}
/** SPEC-VARIATION-STEPS §10.3: behind / ahead / on the beat against the session's baseline (opt.tfBase; the studio: the
 *  click) on raw beat positions (opt.raw). One item per take; under 12 on-beat notes or above ♩220 it is unscored. */
function feelCheck(ctx: CardCtx, rule: TfRule): CardCheck {
  const raws = ctx.opt?.raw ?? line(ctx).map((n) => n.beat);
  const t = tfTake(raws, ctx.bpm, ctx.opt?.tfBase ?? 0, rule);
  return t.scored ? { ok: t.kept ? 1 : 0, total: 1 } : { ok: 0, total: 0 };
}

/** The style cards (below), kept apart so they are listed by style. */
const STYLE_CARDS: CardDef[] = [];

// ───────────────────────────── style cards (SPEC-STYLE-FOCUS §4: rules by style) ─────────────────────────────
// Only what the research supports: docs/research/STYLE-AFROCUBAN.md §1 (the clave grid [V]: son clave 3-2 = 0, 3, 6,
// 10, 12 and 2-3 = 2, 4, 8, 11, 14 in 8th cells; "two-side" / "three-side" [V]) and §6.2 (improvising over a montuno
// [C, "can be built"]: start phrases on the two-side, end on the ponche, phrases of 2 or 4 bars, the app rule "phrase
// starts on a clave stroke"); docs/research/STYLE-BRAZIL.md §1(e) (Brazilian melodies "rarely beginning or ending on the
// downbeat" [V], Jovino; straight 8ths). The chart's first bar starts the clave cycle; 2-3 unless the take says 3-2
// ("most salsa piano guajeos use the 2-3 form" [V]). Grading is onsets against the grid only (§6.2: "grade only what
// can be measured").

/** Son clave strokes in beats within one 2-bar cycle (8 beats). */
export const CLAVE_STROKES: Record<'23' | '32', number[]> = { '23': [1, 2, 4, 5.5, 7], '32': [0, 1.5, 3, 5, 6] };
/** The two-side bar of a cycle (0 = the cycle's first bar). */
const twoSideBar = (dir: '23' | '32'): number => (dir === '23' ? 0 : 1);
/** Where in the 2-bar cycle a beat falls (0 ≤ x < 2 × meter). */
const inCycle = (ctx: CardCtx, b: number): number => ((b % (2 * ctx.meter)) + 2 * ctx.meter) % (2 * ctx.meter);
const dirOf = (ctx: CardCtx): '23' | '32' => ctx.opt?.clave ?? '23';

STYLE_CARDS.push(
  {
    id: 'clave-two-side',
    fam: 'rhythm',
    name: { en: 'Start phrases on the 2-side', he: 'להתחיל משפטים בצד ה-2 של הקלאבה' },
    how: { en: 'Every phrase begins in the clave’s two-side bar (2-3: the first bar of each pair).', he: 'כל משפט מתחיל בתיבת שתי המכות של הקלאבה (2-3: התיבה הראשונה בכל זוג).' },
    level: 3,
    diff: 1300,
    pass: 0.75,
    check: (ctx) => {
      if (ctx.meter !== 4) return { ok: 0, total: 0 };
      const two = twoSideBar(dirOf(ctx));
      return tally(phrases(line(ctx)).map((p) => ({ ok: Math.floor(inCycle(ctx, p[0].beat + 0.15) / ctx.meter) === two, beat: p[0].beat })));
    },
  },
  {
    id: 'clave-stroke',
    fam: 'rhythm',
    name: { en: 'Play over the clave: start on a stroke', he: 'לנגן על הקלאבה: להתחיל על מכה' },
    how: { en: 'Every phrase starts on one of the five clave strokes.', he: 'כל משפט מתחיל על אחת מחמש המכות של הקלאבה.' },
    level: 3,
    diff: 1320,
    pass: 0.75,
    check: (ctx) => {
      if (ctx.meter !== 4) return { ok: 0, total: 0 };
      const strokes = CLAVE_STROKES[dirOf(ctx)];
      return tally(phrases(line(ctx)).map((p) => ({ ok: strokes.some((s) => Math.abs(inCycle(ctx, p[0].beat) - s) <= 0.15 || Math.abs(inCycle(ctx, p[0].beat) - s - 2 * ctx.meter) <= 0.15), beat: p[0].beat })));
    },
  },
  {
    id: 'clave-even',
    fam: 'shape',
    name: { en: 'Phrases of 2 or 4 bars', he: 'משפטים של 2 או 4 תיבות' },
    how: { en: 'Each phrase fills 2 or 4 bars, so it never crosses the clave.', he: 'כל משפט ממלא 2 או 4 תיבות, כך שהוא לא חוצה את הקלאבה.' },
    level: 3,
    diff: 1340,
    pass: 0.7,
    check: (ctx) => {
      if (ctx.meter !== 4) return { ok: 0, total: 0 };
      const span = 2 * ctx.meter;
      return tally(
        phrases(line(ctx)).map((p) => {
          // the phrase's cycles: from the cycle it starts in to the cycle it ends in — whole cycles, 1 or 2 of them
          const a = Math.floor((p[0].beat + 0.15) / span);
          const last = p[p.length - 1];
          const b = Math.floor((last.beat + Math.min(last.dur, 1) - 0.15) / span);
          const len = last.beat + last.dur - p[0].beat;
          const cycles = b - a + 1;
          return { ok: (cycles === 1 || cycles === 2) && len >= cycles * span * 0.5 - EPS, beat: p[0].beat };
        }),
      );
    },
  },
  {
    id: 'clave-ponche',
    fam: 'shape',
    name: { en: 'Land on the ponche', he: 'לנחות על הפונצ׳ה' },
    how: { en: 'End each phrase on beat 4 of the three-side bar.', he: 'לסיים כל משפט בפעמה 4 של תיבת שלוש המכות.' },
    level: 4,
    diff: 1380,
    pass: 0.7,
    check: (ctx) => {
      if (ctx.meter !== 4) return { ok: 0, total: 0 };
      const three = 1 - twoSideBar(dirOf(ctx));
      const ponche = three * ctx.meter + 3;
      return tally(phrases(line(ctx)).map((p) => ({ ok: Math.abs(inCycle(ctx, p[p.length - 1].beat) - ponche) <= 0.2, beat: p[p.length - 1].beat })));
    },
  },
  {
    id: 'samba-phrase',
    fam: 'rhythm',
    name: { en: 'A samba phrase', he: 'משפט סמבה' },
    how: { en: 'Straight eighths; every phrase starts and ends off the downbeat (anticipate it).', he: 'שמיניות ישרות; כל משפט מתחיל ונגמר לא על הפעמה הראשונה (להקדים אותה).' },
    level: 3,
    diff: 1280,
    pass: 0.75,
    check: (ctx) => {
      const ps = phrases(line(ctx));
      const onOne = (b: number) => Math.abs(b - barOf(ctx, b + 0.15) * ctx.meter) <= 0.15;
      // straight (not swung): an off-beat note sits near the half beat, not at the swung two-thirds
      const swung = (n: CNote) => Math.abs((n.beat % 1) - 2 / 3) < 0.07;
      return tally(ps.map((p) => ({ ok: !onOne(p[0].beat) && !onOne(p[p.length - 1].beat) && !p.some(swung), beat: p[0].beat })));
    },
  },
);

CARDS.push(...STYLE_CARDS);

// ───────────────────────────── the studio's older rules, as cards ─────────────────────────────
// SPEC-IMPROV-FOLD Appendix A (owner 2026-12-20, leftovers 2026-12-22): the note, rhythm and shape rules the studio checked
// in its own code (improvRules.ts checkRules) are rule cards now, so the one stage engine can serve every challenge and
// the ladder charts keep their measure. The checks are the studio's, unchanged: notes longer than 40 ms in onset order,
// "on the beat" within 0.15 / 0.12 of a whole beat, the chord at the beat the note starts in (0.15 early belongs to it),
// a phrase ends at a rest of 0.9 beat, an unbroken eighth line has two onsets in every beat. Three rules had a card twin
// and went to it: one note (one-note-rhythm), three notes (pool-three), within one octave (reg-octave).

/** The notes the studio's rules read: longer than 40 ms, in onset order. */
const studioNotes = (ctx: CardCtx): CNote[] => ctx.notes.filter((n) => (n.dur * 60) / ctx.bpm > 0.04).slice().sort((a, b) => a.beat - b.beat);
/** The chord at a beat, as the studio read its chart: the chart's own chorus repeated (opt.cycle) or the spans as one long
 *  chart; `i` is the chord's place in that chart (the same chord object on every chorus). */
function studioChord(ctx: CardCtx, beat: number): { s: CSpan; i: number } | null {
  const cy = ctx.opt?.cycle;
  const S = cy ? cy.spans : ctx.spans;
  if (!S.length) return null;
  let total = cy ? cy.beats : 0;
  if (!cy) {
    const end = Math.max(ctx.meter, ...ctx.spans.map((s) => s.at + s.beats), ...ctx.notes.map((n) => n.beat + n.dur));
    total = Math.max(1, Math.ceil(end / ctx.meter - 1e-6)) * ctx.meter;
  }
  if (!total) return null;
  const B = Math.floor(beat + 0.15);
  const b = ((B % total) + total) % total;
  let i = 0;
  S.forEach((s, k) => {
    if (s.at <= b + 1e-6) i = k;
  });
  return { s: S[i], i };
}
const studioScale = (iv: number[]): number[] => MODE_STEPS[chordScales(iv)[0]].map((x) => x % 12);
const studioOnBeat = (b: number): boolean => frac(b) < 0.15 || frac(b) > 0.88;
/** Phrases: a rest of more than 0.9 beat starts a new one. */
function studioPhrases(ns: CNote[]): CNote[][] {
  const out: CNote[][] = [];
  for (const n of ns) {
    const last = out[out.length - 1];
    if (last && n.beat - (last[last.length - 1].beat + last[last.length - 1].dur) <= 0.9) last.push(n);
    else out.push([n]);
  }
  return out;
}
const NOTE_LIMIT: Record<string, number> = { 'two-notes': 2, 'five-notes': 5 };

function studioCheck(id: string, ctx: CardCtx): CardCheck {
  const notes = studioNotes(ctx);
  const items: { ok: boolean; beat: number }[] = [];
  const mark = (beat: number, ok: boolean) => items.push({ ok, beat });
  const m = (n: CNote) => Math.round(n.midi);
  const barIdx = (b: number) => Math.floor(b / ctx.meter + 1e-6);
  const isChordTone = (n: CNote): boolean => {
    const c = studioChord(ctx, n.beat);
    if (!c) return false;
    const T = tonesOf(c.s.iv);
    return [T.root, T.third, T.fifth, T.seventh].includes(mod12(n.midi - c.s.root));
  };
  const limit = NOTE_LIMIT[id];
  if (limit) {
    const counts = new Map<number, number>();
    for (const n of notes) counts.set(mod12(n.midi), (counts.get(mod12(n.midi)) ?? 0) + 1);
    const keep = new Set([...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([p]) => p));
    for (const n of notes) mark(n.beat, keep.has(mod12(n.midi)));
  } else if (id === 'blues-scale') {
    const home = (ctx.opt?.cycle?.spans ?? ctx.spans)[0]?.root ?? 0;
    for (const n of notes) mark(n.beat, [0, 3, 5, 6, 7, 10].includes((mod12(n.midi) - home + 12) % 12));
  } else if (RULE_CARDS[id]?.fam === 'note') {
    let prev: number | null = null;
    let prevNote: CNote | null = null;
    for (const n of notes) {
      const c = studioChord(ctx, n.beat);
      if (!c) continue;
      const ch = c.s;
      const rel = (mod12(n.midi) - ch.root + 12) % 12;
      const tones = ch.iv.map((x) => x % 12);
      const T = tonesOf(ch.iv);
      const basic = [T.root, T.third, T.fifth, T.seventh].filter((x): x is number => x !== undefined);
      const b = n.beat;
      const onStrong = Math.abs(b - Math.round(b)) < 0.2 && Math.round(b) % 2 === 0;
      const changed = c.i !== prev;
      const linked = !!prevNote && n.beat - (prevNote.beat + prevNote.dur) <= 1;
      switch (id) {
        case 'scale':
          mark(b, studioScale(ch.iv).includes(rel));
          break;
        case 'chord-tones':
          mark(b, tones.includes(rel));
          break;
        case 'triad':
          mark(b, [T.root, T.third, T.fifth].includes(rel));
          break;
        case 'guide-tones':
          mark(b, rel === T.third || rel === (T.seventh ?? T.fifth));
          break;
        case 'upper': {
          const ninth = tones.find((x) => x === 1 || x === 2 || (x === 3 && T.third === 4)) ?? studioScale(ch.iv)[1];
          mark(b, [T.third, T.fifth, T.seventh, ninth].includes(rel));
          break;
        }
        case 'no-roots':
          mark(b, rel !== 0);
          break;
        case 'pentatonic':
          mark(b, (T.third === 3 ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]).includes(rel));
          break;
        case 'guide-beats':
          if (onStrong) mark(b, rel === ch.iv[1] % 12 || rel === (ch.iv[3] ?? ch.iv[2]) % 12);
          break;
        case 'target-3':
          if (changed) mark(b, rel === ch.iv[1] % 12);
          break;
        case 'target-7':
          if (changed) mark(b, rel === (T.seventh ?? T.root));
          break;
        case 'target-tension':
          if (changed) mark(b, studioScale(ch.iv).concat(tones.filter((x) => !basic.includes(x))).includes(rel) && !basic.includes(rel));
          break;
        case 'enclose':
          if (onStrong) mark(b, basic.includes(rel) && linked && Math.abs(m(n) - m(prevNote!)) === 1);
          break;
        case 'connect':
          if (changed && linked && prev !== null) mark(b, Math.abs(m(n) - m(prevNote!)) <= 2);
          break;
      }
      prev = c.i;
      prevNote = n;
    }
  } else if (id === 'space' || id === 'one-on') {
    for (const n of notes) mark(n.beat, id === 'space' ? barIdx(n.beat) % 4 < 2 : barIdx(n.beat) % 2 === 0);
  } else if (id === 'half-notes') {
    notes.forEach((n, i) => mark(n.beat, studioOnBeat(n.beat) && (i === notes.length - 1 || n.dur >= 1.6)));
  } else if (id === 'offbeats') {
    for (const n of notes) mark(n.beat, !studioOnBeat(n.beat));
  } else if (id === 'no-one') {
    for (const n of notes) {
      const inBar = n.beat - barIdx(n.beat) * ctx.meter;
      mark(n.beat, !(inBar < 0.15 || inBar > ctx.meter - 0.12));
    }
  } else if (id === 'start-and') {
    for (const p of studioPhrases(notes)) mark(p[0].beat, !studioOnBeat(p[0].beat));
  } else if (id === 'dotted' || id === 'quarter-triplets') {
    const unit = id === 'dotted' ? 1.5 : 2 / 3;
    const tol = id === 'dotted' ? 0.14 : 0.1;
    for (const n of notes) {
      const f = n.beat % unit;
      mark(n.beat, f < tol || f > unit - tol);
    }
  } else if (id === 'same-rhythm') {
    const byBar = new Map<number, Set<number>>();
    for (const n of notes) {
      const bi = barIdx(n.beat);
      const pos = Math.round((n.beat - bi * ctx.meter) * 4) / 4;
      if (!byBar.has(bi)) byBar.set(bi, new Set());
      byBar.get(bi)!.add(pos % ctx.meter);
    }
    const order = [...byBar.keys()].sort((a, b) => a - b);
    const ref = order.length ? byBar.get(order[0])! : new Set<number>();
    for (const bi of order.slice(1)) {
      const q = byBar.get(bi)!;
      const inter = [...q].filter((x) => ref.has(x)).length;
      const uni = new Set([...q, ...ref]).size;
      mark(bi * ctx.meter, uni > 0 && inter / uni >= 0.6);
    }
  } else if (id === 'quarters' || id === 'eighths' || id === 'triplets' || id === 'sixteenths') {
    const grid = id === 'quarters' ? [0] : id === 'eighths' ? [0, 0.5, 2 / 3] : id === 'triplets' ? [0, 1 / 3, 2 / 3] : [0, 0.25, 0.5, 0.75];
    const tol = id === 'sixteenths' ? 0.08 : 0.11;
    for (const n of notes) {
      const f = frac(n.beat);
      mark(n.beat, grid.some((g) => Math.abs(f - g) < tol) || f > 1 - tol);
    }
    // continuous eighths: also no holes — every beat of the take has two onsets
    if (id === 'eighths' && notes.length) {
      const first = Math.floor(notes[0].beat);
      const last = Math.floor(notes[notes.length - 1].beat);
      for (let b = first; b <= last; b++) mark(b, notes.filter((x) => Math.floor(x.beat + 0.1) === b).length >= 2);
    }
  } else if (id === 'fifth') {
    let lo = notes.length ? m(notes[0]) : 0;
    let best = -1;
    for (const a of notes) {
      const k = notes.filter((b) => m(b) >= m(a) && m(b) <= m(a) + 7).length;
      if (k > best) [best, lo] = [k, m(a)];
    }
    for (const n of notes) mark(n.beat, m(n) >= lo && m(n) <= lo + 7);
  } else {
    const phrasesOf = studioPhrases(notes);
    if (id === 'short-phrases') {
      for (const p of phrasesOf) p.forEach((n, i) => mark(n.beat, i < 4));
    } else if (id === 'peak-once') {
      const top = Math.max(...notes.map(m));
      notes.filter((n) => m(n) === top).forEach((n, i) => mark(n.beat, i === 0));
    } else if (id === 'motif') {
      const shaped = phrasesOf.filter((p) => p.length >= 3);
      const sig = (p: CNote[]) => [m(p[1]) - m(p[0]), m(p[2]) - m(p[1])];
      const ref = shaped[0] ? sig(shaped[0]) : null;
      for (const p of shaped.slice(1)) {
        const g = sig(p);
        mark(p[0].beat, !!ref && Math.abs(g[0] - ref[0]) <= 1 && Math.abs(g[1] - ref[1]) <= 1 && Math.sign(g[0]) === Math.sign(ref[0]));
      }
    } else {
      for (const p of phrasesOf) {
        const end = p[p.length - 1];
        if (id === 'long-lines') mark(end.beat, p.length >= 8);
        else if (id === 'end-chord-tone') mark(end.beat, isChordTone(end));
        else if (p.length >= 2 && (id === 'rise' || id === 'fall')) mark(end.beat, id === 'rise' ? m(end) > m(p[0]) : m(end) < m(p[0]));
        else if (p.length >= 3 && id === 'arch') {
          const top = Math.max(...p.map(m));
          const at = p.findIndex((n) => m(n) === top);
          mark(end.beat, at > 0 && at < p.length - 1);
        }
      }
    }
  }
  return tally(items);
}
const studio = (id: string, fam: CardFam, name: Bi, how: Bi, level: number, diff: number): CardDef => ({ id, fam, name, how, level, diff, pass: 0.8, check: (ctx) => studioCheck(id, ctx) });
/** The studio's rules (above), in the studio's family order. */
const STUDIO_CARDS: CardDef[] = [
  studio('scale', 'note', { en: 'Stay in the scale', he: 'להישאר בסולם' }, { en: 'Only notes of each bar’s scale.', he: 'רק צלילים מהסולם של כל תיבה.' }, 1, 1000),
  studio('chord-tones', 'note', { en: 'Chord tones only', he: 'רק צלילי אקורד' }, { en: 'Only 1, 3, 5, 7 of the chord you are on — arpeggios.', he: 'רק 1, 3, 5, 7 של האקורד הנוכחי — ארפג׳יו.' }, 2, 1150),
  studio('guide-beats', 'note', { en: '3rd or 7th on 1 and 3', he: 'טרצה או ספטימה על 1 ו־3' }, { en: 'Free between the beats, but a guide tone (3rd / 7th) on beats 1 and 3.', he: 'חופשי בין הפעמות, אבל צליל מנחה (טרצה / ספטימה) על פעמות 1 ו־3.' }, 5, 1600),
  studio('target-3', 'note', { en: 'Land on the 3rd', he: 'לנחות על הטרצה' }, { en: 'Start every new chord on its 3rd.', he: 'להתחיל כל אקורד חדש על הטרצה שלו.' }, 2, 1150),
  studio('two-notes', 'note', { en: 'Two notes only', he: 'רק שני צלילים' }, { en: 'Pick two pitch names. Hear how they change meaning as the chords move under them.', he: 'בחרו שני צלילים. שמעו איך המשמעות שלהם משתנה כשהאקורדים זזים מתחתם.' }, 1, 1000),
  studio('five-notes', 'note', { en: 'Five notes only', he: 'רק חמישה צלילים' }, { en: 'Five pitch names for the whole chorus — make every one count.', he: 'חמישה צלילים לכל הסבב — שכל אחד מהם ייחשב.' }, 4, 1450),
  studio('triad', 'note', { en: 'Triad notes only', he: 'רק צלילי המשולש' }, { en: 'Only 1, 3 and 5 of the chord you are on.', he: 'רק 1, 3 ו־5 של האקורד הנוכחי.' }, 1, 1000),
  studio('guide-tones', 'note', { en: 'Guide tones only', he: 'רק צלילים מנחים' }, { en: 'Only the 3rd and the 7th of each chord — the notes that name it.', he: 'רק הטרצה והספטימה של כל אקורד — הצלילים שנותנים לו את השם.' }, 2, 1150),
  studio('upper', 'note', { en: 'Upper chord tones: 3 5 7 9', he: 'הקומות העליונות: 3 5 7 9' }, { en: 'Arpeggiate from the 3rd: 3, 5, 7 and 9 — no roots. The modern sound.', he: 'ארפג׳יו מהטרצה: 3, 5, 7 ו־9 — בלי שורש. הסאונד המודרני.' }, 3, 1300),
  studio('no-roots', 'note', { en: 'No roots', he: 'בלי שורש' }, { en: 'Anything but the root of the chord you are on.', he: 'הכל חוץ מהשורש של האקורד הנוכחי.' }, 2, 1150),
  studio('pentatonic', 'note', { en: 'Pentatonic of each chord', he: 'פנטטוני לכל אקורד' }, { en: 'Major pentatonic on major and dominant chords, minor pentatonic on minor ones.', he: 'פנטטוני מז׳ורי על אקורדים מז׳וריים ודומיננטים, מינורי על מינוריים.' }, 2, 1150),
  studio('blues-scale', 'note', { en: 'Blues scale of the key', he: 'סולם בלוז של הבית' }, { en: 'One blues scale over everything (1 ♭3 4 ♭5 5 ♭7 of the first chord’s root).', he: 'סולם בלוז אחד מעל הכל (1 ♭3 4 ♭5 5 ♭7 מהשורש של האקורד הראשון).' }, 1, 1000),
  studio('target-7', 'note', { en: 'Land on the 7th', he: 'לנחות על הספטימה' }, { en: 'Start every new chord on its 7th.', he: 'להתחיל כל אקורד חדש על הספטימה שלו.' }, 3, 1300),
  studio('target-tension', 'note', { en: 'Land on a tension', he: 'לנחות על טנשן' }, { en: 'Start every new chord on a color note: 9, 11 or 13 (♭9, ♯11 … on altered chords).', he: 'להתחיל כל אקורד על צליל צבע: 9, 11 או 13 (♭9, ♯11 … באקורדים אלטרד).' }, 4, 1450),
  studio('enclose', 'note', { en: 'Approach from a half step', he: 'גישה מחצי טון' }, { en: 'Every chord tone on beats 1 and 3 is reached from a half step above or below.', he: 'כל צליל אקורד על פעמות 1 ו־3 מגיע מחצי טון מעליו או מתחתיו.' }, 4, 1450),
  studio('connect', 'note', { en: 'Connect the chords', he: 'לחבר את האקורדים' }, { en: 'When the chord changes, move by a step at most — no jumps across the bar line.', he: 'כשהאקורד מתחלף, לזוז לכל היותר צעד — בלי קפיצות מעל קו התיבה.' }, 3, 1300),
  studio('eighths', 'rhythm', { en: 'Continuous eighths', he: 'שמיניות רצופות' }, { en: 'An unbroken line of eighth notes (swung is fine) through the changes.', he: 'קו רצוף של שמיניות (גם בסווינג) לאורך כל המהלך.' }, 1, 1000),
  studio('triplets', 'rhythm', { en: 'Triplets only', he: 'רק טריולות' }, { en: 'Every note on an eighth-note triplet.', he: 'כל צליל על טריולה של שמיניות.' }, 1, 1000),
  studio('quarters', 'rhythm', { en: 'Quarter notes only', he: 'רק רבעים' }, { en: 'One note on each beat — choose them well.', he: 'צליל אחד בכל פעמה — בחרו אותם היטב.' }, 1, 1000),
  studio('sixteenths', 'rhythm', { en: 'Sixteenths', he: 'שש־עשריות' }, { en: 'Runs of sixteenth notes.', he: 'ריצות של שש־עשריות.' }, 5, 1600),
  studio('space', 'rhythm', { en: 'Two bars on, two off', he: 'שתי תיבות כן, שתיים לא' }, { en: 'Play two bars, rest two bars — question and answer with yourself.', he: 'מנגנים שתי תיבות, שותקים שתיים — שאלה ותשובה עם עצמכם.' }, 2, 1150),
  studio('half-notes', 'rhythm', { en: 'Long notes only', he: 'רק צלילים ארוכים' }, { en: 'Half notes or longer, on the beat — a melody that breathes.', he: 'חצאים או ארוכים יותר, על הפעמה — מנגינה שנושמת.' }, 1, 1000),
  studio('offbeats', 'rhythm', { en: 'Off the beat only', he: 'רק בין הפעמות' }, { en: 'Every note starts on an "and" — never on the beat.', he: 'כל צליל מתחיל על ה"וְ" — אף פעם לא על הפעמה.' }, 1, 1000),
  studio('no-one', 'rhythm', { en: 'Rest on beat 1', he: 'לשתוק על פעמה 1' }, { en: 'Nothing starts on the downbeat of a bar — phrase across the bar line.', he: 'שום צליל לא מתחיל בפעמה הראשונה של התיבה — משפטים שחוצים את קו התיבה.' }, 3, 1300),
  studio('start-and', 'rhythm', { en: 'Start phrases on an "and"', he: 'להתחיל משפטים על "וְ"' }, { en: 'Every phrase begins off the beat — the bebop way in.', he: 'כל משפט מתחיל בין הפעמות — הכניסה של הביבופ.' }, 3, 1300),
  studio('dotted', 'rhythm', { en: 'Three over four', he: 'שלוש על ארבע' }, { en: 'Notes every dotted quarter (1½ beats) — a cross-rhythm against the band.', he: 'צליל כל רבע מנוקד (פעמה וחצי) — קצב צולב מול הלהקה.' }, 4, 1450),
  studio('quarter-triplets', 'rhythm', { en: 'Quarter-note triplets', he: 'טריולות של רבעים' }, { en: 'Three even notes over every two beats — float over the time.', he: 'שלושה צלילים שווים על כל שתי פעמות — לרחף מעל הזמן.' }, 4, 1450),
  studio('one-on', 'rhythm', { en: 'One bar on, one off', he: 'תיבה כן, תיבה לא' }, { en: 'Play one bar, rest one bar. Short ideas, lots of air.', he: 'מנגנים תיבה, שותקים תיבה. רעיונות קצרים והרבה אוויר.' }, 1, 1000),
  studio('same-rhythm', 'rhythm', { en: 'One rhythm, every bar', he: 'קצב אחד בכל תיבה' }, { en: 'Choose a one-bar rhythm in your first bar and keep it; only the notes change.', he: 'בחרו קצב של תיבה בתיבה הראשונה והישארו איתו; רק הצלילים משתנים.' }, 3, 1300),
  studio('fifth', 'shape', { en: 'Within a fifth', he: 'בתוך קווינטה' }, { en: 'Five neighboring notes, one hand position, the whole chorus.', he: 'חמישה צלילים שכנים, תנוחת יד אחת, לאורך כל הסבב.' }, 1, 1000),
  studio('short-phrases', 'shape', { en: 'Short phrases', he: 'משפטים קצרים' }, { en: 'At most four notes, then a breath.', he: 'לכל היותר ארבעה צלילים, ואז נשימה.' }, 1, 1000),
  studio('long-lines', 'shape', { en: 'Long lines', he: 'קווים ארוכים' }, { en: 'Every phrase at least eight notes without stopping.', he: 'כל משפט לפחות שמונה צלילים בלי לעצור.' }, 4, 1450),
  studio('rise', 'shape', { en: 'Every phrase climbs', he: 'כל משפט עולה' }, { en: 'Each phrase ends higher than it started.', he: 'כל משפט נגמר גבוה יותר משהתחיל.' }, 2, 1150),
  studio('fall', 'shape', { en: 'Every phrase falls', he: 'כל משפט יורד' }, { en: 'Each phrase ends lower than it started — the way most jazz lines resolve.', he: 'כל משפט נגמר נמוך יותר משהתחיל — כמו שרוב קווי הג׳אז נפתרים.' }, 2, 1150),
  studio('arch', 'shape', { en: 'Arch phrases', he: 'משפטים בצורת קשת' }, { en: 'Each phrase rises to a peak in the middle and comes down.', he: 'כל משפט עולה לשיא באמצע ויורד.' }, 2, 1150),
  studio('motif', 'shape', { en: 'Develop one motif', he: 'לפתח מוטיב אחד' }, { en: 'Every phrase starts with the shape of your first one (the same first two moves, any pitch).', he: 'כל משפט מתחיל בצורה של הראשון (אותם שני מעברים ראשונים, מכל גובה).' }, 3, 1300),
  studio('end-chord-tone', 'shape', { en: 'End on a chord tone', he: 'לסיים על צליל אקורד' }, { en: 'Every phrase ends on a note of the chord under it.', he: 'כל משפט מסתיים על צליל של האקורד שמתחתיו.' }, 2, 1150),
  studio('peak-once', 'shape', { en: 'One high point', he: 'שיא אחד' }, { en: 'Save the highest note for one moment in the chorus — play it once.', he: 'לשמור את הצליל הגבוה ביותר לרגע אחד בסבב — לנגן אותו פעם אחת.' }, 3, 1300),
];
CARDS.push(...STUDIO_CARDS);
/** The studio's older rules now cards (the ladder charts' rules among them). */
export const STUDIO_CARD_IDS: string[] = STUDIO_CARDS.map((c) => c.id);

/** The style cards' ids (SPEC-STYLE-FOCUS §4). */
export const STYLE_CARD_IDS: string[] = STYLE_CARDS.map((c) => c.id);

export const RULE_CARDS: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const CARD_IDS: string[] = CARDS.map((c) => c.id);

export function checkCard(id: string, ctx: CardCtx): CardCheck {
  const c = RULE_CARDS[id];
  return c ? c.check(ctx) : { ok: 0, total: 0 };
}
/** The share of a card to keep: a take's own share for it (an improvisation stage's lighter share, B12), else the card's. */
export const cardNeed = (id: string, own?: Record<string, number>): number => own?.[id] ?? RULE_CARDS[id]?.pass ?? 0.8;
export const cardKept = (id: string, c: CardCheck, own?: Record<string, number>): boolean => c.total > 0 && c.ok / c.total >= cardNeed(id, own) - 1e-9;

// ───────────────────────────── adapters ─────────────────────────────

/** A parsed chart's chords as spans, repeated over `bars` bars. */
export function spansOfChart(chart: ParsedChart, meter: number, bars: number): CSpan[] {
  const out: CSpan[] = [];
  const len = Math.max(1, chart.bars);
  if (!chart.chords.length) return out;
  for (let rep = 0; rep * len < bars; rep++)
    chart.chords.forEach((c, i) => {
      const at = (rep * len + c.bar) * meter + c.at;
      if (at >= bars * meter - EPS) return;
      const nx = chart.chords[i + 1];
      const end = nx ? (rep * len + nx.bar) * meter + nx.at : (rep + 1) * len * meter;
      out.push({ at, beats: Math.min(end, bars * meter) - at, root: c.root, iv: c.iv });
    });
  return out;
}
/** Intervals of the bebopVocab chord qualities (VQ). */
export const VQ_IV: Record<string, number[]> = {
  maj7: [0, 4, 7, 11],
  '6': [0, 4, 7, 9],
  m7: [0, 3, 7, 10],
  m6: [0, 3, 7, 9],
  '7': [0, 4, 7, 10],
  '7b9': [0, 4, 7, 10, 13],
  alt: [0, 4, 10, 13, 15, 20],
  hd7: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
};
/** Chords {root, quality, beats} (bebopVocab VQ / LINE_Q qualities) as spans from beat 0. */
export function spansOfVChords(chords: { r: number; q: string; beats: number }[]): CSpan[] {
  let at = 0;
  return chords.map((c) => {
    const s = { at, beats: c.beats, root: mod12(c.r), iv: VQ_IV[c.q] ?? VQ_IV.maj7 };
    at += c.beats;
    return s;
  });
}
/** Played notes in seconds (the studio's take) as card notes. */
export function notesOfSeconds(played: { start: number; end: number; midi: number; vel?: number }[], bpm: number): CNote[] {
  const b = bpm / 60;
  return played.map((n) => ({ beat: n.start * b, dur: Math.max(0, n.end - n.start) * b, midi: n.midi, ...(n.vel !== undefined ? { vel: n.vel } : {}) }));
}
export function ctxOfSeconds(played: { start: number; end: number; midi: number; vel?: number }[], bpm: number, spans: CSpan[], meter = 4, opt?: CardOpt): CardCtx {
  return { notes: notesOfSeconds(played, bpm), spans, meter, bpm, opt };
}

// ───────────────────────────── a take against rules (the ladder charts' rules, checked by cards) ─────────────────────────────

/** A played note in seconds from the chart's first beat (MIDI velocity when known). */
export interface PlayedNote {
  start: number;
  end: number;
  midi: number;
  vel?: number;
}
export interface RuleCheck {
  rule: string;
  ok: number;
  total: number;
}
export interface RulesReport {
  notes: number;
  checks: RuleCheck[];
  /** Per bar (of the performance): notes and rule breaks. */
  bars: { notes: number; breaks: number }[];
  /** 0..1: the mean compliance of the active rules (0 with fewer than 4 notes). */
  score: number;
}
/**
 * A take against rule cards over a chart repeated through the take (the improvisation ladder charts' rules, the block
 * take's check): notes longer than 40 ms, the chart's chorus repeated (`cycle`), per bar the breaks. Unknown ids are skipped.
 */
export function checkRules(played: PlayedNote[], chart: ParsedChart, meter: number, bpm: number, rules: readonly (string | null | undefined)[], totalBars?: number, opt?: CardOpt): RulesReport {
  const beatS = 60 / bpm;
  const notes = played.filter((n) => n.end - n.start > 0.04).sort((a, b) => a.start - b.start);
  const nBars = totalBars ?? Math.max(1, Math.ceil((notes.length ? notes[notes.length - 1].end : 0) / beatS / meter));
  const bars = Array.from({ length: nBars }, () => ({ notes: 0, breaks: 0 }));
  const barOfBeat = (b: number) => Math.max(0, Math.min(nBars - 1, Math.floor(b / meter + 1e-6)));
  for (const n of notes) bars[barOfBeat(n.start / beatS)].notes++;
  const cycle = {
    spans: chart.chords.map((c, i) => {
      const at = c.bar * meter + c.at;
      const nx = chart.chords[i + 1];
      return { at, beats: (nx ? nx.bar * meter + nx.at : chart.bars * meter) - at, root: c.root, iv: c.iv };
    }),
    beats: chart.bars * meter,
  };
  const ctx: CardCtx = { notes: notesOfSeconds(notes, bpm), spans: spansOfChart(chart, meter, nBars), meter, bpm, opt: { ...opt, cycle } };
  const checks: RuleCheck[] = [];
  for (const rule of rules) {
    if (!rule || !RULE_CARDS[rule]) continue;
    const r = RULE_CARDS[rule].check(ctx);
    checks.push({ rule, ok: r.ok, total: r.total });
    for (const b of r.miss ?? []) bars[barOfBeat(b)].breaks++;
  }
  const active = checks.filter((c) => c.total > 0);
  const score = notes.length < 4 || !active.length ? 0 : Math.round((active.reduce((a, c) => a + c.ok / c.total, 0) / active.length) * 1000) / 1000;
  return { notes: notes.length, checks, bars, score };
}

/** The licks a lick card counts: the player's pool, else the listed library licks, else the whole library. Approach
 *  cells never count (a half step into a chord tone is not "a lick of mine"). B5 (SPEC-PRACTICE-BY-SUBAREA §5 W5): an
 *  explicitly empty list means none — a learner with no licks yet has no lick to use (never the whole library). */
function poolOf(ctx: CardCtx): Lick[] {
  const own = (ctx.opt?.licks ?? []).filter((l) => !l.cell);
  if (own.length) return own;
  // SPEC-IMPROV-FOLD §14.6: every id of the learner's pool resolves — the library, the line families' licks (ln-), and the
  // learner's own Encore / Vocabulary phrases (registered by vocab.lickPoolIds); before, only library ids were kept
  if (ctx.opt?.lickIds) return ctx.opt.lickIds.flatMap((id) => lickById(id) ?? []);
  return LICKS;
}
/** Clean uses of any of the licks over their chords (exact or varied, in time; one per occurrence). */
export function lickHits(ctx: CardCtx, pool: Lick[]): LickHit[] {
  const chart: ChartSpan[] = ctx.spans.map((s) => ({ root: s.root, q: qualityOfIntervals(s.iv), at: s.at, beats: s.beats }));
  const imp: ImpNote[] = line(ctx).map((n) => ({ beat: n.beat, midi: Math.round(n.midi) }));
  if (imp.length < 3) return [];
  return pool.flatMap((l) => findLick(l, imp, chart, { shape: false, varied: true, meter: ctx.meter, ...(ctx.opt?.lickTol ? { tol: ctx.opt.lickTol } : {}) }).filter((h) => h.overChord && h.tight !== false));
}
/** The same hits, each with its lick (the new-key card needs which lick it was). */
function lickHitsWith(ctx: CardCtx, pool: Lick[]): { l: Lick; h: LickHit }[] {
  const chart: ChartSpan[] = ctx.spans.map((s) => ({ root: s.root, q: qualityOfIntervals(s.iv), at: s.at, beats: s.beats }));
  const imp: ImpNote[] = line(ctx).map((n) => ({ beat: n.beat, midi: Math.round(n.midi) }));
  if (imp.length < 3) return [];
  return pool.flatMap((l) => findLick(l, imp, chart, { shape: false, varied: true, meter: ctx.meter, ...(ctx.opt?.lickTol ? { tol: ctx.opt.lickTol } : {}) }).filter((h) => h.overChord && h.tight !== false).map((h) => ({ l, h })));
}
