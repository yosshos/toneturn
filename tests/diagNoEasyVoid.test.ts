// SPEC-DIAGNOSTIC-FEEDBACK §10 diag-no-easy-void: the takes that must never be void (D3, D4, S5), including the ear-take
// rows (round 6 S1) and the clickBpm quarter-note row (round 10 S1). Phase 1a is shadow, but the class it records is the
// class a later phase would act on.

import { describe, expect, it } from 'vitest';
import { analyzeTake } from '../src/engine/drills/analyze';
import { generate } from '../src/engine/drills/generate';
import { familyById } from '../src/engine/drills/plan';
import { subDrill } from '../src/engine/drills/stages';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { clickBpmOf, diagnose, type DiagInput } from '../src/engine/diagnose';
import { CASES } from '../src/engine/diagnose/cases';
import { d4Class, d4Setting } from '../src/engine/diagnose/gate';
import { CAL, precise } from './diagGen';

const sc = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', octaves: 2, ...o }) as DrillSpec;
const run = (d: Drill, p: PlayedNote[], o: Partial<DiagInput> = {}, bpm = 80) => diagnose({ capMs: Infinity, site: 'drill', drill: d, played: p, verdict: 'not', src: 'midi', clickBpm: bpm, timed: true, ...o });
const notVoid = (r: ReturnType<typeof run>) => expect(r.diag?.cls ?? 'none').not.toBe('void');
const levelSpec = (fam: string, n: number): DrillSpec => {
  const f = familyById(fam as never);
  const lv = f!.levels.find((l) => l.id === `${fam}-${n}`)!;
  return { ...(lv.specs[0] as DrillSpec), key: (lv as { keys?: number[] }).keys?.[0] ?? 0 };
};

