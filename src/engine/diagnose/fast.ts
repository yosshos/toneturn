// SPEC-DIAGNOSTIC-FEEDBACK §5.5 (Phase 1b′): the exact-match fast path. When a take fails the intended drill but its
// notes re-grade clean — exactly and uniquely — against one catalogue sibling, nothing about the notes is inferred:
// grading against a known drill is deterministic. The take then gets the line at once (no shadow, labels or Line-stage
// gate), a minimal void for void-class cases, and side credit to the sibling under R6. Pure.
//
// One register comparison throughout (round 15 minor 2): (beat, pitch) MULTISETS, hand labels ignored as analyzeTake
// ignores them, every drill compared in the re-grade's units — `subDrill(x, per)`. F8, F8′'s exception, F8⁗ / the
// previous-item register test and the identical-content check all use `msetOf` below.
//
// H2 condition (§5.5 "Why a minimal void is safe before H2 step 1"): there is no due-check offering, skip log, `ev.cold`
// or `lastSound` in the app yet, only `interimCold`, so a minimal void cannot dodge a cold check. H2 step 1 must ship with
// §5.4's amendment items 1–7, covering BOTH the intended cell's and `toCell`'s pending due checks (§5.4(d), items 2–3).
// The fallback: if H2 step 1 lands without them and EITHER cell has a pending due check, the fast-path take is graded +
// line, with no credit and no `toCell` sounding, until 1c (`pendingDue` below).

import { analyzeTake } from '../drills/analyze';
import { generate } from '../drills/generate';
import { subDrill } from '../drills/stages';
import type { Drill, DrillCalibration, DrillSpec, PlayedNote, TakeMetrics } from '../drills/types';
import { cellKeyOfId } from '../fingering/cell';
import { detectable, type CaseId, type DiagClass } from './cases';
import { creditBpm, creditCheck, type CreditWhy } from './credit';
import { d4Class, g9Class, GATE, type D4In } from './gate';
import type { LineParams } from './lines';
import { align, axisDiff, candidates as realCandidates, clusterCost, eOf, expClusters, micCost, noteMatcherScope, oneVoiceOnly, playedClusters, type Cand, type CandCtx } from './notes';

/** F3: the pinned correctness gate — only candidates with D(c) ≤ 0.15 are re-graded. Not a cost knob; never raised. */
export const F3_PIN = 0.15;
/** F6b: the matcher's indistinguishable skip (notes.ts). */
export const F6B_E = 0.05;
/** F7: the mic fast path's flag. It was to stay OFF until the YIN-stream probe (tests/diagMicProbe.test.ts, the round
 *  12–14 probe on simulated YIN takes of every F7 case) showed zero false fires. The build's full sweep (2026-11-29):
 *  15,984 takes, 2,276 fires, 0 false. The spec's only gate for the mic path is that probe (§5.5 "a mic probe in the
 *  build phase", §11 1b′), so it is ON since 0.179; the quick sweep in the suite fails if a false fire appears while on.
 *  (The matcher path is a different matter: its lines wait for the §9 Line stage, see LINE_LIVE in cases.ts.) */
export const MIC_FAST_LIVE: boolean = true;
// History: the coordinator review (b5697eb3) shipped it OFF in shadow until real sessions; the 0.179 spec-gap pass
// turned it on per the spec. Setting this back to false returns every mic fire to shadow (`fastOutcome` in ui/diagFast.ts).

const SHIFTS = [-24, -12, 12, 24];
type BP = { beat: number; pitch: number };
/** The one register comparison: a (beat, pitch) multiset, hand labels ignored. */
export const msetOf = (notes: readonly BP[], shift = 0): string =>
  notes
    .map((n) => `${Math.round(n.beat * 1e4)}:${n.pitch + shift}`)
    .sort()
    .join(',');
const part = (d: Drill, h: 'R' | 'L' | null, s = 0): BP[] => d.notes.filter((n) => h === null || n.hand === h).map((n) => ({ beat: n.beat, pitch: n.pitch + s }));

/** F8: the sibling equals an octave transposition of a part of the intended drill (either hand, both, or one hand shifted
 *  with the other unchanged), ±12 / ±24 — both in `subDrill(·, per)` units. */
export function registerOnly(Id: Drill, S: Drill): boolean {
  const s = msetOf(S.notes);
  const hasL = Id.notes.some((n) => n.hand === 'L');
  const hasR = Id.notes.some((n) => n.hand === 'R');
  for (const x of SHIFTS) {
    if (hasR && s === msetOf(part(Id, 'R', x))) return true;
    if (hasL && s === msetOf(part(Id, 'L', x))) return true;
    if (s === msetOf(part(Id, null, x))) return true;
    if (hasR && hasL) {
      if (s === msetOf([...part(Id, 'R', x), ...part(Id, 'L', 0)])) return true;
      if (s === msetOf([...part(Id, 'R', 0), ...part(Id, 'L', x)])) return true;
    }
  }
  return false;
}

