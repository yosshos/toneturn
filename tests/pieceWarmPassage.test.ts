// Owner 2026-12-21 (Clementi Op. 36/1, practice): the session opened on a passage at ♩129–132 with no warm-up — the one
// warm-up engine (tempo/warm.ts, SPEC-WARMUP §2.7) served only the whole run of a fully open piece. A passage visit's first
// timed take of a session over bars played in an earlier session is now the declared warm-up too: under the visit's own ask
// (80 % of it at most), `warmTo` naming the ask it hands back to; a clean warm-up says so and goes to that ask; a missed one
// lowers no estimate; nothing after the session's first take, nothing for new material.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { nextTask, planSeed, recordRep, startDay, type Chunk, type PlanState, type RepResult } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps } from '../src/engine/piece/bps';
import { coachLine, briefOf } from '../src/ui/Pieces';
import { flowFor, flowTask } from '../src/engine/piece/stages';
import { WARM_SHARE } from '../src/engine/tempo/warm';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
type LogX = PlanState['log'][number];
const FIX = JSON.parse(readFileSync('tests/fixtures/minuetSession-2026-12-12.json', 'utf8')) as { target: number; order: string[]; chunksAfter: Chunk[]; log: LogX[] };
const notesOf = (b: number) => minuet.notes.filter((n) => n.bar === b).length;
const DAY = '2026-12-13';
const at = (min = 0) => new Date(Date.parse(`${DAY}T09:00:00Z`) + min * 60_000);

/** The Minuet as the 12-12 session left it (every part open), a new session on 12-13. */
function session(day = DAY): PlanState {
  const { sections: _s, phraseEnds: _p, ...p0 } = planSeed(minuet, { target: FIX.target }, '2026-12-11');
  const best = (id: string) => Math.max(0, ...FIX.log.filter((x) => x.chunk === id && x.clean).map((x) => x.tempo));
  const s: PlanState = { ...p0, chunks: FIX.chunksAfter.map((c) => ({ ...c, best: best(c.id) })), order: [...FIX.order], log: FIX.log.map((x) => ({ ...x })) };
  return startDay(adoptBalanced(s, minuet, 'piece:lib:minuet-g-anh114'), day, { now: new Date(`${day}T09:00:00Z`) });
}
const rep = (from: number, to: number, clean: boolean): RepResult => {
  const barNotes: Record<number, number> = {};
  const barErrors: Record<number, number> = {};
  for (let b = from; b <= to; b++) barNotes[b] = notesOf(b);
  if (!clean) barErrors[from] = 2;
  return { acc: clean ? 1 : 0.8, timingOk: clean, barErrors, barNotes, errorBar: clean ? null : from };
};
/** The ask the first take would have had with the warm-up rule off. */
function askWithoutWarm(p: PlanState): number {
  const st = cloneBps(p.bps!);
  const eng = Bps.of(st, { ...BPS_TUNED, warmResume: false });
  return eng.next(60).bpm!;
}

