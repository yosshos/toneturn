// SPEC-IMPROV-FOLD §14.3–§14.4 (owner 2026-12-20): a left hand of the learner's own under the right hand's improvisation is
// ACCOMPANIMENT, graded as accompaniment — never as more improvisation:
//   • a bass line (single notes): each strong beat (1 and 3 in 4/4) holds a chord tone of its chord or, on the strong beat
//     before a change, an approach into the next root (chromatic, its 5th, a scale step) — the walking-bass labels of
//     bassAnalyze.walkRules, the bass course's own grader; the strong beats covered; the time (the onsets on the grid);
//   • voicings (most onsets two notes or more): each voicing fits its chord (every note in the scale shown over it, a 3rd
//     or a 7th in it: the chord said), every chord of the form gets one, the time.
// The verdict is one TakePart (bass / chord) of the take — the existing solo-piano also-credit path (subAreas HOME_ALSO,
// ladder.ts partLog, alsoEvidence.ts): a clean part credits Bass or LH harmony beside the improvisation (one source, never a
// sub-area level alone). Only where the left hand is free and the learner's own: a stage that writes the left hand grades
// it note by note (lhParts.lhPartVerdicts); a hand rule's take (the left hand's line, both hands) is the line itself.
// The thresholds are first guesses (§14.4), calibrated in shadow like the stage's other new measures. Pure.

import { walkRules, type WalkChord } from '../drills/bassAnalyze';
import { EARLY_BEATS } from '../ruleCards';
import type { TakePart } from '../subAreas';
import type { CapturedNote, StageGoal } from './stageMeasure';

const mod12 = (n: number) => ((Math.round(n) % 12) + 12) % 12;
const EPS = 1e-6;

/** The accompaniment's targets (guesses, §14.4): the share of strong beats (a line) or voicings that fit, the share of
 *  strong beats or chords covered, the mean distance of the onsets from the grid (ms). */
export const LH_ACCOMP = { fit: 0.8, cover: 0.75, timeMs: 60 } as const;
/** The cards of the hand rules (the left hand is the line there, not an accompaniment). */
export const HAND_CARDS: ReadonlySet<string> = new Set(['lh-line', 'hands-8ve', 'hands-6th', 'hands-10th']);

export interface LhAccomp {
  kind: 'line' | 'voicings';
  part: TakePart;
  ok: boolean;
  /** A line: strong-beat notes that are chord tones or approaches / strong-beat notes. Voicings: voicings that fit / voicings. */
  fit: { ok: number; of: number };
  /** A line: strong beats with a note / strong beats. Voicings: chords with a voicing / chords. */
  cover: { ok: number; of: number };
  /** Mean distance of the left hand's onsets from the eighth grid (ms); null under 4 onsets. */
  timeMs: number | null;
  /** The first measure under its target (the "Why?"), absent when clean. */
  worst?: 'fit' | 'cover' | 'time';
}

/** Is this take's left hand the learner's own accompaniment (free, under a right-hand line)? No split (the register or
 *  the hand rule tells the hands apart), or a walking rung's split (SPEC-LH-COMP-AXIS §3.3, `lhFree`: the line under it). */
export const freeLhTake = (g: Pick<StageGoal, 'split' | 'constraints' | 'lhFree'>): boolean => (g.split === undefined || !!g.lhFree) && !(g.constraints ?? []).some((c) => HAND_CARDS.has(c.card));

/** The left hand of a take graded as accompaniment; null when there is no free left hand under a right-hand line.
 *  `beats` (SPEC-LH-COMP-AXIS §4, red team H4): a line's target beats — 'strong' (1 and 3 in 4/4: a line in 2, today's)
 *  or 'all' (every beat of the windows: walking in 4, so a two-feel line under it fails cover). The thresholds are the
 *  same either way. */