/** The previous-item register test (F8⁗ and the credit list): P single-hand with hands other than the sibling's, and the
 *  sibling's multiset equals subDrill(P, per)'s shifted ±12 / ±24. */
export function prevRegister(P: DrillSpec | null | undefined, per: number, sib: DrillSpec, sd: Drill): boolean {
  if (!P || P.hands === 'RL' || P.hands === sib.hands) return false;
  let Pd: Drill;
  try {
    Pd = subDrill(generate(P), per);
  } catch {
    return false;
  }
  const s = msetOf(sd.notes);
  return SHIFTS.some((x) => s === msetOf(Pd.notes, x));
}

/** The identical-content check (round 14 minor 4): another hand setting of the credit target with an equal multiset and
 *  an ItemState makes the target ambiguous. */
export function ambiguousTarget(t: DrillSpec, per: number, hasState: (id: string) => boolean): boolean {
  let m: string;
  try {
    m = msetOf(subDrill(generate(t), per).notes);
  } catch {
    return false;
  }
  for (const h of ['R', 'L', 'RL'] as const) {
    if (h === t.hands) continue;
    try {
      const o = generate({ ...t, hands: h });
      if (msetOf(subDrill(o, per).notes) === m && hasState(o.itemId)) return true;
    } catch {
      /* the generator has no such setting */
    }
  }
  return false;
}

/** F2 (minor 2): `done()` gets no pedal / soft-pedal / RMS frames, so any sibling whose goal needs them is skipped. */
export function needsOpts(d: Drill): boolean {
  return !!d.goal.pedal || !!d.goal.dynamics || d.notes.some((n) => n.uc) || !!d.goal.marks;
}

export interface FastIn {
  /** The intended item as generated. */
  drill: Drill;
  /** The take's metrics against the intended item (its verdict, `octaveShift`). */
  m: Pick<TakeMetrics, 'verdict' | 'octaveShift'>;
  played: readonly PlayedNote[];
  /** R6(a): the run-time note value (`ksPlay.per`, else notesPerBeat of the take drill) and the click's tempo. */
  per: number;
  clickBpm: number;
  cal?: DrillCalibration;
  src: 'midi' | 'mic';
  /** F10: a timed take with a beat (never the free / quarters stage, a rubato-only item or an untimed drill). */
  timed: boolean;
  /** The site: drill runs (`done()`) or the level-test strand (graded + line only, no credit). */
  site: 'drill' | 'level';
  prevSpec?: DrillSpec | null;
  rotationKey?: number | null;
  /** F9: D4's inputs (the family is added here). */
  d4?: Omit<D4In, 'family'>;
  /** F7: the mic's heard share, a score-informed mic take (chord drills), and the mic flag. */
  heard?: number | null;
  scoreInformed?: boolean;
  micLive?: boolean;
  /** Has the item an ItemState (the credit target, the identical-content twin). */
  hasState?: (itemId: string) => boolean;
  /** R6(b): the take was played after "Slower" (judged in the intended item's units by the caller). */
  slower?: boolean;
  /** R6(i): no credit here (a checkpoint, a probe, a challenge, the closing review). */
  creditBlocked?: boolean;
  /** R7: the item's voids are spent for today — a void-class case is graded + line. */
  voidsSpent?: boolean;
  /** §5.5 the H2 fallback: a pending due check on the intended cell or `toCell` without §5.4 items 1–7. Never true today. */
  pendingDue?: (cell: string) => boolean;
  /** The per-sibling credit cap (fgDay.sideCredits). */
  creditCapLeft?: (itemId: string) => boolean;
  /** Tests only: an injected candidate set (rows c / k), and F3 lifted (row k's companion). */
  candidatesOf?: (I: DrillSpec, Id: Drill, ctx: CandCtx) => Cand[];
  f3?: number;
  /** Reuse the matcher's D(c) by content hash (matchNotes exposes it). */
  dOf?: ReadonlyMap<string, number>;
  /** §3.5: the clock and the deadline (ms) past which the fast path stops ('timeout': the matcher path). */
  now?: () => number;
  deadline?: number;
}

