// Rubato first (owner 2026-11-14; docs/AUDIT-CONTENT-THEORY.md §ה.3): a new technique item — scales too — is first
// played in free time, graded on the notes only (right notes, in order, the right hand); then once in quarter notes on a
// slow click (about one note a second); only then the item's own tempo and the tempo ladder. Free-time and quarter takes
// are measured but never count toward stars or the level (only measured tempo does). Pure.

import { barWhere, holdLine, holdSev, noteName, notesPerBeat, otherHandsNote } from './analyze';
import { notesClean, verdictOf } from '../verdict/bar';
import { asksOf } from '../verdict/keyTable';
import { takeErrors, withErr } from '../verdict/take';
import { errorsSay } from '../verdict/say';
import { keyFault } from '../verdict/keyNotes';
import { withOtherHand } from './otherHand';
import { onKit } from './events';
import type { Drill, ItemState, NoteResult, PlayedNote, TakeMetrics } from './types';
import { freeGraces } from './grace';
import { analyzeVoiceLeadTake } from './voiceLeadAnalyze';
import { analyzeHeldChoiceTake } from './ctFreeAnalyze';
import { analyzeRbrTake } from './rbrDrills';
import { isEchoCall } from './echoFree';
import { SLOW_START_BPM } from '../tempo/start';
import { FREE_PAUSE, measureSwitches, stretchSwitches, switchWhy } from './switchMeasure';

/** Clean free-time takes before the item moves into time. */
export const RUBATO_CLEAN = 2;
/** Clean quarter-note takes before the item's own tempo. */
export const QUARTERS_CLEAN = 1;
/** The quarter-note stage's tempo (♩): one note a second. */
/** The quarter-note stage's tempo (♩): one note a second. The engine's one slow start (tempo/start.ts), also a by-ear echo's first click. */
export const QUARTERS_BPM = SLOW_START_BPM;
/** A timed take this inaccurate offers a free-time take again. */
export const BACK_TO_RUBATO = 0.6;
/** Played notes within this many ms of each other are one chord (a slower split chord is joined by the alignment). */
const CLUSTER_MS = 60;

export type RubatoStage = 'free' | 'quarters';
export interface RubatoState {
  free: number;
  quarters: number;
  /** The player chose to go straight to tempo. */
  skipped?: boolean;
}

/** Items that have a free-time stage: played notes with a pitch to find (not drums, ear call-and-response, writing, improv, untimed note finding, singing). A by-ear echo (echoFree.ts: a call, then the same notes played back) is the one call-and-response that has it (owner 2026-12-21: AUDIT-BY-EAR §4.2 stage a). */
export function hasRubato(drill: Drill): boolean {
  // Time and groove drills (a band behind the take, a form to follow, a click on 2 & 4 / off-beats / fading) are about
  // the time itself: they stay timed.
  const timeDrill = !!drill.drums || !!drill.form || (drill.click !== undefined && drill.click !== 'all') || !!drill.tempoMap?.length;
  return !drill.untimed && !timeDrill && !onKit(drill) && (!drill.listen || isEchoCall(drill)) && !drill.write && !drill.drumWrite && drill.freeAbove === undefined && !drill.sung && drill.notes.length > 0;
}

/** A quarter-note version makes sense: faster than quarters, one plain meter, no tempo map / swing / eighth pulse. */
export function hasQuarters(drill: Drill): boolean {
  return !isEchoCall(drill) && notesPerBeat(drill) > 1.2 && !drill.tempoMap?.length && !drill.meters?.length && !drill.spec.swing && drill.pulse !== 8 && !drill.groups?.length && !drill.drums && !drill.form;
}

/**
 * The tempo steps the take screen's chips show (COURSE-FEEDBACK-UI §4.1): only the steps the item really has. An echo (a
 * call answered by playing it back) has the free answer and then its click, never a quarter-note step, so its chips are
 * free, then tempo; a timed-only item shows its tempo alone.
 */
export function tempoChipSteps(drill: Drill, o: { rubatoOnly?: boolean; noRubato?: boolean }): ('free' | 'quarters' | 'tempo')[] {
  if (o.rubatoOnly) return ['free'];
  if (o.noRubato || !hasRubato(drill)) return ['tempo'];
  return hasQuarters(drill) ? ['free', 'quarters', 'tempo'] : ['free', 'tempo'];
}