export function lhAccomp(g: StageGoal, notes: readonly CapturedNote[], bpm: number, meter = 4, o: { beats?: 'strong' | 'all' } = {}): LhAccomp | null {
  if (!freeLhTake(g)) return null;
  const inWin = (b: number) => g.windows.some(([a, z]) => b >= a - 0.25 && b < z - 0.25 + EPS);
  const lh = notes.filter((n) => n.hand === 'L' && inWin(n.beat)).sort((a, b) => a.beat - b.beat || a.midi - b.midi);
  const rh = notes.filter((n) => n.hand === 'R' && inWin(n.beat));
  if (lh.length < 4 || rh.length < 4) return null;
  const groups: CapturedNote[][] = [];
  for (const n of lh) {
    const last = groups[groups.length - 1];
    if (last && Math.abs(last[0].beat - n.beat) <= 0.1) last.push(n);
    else groups.push([n]);
  }
  const kind: LhAccomp['kind'] = groups.filter((x) => x.length >= 2).length * 2 >= groups.length ? 'voicings' : 'line';
  const scaleAt = (b: number) => g.scales.find((s) => b >= s.at - EPS && b < s.at + s.beats - EPS) ?? null;
  // time: each onset's distance from the eighth grid (swung eighths fall at 2/3 of the beat)
  const swing = g.feel === 'swing';
  const grid = swing ? [0, 2 / 3, 1] : [0, 0.5, 1];
  const devs = groups.map((x) => {
    const f = x[0].beat - Math.floor(x[0].beat);
    return Math.min(...grid.map((p) => Math.abs(f - p)));
  });
  const timeMs = devs.length >= 4 ? Math.round(((devs.reduce((a, d) => a + d, 0) / devs.length) * 60000) / Math.max(1, bpm)) : null;
  let fit: LhAccomp['fit'];
  let cover: LhAccomp['cover'];
  if (kind === 'line') {
    // the strong beats of the windows (1 and 3 in 4/4; 1 in 3/4; 1 and 4 of 5/4); walking in 4: every beat
    const strongIn = o.beats === 'all' ? Array.from({ length: meter }, (_, b) => b) : meter === 4 ? [0, 2] : meter === 5 ? [0, 3] : [0];
    const strong: number[] = [];
    for (const [a, z] of g.windows) for (let b = Math.ceil(a - EPS); b < z - EPS; b++) if (strongIn.includes(((b % meter) + meter) % meter)) strong.push(b);
    const hit = strong.map((b) => groups.filter((x) => Math.abs(x[0].beat - b) <= 0.25).sort((p, q) => Math.abs(p[0].beat - b) - Math.abs(q[0].beat - b))[0] ?? null);
    const at = strong.filter((_, i) => hit[i] !== null);
    const line = hit.filter((x): x is CapturedNote[] => x !== null).map((x) => Math.min(...x.map((n) => n.midi)));
    // the bass course's walking-bass labels, one strong beat each (a change: the next strong beat's chord differs)
    const chords: WalkChord[] = at.map((b) => {
      const s = scaleAt(b + 0.01);
      return s ? { root: s.root, iv: [...new Set(s.cts.map((pc) => mod12(pc - s.root)))] } : { root: 0, iv: [] };
    });
    const same = (i: number, j: number) => chords[i].root === chords[j].root && chords[i].iv.join() === chords[j].iv.join();
    const lookup = new Map<number, WalkChord>();
    // walkRules compares chords by identity: one object per run of the same chord
    let cur: WalkChord | null = null;
    chords.forEach((c, i) => {
      if (!cur || !same(i, i - 1)) cur = c;
      lookup.set(i, cur);
    });
    const rep = walkRules(line, (i) => lookup.get(Math.max(0, Math.min(line.length - 1, i)))!);
    fit = { ok: rep.labels.filter((l) => l !== 'other' && l !== 'tension').length, of: rep.labels.length };
    cover = { ok: at.length, of: strong.length };
  } else {
    const vs = groups.filter((x) => x.length >= 2);
    const fits = vs.filter((x) => {
      const s = scaleAt(x[0].beat + EARLY_BEATS) ?? scaleAt(x[0].beat);
      if (!s) return false;
      const guide = s.cts.filter((pc) => [3, 4, 10, 11].includes(mod12(pc - s.root)));
      return x.every((n) => s.pcs.includes(mod12(n.midi))) && x.some((n) => guide.includes(mod12(n.midi)));
    });
    // every chord of the windows (a run of the same chord once) gets a voicing in its span (an anticipation up to an eighth)
    const spans = g.scales.filter((s, i) => inWin(s.at) && !(i > 0 && g.scales[i - 1].sym === s.sym && Math.abs(g.scales[i - 1].at + g.scales[i - 1].beats - s.at) < EPS));
    const runEnd = (s: (typeof spans)[number]) => {
      let end = s.at + s.beats;
      for (const t of g.scales) if (t.at >= end - EPS && t.at <= end + EPS && t.sym === s.sym) end = t.at + t.beats;
      return end;
    };
    fit = { ok: fits.length, of: vs.length };
    cover = { ok: spans.filter((s) => vs.some((x) => x[0].beat >= s.at - 0.6 && x[0].beat < runEnd(s) - 0.25)).length, of: spans.length };
  }
  const share = (x: { ok: number; of: number }) => (x.of ? x.ok / x.of : 0);
  const worst: LhAccomp['worst'] = share(fit) < LH_ACCOMP.fit - EPS ? 'fit' : share(cover) < LH_ACCOMP.cover - EPS ? 'cover' : timeMs !== null && timeMs > LH_ACCOMP.timeMs ? 'time' : undefined;
  return { kind, part: kind === 'line' ? 'bass' : 'chord', ok: !worst && fit.of > 0, fit, cover, timeMs, ...(worst ? { worst } : {}) };
}
