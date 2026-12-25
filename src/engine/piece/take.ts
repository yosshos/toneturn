// One take of a piece, start to finish, for every instrument (owner 2026-12-02: one coach, no double work). Pure.
//
// The take engine's metrics → the instrument adapter's grading (piece/instrument.ts: the only instrument-specific
// step) → the shared judge (notes first, then time; judge.ts), or the flexible judge (rubato.ts) → the staged flow
// (stages.ts) and the ladder (coach.ts). The piece screen only adds what is seen and heard (marks, Toni, the server
// row). A new rule in the coach reaches piano and guitar alike because both call this.

import { tempoMark } from '../drills/isoLatin';
import type { Drill, DrillCalibration, PlayedNote, TakeMetrics, TouchReport } from '../drills/types';
import { missWhy } from '../diagnose/missWhy';
import type { TakeErrors } from '../verdict/count';
import { CLEAN_ACC, repClean, type CoachEvent, type PlanState, type RepResult, type Task } from './coach';
import { barCounts, judgeTake, notesLine, saidErrors, takeLine, worstBar } from './judge';
import { recoveryLine } from './recovery';
import { acceptFlex, acceptWritten, type BarVariant } from './accept';
import { continuityOf } from './continuity';
import { flexJudge, type FlexNote, type FlexResult } from './rubato';
import { withRep, type RepCtx } from './repState';
import { recordFlowRep, recordMemory, recordPre, recordSpotPre, withNextUp, type FlowEvent, type FlowState, type FlowTask } from './stages';
import { barLabel } from './toDrill';
import type { Piece } from './score';
import type { PieceInstrument, TakeSrc } from './instrument';
import { allOrnamentsClean, gradeOrnaments, ornLine, type OrnGrade } from './ornTake';
import { grossLine, phraseEndBars, phraseShape, touchFails, touchShadow, touchVerdict } from './touchLayer';
import { MUSIC_FROM } from './stages';
import { velSpan } from '../drills/touch';
import { takeQuality } from '../tempo/step';

type Lang = 'en' | 'he';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A flexible piece's take, in one line: where it stopped, unevenness, or the tempo against the task's. */
export function flexWhy(fx: Pick<FlexResult, 'acc' | 'errors' | 'why' | 'reachedBpm'>, errorBar: number | null, p: Piece, from: number, lang: Lang): string {
  const he = lang === 'he';
  const where = errorBar !== null ? cap(barLabel(p, errorBar, errorBar, lang)) : null;
  if (fx.errors.share < CLEAN_ACC - 1e-9) return notesLine(p, from, fx.errors, lang) ?? (he ? 'עוד לא נקי.' : 'Not clean yet.');
  switch (fx.why) {
    case 'hesitation': return he ? `${where ? `${where}: ` : ''}עצרתם — המשיכו לזרום, גם עם טעות.` : `${where ? `${where}: ` : ''}you stopped — keep it flowing, even through a slip.`;
    case 'jitter': return he ? 'הצלילים לא אחידים — תנו לפעמה לשאת אתכם.' : 'The notes were uneven — let the pulse carry you.';
    case 'slow': return he ? `לאט מהמשימה (${tempoMark(fx.reachedBpm, 'he', ' = ')}).` : `Slower than the task (♩ = ${fx.reachedBpm}).`;
    case 'fast': return he ? `מהר מהמשימה (${tempoMark(fx.reachedBpm, 'he', ' = ')}).` : `Faster than the task (♩ = ${fx.reachedBpm}).`;
  }
  return he ? 'עוד לא נקי.' : 'Not clean yet.';
}