/** The stage a take of this item is in (null = its own tempo, the ladder as before). */
export function rubatoStage(st: ItemState | undefined, drill: Drill): RubatoStage | null {
  if (!hasRubato(drill)) return null;
  const r = st?.rubato;
  if (r?.skipped) return null;
  // Items played before 0.88 (takes at tempo already) keep their ladder.
  if (!r && st && st.takes > 0) return null;
  if ((r?.free ?? 0) < RUBATO_CLEAN) return 'free';
  if (hasQuarters(drill) && (r?.quarters ?? 0) < QUARTERS_CLEAN) return 'quarters';
  return null;
}

/** Stage-take times kept per item (ItemState.stageLog). */
export const STAGE_LOG_CAP = 30;

/** The state after one stage take (a clean take moves the stage on); `at` = the take's time (now by default). */
export function withStageTake(st: ItemState, stage: RubatoStage, m: TakeMetrics, at: string = new Date().toISOString()): ItemState {
  const r: RubatoState = { free: st.rubato?.free ?? 0, quarters: st.rubato?.quarters ?? 0 };
  if (m.verdict === 'clean') r[stage]++;
  return { ...st, rubato: r, last: at, stageLog: [...(st.stageLog ?? []), { at, ...(m.verdict === 'clean' ? { c: true as const } : {}) }].slice(-STAGE_LOG_CAP) };
}

export const skipRubato = (st: ItemState): ItemState => ({ ...st, rubato: { free: st.rubato?.free ?? 0, quarters: st.rubato?.quarters ?? 0, skipped: true } });

/** The same notes, one per beat: every onset stretched by the drill's notes-per-beat (so eighths become quarters). */
export function quartersDrill(drill: Drill): Drill {
  const k = notesPerBeat(drill);
  if (k <= 1) return drill;
  return {
    ...drill,
    notes: drill.notes.map((n) => ({ ...n, beat: n.beat * k, dur: n.dur * k })),
    beats: Math.ceil(drill.beats * k),
    spec: { ...drill.spec, perBeat: 1 },
    // SPEC-SCALE-SWITCHING §5.5: the switches and the windows move with the notes
    ...stretchSwitches(drill, k),
  };
}

// ───────────────────────────── grading a free-time take ─────────────────────────────

/** The written onsets in order: each a set of pitches sounding together (a chord, octaves, hands together). */
export function expectedGroups(drill: Drill): { beat: number; idx: number[] }[] {
  const by = new Map<number, number[]>();
  drill.notes.forEach((n, i) => {
    const k = Math.round(n.beat * 1e4);
    by.set(k, [...(by.get(k) ?? []), i]);
  });
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([k, idx]) => ({ beat: k / 1e4, idx }));
}

/** The played notes in order, clustered into onsets (notes struck together). */
export function playedGroups(played: PlayedNote[]): number[][] {
  const ps = [...played].sort((a, b) => a.on - b.on);
  const out: { at: number; idx: number[] }[] = [];
  ps.forEach((p) => {
    const i = played.indexOf(p);
    const last = out[out.length - 1];
    if (last && p.on - last.at <= CLUSTER_MS) last.idx.push(i);
    else out.push({ at: p.on, idx: [i] });
  });
  return out.map((g) => g.idx);
}

/** Is holding notes what the exercise is about? (A borrowing item holds its other voices too, but its point is the borrowed one, its key
 *  note: its holds are judged in time only.) */
export const holdsAsked = (d: Drill): boolean => !!d.goal.holds && !asksOf(d.spec.family, d.spec.kind).includes('borrowed');
/** The held notes let go early in free time: a held note still sounds when the last note written under it (as far as the item asks it to be
 *  held) is played. A note whose release was not heard is not judged. */
function freeHolds(d: Drill, per: readonly NoteResult[]): { short: number; n: number } {
  let short = 0;
  let n = 0;
  for (const r of per) {
    if (!r.exp.hold || !r.played || r.played.off === null) continue;
    const to = r.exp.beat + d.goal.holds! * r.exp.dur;
    const under = per.filter((x) => x.played && x.exp.beat > r.exp.beat + 1e-6 && x.exp.beat < to - 1e-6);
    if (!under.length) continue;
    n++;
    if (r.played.off < Math.max(...under.map((x) => x.played!.on))) short++;
  }
  return { short, n };
}

