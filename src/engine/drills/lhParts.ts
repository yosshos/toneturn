// SPEC-SOLO-PIANO v0.6 §10.2 item 3 / §10.3: the left hand's two components and their own note verdicts. One rule for every
// instrument with two hands (no course or instrument literal): the LH notes are grouped by onset; a group is the BASS part
// when it is one pitch class (a single note or octaves), a root–5th dyad, or a dyad a 10th or wider (tenths whose lower
// note leads the line, §10.1); every other group (a grip holding a 3rd or a 7th: a shell, guide tones, a triad, a rootless
// voicing) is the CHORD part. A mixed pattern (stride, waltz, oom-pah) has both at separate onsets.
//
// The verdict of a part: every written note of it was played in its window (NoteResult.ok). A failed part credits nothing to
// its sub-area; an absent part is not in the result. Pure.
import type { Drill, ExpNote, NoteResult } from './types';
import type { TakePart } from '../subAreas';

const onsetKey = (beat: number) => Math.round(beat * 96);

/** The part an LH onset group belongs to (§10.3 rules 3–5 on one onset). */
export function groupPart(pitches: readonly number[]): TakePart {
  const ps = [...new Set(pitches)].sort((a, b) => a - b);
  const pcs = new Set(ps.map((p) => ((p % 12) + 12) % 12));
  if (pcs.size <= 1) return 'bass';
  if (ps.length === 2) {
    const span = ps[1] - ps[0];
    if (span % 12 === 7 || span % 12 === 0 || span >= 12) return 'bass';
  }
  return 'chord';
}

/** The LH notes of a drill by part (onset groups classified by `groupPart`). */
export function lhPartNotes(notes: readonly ExpNote[]): Record<TakePart, ExpNote[]> {
  const groups = new Map<number, ExpNote[]>();
  for (const n of notes) if (n.hand === 'L') (groups.get(onsetKey(n.beat)) ?? groups.set(onsetKey(n.beat), []).get(onsetKey(n.beat))!).push(n);
  const out: Record<TakePart, ExpNote[]> = { bass: [], chord: [] };
  for (const g of groups.values()) out[groupPart(g.map((n) => n.pitch))].push(...g);
  return out;
}

/** Which LH components a drill holds (null: no LH part). */
export function lhPartsOf(drill: Pick<Drill, 'notes'>): Partial<Record<TakePart, true>> | null {
  const p = lhPartNotes(drill.notes);
  if (!p.bass.length && !p.chord.length) return null;
  return { ...(p.bass.length ? { bass: true as const } : {}), ...(p.chord.length ? { chord: true as const } : {}) };
}

/** §10.2 item 3: each LH component's own note verdict from the take's per-note results (true = every note of the part
 *  played in its window). Only the parts the drill holds are present; null when the drill has no LH part. */
export function lhPartVerdicts(drill: Pick<Drill, 'notes'>, per: readonly NoteResult[]): Partial<Record<TakePart, boolean>> | null {
  const parts = lhPartNotes(drill.notes);
  if (!parts.bass.length && !parts.chord.length) return null;
  // by onset, pitch and hand (the per-note results may hold copies of the written notes)
  const key = (n: ExpNote) => `${onsetKey(n.beat)}|${n.pitch}|${n.hand}`;
  const ok = new Map<string, boolean>();
  for (const r of per) ok.set(key(r.exp), (ok.get(key(r.exp)) ?? true) && r.ok);
  const verdict = (xs: ExpNote[]) => xs.every((n) => ok.get(key(n)) === true);
  return { ...(parts.bass.length ? { bass: verdict(parts.bass) } : {}), ...(parts.chord.length ? { chord: verdict(parts.chord) } : {}) };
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
  const bass = groups.filter((g) => groupPart(g.pitches) === 'bass');
  const chord = groups.filter((g) => groupPart(g.pitches) === 'chord');
  const bassOk = bass.every((g) => {
    const r = o.rootAt(g.t);
    return r !== null && ((Math.min(...g.pitches) % 12) + 12) % 12 === ((r % 12) + 12) % 12;
  });
  return { ...(bass.length ? { bass: bassOk } : {}), ...(chord.length ? { chord: o.ruleClean } : {}) };
}
