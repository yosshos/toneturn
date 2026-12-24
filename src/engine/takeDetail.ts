// Per-take detail for the server (owner 2026-12-02: "answer the practice questions with numbers"). The take traces
// (drills/tendency.ts) are the timing model's own compact record; this is the plain account of what happened in one
// take that the owner's questions are about, one small row a take:
//   · piece  — a piece-coach take: the piece, chunk / bars, stage, tempo, accuracy, timing spread and hand asynchrony,
//              hands, verdict, the reason line shown, duration;
//   · sung   — a sung item (Ear lessons, Voice lessons and the Voice trainer): per note the target, the sung cents
//              offset, octave, onset against the grid, the note's verdict, and the rule it was graded by (ear / voice);
//   · drill  — any DrillTake take: held notes let go early (and by how much), wrong pitches played vs written (enough
//              to tell an octave-off take), the miss reason.
// Queued on the device (storage/takeTraces.ts detail queue) and sent in batches by cloud/calibUpload.ts. Pure.

import { lineOnly } from './drills/handsServed';
import type { Drill, PlayedNote, TakeMetrics } from './drills/types';
import { stageShadowRecord } from './improv/stageMeasure';
import type { PlayingProfile } from './improv/profile';
import { arcShadowOf, takeArcStart, type ArcShadow } from './tempo/arc';
import { tempoStep } from './tempo/step';
import { warmBpm } from './tempo/warm';
import { slowGrade } from './levelReq';
import { SWING_BPM, SWING_FLOOR_BPM, SWING_RATIO } from './drills/expr';
import { itemTargetBpm } from './drills/plan';
import { notesPerBeat } from './drills/analyze';
import { CHAL_NPS_REF } from './challenge';
import { soloReadingOf, soloShadowRecord } from './soloEvidence';
import type { StopRecord } from './stoppedTake';
import type { HandLoadRow } from './handLoad';

export type DetailKind = 'piece' | 'sung' | 'drill';

/** One take's row (the server's columns; `d` is the kind's own compact detail). */
export interface TakeDetail {
  k: DetailKind;
  /** The item: a drill item id, a piece id, a lesson question / vocal item id. */
  id: string;
  /** When the take ended (ISO). With `k` and `id` it is the row's key (a repeat is ignored). */
  at: string;
  verdict: string | null;
  /** The tempo the take was asked at (beats per minute), when it had one. */
  tempo: number | null;
  /** 0..1. */
  acc: number | null;
  d: Record<string, unknown>;
}

/** A row's detail as JSON stays under this many characters (the server refuses a `d` of 8 KB or more). */
export const DETAIL_MAX_CHARS = 4000;
/** Bounded lists inside a detail. */
export const MAX_WRONG = 24;
export const MAX_EXTRA = 16;
export const MAX_RELEASE = 8;
export const MAX_SUNG_NOTES = 48;
const MAX_LINE = 160;

const r1 = (x: number) => Math.round(x * 10) / 10;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const num = (x: number | null | undefined): number | null => (typeof x === 'number' && Number.isFinite(x) ? r1(x) : null);
const line = (s: string | null | undefined): string | null => (s ? s.slice(0, MAX_LINE) : null);

// ───────────────────────────── size caps ─────────────────────────────

/** The detail as JSON within `max` characters: the longest list is halved until it fits; failing that, only the
 *  scalars are kept, with `cut: true`. Pure. */
export function capDetail(t: TakeDetail, max = DETAIL_MAX_CHARS): TakeDetail {
  const id = t.id.slice(0, 200);
  let d: Record<string, unknown> = { ...t.d };
  const size = () => JSON.stringify(d).length;
  let cut = false;
  for (let guard = 0; guard < 40 && size() > max; guard++) {
    const lists = Object.entries(d).filter(([, v]) => Array.isArray(v) && v.length > 0) as [string, unknown[]][];
    // a nested object holding lists (rel.worst) counts too
    for (const [k, v] of Object.entries(d)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k2, v2] of Object.entries(v)) if (Array.isArray(v2) && v2.length) lists.push([`${k}.${k2}`, v2]);
    }
    if (!lists.length) break;
    const [key, arr] = lists.sort((a, b) => JSON.stringify(b[1]).length - JSON.stringify(a[1]).length)[0];
    const keep = arr.slice(0, Math.floor(arr.length / 2));
    const [a, b] = key.split('.');
    d = b ? { ...d, [a]: { ...(d[a] as Record<string, unknown>), [b]: keep } } : { ...d, [a]: keep };
    cut = true;
  }
  if (size() > max) d = Object.fromEntries(Object.entries(d).filter(([, v]) => v === null || typeof v !== 'object').map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 80) : v]));
  if (cut || size() > max) d = { ...d, cut: true };
  return { ...t, id, d };
}