export interface PieceTakeIn {
  p: Piece;
  plan: PlanState;
  flow: FlowState;
  ft: FlowTask;
  /** The chunk drill the take played (after the adapter's drill step). */
  drill: Drill;
  /** The take engine's metrics, played notes and (microphone) raw frames. */
  m: TakeMetrics;
  played: PlayedNote[];
  frames?: readonly unknown[];
  cal: DrillCalibration;
  inst: PieceInstrument;
  /** The input when the take does not say (older engines): the screen's guess. */
  src: TakeSrc;
  /** The take's tempo (the untimed stages run slower than the task). */
  bpm: number;
  flexible: boolean;
  lang: Lang;
  now: Date;
  day: string;
  /** The piece's level (the library's L*, else the model estimate; SPEC-REPERTOIRE-READING §2.4): the music layer gates
   *  full runs only from Level 4 (W6). Absent = unknown: no gate. */
  level?: number | null;
  /** SPEC-REPERTOIRE-READING §2.4–§2.7: the piece's repertoire context (label, model); the plan's `rep` cache is refreshed
   *  after every logged take. Absent: the cache is left as it is (derived later from the log). */
  repCtx?: RepCtx;
  /** §2.8 the learner's hand span (Settings.handSpan, semitones; absent = a 9th): wider chords may be spread or leave out
   *  one inner note (accept.ts). */
  handSpan?: number | null;
  /** §2.8 the library record's accepted edition variants per bar (accept.ts). */
  variants?: readonly BarVariant[] | null;
  /** §2.8 the piece is tagged `voicing`: the melody over the accompaniment is part of the music layer (else a hint). */
  voicing?: boolean;
  /** §2.8 (P7) a full run played without the repeats: `p` and the task are the piece without them (repeats.ts
   *  withoutRepeats); `map` takes each of its bars back to the full piece's, `to` is the full piece's last bar. The take
   *  is recorded as the full run it is (bars 0…to), its bar results on the full piece's bars. */
  noRep?: { map: readonly number[]; to: number } | null;
}

/** SPEC-REPERTOIRE-READING §2.8 / SPEC-PIECE-TOUCH §4: the music layer's lines (touchLayer.ts, the one table). Other touch
 *  lines (rolled chords, held lengths, finger evenness, drift) are information only. */
export { MUSIC_LINES, musicLineIds } from './touchLayer';

/** The touch report of a take cut to what the stage grades (owner 2026-12-15: the screen shows the graded lines only — the same
 *  lines pieceTake grades, SPEC-PIECE-TOUCH §4 / §6.8: the printed lines of the piece's level, the tagged melody and voicing,
 *  and from Level 4 the implicit melody judged at the level's share; the finger, roll and length lines never). */
export function gradedTouch(t: TouchReport | undefined, voicing: boolean, level?: number | null): TouchReport | undefined {
  if (!t) return t;
  return { ...t, lines: touchVerdict(t, level, voicing).lines };
}

/** The closing bar of each phrase inside the task (beats of the take): a slur's last bar, a bar before a section start. */
export function phraseEndWindows(p: Piece, plan: Pick<PlanState, 'phraseEnds'>, from: number, to: number): [number, number][] {
  const t0 = p.bars[from]?.start ?? 0;
  return phraseEndBars(p, plan.phraseEnds, from, to).map((i): [number, number] => [p.bars[i].start - t0, p.bars[i].start - t0 + p.bars[i].beats]);
}

/**
 * 2026-12-08 (two takes logged at ♩140 with 0 % right, a warm-up at 12 %): a take the player hardly played — under
 * NOT_PLAYED of the written notes even tried, the rest missing — is a stray start (a take that began by itself while he
 * was still reading the last line), not a performance: it is not graded, recorded or logged, and the next take waits for
 * him (no count-in by itself). A real attempt, however rough, plays more than a quarter of the notes.
 */
export const NOT_PLAYED = 0.25;
export const notPlayed = (m: Pick<TakeMetrics, 'missing' | 'perNote'>): boolean => {
  const n = m.perNote?.length ?? 0;
  return n >= 4 && (n - (m.missing ?? 0)) / n < NOT_PLAYED;
};

/**
 * Owner 2026-12-18 (Czerny op.599 no.21: a whole run without the repeats got no feedback): a whole run is graded against the piece
 * with its repeats played out (64 bars); played without them (16 bars) it matches about a quarter and is "not played" or very poor.
 * When the run as graded is void or under POOR_RUN_ACC and the no-repeats version reads it better, the run is that version's
 * (P7: either way counts as the full run it is). Pass rules are not touched: the better reading is judged by the same rules, and a
 * run that is poor against both stays poor. `first`: the run graded against the repeats version; `alt`: the same notes played
 * graded against the version without them.
 */
export const POOR_RUN_ACC = 0.5;
export function preferNoRepeats(first: Pick<PieceTakeOut, 'kind'> & { m: Pick<TakeMetrics, 'accuracy'> }, alt: Pick<TakeMetrics, 'accuracy' | 'missing' | 'perNote'>): boolean {
  if (first.kind !== 'void' && first.m.accuracy >= POOR_RUN_ACC) return false;
  if (notPlayed(alt)) return false;
  return first.kind === 'void' || alt.accuracy > first.m.accuracy;
}

