// The musical floor and the start from the player's own tempo (owner 2026-12-09: Behr "In May" at level 0 opened at ♩32 —
// "so slow it is harder, not easier"; he played the first bars freely at about ♩100). The floor follows the passage's own
// note density: a 32nd passage may sit at ♩30, a quarter-note line never under about 2 notes a second.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { FLOOR_NPS, musicalFloor, passageNoteValue } from '../src/engine/drills/tempoRule';
import { floorOf, initPlan, nextTask, recordRep, retarget, withFloors, type PlanState } from '../src/engine/piece/coach';
import { adoptBalanced, balancedStartAt, balancedTask } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED } from '../src/engine/piece/bps';
import { flowTask, freeStartBpm, initFlow, meet, recordPre } from '../src/engine/piece/stages';
import { freeTempo } from '../src/engine/piece/waitTake';
import { derivedTarget, isDefaultTempo, libraryTarget, markTarget } from '../src/engine/piece/libraryTarget';
import { libraryItem } from '../src/content/classicalLibrary';
import { flowLine } from '../src/ui/Pieces';

/** A piece of `bars` 4/4 bars; per bar its notes a beat (`per(i)`: 1 = quarters, 8 = 32nds). */
function piece(bars: number, per: (i: number) => number): Piece {
  const bs = Array.from({ length: bars }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4, sig: [4, 4] as [number, number], ...(i % 4 === 0 ? { boundary: true } : {}) }));
  const notes = bs.flatMap((b, i) => Array.from({ length: 4 * per(i) }, (_, k) => ({ midi: 60 + (k % 7), start: b.start + k / per(i), dur: 1 / per(i), bar: i, hand: 'R' as const })));
  return { title: 't', bars: bs, notes, fifths: 0, source: 'musicxml' };
}
const inMay = (() => {
  const p = parseMusicXml(readFileSync('src/content/library/behr-in-may.musicxml', 'utf8'));
  return p;
})();
const notesPerSec = (p: Piece, from: number, to: number, bpm: number) => {
  const v = passageNoteValue(p.notes.filter((n) => n.bar >= from && n.bar <= to).map((n) => n.start));
  return bpm / 60 / v;
};

describe('the musical floor follows the passage', () => {
  it('a 32nd-note passage may sit at ♩30; a quarter-note line floors at about 2 notes a second', () => {
    expect(musicalFloor(120, 1 / 8)).toBeLessThanOrEqual(30);
    expect(musicalFloor(200, 1)).toBe(FLOOR_NPS * 60);
    expect(notesPerSec(piece(4, () => 1), 0, 3, musicalFloor(200, 1))).toBeCloseTo(2);
    // never above 80 % of the target (a ladder to climb and room to step back after a miss)
    expect(musicalFloor(90, 1)).toBe(72);
  });

  it('a mixed piece: the dense passage goes lower in ♩ than the sparse one', () => {
    const p = piece(8, (i) => (i < 4 ? 1 : 8));
    const plan = initPlan(p, { target: 200 }, 'd1');
    const sparse = floorOf(plan, { from: 0, to: 3 });
    const dense = floorOf(plan, { from: 4, to: 7 });
    expect(dense).toBeLessThan(sparse);
    expect(dense).toBeLessThanOrEqual(30);
    // a take over both may go as low as the dense part allows
    expect(floorOf(plan, { from: 0, to: 7 })).toBe(dense);
  });

  it('a dense level-0 study never opens below its floor (and a 32nd study may open at ♩30)', () => {
    const p = piece(8, () => 4);
    const plan = initPlan(p, { target: 72 }, 'd1');
    const t = nextTask(plan)!;
    expect(t.tempo).toBeGreaterThanOrEqual(floorOf(plan, t));
    expect(notesPerSec(p, t.from, t.to, t.tempo)).toBeGreaterThanOrEqual(FLOOR_NPS - 0.05);
    const d32 = initPlan(piece(8, () => 8), { target: 56 }, 'd1');
    expect(nextTask(d32)!.tempo).toBe(31);
    expect(floorOf(d32, { from: 0, to: 3 })).toBe(15);
  });

  it('drops never go below the floor', () => {
    let s: PlanState = initPlan(piece(8, () => 2), { target: 100 }, 'd1');
    for (let n = 0; n < 12; n++) {
      const t = nextTask(s)!;
      expect(t.tempo).toBeGreaterThanOrEqual(floorOf(s, t));
      s = recordRep(s, t, { acc: 0.5, timingOk: true, errorBar: t.from }, new Date('2026-12-09T10:00:00Z')).state;
    }
    for (const c of s.chunks) if (c.status !== 'locked') expect(c.tempo).toBeGreaterThanOrEqual(floorOf(s, c));
  });

  it('the balanced scheduler keeps its takes over the floor too', () => {
    const p = piece(8, () => 1);
    const s = adoptBalanced(initPlan(p, { target: 160 }, '2026-12-09'), p, 'piece:t');
    const t = balancedTask(s);
    expect(t.tempo).toBeGreaterThanOrEqual(120);
    expect(t.tempo).toBeGreaterThanOrEqual(floorOf(s, t));
  });
});

