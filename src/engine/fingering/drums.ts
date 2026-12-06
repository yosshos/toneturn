// SPEC-FINGERING §12 (F9, the part that can start now): drums orchestrated stickings. On an e-kit the MIDI carries the
// pad, not the hand; orchestration plays each hand on its own voice (R on V_R, L on V_L), so the pad proves the hand.
// Here: the drum per-note log (`nl` with `x` = 'h' at each hand-change site and `f` = the hand letter), the drum trace
// builder (v4 with `nl`, `vr`, `cell`; recorded, never pooled), `orchestrate`, the crosstalk-safe wrong pad, and the
// drum evidence stream's rows (orchestrated takes only, exempt from the `vr` exclusion). The drum flags, cap and report
// wait for SPEC-HOLISTIC-2 step 1. Orchestrated takes need the player's consent (`fingeringOrch`, default off) and stop
// when "Suggest fingering work" is off. Pure.

import type { Drill, DrumVoice, ExpNote, NoteResult, TakeMetrics } from '../drills/types';
import type { NoteLog, TakeKind, TakeTrace } from '../drills/tendency';
import { VOICE_NOTE } from '../drumKit';
import { cellKeyOfId } from './cell';
import { specStoredAs } from '../registry/owner';

/** The orchestration map (§12.2): V_R chosen by the player (default floor tom; high tom when the kit map has none),
 *  V_L = snare; a swap for left-handed setups. */
export interface OrchMap {
  R: DrumVoice;
  L: DrumVoice;
}
export function orchMap(o: { floorTom?: boolean; swap?: boolean; right?: DrumVoice } = {}): OrchMap {
  const r: DrumVoice = o.right ?? (o.floorTom === false ? 'tom1' : 'tom3');
  return o.swap ? { R: 'snare', L: r } : { R: r, L: 'snare' };
}

/** Orchestrated takes may run: consent given and offers on (§12.3, §14.6). */
export const orchAllowed = (s: { fingeringOrch?: boolean; fingeringOffer?: boolean }): boolean => !!s.fingeringOrch && s.fingeringOffer !== false;

/** A sticking rudiment with mixed stickings (§12.2: paradiddles, doubles, six-stroke rolls; not flams or drags in v1):
 *  every note is a hand stroke, both hands play, and some hand plays twice in a row. */
export function isMixedSticking(d: Drill): boolean {
  if (!specStoredAs(d.spec, 'drums')) return false;
  const hs = [...d.notes].sort((a, b) => a.beat - b.beat).filter((n) => !n.chordId);
  if (hs.length < 4 || hs.some((n) => n.hand !== 'R' && n.hand !== 'L')) return false;
  if (!hs.some((n) => n.hand === 'R') || !hs.some((n) => n.hand === 'L')) return false;
  if (d.notes.some((n) => (n as ExpNote & { grace?: boolean }).grace)) return false;
  return hs.some((n, i) => i > 0 && hs[i - 1].hand === n.hand);
}

/** `orchestrate(drill, map)` (§12.2): the same rhythm, each stroke on its hand's voice. */
export function orchestrate(d: Drill, map: OrchMap): Drill {
  const notes = d.notes.map((n) => {
    const v = n.hand === 'L' ? map.L : map.R;
    return { ...n, voice: v, pitch: VOICE_NOTE[v] };
  });
  return { ...d, itemId: `${d.itemId}~fg:O`, notes };
}

/** Sites (§12.2): the first stroke after each change of hand (indices into the sorted strokes). */
export function handSites(hands: ('R' | 'L')[]): number[] {
  return hands.map((h, i) => (i > 0 && hands[i - 1] !== h ? i : -1)).filter((i) => i >= 0);
}
/** The sticking's period (the shortest repeat of the hand sequence, ≤ 16), so a site is named by its place in it. */
export function stickingPeriod(hands: ('R' | 'L')[]): number {
  for (let p = 1; p <= Math.min(16, hands.length); p++) if (hands.every((h, i) => i + p >= hands.length || hands[i + p] === h)) return p;
  return hands.length;
}

/** The drum per-note log (§12.3): h = expected hand, e = expected voice note, p = played voice − expected, d, v,
 *  o = null, x = 'h' at a hand-change site else '.', f = 'R' / 'L'. */
export function drumNoteLog(per: NoteResult[], lead: number): NoteLog | undefined {
  const idx = per.map((_, i) => i).filter((i) => per[i].exp.hand === 'R' || per[i].exp.hand === 'L').sort((a, b) => per[a].exp.beat - per[b].exp.beat);
  if (!idx.length) return undefined;
  const hands = idx.map((i) => per[i].exp.hand as 'R' | 'L');
  const sites = new Set(handSites(hands));
  const out: NoteLog = { h: '', b: [], e: [], p: [], d: [], v: [], o: [], x: '', f: '' };
  idx.forEach((i, k) => {
    const r = per[i];
    const pl = r.played;
    out.h += r.exp.hand;
    out.b.push(Math.round(r.exp.beat * 12));
    out.e.push(r.exp.pitch);
    out.p.push(pl ? pl.pitch - r.exp.pitch : null);
    out.d.push(pl && r.dev !== null && Number.isFinite(r.dev) ? Math.round(r.dev - lead) : null);
    out.v.push(pl ? Math.max(0, Math.min(127, Math.round(pl.vel))) : 0);
    out.o.push(null);
    out.x += sites.has(k) ? 'h' : '.';
    out.f += r.exp.hand;
  });
  return out;
}

