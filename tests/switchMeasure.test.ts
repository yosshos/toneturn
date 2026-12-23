// SPEC-SCALE-SWITCHING §5 (P1): the switch measure — synthetic takes classified (stay / restart / late / early / turn /
// repeat, the wrong pitches read from the extras), a stay take ≥ 75 % "stayed", the verdict rule (acc = 1 on a form with
// no switches, chg ≥ 0.75 for "almost"), hesitation as the 2nd-largest switch delay (a wait at 2 of the switches of a
// 12-key cycle; one stray wait and jitter under the floor are nothing), no evenness glitch at a bar note, the free-time
// path through analyzeFree (acc from the order alignment, pauses shown only), and subDrill / quartersDrill stretching
// `switches` and `windows`.
import { errorsAllowed } from '../src/engine/verdict/bar';
import { describe, expect, it } from 'vitest';
import { genSwitch } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { analyzeFree, quartersDrill } from '../src/engine/drills/rubato';
import { subDrill } from '../src/engine/drills/stages';
import { changeAcc, HES_ALMOST, measureSwitches, switchAcc, switchFactors, switchMissLine, WAIT_LINE } from '../src/engine/drills/switchMeasure';
import type { Drill, DrillSpec, FamilyId, PlayedNote, SwitchMetrics } from '../src/engine/drills/types';

const FAM = 'k-switch' as FamilyId;
const sp = (kind: string, key: number, option?: number, vary?: number, more: Partial<DrillSpec> = {}): DrillSpec => ({ family: FAM, kind, key, option, hands: 'R', vary, ...more });
const mod12 = (n: number) => ((n % 12) + 12) % 12;
const BPM = 100;

/** A timed take of the written notes: `pitch` overrides (null = not played), `late` delays (ms) from a note on. */
function take(d: Drill, o: { pitch?: Map<number, number | null>; late?: Map<number, number>; shift?: boolean; jitter?: (i: number) => number } = {}): PlayedNote[] {
  const out: PlayedNote[] = [];
  let carry = 0;
  d.notes.forEach((n, i) => {
    const w = o.late?.get(i) ?? 0;
    if (o.shift) carry += w;
    const on = expTimeMs(d, n.beat, BPM) + (o.shift ? carry : w) + (o.jitter?.(i) ?? 0);
    const p = o.pitch?.has(i) ? o.pitch.get(i)! : n.pitch;
    if (p === null) return;
    out.push({ pitch: p, on, off: on + 200, vel: 80 });
  });
  return out;
}
/** The same notes as a free-time take (gaps of 700 ms; `pause` adds to the gap before a note). */
function freeTake(d: Drill, o: { pitch?: Map<number, number | null>; pause?: Set<number> } = {}): PlayedNote[] {
  const out: PlayedNote[] = [];
  let t = 0;
  [...d.notes.keys()].sort((a, b) => d.notes[a].beat - d.notes[b].beat).forEach((i) => {
    t += 700 + (o.pause?.has(i) ? 2500 : 0) + ((i * 37) % 90);
    const p = o.pitch?.has(i) ? o.pitch.get(i)! : d.notes[i].pitch;
    if (p !== null) out.push({ pitch: p, on: t, off: t + 300, vel: 70 });
  });
  return out;
}
const idxAt = (d: Drill, beat: number) => d.notes.findIndex((n) => Math.abs(n.beat - beat) < 1e-4);
/** The stay line of switch j played from its tell to the end of its segment (the written line elsewhere). */
function stayMods(d: Drill, js: number[], m = new Map<number, number | null>()): Map<number, number | null> {
  for (const j of js) for (const x of d.switches![j].stay ?? []) m.set(idxAt(d, x.beat), d.notes[idxAt(d, x.beat)].pitch + x.d);
  return m;
}
const whys = (s: SwitchMetrics) => s.misses.map((x) => x.why);