describe('"In May" (lib:behr-in-may)', () => {
  const item = libraryItem('behr-in-may')!;
  it('its ♩60 is the converter default, not a marking: the target is derived (♩90–100, level 0, quarters)', () => {
    expect(inMay.tempo).toBe(60);
    expect(isDefaultTempo(item, inMay)).toBe(true);
    const t = libraryTarget(item, inMay);
    expect(t).toBeGreaterThanOrEqual(90);
    expect(t).toBeLessThanOrEqual(100);
    expect(derivedTarget(inMay, 0)).toBe(t);
  });
  it('the first bars never go below 2 notes a second or 80 % of the target, whichever is lower (never ♩32)', () => {
    const plan = initPlan(inMay, { target: libraryTarget(item, inMay) }, 'd1');
    const t = nextTask(plan)!;
    expect(t.tempo).toBeGreaterThan(32);
    // quarters: 2 notes a second is ♩120, over its ♩96 target — the floor is 80 % of the target (♩77, 1.3 notes a second)
    expect(t.tempo).toBeGreaterThanOrEqual(Math.min(FLOOR_NPS * 60, Math.round(plan.target * 0.8)));
    let s = plan;
    for (let n = 0; n < 8; n++) {
      const x = nextTask(s)!;
      expect(x.tempo).toBeGreaterThanOrEqual(Math.round(plan.target * 0.8));
      s = recordRep(s, x, { acc: 0.5, timingOk: true, errorBar: x.from }, new Date('2026-12-09T10:00:00Z')).state;
    }
    // his stored plan: target 60, chunks at ♩32–36 → retargeted on read, every chunk at least its floor
    const old = initPlan(inMay, { target: 60 }, 'd1');
    const stored: PlanState = { ...old, barFloor: undefined, chunks: old.chunks.map((c) => ({ ...c, tempo: 33 })) };
    const read = withFloors(retarget(stored, libraryTarget(item, inMay)), inMay);
    expect(read.target).toBe(libraryTarget(item, inMay));
    for (const c of read.chunks) expect(c.tempo).toBeGreaterThanOrEqual(floorOf(read, c));
    expect(Math.min(...read.chunks.map((c) => c.tempo))).toBeGreaterThan(60);
  });
});

describe('the printed tempo words (jazz roots: Joplin prints "Not fast", no metronome mark)', () => {
  it('the words give the tempo, scaled to the passage note value; the record tempo still wins; unknown words do not', () => {
    const sixteenths = { ...piece(8, () => 4), tempo: 72 };
    const eighths = { ...piece(8, () => 2), tempo: 72 };
    expect(markTarget('Not fast.', sixteenths)).toBe(84);
    expect(markTarget('Not fast', eighths)).toBe(168);
    expect(markTarget('Slow March Tempo', sixteenths)).toBe(76);
    expect(markTarget('Grazioso', sixteenths)).toBeNull();
    // the typesetter's MIDI ♩72 is not the edition's marking: the words win over it
    expect(libraryTarget({ tempoMark: 'Not fast', level: 6, sourceEdition: 'Mutopia' }, sixteenths)).toBe(84);
    expect(libraryTarget({ tempo: 90, tempoMark: 'Not fast', level: 6 }, sixteenths)).toBe(90);
    expect(libraryTarget({ tempoMark: 'Grazioso', level: 6 }, sixteenths)).toBe(72);
  });
  it('every jazz roots piece gets its target from its printed words', () => {
    for (const id of ['joplin-entertainer', 'joplin-maple-leaf', 'joplin-solace', 'turpin-harlem-rag']) expect(libraryItem(id)?.tempoMark, id).toBeTruthy();
  });
});

