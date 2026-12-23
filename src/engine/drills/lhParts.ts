// SPEC-SOLO-PIANO v0.6 §10.2 item 3 / §10.3: the left hand's two components and their own note verdicts. One rule for every
// instrument with two hands (no course or instrument literal): the LH notes are grouped by onset; a group is the BASS part
// when it is one pitch class (a single note or octaves), a root–5th dyad, or a dyad a 10th or wider (tenths whose lower
// note leads the line, §10.1); every other group (a grip holding a 3rd or a 7th: a shell, guide tones, a triad, a rootless
// voicing) is the CHORD part. The figure around an onset decides what one onset cannot (lhGroupParts: a two-hand grip,
// the 5–6 shuffle, guide-tone dyads, broken chords). A mixed pattern (stride, waltz, oom-pah) has both at separate onsets.
//
// The verdict of a part: every written note of it was played in its window (NoteResult.ok). A failed part credits nothing to
// its sub-area; an absent part is not in the result. Pure.
import { notesClean } from '../verdict/bar';
import { errorShare, type TakeErrors } from '../verdict/count';
import type { Drill, ExpNote, NoteResult } from './types';
import type { TakePart } from '../subAreas';

const onsetKey = (beat: number) => Math.round(beat * 96);
/** The two parts (named once: no part literal is compared below). */
const BASS: TakePart = 'bass';
const CHORD: TakePart = 'chord';

/** The part an LH onset group belongs to (§10.3 rules 3–5 on one onset). */
export function groupPart(pitches: readonly number[]): TakePart {
  const ps = [...new Set(pitches)].sort((a, b) => a - b);
  const pcs = new Set(ps.map((p) => ((p % 12) + 12) % 12));
  if (pcs.size <= 1) return BASS;
  if (ps.length === 2) {
    const span = ps[1] - ps[0];
    if (span % 12 === 7 || span % 12 === 0 || span >= 12) return BASS;
  }
  return CHORD;
}

const pc = (p: number) => ((p % 12) + 12) % 12;
/** The window a broken-chord figure is read in (beats): half a 4/4 bar, where Alberti and its kin spell one chord. */
export const FIGURE_BEATS = 2;

/**
 * The part of each LH onset group in its context (§10.3 rules 3–5 over the written figure, not one onset alone):
 *   1. one onset: `groupPart`;
 *   2. a two-hand grip: an LH note or dyad sounding with an RH grip (≥ 2 notes) less than an octave above it is a voice of
 *      that voicing (a drop 2's dropped voice, a root under RH shells) → chord;
 *   3. the 5–6 shuffle: a 6th dyad over the same held root as a root–5th dyad of its run, its top a step from that 5th
 *      (boogie) → bass;
 *   4. guide-tone voice leading: a dyad a 5th apart moving to or from a neighbouring chord dyad with each voice by a
 *      step at most (3rd and 7th of a minor chord: E♭–B♭ → E♭–A♭, F–B → E♭–B♭), or standing between chord grips only
 *      → chord, along the chain;
 *   5. a broken chord: single-note onsets faster than the beat that, within a FIGURE_BEATS window, strike one note again
 *      and spell a 3rd (Alberti C–G–E–G, C–A–F–A) → chord. A line (walking, the boogie walk, the 1-5-8-9-10 sweep, broken
 *      octaves) never strikes a note again inside its window: it stays bass. The figure's closing note goes with it.
 */
