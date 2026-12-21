// SPEC-REPERTOIRE-READING §7.2 (P8): does the Repertoire and Sight-reading measure track true skill? Synthetic learners
// with true latent values (a repertoire level, a reading tier and speed, how clean they play, a learning rate) practise
// the piano library and the k-read excerpts for weeks, through the REAL engine on every session:
//   • the pieces are stored plans (coach PlanState + RepLog, whole-piece runs) read by progressView `repertoireArea`
//     (repStateOf → repPassOf → axisRankStageA with the character condition → promote), cached by `withRep`;
//   • the next piece is the "Toward Level N" shelf's first pick (repLadder `shelfOf`), the level needs no round
//     (owner 2026-12-18); refresh by the §2.7 state;
//   • every read is a generated k-read excerpt taken through `applyDrillTake` (the one take path, page-sight channel, read facts), read by
//     progressView `readingArea` (fresh attempts only, the tempo factor, READING_PASS, the round);
//   • the axis store persists what the session-end writer persists (rankHW, the sticky passes, shownHW, barHW).
// Measurement only: nothing here is used by the app, and nothing here tunes a constant (the pass rule is frozen).

import { courseAreas, readingArea, freshRoundDrills, repertoireArea, instrumentExercises, piecesRowOf, type AreaRow, type ProgressSources } from '../../progressView';
import { sightDrill } from '../../channelPlan';
import { areasOf } from '../../areaMap';
import type { AxisStore } from '../../progressSources';
import { mergePassRecords, mergeRepPasses, type AxisPass } from '../../axisRank';
import { shelfOf } from '../../repLadder';
import { libraryFor, libraryPieceId } from '../../../content/classicalLibrary';
import { labelOf } from '../../../content/library/pieceLabels';
import { PIECE_FACTS } from '../../../content/library/pieceFacts';
import { charClassOf, withRep } from '../../piece/repState';
import { modelOfTable, modelOf, estimateLevel } from '../../piece/pieceDifficulty';
import { repCtxOf, repertoireSkipsEtudes, transferPasses, type RepPieceLike } from '../../repertoireArea';
import { etudePartOf } from '../../etudes';
import type { PlanState, RepLog } from '../../piece/coach';
import { newBpsState } from '../../piece/bps';
import type { Piece } from '../../piece/score';
import type { CourseId } from '../../courses';
import { generate } from '../../drills/generate';
import { familyById, levelKeys } from '../../drills/plan';
import { newItem } from '../../drills/ladder';
import { applyDrillTake } from '../../drills/exerciseGroup';
import { defaultChannel } from '../../drills/channel';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../../drills/types';
import { readFactsOf, readingTierOfDrill } from '../readingTier';
import { mulberry32, normal, type Rng } from './prng';
import type { LibraryItem } from '../../library/schema';

const COURSE: CourseId = 'keys';
const DAY0 = Date.UTC(2027, 0, 4, 0, 0, 0);
const sig = (x: number) => 1 / (1 + Math.exp(-x));
/** The level this harness measures: Repertoire › Pieces. SPEC-ETUDES §14: on the classical track the Repertoire level is the
 *  lower of Pieces and Études (once the catalogue holds every level, 2026-12-21), and a simulated learner plays pieces only
 *  (no étude: its pool skips them, below), so the Repertoire level itself is null for it by the rule. What these learners
 *  practise, and what the app's own shelf is built from (ui/RepShelf: piecesRowOf), is the Pieces line. */
const piecesLevel = (row: AreaRow | null | undefined): number | null => (row ? piecesRowOf(row).level : null);
const isoAt = (day: number, minute: number) => new Date(DAY0 + day * 86_400_000 + (11 * 60 + minute) * 60_000).toISOString();

// ---------------------------------------------------------------------------------------------------------------- truth

export type ProfileName = 'typical' | 'dose-only' | 'slow-careful' | 'fast-sloppy' | 'easy-agile' | 'memoriser' | 'reader' | 'returner' | 'upload-gamer' | 'teacher';