describe('the timed start comes from the free pass', () => {
  const p = piece(8, () => 2);
  const plan = initPlan(p, { target: 120 }, 'd1');
  const at = plan.chunks[0];
  it('the free tempo is measured from the onsets (a stop does not move it)', () => {
    const on = Array.from({ length: 12 }, (_, i) => ({ at: i * 0.5, ms: i * 300 + (i >= 6 ? 4000 : 0) }));
    expect(freeTempo(on)).toBe(100);
    expect(freeTempo(on.slice(0, 3))).toBeNull();
  });
  it('a clean free pass at ♩100 (target 120) starts at about 85–90 %', () => {
    const t = freeStartBpm(plan, at, 100, true);
    expect(t).toBeGreaterThanOrEqual(85);
    expect(t).toBeLessThanOrEqual(90);
    // at or above the target: near the target
    expect(freeStartBpm(plan, at, 130, true)).toBeGreaterThanOrEqual(108);
    expect(freeStartBpm(plan, at, 130, true)).toBeLessThanOrEqual(120);
  });
  it('an inaccurate free pass falls back to the floor or the old start share, whichever is higher', () => {
    expect(freeStartBpm(plan, at, 100, false)).toBe(Math.max(floorOf(plan, at), Math.round(120 * 0.55)));
    expect(freeStartBpm(plan, at, null, true)).toBe(Math.max(floorOf(plan, at), Math.round(120 * 0.55)));
  });
  it('the read-through and the rubato pass set the chunk’s start, keep the free tempo, and the line says it', () => {
    const flow = meet(initFlow(p, plan));
    const id = flowTask(plan, flow, p).task!.chunk;
    const r = recordPre(plan, flow, id, 'probe', { acc: 1, bpm: 100 });
    const c = r.plan.chunks.find((x) => x.id === id)!;
    expect(c.free).toBe(100);
    expect(c.tempo).toBe(87);
    // a slower (deliberately slow) rubato pass never lowers the start
    const r2 = recordPre(r.plan, r.flow, id, 'rubato', { acc: 1, bpm: 70 });
    expect(r2.plan.chunks.find((x) => x.id === id)!.tempo).toBe(87);
    const ev = [...r2.events, { k: 'rubatoDone' as const, chunk: id }];
    expect(flowLine(ev, 'en')).toBe('You played it at ♩100 free; timed from ♩87.');
    expect(flowLine(ev, 'he')).toContain('♩100');
  });
  it('on the balanced scheduler the passage’s first timed take starts there too', () => {
    const s = adoptBalanced(plan, p, 'piece:t');
    const flow = meet(initFlow(p, s));
    const id = flowTask(s, flow, p).task!.chunk;
    const r = recordPre(s, flow, id, 'probe', { acc: 1, bpm: 100 });
    // the passage's bars start at ♩87 (their estimate; a bar with timed takes would keep its own)
    // (each bar through its canonical bar: this piece's bars are all the same notes, one material — practice/material.ts)
    for (let b = 0; b <= 3; b++) expect(Math.round(120 * Math.exp(r.plan.bps!.est[r.plan.bps!.canon?.[b] ?? b].mu))).toBe(87);
    // and the scheduler's next take (wherever it goes) is never under its passage's floor
    const t = balancedTask(r.plan);
    expect(t.tempo).toBeGreaterThanOrEqual(floorOf(r.plan, t));
  });
  // sweep I12 (beginner, bach-chorale-001: the whole run was asked ♩62 against a held ♩61 after a part opened): a whole run
  // queued when a part opens was asked from the estimates as they were; the free pass of the new bars then seeds them lower.
  // balancedStartAt re-asks the queued run from the estimates now — only ever downward.
  it('a whole run queued before the free pass seeded the new bars is re-asked from them, never raised', () => {
    const s0 = adoptBalanced(plan, p, 'piece:t');
    balancedTask(s0);
    const asks = (plan0: PlanState, bpm: number) => {
      const st = JSON.parse(JSON.stringify(plan0.bps)) as NonNullable<PlanState['bps']>;
      st.sess.queue = [{ from: 0, to: 3, bpm, ctx: true, zoom: true, seg: 'U0', why: 'zoom' }];
      return { ...plan0, bps: st };
    };
    const seeded = (q: PlanState) => balancedStartAt(q, 0, 3, 60).bps!.sess.queue[0].bpm;
    const high = seeded(asks(s0, 120));
    expect(high).toBeLessThan(120);
    // (the ask is the run's own from the seeded bars)
    const eng = Bps.of(balancedStartAt(asks(s0, 120), 0, 3, 60).bps!, BPS_TUNED);
    expect(high).toBe(eng.runBpm(0, 3));
    // a lower ask already given stays (only ever downward)
    expect(seeded(asks(s0, 40))).toBe(40);
  });
});