// ───────────────────────────── shared: wrong pitches and early releases ─────────────────────────────

export interface PitchDetail {
  /** Written notes played with another pitch: [beat, written, played]. */
  wp?: [number, number, number][];
  /** How many of those were the right note in another octave. */
  octWrong?: number;
  /** Played notes matched to no written note: [beat, pitch]. */
  ex?: [number, number][];
  /** analyze.ts: most notes off by this many semitones (a keyboard shifted by octaves). */
  octShift?: number;
  /** diagnose/octave.ts: the right notes in another octave (one hand, a stretch, or the whole take). */
  oct?: { shift: number; scope: string; hand: string | null; bar: number };
}

/** Wrong pitches played vs written (bounded), octave-offs counted. Pure. */
export function pitchDetail(m: TakeMetrics): PitchDetail {
  const out: PitchDetail = {};
  const wp: [number, number, number][] = [];
  let octWrong = 0;
  for (const nr of m.perNote ?? []) {
    if (!nr.played || nr.played.pitch === nr.exp.pitch) continue;
    const diff = nr.played.pitch - nr.exp.pitch;
    if (diff % 12 === 0) octWrong++;
    if (wp.length < MAX_WRONG) wp.push([r3(nr.exp.beat), nr.exp.pitch, nr.played.pitch]);
  }
  if (wp.length) out.wp = wp;
  if (octWrong) out.octWrong = octWrong;
  const ex = (m.extras ?? []).slice(0, MAX_EXTRA).map((x) => [r3(x.beat), x.pitch] as [number, number]);
  if (ex.length) out.ex = ex;
  if (m.octaveShift !== undefined) out.octShift = m.octaveShift;
  if (m.octave) out.oct = { shift: m.octave.shift, scope: m.octave.scope, hand: m.octave.hand, bar: m.octave.bar };
  return out;
}

export interface ReleaseDetail {
  /** Held / long notes judged (a written hold, or a note of a beat or longer), with a release seen. */
  n: number;
  /** Let go before `need` of the written length. */
  early: number;
  /** The share of the written length asked for. */
  need: number;
  /** Mean held share of the written length, all judged notes. */
  mean: number;
  /** The earliest releases: [beat, pitch, held ms, written ms]. */
  worst?: [number, number, number, number][];
}

/** The share of a long note's written length it must be held for to count as held (a hold drill sets its own). */
export const RELEASE_NEED = 0.8;

/**
 * Held notes released early (MIDI only: a microphone has no release). A note is judged when it is written as a hold, or
 * is a beat or longer in a drill that is not staccato. `bpm` = the click's tempo. Null when nothing was judged. Pure.
 */
export function releaseDetail(drill: Pick<Drill, 'goal'>, m: TakeMetrics, bpm: number): ReleaseDetail | null {
  if (m.src === 'mic' || !(bpm > 0)) return null;
  const beatMs = 60000 / bpm;
  const staccato = drill.goal?.articulation === 'staccato';
  const need = drill.goal?.holds ?? RELEASE_NEED;
  const rows: { beat: number; pitch: number; held: number; written: number; share: number }[] = [];
  for (const nr of m.perNote ?? []) {
    const p = nr.played;
    if (!p || p.off === null || p.off === undefined || p.pitch !== nr.exp.pitch) continue;
    if (!nr.exp.hold && (staccato || nr.exp.dur < 1)) continue;
    const written = nr.exp.dur * beatMs;
    if (!(written > 0)) continue;
    const held = Math.max(0, p.off - p.on);
    rows.push({ beat: nr.exp.beat, pitch: nr.exp.pitch, held, written, share: held / written });
  }
  if (!rows.length) return null;
  const early = rows.filter((x) => x.share < need).sort((a, b) => a.share - b.share);
  const out: ReleaseDetail = { n: rows.length, early: early.length, need, mean: r3(rows.reduce((a, x) => a + x.share, 0) / rows.length) };
  if (early.length) out.worst = early.slice(0, MAX_RELEASE).map((x) => [r3(x.beat), x.pitch, Math.round(x.held), Math.round(x.written)]);
  return out;
}