export interface RRLearner {
  id: number;
  profile: ProfileName;
  seed: number;
  /** True repertoire level at the start (continuous, 0–8) and its rise per practice week. */
  rep0: number;
  repRate: number;
  /** True reading tier at the reference speed, and its rise per practice week. */
  read0: number;
  readRate: number;
  /** The share of the excerpt's start tempo the learner reads at (1 = the reference speed). */
  speed: number;
  /** P(clean) of a whole-piece run at the learner's current tempo (cold runs × 0.85). */
  clean: number;
  /** The highest tempo share the learner ever plays (slow-careful: 0.6). */
  uCap: number;
  daysPerWeek: number;
  /** Pieces worked at once (0 = none: a reader who plays no pieces this term). */
  active: number;
  readsPerDay: number;
  /** Also drills k-read items (its drill ladder sits at its true reading tier): the sight dose follows that level. */
  drills: boolean;
  /** easy-agile: only class-A library pieces at level ≤ this. */
  easyMax?: number;
  /** memoriser: the same few excerpts over and over. */
  repeatReads?: boolean;
  /** returner: practise until this day, then nothing until `backDay`. */
  awayFrom?: number;
  backDay?: number;
}

/** The true repertoire level on day d (practice weeks so far × rate). */
const repTrue = (l: RRLearner, weeks: number) => Math.min(8, l.rep0 + l.repRate * weeks);
const readTrue = (l: RRLearner, weeks: number) => Math.min(8.5, l.read0 + l.readRate * weeks);

export function makeLearners(n: Record<ProfileName, number>, seed: number): RRLearner[] {
  const rng = mulberry32(seed);
  const u = (a: number, b: number) => a + (b - a) * rng();
  const out: RRLearner[] = [];
  let id = 0;
  const base = (profile: ProfileName): RRLearner => ({
    id: id++,
    profile,
    seed: Math.floor(rng() * 2 ** 31),
    rep0: u(0, 6),
    repRate: u(0.03, 0.12),
    read0: u(0, 6),
    readRate: u(0.03, 0.12),
    speed: u(0.6, 1.25),
    clean: u(0.55, 0.8),
    uCap: 1,
    daysPerWeek: 4 + Math.floor(rng() * 3),
    active: 2,
    readsPerDay: 1,
    drills: true,
  });
  for (let i = 0; i < n.typical; i++) out.push(base('typical'));
  for (let i = 0; i < n['dose-only']; i++) out.push({ ...base('dose-only'), drills: false });
  // slow-careful and fast-sloppy come in pairs of equal true skill (same rep0 / rate / days)
  for (let i = 0; i < n['slow-careful']; i++) {
    const a = { ...base('slow-careful'), uCap: 0.6, clean: 0.9 };
    out.push(a);
    if (i < n['fast-sloppy']) out.push({ ...a, id: id++, profile: 'fast-sloppy', uCap: 1, clean: 0.3 });
  }
  for (let i = 0; i < n['easy-agile']; i++) out.push({ ...base('easy-agile'), rep0: u(3, 6), easyMax: 2 });
  for (let i = 0; i < n.memoriser; i++) out.push({ ...base('memoriser'), repeatReads: true, readsPerDay: 6 });
  for (let i = 0; i < n.reader; i++) out.push({ ...base('reader'), active: 0, readsPerDay: 8 });
  for (let i = 0; i < n.returner; i++) out.push({ ...base('returner'), awayFrom: 70, backDay: 70 + 182 });
  for (let i = 0; i < n['upload-gamer']; i++) out.push({ ...base('upload-gamer'), rep0: u(0.5, 3), uCap: 0.4, clean: 0.85, active: 1 });
  for (let i = 0; i < n.teacher; i++) out.push(base('teacher'));
  return out;
}

// ---------------------------------------------------------------------------------------------------------- the store

interface AreaStore {
  rankHW: number | null;
  shownHW: number | null;
  barHW: { next: number; into: number } | null;
  passes: AxisPass[];
}
class SimStore implements AxisStore {
  a: Record<string, AreaStore> = {};
  private get(area: string): AreaStore {
    return (this.a[area] ??= { rankHW: null, shownHW: null, barHW: null, passes: [] });
  }
  rankHW(_c: CourseId, area: string) {
    return this.get(area).rankHW;
  }
  shownHW(_c: CourseId, area: string) {
    return this.get(area).shownHW;
  }
  barHW(_c: CourseId, area: string) {
    return this.get(area).barHW;
  }
  courseHW() {
    return null;
  }
  placedTier() {
    return null;
  }
  passes(_c: CourseId, area: string) {
    return this.get(area).passes;
  }
  /** What axisWrite.ts stores at session end (merge max / union). */
  write(row: AreaRow, rep: boolean) {
    const s = this.get(row.area);
    const lvl = row.persist && row.persist.shown !== undefined ? row.persist.shown : row.level;
    if (lvl !== null) s.shownHW = Math.max(s.shownHW ?? -1, lvl);
    if (row.persist?.rankHW != null) s.rankHW = Math.max(s.rankHW ?? -1, row.persist.rankHW);
    if (row.persist?.passes.length) s.passes = rep ? mergeRepPasses(s.passes, row.persist.passes) : mergePassRecords(s.passes, row.persist.passes);
    if (row.bar) s.barHW = { next: row.bar.next, into: row.bar.into };
  }
}

