// SPEC-LEVELS-BY-COMBINATION R5 (v1.1): printed marks in sight-reading are graded on MIDI — articulation from Level 3;
// dynamics, hairpins and accents from Level 4, on a calibrated velocity map only (REP §2.8); the pedal mark waits for a
// device pedal flag (none yet); tenuto never. The microphone grades notes and time only. FRESH_PASS is unchanged.
import { describe, expect, it } from 'vitest';
import { analyzeTake, expTimeMs, sightVerdict } from '../src/engine/drills/analyze';
import { generate } from '../src/engine/drills/generate';
import { familyById } from '../src/engine/drills/plan';
import { ladderDrill } from '../src/engine/reading/ladder';
import { readMarksGoal } from '../src/engine/reading/phraseMarks';
import { micTouchGoal } from '../src/engine/drills/micTouch';
import type { Drill, DrillGoal, ExpNote, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };
const VEL_MAP = Array.from({ length: 100 }, (_, i) => 20 + i * 0.9);
function take(d: Drill, bpm: number, o: { vel?: (n: ExpNote) => number; off?: (n: ExpNote, on: number) => number } = {}): PlayedNote[] {
  const beatMs = 60000 / bpm;
  return d.notes.map((n) => {
    const on = expTimeMs(d, n.beat, bpm);
    return { pitch: n.pitch, on, off: o.off ? o.off(n, on) : on + n.dur * beatMs + 15, vel: Math.round(o.vel ? o.vel(n) : 70) };
  });
}
const line = (m: TakeMetrics, id: string) => m.touch?.lines.find((l) => l.id === id);
function passage(goal: Partial<DrillGoal>, extra: Partial<ExpNote> = {}): Drill {
  const notes: ExpNote[] = Array.from({ length: 12 }, (_, i) => ({ pitch: 60 + (i % 5), beat: i, dur: 1, hand: 'R', ...(i < 6 ? { stac: true } : {}), ...(i === 0 ? { dynMark: 'p' } : i === 6 ? { dynMark: 'f' } : {}), ...extra }));
  return { spec: { family: 'k-read', kind: 'ladder', key: 0, hands: 'R' }, itemId: 'read:L4a@0', title: { en: 'R', he: 'R' }, notes, beats: 12, meter: 4, keySig: 'C', goal: { evenness: false, hands: false, ...goal }, startBpm: 80 } as Drill;
}

describe('R5 the reading goal by level', () => {
  it('none to Level 2; articulation at Level 3; every mark from Level 4 (dynamics on a calibrated map)', () => {
    expect([0, 1, 2, 3, 4, 6, 8].map(readMarksGoal)).toEqual([false, false, false, 'artic', 'calibrated', 'calibrated', 'calibrated']);
  });
  it('the ladder item carries it; the pedal stays ungraded (no device pedal flag yet)', () => {
    const lv = familyById('k-read' as never)!.levels[7];
    const gen = (L: number) => ladderDrill({ level: L, stage: 'a', key: 0, salt: 'r5', own: new Set(), seen: new Set(), generate: (k, s) => generate({ ...lv.specs[0], key: k, tempo: 60, seed: s.length * 7919 }) }).drill;
    expect(gen(2).goal.marks).toBe(false);
    expect(gen(3).goal.marks).toBe('artic');
    expect(gen(6).goal.marks).toBe('calibrated');
    expect(gen(6).goal.pedal).toBeUndefined();
  });
});

describe('R5 a reading take is clean only when its marks are met (MIDI)', () => {
  const legatoAll = (_d: Drill, n: ExpNote, on: number) => on + n.dur * (60000 / 80) + 15;
  it('Level 3: staccato held full length fails the take; the written dynamics are not graded', () => {
    const d = passage({ marks: 'artic' });
    const m = analyzeTake(d, 80, take(d, 80, { off: (n, on) => legatoAll(d, n, on) }), CAL, { velMap: VEL_MAP });
    expect(line(m, 'stac')?.ok).toBe(false);
    expect(m.verdict).not.toBe("clean");
    expect(line(m, 'zones')).toBeUndefined();
  });
  it('Level 3: staccato played short and flat dynamics: clean', () => {
    const d = passage({ marks: 'artic' });
    const m = analyzeTake(d, 80, take(d, 80, { off: (n, on) => (n.stac ? on + 200 : legatoAll(d, n, on)) }), CAL);
    expect(m.verdict).toBe("clean");
  });
  it('Level 4: the p / f contrast is graded on a calibrated map, and not without one', () => {
    const d = passage({ marks: 'calibrated' });
    const flat = take(d, 80, { off: (n, on) => (n.stac ? on + 200 : legatoAll(d, n, on)) });
    expect(line(analyzeTake(d, 80, flat, CAL, { velMap: VEL_MAP }), 'zones')).toBeDefined();
    expect(line(analyzeTake(d, 80, flat, CAL), 'zones')).toBeUndefined();
  });
  it('the sight verdict (a fresh read, REP §3.4) reads the worst mark too: staccato held is not clean; FRESH_PASS unchanged', () => {
    const d = passage({ marks: 'artic' });
    const held = analyzeTake(d, 80, take(d, 80, { off: (n, on) => legatoAll(d, n, on) }), CAL);
    expect(held.marksSev).toBeGreaterThan(1);
    expect(sightVerdict(held)).not.toBe('clean');
    const short = analyzeTake(d, 80, take(d, 80, { off: (n, on) => (n.stac ? on + 200 : legatoAll(d, n, on)) }), CAL);
    expect(sightVerdict(short)).toBe('clean');
    // below Level 3 the marks are drawn only: no mark severity, the sight verdict as before
    const free = analyzeTake(passage({ marks: false }), 80, take(d, 80, { off: (n, on) => legatoAll(d, n, on) }), CAL);
    expect(free.marksSev).toBeUndefined();
    expect(sightVerdict(free)).toBe('clean');
  });
  it('the microphone measures no mark (notes and time only, as before)', () => {
    expect(micTouchGoal(passage({ marks: 'calibrated' }))).toBeNull();
  });
});