/** The take's playing time (ms): first onset to last release; else the drill's length at the tempo. Pure. */
export function takeDurMs(played: readonly PlayedNote[], beats: number, bpm: number): number {
  if (played.length) {
    const a = Math.min(...played.map((n) => n.on));
    const b = Math.max(...played.map((n) => n.off ?? n.on));
    if (b > a) return Math.round(Math.min(36e5, b - a));
  }
  return bpm > 0 ? Math.round(Math.min(36e5, (beats * 60000) / bpm)) : 0;
}

/** The timing numbers every played take shares (ms; null = not measured). */
function timing(m: TakeMetrics) {
  return {
    // the raw mean against the click (a steady offset removed from the grade is added back: the calibration history)
    mean: num(m.timingMean === null ? null : m.timingMean + (m.steadyOffset?.ms ?? 0)),
    ...(m.steadyOffset ? { so: m.steadyOffset.ms } : {}),
    sd: num(m.timingSD),
    hMean: num(m.handsMean),
    hAbs: num(m.handsAbs),
    spread: num(m.chordSpread),
  };
}

// ───────────────────────────── drill ─────────────────────────────

/** SPEC-HAND-LOAD §7.1 (silent, owner 2026-12-24): the load of each hand and the cause a take that was not clean would be given. */
const hlOf = (c: { hl?: HandLoadRow | null }): { hl?: HandLoadRow } => (c.hl ? { hl: c.hl } : {});

export interface DrillCtx {
  hl?: HandLoadRow | null;
  /** The click tempo the take was asked at. */
  bpm: number;
  course?: string | null;
  /** Where the take happened (recordings' kind: drill, level-test, lick, encore, …). */
  ctx?: string | null;
  at?: string;
}

/** A DrillTake take as a detail row (null: a piece chunk — the piece coach keeps its own row). Pure. */
/** The stage's shadow items for the take's detail (`ss`), or nothing (not a stage take, or nothing measured). */
function stageShadowDetail(drill: Drill, m: TakeMetrics): { ss?: { code: string; level: number; feel: string; items: { id: string; v: number; t: number; ok: boolean; of?: number }[]; pf?: PlayingProfile } } {
  const g = drill.goal?.stage;
  const r = g && m.stage ? stageShadowRecord(m.stage, g, m.bpm || 0, m.verdict, '', m.captured) : null;
  // SPEC-IMPROV-FOLD §14.5: the playing-profile seed rides with the take
  return r ? { ss: { code: r.code, level: r.level, feel: r.feel, items: r.items, ...(r.pf ? { pf: r.pf } : {}) } } : {};
}

/** A Solo take's independence shadow for the take's detail (`so`), or nothing (not a Solo take). */
function soloDetail(drill: Drill, m: TakeMetrics): { so?: Omit<ReturnType<typeof soloShadowRecord>, 'at' | 'item' | 'bpm' | 'verdict'> } {
  const r = m.indep ? soloReadingOf(drill, m) : null;
  if (!r) return {};
  const { at: _a, item: _i, bpm: _b, verdict: _v, ...so } = soloShadowRecord(r, drill.itemId, m, '');
  return { so };
}

/**
 * SPEC-TEMPO-ARC Phase 2 (owner 2026-12-15, Q1–Q4: SHADOW): what the one tempo arc would choose beside what the app does
 * on this take — the next tempo (tempoStep with its own share vs the arc's), D and its branch, κ / n̄ / g, the trough, the
 * cold margin in units, the warm-up, a slow take's grade by seconds (Q2), a swing take's band (Q3) and the combination
 * start it began at (Q4). `arc` on the detail row; the 2027-01-08 review reads it. Never changes the take.
 */