export interface PieceTakeOut {
  /** 'void': not played (notPlayed) — nothing recorded. */
  kind: 'pre' | 'memory' | 'rep' | 'void';
  plan: PlanState;
  flow: FlowState;
  events: (CoachEvent | FlowEvent)[];
  /** The take as the adapter graded it (marks, the server row). */
  m: TakeMetrics;
  played: PlayedNote[];
  res: RepResult;
  clean: boolean;
  /** What the take did against the score (one line, UI language; null on a clean take) and its English for the record. */
  why: string | null;
  whyEn: string | null;
  /** The input the take listened to. */
  src: TakeSrc;
  /** What kept a timed take from clean (judge.ts; the end-of-session summary's time spots), or null. */
  issue?: 'stopped' | 'notes' | 'hands' | 'steady' | null;
  /** Owner 2026-12-07: slips recovered at once ("Two slips, back on the beat both times."), MIDI timed takes; or null. */
  recovery?: { en: string; he: string } | null;
  /** Owner 2026-12-13 (ornaments: two marks): every ornament sign in the take's bars, graded (ornTake.ts). */
  orn?: OrnGrade[];
  /** The first ornament played but not clean, in one line (UI language), or null. */
  ornWhy?: string | null;
  /** SPEC-PIECE-TOUCH §3 stages 2–4: a gross articulation miss, named once per visit (never graded), or absent. */
  gross?: { id: 'stac' | 'slur'; text: string } | null;
  /** §4 / §7 the take's touch shadow (the detail row's `ax.m`): the staccato by both rules, the phrase shape. */
  shadow?: ReturnType<typeof touchShadow>;
}

/** The written notes as the flexible judge reads them: the beat, the pitch, the hand and the grace notes before it (drills/grace.ts). */
export const flexNotesOf = (drill: Pick<Drill, 'notes'>): FlexNote[] => drill.notes.map((n) => ({ beat: n.beat, pitch: n.pitch, hand: n.hand, ...(n.graces?.length ? { graces: n.graces } : {}) }));

/** The flexible judge of a take's notes (rubato.ts) with what a teacher accepts (accept.ts). */
function flexOf(x: Pick<PieceTakeIn, 'p' | 'plan' | 'drill' | 'handSpan' | 'variants'>, task: Task, played: PlayedNote[]): FlexResult {
  const { p, plan, drill } = x;
  const t0b = p.bars[task.from]?.start ?? 0;
  const bounds = p.bars.map((b, i) => (b.boundary && i > task.from && i <= task.to ? b.start - t0b : -1)).filter((v) => v >= 0);
  const fx0 = flexJudge(flexNotesOf(drill), played, task.tempo, { boundaries: bounds, end: drill.beats, phraseEnds: phraseEndWindows(p, plan, task.from, task.to) });
  // §2.8 the same acceptance as the strict judge: ornaments, edition variants, wide chords (accept.ts)
  const fa = acceptFlex(p, task.from, drill.notes, fx0, { handSpan: x.handSpan, variants: x.variants });
  return { ...fx0, acc: fa.acc, errors: fa.errors };
}

/** SPEC-STOPPED-TAKES: the errors of a part of a piece take (`x.drill`: cut at the stop), on the piece's own limits and with what a
 *  teacher accepts, as pieceTake counts them. */
export function piecePartErrors(x: PieceTakeIn): TakeErrors | undefined {
  const task = x.ft.task!;
  const g = x.inst.grade(x.drill, x.bpm, x.m, x.played, x.frames, x.cal);
  const m = acceptWritten(x.p, task.from, g.m, { handSpan: x.handSpan, variants: x.variants }).m;
  const e = x.ft.pre ? m.errors : x.flexible ? flexOf(x, task, g.played).errors : judgeTake(x.p, task.from, m, task.tempo, x.plan.target, { mic: (x.m.src ?? x.src) === 'mic' }).errors;
  const say = e ? saidErrors(x.p, task.from, e) : null;
  return e && say ? { ...e, say } : e;
}

