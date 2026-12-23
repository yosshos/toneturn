// The owner's practice of Czerny Op. 599 No. 89 (target 60), 2026-12-20 to 12-23, replayed take by take through the app's own
// path (flowTask, recordPre / recordFlowRep, coachLine). The fixture holds his takes as stored (no personal ids). What he
// said on 12-23: "I think twice, after a clean take, he said he is lowering the tempo and gave no reason."
//   - bars 20–21: clean at 34, "A little slower: 33". The check ceiling (bps checkFor: 1.1 × the whole run's 30 = 33) cut the
//     ask under the take just played clean.
//   - bars 1–4: the challenge clean at 42 with one wrong note, then 41: the bar with the slip set the climb ask.
// Rule (owner): after a clean take the same part never comes back slower in the same session; every drop names its reason.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { BPS_TUNED, cloneBps } from '../src/engine/piece/bps';
import { flowTask } from '../src/engine/piece/stages';
import { nextTask, recordRep } from '../src/engine/piece/coach';
import { PIECE_RUN_STEP } from '../src/engine/tempo/pieceTempo';
import { replayCzerny, type CzernyFixture } from './czernyReplay';

const p = parseMusicXml(readFileSync('src/content/library/czerny-599-89.musicxml', 'utf8'));
const F = JSON.parse(readFileSync('tests/fixtures/czernySession-2026-12-23.json', 'utf8')) as CzernyFixture;
/** The coach's rules of that morning (0.262.0): no work on the broken bars after a run, a stop against every bar of the take. */
function asThen<T>(f: () => T): T {
  const was = { fixBroken: BPS_TUNED.fixBroken, stopLocal: BPS_TUNED.stopLocal };
  Object.assign(BPS_TUNED, { fixBroken: false, stopLocal: false });
  try {
    return f();
  } finally {
    Object.assign(BPS_TUNED, was);
  }
}
const { steps } = asThen(() => replayCzerny(p, F));
const at = (hms: string) => steps.find((s) => s.x.at.startsWith(`2026-12-23T${hms}`))!;

describe('Czerny Op. 599 No. 89, the owner’s takes of 2026-12-23', () => {
  it('up to the first drop the replay is his session: every ask is the tempo he was asked', () => {
    for (const s of steps.filter((q) => q.x.at <= '2026-12-23T05:10:41')) expect([s.x.at, s.ask.from, s.ask.to, s.ask.tempo]).toEqual([s.x.at, s.x.from, s.x.to, s.x.tempo]);
  });
  it('bars 20–21 clean at 34: never 33 next, and no "a little slower"', () => {
    const s = at('05:10:40');
    if (s.next.from === 19 && s.next.to === 20) expect(s.next.tempo).toBeGreaterThanOrEqual(34);
    expect(s.events.map((e) => e.k)).not.toContain('slower');
  });
  it('bars 1–4, the challenge clean at 42 with one slip: never 41 next', () => {
    const s = at('05:18:43');
    expect([s.next.from, s.next.to]).toEqual([0, 3]);
    expect(s.next.tempo).toBeGreaterThanOrEqual(42);
  });
  it('no part comes back slower after its clean take in the session, until a miss on its bars', () => {
    const bad: string[] = [];
    let last = new Map<string, number>();
    let day = '';
    for (const s of steps) {
      const d = s.x.at.slice(0, 13);
      if (d.slice(0, 10) !== day) last = new Map();
      day = d.slice(0, 10);
      const k = `${s.x.from}-${s.x.to}`;
      if (s.x.clean) last.set(k, s.x.tempo!);
      else for (const key of [...last.keys()]) { const [a, z] = key.split('-').map(Number); if (Object.keys(s.x.be ?? {}).some((b) => +b >= a && +b <= z)) last.delete(key); }
      const nk = `${s.next.from}-${s.next.to}`;
      if (s.next.spot !== 'free' && s.next.tempo < (last.get(nk) ?? 0)) bad.push(`${s.x.at}: bars ${nk} clean at ${last.get(nk)}, next ${s.next.tempo}`);
    }
    expect(bad).toEqual([]);
  });
});