export function arcDetail(drill: Drill, m: TakeMetrics, bpm: number): { arc?: ArcShadow } {
  if (!(bpm > 0) || drill.pulse === 8) return {};
  try {
    const expr = drill.goal?.expr ?? [];
    const slow = expr.some((v) => v.axis === 'slow') || /:x-slow-\d+/.test(drill.itemId);
    const sw = expr.find((v) => v.axis === 'swing');
    const npb = Math.max(0.25, notesPerBeat(drill));
    const at = (bpm * npb) / 60;
    let target: number | undefined;
    try {
      target = itemTargetBpm(drill) || undefined;
    } catch {
      target = undefined;
    }
    const a = arcShadowOf(drill, bpm, {
      step: (cap) => tempoStep(m, { nps: at, drill, ...(cap ? { cap } : {}) }).nps,
      warm: warmBpm(bpm),
      nuRef: CHAL_NPS_REF,
      ...(target ? { targetBpm: target } : {}),
      ...(slow ? { slowToday: slowGrade(bpm) } : {}),
      ...(sw ? { swing: { v: sw.value, r: SWING_RATIO[sw.value] ?? 0.67, band: SWING_BPM[sw.value] ?? [SWING_FLOOR_BPM, 260] } } : {}),
    });
    if (!a) return {};
    const start = takeArcStart(drill.itemId);
    return { arc: start ? { ...a, start } : a };
  } catch {
    return {};
  }
}

export function drillDetailOf(drill: Drill, m: TakeMetrics, played: readonly PlayedNote[], c: DrillCtx): TakeDetail | null {
  if (!drill?.itemId || drill.itemId.startsWith('piece:')) return null;
  const rel = releaseDetail(drill, m, c.bpm);
  const d: Record<string, unknown> = {
    fam: drill.spec?.family ?? null,
    ...(c.course ? { course: c.course } : {}),
    ...(c.ctx ? { ctx: c.ctx } : {}),
    src: m.src ?? null,
    ...(m.nc ? { nc: true } : {}),
    ...(drill.sung ? { sung: true } : {}),
    played: num(m.bpm),
    // (an improvised line: the notes played, never the written comping hand's)
    n: lineOnly(drill) ? (m.stage?.notes ?? 0) : (drill.notes?.length ?? 0),
    wrong: m.wrong,
    missing: m.missing,
    hes: m.hesitations,
    ...timing(m),
    dur: takeDurMs(played, drill.beats ?? 0, c.bpm),
    why: line(m.why?.en),
    // what the screen said of it (improv/stageSay.ts), and that the learner's own comping was left out of the line
    ...(m.say ? { say: line(m.say.line.en) } : {}),
    ...(m.compOut ? { compOut: true } : {}),
    ...(m.octave ? { octLine: line(m.octave.line.en) } : {}),
    ...(m.diag ? { diag: m.diag.case } : {}),
    // B2 / B3 (shadow until the 2027-01-08 review): an improvisation stage's density / eighths / gap / bars / swing against
    // the level's targets: `ss` = { code, level, feel, items: [{ id, v, t, ok, of? }] } (the row's verdict and tempo are its own)
    ...stageShadowDetail(drill, m),
    // SPEC-SOLO-PIANO §5.2 (shadow until the 2027-01-08 review): a Solo take's I1–I4 and the `solo:` record it would write
    ...soloDetail(drill, m),
    ...arcDetail(drill, m, c.bpm),
    ...pitchDetail(m),
    ...(rel ? { rel } : {}),
    ...hlOf(c),
  };
  return capDetail({ k: 'drill', id: drill.itemId, at: c.at ?? new Date().toISOString(), verdict: m.verdict, tempo: c.bpm > 0 ? r1(c.bpm) : null, acc: lineOnly(drill) ? null : r3(m.accuracy), d });
}

// ───────────────────────────── a stopped take (docs/SPEC-STOPPED-TAKES.md rule 1) ─────────────────────────────

/** The `verdict` of a stopped take's row: neither clean nor missed, so no count of takes can hold it. Its accuracy stays inside
 *  `d.st` for the same reason (`acc` is null). */
export const STOPPED = 'stopped';
/** A stopped take as a detail row: a drill's, or a piece passage's (`piece:<id>:<from>-<to>` ids, toDrill.ts). `d.st` where it
 *  stopped, `d.pl` the notes played ([ms, pitch, velocity, ms held]). Pure. */
