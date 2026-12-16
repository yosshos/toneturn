import { beforeEach, describe, expect, it } from 'vitest';
import { catalog } from '../src/engine/drills/generate';
import { RBR_BY_ID, solveRule } from '../src/engine/reharm';
import { analyzeRbrTake, genRbr, rbSalt, rbrMaterial } from '../src/engine/drills/rbrDrills';
import { specDrills } from '../src/engine/drills/plan';
import { analyzeTake, expTimeMs, setGradeTier, SLOW_SD_SHARE } from '../src/engine/drills/analyze';
import { missLine } from '../src/engine/drills/coach';
import { itemStageInfo, itemSwitch, materialSwitch, rotatesMaterial } from '../src/engine/drills/keyCoach';
import { briefStateOf, BRIEF_RECALL_MS, demoHeardRecently, forgetBriefs, recalledBriefs, rememberBrief, rememberDemo, taskKindOf } from '../src/engine/drills/taskBrief';
import { gateProp, gateRecall } from '../src/ui/TaskBrief';
import { H_SCALES, ladderEvents } from '../src/engine/drills/harmLadder';
import { octaveLine, octaveOff } from '../src/engine/diagnose/octave';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import type { LevelDef as GenLevelDef } from '../src/engine/drills/generate';
import type { StageInfo } from '../src/engine/drills/stages';

// The owner's practice notes of 2026-12-01/02 (docs/FIXES-FROM-PRACTICE-2026-12-02.md), drill items 10, 11, 13 and 18.

const levelsOf = () => catalog().flatMap((f) => f.levels);
function byId(id: string): Drill {
  for (const l of levelsOf())
    for (let k = 0; k < l.specs.length; k++) {
      let ds: Drill[] = [];
      try {
        ds = specDrills(l, k, 'fifths-up');
      } catch {
        continue;
      }
      const d = ds.find((x) => x.itemId === id);
      if (d) return d;
    }
  throw new Error(`no item ${id}`);
}
/** A take that plays every written note on time, its pitch moved by `shift(note)`. */
function take(d: Drill, bpm: number, shift: (n: Drill['notes'][number], i: number) => number = () => 0): PlayedNote[] {
  return d.notes.map((n, i) => {
    const on = expTimeMs(d, n.beat, bpm);
    return { pitch: n.pitch + shift(n, i), on, off: on + (n.dur * 60000) / bpm - 20, vel: 72 };
  });
}

/** A k-rbr take: the passing melody notes, and at each slot the rule's own answer (solveRule) with its top note moved by `mel`, the rest by `ch`. */
function rbrTake(d: Drill, bpm: number, mel: number, ch: number): PlayedNote[] {
  const g = d.goal.rbr!;
  const out: PlayedNote[] = [];
  for (const n of d.notes) {
    if (g.at.some((b) => Math.abs(b - n.beat) < 1e-6)) continue;
    const on = expTimeMs(d, n.beat, bpm);
    out.push({ pitch: n.pitch + mel, on, off: on + 300, vel: 72 });
  }
  solveRule(RBR_BY_ID.get(g.rule)!, g.ctx)!.forEach((v, k) => {
    const on = expTimeMs(d, g.at[k], bpm);
    const top = Math.max(...v);
    for (const p of v) out.push({ pitch: p + (p === top ? mel : ch), on, off: on + 400, vel: 72 });
  });
  return out;
}

beforeEach(() => setGradeTier(-1));

