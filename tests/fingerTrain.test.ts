// SPEC-FINGERING 0.182: the in-run tempo stop where a fingering breaks (§3.3 T2 on measured MIDI timing) and the
// "train this fingering" run (G crossing cell: free time, then a tempo ladder up to the stop). Plus a sweep: no other
// activity kind's tempo is touched, and the run's takes never reach an item record.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import type { TakeKind, TakeTrace } from '../src/engine/drills/tendency';
import type { Drill, DrillSpec, FamilyId } from '../src/engine/drills/types';
import { MAELZEL } from '../src/engine/drills/stages';
import { inFingerScope } from '../src/engine/fingering/cell';
import type { EvidenceStore, EvRow } from '../src/engine/fingering/evidence';
import { npsOf } from '../src/engine/fingering/marks';
import { crossings, handLine } from '../src/engine/fingering/structures';
import { breakStop, clampToStop, FINGER_TRAIN_LIVE, heldByStop, resumeBpm, startTrain, stopDecision, takeBreak, trainDrill, trainNext, trainStartBpm, TRAIN_TAKES, type FingerStop, type TrainState } from '../src/engine/fingering/trainRun';
import { ALL_FIXED, stopLine, stopLineManual, trainEnd, trainHow } from '../src/engine/fingering/copy';

const PER = 2;
const ID = 'scales:scale:2:RL:o2';
const cell = 'scales:scale:2:o2';
const AT = '2026-12-06T10:00:00Z';
const ago = (days: number) => new Date(Date.parse(AT) - days * 86_400_000).toISOString();
const brkRow = (bpm: number, at: string, brk: 0 | 1 = 1): EvRow => ({ at, nps: npsOf(bpm, PER), R: 40, n: 1, brk, sites: [[6, 40]], maxAbs: 40, sdl: 8, verdict: 'clean', fs: 'f', item: ID });
const trace = (bpm: number, o: Partial<TakeTrace> = {}, brk: 0 | 1 = 1, g = 'Lud'): TakeTrace => ({ v: 4, id: ID, fam: 'scales', at: AT, bpm, ioi: 60000 / bpm / PER, src: 'midi', kind: 'normal', verdict: 'clean', lead: 0, drift: null, cell, fs: 'f', xs: { L: { sdl: 8, g: { [g]: [40, 1, brk, 44, [[6, 44]]] } } }, ...o });
const storeWith = (...rows: EvRow[]): EvidenceStore => ({ [cell]: { Lud: rows } });
const stop = (stopBpm: number, o: Partial<FingerStop> = {}): FingerStop => ({ itemId: ID, cell, hand: 'L', group: 'Lud', sitePc: 6, down: true, stopBpm, per: PER, ...o });

describe('the break of one take (§3.3)', () => {
  it('names the hand, group, place and direction of a measured break', () => {
    expect(takeBreak(trace(108))).toEqual({ hand: 'L', group: 'Lud', sitePc: 6, down: true });
  });
  it('never on a boundary crossing, a non-break, mic, nc, a variant, a thinned click, a fingering or slow take', () => {
    expect(takeBreak(trace(108, {}, 1, 'Ludb'))).toBeNull();
    expect(takeBreak(trace(108, {}, 0))).toBeNull();
    for (const o of [{ src: 'mic' }, { nc: true }, { vr: 'C' }, { click: '24' }, { kind: 'fingering' }, { kind: 'slow' }, { verdict: 'not' }] as Partial<TakeTrace>[]) expect(takeBreak(trace(108, o))).toBeNull();
  });
  it('a timing-only failure can break (T2 reads it)', () => {
    expect(takeBreak(trace(108, { verdict: 'not', to: true }))).not.toBeNull();
  });
});

