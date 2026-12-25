// Technique drills: one take → metrics + verdict (spec AI §6, research §5.2). Pure.
// Thresholds are the research's starting numbers (⚙, not yet calibrated with the owner's playing).

import { heardSet, judgeSet, setPcs, vchord } from '../voicing';
import { tempoMark } from './isoLatin';
import { absorbGraces, type GraceAbsorb } from './grace';
import type { Drill, DrillCalibration, DynamicsGoal, ExpNote, Hand, NoteResult, PlayedNote, TakeMetrics, Verdict } from './types';
import { vlDistance } from '../voicing/build';
import { drillInst, tierOfNps, tierTiming } from './tierBounds';
import { hasTimeline, timeMapOf, timelineMs } from './timeline';
import { analyzeVoiceLeadTake } from './voiceLeadAnalyze';
import { analyzeHeldChoiceTake } from './ctFreeAnalyze';
import { analyzeRbrTake } from './rbrDrills';
import { analyzeFreeCompTake } from './freeCompAnalyze';
import { analyzePhraseTake } from './phraseGrade';
import { RULE_CARDS, TARGET_CARDS, cardKept, cardNeed, changeLandings, checkCard, lickHits, targetPcs, type CNote } from '../ruleCards';
import { phraseOrg, playRestCheck, PHRASE_BAND_NAME, type PhraseOrgReport } from '../phraseOrg';
import { touchLine } from '../tempo/touchLine';
import { analyzeTouch, dottedTarget, measureDotted, measureSwing, pianoTouch, RATIO_SD, RATIO_TOL, retimeDotted, swingBand } from './touch';
import { gradeAxes, lineAim } from './axisGrade';
import { micTouchGoal, type EnvFrame } from './micTouch';
import type { PedalEvent } from './pedal';
import { ownOffset, steadyOffset } from '../latency';
import { MT, longShort, steadyShare } from '../../i18n/measureText';
import { ALMOST_SEV, errorsAllowed, notesClean, verdictOf } from '../verdict/bar';
import { driftOf, errorNotes, FAR_SDS, onsetSpread, takeErrors } from '../verdict/take';
import { errorsSay, spreadSay } from '../verdict/say';
import type { TakeErrors } from '../verdict/count';
import { straightEighths, SWUNG_FROM } from './straightFeel';
import { TOP_ADVICE, topLeads, topVoiceIsAdvice } from '../verdict/topVoice';
import { levelLimits, sdLimOf, spreadRoom, type LevelLimits } from '../verdict/levelLimits';
import { measureSwitches, switchWait, switchWhy, WAIT_LINE } from './switchMeasure';
import { keyFault, modeFault, modesNamed } from '../verdict/keyNotes';
import { octaveLine, octaveOff, octaveOnlyLine, wholeOctave } from '../diagnose/octave';
import { spellIn } from '../aids';
import type { PitchClass } from '../pitch';
import { neckOf, specOnNeck } from '../registry/owner';
import type { InstrumentProfile } from '../registry';
import { twoHandsOn } from '../registry';
import { lickBeats, lickById } from '../licks';
import { capturedNotes, insidePcs, measureStage, poolKindOf, restMarked, stageFactors, stageLine, type LineRef, type StageGoal } from '../improv/stageMeasure';
import { lhAccomp } from '../improv/lhAccomp';
import { ownComp } from '../improv/ownComp';
import { servesLeftHand } from './handsServed';
import { stageSay } from '../improv/stageSay';
import { lhRungCredit, PIANO_LH } from '../improv/lhRung';
import { placeRaws, tfBaseline, tfMean } from './placement';
import { countNoun } from '../plural';
import { independenceOf, roleTakeOf, type Independence, type LhOnset, type RhOnset } from './independence';
import { lhPartVerdicts } from './lhParts';

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
/** Borrowing feedback: the voices of a 4-note chord, top to bottom. */
const VOICE_EN = ['Soprano', 'Alto', 'Tenor', 'Bass'];
const VOICE_HE = ['הסופרן', 'האלט', 'הטנור', 'הבס'];
const EPS = 1e-6;

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}
function sd(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
}
export function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = xs.slice().sort((a, b) => a - b);
  const h = Math.floor(s.length / 2);
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}
const r1 = (x: number): number => Math.round(x * 10) / 10;

// ───────────────────────────── tempo bands ─────────────────────────────

/** Median written inter-onset interval (beats) of the busiest hand. */
export function notesPerBeat(drill: Drill): number {
  // Drills freeze, part 2 (2026-12-05): read for every drill of a level each time its target tempo is asked (a level's
  // stars ask it three times per item) — 0.8 s of the start-up task on an owner-sized history. Kept per notes array (a
  // drill's notes are built once and never edited after; the length guards an array still being filled).
  const kept = NPB_KEPT.get(drill.notes);
  if (kept && kept.n === drill.notes.length) return kept.v;
  const v = notesPerBeatOf(drill);
  NPB_KEPT.set(drill.notes, { n: drill.notes.length, v });
  return v;
}
const NPB_KEPT = new WeakMap<readonly Drill['notes'][number][], { n: number; v: number }>();
function notesPerBeatOf(drill: Drill): number {
  const by: Record<Hand, number[]> = { R: [], L: [] };
  for (const n of drill.notes) by[n.hand].push(n.beat);
  const hand = by.R.length >= by.L.length ? by.R : by.L;
  const onsets = [...new Set(hand.map((b) => Math.round(b * 1e4) / 1e4))].sort((a, b) => a - b);
  const iois = onsets.slice(1).map((b, i) => b - onsets[i]);
  const m = median(iois);
  return m > 0 ? 1 / m : 1;
}
/** Notes per second of a drill at a tempo. */
export function npsOf(drill: Drill, bpm: number): number {
  return (bpm / 60) * notesPerBeat(drill);
}
// ── ONE verdict and ONE error count (docs/SPEC-TAKE-VERDICT.md, owner 2026-12-23): engine/verdict/ ────────
export { ALMOST_SEV, PASS_ALMOST_MARGIN, passesScore, starsOfShare, verdictAgainstPass, verdictOf, verdictOfScore, verdictOfStars, VERDICT_PROFILES, type VerdictIn, type VerdictProfile, type VerdictProfileName } from '../verdict/bar';

/** §3.11 a stop over one beat: a played note that comes more than one beat later than its written place after the
 *  previous played note (the gap beyond the written distance). Pure. */
export function sightStops(m: Pick<TakeMetrics, 'perNote' | 'bpm'>): number {
  const beatMs = m.bpm > 0 ? 60_000 / m.bpm : Infinity;
  const xs = m.perNote.filter((r) => r.played).sort((a, b) => a.exp.beat - b.exp.beat);
  let stops = 0;
  for (let i = 1; i < xs.length; i++) {
    const written = (xs[i].exp.beat - xs[i - 1].exp.beat) * beatMs;
    const gap = xs[i].played!.on - xs[i - 1].played!.on;
    if (written > 0 && gap - written > beatMs) stops++;
  }
  return stops;
}

/** §3.11 the verdict of a take read at sight (profile `sight`): any stop over a beat → not; the pulse judged against the
 *  loose tolerance (the onset SD within ALMOST_SEV × its limit); then >= 85 % of the notes clean, >= 70 % almost.
 *  Restarts are not measured yet (a restart reads as a stop). Pure. */
export function sightVerdict(m: Pick<TakeMetrics, 'perNote' | 'bpm' | 'accuracy' | 'timingSD' | 'sdLim' | 'sdRoom' | 'marksSev'>): Verdict {
  const loose = m.timingSD !== null && sdLimOf(m) ? m.timingSD / (sdLimOf(m)! * ALMOST_SEV) : 0;
  // SPEC-LEVELS-BY-COMBINATION R5: from the reading level that grades them, a missed written mark keeps the take from clean
  // (FRESH_PASS unchanged: R5 changes what counts as clean)
  return verdictOf({ right: m.accuracy, worst: Math.max(loose, m.marksSev ?? 0), stopped: sightStops(m) > 0, profile: 'sight' });
}

/** Tempo band T1–T7 (spec §4): 2.7 / 3.5 / 4.5 / 5.5 / 6.5 / 8 notes/s borders. */
export function tempoBand(nps: number): number {
  const borders = [2.7, 3.5, 4.5, 5.5, 6.5, 8];
  let b = 1;
  for (const x of borders) if (nps >= x) b++;
  return b;
}
export function bandOfBpm(drill: Drill, bpm: number): number {
  return tempoBand(npsOf(drill, bpm));
}

/** Level thresholds per band group (spec §6): T1–T2 / T3–T4 / T5+. */
export function thresholds(band: number): {
  cv: number;
  sd: number;
  hands: number;
  vsd: number;
} {
  if (band <= 2) return { cv: 0.05, sd: 30, hands: 30, vsd: 12 };
  if (band <= 4) return { cv: 0.04, sd: 25, hands: 25, vsd: 10 };
  return { cv: 0.03, sd: 20, hands: 20, vsd: 8 };
}

// ───────────────────────────── velocity bands ─────────────────────────────

type Level = 'pp' | 'p' | 'mf' | 'f' | 'ff';
/** Uncalibrated defaults around the notation-software velocities (pp 33 … ff 112). */
const DEFAULT_BANDS: Record<Level, [number, number]> = {
  pp: [18, 46],
  p: [34, 64],
  mf: [64, 96],
  f: [84, 112],
  ff: [100, 127],
};
/** Calibrated bands as shares of the player's [velMin, velMax] (research §5.3, widened ±5 %). */
const PCT_BANDS: Record<Level, [number, number]> = {
  pp: [0.03, 0.25],
  p: [0.15, 0.4],
  mf: [0.45, 0.7],
  f: [0.6, 0.85],
  ff: [0.75, 0.97],
};

export function velocityBand(level: Level, cal?: DrillCalibration): [number, number] {
  if (!cal || !(cal.velMax > cal.velMin)) return DEFAULT_BANDS[level];
  const [a, b] = PCT_BANDS[level];
  const span = cal.velMax - cal.velMin;
  return [Math.round(cal.velMin + a * span), Math.round(cal.velMin + b * span)];
}
const levelOf = (d?: DynamicsGoal): Level | null => (d && d.startsWith('even-') ? (d.slice(5) as Level) : null);

// ───────────────────────────── timing ─────────────────────────────

/** Expected onset of a beat in ms (swung 8ths land at 2/3 of the beat). */
export function expTimeMs(drill: Drill, beat: number, bpm: number): number {
  // The prog timeline (meters per bar, a tempo map): the beat's place on the drill's own time map.
  if (hasTimeline(drill)) return timelineMs(drill, beat, bpm);
  const beatMs = 60000 / bpm;
  if (drill.spec.swing) {
    const f = beat - Math.floor(beat);
    if (Math.abs(f - 0.5) < EPS) return (Math.floor(beat) + 2 / 3) * beatMs;
  }
  return beat * beatMs;
}

/**
 * The drill beat at a time in ms (the inverse of expTimeMs, for drawing a played-only note where it was played): a
 * binary search on the drill's own time map (a timeline), plain division otherwise.
 */