describe('13 — a take in another octave is named, not just "wrong"', () => {
  const d = byId('scales:scale:8:R:o1');
  const ht = byId('scales:scale:8:RL:o1');
  // owner 2026-12-06 (SPEC-CLIMB-SYNC §9): right except for a whole-take octave displacement — "An octave too low: start
  // on …" (not clean, no tempo penalty: octave.only; L-127: one short line)
  it('the A♭ scale played exactly an octave lower: "An octave too low: start on A♭4"', () => {
    const m = analyzeTake(d, 60, take(d, 60, () => -12));
    expect(m.verdict).toBe('not');
    expect(m.octave?.shift).toBe(-12);
    expect(m.octave?.only).toBe(true);
    expect(m.why.en).toMatch(/^An octave too low: start on A♭\d$/);
    expect(m.why.he).toMatch(/^אוקטבה נמוך מדי: להתחיל מ-/);
    // the coach's miss line (key session, workout, hands-free) says it too
    expect(missLine(m).en).toMatch(/octave too low/);
  });
  it('an octave higher: "An octave too high"', () => {
    const m = analyzeTake(d, 60, take(d, 60, () => 12));
    expect(m.octave?.shift).toBe(12);
    expect(m.why.en).toMatch(/^An octave too high: /);
  });
  it('one hand of a hands-together take an octave off: that hand is named', () => {
    const m = analyzeTake(ht, 60, take(ht, 60, (n) => (n.hand === 'L' ? -12 : 0)));
    expect(m.verdict).toBe('not');
    expect(m.octave).toMatchObject({ scope: 'hand', hand: 'L', shift: -12, only: true });
    expect(m.why.en).toMatch(/^Left hand an octave low: start on A♭\d$/);
    expect(missLine(m).en).toMatch(/left hand/i);
  });
  it('the way down in the wrong octave (a stretch, from its bar)', () => {
    const top = Math.max(...d.notes.map((n) => n.beat));
    const m = analyzeTake(d, 60, take(d, 60, (n) => (n.beat >= top / 2 + 0.5 ? -12 : 0)));
    expect(m.octave?.scope).toBe('run');
    expect(m.why.en).toMatch(/^From bar \d+, right hand an octave too low$/);
  });
  it('a clean take, a take with a few plain wrong notes, and the mic: no octave line', () => {
    expect(analyzeTake(d, 60, take(d, 60)).octave).toBeUndefined();
    expect(analyzeTake(d, 60, take(d, 60, (_, i) => (i === 3 || i === 9 ? 1 : 0))).octave).toBeUndefined();
    expect(analyzeTake(d, 60, take(d, 60, (n) => (n.beat >= 4 ? -12 : 0)), undefined, { mic: true }).octave).toBeUndefined();
  });
  it('every piano family: a whole take an octave lower gets the octave line (one item a family, MIDI)', () => {
    const missed: string[] = [];
    for (const f of catalog()) {
      if (!/^(scales|arpeggios|k-|fingers|five)/.test(f.id)) continue;
      const l = f.levels[0];
      let x: Drill | undefined;
      try {
        x = specDrills(l, 0, 'fifths-up')[0];
      } catch {
        continue;
      }
      if (!x || x.notes.length < 4 || x.goal.improv || x.goal.vl || x.goal.ct || x.phrase || x.goal.freeComp || x.freeAbove !== undefined || x.untimed) continue;
      // (hands written less than an octave apart: an octave-low RH lands on the LH's written keys — the take then reads as
      // a right LH and a wrong RH, which no matcher can tell apart; left out)
      const rs = x.notes.filter((q) => q.hand === 'R').map((q) => q.pitch);
      const ls = x.notes.filter((q) => q.hand === 'L').map((q) => q.pitch);
      if (rs.length && ls.length && Math.min(...rs) - 12 <= Math.max(...ls)) continue;
      // a harmonize-by-rule item (k-rbr): the melody + the rule's chord in one cluster (what the learner plays); the register is
      // not part of the rule (the top voice is read by pitch class), so the whole take an octave low is clean — no octave line to give
      if (x.goal.rbr) {
        const mr = analyzeTake(x, x.startBpm, rbrTake(x, x.startBpm, -12, -12));
        if (mr.verdict !== 'clean') missed.push(`${x.itemId}: ${mr.why.en}`);
        continue;
      }
      const m = analyzeTake(x, x.startBpm, take(x, x.startBpm, () => -12));
      // an any-octave item (comping, a bass landing): the notes count in any octave — nothing to say
      if (m.verdict === 'clean' || (m.wrong ?? 0) + (m.missing ?? 0) === 0) continue;
      if (!m.octave || !/octave/.test(m.why.en)) missed.push(`${x.itemId}: ${m.why.en}`);
    }
    expect(missed).toEqual([]);
  });
  it('octaveLine wording (two octaves, Hebrew)', () => {
    expect(octaveLine({ shift: 24, scope: 'all', hand: null, bar: 1 }).en).toBe('You played 2 octaves too high');
    expect(octaveLine({ shift: -12, scope: 'hand', hand: 'R', bar: 1 }).he).toBe('יד ימין אוקטבה נמוך מדי');
  });
  it('octaveOff never pairs a played note already matched to another written note', () => {
    const exp = [60, 62, 64, 65].map((p, i) => ({ pitch: p, hand: 'R' as const, beat: i }));
    // the written notes are right, and an extra C3 sits under the first: no octave finding
    const f = octaveOff(exp, [true, true, true, true], [0, 500, 1000, 1500], [{ pitch: 48, on: 0 }, ...exp.map((e, i) => ({ pitch: e.pitch, on: i * 500 }))], new Set([1, 2, 3, 4]), 500);
    expect(f).toBeNull();
  });
});