/**
 * Free-time grading: align the written onsets with the played ones in order (a weighted LCS — an onset scores the notes
 * it shares), so a wrong note, a skipped note or a restart costs only itself. Timing is not judged at all. A note of the
 * hand the staff only shows (otherHand.ts) is never wrong: the timed grade's own rule (analyze.ts otherHandsNote), its
 * place read from the notes around it.
 */
export const analyzeFree = (drill: Drill, played: PlayedNote[]): TakeMetrics => ({ ...freeGrade(drill, played), free: true });
function freeGrade(drill0: Drill, played: PlayedNote[]): TakeMetrics {
  const drill = withOtherHand(drill0);
  // Voice leading: any good voicing counts, not the written one — its own grader, each voicing when ready.
  if (drill.goal.vl) return analyzeVoiceLeadTake(drill, drill.startBpm, played, { rubato: true });
  // One note, many chords (your own chords): each chord when ready (ctFreeAnalyze.ts).
  if (drill.goal.ct) return analyzeHeldChoiceTake(drill, drill.startBpm, played, { rubato: true });
  // Reharm by rule: the chords fill the slots in order, each when ready (rbrDrills.ts).
  if (drill.goal.rbr) return analyzeRbrTake(drill, drill.startBpm, played, { rubato: true });
  const E = expectedGroups(drill);
  const P = playedGroups(played);
  const n = E.length;
  const m = P.length;
  // score[i][j]: best matched notes using E[0..i) and P[0..j). A written chord may take one played onset or two in a
  // row (hands a little apart, a rolled chord).
  const score: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const share = (i: number, js: number[]) => {
    const want = E[i].idx.map((k) => drill.notes[k].pitch);
    const got = new Set(js.flatMap((j) => P[j].map((k) => played[k].pitch)));
    return want.filter((p) => got.has(p)).length;
  };
  const multi = (i: number) => E[i].idx.length > 1;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const s1 = share(i - 1, [j - 1]);
      let best = Math.max(score[i - 1][j], score[i][j - 1], s1 ? score[i - 1][j - 1] + s1 : 0);
      if (j >= 2 && multi(i - 1)) {
        const s2 = share(i - 1, [j - 2, j - 1]);
        if (s2 > s1) best = Math.max(best, score[i - 1][j - 2] + s2);
      }
      score[i][j] = best;
    }
  // Walk back: which played onsets each written onset took.
  const take: (number[] | null)[] = new Array(n).fill(null);
  for (let i = n, j = m; i > 0 && j > 0; ) {
    const s1 = share(i - 1, [j - 1]);
    const s2 = j >= 2 && multi(i - 1) ? share(i - 1, [j - 2, j - 1]) : 0;
    if (s2 > s1 && score[i][j] === score[i - 1][j - 2] + s2) {
      take[i - 1] = [j - 2, j - 1];
      i--;
      j -= 2;
    } else if (s1 && score[i][j] === score[i - 1][j - 1] + s1) {
      take[i - 1] = [j - 1];
      i--;
      j--;
    } else if (score[i][j] === score[i - 1][j]) i--;
    else j--;
  }
  const usedPlayed = new Set<number>();
  const others = new Set<number>();
  const perNote: NoteResult[] = drill.notes.map((exp) => ({ exp, played: null, dev: null, ok: false }));
  E.forEach((g, i) => {
    const js = take[i];
    if (js === null) return;
    for (const k of g.idx) {
      const hit = js.flatMap((j) => P[j]).find((q) => played[q].pitch === drill.notes[k].pitch && !usedPlayed.has(q));
      if (hit === undefined) continue;
      usedPlayed.add(hit);
      perNote[k] = { exp: drill.notes[k], played: played[hit], dev: null, ok: true };
    }
  });
  // the same key played twice where one note is still open (E played as F, then the F): the note after it takes the later key, the
  // note before it the earlier one, so the key in the open note's place is free for it
  {
    const free = new Set(played.map((_, j) => j).filter((j) => !usedPlayed.has(j)));
    const line = perNote.map((r, k) => ({ r, k })).filter((x) => x.r.played).sort((a, b) => a.r.played!.on - b.r.played!.on);
    for (const open of perNote.filter((r) => !r.played)) {
      // (a note with a free key in its place already has what stands for it)
      const before = line.filter((x) => x.r.exp.beat < open.exp.beat - 1e-6).at(-1)?.r.played!.on ?? -Infinity;
      const after = line.find((x) => x.r.exp.beat > open.exp.beat + 1e-6)?.r.played!.on ?? Infinity;
      if ([...free].some((j) => played[j].on > before && played[j].on < after)) continue;
      for (const dir of [1, -1] as const) {
        const at = dir > 0 ? line.findIndex((x) => x.r.exp.beat > open.exp.beat + 1e-6) : line.filter((x) => x.r.exp.beat < open.exp.beat - 1e-6).length - 1;
        if (at < 0) continue;
        const { r, k } = line[at];
        const on = r.played!.on;
        const stop = line[at + dir]?.r.played!.on ?? dir * Infinity;
        const q = [...free].filter((j) => played[j].pitch === r.exp.pitch && (dir > 0 ? played[j].on > on && played[j].on < stop : played[j].on < on && played[j].on > stop)).sort((a, b) => dir * (played[a].on - played[b].on))[0];
        if (q === undefined) continue;
        const was = played.indexOf(r.played!);
        usedPlayed.delete(was);
        free.add(was);
        free.delete(q);
        usedPlayed.add(q);
        perNote[k] = { ...r, played: played[q] };
        line[at] = { r: perNote[k], k };
        break;
      }
    }
  }
  // Grace notes (grace.ts): a leftover note just before its main note, of the grace's pitch, is the grace — not wrong.
  const hitIdx = new Map(perNote.map((r, k) => [k, r.played ? played.indexOf(r.played) : -1]));
  const unused = new Set(played.map((_, j) => j).filter((j) => !usedPlayed.has(j)));
  const fg = freeGraces(drill, played, (k) => { const j = hitIdx.get(k) ?? -1; return j >= 0 ? j : null; }, unused);
  // the shown-only hand's notes leave the take; a pitch both hands write there is its note only when that hand was really
  // heard (half of its own pitches, and two: bothHands.ts otherHandHeard's line) — else it is the asked hand's repeat
  if (drill.along?.length) {
    const rest = [...unused].filter((j) => !fg.taken.has(j)).map((j) => ({ j, b: freeBeatAt(drill, perNote, played[j].on) }));
    const own = new Set(drill.notes.map((x) => x.pitch));
    const alone = drill.along.filter((x) => !own.has(x.pitch)).length;
    const heard = rest.filter(({ j }) => !own.has(played[j].pitch) && drill.along!.some((x) => x.pitch === played[j].pitch)).length;
    const spare = heard >= Math.max(2, Math.ceil(alone / 2));
    for (const { j, b } of rest) if (spare || !own.has(played[j].pitch)) if (otherHandsNote(drill, b, played[j].pitch, spare)) others.add(j);
  }
  // THE error count (docs/SPEC-TAKE-VERDICT.md §1), without a clock: a note can be out of order, never late; a free key stands
  // for a written note between the notes found around it
  const keys = [...unused].filter((j) => !fg.taken.has(j) && !others.has(j)).sort((a, b) => played[a].on - played[b].on).map((j) => ({ pitch: played[j].pitch, on: played[j].on, vel: played[j].vel, beat: freeKeyBeat(perNote, played[j].on) }));
  const errors = takeErrors(perNote, keys, { order: true });
  const accuracy = errors.share;
  const wrong = keys.length - errors.brushes.length;
  const missing = perNote.filter((x) => !x.ok).length;
  const say = { name: (p: number) => noteName(drill, p), where: (b: number) => barWhere(drill, b) };
  const key = keyFault(withErr(perNote, errors), { ...say, graces: fg.graces.missed });
  // an exercise whose whole point is holding notes: the hold is judged here too, on the player's own time
  const let0 = holdsAsked(drill) ? freeHolds(drill, perNote) : null;
  const hold = let0 && let0.short > 0 ? let0 : null;
  // THE verdict (verdict/bar.ts), untimed: the notes (and that hold); a missed key note keeps it from clean
  const verdict: TakeMetrics['verdict'] = verdictOf({ right: accuracy, errors, faults: key.faults, worst: hold ? holdSev(hold) : 0 });
  // SPEC-SCALE-SWITCHING §5.5: the free stage's switches (read from the order alignment) name a miss; its notes are counted
  // once, in the errors above. Pauses at the bar line are information only
  const swm = drill.switches?.length ? measureSwitches(drill, freeReader(drill, played, perNote, others.size ? new Set([...usedPlayed, ...others]) : usedPlayed)) : null;
  if (swm) {
    const paused = freePauses(drill, perNote);
    if (paused > 0) swm.paused = paused;
  }
  const said = verdict === 'clean' ? null : errorsSay(errors, say);
  if (said) errors.say = said;
  const keyLed = verdict === 'almost' && !!key.faults;
  let why = (keyLed ? key.line : hold && notesClean(accuracy) ? holdLine(hold) : said?.line) ?? { en: 'Every note in place — time comes next.', he: 'כל הצלילים במקום — עכשיו מוסיפים זמן.' };
  if (swm && verdict !== 'clean') why = switchWhy(drill, swm) ?? why;
  else if (swm?.paused) {
    const n = swm.total || drill.switches!.length;
    why = { en: `${why.en} You paused at ${swm.paused} of ${n} switches.`, he: `${why.he} עצרתם ב־${swm.paused} מתוך ${n} החלפות.` };
  }
  return {
    bpm: 0,
    nps: 0,
    accuracy,
    wrong,
    missing,
    timingMean: null,
    timingSD: null,
    cvR: null,
    cvL: null,
    handsMean: null,
    handsAbs: null,
    chordSpread: null,
    velSD: null,
    velMean: null,
    bandHit: null,
    slope: null,
    r2: null,
    accentGap: null,
    kot: null,
    kdr: null,
    hesitations: 0,
    glitches: [],
    chordToneOnBeats: null,
    voiceLeading: null,
    perNote: withErr(perNote, errors),
    errors,
    ...(fg.graces.total ? { graces: fg.graces } : {}),
    ...(swm ? { switch: swm } : {}),
    verdict,
    why,
    ...(keyLed ? { whyAim: { en: 'as written', he: 'כמו שכתוב' } } : said ? { whyAim: said.aim } : {}),
    ...(key.of ? { key: { ...key, ...(keyLed && why === key.line ? { led: true as const } : {}) } } : {}),
  };
}

