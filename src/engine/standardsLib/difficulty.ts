// The harmonic difficulty of a standard's base skeleton, and the order inside a level (SPEC-STANDARDS-LIBRARY v1.5 section 14.9).
// [P] Every weight below is a proposal, not calibrated: the order only decides the offer order (By topic, By key), never a pass
// (pass-rule-freeze). It reuses the piece scale (700 + 90 L, `levelOfD`), the 4-bar window with hop 2 and the 80th percentile
// of the piece engine, and keyAreas of rotation.ts; the melodic score D_mel (PD tunes only) is `pieceD` of the linked head (a
// melody Piece built from the head's notes), so a tune with a linked melody is ordered by max(D_mel, D_harm) and every other tune by D_harm.

import { parseChart } from '../charts';
import { spansOfChart } from '../ruleCards';
import { keyAreas } from '../rotation';
import { p80, pieceD, windowsOf } from '../piece/pieceDifficulty';
import type { Piece } from '../piece/score';
import { headById, type Head } from '../../content/heads';
import { parseMelody } from '../heads';
import { chartText, type StandardEntry } from './index';
import { targetTempo } from './targetTempo';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const HARMONIC_MINOR = [0, 2, 3, 5, 7, 8, 11];
const has = (iv: number[], x: number) => iv.some((v) => mod12(v) === x);
const kind = (iv: number[]): string => {
  const m3 = has(iv, 3) && !has(iv, 4);
  if (m3 && has(iv, 6)) return has(iv, 9) && !has(iv, 10) ? 'dim7' : 'hd7';
  if (m3) return 'm';
  if (has(iv, 4) && has(iv, 10)) return 'dom';
  return has(iv, 4) ? 'maj' : 'other';
};

/** The weights of h (spec 14.9) [P]. */
export const H_W = { r: 0.25, n: 0.2, k: 0.2, m: 0.15, q: 0.1, f: 0.1 } as const;

interface Ev { bar: number; root: number; iv: number[]; area: number }
export interface HarmWindow { r: number; n: number; k: number; m: number; q: number; h: number }