/** A take made of stops, recorded through the coach's own steps: the untimed pass, the spot's, from memory, or the ladder's. */
function stoppedRep(x: PieceTakeIn, o: { base: Pick<PieceTakeOut, 'm' | 'played' | 'src' | 'orn' | 'ornWhy'>; src: TakeSrc; played: PlayedNote[] }): PieceTakeOut {
  const { p, plan, flow, ft, lang } = x;
  const task = ft.task!;
  const m = { ...o.base.m, accuracy: x.m.accuracy, verdict: x.m.verdict, stopped: x.m.stopped, ...(x.m.errors ? { errors: x.m.errors } : {}) };
  const base = { ...o.base, m };
  const acc = x.m.accuracy;
  const said = missWhy(m);
  const why = said[lang];
  if (ft.pre) {
    const r = task.spot === 'free' ? recordSpotPre(plan, flow, { acc, stopped: true }) : recordPre(plan, flow, task.chunk, ft.pre, { acc, stopped: true });
    return { ...base, kind: 'pre', plan: r.plan, flow: r.flow, events: task.spot === 'free' ? r.events : withNextUp(r.plan, r.flow, p, r.events as FlowEvent[], task), res: { acc, timingOk: true, stopped: true, errorBar: null }, clean: false, why, whyEn: said.en };
  }
  const { barNotes, barErrors } = barCounts(p, task.from, m.perNote.map((r) => ({ beat: r.exp.beat })), m.errors?.list ?? []);
  const t0 = p.bars[task.from]?.start ?? 0;
  const at = p.bars.findIndex((b) => x.m.stopped!.beat + t0 >= b.start - 1e-6 && x.m.stopped!.beat + t0 < b.start + b.beats - 1e-6);
  const nr = x.noRep;
  const bar = (b: number): number => nr?.map[b] ?? b;
  const back = (r: Record<number, number>): Record<number, number> => Object.fromEntries(Object.entries(r).map(([k, v]) => [bar(Number(k)), v]));
  const worst = worstBar(barErrors) ?? (at >= 0 ? at : null);
  const res: RepResult = { acc, ...(m.errors ? { errors: m.errors } : {}), timingOk: true, stopped: true, part: true, ...(o.src === 'mic' ? { mic: true } : {}), errorBar: worst === null ? null : bar(worst), ...(at >= 0 ? { stopBars: [bar(at)] } : {}), barErrors: back(barErrors), barNotes: back(barNotes) };
  const out = { ...base, res, clean: false, why, whyEn: said.en, issue: 'stopped' as const, recovery: null };
  if (ft.memory) {
    const r = recordMemory(flow, ft.memory, false, x.day);
    return { ...out, kind: 'memory', plan, flow: r.flow, events: r.events };
  }
  const runTask = nr ? { ...task, from: 0, to: nr.to } : task;
  const r = recordFlowRep(plan, flow, runTask, res, x.now, { ok: true }, x.level);
  return { ...out, kind: 'rep', plan: x.repCtx ? withRep(r.plan, { ...x.repCtx, now: x.now.toISOString() }) : r.plan, flow: r.flow, events: withNextUp(r.plan, r.flow, p, r.events, runTask) };
}