/** Where a free key of a free-time take lies on the beat axis: between the notes found around it in time (outside them: half a
 *  beat before the first or after the last). */
function freeKeyBeat(perNote: NoteResult[], on: number): number {
  let a: NoteResult | null = null;
  let b: NoteResult | null = null;
  for (const r of perNote) {
    if (!r.played) continue;
    if (r.played.on <= on && (!a || r.played.on > a.played!.on)) a = r;
    if (r.played.on > on && (!b || r.played.on < b.played!.on)) b = r;
  }
  if (a && b) return a.exp.beat + ((on - a.played!.on) / (b.played!.on - a.played!.on)) * (b.exp.beat - a.exp.beat);
  return a ? a.exp.beat + 0.5 : b ? b.exp.beat - 0.5 : (perNote[0]?.exp.beat ?? 0);
}

/** The written beat a free-time note was played at, read between the matched notes around it (before the first or after the
 *  last: that note's own beat). */
function freeBeatAt(drill: Drill, perNote: NoteResult[], on: number): number {
  let a: NoteResult | null = null;
  let b: NoteResult | null = null;
  for (const r of perNote) {
    if (!r.played) continue;
    if (r.played.on <= on && (!a || r.played.on > a.played!.on)) a = r;
    if (r.played.on > on && (!b || r.played.on < b.played!.on)) b = r;
  }
  if (!a || !b) return (a ?? b)?.exp.beat ?? drill.notes[0]?.beat ?? 0;
  return a.exp.beat + ((on - a.played!.on) / (b.played!.on - a.played!.on)) * (b.exp.beat - a.exp.beat);
}