describe('the stop rule (T2 + the cap)', () => {
  it('one break alone never stops the ladder', () => {
    expect(breakStop({ trace: trace(108), store: null, per: PER, takeBpm: 108 })).toBeNull();
    expect(breakStop({ trace: trace(108), store: storeWith(brkRow(104, ago(1), 0)), per: PER, takeBpm: 108 })).toBeNull();
  });
  it('a second break in one 1.25x band within 7 days stops at the cap = edge + 1 mark (the slower break)', () => {
    const s = breakStop({ trace: trace(108), store: storeWith(brkRow(104, ago(2))), per: PER, takeBpm: 108 });
    // slower break ♩104 → edge one mark below (♩100) → cap ♩104
    expect(s).toMatchObject({ itemId: ID, hand: 'L', group: 'Lud', sitePc: 6, down: true, stopBpm: 104 });
  });
  it('never above the take just played', () => {
    const s = breakStop({ trace: trace(100), store: storeWith(brkRow(104, ago(1))), per: PER, takeBpm: 100 });
    expect(s!.stopBpm).toBeLessThanOrEqual(100);
  });
  it('no stop from a pair older than 7 days, out of band, or a stale pair when this take did not break', () => {
    expect(breakStop({ trace: trace(108), store: storeWith(brkRow(104, ago(8))), per: PER, takeBpm: 108 })).toBeNull();
    expect(breakStop({ trace: trace(108), store: storeWith(brkRow(80, ago(1))), per: PER, takeBpm: 108 })).toBeNull();
    expect(breakStop({ trace: trace(108, {}, 0), store: storeWith(brkRow(104, ago(2)), brkRow(108, ago(1))), per: PER, takeBpm: 108 })).toBeNull();
  });
  it('the fingering signature must match (a new fingering starts fresh)', () => {
    expect(breakStop({ trace: trace(108, { fs: 'g' }), store: storeWith(brkRow(104, ago(2))), per: PER, takeBpm: 108 })).toBeNull();
  });
  it('the ladder never rises above a stop, and only that item is held', () => {
    const stops = { [ID]: stop(104) };
    expect(clampToStop(ID, 112, stops)).toBe(104);
    expect(clampToStop(ID, 96, stops)).toBe(96);
    expect(heldByStop(ID, 108, stops)).toBe(true);
    expect(heldByStop(ID, 104, stops)).toBe(false);
    for (const other of ['scales:scale:2:R:o2', 'scales:scale:7:RL:o2', 'arpeggios:arp:2:RL:o2', 'licks:x', 'cadences:251:0:RL']) {
      expect(clampToStop(other, 160, stops)).toBe(160);
      expect(heldByStop(other, 160, stops)).toBe(false);
    }
  });
});

describe('the train run ladder (rubato first, then the tempo ladder)', () => {
  const run = (st: TrainState, vs: ('clean' | 'almost' | 'not')[]) => {
    const tempi: number[] = [];
    let s = st;
    for (const v of vs) {
      const r = trainNext(s, v);
      s = r.state;
      if (r.next?.kind === 'timed') tempi.push(r.next.bpm);
      if (!r.next) break;
    }
    return { s, tempi };
  };
  it('starts in free time, then 4 marks below the stop', () => {
    const st = startTrain(stop(104));
    expect(st.step).toBe('free');
    expect(trainStartBpm(104)).toBe(88);
    expect(trainNext(st, 'clean').next).toEqual({ kind: 'timed', bpm: 88 });
  });
  it('each clean take climbs one mark, never above the stop, and a clean take at the stop ends on success', () => {
    const { s, tempi } = run(startTrain(stop(104)), ['clean', 'clean', 'clean', 'clean', 'clean', 'clean', 'clean']);
    expect(tempi).toEqual([88, 92, 96, 100, 104]);
    expect(s.end).toBe('top');
    expect(Math.max(...s.played)).toBe(104);
    expect(s.takes).toBeLessThanOrEqual(TRAIN_TAKES);
  });
  it('a miss steps one unplayed mark down; a second miss ends the run', () => {
    const { s, tempi } = run(startTrain(stop(104)), ['clean', 'clean', 'not', 'clean', 'not']);
    // 88 clean → 92 miss → 84 (88, one mark below 92, was played) → clean → 96 (88 and 92 played) → miss: the end
    expect(tempi[0]).toBe(88);
    expect(tempi[1]).toBe(92);
    expect(tempi[2]).toBe(84);
    expect(tempi[3]).toBe(96);
    expect(s.end).toBe('stuck');
  });
  it('no timed tempo is played twice, except one "almost" hold; a second "almost" is a miss', () => {
    const { tempi } = run(startTrain(stop(104)), ['clean', 'almost', 'almost', 'clean', 'clean']);
    expect(tempi.slice(0, 3)).toEqual([88, 88, 84]);
    const all = run(startTrain(stop(120)), ['clean', 'clean', 'not', 'clean', 'clean', 'clean', 'clean', 'clean', 'clean']);
    const played = all.s.played;
    for (let i = 0; i < played.length; i++) for (let j = i + 1; j < played.length; j++) expect(Math.abs(played[i] - played[j])).toBeGreaterThanOrEqual(2);
  });
  it('two missed free takes end the run; the budget always ends it', () => {
    expect(run(startTrain(stop(104)), ['not', 'not']).s.end).toBe('stuck');
    const long = run(startTrain(stop(104)), ['clean', 'almost', 'clean', 'not', 'clean', 'almost', 'clean', 'almost', 'clean', 'clean']);
    expect(long.s.takes).toBeLessThanOrEqual(TRAIN_TAKES);
    expect(long.s.end).toBe('budget');
  });
  it('every timed tempo is a metronome mark, and the item resumes one mark below the stop', () => {
    for (const sb of [60, 72, 104, 132, 176]) {
      const { tempi } = run(startTrain(stop(sb)), Array(10).fill('clean'));
      for (const t of tempi) expect(MAELZEL.includes(t) || t === sb).toBe(true);
      expect(resumeBpm(sb)).toBeLessThan(sb);
    }
  });
});