// ---------------------------------------------------------------------------------------------------------- the pieces

interface LibPiece {
  id: string;
  exId: string;
  level: number;
  cls?: string;
  bars: number;
  model: ReturnType<typeof modelOfTable>;
}
let LIB: Map<string, LibPiece> | null = null;
function lib(): Map<string, LibPiece> {
  if (LIB) return LIB;
  LIB = new Map();
  // the simulated learner holds the Classical track (src below): the jazz roots shelf counts in Jazz (SPEC-TRACKS §2), so
  // this learner does not practise it (its records would never reach the Classical level the truth is compared with)
  for (const it of libraryFor('piano')) {
    if (it.period === 'jazz-roots') continue;
    // owner decision 2026-12-19: on the classical piano track a learned étude counts only in Repertoire · Études, never as a
    // piece, so this Pieces learner's pool has none (the engine's own pool, repertoireArea.libraryExercises, skips them too)
    if (repertoireSkipsEtudes('piano', 'classical') && etudePartOf(it)) continue;
    const f = PIECE_FACTS[it.id];
    if (!f) continue;
    LIB.set(libraryPieceId(it.id), { id: it.id, exId: 'rep:' + libraryPieceId(it.id), level: labelOf(it).level, cls: charClassOf(it), bars: Math.max(1, f.b), model: modelOfTable(f.d) });
  }
  return LIB;
}

/** The highest tempo share at which the piece's true level (label − the model's drop) is within the learner's level. */
function reachOf(level: number, model: { dropAt(u: number): number | null }, theta: number, cap: number): number | null {
  let best: number | null = null;
  for (let x = 30; x <= Math.round(cap * 100); x++) {
    const d = model.dropAt(x / 100);
    if (d === null) continue;
    if (level - d <= theta + 0.25) best = x / 100;
  }
  return best;
}

interface SimPiece {
  sp: RepPieceLike;
  level: number;
  model: { dropAt(u: number): number | null };
  reach: number | null;
  uCur: number;
  days: number;
  doneDay: number | null;
  lastAt: string | null;
}

/** A whole-piece plan on the one loop (SPEC-PRACTICE-LOOP P5: the scheduler's state, one unit; no classic fields). */
function newPlan(bars: number, target: number): PlanState {
  return { target, backward: false, chunks: [{ id: 'c0', kind: 'chunk', from: 0, to: bars - 1, tempo: target, status: 'open', best: 0 }], order: ['c0'], day: '', done: false, log: [], sections: [0], bps: newBpsState([{ from: 0, to: bars - 1 }], [0], target) };
}

/** One whole-piece take. */
function take(p: SimPiece, rng: Rng, at: string, u: number, pClean: number, cold: boolean): boolean {
  const clean = rng() < pClean;
  const acc = clean ? 0.955 + 0.045 * rng() : 0.78 + 0.16 * rng();
  const stops = clean ? 0 : rng() < 0.5 ? 1 : 0;
  const tgt = p.sp.plan.target;
  const e: RepLog = { at, chunk: 'c0', tempo: Math.round(u * tgt), acc, clean, from: 0, to: p.sp.plan.chunks[0].to, cold, stops, restarts: 0, u };
  p.sp.plan = withRep({ ...p.sp.plan, log: [...p.sp.plan.log, e] }, repCtxOf(p.sp, at));
  p.lastAt = at;
  return clean && acc >= 0.97;
}

// ---------------------------------------------------------------------------------------------------------- the reads