describe('§5.2 the classes', () => {
  const d = genSwitch(sp('sw-pair', 0, 0));

  it('a perfect take: acc 1, no misses, clean', () => {
    const m = analyzeTake(d, BPM, take(d));
    expect(m.switch).toBeDefined();
    expect(m.switch!.total).toBe(7);
    expect(switchAcc(m.switch!)).toBe(1);
    expect(m.switch!.misses).toEqual([]);
    expect(m.switch!.hes).toBe(0);
    expect(m.verdict).toBe('clean');
  });

  it('stay: every switch played in the old scale is "stayed" (≥ 75 %), named with the key stayed in', () => {
    const m = analyzeTake(d, BPM, take(d, { pitch: stayMods(d, [0, 1, 2, 3, 4, 5, 6]) }));
    const sw = m.switch!;
    expect(sw.ok).toBe(0);
    const share = whys(sw).filter((w) => w === 'stayed').length / sw.total;
    expect(share).toBeGreaterThanOrEqual(0.75);
    // the wrong pitches came from the extras
    expect(m.extras?.length).toBeGreaterThan(0);
    expect(m.verdict).toBe('not');
    expect(m.why.en).toMatch(/^Bar 3: you stayed in C \(F\)\. G major has F♯\.$/);
    expect(m.why.he).toContain('נשארתם ב־');
  });

  it('the stay sibling (the anchor throughout) reads stayed at its missed switches', () => {
    const st = genSwitch(sp('sw-pair', 0, 0, undefined, { sib: 'stayA' }));
    const played = st.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, BPM), off: expTimeMs(d, n.beat, BPM) + 200, vel: 80 }));
    const sw = analyzeTake(d, BPM, played).switch!;
    const missed = sw.misses.length;
    expect(missed).toBeGreaterThan(0);
    expect(whys(sw).filter((w) => w === 'stayed' || w === 'late').length / missed).toBeGreaterThanOrEqual(0.75);
  });

  it('late: the tell as the stay line, the later changed degree right', () => {
    const j = d.switches!.findIndex((s) => (s.stay?.length ?? 0) >= 2);
    expect(j).toBeGreaterThanOrEqual(0);
    const s = d.switches![j];
    const i = idxAt(d, s.tellBeat!);
    const sw = analyzeTake(d, BPM, take(d, { pitch: new Map([[i, d.notes[i].pitch + s.stay![0].d]]) })).switch!;
    expect(sw.misses).toHaveLength(1);
    expect(sw.misses[0]).toMatchObject({ j, why: 'late' });
    expect(switchMissLine(d, sw.misses[0])!.en).toBe(`Bar ${s.bar + 1}: you switched late.`);
  });

  it('early: the previous segment’s last A-only note played as B’s', () => {
    let found = false;
    for (let v = 0; v < 28 && !found; v++) {
      const dv = genSwitch(sp('sw-pair', 0, 0, v));
      dv.switches!.forEach((s, j) => {
        if (found) return;
        const A = new Set(s.from.pcs);
        const B = new Set(s.to.pcs);
        const ib = idxAt(dv, s.beat);
        for (const i of [ib - 1, ib - 2]) {
          const pc = mod12(dv.notes[i].pitch);
          if (!A.has(pc) || B.has(pc)) continue;
          const q = [1, -1].map((x) => dv.notes[i].pitch + x).find((x) => B.has(mod12(x)) && !A.has(mod12(x)))!;
          const sw = analyzeTake(dv, BPM, take(dv, { pitch: new Map([[i, q]]) })).switch!;
          expect(sw.misses[0]).toMatchObject({ j, why: 'early', played: q });
          expect(sw.ok).toBe(sw.total - 1);
          found = true;
          return;
        }
      });
    }
    expect(found).toBe(true);
  });

  it('turn / repeat at the bar note; the fixed-direction form names the turn', () => {
    const j = d.switches!.findIndex((s) => !s.edge);
    const s = d.switches![j];
    const ib = idxAt(d, s.beat);
    const p = d.notes[ib - 1].pitch;
    const want = d.notes[ib].pitch;
    const turned = p - s.dir * Math.abs(want - p);
    const t1 = analyzeTake(d, BPM, take(d, { pitch: new Map([[ib, turned]]) })).switch!;
    expect(t1.misses[0]).toMatchObject({ j, why: 'turn', played: turned, want });
    expect(switchMissLine(d, t1.misses[0])!.en).toMatch(/you turned back\. Keep going (up|down)\./);
    const t2 = analyzeTake(d, BPM, take(d, { pitch: new Map([[ib, p]]) })).switch!;
    expect(t2.misses[0]).toMatchObject({ j, why: 'repeat' });
    expect(switchMissLine(d, t2.misses[0])!.en).toMatch(/^Bar \d+: \S+ twice\. Go on to \S+\.$/);
    // SW2 played without turning: the fixed-direction line
    const u = genSwitch(sp('sw-updown', 0, 0));
    const su = u.switches![0];
    const ub = idxAt(u, su.beat);
    const up = u.notes[ub - 1].pitch;
    const t3 = analyzeTake(u, BPM, take(u, { pitch: new Map([[ub, up - su.dir * Math.abs(u.notes[ub].pitch - up)]]) })).switch!;
    expect(t3.misses[0].why).toBe('turn');
    expect(switchMissLine(u, t3.misses[0])!.en).toMatch(/^Bar \d+: turn (up|down) into \S+ here\.$/);
  });

  it('restart: the restart sibling restarts each segment on its tonic', () => {
    const r = genSwitch(sp('sw-pair', 0, 0, undefined, { sib: 'restart' }));
    const played = r.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, BPM), off: expTimeMs(d, n.beat, BPM) + 200, vel: 80 }));
    const sw = analyzeTake(d, BPM, played).switch!;
    const n = whys(sw).filter((w) => w === 'restart').length;
    expect(n).toBeGreaterThanOrEqual(Math.ceil(0.5 * sw.misses.length));
    expect(n).toBeGreaterThan(0);
  });
});

