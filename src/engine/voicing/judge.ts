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

/** A written chord set (the drills' `goal.chordSets` entry, §11.1). */
export interface WrittenSet {
  required: readonly number[];
  allowed: readonly number[];
  chord?: VChord;
  /** The written melody pcs sounding with the chord (ctx.melody, §3): the player plays them, so they are part of the
   *  written demand, and they are the reference of the clash check (Q6) — never blamed themselves. */
  melody?: readonly number[];
}

/**
 * The set as this chord answered it (2026-12-25): a written tension the player left out, with another version of it sounding (♭9 for the
 * 9th of A7 before Cm7; `or`), is that other one. Only a tension: a 3rd or a 7th has no other version. `stands`: a written pc → the pc that stands
 * for it.
 */
export function heardSet<S extends { required: readonly number[]; allowed: readonly number[]; or?: readonly (readonly [number, readonly number[]])[] }>(set: S, pitches: readonly number[]): S & { stands: ReadonlyMap<number, number> } {
  const stands = new Map<number, number>();
  if (set.or?.length) {
    const have = new Set(pitches.map(mod12));
    for (const [p, xs] of set.or) {
      // (a set the colour limit, a part or a free instruction rewrote may not ask for it any more)
      const x = have.has(p) || !set.required.includes(p) ? undefined : xs.find((y) => have.has(y) && !set.required.includes(y));
      if (x !== undefined) stands.set(p, x);
    }
  }
  if (!stands.size) return { ...set, stands };
  const to = (xs: readonly number[]): number[] => [...new Set(xs.map((p) => stands.get(p) ?? p))];
  return { ...set, required: to(set.required), allowed: [...new Set([...set.allowed, ...stands.values()])], stands };
}

/** The set's demand with its melody (written items stay exact: the melody notes are required, and so allowed). */
export function setPcs(set: Pick<WrittenSet, 'required' | 'allowed' | 'melody'>): { required: number[]; allowed: number[] } {
  const mel = (set.melody ?? []).map(mod12);
  const required = [...new Set([...set.required.map(mod12), ...mel])].sort((a, b) => a - b);
  const allowed = [...new Set([...set.allowed.map(mod12), ...required])].sort((a, b) => a - b);
  return { required, allowed };
}

/**
 * The chord-set judge (the drills' chord-set mode, §11.1; written roles, so written items stay exact): the played notes
 * against a written set. `allowed` = the written pcs + what the item allows beside them; a contradiction (Q6) — within
 * the voicing or against the written melody — is wrong whatever the set allows. Per note the engine's class (§7.1):
 * a written pc is `chord`; a pc the set does not allow keeps the table's class (`avoid`, `outside`, or `available` /
 * `altered` = colour the written item does not ask for), and is wrong. Returns the wrong flag and class per played
 * note, and whether the chord is correct (no wrong note, every required pc sounding).
 */
export function judgeSet(pitches: readonly number[], set: WrittenSet): { wrong: boolean[]; notes: JudgedNote[]; correct: boolean } {
  const { required, allowed } = setPcs(set);
  const req = new Set(required);
  const ok = new Set(allowed);
  const ev = set.chord ? judgeEvent(pitches, set.chord, { melody: [...(set.melody ?? [])].map(mod12), role: 'written' }, required) : null;
  const notes = pitches.map((pitch, k): JudgedNote => {
    const p = mod12(pitch);
    if (req.has(p)) return { pitch, cls: 'chord', wrong: false };
    const e = ev?.notes[k];
    if (e?.cls === 'contradiction') return e;
    if (ok.has(p)) return { pitch, cls: e && !isWrongClass(e.cls) ? e.cls : 'available', wrong: false };
    return { pitch, cls: e?.cls ?? 'outside', wrong: true };
  });
  const wrong = notes.map((n) => n.wrong);
  const have = new Set(pitches.map(mod12));
  return { wrong, notes, correct: !wrong.some(Boolean) && required.every((p) => have.has(p)) };
}

/**
 * The per-chord mark of a free role (owner 2026-12-18, mock-from-symbols.html): one class per chord span, the strongest
 * fault first — clash (contradiction), then avoid, then a note not in the chord, then missing its defining tones (or
 * thin); else clean with altered colour (♭9 ♯9 ♯11 ♭13), else clean. 9, 11 and 13 are normal voicing notes: plain clean.
 * `notes`: the span's judged notes still wrong after the time model (approach notes and chords already cleared), plus
 * its right notes; `demandOk`: the span demand (§7.2) held.
 */
export type ChordMark = 'ok' | 'col' | 'avoid' | 'out' | 'miss' | 'clash';
export const CHORD_MARKS: readonly ChordMark[] = ['ok', 'col', 'avoid', 'out', 'miss', 'clash'];
export function chordMarkOf(notes: readonly JudgedNote[], demandOk: boolean): ChordMark {
  const wrong = notes.filter((n) => n.wrong);
  if (wrong.some((n) => n.cls === 'contradiction')) return 'clash';
  if (wrong.some((n) => n.cls === 'avoid')) return 'avoid';
  if (wrong.length) return 'out';
  if (!demandOk) return 'miss';
  return notes.some((n) => n.cls === 'altered') ? 'col' : 'ok';
}