/** The harmonic features of every 4-bar window (hop 2) of one chorus of the base. */
export function harmWindows(e: StandardEntry): HarmWindow[] {
  const meter = e.meter;
  const p = parseChart(chartText(e), meter);
  const spans = spansOfChart(p, meter, p.bars);
  const cs = keyAreas(spans.map((s) => ({ root: s.root, iv: s.iv })));
  const home = e.home.minor ? mod12(e.home.key + 3) : e.home.key;
  const evs: Ev[] = [];
  spans.forEach((s, i) => {
    const c = cs[i];
    const area = c ? mod12(c.minor ? c.tonic + 3 : c.tonic) : home;
    const last = evs[evs.length - 1];
    if (last && last.root === s.root && last.iv.join() === s.iv.join()) return;
    evs.push({ bar: Math.floor(s.at / meter), root: s.root, iv: s.iv, area });
  });
  const f = Math.min(1, Math.max(0, Math.log2(p.bars / 12) / 3));
  const out: HarmWindow[] = [];
  for (let from = 0; from < Math.max(1, p.bars - 3); from += 2) {
    const ws = evs.filter((x) => x.bar >= from && x.bar < from + 4);
    if (!ws.length) continue;
    // key centre of the window = its most common area
    const tally = new Map<number, number>();
    ws.forEach((x) => tally.set(x.area, (tally.get(x.area) ?? 0) + 1));
    const centre = [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    const minorCentre = e.home.minor && centre === home;
    const scale = new Set((minorCentre ? HARMONIC_MINOR : MAJOR).map((x) => mod12(x + (minorCentre ? mod12(centre - 3) : centre))));
    const outside = ws.filter((x) => !x.iv.every((v) => scale.has(mod12(x.root + v)))).length;
    let moves = 0;
    for (let i = 1; i < ws.length; i++) {
      const d = mod12(ws[i].area - ws[i - 1].area);
      if (d) moves += d === 1 || d === 11 || d === 6 ? 2 : 1;
    }
    let pairs = 0;
    for (let i = 1; i < ws.length; i++) {
      const a = kind(ws[i - 1].iv), b = kind(ws[i].iv);
      if ((a === 'm' || a === 'hd7') && b === 'dom' && mod12(ws[i].root - ws[i - 1].root) === 5) pairs++;
    }
    const r = Math.min(1, ws.length / 4 / 2);
    const n = outside / ws.length;
    const k = Math.min(1, moves / 2);
    const m = Math.min(1, pairs / 2);
    const q = Math.min(1, new Set(ws.map((x) => kind(x.iv))).size / 4);
    out.push({ r, n, k, m, q, h: H_W.r * r + H_W.n * n + H_W.k * k + H_W.m * m + H_W.q * q + H_W.f * f });
  }
  return out;
}

/** The target tempo at the tune's own level (spec 13.4, the one ladder: targetTempo.ts). */
export const targetBpm = (e: StandardEntry): number => targetTempo(e, e.level);

/** The tempo term of SPEC-TEMPO-ARC D(b), fast branch only, kappa = h = 1 (nu0 = 2 per s, alpha = 1.16, s0 = 0.2) [P]. */
export function tempoTerm(eventsPerBeat: number, bpm: number): number {
  const rate = (eventsPerBeat * bpm) / 60;
  return Math.pow(rate / 2, 1.16) / (1.16 * 0.2);
}

/** D_harm on the piece scale: 700 + 90 (8 h) + T(b), h taken at the 80th percentile of the windows. */
export const harmD = (e: StandardEntry): number => harmDAt(e, targetBpm(e));
/** D_harm at a given tempo (the max-of-axes score of sim S6 reads it at the reference tempo, level.ts). */
export function harmDAt(e: StandardEntry, bpm: number): number {
  const ws = harmWindows(e);
  const h = p80(ws.map((w) => w.h));
  const p = parseChart(chartText(e), e.meter);
  const events = Math.max(1, new Set(p.chords.map((c) => `${c.bar}:${c.at}`)).size);
  return 700 + 90 * 8 * h + tempoTerm(events / (p.bars * e.meter), bpm);
}

/** The key signature a printed score of this melody would carry: the one whose scale leaves the fewest of the melody's notes
 *  outside it (ties: the home major key's signature, then the smaller one). It is not the home key's MAJOR signature, which
 *  counted every note of a minor or modal melody (What Is This Thing Called Love in C minor: 3 flats) as an accidental,
 *  a chromatic tune (measured D 1591, level 8, for a head of mostly long notes). */
export function signatureOf(pitches: readonly number[], homeFifths: number): number {
  const major = [0, 2, 4, 5, 7, 9, 11];
  let best = homeFifths;
  let bestOut = Infinity;
  for (const f of [homeFifths, ...[0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7]]) {
    const tonic = (((f * 7) % 12) + 12) % 12;
    const scale = new Set(major.map((x) => (x + tonic) % 12));
    const out = pitches.filter((m) => !scale.has(((m % 12) + 12) % 12)).length;
    if (out < bestOut) { bestOut = out; best = f; }
  }
  return best;
}

/** The melody of a head as a piece (one hand, 4/4): the input of the piece engine's windows. */
export function melodyPiece(h: Head): Piece {
  const ns = parseMelody(h.melody ?? '').notes;
  const nBars = h.chords.split('|').length;
  const fifths = signatureOf(ns.map((n) => n.pitch), [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5][((h.home.key % 12) + 12) % 12]);
  return {
    title: h.title.en,
    bars: Array.from({ length: nBars }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4, sig: [4, 4] as [number, number] })),
    notes: ns.map((n) => ({ midi: n.pitch, start: n.beat, dur: n.dur, bar: Math.min(nBars - 1, Math.floor(n.beat / 4 + 1e-9)), hand: 'R' as const })),
    fifths,
    source: 'musicxml',
  };
}

/** D_mel (spec 14.9): the piece engine's D at u = 1 over the 4-bar windows of the linked melody, at the target tempo; null without a melody. */
export function melodyDAt(e: StandardEntry, bpm: number): number | null {
  const link = 'melody' in e ? e.melody : undefined;
  const h = link ? headById(link.headId) : undefined;
  if (!h || !h.melody) return null;
  return pieceD(windowsOf(melodyPiece(h), bpm), 1);
}
export const melodyD = (e: StandardEntry): number | null => melodyDAt(e, targetBpm(e));

/** The order key (spec 14.9): max(D_mel, D_harm) for a tune with a linked PD melody, D_harm otherwise; ties by form length, then id. */
export const tuneD = (e: StandardEntry): number => Math.max(melodyD(e) ?? 0, harmD(e));