describe('§5.2 / §5.4 the verdict rule', () => {
  it('acc = 1 on a form with no switches; a missed change is named, and its note is counted once, on THE bar', () => {
    // a chord-rung stand-in: the first four boundaries as changes that keep the set, the bar notes their chord tones
    const d0 = genSwitch(sp('sw-pair', 0, 0));
    const d: Drill = {
      ...d0,
      switches: d0.switches!.slice(0, 4).map((s) => {
        const ib = idxAt(d0, s.beat);
        const ct = [mod12(d0.notes[ib].pitch), mod12(d0.notes[ib].pitch + 4), mod12(d0.notes[ib].pitch + 7)];
        const { tellBeat: _t, stay: _s, ...rest } = s;
        return { ...rest, kind: 'change' as const, to: { ...s.to, chordTones: ct } };
      }),
    };
    const ok = analyzeTake(d, BPM, take(d));
    expect(ok.switch!.total).toBe(0);
    expect(switchAcc(ok.switch!)).toBe(1);
    expect(ok.switch!.chg).toEqual({ ok: 4, total: 4 });
    expect(ok.verdict).toBe('clean');
    // a non-chord tone on the downbeat of change 1 (a scale step away, not the repeated note)
    const noCt = (s: NonNullable<Drill['switches']>[number]) => {
      const ib = idxAt(d, s.beat);
      const q = [1, 2, -1, -2].map((x) => d.notes[ib].pitch + x).find((x) => !s.to.chordTones!.includes(mod12(x)) && x !== d.notes[ib - 1].pitch && (x - d.notes[ib - 1].pitch) * s.dir > 0)!;
      return [ib, q] as const;
    };
    const one = analyzeTake(d, BPM, take(d, { pitch: new Map([noCt(d.switches![1])]) }));
    expect(one.switch!.misses[0]).toMatchObject({ j: 1, why: 'no-ct' });
    expect(changeAcc(one.switch!)).toBe(0.75);
    // SPEC-TAKE-VERDICT §2 (owner 2026-12-23), no second lock: one wrong note, whichever note it is
    expect([one.errors!.n, one.verdict]).toEqual([1, errorsAllowed(d.notes.length) >= 1 ? 'clean' : 'almost']);
    expect(switchMissLine(d, one.switch!.misses[0])!.en).toMatch(/^Bar \d+: land on a .* chord tone \(.+\)\.$/);
    const two = analyzeTake(d, BPM, take(d, { pitch: new Map([noCt(d.switches![1]), noCt(d.switches![2])]) }));
    expect(changeAcc(two.switch!)).toBe(0.5);
    expect([two.errors!.n, two.verdict]).toEqual([2, errorsAllowed(d.notes.length) >= 2 ? 'clean' : 'almost']);
    // never `stayed` on a change
    expect(whys(two.switch!)).not.toContain('stayed');
  });

  it('switch-miss: sev 1.4 below 1, sev 2 below 0.75; switch-wait 1.4 above 0.15, 2 above 0.30', () => {
    const base: SwitchMetrics = { ok: 7, total: 7, hes: 0, misses: [] };
    expect(switchFactors(base)).toEqual([]);
    expect(switchFactors({ ...base, ok: 6 }).map((f) => [f.id, f.sev])).toEqual([['switch-miss', 1.4]]);
    expect(switchFactors({ ...base, ok: 5 }).map((f) => [f.id, f.sev])).toEqual([['switch-miss', 2]]);
    expect(switchFactors({ ...base, hes: 0.25 }).map((f) => [f.id, f.sev])).toEqual([['switch-wait', 1.4]]);
    expect(switchFactors({ ...base, hes: 0.4 }).map((f) => [f.id, f.sev])).toEqual([['switch-wait', 2]]);
    expect(switchFactors({ ...base, hes: 0.1 })).toEqual([]);
  });
});

