// Verdicts (SPEC-VOICING-ENGINE §7, owner v0.2 2026-12-17: Q1–Q6 approved; Q3 for FREE roles only, written items stay
// exact; Q5 defining tones by quality). Per note: chord / guide / available / altered / approach are right, avoid /
// outside / contradiction are wrong. Per span (free roles whose demand is a chord): the defining tones, else "missing";
// fewer than MIN_PCS pitch classes is "thin". The verdict feeds the graders' existing ok[] / wrong inputs (§7.3): no
// second scorer, no threshold. Pure.

import { mod12, type VChord } from './chord';
import { tensionsOf, type Role, type VCtx } from './tensions';
import { classifyVoicing, type VType } from './classify';
import { MIN_PCS } from './timeline';

export type NoteClass = Role | 'approach' | 'contradiction';
export const isWrongClass = (c: NoteClass): boolean => c === 'avoid' || c === 'outside' || c === 'contradiction';

export interface JudgedNote {
  pitch: number;
  cls: NoteClass;
  wrong: boolean;
}
export interface EventVerdict {
  notes: JudgedNote[];
  wrong: number;
}

/** Two versions of one degree (§7.2, Q6), as intervals above a dominant's root: ♮9 with ♭9 or ♯9, 13 with ♭13. */
const CONTRA_PAIRS: [number, number][] = [[2, 1], [2, 3], [9, 8]];

/**
 * The comp pcs that contradict another sounding pc (Q6): within the voicing, or against the written melody. Only a
 * dominant has two versions of a degree in its tables (♭9 / 9 / ♯9, ♭13 / 13), plus a written altered 5th against the ♮5.
 * Never blamed: the written melody, and `keep` (the written voicing's own pcs). Of two comp notes the colour one (altered)
 * is blamed before the available one; when both are the same class, both are.
 */
export function contradictionsOf(pcs: readonly number[], c: VChord, ctx: VCtx = {}, keep: readonly number[] = []): number[] {
  if (c.family !== 'dom') return [];
  const comp = new Set(pcs.map(mod12));
  const mel = new Set((ctx.melody ?? []).map(mod12));
  const sounding = new Set([...comp, ...mel]);
  const rel = (p: number) => mod12(p - c.root);
  const at = (x: number) => mod12(c.root + x);
  const pairs: [number, number][] = [...CONTRA_PAIRS];
  if (!c.ints.includes(7) && (c.ints.includes(6) || c.ints.includes(8))) pairs.push([7, c.ints.includes(8) ? 8 : 6]);
  const roles = tensionsOf(c, ctx);
  const blamed = new Set<number>();
  const own = (p: number) => keep.map(mod12).includes(p) || c.written.includes(rel(p)) || c.ints.includes(rel(p));
  for (const [x, y] of pairs) {
    const a = at(x);
    const b = at(y);
    if (!sounding.has(a) || !sounding.has(b)) continue;
    const cand = [a, b].filter((p) => comp.has(p) && !mel.has(p) && !own(p));
    if (!cand.length) continue;
    if (cand.length === 2 && roles[a] !== roles[b]) blamed.add(roles[a] === 'altered' ? a : b);
    else cand.forEach((p) => blamed.add(p));
  }
  return [...blamed];
}

/** Judge one voicing event against its chord (§7.1). `keep`: pcs that are right whatever the table says (the written voicing). */
export function judgeEvent(pitches: readonly number[], c: VChord, ctx: VCtx = {}, keep: readonly number[] = []): EventVerdict {
  const roles = tensionsOf(c, ctx);
  const k = new Set(keep.map(mod12));
  const contra = new Set(contradictionsOf(pitches, c, ctx, keep));
  const notes = pitches.map((pitch): JudgedNote => {
    const p = mod12(pitch);
    if (k.has(p)) return { pitch, cls: 'chord', wrong: false };
    if (contra.has(p)) return { pitch, cls: 'contradiction', wrong: true };
    const cls = roles[p];
    return { pitch, cls, wrong: isWrongClass(cls) };
  });
  return { notes, wrong: notes.filter((n) => n.wrong).length };
}