interface ReadLevel {
  id: string;
  tier: number;
}
let READ_LEVELS: ReadLevel[] | null = null;
function readLevels(): ReadLevel[] {
  if (READ_LEVELS) return READ_LEVELS;
  const ax = areasOf(COURSE).find((a) => a.id === 'reading')!;
  const ids = new Set(familyById('k-read')!.levels.map((l) => l.id));
  READ_LEVELS = instrumentExercises(COURSE, ax).filter((e) => ids.has(e.id)).map((e) => ({ id: e.id, tier: e.tier }));
  return READ_LEVELS;
}
function readDrill(levelId: string, salt: number): Drill | null {
  const lv = familyById('k-read')!.levels.find((l) => l.id === levelId)!;
  const keys = levelKeys(lv, DEFAULT_DRILL_SETTINGS.keyOrder);
  const spec = lv.specs[salt % lv.specs.length];
  try {
    return generate({ ...spec, key: keys[salt % keys.length], option: (spec.option ?? 0) + 2 * (20_000 + salt) });
  } catch {
    return null;
  }
}
const metrics = (clean: boolean, bpm: number): TakeMetrics => ({ verdict: clean ? 'clean' : 'not', bpm, nps: 4, accuracy: clean ? 0.97 : 0.7, wrong: clean ? 0 : 3, missing: 0, timingMean: 0, timingSD: 5 }) as unknown as TakeMetrics;

// --------------------------------------------------------------------------------------------------------- the result

export interface RRResult {
  learner: RRLearner;
  /** Truth at the end (and at the return for a returner, before it plays). */
  repTrue: number;
  readTrue: number;
  /** The Repertoire › Pieces level (what the simulated learner practises). */
  rep: number | null;
  /** The Repertoire level itself: the lower of Pieces and Études, null while no étude is learned (SPEC-ETUDES §14). */
  repAll: number | null;
  read: number | null;
  learned: number;
  pieces: number;
  reads: number;
  /** Rank above the best evidence (a pass tier), anywhere in the run. */
  noEvidenceRise: number;
  /** A bar drawn past 92 % below the top. */
  fullBar: number;
  /** A piece learned (2 runs, one cold) at a tempo below every floor: "learned" with no credited level (§2.4). */
  nullAfterLearn: number;
  /** returner: levels before the gap / at the return, refresh states at the return, kept after one clean cold run. */
  ret?: { repBefore: number | null; repBack: number | null; readBefore: number | null; readBack: number | null; refreshAtBack: number; learnedAtBack: number; keptAfter: number; refreshAfter: number; notKept?: string[] };
  /** teacher: the rank before the mark, with it, after the undo (live view and stored high-water). */
  teach?: { before: number | null; hwBefore: number | null; marked: number | null; undone: number | null; hwAfterUndo: number | null; nMarked: number };
  /** easy-agile: transfer cells per exercise id (max), and the Repertoire bar's missing condition at the end. */
  xferMaxPerId?: number;
  xferCells?: number;
  missing?: string[];
  /** easy-agile: the levels of the course's drill areas at the end (no drill was ever played: transfer alone). Repertoire
   *  and Reading are the areas fed by played pieces, so they are not here (Repertoire · Études: see `etudes`). */
  otherAreas?: Record<string, number | null>;
  /** easy-agile: Repertoire · Études at the end (SPEC-ETUDES §4.2: a learned étude counts in Études at once, a piece-fed
   *  sub-area beside Pieces; the transfer never reaches it). */
  etudes?: { level: number | null; learned: number };
  /** Every piece started: the practice day and its label (challenge rises without rank, §4.3). */
  starts: { day: number; level: number }[];
  /** The Repertoire level by week (the end of each week). */
  weekly: (number | null)[];
  /** upload-gamer: the highest credited tier of an upload. */
  uploadTier?: number | null;
  /** Wall time of this learner (ms). */
  ms: number;
  /** The final item store (inspection). */
  items?: Record<string, ItemState>;
}

export interface RROpts {
  weeks: number;
  /** Uploads for the upload gamer (hard pieces as the learner's own scores, no library id). */
  uploads?: { piece: Piece; target: number }[];
  /** Every row the learner's sessions derive (Repertoire and Sight-reading): the caller's sweeps (rr-no-zero). */
  onRow?: (row: AreaRow, learner: RRLearner) => void;
}

// ---------------------------------------------------------------------------------------------------------- the run