export interface FastFire {
  case: CaseId;
  cls: DiagClass;
  /** The sibling's item id and cell. */
  to: string;
  toCell: string;
  line: LineParams;
  sibSpec: DrillSpec;
  sibDrill: Drill;
  dI: number;
  dC: number;
  e: number;
  /** R6: the credit to write (the sibling's own units), or why not. */
  credit: { itemId: string; bpm: number } | null;
  creditWhy: CreditWhy;
  /** R7: a void-class case graded because the day's voids are spent. */
  capped?: boolean;
  /** §5.5 the H2 fallback applied: graded + line, no credit, and NO `toCell` sounding (the caller checks it). */
  pending?: boolean;
}
export interface FastOut {
  fire?: FastFire;
  /** Where it stopped (F1 … F10, or 'fire'). */
  stop: string;
  nClean?: number;
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** §5.5: the fast path of one take. Never throws (a failure is "no fast path"). */
export function fastPath(x: FastIn): FastOut {
  try {
    return run(x);
  } catch {
    return { stop: 'error' };
  }
}

function run(x: FastIn): FastOut {
  const I = x.drill.spec;
  const Id = x.drill;
  // F1 it fails the intended drill
  if (x.m.verdict !== 'not' || !x.played.length) return { stop: 'F1' };
  // F10 timed takes, the note-matcher scope
  if (!x.timed || Id.untimed || Id.rubatoOnly) return { stop: 'F10' };
  if (!noteMatcherScope(I)) return { stop: 'scope' };
  // F8‴ keyboard shift: the "keyboard may be shifted" message wins
  if (x.m.octaveShift !== undefined) return { stop: 'F8‴' };
  // F7 mic: behind the flag; never score-informed; heard share ≥ 60 %
  const mic = x.src === 'mic';
  if (mic) {
    if (!(x.micLive ?? MIC_FAST_LIVE)) return { stop: 'F7-flag' };
    // chord drills on the mic are score-informed (DrillTake: any note with a chordId → scoreInformedNotes of the intended item)
    if (x.scoreInformed || Id.goal.chordSets?.length || Id.notes.some((n) => n.chordId !== undefined)) return { stop: 'F7-score' };
    if ((x.heard ?? 0) < GATE.G7_HEARD) return { stop: 'F7-heard' };
  }
  const per = x.per;
  const P = playedClusters(x.played).cl;
  const E = expClusters(Id);
  const cost = mic ? micCost : clusterCost;
  const cands = (x.candidatesOf ?? realCandidates)(I, Id, { prevSpec: x.prevSpec, rotationKey: x.rotationKey, playedPcs: x.played.map((p) => p.pitch) });
  const f3 = x.f3 ?? F3_PIN;
  const late = () => !!x.now && x.deadline !== undefined && x.now() > x.deadline;
  const clean: { c: Cand; sd: Drill; e: number; D: number; m: TakeMetrics }[] = [];
  for (const c of cands) {
    if (late()) return { stop: 'timeout' };
    // F6a: real siblings only (the pre-cap rules are never candidates)
    if (!c.drill || !c.spec || c.pre) continue;
    // e between the two generated drills: cached by content hash (notes.ts eOf)
    const e = eOf(Id, E, c.hash, c.clusters);
    // F6b
    if (e < F6B_E) continue;
    // D(c): the matcher's (by content hash) when it ran, else aligned here; coverage only for the winner (below)
    const D = x.dOf?.get(c.hash) ?? align(c.clusters, P, cost).D;
    // F3, pinned
    if (D > f3) continue;
    // F2 (minor 2): no opts plumbed — skip siblings whose goals need them
    if (needsOpts(c.drill)) continue;
    const sd = subDrill(c.drill, per);
    const m = analyzeTake(sd, x.clickBpm, [...x.played], x.cal, mic ? { mic: true } : {});
    if (m.verdict === 'clean') clean.push({ c, sd, e, D, m });
  }
  // F2 exactly one; F6c two or more: the matcher path
  if (clean.length !== 1) return { stop: clean.length ? 'F2-multi' : 'F2-none', nClean: clean.length };
  if (late()) return { stop: 'timeout' };
  const { c, sd, e, D, m } = clean[0];
  const cov = align(c.clusters, P, cost).coverage;
  const spec = c.spec!;
  // F4 exactness, from the re-grade itself. It leans on analyzeTake: a `clean` verdict needs every expected note matched
  // and `wrong === 0` (analyze.ts accClean, ~l.1158: `accuracy >= 1 - EPS && wrong === 0`), so extras inside the window
  // already block it; the checks below make the "one played note per expected note, exact pitch" reading explicit, and
  // must be revisited if that rule ever loosens (the Harris / k-bebop branch, chord sets, grace absorption).
  const use = new Map<PlayedNote, { pitch: number; beat: number }[]>();
  for (const r of m.perNote) {
    if (!r.played) continue;
    if (r.played.pitch !== r.exp.pitch) return { stop: 'F4' };
    const u = use.get(r.played) ?? [];
    u.push({ pitch: r.exp.pitch, beat: r.exp.beat });
    use.set(r.played, u);
  }
  // a played note used for two expected notes only as a unison twin (the contrary start)
  for (const [, u] of use) if (u.length > 1 && !u.every((y) => y.pitch === u[0].pitch && Math.abs(y.beat - u[0].beat) < 1e-6)) return { stop: 'F4' };
  const ms = 60000 / x.clickBpm;
  const byOn = new Map<PlayedNote, true>();
  for (const k of use.keys()) byOn.set(k, true);
  for (const p of x.played) if (p.on >= -ms && p.on <= (sd.beats + 1) * ms && !byOn.has(p)) return { stop: 'F4' };
  // F5 the take ends: nothing after the sibling's last expected onset + ½ beat
  const lastOn = Math.max(...sd.notes.map((n) => n.beat)) + 0.5;
  if (x.played.some((p) => p.on > lastOn * ms)) return { stop: 'F5' };
  // F8 register is not hand
  if (registerOnly(subDrill(Id, per), sd)) return { stop: 'F8' };
  const ax = axisDiff(I, spec);
  // F8′ a hand change on a single-hand sibling (the exception: an RL intended item, F8 already failed)
  if (spec.hands !== 'RL' && ax.includes('hands') && I.hands !== 'RL') return { stop: 'F8′' };
  // F7: a detectable, live case on the mic
  const ht = I.hands === 'RL';
  if (mic) {
    const det = detectable(c.case, 'mic', ht);
    if (!det.ok || det.shadowOnly) return { stop: 'F7-case' };
  }
  // the class: §4 (with the V* conditions), then D4, then G9
  let cls: DiagClass;
  if (c.base === 'cond') {
    if (c.case === 'hands-missing') cls = c.prev || (!mic && oneVoiceOnly(x.played)) ? 'void' : 'graded';
    else if (c.case === 'octaves-fewer') cls = c.prev || cov >= 0.9 ? 'void' : 'graded';
    else if (c.case === 'key') {
      const k = ((spec.key % 12) + 12) % 12;
      const pk = x.prevSpec ? ((x.prevSpec.key % 12) + 12) % 12 : -2;
      const rot = x.rotationKey !== null && x.rotationKey !== undefined ? ((x.rotationKey % 12) + 12) % 12 : -2;
      cls = c.prev || k === pk || k === rot ? 'void' : 'graded';
    } else if (c.case === 'relative') cls = c.prev ? 'void' : 'graded';
    else cls = 'graded';
  } else cls = c.base;
  cls = d4Class(c.case, g9Class(cls, e), { family: I.family, ...(x.d4 ?? {}) });
  // F8″ one axis for a void
  if (ax.length !== 1 && cls === 'void') return { stop: 'F8″' };
  // F8⁗ hand lines under a previous-item register shift
  const prevReg = prevRegister(x.prevSpec, per, spec, sd);
  if (prevReg && c.case.startsWith('hands-')) return { stop: 'F8⁗' };
  const to = c.drill!.itemId;
  const toCell = cellKeyOfId(to);
  // the level test: graded + line only (R9's void re-offer lands with 1c); R7: past the day's voids, graded + line
  let capped = false;
  if (x.site === 'level') cls = 'graded';
  else if (cls === 'void' && x.voidsSpent) (cls = 'graded'), (capped = true);
  // the H2 fallback (never true before H2 step 1)
  const pending = !!x.pendingDue && (x.pendingDue(cellKeyOfId(Id.itemId)) || x.pendingDue(toCell));
  if (pending) cls = 'graded';
  const hasState = x.hasState ?? (() => false);
  const why = creditCheck({
    cls,
    regrade: m.verdict,
    slower: !!x.slower,
    blocked: x.site === 'level' || !!x.creditBlocked || pending,
    hasState: hasState(to),
    ambiguous: hasState(to) && ambiguousTarget(spec, per, hasState),
    prevRegister: prevReg,
    micOk: true,
    capLeft: x.creditCapLeft ? x.creditCapLeft(to) : true,
  });
  const credit = why === 'ok' ? { itemId: to, bpm: creditBpm(x.clickBpm, per, c.drill!) } : null;
  const dI = align(E, P, cost).D;
  return { stop: 'fire', fire: { case: c.case, cls, to, toCell, line: c.line, sibSpec: spec, sibDrill: c.drill!, dI: r3(dI), dC: r3(D), e: r3(e), credit, creditWhy: why, ...(capped ? { capped } : {}), ...(pending ? { pending } : {}) } };
}
