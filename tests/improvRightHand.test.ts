// Owner decision 2026-12-22 (as he defined it on 2026-12-15): Improvisation is the right hand's line over the band; the left
// hand's roles belong to Solo piano (docs/research/IMPROV-STEPS-2026-12-22.md §4B).
//   1. no stage take serves a left hand in Improvisation, in practice or in the test; the item ids stay (their `RL` too);
//   2. what the screens, glyphs and records say of the hands is what is served;
//   3. the same line gets the same verdict with and without the comping hand, and with comping of his own under it;
//   4. comping credits nothing here and is named once, neutrally; doubling the line is the line;
//   5. the same improvised line over a comping hand stays in Solo piano (its own row), with its credit;
//   6. an improvised take's result, record and history never count the written notes of a comping hand.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, improvChecks } from '../src/engine/drills/analyze';
import { handsServed, lineOnly } from '../src/engine/drills/handsServed';
import { axisDrill } from '../src/engine/drills/variationAxes';
import { taskBriefOf } from '../src/engine/drills/taskBrief';
import { STAGES, stageRunsIn } from '../src/engine/improv/stageLadder';
import { lhCompTake, stageSpecOf } from '../src/engine/improv/stageGen';
import { ownComp } from '../src/engine/improv/ownComp';
import { handKeys } from '../src/engine/improv/stageTask';
import { drillDetailOf } from '../src/engine/takeDetail';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { TakeReview } from '../src/ui/TakeReview';
import IDS from './fixtures/stageItemIds.json';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { chordToneLine, perfectLine, played, type LineNote } from './helpers/stagePerfect';

const learner = { level: () => 4, known: () => true };
const all = STAGES.flatMap((s, i) => [false, true].filter((m) => stageRunsIn(s, m)).map((m) => ({ s, i, m, d: generate({ ...stageSpecOf(i, m), key: 0 }) })));
const of = (code: string) => all.find((x) => x.s.code === code)!.d;
const beatMs = (d: Drill, bpm = d.startBpm) => 60000 / bpm;
const hit = (d: Drill, beat: number, pitch: number, dur = 0.9): PlayedNote => ({ pitch, on: beat * beatMs(d), off: (beat + dur) * beatMs(d), vel: 60 });
// (a list of bars in Hebrew is separated on screen by " · ": isoLatin isoListSeps)
const plain = (x: string) => x.replace(/<[^>]+>/g, '').replace(/[\u2060\u2066-\u2069]/g, '').replace(/ · |, /g, ', ');
const mod12 = (n: number) => ((n % 12) + 12) % 12;
/** A shell (root, 3rd, 7th or 5th) under middle C, held, at every chord. */
const shells = (d: Drill) => d.goal.improv!.spans.flatMap((s) => [s.root, s.root + s.iv[1], s.root + s.iv.at(-1)!].map((p) => hit(d, s.at, 45 + mod12(p - 45), s.beats * 0.95)));
/** A bass line in quarters under everything. */
const walk = (d: Drill) => Array.from({ length: Math.floor(d.beats) }, (_, b) => {
  const s = d.goal.improv!.spans.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6)!;
  return hit(d, b, 36 + mod12(s.root + s.iv[b % 3]), 0.9);
});
const mix = (...xs: PlayedNote[][]) => xs.flat().sort((a, b) => a.on - b.on || a.pitch - b.pitch);
const facts = (m: ReturnType<typeof analyzeTake>) => ({ v: m.verdict, why: m.why.en, stage: m.stage, improv: m.improv, line: m.improvLine });

