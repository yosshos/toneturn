// The owner's Minuet on 2026-12-09 (owner: "I play the whole learned part with 2 wrong notes, several times, and the coach
// neither raises the tempo nor opens more bars"). The fixture is the plan as that session opened and the morning's 45
// takes (tests/fixtures/minuetRun-2026-12-09.json). Two checks of the scheduler (piece/bps.ts):
//   1. the evidence replay — the morning's real takes go in as they were played; between them, what would the scheduler
//      visit? Printed bar 23 (piece bar 38) lost ground in every run and must get its own visit;
//   2. a comparable morning — the scheduler drives a learner who plays like him (whole runs clean at ♩81–85 with bar 38
//      failing above ~♩78, the spots clean into the 90s), 45 takes / 20 minutes: a unit opens or the run tempo rises
//      by at least 6 ♩. The same with the 12-08 scheduler (the new rules off) shows the stall it replaces.
import { describe, expect, it } from 'vitest';
import { PIECE_RUN_STEP } from '../src/engine/tempo/pieceTempo';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { recordRep, type Chunk, type PlanState, type RepResult, type Task, planSeed, type LegacyPlanFields } from '../src/engine/piece/coach';
import { adoptBalanced, balancedGate } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps, type BpsConfig, type BpsState } from '../src/engine/piece/bps';
import { PieceLearner, PROFILES, shapeOf } from '../src/engine/measure/sim/pieceSim';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { chalMemSet } from '../src/engine/challenge';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetRun-2026-12-09.json', 'utf8')) as {
  target: number;
  order: string[];
  chunks: Chunk[];
  trouble: LegacyPlanFields['trouble'];
  totalUps: number;
  log: PlanState['log'];
  takes09: (PlanState['log'][number] & { be?: Record<string, number> })[];
  end09: { opened: number; mu: number[] };
};
/** The 12-08 scheduler: the rules of 2026-12-09 off. */
const NOW: BpsConfig = { ...BPS_TUNED };
const OLD: Partial<BpsConfig> = { blockerBonus: 0, streakAnyClean: false, carryRuns: Infinity, runLadder: false, prevSessionLast: false, fixBroken: false, stopLocal: false };
const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;
const bpmOf = (u: number) => Math.round(FIX.target * Math.exp(u));
const debug = !!process.env.BPS_DEBUG;

/** The Minuet with every played bar its own written bar: the scheduler as it ran that morning, before written bars (owner
 *  2026-12-09 evening: the 2nd pass of B was opened as new bars). The two checks of the 12-09 rules run on it. */
//  (identity is by notes since SPEC-PRACTICE-LOOP P1, practice/material.ts: each bar's notes are tagged as its own — a
//  hand label of its own — so no two played bars are the same material, as the scheduler of that morning had it)
const minuetFlat = { ...minuet, bars: minuet.bars.map((b, k) => ({ ...b, w: k })), notes: minuet.notes.map((n) => ({ ...n, hand: `${n.hand}${n.bar}` as typeof n.hand })) };
/** The plan as the 12-09 session opened, adopted by the scheduler (as the app did that morning; `written`: on written bars). */
function start(written = false): PlanState {
  // (his stored plan predates the plan's sections and phrase ends: one section, as his scheduler state has)
  const { sections: _s, phraseEnds: _p, ...p0 } = planSeed(minuet, { target: FIX.target }, '2026-12-09');
  const s: PlanState & LegacyPlanFields = { ...p0, chunks: FIX.chunks.map((c) => ({ ...c })), order: [...FIX.order], cursor: 'j0-47', trouble: JSON.parse(JSON.stringify(FIX.trouble)), warm: [], log: [...FIX.log], totalUps: FIX.totalUps, troubleQueue: [] };
  return adoptBalanced(s, written ? minuet : minuetFlat, 'piece:minuet');
}
const rangeOf = (s: PlanState, id: string): [number, number] => {
  const c = s.chunks.find((k) => k.id === id);
  if (c) return [c.from, c.to];
  const m = /^j(\d+)-(\d+)$/.exec(id);
  if (m) return [+m[1], +m[2]];
  const sc = /^sc(\d+)-c(\d+)$/.exec(id)!;
  return [s.chunks.find((k) => k.id === `c${sc[1]}`)!.to, s.chunks.find((k) => k.id === `c${sc[2]}`)!.from];
};

