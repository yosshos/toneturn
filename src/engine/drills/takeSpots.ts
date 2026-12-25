// Where a take went wrong, and what (owner 2026-12-05, raised several times: "it keeps saying I'm wrong, but the staff
// never shows WHERE and the line never says WHAT"). Pure; display only — the take's grading (TakeMetrics) is never
// changed by it.
//
// The grade's own per-note list can't show it for chord drills: a voicing goal (goal.chordSets) re-grades whole chords
// after the note alignment, so one wrong note in a triad reads "4 missing", and the alignment may pair a written note
// with another chord tone (E♭ "played" as G). So the take is read again here, onset column by onset column (every
// written note starting together, both hands): the notes played nearest each column are compared with it — exact
// pitches, or for a voicing goal its pitch classes (any octave, any inversion, as the grade reads it) — and each fault
// becomes a spot: a wrong note (the written head pink, the note played as a ghost), a missing one (hollow), an extra
// one (a small ✕), a column early / late (its tick), or a whole hand left out. From the spots: the result view's marks
// (shownResult) and one concrete line naming the first fault (spotLine).
//
// A voicing goal's column is judged by the voicing engine (SPEC-VOICING-ENGINE §11.1: judgeSet, the grade's own judge):
// each wrong or extra note carries the engine's class — colour the written voicing does not have, an avoid note, a note
// foreign to the chord, a clash with another version of its degree or with the written melody — and the line and the
// Why? sheet name it (spotLine, spotWhy). A note the engine accepts (a doubled tone, a tone the item allows) is no fault,
// as in the grade. A written rhythm: a second voicing struck away from every written hit is one "extra hit".

import { beatAtMs, expTimeMs, gradedInput, isImprovised, keyPcOf, noteName } from './analyze';

export { keyPcOf, noteName };
import { markWin } from '../noteMarks';
import { pairSecondKeys } from './touch';
import type { Drill, ExpNote, Hand, NoteResult, PlayedNote, TakeMetrics, WhyLine } from './types';
import { lineFor, type LineParams } from '../diagnose/lines';
import { isoLatin } from './isoLatin';
import { CLUSTER_MS, MIN_PCS, classifyVoicing, degreeName, heardSet, judgeSet, noteLine, setPcs, symbolOf, vchord, whyOf, type JudgedNote, type NoteClass, type VChord } from '../voicing';

export type SpotKind = 'wrong' | 'missing' | 'extra' | 'early' | 'late' | 'hand' | 'hit';
/** The voicing engine's class of a wrong / extra note (SPEC-VOICING-ENGINE §7.1), as the take review names it. */
export type SpotClass = 'colour' | 'avoid' | 'foreign' | 'clash';
const spotClassOf = (c: NoteClass | undefined): SpotClass | undefined =>
  c === 'avoid' ? 'avoid' : c === 'outside' ? 'foreign' : c === 'contradiction' ? 'clash' : c === 'available' || c === 'altered' ? 'colour' : undefined;
/** A voicing goal's column as the engine judged it (the line and the Why? sheet read it). */
export interface SpotVx {
  chord: VChord;
  sym: string;
  pitches: number[];
  notes: JudgedNote[];
  melody: number[];
}
export interface Spot {
  kind: SpotKind;
  /** The column's onset (beats of the graded drill). */
  beat: number;
  /** 1-based bar. */
  bar: number;
  /** 1-based column (chord) index in the drill. */
  col: number;
  /** The written note (wrong / missing). */
  exp?: ExpNote;
  /** The note played (wrong / extra). */
  played?: number;
  /** ms off the column's time (early / late). */
  dev?: number;
  /** The hand left out ('hand'). */
  hand?: Hand;
  /** A voicing goal: the engine's class of the note played (wrong / extra). */
  cls?: SpotClass;
  /** A voicing goal with a chord: the column as the engine judged it. */
  vx?: SpotVx;
  /** An extra hit ('hit'): the written hits of its bar. */
  has?: number;
  /** Owner 2026-12-20 (early / late): this note is one the take's dotted ratio moved — the ratio line says it (the pair's
   *  second onset came early for a long note played short, late for a short note played long). */
  ratio?: { en: string; he: string };
}
export interface TakeSpots {
  spots: Spot[];
  /** Per written note (drill.notes order): what the result view marks on it. */
  perNote: NoteResult[];
  /** Played notes not in the score (a ✕ above the staff). */
  extras: { pitch: number; on: number; beat: number }[];
}

const pcOf = (m: number): number => ((m % 12) + 12) % 12;
/** A played note this close to a written note left unplayed at its time is that note played wrong (semitones). */
const WRONG_SPAN = 12;
const EPS = 1e-6;

interface Col {
  beat: number;
  t: number;
  notes: number[];
}

/**
 * Whether a take of this drill may be read for marks at all: never an improvised item (a free right hand, play-along
 * improv, a phrase answer: a right note of the player's own is not a fault) nor one with its own grader (voice leading,
 * held-note chords, free comping, phrases by ear), whose notes are not compared with the written ones.
 */
export const spotsApply = (drill: Drill): boolean => !isImprovised(drill) && !drill.goal.vl && !drill.goal.ct && !drill.goal.freeComp && !drill.phrase;

/**
 * Read the take again for display. `bpm` = the click tempo of `drill` (the graded drill: the key session's takeDrill);
 * `played0` = the take's notes (latency already taken off); the ones the grade drops are dropped here too (gradedInput).
 */