export function stoppedDetailOf(rec: StopRecord, m: TakeMetrics | null, c: Pick<DrillCtx, 'course' | 'ctx' | 'hl'> = {}): TakeDetail {
  const p = /^piece:(.*):(\d+)-(\d+)(?::([RL]))?$/.exec(rec.id);
  const d: Record<string, unknown> = {
    st: { why: rec.why, beat: rec.beat, of: rec.of, total: rec.total, err: rec.err, eff: rec.effect, k: rec.kind, ...(m ? { acc: r3(m.accuracy) } : {}) },
    fam: rec.fam,
    ...(c.course ? { course: c.course } : {}),
    ...(c.ctx ? { ctx: c.ctx } : {}),
    ...(p ? { bars: [Number(p[2]), Number(p[3])], ...(p[4] ? { hands: p[4] } : {}) } : {}),
    src: rec.src,
    dur: rec.notes.length ? Math.max(0, Math.max(...rec.notes.map((n) => n[0] + (n[3] ?? 0))) - rec.notes[0][0]) : 0,
    ...(m ? { ...timing(m), ...pitchDetail(m) } : {}),
    e: rec.e,
    ...hlOf(c),
    pl: rec.notes,
  };
  return capDetail({ k: p ? 'piece' : 'drill', id: p ? p[1] : rec.id, at: rec.at, verdict: STOPPED, tempo: rec.bpm > 0 ? r1(rec.bpm) : null, acc: null, d });
}

// ───────────────────────────── piece ─────────────────────────────

export interface PieceCtx {
  pieceId: string;
  libId?: string;
  /** The chunk id and its bars (0-based, inclusive). */
  chunk: string | null;
  from: number;
  to: number;
  /** The stage (meet / … / review), the task kind and the untimed / memory step, when one. */
  stage: string;
  task?: string | null;
  pre?: string | null;
  memory?: string | null;
  /** R / L alone; absent = hands together. */
  hand?: 'R' | 'L';
  /** The click tempo of the take and the piece's target. */
  tempo: number;
  target: number;
  flexible: boolean;
  /** What the coach judged (accuracy, timing, stopped, the worst bar), its verdict and the line shown. */
  res: { acc: number; timingOk: boolean; stopped?: boolean; errorBar?: number | null };
  clean: boolean;
  why: string | null;
  at?: string;
  /** SPEC-PIECE-TOUCH §4 / §7: the take's touch shadow (`m`: the staccato by both rules, the phrase shape) — logged only. */
  ax?: Record<string, unknown>;
  hl?: HandLoadRow | null;
}

/** A piece-coach take as a detail row. Pure. */
export function pieceDetailOf(c: PieceCtx, m: TakeMetrics, played: readonly PlayedNote[], drill?: Pick<Drill, 'goal' | 'beats'> | null): TakeDetail {
  const rel = drill ? releaseDetail(drill, m, c.tempo) : null;
  const d: Record<string, unknown> = {
    ...(c.libId ? { lib: c.libId } : {}),
    chunk: c.chunk,
    bars: [c.from, c.to],
    stage: c.stage,
    ...(c.task ? { task: c.task } : {}),
    ...(c.pre ? { pre: c.pre } : {}),
    ...(c.memory ? { mem: c.memory } : {}),
    hands: c.hand ?? 'both',
    target: c.target,
    ...(c.flexible ? { flex: true } : {}),
    src: m.src ?? null,
    played: num(m.bpm),
    timingOk: c.res.timingOk,
    stopped: !!c.res.stopped,
    errorBar: c.res.errorBar ?? null,
    wrong: m.wrong,
    missing: m.missing,
    hes: m.hesitations,
    ...timing(m),
    dur: takeDurMs(played, drill?.beats ?? 0, c.tempo),
    why: line(c.why),
    ...pitchDetail(m),
    ...(rel ? { rel } : {}),
    ...(c.ax ? { ax: c.ax } : {}),
    ...hlOf(c),
  };
  return capDetail({ k: 'piece', id: c.pieceId, at: c.at ?? new Date().toISOString(), verdict: c.clean ? 'clean' : 'not', tempo: c.tempo > 0 ? r1(c.tempo) : null, acc: r3(c.res.acc), d });
}

/**
 * An untimed piece pass on MIDI (wait mode: read-through, hands separate, slowly with no tempo) — owner 2026-12-03:
 * "what happened in bars 9–12 this morning?" had no answer, these passes sent nothing. Every wrong key (bar, pressed,
 * written, ms into the pass) and every wait between onsets longer than 5 s (bar, ms, the allowed wait), capped.
 */
export interface WaitLog {
  acc: number;
  notes: number;
  durMs: number;
  wrongs: { bar: string; played: number; want: number; ms: number }[];
  /** `bi`: the bar's index in the piece (a printed label repeats across repeats; the session summary counts by index). */
  waits: { bar: string; ms: number; allowed: number; stop: boolean; bi?: number }[];
  /** Every stop's bar (piece index), short ones too — on this device only (the session summary), never sent. */
  stopBars?: number[];
  /** The tempo the pass was played at (waitTake freeTempo; ♩), when it could be measured — on this device only. */
  bpm?: number;
  /** A pass left before its end (2026-12-13): the groups played of `notes`. */
  left?: number;
}