describe('replay: the owner’s Minuet on 12-09', () => {
  it('the evidence replay: between the real takes the scheduler visits bar 38’s unit (U9, bars 36–39); the 12-08 one never did', () => {
    let s = start();
    const picks: { now: string[]; old: string[]; real: string[] } = { now: [], old: [], real: [] };
    let prev = '';
    // the real session's visits, mirrored into the scheduler's session record as its visits would leave it (visits today,
    // the day each was last played before today, the take of its last visit, the visit just left, rMax parks)
    const segOf = (id: string) => (/^c(\d+)$/.exec(id) ? `U${id.slice(1)}` : /^sc(\d+)-/.exec(id) ? `J${/^sc(\d+)-/.exec(id)![1]}` : '');
    const visits: Record<string, number> = {};
    const prevLast: Record<string, number> = {};
    const lastTake: Record<string, number> = {};
    let left = '';
    const mirror = (st: BpsState) => {
      st.sess = { ...st.sess, visit: null, queue: [], fix: undefined, visitsToday: { ...visits }, prevLast: { ...prevLast }, lastVisitTake: { ...lastTake }, prevSeg: left, firstVisitDone: true, parked: Object.keys(visits).filter((k) => visits[k] >= BPS_TUNED.rMax) };
      for (const k of Object.keys(visits)) st.segLastDay[k] = st.day;
    };
    for (const x of FIX.takes09) {
      const [from, to] = rangeOf(s, x.chunk);
      const seg = segOf(x.chunk);
      // a new visit started here in the real session: what would each scheduler pick now?
      if (x.chunk !== prev && seg) {
        for (const [k, cfg] of [['now', NOW], ['old', { ...NOW, ...OLD }]] as const) {
          const st = cloneBps(s.bps!) as BpsState;
          mirror(st);
          picks[k].push(Bps.of(st, cfg).next(600).seg);
        }
        picks.real.push(seg);
        if (prevLast[seg] === undefined) prevLast[seg] = s.bps!.segLastDay[seg] ?? -1;
        visits[seg] = (visits[seg] ?? 0) + 1;
      }
      if (seg) {
        lastTake[seg] = s.bps!.takeNo + 1;
        left = seg;
      }
      prev = x.chunk;
      const barNotes: Record<number, number> = {};
      for (let b = from; b <= to; b++) barNotes[b] = notesOf(b);
      const res: RepResult = { acc: x.acc, timingOk: true, barNotes, barErrors: { ...(x.be ?? {}) }, errorBar: x.bar };
      const task: Task = { chunk: x.chunk, kind: x.chunk.startsWith('j') ? 'join' : x.chunk.startsWith('s') ? 'seam' : 'chunk', from, to, tempo: x.tempo, bps: { seg: '', why: 'weakest', zoom: x.chunk.startsWith('j'), ctx: to - from + 1 > 4 } };
      // (his takes are recorded by the rules they were played under: no work on the broken bars after a run)
      Object.assign(BPS_TUNED, { fixBroken: false, stopLocal: false });
      s = recordRep(s, task, res, new Date(x.at)).state;
      Object.assign(BPS_TUNED, NOW);
    }
    if (debug) console.log('picks real', picks.real.join(' '), '\npicks now ', picks.now.join(' '), '\npicks old ', picks.old.join(' '));
    // the evidence lands where the real one did: bar 38 ends near his stored ♩77
    expect(Math.abs(bpmOf(s.bps!.est[38].mu) - bpmOf(FIX.end09.mu[38]))).toBeLessThanOrEqual(4);
    expect(picks.now).toContain('U9');
    expect(picks.old).not.toContain('U9');
    // the take screen's condition line names what opens the next part: bar 38 (printed 23) to a tempo, or the clean runs
    const g = balancedGate(s)!;
    if (debug) console.log('gate', JSON.stringify(g));
    expect(['bar', 'runs']).toContain(g.k);
    if (g.k === 'bar') {
      expect(g.bar).toBe(38);
      expect(g.need).toBeGreaterThan(g.now);
    }
    expect(minuet.bars[38].number).toBe('23');
  });

  /**
   * The comparable morning: the scheduler drives (cfg), a learner calibrated to him plays — every bar's in-context clean
   * tempo his stored estimate of that evening, capped at ♩96 (his runs were clean at ♩81–85, the spots into the 90s), bar
   * 38 (printed 23) at his ♩77. 45 takes or 20 minutes of playing, as that morning.
   */
  function morning(cfg: Partial<BpsConfig>, seed: number) {
    chalMemSet(null);
    const sh = shapeOf(minuet, FIX.target);
    const c = Array.from({ length: sh.nSkills }, () => Math.log(96 / FIX.target));
    for (let b = 0; b < 48; b++) c[sh.skill[b]] = Math.min(c[sh.skill[b]], FIX.end09.mu[b], Math.log(96 / FIX.target));
    const learner = new PieceLearner(sh, mulberry32(seed), PROFILES[0], undefined, { c, g: c.map(() => 0.05), eta: c.map(() => 0.03) });
    learner.startDay(0);
    const st = cloneBps(start().bps!);
    const eng = Bps.of(st, { ...BPS_TUNED, ...cfg });
    const runs: number[] = [];
    const visits = new Set<string>();
    const moves: string[] = [];
    let el = 0;
    for (let n = 0; n < 45 && el < 1220; n++) {
      const t = eng.next(1500 - el);
      const out = learner.play(t.from, t.to, t.bpm);
      if (t.zoom && t.from === 0 && t.to === eng.openEnd && t.bpm !== null) runs.push(t.bpm);
      if (!t.zoom) visits.add(t.seg);
      moves.push(`${t.zoom ? 'run' : t.seg} ${t.from}-${t.to} ♩${t.bpm ?? '—'} ${out.clean ? 'clean' : 'miss'}`);
      eng.record(t, { barErrors: out.barErrors, barNotes: out.barNotes, acc: out.acc, clean: out.clean, dur: out.dur });
      el += out.dur;
    }
    return { opened: eng.opened, runs, rise: runs.length ? Math.max(...runs) - runs[0] : 0, visits, moves, carried: [...eng.st.carried] };
  }
  it('the run ladder: one clean run holds its tempo, two in a row step it up; the condition line says so', () => {
    const units = [0, 4, 8, 12].map((f) => ({ from: f, to: f + 3 }));
    const eng = new Bps(units, [0], 100, BPS_TUNED);
    eng.opened = 4;
    for (const e of eng.est) {
      e.mu = Math.log(0.8);
      e.v = 0.01;
      e.t = 0;
    }
    eng.startSession(0, 1500);
    const notes = Object.fromEntries(Array.from({ length: 16 }, (_, b) => [b, 4]));
    const runs: number[] = [];
    expect(eng.gate()).toMatchObject({ k: 'tempoRuns', need: 2, done: 0 });
    for (let n = 0; n < 80 && runs.length < 3; n++) {
      const t = eng.next(1500);
      if (t.zoom && t.from === 0 && t.to === 15) runs.push(t.bpm!);
      eng.record(t, { barErrors: {}, barNotes: notes, acc: 1, clean: true, dur: 20 });
      if (runs.length === 2 && t.zoom) expect(eng.gate()).toMatchObject({ k: 'tempoNext', bpm: Math.round(runs[1] * Math.exp(PIECE_RUN_STEP)) });
    }
    expect(runs.length).toBe(3);
    expect(runs[1]).toBeGreaterThanOrEqual(runs[0]);
    expect(runs[2]).toBeGreaterThanOrEqual(Math.round(runs[1] * Math.exp(PIECE_RUN_STEP)) - 1);
  });

  const seeds = [1, 2, 3, 4, 5, 6].map((i) => (20261209 + 7919 * i) >>> 0);

  it('a comparable morning: U9 is visited, and a unit opens or the run tempo rises ≥ 6 ♩ (the 12-08 scheduler: neither)', () => {
    const now = seeds.map((s) => morning({}, s));
    const old = seeds.map((s) => morning(OLD, s));
    if (debug) {
      for (const [k, rs] of [['now', now], ['old', old]] as const) for (const r of rs) console.log(k, 'opened', r.opened, 'runs', r.runs.join(','), 'carried', r.carried.join(','));
      console.log(now[0].moves.join('\n'));
    }
    for (const r of now) {
      expect(r.visits.has('U9'), r.moves.join('\n')).toBe(true);
      expect(r.opened > FIX.end09.opened || r.rise >= 6, r.moves.join('\n')).toBe(true);
    }
    // the stall it replaces: the 12-08 scheduler opened nothing and kept the runs within a few ♩
    expect(old.filter((r) => r.opened > FIX.end09.opened || r.rise >= 6).length).toBeLessThan(old.length);
  });
});