describe('18 — two voices in one hand at ♩50: the miss line names what failed; timing is tempo-fair', () => {
  // His first timed take, 2026-12-02 07:10 (C harmonic minor, RH, ♩50 eighths; the trace's onset residuals and lead):
  // onset SD 24 ms against a 30 ms limit, IOI CV 3 % against 5 % — the time held. What failed it is not in the timing.
  const d = byId('k-indep:ind-voices:0:R:m:op0');
  const D = [-37, -36, -13, 4, 23, 37, 35, 9, 31, 53, 37, 35, 7, 5, 9, 21, 22, -7, -11, 14, 21, 27, 23, 7, 1, 3, 2, 1, -7, -35, -25, -29, -47, -39, -36, 5, 1, 9, 17, -5, -5];
  const LEAD = -30.4;
  const sorted = d.notes.map((n, i) => ({ n, i })).sort((a, b) => a.n.beat - b.n.beat || a.n.pitch - b.n.pitch);
  const played = (heldShare: number): PlayedNote[] =>
    sorted.map(({ n }, k) => {
      const on = expTimeMs(d, n.beat, 50) + D[k] + LEAD;
      return { pitch: n.pitch, on, off: on + ((n.hold ? heldShare : 0.9) * n.dur * 60000) / 50, vel: 75 };
    });
  it('his timing passes (held notes kept down: clean)', () => {
    expect(D.length).toBe(d.notes.length);
    const m = analyzeTake(d, 50, played(1));
    expect(m.timingSD!).toBeLessThan(30);
    expect(m.verdict).toBe('clean');
  });
  it('held notes let go early: the line says so — never "The time wavered"', () => {
    const m = analyzeTake(d, 50, played(0.6));
    expect(m.verdict).toBe('not');
    expect(missLine(m).en).toMatch(/let go early/);
    expect(missLine(m).en).not.toMatch(/time wavered/);
  });
  it('a take that really missed on time names the timing measured and its limit (owner rule 2026-12-11)', () => {
    const shaky = played(1).map((p, i) => ({ ...p, on: p.on + (i % 2 ? 70 : -70) }));
    const m = analyzeTake(d, 50, shaky);
    expect(m.verdict).not.toBe('clean');
    expect(missLine(m).en).toMatch(/\d+(\.\d+)? ?(ms|%).*; aim (under|within) \d+ ?(ms|%)/);
  });
  it('slow tempi: the onset SD limit is a share of the interval, not a fixed 30 ms', () => {
    const q = byId('scales:scale:0:R:o1');
    // ♩30 in eighths: a second between notes, two between clicks → the limit is 4 % of a second (40 ms), not 30 ms
    const bpm = 30;
    const ioi = 60000 / bpm / 2;
    const sd = 32;
    const noisy = take(q, bpm).map((p, i) => ({ ...p, on: p.on + (i % 2 ? sd : -sd) }));
    const m = analyzeTake(q, bpm, noisy);
    expect(m.timingSD!).toBeGreaterThan(30);
    expect(SLOW_SD_SHARE * ioi).toBeGreaterThan(m.timingSD!);
    expect(m.why.en).not.toMatch(/Timing unsteady/);
    // at ordinary tempi nothing changed (his ♩50 eighths included: 600 ms between notes): the same spread at ♩100 fails
    const m2 = analyzeTake(q, 100, take(q, 100).map((p, i) => ({ ...p, on: p.on + (i % 2 ? sd : -sd) })));
    expect(m2.verdict).not.toBe('clean');
  });
});