/** A wait-mode pass as a detail row. Pure. */
export function waitDetailOf(c: PieceCtx, w: WaitLog): TakeDetail {
  const d: Record<string, unknown> = {
    ...(c.libId ? { lib: c.libId } : {}),
    mode: 'wait',
    chunk: c.chunk,
    bars: [c.from, c.to],
    stage: c.stage,
    ...(c.pre ? { pre: c.pre } : {}),
    hands: c.hand ?? 'both',
    target: c.target,
    slow: c.tempo,
    notes: w.notes,
    ...(w.left !== undefined ? { left: w.left } : {}),
    wrong: w.wrongs.length,
    stops: w.waits.filter((x) => x.stop).length,
    dur: Math.round(w.durMs),
    why: line(c.why),
    wk: w.wrongs.slice(0, 24).map((x) => [x.bar, x.played, x.want, Math.round(x.ms)]),
    wt: w.waits.slice(0, 24).map((x) => [x.bar, Math.round(x.ms), Math.round(x.allowed), x.stop ? 1 : 0]),
  };
  return capDetail({ k: 'piece', id: c.pieceId, at: c.at ?? new Date().toISOString(), verdict: c.clean ? 'clean' : 'not', tempo: null, acc: r3(w.acc), d });
}

// ───────────────────────────── sung ─────────────────────────────

/** One sung note: target MIDI, signed cents from it (octave-folded; null = not heard), the octave sung against the
 *  target (−1 below, +1 above, 0 the same), onset against its grid place (ms, + = late; null = no grid / not found),
 *  and the note's verdict. */
export interface SungNoteDetail {
  /** Target MIDI; null = no written pitch (a timed onset, SPEC-VOICE-2 §4.5.6 `time`). */
  t: number | null;
  c: number | null;
  o: number;
  on: number | null;
  v: string;
  /** SPEC-VOICE-2 §4.5.6: the note's level against the take's median (dB), and the share of its written length held. */
  db?: number | null;
  h?: number | null;
}

export interface SungCtx {
  /** The lesson question / vocal item id. */
  id: string;
  /** Which rule graded it (engine/sungRule.ts): Ear = the right note; Voice = in tune too. */
  rule: 'ear' | 'voice';
  /** single note, sequence, run, a Voice-trainer take, or (SPEC-VOICE-2 §4.5.6) a timed Voice take: time / song / scat. */
  form: 'note' | 'seq' | 'run' | 'vocal' | 'time' | 'song' | 'scat';
  /** SPEC-VOICE-2 §4.5.6, the take: its metrics, the generator seed, the key (the tonic's pitch class 0–11, `keyPc`, in
   *  every row kind), automatic gain control, a practice loop. */
  m?: Record<string, number> | null;
  seed?: number | null;
  key?: number | null;
  agc?: boolean;
  loop?: { phrase: number; scale: number } | null;
  /** SPEC-VOICE-2 §4.5.6: the take's one focus (§4.5.4); set by the cross-take diagnosis (stage 8), absent until then. */
  focus?: string | null;
  /** The form's own extra fields (a song phrase's scores, a scat chorus's chord-tone counts). */
  more?: Record<string, unknown>;
  passCents?: number;
  lesson?: string | null;
  verdict: string;
  acc: number | null;
  tempo?: number | null;
  notes: SungNoteDetail[];
  /** Ear: the take's own tuning (cents); a timing share (in time / total); extras sung; the line shown. */
  tuning?: number | null;
  inTime?: [number, number] | null;
  extra?: number;
  why?: string | null;
  at?: string;
  /** SPEC-SUNG-TIME review fix 5: a run sung below tempo (never rated), and the tempo-ladder rung it was built at. */
  slowed?: boolean;
  rung?: number | null;
}

/** A row's `key`: the tonic's pitch class (0 = C … 11 = B), from a MIDI tonic or a pitch class. Pure. */
export const keyPc = (tonic: number): number => ((Math.round(tonic) % 12) + 12) % 12;

/** Signed cents of a fractional MIDI pitch from a target, folded into ±600, and the octave it was sung in. Pure. */
export function centsOctave(sung: number, target: number): { c: number; o: number } {
  const raw = (sung - target) * 100;
  const c = ((((raw + 600) % 1200) + 1200) % 1200) - 600;
  return { c: Math.round(c), o: Math.round((raw - c) / 1200) };
}