/** One take: graded by the instrument, judged and recorded by the one coach. */
export function pieceTake(x: PieceTakeIn): PieceTakeOut {
  const { p, plan, flow, ft, drill, inst, lang } = x;
  const task = ft.task!;
  const src: TakeSrc = x.m.src ?? x.src;
  const g = inst.grade(drill, x.bpm, x.m, x.played, x.frames, x.cal);
  // §2.8 what a teacher accepts is never an error: ornament realisations, edition variants, wide chords spread
  const m = acceptWritten(p, task.from, g.m, { handSpan: x.handSpan, variants: x.variants }).m;
  const played = g.played;
  // owner 2026-12-13 (ornaments: two marks): each sign in the take's bars, graded on the notes as played (before the
  // acceptance above dropped the ornament's notes): left out, clean, or rough — never the take's own verdict
  const ornRaw = gradeOrnaments(p, task.from, g.m, ft.pre ? null : task.tempo);
  const orn = x.noRep ? ornRaw.map((o) => ({ ...o, bar: x.noRep!.map[o.bar] ?? o.bar })) : ornRaw;
  const ornTask = !!task.bps?.orn;
  const ornAll = allOrnamentsClean(orn);
  const ornWhy = ornLine(ornRaw, (b) => cap(barLabel(p, b, b, lang)), lang) ?? (ornTask && orn.length && !ornAll ? (lang === 'he' ? 'הפעם עם הקישוטים.' : 'This time with the ornaments.') : null);
  const base = { m, played, src, ...(orn.length ? { orn, ornWhy } : {}) };
  // SPEC-STOPPED-TAKES: a take made of stops is never clean (its notes were read up to the last one played; `stopped` is the judge's
  // own word for it), its errors those of every stop it stands for, and it broke in the bar it stopped in
  const cutAt = x.m.stopped;
  if (cutAt) return stoppedRep(x, { base, src, played });
  if (!ft.pre && notPlayed(m)) return { ...base, kind: 'void', plan, flow, events: [], res: { acc: m.accuracy, timingOk: false, errorBar: null }, clean: false, why: null, whyEn: null };
  if (ft.pre && task.spot === 'free') {
    // the trouble spot's untimed pass (coach.ts): practice, never toward the tempo
    const stopped = m.hesitations > 1;
    const r = recordSpotPre(plan, flow, { acc: m.accuracy, stopped, ...(orn.length ? { orn } : {}) });
    return { ...base, kind: 'pre', plan: r.plan, flow: r.flow, events: r.events, res: { acc: m.accuracy, timingOk: true, stopped, errorBar: null, ...(orn.length ? { orn } : {}) }, clean: repClean({ acc: m.accuracy, timingOk: true, stopped }) && (!ornTask || ornAll), why: null, whyEn: m.why?.en ?? null };
  }
  // §3 stages 2–4 (SPEC-PIECE-TOUCH): a gross articulation miss is named (MIDI), never graded; the read-through names none
  const gross = inst.musicGraded(src) && ft.pre !== 'probe' ? grossLine(m.touch, lang) : null;
  if (ft.pre) {
    const stopped = m.hesitations > 1;
    const on = played.map((n) => n.on);
    const r = recordPre(plan, flow, task.chunk, ft.pre, { acc: m.accuracy, stopped, ...(on.length ? { ms: Math.max(...on) - Math.min(...on) } : {}) });
    return { ...base, kind: 'pre', gross, plan: r.plan, flow: r.flow, events: withNextUp(r.plan, r.flow, p, r.events, task) as FlowEvent[], res: { acc: m.accuracy, timingOk: true, stopped, errorBar: null }, clean: repClean({ acc: m.accuracy, timingOk: true, stopped }), why: null, whyEn: m.why?.en ?? null };
  }
  // notes first, then time against a fair, tempo-relative tolerance; the music layer never blocks a ladder take (judge.ts)
  const j = judgeTake(p, task.from, m, task.tempo, plan.target, { mic: src === 'mic' });
  let recovery = recoveryLine(j.recovery);
  // §2.8 continuity, stored per take beside accuracy (continuity.ts)
  // how clean the take was: the one quality of every module (tempo/step.ts takeQuality); a flexible piece moves with its player, so
  // nothing is read against the click there
  // (the notes as the piece's judge counted them, on its own time limits; a flexible take's below, on its own count)
  let q = takeQuality({ ...m, verdict: undefined, ...(j.errors ? { errors: j.errors, accuracy: j.acc } : {}), ...(x.flexible ? { timingSD: null, ioiCv: undefined, hesitations: 0 } : {}) }, drill);
  let res: RepResult = { ...j, q, continuity: continuityOf(m, task.tempo, j.recovery) };
  let issue: PieceTakeOut['issue'] = j.issue;
  let why = takeLine(p, task.from, m, j, lang, inst.parts);
  let whyEn = lang === 'en' ? why : takeLine(p, task.from, m, j, 'en', inst.parts);
  // a flexible piece: accuracy and timing on the player's own smooth tempo, not the click's grid (rubato.ts)
  if (x.flexible && played.length) {
    const t0b = p.bars[task.from]?.start ?? 0;
    const fx = flexOf(x, task, played);
    const barOf = (at: number) => p.bars.findIndex((b) => at >= b.start - 1e-6 && at < b.start + b.beats - 1e-6);
    // per bar, the written notes and the errors (the coach's concentration rule, coach.ts)
    const { barNotes, barErrors } = barCounts(p, task.from, drill.notes, fx.errors.list);
    const hesBar = fx.hesitations.length ? barOf(fx.hesitations[0] + t0b) : -1;
    const errorBar = worstBar(barErrors) ?? (hesBar >= 0 ? hesBar : null);
    const ok = repClean({ acc: fx.errors.share, errors: fx.errors, timingOk: fx.ok });
    q = takeQuality({ ...m, verdict: undefined, errors: fx.errors, accuracy: fx.errors.share, timingSD: null, ioiCv: undefined, hesitations: 0 }, drill);
    recovery = null; // the player's own tempo: no click to get back to (rubato.ts)
    // §2.8: the hesitations are the flexible take's stops; its u is read from the reached (median local) tempo
    res = { acc: fx.errors.share, errors: fx.errors, timingOk: fx.ok, stopped: false, errorBar, ...(fx.hesitations.length ? { stopBars: [...new Set(fx.hesitations.map((h) => barOf(h + t0b)))].filter((b) => b >= 0) } : {}), barErrors, barNotes, q, continuity: { stops: fx.hesitations.length, restarts: 0, rec: null }, reachedBpm: fx.reachedBpm, notesOnly: true, ...(src === 'mic' ? { mic: true } : {}) };
    why = ok ? null : flexWhy(fx, errorBar, p, task.from, lang);
    whyEn = ok ? null : lang === 'en' ? why : flexWhy(fx, errorBar, p, task.from, 'en');
    issue = ok ? null : fx.errors.share < CLEAN_ACC - 1e-9 ? 'notes' : 'steady';
  }
  // §2.8 a run without the repeats is the whole piece: its bar results on the full piece's bars, logged as bars 0…to
  const nr = x.noRep;
  let runTask = task;
  if (nr) {
    const back = (o?: Record<number, number>) => (o ? Object.fromEntries(Object.entries(o).map(([k, v]) => [nr.map[Number(k)] ?? Number(k), v])) : o);
    res = { ...res, ...(res.barErrors ? { barErrors: back(res.barErrors) } : {}), ...(res.barNotes ? { barNotes: back(res.barNotes) } : {}), ...(typeof res.errorBar === 'number' ? { errorBar: nr.map[res.errorBar] ?? res.errorBar } : {}), ...(res.stopBars ? { stopBars: res.stopBars.map((b) => nr.map[b] ?? b) } : {}) };
    runTask = { ...task, from: 0, to: nr.to };
  }
  if (orn.length) res = { ...res, orn };
  const ok = repClean(res);
  if (ft.memory) {
    const r = recordMemory(flow, ft.memory, ok, x.day);
    return { ...base, kind: 'memory', plan, flow: r.flow, events: r.events, res, clean: ok, why, whyEn, issue, recovery };
  }
  // the music layer is graded where the instrument's input can measure it (MIDI keyboard); elsewhere it never blocks
  // SPEC-PIECE-TOUCH §4: the lines of the piece's level — the "learned" ones make the music stage's good rep (from Level 4
  // the frozen W6 set), all of them the "fully learned" verdict (res.tOk, a piece with a touch layer only)
  const graded = inst.musicGraded(src);
  const tv = touchVerdict(m.touch, x.level, !!x.voicing);
  const worst = tv.worst?.id;
  const touch = graded ? { ok: tv.learnOk, ...(worst ? { worst } : {}) } : { ok: true };
  if (graded && m.touch && plan.touch?.bars.length) res = { ...res, tOk: tv.fullOk, ...(tv.fullOk ? {} : { tf: touchFails(p, task.from, tv, x.noRep?.map) }) };
  // §4 / §7 the shadow (logged only): the staccato by both rules, the phrase shape from Level 6
  const shape = graded && typeof x.level === 'number' && x.level >= 6 ? phraseShape(p, task.from, phraseEndBars(p, plan.phraseEnds, task.from, task.to), m.perNote ?? [], velSpan(x.cal)) : null;
  const shadow = graded ? touchShadow(m.touch, shape) : null;
  // stages 2–4 on timed takes too: the ladder under the music stage's tempo
  const grossT = !ft.memory && task.tempo < MUSIC_FROM * plan.target ? gross : null;
  const r = recordFlowRep(plan, flow, runTask, res, x.now, touch, x.level);
  const logged = r.plan.log.length > plan.log.length ? !!r.plan.log[r.plan.log.length - 1]?.clean : ok;
  const repPlan = x.repCtx ? withRep(r.plan, { ...x.repCtx, now: x.now.toISOString() }) : r.plan;
  // owner 2026-12-13: announced = marked = graded (stages.ts withNextUp)
  // (an add-ornaments take is clean with its ornaments only: the screen's verdict says so, and why)
  const ornMiss = ornTask && logged && orn.length > 0 && !ornAll;
  // (SPEC-PIECE-TOUCH: the add-a-layer step's take is clean with its touch too; the screen's touch line says what missed)
  const touchMiss = ornTask && logged && res.tOk === false;
  return { ...base, kind: 'rep', gross: grossT, ...(shadow ? { shadow } : {}), plan: repPlan, flow: r.flow, events: withNextUp(r.plan, r.flow, p, r.events, runTask), res, clean: logged && !ornMiss && !touchMiss, why: ornMiss ? ornWhy : why, whyEn: ornMiss ? ornLine(ornRaw, (b) => cap(barLabel(p, b, b, 'en')), 'en') ?? 'This time with the ornaments.' : whyEn, issue, recovery };
}