describe('the broken spot (G crossing cell, fingering shown)', () => {
  const d = generate({ family: 'scales', kind: 'scale', key: 2, hands: 'RL', octaves: 2 } as DrillSpec) as Drill;
  const line = handLine(d, 'L');
  const down = crossings(line).filter((k) => line[k].n.pitch < line[k - 1].n.pitch);
  it('isolates the named crossing of the broken hand, 4 bursts, every note fingered, its own item id', () => {
    expect(down.length).toBeGreaterThan(0);
    const pc = line[down[0]].n.pitch % 12;
    const td = trainDrill(d, { hand: 'L', sitePc: pc, down: true })!;
    expect(td.itemId).toContain('~fg:G:');
    expect(td.itemId.startsWith(d.itemId)).toBe(true);
    expect(td.spec.hands).toBe('L');
    expect(td.notes.every((n) => n.hand === 'L' && !!n.finger)).toBe(true);
    expect(td.notes.length % 4).toBe(0);
    expect(td.notes.some((n) => n.pitch % 12 === pc)).toBe(true);
  });
  it('own fingering numbers are the ones shown', () => {
    const own = d.notes.map((n) => (n.finger === 1 ? 2 : (n.finger ?? 0)));
    const td = trainDrill(d, { hand: 'L', sitePc: null, down: true }, own);
    // with the thumbs replaced the crossings move; whatever cell is cut, its fingers come from `own`
    if (td) expect(td.notes.every((n) => n.finger !== 1)).toBe(true);
  });
});

describe('copy (he + en, no emoji, only measured timing named)', () => {
  it('every line exists in both languages and names timing, never a wrong finger', () => {
    const lines = [stopLine(6, true, 'L', 104), stopLineManual(6, false, 'R', 96), trainEnd('top', 104, 100), trainEnd('stuck', 104, 100), trainHow('L', null), trainHow('R', 88), ...ALL_FIXED];
    for (const l of lines) {
      expect(l.en.trim()).not.toBe('');
      expect(l.he.trim()).not.toBe('');
      expect(/\p{Extended_Pictographic}/u.test(l.en + l.he)).toBe(false);
    }
    expect(stopLine(6, true, 'L', 104).en).toBe('Way down at F♯, left hand: it caught at ♩104. Tempo held; now the change alone, slowly.');
    expect(/wrong finger/i.test(stopLine(6, true, 'L', 104).en)).toBe(false);
  });
});