export function takeSpots(drill: Drill, m: Pick<TakeMetrics, 'nps' | 'perNote' | 'extras' | 'sdLim' | 'timingFail' | 'verdict'> & Partial<Pick<TakeMetrics, 'steadyOffset' | 'ratio' | 'brushes' | 'free' | 'sdRoom' | 'latUncal'>>, played00: readonly PlayedNote[], bpm: number): TakeSpots {
  // owner 2026-12-13: a take graded with its steady offset removed (latency.ts steadyOffset) is read the same way here
  const so = m.steadyOffset?.ms ?? 0;
  const played0 = so ? played00.map((p) => ({ ...p, on: p.on - so, off: p.off === null || p.off === undefined ? p.off : p.off - so })) : played00;
  const exp = drill.notes;
  const out: TakeSpots = { spots: [], perNote: [], extras: [] };
  if (!spotsApply(drill) || !exp.length || bpm <= 0) return out;
  // exactly the notes the grade read: no free right hand, no other hand's notes, no grace notes
  // (nor a soft brush of a neighbour key: a remark of the grade, never a mark)
  const brushed = (p: PlayedNote) => !!m.brushes?.some((b) => b.pitch === p.pitch && Math.abs(b.on - p.on) < 1e-6);
  const played = gradedInput(drill, bpm, played0).played.slice().sort((x, y) => x.on - y.on).filter((p) => !brushed(p));
  // nothing played: the grade's own marks. A single line too goes through the column reading below (owner 2026-12-06):
  // the grade's note alignment pairs by time, so a take that drags or starts a beat late came out every note "missing"
  // (free time: no moment was asked, so nothing is read against a clock)
  if (!played.length || m.free) return gradeSpots(drill, m);
  // the onset columns
  const cols: Col[] = [];
  exp.forEach((n, i) => {
    let c = cols.find((x) => Math.abs(x.beat - n.beat) < EPS);
    if (!c) cols.push((c = { beat: n.beat, t: expTimeMs(drill, n.beat, bpm), notes: [] }));
    c.notes.push(i);
  });
  cols.sort((a, b) => a.beat - b.beat);
  const beatMs = 60000 / bpm;
  const sets = new Map((drill.goal.chordSets ?? []).map((s) => [s.chordId, s]));
  // the played notes to the columns, in order (alignCols): one missed note, a take a little behind the click all through,
  // or one that drags stays what it is — never every later note "wrong" (owner 2026-12-06: "Bar 1: B is missing (+34 more)")
  const { at, strays } = alignCols(cols, exp, played, sets, beatMs);
  const win = markWin(m);
  const meter = drill.meter || 4;
  const res: (NoteResult | null)[] = exp.map(() => null);
  const extraJ: number[] = [...strays];
  const setOf = (c: Col) => {
    const cid = c.notes.map((i) => exp[i].chordId).find((x) => x !== undefined && sets.has(x));
    return cid !== undefined ? sets.get(cid) : undefined;
  };
  const barOfBeat = (b: number) => Math.floor(b / meter + EPS) + 1;
  // the written hits of a bar (a chord column each), for the extra-hit line
  const hitsIn = (bar: number) => cols.filter((x) => setOf(x) && barOfBeat(x.beat) === bar).length;
  // the grade's chord window around a column (analyze chord-set mode: ½ beat, never past half the gap to a neighbour)
  const hitWin = (k: number) => Math.min(beatMs / 2, k > 0 ? (cols[k].t - cols[k - 1].t) / 2 : Infinity, k < cols.length - 1 ? (cols[k + 1].t - cols[k].t) / 2 : Infinity);
  /** Onset clusters of played notes (the engine's CLUSTER_MS) with at least MIN_PCS notes: a voicing struck. */
  const hitsOf = (js: readonly number[]): number[][] => {
    const gs: number[][] = [];
    for (const j of [...js].sort((a, b) => played[a].on - played[b].on)) {
      const g = gs[gs.length - 1];
      if (g && played[j].on - played[g[0]].on <= CLUSTER_MS) g.push(j);
      else gs.push([j]);
    }
    return gs.filter((g) => g.length >= MIN_PCS);
  };
  const hitSpot = (g: readonly number[], col: number) => {
    const b = Math.max(0, beatAtMs(drill, played[g[0]].on, bpm));
    const bar = barOfBeat(b);
    out.spots.push({ kind: 'hit', beat: b, bar, col, has: Math.max(1, hitsIn(bar)) });
  };
  cols.forEach((c, k) => {
    const bar = Math.floor(c.beat / meter + EPS) + 1;
    const col = k + 1;
    const free = new Set(at[k]);
    const matchedOn: number[] = [];
    const used = new Set<number>();
    // a voicing goal: the column judged by the engine (the grade's judgeSet), its notes' classes for the spots
    const s0 = setOf(c);
    const s = s0 && heardSet(s0, at[k].map((j) => played[j].pitch));
    const vc = s?.chord ? vchord(s.chord.root, s.chord.iv) : undefined;
    const judged = s ? judgeSet(at[k].map((j) => played[j].pitch), { required: s.required, allowed: s.allowed, ...(s.melody ? { melody: s.melody } : {}), ...(vc ? { chord: vc } : {}) }) : null;
    const judgedOf = (j: number): JudgedNote | undefined => judged?.notes[at[k].indexOf(j)];
    const vx: SpotVx | undefined = judged && vc ? { chord: vc, sym: chordAt(drill, c.beat) ?? symbolOf(vc, (pc) => noteName(drill, 60 + pc)), pitches: at[k].map((j) => played[j].pitch), notes: judged.notes, melody: (s?.melody ?? []).map(pcOf) } : undefined;
    const voiced = (j: number) => {
      const cls = spotClassOf(judgedOf(j)?.cls);
      return { ...(cls ? { cls } : {}), ...(cls && vx ? { vx } : {}) };
    };
    const take = (i: number, j: number) => {
      free.delete(j);
      used.add(j);
      matchedOn.push(played[j].on);
      res[i] = { exp: exp[i], played: played[j], dev: played[j].on - c.t, ok: true };
    };
    // 1. exact pitches
    for (const i of c.notes) {
      const j = [...free].find((x) => played[x].pitch === exp[i].pitch);
      if (j !== undefined) take(i, j);
    }
    // 1b. a unison both hands share (contrary motion starts and ends with both thumbs on the tonic) is one key on a
    // keyboard: the twin of a matched note is matched by the same key, never "missing" (as the grade reads it)
    for (const i of c.notes) {
      if (res[i]) continue;
      const twin = c.notes.find((k) => k !== i && res[k]?.played && exp[k].pitch === exp[i].pitch);
      if (twin !== undefined) res[i] = { ...res[twin]!, exp: exp[i] };
    }
    // 2. a voicing goal: the written note's pitch class in any octave (an inversion is right)
    for (const i of c.notes) {
      if (res[i] || exp[i].chordId === undefined || !sets.has(exp[i].chordId!)) continue;
      const as = s?.stands.get(pcOf(exp[i].pitch)) ?? pcOf(exp[i].pitch);
      const j = [...free].filter((x) => pcOf(played[x].pitch) === as).sort((a, b) => Math.abs(played[a].pitch - exp[i].pitch) - Math.abs(played[b].pitch - exp[i].pitch))[0];
      if (j !== undefined) take(i, j);
    }
    // a played note the written voicing has (a doubled chord tone, its melody note) is neither wrong nor extra
    const req = s ? setPcs(s).required : [];
    for (const j of [...free]) if (req.includes(pcOf(played[j].pitch))) free.delete(j);
    // 3. a written note left with a played note in its place (within an octave, the nearest first) = played instead
    // (L-085, owner 2026-12-06: a wrong key is the written head as a hollow target and the played note in red at its own
    // pitch — never only an ✕ over the staff, however far the slip went)
    const left = c.notes.filter((i) => !res[i]).sort((a, b) => exp[a].pitch - exp[b].pitch);
    for (const i of left) {
      const j = [...free].filter((x) => Math.abs(played[x].pitch - exp[i].pitch) <= WRONG_SPAN).sort((a, b) => Math.abs(played[a].pitch - exp[i].pitch) - Math.abs(played[b].pitch - exp[i].pitch))[0];
      if (j === undefined) continue;
      free.delete(j);
      used.add(j);
      res[i] = { exp: exp[i], played: played[j], dev: played[j].on - c.t, ok: false };
      out.spots.push({ kind: 'wrong', beat: c.beat, bar, col, exp: exp[i], played: played[j].pitch, ...voiced(j) });
    }
    // ...and the one written note of the column still open with the one played note still free (a wide slip, up to two
    // octaves): that note was played instead, too
    const open = c.notes.filter((i) => !res[i]);
    const freeLeft = [...free].filter((x) => open.length === 1 && Math.abs(played[x].pitch - exp[open[0]].pitch) <= 24 && played[x].pitch !== exp[open[0]].pitch);
    if (open.length === 1 && free.size === 1 && freeLeft.length === 1) {
      const i = open[0];
      const j = freeLeft[0];
      free.delete(j);
      used.add(j);
      res[i] = { exp: exp[i], played: played[j], dev: played[j].on - c.t, ok: false };
      out.spots.push({ kind: 'wrong', beat: c.beat, bar, col, exp: exp[i], played: played[j].pitch, ...voiced(j) });
    }
    if (s) {
      // a written rhythm (SPEC-VOICING-ENGINE §6.3, Q4): a voicing struck outside the grade's window of every written hit
      // is one extra hit (the rhythm is the lesson), named once — never its notes one by one
      const ref = matchedOn.length ? matchedOn.reduce((a, b) => a + b, 0) / matchedOn.length : c.t;
      for (const g of hitsOf(at[k].filter((j) => !used.has(j) && Math.abs(played[j].on - ref) > hitWin(k)))) {
        hitSpot(g, col);
        for (const j of g) {
          free.delete(j);
          extraJ.push(j);
        }
      }
      // what the engine accepts beside the written voicing (a tone the item allows) is no fault, as in the grade
      for (const j of [...free]) if (judgedOf(j) && !judgedOf(j)!.wrong) free.delete(j);
    }
    for (const i of c.notes) {
      if (res[i]) continue;
      res[i] = { exp: exp[i], played: null, dev: null, ok: false };
      // a shared unison left out is one key missed, one fault
      if (out.spots.some((x) => x.kind === 'missing' && x.col === col && x.exp?.pitch === exp[i].pitch)) continue;
      out.spots.push({ kind: 'missing', beat: c.beat, bar, col, exp: exp[i] });
    }
    for (const j of free) {
      extraJ.push(j);
      out.spots.push({ kind: 'extra', beat: c.beat, bar, col, played: played[j].pitch, ...voiced(j) });
    }
    // 4. the column's time: the mean of its right notes; outside the marks' window the column is early / late
    if (matchedOn.length) {
      const dev = matchedOn.reduce((a, b) => a + b, 0) / matchedOn.length - c.t;
      if (Math.abs(dev) > win) {
        out.spots.push({ kind: dev < 0 ? 'early' : 'late', beat: c.beat, bar, col, dev });
        // every right note of the column carries the column's offset (its tick)
        for (const i of c.notes) if (res[i]?.ok) res[i] = { ...res[i]!, dev };
      }
    }
  });
  // strays of a chord drill: a voicing struck between the columns is an extra hit too; a single stray inside a chord's
  // window (the grade judged it with that chord) is an extra note there, named by the engine's class
  if (sets.size) {
    const nearest = (on: number) => cols.reduce((best, c, i) => (Math.abs(c.t - on) < Math.abs(cols[best].t - on) ? i : best), 0);
    const inHit = new Set<number>();
    for (const g of hitsOf(strays)) {
      hitSpot(g, nearest(played[g[0]].on) + 1);
      g.forEach((j) => inHit.add(j));
    }
    for (const j of strays) {
      if (inHit.has(j)) continue;
      const k = nearest(played[j].on);
      const c = cols[k];
      const s1 = setOf(c);
      const s = s1 && heardSet(s1, at[k].map((x) => played[x].pitch));
      if (!s || Math.abs(played[j].on - c.t) > hitWin(k)) continue;
      const js = [...at[k], j];
      const vc = s.chord ? vchord(s.chord.root, s.chord.iv) : undefined;
      const v = judgeSet(js.map((x) => played[x].pitch), { required: s.required, allowed: s.allowed, ...(s.melody ? { melody: s.melody } : {}), ...(vc ? { chord: vc } : {}) });
      const n = v.notes[js.length - 1];
      if (!n.wrong) continue;
      const cls = spotClassOf(n.cls);
      const vx: SpotVx | undefined = vc ? { chord: vc, sym: chordAt(drill, c.beat) ?? symbolOf(vc, (pc) => noteName(drill, 60 + pc)), pitches: js.map((x) => played[x].pitch), notes: v.notes, melody: (s.melody ?? []).map(pcOf) } : undefined;
      out.spots.push({ kind: 'extra', beat: c.beat, bar: barOfBeat(c.beat), col: k + 1, played: played[j].pitch, ...(cls ? { cls } : {}), ...(cls && vx ? { vx } : {}) });
    }
  }
  handSpot(drill, out.spots, res);
  out.perNote = res.map((r, i) => r ?? { exp: exp[i], played: null, dev: null, ok: false });
  out.extras = extraJ
    .map((j) => ({ pitch: played[j].pitch, on: played[j].on, beat: Math.max(0, beatAtMs(drill, played[j].on, bpm)) }))
    .sort((a, b) => a.on - b.on);
  sortSpots(out.spots);
  // owner 2026-12-20 (a dotted 3:1 played as 2:1 read "Bar 1 came a little early"): when every timing spot is the second onset
  // of a written pair, moved the way the take's pair ratio says (early for a ratio under the written one, late over it), the
  // fault is the ratio, and each of those spots carries its line (spotLine says it)
  if (m.ratio) {
    const second = pairSecondKeys(drill);
    const timing = out.spots.filter((s) => s.kind === 'early' || s.kind === 'late');
    const dir: SpotKind = m.ratio.ratio < m.ratio.target ? 'early' : 'late';
    if (timing.length && timing.every((s) => s.kind === dir && second.has(Math.round(s.beat * 1e4)))) for (const s of timing) s.ratio = m.ratio.line;
  }
  return out;
}