/** Each hand's written line (note indices by beat). */
function handLines(drill: Drill): number[][] {
  return (['R', 'L'] as const)
    .map((h) => drill.notes.map((n, i) => ({ n, i })).filter((x) => x.n.hand === h).sort((a, b) => a.n.beat - b.n.beat).map((x) => x.i))
    .filter((l) => l.length);
}

/**
 * SPEC-SCALE-SWITCHING §5.1: the free-time reader of the switch measure — a matched note's pitch, else the played onsets
 * the order alignment skipped between the note's matched neighbours in its hand's line (in order: the k-th unmatched
 * written note takes the k-th skipped onset).
 */
function freeReader(drill: Drill, played: PlayedNote[], perNote: NoteResult[], used: Set<number>): { ok: (i: number) => boolean; at: (i: number) => number | null } {
  const lineOf = new Map<number, number[]>();
  for (const l of handLines(drill)) for (const i of l) lineOf.set(i, l);
  const order = played.map((_, j) => j).sort((a, b) => played[a].on - played[b].on);
  const at = (i: number): number | null => {
    if (perNote[i].played) return perNote[i].played!.pitch;
    const line = lineOf.get(i);
    if (!line) return null;
    const k = line.indexOf(i);
    let a = k - 1;
    while (a >= 0 && !perNote[line[a]].played) a--;
    let b = k + 1;
    while (b < line.length && !perNote[line[b]].played) b++;
    const lo = a >= 0 ? perNote[line[a]].played!.on : -Infinity;
    const hi = b < line.length ? perNote[line[b]].played!.on : Infinity;
    const gap = order.filter((j) => !used.has(j) && played[j].on > lo && played[j].on < hi);
    if (!gap.length) return null;
    return played[gap[Math.min(k - a - 1, gap.length - 1)]].pitch;
  };
  return { ok: (i) => perNote[i].ok, at };
}

