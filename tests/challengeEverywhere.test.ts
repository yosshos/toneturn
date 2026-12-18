// One challenge take app-wide (owner 2026-12-10: "one shared app-wide mechanism, not a piece-only copy"). A principle
// sweep (memory principle-sweep-tests): every module that climbs a tempo is driven through its real entry point —
//   key session (keyCoach via coachStart), By topic and the daily workout's list runs (the family coach's two spiral axes),
//   Licks and Encore's tempo stage (exerciseGroup applyListTake, as LickTrainer / EncoreRun call it), the piece coach
//   (nextTask → recordRep) —
// and for each one three things are checked:
//   C1  a learner who is always clean is offered a challenge;
//   C2  a missed challenge never lowers a later ask: the same learner with challenges off (the shared module's switch,
//       chalOff) is asked, take for take, no faster than the one whose challenges all missed;
//   C3  the decision went through the shared module (src/engine/challenge.ts chalDue, its trace per module), and with the
//       shared switch off no module offers one.
import { afterEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachOwnTake, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, SESSION_MIN, type CoachBackground, type CoachState } from '../src/engine/drills/coach';
import { LIST_RAISE_AFTER, newItem } from '../src/engine/drills/ladder';
import { withStageTake, QUARTERS_BPM } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { keySessionLadder } from '../src/engine/drills/stages';
import { applyDrillTake, applyListTake, listChalStart, ownListTake } from '../src/engine/drills/exerciseGroup';
import { withCeiling } from '../src/engine/drills/itemStatus';
import { planFamily } from '../src/engine/drills/todayPlan';
import { keyMatrix, cellKey, type MatrixCell } from '../src/engine/drills/keyMatrix';
import { daPlan, type Ctx } from '../src/ui/dailyPlan';
import { matrixTierOf } from '../src/ui/todayTech';
import { LICKS, lickDrill, lickTarget } from '../src/engine/licks';
import { phraseDrill, planOf } from '../src/engine/encore/phrase';
import { BEBOP } from './encoreFixtures';
import { localDayOf } from '../src/engine/localDay';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { CHAL_BETA_MAX, chalMem, chalMemSet, chalOff, chalTrace, type ChalModule } from '../src/engine/challenge';
import { readFileSync } from 'node:fs';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { initPlan, nextTask, recordRep, recordSpotFree, startDay } from '../src/engine/piece/coach';
import { adoptBalanced, isBalanced, pieceOwnTask } from '../src/engine/piece/balanced';

type Mod = 'keySession' | 'topic' | 'workout' | 'licks' | 'encore' | 'piece';
/** SPEC-PRACTICE-LOOP §3.7: the learner's own tempo for the runs (marks off the coach's ask; null = the screens' control untouched). */
let OWN: number | null = null;
/** The learner: always clean, or clean except every challenge (missed). */
type Who = 'clean' | 'missChal';
/** One take as asked: the item, the tempo, a challenge or not. */
interface Ask {
  item: string;
  bpm: number;
  chal: boolean;
}
const TRACE_OF: Record<Mod, ChalModule> = { keySession: 'keySession', topic: 'topic', workout: 'workout', licks: 'list', encore: 'list', piece: 'piece' };

const order = 'fifths-up' as const;
const P = families('piano');
const S = { courseStart: { keys: { report: 'bit' } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } } } as unknown as Settings;
const DS = { instrument: 'piano', keyOrder: order } as never;
const VIEW: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const dayOf = (d: number) => new Date(Date.UTC(2026, 11, 10 + d)).toISOString().slice(0, 10);