type ChordSet = { chordId: number; required: number[]; allowed: number[]; chord?: { root: number; iv: number[] }; melody?: number[]; or?: [number, number[]][] };

/**
 * The played notes to the onset columns, in order (owner 2026-12-06, B major contrary motion: "Bar 1: B is missing (+34
 * more)" for one slip). Each note used to go to the column nearest in time, so a take a quarter of a column behind the
 * click all through (or one that dragged, or rushed) put every note in its neighbour's column: every column "missing"
 * its own notes and "wrong" with the next ones — dozens of faults for one take the grade itself read as nearly right.
 *
 * Now an order-keeping alignment (dynamic programming over columns × played notes, both in time order): each column
 * takes a run of consecutive played notes (possibly none), a note may be left over as an extra, and the cost is what the
 * column's own reading would count — a written note not played (1), a near note in its place (0.6), a note that belongs
 * nowhere (1) — plus half a fault per beat a note is off the take's own time there. Two passes: the pitches first (the
 * time only breaking ties), which gives the take's local offset from the click column by column (a running median: a
 * take that drifts, drags or started late keeps its shape); then the same alignment against that offset, so a note
 * never moves to another chord two beats on for a cheaper reading (a G is not "played early" in the next chord). A column
 * looks no further than 1½ beats plus a quarter of its time into the take (a take may drift, never jump). Pure.
 */