const VOICE_FORMS: ReadonlySet<SungCtx['form']> = new Set(['vocal', 'time', 'song', 'scat']);
/** A sung take as a detail row. Pure. */
export function sungDetailOf(c: SungCtx): TakeDetail {
  // SPEC-VOICE-2 §4.5.6: `db` and `h` are appended after the five old positions (the server reads by position).
  const wide = c.notes.some((n) => n.db !== undefined || n.h !== undefined);
  const d: Record<string, unknown> = {
    // the form's own fields first: the reserved keys below always win (review round 2)
    ...(c.more ?? {}),
    rule: c.rule,
    form: c.form,
    ...(c.passCents !== undefined ? { pass: c.passCents } : {}),
    ...(c.lesson ? { lesson: c.lesson } : {}),
    notes: c.notes.slice(0, MAX_SUNG_NOTES).map((n) => (wide ? [n.t, n.c, n.o, n.on, n.v, num(n.db), n.h === undefined || n.h === null ? null : Math.round(n.h * 100) / 100] : [n.t, n.c, n.o, n.on, n.v])),
    ...(c.m ? { m: Object.fromEntries(Object.entries(c.m).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)).map(([k, v]) => [k, r1(v)])) } : {}),
    ...(c.seed !== undefined && c.seed !== null ? { seed: c.seed } : {}),
    ...(c.key !== undefined && c.key !== null ? { key: c.key } : {}),
    ...(c.agc !== undefined ? { agc: c.agc } : {}),
    ...(c.loop ? { loop: c.loop } : {}),
    ...(c.focus ? { focus: c.focus } : {}),
    // SPEC-VOICE-2 §4.5.6 row version: a Voice row from stage 6 on (`on` against the grid, signed `o`, `db` / `h`) is
    // rv 2, so it is never read as an older Voice-trainer row with the same positions; `v` stays as it is until stage 7
    ...(VOICE_FORMS.has(c.form) ? { rv: 2 } : {}),
    ...(c.notes.length > MAX_SUNG_NOTES ? { of: c.notes.length } : {}),
    ...(c.tuning !== undefined && c.tuning !== null ? { tuning: c.tuning } : {}),
    ...(c.inTime ? { inTime: c.inTime } : {}),
    ...(c.extra ? { extra: c.extra } : {}),
    ...(c.slowed ? { slowed: true } : {}),
    ...(c.rung !== undefined && c.rung !== null ? { rung: c.rung } : {}),
    why: line(c.why ?? null),
  };
  return capDetail({ k: 'sung', id: c.id, at: c.at ?? new Date().toISOString(), verdict: c.verdict, tempo: c.tempo ? r1(c.tempo) : null, acc: c.acc === null ? null : r3(c.acc), d });
}

/** Sung notes (fractional MIDI and start in s, per target; null = not heard) with their verdicts and an optional grid
 *  (onset per target in s, beat 1 at `zero` on the frames' clock) → the per-note details. Pure. */
export function sungNotes(targets: readonly number[], sung: readonly ({ midi: number; start: number } | null)[], verdicts: readonly string[], grid?: { onsets: readonly number[]; zero: number } | null): SungNoteDetail[] {
  return targets.map((t, i) => {
    const s = sung[i] ?? null;
    const co = s ? centsOctave(s.midi, t) : null;
    const g = grid && s && grid.onsets[i] !== undefined ? Math.round((s.start - (grid.zero + grid.onsets[i])) * 1000) : null;
    return { t, c: co ? co.c : null, o: co ? co.o : 0, on: g, v: verdicts[i] ?? (s ? 'ok' : 'missed') };
  });
}

// ───────────────────────────── the sink (engines hand rows to the app without importing storage) ─────────────────────────────

let sink: ((t: TakeDetail) => void) | null = null;
/** The app's receiver of detail rows (App: cloud/calibUpload noteTakeDetail); null = rows are dropped (tests). */
export function setDetailSink(f: ((t: TakeDetail) => void) | null): void {
  sink = f;
}
/** Hand one row to the app (no sink: nothing). Never throws. */
export function emitDetail(t: TakeDetail | null): void {
  if (!t || !sink) return;
  try {
    sink(t);
  } catch {
    /* never in the way of the take */
  }
}