export function beatAtMs(drill: Drill, ms: number, bpm: number): number {
  const beatMs = 60000 / bpm;
  if (!hasTimeline(drill)) return ms / beatMs;
  let lo = -2;
  let hi = drill.beats + 2;
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (expTimeMs(drill, mid, bpm) < ms) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// ───────────────────────────── alignment ─────────────────────────────

interface Align {
  /** Played index per expected note. */
  match: (number | null)[];
  /** Was the right key played for it (a chord set: its pitch class, any octave)? */
  ok: boolean[];
  /** Played notes inside the take window. */
  valid: number[];
  /** The free keys: played notes no written note took (not in the free bars), a chord's wrong keys included. */
  extra: number[];
}

function align(drill: Drill, bpm: number, played: PlayedNote[]): Align {
  const exp = drill.notes;
  const beatMs = 60000 / bpm;
  const T = exp.map((n) => expTimeMs(drill, n.beat, bpm));
  const valid = played.map((_, j) => j).filter((j) => played[j].on >= -beatMs && played[j].on <= (hasTimeline(drill) ? expTimeMs(drill, drill.beats + 1, bpm) : (drill.beats + 1) * beatMs));
  const match: (number | null)[] = exp.map(() => null);
  const ok: boolean[] = exp.map(() => false);
  const used = new Set<number>();
  const setWrong: number[] = [];

  // 0) PIANO_JAZZ landings in free bars (trading fours): any of the chord's tones, any octave, within a quarter beat —
  // the nearest such note in time; a note there of another pitch class is matched but wrong.
  exp.forEach((e, i) => {
    if (!e.land) return;
    const near = valid.filter((j) => !used.has(j) && Math.abs(played[j].on - T[i]) <= beatMs / 4).sort((a, b) => Math.abs(played[a].on - T[i]) - Math.abs(played[b].on - T[i]));
    const good = near.filter((j) => e.land!.includes(mod12(played[j].pitch)));
    const j = good[0] ?? near[0];
    if (j === undefined) return;
    used.add(j);
    match[i] = j;
    ok[i] = good.length > 0;
  });

  // 1) Chord-set mode (voicings, cadences): any voicing of the allowed pitch classes.
  const sets = new Map((drill.goal.chordSets ?? []).map((c) => [c.chordId, c]));
  const groups = new Map<number, number[]>();
  exp.forEach((n, i) => {
    if (n.chordId !== undefined && sets.has(n.chordId)) {
      const g = groups.get(n.chordId) ?? [];
      g.push(i);
      groups.set(n.chordId, g);
    }
  });
  // (a note whose chord id has no set is graded note by note, so it is on its own too: a chord window never takes it)
  const lone = exp.map((e, i) => ((e.chordId === undefined || !sets.has(e.chordId)) && !e.land ? i : -1)).filter((i) => i >= 0);
  const chordList = [...groups.entries()].map(([id, idx]) => ({ id, idx, t: T[idx[0]] })).sort((a, b) => a.t - b.t);
  chordList.forEach((c, ci) => {
    const prevT = ci > 0 ? chordList[ci - 1].t : -Infinity;
    const nextT = ci < chordList.length - 1 ? chordList[ci + 1].t : Infinity;
    const w = Math.min(beatMs / 2, (c.t - prevT) / 2, (nextT - c.t) / 2);
    // A note the written line has on its own beside the chord (a melody note half a beat after it, no chord on it) is that
    // note's when it is nearer to it in time and the same pitch: the chord's window never takes it (it would read as missing).
    const own = (j: number) => lone.some((i) => exp[i].pitch === played[j].pitch && Math.abs(played[j].on - T[i]) < Math.abs(played[j].on - c.t) - EPS);
    const members = valid.filter((j) => !used.has(j) && Math.abs(played[j].on - c.t) <= w && !own(j));
    // the set as the chord was answered (another version of a written tension counts as it), and its demand with its written
    // melody (the engine's setPcs: the melody notes are played, so required)
    const set = heardSet(sets.get(c.id)!, members.map((j) => played[j].pitch));
    const required = new Set(setPcs(set).required);
    const pcs = new Set<number>();
    // the voicing engine's chord-set judge (SPEC-VOICING-ENGINE §7.2): a pc outside the set, or one that contradicts
    // another sounding version of its degree (♮9 with ♭9, 13 with ♭13: Q6) in the voicing or against the written
    // melody (ctx.melody), is wrong
    const verdict = judgeSet(members.map((j) => played[j].pitch), { required: set.required, allowed: set.allowed, ...(set.melody ? { melody: set.melody } : {}), ...(set.chord ? { chord: vchord(set.chord.root, set.chord.iv) } : {}) });
    // SPEC-LH-FOUNDATIONS Q8 exact level (owner 2026-12-19): the form tagged over the chord, by its lowest note (rootless
    // A the 3rd, B the 7th): the other form's lowest note is wrong (pass rules unchanged)
    if (set.bottom !== undefined && members.length) {
      const low = members.reduce((a, j, k) => (played[j].pitch < played[members[a]].pitch ? k : a), 0);
      if (mod12(played[members[low]].pitch) !== set.bottom) verdict.wrong[low] = true;
    }
    // SPEC-LH-COMP-AXIS §3.3: the 3rd on top (1-7-10) — the chord's highest note must be the set's `top` (the 9th under
    // it or the 5th for the root stay allowed: they are in the set)
    if (set.top !== undefined && members.length) {
      const high = members.reduce((a, j, k) => (played[j].pitch > played[members[a]].pitch ? k : a), 0);
      if (mod12(played[members[high]].pitch) !== set.top) verdict.wrong[high] = true;
    }
    // SPEC-TAKE-VERDICT §1: a chord is counted note by note: one wrong key is one error, never the whole chord
    const bad = new Set<number>();
    members.forEach((j, k) => {
      used.add(j);
      if (verdict.wrong[k]) bad.add(j);
      else pcs.add(mod12(played[j].pitch));
    });
    const taken = new Set<number>();
    // A chord written across both hands, apart (hl-tb / hl-7b: the LH root under the RH's 3rd and 5th, no doubled root —
    // voice-leading ledger 2026-12-07): a written note is found in any octave only on its own hand's side of the gap, so
    // one hand's full chord (the RH's root two octaves above the written bass) is one hand played (L-134), not the item.
    const hiL = Math.max(...c.idx.filter((i) => exp[i].hand === 'L').map((i) => exp[i].pitch));
    const loR = Math.min(...c.idx.filter((i) => exp[i].hand === 'R').map((i) => exp[i].pitch));
    // the gap moves with the register the take was played in (a chord answered an octave up, any octave, still counts:
    // pianoEar), by whole octaves between the medians of what was played and what was written
    const med = (xs: number[]) => { const v = [...xs].sort((x, y) => x - y); return v.length ? v[(v.length - 1) >> 1] : NaN; };
    const shift = Math.round((med(members.map((m) => played[m].pitch)) - med(c.idx.map((i) => exp[i].pitch))) / 12) * 12;
    const split = Number.isFinite(hiL) && Number.isFinite(loR) && hiL < loR ? (hiL + loR) / 2 + (Number.isFinite(shift) ? shift : 0) : null;
    const onSide = (m: number, e: (typeof exp)[number]) => split === null || (e.hand === 'L' ? played[m].pitch <= split : e.hand === 'R' ? played[m].pitch >= split : true);
    for (const i of c.idx) {
      const e = exp[i];
      let j = members.find((m) => !taken.has(m) && played[m].pitch === e.pitch);
      // Any octave (PIANO_AUDIT A5): the same pitch class nearest in pitch, so an LH bass an octave up isn't paired with
      // the RH's note of that name (which scrambled the voice-leading measure).
      if (j === undefined)
        j = members
          .filter((m) => !taken.has(m) && mod12(played[m].pitch) === (set.stands.get(mod12(e.pitch)) ?? mod12(e.pitch)) && onSide(m, e))
          .sort((a, b) => Math.abs(played[a].pitch - e.pitch) - Math.abs(played[b].pitch - e.pitch))[0];
      if (j !== undefined) {
        taken.add(j);
        match[i] = j;
      }
      // (a tone the set does not require may be left out; a required one is right when its pitch class sounds)
      ok[i] = match[i] !== null ? !bad.has(match[i]!) : !required.has(mod12(e.pitch));
    }
    // a required tone the written notes do not hold (none sounds it): the first of them that is still right stands for it
    for (const p of required) {
      if (pcs.has(p) || c.idx.some((i) => mod12(exp[i].pitch) === p)) continue;
      const i = c.idx.find((x) => ok[x]);
      if (i !== undefined) ok[i] = false;
    }
    // a wrong key where a tone the player may leave out is written stands in its place (another key instead of it: one error)
    for (const j of bad) {
      if (taken.has(j)) continue;
      setWrong.push(j);
      const i = c.idx.filter((x) => ok[x] && match[x] === null).sort((a, b) => Math.abs(exp[a].pitch - played[j].pitch) - Math.abs(exp[b].pitch - played[j].pitch))[0];
      if (i !== undefined && !c.idx.some((x) => !ok[x] && match[x] === null)) ok[i] = false;
    }
  });

  // 2) Pitch mode: global greedy by |deviation| within ±½ beat.
  // (owner 2026-12-21, the cursor lagging on a long piece: the live marks grade the take so far several times a second, and
  // this was every written note against every played one, so a 76-bar run cost 37 ms a tick. The played notes are kept by
  // onset; each written note reads only those within ±½ beat of it, in played order: the same pairs, the same order)
  const byOn = [...valid].sort((a, b) => played[a].on - played[b].on || a - b);
  const lowerOn = (x: number): number => {
    let lo = 0;
    let hi = byOn.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (played[byOn[mid]].on < x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const pairs: [number, number, number][] = [];
  exp.forEach((e, i) => {
    if ((e.chordId !== undefined && sets.has(e.chordId)) || e.land) return;
    const near: number[] = [];
    for (let k = lowerOn(T[i] - beatMs / 2 - 2 * EPS); k < byOn.length && played[byOn[k]].on <= T[i] + beatMs / 2 + 2 * EPS; k++) near.push(byOn[k]);
    near.sort((a, b) => a - b);
    for (const j of near)
      if (!used.has(j) && played[j].pitch === e.pitch && Math.abs(played[j].on - T[i]) <= beatMs / 2 + EPS) pairs.push([Math.abs(played[j].on - T[i]), i, j]);
  });
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const takenJ = new Set<number>();
  for (const [, i, j] of pairs) {
    if (match[i] !== null || takenJ.has(j)) continue;
    match[i] = j;
    ok[i] = true;
    takenJ.add(j);
  }
  // A unison shared by both hands (contrary motion start) is one key press.
  const ofPitch = new Map<number, number[]>();
  exp.forEach((o, k) => ofPitch.set(o.pitch, [...(ofPitch.get(o.pitch) ?? []), k]));
  exp.forEach((e, i) => {
    if (match[i] !== null || (e.chordId !== undefined && sets.has(e.chordId)) || e.land) return;
    const twin = (ofPitch.get(e.pitch) ?? []).find((k) => k !== i && match[k] !== null && Math.abs(exp[k].beat - e.beat) < EPS) ?? -1;
    if (twin >= 0) {
      match[i] = match[twin];
      ok[i] = true;
    }
  });
  // Free bars: the player's own notes are judged by freeStats, never "wrong".
  const extra = [...setWrong, ...valid.filter((j) => !used.has(j) && !takenJ.has(j) && !inFreeBars(drill, bpm, played[j].on))].sort((a, b) => a - b);
  return { match, ok, valid, extra };
}

/** PIANO_JAZZ: is a played onset (ms) inside the player's free bars (from a quarter beat before each window)? */
function inFreeBars(drill: Drill, bpm: number, on: number): boolean {
  const fr = drill.goal.free;
  if (!fr) return false;
  const q = 15000 / bpm;
  return fr.windows.some(([a, b]) => on >= expTimeMs(drill, a, bpm) - q && on < expTimeMs(drill, b, bpm) - q);
}

/**
 * PIANO_JAZZ: the free bars of a trade. A note counts as inside when its pitch class is in the chord's scale at its
 * beat (or the half beat after: an anticipation), or when it moves by a half step to the next note that is. Bars
 * with fewer than `minPerBar` notes a bar (laying out instead of trading) are counted too.
 */
export function freeStats(drill: Drill, bpm: number, played: PlayedNote[]): { n: number; out: number; thinBars: number } | null {
  const fr = drill.goal.free;
  if (!fr) return null;
  const beatMs = 60000 / bpm;
  const ns = played.filter((p) => inFreeBars(drill, bpm, p.on)).sort((a, b) => a.on - b.on);
  const pcsAt = (beat: number): number[] => fr.scale.find((x) => beat >= x.from - 1e-6 && beat < x.to - 1e-6)?.pcs ?? [];
  const inside = (p: PlayedNote) => {
    const b = hasTimeline(drill) ? timeMapOf(drill, bpm).beatAt(p.on) : p.on / beatMs;
    return pcsAt(b).includes(mod12(p.pitch)) || pcsAt(b + 0.5).includes(mod12(p.pitch));
  };
  let out = 0;
  ns.forEach((p, k) => {
    if (inside(p)) return;
    const nx = ns[k + 1];
    if (nx && nx.on - p.on <= beatMs * 1.05 && Math.abs(nx.pitch - p.pitch) === 1 && inside(nx)) return;
    out++;
  });
  let thinBars = 0;
  const meter = drill.meter || 4;
  for (const [a, b] of fr.windows) {
    const lo = expTimeMs(drill, a, bpm) - beatMs / 4;
    const hi = expTimeMs(drill, b, bpm) - beatMs / 4;
    const cnt = ns.filter((p) => p.on >= lo && p.on < hi).length;
    const bars = (b - a) / meter;
    if (cnt < fr.minPerBar * bars) thinBars += Math.ceil((fr.minPerBar * bars - cnt) / fr.minPerBar);
  }
  return { n: ns.length, out, thinBars };
}

/**
 * AUDIT-DEPTH-3 C5: the improvised notes of a take — at or above `drill.freeAbove` (LH comps, RH improvises), else
 * inside the free bars — as rule-card notes: beats on the drill's time map, swung 8ths straightened (2/3 → 1/2).
 */
export function improvNotes(drill: Drill, bpm: number, played0: PlayedNote[]): CNote[] {
  return improvNotesAt(drill, bpm, played0).map((x) => x.note);
}
/** The same notes, each with its beat as played (a swing item's off-beats not straightened). */
function improvNotesAt(drill: Drill, bpm: number, played0: PlayedNote[]): { note: CNote; raw: number }[] {
  const beatMs = 60000 / bpm;
  const ns = drill.freeAbove !== undefined ? played0.filter((p) => p.pitch >= drill.freeAbove!) : drill.goal.free ? played0.filter((p) => inFreeBars(drill, bpm, p.on)) : played0;
  const map = hasTimeline(drill) ? timeMapOf(drill, bpm) : null;
  const beatOf = (ms: number) => {
    const b = map ? map.beatAt(ms) : ms / beatMs;
    if (!drill.spec.swing) return b;
    const f = b - Math.floor(b);
    return Math.floor(b) + (f <= 2 / 3 ? f * 0.75 : 0.5 + (f - 2 / 3) * 1.5);
  };
  return ns
    .map((p) => {
      const beat = beatOf(p.on);
      const end = p.off !== null && p.off > p.on ? beatOf(p.off) : beat + 0.45;
      return { note: { beat, dur: Math.max(0.05, end - beat), midi: p.pitch, ...(p.vel !== undefined && p.vel !== 64 ? { vel: p.vel } : {}) }, raw: map ? beat : p.on / beatMs };
    })
    .sort((a, b) => a.note.beat - b.note.beat);
}

/** The improvised line of a rule-card take (goal.improv) for the lick search (vocab.bookTake): notes and the chart. */
export function improvLineOf(drill: Drill, bpm: number, played0: PlayedNote[]): { notes: { beat: number; midi: number; dur: number }[]; spans: { at: number; beats: number; root: number; iv: number[] }[]; meter: number } {
  return { notes: improvNotes(drill, bpm, played0).map((n) => ({ beat: n.beat, midi: n.midi, dur: n.dur })), spans: drill.goal.improv?.spans ?? [], meter: drill.meter || 4 };
}

/** AUDIT-DEPTH-3 C5: every rule card of an improvised take (goal.improv). Cards the input can't measure (total 0) are left out. */
export function improvChecks(drill: Drill, bpm: number, played0: PlayedNote[]): NonNullable<TakeMetrics['improv']> {
  const g = drill.goal.improv;
  if (!g) return [];
  const at = improvNotesAt(drill, bpm, played0);
  const notes = at.map((x) => x.note);
  const today = g.today ? lickById(g.today) : undefined;
  const ctx = { notes, spans: g.spans, meter: drill.meter || 4, bpm, opt: { played: at.map((x) => x.raw), ...(drill.goal.stage ? { scales: drill.goal.stage.scales.map((s) => ({ at: s.at, beats: s.beats, pcs: insidePcs(s) })) } : {}), ...(today ? { today } : {}), ...(g.licks ? { lickIds: g.licks } : {}), ...(g.closed ? { closedKeys: g.closed } : {}), ...(drill.freeAbove !== undefined ? { split: drill.freeAbove } : {}), ...(g.melody?.length ? { melody: g.melody } : {}) } };
  const out: NonNullable<TakeMetrics['improv']> = [];
  for (const card of g.cards) {
    const c = checkCard(card, ctx);
    if (c.total === 0) {
      // A card that needs what this input can't give (velocity, the string, a melody) is not judged; any other card
      // with nothing to judge (no notes, no device played) is broken.
      if (RULE_CARDS[card]?.needs && notes.length) continue;
      out.push({ card, ok: 0, total: 1, pass: false });
      continue;
    }
    const pass = RULE_CARDS[card] ? cardKept(card, c, g.pass) : c.ok / c.total >= 0.8 - 1e-9;
    // Slice 8: where the card broke, by bar (the chart's corner tabs).
    const bars = c.miss?.length ? [...new Set(c.miss.map((b) => Math.floor(b / ctx.meter + 1e-6)))].sort((a, b) => a - b) : undefined;
    out.push({ card, ok: c.ok, total: c.total, pass, ...(bars ? { bars } : {}) });
  }
  return out;
}

/** Where the named lick of an improvised take was heard (its rule card's own search), for the bars it fills (stageMeasure.ts). */
export function todayLickSpans(drill: Drill, bpm: number, played0: PlayedNote[]): { from: number; to: number; on: number[] }[] {
  const g = drill.goal.improv;
  const lick = g?.today ? lickById(g.today) : undefined;
  if (!g || !lick) return [];
  const ctx = { notes: improvNotes(drill, bpm, played0), spans: g.spans, meter: drill.meter || 4, bpm };
  return lickHits(ctx, [lick]).flatMap(({ at }) => (at === undefined ? [] : [{ from: at, to: at + lickBeats(lick), on: lick.notes.map((n) => at + n[1]) }]));
}

/** Slice 8: the note landed on at each chord change, for the target cards of an improvised take (empty without one). */
export function improvLandings(drill: Drill, bpm: number, played0: PlayedNote[]): NonNullable<TakeMetrics['landings']> {
  const g = drill.goal.improv;
  const want = g?.cards.map((c) => TARGET_CARDS[c]).find(Boolean);
  if (!g || !want) return [];
  const meter = drill.meter || 4;
  const ctx = { notes: improvNotes(drill, bpm, played0), spans: g.spans, meter, bpm };
  return changeLandings(ctx).map((l) => {
    const target = targetPcs(l.span, want);
    const landed = l.landed ? l.landed.midi : null;
    return { bar: Math.floor(l.at / meter + 1e-6), target, landed, hit: landed !== null && target.includes(((landed % 12) + 12) % 12) };
  });
}

/** Is this take improvised (rule cards, free bars, a free right hand, or a phrasing rule)? */
export const isImprovised = (drill: Drill): boolean => !!(drill.goal.improv || drill.goal.free || drill.goal.phrase || drill.goal.playRest || drill.freeAbove !== undefined);

/**
 * Siskind / MTNA rubric (phraseOrg.ts): the phrasing report of an improvised take (null for written takes). With free
 * bars, the windows are joined end to end (the band's bars between them are not the player's rests).
 */
export function improvPhrasing(drill: Drill, bpm: number, played0: PlayedNote[]): { report: PhraseOrgReport; playRest?: { ok: number; total: number } } | null {
  if (!isImprovised(drill)) return null;
  const meter = drill.meter || 4;
  let notes = improvNotes(drill, bpm, played0).map((n) => ({ beat: n.beat, dur: n.dur, midi: n.midi }));
  let totalBeats = drill.beats;
  let spans = drill.goal.improv?.spans;
  const wins = drill.freeAbove === undefined && drill.goal.free ? drill.goal.free.windows : null;
  if (wins?.length) {
    const ws = [...wins].sort((a, b) => a[0] - b[0]);
    let off = 0;
    const mapped: typeof notes = [];
    const ms: NonNullable<typeof spans> = [];
    for (const [a, b] of ws) {
      for (const n of notes) if (n.beat >= a - 0.25 && n.beat < b) mapped.push({ ...n, beat: Math.max(0, n.beat - a + off) });
      for (const sp of spans ?? []) {
        const lo = Math.max(sp.at, a);
        const hi = Math.min(sp.at + sp.beats, b);
        if (hi > lo) ms.push({ ...sp, at: lo - a + off, beats: hi - lo });
      }
      off += b - a;
    }
    notes = mapped;
    if (spans) spans = ms;
    totalBeats = off;
  }
  const report = phraseOrg(notes, { totalBeats, meter, ...(spans ? { spans } : {}) });
  const pr = drill.goal.playRest;
  return { report, ...(pr ? { playRest: playRestCheck(notes, { play: pr.play, rest: pr.rest, meter, totalBeats }) } : {}) };
}

// ───────────────────────────── per-hand onset series ─────────────────────────────

interface Onset {
  beat: number;
  t: number;
  on: number | null;
  idx: number[];
}
function onsetsOf(drill: Drill, bpm: number, hand: Hand, match: (number | null)[], played: PlayedNote[], expT: (b: number) => number = (b) => expTimeMs(drill, b, bpm)): Onset[] {
  const map = new Map<number, Onset>();
  drill.notes.forEach((n, i) => {
    if (n.hand !== hand) return;
    const key = Math.round(n.beat * 1e4);
    let o = map.get(key);
    if (!o) {
      o = { beat: n.beat, t: expT(n.beat), on: null, idx: [] };
      map.set(key, o);
    }
    o.idx.push(i);
    const j = match[i];
    if (j !== null) o.on = o.on === null ? played[j].on : Math.min(o.on, played[j].on);
  });
  return [...map.values()].sort((a, b) => a.beat - b.beat);
}

// ───────────────────────────── the analysis ─────────────────────────────

const AS_WRITTEN = { en: 'as written', he: 'כמו שכתוב' };
interface Factor {
  sev: number;
  en: string;
  he: string;
  /** Owner 2026-12-11 (no bare "not yet"): what it should have been, a few words with its number ("under 30 ms"). */
  aim?: { en: string; he: string };
  /** An improvisation stage's measure (stageMeasure StageFactorId) or the rule card it is about. */
  id?: string;
  card?: string;
  /** The errors of the written notes (the one count), never a measure of its own. */
  notes?: true;
}

/**
 * The timing limits of an instrument with its own (registry `steadiness`; BASS_CURRICULUM §4, BASS_AUDIT A7): by microphone
 * its fixed ones at every tempo (a 25 ms frame clock can't do better at fast 16ths); MIDI the tempo-band thresholds, but
 * never stricter than its floor.
 */
export function steadinessLimits(s: NonNullable<InstrumentProfile['steadiness']>, band: number, mic: boolean): { cv: number; sd: number } {
  if (mic) return s.mic;
  const th = thresholds(band);
  return { cv: Math.max(s.midiFloor.cv, th.cv), sd: Math.max(s.midiFloor.sd, th.sd) };
}

/**
 * The smallest IOI spread (ms, SD of the inter-onset intervals) the evenness rule asks for (PIANO_AUDIT A1). A CV
 * alone asked 3 % of a 16th at T5+ — 5 ms at ♩ = 88, below the ~6 ms just-noticeable timing shift (Friberg & Sundberg
 * 1995) and far below what professional pianists play (Jabusch et al. 2004) — so no human take could pass a fast level.
 * The limit is now max(CV × IOI, this floor). By microphone the 25 ms frame clock alone gives ~10 ms of IOI spread.
 */
export const IOI_FLOOR_MS = { midi: 12, mic: 25 } as const;
/** FIXES-FROM-PRACTICE 18: the onset SD limit is at least this share of the written interval (slow tempi). */
export const SLOW_SD_SHARE = 0.04;
/** …applied from this interval (ms) up: notes and beats a second apart or more (no subdivision to lean on). */
export const SLOW_FROM_MS = 1000;

/**
 * The player's technique tier (SPEC-COACH-2 §5; tiers.ts), set by the screen from the player's items. −1 = unknown: the
 * tempo-band limits as before. Known: the onset SD and IOI CV as shares of the take's IOI (tierTiming), with the IOI
 * floor below and 45 ms above; an item faster than the player's tier gets one step of slack.
 */
let gradeTier = -1;
export const setGradeTier = (t: number): void => void (gradeTier = Number.isFinite(t) ? t : -1);
export const getGradeTier = (): number => gradeTier;

/**
 * VOICE_CURRICULUM P2: a sung onset is only good to about ±25–40 ms on a phone (the attack of a consonant, the
 * settling of a pitch after a legato move), and a sung eighth line is often legato — so a sung take (licks on the
 * voice) keeps the pitch rule but gets the voice's timing limits: onset SD ≤ 40 ms (worst onset 2.5 × that) and a
 * hesitation only when an interval is 1.8 × its share (an instrument: 1.5).
 */
export const VOICE_TIMING = { sd: 40, hesitation: 1.8 } as const;

/** MEASUREMENT-AUDIT B10: the legato key overlap allowed at a hand's IOI (ms): a quarter of the IOI, at least 60 ms. */
export const legatoOverlapLimit = (ioiMs: number): number => Math.max(60, 0.25 * ioiMs);

/**
 * What a microphone can't measure on a piano drill: loudness (dynamics, accents, voicing, balance), key release
 * (articulation) and the pedal. MEASUREMENT-AUDIT (second round): one hand's crescendo / diminuendo shape, written p / f
 * steps and legato vs staccato ARE measured by the microphone from the sound's energy (micTouch.ts), so they are not here.
 */
export function micUnmeasurable(drill: Pick<Drill, 'goal' | 'notes'> & { spec?: Drill['spec']; sung?: boolean }): ('dynamics' | 'articulation' | 'pedal' | 'voicing')[] {
  const byEnergy = micTouchGoal(drill) !== null;
  const out: ('dynamics' | 'articulation' | 'pedal' | 'voicing')[] = [];
  // Voice leading on the piano: the microphone hears the chord, not which voicing (octave, inversion) was chosen.
  if (drill.goal.vl && !drill.goal.vl.strings && !neckOf(drill.spec?.instrument)) out.push('voicing');
  // One note, many chords (your own chords): which voicing was played needs MIDI too.
  if (drill.goal.ct) out.push('voicing');
  // Triad-pair voicings: which triad is on top needs MIDI.
  if (drill.goal.pairVoicing?.length) out.push('voicing');
  if (!byEnergy && (drill.goal.dynamics || drill.notes.some((n) => n.accent))) out.push('dynamics');
  if (!byEnergy && (drill.goal.articulation || drill.goal.handArt)) out.push('articulation');
  if (drill.goal.pedal) out.push('pedal');
  return out;
}

/**
 * Triad-pair voicings: the chords (chordId) played with all their notes but in the wrong shape — the three highest
 * notes are not the named top triad, or the lowest notes are not the lower triad's root and 5th / the bass.
 * `pitchOf(i)`: the played pitch matched to expected note i (null = missed; a missed chord is counted by accuracy).
 */
export function pairVoicingMisses(exp: { chordId?: number }[], specs: NonNullable<Drill['goal']['pairVoicing']>, pitchOf: (i: number) => number | null): number[] {
  const bad: number[] = [];
  const pcs = (xs: number[]) => [...new Set(xs.map((x) => ((x % 12) + 12) % 12))].sort((a, b) => a - b).join(',');
  for (const v of specs) {
    const idx = exp.map((e, i) => (e.chordId === v.chordId ? i : -1)).filter((i) => i >= 0);
    const ps = idx.map(pitchOf);
    if (!ps.length || ps.some((p) => p === null)) continue;
    const sorted = (ps as number[]).slice().sort((a, b) => a - b);
    let ok = pcs(sorted.slice(-3)) === pcs(v.top);
    if (ok && v.low) ok = pcs(sorted.slice(0, 2)) === pcs(v.low);
    if (ok && v.bass !== undefined) ok = (((sorted[0] - v.bass) % 12) + 12) % 12 === 0;
    if (!ok) bad.push(v.chordId);
  }
  return bad;
}

/**
 * Measure one take against a drill and give the verdict with the worst factor. `opts.thresholds` overrides the
 * tempo-band CV / SD limits (bass, A7). `opts.mic`: the piano was heard by the microphone (no velocity, no key
 * release): looser timing limits, and a drill whose goal needs MIDI never passes (only measured practice counts).
 */
/**
 * Hands separate (drill.along): a played note belongs to the other hand when its pitch is one that hand writes within
 * a bar of it, or lies nearer that hand's notes there than the practised hand's (a tie stays practised). Those notes
 * leave the take: never extras, never paired with a written note.
 */
export function alongOff<T extends { pitch: number; on: number }>(drill: Drill, bpm: number, played: T[]): T[] {
  return drill.along?.length ? played.filter((p) => !otherHandsNote(drill, beatAtMs(drill, p.on, bpm), p.pitch)) : played;
}

/**
 * THE rule of the shown-only hand, for the timed grade (alongOff) and the free-time one (rubato.ts analyzeFree, which reads
 * the place from the notes around it): is a note of this pitch, played at this beat, the other hand's? `spare`: the
 * practised hand's own notes are already accounted for, so a pitch both hands write there is the other hand's.
 */
export function otherHandsNote(drill: Pick<Drill, 'along' | 'notes' | 'meter'>, b: number, pitch: number, spare = false): boolean {
  const along = drill.along;
  if (!along?.length) return false;
  const bar = Math.max(1, drill.meter);
  const dist = (xs: readonly number[]) => xs.reduce((d, x) => Math.min(d, Math.abs(x - pitch)), Infinity);
  const o = along.filter((n) => Math.abs(n.beat - b) <= bar).map((n) => n.pitch);
  const oth = o.length ? o : along.map((n) => n.pitch);
  const own = drill.notes.filter((n) => Math.abs(n.beat - b) <= bar).map((n) => n.pitch);
  if (own.includes(pitch) && !o.includes(pitch)) return false;
  if (o.includes(pitch) && (spare || !own.includes(pitch))) return true;
  // a pitch both hands write within a bar (a scale's octave doubling, a tied unison): the hand whose note of that pitch
  // is nearer in time owns it (a tie at the same beat stays the practised hand's)
  if (o.includes(pitch) && own.includes(pitch)) {
    const gap = (xs: readonly { beat: number; pitch: number }[]) => xs.reduce((d, n) => (n.pitch === pitch ? Math.min(d, Math.abs(n.beat - b)) : d), Infinity);
    const og = gap(along);
    const mg = gap(drill.notes);
    if (og < mg - 1e-6) return true;
    if (mg < og - 1e-6) return false;
  }
  return dist(oth) < dist(own.length ? own : drill.notes.map((n) => n.pitch));
}

/** A written note's name with its octave, spelled in the drill's key ("B2", "F♯3"): where an octave-only take starts. */
const startName = (drill: Pick<Drill, 'keySig' | 'sharps'>, midi: number): string => `${keyName(drill, midi)}${spellIn(midi, keyPcOf(drill.keySig), drill.sharps).octave}`;

/** The drill's key for spelling (as the take's staff spells its heads). */
export function keyPcOf(sig: string): PitchClass | null {
  if (!sig || sig === 'C') return null;
  return { letter: sig[0] as PitchClass['letter'], acc: sig.includes('b') ? -1 : sig.includes('#') ? 1 : 0 };
}
/** A note name as the staff writes it (E♭, F♯ …), no octave: the drill's own written spelling of that pitch (`ExpNote.spell`: an approach
 *  note's F♯ in C minor), else the key's. One spelling for both staves and every line (played run 2026-12-23: F♯ on one staff, G♭ on
 *  the other and in the words). */
export function noteName(drill: Pick<Drill, 'keySig' | 'sharps'> & Partial<Pick<Drill, 'notes'>>, midi: number): string {
  const at = drill.notes?.find((n) => n.spell && n.pitch === midi) ?? drill.notes?.find((n) => n.spell && (n.pitch - midi) % 12 === 0);
  return at?.spell ?? keyName(drill, midi);
}
function keyName(drill: Pick<Drill, 'keySig' | 'sharps'>, midi: number): string {
  const s = spellIn(midi, keyPcOf(drill.keySig), drill.sharps);
  return s.letter + (s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : '');
}
/** Where a beat of a drill is, in words ("bar 3"). */
export function barWhere(drill: Drill, beat: number): { en: string; he: string } {
  const bar = (hasTimeline(drill) ? timeMapOf(drill, 60).bars.filter((b) => b.start <= beat + 1e-6).length : Math.floor(beat / (drill.meter || 4) + 1e-6) + 1) || 1;
  return { en: `bar ${bar}`, he: `תיבה ${bar}` };
}


/** Guitar / bass drills (explicit instrument, or a g-/b- family): keyboard-only messages don't apply. */
const isFretted = (d: Drill): boolean => specOnNeck(d.spec); // instrument guitar / bass, or a g- / b- family

/**
 * The played notes the note-by-note grade reads (analyzeTake), and so the only ones a display of the take may mark:
 * improv mode's free right hand (at or above drill.freeAbove) and the other hand's notes (alongOff) leave the take, and
 * the played grace notes are taken out (absorbGraces: main notes re-timed where the grace sat nearer the beat).
 */
export function gradedInput(drill: Drill, bpm: number, played0: readonly PlayedNote[]): GraceAbsorb {
  // Improv mode: the right hand above the split plays freely and is checked elsewhere (against the chord-scales).
  const played1 = alongOff(drill, bpm, drill.freeAbove !== undefined ? played0.filter((p) => p.pitch < drill.freeAbove!) : [...played0]);
  return absorbGraces(drill, 60000 / bpm, played1, (b) => expTimeMs(drill, b, bpm));
}

/**
 * Owner 2026-12-06 (L-143): did the take run away from the click — steadily earlier (rushing) or later (dragging)? The
 * onsets (a chord once, at its mean) in written order: the last quarter's mean offset against the first quarter's moves by
 * at least twice the take's SD limit (and 60 ms), along a steady line (R² ≥ 0.5) — a drift, not scatter. Null otherwise.
 */
export function onsetDrift(exp: readonly ExpNote[], T: readonly number[], dev: readonly (number | null)[], sdLim: number, beatMs: number): { ms: number; dir: 'rush' | 'drag' } | null {
  const by = new Map<number, { t: number; d: number[] }>();
  exp.forEach((n, i) => {
    if (dev[i] === null) return;
    const k = Math.round(n.beat * 1e4);
    const e = by.get(k) ?? { t: T[i], d: [] };
    e.d.push(dev[i]!);
    by.set(k, e);
  });
  const d = driftOf([...by.values()].map((e) => ({ t: e.t, d: mean(e.d) })), sdLim, beatMs);
  return d ? { ms: d.ms, dir: d.dir } : null;
}

const RANK: Record<Verdict, number> = { not: 0, almost: 1, clean: 2 };
/** A swing's long eighth at the most, and its spread over the take (shares of the beat). */
const SWUNG_MOST = 0.8;
const SWUNG_SD = 0.09;
/** …and what is left of the long eighth once its own scatter is taken off. */
const SWUNG_SURE = 0.575;
const VERDICT_RANK = { not: 0, almost: 1, clean: 2 } as const;
export type AnalyzeOpts = { /** Graded once more as swung (analyzeTake's own). */ swungRegrade?: boolean; /** A take of the level test. */ test?: boolean; /** The top voice is advice here, no measure (analyzeTake sets it: verdict/topVoice.ts). */ topAdvice?: boolean; /** The exercise's level (takeMode.ts gradedLevelOf): Levels 0-3 have room in time (verdict/levelLimits.ts). */ level?: number | null; /** …that room, on the second grading (analyzeTake sets it). */ room?: LevelLimits; thresholds?: { cv: number; sd: number }; mic?: boolean; voice?: boolean; /** Untimed take: notes only (voice leading: each voicing when ready). */ rubato?: boolean; /** MEASUREMENT-AUDIT G6: the take's CC64 events (any MIDI take); pedal drills are graded on them. */ pedal?: PedalEvent[]; /** G13: the take's CC67 (soft pedal) events. */ softPedal?: PedalEvent[]; /** The piano by microphone: the take's energy (micTouch.ts). */ frames?: EnvFrame[]; /** Internal (owner 2026-12-22): the learner's own comping has left the take. */ compOut?: boolean; /** Internal: the octave-only re-grade (no second one inside it). */ octaveRegrade?: boolean; /** Internal (owner 2026-12-20): graded again with a dotted item's pairs as played (the share of the pair the second onset fell at): the ratio-only re-grade. */ pairRatio?: number; /** Internal: graded again with the take's steady offset removed (steadyOffset). */ offsetDone?: boolean; /** Internal (SPEC-VARIATION-STEPS §10.5 guard 1): the take's notes unshifted, the route's stored delay added back — the time-feel cards read only these. */ rawPlayed?: PlayedNote[]; /** SPEC-REPERTOIRE-READING §2.8: the keyboard's velocity map (velMap.ts); a score's dynamics by contrast on it. */ velMap?: readonly number[] | null; /** An improvisation stage's novelty check: the step's last clean lines (storage/stageLines.ts), newest last; absent or empty = no history, nothing to compare. */ lines?: readonly LineRef[]; /** Owner 2026-12-21 (the cursor lagging on a long piece): the live marks' tick, which reads only the per-note results (liveGrade). The touch layer (dynamics, chords, pedal, lengths: 8 of 14 ms on a 76-bar run, every 120 ms) is not measured, so the metrics are NOT a verdict: never record or show them. */ live?: boolean };

/**
 * Grade one take (the one grader of drills, the piece coach, licks and guitar). Owner 2026-12-13 (G♭ session: every take a
 * steady ~130 ms before the click, the Bluetooth link faster than calibrated): a take at a steady offset from the click
 * (latency.ts steadyOffset: low spread, there from the first notes, no trend) is graded again with that offset removed —
 * the timing input changes, never the pass rule — and carries `steadyOffset`. A growing offset (rushing) is untouched.
 */
export function analyzeTake(drill: Drill, bpm: number, played0: PlayedNote[], cal?: DrillCalibration, opts: AnalyzeOpts = {}): TakeMetrics {
  // owner 2026-12-24: the room of Levels 0-3. The limits of every level first; only a take that is not clean on them is graded with the
  // room, and the better verdict stands: it can never make a take worse
  if (opts.level !== undefined || opts.test) {
    const { level, test, ...rest0 } = opts;
    const rest: AnalyzeOpts = topVoiceIsAdvice(drill, { level, test }) ? { ...rest0, topAdvice: true } : rest0;
    const strict = analyzeTake(drill, bpm, played0, cal, rest);
    const room = opts.thresholds || opts.voice || opts.rubato || drill.untimed ? null : levelLimits(level);
    if (!room || strict.verdict === 'clean') return strict;
    const roomy = analyzeTake(drill, bpm, played0, cal, { ...rest, room });
    return RANK[roomy.verdict] >= RANK[strict.verdict] ? roomy : strict;
  }
  // SPEC-VARIATION-STEPS §10.5: a time-feel take (or the session's baseline take) — the cards read the raw onsets (guard
  // 1); the take's own verdict is graded with the line's own placement removed, so an intended lay-back is never marked
  // late (guard 2); and it carries `feelRule`, so it never nudges the route's stored delay (guard 3)
  const g = drill.goal.stage;
  // owner 2026-12-22: chords or a bass line the learner adds under an improvisation are not the line: they leave the take
  // before it is graded (the line alone is judged, exactly as without them) and one neutral message says where they count
  if (g && !opts.compOut && !opts.mic && !opts.voice && twoHandsOn(drillInst(drill)) && !servesLeftHand(drill.spec)) {
    const comp = ownComp(g, bpm, played0, drill.notes);
    if (comp) return { ...analyzeTake(drill, bpm, comp.line, cal, { ...opts, compOut: true, ...(opts.rawPlayed ? { rawPlayed: comp.rest(opts.rawPlayed) } : {}) }), compOut: true, captured: restMarked(drill, capturedNotes(g, bpm, played0, comp.comp, drill.notes)) };
  }
  if (g && isFeelTake(g) && !opts.offsetDone && !opts.rubato && !opts.voice && !drill.untimed) {
    const lat = cal?.latencyMs ?? 0;
    const raw = opts.rawPlayed ?? played0.map((p) => ({ ...p, on: p.on + lat, off: p.off === null || p.off === undefined ? p.off : p.off + lat }));
    const sh = tfMean(stageLine(g, bpm, played0).map((n) => n.raw), bpm);
    const shifted = Math.abs(sh) >= 1 ? played0.map((p) => ({ ...p, on: p.on - sh, off: p.off === null || p.off === undefined ? p.off : p.off - sh })) : played0;
    return { ...analyzeTakeCore(drill, bpm, shifted, cal, { ...opts, offsetDone: true, rawPlayed: raw }), feelRule: true };
  }
  const m = analyzeTakeCore(drill, bpm, played0, cal, opts);
  if (opts.octaveRegrade || opts.offsetDone || opts.rubato || opts.voice || drill.untimed || !m.perNote?.length) return m;
  // (a route whose timing was not calibrated: where the take sits against the click is the route's, not the player's, whatever its size
  // and however loose the take. The take is read against its own middle; a placement axis keeps its own baseline, played on the same route)
  const so = cal?.uncal ? (drill.goal.expr?.some((x) => x.axis === 'place') ? null : ownOffset(onsetPts(m.perNote), 60000 / bpm)) : steadyOffset(onsetPts(m.perNote), 60000 / bpm);
  if (!so) return m;
  const sh = so.ms;
  const shifted = played0.map((p) => ({ ...p, on: p.on - sh, off: p.off === null || p.off === undefined ? p.off : p.off - sh }));
  const m2 = analyzeTakeCore(drill, bpm, shifted, cal, {
    ...opts,
    offsetDone: true,
    ...(opts.pedal ? { pedal: opts.pedal.map((e) => ({ ...e, at: e.at - sh })) } : {}),
    ...(opts.softPedal ? { softPedal: opts.softPedal.map((e) => ({ ...e, at: e.at - sh })) } : {}),
    ...(opts.frames ? { frames: opts.frames.map((f) => ({ ...f, t: f.t - sh })) } : {}),
  });
  return { ...m2, steadyOffset: so, ...(cal?.uncal && m.beatPlace ? { beatPlace: m.beatPlace } : {}) };
}

/** Held notes let go early: how much it weighs, and its line (in time and in free time, rubato.ts). */
export const holdSev = (h: { short: number; n: number }): number => 1 + (h.short / Math.max(1, h.n)) * 4;
export const holdLine = (h: { short: number; n: number }): { en: string; he: string } => ({ en: `Held notes let go early (${h.short} of ${h.n})`, he: `צלילים מוחזקים שוחררו מוקדם (${h.short} מתוך ${h.n})` });

/** The right notes' onsets (a chord once, at its mean offset) in written order, for steadyOffset. */
function onsetPts(per: readonly NoteResult[]): { t: number; d: number }[] {
  const by = new Map<number, { t: number; d: number[] }>();
  for (const r of per) {
    if (!r.played || r.dev === null || r.played.pitch !== r.exp.pitch) continue;
    const k = Math.round(r.exp.beat * 1e4);
    const e = by.get(k) ?? { t: r.exp.beat, d: [] };
    e.d.push(r.dev);
    by.set(k, e);
  }
  return [...by.values()].map((e) => ({ t: e.t, d: mean(e.d) }));
}

/**
 * SPEC-LH-COMP-AXIS v0.2 §4 (Q2): does this take's verdict leave its comping hand out? An improvisation stage take with a
 * comping hand — written LH notes, or a walking rung's own line (`lhFree`) — except a ladder chart's take (the block
 * verdict) and a tune's Solo-piano Role (`tune.lh`: the left-hand pattern is the role's own skill, graded as notes).
 */
export function rhOnlyVerdict(drill: Drill): boolean {
  const g = drill.goal.stage;
  return !!g && !g.block && !drill.spec.tune?.lh && (!!g.lhFree || drill.notes.some((n) => n.hand === 'L'));
}

/** The touch of the take; with the comping hand out of the verdict (rhOnlyVerdict), of the verdict's notes only (the
 *  marks keep pointing at the take's own notes). */
function touchOf(lhOut: boolean, inV: (i: number) => boolean, drill: Drill, bpm: number, perNote: NoteResult[], ...rest: Parameters<typeof analyzeTouch> extends [Drill, number, NoteResult[], ...infer R] ? R : never): ReturnType<typeof analyzeTouch> {
  if (!lhOut) return analyzeTouch(drill, bpm, perNote, ...rest);
  const idx = perNote.map((_, i) => i).filter(inV);
  const t = analyzeTouch({ ...drill, notes: idx.map((i) => drill.notes[i]) }, bpm, idx.map((i) => perNote[i]), ...rest);
  return { ...t, report: { ...t.report, marks: t.report.marks.map((m) => ({ ...m, i: idx[m.i] ?? m.i })) } };
}

function analyzeTakeCore(drill: Drill, bpm: number, played0: PlayedNote[], cal: DrillCalibration | undefined, opts: AnalyzeOpts): TakeMetrics {
  // Voice leading (k-vl / g-vl): the voicing chosen at each chord, graded by type + smallest motion (voiceLeadAnalyze.ts).
  // By microphone the piano can't tell which voicing was played: the take is not measured (below, like loudness goals).
  if (drill.goal.vl && !opts.mic) return analyzeVoiceLeadTake(drill, bpm, played0, { rubato: opts.rubato, room: opts.room });
  // One note, many chords — the player's own chords under the held note (ctFreeAnalyze.ts).
  if (drill.goal.ct && !opts.mic) return analyzeHeldChoiceTake(drill, bpm, played0, { rubato: opts.rubato, room: opts.room });
  // Reharm by rule (SPEC-REHARM v2): the learner's chords under the melody, graded by the rule (rbrDrills.ts, MIDI only).
  if (drill.goal.rbr && !opts.mic) return analyzeRbrTake(drill, bpm, played0, { rubato: opts.rubato, room: opts.room });
  // Phrases by ear (phraseDrills.ts): note by note with the transcription coach's comparer, partial credit.
  if (drill.phrase) return analyzePhraseTake(drill, bpm, played0);
  // Free comping by rule (Siskind, soloPiano.ts): the player's own rhythm, graded by density / variety / repeats /
  // anticipations — the written notes are only a model.
  if (drill.goal.freeComp) return analyzeFreeCompTake(drill, bpm, played0, opts.room);
  const exp = drill.notes;
  const goal = drill.goal;
  const tolK = Math.max(1, goal.timingTolerance ?? 1);
  const beatMs = 60000 / bpm;
  // Improv mode's free right hand and the other hand's notes leave the take; grace notes (grace.ts): the played graces
  // leave the list (never wrong or extra); a main note is re-timed to its grace when that sat nearer the beat (an
  // appoggiatura's main note comes late by design). gradedInput — the same list takeSpots reads for display.
  const ga = gradedInput(drill, bpm, played0);
  const played = ga.played;
  const al = align(drill, bpm, played);
  const { match, ok, extra } = al;
  // SPEC-LH-COMP-AXIS v0.2 §4 (Q2, red team H6): a stage take's comping hand never decides the take's verdict. The verdict
  // is computed as an lh: 'none' stage take's: the written LH notes leave its counts (accuracy, wrong, missing, nExp), its
  // timing (the SD, the far onset, the drift), its hesitations and evenness (cvL), its chord spread and voice leading, and
  // its touch; a played note on the comping side (below the split) is never "wrong". One pass: the LH notes are aligned
  // with the rest, and their own results stay in perNote, where they feed the LH part verdict (lhPartVerdicts).
  const lhOut = rhOnlyVerdict(drill);
  const inV = (i: number): boolean => !lhOut || exp[i].hand !== 'L';
  const lhSplit = lhOut ? (goal.stage?.split ?? Math.max(...exp.filter((n) => n.hand === 'L').map((n) => n.pitch)) + 1) : 0;
  // MEASUREMENT-AUDIT B2 / G5: swung 8ths are graded against the phrase's own ratio (drill.swingRatio), or the player's
  // own steady ratio when it sits inside the tempo's stylistic band (about 2/3 slow, straighter at bebop tempi), not
  // always the triplet's 2/3. Outside the band, against the band's nearer edge.
  const swingMeasured = (drill.spec.swing || drill.swingRatio !== undefined) && !hasTimeline(drill) ? measureSwing(drill, (i) => (match[i] !== null ? played[match[i]!].on : null)) : null;
  const sBand = swingBand(bpm, drill.swingRatio);
  const swingR = swingMeasured ? Math.max(sBand.lo, Math.min(sBand.hi, swingMeasured.ratio)) : (drill.swingRatio ?? 2 / 3);
  // owner 2026-12-20: a dotted / reverse-dotted item's pair ratio, measured like the swing's; the ratio-only re-grade below
  // reads the pairs as played (opts.pairRatio) so what is left of the take is graded on its own
  const dotMeasured = !opts.rubato && !opts.voice && !hasTimeline(drill) && opts.pairRatio === undefined ? measureDotted(drill, (i) => (match[i] !== null ? played[match[i]!].on : null)) : null;
  const dotRe = opts.pairRatio !== undefined && dottedTarget(drill) !== null ? retimeDotted(drill, opts.pairRatio) : null;
  const expT = (b: number): number => {
    if (dotRe) return expTimeMs(drill, dotRe(b), bpm);
    if ((!drill.spec.swing && drill.swingRatio === undefined) || hasTimeline(drill)) return expTimeMs(drill, b, bpm);
    const f = b - Math.floor(b);
    return Math.abs(f - 0.5) < EPS ? (Math.floor(b) + swingR) * beatMs : b * beatMs;
  };
  const T = exp.map((n) => expT(n.beat));
  const dev = exp.map((_, i) => (match[i] !== null ? played[match[i]!].on - T[i] : null));
  // Tempo band and thresholds.
  const nps = npsOf(drill, bpm);
  const th = { ...thresholds(tempoBand(nps)), ...(opts.thresholds ?? {}) };
  // By microphone (no thresholds of its own): the frame clock's limits, as the bass by mic (A7).
  if (opts.mic && !opts.thresholds) {
    th.sd = Math.max(th.sd, 28);
    th.hands = Math.max(th.hands, 35);
  }
  if (opts.voice) th.sd = Math.max(th.sd, VOICE_TIMING.sd);
  // A phrase kept "as played" (its own timing, not on the grid): a wider window (DrillGoal.timingTolerance).
  if (tolK > 1) {
    th.sd *= tolK;
    th.hands *= tolK;
  }
  // A1: the evenness limit never asks for less IOI spread than the floor (ms) at the take's written IOI. (Callers with
  // their own limits — the bass, A7 — keep them.)
  const ioiMs = 1000 / Math.max(0.1, nps);
  // SPEC-COACH-2 §5: by the player's tier, when it is known (not the bass / voice / phrase limits of their own).
  if (gradeTier >= 0 && !opts.thresholds && !opts.voice && tolK <= 1) {
    // RESEARCH-TOP-TIERS §2.4: the take's raw tempo on its instrument's table (the arpeggio / octave factor sets content only)
    const eff = tierOfNps(nps, drillInst(drill)) > gradeTier ? Math.max(0, gradeTier - 1) : gradeTier;
    const share = tierTiming(eff);
    const floor = opts.mic ? 28 : IOI_FLOOR_MS.midi;
    th.sd = Math.min(45, Math.max(floor, share.sd * ioiMs));
    th.cv = share.cv;
  }
  if (!opts.thresholds) th.cv = Math.max(th.cv, IOI_FLOOR_MS[opts.mic ? 'mic' : 'midi'] / ioiMs);
  // FIXES-FROM-PRACTICE 18 (owner 2026-12-02, "time wavered" at ♩50): the onset SD limit is never tighter than a share of
  // the written interval. A fixed 30 ms (or the tier table's 45 ms cap) asks for 2–3 % of a 1–1.5 s interval, below what
  // steady players keep there (tapping studies: an SD of ~3–5 % of the interval, rising past ~1 s as the beat is no longer
  // subdivided — Repp 2005; Wing & Kristofferson). Only where notes AND clicks are a second or more apart; his ♩50 eighths
  // (600 ms) and every ordinary tempo are graded as before.
  // The reference is the shorter of the note interval and the beat (the click): long notes under a clicking beat are
  // timed against the beat, so a slow chord drill is not loosened by its long notes.
  if (!opts.thresholds && Math.min(ioiMs, beatMs) >= SLOW_FROM_MS) th.sd = Math.max(th.sd, SLOW_SD_SHARE * Math.min(ioiMs, beatMs));

  const sdEvery = th.sd;
  if (opts.room) {
    th.sd = Math.max(th.sd, spreadRoom(opts.room, ioiMs, beatMs));
    th.cv = Math.max(th.cv, opts.room.cv);
    th.hands = Math.max(th.hands, opts.room.hands);
  }
  const chordLim = Math.max(25, opts.room?.chord ?? 0);

  // SPEC-TAKE-VERDICT §1 (owner 2026-12-23): THE error count of the take, note by note (verdict/count.ts), of the verdict's
  // own notes; the free keys that were a soft brush leave the take. A note at the wrong moment is an error, once: the time
  // measures below read the notes without an error only (§2: no second lock)
  const vIdx = exp.map((_, i) => i).filter(inV);
  const per0 = exp.map((e, i) => ({ exp: e, played: match[i] !== null ? played[match[i]!] : null, dev: dev[i], ok: ok[i] }));
  const vPer = lhOut ? vIdx.map((i) => per0[i]) : per0;
  const allFree = [...extra].sort((a, b) => played[a].on - played[b].on).map((j) => ({ pitch: played[j].pitch, on: played[j].on, vel: played[j].vel, beat: Math.max(0, beatAtMs(drill, played[j].on, bpm)) }));
  const freeKeys = lhOut ? allFree.filter((k) => k.pitch >= lhSplit) : allFree;
  const counted = takeErrors(vPer, freeKeys, { time: opts.rubato || !(beatMs > 0) ? null : { far: FAR_SDS * th.sd, sdLim: th.sd, beatMs } });
  const errors: TakeErrors = { ...counted, list: counted.list.map((e) => (e.i === undefined ? e : { ...e, i: vIdx[e.i], ...(e.with ? { with: e.with.map((k) => vIdx[k]) } : {}) })) };
  // (a comping hand that never decides the verdict is counted on its own: its part's credit reads it)
  const lIdx = lhOut ? exp.map((_, i) => i).filter((i) => !inV(i)) : [];
  const lhCount = lIdx.length ? takeErrors(lIdx.map((i) => per0[i]), allFree.filter((k) => k.pitch < lhSplit), { time: opts.rubato || !(beatMs > 0) ? null : { far: FAR_SDS * th.sd, sdLim: th.sd, beatMs } }) : null;
  const lhErrors: TakeErrors | undefined = lhCount ? { ...lhCount, list: lhCount.list.map((e) => (e.i === undefined ? e : { ...e, i: lIdx[e.i], ...(e.with ? { with: e.with.map((k) => lIdx[k]) } : {}) })) } : undefined;
  const inError = errorNotes(errors);
  const nExp = vIdx.length;
  const accuracy = errors.share;
  // what was played and is not written, and what is written and was not found, each on its own (never added up: a key
  // played instead of a note is in both, and one error)
  const wrong = freeKeys.length - errors.brushes.length;
  const missing = vIdx.filter((i) => !ok[i]).length;
  // Played-only notes (not in the score): where and what, for the small ✕ above the staff (COURSE-FEEDBACK-UI §4.1).
  const brushed = new Set(errors.brushes.map((j) => freeKeys[j]));
  const extras = allFree.filter((k) => !brushed.has(k)).map(({ pitch, on, beat }) => ({ pitch, on, beat }));
  // (the verdict's timing reads the verdict's notes only, without the errors; perNote keeps every note's own deviation)
  const vdev = dev.map((d, i) => (inV(i) ? d : null));
  const good = (i: number): boolean => inV(i) && !inError.has(i);
  const devs = vdev.filter((d, i): d is number => d !== null && good(i));
  const timingMean = devs.length ? mean(devs) : null;
  // PIANO_AUDIT A4: the SD over the onsets (a chord's notes are one onset, at their mean), not over the notes (sample SD,
  // n − 1: a drill of 3–5 chords has only that many onsets)
  const timingSD = onsetSpread(per0, (i) => !good(i)).sd;

  // Evenness: IOI ratio (played ÷ written) per hand, CV of the ratios.
  const ioiRatio: (number | undefined)[] = exp.map(() => undefined);
  const glitches: number[] = [];
  let hesitations = 0;
  // SPEC-SCALE-SWITCHING §5.3: the bar notes of a switch drill (switch-wait owns their delays, not the crossing glitch)
  // and each hand's median played IOI (the delay floor)
  const swBeats = drill.switches?.length ? new Set(drill.switches.map((s) => Math.round(s.beat * 1e4))) : null;
  const medIoiMs: Partial<Record<Hand, number>> = {};
  const cv: Record<Hand, number | null> = { R: null, L: null };
  // the measures below read the right notes only (SPEC-TAKE-VERDICT §2): a note counted as an error is no stop, no uneven
  // finger and no torn chord on top of it
  const mGood = match.map((j, i) => (inError.has(i) ? null : j));
  let ioiCv: number | null = null;
  const series: Record<Hand, Onset[]> = {
    R: onsetsOf(drill, bpm, 'R', mGood, played, expT),
    L: onsetsOf(drill, bpm, 'L', mGood, played, expT),
  };
  type Ioi = { r: number; o: Onset; prev: Onset };
  const ioisOf = (os: Onset[]): Ioi[] => os.slice(1).flatMap((b, k) => {
    const a = os[k];
    return a.on === null || b.on === null || b.t - a.t <= 0 ? [] : [{ r: (b.on - a.on) / (b.t - a.t), o: b, prev: a }];
  });
  for (const h of (lhOut ? ['R'] : ['R', 'L']) as Hand[]) {
    const os = series[h];
    // (each note's own IOI ratio, an error's too: the marks on the staff and the bars the player stopped in)
    const all = inError.size ? ioisOf(onsetsOf(drill, bpm, h, match, played, expT)) : ioisOf(os);
    const medAll = all.length >= 2 ? median(all.map((x) => x.r)) : 0;
    if (all.length >= 2) for (const x of all) for (const i of x.o.idx) ioiRatio[i] = medAll > 0 ? x.r / medAll : 1;
    // a stop beside the errors: the wait moved everything after it (one note late, or early, with its neighbours in place is
    // that note's error and no stop)
    const slow = (opts.voice ? VOICE_TIMING.hesitation : 1.5) * Math.sqrt(tolK);
    const isGood = (o: Onset) => !o.idx.some((i) => inError.has(i));
    if (inError.size && medAll > 0)
      all.forEach((x, k) => {
        if (x.r / medAll <= slow || (isGood(x.o) && isGood(x.prev))) return;
        const over = (y: Ioi | undefined, next: boolean) => (y && (next ? y.prev === x.o : y.o === x.prev) ? (y.r / medAll - 1) * (y.o.t - y.prev.t) : null);
        const wait = (x.r / medAll - 1) * (x.o.t - x.prev.t);
        const after = over(all[k + 1], true);
        const before = over(all[k - 1], false);
        if (after === null || after <= -wait / 2 || (before !== null && before <= -wait / 2)) return;
        hesitations++;
      });
    const rs = ioisOf(os);
    if (rs.length < 2) continue;
    const med = median(rs.map((x) => x.r));
    medIoiMs[h] = median(rs.map((x) => x.o.on! - x.prev.on!));
    const fingered = os.some((o) => o.idx.some((i) => exp[i].finger !== undefined));
    for (const x of rs) {
      const rel = med > 0 ? x.r / med : 1;
      if (rel > slow) hesitations++;
      // Thumb crossings are a keyboard idea: on fretted instruments finger 1 is the index (guitar audit 2026-11-17).
      // SPEC-SCALE-SWITCHING §5.3: never at a switch's bar note (no double counting with switch-wait).
      if (goal.evenness && rel > 1.15 && !isFretted(drill) && !(swBeats && swBeats.has(Math.round(x.o.beat * 1e4)))) {
        const thumb = !fingered || x.o.idx.some((i) => exp[i].finger === 1) || x.prev.idx.some((i) => exp[i].finger === 1);
        if (thumb) glitches.push(x.o.idx[0]);
      }
    }
    {
      // The spread of the IOI errors in ms against the mean IOI (PIANO_AUDIT A1). For even notes this is the IOI CV;
      // in dotted / mixed rhythms a short note's error no longer weighs 3× (the old ratio CV failed a steady dotted take).
      const dts = rs.map((x) => x.o.t - x.prev.t);
      const errs = rs.map((x, k) => x.r * dts[k] - med * dts[k]);
      const c = sd(errs) / (med * mean(dts));
      if (goal.evenness) cv[h] = c;
      else if (rs.length >= 8) ioiCv = Math.max(ioiCv ?? 0, c);
    }
  }

  // Hands together: Δ = RH − LH at shared onsets.
  let handsMean: number | null = null;
  let handsAbs: number | null = null;
  {
    const lmap = new Map(series.L.map((o) => [Math.round(o.beat * 1e4), o]));
    const ds: number[] = [];
    for (const o of series.R) {
      const l = lmap.get(Math.round(o.beat * 1e4));
      if (l && o.on !== null && l.on !== null) ds.push(o.on - l.on);
    }
    if (ds.length) {
      handsMean = mean(ds);
      handsAbs = mean(ds.map(Math.abs));
    }
  }

  // Chord spread within one hand.
  let chordSpread: number | null = null;
  {
    const g = new Map<string, number[]>();
    exp.forEach((n, i) => {
      if (n.chordId === undefined || match[i] === null || !good(i)) return;
      const k = `${n.chordId}:${n.hand}`;
      const a = g.get(k) ?? [];
      a.push(played[match[i]!].on);
      g.set(k, a);
    });
    for (const ons of g.values()) if (ons.length >= 2) chordSpread = Math.max(chordSpread ?? 0, Math.max(...ons) - Math.min(...ons));
  }

  // Velocities (each played note once).
  const seen = new Set<number>();
  const vel: { v: number; accent: boolean; i: number }[] = [];
  exp.forEach((n, i) => {
    const j = match[i];
    if (j === null || seen.has(j)) return;
    seen.add(j);
    vel.push({ v: played[j].vel, accent: !!n.accent, i });
  });
  const velMean = vel.length ? mean(vel.map((x) => x.v)) : null;
  // evenness of touch (SPEC-TAKE-VERDICT §3.3): each note against its voice's own line; what is written louder is no fault
  const tl = pianoTouch(drill, opts.mic) && vel.some((x) => x.v !== vel[0].v) ? touchLine(exp.map((n, i) => ({ beat: n.beat, pitch: n.pitch, hand: n.hand, vel: match[i] === null ? null : played[match[i]!].vel, marked: !!n.accent || !!n.sub, zone: n.dynMark })), drill.meter || 4) : null;
  const plain = vel.filter((x) => !x.accent).map((x) => x.v);
  const shaped = goal.dynamics === 'cresc' || goal.dynamics === 'dim-cresc' || goal.dynamics === 'terraced' || goal.dynamics === 'voicing';
  const velSD = plain.length >= 3 && !shaped ? sd(plain) : null;
  const lvl = levelOf(goal.dynamics);
  let bandHit: number | null = null;
  if (lvl && vel.length) {
    const [lo, hi] = velocityBand(lvl, cal);
    bandHit = vel.filter((x) => x.v >= lo && x.v <= hi).length / vel.length;
  }
  let slope: number | null = null;
  let r2: number | null = null;
  let crescRange = 0;
  if (goal.dynamics === 'cresc') {
    const hand: Hand = exp.some((n) => n.hand === 'R') ? 'R' : 'L';
    const os = series[hand];
    let peak = 0;
    os.forEach((o, k) => {
      if (exp[o.idx[0]].pitch > exp[os[peak].idx[0]].pitch) peak = k;
    });
    const pts: [number, number][] = [];
    os.forEach((o, k) => {
      const j = match[o.idx[0]];
      if (j !== null) pts.push([k <= peak ? k : 2 * peak - k, played[j].vel]);
    });
    if (pts.length >= 3) {
      const mx = mean(pts.map((p) => p[0]));
      const my = mean(pts.map((p) => p[1]));
      const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
      const sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
      const syy = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0);
      slope = sxx > 0 ? sxy / sxx : 0;
      r2 = sxx > 0 && syy > 0 ? (sxy * sxy) / (sxx * syy) : 0;
      const xs = pts.map((p) => p[0]);
      crescRange = slope * (Math.max(...xs) - Math.min(...xs));
    }
  }
  let accentGap: number | null = null;
  {
    const a = vel.filter((x) => x.accent).map((x) => x.v);
    if (a.length && plain.length) accentGap = mean(a) - mean(plain);
  }

  // Articulation: key overlap (legato) and duration ratio (staccato / portato). MEASUREMENT-AUDIT B10: per hand (one
  // hand detached under a legato one no longer hides in a pooled median), and the legato overlap limit scales with the
  // tempo — ≤ 25 % of the hand's IOI, never below 60 ms (slow legato with an 80 ms overlap is musically fine).
  let kot: number | null = null;
  let kdr: number | null = null;
  const artBy: { hand: Hand; kot: number; kdr: number; ioi: number }[] = [];
  if (goal.articulation) {
    for (const h of ['R', 'L'] as Hand[]) {
      const os = series[h].filter((o) => o.idx.length === 1);
      const kots: number[] = [];
      const kdrs: number[] = [];
      const iois: number[] = [];
      for (let k = 1; k < os.length; k++) {
        const ja = mGood[os[k - 1].idx[0]];
        const jb = mGood[os[k].idx[0]];
        if (ja === null || jb === null) continue;
        const a = played[ja];
        const b = played[jb];
        if (a.off === null || b.on <= a.on) continue;
        kots.push(a.off - b.on);
        kdrs.push((a.off - a.on) / (b.on - a.on));
        iois.push(b.on - a.on);
      }
      if (kots.length) artBy.push({ hand: h, kot: median(kots), kdr: median(kdrs), ioi: median(iois) });
    }
    // the worse hand for the goal stands for the take (the metrics keep one number)
    const badness = (x: (typeof artBy)[number]) => (goal.articulation === 'legato' ? (x.kot < 0 ? -x.kot / 10 : x.kot / legatoOverlapLimit(x.ioi)) : goal.articulation === 'staccato' ? x.kdr / 0.5 : x.kdr < 0.6 ? (0.6 - x.kdr) / 0.1 : x.kdr > 0.8 ? (x.kdr - 0.8) / 0.1 : 0);
    const w = artBy.reduce<(typeof artBy)[number] | null>((m, x) => (!m || badness(x) > badness(m) ? x : m), null);
    if (w) {
      kot = w.kot;
      kdr = w.kdr;
    }
  }

  // Hand independence (k-indep): held notes kept down; a different touch per hand.
  let holdShort = 0;
  let holdN = 0;
  if (goal.holds && !opts.mic) {
    exp.forEach((n, i) => {
      const j = match[i];
      if (!n.hold || j === null || played[j].off === null) return;
      holdN++;
      const need = goal.holds! * n.dur * beatMs;
      if (played[j].off! - played[j].on < need) holdShort++;
    });
  }
  const handArt: { hand: Hand; art: 'legato' | 'staccato' | 'portato'; kot: number | null; kdr: number | null }[] = [];
  if (goal.handArt) {
    for (const h of ['R', 'L'] as Hand[]) {
      const art = goal.handArt[h];
      if (!art) continue;
      const os = series[h].filter((o) => o.idx.length === 1);
      const kots: number[] = [];
      const kdrs: number[] = [];
      for (let k = 1; k < os.length; k++) {
        const ja = mGood[os[k - 1].idx[0]];
        const jb = mGood[os[k].idx[0]];
        if (ja === null || jb === null) continue;
        const a = played[ja];
        const b = played[jb];
        if (a.off === null || b.on <= a.on) continue;
        kots.push(a.off - b.on);
        kdrs.push((a.off - a.on) / (b.on - a.on));
      }
      handArt.push({ hand: h, art, kot: kots.length ? median(kots) : null, kdr: kdrs.length ? median(kdrs) : null });
    }
  }

  // Chord tones on the beats (harmony of a bar = the chord-tone pitch classes written in that bar).
  let chordToneOnBeats: number | null = null;
  if (goal.chordTonesOnBeats) {
    const meter = drill.meter || 4;
    const barSet = new Map<number, Set<number>>();
    for (const n of exp)
      if (n.chordTone) {
        const b = Math.floor(n.beat / meter + EPS);
        const s = barSet.get(b) ?? new Set<number>();
        s.add(mod12(n.pitch));
        barSet.set(b, s);
      }
    const req = new Map<string, ExpNote>();
    for (const n of exp) if (n.chordTone && Math.abs(n.beat - Math.round(n.beat)) < EPS) req.set(`${Math.round(n.beat)}:${n.hand}`, n);
    let hit = 0;
    for (const n of req.values()) {
      const tt = expTimeMs(drill, n.beat, bpm);
      const cands = played.filter((p) => Math.abs(p.on - tt) <= beatMs / 4);
      if (!cands.length) continue;
      const best = cands.reduce((a, b) => (Math.abs(b.pitch - n.pitch) < Math.abs(a.pitch - n.pitch) ? b : a));
      if (barSet.get(Math.floor(n.beat / meter + EPS))?.has(mod12(best.pitch))) hit++;
    }
    if (req.size) {
      chordToneOnBeats = hit / req.size;
    }
  }

  // Voice leading between successive chords (the hand that carries the voicing).
  let voiceLeading: number | null = null;
  let expVL = 0;
  if (goal.chordSets?.length && !lhOut) {
    const cnt: Record<Hand, number> = { R: 0, L: 0 };
    for (const n of exp) if (n.chordId !== undefined) cnt[n.hand]++;
    const vh: Hand = cnt.R >= cnt.L ? 'R' : 'L';
    const ids = [...new Set(exp.filter((n) => n.chordId !== undefined).map((n) => n.chordId!))];
    // (a chord with a note error is counted there: its motion is not judged on top of it)
    const byId = ids.map((id) => exp.map((n, i) => ({ n, i })).filter((x) => x.n.chordId === id && x.n.hand === vh));
    const playedV = byId.map((g) => (g.some((x) => inError.has(x.i)) ? [] : g).filter((x) => match[x.i] !== null).map((x) => played[match[x.i]!].pitch));
    const expV = byId.map((g) => g.map((x) => x.n.pitch));
    const d: number[] = [];
    const de: number[] = [];
    for (let k = 1; k < byId.length; k++) {
      // the written and the played motion over the same steps: a step into a group with none of this hand's notes moves
      // nothing in either (it counted as 0 written but was left out of the played mean)
      if (!expV[k - 1].length || !expV[k].length) continue;
      de.push(vlDistance(expV[k - 1], expV[k]));
      if (playedV[k - 1].length && playedV[k].length) d.push(vlDistance(playedV[k - 1], playedV[k]));
    }
    if (d.length) voiceLeading = mean(d);
    if (de.length) expVL = mean(de);
  }

  const perNote: NoteResult[] = exp.map((e, i) => {
    const r: NoteResult = {
      exp: e,
      played: match[i] !== null ? played[match[i]!] : null,
      dev: dev[i],
      ok: ok[i],
    };
    if (ioiRatio[i] !== undefined) r.ioiRatio = ioiRatio[i];
    return r;
  });
  for (const e of [...errors.list, ...(lhErrors?.list ?? [])])
    if (e.i !== undefined) {
      perNote[e.i].err = e.kind;
      if (e.kind === 'replaced' && e.got !== undefined) perNote[e.i].got = e.got;
    }
  // (the touch and the axes read what was right: an error is counted once)
  const perGood = inError.size ? perNote.map((r, i) => (inError.has(i) && r.played ? { ...r, played: null, dev: null } : r)) : perNote;
  // MEASUREMENT-AUDIT: the touch of the take (touch.ts): shapes, levels, fingers, lengths, drift, swing, pedal, chords.
  const touch: ReturnType<typeof analyzeTouch> = opts.live ? { report: { lines: [], marks: [], spans: [] }, factors: [], chordMedian: null } : touchOf(lhOut, inV, drill, bpm, perGood, cal, { mic: opts.mic, pedal: opts.pedal, rubato: opts.rubato, chordMs: opts.room?.chord, softPedal: opts.softPedal, frames: opts.frames, velMap: opts.velMap }, expT, swingMeasured ? { ratio: swingMeasured.ratio, sd: swingMeasured.sd, band: sBand } : null);
  // B12: the IOI ratio per note (computed for evenness) marks the hesitations on the staff, note by note.
  const hesLim = (opts.voice ? VOICE_TIMING.hesitation : 1.5) * Math.sqrt(tolK);
  ioiRatio.forEach((x, i) => {
    if (x !== undefined && x > hesLim && !touch.report.marks.some((m) => m.i === i)) touch.report.marks.push({ i, mark: 'gap' });
  });
  // SPEC-VARIATIONS v2 §5.1 / SPEC-LEVELS-BY-COMBINATION §6A.2 (R7): a variation take's axes, one verdict each; a missed
  // measured axis is a factor over the clean limit, so the take is clean only when the notes, the tempo and every axis are met
  // the learner's own on-beat placement on a plain MIDI take: the session's time-feel baseline (one shared measure)
  const beatPlace = !opts.mic && !drill.goal.expr?.length && !drill.goal.improv ? tfBaseline(placeRaws(perNote, bpm), bpm) : undefined;
  const axes = drill.goal.expr?.length ? gradeAxes(drill, perGood, cal, { bpm, mic: opts.mic, pedal: opts.pedal, swing: swingMeasured ? { ratio: swingMeasured.ratio, sd: swingMeasured.sd } : null, drift: touch.report.drift ?? null }) : undefined;
  for (const v of axes ?? [])
    if (v.n === 1 && !v.ok) {
      const { got, aim } = lineAim(v.line);
      touch.factors.push({ sev: 1 + Math.max(0.05, v.sev), en: got.en, he: got.he, ...(aim ? { aim } : {}) });
    }
  // The piano by microphone on a touch goal it can hear (micTouch.ts) but without the sound's energy: not measured.
  if (opts.mic && !opts.frames && micTouchGoal(drill)) touch.factors.push({ sev: 2, en: MT.micFew.en, he: MT.micFew.he });

  // Factors (severity > 1 = misses the goal; ≤ 1.5 = almost).
  const F: Factor[] = [...touch.factors];
  const pct = (x: number) => r1(x * 100);
  let topAdvice = false;
  // SPEC-TAKE-VERDICT §2: a note error is counted in the accuracy; the notes the exercise is about are read once more, at the
  // same 95 % (SPEC-FOCUS-NOTES, verdict/keyNotes.ts): a miss there keeps the take from clean, never from "almost".
  const written0 = keyFault(perNote, {
    name: (p) => noteName(drill, p),
    where: (b) => barWhere(drill, b),
    graces: ga.graces.missed,
    ...(goal.pairVoicing?.length ? { pairs: pairVoicingMisses(exp, goal.pairVoicing, (i) => (match[i] !== null ? played[match[i]!].pitch : null)) } : {}),
  });
  // (a take with more than a slip or two (a chord is one) at the wrong moment ran loose as a whole; the spread of ALL its notes says how loose:
  // its line, and the size of the tempo's drop, step.ts missGrade. Never the verdict, which counts those notes as errors)
  const lateN = errors.list.filter((e) => e.kind === 'time').length;
  const lateOnsets = new Set(errors.list.flatMap((e) => (e.kind === 'time' ? [Math.round(e.beat * 1e4)] : []))).size;
  const rawSD = lateOnsets > Math.max(2, errorsAllowed(nExp)) ? (onsetSpread(per0, (i) => !inV(i)).sd ?? 0) : 0;
  const looseSev = rawSD / th.sd;
  // a take that ran loose as a whole is named by its time, measured against the limit (owner 2026-12-11), not by one of its notes
  const loose = looseSev > 1 && lateN * 2 > errors.n ? rawSD : null;
  const said = loose !== null ? null : errorsSay(errors, { name: (p) => noteName(drill, p), where: (b) => barWhere(drill, b), ...(cal?.uncal ? { uncal: true } : {}) });
  if (said) errors.say = said;
  const noteF: Factor | null = loose !== null ? { notes: true, sev: 1 + (errors.n / Math.max(1, nExp)) * 20, ...spreadSay(loose), aim: { en: `under ${Math.round(th.sd)} ms`, he: `מתחת ל־${Math.round(th.sd)} ms` } } : said ? { notes: true, sev: 1 + (errors.n / Math.max(1, nExp)) * 20, ...said.line, aim: said.aim } : null;
  // Where the errors gather (a section of the tune, another register): the line of a take whose notes are not clean, no measure.
  const gathered: Factor[] = [];
  // the timing factors (IOI evenness, onset SD, hands together): F[timing0, timing1)
  const timing0 = F.length;
  if (goal.evenness) {
    const fretted = isFretted(drill);
    if (cv.R !== null)
      F.push({
        sev: cv.R / th.cv,
        en: fretted ? `Uneven notes (${pct(cv.R)} %)` : `RH uneven (${pct(cv.R)} %)`,
        he: fretted ? `צלילים לא אחידים (${pct(cv.R)}%)` : `יד ימין לא אחידה (${pct(cv.R)}%)`,
        aim: { en: `under ${pct(th.cv)} %`, he: `מתחת ל־${pct(th.cv)}%` },
      });
    if (cv.L !== null)
      F.push({
        sev: cv.L / th.cv,
        en: fretted ? `Uneven notes (${pct(cv.L)} %)` : `LH uneven (${pct(cv.L)} %)`,
        he: fretted ? `צלילים לא אחידים (${pct(cv.L)}%)` : `יד שמאל לא אחידה (${pct(cv.L)}%)`,
        aim: { en: `under ${pct(th.cv)} %`, he: `מתחת ל־${pct(th.cv)}%` },
      });
    if (glitches.length >= 2)
      F.push({
        sev: 1.2,
        en: `Bumps at thumb crossings (${glitches.length})`,
        he: `קפיצות במעברי אגודל (${glitches.length})`,
        aim: { en: `at most 1`, he: `לכל היותר 1` },
      });
  }
  if (timingSD !== null)
    F.push({
      sev: timingSD / th.sd,
      ...spreadSay(timingSD),
      aim: { en: `under ${Math.round(th.sd)} ms`, he: `מתחת ל־${Math.round(th.sd)} ms` },
    });
  if (goal.hands && handsAbs !== null) {
    const lead = (handsMean ?? 0) > 0 ? 'LH' : 'RH';
    const leadHe = (handsMean ?? 0) > 0 ? 'יד שמאל' : 'יד ימין';
    F.push({
      sev: handsAbs / th.hands,
      en: `Hands not together (${Math.round(handsAbs)} ms, ${lead} first)`,
      he: `הידיים לא יחד (${Math.round(handsAbs)} ms, ${leadHe} מקדימה)`,
      aim: { en: `under ${Math.round(th.hands)} ms`, he: `מתחת ל־${Math.round(th.hands)} ms` },
    });
  }
  const timing1 = F.length;
  // B4: chord spread is graded in touch.ts (the median and the share rolled, each rolled chord marked); by microphone
  // (no touch) the old limit on the widest chord stays.
  if (chordSpread !== null && !pianoTouch(drill, opts.mic))
    F.push({
      sev: chordSpread / chordLim,
      en: `Chord notes not together (${Math.round(chordSpread)} ms)`,
      he: `צלילי האקורד לא יחד (${Math.round(chordSpread)} ms)`,
      aim: { en: `under ${chordLim} ms`, he: `מתחת ל־${chordLim} ms` },
    });
  if (lvl) {
    if (velSD !== null)
      F.push({
        sev: velSD / th.vsd,
        en: `Loudness uneven, by about ${r1(velSD)}`,
        he: `עוצמה לא אחידה, בערך ${r1(velSD)}`,
        aim: { en: `under ${r1(th.vsd)}`, he: `מתחת ל־${r1(th.vsd)}` },
      });
    if (bandHit !== null) {
      // E4: which way it missed (getting faster by getting louder reads "too loud for p").
      const [blo, bhi] = velocityBand(lvl, cal);
      const vMed = vel.length ? Math.round(median(vel.map((x) => x.v))) : null;
      const loud = vMed !== null ? vMed >= blo : true;
      const txt = bandHit >= 0.85 ? MT.levelOk(lvl) : loud ? MT.tooLoud(lvl) : MT.tooSoft(lvl);
      // owner 2026-12-11: the measured velocity and the band it should be in ("Too loud for p: velocity 78; aim 34–64")
      F.push({
        sev: (1 - bandHit) / 0.15,
        en: vMed !== null ? `${txt.en}: velocity ${vMed}` : `${txt.en} (${pct(bandHit)}% in band)`,
        he: vMed !== null ? `${txt.he}: עוצמה ${vMed}` : `${txt.he} (${pct(bandHit)}% בטווח)`,
        aim: { en: `${Math.round(blo)}–${Math.round(bhi)}`, he: `${Math.round(blo)}–${Math.round(bhi)}` },
      });
    }
  }
  // MEASUREMENT-AUDIT G2: the crescendo / diminuendo halves are graded in touch.ts; the old one-line fit stays only when
  // touch could not run (nothing measurable).
  if ((goal.dynamics === 'cresc' || goal.dynamics === 'dim-cresc') && r2 !== null && !touch.report.shape && !opts.mic) {
    F.push({
      sev: Math.max((1 - r2) / 0.2, 40 / Math.max(1, crescRange)),
      // (nothing changed at all: said so, never a bare zero)
      en: crescRange < 0.5 ? 'No crescendo: the loudness did not change' : `Crescendo not smooth: ${steadyShare(r2)} steady, a change of ${Math.round(crescRange)}`,
      he: crescRange < 0.5 ? 'אין קרשנדו: העוצמה לא השתנתה' : `הקרשנדו לא חלק: יציב ב־${steadyShare(r2)}, שינוי של ${Math.round(crescRange)}`,
      aim: { en: `80% steady, a change of 40 or more`, he: `יציב ב־80%, שינוי של 40 ומעלה` },
    });
  }
  // G7: voicing graded per chord in touch.ts when the take has voiced chords; the take mean otherwise (a melody over Alberti).
  if (accentGap !== null && !(goal.dynamics === 'voicing' && touch.report.lines.some((l) => l.id === 'voicing'))) {
    // (the flag on every chord's top is the voice that leads, no accent: verdict/topVoice.ts. Its amount is the one it had)
    const need = goal.dynamics === 'voicing' ? 10 : 15;
    const voicing = goal.dynamics === 'voicing' || topLeads(drill);
    const sev = accentGap <= 0 ? 3 : need / accentGap;
    // owner rule (no discouraging zeros): a gap that rounds to 0 is said in words, never "0 louder"
    const gap = Math.max(0, Math.round(accentGap));
    const under = Math.round(-accentGap);
    const top = Math.round(mean(vel.filter((x) => x.accent).map((x) => x.v)));
    // (owner 2026-12-24: at Levels 0-3 and in the level test it is said, and costs nothing)
    if (opts.topAdvice) topAdvice = sev > 1 && !(opts.mic && micUnmeasurable(drill).includes('dynamics'));
    else F.push(
      voicing
        ? {
            sev,
            // L-128: plain words, never a raw "(+0)" velocity gap; owner 2026-12-11: the gap measured and its aim
            en: gap > 0 ? `Top voice ${gap} louder` : under > 0 ? `Top voice ${under} softer than the rest` : `Top voice as loud as the rest (velocity ${top})`,
            he: gap > 0 ? `הקול העליון חזק ב־${gap}` : under > 0 ? `הקול העליון חלש מהשאר ב־${under}` : `הקול העליון חזק כמו השאר (עוצמה ${top})`,
            aim: { en: `${need} louder or more`, he: `חזק ב־${need} ומעלה` },
          }
        : {
            sev,
            en: gap > 0 ? `Accents ${gap} louder` : 'Accents not louder',
            he: gap > 0 ? `ההטעמות חזקות ב־${gap}` : 'ההטעמות לא חזקות מהשאר',
            aim: { en: `${need} louder or more`, he: `חזקות ב־${need} ומעלה` },
          },
    );
  }
  // B10: each hand on its own (the hand is named when both play); the legato overlap limit scales with the IOI.
  for (const x of artBy) {
    const two = artBy.length === 2;
    const hn = two ? `${x.hand === 'R' ? 'RH' : 'LH'}: ` : '';
    const hh = two ? `${x.hand === 'R' ? 'יד ימין' : 'יד שמאל'}: ` : '';
    if (goal.articulation === 'legato') {
      if (x.kot < 0)
        F.push({
          sev: -x.kot / 10,
          en: `${hn}Not legato (gaps ${Math.round(-x.kot)} ms)`,
          he: `${hh}לא לגאטו (רווחים של ${Math.round(-x.kot)} ms)`,
          aim: { en: `gaps under 10 ms`, he: `רווחים מתחת ל־10 ms` },
        });
      else
        F.push({
          sev: x.kot / legatoOverlapLimit(x.ioi),
          en: `${hn}Legato smudged (overlap ${Math.round(x.kot)} ms)`,
          he: `${hh}לגאטו מרוח (חפיפה ${Math.round(x.kot)} ms)`,
          aim: { en: `under ${Math.round(legatoOverlapLimit(x.ioi))} ms`, he: `מתחת ל־${Math.round(legatoOverlapLimit(x.ioi))} ms` },
        });
    }
    if (goal.articulation === 'staccato')
      F.push({
        sev: x.kdr / 0.5,
        en: `${hn}Staccato too long (${pct(x.kdr)}% of the gap)`,
        he: `${hh}סטקטו ארוך מדי (${pct(x.kdr)}%)`,
        aim: { en: `under 50%`, he: `מתחת ל־50%` },
      });
    if (goal.articulation === 'portato') {
      const off = x.kdr < 0.6 ? 0.6 - x.kdr : x.kdr > 0.8 ? x.kdr - 0.8 : 0;
      F.push({
        sev: off === 0 ? 0.5 : 1 + off / 0.1,
        en: `${hn}Portato length off (${pct(x.kdr)}%)`,
        he: `${hh}אורך הפורטטו לא מדויק (${pct(x.kdr)}%)`,
        aim: { en: `60–80%`, he: `60–80%` },
      });
    }
  }
  if (holdN > 0 && holdShort > 0) {
    // Borrowing: name the voice that let go (oblique motion — the other voices hold).
    const v = exp.find((n, i) => n.hold && n.vox !== undefined && match[i] !== null && played[match[i]!].off !== null && played[match[i]!].off! - played[match[i]!].on < goal.holds! * n.dur * beatMs)?.vox;
    F.push({
      sev: holdSev({ short: holdShort, n: holdN }),
      en: v !== undefined ? `${VOICE_EN[v]} didn't hold (${holdShort} of ${holdN} held notes let go early)` : holdLine({ short: holdShort, n: holdN }).en,
      he: v !== undefined ? `${VOICE_HE[v]} לא החזיק (${holdShort} מתוך ${holdN} צלילים מוחזקים שוחררו מוקדם)` : holdLine({ short: holdShort, n: holdN }).he,
      aim: { en: `all ${holdN} held`, he: `כל ה־${holdN} מוחזקים` },
    });
  }
  for (const ha of handArt) {
    const hn = ha.hand === 'R' ? 'RH' : 'LH';
    const hh = ha.hand === 'R' ? 'יד ימין' : 'יד שמאל';
    if (ha.art === 'legato' && ha.kot !== null && ha.kot < 0) F.push({ sev: -ha.kot / 10, en: `${hn} not legato (gaps ${Math.round(-ha.kot)} ms)`, he: `${hh} לא לגאטו (רווחים של ${Math.round(-ha.kot)} ms)`, aim: { en: 'gaps under 10 ms', he: 'רווחים מתחת ל־10 ms' } });
    if (ha.art === 'staccato' && ha.kdr !== null) F.push({ sev: ha.kdr / 0.5, en: `${hn} staccato too long (${pct(ha.kdr)}%)`, he: `${hh}: סטקטו ארוך מדי (${pct(ha.kdr)}%)`, aim: { en: 'under 50%', he: 'מתחת ל־50%' } });
  }
  if (voiceLeading !== null) {
    const lim = Math.max(1.5, expVL + 0.5);
    F.push({
      sev: voiceLeading / lim,
      en: `Voice leading jumpy (${r1(voiceLeading)} semitones per voice)`,
      he: `הובלת קולות קופצנית (${r1(voiceLeading)} חצאי טון לקול)`,
      aim: { en: `under ${r1(lim)}`, he: `מתחת ל־${r1(lim)}` },
    });
  }
  // PIANO_JAZZ: the free bars of a trade — inside the changes, and really played.
  const fs = freeStats(drill, bpm, played);
  // B5: an improvisation stage measures its own free bars (stageMeasure: in scale, gaps), so the trade's basics stay out
  if (fs && !goal.stage) {
    if (fs.thinBars > 0)
      F.push({
        sev: 1 + fs.thinBars,
        en: `Too few notes in your bars (${fs.thinBars} bar${fs.thinBars === 1 ? '' : 's'} nearly empty)`,
        he: `מעט מדי צלילים בתיבות שלכם (${fs.thinBars} תיבות כמעט ריקות)`,
        aim: { en: `every bar played`, he: `כל תיבה מנוגנת` },
      });
    if (fs.n >= 4 && fs.out > 0)
      F.push({
        sev: fs.out / fs.n / 0.15,
        en: `Notes outside the chords (${pct(fs.out / fs.n)}% of your line)`,
        he: `צלילים מחוץ לאקורדים (${pct(fs.out / fs.n)}% מהקו שלכם)`,
        aim: { en: `under 15%`, he: `מתחת ל־15%` },
      });
  }
  // AUDIT-DEPTH-3 C5: the improvised notes kept the rule cards (each broken card is a factor, worse the further off).
  const improv = improvChecks(drill, bpm, played0);
  for (const c of improv) {
    if (c.pass) continue;
    const need = cardNeed(c.card, drill.goal.improv?.pass);
    const share = c.total ? c.ok / c.total : 0;
    const nm = RULE_CARDS[c.card]?.name ?? { en: c.card, he: c.card };
    F.push({
      sev: 1.2 + Math.max(0, need - share) * 6,
      card: c.card,
      en: `Rule broken: ${nm.en} (${c.ok}/${c.total})`,
      he: `כלל לא נשמר: ${nm.he} (${c.ok}/${c.total})`,
      aim: { en: `${Math.round(need * 100)}% kept`, he: `${Math.round(need * 100)}% נשמרים` },
    });
  }
  // SPEC-PRACTICE-BY-SUBAREA §5.2 (B5): an improvisation stage's measures — what was played against the target
  const stageM = goal.stage
    ? measureStage(opts.lines?.length && !goal.stage.refs ? { ...goal.stage, refs: [...opts.lines] } : goal.stage, bpm, played0, drill.meter || 4, goal.improv?.licks, { ...(cal ? { velBand: { p: velocityBand('p', cal), f: velocityBand('f', cal) } } : {}), ...(opts.rawPlayed ? { rawPlayed: opts.rawPlayed } : {}), lick: todayLickSpans(drill, bpm, played0) })
    : null;
  if (stageM && goal.stage) for (const f of stageFactors(stageM, goal.stage, bpm)) F.push(f);
  // SPEC-FOCUS-NOTES: the mode asked or shown over each chord of an improvisation (a chord-tone pool shows no mode)
  const modes = modesNamed(drill).filter(() => !goal.stage || poolKindOf(goal.stage) === 'scale');
  const key = modes.length ? modeFault(goal.stage ? stageLine(goal.stage, bpm, played0) : improvNotes(drill, bpm, played0), modes, drill.meter || 4) : written0;
  // AUDIT-DEPTH-3 C8 (the whole tune): name the section whose written notes slipped (intro, head, head out, ending).
  const sections = goal.sections?.map((sec) => {
    const idx = exp.map((_, i) => i).filter((i) => exp[i].land === undefined && exp[i].beat >= sec.from - 1e-6 && exp[i].beat < sec.to - 1e-6);
    return { name: sec.name, ok: idx.filter((i) => ok[i]).length, total: idx.length };
  });
  for (const sec of sections ?? []) {
    if (!sec.total || notesClean(sec.ok / sec.total)) continue;
    gathered.push({
      sev: 1 + (0.95 - sec.ok / sec.total) * 8,
      en: `${sec.name.en}: ${sec.total - sec.ok} of ${sec.total} notes missed`,
      he: `${sec.name.he}: ${sec.total - sec.ok} מתוך ${sec.total} צלילים הוחמצו`,
      aim: { en: `under 5% missed`, he: `פחות מ־5% מוחמצים` },
    });
  }
  // Siskind / MTNA rubric (phraseOrg.ts): the phrasing of every improvised take is reported; goal.phrase and
  // goal.playRest turn it into a pass rule.
  const po = improvPhrasing(drill, bpm, played0);
  if (po && goal.phrase && !goal.phrase.pass.includes(po.report.band))
    F.push({
      sev: 1.4,
      en: `The line: ${PHRASE_BAND_NAME[po.report.band].en}. ${po.report.tip.en}`,
      he: `הקו: ${PHRASE_BAND_NAME[po.report.band].he}. ${po.report.tip.he}`,
      aim: { en: `${goal.phrase.pass.map((b) => PHRASE_BAND_NAME[b].en).join(' / ')}`, he: `${goal.phrase.pass.map((b) => PHRASE_BAND_NAME[b].he).join(' / ')}` },
    });
  const playRestMiss = !!po?.playRest && po.playRest.ok / Math.max(1, po.playRest.total) < 0.85;
  if (po?.playRest) {
    const sh = po.playRest.total ? po.playRest.ok / po.playRest.total : 0;
    if (sh < 0.85)
      F.push({
        sev: sh < 0.6 ? 2 : 1.4,
        en: `Play / rest pattern kept in ${po.playRest.ok} of ${countNoun(po.playRest.total, 'bars', 'en')}`,
        he: `תבנית הנגינה והמנוחה נשמרה ב־${po.playRest.ok} מתוך ${countNoun(po.playRest.total, 'תיבות', 'he')}`,
        aim: { en: `85% of bars`, he: `85% מהתיבות` },
      });
  }
  // Siskind's registers (soloPiano.ts, [PSJP-A]): a written note missed but its pitch class played an octave or two
  // away, near its beat — the voicing was played in the wrong register ("muddy" below C3, "thin" above G4).
  if (goal.register) {
    let low = 0;
    let high = 0;
    exp.forEach((e, i) => {
      if (ok[i]) return;
      const near = played.find((p) => p.pitch !== e.pitch && mod12(p.pitch) === mod12(e.pitch) && Math.abs(p.on - T[i]) <= beatMs / 2);
      if (!near) return;
      if (near.pitch < e.pitch) low++;
      else high++;
    });
    if (low + high > 0)
      gathered.push({
        sev: 1.3,
        en: low >= high ? `Too low (${low} notes): muddy — keep the 3rd and 7th between C3 and G4` : `Too high (${high} notes): thin — keep the 3rd and 7th between C3 and G4`,
        he: low >= high ? `נמוך מדי (${low} צלילים): עכור — טרצה וספטימה בין C3 ל־G4` : `גבוה מדי (${high} צלילים): דק — טרצה וספטימה בין C3 ל־G4`,
        aim: { en: `C3–G4`, he: `C3–G4` },
      });
  }
  if (hesitations > 0)
    F.push({
      sev: hesitations === 1 ? 1.4 : 2,
      en: `${hesitations} hesitation${hesitations === 1 ? '' : 's'}`,
      he: `${hesitations} היסוסים`,
      aim: { en: `no stops`, he: `בלי עצירות` },
    });
  // SPEC-SCALE-SWITCHING §5.2–§5.4: the switch measure. A wrong note is read from the played notes within ½ slot of the
  // written beat: the extras, and also a note the alignment paired with a neighbour (pitch mode matches within ±½ beat,
  // so a restart's tonic one 8th early is taken by the written tonic next to it); the other hand's note there is not one.
  const slot = 1 / Math.max(0.25, notesPerBeat(drill));
  const swm = drill.switches?.length
    ? (() => {
        const matchedAt = new Map<number, number>();
        match.forEach((j, i) => j !== null && matchedAt.set(j, exp[i].beat));
        const win = (slot / 2) * beatMs + 1e-6;
        // right here: matched within ½ slot (a match an 8th away is the neighbour's note, not this one)
        const okHere = (i: number) => ok[i] && match[i] !== null && Math.abs(played[match[i]!].on - T[i]) <= win;
        return measureSwitches(
        drill,
        {
          ok: okHere,
          at: (i) => {
            if (okHere(i)) return played[match[i]!].pitch;
            const t = T[i];
            const b = exp[i].beat;
            const near = played
              .map((p, j) => ({ p, j }))
              .filter(({ p, j }) => Math.abs(p.on - t) <= win && !(matchedAt.has(j) && Math.abs(matchedAt.get(j)! - b) < 1e-4))
              .sort((x, y) => Math.abs(x.p.pitch - exp[i].pitch) - Math.abs(y.p.pitch - exp[i].pitch) || Math.abs(x.p.on - t) - Math.abs(y.p.on - t));
            return near[0]?.p.pitch ?? (match[i] !== null ? played[match[i]!].pitch : null);
          },
          // (a bar note at the wrong moment is an error of the take, not a wait on top of it)
          rel: (i) => (inError.has(i) ? undefined : ioiRatio[i]),
          medMs: (h) => medIoiMs[h],
        },
        { mic: opts.mic },
        );
      })()
    : null;
  const wait = swm ? switchWait(swm) : null;
  if (wait) F.push(wait);

  // A2: by microphone every note sounds at velocity 64 with no release, so a loudness / articulation / pedal goal would
  // pass on the notes alone (an "even p" take "in band" at 64). Such a take is not measured and never passes.
  // (a loudness that is only advice does not need the keyboard)
  const unmeasured = opts.mic ? micUnmeasurable(drill).filter((x) => x !== 'dynamics' || !opts.topAdvice || !!goal.dynamics) : [];
  if (unmeasured.length)
    F.push({
      sev: 999,
      en: `Needs a MIDI keyboard: the microphone can't measure ${unmeasured.map((x) => ({ dynamics: 'loudness', articulation: 'key release', pedal: 'the pedal', voicing: 'which voicing you chose' })[x]).join(' or ')}`,
      he: `צריך מקלדת MIDI: המיקרופון לא מודד ${unmeasured.map((x) => ({ dynamics: 'עוצמה', articulation: 'שחרור קלידים', pedal: 'פדל', voicing: 'איזה קול בחרתם' })[x]).join(' או ')}`,
      aim: { en: `a MIDI keyboard`, he: `מקלדת MIDI` },
    });

  const timingF = F.slice(timing0, timing1);
  const timingFail = timingF.some((f) => f.sev > 1);
  const clean = notesClean(accuracy);
  const worst = F.reduce<Factor | null>((a, b) => (!a || b.sev > a.sev ? b : a), null);
  // THE verdict (verdict/bar.ts): the notes right, the worst other measure; a stop or a missed key note keeps it from clean
  const verdict: Verdict = verdictOf({ right: accuracy, errors, worst: worst?.sev ?? 0, faults: hesitations + key.faults });
  // A5 M1 / M9: the shape of the line, or the same line again, is the take's only fault (the notes right, every other measure and rule within its limit): slower is no cure
  const lineOnly = verdict !== 'clean' && !!stageM && clean && wrong === 0 && missing === 0 && hesitations === 0 && F.some((f) => f.sev > 1 && (f.id === 'shape' || f.id === 'novelty')) && F.every((f) => f.sev <= 1 || f.id === 'shape' || f.id === 'novelty');
  // the line of the notes, when they are what kept the take from clean: the closest name for the errors
  const noteWhy = clean ? null : gathered.reduce<Factor | null>((a, b) => (!a || b.sev > a.sev ? b : a), noteF);
  const led = noteWhy && !(worst && worst.sev > Math.max(1, noteWhy.sev)) ? noteWhy : worst;
  // what the exercise is about leads the line, unless another measure is over its limit
  const keyLed = verdict === 'almost' && !!key.faults && !(worst && worst.sev > 1);
  const graceMiss = ga.graces.total - ga.graces.ok;
  let why: { en: string; he: string } = { en: `Clean at ♩ = ${Math.round(bpm)}`, he: `נקי ב־${tempoMark(bpm, 'he', ' = ')}` };
  // (a grace left out where graces are not the subject: said, no more)
  if (verdict === 'clean' && graceMiss > 0)
    why = {
      en: `${why.en} — ${graceMiss === 1 ? 'a grace note was' : `${graceMiss} grace notes were`} left out: the small note just before the main one`,
      he: `${why.he} — ${graceMiss === 1 ? 'צליל חן אחד חסר' : `${graceMiss} צלילי חן חסרים`}: הצליל הקטן שלפני הצליל הראשי`,
    };
  // owner 2026-12-11 (no bare "not yet"): every non-pass why names what was measured, and `whyAim` what it should have
  // been (missWhy composes the one line); an "almost" with nothing over its limit names its closest factor
  let whyAim: { en: string; he: string } | undefined;
  if (keyLed) ((why = key.line!), (whyAim = AS_WRITTEN));
  else if (verdict !== 'clean' && led && led.sev > 0) ((why = { en: led.en, he: led.he }), (whyAim = led.aim));
  // Owner 2026-12-06 (L-143: "a little slower" after a take that rushed): a take that ran steadily ahead of the click (or
  // fell behind it) is named so — and when that was its only fault (every note right, nothing else missed), the coaches
  // hold the tempo (tempoRule noTempoPenalty): slowing down is not the cure for rushing.
  const drift = verdict !== 'clean' && timingFail && !opts.rubato && !opts.voice && !goal.improv ? onsetDrift(exp, T, vdev, th.sd, beatMs) : null;
  const driftOnly = !!drift && clean && hesitations === 0 && graceMiss === 0 && F.every((f) => timingF.includes(f) || f.sev <= 1 || /^(Rushed|Dragged|Speeding|Slowing)/.test(f.en));
  // (not calibrated: right notes whose time alone wavered count by their notes: noTempoPenalty)
  const timeAlone = !!cal?.uncal && verdict !== 'clean' && wrong === 0 && missing === 0 && hesitations === 0 && !key.faults && F.every((f) => f === noteF || timingF.includes(f) || f.sev <= 1 || /^(Rushed|Dragged|Speeding|Slowing)/.test(f.en));
  if (drift) {
    // owner 2026-12-11: how far, and the limit (the timing band's SD)
    const dms = Math.round(Math.abs(drift.ms));
    if (cal?.uncal) why = drift.dir === 'rush' ? { en: `Sped up by ${dms} ms`, he: `האצתם ב־${dms} ms` } : { en: `Slowed down by ${dms} ms`, he: `האטתם ב־${dms} ms` };
    else why = drift.dir === 'rush' ? { en: `Ahead of the click ${dms} ms`, he: `לפני הקליק ב־${dms} ms` } : { en: `Behind the click ${dms} ms`, he: `אחרי הקליק ב־${dms} ms` };
    whyAim = { en: `±${Math.round(th.sd)} ms`, he: `±${Math.round(th.sd)} ms` };
  }
  // Owner 2026-12-20 (dotted 3:1 played as 2:1, the tempo dropped 5 BPM a take): a dotted item whose pairs sit at another
  // ratio is named by it. The take is graded again with the pairs as played — clean or almost there, the ratio is the take's
  // only fault: it stays "not" (the pass rules are frozen), the line says the ratio, and the tempo holds (noTempoPenalty).
  const ratioFault = verdict !== 'clean' && dotMeasured && Math.abs(dotMeasured.ratio - dotMeasured.target) >= RATIO_TOL && dotMeasured.sd <= RATIO_SD ? dotMeasured : null;
  const ratioRe = ratioFault ? analyzeTake(drill, bpm, played0, cal, { ...opts, pairRatio: ratioFault.ratio }) : null;
  const ratioInfo = ratioFault
    ? (() => {
        const r = Math.max(0.02, Math.min(0.98, ratioFault.ratio));
        const ls = ratioFault.target > 0.5 ? r / (1 - r) : (1 - r) / r;
        const got = longShort(ls);
        const line = ls < 3 ? MT.dotShort(got, '3:1') : MT.dotLong(got, '3:1');
        return { ratio: ratioFault.ratio, target: ratioFault.target, only: !!ratioRe && (ratioRe.verdict === 'clean' || ratioRe.verdict === 'almost'), line, aim: { en: '3:1', he: '3:1' } };
      })()
    : null;
  if (ratioInfo?.only) ((why = ratioInfo.line), (whyAim = ratioInfo.aim));
  // Played review 2026-12-24 (an advanced player swung a bebop line written straight: "every note came late", and slower the next time): the
  // off-beats of a straight item all late by a swing's ratio (straightFeel.ts SWUNG_FROM), and the same take graded as swung is better.
  const pairs = verdict !== 'clean' && !opts.swungRegrade && !opts.live && !opts.rubato && !opts.voice && straightEighths(drill) ? measureSwing(drill, (i) => (match[i] !== null ? played[match[i]!].on : null)) : null;
  // (sure of it: a slight lilt whose loose timing carried the middle pair over the line is no swing)
  const swungAt = pairs && pairs.ratio / (1 - pairs.ratio) >= SWUNG_FROM && pairs.ratio <= SWUNG_MOST && pairs.sd <= SWUNG_SD && pairs.ratio - (2 * pairs.sd) / Math.sqrt(pairs.n) >= SWUNG_SURE ? pairs.ratio : null;
  const swungRe = swungAt !== null ? analyzeTake({ ...drill, swingRatio: swungAt }, bpm, played0, cal, { ...opts, swungRegrade: true }) : null;
  const swungInfo = swungRe && VERDICT_RANK[swungRe.verdict] > VERDICT_RANK[verdict] ? { ratio: swungAt!, only: swungRe.verdict === 'clean', line: MT.swungStraight(Math.round(100 * swungAt!)), aim: { en: 'straight eighths', he: 'שמיניות ישרות' } } : null;
  if (swungInfo) ((why = swungInfo.line), (whyAim = swungInfo.aim));
  // owner 2026-12-22: an improvisation stage's take says what happened and what to do, with the bars (improv/stageSay.ts);
  // the verdict, its factors and `why` stay the grader's
  const say = keyLed && goal.stage ? { line: { en: `${key.line!.en}. ${key.todo!.en}`, he: `${key.line!.he}. ${key.todo!.he}` }, aim: { en: 'the note of the mode', he: 'הצליל של המודוס' }, bars: key.at ?? [] } : goal.stage && !goal.stage.block && stageM && verdict !== 'clean' ? stageSay(drill, { bpm, played: played0, stage: stageM, worst: led && led.sev > 1 ? led : null, checks: improv, playRestMiss }) : null;
  // (nothing about playing slower keeps a rest: the tempo holds, noTempoPenalty)
  // SPEC-SCALE-SWITCHING §5.4: the coach line — the first named switch / change miss, else the wait, else the normal why
  let switchSaid: { en: string; he: string } | null = null;
  if (swm && verdict !== 'clean') {
    switchSaid = !clean || key.faults || F.some((f) => f.sev > 1 && f.en === WAIT_LINE.en) ? switchWhy(drill, swm) : null;
    if (switchSaid) ((why = switchSaid), (whyAim = AS_WRITTEN));
  }

  // An octave-shifted keyboard (small MIDI keyboards start an octave low or high): most expected notes have a played
  // note at their time, an exact number of octaves away — say so, instead of "everything wrong".
  const octaveShift = (() => {
    if (accuracy > 0.5 || nExp < 3) return undefined;
    const counts = new Map<number, number>();
    exp.forEach((e, i) => {
      if (ok[i]) return;
      const near = played.filter((p) => Math.abs(p.on - T[i]) <= Math.max(120, beatMs * 0.45));
      const d = near.map((p) => p.pitch - e.pitch).find((x) => x !== 0 && x % 12 === 0 && Math.abs(x) <= 24);
      if (d !== undefined) counts.set(d, (counts.get(d) ?? 0) + 1);
    });
    const best = [...counts.entries()].sort((x, y) => y[1] - x[1])[0];
    if (!best || best[1] < Math.max(3, nExp * 0.5)) return undefined;
    // FIXES-FROM-PRACTICE 13: a shifted keyboard moves both hands — one hand alone an octave off is the player's (octave.ts)
    const hands = (['R', 'L'] as const).filter((h) => exp.some((e) => e.hand === h));
    const offIn = (h: 'R' | 'L') => exp.filter((e, i) => e.hand === h && !ok[i] && played.some((p) => Math.abs(p.on - T[i]) <= Math.max(120, beatMs * 0.45) && p.pitch - e.pitch === best[0])).length;
    return hands.every((h) => offIn(h) >= 0.5 * exp.filter((e) => e.hand === h).length) ? best[0] : undefined;
  })();
  // L-127: one short line; the one-tap keyboard fix is the button under the staff (Drills OctaveFix)
  const octAim = { en: 'the written octave', he: 'האוקטבה הכתובה' };
  if (octaveShift !== undefined) ((why = octaveLine({ shift: octaveShift, scope: 'all', hand: null, bar: 1 })), (whyAim = octAim));
  // FIXES-FROM-PRACTICE 13 (owner 2026-12-02): the right notes in another octave — one hand, a stretch, or a whole take
  // that is not a keyboard shift (accuracy above half) — get a line naming it instead of "n wrong". MIDI only: the piano
  // microphone's pitch tracker makes octave errors of its own. The verdict is unchanged.
  const usedOk = new Set(match.filter((j, i): j is number => j !== null && ok[i]));
  const octave = octaveShift === undefined && verdict !== 'clean' && !opts.mic && !opts.voice && !drill.goal.improv ? octaveOff(exp, ok, T, played, usedOk, beatMs, drill.meter || 4) : null;
  if (octave) ((why = octave.line), (whyAim = octAim));
  // Owner 2026-12-06 (B major thirds: the left hand right but an octave high, and the tempo fell ♩88 → ♩72): a take that is
  // right except for a whole-take octave displacement (one hand or every hand) is graded again with those notes moved back.
  // Right there (clean or almost): one line naming it and where to start; the take stays not clean, the counts are the
  // moved-back grade's (never "34 missing"), and the coaches hold the tempo (tempoRule noTempoPenalty). MIDI only.
  const whole = verdict !== 'clean' && !opts.octaveRegrade && !opts.mic && !opts.voice && !drill.goal.improv ? wholeOctave(exp, ok, T, played, usedOk, beatMs) : null;
  // L-151 (owner 2026-12-06): a whole keyboard an octave off (both hands; with hands written an octave apart the matcher
  // pairs one hand's notes with the other's, so wholeOctave cannot see it) — graded again with every note moved back:
  // right there, the same "right notes, wrong octave" (not clean, no tempo penalty)
  const shiftBack = octaveShift !== undefined && verdict !== 'clean' && !opts.octaveRegrade && !opts.mic && !opts.voice && !drill.goal.improv
    ? analyzeTake(drill, bpm, played0.map((p) => ({ ...p, pitch: p.pitch - octaveShift })), cal, { ...opts, octaveRegrade: true })
    : null;
  const keyShift = shiftBack && (shiftBack.verdict === 'clean' || shiftBack.verdict === 'almost') ? shiftBack : null;
  const octRe = (() => {
    if (keyShift) return keyShift;
    if (!whole) return null;
    const moved = new Set(whole.moved.map((j) => played[j]));
    const m2 = analyzeTake(drill, bpm, played0.map((p) => (moved.has(p) ? { ...p, pitch: p.pitch - whole.shift } : p)), cal, { ...opts, octaveRegrade: true });
    return m2.verdict === 'clean' || m2.verdict === 'almost' ? m2 : null;
  })();
  const octOnly = keyShift && octaveShift !== undefined
    ? { shift: octaveShift, scope: 'all' as const, hand: null, bar: 1, line: octaveOnlyLine(octaveShift, null, startName(drill, exp[0].pitch)), only: true as const }
    : whole && octRe ? { shift: whole.shift, scope: whole.hand ? ('hand' as const) : ('all' as const), hand: whole.hand, bar: 1, line: octaveOnlyLine(whole.shift, whole.hand, startName(drill, exp[whole.first].pitch)), only: true as const } : null;
  if (octOnly) ((why = octOnly.line), (whyAim = octAim));
  // (a dotted item's pairs at another ratio and nothing else: the fault is the ratio, never half its notes "at the wrong moment")
  const regrade = octRe ?? (ratioInfo?.only ? ratioRe : null);
  // Owner 2026-12-06: not clean only on 1–2 wrong or missing notes, the rest of the take within "almost": no tempo penalty
  const slip = verdict === 'not' && !octOnly && errors.n >= 1 && errors.n <= 2 && hesitations <= 1 && F.every((f) => f.sev <= ALMOST_SEV);
  // L-134 (owner 2026-12-07): both hands asked, one hand left out (≤ ¼ of its notes played) and the other hand right on its
  // own (graded again on its notes alone: clean or almost) — another exercise played, not a miss: no tempo penalty
  const oneHand = verdict !== 'clean' && !octOnly && !opts.octaveRegrade && !opts.voice && !goal.improv ? (() => {
    for (const h of ['L', 'R'] as const) {
      const mine = exp.map((n, i) => (n.hand === h ? i : -1)).filter((i) => i >= 0);
      const rest = exp.filter((n) => n.hand !== h);
      if (mine.length < 2 || rest.length < 2) continue;
      if (mine.filter((i) => match[i] !== null).length > Math.floor(mine.length / 4)) continue;
      const other = h === 'L' ? 'R' : 'L';
      if (!rest.every((n) => n.hand === other)) continue;
      const m2 = analyzeTake({ ...drill, notes: rest, spec: { ...drill.spec, hands: other } }, bpm, played0, cal, { ...opts, octaveRegrade: true });
      if (m2.verdict === 'clean' || m2.verdict === 'almost') return { hand: h, played: m2.verdict };
    }
    return null;
  })() : null;

  // Pedalling drills: the changes (B5: kept per change for the marks); a clean take names the pedal.
  const pc = goal.pedal ? touch.report.pedal : undefined;
  const pedalOut = pc ? { ok: pc.filter((c) => c.ok).length, total: pc.length, pass: pc.length > 0 && pc.filter((c) => c.ok).length / pc.length >= 0.8 - 1e-9, perChange: pc } : null;
  if (pedalOut?.pass && verdict === 'clean' && graceMiss === 0) {
    const l = touch.report.lines.find((x) => x.id === 'pedal');
    if (l) why = l.text;
  }
  // SPEC-SOLO-PIANO §5.2 (shadow): the two-role independence check, on the onsets matched above (never the pitches)
  const indep = soloIndependence(drill, bpm, perNote, played0, opts, { handsAbs, cvL: cv.L, sdLim: th.sd, handsLim: th.hands });
  // SPEC-SOLO-PIANO v0.6 §10.2 item 3: the LH components' own note verdicts (two-hand instruments; never the voice)
  // (SPEC-LH-COMP-AXIS §4, red team H13: a stage take by microphone cannot tell the hands apart — the comping hand is not
  // measured and credits nothing)
  const micStage = !!opts.mic && !!goal.stage;
  const written = !opts.voice && !drill.sung && !micStage && twoHandsOn(drillInst(drill)) ? lhPartVerdicts(drill, perNote, lhErrors ?? errors) : null;
  // SPEC-IMPROV-FOLD §14.3: an improvisation take's free left hand (no written LH, no hand rule) is accompaniment: graded as
  // a bass line or voicings (lhAccomp), its verdict the take's LH part — the same solo-piano also-credit as a written LH
  const captured = goal.stage ? restMarked(drill, capturedNotes(goal.stage, bpm, played0, undefined, drill.notes)) : null;
  // (SPEC-LH-COMP-AXIS §4, red team H4: walking in 4 is graded on every beat)
  // (owner 2026-12-22: only where the left hand has its role — Solo piano, a tune's role; never in Improvisation)
  const lhAcc = goal.stage && servesLeftHand(drill.spec) && captured && !written && !opts.voice && !micStage && twoHandsOn(drillInst(drill)) && !drill.notes.some((n) => n.hand === 'L') ? lhAccomp(goal.stage, captured, bpm, drill.meter || 4, { beats: goal.stage.lhFree === 'line4' ? 'all' : 'strong' }) : null;
  // SPEC-LH-COMP-AXIS §4 (B2): a stage take that served a comping rung (or a stage-form voicing) credits that rung's one
  // part only, MIDI only: a written rung by its written notes (a silent hand: the part not clean), a walking rung by the
  // learner's own line — voicings played there are not the asked hand and credit nothing (red team H3)
  const lhServed = goal.stage?.lh && !goal.stage.lh.mic && !micStage && !opts.voice && !drill.sung && twoHandsOn(drillInst(drill)) ? goal.stage.lh : null;
  const rungCr = lhServed ? lhRungCredit(PIANO_LH, lhServed.v, lhServed.tier) : null;
  const lhMismatch = !!goal.stage?.lhFree && !!lhAcc && lhAcc.kind !== 'line';
  const rungPart = rungCr && (written || goal.stage?.lhFree) ? { [rungCr.part]: written ? written[rungCr.part] === true : !!lhAcc && !lhMismatch && lhAcc.part === rungCr.part && lhAcc.ok } : null;
  const parts = rungPart ?? written ?? (lhAcc ? { [lhAcc.part]: lhAcc.ok } : null);
  // §14.4: both hands, the left hand counted (a written stage LH whose part was clean, or a free one graded clean)
  const twoHand = !!goal.stage && !!captured?.some((n) => n.hand === 'R') && !!parts && Object.values(parts).some((v) => v === true);

  return {
    bpm,
    nps,
    accuracy: regrade ? regrade.accuracy : accuracy,
    errors: regrade?.errors ?? errors,
    ...(lhErrors ? { lhErrors } : {}),
    wrong: regrade ? regrade.wrong : wrong,
    missing: regrade ? regrade.missing : missing,
    timingMean,
    timingSD,
    ...(loose !== null ? { spread: loose } : {}),
    cvR: cv.R,
    cvL: cv.L,
    ...(ioiCv !== null ? { ioiCv } : {}),
    ...(tl ? { touchLine: { n: tl.n, dev: Math.round(tl.dev * 10) / 10, out: tl.out.length } } : {}),
    handsMean,
    handsAbs,
    chordSpread,
    velSD,
    velMean,
    bandHit,
    slope,
    r2,
    accentGap,
    kot,
    kdr,
    hesitations,
    glitches,
    chordToneOnBeats,
    voiceLeading,
    perNote,
    verdict,
    why,
    ...(whyAim && verdict !== 'clean' ? { whyAim } : {}),
    ...(say ? { say } : {}),
    ...(extras.length ? { extras } : {}),
    ...(errors.brushes.length ? { brushes: errors.brushes.map((j) => ({ pitch: freeKeys[j].pitch, on: freeKeys[j].on, beat: freeKeys[j].beat })) } : {}),
    ...(ga.graces.total ? { graces: ga.graces } : {}),
    // (it leads the line where nothing else does: a named switch says how it was missed)
    ...(key.of ? { key: { ...key, ...(keyLed && why === key.line ? { led: true as const } : {}) } } : {}),
    ...(octaveShift !== undefined ? { octaveShift } : {}),
    ...(slip ? { slip: true as const } : {}),
    ...(topAdvice && verdict === 'clean' ? { advice: TOP_ADVICE } : {}),
    ...(playRestMiss && verdict !== 'clean' ? { playRestMiss: true as const } : {}),
    ...(lineOnly ? { lineOnly: true as const } : {}),
    ...(oneHand ? { oneHand } : {}),
    // SPEC-CLIMB-SYNC §9.2a: the worst non-note factor (tempoRule missGrade sizes the drop by it and by the notes right)
    worst: Math.round(Math.max(worst?.sev ?? 0, looseSev) * 100) / 100,
    ...(touch.marksSev !== undefined ? { marksSev: Math.round(touch.marksSev * 100) / 100 } : {}),
    sdLim: sdEvery,
    ...(th.sd > sdEvery ? { sdRoom: th.sd } : {}),
    ...(timingFail || looseSev > 1 ? { timingFail: true as const } : {}),
    ...(drift ? { drift: { ms: Math.round(drift.ms), dir: drift.dir, only: driftOnly } } : {}),
    ...(ratioInfo ? { ratio: ratioInfo } : {}),
    ...(swungInfo ? { swung: swungInfo } : {}),
    ...(cal?.uncal ? { latUncal: true, ...(timeAlone ? { timeAlone: true as const } : {}) } : {}),
    ...(octOnly ? { octave: octOnly } : octave ? { octave: { shift: octave.shift, scope: octave.scope, hand: octave.hand, bar: octave.bar, line: octave.line } } : octaveShift !== undefined && verdict !== 'clean' ? { octave: { shift: octaveShift, scope: 'all' as const, hand: null, bar: 1, line: why } } : {}),
    ...(unmeasured.length ? { unmeasured } : {}),
    ...(sections ? { sections } : {}),
    // (an empty line is not a broken rule: with no note of the line, no card is reported)
    ...(drill.goal.improv ? { improv: stageM && stageM.notes === 0 ? [] : improv } : {}),
    ...(stageM ? { stage: stageM } : {}),
    // SPEC-IMPROV-FOLD: the take's every note with its rule verdict and hand (the transcript and the two-hand takes read it)
    ...(captured ? { captured } : {}),
    ...(lhAcc ? { lhAcc } : {}),
    ...(rungPart && lhServed ? { lhRung: lhServed.v } : {}),
    ...(goal.stage && drill.spec.lhComp ? { comped: true as const } : {}),
    ...(lhMismatch ? { lhMismatch: true as const } : {}),
    ...(twoHand ? { twoHand: true as const } : {}),
    // SPEC-LICKS-IN-IMPROV §3: the improvised line, for the lick search at the take boundary (not kept)
    ...(drill.goal.improv ? { improvLine: improvLineOf(drill, bpm, played0) } : {}),
    ...(drill.goal.improv ? (() => { const l = improvLandings(drill, bpm, played0); return l.length ? { landings: l } : {}; })() : {}),
    ...(po ? { phraseOrg: po.report } : {}),
    ...(po?.playRest ? { playRest: po.playRest } : {}),
    ...(touch.report.lines.length || touch.report.marks.length ? { touch: touch.report } : {}),
    ...(axes ? { axes } : {}),
    ...(beatPlace?.valid ? { beatPlace: { b: beatPlace.b, sd: beatPlace.sd, n: beatPlace.n, valid: true, bpm } } : {}),
    ...(touch.vel ? { vel: touch.vel } : {}),
    ...(pedalOut ? { pedal: pedalOut } : {}),
    ...(lvl && pianoTouch(drill, opts.mic) ? { vsdGraded: true } : {}),
    ...(swm ? { switch: swm } : {}),
    ...(indep ? { indep } : {}),
    ...(parts ? { parts } : {}),
  };
}

/**
 * SPEC-SOLO-PIANO §5.1–§5.2: the independence check of a piano take whose plan holds an LH part and an RH part (written, or
 * the free right hand above the split), timed. Never a written piece (`piece:`, §1.4: a written piece run credits
 * Repertoire only), an untimed take, the voice, guitar or bass. Shadow: nothing in the verdict reads it. Pure.
 */
export function soloIndependence(
  drill: Drill,
  bpm: number,
  per: readonly NoteResult[],
  played0: readonly PlayedNote[],
  opts: Pick<AnalyzeOpts, 'rubato' | 'voice'>,
  b: { handsAbs: number | null; cvL: number | null; sdLim: number; handsLim: number; lhSlots?: LhOnset[] },
): Independence | null {
  if (opts.rubato || opts.voice || drill.untimed || drill.rubatoOnly || drill.sung || !(bpm > 0)) return null;
  if (drill.itemId.startsWith('piece:') || !twoHandsOn(drillInst(drill))) return null;
  const hasL = !!b.lhSlots?.length || drill.notes.some((n) => n.hand === 'L');
  const hasR = drill.notes.some((n) => n.hand === 'R') || drill.freeAbove !== undefined;
  if (!hasL || !hasR) return null;
  const freeRh: RhOnset[] | undefined = drill.freeAbove !== undefined ? played0.filter((p) => p.pitch >= drill.freeAbove!).map((p) => ({ beat: Math.max(0, beatAtMs(drill, p.on, bpm)), on: p.on })) : undefined;
  const rt = roleTakeOf(per, { meter: drill.meter || 4, beats: drill.beats, beatMs: 60000 / bpm, handsAbs: b.handsAbs, cvL: b.cvL, sdLim: b.sdLim, handsLim: b.handsLim, ...(b.lhSlots ? { lhSlots: b.lhSlots } : {}), ...(freeRh ? { freeRh } : {}) });
  return rt ? independenceOf(rt) : null;
}

/** A take whose stage goal asks a time feel (behind / ahead / on the beat), or the session's on-the-beat baseline take
 *  (SPEC-VARIATION-STEPS §10). */
export const isFeelTake = (g: StageGoal): boolean => !!g.tfBaseline || !!g.constraints?.some((c) => c.card === 'behind' || c.card === 'ahead' || c.card === 'on-beat');