function alignCols(cols: readonly Col[], exp: readonly ExpNote[], played: readonly PlayedNote[], sets: ReadonlyMap<number, ChordSet>, beatMs: number): { at: number[][]; strays: number[] } {
  const first = alignPass(cols, exp, played, sets, beatMs, 0.02, cols.map(() => 0));
  // each column's offset from the click: its exact matches' mean, then a running median over ±3 columns
  const dev: (number | null)[] = cols.map((c, k) => {
    const ons = first.at[k].filter((j) => c.notes.some((i) => exp[i].pitch === played[j].pitch)).map((j) => played[j].on - c.t);
    return ons.length ? ons.reduce((a, b) => a + b, 0) / ons.length : null;
  });
  const off = cols.map((_, k) => {
    const near = dev.slice(Math.max(0, k - 3), k + 4).filter((x): x is number => x !== null).sort((a, b) => a - b);
    return near.length ? near[Math.floor(near.length / 2)] : 0;
  });
  return alignPass(cols, exp, played, sets, beatMs, 0.5, off);
}

/** One alignment pass: `tie` faults per beat a note is off its column's time in the take (`c.t + off[k]`). */
function alignPass(cols: readonly Col[], exp: readonly ExpNote[], played: readonly PlayedNote[], sets: ReadonlyMap<number, ChordSet>, beatMs: number, tie: number, off: readonly number[]): { at: number[][]; strays: number[] } {
  const K = cols.length;
  const J = played.length;
  const reach = (c: Col, j: number) => Math.abs(played[j].on - c.t) <= beatMs * 1.5 + Math.abs(c.t) * 0.25;
  /** What column k costs with the played notes [a, b) (Infinity: one of them is out of its reach). */
  const colCost = (k: number, a: number, b: number): number => {
    const c = cols[k];
    let t = 0;
    for (let j = a; j < b; j++) {
      if (!reach(c, j)) return Infinity;
      t += (tie * Math.abs(played[j].on - c.t - off[k])) / beatMs;
    }
    const free = new Set<number>();
    for (let j = a; j < b; j++) free.add(j);
    const need = c.notes.slice();
    const done = new Set<number>();
    // exact pitches; a unison both hands share is one key (its twin is matched by it)
    for (const i of need) {
      const j = [...free].find((x) => played[x].pitch === exp[i].pitch);
      if (j !== undefined) {
        free.delete(j);
        done.add(i);
      }
    }
    for (const i of need) if (!done.has(i) && need.some((o) => o !== i && done.has(o) && exp[o].pitch === exp[i].pitch)) done.add(i);
    // a voicing goal: the pitch class in any octave (another version of a written tension counts as it); a doubled chord tone
    // it allows is no fault
    const cid0 = need.map((i) => exp[i].chordId).find((x) => x !== undefined && sets.has(x));
    const s = cid0 !== undefined ? heardSet(sets.get(cid0)!, played.slice(a, b).map((x) => x.pitch)) : undefined;
    for (const i of need) {
      const cid = exp[i].chordId;
      if (done.has(i) || cid === undefined || !sets.has(cid)) continue;
      const as = s?.stands.get(pcOf(exp[i].pitch)) ?? pcOf(exp[i].pitch);
      const j = [...free].find((x) => pcOf(played[x].pitch) === as);
      if (j !== undefined) {
        free.delete(j);
        done.add(i);
      }
    }
    const sp = s ? setPcs(s) : null;
    if (sp) for (const j of [...free]) if (sp.required.includes(pcOf(played[j].pitch))) free.delete(j);
    // a near note in a written note's place: a wrong note (cheaper than a missing one and an extra)
    let cost = 0;
    const open: number[] = [];
    for (const i of need) {
      if (done.has(i)) continue;
      const j = [...free].find((x) => Math.abs(played[x].pitch - exp[i].pitch) <= WRONG_SPAN);
      if (j !== undefined) {
        free.delete(j);
        cost += 0.6;
      } else open.push(i);
    }
    // the column read's wide slip (one written note still open, one played note still free, up to two octaves apart:
    // played instead) costs what it reads as — else the alignment pushes that note into a neighbour as an extra (L-085)
    if (open.length === 1 && free.size === 1) {
      const j = [...free][0];
      const d = Math.abs(played[j].pitch - exp[open[0]].pitch);
      if (d <= 24 && d > 0) return cost + 0.6 + t;
    }
    // a tone the written item allows beside its voicing is no fault (as the column read and the grade take it)
    return cost + open.length + [...free].filter((j) => !sp?.allowed.includes(pcOf(played[j].pitch))).length + t;
  };
  // the most notes one column may take: its written notes and two more (a doubled tone, a slip)
  const maxTake = (k: number) => cols[k].notes.length + 2;
  // D[k][j]: the least cost of the first k columns with the first j played notes; from[k][j] how it was reached
  const D: number[][] = Array.from({ length: K + 1 }, () => new Array<number>(J + 1).fill(Infinity));
  const from: (readonly [number, number] | null)[][] = Array.from({ length: K + 1 }, () => new Array<readonly [number, number] | null>(J + 1).fill(null));
  D[0][0] = 0;
  for (let k = 0; k <= K; k++)
    for (let j = 0; j <= J; j++) {
      const v = D[k][j];
      if (!Number.isFinite(v)) continue;
      // a played note left over (before the next column takes its notes): an extra
      if (j < J && v + 1 < D[k][j + 1]) {
        D[k][j + 1] = v + 1;
        from[k][j + 1] = [k, j];
      }
      if (k === K) continue;
      for (let n = 0; n <= maxTake(k) && j + n <= J; n++) {
        const cc = colCost(k, j, j + n);
        if (!Number.isFinite(cc)) break;
        const w = v + cc;
        if (w < D[k + 1][j + n]) {
          D[k + 1][j + n] = w;
          from[k + 1][j + n] = [k, j];
        }
      }
    }
  const at: number[][] = cols.map(() => []);
  const strays: number[] = [];
  let k = K;
  let j = J;
  // (every state is reachable: a column may take no notes and every note may be an extra)
  while (k > 0 || j > 0) {
    const f = from[k][j];
    if (!f) break;
    const [pk, pj] = f;
    if (pk === k) strays.push(pj);
    else for (let x = pj; x < j; x++) at[pk].push(x);
    k = pk;
    j = pj;
  }
  strays.sort((a, b) => a - b);
  return { at, strays };
}

