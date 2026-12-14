// One shared comparison of a score read from an uploaded file against the library's own notes for the same piece
// (the ground truth). Used by tests/uploadGroundTruth.test.ts (the import functions) and e2e/uploadGroundTruth.spec.ts
// (the real upload button, notes read back from the device store), so both measure the same way. Pure.
//
// Notes are matched in the performance timeline (quarter beats from the start, repeats played out): two notes are the
// same note when their onsets are within ONSET_TOL beats and their pitches are equal. Matching is one-to-one per
// onset (a chord of three is three notes).

import type { Piece, PieceNote } from '../../src/engine/piece/score';

export const ONSET_TOL = 0.02; // beats (1/48 is the reader's grid)
export const DUR_TOL = 0.25; // a duration matches within a quarter of the longer one (MIDI shortens articulated notes)

export interface ScoreDiff {
  /** Notes in the truth / in the upload. */
  truthNotes: number;
  gotNotes: number;
  /** % of the truth's notes whose pitch is in the upload at all, counted as a bag (timing ignored). */
  pitchBagPct: number;
  /** % of the truth's notes that have an upload note at the same onset (pitch ignored). */
  onsetPct: number;
  /** % of the truth's notes with the same onset and the same pitch: the note is there. */
  notePct: number;
  /** Of the matched notes: % with the same duration, % on the same hand, % with the same pitch spelt as a flat or sharp is not a thing (MIDI). */
  durPct: number;
  handPct: number;
  /** Truth notes with no match / upload notes with no truth. */
  missing: number;
  extra: number;
  /** Bars. */
  truthBars: number;
  gotBars: number;
  /** |bars − bars| (a wrong bar count). */
  wrongBarCount: number;
  /** % of the truth's bars whose length and time signature the upload has at the same index. */
  barShapePct: number;
  /** Key signature (fifths), time signature of bar 1, tempo. */
  fifths: { truth: number; got: number; ok: boolean };
  sig: { truth: string; got: string; ok: boolean };
  tempo: { truth?: number; got?: number; ok: boolean };
  /** Written marks the truth has and the upload lost (count in the truth, count in the upload). */
  marks: Record<string, { truth: number; got: number }>;
  /** The marks with fewer in the upload than in the truth. */
  dropped: string[];
}

const k = (n: PieceNote) => Math.round(n.start / ONSET_TOL);
const sigOf = (p: Piece) => `${p.bars[0]?.sig?.[0] ?? '?'}/${p.bars[0]?.sig?.[1] ?? '?'}`;

/** Every kind of written mark a score can carry, counted (a mark the model has no field for counts 0 on both sides). */
export function markCounts(p: Piece): Record<string, number> {
  const c = (f: (n: PieceNote) => unknown) => p.notes.filter((n) => !!f(n)).length;
  return {
    'grace notes': p.notes.reduce((a, n) => a + (n.graces?.length ?? 0), 0),
    ornaments: p.ornaments?.length ?? 0,
    fingering: c((n) => n.finger),
    slurs: new Set(p.notes.filter((n) => n.slur !== undefined).map((n) => n.slur)).size,
    staccato: c((n) => n.staccato),
    accents: c((n) => n.accent),
    tenuto: c((n) => n.tenuto),
    fermata: c((n) => n.fermata),
    arpeggio: c((n) => n.arpeggiate),
    dynamics: c((n) => n.dyn),
    hairpins: c((n) => n.hair),
    pedal: p.pedal?.length ?? 0,
    'repeat signs': p.bars.filter((b) => b.rep?.start || b.rep?.end).length,
    voltas: p.bars.filter((b) => b.rep?.ending?.length).length,
    'two voices': c((n) => n.voice),
  };
}