function metrics(d: Drill, bpm: number, nps: number, clean: boolean, free: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(d, bpm));
  return { verdict: clean ? 'clean' : 'not', bpm, nps, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 3, missing: 0, timingMean: 0, timingSD: free ? null : (clean ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

/** The runs of one session of a drill module, as the screen builds them (tests/noStall/drills.ts runsOf). */
function runsOf(mod: 'keySession' | 'topic' | 'workout', items: Record<string, ItemState>, day: string, now: number): { fam: FamilyDef; bg: CoachBackground; minutes: number }[] {
  if (mod === 'keySession') {
    const fam = keySessionLadder(P, 0, 'major', 1, items, { instrument: 'piano', now }) as FamilyDef;
    return fam ? [{ fam, bg: { skilled: false, noProbe: true, minutes: 20 }, minutes: 20 }] : [];
  }
  if (mod === 'topic') return [{ fam: P.find((f) => f.id === 'scales')!, bg: { skilled: true, gate: 'piano', spiral: true }, minutes: 12 }];
  const plan = daPlan({ s: S, ds: DS, items, course: 'keys', day, T: 30, reviewsDue: 0, view: VIEW, midi: true, input: true, cover: {} } as Ctx);
  const tier = matrixTierOf(S, DS, items, {});
  const all = keyMatrix(P, tier, items, { jazz: true, day, instrument: 'piano', tracks: { tracks: ['jazz' as const], electives: [] } });
  const by = new Map(all.map((x) => [cellKey(x), x]));
  const out: { fam: FamilyDef; bg: CoachBackground; minutes: number }[] = [];
  for (const b of plan?.blocks ?? []) {
    if (b.target.kind !== 'rung' || !b.target.cells?.length) continue;
    const cells = b.target.cells.map((k) => by.get(k)!).filter(Boolean) as MatrixCell[];
    if (cells.length) out.push({ fam: planFamily(cells.map((cell) => ({ cell, why: 'strengthen' as const }))), bg: { skilled: true, noProbe: true, walk: true, resumeAt: 0, spiral: true, minutes: b.minutes }, minutes: b.minutes });
  }
  return out;
}

/** A drill module, session by session, as Drills.tsx drives it (coachStart → coachTake → applyDrillTake → coachAfter). */
function runDrills(mod: 'keySession' | 'topic' | 'workout', who: Who, sessions: number): Ask[] {
  const items: Record<string, ItemState> = {};
  const asks: Ask[] = [];
  for (let s = 0; s < sessions; s++) {
    let now = Date.UTC(2026, 11, 10 + s, 8, 0, 0);
    for (const run of runsOf(mod, items, dayOf(s), now)) {
      const fam = run.fam;
      let c: CoachState = coachStart(fam, items, order, now, run.bg);
      const end = now + run.minutes * 60_000;
      for (let n = 0; n < 300; n++) {
        const t0 = coachTake(fam, c, items, order, () => true);
        // §3.7: Drills.tsx withOwn — every take the coach asks for goes through the one resolver
        const t = OWN !== null ? coachOwnTake(c, t0, OWN, items, now).take : t0;
        const d = t.drill;
        const free = t.stage === 'free';
        const shown = free ? 0 : t.stage === 'quarters' ? QUARTERS_BPM : (t.play?.bpm ?? t.bpm);
        const nps = free ? 0 : (t.nps ?? (t.bpm * notesPerBeat(d)) / 60);
        const clean = who === 'clean' || !t.challenge;
        if (!free) asks.push({ item: `${d.itemId}`, bpm: shown, chal: !!t.challenge });
        const m = metrics(d, t.bpm, nps, clean, free);
        const st0 = items[d.itemId] ?? newItem(d);
        if (t.stage === 'free' || t.stage === 'quarters') items[d.itemId] = withStageTake(st0, t.stage, m);
        else items[d.itemId] = applyDrillTake(items, st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
        now += (free ? d.beats * 1.1 + 6 : ((d.beats + 4) * 60) / (shown || t.bpm) + 6) * 1000;
        const nx = coachAfter(fam, c, t, m, items, order, now, () => true);
        if (nx.ceiling && items[nx.ceiling.itemId]) items[nx.ceiling.itemId] = withCeiling(items[nx.ceiling.itemId], nx.ceiling.bpm, localDayOf(new Date(now).toISOString()));
        for (const x of nx.items ?? []) {
          const { ceil: _c, ...cur } = items[x.itemId] ?? x;
          items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
        }
        c = nx.state;
        if (nx.end || now >= end + 120_000) break;
      }
      now = Math.max(now, end) + 60_000;
    }
  }
  return asks;
}

/** Licks / Encore's tempo stage, as LickTrainer / EncoreRun drive applyListTake (hands-free: the next take follows). */
function runList(mod: 'licks' | 'encore', who: Who, sessions: number): Ask[] {
  const items: Record<string, ItemState> = {};
  const asks: Ask[] = [];
  const lick = mod === 'licks' ? LICKS.find((l) => !l.src && l.notes.length >= 6)! : BEBOP();
  const plan = mod === 'encore' ? planOf(lick) : null;
  const d = mod === 'licks' ? lickDrill(lick, 0, 'piano') : phraseDrill(lick, 0);
  const target = (plan ? plan.goalBpm : lickTarget(lick)) || itemTargetBpm(d);
  const clampE = (b: number) => (plan ? Math.max(d.startBpm, Math.min(plan.goalBpm, b)) : b);
  for (let s = 0; s < sessions; s++) {
    let now = Date.UTC(2026, 11, 10 + s, 8, 0, 0);
    let chal = listChalStart(now);
    let chalNow = false;
    let bpm = clampE((items[d.itemId] ?? newItem(d)).goalBpm || d.startBpm);
    for (let n = 0; n < 40; n++) {
      const clean = who === 'clean' || !chalNow;
      asks.push({ item: d.itemId, bpm, chal: chalNow });
      const st0 = items[d.itemId] ?? newItem(d);
      // §3.7: LickTrainer / EncoreRun — the take at the learner's own tempo through the one resolver
      const arm = OWN !== null ? ownListTake(chal, { drill: d, ask: bpm, steps: OWN, target, ...(plan ? { cap: plan.goalBpm } : {}), st: st0, now }) : null;
      const ownK = arm && (arm.plan.kind === 'fast' || arm.plan.kind === 'slow') ? arm.plan.kind : null;
      const ask = bpm;
      if (ownK) bpm = arm!.plan.bpm;
      const nps = (bpm * notesPerBeat(d)) / 60;
      const r = applyListTake(items, st0, metrics(d, bpm, nps, clean, false), bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: target, slower: false, raiseAfter: LIST_RAISE_AFTER, ...(ownK === 'slow' ? { own: 'slow' as const } : {}) }, arm ? arm.chal : chal, { npb: notesPerBeat(d), minutes: SESSION_MIN, now, ...(plan ? { cap: plan.goalBpm } : {}), ...(arm ? { ask } : {}) });
      chal = r.chal;
      items[d.itemId] = r.lad.state;
      chalNow = r.next.challenge;
      bpm = r.next.challenge ? r.next.bpm : clampE(r.next.bpm);
      now += (((d.beats + 4) * 60) / bpm) * 1000 + 6000;
    }
  }
  return asks;
}

/** The piece coach (nextTask → recordRep, as Pieces.tsx PiecePractice), Behr "In May", 25-minute sessions. */
let pieceCache: { p: Awaited<ReturnType<typeof loadLibraryPiece>>; target: number } | null = null;
function runPiece(who: Who, sessions: number): Ask[] {
  const { p, target } = pieceCache!;
  let plan = adoptBalanced(initPlan(p, { target }, dayOf(0)), p, 'piece:behr-in-may');
  const asks: Ask[] = [];
  for (let s = 0; s < sessions; s++) {
    let clock = Date.UTC(2026, 11, 10 + s, 8, 0, 0);
    plan = startDay(plan, dayOf(s), { now: new Date(clock) });
    let secs = 0;
    while (secs < 22 * 60 && isBalanced(plan)) {
      const t0 = nextTask(plan)!;
      // §3.7: Pieces.tsx — the scheduler's take through the one resolver
      const t = OWN !== null ? pieceOwnTask(plan, t0, OWN).task : t0;
      const chal = !!t.bps?.chal;
      const clean = who === 'clean' || !chal;
      const barNotes: Record<number, number> = {};
      const barErrors: Record<number, number> = {};
      let beats = 0;
      for (let b = t.from; b <= t.to; b++) {
        barNotes[b] = p.notes.filter((x) => x.bar === b).length;
        beats += p.bars[b].beats;
      }
      if (!clean) barErrors[t.from] = Math.max(2, barNotes[t.from]);
      if (t.spot !== 'free') asks.push({ item: `${t.from}-${t.to}`, bpm: t.tempo, chal });
      const n = Object.values(barNotes).reduce((a, x) => a + x, 0);
      plan = t.spot === 'free' ? recordSpotFree(plan, { acc: 1 }).state : recordRep(plan, t, { acc: clean ? 1 : 1 - (barErrors[t.from] ?? 0) / n, timingOk: true, barErrors, barNotes }, new Date(clock)).state;
      const dur = (beats * 60) / (t.spot === 'free' ? 45 : t.tempo) + 8;
      clock += dur * 1000;
      secs += dur;
    }
  }
  return asks;
}

function run(mod: Mod, who: Who): Ask[] {
  // each run is its own learner: the shared challenge memory (β, the cross-module gap, the log) starts empty
  chalMemSet(null);
  if (mod === 'licks' || mod === 'encore') return runList(mod, who, 3);
  if (mod === 'piece') return runPiece(who, 4);
  return runDrills(mod, who, 4);
}

const MODS: Mod[] = ['keySession', 'topic', 'workout', 'licks', 'encore', 'piece'];

describe('one challenge take app-wide (every module that climbs a tempo)', async () => {
  const item = libraryFor('piano').find((x) => x.id === 'behr-in-may')!;
  const p = await loadLibraryPiece(item);
  pieceCache = { p, target: libraryTarget(item, p) };
  afterEach(() => {
    chalOff.on = false;
  });
  for (const mod of MODS) {
    describe(mod, () => {
      it('C1 + C3: an always-clean learner is offered a challenge, through the shared module', () => {
        const tr = TRACE_OF[mod];
        const given0 = chalTrace[tr]?.given ?? 0;
        const asks = run(mod, 'clean');
        expect(asks.filter((a) => a.chal).length).toBeGreaterThan(0);
        expect((chalTrace[tr]?.given ?? 0) - given0).toBeGreaterThan(0);
      });
      it('C3: with the shared switch off, no challenge at all', () => {
        chalOff.on = true;
        const asks = run(mod, 'clean');
        expect(asks.filter((a) => a.chal)).toEqual([]);
      });
      it('C2: a missed challenge never lowers a later ask (take for take against the same learner with none)', () => {
        const withMisses = run(mod, 'missChal');
        expect(withMisses.some((a) => a.chal)).toBe(true);
        chalOff.on = true;
        const none = run(mod, 'clean');
        const asked = withMisses.filter((a) => !a.chal);
        const lower: string[] = [];
        // (a challenge takes playing time: the run with them may end a little sooner — compare what both played)
        for (let k = 0; k < Math.min(asked.length, none.length); k++) {
          if (asked[k].item !== none[k].item) break;
          if (asked[k].bpm < none[k].bpm) lower.push(`take ${k + 1} ${asked[k].item}: ♩${asked[k].bpm}, with no challenge ♩${none[k].bpm}`);
        }
        expect(lower.slice(0, 5)).toEqual([]);
      });
    });
  }
}, 600_000);

// SPEC-PRACTICE-LOOP §3.7 (owner 2026-12-10): the learner's own tempo — ONE control and ONE engine path in every module:
//   C4  every screen that climbs a tempo shows the shared control (OwnTempo) and asks the one resolver through its
//       module's helper (Drills.tsx coachOwnTake, LickTrainer / EncoreRun ownListTake, Pieces.tsx pieceOwnTask), and every
//       helper decides through ownResolve;
//   C5  driven through the helper, a learner above the coach plays self-announced episodes logged in the one memory's own
//       log under the module's name, and β (the calibration hook) moves, bounded; a learner below the coach is logged as
//       practice ('slow') and plays no challenge of their own.
describe('own tempo: one control, one resolver, every module (§3.7)', () => {
  const SCREEN: Record<Mod, [string, string]> = {
    keySession: ['src/ui/Drills.tsx', 'coachOwnTake'],
    topic: ['src/ui/Drills.tsx', 'coachOwnTake'],
    workout: ['src/ui/Drills.tsx', 'coachOwnTake'],
    licks: ['src/ui/LickTrainer.tsx', 'ownListTake'],
    encore: ['src/ui/encore/EncoreRun.tsx', 'ownListTake'],
    piece: ['src/ui/Pieces.tsx', 'pieceOwnTask'],
  };
  const HELPER: Record<string, string> = { coachOwnTake: 'src/engine/drills/coach.ts', ownListTake: 'src/engine/drills/exerciseGroup.ts', pieceOwnTask: 'src/engine/piece/balanced.ts' };
  afterEach(() => {
    OWN = null;
  });
  for (const mod of MODS) {
    describe(mod, () => {
      it('C4: the screen shows the shared control and asks the one resolver', () => {
        const [file, helper] = SCREEN[mod];
        const src = readFileSync(file, 'utf8');
        expect(src).toMatch(/import \{ OwnTempo, useOwnSteps \} from '\.\.?\/(\.\.\/)?OwnTempo'|from '\.\/OwnTempo'|from '\.\.\/OwnTempo'/);
        expect(src).toContain('<OwnTempo ');
        expect(src).toContain(`${helper}(`);
        const h = readFileSync(HELPER[helper], 'utf8');
        const body = h.slice(h.indexOf(`export function ${helper}(`));
        expect(body.slice(0, body.indexOf('\n}'))).toContain('ownResolve(');
      });
      it('C5: above the coach — self-announced episodes in the one log, β moves bounded; below — practice, no episode', () => {
        OWN = 2;
        const asks = run(mod, 'clean');
        const fast = chalMem.own.filter((e) => e.k === 'fast' && e.mod === TRACE_OF[mod]);
        expect(asks.length).toBeGreaterThan(0);
        expect(fast.length).toBeGreaterThan(0);
        expect(fast.every((e) => e.bpm > e.ask)).toBe(true);
        expect(chalMem.log.some((e) => e.own && e.mod === TRACE_OF[mod])).toBe(true);
        const betas = Object.values(chalMem.beta);
        expect(betas.some((b) => b.b !== 0)).toBe(true);
        expect(betas.every((b) => Math.abs(b.b) <= CHAL_BETA_MAX + 1e-9)).toBe(true);
        OWN = -2;
        run(mod, 'clean');
        const slow = chalMem.own.filter((e) => e.k === 'slow' && e.mod === TRACE_OF[mod]);
        expect(slow.length).toBeGreaterThan(0);
        expect(slow.every((e) => e.bpm < e.ask)).toBe(true);
        expect(chalMem.log.some((e) => e.own)).toBe(false);
      });
    });
  }
}, 600_000);