/** A hand left out: none (≤ ¼) of its notes played while the other hand played half of its own (hands together). */
function handSpot(drill: Drill, spots: Spot[], res: readonly (NoteResult | null)[]): void {
  const exp = drill.notes;
  const meter = drill.meter || 4;
  const onsets = [...new Set(exp.map((n) => Math.round(n.beat * 1e4)))].sort((a, b) => a - b);
  for (const h of ['L', 'R'] as Hand[]) {
    const mine = exp.map((n, i) => (n.hand === h ? i : -1)).filter((i) => i >= 0);
    const other = exp.map((n, i) => (n.hand !== h ? i : -1)).filter((i) => i >= 0);
    if (mine.length < 2 || !other.length) continue;
    const gone = mine.filter((i) => !res[i]?.played).length;
    const otherOk = other.filter((i) => res[i]?.played).length;
    if (gone >= Math.ceil(mine.length * 0.75) && otherOk >= Math.ceil(other.length * 0.5)) {
      const first = exp[mine[0]];
      spots.unshift({ kind: 'hand', beat: first.beat, bar: Math.floor(first.beat / meter + EPS) + 1, col: onsets.indexOf(Math.round(first.beat * 1e4)) + 1, hand: h });
    }
  }
}
/** In time order; a whole hand first. */
function sortSpots(spots: Spot[]): void {
  spots.sort((a, b) => (a.kind === 'hand' ? -1 : b.kind === 'hand' ? 1 : a.beat - b.beat || ORDER[a.kind] - ORDER[b.kind]));
}