describe('diag-no-easy-void', () => {
  it('a correctly subdivided quarter-note key-session take (ks.per ≠ notesPerBeat) is never subdivision-*: the beat is clickBpm', () => {
    const drill = generate(sc({ hands: 'R' })); // eighths
    const ksPlay = { per: 1, bpm: 116 };
    const takeDrill = subDrill(drill, ksPlay.per);
    // quarters at ♩116, uneven (a few late notes) so the take fails for evenness
    const p = precise(takeDrill, 116).map((n, i) => (i % 10 === 5 ? { ...n, on: n.on + 40 } : n));
    const m0 = analyzeTake(takeDrill, 116, p, CAL);
    // the key session's call site overwrites the bpm with the item's own (♩58 in eighths) before done() sees it
    const m = { ...m0, bpm: 58, verdict: 'not' as const };
    const clickBpm = clickBpmOf(ksPlay, m);
    expect(clickBpm).toBe(116);
    const r = run(drill, p, { takeDrill, clickBpm });
    expect(r.diag?.case ?? 'none').not.toMatch(/^subdivision/);
    // the row bites: read at done()'s overwritten m.bpm the same take would look like a 2× subdivision
    const wrong = run(drill, p, { takeDrill, clickBpm: m.bpm });
    expect(wrong.diag?.case).toBe('subdivision-faster');
  });

  it('an LH dropout after ≥ 2 notes, an up-only stop and a stop partway are never void', () => {
    const I = generate(sc({}));
    const all = precise(I, 80);
    const lhAt = all.filter((n) => n.pitch < 60)[2].on;
    const dropout = all.filter((n) => !(n.pitch < 60 && n.on > lhAt));
    notVoid(run(I, dropout));
    const top = Math.max(...I.notes.map((n) => n.pitch));
    const topOn = all.find((n) => n.pitch === top)!.on;
    notVoid(run(I, all.filter((n) => n.on <= topOn)));
    notVoid(run(I, all.slice(0, Math.floor(all.length * 0.35))));
  });

  it('a slower subdivision is graded + line', () => {
    const I = generate(sc({ hands: 'R' }));
    const r = run(I, precise(subDrill(I, 1), 80));
    expect(r.diag?.case).toBe('subdivision-slower');
    expect(r.diag?.cls).toBe('graded');
    // and 2× (sixteenths for eighths) is the voidable direction where nothing makes it an ear take
    const f = run(I, precise(subDrill(I, 4), 80));
    expect(f.diag?.case).toBe('subdivision-faster');
  });

  it('a transposition that is neither the previous key nor the rotation key (C major for F♯ major) is graded', () => {
    const I = generate(sc({ key: 6 }));
    const r = run(I, precise(generate(sc({ key: 0 })), 80), { rotationKey: 1, prevSpec: sc({ key: 11 }) });
    expect(r.diag?.case).toBe('key');
    expect(r.diag?.cls).toBe('graded');
  });

  it('a relative key that is not the previous item is graded', () => {
    const I = generate(sc({ key: 0 }));
    const r = run(I, precise(generate(sc({ key: 9, minor: true, scale: 'harmonic' })), 80));
    expect(r.diag?.case).toBe('relative');
    expect(r.diag?.cls).toBe('graded');
    const v = run(I, precise(generate(sc({ key: 9, minor: true, scale: 'harmonic' })), 80), { prevSpec: sc({ key: 9, minor: true, scale: 'harmonic' }) });
    expect(v.diag?.cls).toBe('void');
  });

  it('a previous-key playback on an ear take (k-ear coach, ear-known; a byEar presentation in a non-ear family) is graded', () => {
    const I = generate(sc({}));
    const p = precise(generate(sc({ key: 2 })), 80);
    for (const channel of ['ear-known', 'ear-fresh', 'unaided']) {
      const r = run(I, p, { prevSpec: sc({ key: 2 }), d4: { channel, briefNamesHands: true } });
      expect(r.diag?.case).toBe('key');
      expect(r.diag?.cls).toBe('graded');
    }
    // a previous-rotation-key lick on an ear-known LickRun take: the same rule
    expect(run(I, p, { rotationKey: 2, d4: { channel: 'ear-known' } }).diag?.cls).toBe('graded');
    // the k-ear family itself is outside the phase-1 note matcher: no diagnosis, never a void
    const kear = { ...I, spec: { ...I.spec, family: 'k-ear' as const } };
    notVoid(run(kear, p, { prevSpec: sc({ key: 2 }) }));
  });

  it('ear takes: every case is graded except hands-* / octaves-* when the brief names them; d-ear is an ear family', () => {
    expect(d4Setting({ family: 'd-ear' })).toBe('ear');
    for (const f of ['k-ear', 'k-phrase', 'g-ear', 'g-phrase', 'b-ear', 'b-phrase']) expect(d4Setting({ family: f })).toBe('ear');
    for (const f of ['k-read', 'g-reading', 'b-read', 'd-read']) expect(d4Setting({ family: f })).toBe('measured');
    for (const r of CASES) {
      const ho = /^(hands|octaves)-/.test(r.case);
      expect(d4Class(r.case, 'void', { family: 'd-ear', briefNamesHands: true }), r.case).toBe(ho ? 'void' : 'graded');
      expect(d4Class(r.case, 'void', { family: 'scales', channel: 'unaided', briefNamesHands: false }), r.case).toBe('graded');
      expect(d4Class(r.case, 'void', { family: 'scales', channel: 'page-sight', briefNamesHands: true }), r.case).toBe('graded');
      expect(d4Class(r.case, 'void', { family: 'scales', measuredSection: true }), r.case).toBe('graded');
    }
    // the hands case on an ear take: void only when the brief names the hands
    const I = generate(sc({ octaves: 1 }));
    const lh = precise(generate(sc({ octaves: 1, hands: 'L' })), 80);
    expect(run(I, lh, { prevSpec: sc({ octaves: 1, hands: 'L' }), d4: { channel: 'ear-known', briefNamesHands: true } }).diag?.cls).toBe('void');
    expect(run(I, lh, { prevSpec: sc({ octaves: 1, hands: 'L' }), d4: { channel: 'ear-known', hiddenHeard: true, briefNamesHands: false } }).diag?.cls).toBe('graded');
  });

  it('ear-take rows on the real items: 2× in d-ear 1 and b-ear 21, ride ↔ hat in d-ear 4, another progression in b-ear 12', () => {
    for (const [fam, n] of [['d-ear', 1], ['b-ear', 21], ['d-ear', 4], ['b-ear', 12]] as const) {
      const d = generate(levelSpec(fam, n));
      const ms = 60000 / 80;
      // the same notes twice as fast (2×), and with every pitch moved (another voice / progression)
      const fast = d.notes.map((x) => ({ pitch: x.pitch, on: (x.beat * ms) / 2, off: null, vel: 80 }));
      const moved = d.notes.map((x) => ({ pitch: x.pitch + (fam === 'd-ear' ? 0 : 5), on: x.beat * ms, off: null, vel: 80 }));
      for (const p of [fast, moved]) {
        const r = run(d, p, { d4: { channel: 'ear-known' } });
        notVoid(r);
      }
    }
  });

  it('graded normally: a reading misread, a natural-for-harmonic minor take, swing ↔ straight', () => {
    // a reading family is a measured channel: every case graded (a key / octave slip included)
    const I = generate(sc({ hands: 'R' }));
    const read = { ...I, spec: { ...I.spec, family: 'k-read' as const } };
    notVoid(run(read, precise(generate(sc({ hands: 'R', key: 2 })), 80)));
    const H = generate(sc({ hands: 'R', minor: true, scale: 'harmonic' }));
    const nat = run(H, precise(generate(sc({ hands: 'R', minor: true, scale: 'natural' })), 80));
    expect(nat.diag?.case).toBe('scale-type');
    expect(nat.diag?.cls).toBe('graded');
    // straight eighths on a swung item (the swing case is graded + line, V14)
    const sw = { ...I, spec: { ...I.spec, swing: true }, notes: I.notes.map((x) => ({ ...x, swing: true })) };
    const s = run(sw, precise(I, 80));
    expect(s.diag?.case ?? 'none').not.toBe('subdivision-faster');
    notVoid(s);
    if (s.diag) expect(s.diag.case).toBe('swing');
  });

  it('drums, guitar and licks (later phases): a hand hi-hat for the pedal, a straight groove, an open position, a lick in a non-source key — never void', () => {
    const feet = familyById('d-feet' as never) ?? familyById('d-time' as never);
    for (const lv of (feet?.levels ?? []).slice(0, 3)) {
      const d = generate({ ...(lv.specs[0] as DrillSpec), key: 0 });
      const ms = 60000 / 80;
      const p = d.notes.map((x) => ({ pitch: x.pitch === 44 ? 42 : x.pitch, on: x.beat * ms, off: null, vel: 80 }));
      notVoid(run(d, p));
    }
    const gl = familyById('g-scales' as never)!.levels[0];
    const g = generate({ ...(gl.specs[0] as DrillSpec), key: 9 });
    notVoid(run(g, g.notes.map((x) => ({ pitch: x.pitch, on: x.beat * 750, off: null, vel: 80 }))));
    const lick = { ...I0(), spec: { ...I0().spec, family: 'licks' as const } };
    notVoid(run(lick, precise(generate(sc({ hands: 'R', key: 4 })), 80), { rotationKey: 4 }));
  });
});

function I0(): Drill {
  return generate(sc({ hands: 'R' }));
}