export function lhGroupParts(notes: readonly ExpNote[]): { beat: number; notes: ExpNote[]; part: TakePart }[] {
  const by = new Map<number, ExpNote[]>();
  const rh = new Map<number, number[]>();
  for (const n of notes) {
    const k = onsetKey(n.beat);
    if (n.hand === 'L') (by.get(k) ?? by.set(k, []).get(k)!).push(n);
    else (rh.get(k) ?? rh.set(k, []).get(k)!).push(n.pitch);
  }
  const gs = [...by.entries()].sort((a, b) => a[0] - b[0]).map(([k, ns]) => {
    const ps = [...new Set(ns.map((n) => n.pitch))].sort((a, b) => a - b);
    return { k, beat: ns[0].beat, notes: ns, ps, part: groupPart(ps) };
  });
  const dyad = (g: (typeof gs)[number]) => g.ps.length === 2 && pc(g.ps[0]) !== pc(g.ps[1]);
  const span = (g: (typeof gs)[number]) => g.ps[g.ps.length - 1] - g.ps[0];
  // 2. a two-hand grip
  for (const g of gs) {
    const r = rh.get(g.k) ?? [];
    if (g.part === BASS && r.length >= 2 && Math.min(...r) > span(g) + g.ps[0] && Math.min(...r) - g.ps[g.ps.length - 1] < 12) g.part = CHORD;
  }
  const near = (i: number) => [gs[i - 1], gs[i + 1]].filter((x): x is (typeof gs)[number] => !!x);
  // 3. the 5–6 shuffle (over the run of dyads on the same held root)
  const fifthOf = gs.map(() => false);
  for (let i = 0; i < gs.length; i++) fifthOf[i] = dyad(gs[i]) && span(gs[i]) === 7;
  for (let i = 0; i < gs.length; i++) {
    const g = gs[i];
    if (g.part !== CHORD || !dyad(g) || ![8, 9].includes(span(g))) continue;
    const run: number[] = [];
    for (let j = i - 1; j >= 0 && dyad(gs[j]) && gs[j].ps[0] === g.ps[0]; j--) run.push(j);
    for (let j = i + 1; j < gs.length && dyad(gs[j]) && gs[j].ps[0] === g.ps[0]; j++) run.push(j);
    if (run.some((j) => fifthOf[j] && Math.abs(gs[j].ps[1] - g.ps[1]) <= 2)) g.part = BASS;
  }
  // 4. guide-tone voice leading, along the chain
  for (let moved = true; moved; ) {
    moved = false;
    for (let i = 0; i < gs.length; i++) {
      const g = gs[i];
      if (g.part !== BASS || !dyad(g) || span(g) !== 7) continue;
      const nb = near(i);
      const chained = nb.some((n) => n.part === CHORD && n.ps.length === 2 && Math.abs(n.ps[0] - g.ps[0]) <= 2 && Math.abs(n.ps[1] - g.ps[1]) <= 2) || (nb.length > 0 && nb.every((n) => n.part === CHORD && n.ps.length >= 2));
      if (chained) {
        g.part = CHORD;
        moved = true;
      }
    }
  }
  // 5. broken chords
  const singles = new Map<number, typeof gs>();
  for (const g of gs) if (g.ps.length === 1 && g.part === BASS) {
    const w = Math.floor(g.beat / FIGURE_BEATS + 1e-9);
    (singles.get(w) ?? singles.set(w, []).get(w)!).push(g);
  }
  for (const w of singles.values()) {
    if (w.length < 3) continue;
    const fast = w.every((g, i) => i === 0 || g.beat - w[i - 1].beat < 1 - 1e-9);
    const again = new Set(w.map((g) => g.ps[0])).size < w.length;
    const pcs = [...new Set(w.map((g) => pc(g.ps[0])))];
    const spelt = pcs.some((a) => pcs.some((b) => [3, 4].includes(pc(b - a))));
    if (fast && again && spelt) for (const g of w) g.part = CHORD;
  }
  // (the closing note of a broken-chord figure — the drill's last onset, alone after it — belongs to the figure)
  const last = gs[gs.length - 1];
  if (last && last.ps.length === 1 && last.part === BASS && gs.length > 1 && gs[gs.length - 2].ps.length === 1 && gs[gs.length - 2].part === CHORD) last.part = CHORD;
  return gs.map((g) => ({ beat: g.beat, notes: g.notes, part: g.part }));
}

/** The LH notes of a drill by part (onset groups in their context: `lhGroupParts`). */
export function lhPartNotes(notes: readonly ExpNote[]): Record<TakePart, ExpNote[]> {
  const out: Record<TakePart, ExpNote[]> = { bass: [], chord: [] };
  for (const g of lhGroupParts(notes)) out[g.part].push(...g.notes);
  return out;
}

/** Which LH components a drill holds (null: no LH part). */
export function lhPartsOf(drill: Pick<Drill, 'notes'>): Partial<Record<TakePart, true>> | null {
  const p = lhPartNotes(drill.notes);
  if (!p.bass.length && !p.chord.length) return null;
  return { ...(p.bass.length ? { bass: true as const } : {}), ...(p.chord.length ? { chord: true as const } : {}) };
}

