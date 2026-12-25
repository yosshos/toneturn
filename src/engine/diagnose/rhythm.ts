// Diagnostic feedback §3.3 rhythm.ts (docs/SPEC-DIAGNOSTIC-FEEDBACK.md): notes per beat, swing and beat offset. Timed
// takes with a beat only — never the free stage, a rubato-only item or an untimed drill, where the tempo is only a
// nominal start. The beat is the run-time click tempo `clickBpm` (§3.1), the tempo of the played drill's beat: in the
// key session `done()` sees the item's own tempo in `m.bpm`, so that is never the beat. Pure.

import { notesPerBeat } from '../drills/analyze';
import { swingRatio } from '../drills/bassAnalyze';
import { SWUNG_FROM } from '../drills/straightFeel';
import type { Drill, PlayedNote } from '../drills/types';
import { detectable, type CaseId, type DiagClass } from './cases';
import { d4Class, GATE, type D4In } from './gate';
import type { LineParams } from './lines';
import type { Alignment } from './notes';
import { expClusters, playedClusters } from './notes';

/** ⚙ The rhythm fits (§3.3). */
export const RHYTHM = {
  /** Notes per beat: an interval fits n within 8 %, on ≥ 75 % of the intervals. */
  FIT: 0.08,
  SHARE: 0.75,
  /** Swing ratio: ≥ 1.4 swung, ≤ 1.15 straight. */
  SWUNG: SWUNG_FROM,
  STRAIGHT: 1.15,
  /** Beat offset: a constant ±1 or ±½ beat (within this many beats) on ≥ 80 % of notes. */
  OFFSET_TOL: 0.12,
  OFFSET_SHARE: 0.8,
  /** The untested axis right: pitch D ≤ 0.15. */
  PITCH_D: 0.15,
} as const;

export interface RhythmIn {
  /** The drill as played (`takeDrill`: its beats in the click's units). */
  takeDrill: Drill;
  played: readonly PlayedNote[];
  verdict: 'clean' | 'almost' | 'not';
  src: 'midi' | 'mic';
  clickBpm: number;
  /** A timed take with a beat (not free / rubato-only / untimed). */
  timed: boolean;
  /** The alignment of the take to the intended clusters, and its D (the untested axis). */
  aI?: Alignment;
  dI?: number;
  d4: D4In;
}

export interface RhythmFire {
  case: CaseId;
  cls: DiagClass;
  dI: number;
  conf: number;
  line: LineParams;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};

/** The played notes per beat (1–4) when ≥ 75 % of the intervals fit it within 8 %; null otherwise. */
export function playedPerBeat(onsets: number[], beatMs: number): { per: number; share: number } | null {
  const iois = onsets.slice(1).map((t, i) => t - onsets[i]).filter((x) => x > 0);
  if (iois.length < 6) return null;
  let best = { per: 0, share: 0 };
  for (const n of [1, 2, 3, 4]) {
    const fits = iois.filter((x) => Math.abs(beatMs / x / n - 1) <= RHYTHM.FIT).length / iois.length;
    if (fits > best.share) best = { per: n, share: fits };
  }
  return best.share >= RHYTHM.SHARE ? best : null;
}

/** The written notes per beat of the played drill when its rhythm is even (≥ 75 % of its intervals one value). */
export function writtenPerBeat(d: Drill): number | null {
  const per = Math.round(notesPerBeat(d));
  if (per < 1 || per > 4) return null;
  const beats = [...new Set(d.notes.map((n) => Math.round(n.beat * 1e4) / 1e4))].sort((a, b) => a - b);
  const iv = beats.slice(1).map((b, i) => b - beats[i]);
  if (iv.length < 6) return null;
  const even = iv.filter((x) => Math.abs(x * per - 1) < 0.02).length / iv.length;
  return even >= RHYTHM.SHARE ? per : null;
}

const swungItem = (d: Drill) => !!d.spec.swing || d.swingRatio !== undefined || d.notes.some((n) => n.swing);

/** §3.3 rhythm: subdivision, then swing, then beat offset (the first that fits). */
export function matchRhythm(x: RhythmIn): RhythmFire | null {
  if (!x.timed || x.verdict !== 'not' || !(x.clickBpm > 0)) return null;
  const d = x.takeDrill;
  if (d.untimed || d.rubatoOnly || d.tempoMap?.length || d.meters?.length) return null;
  if (x.played.length < GATE.G6_NOTES) return null;
  const dI = x.dI ?? 1;
  // the untested axis right: the pitches in order match the intended item
  if (dI > RHYTHM.PITCH_D) return null;
  const beatMs = 60000 / x.clickBpm;
  const { on } = playedClusters(x.played);
  const ht = d.spec.hands === 'RL';
  const fire = (c: CaseId, cls: DiagClass, line: LineParams, conf: number): RhythmFire | null => {
    if (!detectable(c, x.src, ht).ok) return null;
    return { case: c, cls: d4Class(c, cls, x.d4), dI: Math.round(dI * 1000) / 1000, conf: Math.round(conf * 1000) / 1000, line };
  };
  // notes per beat (the beat at clickBpm)
  const want = writtenPerBeat(d);
  const got = playedPerBeat(on, beatMs);
  if (want && got && got.per !== want) {
    const faster = got.per > want;
    return fire(faster ? 'subdivision-faster' : 'subdivision-slower', faster ? 'void' : 'graded', { case: faster ? 'subdivision-faster' : 'subdivision-slower', played: got.per, intended: want }, got.share);
  }
  // the onsets paired with their written beats (on the alignment to the intended clusters)
  const E = expClusters(d);
  const beats = [...new Set(d.notes.map((n) => Math.round(n.beat * 1e4) / 1e4))].sort((a, b) => a - b);
  const pts: { beat: number; on: number }[] = [];
  if (x.aI && x.aI.map.length === E.length) x.aI.map.forEach((j, i) => j >= 0 && on[j] !== undefined && pts.push({ beat: beats[i], on: on[j] }));
  // swing (eighths): straight played for swung, swung for straight
  if (want === 2 && pts.length >= 6) {
    const r = swingRatio(pts, 8);
    if (r !== null) {
      if (swungItem(d) && r <= RHYTHM.STRAIGHT) return fire('swing', 'graded', { case: 'swing', played: 'straight' }, Math.min(1, (RHYTHM.SWUNG - r) / (RHYTHM.SWUNG - 1)));
      if (!swungItem(d) && r >= RHYTHM.SWUNG) return fire('swing', 'graded', { case: 'swing', played: 'swung' }, Math.min(1, (r - 1) / (RHYTHM.SWUNG - 1)));
    }
  }
  // a constant beat offset (±1 or ±½ beat)
  if (pts.length >= GATE.G6_NOTES && !swungItem(d)) {
    const offs = pts.map((p) => p.on / beatMs - p.beat);
    const m = median(offs);
    for (const c of [1, -1, 0.5, -0.5]) {
      if (Math.abs(m - c) > RHYTHM.OFFSET_TOL) continue;
      const share = offs.filter((o) => Math.abs(o - c) <= RHYTHM.OFFSET_TOL).length / offs.length;
      if (share >= RHYTHM.OFFSET_SHARE) return fire('beat-offset', 'graded', { case: 'beat-offset', beats: c }, share);
    }
  }
  return null;
}