/** Is chord X a ii (a minor 7th whose next chord is a dominant a 4th up)? */
const isTwo = (c: VChord, ctx: VCtx): boolean => !!ctx.next && ctx.next.family === 'dom' && mod12(ctx.next.root - c.root) === 5;

/**
 * The defining tones by quality (§7.2, Q5, owner 2026-12-17), as alternatives: every group must have one of its
 * intervals sounding. maj / maj7 / 6: the 3rd + (7th or 6th); minor tonic: ♭3 + (♭7, 6 or 7); m7 as ii: ♭3 + (♭7 or the
 * 6th, which reads as the V7's 9th); dominant: 3rd + ♭7 (never the 6th); sus: 4th + ♭7; m7♭5: ♭5 + (♭3 or ♭7); triad: 3rd.
 */
export function definingGroups(c: VChord, ctx: VCtx = {}): number[][] {
  switch (c.family) {
    case 'maj':
      return c.triad && !c.six ? [[4]] : [[4], [11, 9]];
    case 'min':
      if (c.triad) return [[3]];
      return isTwo(c, ctx) ? [[3], [10, 9]] : [[3], [10, 9, 11]];
    case 'minMaj':
      return [[3], [11, 10, 9]];
    case 'dom':
      return [[4], [10]];
    case 'sus':
      return c.triad ? [[5, 2]] : [[5, 2], [10]];
    case 'hdim':
      return [[6], [3, 10]];
    case 'dim':
      return c.triad ? [[3], [6]] : [[3, 9], [6, 0]];
    case 'aug':
      return [[4], [8]];
    case 'majAug':
      return [[4], [8, 11]];
  }
}

export type SpanDemand = { ok: true; type?: VType } | { ok: false; kind: 'thin' | 'missing'; missing: number[]; type?: VType };

/**
 * A free role's span demand (Q5): the union of its events (and the bass) holds the chord's defining tones; a named
 * voicing type keeps its own demand (So What / quartal on a minor chord, an upper structure over the guide tones); fewer
 * than MIN_PCS pitch classes in every event is "thin". `events`: each event's pitches.
 */
export function spanDemand(events: readonly (readonly number[])[], c: VChord, ctx: VCtx = {}, bass: readonly number[] = []): SpanDemand {
  const all = [...events.flat(), ...bass];
  const pcs = new Set(all.map(mod12));
  if (!events.some((e) => new Set(e.map(mod12)).size >= MIN_PCS) && pcs.size < MIN_PCS) return { ok: false, kind: 'thin', missing: [] };
  // the type of the event that sounds the most notes (the longest event is not known here; the fullest stands in)
  const fullest = [...events].sort((a, b) => b.length - a.length)[0] ?? [];
  const type = ctx.input === 'mic' ? undefined : classifyVoicing(fullest, c).type;
  if ((type === 'so-what' || type === 'quartal') && (c.family === 'min' || c.family === 'sus')) return { ok: true, type };
  if (type === 'ust') return { ok: true, type };
  const missing: number[] = [];
  for (const g of definingGroups(c, ctx)) if (!g.some((x) => pcs.has(mod12(c.root + x)))) missing.push(g[0]);
  return missing.length ? { ok: false, kind: 'missing', missing, ...(type ? { type } : {}) } : { ok: true, ...(type ? { type } : {}) };
}

/**
 * The chord-set judge (the drills' chord-set mode, §11.1): the played pcs against a written set. `allowed` = the
 * written pcs + the table's fits for the role; a contradiction (Q6) is wrong whatever the set allows. Returns the wrong
 * count per played note, and whether the chord is correct (no wrong note, every required pc sounding).
 */
export function judgeSet(pcs: readonly number[], set: { required: readonly number[]; allowed: readonly number[]; chord?: VChord; melody?: readonly number[] }): { wrong: boolean[]; correct: boolean } {
  const allowed = new Set(set.allowed.map(mod12));
  const contra = set.chord ? new Set(contradictionsOf(pcs, set.chord, { melody: [...(set.melody ?? [])] }, set.required)) : new Set<number>();
  const wrong = pcs.map((p) => !allowed.has(mod12(p)) || contra.has(mod12(p)));
  const have = new Set(pcs.map(mod12));
  return { wrong, correct: !wrong.some(Boolean) && set.required.every((p) => have.has(mod12(p))) };
}