describe('18 — a run opened again flows on: no second brief page, no second demo', () => {
  beforeEach(() => forgetBriefs());
  it('a kind briefed minutes ago is recalled (repeats flow); after the window it is briefed again', () => {
    rememberBrief('k|x', 1000);
    const r = recalledBriefs(1000 + 60_000);
    expect(r.last).toBe('k|x');
    expect(gateProp(gateRecall(null, r), { kind: 'k|x' } as never, () => {}).open).toBe(false);
    const late = recalledBriefs(1000 + BRIEF_RECALL_MS + 1);
    expect(gateProp(gateRecall(null, late), { kind: 'k|x' } as never, () => {}).open).toBe(true);
  });
  it('a demo heard in the window is not played again', () => {
    rememberDemo('k-indep:ind-voices:0:R:m:op0', 5000);
    expect(demoHeardRecently('k-indep:ind-voices:0:R:m:op0', 5000 + 120_000)).toBe(true);
    expect(demoHeardRecently('k-indep:ind-voices:0:R:m:op0', 5000 + BRIEF_RECALL_MS + 1)).toBe(false);
    expect(demoHeardRecently('other', 5000)).toBe(false);
  });
});

describe('11 — the scale over a left-hand ostinato: every pattern change is briefed and named', () => {
  const fam = catalog().find((f) => f.id === 'k-keyx')!;
  const lvl = fam.levels.find((l) => l.specs.some((s) => s.kind === 'kx-ost'))! as GenLevelDef;
  const ost = byId('k-keyx:kx-ost:8:RL:op0');
  const ost3 = byId('k-keyx:kx-ost3:8:RL:op0');
  it('the two ostinatos are two task kinds; going back to 1-5-8-5 after 1-5-10 opens the brief (not a compact line)', () => {
    const a = taskKindOf(ost);
    const b = taskKindOf(ost3);
    expect(a).not.toBe(b);
    expect(briefStateOf(null, a)).toBe('open');
    expect(briefStateOf(a, b, new Set([a]))).toBe('open');
    // the return: seen before, but other material than the last take
    expect(briefStateOf(b, a, new Set([a, b]))).toBe('open');
    // owner 2026-12-06: a return that changes the motion (or the hands, or the octaves) opens the brief too (was B8's
    // compact line: "Toni never said it was right hand only")
    const par = taskKindOf(byId('scales:scale:0:RL:o2'));
    const con = taskKindOf(byId('scales:scale:0:RL:contrary:o2'));
    expect(briefStateOf(con, par, new Set([par, con]))).toBe('open');
  });
  it('the rung rotates material; each item is briefed by its own pattern', () => {
    expect(rotatesMaterial(lvl)).toBe(true);
    const s = { brief: { en: 'The scale over a left-hand ostinato.', he: 'x' } } as StageInfo;
    expect(itemStageInfo(s, lvl, ost).brief.en).toBe('The scale over a LH 1-5-8-5 ostinato.');
    expect(itemStageInfo(s, lvl, ost3).brief.en).toBe('The scale over a LH 3-note ostinato across the bar.');
    expect(itemStageInfo(s, lvl, ost).brief.en).not.toBe(itemStageInfo(s, lvl, ost3).brief.en);
  });
  it('the coach names the new pattern on the switch (both ways), never only "Next one."', () => {
    const i0 = lvl.specs.findIndex((s) => s.kind === 'kx-ost');
    const i1 = lvl.specs.findIndex((s) => s.kind === 'kx-ost3');
    const fwd = itemSwitch(lvl as GenLevelDef, i0, i1);
    const back = itemSwitch(lvl as GenLevelDef, i1, i0);
    const txt = (xs: unknown[]) => xs.map((x) => (typeof x === 'string' ? x : (x as { en: string }).en)).join(' ');
    expect(txt(fwd)).toMatch(/Now: the scale over a LH 3-note ostinato/);
    expect(txt(back)).toMatch(/Now: the scale over a LH 1-5-8-5 ostinato/);
    expect(fwd).not.toContain('nextOne');
    expect(materialSwitch(lvl as GenLevelDef, i0, i0)).toBeNull();
  });
});