// Owner rule 2026-12-08 (piece-spot-fix), asked for again 2026-12-23: a run that breaks sends to the bars that broke, then the run
// again. After both of his missed runs the coach went to bars he had not broken (12–13, then 8–9 and 1–4).
describe('the bars that broke come next', () => {
  const now = (until: string) => {
    // his session with that morning's rules up to the missed run, and the run itself with today's
    const before = F.takes.filter((x) => x.at < until).pop()!.at;
    const { plan, flow } = asThen(() => replayCzerny(p, F, { until: before }));
    return { plan, flow, x: F.takes.find((q) => q.at >= until)! };
  };
  const play = (until: string) => {
    const { plan, flow, x } = now(until);
    const t = flowTask(plan, flow, p).task!;
    expect([t.from, t.to]).toEqual([x.from, x.to]);
    const barNotes = Object.fromEntries(Array.from({ length: x.to - x.from + 1 }, (_, i) => [x.from + i, p.notes.filter((n) => n.bar === x.from + i).length]));
    const r = recordRep(plan, t, { acc: x.acc, timingOk: false, barErrors: x.be ?? {}, barNotes, stopBars: x.sb, errorBar: null, verdict: 'not' }, new Date(x.at));
    return { before: plan, after: r.state, events: r.events, clock: Date.parse(x.at) };
  };
  it('07:09, the stop in bar 15 (2nd time): bars 14–15 of that pass, then bars 9–16 twice again', () => {
    const { after, events, clock } = play('2026-12-23T05:09:39');
    const t = nextTask(after)!;
    expect([t.from, t.to, t.bps?.why, t.bps?.fix]).toEqual([29, 30, 'spot', true]);
    expect(events.map((e) => e.k)).toEqual(['fix']);
    // (they broke in a run at 31: first asked there, never faster, whatever they were played at alone; owner 2026-12-23)
    expect(t.tempo).toBe(31);
    // clean once (it broke once): the run again
    const r = recordRep(after, t, { acc: 1, timingOk: true, barErrors: {}, barNotes: { 29: 14, 30: 14 } }, new Date(clock + 30_000)).state;
    const run = nextTask(r)!;
    expect([run.from, run.to, run.bps?.zoom]).toEqual([16, 31, true]);
  });
  it('07:15, the whole piece: bars 11–13 of the 2nd time with their lead-in; what broke before stays until clean twice', () => {
    const { after, clock } = play('2026-12-23T05:15:53');
    const t = nextTask(after)!;
    expect([t.from, t.to, t.bps?.fix]).toEqual([25, 28, true]);
    expect(t.tempo).toBeLessThanOrEqual(30);
    // bar 12 broke on 12-22 and was clean since, so it broke once: one clean take closes it
    const r = recordRep(after, t, { acc: 1, timingOk: true, barErrors: {}, barNotes: { 25: 14, 26: 14, 27: 14, 28: 16 } }, new Date(clock + 30_000)).state;
    expect([nextTask(r)!.from, nextTask(r)!.to]).toEqual([0, 31]);
  });
  it('the broken bars climb from the tempo they broke at, one step after each clean take', () => {
    const { after, clock } = play('2026-12-23T05:09:39');
    // (a spot that broke twice: it stays until clean twice)
    const two = { ...after, bps: cloneBps(after.bps!) };
    two.bps.sess.fix![0].need = 2;
    const t = nextTask(two)!;
    const next = nextTask(recordRep(two, t, { acc: 1, timingOk: true, barErrors: {}, barNotes: { 29: 14, 30: 14 } }, new Date(clock + 30_000)).state)!;
    expect([next.from, next.to]).toEqual([29, 30]);
    expect(next.tempo).toBeGreaterThan(31);
    expect(next.tempo).toBeLessThanOrEqual(Math.ceil(31 * Math.exp(PIECE_RUN_STEP)));
  });
  it('a stop lowers its own bar and the join before it, no other bar of the run', () => {
    const { before, after } = play('2026-12-23T05:09:39');
    const mu = (b: number, s = after) => s.bps!.est[s.bps!.canon![b]].mu;
    // (bar 30 of the section, index 29, is the music of index 17: the join before the stop)
    for (const b of [16, 18, 19, 23]) expect(mu(b), `bar ${b}`).toBeGreaterThanOrEqual(mu(b, before) - 1e-9);
    expect(mu(30)).toBeLessThan(mu(30, before));
  });
});