describe('1–2. no left hand in Improvisation; the ids stay', () => {
  it('every stage, practice and test: only the right hand is served, said and drawn', () => {
    for (const { s, d } of all) for (const kind of ['take', 'round', 'test'] as const) {
      const t = lhCompTake(d, learner, { kind });
      expect(t.notes.filter((n) => n.hand === 'L'), s.code).toEqual([]);
      expect([t.spec.lhComp, t.goal.stage!.lh, t.goal.stage!.lhFree, t.goal.stage!.split, t.freeAbove, t.goal.chordSets], s.code).toEqual([undefined, undefined, undefined, undefined, t.goal.free ? undefined : 0, undefined]);
      expect(handsServed(t), s.code).toBe('R');
      expect(t.sig?.hands, s.code).toBe('hand-r');
      expect(JSON.stringify(taskBriefOf(t)), s.code).not.toMatch(/both hands|hands together|left hand|שתי הידיים/i);
    }
  });
  it('the item ids are the ones pinned, their old RL kept', () => {
    const ids = new Set(JSON.stringify(IDS).match(/k-istage:[^"]+/g) ?? []);
    expect(ids.size).toBeGreaterThan(60);
    for (const { d, s } of all) expect(ids.has(d.itemId), `${s.code} ${d.itemId}`).toBe(true);
    expect(all.some((x) => x.d.itemId.includes(':RL'))).toBe(true);
  });
  it('a take saved with a comping step loses it when Improvisation serves it again', () => {
    const solo = lhCompTake(of('3d'), learner, { kind: 'take', solo: true });
    expect(solo.notes.some((n) => n.hand === 'L')).toBe(true);
    const back = lhCompTake(solo, learner, { kind: 'take' });
    expect(back.notes.some((n) => n.hand === 'L')).toBe(false);
    expect(handsServed(back)).toBe('R');
  });
  it('a hand rule still gives the line to the left hand, or to both, and says so', () => {
    const want = { 'lh-line': ['L', 'hand-l'], 'hands-8ve': ['RL', 'motion-parallel'], 'hands-6th': ['RL', 'motion-apart-6'], 'hands-10th': ['RL', 'motion-apart-10'] } as const;
    for (const [id, [h, g]] of Object.entries(want)) {
      const t = lhCompTake(axisDrill(of('5a'), { kind: 'con', id } as never)!, learner, { kind: 'take' });
      expect([handsServed(t), t.sig?.hands], id).toEqual([h, g]);
    }
  });
  it('no stage is named by the comping hand', () => {
    for (const s of STAGES) expect(`${s.name.en} ${s.name.he}`, s.code).not.toMatch(/comp and|both hands|ליווי|שתי ידיים/i);
  });
});

describe('3–4. the line alone is judged; comping is left out and named', () => {
  it('every stage: chords, or a bass line, under a line leave its verdict and measures as they were', () => {
    for (const { s, d } of all) {
      const line = played(d, perfectLine(d));
      const alone = analyzeTake(d, d.startBpm, line);
      expect(alone.compOut, s.code).toBeUndefined();
      for (const [name, lh] of [['shells', shells(d)], ['walk', walk(d)]] as const) {
        const m = analyzeTake(d, d.startBpm, mix(line, lh));
        expect(m.compOut, `${s.code} ${name}`).toBe(true);
        expect(facts(m), `${s.code} ${name}`).toEqual(facts(alone));
        expect([m.parts, m.twoHand, m.lhAcc], `${s.code} ${name}`).toEqual([alone.parts, undefined, undefined]);
      }
    }
  });
  it('a rootless voicing over middle C leaves whole; the line over it stays', () => {
    const d = of('3d');
    const line = played(d, perfectLine(d).map((n) => ({ ...n, pitch: n.pitch < 67 ? n.pitch + 12 : n.pitch })));
    const chord = [53, 57, 60, 64].map((p) => hit(d, 0, p, 3.8));
    const more = [53, 57, 60, 64].map((p) => hit(d, 4, p, 3.8));
    const c = ownComp(d.goal.stage!, d.startBpm, mix(line, chord, more))!;
    expect(c.line).toEqual(mix(line));
  });
  it('near miss: a line that goes under middle C, and a left hand that doubles it, are the line', () => {
    const d = of('3d');
    const g = d.goal.stage!;
    const low = played(d, chordToneLine(d)).map((n, i) => (i % 3 === 0 ? { ...n, pitch: n.pitch - 12 } : n));
    expect(ownComp(g, d.startBpm, low)).toBeNull();
    const line = played(d, perfectLine(d));
    const doubled = mix(line, line.map((n) => ({ ...n, pitch: n.pitch - 12 })));
    expect(ownComp(g, d.startBpm, doubled)).toBeNull();
    const m = analyzeTake(d, d.startBpm, doubled);
    expect([m.compOut, m.parts, m.twoHand, m.verdict]).toEqual([undefined, undefined, undefined, analyzeTake(d, d.startBpm, line).verdict]);
  });
});

describe('5. the improvised line over a comping hand lives in Solo piano', () => {
  it('its own row serves the learner’s step under the same stage, with its credit', () => {
    const d = lhCompTake(of('3d'), learner, { kind: 'take', solo: true });
    expect(d.goal.stage!.lh?.v).toBeTruthy();
    expect(handsServed(d)).toBe('RL');
    expect(d.itemId).toBe(of('3d').itemId);
    const lh = d.notes.filter((n) => n.hand === 'L').map((n) => hit(d, n.beat, n.pitch, n.dur * 0.9));
    const m = analyzeTake(d, d.startBpm, mix(played(d, perfectLine(d)), lh));
    expect(Object.values(m.parts ?? {})).toContain(true);
    expect([m.twoHand, m.compOut]).toEqual([true, undefined]);
  });
});

describe('6. no count of notes nobody asked the line for', () => {
  it('the record of an improvised take keeps no note share, and what the screen said', () => {
    const d = lhCompTake(of('3d'), learner, { kind: 'take', solo: true });
    const line = played(d, perfectLine(d)).slice(0, 9);
    const m = analyzeTake(d, d.startBpm, line);
    const r = drillDetailOf(d, m, line, { bpm: d.startBpm })!;
    expect(lineOnly(d)).toBe(true);
    expect([r.verdict, r.acc]).toEqual(['not', null]);
    expect((r.d as { n: number }).n).toBe(m.stage!.notes);
  });
});

describe('6b. the result on the screen', () => {
  it('its headline is what decided the take; no count of notes, never a zero — in both areas and languages', () => {
    for (const { s, d: right } of all.filter((x) => !x.m || !stageRunsIn(x.s, false)))
      for (const d of [right, lhCompTake(right, learner, { kind: 'take', solo: true })]) {
        if (!lineOnly(d)) continue;
        // a line a half step off: wrong at most rules, the left hand resting
        const m = analyzeTake(d, d.startBpm, played(d, chordToneLine(d).map((n) => ({ ...n, pitch: n.pitch + 1 }))));
        for (const lang of ['en', 'he'] as const) {
          const t = renderToStaticMarkup(h(TakeReview, { m, drill: d, lang, onAgain: () => {}, cal: {} } as never));
          expect(t, s.code).not.toContain('data-chip="notes"');
          expect(t.replace(/<[^>]+>/g, ' '), s.code).not.toMatch(/(^|[^\d.])0 ?(\/|of|מתוך) ?\d/);
          // (what happened is the line, what to do about it the small one under it)
          if (m.verdict !== 'clean') for (const x of plain(missWhy(m)[lang]).split(/[♩♪]/)[0].replace(/&/g, '&amp;').replace(/'/g, '&#x27;').split(/(?<=[.!?])\s+/)) expect(plain(t), s.code).toContain(x.trim().replace(/[.]$/, ''));
        }
      }
  });
});

describe('the double-time rule hears sixteenths, straight or swung', () => {
  const d = of('8c');
  const bar = (b0: number, off: number): LineNote[] => Array.from({ length: 4 }, (_, q) => [0, off / 2, off, off + (1 - off) / 2].map((f, k) => ({ beat: b0 + q + f, dur: 0.2, pitch: 72 + ((q * 4 + k) % 5) }))).flat();
  const raw = (ns: LineNote[]): PlayedNote[] => ns.map((n) => ({ pitch: n.pitch, on: n.beat * beatMs(d), off: (n.beat + n.dur) * beatMs(d), vel: 70 }));
  const every4 = (one: (b0: number) => LineNote[]) => Array.from({ length: Math.floor(d.beats / 16) }, (_, w) => [...one(w * 16), ...[1, 2, 3].flatMap((k) => [0, 1, 2, 3].map((q) => ({ beat: w * 16 + k * 4 + q, dur: 0.8, pitch: 72 + q })))]).flat();
  const card = (ns: PlayedNote[]) => improvChecks(d, d.startBpm, ns).find((c) => c.card === 'double-bar')!;
  for (const off of [0.5, 0.55, 0.6, 2 / 3]) it(`the off-beat at ${off.toFixed(2)} of the beat: kept`, () => {
    const c = card(raw(every4((b0) => bar(b0, off))));
    expect(c.total).toBeGreaterThan(0);
    expect(c.ok).toBe(c.total);
  });
  it('near miss: eighths, straight or swung, are not double time', () => {
    for (const fs of [[0, 0.5], [0, 2 / 3]]) {
      const c = card(raw(every4((b0) => [0, 1, 2, 3].flatMap((q) => fs.map((f, k) => ({ beat: b0 + q + f, dur: 0.2, pitch: 72 + ((q + k) % 5) }))))));
      expect(c.ok, fs.join()).toBe(0);
    }
  });
});

describe('the keyboard shows what the grader reads', () => {
  it('each note is judged by the chord it is played over: the keys and the chord named change with it', () => {
    const d = of('3a');
    const g = d.goal.stage!;
    const syms = new Set<string>();
    for (const s of g.scales) {
      const k = handKeys(d, s.at)!;
      syms.add(k.sym);
      expect(k.sym).toBe(s.sym);
      expect(new Set(k.right.map(mod12))).toEqual(new Set(s.pcs.map(mod12)));
    }
    expect(syms.size).toBeGreaterThan(1);
  });
});