describe('§5.3 hesitation', () => {
  const c = genSwitch(sp('sw-cycle', 0, 0));
  const bars = c.switches!.map((s) => idxAt(c, s.beat));
  const ioi = 60000 / BPM / 2;

  it('a 12-key cycle: 11 switches', () => expect(c.switches).toHaveLength(11));

  it('a wait at 2 of the cycle’s switches is caught (the 2nd-largest delay); the wait line leads the coach line', () => {
    const m = analyzeTake(c, BPM, take(c, { late: new Map([[bars[3], 0.25 * ioi], [bars[8], 0.25 * ioi]]), shift: true }));
    expect(m.switch!.hes).toBeGreaterThan(HES_ALMOST);
    expect(m.switch!.hes).toBeCloseTo(0.25, 1);
    expect(m.verdict).not.toBe('clean');
    expect(m.why).toEqual(WAIT_LINE);
  });

  it('one stray wait is not caught; jitter under the floor counts as nothing', () => {
    const one = analyzeTake(c, BPM, take(c, { late: new Map([[bars[5], 0.4 * ioi]]), shift: true }));
    expect(one.switch!.hes).toBe(0);
    const jit = analyzeTake(c, BPM, take(c, { late: new Map(bars.map((b) => [b, 20])), shift: true }));
    expect(jit.switch!.hes).toBe(0);
  });

  it('fewer than 2 values: the single one (a 1-switch form), else 0', () => {
    const d0 = genSwitch(sp('sw-pair', 0, 0));
    const d: Drill = { ...d0, switches: d0.switches!.slice(0, 1) };
    const m = analyzeTake(d, BPM, take(d, { late: new Map([[idxAt(d, d.switches![0].beat), 0.3 * ioi]]), shift: true }));
    expect(m.switch!.hes).toBeCloseTo(0.3, 1);
    // no right switch: no wait value at all
    const st = analyzeTake(d, BPM, take(d, { pitch: stayMods(d, [0]), late: new Map([[idxAt(d, d.switches![0].beat), 0.3 * ioi]]), shift: true }));
    expect(st.switch!.ok).toBe(0);
    expect(st.switch!.hes).toBe(0);
  });

  it('no thumb-crossing glitch at a bar note (switch-wait owns it)', () => {
    const m = analyzeTake(c, BPM, take(c, { late: new Map(bars.map((b) => [b, 0.2 * ioi])), shift: true }));
    for (const b of bars) expect(m.glitches).not.toContain(b);
  });
});