describe('10 — broken / double thirds end the same way in every key and scale', () => {
  // Owner-approved rule (U5, 2026-11-25): one octave = a 3rd on every degree up to the top tonic (so the top note is the
  // 3rd above it); two or more octaves = the top note is the top tonic. The owner's A♭ take (2026-12-01) turned at the
  // two-octave top on the one-octave item — the item was right; this guard keeps every key and scale on the rule.
  const top = (evs: { ps: number[] }[]) => Math.max(...evs.flatMap((e) => e.ps));
  it('every scale, every key, 1 to 3 octaves, broken and together', () => {
    for (const sc of H_SCALES)
      for (let key = 0; key < 12; key++) {
        const tonic = 48 + key;
        const n = sc.ints.length;
        const deg = (k: number) => tonic + 12 * Math.floor(k / n) + sc.ints[((k % n) + n) % n];
        for (const step of ['3b', '3t'] as const) {
          const e1 = ladderEvents(key, sc, step, tonic, 1);
          expect(top(e1), `${sc.id} ${key} ${step} 1 oct`).toBe(deg(n + 2));
          for (const o of [2, 3]) {
            const eo = ladderEvents(key, sc, step, tonic, o);
            expect(top(eo), `${sc.id} ${key} ${step} ${o} oct`).toBe(deg(n * o));
          }
          // home on the tonic, and the top never played twice in a row
          const all = ladderEvents(key, sc, step, tonic, 2);
          expect(Math.min(...all[all.length - 1].ps)).toBe(tonic);
          const flat = all.flatMap((e) => e.ps);
          for (let i = 1; i < flat.length; i++) if (flat[i] === top(all)) expect(flat[i - 1]).not.toBe(flat[i]);
        }
      }
  });
});

describe('k-rbr: the melody and the chord are read by pitch class, in any octave (SOLO v0.6: the learner plays the melody on top)', () => {
  const id = (rule: string) => ({ family: 'k-rbr' as const, kind: rule, key: 0, hands: 'RL' as const });
  const drillOf = (rule: string): Drill => genRbr({ ...id(rule), salt: rbSalt(4, rbrMaterial(RBR_BY_ID.get(rule)!, 0, 'phrase', 'seed-a')!.tune?.id ?? '', 'x') });
  for (const rule of ['rb-I-IV-V', 'rb-third']) {
    it(`${rule}: the whole take (melody + chord) in another octave is clean`, () => {
      const d = drillOf(rule);
      for (const s of [0, -12, 12, -24]) expect(analyzeRbrTake(d, d.startBpm, rbrTake(d, d.startBpm, s, s)).verdict, `${s}`).toBe('clean');
    });
    it(`${rule}: the chord in another octave under the melody is clean`, () => {
      const d = drillOf(rule);
      expect(analyzeRbrTake(d, d.startBpm, rbrTake(d, d.startBpm, 0, -12)).verdict).toBe('clean');
    });
    it(`${rule}: the melody below its chord says it is not on top; never "no chord"`, () => {
      const d = drillOf(rule);
      const m = analyzeRbrTake(d, d.startBpm, rbrTake(d, d.startBpm, -12, 0));
      expect(m.verdict).toBe('not');
      expect(m.why.en).toMatch(/wasn't on top.*top voice/);
      expect(m.why.en).not.toMatch(/no chord/);
    });
    it(`${rule}: a passing melody note an octave low is still marked as played`, () => {
      const d = drillOf(rule);
      const m = analyzeRbrTake(d, d.startBpm, rbrTake(d, d.startBpm, -12, -12));
      const slotBeats = d.goal.rbr!.at;
      const passing = m.perNote!.filter((r) => !slotBeats.some((b) => Math.abs(b - r.exp.beat) < 1e-6));
      for (const r of passing) expect(r.ok).toBe(true);
    });
  }
});