describe('sweep: no other activity kind is stopped or slowed', () => {
  const firing = storeWith(brkRow(104, ago(2)));
  it('only straight evidence kinds can stop; every other take kind never does', () => {
    const kinds: TakeKind[] = ['normal', 'retention', 'challenge', 'slow', 'form', 'remedy', 'review', 'probe', 'free', 'fingering'];
    const can = new Set<TakeKind>(['normal', 'retention', 'review', 'challenge', 'probe']);
    for (const k of kinds) expect(!!breakStop({ trace: trace(108, { kind: k }), store: firing, per: PER, takeBpm: 108 })).toBe(can.has(k));
  });
  it('non-straight, thinned, mic, nc, swung and non-piano inputs never stop', () => {
    for (const o of [{ vr: 'B' }, { vr: 'feel' }, { click: '24' }, { src: 'mic' }, { nc: true }, { swing: true }, { other: true }] as Partial<TakeTrace>[]) expect(breakStop({ trace: trace(108, o), store: firing, per: PER, takeBpm: 108 })).toBeNull();
  });
  it('every drill family but piano scales is out of scope (the host never computes a stop for them)', () => {
    const src = readFileSync('src/engine/drills/types.ts', 'utf8');
    const fams = [...(src.match(/export type FamilyId =([\s\S]*?);/)?.[1] ?? '').matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1] as FamilyId);
    expect(fams.length).toBeGreaterThan(5);
    const fake = (spec: Partial<DrillSpec>): Drill => ({ itemId: 'x', spec: { family: 'scales', kind: 'scale', key: 0, hands: 'RL', ...spec } as DrillSpec, notes: [{ pitch: 60, beat: 0, dur: 1, hand: 'R', finger: 1 }] } as unknown as Drill);
    for (const f of fams) expect(inFingerScope(fake({ family: f, kind: f === 'scales' ? 'scale' : 'x' } as Partial<DrillSpec>))).toBe(f === 'scales');
    for (const o of [{ instrument: 'guitar' }, { instrument: 'bass' }, { scale: 'chromatic' }, { swing: true }, { kind: 'thirds' }] as Partial<DrillSpec>[]) expect(inFingerScope(fake(o))).toBe(false);
  });
  it('the host: the stop only in list runs (never a coach, a checkpoint, or with the setting off); the run never writes an item', () => {
    const s = readFileSync('src/ui/Drills.tsx', 'utf8');
    const call = s.split('\n').find((l) => l.includes('breakStop({'))!;
    expect(call).toMatch(/!coach && !atTarget/);
    expect(s).toMatch(/stopDecision\(.*\{ live: FINGER_TRAIN_LIVE, dev: fgTrainDev\(\), offer: fgOffer/);
    expect(s).toMatch(/const fgStop = fgDec\.live;/);
    expect(s.match(/breakStop\(\{/g)!.length).toBe(1);
    const body = s.slice(s.indexOf('const trainDone = '), s.indexOf('const trainDone = ') + 1800);
    const end = body.indexOf('\n  };');
    const fn = body.slice(0, end);
    for (const banned of ['applyTake', 'onTake(', 'recordTakeAnalysis', 'recordDrill', 'local.current[', 'count.current', 'onItem', 'recordFingerEvidence', 'setBpm']) expect(fn.includes(banned)).toBe(false);
    // the clamp and the hold read the played item only
    for (const l of s.split('\n').filter((x) => /clampToStop\(|heldByStop\(/.test(x) && !x.includes('import'))) expect(l).toMatch(/(clampToStop|heldByStop)\(drill\.itemId/);
  });
});

describe('live or shadow (§16.2): FINGER_TRAIN_LIVE', () => {
  const fired = breakStop({ trace: trace(108), store: storeWith(brkRow(104, ago(2))), per: PER, takeBpm: 108 });
  it('ships off: the precision check with the owner has not passed', () => expect(FINGER_TRAIN_LIVE).toBe(false));
  it('flag off: no stop, no line, no run; a shadow row of what would have stopped', () => {
    const d = stopDecision(fired, { live: false, offer: true, at: AT });
    expect(d.live).toBeNull();
    expect(d.shadow).toEqual({ at: AT, item: ID, cell, hand: 'L', group: 'Lud', sitePc: 6, stopBpm: 104 });
  });
  it('flag on (or the dev override) with the setting on: the live stop, as before', () => {
    expect(stopDecision(fired, { live: true, offer: true, at: AT })).toEqual({ live: fired, shadow: null });
    expect(stopDecision(fired, { live: false, dev: true, offer: true, at: AT })).toEqual({ live: fired, shadow: null });
  });
  it('the setting off never goes live; no break, nothing at all', () => {
    expect(stopDecision(fired, { live: true, offer: false, at: AT }).live).toBeNull();
    expect(stopDecision(null, { live: true, offer: true, at: AT })).toEqual({ live: null, shadow: null });
  });
  it('the run starts at or below the item tempo (owner: rubato first, slow)', () => {
    for (const sb of [60, 88, 104, 144]) expect(trainStartBpm(sb)).toBeLessThan(sb);
  });
});