describe('SPEC-WARMUP §2.7: a passage visit opens a session as the declared warm-up', () => {
  it('the first take is a passage played under its own ask, naming the ask it hands back to', () => {
    const p = session();
    const t = nextTask(p)!;
    const ask = askWithoutWarm(p);
    expect(t.bps?.zoom).toBe(false);
    expect(t.spot).toBeUndefined();
    expect(t.bps?.warmTo).toBe(ask);
    expect(t.tempo).toBeLessThan(ask);
    // 80 % of the ask at most (the measuring take after it still counts as cold: ladder.ts WARM_EXCUSE_SHARE) and never over it
    expect(t.tempo).toBeLessThanOrEqual(Math.round(WARM_SHARE * ask) + 1);
  });

  it('a clean warm-up take says so and the next take is the visit\'s own ask', () => {
    const p0 = session();
    const t = nextTask(p0)!;
    const ask = t.bps!.warmTo!;
    const r = recordRep(p0, t, rep(t.from, t.to, true), at(1));
    const t2 = nextTask(r.state)!;
    expect(t2.bps?.warmTo).toBeUndefined();
    expect([t2.from, t2.to]).toEqual([t.from, t.to]);
    // (the visit's own ask: the one the take would have had, moved at most a mark by the clean take's evidence)
    expect(t2.tempo).toBeGreaterThanOrEqual(ask);
    expect(t2.tempo).toBeLessThanOrEqual(Math.ceil(ask * 1.03));
    expect(r.events.find((e) => e.k === 'warmDone')).toEqual({ k: 'warmDone', tempo: t2.tempo });
    // (the once-a-piece "every bar is in" line goes first; this plan was already all open)
    const evs = r.events.filter((e) => e.k !== 'allOpen');
    expect(coachLine(evs, 'en', minuet, r.state)).toContain('Warm-up done');
    expect(coachLine(evs, 'he', minuet, r.state)).toContain('החימום נגמר');
    // (the clean warm-up take is the visit's start, not a step of its exit streak)
    expect(r.state.bps!.sess.visit?.streak ?? 0).toBe(0);
  });

  it('the warm-up take is no cold take: the unit\'s cold value (the learner rate\'s pair) comes from the take after it', () => {
    const p0 = session();
    const t = nextTask(p0)!;
    const units = p0.bps!.units.map((u, i) => ({ u, i })).filter(({ u }) => u.from >= t.from && u.to <= t.to).map(({ i }) => i);
    expect(units.length).toBeGreaterThan(0);
    const r = recordRep(p0, t, rep(t.from, t.to, true), at(1));
    for (const i of units) expect(r.state.bps!.coldDay[i]).not.toBe(r.state.bps!.day);
    const t2 = nextTask(r.state)!;
    const r2 = recordRep(r.state, t2, rep(t2.from, t2.to, true), at(2));
    for (const i of units) expect(r2.state.bps!.coldDay[i]).toBe(r2.state.bps!.day);
  });

  it('a missed warm-up take goes to the miss rules: no "warm-up done" line, the next ask never above the warm-up tempo', () => {
    const p0 = session();
    const t = nextTask(p0)!;
    const r = recordRep(p0, t, rep(t.from, t.to, false), at(1));
    expect(r.events.some((e) => e.k === 'warmDone')).toBe(false);
    const t2 = nextTask(r.state)!;
    expect(t2.bps?.warmTo).toBeUndefined();
    expect(t2.tempo).toBeLessThanOrEqual(t.tempo);
  });

  it('no warm-up after the session\'s first take: every later visit take is asked as before', () => {
    let p = session();
    let n = 0;
    for (let i = 0; i < 8; i++) {
      const t = nextTask(p)!;
      if (i > 0) expect(t.bps?.warmTo).toBeUndefined();
      else n++;
      p = recordRep(p, t, t.spot === 'free' ? { acc: 1, timingOk: true } : rep(t.from, t.to, true), at(1 + i)).state;
    }
    expect(n).toBe(1);
  });

  it('new material has no warm-up (nothing was played before)', () => {
    const { sections: _s, phraseEnds: _p, ...p0 } = planSeed(minuet, { target: FIX.target }, '2026-12-11');
    const fresh = startDay(adoptBalanced({ ...p0, chunks: p0.chunks, order: p0.order, log: [] }, minuet, 'piece:lib:minuet-g-anh114'), DAY, { now: at() });
    const t = nextTask(fresh);
    expect(t?.bps?.warmTo).toBeUndefined();
  });

  it('the opening brief names the warm-up, in both languages', () => {
    const p = session();
    const ft = flowTask(p, { ...flowFor(minuet, p, undefined), met: true }, minuet);
    const t = ft.task!;
    expect(t.bps?.warmTo).toBeDefined();
    expect(briefOf(ft, minuet, 'en')).toMatch(/^Warm-up: .* then up to tempo \d+\.$/);
    expect(briefOf(ft, minuet, 'he')).toMatch(/^חימום: .* ואחריו עולים לטמפו \d+\.$/);
    // (the toast's own, shorter line: the bars are on the task line)
    expect(briefOf(ft, minuet, 'en', undefined, null, true)).toBe(`Warm-up at tempo ${t.tempo}, then ${t.bps!.warmTo}.`);
    expect(briefOf(ft, minuet, 'he', undefined, null, true)).toBe(`חימום בטמפו ${t.tempo}, ואחריו ${t.bps!.warmTo}.`);
  });
});