/** Compare an upload with the truth. Both are read-only here. */
export function compareScores(truth: Piece, got: Piece, extraMarks: { truth?: Record<string, number>; got?: Record<string, number> } = {}): ScoreDiff {
  const T = truth.notes;
  const G = got.notes;
  // bucket the upload by onset
  const byOnset = new Map<number, PieceNote[]>();
  for (const g of G) (byOnset.get(k(g)) ?? byOnset.set(k(g), []).get(k(g))!).push(g);
  // an onset within one grid step also counts (rounding at a bucket edge)
  const take = (t: PieceNote, pred: (g: PieceNote) => boolean, used: Set<PieceNote>): PieceNote | undefined => {
    for (const d of [0, -1, 1]) {
      const hit = byOnset.get(k(t) + d)?.find((g) => !used.has(g) && Math.abs(g.start - t.start) <= ONSET_TOL + 1e-9 && pred(g));
      if (hit) return hit;
    }
    return undefined;
  };
  const usedOnset = new Set<PieceNote>();
  let onset = 0;
  for (const t of T) {
    const h = take(t, () => true, usedOnset);
    if (h) (usedOnset.add(h), onset++);
  }
  const used = new Set<PieceNote>();
  let note = 0;
  let dur = 0;
  let hand = 0;
  for (const t of T) {
    const h = take(t, (g) => g.midi === t.midi, used);
    if (!h) continue;
    used.add(h);
    note++;
    if (Math.abs(h.dur - t.dur) <= Math.max(t.dur, h.dur) * DUR_TOL + 1e-9) dur++;
    if (h.hand === t.hand) hand++;
  }
  // the pitch bag
  const bag = new Map<number, number>();
  for (const g of G) bag.set(g.midi, (bag.get(g.midi) ?? 0) + 1);
  let inBag = 0;
  for (const t of T) {
    const n = bag.get(t.midi) ?? 0;
    if (n > 0) (bag.set(t.midi, n - 1), inBag++);
  }
  const pct = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : 100);
  const barOk = truth.bars.filter((b, i) => {
    const o = got.bars[i];
    return !!o && Math.abs(o.beats - b.beats) < 1e-6 && o.sig[0] === b.sig[0] && o.sig[1] === b.sig[1];
  }).length;
  const tm = { ...markCounts(truth), ...(extraMarks.truth ?? {}) };
  const gm = { ...markCounts(got), ...(extraMarks.got ?? {}) };
  const marks: ScoreDiff['marks'] = {};
  for (const key of Object.keys(tm)) marks[key] = { truth: tm[key], got: gm[key] ?? 0 };
  const dropped = Object.keys(marks).filter((m) => marks[m].got < marks[m].truth);
  return {
    truthNotes: T.length,
    gotNotes: G.length,
    pitchBagPct: pct(inBag, T.length),
    onsetPct: pct(onset, T.length),
    notePct: pct(note, T.length),
    durPct: pct(dur, note),
    handPct: pct(hand, note),
    missing: T.length - note,
    extra: G.length - note,
    truthBars: truth.bars.length,
    gotBars: got.bars.length,
    wrongBarCount: Math.abs(truth.bars.length - got.bars.length),
    barShapePct: pct(barOk, truth.bars.length),
    fifths: { truth: truth.fifths, got: got.fifths, ok: truth.fifths === got.fifths },
    sig: { truth: sigOf(truth), got: sigOf(got), ok: sigOf(truth) === sigOf(got) },
    tempo: { truth: truth.tempo, got: got.tempo, ok: truth.tempo === got.tempo || (!!truth.tempo && !!got.tempo && Math.abs(truth.tempo - got.tempo) <= 1) },
    marks,
    dropped,
  };
}

/** One line per file for the report. */
export function diffLine(name: string, d: ScoreDiff): string {
  return `${name}: notes ${d.gotNotes}/${d.truthNotes}; pitch bag ${d.pitchBagPct}%, onsets ${d.onsetPct}%, notes ${d.notePct}%, dur ${d.durPct}%, hand ${d.handPct}%; missing ${d.missing}, extra ${d.extra}; bars ${d.gotBars}/${d.truthBars} (wrong by ${d.wrongBarCount}), bar shape ${d.barShapePct}%; key ${d.fifths.got}/${d.fifths.truth}, time ${d.sig.got}/${d.sig.truth}, tempo ${d.tempo.got ?? '-'}/${d.tempo.truth ?? '-'}; dropped: ${d.dropped.join(', ') || 'none'}`;
}
