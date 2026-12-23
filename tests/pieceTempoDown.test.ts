// Owner 2026-12-23 (Czerny Op. 599 No. 89: "after a clean take, he said he is lowering the tempo and gave no reason"), a
// principle over every take of the piece coach: a slower next take says why in the line after the take (spoken and on
// screen), the same bars after a clean take are never slower, and the tempo said is the tempo asked. Learners who play
// clean, slip now and then, or break above a ceiling, on three library pieces, through the app's own path (flowTask,
// recordPre, recordFlowRep, coachLine, afterWords, takeTransition).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { initPlan, repClean, startDay, type CoachEvent, type RepResult } from '../src/engine/piece/coach';
import { flowTask, initFlow, recordFlowRep, recordPre, recordSpotPre, seedRepeatTempo } from '../src/engine/piece/stages';
import { DOWN_LINES, downWhy, takeTransition } from '../src/engine/piece/transition';
import { afterWords, coachBars, coachLine, coachPick, namesDown } from '../src/ui/Pieces';
import { withPace } from '../src/engine/piece/balanced';
import { replayCzerny, type CzernyFixture } from './czernyReplay';
import { mulberry32 } from '../src/engine/measure/sim/prng';
import { chalMemSet } from '../src/engine/challenge';

const load = (id: string) => parseMusicXml(readFileSync(`src/content/library/${id}.musicxml`, 'utf8'));
type Who = 'clean' | 'slips' | 'ceiling';