/** §5.5: free-time switches whose bar note came after a pause (FREE_PAUSE × the line's median gap per beat). Info only. */
function freePauses(drill: Drill, perNote: NoteResult[]): number {
  const line = handLines(drill)[0] ?? [];
  const gaps = new Map<number, number>();
  let prev = -1;
  for (const i of line) {
    const p = perNote[i].played;
    if (p && prev >= 0) {
      const db = drill.notes[i].beat - drill.notes[prev].beat;
      if (db > 1e-4) gaps.set(i, (p.on - perNote[prev].played!.on) / db);
    }
    prev = p ? i : -1;
  }
  const xs = [...gaps.values()].sort((a, b) => a - b);
  if (xs.length < 4) return 0;
  const med = xs.length % 2 ? xs[xs.length >> 1] : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2;
  let n = 0;
  for (const sw of drill.switches ?? []) {
    const i = line.find((k) => Math.abs(drill.notes[k].beat - sw.beat) < 1e-4);
    const g = i === undefined ? undefined : gaps.get(i);
    if (g !== undefined && med > 0 && g >= FREE_PAUSE * med) n++;
  }
  return n;
}

/**
 * Where the player is in a free-time take, for the staff's now-cue (it waits for the player): the beat of the first
 * written onset not yet fully played, matching the played pitches greedily in order.
 */
export function freeProgress(drill: Drill, played: PlayedNote[]): number {
  const E = expectedGroups(drill);
  // Voice leading: the player's own voicings — one played onset per chord.
  if (drill.goal.vl || drill.goal.ct) {
    const n = playedGroups(played).length;
    return n >= E.length ? drill.beats : (E[n]?.beat ?? drill.beats);
  }
  let gi = 0;
  let need = new Set(E[0]?.idx.map((k) => drill.notes[k].pitch) ?? []);
  for (const p of [...played].sort((a, b) => a.on - b.on)) {
    if (gi >= E.length) break;
    if (need.has(p.pitch)) need.delete(p.pitch);
    if (!need.size) {
      gi++;
      need = new Set(E[gi]?.idx.map((k) => drill.notes[k].pitch) ?? []);
    }
  }
  return gi >= E.length ? drill.beats : E[gi].beat;
}