export function simulateRR(l: RRLearner, o: RROpts): RRResult {
  const t0 = Date.now();
  const rng = mulberry32(l.seed);
  const store = new SimStore();
  const items: Record<string, ItemState> = {};
  const pieces: SimPiece[] = [];
  const started = new Set<string>();
  const L = lib();
  let readSalt = l.seed % 100_000;
  const fixedReads: Drill[] = [];
  let reads = 0;
  let pw = 0; // practice weeks (for the truth)
  const S: { repRow: AreaRow | null; readRow: AreaRow | null; repPasses: AxisPass[]; repInp: ReturnType<typeof repertoireArea> } = { repRow: null, readRow: null, repPasses: [], repInp: null };
  const res: Partial<RRResult> = { noEvidenceRise: 0, fullBar: 0, nullAfterLearn: 0 };
  const endDay = l.backDay !== undefined ? l.backDay + 14 : o.weeks * 7;
  let practiceDays = new Set<number>();
  const src = (day: number): ProgressSources => ({ items, pieces: pieces.map((p) => p.sp), axis: store, track: 'classical', now: DAY0 + day * 86_400_000 + 20 * 3_600_000 });
  const view = (day: number) => {
    const r = repertoireArea(COURSE, src(day));
    const rr = readingArea(COURSE, src(day));
    return { r, rr };
  };
  const check = (row: AreaRow, passes: AxisPass[]) => {
    const best = passes.reduce((m, p) => Math.max(m, p.tier), -1);
    const lv = piecesLevel(row);
    if (lv !== null && lv > best) res.noEvidenceRise!++;
    if (row.bar && row.level !== null && row.level < row.top && row.bar.into > 0.92 + 1e-9) res.fullBar!++;
  };
  const record = (day: number) => {
    const { r, rr } = view(day);
    if (r) {
      if (process.env.RR_TRACE && JSON.stringify([r.row.level, r.row.round]) !== JSON.stringify([S.repRow?.level, S.repRow?.round])) console.log('day', day, 'rep', r.row.level, JSON.stringify(r.row.round), r.inp.pieces.map((p) => `${p.key.slice(4, 16)}:${p.state.tierHW}`).join(' '));
      S.repRow = r.row;
      S.repInp = r;
      S.repPasses = r.passes;
      check(r.row, r.passes);
      o.onRow?.(r.row, l);
      store.write(r.row, true);
      for (const p of r.inp.pieces) if (p.state.tierHW === null && p.state.u !== null) res.nullAfterLearn!++;
    }
    if (rr) {
      S.readRow = rr;
      check(rr, store.passes(COURSE, 'reading').concat(rr.persist?.passes ?? []));
      o.onRow?.(rr, l);
      store.write(rr, false);
    }
  };

  const pickPiece = (day: number, theta: number): SimPiece | null => {
    let cand: LibPiece[] = [];
    if (l.profile === 'upload-gamer' && o.uploads?.length) {
      const k = pieces.length;
      if (k >= o.uploads.length) return null;
      const up = o.uploads[k];
      const bars = up.piece.bars.length;
      const sp: RepPieceLike = { id: `up-${k}`, instrument: 'piano', plan: newPlan(bars, up.target), piece: up.piece };
      const model = modelOf(up.piece, up.target);
      const level = estimateLevel(up.piece, up.target);
      return { sp, level, model, reach: 0.4, uCur: 0.4, days: 0, doneDay: null, lastAt: null };
    }
    if (l.easyMax !== undefined) cand = [...L.values()].filter((p) => p.cls === 'A' && p.level <= l.easyMax! && !started.has(p.exId));
    else if (S.repRow && S.repInp) {
      const lead = new Set(pieces.filter((p) => p.doneDay === null).map((p) => 'rep:' + (p.sp.libId ? libraryPieceId(p.sp.libId) : p.sp.id)));
      const sh = shelfOf(piecesRowOf(S.repRow), S.repInp.inp.exercises, S.repPasses, undefined, DAY0 + day * 86_400_000, lead);
      cand = (sh?.picks ?? []).map((x) => L.get(x.exId.slice(4))!).filter((p) => p && !started.has(p.exId));
    }
    // the learner takes a pick they can play; else (no shelf yet, nothing playable) a library piece at their level
    let pick = cand.find((p) => reachOf(p.level, p.model, theta, l.uCap) !== null);
    if (!pick && l.easyMax === undefined) {
      const near = [...L.values()].filter((p) => !started.has(p.exId) && Math.abs(p.level - Math.floor(theta)) <= 0.5 && reachOf(p.level, p.model, theta, l.uCap) !== null);
      pick = near[Math.floor(rng() * near.length)];
    }
    if (!pick && cand.length) pick = cand[0];
    if (!pick) return null;
    started.add(pick.exId);
    const sp: RepPieceLike = { id: pick.exId.slice(4), libId: pick.id, instrument: 'piano', plan: newPlan(pick.bars, 100) };
    const reach = reachOf(pick.level, pick.model, theta, l.uCap);
    return { sp, level: pick.level, model: pick.model, reach, uCur: reach === null ? 0.3 : Math.max(0.3, 0.6 * reach), days: 0, doneDay: null, lastAt: null };
  };

  let marked: SimPiece[] = [];
  const starts: RRResult['starts'] = [];
  const weekly: (number | null)[] = [];
  for (let day = 0; day < endDay; day++) {
    if (day % 7 === 0) {
      if (day > 0) weekly.push(piecesLevel(S.repRow));
      const d = [0, 1, 2, 3, 4, 5, 6].sort(() => rng() - 0.5).slice(0, l.daysPerWeek);
      practiceDays = new Set(d.map((x) => day + x));
    }
    const away = l.awayFrom !== undefined && day >= l.awayFrom && day < (l.backDay ?? 0);
    // the returner on the day it comes back, before it plays: levels unchanged, refresh states on
    if (l.backDay !== undefined && day === l.backDay) {
      record(day);
      const st = S.repInp?.inp.pieces ?? [];
      res.ret = { repBefore: res.ret?.repBefore ?? null, readBefore: res.ret?.readBefore ?? null, repBack: piecesLevel(S.repRow), readBack: S.readRow?.level ?? null, refreshAtBack: st.filter((p) => p.state.state === 'refresh').length, learnedAtBack: st.filter((p) => p.state.u !== null || p.state.tierHW !== null).length, keptAfter: 0, refreshAfter: 0 };
      // one clean cold run of every learned piece (at its learned u)
      let m = 0;
      for (const p of pieces) if (p.doneDay !== null || p.sp.plan.rep?.learned) take(p, () => 0.5, isoAt(day, m++ * 3), p.sp.plan.rep?.learned?.u ?? p.uCur, 1, true);
      record(day);
      const st2 = S.repInp?.inp.pieces ?? [];
      res.ret.keptAfter = st2.filter((p) => p.state.state === 'kept').length;
      res.ret.refreshAfter = st2.filter((p) => p.state.state === 'refresh').length;
      res.ret.notKept = st2.filter((p) => (p.state.u !== null || p.state.tierHW !== null) && p.state.state !== 'kept').map((p) => `${p.key} ${p.state.state} u=${p.state.u} hw=${p.state.tierHW} learned=${JSON.stringify(pieces.find((x) => (x.sp.libId ? libraryPieceId(x.sp.libId) : x.sp.id) === p.key)?.sp.plan.rep?.learned ?? null)} done=${pieces.find((x) => (x.sp.libId ? libraryPieceId(x.sp.libId) : x.sp.id) === p.key)?.doneDay}}`);
      continue;
    }
    if (l.awayFrom !== undefined && day === l.awayFrom) res.ret = { repBefore: piecesLevel(S.repRow), readBefore: S.readRow?.level ?? null } as RRResult['ret'];
    if (away || !practiceDays.has(day)) continue;
    const theta = repTrue(l, pw);
    const thetaR = readTrue(l, pw);
    pw += 1 / l.daysPerWeek;
    let minute = 0;
    const at = () => isoAt(day, (minute += 3));
    // 2. a refresh: a learned piece in the refresh state (or every 2nd week the one played longest ago) gets a cold run
    const done = pieces.filter((p) => p.doneDay !== null && p.lastAt?.slice(0, 10) !== isoAt(day, 0).slice(0, 10));
    const due = (S.repInp?.inp.pieces ?? []).filter((x) => x.state.state === 'refresh').map((x) => x.key);
    const ref = done.find((p) => due.includes(p.sp.libId ? libraryPieceId(p.sp.libId) : p.sp.id)) ?? (day % 14 < 2 ? done.sort((a, b) => ((a.lastAt ?? '') < (b.lastAt ?? '') ? -1 : 1))[0] : undefined);
    if (ref) take(ref, rng, at(), ref.sp.plan.rep?.learned?.u ?? ref.uCur, l.clean * 0.85, true);
    // 3. the pieces being learned
    let act = pieces.filter((p) => p.doneDay === null);
    const want = l.profile === 'reader' ? (day % 56 === 0 ? 1 : 0) : l.active;
    while (act.length < want) {
      const p = pickPiece(day, theta);
      if (!p) break;
      pieces.push(p);
      starts.push({ day, level: p.level });
      act = pieces.filter((q) => q.doneDay === null);
    }
    for (const p of act) {
      p.days++;
      if (p.reach !== null) p.uCur = Math.min(p.reach, p.uCur + 0.25 * (p.reach - p.uCur) + 0.02);
      for (let k = 0; k < 3; k++) {
        const cold = k === 0 && p.lastAt?.slice(0, 10) !== isoAt(day, 0).slice(0, 10);
        take(p, rng, at(), p.uCur, p.reach === null ? 0.05 : l.clean * (cold ? 0.85 : 1), cold);
      }
      const learned = !!p.sp.plan.rep?.learned;
      if ((learned && p.reach !== null && p.uCur >= p.reach - 0.02 && (p.sp.plan.rep?.learned?.u ?? 0) >= p.reach - 0.05) || p.days >= 20) p.doneDay = day;
    }
    // 4. reads, under the real scheduler: the daily sight dose (channelPlan `sightDrill`: fresh excerpts at the learner's
    //    Reading tier and one above, 2:1, §4.3 — the tier is the Sight-reading row's level, as App, dailyPlan and Drills
    //    pass it; with none yet, a tier below the k-read drill level — `drills` models a learner who also drills reading,
    //    else the ladder never leaves level 1); a fast reader's longer dose (§4.3: the dose length rises with the reading
    //    pace) is more excerpts from the same dose, each the next fresh one; and the promotion round when offered
    //    (`freshRoundDrills`: one fresh take in each sampled key). The memoriser re-reads the same few excerpts and nothing else.
    const rl = readLevels();
    const read = (d: Drill) => {
      const tx = readingTierOfDrill(d, 'piano');
      const bpm = Math.max(20, Math.round(d.startBpm * l.speed));
      const clean = rng() < sig(1.7 * (thetaR - tx) + Math.log2(1 / l.speed) + 0.4 + 0.3 * normal(rng));
      const st = items[d.itemId] ?? newItem(d);
      items[d.itemId] = applyDrillTake(items, st, metrics(clean, bpm), bpm, at(), DEFAULT_DRILL_SETTINGS, { channel: defaultChannel(d, items[d.itemId]), read: readFactsOf(d, 'piano') }).state;
      reads++;
    };
    const dayStr = isoAt(day, 0).slice(0, 10);
    if (l.repeatReads) {
      while (fixedReads.length < 4) {
        const x = readDrill(rl.find((y) => y.tier >= Math.max(0, Math.floor(l.read0)))?.id ?? rl[0].id, readSalt++);
        if (x) fixedReads.push(x);
      }
      for (let k = 0; k < l.readsPerDay; k++) read(fixedReads[k % fixedReads.length]);
    } else {
      // the k-read drill level the learner works at (its true reading tier; none for a dose-only learner)
      const fam = familyById('k-read')!;
      const start = l.drills ? (fam.levels.filter((x) => (rl.find((y) => y.id === x.id)?.tier ?? 9) <= Math.floor(thetaR)).pop()?.level ?? 1) : undefined;
      const sightOpts = { instrument: 'piano' as const, order: DEFAULT_DRILL_SETTINGS.keyOrder, ...(start !== undefined ? { start } : {}), tier: S.readRow?.level ?? null, key: null, day: dayStr };
      for (let k = 0; k < l.readsPerDay; k++) {
        const dose = sightDrill({ ...sightOpts, items });
        if (!dose) break;
        read(dose);
      }
      const rr = S.readRow;
      if (rr?.round) for (const d of freshRoundDrills(COURSE, 'reading', rr.round.tier, rr.round.keys ?? [], dayStr)) read(d);
    }
    // 5. the teacher (§2.10, §7.2): on the first practice day ≥ 56 a teacher confirms up to 3 learned pieces two levels
    //    above the area's rank; the learner opens the app for a week with the marks in effect (every session end writes
    //    the store) without playing, then the marks are undone. "Undo restores" = the level and the stored rank
    //    high-water are what they were before the marks (no practice happened in between).
    if (l.profile === 'teacher' && day >= 56 && !res.teach) {
      record(day);
      const before = piecesLevel(S.repRow);
      const hwBefore = store.rankHW(COURSE, 'repertoire');
      const tier = Math.min(8, (before ?? 0) + 2);
      marked = pieces.filter((p) => p.sp.plan.rep?.tierHW !== undefined).slice(0, 3);
      for (const p of marked) p.sp.plan = { ...p.sp.plan, rep: { ...p.sp.plan.rep, teacher: { tier, reason: 'sim', by: 't', at: isoAt(day, 600) } } };
      for (let k = 0; k < 7; k++) record(day + k);
      const withMarks = piecesLevel(S.repRow);
      for (const p of marked) {
        const { teacher: _t, ...rest } = p.sp.plan.rep ?? {};
        p.sp.plan = { ...p.sp.plan, rep: rest };
      }
      record(day + 6);
      res.teach = { before, hwBefore, marked: withMarks, undone: piecesLevel(S.repRow), hwAfterUndo: store.rankHW(COURSE, 'repertoire'), nMarked: marked.length };
      day += 6;
      continue;
    }
    record(day);
  }
  record(endDay);
  weekly.push(piecesLevel(S.repRow));
  const fin = S.repInp?.inp.pieces ?? [];
  if (l.profile === 'easy-agile') {
    const xs = transferPasses(COURSE, pieces.map((p) => p.sp), isoAt(endDay, 0));
    const per = new Map<string, number>();
    for (const x of xs) per.set(x.exerciseId, (per.get(x.exerciseId) ?? 0) + 1);
    res.xferCells = xs.length;
    res.xferMaxPerId = Math.max(0, ...per.values());
    // the Pieces line's named condition (its need: the character condition before the bare count)
    const pn = S.repRow?.pieceSubs?.find((x) => x.sub === 'pieces')?.need;
    res.missing = pn ? [pn.kind] : [];
    const rows = courseAreas(COURSE, src(endDay));
    res.otherAreas = Object.fromEntries(rows.filter((a) => a.area !== 'repertoire' && a.area !== 'reading').map((a) => [a.area, a.level]));
    const er = rows.find((a) => a.area === 'repertoire')?.pieceSubs?.find((l) => l.sub === 'etudes');
    if (er) res.etudes = { level: er.level, learned: er.learned ?? 0 };
  }
  if (process.env.RR_DEBUG) console.log(l.profile, JSON.stringify({ read: { level: S.readRow?.level, st: S.readRow?.status, fresh: S.readRow?.fresh, nItems: Object.keys(items).length, sample: Object.values(items).slice(0, 2).map((x) => JSON.stringify({ id: x.itemId, ch: (x as unknown as { channels?: unknown }).channels, takes: x.takes })).join('|'), bar: S.readRow?.bar, round: S.readRow?.round, passes: store.passes(COURSE, 'reading').map((p) => p.exerciseId + '@' + p.tier).join(' ') }, rep: { level: S.repRow?.level, st: S.repRow?.status, bar: S.repRow?.bar, round: S.repRow?.round, passes: S.repPasses.map((p) => `${p.exerciseId}@${p.tier}/${p.key}/${p.cls}/${p.period}`).join(' ') } }));
  if (l.profile === 'upload-gamer') res.uploadTier = fin.reduce<number | null>((m, p) => (p.state.tierHW === null ? m : Math.max(m ?? -1, p.state.tierHW)), null);
  const weeksTotal = pw;
  return {
    ...(res as RRResult),
    learner: l,
    repTrue: repTrue(l, weeksTotal),
    readTrue: readTrue(l, weeksTotal),
    rep: piecesLevel(S.repRow),
    repAll: S.repRow?.level ?? null,
    read: S.readRow?.level ?? null,
    learned: fin.filter((p) => p.state.tierHW !== null).length,
    starts,
    weekly,
    pieces: pieces.length,
    reads,
    ms: Date.now() - t0,
    ...(process.env.RR_ITEMS ? { items } : {}),
  };
}

/** The library items the upload gamer brings (hard pieces, loaded by the caller: the loader is async). */
export function uploadCandidates(n: number): LibraryItem[] {
  return libraryFor('piano').filter((it) => labelOf(it).level >= 7).slice(0, n);
}