function sweep(p: Piece, target: number, who: Who, seed: number, sessions: number): { bad: string[]; downs: Record<string, number>; takes: number } {
  chalMemSet(null);
  const rng = mulberry32(seed);
  const bad: string[] = [];
  const downs: Record<string, number> = {};
  let plan = initPlan(p, { target }, '2026-12-10');
  let flow = initFlow(p, plan, 'strict', true);
  let takes = 0;
  const notes = p.bars.map((_, b) => p.notes.filter((n) => n.bar === b).length);
  const ceil = 0.8 * target;
  for (let d = 0; d < sessions; d++) {
    let clock = Date.UTC(2026, 11, 10 + d, 8);
    plan = startDay(plan, new Date(clock).toISOString().slice(0, 10), { now: new Date(clock) });
    for (let k = 0; k < 45 && !plan.done; k++) {
      const ft = flowTask(plan, flow, p);
      const t = ft.task;
      if (!t) break;
      clock += 25_000;
      if (ft.pre) {
        const r = { acc: 1, bpm: Math.round(0.7 * target) };
        const o = t.spot === 'free' ? recordSpotPre(plan, flow, r) : recordPre(plan, flow, t.chunk, ft.pre, r);
        plan = o.plan;
        flow = o.flow;
        continue;
      }
      takes++;
      const barErrors: Record<number, number> = {};
      const barNotes: Record<number, number> = {};
      const stop = who === 'slips' && rng() < 0.08; // every note right, one stop: a miss with an issue and no wrong note
      for (let b = t.from; b <= t.to; b++) {
        barNotes[b] = notes[b];
        if (!stop && ((who === 'slips' && rng() < 0.12) || (who === 'ceiling' && t.tempo > ceil && b % 5 === 2))) barErrors[b] = who === 'slips' ? 1 + Math.floor(rng() * 3) : Math.ceil(notes[b] / 2);
      }
      const n = Object.values(barNotes).reduce((a, x) => a + x, 0);
      const wrong = Object.values(barErrors).reduce((a, x) => a + x, 0);
      const res: RepResult = { acc: 1 - wrong / Math.max(1, n), timingOk: !stop, stopped: stop, barErrors, barNotes, errorBar: null };
      const clean = repClean(res);
      const o = recordFlowRep(plan, flow, t, res, new Date(clock), undefined, 2);
      const pl = seedRepeatTempo(o.plan, p);
      const nft = flowTask(pl, o.flow, p);
      const evs = o.events as CoachEvent[];
      if (nft.task && !nft.pre) {
        const at = `${who} s${d + 1} take ${k}: bars ${t.from}-${t.to} ♩${t.tempo} ${clean ? 'clean' : 'not'} → ${nft.task.from}-${nft.task.to} ♩${nft.task.tempo}`;
        const why = downWhy(ft, nft, clean);
        const top = coachPick(evs)[0];
        for (const lang of ['en', 'he'] as const) {
          const said = coachLine(evs, lang, p, pl, wrong);
          const w = afterWords(ft, nft, said, { take: true, wrong, clean, issue: clean ? null : stop ? 'Bar 3: you stopped before beat 2.' : null, bars: coachBars(evs, pl), own: evs.some((e) => ['spotFree', 'zoomOut', 'park'].includes(e.k)), downNamed: namesDown(evs), rest: evs.some((e) => e.k === 'rest'), ...(wrong ? { measure: { total: n, acc: res.acc, bar: 0.95 } } : {}) }, { p, lang });
          const tr = takeTransition(w.tin);
          // the tempo said is the tempo asked: the coach's step names the next take's own number
          if (lang === 'en' && (top?.k === 'stepUp' || top?.k === 'slower' || top?.k === 'hold' || top?.k === 'zoomOut' || top?.k === 'warmDone') && top.tempo !== nft.task.tempo) bad.push(`${at}: "${said}"`);
          if (nft.task.tempo >= t.tempo || nft.task.bps?.warmTo || nft.task.bps?.chal) continue;
          if (lang === 'en') downs[why ?? 'none'] = (downs[why ?? 'none'] ?? 0) + 1;
          if (why === null) {
            // the same bars, clean: only from above the target, and its line says so
            if (!(t.tempo > target)) bad.push(`${at}: slower after a clean take`);
          } else if (w.tin.rest) {
            // a rest question first: Continue says the tempo and why
            if (!w.onContinue?.includes(String(nft.task.tempo)) || (why !== 'miss' && !w.onContinue.includes(DOWN_LINES[why][lang]))) bad.push(`${at}: Continue says "${w.onContinue}"`);
          } else if (why === 'miss') {
            // the miss is named (its count or its issue), the step too, in the line and in the toast
            for (const s of [tr.line ?? '', tr.toast ?? '']) if (!/\d/.test(s) || !s.includes(String(nft.task.tempo))) bad.push(`${at}: "${s}"`);
          } else {
            const reason = DOWN_LINES[why][lang];
            const own = w.tin.downNamed && !w.tin.short && !!said && (tr.line ?? '').includes(said.replace(/[.]$/, '').slice(0, 12));
            if (!own && !(tr.line?.includes(reason) && tr.toast?.includes(reason))) bad.push(`${at}: line "${tr.line}", toast "${tr.toast}"`);
          }
        }
      }
      plan = pl;
      flow = o.flow;
    }
  }
  return { bad, downs, takes };
}

describe('a slower next take says why', () => {
  const all: Record<string, number> = {};
  for (const [id, target] of [['czerny-599-89', 60], ['minuet-g-anh114', 140], ['behr-in-may', 96]] as const)
    it(`${id}: clean, slipping and ceiling learners`, () => {
      const p = load(id);
      for (const who of ['clean', 'slips', 'ceiling'] as const) {
        const r = sweep(p, target, who, 20261223 + who.length, 5);
        expect(r.bad, who).toEqual([]);
        expect(r.takes).toBeGreaterThan(10);
        for (const [k, n] of Object.entries(r.downs)) all[k] = (all[k] ?? 0) + n;
      }
    });
  it('the sweep met every kind of drop but the ones that cannot happen', () => {
    for (const k of ['miss', 'run', 'part']) expect(all[k] ?? 0, `${k} in ${JSON.stringify(all)}`).toBeGreaterThan(0);
  });
});