/** A single line: the grade's per-note results as spots (the marks the staff already draws from them). */
function gradeSpots(drill: Drill, m: Pick<TakeMetrics, 'nps' | 'perNote' | 'extras' | 'sdLim' | 'timingFail' | 'verdict'>): TakeSpots {
  const meter = drill.meter || 4;
  const win = markWin(m);
  const onsets = [...new Set(drill.notes.map((n) => Math.round(n.beat * 1e4)))].sort((a, b) => a - b);
  const colOf = (beat: number) => onsets.indexOf(Math.round(beat * 1e4)) + 1;
  const barOf = (beat: number) => Math.floor(beat / meter + EPS) + 1;
  const spots: Spot[] = [];
  // the grade reads a wrong pitch as the written note missing plus an extra played beside it: a missing note with an
  // extra within an octave at its time is that one fault — the written head a hollow target, the note played in red at
  // its own pitch (L-085). Paired nearest pitch first over the whole take, so two slips at one time never cross.
  const extras = [...(m.extras ?? [])];
  const src = m.perNote ?? [];
  const pairs: { i: number; k: number; d: number }[] = [];
  src.forEach((r, i) => {
    if (r.played) return;
    extras.forEach((e, k) => {
      const d = Math.abs(e.pitch - r.exp.pitch);
      if (Math.abs(e.beat - r.exp.beat) <= 0.3 && d <= WRONG_SPAN && e.pitch !== r.exp.pitch) pairs.push({ i, k, d });
    });
  });
  pairs.sort((a, b) => a.d - b.d || a.i - b.i);
  const usedI = new Map<number, number>();
  const usedK = new Set<number>();
  for (const p of pairs) if (!usedI.has(p.i) && !usedK.has(p.k)) (usedI.set(p.i, p.k), usedK.add(p.k));
  const perNote = src.map((r, i) => {
    const k = usedI.get(i);
    // (free time: the key played in its place, from the take's own errors)
    if (k === undefined) return !r.played && r.err === 'replaced' && r.got !== undefined ? { ...r, played: { pitch: r.got, on: 0, off: null, vel: 0 }, ok: false } : r;
    const e = extras[k];
    return { ...r, played: { pitch: e.pitch, on: e.on, off: null, vel: 0 }, ok: false };
  });
  for (const k of [...usedK].sort((a, b) => b - a)) extras.splice(k, 1);
  for (const r of perNote) {
    const b = r.exp.beat;
    const base = { beat: b, bar: barOf(b), col: colOf(b) };
    if (!r.played) spots.push({ kind: 'missing', ...base, exp: r.exp });
    else if (r.played.pitch !== r.exp.pitch) spots.push({ kind: 'wrong', ...base, exp: r.exp, played: r.played.pitch });
    else if (r.dev !== null && Math.abs(r.dev) > win) spots.push({ kind: r.dev < 0 ? 'early' : 'late', ...base, dev: r.dev });
  }
  for (const e of extras) spots.push({ kind: 'extra', beat: e.beat, bar: barOf(e.beat), col: 0, played: e.pitch });
  const byExp = new Map(perNote.map((r) => [r.exp, r] as const));
  handSpot(drill, spots, drill.notes.map((n) => byExp.get(n) ?? null));
  sortSpots(spots);
  return { spots, perNote, extras: extras.map((e) => ({ pitch: e.pitch, on: e.on, beat: e.beat })) };
}
const ORDER: Record<SpotKind, number> = { hand: 0, wrong: 1, missing: 2, extra: 3, hit: 3, late: 4, early: 5 };