/** The drum trace builder (§12.3): a v4 trace with the drum `nl`, `vr` ('O' for orchestrated takes), `cell`, kind and
 *  verdict, for MIDI drum sticking takes (plain and orchestrated). `other` keeps it out of every piano pool. */
export function drumTrace(d: Drill, m: TakeMetrics, o: { at: string; src: 'midi' | 'mic'; kind: TakeKind; orchestrated?: boolean; bpm: number }): TakeTrace | null {
  if (o.src !== 'midi' || !isMixedSticking(d)) return null;
  const per = m.perNote ?? [];
  const devs = per.map((r) => r.dev).filter((x): x is number => x !== null && Number.isFinite(x));
  const lead = devs.length ? Math.round((devs.reduce((a, b) => a + b, 0) / devs.length) * 10) / 10 : 0;
  const nl = drumNoteLog(per, lead);
  if (!nl) return null;
  const beats = per.map((r) => r.exp.beat).sort((a, b) => a - b);
  const steps = beats.slice(1).map((b, i) => b - beats[i]).filter((x) => x > 1e-4).sort((a, b) => a - b);
  const step = steps.length ? steps[steps.length >> 1] : 0.25;
  return {
    v: 4,
    id: d.itemId,
    fam: d.spec.family,
    at: o.at,
    bpm: Math.round(o.bpm),
    ioi: Math.round((60000 / Math.max(1, o.bpm)) * step * 10) / 10,
    src: 'midi',
    other: true,
    kind: o.kind,
    verdict: m.verdict,
    lead,
    drift: null,
    nl,
    cell: cellKeyOfId(d.itemId.replace(/~fg:O$/, '')),
    ...(o.orchestrated ? { vr: 'O', fg: { s: 'O' as const } } : {}),
  };
}

/** One hit on the kit. */
export interface KitHit {
  voice: DrumVoice | null;
  on: number;
  vel: number;
}
/** The crosstalk velocity filter (`midi.ts`): a hit within 3 ms of a louder hit on another pad at < 25 % of its velocity
 *  is bleed. */
export const isBleed = (h: KitHit, hits: KitHit[]): boolean => hits.some((x) => x !== h && x.voice !== h.voice && Math.abs(x.on - h.on) <= 3 && h.vel < 0.25 * x.vel);

/**
 * §12.2 the crosstalk-safe wrong pad: an expected stroke counts as a sticking slip only when its expected pad had no hit
 * within ±30 ms, the other hand's pad had one, and that hit passes the crosstalk filter — a substitution, never an extra.
 * `strokes` = the expected strokes (time ms, hand); returns the indices of the slipped strokes.
 */
export function wrongPadStrokes(strokes: { t: number; hand: 'R' | 'L' }[], hits: KitHit[], map: OrchMap, windowMs = 30): number[] {
  const out: number[] = [];
  strokes.forEach((s, i) => {
    const mine = s.hand === 'L' ? map.L : map.R;
    const other = s.hand === 'L' ? map.R : map.L;
    const near = hits.filter((h) => Math.abs(h.on - s.t) <= windowMs);
    if (near.some((h) => h.voice === mine)) return;
    const sub = near.find((h) => h.voice === other && !isBleed(h, hits));
    if (sub) out.push(i);
  });
  return out;
}

/** One drum evidence row (§12.3): per cell and site, an orchestrated take's crosstalk-safe wrong-pad strokes (0 for a
 *  clean orchestrated take, so rates exist). */
export interface DrumEvRow {
  at: string;
  nps: number;
  site: number;
  wrongPad: number;
}
export type DrumEvidence = Record<string, DrumEvRow[]>;

/** The rows of one orchestrated take: per site of the sticking (its place in the period), the wrong-pad strokes there.
 *  Plain takes write nothing here (their D-T2 rows go to the piano store's `vr` rule). */
export function drumRows(t: TakeTrace, wrong: number[]): DrumEvRow[] {
  if (t.vr !== 'O' || !t.nl || t.ioi <= 0) return [];
  const hands = t.nl.h.split('') as ('R' | 'L')[];
  const per = stickingPeriod(hands);
  const sites = [...new Set(handSites(hands).map((i) => i % per))];
  const nps = Math.round((1000 / t.ioi) * 100) / 100;
  return sites.map((site) => ({ at: t.at, nps, site, wrongPad: wrong.filter((i) => i % per === site).length }));
}

/** The drum evidence with one take's rows, by cell and site, kept as the piano store (60 rows or 28 days). */
export function addDrumRows(ev: DrumEvidence, cell: string, rows: DrumEvRow[], keepRows = 60, keepDays = 28): DrumEvidence {
  if (!rows.length) return ev;
  const next = { ...ev };
  for (const r of rows) {
    const k = `${cell}|${r.site}`;
    const all = [...(next[k] ?? []), r];
    const cut = Date.parse(r.at) - keepDays * 86_400_000;
    const from = Math.max(0, all.length - keepRows);
    next[k] = all.filter((x, i) => i >= from || Date.parse(x.at) >= cut);
  }
  return next;
}