describe('the words', () => {
  const T = (from: number, to: number, tempo: number, x: object = {}) => ({ stage: 'ladder' as const, task: { chunk: 'c', kind: 'chunk' as const, from, to, tempo, ...x } });
  it('downWhy: miss, longer run, the hard bars, another part; nothing when not slower, declared or untimed', () => {
    expect(downWhy(T(0, 3, 40), T(0, 3, 38), false)).toBe('miss');
    expect(downWhy(T(0, 3, 40), T(0, 7, 38), true)).toBe('run');
    expect(downWhy(T(0, 3, 40), T(2, 3, 38), false)).toBe('spot');
    expect(downWhy(T(0, 3, 40), T(4, 7, 38), true)).toBe('part');
    expect(downWhy(T(0, 3, 40), T(4, 7, 40), true)).toBeNull();
    expect(downWhy(T(0, 3, 40), T(0, 31, 30, { bps: { warmTo: 38 } }), true)).toBeNull();
    expect(downWhy(T(0, 3, 40), { ...T(4, 7, 30), pre: 'rubato' }, true)).toBeNull();
  });
  it('one line each: "Passed — now bars 1–4, ♩ = 36. Another part, its own tempo."', () => {
    const base = { take: true, rest: false, wrong: 0, clean: true, issue: null, recovery: null, coachLine: null, same: false, flowOn: true, brief: 'x', ahead: true, twice: false, stepLine: false } as const;
    const en = takeTransition({ ...base, lang: 'en', short: 'Now bars 1–4, ♩ = 36.', down: 'part' });
    expect(en.line).toBe('Passed — now bars 1–4, ♩ = 36. Another part, its own tempo.');
    expect(en.toast).toBe('Passed. Another part, its own tempo.');
    const he = takeTransition({ ...base, lang: 'he', short: null, brief: null, ahead: false, coachLine: 'עכשיו ריצה: תיבות 1–8, ♩ = 37.', down: 'run' });
    expect(he.line).toContain('קטע ארוך יותר, לכן לאט יותר.');
    const miss = takeTransition({ ...base, lang: 'en', short: null, brief: null, ahead: false, same: true, clean: false, issue: 'Bar 15: you stopped before beat 2.', coachLine: 'A little slower: ♩ = 33.', down: 'miss' });
    expect(miss.line).toBe('Bar 15: you stopped before beat 2. A little slower: ♩ = 33.');
    expect(miss.toast).toBe(miss.line);
  });
});

describe('the announced tempo holds when the piece is reopened mid-session', () => {
  it('another learner pace on opening moves no ask of the session under way; a new session takes it', () => {
    const p = load('czerny-599-89');
    const F = JSON.parse(readFileSync('tests/fixtures/czernySession-2026-12-23.json', 'utf8')) as CzernyFixture;
    for (const until of F.takes.filter((x) => x.at > '2026-12-23' && x.tempo).map((x) => x.at)) {
      const { plan, flow } = replayCzerny(p, F, { until });
      const open = (now: Date, pace: number) => seedRepeatTempo(withPace(startDay(plan, now.toISOString().slice(0, 10), { pace, now }), pace), p);
      const said = flowTask(plan, flow, p).task!;
      const again = flowTask(open(new Date(Date.parse(until) + 60_000), 1), flow, p).task!;
      expect([until, again.from, again.to, again.tempo]).toEqual([until, said.from, said.to, said.tempo]);
      expect(open(new Date(Date.parse(until) + 86_400_000), 1).bps!.pace).toBe(1);
    }
  });
});

describe('one number (owner 2026-12-23: "Clean, up to 34" over a task line at 33)', () => {
  const s = readFileSync('src/ui/Pieces.tsx', 'utf8');
  it('while the line is on screen the task line and the tempo control read the announced take', () => {
    expect(s).toMatch(/if \(nft\.task\) setUp\(\{ ft: nft, pl \}\);/);
    expect(s).toMatch(/const ownBase = up \? timedOf\(up\.ft, up\.pl\) : ownNow;/);
    expect(s).toMatch(/`\$\{tx\.tempo\} \$\{hbpm\}`/);
    expect(s).toMatch(/setPreview\(null\);\s*setUp\(null\);\s*setPlan\(pl\);/);
  });
});