describe('§5.5 free time and the stages', () => {
  const d = genSwitch(sp('sw-pair', 0, 0));

  it('analyzeFree: acc from the order alignment; a perfect free take is clean, pauses shown only', () => {
    const ok = analyzeFree(d, freeTake(d));
    expect(ok.switch!.ok).toBe(7);
    expect(ok.verdict).toBe('clean');
    const bars = new Set(d.switches!.slice(0, 3).map((s) => idxAt(d, s.beat)));
    const pz = analyzeFree(d, freeTake(d, { pause: bars }));
    expect(pz.verdict).toBe('clean');
    expect(pz.switch!.paused).toBe(3);
    expect(pz.why.en).toContain('You paused at 3 of 7 switches.');
  });

  it('analyzeFree: a stay take is read from the skipped onsets and fails on acc', () => {
    const m = analyzeFree(d, freeTake(d, { pitch: stayMods(d, [0, 1, 2, 3, 4, 5, 6]) }));
    expect(m.switch!.ok).toBe(0);
    expect(whys(m.switch!).filter((w) => w === 'stayed').length / m.switch!.total).toBeGreaterThanOrEqual(0.75);
    expect(m.verdict).toBe('not');
    expect(m.why.en).toMatch(/you stayed in C/);
    // one switch missed of 7: one or two wrong notes, counted once (docs/SPEC-TAKE-VERDICT.md §2)
    const one = analyzeFree(d, freeTake(d, { pitch: stayMods(d, [2]) }));
    expect(one.switch!.ok).toBe(6);
    expect(one.verdict).toBe(one.errors!.n <= errorsAllowed(d.notes.length) ? 'clean' : 'almost');
  });

  it('quartersDrill and subDrill stretch switches (beat, tell, stay, bar) and windows', () => {
    const w: Drill = { ...d, windows: [{ beat: 0, frets: [5, 8], name: { en: 'pos V', he: 'מצב V' } }, { beat: 8, frets: [7, 10], name: { en: 'pos VII', he: 'מצב VII' } }] };
    for (const q of [quartersDrill(w), subDrill(w, 1)]) {
      expect(q.switches!.map((s) => s.beat)).toEqual(w.switches!.map((s) => s.beat * 2));
      expect(q.switches!.map((s) => s.tellBeat)).toEqual(w.switches!.map((s) => s.tellBeat! * 2));
      expect(q.switches!.map((s) => s.bar)).toEqual(w.switches!.map((s) => Math.floor((s.beat * 2) / 4)));
      expect(q.switches![0].stay!.map((x) => x.beat)).toEqual(w.switches![0].stay!.map((x) => x.beat * 2));
      expect(q.windows!.map((x) => x.beat)).toEqual([0, 16]);
      // the bar and tell notes still sit on the switch beats
      for (const s of q.switches!) {
        expect(q.notes[idxAt(q, s.beat)].sw?.j).toBe(s.j);
        expect(q.notes[idxAt(q, s.tellBeat!)].sw?.role).toMatch(/tell/);
      }
      // and the measure reads the stretched take
      const m = analyzeTake(q, BPM, take(q));
      expect(m.switch!.ok).toBe(7);
    }
  });

  it('a drill without switches has no switch record', () => {
    expect(measureSwitches(genSwitch(sp('sw-degree', 0)), { ok: () => true, at: () => null })).toBeNull();
    expect(analyzeTake(genSwitch(sp('sw-degree', 0)), BPM, take(genSwitch(sp('sw-degree', 0)))).switch).toBeUndefined();
  });
});