/** The chord symbol written over a beat (a chart drill: each bar's chords share it evenly), or null. */
export function chordAt(drill: Pick<Drill, 'chart' | 'meter'>, beat: number): string | null {
  const meter = drill.meter || 4;
  const cell = drill.chart?.[Math.floor(beat / meter + EPS)];
  if (!cell) return null;
  const syms = cell.split(/\s+/).filter(Boolean);
  if (!syms.length) return null;
  const k = Math.min(syms.length - 1, Math.floor(((beat % meter) / meter) * syms.length + EPS));
  let s = syms[k];
  if (s === '-') return null;
  // a slash ("Cm7 / F7 /") or a lone % (the bar repeated) = the chord before it, in this bar or the bars before
  if (s === '/' || s === '%') {
    const bar = Math.floor(beat / meter + EPS);
    const before = [...syms.slice(0, k)];
    for (let b = bar - 1; b >= 0; b--) before.unshift(...(drill.chart?.[b] ?? '').split(/\s+/).filter(Boolean));
    const prev = before.reverse().find((x) => x !== '/' && x !== '%');
    if (!prev || prev === '-') return null;
    s = prev;
  }
  return s.replace(/b/g, '♭').replace(/#/g, '♯').replace(/^([A-G])♭/, '$1♭');
}
const ROOTS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** The chord symbol's root pitch class (Bbm7 → 10), or null. */
function rootOf(sym: string): number | null {
  const m = /^([A-G])([♭♯b#]?)/.exec(sym);
  if (!m) return null;
  return pcOf(ROOTS[m[1]] + (m[2] === '♭' || m[2] === 'b' ? -1 : m[2] === '♯' || m[2] === '#' ? 1 : 0));
}
const DEGREE: Record<number, { en: string; he: string }> = {
  0: { en: 'the root', he: 'השורש' },
  1: { en: 'the ♭9', he: 'ה־♭9' },
  2: { en: 'the 9th', he: 'הנונה' },
  3: { en: 'the 3rd', he: 'הטרצה' },
  4: { en: 'the 3rd', he: 'הטרצה' },
  5: { en: 'the 4th', he: 'הקוורטה' },
  6: { en: 'the 5th', he: 'הקווינטה' },
  7: { en: 'the 5th', he: 'הקווינטה' },
  8: { en: 'the 5th', he: 'הקווינטה' },
  9: { en: 'the 6th', he: 'הסקסטה' },
  10: { en: 'the 7th', he: 'הספטימה' },
  11: { en: 'the 7th', he: 'הספטימה' },
};

/**
 * One line naming the first fault (in time; a whole hand first): "Bar 2, E♭: G♭ instead of G", "Bar 3: the 3rd
 * (D♭) is missing", "Bar 2, beat 3 came a beat late", "Left hand missing". Null when nothing is found (the caller keeps its
 * own line). No full stop (callers add "— again." / ". Slower.").
 */
export function spotLine(drill: Drill, spots: readonly Spot[], bpm: number): { en: string; he: string } | null {
  const s = spots[0];
  if (!s) return null;
  // the take's pair ratio (a dotted item played at another long:short): the ratio is the fault, not the bar it first showed in
  if (s.ratio && (s.kind === 'early' || s.kind === 'late')) return s.ratio;
  const meter = drill.meter || 4;
  const name = (m: number) => noteName(drill, m);
  const sym = chordAt(drill, s.beat);
  // where, in plain musical words (L-128, owner 2026-12-06: never "beat 1.99"): the bar and its chord (a chart), else the
  // bar and the whole beat the note falls in when it is not the bar's first (a note played a hair before a beat is that
  // beat). Each fragment is an en/he pair of its own, so the catalogs carry it ("Bar {0}, {1}") for the screen side.
  const { bar, beat: beatIn } = plainWhere(s.bar, s.beat, meter);
  const where = sym ? { en: `Bar ${bar}, ${sym}`, he: `תיבה ${bar}, ${sym}` } : beatIn > 1 ? { en: `Bar ${bar}, beat ${beatIn}`, he: `תיבה ${bar}, פעמה ${beatIn}` } : { en: `Bar ${bar}`, he: `תיבה ${bar}` };
  // L-127 / L-128 (owner 2026-12-06): one fault named, the rest stays on the staff — never a raw "(+7 more)"
  const timing = spots.filter((x) => x.kind === 'late' || x.kind === 'early');
  const cols = new Set(drill.notes.map((n) => Math.round(n.beat * 1e4))).size;
  const drift: 'late' | 'early' | null = timing.length >= Math.max(3, Math.ceil(cols * 0.5)) && timing.every((x) => x.kind === timing[0].kind) ? (timing[0].kind as 'late' | 'early') : null;
  // one fault named (L-127/Q47); a take off the click all through is that one fault, said once
  const tail = { en: '', he: '' };
  if (drift && s.kind !== 'hand') return timingLine(drift, timing, bpm, meter, tail, timing.length >= cols);
  if (s.kind === 'hand') return s.hand === 'L' ? { en: `Left hand missing${tail.en}`, he: `יד שמאל חסרה${tail.he}` } : { en: `Right hand missing${tail.en}`, he: `יד ימין חסרה${tail.he}` };
  // a voicing goal (SPEC-VOICING-ENGINE §8.1): the extra hit of a written rhythm; an extra note by its class
  const vl = s.kind === 'wrong' ? null : vxSpotLine(drill, s, bar, meter);
  if (vl) return vl;
  if (s.kind === 'wrong' && s.exp && s.played !== undefined) {
    const a = (s.exp.spell ?? name(s.exp.pitch));
    const b = name(s.played);
    // the same name an octave off: say the octave
    if (a === b)
      return s.played > s.exp.pitch
        ? { en: `${where.en}: ${a} an octave too high${tail.en}`, he: `${where.he}: ${a} אוקטבה גבוה מדי${tail.he}` }
        : { en: `${where.en}: ${a} an octave too low${tail.en}`, he: `${where.he}: ${a} אוקטבה נמוך מדי${tail.he}` };
    // a voicing goal: what the note played is, by the engine's class ("— G♭ is not in E♭", "— F clashes with the 3rd")
    const why = vxClassLine(drill, s);
    const more = why ? { en: ` — ${why.en}`, he: ` — ${why.he}` } : { en: '', he: '' };
    return { en: `${where.en}: ${b} instead of ${a}${more.en}${tail.en}`, he: `${where.he}: ${b} במקום ${a}${more.he}${tail.he}` };
  }
  if (s.kind === 'missing' && s.exp) {
    const a = (s.exp.spell ?? name(s.exp.pitch));
    const r = sym ? rootOf(sym) : null;
    if (r !== null) {
      const dg = DEGREE[pcOf(s.exp.pitch - r)];
      return { en: `Bar ${bar}: ${dg.en} (${a}) is missing${tail.en}`, he: `תיבה ${bar}: חסר ${dg.he} (${a})${tail.he}` };
    }
    return { en: `${where.en}: ${a} is missing${tail.en}`, he: `${where.he}: חסר ${a}${tail.he}` };
  }
  if (s.kind === 'extra' && s.played !== undefined) {
    const b = name(s.played);
    return { en: `${where.en}: an extra ${b}${tail.en}`, he: `${where.he}: ${b} מיותר${tail.he}` };
  }
  if ((s.kind === 'late' || s.kind === 'early') && s.dev !== undefined) {
    const beatMs = 60000 / Math.max(1, bpm);
    const big = Math.abs(s.dev) >= beatMs * 0.75;
    const who = where;
    // owner 2026-12-21 (33 of 33 notes right, "almost", no reason): how far, in ms (a whole beat off says so in words)
    const ms = Math.round(Math.abs(s.dev));
    if (s.kind === 'late') return big ? { en: `${who.en} came a beat late${tail.en}`, he: `${who.he}: פעמה שלמה מאוחר מדי${tail.he}` } : { en: `${who.en} came ${ms} ms late${tail.en}`, he: `${who.he}: מאוחר ב־${ms} מ״ש${tail.he}` };
    return big ? { en: `${who.en} came a beat early${tail.en}`, he: `${who.he}: פעמה שלמה מוקדם מדי${tail.he}` } : { en: `${who.en} came ${ms} ms early${tail.en}`, he: `${who.he}: מוקדם ב־${ms} מ״ש${tail.he}` };
  }
  return null;
}

/** A catalogue line as a spot line (no full stop: the callers add theirs). */
const spotOf = (p: LineParams): { en: string; he: string } => {
  const l = lineFor(p);
  const cut = (x: string) => x.replace(/\.(\s*)$/, '$1').trimEnd();
  return { en: cut(l.en), he: cut(l.he) };
};
/** The judged notes with this played note first (the engine's line and Why? name the first wrong note). */
const firstOf = (vx: SpotVx, pitch: number): JudgedNote[] => {
  const k = vx.notes.findIndex((n) => n.pitch === pitch && n.wrong);
  return k < 0 ? vx.notes.slice() : [vx.notes[k], ...vx.notes.filter((_, i) => i !== k)];
};

/**
 * The voicing engine's line for a spot (SPEC-VOICING-ENGINE §8.1), or null: an extra hit in a written rhythm ("Bar 2:
 * extra hit on beat 3. This rhythm has one"); a wrong or extra note by its class — colour the written voicing does not
 * have, an avoid note, a note foreign to the chord, a clash with another version of its degree or the written melody.
 */
function vxSpotLine(drill: Drill, s: Spot, bar: number, meter: number): { en: string; he: string } | null {
  if (s.kind === 'hit') return spotOf({ case: 'vx-extra-hit', beat: plainWhere(s.bar, s.beat, meter).beat, bar: plainWhere(s.bar, s.beat, meter).bar, has: s.has ?? 1 });
  const l = vxClassLine(drill, s);
  return l ? { en: `Bar ${bar}: ${l.en}`, he: `תיבה ${bar}: ${l.he}` } : null;
}
/** The engine's phrase for a wrong / extra note's class: colour not written, an avoid note, foreign, a clash. */
function vxClassLine(drill: Drill, s: Spot): { en: string; he: string } | null {
  if ((s.kind !== 'wrong' && s.kind !== 'extra') || !s.cls || !s.vx || s.played === undefined) return null;
  const name = (p: number) => noteName(drill, 60 + pcOf(p));
  if (s.cls === 'colour') return spotOf({ case: 'vx-colour', note: name(s.played), deg: degreeName(s.vx.chord, s.played) });
  const p = noteLine(firstOf(s.vx, s.played), s.vx.chord, s.vx.sym, { melody: s.vx.melody }, undefined, name);
  return p ? spotOf(p) : null;
}

/**
 * The Why? sheet's lines for the take's first voicing fault (SPEC-VOICING-ENGINE §8.2): the voicing played, by type and
 * degree ("Rootless B: 7–9–3–5"), the rule in one sentence, and the fix. Empty when the first fault is no voicing fault.
 */
export function spotWhy(drill: Drill, spots: readonly Spot[]): WhyLine[] {
  const s = spots.find((x) => x.vx && x.cls && x.played !== undefined);
  if (!s || !s.vx || s.played === undefined) return [];
  const name = (p: number) => noteName(drill, 60 + pcOf(p));
  const type = classifyVoicing(s.vx.pitches, s.vx.chord).type;
  const lines = whyOf(s.vx.pitches, firstOf(s.vx, s.played), s.vx.chord, s.vx.sym, { melody: s.vx.melody }, type, name);
  // a written item (exact): the fix is the written note (played instead of it), or leaving the extra note out
  if (s.cls === 'colour') return lines;
  const fix = s.kind === 'wrong' && s.exp ? { en: `Play ${(s.exp.spell ?? name(s.exp.pitch))}, as written.`, he: isoLatin(`נגנו ${(s.exp.spell ?? name(s.exp.pitch))}, כפי שכתוב.`) } : { en: `Leave ${name(s.played)} out.`, he: isoLatin(`בלי ${name(s.played)}.`) };
  return [...lines.slice(0, 2), fix];
}

/**
 * A take off the click all through, said once (owner 2026-12-06): steady ("Every note came late, about 120 ms"; a whole
 * beat: "You started a beat late"), or drifting — falling behind ("You fell behind the click by bar 4") or
 * running ahead of it.
 */
function timingLine(kind: 'late' | 'early', timing: readonly Spot[], bpm: number, meter: number, tail: { en: string; he: string }, every: boolean): { en: string; he: string } {
  const ord = [...timing].sort((a, b) => a.beat - b.beat);
  const abs = (xs: readonly Spot[]) => xs.map((x) => Math.abs(x.dev ?? 0)).sort((a, b) => a - b);
  const med = (xs: readonly Spot[]) => {
    const v = abs(xs);
    return v.length ? v[Math.floor(v.length / 2)] : 0;
  };
  const r10 = (v: number) => Math.round(v / 10) * 10;
  const third = Math.max(1, Math.floor(ord.length / 3));
  const head = med(ord.slice(0, third));
  const end = med(ord.slice(-third));
  const lastBar = Math.floor(ord[ord.length - 1].beat / meter + EPS) + 1;
  // drifting: the last third at least 1.8× (and 120 ms) further off than the first
  if (ord.length >= 4 && end >= head * 1.8 && end - head >= 120) {
    return kind === 'late'
      ? { en: `You fell behind the click by bar ${lastBar}${tail.en}`, he: `נשארתם מאחורי הקליק עד תיבה ${lastBar}${tail.he}` }
      : { en: `You ran ahead of the click by bar ${lastBar}${tail.en}`, he: `רצתם לפני הקליק עד תיבה ${lastBar}${tail.he}` };
  }
  const ms = r10(med(ord));
  const beatMs = 60000 / Math.max(1, bpm);
  if (ms >= beatMs * 0.75 && ms <= beatMs * 1.25)
    return kind === 'late' ? { en: `You started a beat late, then kept the tempo${tail.en}`, he: `התחלתם פעמה מאוחר, ואז שמרתם על הקצב${tail.he}` } : { en: `You started a beat early, then kept the tempo${tail.en}`, he: `התחלתם פעמה מוקדם, ואז שמרתם על הקצב${tail.he}` };
  // ("every note" only when it is so)
  const [en, he] = every ? ['Every note', 'כל התווים'] : ['Most notes', 'רוב התווים'];
  return kind === 'late' ? { en: `${en} came late (about ${ms} ms)${tail.en}`, he: `${he} באו מאוחר (בערך ${ms} מ״ש)${tail.he}` } : { en: `${en} came early (about ${ms} ms)${tail.en}`, he: `${he} באו מוקדם (בערך ${ms} מ״ש)${tail.he}` };
}

/** A spot's bar and whole beat (1-based) in plain words: the beat a note falls in, a note a hair (≤ a fifth of a beat)
 *  before a beat counted as that beat — the bar's last beat rolls over to the next bar's first. */
export function plainWhere(bar: number, beat: number, meter: number): { bar: number; beat: number } {
  const b = Math.floor((((beat % meter) + meter) % meter) + 1 + 0.2);
  return b > meter ? { bar: bar + 1, beat: 1 } : { bar, beat: b };
}

/** The result view's copy of a take: its marks from the spots (the grade itself untouched). */
export function shownResult<M extends TakeMetrics>(m: M, ts: TakeSpots): M {
  if (!ts.perNote.length) return m;
  return { ...m, perNote: ts.perNote, extras: ts.extras };
}