/** Was a written note played without an error (by onset, pitch and hand: the per-note results may hold copies of it). */
function playedOk(per: readonly NoteResult[]): (n: ExpNote) => boolean {
  const key = (n: ExpNote) => `${onsetKey(n.beat)}|${n.pitch}|${n.hand}`;
  const ok = new Map<string, boolean>();
  for (const r of per) ok.set(key(r.exp), (ok.get(key(r.exp)) ?? true) && r.ok && !r.err);
  return (n) => ok.get(key(n)) === true;
}

type Errs = Pick<TakeErrors, 'list'>;
/** The keys added in the left hand (the take's one count), each to the written hit it was played nearest to. */
function addedTo<G extends { beat: number }>(hits: readonly G[], errors: Errs | undefined): Map<G, number> {
  const out = new Map<G, number>();
  if (!hits.length) return out;
  for (const e of errors?.list ?? []) {
    if (e.kind !== 'added' || e.hand !== 'L') continue;
    const h = hits.reduce((a, b) => (Math.abs(b.beat - e.beat) < Math.abs(a.beat - e.beat) ? b : a));
    out.set(h, (out.get(h) ?? 0) + 1);
  }
  return out;
}

/** SPEC-LH-COMP-AXIS B4: the written LH hits of a take (its onset groups) and how many were played whole, without an error —
 *  the result's "N of M fit", read from the same errors the part is judged by. Null: no written LH. */
export function lhHitsRead(drill: Pick<Drill, 'notes'>, per: readonly NoteResult[], errors?: Errs): { ok: number; of: number } | null {
  const hits = lhGroupParts(drill.notes);
  if (!hits.length) return null;
  const right = playedOk(per);
  const added = addedTo(hits, errors);
  return { ok: hits.filter((h) => h.notes.every(right) && !added.has(h)).length, of: hits.length };
}

/** §10.2 item 3: each LH component's own note verdict, on THE bar (docs/SPEC-TAKE-VERDICT.md §2: 95 % of the part's own notes
 *  without an error, a key added at its hits counted with them; under 20 notes, every one). Only the parts the drill holds are
 *  present; null when the drill has no LH part. */
export function lhPartVerdicts(drill: Pick<Drill, 'notes'>, per: readonly NoteResult[], errors?: Errs): Partial<Record<TakePart, boolean>> | null {
  const hits = lhGroupParts(drill.notes);
  if (!hits.length) return null;
  const right = playedOk(per);
  const added = addedTo(hits, errors);
  const out: Partial<Record<TakePart, boolean>> = {};
  for (const part of [BASS, CHORD] as const) {
    const mine = hits.filter((h) => h.part === part);
    const notes = mine.flatMap((h) => h.notes);
    if (notes.length) out[part] = notesClean(errorShare(notes.filter((n) => !right(n)).length + mine.reduce((a, h) => a + (added.get(h) ?? 0), 0), notes.length));
  }
  return out;
}

/**
 * §10.2 item 3 "on harmonize material": the LH components of a harmonize take, read from what was played (the LH is the
 * player's own): the played onset groups below the melody's lowest note, classified by `groupPart`. The chord part is
 * graded by the rule (`ruleClean`, the chord choice); the bass part by its own notes — each bass onset's lowest note is
 * the root of the slot it sounds in (`rootAt`; null = no chord read there: not clean). Absent parts are left out.
 */
export function playedLhParts(
  played: readonly { pitch: number; on: number }[],
  o: { below: number; clusterMs: number; ruleClean: boolean; rootAt: (ms: number) => number | null },
): Partial<Record<TakePart, boolean>> | null {
  const ps = played.filter((p) => p.pitch < o.below).sort((a, b) => a.on - b.on);
  const groups: { t: number; pitches: number[] }[] = [];
  for (const p of ps) {
    const last = groups[groups.length - 1];
    if (last && p.on - last.t <= o.clusterMs) last.pitches.push(p.pitch);
    else groups.push({ t: p.on, pitches: [p.pitch] });
  }
  if (!groups.length) return null;
  const bass = groups.filter((g) => groupPart(g.pitches) === BASS);
  const chord = groups.filter((g) => groupPart(g.pitches) === CHORD);
  const bassOk = bass.every((g) => {
    const r = o.rootAt(g.t);
    return r !== null && ((Math.min(...g.pitches) % 12) + 12) % 12 === ((r % 12) + 12) % 12;
  });
  return { ...(bass.length ? { bass: bassOk } : {}), ...(chord.length ? { chord: o.ruleClean } : {}) };
}
